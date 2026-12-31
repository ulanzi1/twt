// The cycle-freeze commit's per-claim RE-CHECKS — ONE shared, lock-free function (Story 14.1 AC6; DL3, TR1, TR2).
//
// Extracted VERBATIM, in the same order, from `commitCycleFreeze`'s loop (Stories 6.13, 6.18, 6.24a RF7, 6.39 DL6, 6.28 OP3):
// a candidate is committable only if it is still `state_trustee_approved`, carries ⛔ live R9 routing row, ⛔ live correction
// return, ⛔ standing suspicion refusal it must wait on, a COMPLETE ground inspection, a PASSING membership check, ⛔ OPEN fraud flag
// (Story 6.22f DL1), and its death
// has ⛔ payment-committed claim. The function takes ⛔ lock: `commitCycleFreeze` calls it UNDER its per-claim locks (the
// authority); the cycle-freeze pending preview calls it WITHOUT locks (a preview — the commit decides).
//
// The contact record must also name the relative agreed to now, and no other (Story 6.45, `2026-12-31-754`).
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
import { readClaimContact } from './claim-contact-check.js';
import { readFraudFlagOpen } from './fraud-flag-approval.js';
import { hasNomineeChangeSinceApproval, readNomineeFindingWait } from './nominee-finding-approval.js';
import { getEffectiveNomineeDeclaration, payeeOfDeclaration } from './nominee-effective.js';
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

/**
 * A per-Pariwar bounded cap on one commit's candidate batch (clamped through the domain limit-clamp gate — mirrors
 * `PENDING_SCAN_CAP`; an unusually large freeze cycle needs multiple commit calls, not one huge tx). ⭐ ONE constant: the commit
 * and the disaster-window pending preview both read it from here, so the preview can never consider a different batch than the
 * commit (review 2026-12-16, 14.1 chunk 1). Lives in this shared file because the preview cannot import the persist module.
 */
export const COMMIT_BATCH_CAP = 500;

