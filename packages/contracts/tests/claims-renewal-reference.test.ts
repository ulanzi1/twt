// Story 6.39d (Task 5.1; AC5) — the payment reference staff enter for a family: the refusal vocabulary in lockstep with the domain's, and the request's shape.

import { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { RENEWAL_REFERENCE_REFUSAL_REASONS, RenewalReferenceRequest, RenewalReferenceResponse, renewalReferenceRefusalReasonOf } from '../src/index.js';

const ID = '6b1f0b7e-2c56-4b55-9d0b-3a0a2b1c4d5e';
const body = (over: Record<string, unknown> = {}) => ({ request_id: ID, payment_reference: '123456789012', expected_live_check_id: ID, ...over });

describe('Story 6.39d — the payment reference from the family', () => {
  it('the refusal reasons equal the domain tuple, in order; only a known `renewal_reference.<reason>` is read', () => {
    expect([...RENEWAL_REFERENCE_REFUSAL_REASONS]).toEqual([...claim.RENEWAL_REFERENCE_REFUSAL_REASONS]);
    expect(renewalReferenceRefusalReasonOf('renewal_reference.already_counted')).toBe('already_counted');
    for (const other of ['renewal_reference.because', 'fee_bank_date.stale', undefined, 7]) expect(renewalReferenceRefusalReasonOf(other)).toBeNull();
  });

  it('the reference comes out in the SAVED form (the ONE schema, row 7-24)', () => {
    expect(RenewalReferenceRequest.parse(body({ payment_reference: ' sbin526010123456 ' })).payment_reference).toBe('SBIN526010123456');
    expect(RenewalReferenceRequest.parse(body({ payment_reference: '0000123456789012' })).payment_reference).toBe('123456789012');
  });

  it('each malformed field is refused, and the issue never quotes what was typed', () => {
    const planted = '98765432109';
    for (const over of [{ payment_reference: planted }, { payment_reference: '' }, { request_id: 'x' }, { expected_live_check_id: null }, { paid_on: '2026-01-01' }]) {
      const r = RenewalReferenceRequest.safeParse(body(over));
      expect(r.success, JSON.stringify(over)).toBe(false);
      expect(JSON.stringify(r.error?.issues)).not.toContain(planted);
    }
  });

  it('the answer carries ⛔ the reference (strict)', () => {
    const ok = { claim_case_id: ID, entered_on: '2026-05-02', new_entry: true, next: 'bank_check' };
    expect(RenewalReferenceResponse.safeParse(ok).success).toBe(true);
    expect(RenewalReferenceResponse.safeParse({ ...ok, payment_reference: '123456789012' }).success).toBe(false);
  });
});
