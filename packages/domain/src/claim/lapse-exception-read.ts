// A TRUSTEE'S decision on a lapse — the READS, and the two guards that keep others from deciding first (Story 6.39c, Tasks 3.5, 4.3, 4.7, 4.9;
// DL5, DL7–DL9a; AC4, AC5, AC8, AC10). Transport-free. ⛔ Nothing here is decrypted, and ⛔ a date of death is read: every condition is asked of the
// recorded membership check.
//
// ── Who decides (DL7, DL9) ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
//   · WAY 1, `appeal` — the family's open appeal, at stage 1, when the standing refusal is about the lapse: its reason is `lapsed_before_death`, or it is
//     the R9 panel's or a general one (`other`, `standing_not_met`) and the membership check says lapsed. The ordinary reviewers are refused there
//     (`trusteeDecidesAppeal` — the ONE answer: stage 1, the appeal page, Trustee-Lite and the trustee's list all ask it).
//   · WAY 2, `after_appeal` — the family's one appeal is spent (it won, on another refusal), and only now a lapse within 90 days is found with no
//     decision yet (`2026-12-26-656` Q3 (a) A: *"A trustee still looks at it once"*). Until then nobody ends the claim for it.
//
// ⚠ THE STATES OF WAY 2 are the final vote's own votable states, ⛔ `reversed` alone (DL9's words, written before Story 6.22c landed): a claim back from a won
// appeal and then approved at the final vote goes to `verifier_approved` when a nominee is found to have taken part (`nominee-vote-undo.ts`). Held for the
// trustee there but closed to them, it would wait for good. The hold (`assertLapseDecidedBeforeRefusal`) and the way in share ONE list.

import { type SQL, and, desc, eq, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, ClaimLapseExceptionId, ClaimMembershipCheckId, MemberId, PariwarId } from '../ids/index.js';
import { clampLimit } from '../pagination.js';
import { claimAppeals, type ClaimAppealRow } from '../schema/claim_appeals.js';
import { claimLapseExceptions, type ClaimLapseExceptionRow, type LapseExceptionDecision } from '../schema/claim_lapse_exceptions.js';
import { claims } from '../schema/claims.js';
import type { MembershipCheckLapseOutcome } from '../schema/claim_membership_checks.js';
import { LapseExceptionUndecidedError, LapseRecheckPendingError, type MembershipCheckWaitReason, RefusalNeedsMembershipCheckError } from './errors.js';
import {
  GENERAL_DENIAL_REASON_CODES,
  type MembershipCheckApprovalState,
  countedLapseDecisionsSql,
  membershipCheckApprovalState,
  readMembershipCheckFacts,
  resolveMembershipCheckApprovalState,
} from './membership-check-approval.js';
import { readJoiningAct, readJoiningWaitLength, readStandingRefusal } from './membership-check-read.js';
import { CLAIM_REVIEW_WINDOW_STATES } from './review-window.js';

/** Way 2's states — `TRUSTEE_VOTABLE_STATES` (a unit test pins them equal; importing it would close a cycle). See the header. */
export const LAPSE_AFTER_APPEAL_STATES = ['verifier_approved', 'reversed', 'state_trustee_freeze'] as const;

// ── "Is there a decision?" (DL5) ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface CountedLapseDecision {
  readonly exceptionId: ClaimLapseExceptionId;
  readonly claimCaseId: ClaimId;
  readonly decision: 'allowed' | 'refused';
  readonly decidedAt: Date;
  readonly decidedByDisplay: string;
}

/** The decision that counts for a lapse, by DL5's one key — or `null`. An `allowed` one wins (⛔ both can stand; defensive), then the first made. */
export async function readCountedLapseDecision(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
  graceExpiredEventId: string,
): Promise<CountedLapseDecision | null> {
  const result = await db.execute<{ exception_id: string; claim_case_id: string; decision: 'allowed' | 'refused'; decided_at: Date | string; decided_by_display: string }>(sql`
    SELECT led_d.exception_id, led_d.claim_case_id, led_d.decision, led_d.decided_at, led_d.decided_by_display
      ${countedLapseDecisionsSql({
        pariwarId: sql`${pariwarId}::uuid`,
        deceasedMemberId: sql`${deceasedMemberId}::uuid`,
        graceExpiredEventId: sql`${graceExpiredEventId}::uuid`,
      })}
     ORDER BY (led_d.decision = 'allowed') DESC, led_d.decided_at ASC, led_d.exception_id ASC
     LIMIT 1
  `);
  const row = result.rows?.[0];
  if (!row) return null;
  return {
    exceptionId: row.exception_id as ClaimLapseExceptionId,
    claimCaseId: row.claim_case_id as ClaimId,
    decision: row.decision,
    decidedAt: new Date(row.decided_at),
    decidedByDisplay: row.decided_by_display,
  };
}

