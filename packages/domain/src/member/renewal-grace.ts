// When does a member's grace END? — Story 3.17a (Task 2; AC1, AC2, AC5). ⭐ THE ONE DEFINITION, beside `membership-year.ts`.
//
// ── The rule (`2026-11-27-515` Q3 A; `2026-12-25-641` DL1 A, DL2 A; `2026-12-25-642` PQ1 (a) A, (b) A) ─────────────────────────────────
// The end is RECORDED on the `member.grace_entered` event (`payload.grace_ends_at`) by the renewal tick that starts the grace:
//   · PAID, graced on the on-time nightly run (P + 1 d ≤ now < P + 2 d)  ⇒ P + 91 d — the dates a renewing member always had;
//   · PAID, graced later (the year ended while the fee was optional, the job was down, the lock-in outlasted the year) ⇒ now + 90 d;
//   · NEVER PAID (their first year included)                              ⇒ now + 90 d.
// ⛔ "Since when has the fee been required" is computed nowhere: the days count from the member's OWN entry.
//
// The EFFECTIVE end is the LATER of the latest recorded end and P + 91 d. An event without the field (every one written before this
// story) reads P + 91 d; a member who paid while in grace is never lapsed on the old end. Neither value ⇒ null: ⛔ lapsed — the tick
// counts and alarms it (fail toward the member).
//
// ⭐ Story 6.39c (DL3) — it also holds the two halves of "a payment has already returned them to `active`": `paidSinceGraceSql` (moved here
// from `renewal-scheduler.ts`) and `paymentOutranksLapse`. Two readers use them: the nightly tick (as of its own run) and the claim's lapse
// check (`lapse-at-death.ts`, as of the day of death). ⛔ The scheduler cannot be their home: it imports `claim/death-report-lock.ts`, so the
// claim side importing it would close a runtime cycle the typecheck cannot see.
//
// ⭐ Story 6.39d (`2026-12-29-718` DL2; `2026-12-29-719` Q1 A, Q2 A) — it also answers what a payment the BANK shows arrived before a death, but
// which was entered only after it, would have bought: `bankPaymentCoversDeath` and `lapseDayAfterPaidThrough`. ⛔ `paymentOutranksLapse` for that: it
// is right for a job that runs every night, and wrong when asked once about a past date (it says lapsed in the next grace, and covered 17 months on).
//
// ⛔ The fee switch is not read here: the validity service composes this module (through `renewal-read.ts`) and may not read a flag
// (`governance_boundary.yaml`) — which is why the end lives on the event.

import { and, desc, eq, lte } from 'drizzle-orm';

import { type CalendarDateString, addCalendarDays, istDateOf } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import { addUtcDays } from './membership-year.js';

/** An on-time grace ends this many days past P (PRD FR-1A line 249: Day +91). ⭐ The one home (it was defined twice before 3.17a). */
export const GRACE_END_OFFSET_DAYS = 91;
/** A grace that starts late, or for a member who never paid, lasts this many days from the night it starts. */
export const LATE_GRACE_DAYS = 90;
/** The on-time nightly run: P + 1 d (inclusive) to P + 2 d (exclusive). */
const GRACE_START_OFFSET_DAYS = 1;
const ON_TIME_BAND_END_OFFSET_DAYS = 2;

/**
 * The end of a grace that STARTS at `now` (AC1), or null when none starts yet (paid, `now < P + 1 d`). The caller has already
 * decided that the member is `active`, has an anchor and is in a Pariwar where the fee is required. Pure.
 */
export function graceEndFor(input: { readonly paidThrough: Date | null; readonly now: Date }): Date | null {
  const { paidThrough, now } = input;
  if (paidThrough !== null) {
    if (now.getTime() < addUtcDays(paidThrough, GRACE_START_OFFSET_DAYS).getTime()) return null;
    if (now.getTime() < addUtcDays(paidThrough, ON_TIME_BAND_END_OFFSET_DAYS).getTime()) {
      return addUtcDays(paidThrough, GRACE_END_OFFSET_DAYS);
    }
  }
  return addUtcDays(now, LATE_GRACE_DAYS);
}

/** The LATER of the recorded end and P + 91 d; null when neither exists (AC2). Pure. */
export function effectiveGraceEnd(input: { readonly paidThrough: Date | null; readonly recordedGraceEnd: Date | null }): Date | null {
  const byYear = input.paidThrough === null ? null : addUtcDays(input.paidThrough, GRACE_END_OFFSET_DAYS);
  const recorded = input.recordedGraceEnd;
  if (byYear === null) return recorded;
  if (recorded === null) return byYear;
  return recorded.getTime() > byYear.getTime() ? recorded : byYear;
}

/** `payload.grace_ends_at` as a Date; null when absent or unreadable (the reader stays total — the schema guards every append). Pure. */
export function graceEndsAtOf(payload: unknown): Date | null {
  if (typeof payload !== 'object' || payload === null) return null;
  const raw = (payload as { grace_ends_at?: unknown }).grace_ends_at;
  if (typeof raw !== 'string') return null;
  const at = new Date(raw);
  return Number.isNaN(at.getTime()) ? null : at;
}

