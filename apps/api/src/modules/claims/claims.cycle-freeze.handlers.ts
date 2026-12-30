// State-Trustee cycle-freeze handlers — Story 6.13 (Task 6; AC0/AC1/AC2/AC3/AC4/AC4b/AC5/AC6/AC8/AC9/AC10).
//
// The FIRST state_trustee-facing surface (v1 actor = pariwar_admin-as-Trustee-Lite, D-B). Three
// authenticated admin surfaces, all gated by cycle.freeze @ dimension:'pariwar' (the route chain proves an
// authenticated HUMAN actor + the pariwar-wide permission + tenant, AC7):
//   · GET  …/admin/cycle-freeze/pending  → the two-bucket pending list (AC1). Decrypts the verifier
//     rationale AFTER authorization at the route (the 6.10 ciphertext-as-stored rule, AC10).
//   · POST …/admin/cycle-freeze/decision → per-claim approve/deny/route/resolve (AC2/AC3/AC4/AC4b).
//   · POST …/admin/cycle-freeze/commit   → the step-up-gated bulk commit (AC5) + the POST-COMMIT
//     pool-spawn trigger (AC6 — fired from the HANDLER after the writer tx commits, never inside it).
//
// ── The two-authority write (AC0) ───────────────────────────────────────────────────────────
// Each lifecycle-changing verb writes BOTH the claim.* LIFECYCLE event (via the domain writer's
// projectClaimState) AND the claim_state_trustee_decisions DECISION-METADATA row in ONE committed
// scope-tx; routing writes metadata only (no lifecycle event). Claim STATE is never derived from the row.
//
// ── Concerns THIS file owns (the 6.11/6.12 posture) ─────────────────────────────────────────
// (1) ACTOR-DISPLAY (R5/AC8) resolves FIRST, before any lock/tx, for EVERY verb — server-side from
//     users.display_name; NULL/empty → AdminDisplayNameMissingError (409) fail-closed, no event/row/audit.
//     NO fallback (never email/UUID/role/placeholder/client input; the DTO is .strict()).
// (2) The rationale (Tier-1 PII, D-G) is ENCRYPTED BEFORE the writer; the writer takes ciphertext.
// (3) AUDIT IS A POST-COMMIT SINK — NON-PII (claim/commit id + outcome/phase + reason_code); NEVER the
//     rationale (D-G/AC10). Rejected attempts are audited too (fail-closed AND audited).
// (4) The domain writer's typed guards map to stable 4xx here; the advisory lock + state guards + unique
//     indexes give idempotency (AC9). The commit is idempotent on the client-generated commit_id (AC5).
// (5) The POST-COMMIT pool-spawn trigger is best-effort + self-healing: a failure NEVER rolls back the
//     committed freeze; the cycle_freeze_commits.trigger_delivered flag makes the fire idempotent (AC6).

import {
  type CycleFreezeCommitRequest,
  type CloseForPaidDeathResponse,
  type CycleFreezeCommitResponse,
  type CycleFreezeDecisionRequest,
  type CycleFreezeDecisionResponse,
  type CycleFreezePendingResponse,
  type CycleFreezeDecisionAction,
} from '@twt/contracts';
import { claim, ids, pool as poolDomain, rbac } from '@twt/domain';
import { consolePoolSpawnTrigger, type PoolSpawnTrigger } from '@twt/jobs';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import {
  AdminDisplayNameMissingError,
  ApiError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../../http-errors.js';
import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { geoTreeResolverForRequest, loadActorGrants } from '../rbac/index.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import {
  closeClaimsAfterFinalStop,
  closeClaimsOfPaidDeathForClaim,
  closeClaimsOfPaidDeathInOwnTx,
  readFinallyApprovedElsewhereDtos,
} from './close-claims-of-paid-death.js';
import { encryptOptionalTrusteeRationale } from './state-trustee-decision-crypto.js';
import { decryptVerifierRationale } from './verifier-decision-crypto.js';
import { readFamilyMarksView } from './appeal-refusal-view.js';
import { readClaimsHiddenFromReader, withheldReasonOn } from './hidden-reader-notes.js';
import {
  UNAVAILABLE_APPROVAL_WARNINGS,
  approvedWarningAudit,
  refusedApprovalWarningAudit,
  toApprovalWarningsSummary,
  toReasonOptionsDto,
  translateLaterApprovalWarningError,
  underSavepoint,
} from './later-approval-warnings.js';
import { readFraudFlagHistoryDtos } from './fraud-flag-history.js';
import { groundInspectionRequiredMessage } from './ground-inspection-required-message.js';
import { fraudFlagClosureRequiredDetails, fraudFlagClosureRequiredMessage } from './fraud-flag-closure-required-message.js';
import { readNomineeFindingLines } from './nominee-finding-line.js';
import { translateNomineeFindingWait } from './nominee-finding-wait-message.js';
import {
  DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_MESSAGE,
  FEE_PAID_AFTER_DEATH_NOT_SHOWN_MESSAGE,
  membershipCheckRequiredMessage,
  translateLapseGuard,
} from './membership-check-required-message.js';
import { DEATH_ALREADY_FINALLY_APPROVED_MESSAGE } from './death-already-finally-approved-message.js';
import { suspicionAppealPendingMessage } from './suspicion-appeal-pending-message.js';