// ── "Did a trustee send this check back?" (DL8a) ─────────────────────────────────────────────────────────────────────────────────────────

/**
 * DL8a — the claim's LIVE membership check is one a trustee sent back (*"the dates look wrong"*). ONE fragment over a caller's own claim columns: the
 * guard below and the District Admin's correction queue (`correction-queue-read.ts`) both use it. A new check, even with the same result, ends it.
 */
export function lapseRecheckPendingSql(pariwarId: SQL, claimCaseId: SQL): SQL {
  return sql`EXISTS (
    SELECT 1
      FROM claim_lapse_exceptions lrp_e
      JOIN claim_membership_checks lrp_c ON lrp_c.pariwar_id = lrp_e.pariwar_id AND lrp_c.check_id = lrp_e.membership_check_id
     WHERE lrp_e.pariwar_id = ${pariwarId}
       AND lrp_e.claim_case_id = ${claimCaseId}
       AND lrp_e.decision = 'check_again'
       AND lrp_c.superseded_at IS NULL
  )`;
}

export async function isLapseRecheckPending(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<boolean> {
  const result = await db.execute<{ pending: boolean }>(
    sql`SELECT ${lapseRecheckPendingSql(sql`${pariwarId}::uuid`, sql`${claimCaseId}::uuid`)} AS pending`,
  );
  return result.rows?.[0]?.pending === true;
}

/**
 * ⭐ `2026-12-26-669`, widened by `2026-12-27-672` — the family WON its appeal and the claim, short of the final vote, is ⛔ good news yet: the card says it is
 * being looked at (DL8 and the ordinary reviewers mark the appeal `reversed`; nothing is approved). Two cases:
 *   · a trustee sent this claim's check back — until the claim is approved or refused, whatever was answered since;
 *   · the live check says the membership had lapsed and no allowed exception excuses it (within 90 days or over; a stale check too) — so the family is
 *     ⛔ told "Good news" while a trustee decides, or after a "no" the final vote has yet to act on. An allowed exception (within 90 days only: over 90 none
 *     is possible) brings "Good news" back.
 * The words themselves are the Panel's: *"The review line, as built now."* (`2026-12-28-698` item 4, Q4 A).
 */
export async function isWonAppealStillUnderReview(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string },
): Promise<boolean> {
  if (!(LAPSE_AFTER_APPEAL_STATES as readonly string[]).includes(claim.currentState)) return false;
  const [appeal] = await db
    .select({ status: claimAppeals.status })
    .from(claimAppeals)
    .where(and(eq(claimAppeals.pariwarId, pariwarId), eq(claimAppeals.claimCaseId, claim.claimCaseId)))
    .limit(1);
  if (appeal?.status !== 'reversed') return false;
  const [sentBack] = await db
    .select({ id: claimLapseExceptions.exceptionId })
    .from(claimLapseExceptions)
    .where(and(eq(claimLapseExceptions.pariwarId, pariwarId), eq(claimLapseExceptions.claimCaseId, claim.claimCaseId), eq(claimLapseExceptions.decision, 'check_again')))
    .limit(1);
  if (sentBack !== undefined) return true;
  const facts = await readMembershipCheckFacts(db, pariwarId, claim.claimCaseId, claim.deceasedMemberId);
  const lapse = facts.liveCheck?.lapseOutcome;
  return lapse === 'lapsed_over_90_days' || (lapse === 'lapsed_within_90_days' && !facts.lapseExceptionAllowed);
}

