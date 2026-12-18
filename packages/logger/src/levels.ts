// Log levels — ADR-0050 contract 1.4 (Story 14.7a, DL5 A): "Levels with a production default; a level change
// needs ⛔ code change." Architecture "Logging format + levels": `trace | debug | info | warn | error | fatal`,
// `info` the production default. `silent` is pino's off switch (tests).

export const LOG_LEVELS = ['trace', 'debug', 'info', 'warn', 'error', 'fatal', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export const DEFAULT_LOG_LEVEL: LogLevel = 'info';

export function isLogLevel(value: unknown): value is LogLevel {
  return typeof value === 'string' && (LOG_LEVELS as readonly string[]).includes(value);
}

/**
 * Reads `LOG_LEVEL` from an environment. Unset or empty ⇒ `info`. Any other value that is not a level THROWS
 * an error naming `LOG_LEVEL`, so a typo stops the process at start-up instead of running it at a level nobody
 * chose (DL5 A; pino's own message would be `unknown level verbose` with no hint where it came from).
 */
export function parseLogLevel(env: Readonly<Record<string, string | undefined>>): LogLevel {
  const raw = env['LOG_LEVEL'];
  if (raw === undefined || raw.trim() === '') return DEFAULT_LOG_LEVEL;
  const value = raw.trim();
  if (isLogLevel(value)) return value;
  throw new Error(`LOG_LEVEL must be one of ${LOG_LEVELS.join(' | ')}; got ${JSON.stringify(raw)}`);
}

/**
 * Cloud Logging's `LogSeverity` for each pino level (architecture §5.6; the Ops Agent lifts `jsonPayload.severity`
 * into the entry's severity — `infra/dokploy/ops-agent.yaml`). The numeric pino `level` stays on the line.
 */
export const SEVERITY_BY_LEVEL: Readonly<Record<string, string>> = {
  trace: 'DEBUG',
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARNING',
  error: 'ERROR',
  fatal: 'CRITICAL',
};
