import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { ConfigService } from '@nestjs/config';

// vi.mock factories are hoisted above the imports, so the spies they close
// over have to be created with vi.hoisted or they are not yet initialised
// when the factory runs.
const { readFileSync, send } = vi.hoisted(() => ({
  readFileSync: vi.fn(),
  send: vi.fn(),
}));

vi.mock('node:fs', () => ({ readFileSync }));

vi.mock('@aws-sdk/client-secrets-manager', () => ({
  SecretsManagerClient: class {
    send = send;
  },
  GetSecretValueCommand: class {
    constructor(public readonly input: { SecretId: string }) {}
  },
}));

import { getJwtPrivateKey, getJwtPublicKey } from './jwt-key.provider';

function makeConfig(values: Record<string, string | undefined>): ConfigService {
  return {
    get: vi.fn((key: string) => values[key]),
  } as unknown as ConfigService;
}

beforeEach(() => {
  readFileSync.mockReset();
  send.mockReset();
});

describe('file key source', () => {
  it('reads the private key from JWT_PRIVATE_KEY_PATH as utf8', async () => {
    readFileSync.mockReturnValue('-----BEGIN PRIVATE KEY-----');
    const config = makeConfig({
      JWT_KEY_SOURCE: 'file',
      JWT_PRIVATE_KEY_PATH: '/keys/private.pem',
    });

    await expect(getJwtPrivateKey(config)).resolves.toBe(
      '-----BEGIN PRIVATE KEY-----',
    );
    expect(readFileSync).toHaveBeenCalledWith('/keys/private.pem', 'utf8');
  });

  it('reads the public key from its own variable, not the private one', async () => {
    readFileSync.mockReturnValue('-----BEGIN PUBLIC KEY-----');
    const config = makeConfig({
      JWT_KEY_SOURCE: 'file',
      JWT_PRIVATE_KEY_PATH: '/keys/private.pem',
      JWT_PUBLIC_KEY_PATH: '/keys/public.pem',
    });

    await expect(getJwtPublicKey(config)).resolves.toBe(
      '-----BEGIN PUBLIC KEY-----',
    );
    expect(readFileSync).toHaveBeenCalledWith('/keys/public.pem', 'utf8');
  });

  it('is the fallback when JWT_KEY_SOURCE is unset', async () => {
    // Only 'secrets-manager' switches behaviour; anything else, including
    // undefined, means read from disk.
    readFileSync.mockReturnValue('key');
    const config = makeConfig({ JWT_PRIVATE_KEY_PATH: '/keys/private.pem' });

    await expect(getJwtPrivateKey(config)).resolves.toBe('key');
    expect(send).not.toHaveBeenCalled();
  });

  it('names the missing variable when the path is absent', async () => {
    const config = makeConfig({ JWT_KEY_SOURCE: 'file' });

    await expect(getJwtPrivateKey(config)).rejects.toThrow(
      'Missing required environment variable: JWT_PRIVATE_KEY_PATH',
    );
    expect(readFileSync).not.toHaveBeenCalled();
  });

  it('names the public variable when it is the one missing', async () => {
    const config = makeConfig({ JWT_KEY_SOURCE: 'file' });

    await expect(getJwtPublicKey(config)).rejects.toThrow(
      'Missing required environment variable: JWT_PUBLIC_KEY_PATH',
    );
  });
});

describe('secrets-manager key source', () => {
  it('returns the secret string for the configured secret id', async () => {
    send.mockResolvedValue({ SecretString: '-----BEGIN PRIVATE KEY-----' });
    const config = makeConfig({
      JWT_KEY_SOURCE: 'secrets-manager',
      JWT_PRIVATE_KEY_SECRET_ID: 'crosslex/jwt-private',
    });

    await expect(getJwtPrivateKey(config)).resolves.toBe(
      '-----BEGIN PRIVATE KEY-----',
    );
    expect(readFileSync).not.toHaveBeenCalled();
  });

  it('asks Secrets Manager for exactly the configured id', async () => {
    send.mockResolvedValue({ SecretString: 'key' });
    const config = makeConfig({
      JWT_KEY_SOURCE: 'secrets-manager',
      JWT_PUBLIC_KEY_SECRET_ID:
        'arn:aws:secretsmanager:eu-central-1:1:secret:jwt-public-AbCdEf',
    });

    await getJwtPublicKey(config);

    expect(send.mock.calls[0][0].input).toEqual({
      SecretId:
        'arn:aws:secretsmanager:eu-central-1:1:secret:jwt-public-AbCdEf',
    });
  });

  it('names the missing variable when the secret id is absent', async () => {
    const config = makeConfig({ JWT_KEY_SOURCE: 'secrets-manager' });

    await expect(getJwtPrivateKey(config)).rejects.toThrow(
      'Missing required environment variable: JWT_PRIVATE_KEY_SECRET_ID',
    );
    expect(send).not.toHaveBeenCalled();
  });

  it('rejects a binary-only secret rather than returning undefined', async () => {
    // A secret stored as SecretBinary resolves with no SecretString. Left
    // unchecked that becomes `undefined` handed to the JWT signer, which
    // fails much further away from the cause.
    send.mockResolvedValue({ SecretBinary: new Uint8Array([1, 2, 3]) });
    const config = makeConfig({
      JWT_KEY_SOURCE: 'secrets-manager',
      JWT_PRIVATE_KEY_SECRET_ID: 'crosslex/jwt-private',
    });

    await expect(getJwtPrivateKey(config)).rejects.toThrow(
      "Secret crosslex/jwt-private has no SecretString (binary secrets aren't supported here)",
    );
  });

  it('propagates a Secrets Manager failure instead of falling back to disk', async () => {
    // Falling back to a file on a fetch failure would be worse than
    // failing: it could silently sign tokens with the wrong key.
    send.mockRejectedValue(new Error('AccessDeniedException'));
    const config = makeConfig({
      JWT_KEY_SOURCE: 'secrets-manager',
      JWT_PRIVATE_KEY_SECRET_ID: 'crosslex/jwt-private',
      JWT_PRIVATE_KEY_PATH: '/keys/private.pem',
    });

    await expect(getJwtPrivateKey(config)).rejects.toThrow(
      'AccessDeniedException',
    );
    expect(readFileSync).not.toHaveBeenCalled();
  });
});