/** S17 — the final vote may not refuse a claim for the lapse while the check is one a trustee sent back. @throws LapseRecheckPendingError */
export async function assertNoLapseRecheckPending(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<void> {
  if (await isLapseRecheckPending(db, pariwarId, claimCaseId)) throw new LapseRecheckPendingError(claimCaseId);
}

// ── "Has the claim a current check at all?" (`2026-12-26-665`) ─────────────────────────────────────────────────────────────────────────

/** The gate's answers that leave the lapse unsaid: it gives each of them ahead of `lapsed_before_death`. */
const NO_CURRENT_CHECK_ANSWERS: readonly MembershipCheckWaitReason[] = ['not_checked', 'stale', 'bank_date_recorded', 'wait_not_checked', 'lapse_not_checked'];

/**
 * ⭐ `-665` item 2 — can the District Admin record a check on this claim NOW? The claim is in the check's window, its certificate review is accepted, and the
 * member's joining act and joining wait can be read. ONE definition for everything that WAITS for a new check (this rule and the two holds of
 * `assertLapseDecidedBeforeRefusal`): where the answer is no, nothing waits, so ⛔ claim is left with no way to end.
 */
async function canRecordMembershipCheck(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly deceasedMemberId: MemberId; readonly currentState: string },
  currentAcceptedReviewId: string | null,
): Promise<boolean> {
  if (!(CLAIM_REVIEW_WINDOW_STATES as readonly string[]).includes(claim.currentState) || currentAcceptedReviewId === null) return false;
  const act = await readJoiningAct(db, pariwarId, claim.deceasedMemberId);
  return act !== null && (await readJoiningWaitLength(db, pariwarId, claim.deceasedMemberId, act.eventVersion)) !== null;
}

/**
 * ⭐ `-665` — a refusal that does not say whether the membership had lapsed waits for the membership check, wherever one can be recorded. Without this a lapsed
 * claim refused that way reaches the ordinary ladder: DL6's and DL7 (b)'s test reads the gate, and ⛔ check can be recorded once the claim is `denied`. Called
 * for the R9 panel's "no"; the general reasons come through the function below.
 *
 * @throws RefusalNeedsMembershipCheckError (→ 409 `<prefix>.membership_check_needed_to_refuse`)
 */
export async function assertMembershipCheckedBeforeRefusal(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string },
): Promise<void> {
  const facts = await readMembershipCheckFacts(db, pariwarId, claim.claimCaseId, claim.deceasedMemberId);
  const gate = resolveMembershipCheckApprovalState(facts);
  if (gate.passed || !NO_CURRENT_CHECK_ANSWERS.includes(gate.reason)) return;
  if (await canRecordMembershipCheck(db, pariwarId, claim, facts.currentAcceptedReviewId)) throw new RefusalNeedsMembershipCheckError(claim.claimCaseId);
}

/**
 * ⭐ `-665` — the same, for a denial with a general reason (`other`, `standing_not_met`): the District Admin's, the final vote and an escalation's. A specific
 * reason is ⛔ held. ⛔ The Super Admin's closure refusal. ⛔ A REVISED reason: a revision is made only on a `denied` claim, where ⛔ check can be recorded.
 */
export async function assertMembershipCheckedBeforeGeneralRefusal(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string },
  denial: { readonly outcome: string; readonly reasonCode: string | null },
): Promise<void> {
  if (denial.outcome !== 'denied' || !(GENERAL_DENIAL_REASON_CODES as readonly (string | null)[]).includes(denial.reasonCode)) return;
  await assertMembershipCheckedBeforeRefusal(db, pariwarId, claim);
}

// ── "Does a trustee decide this appeal?" (DL7) ───────────────────────────────────────────────────────────────────────────────────────────

/**
 * ⭐ DL7 — THE ONE ANSWER (AC5). Only at stage 1: nothing about a lapse gets past it. (a) The standing refusal's reason is `lapsed_before_death`; or
 * (b) the gate answers `lapsed_before_death` NOW and the standing refusal is the R9 panel's, or says `other` or `standing_not_met` — a lapse refused behind
 * another word must not reach reviewers who can make no exception. Any other refusal is judged on its own reason by the ordinary reviewers.
 */
