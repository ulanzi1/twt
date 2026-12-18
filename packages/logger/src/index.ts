// @twt/logger — the observability LOG CONTRACT (ADR-0050 contract 1, items 1.1–1.4; Story 14.7a). ⛔ `@twt/*`
// dependency, so every package and app can import it without a cycle.

export { createLogger, type CreateLoggerOptions, type LogDestination, type Logger } from './create-logger.js';
export { getLogger, setProcessLogger } from './process-logger.js';
export { currentLogContext, runWithLogContext, type LogContext } from './log-context.js';
export {
  DEFAULT_LOG_LEVEL,
  isLogLevel,
  LOG_LEVELS,
  parseLogLevel,
  SEVERITY_BY_LEVEL,
  type LogLevel,
} from './levels.js';
export {
  censorLogObject,
  censorValue,
  DRIZZLE_FAILED_QUERY_MARKER,
  errSerializer,
  isCensoredKey,
  isDrizzleQueryError,
  isPgDriverError,
  MAX_NODES,
  normaliseKey,
  REDACTED,
  RESERVED_LOG_KEYS,
  scrubFreeText,
  serializeError,
} from './censor.js';
export {
  CENSOR_DERIVATION_EXCEPTIONS,
  CENSOR_KEYS,
  CENSOR_STORED_FORM_STEMS,
  STORED_FORM_SUFFIXES,
  type CensorDerivationException,
  type CensorDerivationExceptionKind,
} from './censor-keys.js';
export { captureLogger, type CapturedLine, type CapturedLogger } from './capture.js';