/** Map a cycle-freeze domain error to its stable HTTP shape. Rethrows ApiErrors + anything unknown as-is. */
function translateCycleFreezeError(err: unknown): never {
  // Story 6.19c (`-273` §4) — the claim is HELD: only the Super Admin decides it.
  if (err instanceof claim.CorrectionClosureRefusedError && err.refusal === 'cycle_freeze_escalated') {
    throw new ConflictError(
      'This claim is with the Super Admin — only the Super Admin can decide it now',
      'cycle_freeze.escalated',
    );
  }
  if (err instanceof claim.TrusteeClaimNotFoundError) {
    throw new NotFoundError('Claim not found', 'claim.not_found');
  }
  if (err instanceof claim.ClaimNotFreezeVotableError) {
    throw new ConflictError(
      'This claim cannot be voted on in its current state',
      'cycle_freeze.not_votable',
      { state: err.currentState },
    );
  }
  if (err instanceof claim.ClaimNotRoutableError) {
    throw new ConflictError(
      'This claim cannot be routed to R9 in its current state',
      'cycle_freeze.not_routable',
      { state: err.currentState },
    );
  }
  if (err instanceof claim.EscalationNotResolvableError) {
    throw new ConflictError(
      'This escalation cannot be resolved in the claim’s current state',
      'cycle_freeze.escalation_not_resolvable',
    );
  }
  if (err instanceof claim.EscalationResolutionConflictError) {
    throw new ConflictError(
      'This escalation was resolved by someone else — reload and try again',
      'cycle_freeze.escalation_conflict',
    );
  }
  if (err instanceof claim.TrusteeReasonCodeError) {
    throw new BadRequestError('The reason code is not valid for this decision', 'cycle_freeze.reason_invalid');
  }
  if (err instanceof claim.TrusteeDecisionConflictError) {
    throw new ConflictError(
      'A decision for this claim/phase already exists — reload and try again',
      'cycle_freeze.decision_conflict',
      { phase: err.phase },
    );
  }
  // Story 6.18 (AC11) — the return loop's two guards.
  if (err instanceof claim.ClaimNotReturnableError) {
    throw new ConflictError(
      'This claim cannot be returned to the District Admin in its current state',
      'cycle_freeze.not_returnable',
      { state: err.currentState },
    );
  }
  if (err instanceof claim.ClaimAwaitingCorrectionError) {
    // ⛔ NOT a denial and ⛔ not a dead end — the claim is waiting for the District Admin to have the
    // correction made and re-check the names (AC5). The message says what unblocks it, because an
    // operator seeing only "not votable" would have no way to know what to do next.
    throw new ConflictError(
      'This claim was returned to the District Admin and has not been resubmitted — it needs the corrected bank details and a fresh name check',
      'cycle_freeze.awaiting_correction',
    );
  }
  // Story 6.18 (AC4) — the nominee name-check approval gates, raised from inside voteOnFrozenClaim.
  if (err instanceof claim.NomineeBankAccountsRequiredError) {
    throw new ConflictError(
      'This claim needs both bank accounts before it can be approved — it waits until they are added',
      'cycle_freeze.bank_details_required',
      { live_account_count: err.liveAccountCount },
    );
  }
  // Story 6.20 (AC5, D15) — the SAME approval gate now asks for the District Admin's as-at-death
  // DETERMINATION first. ⛔ Never a denial: the claim WAITS for a human to say which declaration stands.
  // Story 6.21a (D7) — ⛔ NOT a denial: the claim WAITS for an accepted death certificate (`-236` BB).
  // Story 6.19a (D14) — the claim's CONTACT RECORD, checked AFTER the gate. ⛔ NOT a denial: the claim WAITS, and
  // the helpline can add what is missing in this state. `details.reason` only — ⛔ never a name or a value.
  if (err instanceof claim.ClaimContactRequiredError) {
    throw new ConflictError(
      'This claim needs the family’s contact details and their agreement to be contacted before it can be approved — it waits until they are added',
      'cycle_freeze.claim_contact_required',
      { reason: err.reason },
    );
  }
  if (err instanceof claim.DeathCertificateAcceptanceRequiredError) {
    throw new ConflictError(
      'This claim needs an accepted death certificate with a clear date before it can be approved',
      'cycle_freeze.death_certificate_acceptance_required',
      { reason: err.reason },
    );
  }
  // ⭐ Story 6.39 (DL5; `-424` Q1 (a) C, `-430` Q1 B) — the approval WAITS for the membership check. ⛔ NOT a denial.
  if (err instanceof claim.MembershipCheckRequiredError) {
    throw new ConflictError(membershipCheckRequiredMessage(err.reason), 'cycle_freeze.membership_check_required', {
      reason: err.reason,
    });
  }
  // ⭐ Story 6.22f (DL1; `2026-11-21-477` Q7 A, `-480` F1 A) — the approval WAITS for the fraud flag to end. ⛔ NOT a denial.
  // ⭐ Story 6.22c (DL14, DL15) — the claim WAITS while a nominee is looked into; BEFORE the generic determination / name-check arms below.
  translateNomineeFindingWait(err, 'cycle_freeze');
  if (err instanceof claim.FraudFlagOpenError) {
    throw new ConflictError(fraudFlagClosureRequiredMessage(err.reason, err.reopenedAt), 'cycle_freeze.fraud_flag_closure_required', fraudFlagClosureRequiredDetails(err));
  }
  // ⭐ Story 6.39 (DL9) — the deny reason `fee_paid_after_death` needs a current membership check that found it.
  // A refusal of the REASON, ⛔ of the denial: the same denial with another reason goes through.
  if (err instanceof claim.FeePaidAfterDeathNotShownError) {
    throw new ConflictError(FEE_PAID_AFTER_DEATH_NOT_SHOWN_MESSAGE, 'cycle_freeze.fee_paid_after_death_not_shown');
  }
  // ⭐ Story 6.39b (DL8) — the twin guard (an unmapped domain error is a 500).
  if (err instanceof claim.WithinJoiningWaitNotShownError) {
    throw new ConflictError(DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_MESSAGE, 'cycle_freeze.died_within_joining_wait_not_shown');
  }
  // ⭐ Story 6.39c (DL6, DL8a, DL9) — the lapse's guards on the final vote and the escalation.
  translateLapseGuard(err, 'cycle_freeze');
  // ⭐ Story 6.26a (GI11) — the claim WAITS for its ground inspection (`-263` FQ9 A) — ⛔ never a 500, ⛔ never a denial.
  if (err instanceof claim.GroundInspectionRequiredError) {
    throw new ConflictError(groundInspectionRequiredMessage(err.reason), 'cycle_freeze.ground_inspection_required', {
      reason: err.reason,
    });
  }
  // ⭐ Story 6.24a RF5 (F9) — the FINAL approval WAITS for another claim's suspicion appeal (⛔ not a denial, ⛔ not a 500).
  if (err instanceof claim.SuspicionAppealPendingError) {
    throw new ConflictError(suspicionAppealPendingMessage(err.reason), 'cycle_freeze.suspicion_appeal_pending', {
      reason: err.reason,
    });
  }
  // ⭐ Story 6.28 OP2 — another claim of the death already passed the final vote: STOPPED (⛔ not a denial, ⛔ not a 500,
  // ⛔ never the other claim's id on the wire).
  if (err instanceof claim.DeathAlreadyFinallyApprovedError) {
    throw new ConflictError(DEATH_ALREADY_FINALLY_APPROVED_MESSAGE, 'cycle_freeze.death_already_finally_approved', {});
  }
  if (err instanceof claim.NomineeDeterminationRequiredError) {
    throw new ConflictError(
      'This claim needs the District Admin to determine which nominee declaration was in force at the death before it can be approved',
      'cycle_freeze.nominee_determination_required',
      { reason: err.reason },
    );
  }
  if (err instanceof claim.NomineeNameCheckRequiredError) {
    throw new ConflictError(
      'This claim needs a current District Admin nominee name check before it can be approved',
      'cycle_freeze.nominee_name_check_required',
      { reason: err.reason },
    );
  }
  // ⭐ Story 6.23b (EA2–EA4) — the warning reason at the final vote and the escalation, and the WAIT (the gate's last
  // conjunct). ⛔ Never a refusal of the claim.
  translateLaterApprovalWarningError(err, 'cycle_freeze');
  if (err instanceof claim.ClaimAlreadyRoutedError) {
    throw new ConflictError(
      'This claim was routed to R9 and cannot be voted on',
      'cycle_freeze.already_routed',
    );
  }
  // ⭐ Story 6.16a (DL19, S35) — ⛔ a second referral of a claim the R9 panel has already approved: no panel could ever open for it again.
  if (err instanceof claim.R9AlreadyApprovedError) {
    throw new ConflictError('The R9 panel has already approved this claim, so it cannot be sent to R9 again.', 'cycle_freeze.r9_already_approved');
  }
  // Story 6.18 (code review 2026-09-20) — a return and a route-to-R9 may ⛔ never coexist on one
  // claim. Whichever landed first stands; the second act is refused so a human chooses, rather than
  // one silently superseding the other's live governance row.
  if (err instanceof claim.TrusteeExclusionConflictError) {
    throw new ConflictError(
      err.liveExclusion === 'routing'
        ? 'This claim is already routed to R9 — it cannot also be returned to the District Admin'
        : 'This claim is already returned to the District Admin — it cannot also be routed to R9',
      'cycle_freeze.exclusion_conflict',
      { live_exclusion: err.liveExclusion },
    );
  }
  // ⭐ Story 14.1 (DL8, AC4) — a disaster window is active and this IST month's claims are already committed. The tx rolled
  // back: ⛔ commit row, ⛔ pool spawn; the caller's catch writes the existing `admin_cycle_freeze.rejected` line. The trustee
  // who pressed Commit is TOLD, in plain words — the waiting claims stay approved and are left for a later commit (⛔ a month promised:
  // a window may end, be raised or be renewed — PQ1/PQ3 are the Panel's, and this sentence is the TRUSTEE's, ⛔ a family's).
  if (err instanceof claim.DisasterBudgetExhaustedError) {
    throw new ConflictError(
      `A disaster window allows ${err.monthlyClaimCap} claim(s) a month, and this month's are already committed. The ${err.waitingCount} approved claim(s) waiting stay approved and are left for a later commit.`,
      'cycle_freeze.disaster_budget_used',
      { monthly_claim_cap: err.monthlyClaimCap, waiting_count: err.waitingCount },
    );
  }
  // Story 7.20 (W1, `2026-12-28-696`; the words since Story 7.21: `2026-12-29-707` DL7) — the Pariwar has no contribution amount in force. The tx rolled back: nothing was approved.
  if (err instanceof poolDomain.PoolFixedAmountNotConfiguredError) {
    throw new ConflictError(
      'No contribution amount is set for this Pariwar yet, so no drive can be approved. Nothing was approved and the claims stay as they are. Two trustees must set the amount first; then approve again.',
      'cycle_freeze.contribution_amount_not_set',
    );
  }
  if (err instanceof claim.CommitIdOwnershipConflictError) {
    throw new ConflictError(
      'This commit_id was already used by a different actor',
      'cycle_freeze.commit_id_ownership_conflict',
    );
  }
  if (err instanceof claim.CommitIdCollisionError) {
    throw new ConflictError('This commit_id is already in use', 'cycle_freeze.commit_id_collision');
  }
  if (err instanceof claim.ClaimStreamConcurrencyError) {
    throw new ConflictError('This claim was updated concurrently — reload and try again', 'cycle_freeze.stream_conflict');
  }
  if (err instanceof claim.ConcealmentNotFlaggedError) {
    throw new ConflictError(
      'This claim’s concealment signal is not flagged — a concealment reason code requires a live `flagged` signal',
      'cycle_freeze.concealment_not_flagged',
      { signalStatus: err.signalStatus },
    );
  }
  throw err;
}

