// Story 6.46 (Task 3.4; AC1, AC3) — the pieces that need ⛔ database: the vocabulary the contract mirrors, and what the wire can ⛔ carry.

import { HelplineAnswersResponse, HelplineToldAnswer, RequestAnswerVerifyRequest, RequestAnswerVerifyResponse } from '@twt/contracts';
import { claim, ids } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { answerPurpose, appealWordsPurpose, prefilePurpose, refusalReasonPurpose } from '../../src/modules/claims/helpline-caller-code.js';

describe('Story 6.46 — the helpline’s other answers', () => {
  it('the contract names exactly the domain’s answers, less the one that needs ⛔ code', () => {
    expect([...HelplineToldAnswer.options]).toEqual(claim.HELPLINE_ANSWERS.filter((a) => a !== 'being_reviewed_again'));
  });

  it('⭐ DL3 — the list can ⛔ carry an answer or a claim state', () => {
    const row = { claim_case_id: '11111111-1111-4111-8111-111111111111', created_at: '2026-12-31T00:00:00.000Z', needs_code: true };
    const list = (extra: object) => HelplineAnswersResponse.safeParse({ member_id: row.claim_case_id, requests: [{ ...row, ...extra }] }).success;
    expect(list({})).toBe(true);
    expect(list({ answer: 'approved' })).toBe(false);
    expect(list({ claim_state: 'approved' })).toBe(false);
  });

  it('⛔ an answer that is not verified can carry anything else; the review line is ⛔ told after a code', () => {
    expect(RequestAnswerVerifyResponse.safeParse({ verified: false }).success).toBe(true);
    expect(RequestAnswerVerifyResponse.safeParse({ verified: false, answer: 'approved' }).success).toBe(false);
    expect(RequestAnswerVerifyResponse.safeParse({ verified: true }).success).toBe(false);
    expect(RequestAnswerVerifyResponse.safeParse({ verified: true, answer: 'being_reviewed_again' }).success).toBe(false);
  });

  it('⛔ message quotes the code', () => {
    const parsed = RequestAnswerVerifyRequest.safeParse({ code: '12345' });
    expect(parsed.success).toBe(false);
    expect(JSON.stringify(parsed.error!.issues)).not.toContain('12345');
  });

  it('⭐ AC6 — the four purposes of one claim share ⛔ key and ⛔ context', () => {
    const [p, c, m] = [ids.pariwarId('11111111-1111-4111-8111-111111111111'), ids.claimId('22222222-2222-4222-8222-222222222222'), ids.memberId('33333333-3333-4333-8333-333333333333')];
    const purposes = [refusalReasonPurpose(p, c, m), appealWordsPurpose(p, c, m), prefilePurpose(p, m), answerPurpose(p, c, m)];
    expect(new Set(purposes.map((x) => x.poolKey)).size).toBe(4);
    expect(new Set(purposes.map((x) => x.context)).size).toBe(4);
    expect(answerPurpose(p, c, m)).toMatchObject({ poolKey: `helpline-answer:${c}`, context: 'helpline_answer' });
  });
});
