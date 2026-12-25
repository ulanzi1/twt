// Member-app claim-filing handlers — Story 6.2 (Tasks 2 + 3; AC2/AC3/AC5/AC6).
//
// Three member-session-gated handlers for the Ravi-mode intake flow:
//   · requestHandoverOtp — send the handover-trust OTP to the nominee's mobile (AC2) — the latest nominee, or the
//                          at-death one while a `-239` suspicion refusal stands (Story 6.24b RF9);
//   · verifyHandoverOtp  — verify it → record the `claim_handover` elevation (AC2);
//   · initiateIntake     — relationship-confirm → mint + freeze, idempotently (AC3);
//   · memberName         — the session member's registered name for the claim screens (`2026-10-27-409`).
//
// ── Scope-tx discipline (the nominee.handlers.ts template) ─────────────────────────────
// `requireMemberSession` sets `request.requestContext.{actorId,pariwarId}` but opens NO tx;
// each handler opens its own `openScopeTx`, passes the raw `scopeTx.client` to the projector
// (it issues `SET LOCAL app.claim_state_writer='on'`), and `closeScopeTx(scopeTx, ok)` in
// `finally` (COMMIT only on success). Audit is emitted AFTER the read succeeds and `ok` is
// set, so a rollback never leaves an emitted-but-uncommitted audit line.
//
// ── PII discipline ────────────────────────────────────────────────────────────────────
// Every audit line is NON-PII: handover lines carry the HMAC-keyed otp correlation tag
// (never the code) + masked nominee mobile (last-4) ONLY; intake lines carry claim_case_id +
// deceased_member_id + intake_channel + relationship ONLY — NEVER any claimant PII.

import { randomUUID } from 'node:crypto';

import type {
  ClaimIntakeInitiateRequest,
  ClaimIntakeInitiateResponse,
  ClaimMemberNameResponse,
  HandoverOtpResponse,
  HandoverOtpVerifyRequest,
  HandoverOtpVerifyResponse,
} from '@twt/contracts';
import { ids, kyc as kycDomain } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { StepUpRequiredError, UnauthorizedError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { hmacOtpAuditCorrelation } from '../auth/shared/otp.js';
import { resolveMemberFacingName, type MemberFacingNameMode } from '../kyc/member-facing-name.js';
import { resolvePoolNamePresentationModeForRequest } from '../member-pool/pool-identity.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import {
  CLAIM_HANDOVER_ACTION_CONTEXT,
  hasHandoverTrust,
  initiateIntake,
  sendHandoverOtp,
  verifyHandoverOtp,
} from './claims.service.js';

