import { describe, it, expect, vi } from 'vitest';
import { EventEmitter } from 'events';

import { LoggerImpl } from './Logger';
import { LogLevel, type LogEntry } from './LogEntry';

/** A logger wired to a bare emitter, with every emitted entry captured. */
function makeLogger(minLevel: LogLevel | undefined, id = 'ctx-1') {
  const emitter = new EventEmitter();
  const entries: LogEntry[] = [];
  emitter.on('log', (entry: LogEntry) => entries.push(entry));

  return {
    logger: new LoggerImpl(emitter, 'session', minLevel, id),
    entries,
  };
}

describe('level filtering', () => {
  it('emits at the configured level and above', () => {
    const { logger, entries } = makeLogger(LogLevel.Warn);

    logger.warn('at the threshold');
    logger.error('above it');

    expect(entries.map((e) => e.level)).toEqual([
      LogLevel.Warn,
      LogLevel.Error,
    ]);
  });

  it('drops everything below the configured level', () => {
    const { logger, entries } = makeLogger(LogLevel.Warn);

    logger.trace('no');
    logger.debug('no');
    logger.info('no');

    expect(entries).toEqual([]);
  });

  it('passes every level through when set to trace', () => {
    const { logger, entries } = makeLogger(LogLevel.Trace);

    logger.trace('a');
    logger.debug('b');
    logger.info('c');
    logger.warn('d');
    logger.error('e');

    expect(entries).toHaveLength(5);
  });

  it('is SILENT when given no minimum level, not permissive', () => {
    // levelToInt returns 99 for an undefined level, so every call falls
    // below the threshold. This is the trap: LogManager.getLogger yields
    // undefined whenever no configured minLevels key prefixes the module,
    // so a configure() call that drops the '' catch-all silently mutes
    // modules it never mentioned. Worth failing loudly if it ever changes.
    const { logger, entries } = makeLogger(undefined);

    logger.error('even an error is dropped');

    expect(entries).toEqual([]);
  });

  it('treats an unrecognised level string as silent too', () => {
    const { logger, entries } = makeLogger('verbose' as LogLevel);

    logger.error('dropped: minLevel resolved to 99');

    expect(entries).toEqual([]);
  });
});

describe('entry shape', () => {
  it('carries the context id it was constructed with', () => {
    const { logger, entries } = makeLogger(LogLevel.Info, 'request-42');

    logger.info('hello');

    expect(entries[0].contextId).toBe('request-42');
  });

  it('carries the module name', () => {
    const { logger, entries } = makeLogger(LogLevel.Info);

    logger.info('hello');

    expect(entries[0].module).toBe('session');
  });

  it('omits the data key entirely when none is given', () => {
    // Not `data: undefined` — absent. An ECS consumer distinguishes a
    // missing field from a null one.
    const { logger, entries } = makeLogger(LogLevel.Info);

    logger.info('no payload');

    expect('data' in entries[0]).toBe(false);
  });

  it('attaches data when given', () => {
    const { logger, entries } = makeLogger(LogLevel.Info);

    logger.info('with payload', { wordKey: 'wohnung', attempts: 3 });

    expect(entries[0].data).toEqual({ wordKey: 'wohnung', attempts: 3 });
  });

  it('does not treat an empty data object as absent', () => {
    const { logger, entries } = makeLogger(LogLevel.Info);

    logger.info('empty payload', {});

    // `if (data)` is truthy for {}, so the key is set.
    expect('data' in entries[0]).toBe(true);
  });

  it('maps each method to its own level', () => {
    const { logger, entries } = makeLogger(LogLevel.Trace);

    logger.trace('a');
    logger.debug('b');
    logger.info('c');
    logger.warn('d');
    logger.error('e');

    expect(entries.map((e) => e.level)).toEqual([
      LogLevel.Trace,
      LogLevel.Debug,
      LogLevel.Info,
      LogLevel.Warn,
      LogLevel.Error,
    ]);
  });
});

describe('emission', () => {
  it('emits on the "log" channel, which is what LogManager listens to', () => {
    const emitter = new EventEmitter();
    const onLog = vi.fn();
    emitter.on('log', onLog);

    new LoggerImpl(emitter, 'session', LogLevel.Info, 'ctx').info('x');

    expect(onLog).toHaveBeenCalledTimes(1);
  });

  it('reaches every registered listener', () => {
    const emitter = new EventEmitter();
    const first = vi.fn();
    const second = vi.fn();
    emitter.on('log', first);
    emitter.on('log', second);

    new LoggerImpl(emitter, 'session', LogLevel.Info, 'ctx').info('x');

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });
});
