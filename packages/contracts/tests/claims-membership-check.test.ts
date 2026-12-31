// Story 6.39 (Task 3.1; DL10) — the membership check's vocabularies are DOMAIN-OWNED and MIRRORED in contracts; this
// pins each pair in lockstep (the 6.38 DL6 pattern — `claims-intake-refusal.test.ts`).

import { claim, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import {
  DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_CODE_SUFFIX,
  FEE_PAID_AFTER_DEATH_NOT_SHOWN_CODE_SUFFIX,
  MEMBERSHIP_CHECK_FEE_DATE_SOURCES,
  MEMBERSHIP_CHECK_FEE_OUTCOMES,
  MEMBERSHIP_CHECK_IDENTITY_OUTCOMES,
  MEMBERSHIP_CHECK_IDENTITY_REASONS,
  MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES,
  MEMBERSHIP_CHECK_KYC_ROUTES,
  MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES,
  MEMBERSHIP_CHECK_LAPSE_OUTCOMES,
  LAPSED_BEFORE_DEATH_NOT_SHOWN_CODE_SUFFIX,
  MEMBERSHIP_CHECK_REQUIRED_CODE_SUFFIX,
  MEMBERSHIP_CHECK_WAIT_REASONS,
  MembershipCheckGateStatus,
  MembershipCheckPreviewResponse,
  MembershipCheckRequest,
  isMembershipCheckWaitReason,
  MemberClaimStatusResponse,
  MemberDeathCertificateStatusResponse,
} from '../src/index.js';

const REVIEW = '6b1f0b7e-2c56-4b55-9d0b-3a0a2b1c4d5e';

describe('Story 6.39 — the membership check vocabulary', () => {
  it('each contracts tuple equals the domain tuple, in order', () => {
    expect([...MEMBERSHIP_CHECK_FEE_OUTCOMES]).toEqual([...schema.MEMBERSHIP_CHECK_FEE_OUTCOMES]);
    expect([...MEMBERSHIP_CHECK_FEE_DATE_SOURCES]).toEqual([...schema.MEMBERSHIP_CHECK_FEE_DATE_SOURCES]); // Story 6.39a
    expect([...MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES]).toEqual([...schema.MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES]); // Story 6.39b
    expect([...MEMBERSHIP_CHECK_LAPSE_OUTCOMES]).toEqual([...schema.MEMBERSHIP_CHECK_LAPSE_OUTCOMES]); // Story 6.39c
    expect([...MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES]).toEqual([...schema.MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES]); // Story 6.39d
    expect([...MEMBERSHIP_CHECK_IDENTITY_OUTCOMES]).toEqual([...schema.MEMBERSHIP_CHECK_IDENTITY_OUTCOMES]);
    expect([...MEMBERSHIP_CHECK_IDENTITY_REASONS]).toEqual([...schema.MEMBERSHIP_CHECK_IDENTITY_REASONS]);
    expect([...MEMBERSHIP_CHECK_WAIT_REASONS]).toEqual([...claim.MEMBERSHIP_CHECK_WAIT_REASONS]);
    expect([...MEMBERSHIP_CHECK_KYC_ROUTES]).toEqual([...claim.MEMBERSHIP_CHECK_KYC_ROUTES]);
  });

  it('the wait-reason precedence is the gate\'s (DL5; Story 6.39a DL7; Story 6.39b DL6; Story 6.39c DL4): not_checked → stale → bank_date_recorded → fee_after_death → wait_not_checked → within_joining_wait → lapse_not_checked → lapsed_before_death → identity_not_confirmed', () => {
    expect([...MEMBERSHIP_CHECK_WAIT_REASONS]).toEqual([
      'not_checked',
      'stale',
      'bank_date_recorded',
      'fee_after_death',
      'wait_not_checked',
      'within_joining_wait',
      'lapse_not_checked',
      'lapsed_before_death',
      'identity_not_confirmed',
    ]);
  });

  it('the two code suffixes — each approval route prefixes its own (TR13)', () => {
    expect(MEMBERSHIP_CHECK_REQUIRED_CODE_SUFFIX).toBe('.membership_check_required');
    expect(FEE_PAID_AFTER_DEATH_NOT_SHOWN_CODE_SUFFIX).toBe('.fee_paid_after_death_not_shown');
    expect(DIED_WITHIN_JOINING_WAIT_NOT_SHOWN_CODE_SUFFIX).toBe('.died_within_joining_wait_not_shown'); // Story 6.39b
    expect(LAPSED_BEFORE_DEATH_NOT_SHOWN_CODE_SUFFIX).toBe('.lapsed_before_death_not_shown'); // Story 6.39c
  });

  it('the guard admits the wait reasons and nothing else', () => {
    for (const r of MEMBERSHIP_CHECK_WAIT_REASONS) expect(isMembershipCheckWaitReason(r)).toBe(true);
    for (const r of ['passed', 'same_day', '', null, undefined, 3]) expect(isMembershipCheckWaitReason(r)).toBe(false);
  });
});

describe('Story 6.39 — MembershipCheckRequest (⛔ a client supplies ⛔ date)', () => {
  it('accepts each identity outcome, with and without a reason / note (the WRITER owns coherence)', () => {
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'not_required' }).success).toBe(true);
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed', note: 'seen' }).success).toBe(true);
    expect(
      MembershipCheckRequest.safeParse({
        expected_live_review_id: REVIEW,
        expected_live_check_id: REVIEW,
        expected_fee_bank_date_id: null,
        identity_outcome: 'not_confirmed',
        identity_reason: 'name_differs',
        note: 'the certificate names another person',
      }).success,
    ).toBe(true);
    // Loose by design: the writer refuses this one with an audited `membership_check.invalid_outcome`.
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'not_confirmed' }).success).toBe(true);
  });

  it.each(['fee_outcome', 'date_of_death', 'fee_paid_on', 'paid_at', 'fee_receipt_id'])(
    '⛔ refuses a client-supplied `%s` (.strict()) — the server computes the comparison (N3)',
    (key) => {
      const parsed = MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed', [key]: '2026-01-01' });
      expect(parsed.success).toBe(false);
    },
  );

  it('refuses an unknown outcome, an unknown reason, a non-uuid token and a missing token', () => {
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'maybe' }).success).toBe(false);
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'not_confirmed', identity_reason: 'because' }).success).toBe(false);
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: 'x', expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' }).success).toBe(false);
    expect(MembershipCheckRequest.safeParse({ expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' }).success).toBe(false);
  });

  it('the LIVE-check token is REQUIRED — nullable, ⛔ optional (code review 2026-11-21: a client must say which check it saw)', () => {
    // Story 6.39a — AC5 kind (i) (code review 2026-11-27: these two were left without the bank-date token, so they failed on IT, ⛔ on
    // the live-check token they test — now each body is complete but for the one field under test).
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' }).success).toBe(false);
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: 'x', expected_fee_bank_date_id: null, identity_outcome: 'confirmed' }).success).toBe(false);
    expect(MembershipCheckRequest.safeParse({ expected_live_review_id: REVIEW, expected_live_check_id: REVIEW, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' }).success).toBe(true);
  });

  it('⭐ Story 6.39a (DL6, TR7) — the BANK-DATE token is REQUIRED too — nullable, ⛔ optional, a uuid', () => {
    const base = { expected_live_review_id: REVIEW, expected_live_check_id: null, identity_outcome: 'confirmed' };
    expect(MembershipCheckRequest.safeParse(base).success).toBe(false);
    expect(MembershipCheckRequest.safeParse({ ...base, expected_fee_bank_date_id: 'x' }).success).toBe(false);
    expect(MembershipCheckRequest.safeParse({ ...base, expected_fee_bank_date_id: REVIEW }).success).toBe(true);
    expect(MembershipCheckRequest.safeParse({ ...base, expected_fee_bank_date_id: null }).success).toBe(true);
  });
});

