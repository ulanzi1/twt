// The JOINING-WAIT half of the membership check (Story 6.39b, Task 2.1; DL5; N1; AC2).
//
// `2026-11-28-527` Q1 A (Trustee-ratified): *"the wait applies to claims … the system compares the date of death with the
// end of the person's wait, staff record it, and no drive opens"*. Q2 A: *"Covered for a death from 16 March — 15 full days
// after the day of joining"* (joined 1 March, a 15-day wait); *"A death on 15 March or before is within the wait."*
//
//   · the JOINING day is the calendar day the fee half already compares (N1 — `chooseFeeDate(...).feeDate` for a payer,
//     `feeDateOf(occurredAt)` for a Submit-joiner); the caller passes it — this file never reads an instant (TR5);
//   · the LENGTH is the member's own `lock_in_days_at_join`, fixed when they joined (`-535` item 5) — the caller reads it;
//   · covered iff `deathDate >= joinDay + length`; within the wait otherwise (the day of death counts as after the wait's
//     last day, as the fee rule counts it after the payment — `-473` Q1 B).
//
// ⭐ IMPORT-FREE but for `holiday-resolver.ts` (itself zero imports) — the handler, the tests and any module graph reach it
// without drizzle or `db.ts`. ⛔ It is NOT in the gate leaf (`membership-check-approval.ts`): the gate reads the recorded
// OUTCOME, never a date (TR6). Kept OUT of `fee-death-date.ts` — one rule per file.

import { type CalendarDateString, addCalendarDays, isRealCalendarDate } from '../cycle-calendar/holiday-resolver.js';

/** ⚠ LOCKSTEP with `MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES` (schema/claim_membership_checks.ts) — the same two. */
export type JoiningWaitOutcome = 'wait_completed' | 'within_wait';

function assertJoiningWaitInputs(fn: string, joinDay: CalendarDateString, lengthDays: number): void {
  if (!isRealCalendarDate(joinDay)) {
    throw new Error(`${fn}: the joining day is not a real YYYY-MM-DD calendar date`);
  }
  // `addCalendarDays` accepts 0 and negatives (G9) — a wait is at least one whole day.
  if (!Number.isInteger(lengthDays) || lengthDays < 1) {
    throw new Error(`${fn}: the wait's length must be a positive whole number of days, got ${String(lengthDays)}`);
  }
}

/** The first day a death is covered: the joining day + the wait's length (`-527` Q2 A: 1 March + 15 ⇒ 16 March). */
export function firstCoveredDay(joinDay: CalendarDateString, lengthDays: number): CalendarDateString {
  assertJoiningWaitInputs('firstCoveredDay', joinDay, lengthDays);
  return addCalendarDays(joinDay, lengthDays);
}

/** The wait's LAST day — the day before the first covered day (1 March + 15 ⇒ 15 March). Shown to staff. */
export function lastDayOfJoiningWait(joinDay: CalendarDateString, lengthDays: number): CalendarDateString {
  assertJoiningWaitInputs('lastDayOfJoiningWait', joinDay, lengthDays);
  return addCalendarDays(joinDay, lengthDays - 1);
}

/**
 * THE rule (DL5): did the death fall within the member's joining wait? Two `YYYY-MM-DD` strings compare as strings.
 *
 * @throws when either date is not a real calendar date, or the length is not a positive whole number — a programming
 *   error: the handler refuses an unreadable death date and an unreadable length (409) BEFORE calling.
 */
export function compareDeathWithJoiningWait(
  joinDay: CalendarDateString,
  lengthDays: number,
  deathDate: CalendarDateString,
): JoiningWaitOutcome {
  assertJoiningWaitInputs('compareDeathWithJoiningWait', joinDay, lengthDays);
  if (!isRealCalendarDate(deathDate)) {
    throw new Error('compareDeathWithJoiningWait: the death date is not a real YYYY-MM-DD calendar date');
  }
  return deathDate >= addCalendarDays(joinDay, lengthDays) ? 'wait_completed' : 'within_wait';
}
