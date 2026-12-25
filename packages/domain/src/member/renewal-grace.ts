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
// ⛔ The fee switch is not read here: the validity service composes this module (through `renewal-read.ts`) and may not read a flag
// (`governance_boundary.yaml`) — which is why the end lives on the event.

import { and, desc, eq, lte } from 'drizzle-orm';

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
