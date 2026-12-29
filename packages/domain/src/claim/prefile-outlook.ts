// What the Trust's records say BEFORE a family files — Story 6.41 (Task 3.3; `2026-12-28-698` item 3, Q3 D; `2026-12-30-726` items 9 to 11).
//
// The Panel: *"Words only when our records show a problem. … When our records show no problem, nothing is said."* So this answers ONE question, for a member and
// the date of death the caller gave: is there something to prepare the family for, and which of the three approved lines is it?
//
// ── A problem = the FIRST that applies, in the approval check's own order, by its own rules ───────────────────────────────────────────────────
//   1. the joining fee is recorded on the day of death or later; 2. the death fell within the joining wait; 3. the membership had lapsed, with ⛔ exception a
//   State Trustee allowed for that lapse.
//   · A record that cannot be read is ⛔ a problem: nothing is said (the officer's check cannot be recorded either).
//   · ⚠ From the app's records ALONE. The officer may also have the bank's date for a payment (6.39a, 6.39d); before filing there is ⛔ claim, so ⛔ such
//     record. A family can therefore hear "had lapsed" and be cleared later: the approved line "Our records may be wrong" covers it (DL9).
//   · A person who joined WITHOUT paying (Submit) on that day or later: a problem with ⛔ line of its own (DL11) — the fee line would suggest they owed one.
//
// ── ⭐ Nothing is said, whatever the records show (DL10) ──────────────────────────────────────────────────────────────────────────────────────
//   · when filing now would ⛔ start a new request: the claim door refuses, a re-file needs staff's word, a request is open, or the death's payment is
//     committed — *"We can file this request for support now"* would be untrue;
//   · when this death already has a refused request, or one under appeal: the general line is read to ANY caller and would tell a stranger that the refusal was
//     about the membership, which `-698` item 1 holds back. ⚠ Built so until the Panel answers (the story's PQ3).
//
// ⛔ Locks, ⛔ writes, ⛔ decrypts. The filing itself judges everything again under its lock; this only decides what is READ OUT. ⛔ Log or store the date.
// ⛔ Import `renewal-scheduler.ts` (it imports the claim module — a runtime cycle).

import { and, eq, inArray } from 'drizzle-orm';
import type pg from 'pg';

import type { CalendarDateString } from '../cycle-calendar/holiday-resolver.js';
import { bindScopedDb, type Db } from '../db.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { readLapseAtDeath } from '../member/lapse-at-death.js';
import { claims } from '../schema/claims.js';
import { compareFeeCalendarDateWithDeathDate, feeDateOf } from './fee-death-date.js';
import { getConvergenceCandidate, mustPassClaimDoor } from './icp.js';
import { resolveClaimIntakeDoor } from './intake-door.js';
import { compareDeathWithJoiningWait } from './joining-wait.js';
import { readCountedLapseDecision } from './lapse-exception-read.js';
import { MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES } from './membership-check-approval.js';
import { readJoiningAct, readJoiningWaitLength, REFUSED_OR_UNDER_APPEAL_STATES } from './membership-check-read.js';
import { readPaymentCommittedClaimOfDeath } from './one-payment-per-death.js';
import { assertRefileAllowed, RefileRequiresConfirmationError } from './refile-guard.js';

/** The three approved lines (`prefile_helpline.*`). */
export const PREFILE_PROBLEMS = ['joining_fee', 'joining_wait', 'lapse'] as const;
export type PrefileProblem = (typeof PREFILE_PROBLEMS)[number];

export type PrefileOutlook =
  /** Nothing is read out. ⛔ The reason is ⛔ returned: the page says the same in every case. */
  | { readonly kind: 'nothing' }
  /** `problem: null` — something needs checking, but ⛔ approved line says what (DL11). */
  | { readonly kind: 'needs_checking'; readonly problem: PrefileProblem | null };

const NOTHING: PrefileOutlook = { kind: 'nothing' };

/** Would filing now start a NEW request, for a death that has ⛔ refused one? The intake's own readers, in its order (`tryConverge`), then DL10's fifth case. */
async function wouldStartFirstRequest(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean> {
  if ((await mustPassClaimDoor(db, pariwarId, memberId)) && (await resolveClaimIntakeDoor(db, memberId)).kind === 'refused') return false;
  if ((await getConvergenceCandidate(db, pariwarId, memberId)) !== undefined) return false;
  try {
    await assertRefileAllowed(db, pariwarId, memberId);
  } catch (err) {
    if (err instanceof RefileRequiresConfirmationError) return false;
    throw err;
  }
  if ((await readPaymentCommittedClaimOfDeath(db, pariwarId, memberId)) !== null) return false;
  const refused = await db
    .select({ id: claims.claimCaseId })
    .from(claims)
    .where(and(eq(claims.pariwarId, pariwarId), eq(claims.deceasedMemberId, memberId), inArray(claims.currentState, [...REFUSED_OR_UNDER_APPEAL_STATES])))
    .limit(1);
  return refused.length === 0;
}

/** What the records show for `(member, day of death)` — see the header. On the caller's scoped client. @throws on a date that is ⛔ a real calendar day. */
export async function readPrefileOutlook(client: pg.PoolClient, pariwarId: PariwarId, memberId: MemberId, deathDate: CalendarDateString): Promise<PrefileOutlook> {
  const db = bindScopedDb(client);
  if (!(await wouldStartFirstRequest(db, pariwarId, memberId))) return NOTHING;

  const act = await readJoiningAct(db, pariwarId, memberId);
  if (act === null) return NOTHING;
  const joinedOn = feeDateOf(act.kind === 'paid' ? act.receipt.paidAt : act.occurredAt);
  if (MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES.includes(compareFeeCalendarDateWithDeathDate(joinedOn, deathDate))) {
    return { kind: 'needs_checking', problem: act.kind === 'paid' ? 'joining_fee' : null };
  }

  const wait = await readJoiningWaitLength(db, pariwarId, memberId, act.eventVersion);
  if (wait === null) return NOTHING;
  if (compareDeathWithJoiningWait(joinedOn, wait.lengthDays, deathDate) === 'within_wait') return { kind: 'needs_checking', problem: 'joining_wait' };

  const lapse = await readLapseAtDeath(client, pariwarId, memberId, deathDate);
  if (lapse.kind !== 'lapsed') return NOTHING;
  // As the officer's check asks it: an exception exists only within the Panel's 90 days.
  const decision = lapse.within90Days ? await readCountedLapseDecision(db, pariwarId, memberId, lapse.graceExpiredEventId) : null;
  return decision?.decision === 'allowed' ? NOTHING : { kind: 'needs_checking', problem: 'lapse' };
}