export async function trusteeDecidesAppeal(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string },
  gate?: MembershipCheckApprovalState,
): Promise<boolean> {
  if (claim.currentState !== 'appeal_stage_1') return false;
  const standing = await readStandingRefusal(db, pariwarId, claim.claimCaseId, { whileUnderAppeal: true });
  if (standing === null) return false;
  if (standing.kind === 'membership') return standing.reason === 'lapsed_before_death';
  const state = gate ?? (await membershipCheckApprovalState(db, pariwarId, claim.claimCaseId, claim.deceasedMemberId));
  return !state.passed && state.reason === 'lapsed_before_death';
}

// ── The case, as every trustee surface reads it ──────────────────────────────────────────────────────────────────────────────────────────

export interface LapseLiveCheck {
  readonly checkId: ClaimMembershipCheckId;
  readonly lapseOutcome: MembershipCheckLapseOutcome | null;
  readonly graceExpiredEventId: string | null;
  /** ⭐ Story 6.39d — the bank-date record this check considered: the page works out the lapse with THIS record, so it never shows another day than its check. */
  readonly feeBankDateId: string | null;
  readonly decidedByActorId: string;
}

export interface LapseCase {
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  readonly currentState: string;
  readonly appeal: ClaimAppealRow | null;
  readonly liveCheck: LapseLiveCheck | null;
  /** Way 1, way 2, or `null` — nothing for a trustee to decide on this claim now. */
  readonly way: 'appeal' | 'after_appeal' | null;
  /** The decision that already counts for this lapse (DL5), on this claim or an earlier one for the same death. */
  readonly counted: CountedLapseDecision | null;
  readonly recheckPending: boolean;
}

/** The claim's live check, the columns a trustee decision needs. */
async function readLapseLiveCheck(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<LapseLiveCheck | null> {
  const result = await db.execute<{ check_id: string; lapse_outcome: MembershipCheckLapseOutcome | null; grace_expired_event_id: string | null; fee_bank_date_id: string | null; decided_by_actor_id: string }>(sql`
    SELECT mc.check_id, mc.lapse_outcome, mc.grace_expired_event_id, mc.fee_bank_date_id, mc.decided_by_actor_id
      FROM claim_membership_checks mc
     WHERE mc.pariwar_id = ${pariwarId}::uuid
       AND mc.claim_case_id = ${claimCaseId}::uuid
       AND mc.superseded_at IS NULL
  `);
  const row = result.rows?.[0];
  return row
    ? {
        checkId: row.check_id as ClaimMembershipCheckId,
        lapseOutcome: row.lapse_outcome,
        graceExpiredEventId: row.grace_expired_event_id,
        feeBankDateId: row.fee_bank_date_id,
        decidedByActorId: row.decided_by_actor_id,
      }
    : null;
}

/**
 * Read a claim as a trustee's case. The writer calls it under its locks with the row it locked; the list and the page call it unlocked. ⛔ Locks here.
 */
export async function readLapseCase(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string },
): Promise<LapseCase> {
  const [appeal] = await db
    .select()
    .from(claimAppeals)
    .where(and(eq(claimAppeals.pariwarId, pariwarId), eq(claimAppeals.claimCaseId, claim.claimCaseId)))
    .limit(1);
  const liveCheck = await readLapseLiveCheck(db, pariwarId, claim.claimCaseId);
  const counted =
    liveCheck?.graceExpiredEventId != null
      ? await readCountedLapseDecision(db, pariwarId, claim.deceasedMemberId, liveCheck.graceExpiredEventId)
      : null;
  const recheckPending = await isLapseRecheckPending(db, pariwarId, claim.claimCaseId);
  let way: LapseCase['way'] = null;
  if (appeal?.status === 'open' && (await trusteeDecidesAppeal(db, pariwarId, claim))) way = 'appeal';
  else if (!recheckPending && (await isLapseUndecidedAfterAppeal(db, pariwarId, claim, { appeal: appeal ?? null, liveCheck, counted }))) way = 'after_appeal';
  return {
    claimCaseId: claim.claimCaseId,
    deceasedMemberId: claim.deceasedMemberId,
    currentState: claim.currentState,
    appeal: appeal ?? null,
    liveCheck,
    way,
    counted,
    recheckPending,
  };
}

/**
 * What a trustee may answer on a case now — the page offers these and nothing else; the writer refuses the rest by name (`over_90_days`, `refused_before`,
 * `allowed_before`, `not_waiting`). Pure.
 */