export function createClaimsHandlers(deps: AppDeps) {
  /** Read the authenticated (Ravi-mode) member's (memberId == the deceased, pariwarId) or
   * fail 401. In Ravi-mode the acting session IS the deceased member's (session.ts:1-15). */
  function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    return { memberIdStr, pariwarIdStr };
  }

  return {
    /**
     * GET /api/v1/member/claims/member-name (`2026-10-27-409`) — the SESSION member's registered name for the claim-filing
     * screens, in the Pariwar's member-facing form (`-181` cl.1; the memorial intro's resolver, shared). ⛔ A parameter: the
     * session's own member only. FAIL-SOFT `{ name: null }` (no KYC profile, the erasure sentinel, a KMS outage) — the
     * screens keep `member_fallback`. The ciphertext and the mode are read in the tx; the decrypt runs AFTER it (⛔ KMS in a tx).
     * The audit line carries counts only (⛔ the name).
     */
    async memberName(request: FastifyRequest): Promise<ClaimMemberNameResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let ciphertext: string | null = null;
      let presentationMode: MemberFacingNameMode | null = null;
      try {
        ciphertext = (await kycDomain.getMemberKycProfile(scopeTx.tx, pariwarId, ids.memberId(memberIdStr)))?.nameCiphertext ?? null;
        presentationMode = await resolvePoolNamePresentationModeForRequest(scopeTx.tx, pariwarId);
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      const { name, decrypted } = await resolveMemberFacingName(
        deps,
        request,
        { pariwarId, ciphertext, presentationMode: presentationMode! },
        'claims member-name',
      );
      emitAuthAudit(deps, request, 'member_claim.member_name_read', {
        actorId: memberIdStr,
        pariwarId: pariwarIdStr,
        context: { fields_decrypted: decrypted ? 1 : 0, named: name !== null },
      });
      return { name };
    },

    /**
     * POST /api/v1/member/claims/handover-otp — send the handover-trust OTP to the deceased's
     * primary nominee's declared mobile — or, while a `-239` suspicion refusal stands for the death, to the
     * nominee the District Admin found in place at the death (Story 6.24b RF9; the audit's non-PII `recipient`
     * says which). Existence-defended: always `{ sent: true }`.
     */
    async requestHandoverOtp(request: FastifyRequest): Promise<HandoverOtpResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const outcome = await sendHandoverOtp(deps, scopeTx, {
          deceasedMemberId: ids.memberId(memberIdStr),
          pariwarId: ids.pariwarId(pariwarIdStr),
        });
        ok = true;
        emitAuthAudit(deps, request, 'member_claim.handover_otp_send', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: {
            deceased_member_id: memberIdStr,
            nominee_mobile_masked: outcome.nomineeMobileMasked || null,
            delivered: outcome.otpHash !== null,
            recipient: outcome.recipient,
            ...(outcome.otpHash
              ? { otp_audit_tag: hmacOtpAuditCorrelation(outcome.otpHash, deps.config.auditOtpCorrelationKey) }
              : {}),
          },
        });
        return { sent: true, nomineeMobileMasked: outcome.nomineeMobileMasked };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * POST /api/v1/member/claims/handover-otp/verify — verify the submitted code. A match
     * records the `claim_handover` elevation the intake route requires.
     */
    async verifyHandoverOtp(request: FastifyRequest): Promise<HandoverOtpVerifyResponse> {
      const body = request.body as HandoverOtpVerifyRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      // No scope tx needed — the OTP pool + elevation are GLOBAL carve-out tables (deps.pool).
      const outcome = await verifyHandoverOtp(
        deps,
        { deceasedMemberId: ids.memberId(memberIdStr), pariwarId: ids.pariwarId(pariwarIdStr) },
        body.code,
      );
      emitAuthAudit(
        deps,
        request,
        outcome.verified ? 'member_claim.handover_otp_consume' : 'member_claim.handover_otp_failure',
        {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: {
            deceased_member_id: memberIdStr,
            ...(outcome.otpHash
              ? { otp_audit_tag: hmacOtpAuditCorrelation(outcome.otpHash, deps.config.auditOtpCorrelationKey) }
              : {}),
          },
        },
      );
      return { verified: outcome.verified };
    },

    /**
     * POST /api/v1/member/claims/intake — relationship-confirm → mint claim_case_id + emit
     * claim.intake_initiated (→ freeze), idempotently. Gated by requireMemberStepUp(
     * 'claim_handover') in the route; a defensive re-check here fails closed if the elevation
     * lapsed between the preHandler and the write (an unverified handover must never freeze).
     */
    async initiateIntake(request: FastifyRequest): Promise<ClaimIntakeInitiateResponse> {
      const body = request.body as ClaimIntakeInitiateRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);

      // Defense-in-depth: the route preHandler already enforced handover-trust, but re-check
      // at the write boundary — the freeze is irreversible-by-client, so it must never fire
      // on a lapsed elevation.
      if (!(await hasHandoverTrust(deps, memberIdStr))) {
        throw new StepUpRequiredError(CLAIM_HANDOVER_ACTION_CONTEXT);
      }

      const auditId = randomUUID();
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const outcome = await initiateIntake(deps, scopeTx, {
          deceasedMemberId: ids.memberId(memberIdStr),
          pariwarId: ids.pariwarId(pariwarIdStr),
          auditId,
        });
        ok = true;
        // Three outcomes (Story 6.4): a fresh mint (intake_initiated); a genuine cross-channel
        // SECOND intake recorded pending awaiting resolution (convergence_pending — DISTINCT from a
        // trivial retry); or a same-channel double-tap (intake_idempotent).
        if (outcome.created) {
          emitAuthAudit(deps, request, 'member_claim.intake_initiated', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: {
              claim_case_id: outcome.claimCaseId,
              deceased_member_id: memberIdStr,
              intake_channel: 'member_app',
              relationship: body.relationship,
              audit_id: auditId,
            },
          });
        } else if (outcome.convergencePending) {
          emitAuthAudit(deps, request, 'member_claim.convergence_pending', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: {
              claim_case_id: outcome.claimCaseId,
              intake_attempt_id: outcome.intakeAttemptId,
              deceased_member_id: memberIdStr,
              intake_channel: 'member_app',
              relationship_submitted: body.relationship,
              note: 'cross_channel_second_intake_pending_resolution',
              audit_id: auditId,
            },
          });
        } else {
          emitAuthAudit(deps, request, 'member_claim.intake_idempotent', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: {
              // Dedup hit: the ORIGINAL intake's relationship is what's actually on
              // record (recorded in that intake's own audit line, not here) — this
              // retry's relationship was NOT persisted or compared. Log it under a
              // distinct key so this line never reads as "relationship updated."
              claim_case_id: outcome.claimCaseId,
              deceased_member_id: memberIdStr,
              intake_channel: 'member_app',
              relationship_submitted: body.relationship,
              note: 'idempotent_hit_relationship_not_persisted',
              audit_id: auditId,
            },
          });
        }
        return {
          claimCaseId: outcome.claimCaseId,
          state: outcome.state as ClaimIntakeInitiateResponse['state'],
          convergencePending: outcome.convergencePending,
        };
      } catch (err) {
        // An account-freezing operation must never fail audit-silently.
        emitAuthAudit(deps, request, 'member_claim.intake_failed', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: {
            deceased_member_id: memberIdStr,
            intake_channel: 'member_app',
            audit_id: auditId,
            error: err instanceof Error ? err.name : 'unknown',
          },
        });
        throw err;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },
  };
}