/** Why a candidate is SKIPPED AND KEPT at the commit (it stays `state_trustee_approved`). */
export const COMMIT_RECHECK_SKIPS = [
  'state_changed',
  'routed_to_r9',
  'under_correction',
  'suspicion_appeal_wait',
  'ground_inspection_incomplete',
  'membership_check_failed',
  // ⭐ Story 6.22f DL1 — a claim flagged after its final vote (or re-opened then) waits here for the flag to end.
  'fraud_flag_open',
  // ⭐ Story 6.22c DL5, DL14 — a doubt about a nominee raised after the final vote waits here for its decision. The second: there is ⛔ one to pay, a
  // newer act changed who is paid, or the contact record names another relative than the one agreed to (Story 6.45, `2026-12-31-754`; an ordinary
  // answer can leave it so, and the helpline's record is the way out).
  'nominee_investigation_open',
  'nominee_declaration_changed',
  // ⭐ Story 6.22c (`-649` Q4 (c) A) — a second relative came forward after the vote on a succession payment: kept until they give way.
  'relatives_disagree',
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
  // ⭐ 6.24a RF7 (P5; discharges `deferred-work.md` "An inherited visit that vanishes after the final vote is ⛔ not re-checked at
  // the cycle commit") — two SKIP-AND-KEEP re-checks, the two approval conditions that can move through ANOTHER claim after the
  // vote: (1) a suspicion refusal of another claim of the death that now holds the final approval (RF5 — e.g. a revision ONTO
  // `-239` after this claim's vote), and (2) the ground inspection — an inherited visit can vanish when the source's refusal is
  // revised away or reversed (RF8). ⛔ Never the full gate (its name check, accounts and late-warning legs were the vote's). The
  // claim stays `state_trustee_approved` for a later commit; ⛔ no `claim.approved`. These READ the other claim with ⛔ lock
  // (Trap 8) at this statement's clock — a stale clock can only keep a claim one more run (conservative).
  if (suspicionAppealWaitState(await readStandingSuspicionRefusals(db, pariwarId, claim.deceasedMemberId), claimCaseId).waits) {
    return 'suspicion_appeal_wait';
  }
  if (!groundInspectionApprovalState(await readGroundInspectionApprovalFacts(db, pariwarId, claimCaseId)).complete) {
    return 'ground_inspection_incomplete';
  }
  // 6.39 DL6 (`2026-10-31-424` Q1 (a) C, `-430` Q1 B: "before any drive opens") — the membership check, re-read through the
  // gate's OWN state function at the LAST read before the pools spawn: SKIP-AND-KEEP a candidate whose check no longer passes.
  // Defence in depth, as the ground-inspection skip above: the final vote required a passing check and the review window closes
  // at that vote, so only a raw write reaches this (G10). The claim stays `state_trustee_approved`; ⛔ no `claim.approved`.
  // ⚠ Such a claim is STRANDED: outside the window ⛔ new check can be recorded — its only exit is `routeToR9`. A recorded dead
  // end, ⛔ a built path.
  if (!(await membershipCheckApprovalState(db, pariwarId, claimCaseId, claim.deceasedMemberId)).passed) {
    return 'membership_check_failed';
  }
  // ⭐ 6.22f DL1 (`2026-11-21-477` Q7 A, `-480` F1 A) — an OPEN fraud flag, the gate's OWN predicate: a claim flagged AFTER its final vote
  // passed every approval gate, and the commit is where it BECOMES `approved`. SKIP-AND-KEEP — it stays `state_trustee_approved` until
  // the flag ends, and the next commit takes it. ⛔ A lock: the flag writer takes the claim row lock `commitCycleFreeze` already holds.
  if (await readFraudFlagOpen(db, pariwarId, claimCaseId)) return 'fraud_flag_open';
  // ⭐ 6.22c DL14 / DL5 (`2026-12-25-649` Q2 (a) A: "between the final vote and the opening of the drive") — a nominee's OPEN investigation, on any
  // claim of the death: SKIP-AND-KEEP until it is decided ("did ⛔ take part" leaves the claim committable). ⛔ Lock: every writer of that
  // story takes the row lock `commitCycleFreeze` holds. Then the backstop, DEFINED AS: ⛔ one to pay any more, or a finding / "same person"
  // answer NEWER than the latest live approval. ⛔ "The name check is current" (G12, TR4): it would hold every `-251` approval for ever.
  const wait = await readNomineeFindingWait(db, pariwarId, claimCaseId, claim.deceasedMemberId);
  if (wait?.reason === 'nominee_investigation_open' || wait?.reason === 'relatives_disagree') return wait.reason;
  const declaration = await getEffectiveNomineeDeclaration(db, pariwarId, claimCaseId);
  if (
    wait !== null ||
    payeeOfDeclaration(declaration.status) === 'nobody' ||
    (await hasNomineeChangeSinceApproval(db, pariwarId, claimCaseId, claim.deceasedMemberId))
  ) {
    return 'nominee_declaration_changed';
  }
  // ⭐ Story 6.45 code review (`2026-12-31-754`) — the relative the contact record names IS the relative agreed to now, or the claim waits. The record is
  // asked for at the approval votes only; after the final vote a yes can end and another be given, and no record can be written after approval, where
  // Story 6.45's DL9 reads it to say who is paid. A record still naming a relative on a claim now paying a nominee is
  // held too: it would bring a lapsed yes back. A BACKSTOP — ⛔ path through the writers to it is known. ⛔ A claim with no contact record is not held here.
  const { contact } = await readClaimContact(db, pariwarId, claimCaseId);
  if (contact !== null && (contact.claimantSuccessionClaimId ?? null) !== declaration.successionClaimId) {
    return 'nominee_declaration_changed';
  }
  // 6.28 OP3 (`2026-10-11-319`) — one payment per death, re-checked at the payout milestone (defence in depth — OP2's gate is
  // the control): SKIP-AND-KEEP a candidate whose death already has a PAYMENT-COMMITTED claim (`approved` / `settled`).
  // ⛔ No in-run set: `current_state` is projected in THIS transaction, so a claim committed earlier in this run already reads
  // `approved`. ⚠ ⛔ No RF15 key here (Trap 3 — this loop holds rows across deaths). Reachable only from a legacy pair or a
  // writer that bypasses the gate; R1 (a candidate of a death paid in an EARLIER run stays `state_trustee_approved`, re-selected
  // each run) is recorded, ⛔ not addressed.
  if ((await readPaymentCommittedClaim(db, pariwarId, claim.deceasedMemberId, claimCaseId)) !== null) {
    return 'death_already_paid';
  }
  return null;
}