export function lapseCaseOutcomes(c: Pick<LapseCase, 'way' | 'liveCheck' | 'counted'>): readonly LapseExceptionDecision[] {
  if (c.way === null || c.liveCheck === null) return [];
  const within90 = c.liveCheck.lapseOutcome === 'lapsed_within_90_days';
  const out: LapseExceptionDecision[] = [];
  if (within90 && c.counted?.decision !== 'refused') out.push('allowed');
  if (!within90 || c.counted?.decision !== 'allowed') out.push('refused');
  if (c.way === 'appeal') out.push('check_again');
  return out;
}

/** DL9's condition, less DL8a's wait: the appeal is spent, a lapse within 90 days holds the claim, and no decision counts. */
async function isLapseUndecidedAfterAppeal(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string },
  read: { readonly appeal: ClaimAppealRow | null; readonly liveCheck: LapseLiveCheck | null; readonly counted: CountedLapseDecision | null },
): Promise<boolean> {
  if (!(LAPSE_AFTER_APPEAL_STATES as readonly string[]).includes(claim.currentState)) return false;
  if (read.appeal?.status !== 'reversed') return false;
  // Over 90 days no exception is possible (limit 4), so there is nothing to wait for.
  if (read.liveCheck?.lapseOutcome !== 'lapsed_within_90_days' || read.counted !== null) return false;
  const gate = await membershipCheckApprovalState(db, pariwarId, claim.claimCaseId, claim.deceasedMemberId);
  return !gate.passed && gate.reason === 'lapsed_before_death';
}

/**
 * ⭐ DL9 / DL9a — with the family's appeal spent, nobody ends the claim for a lapse ahead of the trustee. Called BEFORE any write by the final vote (for the
 * reason `lapsed_before_death`), the R9 panel's "no" and the Super Admin's closure refusal with a general reason. A no-op unless the appeal was won and the
 * claim is in way 2's states. Then it holds:
 *   · while the live check is one a trustee sent back (DL8a; AC8, the R9 and closure refusals *"wait in the same way"*), whatever it said;
 *   · while it says lapsed within 90 days with ⛔ decision, and the gate says lapsed: a trustee decides first;
 *   · while it says so but is ⛔ current (a new certificate review, a bank date): a new check is recorded first — a stale check settles nothing.
 * ⚠ The two that wait for a NEW check hold only where one can be recorded (`-665` item 2): a claim R9 has routed could otherwise be ⛔ approved and ⛔ refused.
 *
 * @throws LapseRecheckPendingError / LapseExceptionUndecidedError / RefusalNeedsMembershipCheckError (→ 409)
 */
export async function assertLapseDecidedBeforeRefusal(
  db: Db,
  pariwarId: PariwarId,
  claim: { readonly claimCaseId: ClaimId; readonly deceasedMemberId: MemberId; readonly currentState: string },
): Promise<void> {
  if (!(LAPSE_AFTER_APPEAL_STATES as readonly string[]).includes(claim.currentState)) return;
  const [appeal] = await db
    .select()
    .from(claimAppeals)
    .where(and(eq(claimAppeals.pariwarId, pariwarId), eq(claimAppeals.claimCaseId, claim.claimCaseId)))
    .limit(1);
  if (appeal?.status !== 'reversed') return;
  const facts = await readMembershipCheckFacts(db, pariwarId, claim.claimCaseId, claim.deceasedMemberId);
  if (await isLapseRecheckPending(db, pariwarId, claim.claimCaseId)) {
    if (await canRecordMembershipCheck(db, pariwarId, claim, facts.currentAcceptedReviewId)) throw new LapseRecheckPendingError(claim.claimCaseId);
    return;
  }
  const liveCheck = await readLapseLiveCheck(db, pariwarId, claim.claimCaseId);
  // Over 90 days no exception is possible (limit 4), so there is nothing to wait for.
  if (liveCheck?.lapseOutcome !== 'lapsed_within_90_days' || liveCheck.graceExpiredEventId === null) return;
  if ((await readCountedLapseDecision(db, pariwarId, claim.deceasedMemberId, liveCheck.graceExpiredEventId)) !== null) return;
  const gate = resolveMembershipCheckApprovalState(facts);
  if (gate.passed) return;
  if (gate.reason === 'lapsed_before_death') throw new LapseExceptionUndecidedError(claim.claimCaseId);
  if (NO_CURRENT_CHECK_ANSWERS.includes(gate.reason) && (await canRecordMembershipCheck(db, pariwarId, claim, facts.currentAcceptedReviewId))) {
    throw new RefusalNeedsMembershipCheckError(claim.claimCaseId);
  }
}

