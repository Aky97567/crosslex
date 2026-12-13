import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
  type MockInstance,
} from 'vitest';

import { LogManager } from './LogManager';
import { LogLevel, type LogEntry } from './LogEntry';

let instanceCounter = 0;

/** A fresh instance id per test — LogManager caches by id process-wide. */
function freshId(): string {
  instanceCounter += 1;
  return `test-instance-${instanceCounter}`;
}

const createdIds: string[] = [];

function managerFor(id = freshId()) {
  createdIds.push(id);
  return { id, manager: LogManager.getInstance(id) };
}

afterEach(() => {
  // Without this the Map grows for the whole run and listeners registered by
  // one test stay attached for the next.
  createdIds.splice(0).forEach((id) => LogManager.disposeInstance(id));
  vi.restoreAllMocks();
});

describe('instance registry', () => {
  it('returns the same instance for the same id', () => {
    const id = freshId();
    createdIds.push(id);

    expect(LogManager.getInstance(id)).toBe(LogManager.getInstance(id));
  });

  it('keeps separate instances per id', () => {
    const { manager: a } = managerFor();
    const { manager: b } = managerFor();

    expect(a).not.toBe(b);
  });

  it('hands back a new instance after disposal', () => {
    const id = freshId();
    const first = LogManager.getInstance(id);

    LogManager.disposeInstance(id);

    expect(LogManager.getInstance(id)).not.toBe(first);
    LogManager.disposeInstance(id);
  });

  it('tolerates disposing an id that was never created', () => {
    expect(() => LogManager.disposeInstance('never-existed')).not.toThrow();
  });
});

describe('configure', () => {
  it('merges over the defaults rather than replacing them', () => {
    // Object.assign semantics: a partial configure keeps the default format.
    const { manager } = managerFor();
    const entries: LogEntry[] = [];

    manager.configure({ minLevels: { '': LogLevel.Trace } } as never);
    manager.registerTarget((e) => entries.push(e));
    manager.getLogger('anything').trace('still reaches a target');

    expect(entries).toHaveLength(1);
  });

  it('returns itself so calls can be chained', () => {
    const { manager } = managerFor();

    expect(manager.configure({ minLevels: {}, format: 'ecs' })).toBe(manager);
  });
});

describe('getLogger module matching', () => {
  function levelReaching(
    minLevels: Record<string, LogLevel>,
    module: string,
  ): LogLevel[] {
    const { manager } = managerFor();
    const entries: LogEntry[] = [];
    manager.configure({ minLevels, format: 'ecs' });
    manager.registerTarget((e) => entries.push(e));

    const logger = manager.getLogger(module);
    logger.trace('t');
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');

    return entries.map((e) => e.level);
  }

  it('applies the catch-all when no more specific key matches', () => {
    expect(levelReaching({ '': LogLevel.Warn }, 'session')).toEqual([
      LogLevel.Warn,
      LogLevel.Error,
    ]);
  });

  it('prefers the longest matching prefix over the catch-all', () => {
    // 'session' is longer than '', so a chatty module can be turned up
    // without turning up everything.
    const levels = levelReaching(
      { '': LogLevel.Error, session: LogLevel.Debug },
      'session',
    );

    expect(levels).toEqual([
      LogLevel.Debug,
      LogLevel.Info,
      LogLevel.Warn,
      LogLevel.Error,
    ]);
  });

  it('matches on prefix, not equality — submodules inherit their parent', () => {
    const levels = levelReaching(
      { '': LogLevel.Error, session: LogLevel.Warn },
      'session.storage.heal',
    );

    expect(levels).toEqual([LogLevel.Warn, LogLevel.Error]);
  });

  it('lets the most specific prefix win among several that match', () => {
    const levels = levelReaching(
      {
        '': LogLevel.Error,
        session: LogLevel.Warn,
        'session.storage': LogLevel.Trace,
      },
      'session.storage.heal',
    );

    expect(levels).toHaveLength(5);
  });

  it('picks by prefix length, not by key order', () => {
    // Listing the specific key FIRST is what makes this meaningful: with
    // the keys in increasing-specificity order, "last match wins" and
    // "longest match wins" give the same answer, so the comparison in
    // getLogger could be dropped without any test noticing. Here the two
    // rules disagree — longest gives Trace (5 entries), last gives Error
    // from the '' catch-all (1 entry).
    const levels = levelReaching(
      {
        'session.storage': LogLevel.Trace,
        session: LogLevel.Error,
        '': LogLevel.Error,
      },
      'session.storage.heal',
    );

    expect(levels).toHaveLength(5);
  });

  it('ignores keys that are not a prefix of the module', () => {
    const levels = levelReaching(
      { '': LogLevel.Error, database: LogLevel.Trace },
      'session',
    );

    expect(levels).toEqual([LogLevel.Error]);
  });

  it('mutes a module entirely when no key matches, including no catch-all', () => {
    // The sharp edge: drop the '' entry and any module you forgot to list
    // goes silent, errors included, with no warning anywhere.
    expect(levelReaching({ database: LogLevel.Trace }, 'session')).toEqual([]);
  });
});