interface CycleFreezeContext {
  actorId: string;
  pariwarId: ids.PariwarId;
  pariwarIdStr: string;
  /** The R5 decision-time display snapshot — resolved FIRST (fail-closed on missing). */
  actorDisplay: string;
}

export function createCycleFreezeHandlers(
  deps: AppDeps,
  trigger: PoolSpawnTrigger = consolePoolSpawnTrigger,
) {
  /**
   * Establish the request context + resolve the actor-display snapshot (R5/AC8) FIRST — before any lock or
   * tx, for EVERY verb. A missing/empty display name BLOCKS with AdminDisplayNameMissingError (409),
   * fail-closed: no event, no decision row, no audit line. NO fallback of any kind.
   */
  async function contextOf(request: FastifyRequest): Promise<CycleFreezeContext> {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    const actorDisplay = await getDisplayName(deps.pool, actorId);
    if (actorDisplay === null) {
      throw new AdminDisplayNameMissingError(actorId);
    }
    return {
      actorId,
      pariwarId: ids.pariwarId(scopeTx.pariwarId),
      pariwarIdStr: scopeTx.pariwarId,
      actorDisplay,
    };
  }

  /** Post-commit NON-PII audit line (never the rationale, D-G/AC10). */
  /**
   * @param claimCaseId  the claim this line is ABOUT, when it is about one.
   *
   * ⚠⚠ PASS IT. `emitAuthAudit` HASHES `context` into `request_payload_hash`, and
   * `audit_log_entries` has ⛔ no context column — so a line with no `resourceLocator` is stored
   * against `user:<actorId>` and an auditor cannot tell WHICH claim it concerns. That is merely
   * unhelpful on most lines and load-bearing on `admin_cycle_freeze.returned`, which AC11 calls
   * *the trail* precisely because the return mints ⛔ no event (code review 2026-09-20).
   */
  function audit(
    request: FastifyRequest,
    type: AuthAuditEventType,
    ctx: CycleFreezeContext,
    context: Record<string, unknown>,
    claimCaseId?: string,
  ): void {
    emitAuthAudit(deps, request, type, {
      actorId: ctx.actorId,
      pariwarId: ctx.pariwarId,
      ...(claimCaseId !== undefined ? { resourceLocator: `claim:${claimCaseId.toLowerCase()}` } : {}),
      context,
    });
  }

  function toDecisionResponse(result: claim.TrusteeDecisionResult): CycleFreezeDecisionResponse {
    return {
      decision_id: result.decision.decisionId,
      claim_case_id: result.decision.claimCaseId,
      pariwar_id: result.decision.pariwarId,
      phase: result.decision.phase,
      outcome: result.decision.outcome,
      reason_code: result.decision.reasonCode ?? null,
      actor_display: result.decision.actorDisplay,
      decided_at: result.decision.decidedAt.toISOString(),
      claim_state: result.claimState,
    };
  }

  return {
    /**
     * GET …/admin/cycle-freeze/pending — the two-bucket pending list (AC1). Reads the compound model, then
     * decrypts the verifier rationale AFTER authorization (fail-soft to '' — a decrypt failure never 500s
     * the authorized list; the 6.10 posture).
     */
    async getPending(request: FastifyRequest, reply: FastifyReply): Promise<CycleFreezePendingResponse> {
      const ctx = await contextOf(request);
      const tx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      try {
        const pending = await claim.getCycleFreezePending(tx.tx, ctx.pariwarId);
        // ⭐ Story 6.19c (`-273` §7) — the highlight on a Super Admin approval made WITHOUT a current passing name
        // check, from the approval record and the check's RECORDED state (⛔ never a name comparison). One bulk read.
        const allCases = [...pending.readyToFreeze, ...pending.escalated, ...pending.votedPendingCommit];
        const highlights = await claim.readApprovalNameHighlightBulk(
          tx.tx,
          ctx.pariwarId,
          allCases.map((c) => c.claimCaseId),
        );
        // ⭐ Story 6.27b (PM25 (c), BD4; Task 4.3) — the claims whose neighbours' section is hidden from THIS viewer (their
        // own ground visit pending): ONE set-based statement for the page, ⛔ not per card. Code review round 2 (D1 B + V1 A)
        // — under its OWN SAVEPOINT (it used to sit inside the warnings'), because the staff NOTES below read it too: a
        // failed warnings read must ⛔ never un-hide a note. `null` ⇔ the read FAILED ⇒ every summary falls back to
        // `UNAVAILABLE_APPROVAL_WARNINGS` (as before — ⛔ no kind revealed) and every card's note is withheld (fail CLOSED).
        const ownVisitPending = await readClaimsHiddenFromReader(tx.client, tx.tx, ctx.pariwarIdStr, allCases.map((c) => c.claimCaseId), ctx.actorId, {
          label: 'cycle_freeze_own_visit_pending',
          log: request.log,
        });
        // ⭐ Story 6.23b (EA7; Traps 8, 15; RD7, RD12) — the nominee-change warnings, attached HERE (the domain reader
        // and its shape pins stay unchanged): ONE bulk statement for every bucket + the reason list ONCE, under a raw
        // SAVEPOINT. A throw fails CLOSED — every case `available: false` (Approve disabled in its own words; Deny,
        // Route and Return untouched) — ⛔ never "no warnings", and ⛔ never a 500 of the whole list.
        const warnings = await underSavepoint(tx.client, 'cycle_freeze_approval_warnings', async () => ({
          byClaim: await claim.readClaimApprovalWarningsBulk(tx.tx, ctx.pariwarId, allCases.map((c) => ids.claimId(c.claimCaseId))),
          options: (await claim.listApprovalWarningReasons(tx.tx, ctx.pariwarId)).active,
        })).catch((err: unknown) => {
          request.log.warn(
            { err: err instanceof Error ? err.name : 'unknown' },
            'cycle-freeze pending: nominee-change warnings unavailable; failing closed to cannot-approve',
          );
          return null;
        });
        // ⭐ Story 6.28 (OP14 (b)) — another claim of the death past its final vote / paid: ONE bulk statement.
        const elsewhereOf = await readFinallyApprovedElsewhereDtos(tx.client, tx.tx, request.log, ctx.pariwarId, allCases.map((c) => c.claimCaseId));
        // ⭐ Story 6.22f (DL4) — each claim's fraud flag: ONE bulk statement under its own SAVEPOINT.
        const fraudFlagOf = await readFraudFlagHistoryDtos(tx.client, tx.tx, request.log, ctx.pariwarId, allCases.map((c) => c.claimCaseId));
        // ⭐ Story 6.22c (AC9) — the one line about a finding against a nominee: ONE bulk statement under its own SAVEPOINT.
        const nomineeFindingOf = await readNomineeFindingLines(tx.client, tx.tx, request.log, ctx.pariwarId, allCases.map((c) => c.claimCaseId));
        // ⭐ Story 6.43 (DL18, DL22) — was the claim's review won, and when did the family last send something? ONE bulk statement under its own SAVEPOINT.
        const markOf = await readFamilyMarksView(request, tx, ctx.pariwarId, allCases.map((c) => c.claimCaseId), ctx.actorId);
        const warningsOf = (claimCaseId: string) => {
          const w = warnings?.byClaim.get(claimCaseId.toLowerCase());
          return w === undefined || ownVisitPending === null
            ? UNAVAILABLE_APPROVAL_WARNINGS
            : toApprovalWarningsSummary(w, [ctx.actorId], { ownVisitPending: ownVisitPending.has(claimCaseId.toLowerCase()) });
        };
        const mapCase = async (c: claim.CycleFreezePendingCase) => {
          let verifierRationale: string | null = null;
          // ⭐ Story 6.27b code review round 2 (D1 B + V1 A; AC7) — for a reader HIDDEN on this claim (their own ground visit
          // pending, PM25 (c)), the card's verifier note is withheld in EVERY bucket — approval, denial (a reversed claim's
          // live decision) and escalation alike (`hidden-reader-notes.ts`). X2 — `verifier_rationale` `null` AND
          // `verifier_rationale_withheld` naming why (⛔ never decrypted, ⛔ never a silent "no rationale") — uniform, so it
          // carries ⛔ no per-card signal.
          const withheldReason = withheldReasonOn(ownVisitPending, c.claimCaseId);
          if (c.verifierRationaleCiphertext && withheldReason === null) {
            try {
              verifierRationale = await decryptVerifierRationale(
                c.verifierRationaleCiphertext,
                ctx.pariwarIdStr,
                deps.encryption,
              );
            } catch (err) {
              verifierRationale = ''; // fail-soft — never 500 the authorized list on one bad envelope
              request.log.error({ err, claim_case_id: c.claimCaseId }, 'verifier rationale decrypt failed');
            }
          }
          return {
            claim_case_id: c.claimCaseId,
            deceased_member_id: c.deceasedMemberId,
            current_state: c.currentState,
            verifier_decision_id: c.verifierDecisionId,
            verifier_actor_display: c.verifierActorDisplay,
            verifier_reason_code: c.verifierReasonCode,
            verifier_rationale: verifierRationale,
            verifier_rationale_withheld: withheldReason,
            signals_summary: c.signalsSummary,
            concealment_flags: c.concealmentFlags,
            routed_to_r9: c.routedToR9,
            r9_approved: c.r9Approved,
    under_correction: c.underCorrection,
    name_difference_reasons: c.nameDifferenceReasons as ('initial' | 'married_name' | 'bank_shortened_name')[],
            approval_name_highlight: highlights.get(c.claimCaseId) ?? null,
            approval_warnings: warningsOf(c.claimCaseId),
            finally_approved_elsewhere: elsewhereOf(c.claimCaseId),
            fraud_flag: fraudFlagOf(c.claimCaseId),
            nominee_finding: nomineeFindingOf(c.claimCaseId),
            ...markOf(c.claimCaseId),
          };
        };
        const ready_to_freeze = await Promise.all(pending.readyToFreeze.map(mapCase));
        const escalated = await Promise.all(pending.escalated.map(mapCase));
        const voted_pending_commit = await Promise.all(pending.votedPendingCommit.map(mapCase));
        // ⭐ Story 14.1 (AC6) — the disaster-window pacing preview (null with no active window — N9).
        const throttle = await claim.getCycleFreezeDisasterThrottle(tx.tx, ctx.pariwarId);
        ok = true;
        void reply.status(200);
        return {
          pariwar_id: ctx.pariwarIdStr,
          ready_to_freeze,
          escalated,
          voted_pending_commit,
          reason_options: warnings === null ? [] : toReasonOptionsDto(warnings.options),
          disaster_throttle:
            throttle === null
              ? null
              : {
                  window_id: throttle.windowId,
                  monthly_claim_cap: throttle.monthlyClaimCap,
                  committed_this_month: throttle.committedThisMonth,
                  remaining: throttle.remaining,
                  would_hold_claim_ids: throttle.wouldHoldClaimIds,
                },
        };
      } finally {
        await closeScopeTx(tx, ok);
      }
    },

    /**
     * POST …/admin/cycle-freeze/decision — the per-claim vote/route/resolve (AC2/AC3/AC4/AC4b). Dispatches
     * by action; the contract superRefine already enforced the D-F reason-code rules at the boundary, and
     * the domain writer re-checks (defense-in-depth).
     */
    async postDecision(request: FastifyRequest, reply: FastifyReply): Promise<CycleFreezeDecisionResponse> {
      const ctx = await contextOf(request);
      const body = request.body as CycleFreezeDecisionRequest;
      const claimCaseId = ids.claimId(body.claim_case_id);
      const rationaleCiphertext = await encryptOptionalTrusteeRationale(
        body.rationale,
        ctx.pariwarIdStr,
        deps.encryption,
      );

      const base = {
        claimCaseId,
        pariwarId: ctx.pariwarId,
        reasonCode: body.reason_code ?? null,
        rationaleCiphertext,
        actorId: ctx.actorId,
        actorDisplay: ctx.actorDisplay,
        actor: 'trustee' as const,
      };

      // ⚠⚠ AN EXHAUSTIVE MAP, ⛔ NOT A TERNARY CHAIN — Story 6.18 (AC11). The chain this replaces
      // FELL THROUGH to `…vote` for any unrecognised action, so adding `return_to_district_admin`
      // would have silently audited every RETURN as a VOTE: the opposite act, on the one surface
      // where the audit line IS the trail (the return mints ⛔ no event). A `Record<Action, …>` makes
      // the next action a COMPILE error instead of a wrong audit line.
      const AUDIT_TYPE_BY_ACTION: Record<CycleFreezeDecisionAction, AuthAuditEventType> = {
        approve: 'admin_cycle_freeze.vote',
        deny: 'admin_cycle_freeze.vote',
        route_to_r9: 'admin_cycle_freeze.route',
        resolve_escalation: 'admin_cycle_freeze.escalation_resolved',
        return_to_district_admin: 'admin_cycle_freeze.returned',
      };
      const auditType: AuthAuditEventType = AUDIT_TYPE_BY_ACTION[body.action];

      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.TrusteeDecisionResult | undefined;
      // ⭐ Story 6.28 H(iv) (Trap 14) — the refusal is CAPTURED, the refused transaction closes in `finally`, and only then
      // may the paid-death closure run (its own transaction) before the 409 is translated.
      let refused: { readonly err: unknown } | null = null;
      try {
        // ⭐ Story 6.19c (`-273` §4, `-274` 1d) — while the claim is HELD (a closures row of its live return escalated or
        // under review), ONLY the Super Admin decides it: the vote (approve AND deny) and a new return are refused 409
        // `cycle_freeze.escalated` — inside this scope-tx, AFTER the trustee advisory lock, for EVERY actor (this route
        // also accepts `super_admin`). `voteOnFrozenClaim` is ⛔ changed (AC10).
        if (body.action === 'approve' || body.action === 'deny' || body.action === 'return_to_district_admin') {
          await claim.assertCorrectionClaimNotHeld(scopeTx.client, ctx.pariwarId, claimCaseId);
        }
        switch (body.action) {
          case 'approve':
            // ⭐ Story 6.23b (EA4; Trap 2) — the warning reason rides its OWN field (⛔ the trustee `reason_code`).
            result = await claim.voteOnFrozenClaim(scopeTx.client, {
              ...base,
              outcome: 'approved',
              warningReasonCode: body.warning_reason_code ?? null,
            });
            break;
          case 'deny':
            result = await claim.voteOnFrozenClaim(scopeTx.client, { ...base, outcome: 'denied' });
            break;
          case 'route_to_r9':
            result = await claim.routeToR9(scopeTx.client, base);
            break;
          // Story 6.18 (AC11) — the Pariwar Admin returns the claim to the District Admin with a
          // note. Metadata-only: the domain writer emits ⛔ no event and moves ⛔ no state, and it
          // deliberately does ⛔ not go near `voteOnFrozenClaim`, which would OPEN THE FREEZE on a
          // claim the Pariwar Admin just declined to advance.
          case 'return_to_district_admin': {
            if (body.must_act === undefined) {
              // Defense-in-depth (the `escalation_outcome` precedent): the contract superRefine already requires it.
              throw new BadRequestError('must_act is required when returning a claim', 'cycle_freeze.must_act_required');
            }
            result = await claim.returnToDistrictAdmin(scopeTx.client, base);
            // ⭐ Story 6.19b (AC16, D25) — WHO MUST ACT, written in the SAME transaction as the return row, and the first
            // reminder run it opens (a `family` run from the return's IST date, else a `staff` run — AC2). The mark's
            // note IS the return's rationale (⛔ a second copy is ⛔ written). `set_by_role` is the role whose grant
            // authorised THIS route (`-270`: `super_admin` when the Super Admin bundle is what matched).
            if (!request.scopeTx) {
              // Programming error — this route requires the scope-resolution pre-handler to have already run.
              throw new Error('[cycle-freeze] return_to_district_admin ran without scope-resolution');
            }
            const grants = request.scopeGrants ?? (await loadActorGrants(request.scopeTx, ctx.actorId));
            const matchedRole = rbac.matchingGrantRole(
              grants,
              'cycle.freeze',
              { dimension: 'pariwar', value: ctx.pariwarIdStr, pariwarId: ctx.pariwarIdStr },
              { resolver: geoTreeResolverForRequest(request) },
            );
            // The route's own gate already required this key — a `null`/unrecognised re-check result is a
            // programming error (grant/context drift), never a real "nobody authorised this" case.
            if (matchedRole !== 'pariwar_admin' && matchedRole !== 'super_admin') {
              throw new Error(`[cycle-freeze] return_to_district_admin: no matching grant role resolved (got ${String(matchedRole)})`);
            }
            await claim.writeCorrectionMark(scopeTx.client, {
              pariwarId: ctx.pariwarId,
              claimCaseId,
              mustAct: body.must_act,
              actorId: ctx.actorId,
              actorDisplay: ctx.actorDisplay,
              setByRole: matchedRole,
              noteCiphertext: null,
              isReturnMark: true,
              // Story 6.19c (S-T3) — the HOLD, REQUIRED (a new return on a held claim is refused above; a stale row of
              // an EARLIER return holds ⛔ nothing — S-T9).
              hold: claim.isCorrectionClaimHeld,
              // ⛔ No `now` on a return mark (K5): day 0 is the return's OWN IST date (its `decided_at`, AC2, taken
              // from the live return) and the mark's `set_at` is the DB's `clock_timestamp()` column default — a
              // clock passed here could only ever split day 0 from `decided_at`, so the writer's input refuses it.
              // (On the change route `now` drives the NEW run's day 0, never `set_at`.)
            });
            break;
          }
          case 'resolve_escalation':
            if (body.escalation_outcome === undefined) {
              // Defense-in-depth (the reason-code precedent): the contract superRefine already requires
              // this, but a route/schema-wiring mistake must fail loud here too, not flow `undefined` into
              // a domain function typed to expect 'approved' | 'denied'.
              throw new BadRequestError(
                'escalation_outcome is required for resolve_escalation',
                'cycle_freeze.escalation_outcome_required',
              );
            }
            result = await claim.resolveEscalation(scopeTx.client, {
              ...base,
              outcome: body.escalation_outcome,
              // ⭐ Story 6.23b (EA3) — the contract allows it only on a resolution to `approved`.
              warningReasonCode: body.warning_reason_code ?? null,
            });
            break;
          default:
            throw new BadRequestError('Unknown action', 'cycle_freeze.unknown_action');
        }
        ok = true;
      } catch (err) {
        audit(
          request,
          'admin_cycle_freeze.rejected',
          ctx,
          {
            claim_case_id: body.claim_case_id,
            action: body.action,
            reason_code: body.reason_code ?? null,
            // Story 6.23b (EA9; RD15) — codes and counts only; kinds OMITTED when the refusal does ⛔ not know them.
            ...(refusedApprovalWarningAudit(err, body.warning_reason_code ?? null) ?? {}),
          },
          body.claim_case_id,
        );
        refused = { err };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      if (refused !== null) {
        await closeClaimsAfterFinalStop(deps, request.log, refused.err, {
          pariwarId: ctx.pariwarId, claimCaseId, actorId: ctx.actorId, site: 'cycle_freeze.vote',
        });
        // ⭐ Story 6.39c (S15) — on an escalation the way round is different: approve it, then refuse in the final vote.
        translateLapseGuard(refused.err, 'cycle_freeze', { escalation: body.action === 'resolve_escalation' });
        return translateCycleFreezeError(refused.err);
      }
      // Every `switch` case above either assigns `result` or throws before `ok = true` — guarded explicitly
      // (not `!`-asserted) so a future reordering surfaces as a controlled 500, not an unhandled TypeError.
      if (result === undefined) throw new Error('[cycle-freeze] vote/act completed without a result');

      audit(request, auditType, ctx, {
        claim_case_id: result.decision.claimCaseId,
        phase: result.decision.phase,
        outcome: result.decision.outcome,
        reason_code: result.decision.reasonCode ?? null,
        // ⭐ Story 6.16a (AC14) — did this vote write `claim.denied_no_appeal`? (⛔ Not "the account is free": another claim can hold it.) On a vote only.
        ...(result.deniedNoAppeal !== undefined ? { denied_no_appeal: result.deniedNoAppeal } : {}),
        // Story 6.19b (AC9b) — the return's "who must act" mark rides the return's own line (non-PII).
        ...(body.action === 'return_to_district_admin' && body.must_act !== undefined ? { must_act: body.must_act } : {}),
        // Story 6.15 (AC3) — the R14 clause-version snapshot on a concealment decision (non-PII); absent
        // for every non-concealment decision.
        ...(result.concealmentClauseVersionId != null
          ? { concealment_clause_version_id: result.concealmentClauseVersionId }
          : {}),
        // ⭐ Story 6.23b (EA9; RD15) — an APPROVAL's warning kinds + the code sent (⛔ on a deny / route / return).
        ...(result.decision.outcome === 'approved'
          ? approvedWarningAudit(result.approvalWarningKinds, body.warning_reason_code ?? null)
          : {}),
      }, result.decision.claimCaseId);
      void reply.status(201);
      return toDecisionResponse(result);
    },

    /**
     * ⭐ Story 6.28 (`2026-10-11-319` OP14 (b)) — POST …/admin/cycle-freeze/claims/:claimCaseId/close-for-paid-death —
     * "Close this claim": runs OP4's paid-death closure in its OWN transaction with `lock_timeout` (⛔ nothing of the claim
     * is read in `request.scopeTx` — Fact 5), the HUMAN actor (`trustee`). `this_claim_closed: false` + ⛔ no change when
     * ⛔ no payment is committed. When the claim keeps its appeal / FQ5 holds it, `this_claim_closed: false` — but the walk
     * still closes the death's OTHER closable claims (the ruled outcome, Q1 A), counted in `closed_count` (code review
     * round 3, `2026-10-12-320` D2 A — AC11 amended). A lock timeout ⇒ a retryable 503; an unknown / other-Pariwar
     * claim ⇒ 404. ⛔ Never another claim's id in the body.
     */
    async postCloseForPaidDeath(request: FastifyRequest, reply: FastifyReply): Promise<CloseForPaidDeathResponse> {
      const ctx = await contextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const outcome = await closeClaimsOfPaidDeathForClaim(deps, request.log, {
        pariwarId: ctx.pariwarId,
        claimCaseId,
        actor: 'trustee',
        actorId: ctx.actorId,
        site: 'cycle_freeze.close_for_paid_death',
      });
      if (outcome.kind === 'not_found') throw new NotFoundError('Claim not found', 'claim.not_found');
      if (outcome.kind === 'lock_timeout') {
        throw new ServiceUnavailableError('This claim could not be closed just now — please try again shortly.', 'cycle_freeze.close_busy');
      }
      if (outcome.kind === 'failed') {
        // A non-timeout failure inside `closeClaimsOfPaidDeathForClaim`'s own-tx (already logged there with full
        // detail) — a typed 500 with a stable code, matching the sibling branches' contract, ⛔ never a bare `Error`
        // that would fall through to the generic `internal.error` envelope.
        throw new ApiError(500, 'cycle_freeze.close_for_paid_death_failed', 'This claim could not be closed just now.');
      }
      const thisClaimClosed = outcome.result.closed.some((c) => c.toLowerCase() === claimCaseId.toLowerCase());
      audit(request, 'admin_cycle_freeze.closed_for_paid_death', ctx, {
        claim_case_id: claimCaseId,
        this_claim_closed: thisClaimClosed,
        closed_count: outcome.result.closed.length,
      }, claimCaseId);
      void reply.status(200);
      return { this_claim_closed: thisClaimClosed, closed_count: outcome.result.closed.length };
    },

    /**
     * POST …/admin/cycle-freeze/commit — the step-up-gated bulk commit (AC5) + the POST-COMMIT pool-spawn
     * trigger (AC6). commitCycleFreeze owns the writer tx (DB work only); ONLY on a clean commit does the
     * HANDLER fire the injected PoolSpawnTrigger (best-effort, outside the tx) then flip trigger_delivered.
     * A trigger failure NEVER rolls back the committed freeze; a re-submitted commit_id is a no-op replay.
     */
    async postCommit(request: FastifyRequest, reply: FastifyReply): Promise<CycleFreezeCommitResponse> {
      const ctx = await contextOf(request);
      const body = request.body as CycleFreezeCommitRequest;
      const commitId = ids.cycleFreezeCommitId(body.commit_id);

      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.CommitCycleFreezeResult;
      let frozenRefs: Array<{ claimCaseId: string; deceasedMemberId: string }> = [];
      try {
        result = await claim.commitCycleFreeze(scopeTx.client, {
          pariwarId: ctx.pariwarId,
          commitId,
          actorId: ctx.actorId,
          actorDisplay: ctx.actorDisplay,
          actor: 'trustee',
        });
        // Capture the frozen {claim, deceased} refs INSIDE the committed tx (the trigger fires AFTER commit).
        frozenRefs = await claim.getFrozenClaimRefs(scopeTx.tx, ctx.pariwarId, result.committedClaimIds);
        ok = true;
      } catch (err) {
        audit(request, 'admin_cycle_freeze.rejected', ctx, {
          commit_id: body.commit_id,
          action: 'commit',
          // Story 7.20 — ⚠ only a hash of `context` is stored, as for every reason.
          ...(err instanceof poolDomain.PoolFixedAmountNotConfiguredError ? { reason: 'contribution_amount_not_set' } : {}),
        });
        return translateCycleFreezeError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }

      // Post-commit audit (NON-PII — the committed set size, never the rationale).
      audit(request, 'admin_cycle_freeze.committed', ctx, {
        commit_id: result.commit.commitId,
        committed_count: result.committedClaimIds.length,
        idempotent_replay: result.idempotentReplay,
      });

      // POST-COMMIT pool-spawn trigger (AC6) — fires whenever the commit's durable record hasn't yet
      // recorded a successful delivery, on a FRESH commit OR a re-submitted replay alike. This is what
      // makes redelivery actually self-healing (other suggestion #1 amended): a fresh commit whose trigger
      // throws leaves `trigger_delivered=false`, and the NEXT client retry of the SAME commit_id — which is
      // necessarily a replay — must still attempt delivery, not skip it. Best-effort: a failure here never
      // rolls back the durable freeze.
      //
      // A SESSION-scoped advisory lock (not the per-claim tx-scoped kind used elsewhere in this module)
      // guards the fire+flip as one critical section, held across the injected trigger's external call —
      // without it, two concurrent requests for the SAME commit_id (a double-click, two tabs, a client
      // retry racing a slow in-flight request) could both read `trigger_delivered = false` and both invoke
      // the trigger (review addendum, 2026-07-13). A losing request never blocks on the lock: if it can't
      // acquire it immediately, another request is already handling delivery for this commit_id, so this
      // one just returns its own (possibly stale) snapshot — still best-effort, never fails the response.
      let triggerDelivered = result.commit.triggerDelivered;
      if (!triggerDelivered) {
        const lockClient = await deps.pool.connect();
        try {
          const acquired = await claim.tryAcquireCommitTriggerLock(lockClient, result.commit.commitId);
          if (acquired) {
            try {
              const recheckTx = await openScopeTx(deps, ctx.pariwarIdStr);
              let recheckOk = false;
              let stillPending = true;
              try {
                stillPending = !(await claim.getCycleFreezeCommitTriggerDelivered(recheckTx.tx, ctx.pariwarId, commitId));
                recheckOk = true;
              } finally {
                // A READ-ONLY tx: a failed COMMIT loses nothing and must ⛔ fail a durably committed freeze (`closeScopeTx`
                // rethrows a failed COMMIT since 6.36a's review, 2026-10-15).
                await closeScopeTx(recheckTx, recheckOk).catch(() => undefined);
              }
              if (stillPending) {
                try {
                  await trigger({
                    pariwar_id: ctx.pariwarIdStr,
                    commit_id: result.commit.commitId,
                    frozen_claims: frozenRefs.map((r) => ({
                      claim_case_id: r.claimCaseId,
                      deceased_member_id: r.deceasedMemberId,
                    })),
                    attestation: {
                      actor_id: ctx.actorId,
                      actor_display: ctx.actorDisplay,
                      committed_at: result.commit.committedAt.toISOString(),
                    },
                  });
                  const flipTx = await openScopeTx(deps, ctx.pariwarIdStr);
                  let flipOk = false;
                  try {
                    await claim.markCycleFreezeTriggerDelivered(flipTx.client, ctx.pariwarId, commitId);
                    flipOk = true;
                  } finally {
                    await closeScopeTx(flipTx, flipOk);
                  }
                  triggerDelivered = true;
                } catch {
                  // Best-effort, self-healing — a failed/slow trigger must never fail a durably-committed freeze.
                }
              } else {
                // Another request delivered it while we waited for the lock.
                triggerDelivered = true;
              }
            } finally {
              await claim.releaseCommitTriggerLock(lockClient, result.commit.commitId);
            }
          }
        } finally {
          lockClient.release();
        }
      }

      // ⭐ Story 6.28 OP4 H(i) (`2026-10-11-319`) — a payment is COMMITTED: close every other open claim of each committed
      // death, once per distinct death, each in its OWN transaction (the intake key first), AFTER the trigger block and
      // outside its session lock, on EVERY response — a fresh commit OR a replay (`committedClaimIds` is populated on a
      // replay), so a crash before this point heals on the retry. Idempotent; a failure is logged and ⛔ never fails the
      // committed freeze (R2 — the guard, OP2, is the control).
      for (const deceasedMemberId of [...new Set(frozenRefs.map((r) => r.deceasedMemberId))]) {
        await closeClaimsOfPaidDeathInOwnTx(deps, request.log, {
          pariwarId: ctx.pariwarId,
          deceasedMemberId: ids.memberId(deceasedMemberId),
          actor: 'system',
          actorId: ctx.actorId,
          site: 'cycle_freeze.commit',
        });
      }

      void reply.status(200);
      return {
        commit_id: result.commit.commitId,
        pariwar_id: result.commit.pariwarId,
        actor_display: result.commit.actorDisplay,
        committed_claim_ids: result.committedClaimIds,
        trigger_delivered: triggerDelivered,
        committed_at: result.commit.committedAt.toISOString(),
        idempotent_replay: result.idempotentReplay,
        // ⭐ Story 14.1 (DL8) — what a disaster window held back, read from the commit ROW (a replay reads it — ⛔ recomputed).
        held_count: result.commit.heldClaimIds?.length ?? 0,
        disaster_window_id: result.commit.disasterWindowId ?? null,
      };
    },
  };
}
