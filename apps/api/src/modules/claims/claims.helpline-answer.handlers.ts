// An answer that is ⛔ a refusal, told by phone: the three routes' handlers (Story 6.46, Task 3.3; AC1 to AC4, AC6, AC7, AC9). What there is to tell is the
// domain's `helpline-answer.ts`; the code is `helpline-caller-code.ts`, with the calls and audit lines of Story 6.41.
//
// ⭐ The list ⛔ says which answer it is (DL3). The answer is worked out again at the send and at the check, so a caller hears what is true at that moment (AC4).

import {
  HELPLINE_CODE_NOTHING_TO_TELL,
  type HelplineAnswersResponse,
  type HelplineCodeSendResponse,
  type HelplineToldAnswer,
  type RequestAnswerCodeRequest,
  type RequestAnswerVerifyRequest,
  type RequestAnswerVerifyResponse,
} from '@twt/contracts';
import { claim, ids, member as memberDomain } from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ConflictError, NotFoundError } from '../../http-errors.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { helplineCodeCalls } from './claims.helpline-caller-code.handlers.js';
import { answerPurpose } from './helpline-caller-code.js';

/** DL6 — the one answer any caller hears: ⛔ code opens it. */
const needsCode = (answer: claim.HelplineAnswer): answer is HelplineToldAnswer => answer !== 'being_reviewed_again';

export function createHelplineAnswerHandlers(deps: AppDeps) {
  const { scopeOf, send, verify } = helplineCodeCalls(deps);

  /** The request and what a code would open now. */
  async function answeredRequest(request: FastifyRequest, scopeTx: ScopeTx) {
    const pariwarId = ids.pariwarId(scopeTx.pariwarId);
    const claimCaseId = ids.claimId((request.params as { claimCaseId: string }).claimCaseId.toLowerCase());
    const row = await claim.getClaimCase(scopeTx.tx, pariwarId, claimCaseId);
    if (!row) throw new NotFoundError('Claim not found', 'claim.not_found');
    const answer = await claim.readHelplineAnswer(scopeTx.tx, pariwarId, claimCaseId);
    if (answer === null || !needsCode(answer)) throw new ConflictError('There is nothing a code would open here', HELPLINE_CODE_NOTHING_TO_TELL);
    return { answer, subject: `claim:${claimCaseId}`, purpose: answerPurpose(pariwarId, claimCaseId, row.deceasedMemberId as ids.MemberId) };
  }

  return {
    async listAnswers(request: FastifyRequest): Promise<HelplineAnswersResponse> {
      const { operatorId, scopeTx } = scopeOf(request);
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      const memberId = ids.memberId((request.params as { memberId: string }).memberId.toLowerCase());
      if (!(await memberDomain.memberExists(scopeTx.tx, pariwarId, memberId))) throw new NotFoundError('Member not found', 'member.not_found');
      const rows = await claim.listHelplineAnswers(scopeTx.tx, pariwarId, memberId);
      const subject = `member:${memberId}`;
      emitAuthAudit(deps, request, 'helpline_claim.answers_read', { actorId: operatorId, pariwarId: scopeTx.pariwarId, resourceLocator: subject, context: { subject, count: rows.length } });
      return {
        member_id: memberId,
        requests: rows.map((r) => ({ claim_case_id: r.claimCaseId, created_at: r.createdAt.toISOString(), needs_code: needsCode(r.answer) })),
      };
    },

    async sendAnswerCode(request: FastifyRequest): Promise<HelplineCodeSendResponse> {
      const { scopeTx } = scopeOf(request);
      const { purpose, subject } = await answeredRequest(request, scopeTx);
      return send(request, scopeTx, purpose, subject, (request.body as RequestAnswerCodeRequest).locale);
    },

    async verifyAnswerCode(request: FastifyRequest): Promise<RequestAnswerVerifyResponse> {
      const { scopeTx } = scopeOf(request);
      // Read BEFORE the code is spent: a failure of THIS read must ⛔ cost the caller their code.
      const { purpose, subject } = await answeredRequest(request, scopeTx);
      if (!(await verify(request, scopeTx, purpose, subject, (request.body as RequestAnswerVerifyRequest).code))) return { verified: false };
      // And AGAIN after it: the check waits on the death's hold, so what was recorded meanwhile (a member found alive) is seen only now (AC4, AC5).
      // ⚠ Nothing left to tell ⇒ 409, and a read that fails ⇒ an error, both with the code already spent: the caller needs a new one.
      const { answer } = await answeredRequest(request, scopeTx);
      return { verified: true, answer };
    },
  };
}
