import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi,
  type MockInstance,
} from 'vitest';
import { LogLevel, LogManager } from '@whitelotus/lib-core-logging';

import { EcsLoggerService } from './EcsLoggerService';

let counter = 0;
const created: string[] = [];

/** A manager wired to trace level, isolated per test. */
function freshManager(): LogManager {
  counter += 1;
  const id = `api-logger-spec-${counter}`;
  created.push(id);

  return LogManager.getInstance(id).configure({
    minLevels: { '': LogLevel.Trace },
    format: 'ecs',
  });
}

let entries: Array<Record<string, unknown>>;

function serviceWithCapture(): EcsLoggerService {
  const manager = freshManager();
  entries = [];
  manager.registerTarget(entry =>
    entries.push(entry as unknown as Record<string, unknown>),
  );

  return new EcsLoggerService(manager);
}

afterEach(() => {
  created.splice(0).forEach(id => LogManager.disposeInstance(id));
  vi.restoreAllMocks();
  delete process.env.LOG_LEVEL;
});

describe('level mapping', () => {
  it('maps each Nest level onto a LogManager level', () => {
    const service = serviceWithCapture();

    service.verbose('v');
    service.debug('d');
    service.log('l');
    service.warn('w');
    service.error('e');

    expect(entries.map(e => e.level)).toEqual([
      LogLevel.Trace,
      LogLevel.Debug,
      LogLevel.Info,
      LogLevel.Warn,
      LogLevel.Error,
    ]);
  });

  it('maps fatal onto error, the highest level LogManager has', () => {
    const service = serviceWithCapture();

    service.fatal('the process is going down');

    expect(entries).toHaveLength(1);
    expect(entries[0].level).toBe(LogLevel.Error);
  });
});

describe('context handling', () => {
  it('uses the trailing string argument as the module name', () => {
    // Nest passes the calling class as the last argument, e.g.
    // logger.log('Mapped {/graphql, POST} route', 'RouterExplorer').
    const service = serviceWithCapture();

    service.log('Nest application successfully started', 'NestApplication');

    expect(entries[0].module).toBe('NestApplication');
  });

  it('falls back to a default module when no context is given', () => {
    const service = serviceWithCapture();

    service.log('a bare message');

    expect(entries[0].module).toBe('Nest');
  });

  it('reuses one logger per context rather than making a new one each call', () => {
    const manager = freshManager();
    const getLogger = vi.spyOn(manager, 'getLogger');
    const service = new EcsLoggerService(manager);

    service.log('one', 'AuthResolver');
    service.log('two', 'AuthResolver');
    service.log('three', 'AuthResolver');

    expect(getLogger).toHaveBeenCalledTimes(1);
  });

  it('keeps separate loggers for separate contexts', () => {
    const service = serviceWithCapture();

    service.log('a', 'AuthResolver');
    service.log('b', 'PrismaService');

    expect(entries.map(e => e.module)).toEqual([
      'AuthResolver',
      'PrismaService',
    ]);
  });
});

describe('message and data', () => {
  it('passes the message through unchanged', () => {
    const service = serviceWithCapture();

    service.log('Mapped {/graphql, POST} route', 'RouterExplorer');

    expect(entries[0].message).toBe('Mapped {/graphql, POST} route');
  });

  it('stringifies a non-string message rather than dropping it', () => {
    // Nest's own code logs Error objects and numbers in places.
    const service = serviceWithCapture();

    service.error(new Error('boom'), 'ExceptionsHandler');

    expect(String(entries[0].message)).toContain('boom');
  });

  it('attaches intermediate params as structured detail', () => {
    const service = serviceWithCapture();

    service.error('request failed', { userId: 'u-1' }, 'AuthResolver');

    expect(entries[0].data).toEqual({ detail: [{ userId: 'u-1' }] });
  });

  it('omits data entirely when there is nothing but a context', () => {
    // An always-present empty `data` key would add noise to every line a
    // log aggregator indexes.
    const service = serviceWithCapture();

    service.log('clean line', 'NestApplication');

    expect('data' in entries[0]).toBe(false);
  });
});

describe('default manager configuration', () => {
  let consoleInfo: MockInstance;

  beforeEach(() => {
    consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => {});
    LogManager.disposeInstance('crosslex-api');
  });

  afterEach(() => {
    LogManager.disposeInstance('crosslex-api');
  });

  it('logs as ECS JSON, not as a formatted string', () => {
    // The whole reason this adapter exists: CloudWatch can only query a
    // line that parses as JSON.
    new EcsLoggerService().log('started', 'NestApplication');

    expect(consoleInfo).toHaveBeenCalledTimes(1);
    expect(consoleInfo.mock.calls[0][0]).toMatchObject({
      message: 'started',
      log: { level: LogLevel.Info },
      package: { module: 'NestApplication' },
    });
  });

  it('honours LOG_LEVEL', () => {
    process.env.LOG_LEVEL = 'error';

    const service = new EcsLoggerService();
    service.log('dropped');
    service.error('kept');

    expect(consoleInfo).not.toHaveBeenCalled();
  });

  it('falls back to info for an unrecognised LOG_LEVEL instead of going silent', () => {
    // LogManager treats an unknown minimum as 99, which drops everything
    // including errors. A typo in an env var must not mute the service.
    process.env.LOG_LEVEL = 'verbose-ish';

    new EcsLoggerService().log('still logged', 'NestApplication');

    expect(consoleInfo).toHaveBeenCalledTimes(1);
  });
});
