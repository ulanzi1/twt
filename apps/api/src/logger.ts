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
  type LogDestination,
  type Logger,
  type LogLevel,
} from '@twt/logger';

import { getRequestContext } from './middleware/request-context/index.js';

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
    if (logStream === undefined) return { level: 'silent' };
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