// ── The trustees' two lists (AC10) ───────────────────────────────────────────────────────────────────────────────────────────────────────

export const LAPSE_CASES_DEFAULT_LIMIT = 25;
export const LAPSE_CASES_MAX_LIMIT = 100;

export interface WaitingLapseCase {
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  readonly way: 'appeal' | 'after_appeal';
  readonly lapseOutcome: MembershipCheckLapseOutcome;
  /** Since when a trustee has been needed: when the appeal was opened, or (way 2) when the check that found the lapse was recorded. */
  readonly waitingSince: Date;
}

/** An opaque-to-the-caller position in a list: the exact database instant (⛔ a JS `Date`, which drops the microseconds) and the row's id. */
export interface LapseListCursor {
  readonly at: string;
  readonly id: string;
}
export interface LapsePage<T> {
  readonly items: readonly T[];
  readonly next: LapseListCursor | null;
}

/**
 * The cases waiting for a trustee, longest wait first. The SQL takes a SUPERSET (an open appeal at stage 1, or a won one in way 2's states, whose live check
 * says lapsed) and `readLapseCase` gives the exact answer per row, so the list, the page and the writer can never disagree. `limit` counts real cases.
 */
export async function listWaitingLapseCases(
  db: Db,
  pariwarId: PariwarId,
  opts: { readonly limit?: number; readonly after?: LapseListCursor | null } = {},
): Promise<LapsePage<WaitingLapseCase>> {
  const limit = clampLimit(opts.limit, { default: LAPSE_CASES_DEFAULT_LIMIT, cap: LAPSE_CASES_MAX_LIMIT });
  const items: WaitingLapseCase[] = [];
  let after = opts.after ?? null;
  for (;;) {
    const result = await db.execute<{ claim_case_id: string; deceased_member_id: string; current_state: string; lapse_outcome: MembershipCheckLapseOutcome; since: string }>(sql`
      SELECT * FROM (
        SELECT c.claim_case_id, c.deceased_member_id, c.current_state::text AS current_state, mc.lapse_outcome,
               (CASE WHEN a.status = 'open' THEN a.created_at ELSE mc.decided_at END)::text AS since,
               (CASE WHEN a.status = 'open' THEN a.created_at ELSE mc.decided_at END) AS since_at
          FROM claim_appeals a
          JOIN claims c ON c.pariwar_id = a.pariwar_id AND c.claim_case_id = a.claim_case_id
          JOIN claim_membership_checks mc ON mc.pariwar_id = c.pariwar_id AND mc.claim_case_id = c.claim_case_id AND mc.superseded_at IS NULL
         WHERE a.pariwar_id = ${pariwarId}::uuid
           AND mc.lapse_outcome IN ('lapsed_within_90_days', 'lapsed_over_90_days')
           AND ((a.status = 'open' AND c.current_state = 'appeal_stage_1')
                OR (a.status = 'reversed' AND mc.lapse_outcome = 'lapsed_within_90_days'
                    AND c.current_state IN (${sql.join(LAPSE_AFTER_APPEAL_STATES.map((s) => sql`${s}`), sql`, `)})))
      ) w
      ${after === null ? sql`` : sql`WHERE (w.since_at, w.claim_case_id) > (${after.at}::timestamptz, ${after.id}::uuid)`}
      ORDER BY w.since_at ASC, w.claim_case_id ASC
      LIMIT ${clampLimit(limit + 1, { default: LAPSE_CASES_DEFAULT_LIMIT, cap: LAPSE_CASES_MAX_LIMIT + 1 })}
    `);
    const rows = result.rows ?? [];
    for (const row of rows) {
      const claim = { claimCaseId: row.claim_case_id as ClaimId, deceasedMemberId: row.deceased_member_id as MemberId, currentState: row.current_state };
      const { way } = await readLapseCase(db, pariwarId, claim);
      if (way !== null) {
        // One more real case than the page holds ⇒ there is a next page, starting after the last one shown.
        if (items.length === limit) return { items, next: after };
        items.push({ claimCaseId: claim.claimCaseId, deceasedMemberId: claim.deceasedMemberId, way, lapseOutcome: row.lapse_outcome, waitingSince: new Date(row.since) });
      }
      after = { at: row.since, id: row.claim_case_id };
    }
    if (rows.length <= limit) return { items, next: null };
  }
}

