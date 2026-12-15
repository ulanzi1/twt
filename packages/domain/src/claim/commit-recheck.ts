// The cycle-freeze commit's per-claim RE-CHECKS — ONE shared, lock-free function (Story 14.1 AC6; DL3, TR1, TR2).
//
// Extracted VERBATIM, in the same order, from `commitCycleFreeze`'s loop (Stories 6.13, 6.18, 6.24a RF7, 6.39 DL6, 6.28 OP3):
// a candidate is committable only if it is still `state_trustee_approved`, carries ⛔ live R9 routing row, ⛔ live correction
// return, ⛔ standing suspicion refusal it must wait on, a COMPLETE ground inspection, a PASSING membership check, and its death
// has ⛔ payment-committed claim. The function takes ⛔ lock: `commitCycleFreeze` calls it UNDER its per-claim locks (the
// authority); the cycle-freeze pending preview calls it WITHOUT locks (a preview — the commit decides).
//
// ⚠ The payment re-check reads `current_state` from THIS transaction, so a claim committed earlier in the same run already reads
// `approved` (G19). A disaster-window commit re-runs this function immediately before EACH commit and over the remainder
// before recording a hold — Phase 1 emits nothing, so its own pass is not enough (TR2, TR17).
//
// ⛔ Disaster-window import here: this is the claim's own rule set, the same with or without a window (N1).

import { and, eq, isNull } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import {
  type ClaimStateTrusteeDecisionRow,
  claimStateTrusteeDecisions,
} from '../schema/claim_state_trustee_decisions.js';
import { groundInspectionApprovalState, readGroundInspectionApprovalFacts } from './ground-inspection-approval.js';
import { membershipCheckApprovalState } from './membership-check-approval.js';
import { readPaymentCommittedClaim } from './one-payment-per-death.js';
import { hasLiveRoutedRow } from './r9-routing.js';
import { readStandingSuspicionRefusals, suspicionAppealWaitState } from './suspicion-refusal.js';

/**
 * The live correction-return row for a claim (Story 6.18 AC11) — moved here from `state-trustee-decision-persist.ts`
 * (unchanged) so the shared re-check and the persist module share ONE definition without an import cycle.
 */
export async function getLiveReturnRow(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<ClaimStateTrusteeDecisionRow | undefined> {
  const rows = await db
    .select()
    .from(claimStateTrusteeDecisions)
    .where(
      and(
        eq(claimStateTrusteeDecisions.pariwarId, pariwarId),
        eq(claimStateTrusteeDecisions.claimCaseId, claimCaseId),
        eq(claimStateTrusteeDecisions.phase, 'correction_return'),
        eq(claimStateTrusteeDecisions.outcome, 'returned_for_correction'),
        isNull(claimStateTrusteeDecisions.supersededAt),
      ),
    )
    .limit(1);
  return rows[0];
}

/** Why a candidate is SKIPPED AND KEPT at the commit (it stays `state_trustee_approved`). */
export const COMMIT_RECHECK_SKIPS = [
  'state_changed',
  'routed_to_r9',
  'under_correction',
  'suspicion_appeal_wait',
  'ground_inspection_incomplete',
  'membership_check_failed',
  'death_already_paid',
] as const;
export type CommitRecheckSkip = (typeof COMMIT_RECHECK_SKIPS)[number];

/** The claim row as the re-check needs it (the commit passes its locked row; the preview a plain read). */
export interface CommitRecheckClaim {
  readonly currentState: string;
  readonly deceasedMemberId: MemberId;
}

/**
 * Re-check one candidate. Returns `null` when it is COMMITTABLE, else the FIRST failing reason (the loop's order).
 * ⛔ Writes; ⛔ locks. `claim` undefined ⇒ the row is gone ⇒ `state_changed`.
 */
export async function recheckCommitCandidate(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  claim: CommitRecheckClaim | undefined,
): Promise<CommitRecheckSkip | null> {
  if (!claim || claim.currentState !== 'state_trustee_approved') return 'state_changed';
  // AC4 (6.13) — a concurrent route-to-R9 may have landed after the candidate set was selected.
  if (await hasLiveRoutedRow(db, pariwarId, claimCaseId)) return 'routed_to_r9';
  // 6.18 AC11 — a Pariwar Admin may have returned the claim for correction.
  if ((await getLiveReturnRow(db, pariwarId, claimCaseId)) !== undefined) return 'under_correction';
  // 6.24a RF7 — the two approval conditions that can move through ANOTHER claim after the vote. These READ the other claim
  // with ⛔ lock (Trap 8) — a stale clock can only keep a claim one more run (conservative).
  if (suspicionAppealWaitState(await readStandingSuspicionRefusals(db, pariwarId, claim.deceasedMemberId), claimCaseId).waits) {
    return 'suspicion_appeal_wait';
  }
  if (!groundInspectionApprovalState(await readGroundInspectionApprovalFacts(db, pariwarId, claimCaseId)).complete) {
    return 'ground_inspection_incomplete';
  }
  // 6.39 DL6 — the membership check through the gate's OWN state function, at the last read before pools spawn.
  if (!(await membershipCheckApprovalState(db, pariwarId, claimCaseId, claim.deceasedMemberId)).passed) {
    return 'membership_check_failed';
  }
  // 6.28 OP3 — one payment per death (⛔ in-run set: `current_state` is projected in THIS transaction).
  if ((await readPaymentCommittedClaim(db, pariwarId, claim.deceasedMemberId, claimCaseId)) !== null) {
    return 'death_already_paid';
  }
  return null;
}
