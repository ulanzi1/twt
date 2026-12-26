// Story 6.39c (Tasks 4.6, 4.7) — the trustee's decision about a lapsed membership: the vocabularies are DOMAIN-OWNED and MIRRORED in contracts; this pins each
// pair in lockstep, and pins what the LIST may never carry (AC10).

import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT,
  LAPSE_EXCEPTION_DECISIONS,
  LAPSE_EXCEPTION_FAMILY_CONTACTS,
  LAPSE_EXCEPTION_REASON_CODES,
  LAPSE_EXCEPTION_STEP_UP_CONTEXT,
  DecidedLapseCaseItem,
  LapseExceptionDecisionView,
  LapseExceptionListQuery,
  LapseExceptionRequest,
  WaitingLapseCaseItem,
} from '../src/index.js';

const ID = '6b1f0b7e-2c56-4b55-9d0b-3a0a2b1c4d5e';
const AT = '2026-12-26T10:00:00.000Z';

describe('Story 6.39c — the lapse exception contracts', () => {
  it('each tuple equals the domain tuple, in order; the step-up contexts are two different strings', () => {
    expect([...LAPSE_EXCEPTION_DECISIONS]).toEqual([...schema.LAPSE_EXCEPTION_DECISIONS]);
    expect([...LAPSE_EXCEPTION_REASON_CODES]).toEqual([...schema.LAPSE_EXCEPTION_REASON_CODES]);
    expect([...LAPSE_EXCEPTION_FAMILY_CONTACTS]).toEqual([...schema.LAPSE_EXCEPTION_FAMILY_CONTACTS]);
    expect(LAPSE_EXCEPTION_STEP_UP_CONTEXT).not.toBe(LAPSE_EXCEPTION_CONTACT_STEP_UP_CONTEXT);
  });

  const request = {
    exception_id: ID,
    membership_check_id: ID,
    decision: 'allowed',
    reason_code: 'hospital_stay',
    reasons: 'In hospital from May.',
    proof: 'Discharge papers.',
    family_contact: 'asked',
    not_involved_confirmed: true,
  };

  it('⛔ a trustee can never send `erased`, a date or the outcome — and the reasons are required', () => {
    expect(LapseExceptionRequest.safeParse(request).success).toBe(true);
    expect(LapseExceptionRequest.safeParse({ ...request, reason_code: schema.LAPSE_EXCEPTION_ERASED_REASON_CODE }).success).toBe(false);
    for (const key of ['lapsed_on', 'date_of_death', 'lapse_outcome']) expect(LapseExceptionRequest.safeParse({ ...request, [key]: '2026-01-01' }).success, key).toBe(false);
    expect(LapseExceptionRequest.safeParse({ ...request, reasons: '   ' }).success).toBe(false);
    const { not_involved_confirmed: _dropped, ...without } = request;
    expect(LapseExceptionRequest.safeParse(without).success).toBe(false);
  });

  it('after an erasure the case still parses: `erased` is a value the VIEW may carry', () => {
    const view = {
      exception_id: ID,
      decision: 'allowed',
      reason_code: 'erased',
      reasons: { state: 'anonymized' },
      proof: { state: 'anonymized' },
      family_contact: 'asked',
      decided_by_display: 'A Trustee',
      decided_at: AT,
    };
    expect(LapseExceptionDecisionView.safeParse(view).success).toBe(true);
  });

  it('⭐ AC10 — a list row refuses a name, a reason code, the reasons and a date of death (.strict())', () => {
    const waiting = { claim_case_id: ID, way: 'appeal', lapse_outcome: 'lapsed_within_90_days', waiting_since: AT };
    const decided = { exception_id: ID, claim_case_id: ID, decision: 'refused', decided_by_display: 'A Trustee', decided_at: AT };
    expect(WaitingLapseCaseItem.safeParse(waiting).success).toBe(true);
    expect(DecidedLapseCaseItem.safeParse(decided).success).toBe(true);
    for (const key of ['deceased_name', 'reason_code', 'reasons', 'proof', 'date_of_death', 'claimant_name']) {
      expect(WaitingLapseCaseItem.safeParse({ ...waiting, [key]: 'x' }).success, key).toBe(false);
      expect(DecidedLapseCaseItem.safeParse({ ...decided, [key]: 'x' }).success, key).toBe(false);
    }
  });

  it('one list per request; the page size is bounded', () => {
    expect(LapseExceptionListQuery.safeParse({ list: 'waiting', limit: '25' }).success).toBe(true);
    expect(LapseExceptionListQuery.safeParse({}).success).toBe(false);
    expect(LapseExceptionListQuery.safeParse({ list: 'waiting', limit: '101' }).success).toBe(false);
  });
});
