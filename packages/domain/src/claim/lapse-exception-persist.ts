// A TRUSTEE decides about a lapsed membership — Story 6.39c (Task 4.5; DL8–DL12; AC6–AC8). Transport-free; the ONE writer of `claim_lapse_exceptions`.
//
// The Panel's five limits (`2026-12-25-642` Q6 B), read with `-644` F3 A (one trustee is the Panel for this):
//   (2) on the family's appeal, with written reasons, by a trustee — ⛔ a District Admin, ⛔ a Super Admin (`holdsPariwarRole`, ⛔ the key alone);
//   (3) a reason the member could not control, with proof — a reason code, the reasons and a note of the proof seen (DL11: described, ⛔ uploaded);
//   (4) within 90 days of the lapse — the live membership check says so, ⛔ the trustee.
//
// ── The outcomes ─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
//   · on the open appeal (way 1): `allowed` → the claim is `reversed`; `refused` → `denied`, final; `check_again` (the dates look wrong) → `reversed`, and
//     it waits for a new membership check (DL8a);
//   · after a spent appeal (way 2, DL9): `allowed` or `refused` is RECORDED and the claim does ⛔ move — the final vote goes on from there.
// An exception passes the lapse half of the membership check and nothing else (AC7): the gate reads the row.
//
// ── The order ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
//   (0) the SHAPE — before any read;
//   (1) the LOCKS, the reversal's own order: the death's intake key and the per-death reversal key (`acquireSuspicionReversalLockForClaim`), the appeal key, the
//       claim row. The first two for EVERY outcome: "one decision per lapse" (DL5) spans every claim of the death, and a new one can be filed meanwhile;
//   (2) the AUTHORITY — a trustee of THIS Pariwar, who had no part in the refusal;
//   (3) the REPLAY — the same id, actor and decision answers with the first result, whatever the claim has become since;
//   (4) the CASE — still waiting for a trustee, and on the membership check the trustee read;
//   (5) what the outcome needs — the family asked, the 90 days, no opposite decision;
//   (6) the row → the event (at the state the claim is in) → the appeal's transition, its decision row and its anchor. ONE transaction.
//
// ⛔ PII (DL11a): the reasons and the proof note arrive ALREADY ENCRYPTED; they and the reason code go into the row only.

import { and, eq } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, ClaimLapseExceptionId, PariwarId } from '../ids/index.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import {
  LAPSE_EXCEPTION_DECISIONS,
  LAPSE_EXCEPTION_FAMILY_CONTACTS,
  LAPSE_EXCEPTION_REASON_CODES,
  type ClaimLapseExceptionRow,
  type LapseExceptionDecision,
  type LapseExceptionFamilyContact,
  type LapseExceptionReasonCode,
  claimLapseExceptions,
} from '../schema/claim_lapse_exceptions.js';
import { claims } from '../schema/claims.js';
import type { AppealDispositionCategory, PreparedAppealCiphertext } from './appeal.js';
import { getOriginalDeciderActorIds } from './appeal-eligibility.js';
import { appealAdvisoryLockKey } from './appeal-lock.js';
import { type AppealDecisionResult, applyAppealStage1Outcome } from './appeal-persist.js';
import { isSameActorId } from './approver-own-visit.js';
import { type LapseExceptionRefusal, LapseExceptionRefusedError } from './errors.js';
import type { ClaimEventActor } from './events.js';
import { type LapseCase, readLapseCase } from './lapse-exception-read.js';
import { projectClaimState } from './project.js';
import { acquireSuspicionReversalLockForClaim } from './suspicion-refusal-persist.js';

/** The fixed reason a won appeal must carry (DL8; F11). The trustee does ⛔ choose it, and the public no longer sees it (AC13). */
const DISPOSITION: Record<'allowed' | 'check_again', AppealDispositionCategory> = {
  allowed: 'reconsideration_on_merits',
  check_again: 'procedural_correction',
};

