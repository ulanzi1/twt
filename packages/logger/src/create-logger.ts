// `createLogger` — the ONE logger configuration every TWT server process uses (ADR-0050 contract 1; Story 14.7a,
// DL1 A). pino 10.3.1 is configured here and nowhere else: a fence test in the API unit suite fails on
// `from 'pino'` outside `packages/logger/src`.

import { pino, type DestinationStream, type Logger as PinoLogger, type LoggerOptions } from 'pino';

import {
  censorBindings,
  censorLogObject,
  censorValue,
  errorTypeName,
  errSerializer,
  isErrorLike,
  scrubFreeText,
} from './censor.js';
import { SEVERITY_BY_LEVEL, type LogLevel } from './levels.js';
import { currentLogContext } from './log-context.js';

export type Logger = PinoLogger;

/** Where a line goes: any object with a synchronous `write(line)` (a test stream, `process.stdout`). */
export type LogDestination = DestinationStream | { write(chunk: string): unknown };

export interface CreateLoggerOptions {
  /** The process: `api`, `jobs`, `public` (DL8 — the log class is the process). */
  readonly service: string;
  /** Defaults to stdout (pino's default destination). */
  readonly destination?: LogDestination;
  /** Defaults to `info` (callers pass `parseLogLevel(process.env)`). */
  readonly level?: LogLevel;
  /**
   * Per-line context read at WRITE time — the API passes a reader of its request ALS (`{ requestId, pariwarId }`,
   * DL2 / DL10). A key the logger's bindings already carry is skipped (TR5: ⛔ duplicate JSON keys).
   */
  readonly context?: () => Readonly<Record<string, unknown>> | undefined;
}

function contextMixin(
  read: CreateLoggerOptions['context'],
): (merge: object, level: number, logger: PinoLogger) => Record<string, unknown> {
  return (_merge, _level, logger) => {
    // A log call must never throw (CR1-P2a): a throwing context reader, a non-object return or a failing `bindings()`
    // writes the line WITHOUT context rather than failing the caller's `catch` block.
    try {
      const fromRequest = read?.();
      const fromJob = currentLogContext();
      if (fromRequest === undefined && fromJob === undefined) return {};
      let bound: Record<string, unknown> | undefined;
      const out: Record<string, unknown> = {};
      for (const source of [fromRequest, fromJob]) {
        if (source === undefined || source === null || typeof source !== 'object') continue;
        bound ??= logger.bindings();
        // A context whose `requestId` disagrees with the one this logger is BOUND to belongs to ANOTHER request: an ALS
        // store entered with `enterWith` can outlive its request on the same async resource (a keep-alive socket, an
        // in-process `inject`). Its ids must never land on this request's lines — the whole source is skipped.
        const boundRequestId = bound['requestId'];
        if (boundRequestId !== undefined && source['requestId'] !== undefined && source['requestId'] !== boundRequestId) continue;
        for (const [key, value] of Object.entries(source)) {
          if (value === undefined || value === null) continue;
          // A context key named like a line field (`severity`, `level`…) is renamed `data_<key>` by `formatters.log` — pino
          // merges this result into the call object first (CR1-P5).
          if (Object.prototype.hasOwnProperty.call(bound, key)) continue;
          out[key] = value;
        }
      }
      return out;
    } catch {
      return {};
    }
  };
}

/**
 * pino writes `msg = err.message` for `logger.x(err)` and `logger.x({ err })` with no message string (10.3.1
 * `proto.js` `write`) — bypassing every serializer. Supply the error's TYPE as the message instead (DL4 A).
 */
function logMethod(this: PinoLogger, rawArgs: unknown[], method: (...a: unknown[]) => void): void {
  // A log call must never throw (CR2-P44): a hostile getter or a revoked Proxy under the arguments writes `{ censorFailed: true }`.
  try {
    // The message string is free text no key censor sees — Drizzle's failed-query text is cut (D1). So is every FORMAT argument:
    // pino expands `%s` / `%j` / `%o` AFTER this hook, so an object or an error passed as a format argument is censored here, ⛔
    // left for pino to stringify into `msg` (CR2-P39). Format arguments start after the message string.
    const formatFrom = typeof rawArgs[0] === 'string' ? 1 : 2;
    const args = rawArgs.map((a, i) => (typeof a === 'string' ? scrubFreeText(a) : i >= formatFrom ? censorValue(a) : a));
    const [first, second] = args;
    if (typeof second !== 'string') {
      if (isErrorLike(first)) {
        method.apply(this, [{ err: first }, errorTypeName(first), ...args.slice(1)]);
        return;
      }
      if (first !== null && typeof first === 'object') {
        const obj = first as Record<string, unknown>;
        const nested = isErrorLike(obj['err']) ? obj['err'] : isErrorLike(obj['error']) ? obj['error'] : undefined;
        if (nested !== undefined && obj['msg'] === undefined) {
          method.apply(this, [first, errorTypeName(nested), ...args.slice(1)]);
          return;
        }
      }
    }
    method.apply(this, args);
  } catch {
    try {
      method.call(this, { censorFailed: true });
    } catch {
      // nothing more can be done — and a log call must not throw
    }
  }
}

export function createLogger(options: CreateLoggerOptions): Logger {
  const config: LoggerOptions = {
    level: options.level ?? 'info',
    base: { service: options.service, logClass: options.service },
    formatters: {
      level: (label, number) => ({ level: number, severity: SEVERITY_BY_LEVEL[label] ?? 'DEFAULT' }),
      log: (obj) => censorLogObject(obj),
    },
    serializers: { err: errSerializer, error: errSerializer },
    hooks: { logMethod },
    mixin: contextMixin(options.context),
  };
  const logger =
    options.destination === undefined
      ? pino(config)
      : pino(config, options.destination as DestinationStream);

  // Child bindings bypass `formatters.log`, and pino RESETS `formatters.bindings` on every child — so the root's
  // `child` is wrapped; every descendant inherits the wrapper through `Object.create` (G21). Fastify's `app.log`
  // and each `request.log` are children made through it.
  const originalChild = logger.child;
  const censoredChild = function (this: Logger, bindings: Record<string, unknown>, childOptions?: unknown) {
    return originalChild.call(this, censorBindings(bindings), childOptions as never);
  };
  Object.defineProperty(logger, 'child', { value: censoredChild, writable: true, configurable: true });
  // `setBindings` writes `asChindings(…)` straight onto every later line of that logger — the same bypass as `child`
  // (CR1-P4), wrapped the same way.
  const originalSetBindings = logger.setBindings;
  const censoredSetBindings = function (this: Logger, bindings: Record<string, unknown>) {
    return originalSetBindings.call(this, censorBindings(bindings));
  };
  Object.defineProperty(logger, 'setBindings', { value: censoredSetBindings, writable: true, configurable: true });
  return logger;
}
