// Story 14.7a (code review CR2-P48) — the jobs specs' `captureLogs()` helper restores in ANY order.
import { getLogger, setProcessLogger } from '@twt/logger';
import { describe, expect, it } from 'vitest';

import { captureLogs } from './_captured-logs.js';

describe('captureLogs — nested captures restored out of order', () => {
  it('restoring A then B leaves the process logger as it was — ⛔ on A\'s closed capture', () => {
    const before = setProcessLogger(undefined);
    try {
      const a = captureLogs();
      const b = captureLogs();
      expect(getLogger()).toBe(b.logger);
      a.restore(); // build order, not reverse
      expect(getLogger()).toBe(b.logger);
      b.restore();
      expect(getLogger()).not.toBe(a.logger);
      expect(getLogger()).not.toBe(b.logger);
      expect(getLogger().bindings()).toMatchObject({ service: 'unbound' }); // the fallback, as before any capture
      b.restore(); // idempotent
      expect(getLogger()).not.toBe(b.logger);
    } finally {
      setProcessLogger(before);
    }
  });
});