export interface DecideLapseExceptionInput {
  /** Minted by the page when the form opened — the row's primary key. */
  readonly exceptionId: ClaimLapseExceptionId;
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  /** The live membership check the trustee READ (the page's `membership_check_id`). */
  readonly membershipCheckId: string;
  readonly decision: LapseExceptionDecision;
  /** `allowed` only. */
  readonly reasonCode: LapseExceptionReasonCode | null;
  /** Tier-1, encrypted by the caller. Every decision has written reasons. */
  readonly reasonsCiphertext: string;
  /** Tier-1, encrypted by the caller. `allowed` only. */
  readonly proofCiphertext: string | null;
  /** Did the trustee ask the family (DL10a)? `null` exactly for `check_again`. */
  readonly familyContact: LapseExceptionFamilyContact | null;
  /** Did the page have a number to give the trustee? Server-computed: a family is never refused unheard because WE had no number. */
  readonly contactNumberAvailable: boolean;
  /** *"I am not related to this family, and I had no part in this refusal."* */
  readonly notInvolvedConfirmed: boolean;
  /** The appeal decision row's required rationale — DL11a's fixed sentence, encrypted by the caller under the APPEAL's own field class. */
  readonly appealRationaleCiphertext: PreparedAppealCiphertext;
  readonly actorId: string;
  /** Snapshotted server-side — ⛔ email-derived, ⛔ from the request. */
  readonly actorDisplay: string;
  readonly actor: ClaimEventActor;
  readonly auditId?: string;
}

export interface DecideLapseExceptionResult {
  readonly exceptionId: ClaimLapseExceptionId;
  readonly claimCaseId: ClaimId;
  readonly decision: LapseExceptionDecision;
  readonly decidedAt: Date;
  /** The claim's state after the act (a replay: as it is now). */
  readonly claimState: string;
  /** Which way in it was; `null` on a replay (the appeal may have ended since). */
  readonly way: 'appeal' | 'after_appeal' | null;
  readonly replayed: boolean;
  /** Way 1, on a reversal: what `reviewAppealStage1`'s callers log and audit. */
  readonly appeal: AppealDecisionResult | null;
}

/** Step (0) — refused before any read. Exported: the API handler runs it before it encrypts anything. @throws LapseExceptionRefusedError */
export function assertLapseExceptionShape(input: {
  readonly claimCaseId: string;
  readonly decision: string;
  readonly reasonCode: string | null;
  readonly hasReasons: boolean;
  readonly hasProof: boolean;
  readonly familyContact: string | null;
  readonly contactNumberAvailable?: boolean;
  readonly notInvolvedConfirmed: boolean;
  readonly actorDisplay: string;
}): void {
  const refuse = (reason: LapseExceptionRefusal, detail: string) => new LapseExceptionRefusedError(input.claimCaseId, reason, detail);
  if (input.actorDisplay.trim() === '') throw refuse('missing_display', 'a decision is attributed to a named trustee or not recorded');
  if (!(LAPSE_EXCEPTION_DECISIONS as readonly string[]).includes(input.decision)) throw refuse('invalid_decision', 'an unknown decision');
  if (!input.notInvolvedConfirmed) throw refuse('invalid_decision', 'the trustee must confirm they are not related and had no part');
  if (!input.hasReasons) throw refuse('invalid_decision', 'every decision carries written reasons');
  const allowed = input.decision === 'allowed';
  // `erased` is ⛔ in this list: only the erasure writes it.
  if (allowed && !(LAPSE_EXCEPTION_REASON_CODES as readonly (string | null)[]).includes(input.reasonCode)) {
    throw refuse('invalid_decision', 'an exception names one of the four reasons');
  }
  if (allowed && !input.hasProof) throw refuse('invalid_decision', 'an exception describes the proof seen');
  if (!allowed && (input.reasonCode !== null || input.hasProof)) throw refuse('invalid_decision', 'only an exception carries a reason code and a proof note');
  if (input.decision === 'check_again') {
    if (input.familyContact !== null) throw refuse('invalid_decision', 'sending the check back decides nothing, so it records no contact');
    return;
  }
  // The family is asked before any final answer (`-656`; DL10a).
  if (!(LAPSE_EXCEPTION_FAMILY_CONTACTS as readonly (string | null)[]).includes(input.familyContact)) {
    throw refuse('family_not_asked', 'the trustee must have asked the family, or tried to');
  }
  if (input.familyContact === 'could_not_reach' && (allowed || input.contactNumberAvailable === false)) {
    throw refuse('family_not_asked', allowed ? 'an exception needs the family asked' : 'there was no number to try, so the family has not been asked');
  }
}

const sameId = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

async function readById(db: Db, pariwarId: PariwarId, exceptionId: ClaimLapseExceptionId): Promise<ClaimLapseExceptionRow | undefined> {
  const [row] = await db
    .select()
    .from(claimLapseExceptions)
    .where(and(eq(claimLapseExceptions.pariwarId, pariwarId), eq(claimLapseExceptions.exceptionId, exceptionId)));
  return row;
}

