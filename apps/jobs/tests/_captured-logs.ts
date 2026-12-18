// Story 14.7a — the jobs specs' replacement for console spies: the worker logs through `@twt/logger` (`getLogger()`), so a spec
// installs a capturing process logger and asserts on the SAME fact the spy asserted (a line at a level, carrying its fields).
import { captureLogger, setProcessLogger, type CapturedLine, type CapturedLogger, type Logger } from '@twt/logger';
import { afterEach } from 'vitest';

export interface CapturedLogs extends CapturedLogger {
  /** Lines at `level` ('warn' | 'error' | 'info'). */
  at(level: 'debug' | 'info' | 'warn' | 'error'): CapturedLine[];
  /** Restores the previous process logger. */
  restore(): void;
}

const LEVEL = { debug: 20, info: 30, warn: 40, error: 50 } as const;

// Captures can be nested or restored out of order (code review CR2-P48 — the bug `installTestProcessLogger` fixed for the API): on a
// restore the process logger becomes the NEWEST capture still live, else what it was before the first one — ⛔ the `previous` captured
// when this capture was built, which may be an already-restored capture's logger. Every capture still installed when a test ends is
// restored (CR1-P26): a failed assertion between `captureLogs()` and `restore()` must not leave the process logger replaced for the
// rest of the file. `restore()` is idempotent.
const live: CapturedLogs[] = [];
let base: Logger | undefined;
afterEach(() => {
  for (const c of [...live].reverse()) c.restore();
});

export function captureLogs(): CapturedLogs {
  const cap = captureLogger({ service: 'jobs' });
  if (live.length === 0) base = setProcessLogger(cap.logger);
  else setProcessLogger(cap.logger);
  const captured: CapturedLogs = Object.assign(cap, {
    at: (level: keyof typeof LEVEL) => cap.lines().filter((l) => l.level === LEVEL[level]),
    restore: () => {
      const i = live.indexOf(captured);
      if (i === -1) return;
      live.splice(i, 1);
      const newest = live[live.length - 1];
      setProcessLogger(newest?.logger ?? base);
      if (newest === undefined) base = undefined;
    },
  });
  live.push(captured);
  return captured;
}
