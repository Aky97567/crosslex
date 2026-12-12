import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
  type Mock,
} from 'vitest';
import { UnauthorizedException } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';

import { AuthResolver } from './auth.resolver';
import type { AuthService } from './auth.service';
import type { TokenPair } from './token.service';

const NOW = new Date('2026-06-01T12:00:00Z');
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function makeTokenPair(overrides: Partial<TokenPair> = {}): TokenPair {
  return {
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    refreshTokenExpiresAt: new Date(NOW.getTime() + REFRESH_TTL_MS),
    ...overrides,
  } as TokenPair;
}

type Harness = {
  resolver: AuthResolver;
  authService: { [K in keyof AuthService]: Mock };
  res: { cookie: Mock; clearCookie: Mock };
  context: { req: Request; res: Response };
};

function makeHarness(
  config: Record<string, string | undefined> = {},
  cookies: Record<string, string> = {},
): Harness {
  const authService = {
    signup: vi.fn(),
    login: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
  } as unknown as { [K in keyof AuthService]: Mock };

  const configService = {
    get: vi.fn((key: string) => config[key]),
  } as unknown as ConfigService;

  const res = { cookie: vi.fn(), clearCookie: vi.fn() };
  const context = {
    req: { cookies } as unknown as Request,
    res: res as unknown as Response,
  };

  return {
    resolver: new AuthResolver(
      authService as unknown as AuthService,
      configService,
    ),
    authService,
    res,
    context,
  };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('signup', () => {
  it('returns only the access token, never the refresh token', async () => {
    const h = makeHarness();
    h.authService.signup.mockResolvedValue(makeTokenPair());

    const result = await h.resolver.signup(
      { email: 'a@b.de', password: 'correct horse battery' },
      h.context,
    );

    // The refresh token is httpOnly-cookie-only on purpose: putting it in
    // the GraphQL response would expose it to any script on the page.
    expect(result).toEqual({ accessToken: 'access-token' });
    expect(JSON.stringify(result)).not.toContain('refresh-token');
  });

  it('delivers the refresh token as an httpOnly, lax cookie', async () => {
    const h = makeHarness();
    h.authService.signup.mockResolvedValue(makeTokenPair());

    await h.resolver.signup(
      { email: 'a@b.de', password: 'correct horse battery' },
      h.context,
    );

    expect(h.res.cookie).toHaveBeenCalledWith(
      'refreshToken',
      'refresh-token',
      expect.objectContaining({ httpOnly: true, sameSite: 'lax' }),
    );
  });

  it('sets maxAge from the token pair expiry, not a hardcoded duration', async () => {
    const h = makeHarness();
    h.authService.signup.mockResolvedValue(
      makeTokenPair({
        refreshTokenExpiresAt: new Date(NOW.getTime() + 60_000),
      }),
    );

    await h.resolver.signup(
      { email: 'a@b.de', password: 'correct horse battery' },
      h.context,
    );

    expect(h.res.cookie.mock.calls[0][2]).toMatchObject({ maxAge: 60_000 });
  });
});

describe('login', () => {
  it('returns the access token and sets the refresh cookie', async () => {
    const h = makeHarness();
    h.authService.login.mockResolvedValue(makeTokenPair());

    const result = await h.resolver.login(
      { email: 'a@b.de', password: 'correct horse battery' },
      h.context,
    );

    expect(result).toEqual({ accessToken: 'access-token' });
    expect(h.res.cookie).toHaveBeenCalledTimes(1);
  });
});

describe('refresh cookie options', () => {
  it('is insecure under the file key source, so local http dev works', async () => {
    const h = makeHarness({ JWT_KEY_SOURCE: 'file' });
    h.authService.login.mockResolvedValue(makeTokenPair());

    await h.resolver.login({ email: 'a@b.de', password: 'pw' }, h.context);

    expect(h.res.cookie.mock.calls[0][2]).toMatchObject({ secure: false });
  });

  it('is secure once keys come from secrets-manager, i.e. deployed', async () => {
    const h = makeHarness({ JWT_KEY_SOURCE: 'secrets-manager' });
    h.authService.login.mockResolvedValue(makeTokenPair());

    await h.resolver.login({ email: 'a@b.de', password: 'pw' }, h.context);

    expect(h.res.cookie.mock.calls[0][2]).toMatchObject({ secure: true });
  });

  it('passes COOKIE_DOMAIN through when set', async () => {
    const h = makeHarness({ COOKIE_DOMAIN: 'crosslex.app' });
    h.authService.login.mockResolvedValue(makeTokenPair());

    await h.resolver.login({ email: 'a@b.de', password: 'pw' }, h.context);

    expect(h.res.cookie.mock.calls[0][2]).toMatchObject({
      domain: 'crosslex.app',
    });
  });

  it('sends no domain at all when COOKIE_DOMAIN is empty', async () => {
    // Empty must become undefined, not ''. An empty-string domain is not
    // the same as omitting the attribute, and the e2e suite pins this by
    // setting COOKIE_DOMAIN='' deliberately.
    const h = makeHarness({ COOKIE_DOMAIN: '' });
    h.authService.login.mockResolvedValue(makeTokenPair());

    await h.resolver.login({ email: 'a@b.de', password: 'pw' }, h.context);

    expect(h.res.cookie.mock.calls[0][2].domain).toBeUndefined();
  });
});

describe('refresh', () => {
  it('rejects with no cookie presented, without consulting the service', async () => {
    const h = makeHarness();

    await expect(h.resolver.refresh(h.context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(h.authService.refresh).not.toHaveBeenCalled();
  });

  it('rotates the cookie on success', async () => {
    const h = makeHarness({}, { refreshToken: 'old-token' });
    h.authService.refresh.mockResolvedValue(
      makeTokenPair({ refreshToken: 'new-token', accessToken: 'new-access' }),
    );

    const result = await h.resolver.refresh(h.context);

    expect(h.authService.refresh).toHaveBeenCalledWith('old-token');
    expect(result).toEqual({ accessToken: 'new-access' });
    expect(h.res.cookie).toHaveBeenCalledWith(
      'refreshToken',
      'new-token',
      expect.anything(),
    );
  });

  it('clears the dead cookie when the service rejects, and rethrows', async () => {
    // Without the clear, the client keeps resending a known-invalid token
    // on every request until it expires on its own.
    const h = makeHarness({}, { refreshToken: 'reused-token' });
    const failure = new UnauthorizedException('Refresh token reuse detected');
    h.authService.refresh.mockRejectedValue(failure);

    await expect(h.resolver.refresh(h.context)).rejects.toBe(failure);

    expect(h.res.clearCookie).toHaveBeenCalledWith(
      'refreshToken',
      expect.objectContaining({ httpOnly: true }),
    );
    expect(h.res.cookie).not.toHaveBeenCalled();
  });

  it('clears with the same attributes it set, so the browser matches the cookie', async () => {
    // A clearCookie whose domain/sameSite differ from the original Set-Cookie
    // is silently ignored by browsers, leaving the dead cookie in place.
    const h = makeHarness(
      { COOKIE_DOMAIN: 'crosslex.app', JWT_KEY_SOURCE: 'secrets-manager' },
      { refreshToken: 'reused-token' },
    );
    h.authService.refresh.mockRejectedValue(new Error('nope'));

    await expect(h.resolver.refresh(h.context)).rejects.toThrow();

    expect(h.res.clearCookie.mock.calls[0][1]).toMatchObject({
      httpOnly: true,
      sameSite: 'lax',
      secure: true,
      domain: 'crosslex.app',
    });
  });
});

describe('logout', () => {
  it('revokes the presented token server-side and clears the cookie', async () => {
    const h = makeHarness({}, { refreshToken: 'live-token' });

    await expect(h.resolver.logout(h.context)).resolves.toBe(true);

    expect(h.authService.logout).toHaveBeenCalledWith('live-token');
    expect(h.res.clearCookie).toHaveBeenCalledWith(
      'refreshToken',
      expect.anything(),
    );
  });

  it('is a no-op success when no cookie was presented', async () => {
    const h = makeHarness();

    await expect(h.resolver.logout(h.context)).resolves.toBe(true);

    expect(h.authService.logout).not.toHaveBeenCalled();
    // Still clears: harmless, and covers a cookie the server cannot read
    // back (wrong path/domain) but the browser would keep sending.
    expect(h.res.clearCookie).toHaveBeenCalled();
  });
});

describe('cookie-less contexts', () => {
  it('tolerates a request with no cookies object at all', async () => {
    // cookie-parser not having run leaves req.cookies undefined; the
    // optional chain is what keeps that a 401 rather than a TypeError.
    const h = makeHarness();
    h.context.req = {} as unknown as Request;

    await expect(h.resolver.refresh(h.context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(h.resolver.logout(h.context)).resolves.toBe(true);
  });
});