/** One decision, as every trustee sees it in the list: ⛔ the reasons, ⛔ the reason code (AC10 — opening the case shows them, and is recorded). */
export interface DecidedLapseCase {
  readonly exceptionId: ClaimLapseExceptionId;
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  readonly decision: LapseExceptionDecision;
  readonly decidedByDisplay: string;
  readonly decidedAt: Date;
}

/** The decisions made, newest first. */
export async function listDecidedLapseCases(
  db: Db,
  pariwarId: PariwarId,
  opts: { readonly limit?: number; readonly after?: LapseListCursor | null } = {},
): Promise<LapsePage<DecidedLapseCase>> {
  const limit = clampLimit(opts.limit, { default: LAPSE_CASES_DEFAULT_LIMIT, cap: LAPSE_CASES_MAX_LIMIT });
  const after = opts.after ?? null;
  const rows = await db
    .select({
      exceptionId: claimLapseExceptions.exceptionId,
      claimCaseId: claimLapseExceptions.claimCaseId,
      deceasedMemberId: claimLapseExceptions.deceasedMemberId,
      decision: claimLapseExceptions.decision,
      decidedByDisplay: claimLapseExceptions.decidedByDisplay,
      decidedAt: claimLapseExceptions.decidedAt,
      at: sql<string>`${claimLapseExceptions.decidedAt}::text`,
    })
    .from(claimLapseExceptions)
    .where(
      and(
        eq(claimLapseExceptions.pariwarId, pariwarId),
        after === null
          ? undefined
          : sql`(${claimLapseExceptions.decidedAt}, ${claimLapseExceptions.exceptionId}) < (${after.at}::timestamptz, ${after.id}::uuid)`,
      ),
    )
    .orderBy(desc(claimLapseExceptions.decidedAt), desc(claimLapseExceptions.exceptionId))
    .limit(clampLimit(limit + 1, { default: LAPSE_CASES_DEFAULT_LIMIT, cap: LAPSE_CASES_MAX_LIMIT + 1 }));
  const page = rows.slice(0, limit);
  const last = page.at(-1);
  return {
    items: page.map((row) => ({
      exceptionId: row.exceptionId,
      claimCaseId: row.claimCaseId,
      deceasedMemberId: row.deceasedMemberId,
      decision: row.decision,
      decidedByDisplay: row.decidedByDisplay,
      decidedAt: row.decidedAt,
    })),
    next: rows.length > limit && last ? { at: last.at, id: last.exceptionId } : null,
  };
}

/** Every decision made on ONE claim, newest first (ciphertext AS STORED — the handler decrypts after authorizing). */
export async function listLapseDecisionsOfClaim(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<readonly ClaimLapseExceptionRow[]> {
  return db
    .select()
    .from(claimLapseExceptions)
    .where(and(eq(claimLapseExceptions.pariwarId, pariwarId), eq(claimLapseExceptions.claimCaseId, claimCaseId)))
    .orderBy(desc(claimLapseExceptions.decidedAt), desc(claimLapseExceptions.exceptionId))
    .limit(clampLimit(undefined, { default: LAPSE_CASES_MAX_LIMIT, cap: LAPSE_CASES_MAX_LIMIT }));
}

/** The claim row a trustee surface starts from; `null` ⇒ not in this Pariwar. */
export async function readLapseCaseOfClaim(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<LapseCase | null> {
  const [row] = await db
    .select({ claimCaseId: claims.claimCaseId, deceasedMemberId: claims.deceasedMemberId, currentState: claims.currentState })
    .from(claims)
    .where(and(eq(claims.pariwarId, pariwarId), eq(claims.claimCaseId, claimCaseId)))
    .limit(1);
  return row ? readLapseCase(db, pariwarId, row) : null;
}