describe('registerTarget', () => {
  it('delivers entries to the registered target', () => {
    const { manager } = managerFor();
    const target = vi.fn();

    manager.configure({ minLevels: { '': LogLevel.Info }, format: 'ecs' });
    manager.registerTarget(target);
    manager.getLogger('session').info('hello');

    expect(target).toHaveBeenCalledTimes(1);
    expect(target.mock.calls[0][0]).toMatchObject({
      module: 'session',
      message: 'hello',
      level: LogLevel.Info,
    });
  });

  it('delivers to every target, in registration order', () => {
    const { manager } = managerFor();
    const order: string[] = [];

    manager.configure({ minLevels: { '': LogLevel.Info }, format: 'ecs' });
    manager.registerTarget(() => order.push('first'));
    manager.registerTarget(() => order.push('second'));
    manager.getLogger('session').info('hello');

    expect(order).toEqual(['first', 'second']);
  });

  it('returns itself so calls can be chained', () => {
    const { manager } = managerFor();

    expect(manager.registerTarget(vi.fn())).toBe(manager);
  });
});

describe('registerConsoleLogger', () => {
  let spies: Record<string, MockInstance>;

  beforeEach(() => {
    spies = {
      trace: vi.spyOn(console, 'trace').mockImplementation(() => {}),
      debug: vi.spyOn(console, 'debug').mockImplementation(() => {}),
      info: vi.spyOn(console, 'info').mockImplementation(() => {}),
      warn: vi.spyOn(console, 'warn').mockImplementation(() => {}),
      error: vi.spyOn(console, 'error').mockImplementation(() => {}),
      log: vi.spyOn(console, 'log').mockImplementation(() => {}),
    };
  });

  function consoleManager(format: 'default' | 'ecs' = 'ecs') {
    const { manager } = managerFor();
    manager.configure({ minLevels: { '': LogLevel.Trace }, format });
    manager.registerConsoleLogger();
    return manager;
  }

  it('routes each level to its matching console method', () => {
    const manager = consoleManager();
    const logger = manager.getLogger('session');

    logger.trace('a');
    logger.debug('b');
    logger.info('c');
    logger.warn('d');
    logger.error('e');

    expect(spies.trace).toHaveBeenCalledTimes(1);
    expect(spies.debug).toHaveBeenCalledTimes(1);
    expect(spies.info).toHaveBeenCalledTimes(1);
    expect(spies.warn).toHaveBeenCalledTimes(1);
    expect(spies.error).toHaveBeenCalledTimes(1);
  });

  it('registers only once, however many times it is called', () => {
    // The guard exists so a second bootstrap does not double every line.
    const { manager } = managerFor();
    manager.configure({ minLevels: { '': LogLevel.Info }, format: 'ecs' });

    manager.registerConsoleLogger();
    manager.registerConsoleLogger();
    manager.registerConsoleLogger();

    manager.getLogger('session').info('once');

    expect(spies.info).toHaveBeenCalledTimes(1);
  });

  it('returns itself so calls can be chained', () => {
    const { manager } = managerFor();

    expect(manager.registerConsoleLogger()).toBe(manager);
  });

  it('logs an ECS object under the ecs format', () => {
    consoleManager('ecs').getLogger('session').info('pool exhausted');

    expect(spies.info.mock.calls[0][0]).toMatchObject({
      message: 'pool exhausted',
      log: { level: LogLevel.Info },
      package: { module: 'session' },
    });
  });

  it('logs a bracketed string under the default format', () => {
    const id = freshId();
    createdIds.push(id);
    const manager = LogManager.getInstance(id);
    manager.configure({ minLevels: { '': LogLevel.Info }, format: 'default' });
    manager.registerConsoleLogger();

    manager.getLogger('session').info('pool exhausted');

    expect(spies.info).toHaveBeenCalledWith(
      `[${id}][session] pool exhausted`,
    );
  });

  it('passes data through as a second console argument', () => {
    // Keeping it separate is what lets a console or log viewer render it as
    // an inspectable object rather than a stringified blob.
    consoleManager().getLogger('session').warn('retrying', { attempt: 2 });

    expect(spies.warn.mock.calls[0]).toHaveLength(2);
    expect(spies.warn.mock.calls[0][1]).toEqual({ attempt: 2 });
  });

  it('passes only the message when there is no data', () => {
    consoleManager().getLogger('session').warn('no payload');

    expect(spies.warn.mock.calls[0]).toHaveLength(1);
  });

  it('falls back to console.log for a level outside the enum', () => {
    // Reachable because LogTarget consumers can emit on the manager
    // directly; the fallback prefixes the unknown level so it is at least
    // visible rather than silently dropped.
    const manager = consoleManager();

    manager.emit('log', {
      contextId: 'ctx',
      level: 'fatal' as LogLevel,
      module: 'session',
      message: 'disk gone',
    });

    expect(spies.log).toHaveBeenCalledTimes(1);
    expect(String(spies.log.mock.calls[0][0])).toContain('{fatal}');
  });

  it('includes data in the fallback path too', () => {
    const manager = consoleManager();

    manager.emit('log', {
      contextId: 'ctx',
      level: 'fatal' as LogLevel,
      module: 'session',
      message: 'disk gone',
      data: { bytesFree: 0 },
    });

    expect(spies.log.mock.calls[0][1]).toEqual({ bytesFree: 0 });
  });
});