describe('Story 6.39 — the preview and the console section', () => {
  const preview = {
    claim_case_id: REVIEW,
    window_open: true,
    expected_live_review_id: REVIEW,
    date_of_death: '2026-03-10',
    fee_paid_on: '2026-03-10',
    fee_receipt_found: true,
    fee_outcome: 'same_day',
    fee_blocks_approval: true,
    identity_required: true,
    kyc_route: 'typed_in_unchecked',
    latest_posting_district: null,
    latest_designation: null, // Story 3.20
    live_check: null,
    gate: { passed: false, reason: 'not_checked' },
    // Story 6.39a — AC5 kind (iii): the two new REQUIRED preview fields.
    fee_date_source: 'recorded',
    fee_bank_date: null,
    // Story 3.17 — AC 13 kind (iii): the new REQUIRED preview field.
    submitted_on: null,
    // ⭐ Story 6.39b (DL7) — the joining wait (a death on the joining day: within the wait, but the FEE blocks — N5).
    joining_wait_found: true,
    joining_wait_days: 15,
    joining_wait_last_day: '2026-03-24',
    joining_wait_outcome: 'within_wait',
    wait_blocks_approval: false,
    // ⭐ Story 6.39c (AC2) — the lapse: read, and there was none.
    lapse_found: true,
    lapse_outcome: 'not_lapsed',
    lapsed_on: null,
    days_from_lapse_to_death: null,
    lapse_blocks_approval: false,
    lapse_exception_allowed_on: null,
    // Story 6.39d — the app's own records answered; no bank date of a yearly fee, none entered after a lapse.
    lapse_date_source: 'recorded',
    renewal_bank_date: null,
    renewal_entered_on: null,
    lapse_recorded_on: null,
  };
  // ⛔ readable date of death ⇒ ⛔ lapse asked about.
  const noLapse = { lapse_found: null, lapse_outcome: null, lapse_blocks_approval: null, lapse_date_source: null };

  it('parses a full preview, and one with no accepted certificate and no receipt', () => {
    expect(MembershipCheckPreviewResponse.safeParse(preview).success).toBe(true);
    expect(
      MembershipCheckPreviewResponse.safeParse({
        ...preview,
        expected_live_review_id: null,
        date_of_death: null,
        fee_paid_on: null,
        fee_receipt_found: false,
        fee_outcome: null,
        fee_blocks_approval: false,
        // Story 6.39b — ⛔ joining act ⇒ ⛔ wait read.
        joining_wait_found: null,
        joining_wait_days: null,
        joining_wait_last_day: null,
        joining_wait_outcome: null,
        wait_blocks_approval: null,
        ...noLapse,
      }).success,
    ).toBe(true);
  });

  // ── ⭐ Story 6.39b (DL7) — the joining wait's preview fields and their cross-field rules ──────────────────────────────
  it('⭐ Story 6.39b — each joining-wait field is REQUIRED (nullable, ⛔ optional)', () => {
    for (const key of ['joining_wait_found', 'joining_wait_days', 'joining_wait_last_day', 'joining_wait_outcome', 'wait_blocks_approval']) {
      const without: Record<string, unknown> = { ...preview };
      delete without[key];
      expect(MembershipCheckPreviewResponse.safeParse(without).success, key).toBe(false);
    }
  });

  it("⭐ Story 6.39b — the wait's shapes: found + completed; found + within the wait that the fee does NOT block (the wait blocks); NOT found (an unreadable length: nulls); a death date unknown (outcome null)", () => {
    const ok = [
      { fee_outcome: 'before_death', fee_blocks_approval: false, joining_wait_outcome: 'wait_completed', wait_blocks_approval: false },
      { fee_outcome: 'before_death', fee_blocks_approval: false, joining_wait_outcome: 'within_wait', wait_blocks_approval: true },
      { joining_wait_found: false, joining_wait_days: null, joining_wait_last_day: null, joining_wait_outcome: null, wait_blocks_approval: null },
      { date_of_death: null, fee_outcome: null, fee_blocks_approval: false, joining_wait_outcome: null, wait_blocks_approval: null, ...noLapse },
    ];
    for (const over of ok) expect(MembershipCheckPreviewResponse.safeParse({ ...preview, ...over }).success, JSON.stringify(over)).toBe(true);
  });

  it('⭐ Story 6.39b — ⛔ incoherent wait shapes: TR11 (the wait never blocks what the fee already blocks), a within-wait death the fee does not block that does not block, a found wait without its length / last day, a missing wait with a length, a blocks flag with no outcome', () => {
    const bad: [string, Record<string, unknown>][] = [
      ['wait blocks while the fee blocks', { wait_blocks_approval: true }],
      ['within, fee passes, wait not blocking', { fee_outcome: 'before_death', fee_blocks_approval: false, wait_blocks_approval: false }],
      ['completed yet blocking', { fee_outcome: 'before_death', fee_blocks_approval: false, joining_wait_outcome: 'wait_completed', wait_blocks_approval: true }],
      ['found without a length', { joining_wait_days: null }],
      ['found without a last day', { joining_wait_last_day: null }],
      ['not found, with a length', { joining_wait_found: false, joining_wait_last_day: null, joining_wait_outcome: null, wait_blocks_approval: null }],
      ['not found, with an outcome', { joining_wait_found: null, joining_wait_days: null, joining_wait_last_day: null }],
      ['an outcome with no blocks flag', { wait_blocks_approval: null }],
      ['a blocks flag with no outcome', { joining_wait_outcome: null }],
      ['a zero length', { joining_wait_days: 0 }],
      ['an unknown outcome', { joining_wait_outcome: 'nearly' }],
    ];
    for (const [label, over] of bad) expect(MembershipCheckPreviewResponse.safeParse({ ...preview, ...over }).success, label).toBe(false);
  });

  // ── ⭐ Story 6.39c (AC2) — the lapse's preview fields and their cross-field rules ────────────────────────────────────
  const passing = { ...preview, fee_outcome: 'before_death', fee_blocks_approval: false, joining_wait_outcome: 'wait_completed', wait_blocks_approval: false };
  const lapsed = { ...passing, lapse_outcome: 'lapsed_within_90_days', lapsed_on: '2025-12-10', days_from_lapse_to_death: 90, lapse_blocks_approval: true };

  it('⭐ Story 6.39c — each lapse field is REQUIRED (nullable, ⛔ optional)', () => {
    for (const key of ['lapse_found', 'lapse_outcome', 'lapsed_on', 'days_from_lapse_to_death', 'lapse_blocks_approval', 'lapse_exception_allowed_on']) {
      const without: Record<string, unknown> = { ...preview };
      delete without[key];
      expect(MembershipCheckPreviewResponse.safeParse(without).success, key).toBe(false);
    }
  });

  it('⭐ Story 6.39c — the shapes: lapsed and blocking; day 90 within, day 91 over; an exception lets it through; the fee already blocks; the record unreadable', () => {
    const ok: Record<string, unknown>[] = [
      lapsed,
      { ...lapsed, lapse_outcome: 'lapsed_over_90_days', days_from_lapse_to_death: 91 },
      { ...lapsed, lapse_exception_allowed_on: '2026-04-01', lapse_blocks_approval: false },
      { ...lapsed, fee_outcome: 'after_death', fee_blocks_approval: true, joining_wait_outcome: 'within_wait', lapse_blocks_approval: false },
      { ...passing, lapse_found: false, lapse_outcome: null, lapse_blocks_approval: null, lapse_date_source: null },
    ];
    for (const shape of ok) expect(MembershipCheckPreviewResponse.safeParse(shape).success, JSON.stringify(shape)).toBe(true);
  });

  // ── ⭐ Story 6.39d (Task 4.4) — the bank's date for a yearly fee ─────────────────────────────────────────────────────
  const renewalRecord = {
    record_id: REVIEW,
    bank_credit_date: '2025-12-01',
    reason_code: 'recorded_by_family_after_death',
    recorded_by_display: 'Meera (Finance Officer)',
    recorded_at: '2026-04-05T06:00:00.000Z',
  };
  /** The paths a parse refuses at — so each leg proves ITS rule. */
  const refusedAt = (input: unknown): string[] => {
    const r = MembershipCheckPreviewResponse.safeParse(input);
    return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
  };

  it('⭐ Story 6.39d — each new field is REQUIRED (nullable, ⛔ optional)', () => {
    for (const key of ['lapse_date_source', 'renewal_bank_date', 'renewal_entered_on', 'lapse_recorded_on']) {
      const without: Record<string, unknown> = { ...passing };
      delete without[key];
      expect(MembershipCheckPreviewResponse.safeParse(without).success, key).toBe(false);
    }
  });

  it("⭐ Story 6.39d — the shapes: a fee entered after the lapse; the bank's date lifted it, moved its day, or changed nothing", () => {
    for (const ok of [
      { ...lapsed, renewal_entered_on: '2026-04-01' },
      { ...passing, lapse_date_source: 'bank', renewal_bank_date: renewalRecord, lapse_recorded_on: '2025-06-01' },
      { ...lapsed, lapse_date_source: 'bank', renewal_bank_date: renewalRecord, lapse_recorded_on: '2025-06-01', renewal_entered_on: '2026-04-01' },
      { ...lapsed, renewal_bank_date: renewalRecord, renewal_entered_on: '2026-04-01' },
    ]) {
      expect(refusedAt(ok), JSON.stringify(ok)).toEqual([]);
    }
  });

  it('⛔ Story 6.39d — each incoherent shape is refused at its own field', () => {
    const lifted = { ...passing, lapse_date_source: 'bank', renewal_bank_date: renewalRecord, lapse_recorded_on: '2025-06-01' };
    expect(refusedAt({ ...passing, lapse_date_source: null })).toEqual(['lapse_date_source']);
    expect(refusedAt({ ...lifted, lapse_recorded_on: null })).toEqual(['lapse_recorded_on']);
    expect(refusedAt({ ...passing, lapse_recorded_on: '2025-06-01' })).toEqual(['lapse_recorded_on']);
    expect(refusedAt({ ...lifted, renewal_bank_date: null })).toEqual(['renewal_bank_date']);
    expect(refusedAt({ ...lifted, fee_bank_date: renewalRecord })).toEqual(['renewal_bank_date']);
    expect(refusedAt({ ...passing, renewal_entered_on: '2026-04-01' })).toEqual(['renewal_entered_on']);
  });

  it('⛔ Story 6.39c — incoherent lapse shapes', () => {
    const bad: [string, Record<string, unknown>][] = [
      ['lapsed yet not blocking', { ...lapsed, lapse_blocks_approval: false }],
      ['blocking beside a standing exception', { ...lapsed, lapse_exception_allowed_on: '2026-04-01' }],
      ['an exception over 90 days', { ...lapsed, lapse_outcome: 'lapsed_over_90_days', days_from_lapse_to_death: 91, lapse_exception_allowed_on: '2026-04-01', lapse_blocks_approval: false }],
      ['91 days called within', { ...lapsed, days_from_lapse_to_death: 91 }],
      ['90 days called over', { ...lapsed, lapse_outcome: 'lapsed_over_90_days' }],
      ['lapsed without its day', { ...lapsed, lapsed_on: null }],
      ['lapsed without the days', { ...lapsed, days_from_lapse_to_death: null }],
      ['not lapsed, with a day', { ...passing, lapsed_on: '2025-12-10' }],
      ['not lapsed, yet blocking', { ...passing, lapse_blocks_approval: true }],
      ['unreadable, with an outcome', { ...passing, lapse_found: false }],
      ['not asked, with a date of death', { ...passing, ...noLapse }],
      ['the lapse blocks what the fee already blocks', { ...lapsed, fee_outcome: 'after_death', fee_blocks_approval: true, joining_wait_outcome: 'within_wait' }],
    ];
    for (const [label, shape] of bad) expect(MembershipCheckPreviewResponse.safeParse(shape).success, label).toBe(false);
  });

  it('the preview MUST say whether the fee stops the drive (`fee_blocks_approval` — N1: the console holds ⛔ copy of the rule)', () => {
    const withoutFlag: Record<string, unknown> = { ...preview };
    delete withoutFlag.fee_blocks_approval;
    expect(MembershipCheckPreviewResponse.safeParse(withoutFlag).success).toBe(false);
  });

  it('⛔ the preview carries ⛔ name, ⛔ date of birth and ⛔ note (.strict())', () => {
    for (const key of ['name', 'date_of_birth', 'note']) {
      expect(MembershipCheckPreviewResponse.safeParse({ ...preview, [key]: 'x' }).success, key).toBe(false);
    }
  });

  it('the console section', () => {
    expect(
      MembershipCheckGateStatus.safeParse({ available: true, passed: false, reason: 'fee_after_death', viewer: { canCheckMembership: true } }).success,
    ).toBe(true);
    expect(MembershipCheckGateStatus.safeParse({ available: true, passed: true, reason: null, viewer: {} }).success).toBe(false);
  });
});

