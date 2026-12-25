// Story 6.22c — the wire vocabularies are in LOCKSTEP with the domain (the contracts ⛔ import `@twt/domain` at run time — this TEST is the only
// bridge), and the boundary refusals that keep a spoken line, a call's dates and a claimant's details honest.

import { claim, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  NOMINEE_FINDING_STEP_UP_CONTEXT,
  NOMINEE_FINDING_WAIT_REASONS,
  NOMINEE_INVESTIGATION_STEPS,
  NOMINEE_REVIEW_STEP_UP_CONTEXT,
  NomineeFindingRequest,
  NomineeNotReachedRequest,
  RecordHelplineClaimContactRequest,
  SPOKEN_LINE_MAX,
  SUCCESSION_DECISION_STEP_UP_CONTEXT,
  SUCCESSION_PROOF_MIME_TYPES,
  SuccessionDeclineRequest,
  SuccessionGivesWayRequest,
  SuccessionPersonRequest,
  SuccessionStatus,
} from '../src/index.js';

const ID = '11111111-1111-4111-8111-111111111111';
const OTHER = '22222222-2222-4222-8222-222222222222';

describe('Story 6.22c — the vocabularies equal the domain tuples', () => {
  it('steps, wait reasons, succession statuses, yield bases and paper types', () => {
    expect([...NOMINEE_INVESTIGATION_STEPS]).toEqual([...schema.NOMINEE_INVESTIGATION_STEPS]);
    expect([...NOMINEE_FINDING_WAIT_REASONS]).toEqual([...claim.NOMINEE_FINDING_WAIT_REASONS]);
    expect([...SuccessionStatus.options]).toEqual([...schema.SUCCESSION_CLAIM_STATUSES]);
    expect([...SuccessionGivesWayRequest.shape.basis.options]).toEqual([...schema.SUCCESSION_YIELD_BASES]);
    expect([...SUCCESSION_PROOF_MIME_TYPES]).toEqual([...schema.SUCCESSION_PROOF_CONTENT_TYPES]);
  });

  it('one code never opens two acts: the three step-up contexts are different from each other and from the member finding', () => {
    expect(new Set([NOMINEE_FINDING_STEP_UP_CONTEXT, NOMINEE_REVIEW_STEP_UP_CONTEXT, SUCCESSION_DECISION_STEP_UP_CONTEXT, 'fraud_finding']).size).toBe(4);
  });
});

describe('Story 6.22c — the request boundary', () => {
  const found = { step_id: ID, investigation_id: ID, outcome: 'took_part', finding_id: ID, note: 'n', told_reason: 'r' };

  it('a "took part" needs the reason read out; "did not" carries ⛔ one', () => {
    expect(NomineeFindingRequest.safeParse(found).success).toBe(true);
    expect(NomineeFindingRequest.safeParse({ ...found, told_reason: undefined }).success).toBe(false);
    expect(NomineeFindingRequest.safeParse({ ...found, told_reason: 'x'.repeat(SPOKEN_LINE_MAX + 1) }).success).toBe(false);
    expect(NomineeFindingRequest.safeParse({ step_id: ID, investigation_id: ID, outcome: 'not_took_part', note: 'n' }).success).toBe(true);
    expect(NomineeFindingRequest.safeParse({ step_id: ID, investigation_id: ID, outcome: 'not_took_part', note: 'n', told_reason: 'r' }).success).toBe(false);
  });

  it('the third failed call names exactly three calendar days', () => {
    const body = (failed_call_dates: string[]) => ({ step_id: ID, investigation_id: ID, person_id: ID, failed_call_dates });
    expect(NomineeNotReachedRequest.safeParse(body(['2026-12-20', '2026-12-22', '2026-12-26'])).success).toBe(true);
    expect(NomineeNotReachedRequest.safeParse(body(['2026-12-20', '2026-12-26'])).success).toBe(false);
    expect(NomineeNotReachedRequest.safeParse(body(['2026-12-20', '2026-12-22', '26/12/2026'])).success).toBe(false);
  });

  it('a succession person: the name in English letters, and the tick is always sent', () => {
    const person = { succession_claim_id: ID, name: 'Asha Devi', mobile: '+919876543210', address: 'Ward 4, Patna', relationship: 'sister', not_a_person_found: true };
    expect(SuccessionPersonRequest.safeParse(person).success).toBe(true);
    expect(SuccessionPersonRequest.safeParse({ ...person, name: 'आशा देवी' }).success).toBe(false);
    expect(SuccessionPersonRequest.safeParse({ ...person, not_a_person_found: undefined }).success).toBe(false);
  });

  it('declining needs the sentence the person hears', () => {
    expect(SuccessionDeclineRequest.safeParse({ note: 'n', told_missing: 'm' }).success).toBe(true);
    expect(SuccessionDeclineRequest.safeParse({ note: 'n' }).success).toBe(false);
  });

  it('the contact record takes ONE claimant: typed, a nominee, or the authorised person', () => {
    const base = { locale: 'hi' as const };
    const claimant = { name: 'Asha Devi', mobile: '+919876543210', address: 'Ward 4, Patna' };
    expect(RecordHelplineClaimContactRequest.safeParse({ ...base, claimantIsAuthorisedPerson: true }).success).toBe(true);
    expect(RecordHelplineClaimContactRequest.safeParse({ ...base, claimantIsAuthorisedPerson: true, claimant }).success).toBe(false);
    expect(RecordHelplineClaimContactRequest.safeParse({ ...base, claimantIsAuthorisedPerson: true, claimantNomineeVersionId: OTHER }).success).toBe(false);
    expect(RecordHelplineClaimContactRequest.safeParse({ ...base, claimantIsAuthorisedPerson: false }).success).toBe(false);
  });
});
