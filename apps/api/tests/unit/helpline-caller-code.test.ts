// Story 6.41 — the pieces of the helpline's code that need ⛔ database: the vocabulary the contract mirrors, and the wire shapes (AC3, AC6, AC7, AC10).

import {
  PrefileCheckRequest,
  PrefileCheckResponse,
  PrefileProblem,
  PrefileVerifyRequest,
  PrefileVerifyResponse,
  RefusalReasonVerifyResponse,
} from '@twt/contracts';
import { resolveOtpTemplate } from '@twt/channels';
import { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { HELPLINE_CODE_TTL_MS } from '../../src/modules/claims/helpline-caller-code.js';

describe('Story 6.41 — the helpline code', () => {
  it('the contract names exactly the domain’s problems', () => {
    expect([...PrefileProblem.options]).toEqual([...claim.PREFILE_PROBLEMS]);
  });

  it('the registered texts say how long the code lives', () => {
    const minutes = HELPLINE_CODE_TTL_MS / 60_000;
    expect(resolveOtpTemplate('helpline_en').contentTemplate).toContain(`Valid ${minutes} min.`);
    expect(resolveOtpTemplate('helpline_hi').contentTemplate).toContain(`${minutes} मिनट`);
  });

  it('⛔ an answer that is not verified can carry anything else; the check says ⛔ which problem', () => {
    expect(RefusalReasonVerifyResponse.safeParse({ verified: false }).success).toBe(true);
    expect(RefusalReasonVerifyResponse.safeParse({ verified: false, refusal_reason: null }).success).toBe(false);
    expect(PrefileVerifyResponse.safeParse({ verified: false, problem: 'lapse' }).success).toBe(false);
    expect(PrefileCheckResponse.safeParse({ needs_checking: true, code_useful: true, problem: 'lapse' }).success).toBe(false);
  });

  it('⛔ message quotes what was typed', () => {
    for (const bad of [{ date_of_death: '2026-02-30' }, { date_of_death: '15/06/2026' }, { date_of_death: '2026-06-15', code: '12345' }]) {
      const schema = 'code' in bad ? PrefileVerifyRequest : PrefileCheckRequest;
      const parsed = schema.safeParse(bad);
      expect(parsed.success).toBe(false);
      const said = JSON.stringify(parsed.error!.issues);
      for (const typed of ['2026-02-30', '15/06/2026', '12345']) expect(said).not.toContain(typed);
    }
  });
});
