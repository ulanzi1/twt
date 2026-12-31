// Internal 3-stage appeal handlers — Story 6.16 (Task 7; AC1–AC11). The LAST story of Epic 6.
//
// The appeal surfaces (v1 admin actor = pariwar_admin/district_admin-as-Trustee-Lite, D-B):
//   · member/operator initiate (AC1/AC7)  — a denied claimant, or an operator on-behalf under AR-61.
//   · Stage-1 District-Admin review (AC2)  — reverse | advance; the D-D reviewer-conflict enforced in domain.
//   · Stage-2 panel open/vote/finalize/cancel (AC3) — the R9-shaped panel; finalize is the sole lifecycle write.
//   · Stage-3 Trustee discretion (AC4)     — reverse | uphold-final; uphold clears the freeze.
//   · decisions-by-reviewer audit (AC6)    — bounded, clamped, + the D-H sla_breached/elapsed_days fields.
//   · member claim status (AC7; `GET …/member/claims/:id/status` since ⭐ Story 6.44) — eligibility + stage/outcome + the external-remedy disclosure.
//
// ── Concerns THIS file owns (the 6.11/6.13/6.14 posture) ────────────────────────────────────
// (1) ACTOR-DISPLAY (R5) resolves FIRST for every admin write — server-side from users.display_name;
//     NULL/empty → AdminDisplayNameMissingError (409) fail-closed.
// (2) The rationale (Tier-1 PII, AC10) is ENCRYPTED BEFORE the writer; reads DECRYPT AFTER authorization with
//     the decrypt-FAILURE-DISTINCT sentinel.
// (3) AUDIT IS A POST-COMMIT SINK — NON-PII (claim id + stage + decision/outcome + disposition + reason_code);
//     NEVER the rationale. Rejected attempts are audited too (fail-closed AND audited).
// (4) THE D-G GO-LIVE GATE — every STAGE-adjudication write checks the Pariwar's appeal_flow legal-review
//     status and fails-closed (503) until counsel clears it (AC8). Initiate is NOT gated (a claimant's right
//     to file must not be blocked by a trust-side config; the gate protects the ADJUDICATION, not the filing).

