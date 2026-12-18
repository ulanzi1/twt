// The PROCESS logger (Story 14.7a, DL1 A). Shared code — every package, and the `@twt/jobs` files the API loads —
// calls `getLogger()` AT CALL TIME (⛔ at module load, ⛔ a module-level `const log = getLogger()`), so a line is
// labelled by the process it runs in (TR12). Each entry point calls `setProcessLogger` as its FIRST act.

import { createLogger, type Logger } from './create-logger.js';
import { parseLogLevel, type LogLevel } from './levels.js';

let current: Logger | undefined;
let fallback: Logger | undefined;

function fallbackLevel(): LogLevel {
  if (process.env['NODE_ENV'] === 'test') return 'silent';
  try {
    return parseLogLevel(process.env);
  } catch {
    // The entry point refuses an invalid LOG_LEVEL at start-up (DL5 A); a log call must never throw.
    return 'info';
  }
}

/** Sets the process logger; returns the previous one so a test can restore it. */
export function setProcessLogger(logger: Logger | undefined): Logger | undefined {
  const previous = current;
  current = logger;
  return previous;
}

/**
 * The process logger. Before `setProcessLogger` runs: a logger with `service: 'unbound'` at `LOG_LEVEL` (silent
 * under `NODE_ENV=test`).
 */
export function getLogger(): Logger {
  if (current !== undefined) return current;
  fallback ??= createLogger({ service: 'unbound', level: fallbackLevel() });
  return fallback;
}
