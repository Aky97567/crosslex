import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { HealthResolver } from './health.resolver';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-06-01T12:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('HealthResolver', () => {
  it('reports ok with the current time as an ISO string', () => {
    // The timestamp is what makes this useful beyond a 200: a cached or
    // stale response is visible as a stale timestamp.
    expect(new HealthResolver().health()).toEqual({
      status: 'ok',
      timestamp: '2026-06-01T12:00:00.000Z',
    });
  });

  it('reports the time of the call, not of module load', () => {
    const resolver = new HealthResolver();
    const first = resolver.health().timestamp;

    vi.setSystemTime(new Date('2026-06-01T12:05:00.000Z'));

    expect(resolver.health().timestamp).not.toBe(first);
  });
});