/** DL10 — a part in the refusal: anyone who decided the claim, recorded the live membership check, or filed the appeal. ACCOUNTS, ⛔ people. */
async function hadAPart(db: Db, pariwarId: PariwarId, lapseCase: LapseCase, actorId: string): Promise<boolean> {
  const deciders = await getOriginalDeciderActorIds(db, pariwarId, lapseCase.claimCaseId);
  const people = [...deciders.verifierIds, ...deciders.trusteeIds];
  if (lapseCase.liveCheck !== null) people.push(lapseCase.liveCheck.decidedByActorId);
  if (lapseCase.appeal !== null) people.push(lapseCase.appeal.initiatedByActor);
  // ⛔ `isOriginalDecider`: it is a raw `Set.has`, and an actor id's case can differ.
  return people.some((p) => isSameActorId(p, actorId));
}

/**
 * Could this trustee decide this case (DL10)? The page asks BEFORE it offers a form, with the same two tests the writer refuses on — so no one is asked for a
 * step-up code for an act that was never theirs.
 */
export async function lapseCaseViewerStanding(
  db: Db,
  pariwarId: PariwarId,
  lapseCase: LapseCase,
  actorId: string,
): Promise<'may_decide' | 'not_trustee' | 'had_a_part'> {
  if (!(await holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel'))) return 'not_trustee';
  return (await hadAPart(db, pariwarId, lapseCase, actorId)) ? 'had_a_part' : 'may_decide';
}

/**
 * Record ONE trustee's decision about a lapse. See the header for the order.
 *
 * @throws LapseExceptionRefusedError (→ 409 `lapse_exception.<reason>`; 404 `not_found`; 400 `invalid_decision`; 403 `not_trustee`)
 */
export async function decideLapseException(client: pg.PoolClient, input: DecideLapseExceptionInput): Promise<DecideLapseExceptionResult> {
  const refuse = (reason: LapseExceptionRefusal, detail: string) => new LapseExceptionRefusedError(input.claimCaseId, reason, detail);

  // (0) The shape.
  assertLapseExceptionShape({
    claimCaseId: input.claimCaseId,
    decision: input.decision,
    reasonCode: input.reasonCode,
    hasReasons: input.reasonsCiphertext.trim() !== '',
    hasProof: input.proofCiphertext !== null && input.proofCiphertext.trim() !== '',
    familyContact: input.familyContact,
    notInvolvedConfirmed: input.notInvolvedConfirmed,
    actorDisplay: input.actorDisplay,
  });

  // (1) The locks.
  await acquireSuspicionReversalLockForClaim(client, input.pariwarId, input.claimCaseId);
  await client.query('SELECT pg_advisory_xact_lock($1)', [appealAdvisoryLockKey(input.pariwarId, input.claimCaseId).toString()]);
  const db = bindScopedDb(client);
  const [claimRow] = await db
    .select()
    .from(claims)
    .where(and(eq(claims.pariwarId, input.pariwarId), eq(claims.claimCaseId, input.claimCaseId)))
    .for('update');
  if (!claimRow) throw refuse('not_found', 'no such claim in this Pariwar');
  const lapseCase = await readLapseCase(db, input.pariwarId, claimRow);

  // (2) The authority. A derived or global Super Admin holds the key and is refused here.
  const standing = await lapseCaseViewerStanding(db, input.pariwarId, lapseCase, input.actorId);
  if (standing === 'not_trustee') throw refuse('not_trustee', 'a Trustee Panel member of this Pariwar decides');
  if (standing === 'had_a_part') throw refuse('had_a_part', 'the actor decided this claim, recorded its membership check or filed its appeal');

  // (3) The replay.
  const existing = await readById(db, input.pariwarId, input.exceptionId);
  if (existing) {
    // ⭐ The SAME request: every field that can be compared without decrypting (the two texts cannot — each encryption differs).
    if (
      !sameId(existing.claimCaseId, input.claimCaseId) ||
      existing.decision !== input.decision ||
      !isSameActorId(existing.decidedByActorId, input.actorId) ||
      !sameId(existing.membershipCheckId, input.membershipCheckId) ||
      existing.reasonCode !== input.reasonCode ||
      existing.familyContact !== input.familyContact
    ) {
      throw refuse('id_conflict', 'that id was used for a different decision, or by another trustee');
    }
    return {
      exceptionId: existing.exceptionId,
      claimCaseId: input.claimCaseId,
      decision: existing.decision,
      decidedAt: existing.decidedAt,
      claimState: claimRow.currentState,
      way: null,
      replayed: true,
      appeal: null,
    };
  }

  // (4) The case.
  if (lapseCase.way === null) throw refuse('not_waiting', 'nothing about this claim waits for a trustee now');
  const check = lapseCase.liveCheck;
  if (check === null || !sameId(check.checkId, input.membershipCheckId)) {
    throw refuse('check_changed', 'the live membership check is not the one the trustee read — open the case again');
  }
  const within90 = check.lapseOutcome === 'lapsed_within_90_days';
  if (check.graceExpiredEventId === null || (!within90 && check.lapseOutcome !== 'lapsed_over_90_days')) {
    throw refuse('check_changed', 'the live membership check does not say the membership had lapsed — open the case again');
  }

  // (5) What the outcome needs.
  if (input.familyContact === 'could_not_reach' && !input.contactNumberAvailable) {
    throw refuse('family_not_asked', 'there was no number to try, so the family has not been asked');
  }
  if (input.decision === 'check_again' && lapseCase.way !== 'appeal') {
    throw refuse('not_waiting', 'the check can be sent back only on the family’s open appeal');
  }
  if (input.decision === 'allowed') {
    if (!within90) throw refuse('over_90_days', 'the member died more than 90 days after the lapse');
    if (lapseCase.counted?.decision === 'refused') throw refuse('refused_before', 'a trustee already refused an exception for this lapse');
  }
  // Within the 90 days an allowance already answers; past them it does not reach this claim, and only "no" is left.
  if (input.decision === 'refused' && within90 && lapseCase.counted?.decision === 'allowed') {
    throw refuse('allowed_before', 'a trustee already allowed an exception for this lapse');
  }

  // (6) The row, the event, the appeal.
  let row: ClaimLapseExceptionRow;
  try {
    const [inserted] = await db
      .insert(claimLapseExceptions)
      .values({
        exceptionId: input.exceptionId,
        claimCaseId: input.claimCaseId,
        pariwarId: input.pariwarId,
        deceasedMemberId: claimRow.deceasedMemberId,
        membershipCheckId: check.checkId,
        graceExpiredEventId: check.graceExpiredEventId,
        decision: input.decision,
        reasonCode: input.reasonCode,
        exceptionReasonsCiphertext: input.reasonsCiphertext,
        exceptionProofCiphertext: input.proofCiphertext,
        familyContact: input.familyContact,
        notInvolvedConfirmed: true,
        decidedByActorId: input.actorId,
        decidedByDisplay: input.actorDisplay,
      })
      .returning();
    if (!inserted) throw new Error('[lapse-exception] insert returned no row — check session scope');
    row = inserted;
  } catch (err) {
    // The id is another Pariwar's (hidden by RLS above). The two partial unique indexes are the locks' backstop.
    const e = err as { code?: string; constraint?: string; cause?: { code?: string; constraint?: string } };
    if ((e.code ?? e.cause?.code) === '23505') {
      const constraint = e.constraint ?? e.cause?.constraint;
      throw refuse(constraint === 'claim_lapse_exceptions_pkey' ? 'id_conflict' : 'not_waiting', 'a decision with that id, or on that lapse, is already recorded');
    }
    throw err;
  }

  const projected = await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.lapse_exception_decided',
    payload: {
      from_state: claimRow.currentState,
      to_state: claimRow.currentState,
      trigger: 'lapse_exception_decision',
      actor: input.actor,
      exception_id: row.exceptionId,
      membership_check_id: row.membershipCheckId,
      grace_expired_event_id: row.graceExpiredEventId,
      decision: row.decision,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  const done = { exceptionId: row.exceptionId, claimCaseId: input.claimCaseId, decision: row.decision, decidedAt: row.decidedAt, way: lapseCase.way, replayed: false };
  if (lapseCase.way === 'after_appeal') return { ...done, claimState: projected.state, appeal: null };

  const appeal = await applyAppealStage1Outcome(
    client,
    db,
    {
      claimCaseId: input.claimCaseId,
      pariwarId: input.pariwarId,
      decision: input.decision === 'refused' ? 'upheld' : 'reversed',
      dispositionCategory: input.decision === 'refused' ? null : DISPOSITION[input.decision],
      rationaleCiphertext: input.appealRationaleCiphertext,
      reviewerActorId: input.actorId,
      reviewerDisplay: input.actorDisplay,
      actor: input.actor,
      ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
    },
    { claimRow, anchor: lapseCase.appeal! },
  );
  return { ...done, claimState: appeal.claimState, appeal };
}
