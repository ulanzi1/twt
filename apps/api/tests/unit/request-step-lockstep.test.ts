// Story 6.44 (Task 2.1) — the contract may ⛔ import the domain, so its list of steps is a second copy: this pins the pair.

import { MemberClaimStatusResponse, RequestStep } from '@twt/contracts';
import { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

describe('Story 6.44 — the steps of a request on the wire', () => {
  it('are the domain’s, in the same order', () => {
    expect([...RequestStep.options]).toEqual([...claim.REQUEST_STEPS]);
  });

  it('the field is required, and may be null', () => {
    const field = MemberClaimStatusResponse.shape.request_step;
    expect(field.safeParse(null).success).toBe(true);
    expect(field.safeParse(undefined).success).toBe(false);
    expect(field.safeParse('document_needed').success, 'the phone’s own, ⛔ the server’s').toBe(false);
  });
});
