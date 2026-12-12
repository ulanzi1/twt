// Story 3.14 (AC2, Task 1.3) — ONE definition of "when the joining lock-in ends": `lockInUnlockAt` + `isLockInDue`.
// Pure, DB-free. The Home widget's own figures are pinned against `isLockInDue` in
// `apps/api/tests/unit/member-home-lock-in-figures.test.ts` (an "agree" test over this function alone is tautological).

import { afterEach, describe, expect, it } from 'vitest';

import { isLockInDue, lockInUnlockAt } from '../../src/member/lock-in.js';

const DAY = 86_400_000;
const savedTz = process.env['TZ'];

afterEach(() => {
  if (savedTz === undefined) delete process.env['TZ'];
  else process.env['TZ'] = savedTz;
});

describe('lockInUnlockAt (Story 3.14 AC2)', () => {
  it('adds whole days to the entry instant, keeping the time of day', () => {
    const entered = new Date('2026-06-01T10:15:30.123Z');
    expect(lockInUnlockAt(entered, 15).toISOString()).toBe('2026-06-16T10:15:30.123Z');
    expect(lockInUnlockAt(entered, 30).toISOString()).toBe('2026-07-01T10:15:30.123Z');
  });

  it('rolls over a month end, a year end and a leap day', () => {
    expect(lockInUnlockAt(new Date('2026-01-25T00:00:00.000Z'), 15).toISOString()).toBe('2026-02-09T00:00:00.000Z');
    expect(lockInUnlockAt(new Date('2026-12-25T08:00:00.000Z'), 15).toISOString()).toBe('2027-01-09T08:00:00.000Z');
    expect(lockInUnlockAt(new Date('2028-02-20T08:00:00.000Z'), 15).toISOString()).toBe('2028-03-06T08:00:00.000Z');
  });

  it('IST midnight edge: one ms before 00:00 IST stays on the earlier IST date, 00:00 IST moves to the next', () => {
    // 2026-03-01T18:29:59.999Z = 23:59:59.999 IST on 1 March; 18:30:00.000Z = 00:00 IST on 2 March.
    expect(lockInUnlockAt(new Date('2026-03-01T18:29:59.999Z'), 15).toISOString()).toBe('2026-03-16T18:29:59.999Z');
    expect(lockInUnlockAt(new Date('2026-03-01T18:30:00.000Z'), 15).toISOString()).toBe('2026-03-16T18:30:00.000Z');
  });

  it('equals + n × 86 400 000 ms on a DST host too (America/New_York, across the March DST change)', () => {
    process.env['TZ'] = 'America/New_York';
    // 15 days from 1 March 12:00 UTC crosses 8 March (US DST starts). A local-time `setDate` form would land 1 h early here.
    const entered = new Date('2026-03-01T12:00:00.000Z');
    expect(lockInUnlockAt(entered, 15).getTime()).toBe(entered.getTime() + 15 * DAY);
    // Proof the zone really is in effect (the old local-time form DOES differ on this host):
    const local = new Date(entered.getTime());
    local.setDate(local.getDate() + 15);
    expect(local.getTime()).toBe(entered.getTime() + 15 * DAY - 3_600_000);
  });

  it('equals + n × 86 400 000 ms on a UTC host and on an Asia/Kolkata host', () => {
    const entered = new Date('2026-03-01T12:00:00.000Z');
    for (const tz of ['UTC', 'Asia/Kolkata']) {
      process.env['TZ'] = tz;
      expect(lockInUnlockAt(entered, 15).getTime()).toBe(entered.getTime() + 15 * DAY);
    }
  });
});

describe('isLockInDue (Story 3.14 AC2) — the instant itself counts', () => {
  const unlock = new Date('2026-06-16T10:15:30.123Z');
  it('unlock − 1 ms: not due', () => {
    expect(isLockInDue(unlock, new Date(unlock.getTime() - 1))).toBe(false);
  });
  it('unlock: due', () => {
    expect(isLockInDue(unlock, new Date(unlock.getTime()))).toBe(true);
  });
  it('unlock + 1 ms: due', () => {
    expect(isLockInDue(unlock, new Date(unlock.getTime() + 1))).toBe(true);
  });
});
