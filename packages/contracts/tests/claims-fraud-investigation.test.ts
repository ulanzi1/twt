// Story 6.22 — the fraud-investigation contracts (DL3–DL7, DL10). The LOCKSTEP pins with @twt/domain, the strict shapes,
// and the ONE step-up constant.

import { claim, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  FRAUD_FINDING_STEP_UP_CONTEXT,
  FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT,
  FRAUD_FLAG_CLOSURE_REQUIRED_CODE_SUFFIX,
  FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT,
  FraudAliveConfirmation,
  FraudFindingOutcome,
  FraudFindingRequest,
  FraudFlagRequest,
  FraudFlagStepRequest,
  FraudInvestigationNote,
  FraudInvestigationResponse,
  FraudInvestigationStatus,
  FraudInvestigationStepKind,
  MemberFraudClaimsResponse,
  OpenFraudInvestigationsResponse,
} from '../src/claims/fraud-investigation.js';
import { FraudFlagHistory } from '../src/claims/fraud-flag-history.js';

const UUID = '11111111-1111-4111-8111-111111111111';
const AT = '2026-11-01T00:00:00.000Z';

describe('Story 6.22 — fraud-investigation contracts', () => {
  it('LOCKSTEP — the proof-of-life set, the outcomes and the step kinds === the domain tuples', () => {
    expect([...FraudAliveConfirmation.options]).toEqual([...schema.FRAUD_ALIVE_CONFIRMATIONS]);
    expect([...FraudFindingOutcome.options]).toEqual([...claim.FRAUD_FINDING_OUTCOMES]);
    expect([...FraudInvestigationStepKind.options]).toEqual([...schema.FRAUD_INVESTIGATION_STEPS]);
    expect([...FraudInvestigationStatus.options]).toEqual([...claim.FRAUD_INVESTIGATION_STATUSES]); // Story 6.22f N1
  });

  it('each step-up context is ONE exported constant (the route and the admin caller share it), and the three acts have THREE (Story 6.22f DL3)', () => {
    expect(FRAUD_FINDING_STEP_UP_CONTEXT).toBe('fraud_finding');
    expect(FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT).toBe('fraud_flag_close');
    expect(FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT).toBe('fraud_flag_reopen');
  });

  it('Story 6.22f — the approvers\' line is strict and carries ⛔ a note, ⛔ the flagger; a failed read is its own shape', () => {
    const line = { available: true, status: 'flagged', flagged_at: AT, reopened_at: null, closed_at: null, closed_by_display: null, waits_on: 'district_admin' };
    expect(FraudFlagHistory.safeParse(line).success).toBe(true);
    // Review round 2, CR2-D1 — what an open flag waits on: three values or `null`, and REQUIRED (a screen must never guess it).
    for (const waits_on of ['pariwar_admin_or_super_admin', 'super_admin', 'nothing', null]) expect(FraudFlagHistory.safeParse({ ...line, waits_on }).success, String(waits_on)).toBe(true);
    for (const waits_on of ['pariwar_admin', '', undefined]) expect(FraudFlagHistory.safeParse({ ...line, waits_on }).success, String(waits_on)).toBe(false);
    expect(FraudFlagHistory.safeParse({ available: false }).success).toBe(true);
    expect(FraudFlagHistory.safeParse({ available: false, status: 'none' }).success).toBe(false);
    for (const extra of [{ note: 'x' }, { flagged_by_display: 'X' }, { outcome: 'guilty' }]) expect(FraudFlagHistory.safeParse({ ...line, ...extra }).success).toBe(false);
    expect(FraudFlagHistory.safeParse({ ...line, reopened_at: undefined }).success).toBe(false);
    expect(FRAUD_FLAG_CLOSURE_REQUIRED_CODE_SUFFIX).toBe('.fraud_flag_closure_required');
    expect(FraudFlagStepRequest.safeParse({ step_id: UUID, note: 'x', outcome: 'innocent' }).success).toBe(false);
  });

  it('the flag and finding requests are strict; a phone call is ⛔ proof of life; a missing proof passes the schema (the HANDLER refuses it, audited)', () => {
    expect(FraudFlagRequest.safeParse({ step_id: UUID, note: 'x' }).success).toBe(true);
    expect(FraudFlagRequest.safeParse({ step_id: UUID, note: 'x', claimant_name: 'X' }).success).toBe(false);
    const finding = { step_id: UUID, finding_id: UUID, outcome: 'innocent', alive_confirmation: 'video_call', note: 'seen' };
    expect(FraudFindingRequest.safeParse(finding).success).toBe(true);
    expect(FraudFindingRequest.safeParse({ ...finding, alive_confirmation: 'phone_call' }).success).toBe(false);
    expect(FraudFindingRequest.safeParse({ ...finding, outcome: 'inconclusive' }).success).toBe(false);
    const noProof: Record<string, unknown> = { ...finding };
    delete noProof['alive_confirmation'];
    expect(FraudFindingRequest.safeParse(noProof).success).toBe(true);
  });

  it('RB6 — the console\'s note has exactly four states, each strict: readable / unreadable / anonymized / withheld', () => {
    expect(FraudInvestigationNote.safeParse({ state: 'readable', value: 'seen in person' }).success).toBe(true);
    expect(FraudInvestigationNote.safeParse({ state: 'unreadable' }).success).toBe(true);
    expect(FraudInvestigationNote.safeParse({ state: 'anonymized' }).success).toBe(true);
    expect(FraudInvestigationNote.safeParse({ state: 'withheld' }).success).toBe(true);
    // A withheld note carries NO value and NO reason (6.27b's `own_visit` / `check_failed` would mislabel a missing key).
    expect(FraudInvestigationNote.safeParse({ state: 'withheld', value: 'leak' }).success).toBe(false);
    expect(FraudInvestigationNote.safeParse({ state: 'withheld', reason: 'own_visit' }).success).toBe(false);
    expect(FraudInvestigationNote.safeParse({ state: 'anonymized', value: 'x' }).success).toBe(false);
    expect(FraudInvestigationNote.safeParse({ state: 'readable' }).success).toBe(false);
    expect(FraudInvestigationNote.safeParse({ state: 'redacted' }).success).toBe(false);
  });

  it('the reads carry ⛔ claimant PII (strict) — the helpline list, the work-list, the console read', () => {
    const member = { claims: [{ claim_case_id: UUID, claim_state: 'denied', filed_at: AT, investigation: 'none', waits_on: null }] };
    expect(MemberFraudClaimsResponse.safeParse(member).success).toBe(true);
    // Follow-up `6.22f-CR3-W4` — who an open flag waits on: REQUIRED (a screen must never guess it), one of the approvers' four or `null`.
    expect(MemberFraudClaimsResponse.safeParse({ claims: [{ ...member.claims[0], waits_on: 'pariwar_admin_or_super_admin' }] }).success).toBe(true);
    expect(MemberFraudClaimsResponse.safeParse({ claims: [{ ...member.claims[0], waits_on: undefined }] }).success).toBe(false);
    expect(MemberFraudClaimsResponse.safeParse({ claims: [{ ...member.claims[0], waits_on: 'someone' }] }).success).toBe(false);
    expect(MemberFraudClaimsResponse.safeParse({ claims: [{ ...member.claims[0], claimant_name: 'X' }] }).success).toBe(false);
    const list = { items: [{ claim_case_id: UUID, claim_state: 'verifier_review', claim_filed_at: AT, flagged_at: AT, reopened_at: null, is_flagger: false, can_open_console: true }], can_open_by_id: true, confirmed_by_you: [{ claim_case_id: UUID, claim_state: 'closed', claim_filed_at: AT, flagged_at: AT, confirmed_at: AT, since: null, reopened_at: null }], confirmed_by_you_has_more: false };
    expect(OpenFraudInvestigationsResponse.safeParse(list).success).toBe(true);
    // Follow-up `6.22f-CR2-W1` — what happened since a confirmation, and whether the list was cut: both REQUIRED.
    expect(OpenFraudInvestigationsResponse.safeParse({ ...list, confirmed_by_you: [{ ...list.confirmed_by_you[0], since: 'reopened', reopened_at: AT }] }).success).toBe(true);
    expect(OpenFraudInvestigationsResponse.safeParse({ ...list, confirmed_by_you: [{ ...list.confirmed_by_you[0], since: 'overturned' }] }).success).toBe(false);
    expect(OpenFraudInvestigationsResponse.safeParse({ ...list, confirmed_by_you_has_more: undefined }).success).toBe(false);
    expect(OpenFraudInvestigationsResponse.safeParse({ ...list, items: [{ ...list.items[0], district: 'Patna' }] }).success).toBe(false);
    // R2-6 — `is_flagger` is REQUIRED (a server that forgot it would render every row as finishable).
    expect(OpenFraudInvestigationsResponse.safeParse({ ...list, items: [{ ...list.items[0], is_flagger: undefined }] }).success).toBe(false);
    // Story 6.22f — REQUIRED: a server that forgot it must ⛔ be read as "offer the box".
    expect(OpenFraudInvestigationsResponse.safeParse({ items: list.items }).success).toBe(false);
    const read = {
      claim_case_id: UUID,
      claim_state: 'verifier_review',
      steps: [{ step: 'flagged', actor_display: 'Helpline Operator', acted_at: AT, alive_confirmation: null, note: { state: 'withheld' } }],
      viewer: {
        can_record_finding: false, is_flagger: false, can_close_flag: false, close_blocked: null, is_reopener: false, can_reopen: false, reopen_blocked: null, can_release_hold: false,
      },
      refile_hold: null,
    };
    expect(FraudInvestigationResponse.safeParse(read).success).toBe(true);
    // Story 6.22f — every viewer field is REQUIRED (a server that forgot one would hide or offer an act).
    for (const k of Object.keys(read.viewer)) {
      expect(FraudInvestigationResponse.safeParse({ ...read, viewer: { ...read.viewer, [k]: undefined } }).success, k).toBe(false);
    }
    // Story 6.22f (H6) — the hold: required (nullable), and ⛔ field beyond whether a release is waiting.
    expect(FraudInvestigationResponse.safeParse({ ...read, refile_hold: { open_confirmation: true } }).success).toBe(true);
    expect(FraudInvestigationResponse.safeParse({ ...read, refile_hold: undefined }).success).toBe(false);
    expect(FraudInvestigationResponse.safeParse({ ...read, refile_hold: { open_confirmation: true, confirmed_by_display: 'x' } }).success).toBe(false);
  });
});
