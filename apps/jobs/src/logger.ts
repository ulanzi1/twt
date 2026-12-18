// The jobs process logger (ADR-0050 contract 1; Story 14.7a, AC1 / DL5 A) — the entry point's FIRST statement after its
// imports. An invalid `LOG_LEVEL` refuses to start, but the refusal is WRITTEN by a `jobs` logger at `info` (code review
// CR1-P21): before this, `parseLogLevel` threw before any logger or `uncaughtException` handler existed, so a typo such as
// `LOG_LEVEL=DEBUG` (the parse is case-sensitive) crash-looped with an unstructured Node stack and no `service: 'jobs'`.

import { createLogger, parseLogLevel, setProcessLogger, type LogDestination, type Logger } from '@twt/logger';

export function bootJobsLogger(
  env: Readonly<Record<string, string | undefined>>,
  destination?: LogDestination,
): Logger {
  const sink = destination === undefined ? {} : { destination };
  let level;
  try {
    level = parseLogLevel(env);
  } catch (err) {
    const refusing = createLogger({ service: 'jobs', level: 'info', ...sink });
    setProcessLogger(refusing);
    refusing.fatal({ err }, 'fatal boot error');
    throw err;
  }
  const logger = createLogger({ service: 'jobs', level, ...sink });
  setProcessLogger(logger);
  return logger;
}
