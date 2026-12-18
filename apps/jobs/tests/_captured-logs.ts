// Story 14.7a — the jobs specs' replacement for console spies: the worker logs through `@twt/logger` (`getLogger()`), so a spec
// installs a capturing process logger and asserts on the SAME fact the spy asserted (a line at a level, carrying its fields).
import { captureLogger, type CapturedLine, type CapturedLogger } from '@twt/logger';

export interface CapturedLogs extends CapturedLogger {
  /** Lines at `level` ('warn' | 'error' | 'info'). */
  at(level: 'debug' | 'info' | 'warn' | 'error'): CapturedLine[];
  /** Restores the previous process logger. */
  restore(): void;
}

const LEVEL = { debug: 20, info: 30, warn: 40, error: 50 } as const;

export function captureLogs(): CapturedLogs {
  const cap = captureLogger({ service: 'jobs' });
  const restore = cap.install();
  return Object.assign(cap, {
    at: (level: keyof typeof LEVEL) => cap.lines().filter((l) => l.level === LEVEL[level]),
    restore,
  });
}
