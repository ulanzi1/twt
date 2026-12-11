// Story 3.18 (DL3) — the wire's step enum and the domain rule's step list are ONE list, in ONE order (contracts cannot import
// @twt/domain, so this file holds them together). A step the domain could return that the `.strict()` wire refused would be a
// 500 on the route — and an app's parse throwing hides the card (DL5).

import { MEMBER_JOINING_NEXT_STEPS, MemberJoiningNextStepResponse } from '@twt/contracts';
import { member as memberDomain } from '@twt/domain';
import { describe, expect, it } from 'vitest';

describe('Story 3.18 — joining next step: contracts ⇔ domain lockstep', () => {
  it('the same steps in the same order', () => {
    expect([...MEMBER_JOINING_NEXT_STEPS]).toEqual([...memberDomain.JOINING_NEXT_STEPS]);
  });

  it('every domain step and `null` parse on the wire; `whatsapp` (⛔ resumed — DL2) and an extra key are refused', () => {
    for (const step of memberDomain.JOINING_NEXT_STEPS) {
      expect(MemberJoiningNextStepResponse.parse({ nextStep: step })).toEqual({ nextStep: step });
    }
    expect(MemberJoiningNextStepResponse.parse({ nextStep: null })).toEqual({ nextStep: null });
    expect(MemberJoiningNextStepResponse.safeParse({ nextStep: 'whatsapp' }).success).toBe(false);
    expect(MemberJoiningNextStepResponse.safeParse({ nextStep: 'tc', extra: 1 }).success).toBe(false);
  });
});