/**
 * The recorded end on the member's LATEST `member.grace_entered` (highest `event_version`) as of `at`; `at = null` is UNBOUNDED (the
 * tick's form). ⛔ An older event's end when the latest carries none. The bound is `occurred_at <= at`, the SAME one
 * `getMemberStateAt` replays with, so the state and the end always see the same events.
 */
export async function readLatestGraceEnd(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  at: Date | null,
): Promise<Date | null> {
  const rows = await db
    .select({ payload: eventsLog.payload })
    .from(eventsLog)
    .where(
      and(
        eq(eventsLog.pariwarId, pariwarId),
        eq(eventsLog.streamId, memberId),
        eq(eventsLog.eventType, 'member.grace_entered'),
        at === null ? undefined : lte(eventsLog.occurredAt, at),
      ),
    )
    .orderBy(desc(eventsLog.eventVersion))
    .limit(1);
  return graceEndsAtOf(rows[0]?.payload);
}

/**
 * ⭐ Story 3.17a code review (`2026-12-25-647` item 1) — TRUE when a stored payment is newer than the member's LATEST
 * `member.grace_entered`. A payment made since the grace began returns a member to `active`; one still in grace or lapsed
 * despite it has lost that event. It catches what "paid through a date not yet reached" cannot: the date passed before this
 * run, or there is no anchor. No `grace_entered` ⇒ FALSE. The ONE definition: the tick's scan, the candidate's own read and (⭐ Story
 * 6.39c) the lapse at a death use it.
 * `member` / `pariwar` / `before` are column references or bind placeholders — never values.
 *
 * ⭐ Story 6.39c — `before` (optional) asks the question as of a past instant: only payments AND only graces strictly before it. Both are
 * bounded: a grace the job wrote after the death would otherwise hide a payment made before it. Omitted ⇒ unbounded (the tick's form).
 */
export function paidSinceGraceSql(member: string, pariwar: string, before?: string): string {
  const paidBound = before === undefined ? '' : ` AND r2.paid_at < ${before}`;
  const graceBound = before === undefined ? '' : ` AND eg.occurred_at < ${before}`;
  return `EXISTS (
    SELECT 1 FROM vyawastha_shulk_receipts r2
     WHERE r2.member_id = ${member} AND r2.pariwar_id = ${pariwar}${paidBound}
       AND r2.paid_at > (SELECT eg.occurred_at FROM events_log eg
                          WHERE eg.stream_id = ${member} AND eg.event_type = 'member.grace_entered'${graceBound}
                          ORDER BY eg.event_version DESC LIMIT 1))`;
}

/**
 * Has a payment already returned a member recorded as in grace or lapsed to `active`, as of `at`? Paid through a date not yet reached, or
 * paid since their grace began (`-647`). The tick's `restore`, and (⭐ Story 6.39c) "paying before the death restores the member"
 * (`2026-12-25-644` F1 A) when the payment's event is missing. Pure.
 */
export function paymentOutranksLapse(input: {
  readonly paidThrough: Date | null;
  readonly at: Date;
  readonly paidSinceGrace: boolean;
}): boolean {
  return input.paidSinceGrace || (input.paidThrough !== null && input.at.getTime() < input.paidThrough.getTime());
}

/**
 * ⭐ Story 6.39d (DL2) — the IST day on which the nightly job would have written the lapse, had every payment been entered in time: the day after the
 * grace of the last paid year ends (P + 91 d, `effectiveGraceEnd` with no recorded end). The job runs at 3 in the morning, so it writes the lapse the day
 * AFTER the end; for a year that ends between midnight and 3 this gives one day more than the job would. Pure.
 */
export function lapseDayAfterPaidThrough(paidThrough: Date): CalendarDateString {
  return addCalendarDays(istDateOf(addUtcDays(paidThrough, GRACE_END_OFFSET_DAYS)), 1);
}

/**
 * ⭐ Story 6.39d (DL2) — does a payment the bank shows arrived before the day of death cover that day? "The payment buys what it would have bought":
 *   · with a membership year, the year `paidThrough` ends (the fold of ALL the member's payments, this one included) and the three months after it. A death
 *     ON the day of the lapse is covered (`2026-12-26-656` item 1);
 *   · with no membership year yet (the identity was never confirmed), only a payment that arrived after the member's latest grace began.
 * Pure. The caller has established that the member had lapsed and that `paidAt` is before the day of death.
 */
export function bankPaymentCoversDeath(input: {
  readonly paidThrough: Date | null;
  readonly paidAt: Date;
  readonly latestGraceEnteredAt: Date | null;
  readonly deathDate: CalendarDateString;
}): boolean {
  if (input.paidThrough === null) {
    return input.latestGraceEnteredAt !== null && input.paidAt.getTime() > input.latestGraceEnteredAt.getTime();
  }
  return input.deathDate <= lapseDayAfterPaidThrough(input.paidThrough);
}
