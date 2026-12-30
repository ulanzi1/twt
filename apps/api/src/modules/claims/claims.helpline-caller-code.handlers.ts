// The helpline's code: the five routes' handlers (Story 6.41, Task 3.5; AC2, AC3, AC6, AC7, AC9 to AC11). The code itself is `helpline-caller-code.ts`.
//
// ⭐ The chain is [adminSession, scope, claim.file, throttle]; ⛔ no operator step-up: nothing is written to a claim. The scope transaction is the request's own.
// ⭐ A wrong code answers 200 `{ verified: false }`, and ⛔ response before a correct one carries, or differs by, the reason or the problem (DL6, DL10).
// ⭐ The date of death is used for the one answer: ⛔ stored, logged or audited (DL8).

import {
  HELPLINE_CODE_DATE_IN_FUTURE,
  HELPLINE_CODE_NOTHING_TO_TELL,
  type HelplineCodeSendResponse,
  type PrefileCheckRequest,
  type PrefileCheckResponse,
  type PrefileCodeRequest,
  type PrefileVerifyRequest,
  type PrefileVerifyResponse,
  type RefusalReasonCodeRequest,
  type RefusalReasonVerifyRequest,
  type RefusalReasonVerifyResponse,
} from '@twt/contracts';
import { claim, cycleCalendar, ids, member as memberDomain } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { hmacOtpAuditCorrelation } from '../auth/shared/otp.js';
import {
  type HelplineCodePurpose,
  prefilePurpose,
  refusalReasonPurpose,
  sendHelplineCode,
  verifyHelplineCode,
} from './helpline-caller-code.js';
import { readToldRefusalReason } from './told-refusal-reason.js';

/** Send and check a code on the request's own scope transaction, each with its audit line. ⭐ Story 6.43 took it out for its second user, the family's words. */
export function helplineCodeCalls(deps: AppDeps) {
  function scopeOf(request: FastifyRequest): { operatorId: string; scopeTx: ScopeTx } {
    const operatorId = request.requestContext.actorId;
    if (!request.scopeTx || !operatorId) throw new Error('[helpline-caller-code] handler ran without adminSession + scope-resolution');
    return { operatorId, scopeTx: request.scopeTx };
  }

  /** One audit line. `subject` is the locator: `claim:<id>` or `member:<id>`, lower-case. */
  function audit(request: FastifyRequest, type: AuthAuditEventType, subject: string, otpHash: string | null): void {
    const { operatorId, scopeTx } = scopeOf(request);
    emitAuthAudit(deps, request, type, {
      actorId: operatorId,
      pariwarId: scopeTx.pariwarId,
      resourceLocator: subject,
      context: { subject, ...(otpHash !== null ? { otp_audit_tag: hmacOtpAuditCorrelation(otpHash, deps.config.auditOtpCorrelationKey) } : {}) },
    });
  }

  async function send(request: FastifyRequest, scopeTx: ScopeTx, purpose: HelplineCodePurpose, subject: string, locale: 'hi' | 'en'): Promise<HelplineCodeSendResponse> {
    const outcome = await sendHelplineCode(deps, scopeTx, purpose, locale);
    if (outcome.kind === 'sent') {
      audit(request, 'helpline_claim.caller_code_sent', subject, outcome.otpHash);
      return { sent: true, mobile_masked: outcome.mobileMasked };
    }
    audit(request, 'helpline_claim.caller_code_not_sent', subject, outcome.kind === 'failed' ? outcome.otpHash : null);
    if (outcome.kind === 'failed') throw outcome.error;
    return { sent: false, mobile_masked: null };
  }

  async function verify(request: FastifyRequest, scopeTx: ScopeTx, purpose: HelplineCodePurpose, subject: string, code: string): Promise<boolean> {
    const { verified, otpHash } = await verifyHelplineCode(deps, scopeTx, purpose, code);
    audit(request, verified ? 'helpline_claim.caller_code_accepted' : 'helpline_claim.caller_code_refused', subject, otpHash);
    return verified;
  }

  return { scopeOf, audit, send, verify };
}

