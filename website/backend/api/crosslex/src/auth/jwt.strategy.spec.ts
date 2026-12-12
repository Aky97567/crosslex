import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';

type KeyProviderCallback = (err: Error | null, key?: string) => void;
type SecretOrKeyProvider = (
  request: unknown,
  rawJwtToken: unknown,
  done: KeyProviderCallback,
) => void;

const { getJwtPublicKey, capturedOptions } = vi.hoisted(() => ({
  getJwtPublicKey: vi.fn(),
  capturedOptions: [] as { secretOrKeyProvider: SecretOrKeyProvider }[],
}));

vi.mock('./jwt-key.provider', () => ({ getJwtPublicKey }));

// The caching logic under test lives in a closure passed to super(), so the
// only way to reach it is to capture the options passport-jwt receives.
vi.mock('passport-jwt', () => ({
  ExtractJwt: { fromAuthHeaderAsBearerToken: () => () => null },
  Strategy: class {
    // @nestjs/passport's mixin calls passport.use(this) in its constructor,
    // and passport rejects a nameless strategy.
    name = 'jwt';

    constructor(options: { secretOrKeyProvider: SecretOrKeyProvider }) {
      capturedOptions.push(options);
    }
  },
}));

import { JwtStrategy } from './jwt.strategy';

const config = {} as ConfigService;

function makeProvider(): SecretOrKeyProvider {
  capturedOptions.length = 0;
  new JwtStrategy(config);
  return capturedOptions[0].secretOrKeyProvider;
}

/** Invokes the provider and resolves with its `done` callback arguments. */
function invoke(
  provider: SecretOrKeyProvider,
): Promise<{ err: Error | null; key?: string }> {
  return new Promise((resolve) => {
    provider({}, 'raw.jwt.token', (err, key) => resolve({ err, key }));
  });
}

beforeEach(() => {
  getJwtPublicKey.mockReset();
});

describe('validate', () => {
  it('maps the JWT subject onto userId', async () => {
    await expect(
      new JwtStrategy(config).validate({ sub: 'user-123' }),
    ).resolves.toEqual({ userId: 'user-123' });
  });
});

describe('secretOrKeyProvider', () => {
  it('hands the public key to passport', async () => {
    getJwtPublicKey.mockResolvedValue('-----BEGIN PUBLIC KEY-----');

    await expect(invoke(makeProvider())).resolves.toEqual({
      err: null,
      key: '-----BEGIN PUBLIC KEY-----',
    });
  });

  it('fetches the key once and reuses it across later verifications', async () => {
    getJwtPublicKey.mockResolvedValue('key');
    const provider = makeProvider();

    await invoke(provider);
    await invoke(provider);
    await invoke(provider);

    expect(getJwtPublicKey).toHaveBeenCalledTimes(1);
  });

  it('does not refetch for requests that arrive during the first fetch', async () => {
    // This is the reason the promise is cached and assigned synchronously
    // rather than the resolved value being awaited first: concurrent
    // requests on a cold start would otherwise each trigger their own
    // Secrets Manager call.
    let release: (key: string) => void = () => {};
    getJwtPublicKey.mockReturnValue(
      new Promise<string>((resolve) => {
        release = resolve;
      }),
    );
    const provider = makeProvider();

    const inFlight = [invoke(provider), invoke(provider), invoke(provider)];
    release('key');

    await expect(Promise.all(inFlight)).resolves.toEqual([
      { err: null, key: 'key' },
      { err: null, key: 'key' },
      { err: null, key: 'key' },
    ]);
    expect(getJwtPublicKey).toHaveBeenCalledTimes(1);
  });

  it('reports a fetch failure to passport as an error', async () => {
    getJwtPublicKey.mockRejectedValue(new Error('AccessDeniedException'));

    const { err, key } = await invoke(makeProvider());

    expect(err).toBeInstanceOf(Error);
    expect(err?.message).toBe('AccessDeniedException');
    expect(key).toBeUndefined();
  });

  it('retries after a failure instead of caching the rejection forever', async () => {
    // A transient Secrets Manager error must not permanently break auth for
    // the lifetime of the process.
    getJwtPublicKey
      .mockRejectedValueOnce(new Error('transient'))
      .mockResolvedValueOnce('key');
    const provider = makeProvider();

    await expect(invoke(provider)).resolves.toMatchObject({
      err: expect.any(Error),
    });
    await expect(invoke(provider)).resolves.toEqual({ err: null, key: 'key' });

    expect(getJwtPublicKey).toHaveBeenCalledTimes(2);
  });

  it('wraps a non-Error rejection so passport always receives an Error', async () => {
    getJwtPublicKey.mockRejectedValue('just a string');

    const { err } = await invoke(makeProvider());

    expect(err).toBeInstanceOf(Error);
    expect(err?.message).toBe('just a string');
  });
});
