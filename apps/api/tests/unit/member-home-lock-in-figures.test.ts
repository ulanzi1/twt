// Story 3.14 (AC2, Task 1.3) — the Home widget's "0 days remaining" is shown exactly when the lock-in expiry tick
// treats the lock-in as due. Pinned through the HANDLER's own computation (`lockInClockFigures`), against the
// domain's `isLockInDue` — so a change to either side's arithmetic fails here.

import { member } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { lockInClockFigures } from '../../src/modules/member-home/handlers.js';

const DAY = 86_400_000;
const clock = { enteredAt: new Date('2026-06-01T10:15:30.123Z'), lockInDaysAtJoin: 15 };
const unlock = new Date('2026-06-16T10:15:30.123Z');

describe('lockInClockFigures (Story 3.14 AC2) — daysRemaining === 0 ⇔ isLockInDue', () => {
  it('the widget date is the shared unlock instant', () => {
    expect(lockInClockFigures(clock, clock.enteredAt).unlockDate.toISOString()).toBe(unlock.toISOString());
    expect(member.lockInUnlockAt(clock.enteredAt, clock.lockInDaysAtJoin).toISOString()).toBe(unlock.toISOString());
  });

  for (const [label, offset] of [
    ['unlock − 1 ms', -1],
    ['unlock', 0],
    ['unlock + 1 ms', 1],
    ['unlock − 1 day', -DAY],
    ['entry', -15 * DAY],
  ] as const) {
    it(`${label}: 0 days remaining exactly when due`, () => {
      const now = new Date(unlock.getTime() + offset);
      const { daysRemaining } = lockInClockFigures(clock, now);
      const due = member.isLockInDue(member.lockInUnlockAt(clock.enteredAt, clock.lockInDaysAtJoin), now);
      expect(daysRemaining === 0).toBe(due);
    });
  }

  it('one ms early still shows 1 day; at the instant it shows 0', () => {
    expect(lockInClockFigures(clock, new Date(unlock.getTime() - 1)).daysRemaining).toBe(1);
    expect(lockInClockFigures(clock, unlock).daysRemaining).toBe(0);
  });
});
