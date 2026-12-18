// The API's logger (ADR-0050 contract 1; Story 14.7a, DL2 / DL5 A).
//
// ONE `@twt/logger` instance per process: `index.ts` creates it and calls `setProcessLogger` as its FIRST act, then
// passes the same instance to `buildServer` as Fastify's `loggerInstance`. Every line written while serving a
// request carries `requestId` (= the `x-request-id` value, derived ONCE by Fastify's `genReqId` — N3) and, once a
// guard has set it, `pariwarId` — read at WRITE time from the request ALS, so domain code logging via
// `getLogger()` gets them too, ⛔ passed by hand.

import {
  createLogger,
  isLogLevel,
  parseLogLevel,
  setProcessLogger,
  type LogDestination,
  type Logger,
  type LogLevel,
} from '@twt/logger';

import { deriveRequestId, getRequestContext, TRACE_HEADER } from './middleware/request-context/index.js';

/** The per-line request context: `{ requestId, pariwarId }` inside a request, nothing outside (DL2 / DL10). */
export function apiLogContext(): Readonly<Record<string, unknown>> | undefined {
  const ctx = getRequestContext();
  if (ctx === undefined) return undefined;
  return { requestId: ctx.traceId, pariwarId: ctx.pariwarId };
}

export interface ApiLoggerInputs {
  readonly nodeEnv: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  /** TEST-ONLY (`BuildServerOptions.logStream`). */
  readonly logStream?: NodeJS.WritableStream | undefined;
  /** TEST-ONLY (`BuildServerOptions.logLevel`). */
  readonly logLevel?: LogLevel | undefined;
}

/**
 * Where a test server with no `logStream` writes (CR1-P14): nowhere. A route pinned `logLevel: 'warn'` gets a Fastify
 * child whose level overrides the parent's `silent`, and without a destination of its own that child writes JSON to the
 * real stdout — the old `logger: false` was silent.
 */
const DISCARD: LogDestination = {
  write(): boolean {
    return true;
  },
};

export interface ApiLoggerOptions {
  readonly level: LogLevel;
  readonly destination?: LogDestination;
}

/**
 * The API logger's level and destination (DL5 A — one pure function):
 * - production / any non-test env ⇒ `LOG_LEVEL` (unset ⇒ `info`; invalid ⇒ THROWS naming `LOG_LEVEL`);
 * - test, no stream ⇒ `silent` (a test server logs nothing unless a spec captures it);
 * - test + stream ⇒ `trace`, or the test-only `logLevel` when given;
 * - `logStream` / `logLevel` outside `nodeEnv === 'test'` ⇒ refused (a deployed server never runs at `trace`).
 */
export function resolveApiLoggerOptions(inputs: ApiLoggerInputs): ApiLoggerOptions {
  const { nodeEnv, env, logStream, logLevel } = inputs;
  if (logStream !== undefined && nodeEnv !== 'test') {
    throw new Error(`[buildServer] opts.logStream is test-only (nodeEnv is '${nodeEnv}')`);
  }
  if (logLevel !== undefined && nodeEnv !== 'test') {
    throw new Error(`[buildServer] opts.logLevel is test-only (nodeEnv is '${nodeEnv}')`);
  }
  if (logLevel !== undefined && !isLogLevel(logLevel)) {
    throw new Error(`[buildServer] opts.logLevel is not a log level: ${JSON.stringify(logLevel)}`);
  }
  if (nodeEnv === 'test') {
    if (logStream === undefined) return { level: 'silent', destination: DISCARD };
    return { level: logLevel ?? 'trace', destination: logStream as unknown as LogDestination };
  }
  return { level: parseLogLevel(env) };
}

export function createApiLogger(options: ApiLoggerOptions): Logger {
  return createLogger({
    service: 'api',
    level: options.level,
    context: apiLogContext,
    ...(options.destination !== undefined ? { destination: options.destination } : {}),
  });
}

/**
 * The Fastify options that bind the API logger to a request (Story 14.7a, DL2 A): ONE `@twt/logger` instance as
 * `loggerInstance`, the request id derived ONCE by `genReqId` and written as `requestId`. `buildServer` spreads this and
 * the unit suite builds its Fastify from the SAME function, so a test and the server cannot drift (CR1-P9).
 */
export function fastifyLoggerOptions(logger: Logger): {
  readonly loggerInstance: Logger;
  readonly genReqId: (raw: { headers: Record<string, string | string[] | undefined> }) => string;
  readonly requestIdHeader: false;
  readonly requestIdLogLabel: 'requestId';
} {
  return {
    loggerInstance: logger,
    genReqId: (raw) => deriveRequestId(raw.headers[TRACE_HEADER]),
    requestIdHeader: false,
    requestIdLogLabel: 'requestId',
  };
}

/**
 * The entry point's logger — the FIRST act of `main()` (AC1). `resolveApiLoggerOptions` is the one decision point
 * (DL5 A). An invalid `LOG_LEVEL` refuses to start, but the refusal is written by an `api` logger at `info` (CR1-P11):
 * the sink routes on `logClass`, and a line from the `unbound` fallback would land outside the api bucket.
 */
export function bootApiLogger(env: Readonly<Record<string, string | undefined>>): Logger {
  let options: ApiLoggerOptions;
  try {
    options = resolveApiLoggerOptions({ nodeEnv: (env['NODE_ENV'] ?? 'development').toLowerCase(), env });
  } catch (err) {
    setProcessLogger(createApiLogger({ level: 'info' }));
    throw err;
  }
  const logger = createApiLogger(options);
  setProcessLogger(logger);
  return logger;
}

const liveTestLoggers: Logger[] = [];
let processLoggerBase: Logger | undefined;

/**
 * A test server's logger is the process logger until its app closes (AC1). Two apps alive at once close in any order
 * (CR1-P10): on a close the process logger becomes the NEWEST remaining test logger, else what it was before the first
 * one — ⛔ the `previous` captured at build time, which may be an already-closed app's logger. Returns the restore.
 */
export function installTestProcessLogger(logger: Logger): () => void {
  if (liveTestLoggers.length === 0) processLoggerBase = setProcessLogger(logger);
  else setProcessLogger(logger);
  liveTestLoggers.push(logger);
  return () => {
    const i = liveTestLoggers.indexOf(logger);
    if (i === -1) return;
    liveTestLoggers.splice(i, 1);
    const newest = liveTestLoggers[liveTestLoggers.length - 1];
    setProcessLogger(newest ?? processLoggerBase);
    if (newest === undefined) processLoggerBase = undefined;
  };
}