import {
  type AdminAppealCaseResponse,
  type AppealCaseFacts,
  type AppealCasesQuery,
  type AppealCasesResponse,
  type AppealDecisionResponse,
  type AppealDecisionsByReviewerQuery,
  type AppealDecisionsByReviewerResponse,
  type AppealEligiblePanelResponse,
  type AppealPanelFinalizeResponse,
  type AppealPanelSessionResponse,
  type AppealPanelVoteResponse,
  type AppealReviewersResponse,
  type AppealStage,
  type AppealStage1ReviewRequest,
  type AppealStage2CancelRequest,
  type AppealStage2FinalizeRequest,
  type AppealStage2OpenRequest,
  type AppealStage2VoteRequest,
  type AppealStage3DecideRequest,
  type AppealTrusteeAnswer,
  type HelplineAppealClaimsResponse,
  type InitiateAppealResponse,
  type MemberClaimStatusResponse,
} from '@twt/contracts';
import { claim, ids, kyc, rbac } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { CLAIM_APPEAL_DECISION_FIELD_CLASS, CLAIM_APPEAL_VOTE_FIELD_CLASS } from '../../context.js';
import {
  AdminDisplayNameMissingError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../http-errors.js';
import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { geoTreeResolverForRequest, loadActorGrants } from '../rbac/index.js';
import { underSavepoint } from './later-approval-warnings.js';
import { familyReaderKeysOf, familySeenOf, translateAppealFamilyRefusal } from './claims.appeal-family.handlers.js';
import { readFamilyMarksView, readRefusalView, readVisitView, staffNote } from './appeal-refusal-view.js';
import { assertAppealFlowLive, isAppealFlowLive } from './appeal-flow-live.js';
import { readClaimsHiddenFromReader, withheldNote, withheldReasonOn } from './hidden-reader-notes.js';
import {
  decryptAppealRationale,
  encryptAppealDecisionRationale,
  encryptAppealVoteRationale,
} from './appeal-crypto.js';
import { decodeListCursor, encodeListCursor } from './list-cursor.js';
import { toReadable } from './nominee-finding-crypto.js';
import { decryptLapseExceptionText } from './lapse-exception-crypto.js';
import { readToldRefusalReason } from './told-refusal-reason.js';

/** Story 6.16 — the three appeal keys: Stage 1 at the claim's district, Stages 2 and 3 at the Pariwar. */
export const APPEAL_REVIEW_KEY = 'claim.appeal_review';
export const APPEAL_VOTE_KEY = 'claim.appeal_vote';
export const APPEAL_FINAL_KEY = 'claim.appeal_final';

/** Map an appeal domain error to its stable HTTP shape. Rethrows ApiErrors + anything unknown as-is. */
function translateAppealError(err: unknown): never {
  // ⭐ Story 6.43 (DL12) — a final no waits until what the family sent has been opened.
  translateAppealFamilyRefusal(err);
  if (err instanceof claim.AppealClaimNotFoundError || err instanceof claim.AppealPanelClaimNotFoundError) {
    throw new NotFoundError('Claim not found', 'claim.not_found');
  }
  if (err instanceof claim.AppealNotDeniedError) {
    throw new ConflictError('An appeal can only be initiated on a denied claim', 'appeal.not_denied');
  }
  // Story 6.19c (AC7) — a claim CLOSED for no response: the second refusal, ⛔ appealable — its own code (⛔ `not_denied`:
  // the claim IS denied).
  if (err instanceof claim.AppealClosedNoResponseError) {
    throw new ConflictError(
      'This claim was closed because the family did not respond — it cannot be appealed; the family may file again through the helpline',
      'appeal.closed_no_response',
    );
  }
  if (err instanceof claim.AppealAlreadyExhaustedError) {
    throw new ConflictError('This claim already has an appeal journey', 'appeal.already_exhausted');
  }
  // ⭐ Story 6.24a RF14 (`2026-10-07-291` Q1 A) — a refusal on suspicion of a post-death nominee change can be appealed for
  // 90 days from the refusal; after that, ⛔ never a 500. `appeal_until` = the last IST date it could be (YYYY-MM-DD).
  if (err instanceof claim.AppealTimeLimitPassedError) {
    throw new ConflictError(
      `The time to appeal this refusal ended on ${err.appealUntil}`,
      'appeal.suspicion_refusal_time_limit_passed',
      { appeal_until: err.appealUntil },
    );
  }
  // ⭐ Story 6.40 (`2026-12-15-592` item 2, DL2 (iii)) — the family's own initiation of a still-initiable `-239` refusal: its
  // appeal is filed through the helpline (a CHANNEL rule). Member route only (⛔ admin client, ⛔ OpenAPI).
  if (err instanceof claim.AppealSuspicionRefusalViaHelplineError) {
    throw new ConflictError(
      'This refusal can be appealed through the helpline, which files the appeal for the family',
      'appeal.suspicion_refusal_via_helpline',
    );
  }
  if (err instanceof claim.AppealStageMismatchError) {
    throw new ConflictError('This claim is not at the expected appeal stage', 'appeal.stage_mismatch');
  }
  if (err instanceof claim.AppealNoJourneyError) {
    throw new ConflictError('This claim has no appeal journey', 'appeal.no_journey');
  }
  // ⭐ Story 6.39c (DL7, AC5; S13) — an appeal about a lapsed membership is a trustee's.
  if (err instanceof claim.AppealTrusteeDecidesError) {
    throw new ConflictError("This person's membership had lapsed before the death. Only a trustee can decide this appeal.", 'appeal.trustee_decides');
  }
  if (err instanceof claim.AppealReviewerConflictError) {
    throw new ConflictError('You already adjudicated this claim — a Stage-1 reviewer must be independent', 'appeal.reviewer_conflict');
  }
  if (err instanceof claim.AppealDispositionCategoryError) {
    throw new BadRequestError('The disposition category is invalid for this decision', 'appeal.disposition_invalid');
  }
  if (err instanceof claim.AppealPanelClaimNotInStage2Error) {
    throw new ConflictError('This claim is not at appeal stage 2', 'appeal.not_stage2');
  }
  if (err instanceof claim.AppealPanelSessionExistsError) {
    throw new ConflictError('An appeal panel session already exists for this claim', 'appeal.panel_session_exists');
  }
  if (err instanceof claim.AppealPanelTooSmallError) {
    throw new BadRequestError('The appeal panel is below the minimum of two members', 'appeal.panel_too_small');
  }
  if (err instanceof claim.AppealPanelTooLargeError) {
    throw new BadRequestError('The appeal panel roster is too large', 'appeal.panel_too_large');
  }
  if (err instanceof claim.AppealPanelMemberUnauthorizedError) {
    throw new ForbiddenError('A designated panel member is not authorized to vote', 'appeal.panel_member_unauthorized');
  }
  if (err instanceof claim.AppealPanelNoLiveSessionError) {
    throw new ConflictError('This claim has no live appeal panel session', 'appeal.panel_no_live_session');
  }
  if (err instanceof claim.AppealPanelSessionFinalizedError) {
    throw new ConflictError('This appeal panel session is already finalized', 'appeal.panel_session_finalized');
  }
  if (err instanceof claim.AppealPanelActorNotOnPanelError) {
    throw new ForbiddenError('You are not a member of this appeal panel', 'appeal.not_on_panel');
  }
  if (err instanceof claim.AppealPanelVoteRevisionConflictError) {
    throw new ConflictError('Your vote was updated concurrently — reload and try again', 'appeal.vote_revision_conflict');
  }
  if (err instanceof claim.AppealPanelVoteConflictError) {
    throw new ConflictError('A live vote already exists — reload and try again', 'appeal.vote_conflict');
  }
  if (err instanceof claim.AppealPanelQuorumNotMetError) {
    throw new ConflictError('Not enough votes have been cast to finalize (quorum not met)', 'appeal.quorum_not_met', {
      cast_votes: err.castVotes,
      quorum_required: err.quorumRequired,
    });
  }
  if (err instanceof claim.AppealPanelDispositionRequiredError) {
    throw new BadRequestError('A disposition category is required when the panel reverses', 'appeal.disposition_required');
  }
  if (err instanceof claim.AppealPanelSessionAlreadySupersededError) {
    throw new ConflictError('This session was already cancelled — reload and try again', 'appeal.panel_session_superseded');
  }
  if (err instanceof claim.AppealPanelCancelUnauthorizedError) {
    throw new ForbiddenError('Cancelling a session with live votes requires an elevated actor', 'appeal.panel_cancel_unauthorized');
  }
  if (err instanceof claim.AppealCiphertextStorageError) {
    throw new BadRequestError('The rationale could not be stored', 'appeal.rationale_storage_invalid');
  }
  if (err instanceof claim.ClaimStreamConcurrencyError) {
    throw new ConflictError('This claim was updated concurrently — reload and try again', 'appeal.stream_conflict');
  }
  throw err;
}

function appealRejectionReason(err: unknown): string {
  if (err instanceof claim.AppealFamilyRefusedError) return `family_${err.reason}`;
  return err instanceof Error ? err.name : 'unknown';
}

interface AdminAppealContext {
  actorId: string;
  pariwarId: ids.PariwarId;
  pariwarIdStr: string;
  actorDisplay: string;
}

/**
 * ⭐ Story 6.24a RF6 — a reversal of a `-239` refusal CLOSES the death's other claims in its own transaction. A claim it
 * could ⛔ never close (its payment committed / paid — Story 6.28 OP13 made a claim past only the final vote closable;
 * REACHABLE, `2026-10-08-294` §2 — Invariant 3's after-payment residual, Q2 A) is RECORDED, ⛔ never silently:
 * an error-level log with ids only, and the ids in the reversal's own audit line (returned here as audit context).
 */
export function heldClaimsAuditContext(
  request: FastifyRequest,
  claimCaseId: string,
  held: claim.CloseClaimsHeldBySuspicionAppealResult | undefined,
): Record<string, unknown> {
  if (!held || !held.applied) return {};
  for (const n of held.notClosed) {
    request.log.error(
      { claim_case_id: claimCaseId, held_claim_case_id: n.claimCaseId, held_claim_state: n.state },
      'suspicion appeal allowed: another claim of the death has its payment committed (approved / settled) — NOT closed',
    );
  }
  return {
    held_claims_closed: held.closed,
    held_claims_not_closed: held.notClosed.map((n) => ({ claim_case_id: n.claimCaseId, state: n.state })),
  };
}

export function createAppealHandlers(deps: AppDeps) {
  /** Establish the admin request context + resolve the R5 display snapshot FIRST (fail-closed on missing). */
  async function adminContextOf(request: FastifyRequest): Promise<AdminAppealContext> {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    const actorDisplay = await getDisplayName(deps.pool, actorId);
    if (actorDisplay === null) throw new AdminDisplayNameMissingError(actorId);
    return { actorId, pariwarId: ids.pariwarId(scopeTx.pariwarId), pariwarIdStr: scopeTx.pariwarId, actorDisplay };
  }

  function audit(request: FastifyRequest, type: AuthAuditEventType, actorId: string, pariwarId: ids.PariwarId, context: Record<string, unknown>): void {
    emitAuthAudit(deps, request, type, { actorId, pariwarId, context });
  }

  /** ⭐ Story 6.16a — which of the three keys the caller holds, with the route gate's own predicate and scopes. ⛔ An audit line for a "no". */
  async function appealKeysOf(request: FastifyRequest, ctx: AdminAppealContext): Promise<claim.AppealListViewerKeys> {
    const grants = request.scopeGrants ?? (await loadActorGrants(request.scopeTx!, ctx.actorId));
    const resolver = geoTreeResolverForRequest(request);
    const holds = (key: string, dimension: rbac.ScopeDimension, value: string | null): boolean =>
      rbac.hasPermission(grants, key, { dimension, value, pariwarId: ctx.pariwarIdStr }, { resolver });
    return {
      reviewAt: (district) => holds(APPEAL_REVIEW_KEY, 'district', district),
      vote: holds(APPEAL_VOTE_KEY, 'pariwar', ctx.pariwarIdStr),
      final: holds(APPEAL_FINAL_KEY, 'pariwar', ctx.pariwarIdStr),
    };
  }

  /**
   * ⭐ Story 6.16a (DL4, AC5) — the dead member's name, the refusal that stands (or, ⭐ Story 6.43, the one a won review was about), and every step decided so far. ⛔ Called for an appeal a trustee decides or decided.
   * `withheld` is the reader's ONE answer for every note here (AC6): with it set, ⛔ one is decrypted, and every note says so whether or not one was written.
   */
  async function caseFacts(
    request: FastifyRequest,
    ctx: AdminAppealContext,
    tx: ScopeTx,
    claimRow: { readonly claimCaseId: ids.ClaimId; readonly deceasedMemberId: ids.MemberId },
    withheld: ReturnType<typeof withheldReasonOn>,
  ): Promise<AppealCaseFacts> {
    const pariwarId = ctx.pariwarIdStr;
    const db = tx.tx;
    const nameCiphertext = await kyc.getMemberNameCiphertext(db, ctx.pariwarId, claimRow.deceasedMemberId);
    const decisions: AppealCaseFacts['decisions'] = [];
    for (const d of await claim.listAppealDecisions(db, ctx.pariwarId, claimRow.claimCaseId)) {
      decisions.push({
        stage: d.stage,
        decision: d.decision,
        disposition_category: d.dispositionCategory,
        by_display: d.reviewerDisplay,
        at: d.decidedAt.toISOString(),
        ...(await staffNote(request, claimRow.claimCaseId, withheld, d.rationaleCiphertext, (c) => decryptAppealRationale(c, pariwarId, CLAIM_APPEAL_DECISION_FIELD_CLASS, deps.encryption))),
      });
    }
    return {
      deceased_name: nameCiphertext === null ? null : await toReadable(request, 'appeal_case.member_name', () => decryptKycField(nameCiphertext, pariwarId, deps.encryption)),
      refusal: await readRefusalView(deps, request, tx, ctx.pariwarId, claimRow.claimCaseId, withheld),
      decisions,
    };
  }

  /** ⭐ Story 6.43 (DL22) — what the trustee answered on the family's appeal, whole. The FIRST decision on the claim: a later one can only follow a spent appeal. */
  async function trusteeAnswerView(
    request: FastifyRequest,
    ctx: AdminAppealContext,
    tx: ScopeTx,
    claimCaseId: ids.ClaimId,
    withheld: ReturnType<typeof withheldReasonOn>,
  ): Promise<AppealTrusteeAnswer | null> {
    const d = (await claim.listLapseDecisionsOfClaim(tx.tx, ctx.pariwarId, claimCaseId)).at(-1);
    if (!d) return null;
    const text = async (what: string, c: string): Promise<AppealTrusteeAnswer['reasons']> =>
      withheld !== null ? withheldNote(withheld) : toReadable(request, what, () => decryptLapseExceptionText(c, ctx.pariwarIdStr, deps.encryption));
    return {
      exception_id: d.exceptionId,
      decision: d.decision,
      reason_code: d.reasonCode,
      reasons: await text('appeal_case.trustee_reasons', d.exceptionReasonsCiphertext),
      proof: d.exceptionProofCiphertext === null ? null : await text('appeal_case.trustee_proof', d.exceptionProofCiphertext),
      family_contact: d.familyContact,
      decided_by_display: d.decidedByDisplay,
      decided_at: d.decidedAt.toISOString(),
    };
  }

  function toDecisionResponse(decision: claim.AppealDecisionResult['decision'], claimState: string, reversed: boolean): AppealDecisionResponse {
    return {
      appeal_decision_id: decision.appealDecisionId,
      claim_case_id: decision.claimCaseId,
      stage: decision.stage,
      decision: decision.decision,
      disposition_category: decision.dispositionCategory,
      claim_state: claimState,
      reversed,
    };
  }

  return {
    // ── AC1 — member self-initiate (member session; pariwar from the session) ──
    async postMemberInitiate(request: FastifyRequest, reply: FastifyReply): Promise<InitiateAppealResponse> {
      const memberIdStr = request.requestContext.actorId;
      const pariwarIdStr = request.requestContext.pariwarId;
      if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let result: claim.InitiateAppealResult;
      try {
        // Ownership (IDOR guard) FIRST — a mismatch is not-found, for every claim state (no existence / state oracle,
        // #46). ⭐ Story 6.40 (`2026-12-15-592` item 1): the claim's DECEASED is the session member — the rule every sibling
        // member claim route uses (shepherd, death-certificate, documents …; Ravi-mode: the family files on the dead member's
        // own account). ⛔ `claimant_actor_id`: every intake writes it NULL (Story 6.2 Decision #1).
        const claimRow = await claim.getClaimCase(scopeTx.tx, pariwarId, claimCaseId);
        if (!claimRow || claimRow.deceasedMemberId !== ids.memberId(memberIdStr)) {
          throw new NotFoundError('Claim not found', 'claim.not_found');
        }
        result = await claim.initiateAppeal(scopeTx.client, {
          claimCaseId,
          pariwarId,
          initiatedByActor: memberIdStr,
          initiatedOnBehalf: false,
          actor: 'member',
          // ⭐ Story 6.40 (DL2 (iii)) — a `-239` refusal is asked through the helpline (judged under the claim-row lock).
          refuseSuspicionChain: true,
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', memberIdStr, pariwarId, { claim_case_id: claimCaseId, action: 'initiate', reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'member_claim.appeal_initiated', memberIdStr, pariwarId, { claim_case_id: claimCaseId, on_behalf: false });
      void reply.status(201);
      return {
        appeal_id: result.appeal.appealId,
        claim_case_id: result.appeal.claimCaseId,
        current_stage: result.appeal.currentStage,
        status: result.appeal.status,
        initiated_on_behalf: result.appeal.initiatedOnBehalf,
        claim_state: result.claimState,
      };
    },

    // ── AC1/AR-61 — operator on-behalf initiate (admin session; helpline capability) ──
    async postOperatorInitiate(request: FastifyRequest, reply: FastifyReply): Promise<InitiateAppealResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.InitiateAppealResult;
      try {
        result = await claim.initiateAppeal(scopeTx.client, {
          claimCaseId,
          pariwarId: ctx.pariwarId,
          initiatedByActor: ctx.actorId,
          initiatedOnBehalf: true,
          actor: 'operator',
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, action: 'initiate_on_behalf', reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'member_claim.appeal_initiated', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, on_behalf: true });
      void reply.status(201);
      return {
        appeal_id: result.appeal.appealId,
        claim_case_id: result.appeal.claimCaseId,
        current_stage: result.appeal.currentStage,
        status: result.appeal.status,
        initiated_on_behalf: result.appeal.initiatedOnBehalf,
        claim_state: result.claimState,
      };
    },

    // ── ⭐ Story 6.24a RF14 (b) — the helpline appeal screen's read (`claim.file`) ──
    /**
     * GET …/admin/members/:memberId/appeals — the SELECTED deceased member's refused claims, each with whether the family
     * can appeal it now (judged by the initiation guard itself) and, for a `-239` refusal, its last date. ⛔ No PII. The
     * operator's read-back of the caller is the helpline page's SCRIPT (client-side, the D5 precedent). Audited.
     */
    async getHelplineAppealClaims(request: FastifyRequest, reply: FastifyReply): Promise<HelplineAppealClaimsResponse> {
      const ctx = await adminContextOf(request);
      const { memberId } = request.params as { memberId: string };
      const memberIdBrand = ids.memberId(memberId);
      const tx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let rows: claim.HelplineAppealEligibilityRow[];
      let holderRefused = new Set<string>();
      let memberAlive = new Set<string>();
      try {
        rows = await claim.listHelplineAppealEligibility(tx.tx, ctx.pariwarId, memberIdBrand);
        ok = true;
        // ⭐ Story 6.28 (OP10) — a closed claim's label follows its HOLDING claim (ONE statement). Decision SUPPORT
        // only (the staff label text) — a failed read degrades to "no holder-refused" rather than 500ing the
        // whole helpline list, matching OP14 (b)'s `readFinallyApprovedElsewhereDtos` — under a SAVEPOINT (code review
        // round 3): ⛔ never COMMIT an aborted transaction with `ok = true`.
        // ⭐ Story 6.22 (DL10 (iii) / (v)) — AND the closed claims whose member was FOUND ALIVE, in the SAME savepoint.
        ({ holderRefused, memberAlive } = await underSavepoint(tx.client, 'helpline_appeal_closed_holder_refused', async () => {
          const claimIds = rows.map((r) => r.claimCaseId);
          return {
            holderRefused: await claim.readClosedHolderRefusedBulk(tx.tx, ctx.pariwarId, claimIds),
            memberAlive: await claim.readClosedMemberAliveBulk(tx.tx, ctx.pariwarId, claimIds),
          };
        }).catch((err: unknown) => {
          request.log.warn({ err: err instanceof Error ? err.name : 'unknown' }, 'helpline appeal list: closed-claim label reads unavailable');
          return { holderRefused: new Set<string>(), memberAlive: new Set<string>() };
        }));
      } finally {
        await closeScopeTx(tx, ok);
      }
      audit(request, 'admin_appeal.helpline_read', ctx.actorId, ctx.pariwarId, {
        member_id: memberIdBrand,
        claim_count: rows.length,
        eligibilities: rows.map((r) => r.eligibility),
      });
      void reply.status(200);
      return {
        member_id: memberId,
        claims: rows.map((r) => ({
          claim_case_id: r.claimCaseId,
          claim_state: r.currentState,
          created_at: r.createdAt.toISOString(),
          eligibility: r.eligibility,
          appeal_until: r.appealUntil,
          closed_holder_refused: holderRefused.has(r.claimCaseId.toLowerCase()),
          closed_member_alive: memberAlive.has(r.claimCaseId.toLowerCase()),
        })),
      };
    },

    // ── AC7 — the family's status read (`…/status`) ──
    async getMemberStatus(request: FastifyRequest, reply: FastifyReply): Promise<MemberClaimStatusResponse> {
      const memberIdStr = request.requestContext.actorId;
      const pariwarIdStr = request.requestContext.pariwarId;
      if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const tx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const claimRow = await claim.getClaimCase(tx.tx, pariwarId, claimCaseId);
        // Ownership (IDOR guard) FIRST — a mismatch is not-found (no cross-claim existence oracle). ⭐ Story 6.40
        // (`2026-12-15-592` item 1): the claim's DECEASED is the session member — the sibling member claim routes' rule;
        // ⛔ `claimant_actor_id` (NULL on every intake, Story 6.2 Decision #1).
        if (!claimRow || claimRow.deceasedMemberId !== ids.memberId(memberIdStr)) {
          throw new NotFoundError('Claim not found', 'claim.not_found');
        }
        const journey = await claim.getAppealJourney(tx.tx, pariwarId, claimCaseId);
        // ⭐ Story 6.40 (DL2 (i)–(ii); closes the 6.24a "`can_initiate` ignores RF14" defect) — "may the family ask now" is
        // judged by the appeal write's OWN guard (`assertAppealInitiable`, lock-free here; the POST re-judges under the
        // claim-row lock) — ⛔ a second copy of its rules. A still-initiable `-239` refusal is asked through the helpline:
        // `can_initiate` false, `appeal_via_helpline` true — BOTH conjuncts (the chain survives an appeal).
        const { eligibility, onSuspicionChain } = await claim.readMemberAppealEligibility(tx.tx, pariwarId, claimCaseId);
        const initiable = eligibility === 'can_appeal';
        // Story 6.19c (AC7, `-273` §9) — a claim closed for no response is ⛔ appealable: ⛔ no affordance.
        const closedNoResponse = (await claim.readClosedClosureRow(tx.tx, pariwarId, claimCaseId)) !== null;
        // ⭐ Story 6.39 (`2026-11-21-473` Q3 B; `-474` item 4) and ⭐ Story 6.39b (`-527` Q3 A; `-535` item 7, amending `-474`
        // item 4) — the reason a family is told, as a closed value (⛔ the reason code): the fee refusal ⇒ "not a member when
        // they died"; the joining-wait refusal ⇒ "not through the joining wait" (the Panel's words carry ⛔ number — `-536` Q1 B).
        // ⭐ Story 6.39c (AC9; `2026-12-26-656` W1 B) — a lapse ⇒ one of two lines: within 90 days of it, a reason outside the member's control can still matter.
        // ⭐ Story 6.41 (`2026-12-28-698` item 2, Q2 B) — and it STAYS while the review is going on.
        const refusalReason = await readToldRefusalReason(tx.tx, pariwarId, claimCaseId);
        const beingReviewedAgain = await claim.isWonAppealStillUnderReview(tx.tx, pariwarId, claimRow);
        // ⭐ Story 6.43 (AC1; DL1, DL5) — the two boxes, while the review is open. ⛔ A word, a paper or a count, and only what came from the app.
        const family = await claim.readMemberFamilyState(tx.tx, pariwarId, claimCaseId);
        // ⭐ Story 6.44 (DL2) — the step comes from the same read as the won-review line, so the two cannot contradict each other.
        const requestStep = await claim.readRequestStep(tx.tx, pariwarId, claimRow, closedNoResponse);
        ok = true;
        void reply.status(200);
        return {
          claim_case_id: claimCaseId,
          claim_state: claimRow.currentState,
          request_step: requestStep,
          can_initiate: initiable && !onSuspicionChain,
          appeal_via_helpline: initiable && onSuspicionChain,
          appeal_status: journey?.status ?? null,
          current_stage: journey?.currentStage ?? null,
          appeal_exhausted: journey?.status === 'upheld_final',
          closed_no_response: closedNoResponse,
          refusal_reason: refusalReason,
          being_reviewed_again: beingReviewedAgain,
          family: family === null ? null : { may_send_words: family.maySendWords, may_send_paper: family.maySendPaper, last_sent_at: family.lastSentAt?.toISOString() ?? null },
        };
      } finally {
        await closeScopeTx(tx, ok);
      }
    },

    // ── AC2 — Stage-1 District-Admin review ──
    async postStage1(request: FastifyRequest, reply: FastifyReply): Promise<AppealDecisionResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const body = request.body as AppealStage1ReviewRequest;
      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.AppealDecisionResult;
      try {
        // D-G go-live gate + the KMS rationale encryption — gate FIRST so a Pariwar still pending legal
        // review is rejected (503) before spending a real KMS round-trip on data about to be discarded
        // (6.16 review finding).
        await assertAppealFlowLive(scopeTx, ctx.pariwarId);
        const rationaleCiphertext = await encryptAppealDecisionRationale(body.rationale, ctx.pariwarIdStr, deps.encryption);
        // D-D reviewer-conflict — enforced HERE too (not only inside the domain writer) so it is a genuine
        // defense-in-depth check "at BOTH the API and domain layers" per D-D/AC2, not a single enforcement
        // point reached transitively through the handler.
        const deciders = await claim.getOriginalDeciderActorIds(scopeTx.tx, ctx.pariwarId, claimCaseId);
        if (claim.isOriginalDecider(deciders, ctx.actorId)) {
          throw new claim.AppealReviewerConflictError(claimCaseId, ctx.actorId);
        }
        result = await claim.reviewAppealStage1(scopeTx.client, {
          claimCaseId,
          pariwarId: ctx.pariwarId,
          reviewerActorId: ctx.actorId,
          reviewerDisplay: ctx.actorDisplay,
          decision: body.decision,
          dispositionCategory: body.disposition_category ?? null,
          rationaleCiphertext,
          actor: 'operator',
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, action: 'stage1', reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'admin_appeal.stage1', ctx.actorId, ctx.pariwarId, {
        claim_case_id: claimCaseId,
        decision: body.decision,
        disposition_category: result.decision.dispositionCategory,
        reversed: result.reversedEventVersion !== null,
        ...heldClaimsAuditContext(request, claimCaseId, result.heldClaims),
      });
      void reply.status(201);
      return toDecisionResponse(result.decision, result.claimState, result.reversedEventVersion !== null);
    },

    // ── AC3 — Stage-2 panel open ──
    async postStage2Open(request: FastifyRequest, reply: FastifyReply): Promise<AppealPanelSessionResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const body = request.body as AppealStage2OpenRequest;
      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.AppealPanelSessionResult;
      try {
        await assertAppealFlowLive(scopeTx, ctx.pariwarId);
        result = await claim.openAppealPanel(scopeTx.client, {
          claimCaseId,
          pariwarId: ctx.pariwarId,
          panelActorIds: body.panel_actor_ids,
          actorId: ctx.actorId,
          actorDisplay: ctx.actorDisplay,
          actor: 'trustee',
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, action: 'stage2_open', reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'admin_appeal.stage2_open', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, panel_size: result.session.panelActorIds.length });
      void reply.status(201);
      return toPanelSessionResponse(result.session);
    },

    // ── AC3 — Stage-2 cast/revise vote ──
    async postStage2Vote(request: FastifyRequest, reply: FastifyReply): Promise<AppealPanelVoteResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const body = request.body as AppealStage2VoteRequest;
      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.AppealPanelVoteResult;
      try {
        // D-G go-live gate FIRST — before the KMS rationale encryption (6.16 review finding).
        await assertAppealFlowLive(scopeTx, ctx.pariwarId);
        const rationaleCiphertext = await encryptAppealVoteRationale(body.rationale, ctx.pariwarIdStr, deps.encryption);
        result = await claim.castAppealVote(scopeTx.client, {
          claimCaseId,
          pariwarId: ctx.pariwarId,
          vote: body.vote,
          rationaleCiphertext,
          actorId: ctx.actorId,
          actorDisplay: ctx.actorDisplay,
          actor: 'trustee',
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, action: 'stage2_vote', reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'admin_appeal.stage2_vote', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, vote: result.vote.vote, revised: result.revised });
      void reply.status(201);
      return {
        vote_id: result.vote.voteId,
        session_id: result.vote.sessionId,
        claim_case_id: result.vote.claimCaseId,
        voter_actor_id: result.vote.voterActorId,
        voter_display: result.vote.voterDisplay,
        vote: result.vote.vote,
        cast_at: result.vote.castAt.toISOString(),
        revised: result.revised,
      };
    },

    // ── AC3 — Stage-2 finalize (step-up-gated at the route) ──
    async postStage2Finalize(request: FastifyRequest, reply: FastifyReply): Promise<AppealPanelFinalizeResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const body = request.body as AppealStage2FinalizeRequest;
      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.AppealPanelFinalizeResult;
      let s: claim.AppealPanelFinalizeResult['session'];
      try {
        // D-G go-live gate FIRST — before the KMS rationale encryption (6.16 review finding).
        await assertAppealFlowLive(scopeTx, ctx.pariwarId);
        const rationaleCiphertext = await encryptAppealDecisionRationale(body.rationale, ctx.pariwarIdStr, deps.encryption);
        result = await claim.finalizeAppealOutcome(scopeTx.client, {
          claimCaseId,
          pariwarId: ctx.pariwarId,
          rationaleCiphertext,
          dispositionCategory: body.disposition_category ?? null,
          actorId: ctx.actorId,
          actorDisplay: ctx.actorDisplay,
          actor: 'trustee',
        });
        s = result.session;
        // Validate the finalize invariant BEFORE committing — a missing field must abort the tx, not orphan
        // an already-committed reversal/advance with a 500 and no audit line (the 6.16 review lesson).
        if (s.outcome === null || s.reverseCount === null || s.denyCount === null || s.finalizedDisplay === null || s.finalizedAt === null) {
          throw new Error(`[appeal] finalized session ${s.sessionId} is missing an outcome/count/display/finalized_at field`);
        }
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, action: 'stage2_finalize', reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'admin_appeal.stage2_finalize', ctx.actorId, ctx.pariwarId, {
        claim_case_id: claimCaseId,
        outcome: s.outcome,
        reverse_count: s.reverseCount,
        deny_count: s.denyCount,
        disposition_category: result.decision.dispositionCategory,
        idempotent_replay: result.idempotentReplay,
        ...heldClaimsAuditContext(request, claimCaseId, result.heldClaims),
      });
      void reply.status(200);
      return {
        session_id: s.sessionId,
        claim_case_id: s.claimCaseId,
        outcome: s.outcome,
        reverse_count: s.reverseCount,
        deny_count: s.denyCount,
        disposition_category: result.decision.dispositionCategory,
        finalized_display: s.finalizedDisplay,
        finalized_at: s.finalizedAt.toISOString(),
        claim_state: result.claimState,
        idempotent_replay: result.idempotentReplay,
      };
    },

    // ── AC3 — Stage-2 cancel ──
    async postStage2Cancel(request: FastifyRequest, reply: FastifyReply): Promise<AppealPanelSessionResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const body = request.body as AppealStage2CancelRequest;
      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.AppealPanelSessionResult;
      try {
        await assertAppealFlowLive(scopeTx, ctx.pariwarId);
        result = await claim.cancelAppealPanel(scopeTx.client, {
          claimCaseId,
          pariwarId: ctx.pariwarId,
          reasonCode: body.reason_code,
          actorId: ctx.actorId,
          actorDisplay: ctx.actorDisplay,
          actor: 'trustee',
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, action: 'stage2_cancel', reason_code: body.reason_code, reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'admin_appeal.stage2_cancel', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, reason_code: body.reason_code });
      void reply.status(200);
      return toPanelSessionResponse(result.session);
    },

    // ── AC4 — Stage-3 Trustee discretion (step-up-gated at the route) ──
    async postStage3(request: FastifyRequest, reply: FastifyReply): Promise<AppealDecisionResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const body = request.body as AppealStage3DecideRequest;
      const scopeTx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let result: claim.AppealDecisionResult;
      try {
        // D-G go-live gate FIRST — before the KMS rationale encryption (6.16 review finding).
        await assertAppealFlowLive(scopeTx, ctx.pariwarId);
        const rationaleCiphertext = await encryptAppealDecisionRationale(body.rationale, ctx.pariwarIdStr, deps.encryption);
        result = await claim.decideAppealStage3(scopeTx.client, {
          claimCaseId,
          pariwarId: ctx.pariwarId,
          reviewerActorId: ctx.actorId,
          reviewerDisplay: ctx.actorDisplay,
          decision: body.decision,
          dispositionCategory: body.disposition_category ?? null,
          rationaleCiphertext,
          actor: 'trustee',
          familySeen: familySeenOf(body.family_seen),
        });
        ok = true;
      } catch (err) {
        audit(request, 'admin_appeal.rejected', ctx.actorId, ctx.pariwarId, { claim_case_id: claimCaseId, action: 'stage3', reason: appealRejectionReason(err) });
        return translateAppealError(err);
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      audit(request, 'admin_appeal.stage3', ctx.actorId, ctx.pariwarId, {
        claim_case_id: claimCaseId,
        decision: body.decision,
        disposition_category: result.decision.dispositionCategory,
        reversed: result.reversedEventVersion !== null,
        ...heldClaimsAuditContext(request, claimCaseId, result.heldClaims),
      });
      void reply.status(201);
      return toDecisionResponse(result.decision, result.claimState, result.reversedEventVersion !== null);
    },

    // ── Admin per-claim appeal case model (the Stage-1/2/3 surfaces read this) ──
    /**
     * ⭐ Story 6.16a (DL3, DL4, DL13, DL15, DL16) — the case, for whoever may open it: why the claim was refused, what the appeal has decided so far, the panel, and what
     * THIS reader may do now. `no-store`; ONE `admin_appeal.case_read` line, ids and codes only.
     *   · ⛔ Facts, ⛔ a name on an appeal only a trustee decides, on one a trustee DECIDED (whatever the answer and whatever became of the claim since), or with no appeal.
     *   · ⭐ Story 6.43 (DL22) — a review a trustee DECIDED is shown whole to somebody who may VOTE on the claim now, and to nobody else: `trustee_answer`. A refuser
     *     who may vote reads it too: the rule that shuts them out is about the family's words (`-737` Q1 A).
     *   · ⛔ A note is decrypted before `withheld` is known: a reader whose own ground visit on the claim is pending is shown none of them (AC6).
     */
    async getCase(request: FastifyRequest, reply: FastifyReply): Promise<AdminAppealCaseResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const now = deps.clock();
      const district = request.decisionDistrict ?? null;
      const keys = await appealKeysOf(request, ctx);
      const tx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      let response: AdminAppealCaseResponse;
      try {
        const claimRow = await claim.getClaimCase(tx.tx, ctx.pariwarId, claimCaseId);
        if (!claimRow) throw new NotFoundError('Claim not found', 'claim.not_found');
        const journey = await claim.getAppealJourney(tx.tx, ctx.pariwarId, claimCaseId);
        const panel = await claim.getAppealPanel(tx.tx, ctx.pariwarId, claimCaseId);
        // ⭐ Story 6.39c (AC5) — the page shows the trustee line instead of the stage-1 controls. ⭐ Story 6.16a (DL15) — and S33 once a trustee has decided.
        const trusteeDecides = await claim.trusteeDecidesAppeal(tx.tx, ctx.pariwarId, claimRow);
        const trusteeDecided = await claim.wasAppealDecidedByTrustee(tx.tx, ctx.pariwarId, claimCaseId);
        const showsFacts = journey !== undefined && !trusteeDecides && !trusteeDecided;
        const showsTrusteeAnswer =
          trusteeDecided &&
          claim.mayVoteAfterWonAppeal(
            await claim.readFamilyAccessFacts(tx.tx, ctx.pariwarId, claimRow, { actorId: ctx.actorId, keys: await familyReaderKeysOf(request, request.scopeTx!, ctx.actorId) }),
          );

        // ⭐ Story 6.27b code review round 2 (V6 — AC7's D1 B + V1 A) — every note below is a staff note on this claim: WITHHELD (`null`, ⛔ never decrypted) from a
        // reader whose own ground visit here is pending, their own vote's words too. ONE statement, BEFORE any decrypt; a failed read withholds (fail CLOSED).
        // X2 — the `…_withheld` partner names why, so a withheld note ⛔ never reads as "none was written" or as the herding guard's `null`.
        const withheld =
          showsFacts || showsTrusteeAnswer || panel.votes.length > 0
            ? withheldReasonOn(
                await readClaimsHiddenFromReader(tx.client, tx.tx, ctx.pariwarIdStr, [claimCaseId as string], ctx.actorId, {
                  label: 'appeal_case_own_visit_pending',
                  log: request.log,
                }),
                claimCaseId as string,
              )
            : null;

        let session: AdminAppealCaseResponse['session'] = null;
        let tally: AdminAppealCaseResponse['tally'] = null;
        const votes: AdminAppealCaseResponse['votes'] = [];
        if (panel.session) {
          const s = panel.session;
          const members = await Promise.all(
            s.panelActorIds.map(async (actorId) => ({ actor_id: actorId, actor_display: (await getDisplayName(deps.pool, actorId)) ?? actorId })),
          );
          session = {
            session_id: s.sessionId,
            panel: members,
            quorum_required: s.quorumRequired,
            opened_display: s.openedDisplay,
            opened_at: s.openedAt.toISOString(),
            outcome: s.outcome,
            finalized_display: s.finalizedDisplay,
            finalized_at: s.finalizedAt ? s.finalizedAt.toISOString() : null,
          };
          // Herding/bias guard (the R9 precedent this panel mirrors): while the panel is voting, a peer's rationale is visible only once
          // the REQUESTING panelist has ALSO cast their own vote (6.16 review finding). ⭐ Story 6.16a (DL16) — once the vote is CLOSED there
          // is nobody left to influence, and the person making the final decision never votes: everybody who may open the case reads them.
          const notesOpen = s.outcome !== null || panel.votes.some((v) => v.voterActorId === ctx.actorId);
          for (const v of panel.votes) {
            votes.push({
              vote_id: v.voteId,
              voter_actor_id: v.voterActorId,
              voter_display: v.voterDisplay,
              vote: v.vote,
              cast_at: v.castAt.toISOString(),
              rationale:
                notesOpen && withheld === null
                  ? await decryptAppealRationale(v.rationaleCiphertext, ctx.pariwarIdStr, CLAIM_APPEAL_VOTE_FIELD_CLASS, deps.encryption, (err) =>
                      request.log.error({ err, vote_id: v.voteId }, 'appeal vote rationale decrypt failed'),
                    )
                  : null,
              rationale_withheld: withheld,
            });
          }
          const panelSize = s.panelActorIds.length;
          const computed = claim.computeAppealOutcome(panel.votes, panelSize);
          tally = {
            reverse_count: computed.reverse_count,
            deny_count: computed.deny_count,
            cast_votes: panel.votes.length,
            panel_size: panelSize,
            quorum_required: s.quorumRequired,
            provisional_outcome: computed.outcome,
            quorum_met: panel.votes.length >= s.quorumRequired,
          };
        }

        const facts = showsFacts ? await caseFacts(request, ctx, tx, claimRow, withheld) : null;
        const trusteeAnswer = showsTrusteeAnswer
          ? { refusal: await readRefusalView(deps, request, tx, ctx.pariwarId, claimCaseId, withheld), answer: await trusteeAnswerView(request, ctx, tx, claimCaseId, withheld) }
          : null;
        // ⭐ Story 6.43 (DL23) — on every appeal that shows its refusal.
        const inspectorVisit = facts !== null || trusteeAnswer !== null ? await readVisitView(request, tx, ctx.pariwarId, claimCaseId) : null;

        // D-H — the current stage's SLA status (read-time; null when not in an appeal stage).
        const stageOfState: Record<string, AppealStage | undefined> = {
          appeal_stage_1: '1',
          appeal_stage_2: '2',
          appeal_stage_3: '3',
        };
        // ⭐ Story 6.24a RF14 — a `-239` refusal's 90-day date (the controls show it; null for any other refusal).
        const suspicionChain = await claim.readSuspicionChainStart(tx.tx, ctx.pariwarId, claimCaseId);
        const currentStage = stageOfState[claimRow.currentState];
        let sla: AdminAppealCaseResponse['sla'] = null;
        if (currentStage) {
          const status = await claim.computeStageSlaStatus(tx.tx, ctx.pariwarId, claimCaseId, currentStage, now);
          sla = {
            stage: currentStage,
            sla_days: status.slaDays,
            elapsed_days: status.elapsedDays,
            breached: status.breached,
            stage_entered_at: status.stageEnteredAt?.toISOString() ?? null,
          };
        }

        const live = await isAppealFlowLive(tx, ctx.pariwarId);
        const ownVote = panel.votes.find((v) => v.voterActorId === ctx.actorId);
        const tookPart = claim.isOriginalDecider(await claim.getOriginalDeciderActorIds(tx.tx, ctx.pariwarId, claimCaseId), ctx.actorId);
        const work = claim.appealWork({
          claimState: claimRow.currentState,
          trusteeDecides,
          panel: panel.session
            ? {
                panelActorIds: panel.session.panelActorIds,
                quorumRequired: panel.session.quorumRequired,
                closed: panel.session.outcome !== null,
                votedActorIds: panel.votes.map((v) => v.voterActorId),
              }
            : null,
          viewer: {
            actorId: ctx.actorId,
            holdsReview: keys.reviewAt(district),
            holdsVote: keys.vote,
            holdsFinal: keys.final,
            tookPart,
          },
        });

        response = {
          claim_case_id: claimCaseId,
          claim_state: claimRow.currentState,
          trustee_decides: trusteeDecides,
          trustee_decided: trusteeDecided,
          next_step: work.nextStep,
          appeal_flow_live: live,
          district_on_record: district !== null,
          viewer: {
            display: ctx.actorDisplay,
            for_you: work.forViewer,
            took_part: tookPart,
            barred_from_review: work.barredFromReview,
            on_panel: work.onPanel,
            has_voted: work.hasVoted,
            own_vote: ownVote?.vote ?? null,
            own_vote_id: ownVote?.voteId ?? null,
            // DL13 — while appeals are switched off every decision answers 503, so nothing is offered.
            may_review: live && work.mayReview,
            may_open_panel: live && work.mayOpenPanel,
            may_vote: live && work.mayVote,
            may_close_vote: live && work.mayCloseVote,
            may_cancel_panel: live && work.mayCancelPanel,
            may_decide_final: live && work.mayDecideFinal,
            // ⭐ Story 6.43 (AC8) — ⛔ the switch: a family may bring a paper while appeals are switched off, as it may ask. Who may take it, `…/family/receivers` says.
            may_see_paper_form: journey?.status === 'open' && keys.reviewAt(district),
          },
          facts,
          trustee_answer: trusteeAnswer !== null && trusteeAnswer.answer !== null ? { refusal: trusteeAnswer.refusal, answer: trusteeAnswer.answer } : null,
          inspector_visit: inspectorVisit,
          journey: journey
            ? { status: journey.status, current_stage: journey.currentStage, initiated_on_behalf: journey.initiatedOnBehalf }
            : null,
          session,
          votes,
          tally,
          sla,
          suspicion_appeal_limit: suspicionChain
            ? {
                appeal_until: claim.suspicionRefusalAppealUntil(suspicionChain.chainStartedAt),
                passed: claim.hasSuspicionRefusalAppealLimitPassed(suspicionChain.chainStartedAt, suspicionChain.clock),
              }
            : null,
        };
        ok = true;
      } finally {
        await closeScopeTx(tx, ok);
      }
      void reply.header('cache-control', 'no-store');
      audit(request, 'admin_appeal.case_read', ctx.actorId, ctx.pariwarId, {
        claim_case_id: claimCaseId,
        next_step: response.next_step,
        part: response.next_step === null ? null : response.viewer.for_you ? 'for_you' : 'others',
      });
      void reply.status(200);
      return response;
    },

    // ── ⭐ Story 6.16a (AC2–AC4, AC12, AC13; DL2) — the two lists ──
    /** GET …/admin/claims/appeal/cases?part=for_you|others — the open appeals this person may open. ⛔ A name, a reason, or an audit line. */
    async getCases(request: FastifyRequest, reply: FastifyReply): Promise<AppealCasesResponse> {
      const ctx = await adminContextOf(request);
      const query = request.query as AppealCasesQuery;
      const after = decodeListCursor(query.cursor, 'appeal.invalid_cursor');
      const db = request.scopeTx!.tx;
      const viewerKeys = await appealKeysOf(request, ctx);
      const config = await claim.getAppealConfig(db, ctx.pariwarId);
      const now = deps.clock();
      const { items, next } = await claim.listAppealCasesForStaff(db, ctx.pariwarId, {
        part: query.part,
        ...(query.limit !== undefined ? { limit: query.limit } : {}),
        after,
        viewerActorId: ctx.actorId,
        viewerKeys,
        // Exactly the case read's gate: any one of the three keys, each at its own scope.
        isVisible: (row) => viewerKeys.vote || viewerKeys.final || viewerKeys.reviewAt(row.district),
      });
      const markOf = await readFamilyMarksView(request, request.scopeTx!, ctx.pariwarId, items.map((c) => c.claimCaseId), ctx.actorId);
      void reply.header('cache-control', 'no-store');
      return {
        part: query.part,
        appeal_flow_live: config.legalReviewStatus === 'cleared',
        may_read_decisions: viewerKeys.vote,
        items: items.map((c) => {
          const days = c.stage === '1' ? config.slaDays.stage1 : c.stage === '2' ? config.slaDays.stage2 : config.slaDays.stage3;
          return {
            claim_case_id: c.claimCaseId,
            stage: c.stage,
            next_step: c.nextStep,
            panel: c.panel,
            stage_entered_at: c.stageEnteredAt.toISOString(),
            sla_days: days,
            late: claim.isAppealStageLate(c.stageEnteredAt, days, now),
            family_sent_at: markOf(c.claimCaseId).family_sent_at,
          };
        }),
        next_cursor: encodeListCursor(next),
      };
    },

    // ── ⭐ Story 6.16a (AC10; DL6) — who may sit on this claim's panel, by name ──
    async getEligiblePanel(request: FastifyRequest, reply: FastifyReply): Promise<AppealEligiblePanelResponse> {
      const ctx = await adminContextOf(request);
      const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId);
      const db = request.scopeTx!.tx;
      const claimRow = await claim.getClaimCase(db, ctx.pariwarId, claimCaseId);
      if (!claimRow) throw new NotFoundError('Claim not found', 'claim.not_found');
      // Who took part in a claim is said only where a panel is to be chosen: at step 2, ⛔ on any claim somebody names.
      if (claimRow.currentState !== 'appeal_stage_2') throw new ConflictError('This claim is not at appeal stage 2', 'appeal.not_stage2');
      void reply.header('cache-control', 'no-store');
      const people = await claim.resolveEligibleAppealPanel(db, ctx.pariwarId, claimCaseId);
      return {
        claim_case_id: claimCaseId,
        people: people.map((p) => ({ actor_id: p.actorId, display: p.displayName, took_part: p.tookPart, is_you: p.actorId === ctx.actorId })),
      };
    },

    // ── ⭐ Story 6.16a (DL7) — who has decided a step of an appeal here, by name ──
    async getReviewers(request: FastifyRequest, reply: FastifyReply): Promise<AppealReviewersResponse> {
      const ctx = await adminContextOf(request);
      void reply.header('cache-control', 'no-store');
      const reviewers = await claim.listAppealReviewers(request.scopeTx!.tx, ctx.pariwarId);
      return { reviewers: reviewers.map((r) => ({ actor_id: r.actorId, display: r.displayName })) };
    },

    // ── AC6 — decisions-by-reviewer audit query (+ D-H SLA fields) ──
    async getDecisionsByReviewer(request: FastifyRequest, reply: FastifyReply): Promise<AppealDecisionsByReviewerResponse> {
      const ctx = await adminContextOf(request);
      const query = request.query as AppealDecisionsByReviewerQuery;
      const sinceDays = query.sinceDays ?? 180;
      const now = deps.clock();
      const tx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      try {
        const config = await claim.getAppealConfig(tx.tx, ctx.pariwarId);
        const rows = await claim.getAppealDecisionsByReviewer(tx.tx, ctx.pariwarId, query.reviewerActorId, {
          ...(query.stage !== undefined ? { stage: query.stage } : {}),
          sinceDays,
          ...(query.limit !== undefined ? { limit: query.limit } : {}),
          now,
        });
        // D-H SLA status, batched (ONE query per distinct stage, not per row — the N+1 fix) and computed
        // against EACH decision's OWN decided_at — every row here is already-resolved, so using "now" would
        // make a promptly-decided row drift into "breached" purely as wall-clock time passes (6.16 review).
        const slaByKey = await claim.computeStageSlaStatusBatch(
          tx.tx,
          ctx.pariwarId,
          rows.map((r) => ({ claimCaseId: ids.claimId(r.claimCaseId), stage: r.stage, at: r.decidedAt })),
          config,
        );
        // AC6: NON-PII ONLY — the rationale ciphertext is deliberately never decrypted here (6.16 review).
        const decisions = rows.map((r) => {
          const sla = slaByKey.get(claim.stageSlaBatchKey(r.claimCaseId, r.stage))!;
          return {
            appeal_decision_id: r.appealDecisionId,
            claim_case_id: r.claimCaseId,
            stage: r.stage,
            decision: r.decision,
            disposition_category: r.dispositionCategory,
            decided_at: r.decidedAt.toISOString(),
            superseded_at: r.supersededAt ? r.supersededAt.toISOString() : null,
            sla_breached: sla.breached,
            elapsed_days: sla.elapsedDays,
          };
        });
        ok = true;
        void reply.status(200);
        return { reviewer_actor_id: query.reviewerActorId, since_days: sinceDays, decisions };
      } finally {
        await closeScopeTx(tx, ok);
      }
    },
  };
}

function toPanelSessionResponse(session: claim.AppealPanelSessionResult['session']): AppealPanelSessionResponse {
  return {
    session_id: session.sessionId,
    claim_case_id: session.claimCaseId,
    pariwar_id: session.pariwarId,
    panel_actor_ids: session.panelActorIds,
    quorum_required: session.quorumRequired,
    opened_display: session.openedDisplay,
    opened_at: session.openedAt.toISOString(),
    outcome: session.outcome,
    superseded_at: session.supersededAt ? session.supersededAt.toISOString() : null,
  };
}
