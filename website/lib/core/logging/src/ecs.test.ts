import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

import { formatMessage } from './ecs';
import { LogLevel } from './LogEntry';

const NOW = new Date('2026-06-01T12:00:00.000Z');

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterEach(() => {
  vi.useRealTimers();
});

describe('formatMessage', () => {
  const entry = {
    contextId: 'ctx-1',
    level: LogLevel.Warn,
    module: 'session',
    message: 'pool exhausted',
  };

  it('emits the ECS field layout a log pipeline expects', () => {
    // The shape is the contract: Elastic indexes on these exact paths, so a
    // renamed or flattened field means the log still ships but stops being
    // queryable.
    expect(formatMessage(entry)).toEqual({
      '@timestamp': '2026-06-01T12:00:00.000Z',
      log: { level: LogLevel.Warn },
      message: 'pool exhausted',
      package: { module: 'session', build_version: '' },
      cloud: { service: { name: 'Lambda' } },
    });
  });

  it('timestamps at format time, not at entry creation', () => {
    const first = formatMessage(entry)['@timestamp'];
    vi.setSystemTime(new Date('2026-06-01T12:00:05.000Z'));

    expect(formatMessage(entry)['@timestamp']).not.toBe(first);
  });

  it('drops the entry contextId — ECS has no field for it', () => {
    // Worth pinning: contextId is what the non-ECS format leads with, so its
    // absence here is a deliberate asymmetry rather than an oversight.
    expect(JSON.stringify(formatMessage(entry))).not.toContain('ctx-1');
  });

  it('does not forward structured data', () => {
    // data is passed to console as a separate argument instead, so it must
    // not be folded into the ECS envelope.
    const formatted = formatMessage({ ...entry, data: { userId: 'u-9' } });

    expect(JSON.stringify(formatted)).not.toContain('u-9');
  });
});