export function createHelplineCallerCodeHandlers(deps: AppDeps) {
  const { scopeOf, audit, send, verify } = helplineCodeCalls(deps);

  const nothingToTell = (): ConflictError => new ConflictError('There is nothing a code would open here', HELPLINE_CODE_NOTHING_TO_TELL);

  /**
   * A claim whose reason a code may open: an ordinary refusal that can be appealed, or is under appeal — judged by the helpline list's own reader. ⛔ A refusal
   * on suspicion (it gives no reason), ⛔ a final no, ⛔ a closed claim.
   */
  async function refusedClaim(request: FastifyRequest, scopeTx: ScopeTx) {
    const pariwarId = ids.pariwarId(scopeTx.pariwarId);
    const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId.toLowerCase());
    const row = await claim.getClaimCase(scopeTx.tx, pariwarId, claimCaseId);
    if (!row) throw new NotFoundError('Claim not found', 'claim.not_found');
    const { eligibility, onSuspicionChain } = await claim.readMemberAppealEligibility(scopeTx.tx, pariwarId, claimCaseId);
    if (onSuspicionChain || (eligibility !== 'can_appeal' && eligibility !== 'under_appeal')) throw nothingToTell();
    return { pariwarId, claimCaseId, row, purpose: refusalReasonPurpose(pariwarId, claimCaseId, row.deceasedMemberId as ids.MemberId) };
  }

  /** The member and what their records show for the caller's date. ⛔ After today, Indian calendar. */
  async function outlookOf(request: FastifyRequest, scopeTx: ScopeTx, dateOfDeath: string) {
    const pariwarId = ids.pariwarId(scopeTx.pariwarId);
    const memberId = ids.memberId((request.params as { memberId: string }).memberId.toLowerCase());
    if (!(await memberDomain.memberExists(scopeTx.tx, pariwarId, memberId))) throw new NotFoundError('Member not found', 'member.not_found');
    if (dateOfDeath > cycleCalendar.istDateOf(deps.clock())) throw new BadRequestError('The date of death is after today', HELPLINE_CODE_DATE_IN_FUTURE);
    return { pariwarId, memberId, outlook: await claim.readPrefileOutlook(scopeTx.client, pariwarId, memberId, dateOfDeath) };
  }

  return {
    async sendRefusalReasonCode(request: FastifyRequest): Promise<HelplineCodeSendResponse> {
      const { scopeTx } = scopeOf(request);
      const { claimCaseId, purpose } = await refusedClaim(request, scopeTx);
      return send(request, scopeTx, purpose, `claim:${claimCaseId}`, (request.body as RefusalReasonCodeRequest).locale);
    },

    async verifyRefusalReasonCode(request: FastifyRequest): Promise<RefusalReasonVerifyResponse> {
      const { scopeTx } = scopeOf(request);
      const { pariwarId, claimCaseId, row, purpose } = await refusedClaim(request, scopeTx);
      // Read BEFORE the code is spent: a failed read must ⛔ cost the caller their code.
      const refusalReason = await readToldRefusalReason(scopeTx.tx, pariwarId, claimCaseId);
      if (!(await verify(request, scopeTx, purpose, `claim:${claimCaseId}`, (request.body as RefusalReasonVerifyRequest).code))) return { verified: false };
      return { verified: true, refusal_reason: refusalReason, claim_state: row.currentState };
    },

    async checkBeforeFiling(request: FastifyRequest): Promise<PrefileCheckResponse> {
      const { scopeTx } = scopeOf(request);
      const { memberId, outlook } = await outlookOf(request, scopeTx, (request.body as PrefileCheckRequest).date_of_death);
      audit(request, 'helpline_claim.prefile_records_checked', `member:${memberId}`, null);
      return { needs_checking: outlook.kind === 'needs_checking', code_useful: outlook.kind === 'needs_checking' && outlook.problem !== null };
    },

    async sendPrefileCode(request: FastifyRequest): Promise<HelplineCodeSendResponse> {
      const { scopeTx } = scopeOf(request);
      const body = request.body as PrefileCodeRequest;
      const { pariwarId, memberId, outlook } = await outlookOf(request, scopeTx, body.date_of_death);
      if (outlook.kind !== 'needs_checking' || outlook.problem === null) throw nothingToTell();
      return send(request, scopeTx, prefilePurpose(pariwarId, memberId), `member:${memberId}`, body.locale);
    },

    async verifyPrefileCode(request: FastifyRequest): Promise<PrefileVerifyResponse> {
      const { scopeTx } = scopeOf(request);
      const body = request.body as PrefileVerifyRequest;
      const { pariwarId, memberId, outlook } = await outlookOf(request, scopeTx, body.date_of_death);
      // ⭐ The code FIRST: before a correct one the answer is the same whatever the records show for this date — else any six digits would say, date after date,
      // whether there is a problem, past the check's own limit (code review 2026-12-30).
      if (!(await verify(request, scopeTx, prefilePurpose(pariwarId, memberId), `member:${memberId}`, body.code))) return { verified: false };
      // A request filed, or refused, since the code went out: there is nothing left to read out before filing.
      if (outlook.kind !== 'needs_checking' || outlook.problem === null) throw nothingToTell();
      return { verified: true, problem: outlook.problem };
    },
  };
}
