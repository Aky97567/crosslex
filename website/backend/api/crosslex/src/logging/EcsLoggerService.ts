import type { LoggerService } from '@nestjs/common';
import {
  LogLevel,
  LogManager,
  type Logger,
} from '@whitelotus/lib-core-logging';

/**
 * Routes Nest's own logging through LogManager so everything this process
 * emits is ECS JSON on stdout.
 *
 * The API is built to run as a Lambda (see jwt-key.provider's
 * secrets-manager path), where stdout goes to CloudWatch and a line is only
 * queryable if it parses as structured JSON. Nest's default ConsoleLogger
 * writes human-formatted, colourised text, which is the right default
 * locally and useless in a log aggregator.
 */
export class EcsLoggerService implements LoggerService {
  private readonly loggers = new Map<string, Logger>();

  constructor(
    private readonly manager = EcsLoggerService.defaultManager(),
    private readonly defaultContext = 'Nest',
  ) {}

  /**
   * One manager per process, keyed by a fixed id — there is no per-request
   * host context here the way the deleted Next runtime had, so a single
   * instance is the whole lifetime.
   *
   * LOG_LEVEL is read once at construction. Anything other than the five
   * known levels falls back to info, because a typo in an env var should not
   * silence the service: LogManager treats an unrecognised minimum as 99,
   * which drops every entry including errors.
   */
  private static defaultManager(): LogManager {
    const configured = process.env.LOG_LEVEL?.toLowerCase();
    const minLevel = (Object.values(LogLevel) as string[]).includes(
      configured ?? '',
    )
      ? (configured as LogLevel)
      : LogLevel.Info;

    return LogManager.getInstance('crosslex-api')
      .registerConsoleLogger()
      .configure({ minLevels: { '': minLevel }, format: 'ecs' });
  }

  /** Nest passes the calling class name as the last argument. */
  private loggerFor(optionalParams: unknown[]): Logger {
    const last = optionalParams[optionalParams.length - 1];
    const context =
      typeof last === 'string' && last.length > 0 ? last : this.defaultContext;

    let logger = this.loggers.get(context);
    if (!logger) {
      logger = this.manager.getLogger(context);
      this.loggers.set(context, logger);
    }

    return logger;
  }

  /**
   * Nest calls these with (message, ...params) where the trailing param is
   * usually the context string and anything between is extra detail. Only
   * the in-between params become structured data; an empty object would set
   * a `data` key for every line, so it is omitted when there is nothing.
   */
  private dataFrom(
    optionalParams: unknown[],
  ): Record<string, unknown> | undefined {
    const detail = optionalParams.slice(0, -1).filter(p => p !== undefined);

    return detail.length > 0 ? { detail } : undefined;
  }

  private write(
    level: 'trace' | 'debug' | 'info' | 'warn' | 'error',
    message: unknown,
    optionalParams: unknown[],
  ): void {
    const logger = this.loggerFor(optionalParams);
    const text = typeof message === 'string' ? message : String(message);

    logger[level](text, this.dataFrom(optionalParams));
  }

  log(message: unknown, ...optionalParams: unknown[]): void {
    this.write('info', message, optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]): void {
    this.write('error', message, optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]): void {
    this.write('warn', message, optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]): void {
    this.write('debug', message, optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]): void {
    this.write('trace', message, optionalParams);
  }

  /** Nest 11 calls fatal(); LogManager has no level above error. */
  fatal(message: unknown, ...optionalParams: unknown[]): void {
    this.write('error', message, optionalParams);
  }
}
