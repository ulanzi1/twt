// Had the membership LAPSED when the member died? — Story 6.39c (Task 1; AC1, DL1–DL3).
//
// ── The rule (`2026-12-25-644` F1 A; `2026-12-26-656` Q1 (a) A, (b) B, (c) A) ──────────────────────────────────────────────────────────
// Take the member's state at 00:00 IST on the DAY OF DEATH: replay the events recorded strictly before that moment. If it is
// `lapsed-unpaid`, and no payment before that moment had already returned them to `active`, the membership had lapsed. One line answers
// every same-day question: whatever happened ON the day of death counts as after it — a lapse (the certificate has no time, so nobody can
// show it came first), a payment, and the fee being made optional again.
//
//   · ⛔ `members.state`, ⛔ the state at filing: the nightly job goes on after a death (`-589`), so today's state proves nothing.
//   · ⛔ A lapse date worked out from the paid-through date: the 90 days run from the night the app starts them (`2026-12-25-642` Q1), so the
//     RECORDED `member.grace_expired` decides. The job ran late ⇒ the lapse is late ⇒ a death before it is ⛔ after a lapse.
//   · The receipts are read too: a payment can be stored without its event (`-647`), and "paying before the death restores the member".
//     The test is the nightly job's own (`renewal-grace.ts`), ⛔ a second one.
//   · ⛔ The fee switch: the recorded events say what happened.
//
// The answer for one date of death never changes (`occurred_at` and `paid_at` are server times), so the certificate review a membership
// check names is enough to tell a stale answer.
//
// ⛔ Import `renewal-scheduler.ts` here (it imports the claim module — a runtime cycle). ⛔ Log or store the date of death: the caller opens
// it, and passes the calendar day in.

import { and, asc, eq, lt } from 'drizzle-orm';
import type pg from 'pg';

import { type CalendarDateString, addCalendarDays, istDateOf, istMidnightAt } from '../cycle-calendar/holiday-resolver.js';
import { bindScopedDb } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { eventsLog } from '../schema/events_log.js';
import { getMembershipYear } from './membership-year.js';
import { paidSinceGraceSql, paymentOutranksLapse } from './renewal-grace.js';
import { type MemberLifecycleState, replayMemberState } from './state.js';

/** The Panel's limit 4 (`2026-12-25-642` Q6 B): *"The member died within 90 days of the lapse."* Day 90 is within. */
export const LAPSE_EXCEPTION_WINDOW_DAYS = 90;

const DAY_MS = 24 * 60 * 60 * 1000;

export type LapseAtDeath =
  | { readonly kind: 'not_lapsed' }
  | {
      readonly kind: 'lapsed';
      /** The `member.grace_expired` that caused the lapse — the key every trustee decision is kept under (DL5). */
      readonly graceExpiredEventId: string;
      /** Its IST calendar day. */
      readonly lapsedOn: CalendarDateString;
      /** Whole calendar days from `lapsedOn` to the day of death (≥ 1). */
      readonly daysFromLapseToDeath: number;
      /** Within the Panel's 90 days, day 90 included. */
      readonly within90Days: boolean;
    }
  /** The record cannot answer (⛔ a guess): the check cannot be recorded. */
  | { readonly kind: 'unreadable' };

/** Does this state need the lapse question answered? Exhaustive: a new lifecycle state must be given an answer here. */
function lapseQuestionFor(state: MemberLifecycleState): 'lapsed' | 'not_lapsed' | 'unreadable' {
  switch (state) {
    case 'lapsed-unpaid':
      return 'lapsed';
    // Not joined, not paid or still waiting: the fee and wait halves judge these. A refusal here would block THEIR refusal.
    case 'pending-kyc':
    case 'pending-fee':
    case 'pending-valid':
    case 'lock-in':
    case 'active':
    case 'active-in-grace':
      return 'not_lapsed';
    // The claim door refuses both.
    case 'withdrawn':
    case 'anonymized':
      return 'unreadable';
    default: {
      const never: never = state;
      return never;
    }
  }
}

/**
 * Read whether the member's membership had lapsed on `deathDate` (an IST calendar day) — see the header. Runs on the caller's scoped
 * client; every read carries the explicit `pariwar_id`. ⛔ Writes, ⛔ locks.
 */
export async function readLapseAtDeath(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  memberId: MemberId,
  deathDate: CalendarDateString,
): Promise<LapseAtDeath> {
  const db = bindScopedDb(client);
  const bound = istMidnightAt(deathDate);

  // ⛔ `getMemberStateAt`: its bound is inclusive, and an event AT 00:00 on the day of death counts as after it.
  const events = await db
    .select()
    .from(eventsLog)
    .where(and(eq(eventsLog.pariwarId, pariwarId), eq(eventsLog.streamId, memberId), lt(eventsLog.occurredAt, bound)))
    .orderBy(asc(eventsLog.eventVersion));
  const question = lapseQuestionFor(replayMemberState(events));
  if (question !== 'lapsed') return { kind: question };

  // The year's own bound includes its instant (to the millisecond), so ask as of 1 ms before.
  const { paidThrough } = await getMembershipYear(db, pariwarId, memberId, new Date(bound.getTime() - 1));
  const { rows } = await client.query<{ paid_since_grace: boolean }>(
    `SELECT ${paidSinceGraceSql('$1::uuid', '$2::uuid', '$3::timestamptz')} AS paid_since_grace`,
    [memberId, pariwarId, bound],
  );
  if (paymentOutranksLapse({ paidThrough, at: bound, paidSinceGrace: rows[0]!.paid_since_grace })) return { kind: 'not_lapsed' };

  // Lapsed twice ⇒ the later lapse decides.
  const lapse = events.filter((e) => e.eventType === 'member.grace_expired').at(-1);
  if (lapse === undefined) return { kind: 'unreadable' }; // unreachable: only this event leads to `lapsed-unpaid`
  const lapsedOn = istDateOf(lapse.occurredAt);
  return {
    kind: 'lapsed',
    graceExpiredEventId: lapse.eventId,
    lapsedOn,
    daysFromLapseToDeath: Math.round((bound.getTime() - istMidnightAt(lapsedOn).getTime()) / DAY_MS),
    within90Days: deathDate <= addCalendarDays(lapsedOn, LAPSE_EXCEPTION_WINDOW_DAYS),
  };
}