// ── Story 6.39 Task 8 — what the family is told (`2026-11-21-473` Q3 B, Q4 B; `-474` items 4–5) ─────────────────────
describe('Story 6.39 — the two member-read fields the Panel\'s ruling adds', () => {
  const appeal = {
    claim_case_id: '00000000-0000-4000-8000-000000000001',
    claim_state: 'denied',
    request_step: null, // Story 6.44
    can_initiate: true,
    appeal_via_helpline: false, // ⭐ Story 6.40 (`2026-12-15-592` item 2)
    appeal_status: null,
    current_stage: null,
    appeal_exhausted: false,
    closed_no_response: false,
    being_reviewed_again: false,
    family: null, // Story 6.43
    refusal_reason: 'not_a_member_when_died',
  };
  // ⭐ Story 6.39b (`-535` item 7 / `-536` AMEND `-474` item 4's "ONE closed value") — the leg rewritten, and renamed: TWO closed
  // values, each its own family words; ⛔ a length (`-536` Q1 B — the words carry ⛔ number).
  // ⭐ Story 6.39c (`2026-12-26-656` W1 B) — FOUR closed values: a lapse has two lines, over and within 90 days.
  it('AC16 / 6.39b AC8 / 6.39c AC9 — `refusal_reason` is REQUIRED, nullable, and a CLOSED value (four) — ⛔ the reason code, ⛔ a length', () => {
    for (const own of ['membership_had_lapsed', 'membership_had_lapsed_within_90']) {
      expect(MemberClaimStatusResponse.safeParse({ ...appeal, refusal_reason: own }).success, own).toBe(true);
    }
    expect(MemberClaimStatusResponse.safeParse(appeal).success).toBe(true);
    expect(MemberClaimStatusResponse.safeParse({ ...appeal, refusal_reason: null }).success).toBe(true);
    expect(MemberClaimStatusResponse.safeParse({ ...appeal, refusal_reason: 'not_through_joining_wait' }).success).toBe(true);
    for (const leak of ['fee_paid_after_death', 'died_within_joining_wait', 'within_joining_wait', 'lapsed_before_death', 'lapsed_within_90_days', 'post_death_nominee_change', 'other']) {
      expect(MemberClaimStatusResponse.safeParse({ ...appeal, refusal_reason: leak }).success, leak).toBe(false);
    }
    // ⛔ The wait's length on the member read (`.strict()`) — the Panel chose the words without it.
    expect(MemberClaimStatusResponse.safeParse({ ...appeal, refusal_reason: 'not_through_joining_wait', joining_wait_days: 15 }).success).toBe(false);
    const without: Record<string, unknown> = { ...appeal };
    delete without['refusal_reason'];
    expect(MemberClaimStatusResponse.safeParse(without).success).toBe(false);
  });

  // ⭐ Story 6.40 AC3 (`2026-12-15-592` item 2) — the channel of an appeal, REQUIRED (⛔ installed app parses this read), a
  // boolean (⛔ the reason: `refusal_reason` keeps its two closed values).
  it('6.40 AC3 — `appeal_via_helpline` is a REQUIRED boolean; the response stays `.strict()`', () => {
    expect(MemberClaimStatusResponse.safeParse({ ...appeal, can_initiate: false, appeal_via_helpline: true, refusal_reason: null }).success).toBe(true);
    for (const bad of [null, 'true', 1, 'post_death_nominee_change']) {
      expect(MemberClaimStatusResponse.safeParse({ ...appeal, appeal_via_helpline: bad }).success, String(bad)).toBe(false);
    }
    const without: Record<string, unknown> = { ...appeal };
    delete without['appeal_via_helpline'];
    expect(MemberClaimStatusResponse.safeParse(without).success).toBe(false);
    expect(MemberClaimStatusResponse.safeParse({ ...appeal, appeal_until: '2026-12-31' }).success).toBe(false);
  });

  it('`-669` — `being_reviewed_again` is a REQUIRED boolean', () => {
    const without: Record<string, unknown> = { ...appeal };
    delete without['being_reviewed_again'];
    expect(MemberClaimStatusResponse.safeParse(without).success).toBe(false);
    expect(MemberClaimStatusResponse.safeParse({ ...appeal, being_reviewed_again: 'check_again' }).success).toBe(false);
  });

  it('⭐ Story 6.44 (AC7) — `request_step` is REQUIRED, nullable and closed: ⛔ a reason for waiting, ⛔ a claim state, ⛔ the phone’s own "document needed"', () => {
    for (const request_step of [null, 'received', 'being_checked', 'approved', 'collection_open', 'collection_closed', 'completed', 'closed']) {
      expect(MemberClaimStatusResponse.safeParse({ ...appeal, request_step }).success, String(request_step)).toBe(true);
    }
    for (const request_step of ['verifier_review', 'under_correction', 'document_needed', '']) {
      expect(MemberClaimStatusResponse.safeParse({ ...appeal, request_step }).success, request_step).toBe(false);
    }
    const without: Record<string, unknown> = { ...appeal };
    delete without['request_step'];
    expect(MemberClaimStatusResponse.safeParse(without).success).toBe(false);
  });

  it('AC17 — `identity_check_waiting` is a REQUIRED boolean — ⛔ the gate\'s reason', () => {
    const read = {
      status: 'accepted',
      replacement_reason: null,
      replacement_allowed: false,
      upload_allowed: false,
      certificate_token: null,
      claim_live: true,
      reassurance: null,
      closed_no_response: false,
      refile_requires_confirmation: false,
      claim_closed: false,
      identity_check_waiting: true,
    };
    expect(MemberDeathCertificateStatusResponse.safeParse(read).success).toBe(true);
    expect(MemberDeathCertificateStatusResponse.safeParse({ ...read, identity_check_waiting: 'identity_not_confirmed' }).success).toBe(false);
    const without: Record<string, unknown> = { ...read };
    delete without['identity_check_waiting'];
    expect(MemberDeathCertificateStatusResponse.safeParse(without).success).toBe(false);
  });
});

