// Story 14.7a — the jobs specs' replacement for console spies: the worker logs through `@twt/logger` (`getLogger()`), so a spec
// installs a capturing process logger and asserts on the SAME fact the spy asserted (a line at a level, carrying its fields).
import { captureLogger, type CapturedLine, type CapturedLogger } from '@twt/logger';
import { afterEach } from 'vitest';

export interface CapturedLogs extends CapturedLogger {
  /** Lines at `level` ('warn' | 'error' | 'info'). */
  at(level: 'debug' | 'info' | 'warn' | 'error'): CapturedLine[];
  /** Restores the previous process logger. */
  restore(): void;
}

const LEVEL = { debug: 20, info: 30, warn: 40, error: 50 } as const;

// Every capture still installed when a test ends is restored (code review CR1-P26): a failed assertion between `captureLogs()` and
// `restore()` must not leave the process logger replaced for the rest of the file. `restore()` is idempotent.
const open = new Set<CapturedLogs>();
afterEach(() => {
  for (const c of [...open].reverse()) c.restore();
});

export function captureLogs(): CapturedLogs {
  const cap = captureLogger({ service: 'jobs' });
  const restoreProcessLogger = cap.install();
  const captured: CapturedLogs = Object.assign(cap, {
    at: (level: keyof typeof LEVEL) => cap.lines().filter((l) => l.level === LEVEL[level]),
    restore: () => {
      if (!open.delete(captured)) return;
      restoreProcessLogger();
    },
  });
  open.add(captured);
  return captured;
}
