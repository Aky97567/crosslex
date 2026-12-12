import { describe, it, expect, afterEach } from 'vitest';

import { getCorsOptions } from './cors.config';

const ORIGINAL = process.env.CORS_ALLOWED_ORIGINS;

afterEach(() => {
  if (ORIGINAL === undefined) {
    delete process.env.CORS_ALLOWED_ORIGINS;
  } else {
    process.env.CORS_ALLOWED_ORIGINS = ORIGINAL;
  }
});

describe('getCorsOptions', () => {
  it('allows no cross-origin requests when the variable is unset', () => {
    // An empty allowlist is the safe default, and deliberately not a crash
    // the way a missing DATABASE_URL is — stage/prod origins are not
    // decided yet.
    delete process.env.CORS_ALLOWED_ORIGINS;

    expect(getCorsOptions().origin).toEqual([]);
  });

  it('allows no cross-origin requests when the variable is empty', () => {
    process.env.CORS_ALLOWED_ORIGINS = '';

    expect(getCorsOptions().origin).toEqual([]);
  });

  it('parses a comma-separated allowlist', () => {
    process.env.CORS_ALLOWED_ORIGINS =
      'http://localhost:5173,https://crosslex.app';

    expect(getCorsOptions().origin).toEqual([
      'http://localhost:5173',
      'https://crosslex.app',
    ]);
  });

  it('trims whitespace around entries', () => {
    // Otherwise ' https://crosslex.app' never matches the Origin header and
    // the failure looks like a server-side CORS bug.
    process.env.CORS_ALLOWED_ORIGINS =
      ' http://localhost:5173 , https://crosslex.app ';

    expect(getCorsOptions().origin).toEqual([
      'http://localhost:5173',
      'https://crosslex.app',
    ]);
  });

  it('drops empty entries from a trailing or doubled comma', () => {
    process.env.CORS_ALLOWED_ORIGINS = 'http://localhost:5173,,';

    expect(getCorsOptions().origin).toEqual(['http://localhost:5173']);
  });

  it('always enables credentials, which the refresh cookie depends on', () => {
    // Without this the browser neither sends the httpOnly refresh cookie
    // nor accepts the Set-Cookie response cross-origin.
    expect(getCorsOptions().credentials).toBe(true);
  });
});