// ── Story 3.17 (R37; code review 2026-11-28) — a check judged by SUBMIT, and the preview's cross-field rules ───────────────
// A member who joined by `member.joining_submitted` is judged by the IST day of Submit: the preview names that day
// (`submitted_on`) and has no receipt-side date, no bank-date record and no "receipt found". The handler builds exactly
// that, by construction; the contract now says it, so a consumer that gets anything else has a fault to report.
describe('Story 3.17 (R37) — the preview of a check judged by Submit', () => {
  const submitted = {
    claim_case_id: REVIEW,
    window_open: true,
    expected_live_review_id: REVIEW,
    date_of_death: '2026-05-01',
    fee_paid_on: null,
    fee_date_source: 'submitted',
    fee_bank_date: null,
    submitted_on: '2026-04-20',
    fee_receipt_found: false,
    fee_outcome: 'before_death',
    fee_blocks_approval: false,
    identity_required: true,
    kyc_route: 'typed_in_unchecked',
    latest_posting_district: null,
    latest_designation: null, // Story 3.20
    live_check: null,
    gate: { passed: false, reason: 'not_checked' },
    // Story 6.39b (DL7) — Submit 20 April, 15 days ⇒ last day 4 May: the 1 May death is within the wait.
    joining_wait_found: true,
    joining_wait_days: 15,
    joining_wait_last_day: '2026-05-04',
    joining_wait_outcome: 'within_wait',
    wait_blocks_approval: true,
    // Story 6.39c (AC2) — the lapse was read, and there was none.
    lapse_found: true,
    lapse_outcome: 'not_lapsed',
    lapsed_on: null,
    days_from_lapse_to_death: null,
    lapse_blocks_approval: false,
    lapse_exception_allowed_on: null,
    // Story 6.39d — the app's own records answered; no bank date of a yearly fee, none entered after a lapse.
    lapse_date_source: 'recorded',
    renewal_bank_date: null,
    renewal_entered_on: null,
    lapse_recorded_on: null,
  };
  const bankDate = {
    record_id: REVIEW,
    bank_credit_date: '2026-03-01',
    reason_code: 'recorded_by_family_after_death',
    recorded_by_display: 'Meera (Finance Officer)',
    recorded_at: '2026-03-05T06:00:00.000Z',
  };
  const recorded = { ...submitted, fee_date_source: 'recorded', submitted_on: null, fee_paid_on: '2026-03-10', fee_receipt_found: true };

  /** The paths of the issues a parse reports — so a leg proves WHICH rule refused, not merely that something did. */
  const refusedAt = (input: unknown): string[] => {
    const r = MembershipCheckPreviewResponse.safeParse(input);
    return r.success ? [] : r.error.issues.map((i) => i.path.join('.'));
  };

  it('a `submitted` preview parses (the day of Submit, no receipt-side date, no bank date, no receipt found)', () => {
    expect(MembershipCheckPreviewResponse.safeParse(submitted).success).toBe(true);
    // …and the one with no accepted certificate yet: still a Submit-joiner, no outcome.
    expect(
      MembershipCheckPreviewResponse.safeParse({
        ...submitted,
        expected_live_review_id: null,
        date_of_death: null,
        fee_outcome: null,
        fee_blocks_approval: false,
        // Story 6.39b — ⛔ death date ⇒ ⛔ wait outcome (the length and the last day are still known).
        joining_wait_outcome: null,
        wait_blocks_approval: null,
        lapse_found: null, // Story 6.39c
        lapse_outcome: null,
        lapse_blocks_approval: null,
        lapse_date_source: null, // Story 6.39d
      }).success,
    ).toBe(true);
  });

  it('⭐ `fee_date_source: submitted` REQUIRES `submitted_on` — and each of the three receipt-side fields empty — each rule refuses on its own field', () => {
    expect(refusedAt({ ...submitted, submitted_on: null })).toEqual(['submitted_on']);
    expect(refusedAt({ ...submitted, fee_bank_date: bankDate })).toEqual(['fee_bank_date']);
    expect(refusedAt({ ...submitted, fee_paid_on: '2026-03-10' })).toEqual(['fee_paid_on']);
    expect(refusedAt({ ...submitted, fee_receipt_found: true })).toEqual(['fee_receipt_found']);
  });

  it('⭐ a check judged by a RECEIPT (`recorded` / `bank`) has no `submitted_on`; with it null, both parse', () => {
    expect(MembershipCheckPreviewResponse.safeParse(recorded).success).toBe(true);
    expect(MembershipCheckPreviewResponse.safeParse({ ...recorded, fee_date_source: 'bank', fee_bank_date: bankDate }).success).toBe(true);
    for (const source of ['recorded', 'bank'] as const) {
      expect(refusedAt({ ...recorded, fee_date_source: source, submitted_on: '2026-04-20' }), source).toEqual(['submitted_on']);
    }
  });

  it('the rules do not loosen the rest: still `.strict()`, `submitted_on` still REQUIRED as a key (nullable, ⛔ optional)', () => {
    expect(MembershipCheckPreviewResponse.safeParse({ ...submitted, name: 'x' }).success).toBe(false);
    const without: Record<string, unknown> = { ...recorded };
    delete without['submitted_on'];
    expect(MembershipCheckPreviewResponse.safeParse(without).success).toBe(false);
    expect(MembershipCheckPreviewResponse.safeParse({ ...submitted, fee_date_source: 'elsewhere' }).success).toBe(false);
  });
});
