// Story 6.24a (`2026-10-07-292` RF4, RF12, RF14) — the wire changes, pinned: the `closed` appeal-journey status in
// LOCKSTEP with the domain tuple (contracts tests MAY import domain), the `closed` family status and the `claim_closed`
// routing bit on the member's status read (both REQUIRED, `.strict()`), the helpline appeal screen's response, and the
// admin case read's 90-day field.

import { claim } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  AdminAppealCaseResponse,
  AppealJourneyStatus,
  DeathCertificateFamilyStatus,
  HelplineAppealClaimsResponse,
  HelplineAppealEligibility,
  MemberDeathCertificateStatusResponse,
  SUSPICION_APPEAL_WAIT_REASONS,
  SUSPICION_REFUSAL_APPEAL_POSITIONS,
  SuspicionRefusalSection,
  OTHER_CLAIM_DEATH_DATES,
  OTHER_CLAIM_STAGES,
  OtherClaimsForDeathSection,
} from '../src/claims/index.js';

describe('Story 6.24a — the wire changes', () => {
  it('LOCKSTEP — wire AppealJourneyStatus === domain APPEAL_JOURNEY_STATUSES (incl. `closed`)', () => {
    expect([...AppealJourneyStatus.options].sort()).toEqual([...claim.APPEAL_JOURNEY_STATUSES].sort());
    expect(AppealJourneyStatus.options).toContain('closed');
  });

  it('the family status carries `closed`; the member read REQUIRES `claim_closed` (strict)', () => {
    expect(DeathCertificateFamilyStatus.options).toContain('closed');
    const read = {
      status: 'closed',
      replacement_reason: null,
      replacement_allowed: false,
      upload_allowed: false,
      certificate_token: null,
      claim_live: false,
      reassurance: null,
      closed_no_response: false,
      refile_requires_confirmation: false,
      claim_closed: true,
      identity_check_waiting: false, // Story 6.39 (`-473` Q4 B)
    };
    expect(MemberDeathCertificateStatusResponse.safeParse(read).success).toBe(true);
    const without: Record<string, unknown> = { ...read };
    delete without['claim_closed'];
    expect(MemberDeathCertificateStatusResponse.safeParse(without).success).toBe(false);
    expect(MemberDeathCertificateStatusResponse.safeParse({ ...read, reason: 'suspicion' }).success).toBe(false);
  });

  it('LOCKSTEP — wire HelplineAppealEligibility === domain HELPLINE_APPEAL_ELIGIBILITY_VALUES', () => {
    expect([...HelplineAppealEligibility.options].sort()).toEqual([...claim.HELPLINE_APPEAL_ELIGIBILITY_VALUES].sort());
  });

  it('the helpline appeal response — a closed eligibility set, a nullable date, ⛔ not an extra field (strict)', () => {
    const row = {
      claim_case_id: '11111111-1111-4111-8111-111111111111',
      claim_state: 'denied',
      created_at: '2026-10-01T00:00:00.000Z',
      eligibility: 'can_appeal',
      appeal_until: '2026-12-30',
      closed_holder_refused: false, // Story 6.28 (OP10)
      closed_member_alive: false, // Story 6.22 (DL10 (iii))
    };
    const ok = { member_id: '22222222-2222-4222-8222-222222222222', claims: [row, { ...row, appeal_until: null }] };
    expect(HelplineAppealClaimsResponse.safeParse(ok).success).toBe(true);
    expect(HelplineAppealClaimsResponse.safeParse({ ...ok, claims: [{ ...row, name: 'X' }] }).success).toBe(false);
    expect(HelplineAppealClaimsResponse.safeParse({ ...ok, claims: [{ ...row, eligibility: 'refused' }] }).success).toBe(false);
  });

  it('LOCKSTEP — the console section\'s appeal positions and wait reasons === the domain tuples (code review round 2)', () => {
    expect([...SUSPICION_REFUSAL_APPEAL_POSITIONS].sort()).toEqual([...claim.SUSPICION_REFUSAL_APPEAL_POSITIONS].sort());
    expect([...SUSPICION_APPEAL_WAIT_REASONS].sort()).toEqual([...claim.SUSPICION_APPEAL_PENDING_REASONS].sort());
  });

  it('the console section\'s date is a calendar date, and the helpline row\'s state a lifecycle state (code review round 2)', () => {
    const section = { available: true, keptApartFrom: [{ reference: 'C-1', appeal: 'not_filed', appealUntil: '2026-12-30' }], finalApprovalWaits: 'appeal_not_filed' };
    expect(SuspicionRefusalSection.safeParse(section).success).toBe(true);
    expect(SuspicionRefusalSection.safeParse({ ...section, keptApartFrom: [{ ...section.keptApartFrom[0], appealUntil: '30/12/2026' }] }).success).toBe(false);
    const row = { claim_case_id: '11111111-1111-4111-8111-111111111111', claim_state: 'denied', created_at: '2026-10-01T00:00:00.000Z', eligibility: 'can_appeal', appeal_until: null, closed_holder_refused: false, closed_member_alive: false };
    const res = { member_id: '22222222-2222-4222-8222-222222222222', claims: [row] };
    expect(HelplineAppealClaimsResponse.safeParse(res).success).toBe(true);
    expect(HelplineAppealClaimsResponse.safeParse({ ...res, claims: [{ ...row, claim_state: 'refused' }] }).success).toBe(false);
  });

  it('the admin case read REQUIRES `suspicion_appeal_limit` (nullable)', () => {
    const base = {
      claim_case_id: '11111111-1111-4111-8111-111111111111', claim_state: 'denied', trustee_decides: false, journey: null, session: null, votes: [], tally: null, sla: null,
      // Story 6.16a — required from the same deploy as the page that reads them.
      trustee_decided: false, next_step: null, appeal_flow_live: true, district_on_record: true, facts: null, trustee_answer: null, inspector_visit: null,
      viewer: {
        display: 'Anita', for_you: false, took_part: false, barred_from_review: false, on_panel: false, has_voted: false, own_vote: null, own_vote_id: null,
        may_review: false, may_open_panel: false, may_vote: false, may_close_vote: false, may_cancel_panel: false, may_decide_final: false, may_see_paper_form: false,
      },
    };
    expect(AdminAppealCaseResponse.safeParse({ ...base, suspicion_appeal_limit: null }).success).toBe(true);
    expect(AdminAppealCaseResponse.safeParse({ ...base, suspicion_appeal_limit: { appeal_until: '2026-12-30', passed: false } }).success).toBe(true);
    expect(AdminAppealCaseResponse.safeParse(base).success).toBe(false);
  });

  // ── Story 6.28 (OP14 (a)) ─────────────────────────────────────────────────────────────────────────────────────────
  it('6.28 LOCKSTEP — the other-claims section\'s stages and date comparisons === the domain tuples', () => {
    expect([...OTHER_CLAIM_STAGES]).toEqual([...claim.OTHER_CLAIM_STAGES]);
    expect([...OTHER_CLAIM_DEATH_DATES]).toEqual([...claim.OTHER_CLAIM_DEATH_DATE_COMPARISONS]);
  });

  it('6.28 — the other-claims section is strict: ⛔ a name, ⛔ a date of death on the wire', () => {
    const row = { reference: 'A1B2C3D4', stage: 'paid', filedAt: '2026-10-01T00:00:00.000Z', channels: ['helpline'], deathDate: 'different' };
    const ok = { available: true, total: 1, claims: [row] };
    expect(OtherClaimsForDeathSection.safeParse(ok).success).toBe(true);
    expect(OtherClaimsForDeathSection.safeParse({ ...ok, claims: [{ ...row, name: 'X' }] }).success).toBe(false);
    expect(OtherClaimsForDeathSection.safeParse({ ...ok, claims: [{ ...row, dateOfDeath: '2026-05-01' }] }).success).toBe(false);
  });
});
