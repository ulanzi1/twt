// Story 6.39b (Task 3.3; DL12; AC11) — `claim.membership_checked` carries the joining-wait half's outcome on NEW events, and
// an OLD-shaped payload (written before 6.39b, without it) still parses: the schema is `.strict()` and replays every stored
// row. ⛔ The length, ⛔ a date (N8).

import { describe, expect, it } from 'vitest';

import { CLAIM_EVENT_PAYLOAD_SCHEMAS, ClaimMembershipCheckedPayloadSchema } from '../../src/claim/events.js';

const OLD = {
  from_state: 'verifier_review',
  to_state: 'verifier_review',
  trigger: 'membership_check',
  actor: 'operator',
  check_id: '6b1f0b7e-2c56-4b55-9d0b-3a0a2b1c4d5e',
  death_certificate_review_id: '7c2a1c8f-3d67-4c66-8e1c-4b1b3c2d5e6f',
  fee_outcome: 'before_death',
  identity_required: false,
  identity_outcome: 'not_required',
  identity_reason: null,
} as const;

describe('claim.membership_checked — the joining-wait field (Story 6.39b DL12)', () => {
  it('⭐ a payload written BEFORE 6.39b (⛔ joining_wait_outcome) still parses — the replay leg', () => {
    expect(ClaimMembershipCheckedPayloadSchema.parse(OLD)).toEqual(OLD);
    expect(CLAIM_EVENT_PAYLOAD_SCHEMAS['claim.membership_checked']).toBe(ClaimMembershipCheckedPayloadSchema);
  });

  it('a NEW payload carries either outcome code', () => {
    for (const joining_wait_outcome of ['wait_completed', 'within_wait'] as const) {
      expect(ClaimMembershipCheckedPayloadSchema.parse({ ...OLD, joining_wait_outcome })).toMatchObject({ joining_wait_outcome });
    }
  });

  it('⛔ an unknown code, a null, the LENGTH or a DATE is refused (N8 — `.strict()`)', () => {
    for (const extra of [
      { joining_wait_outcome: 'nearly' },
      { joining_wait_outcome: null },
      { joining_wait_days: 15 },
      { joining_wait_last_day: '2026-05-01' },
      { joining_day: '2026-04-17' },
    ]) {
      expect(ClaimMembershipCheckedPayloadSchema.safeParse({ ...OLD, ...extra }).success, JSON.stringify(extra)).toBe(false);
    }
  });
});

describe('claim.membership_checked — the lapse field (Story 6.39c Task 2.4)', () => {
  it('⭐ payloads written BEFORE 6.39c (⛔ lapse_outcome; with or without the wait) still parse — the replay leg', () => {
    expect(ClaimMembershipCheckedPayloadSchema.parse(OLD)).toEqual(OLD);
    const from639b = { ...OLD, joining_wait_outcome: 'wait_completed' } as const;
    expect(ClaimMembershipCheckedPayloadSchema.parse(from639b)).toEqual(from639b);
  });

  it('a NEW payload carries each outcome code; ⛔ an unknown code, a null, the lapse EVENT or a DATE', () => {
    for (const lapse_outcome of ['not_lapsed', 'lapsed_within_90_days', 'lapsed_over_90_days'] as const) {
      expect(ClaimMembershipCheckedPayloadSchema.parse({ ...OLD, lapse_outcome })).toMatchObject({ lapse_outcome });
    }
    for (const extra of [
      { lapse_outcome: 'lapsed' },
      { lapse_outcome: null },
      { grace_expired_event_id: '6b1f0b7e-2c56-4b55-9d0b-3a0a2b1c4d5e' },
      { lapsed_on: '2026-05-01' },
      { days_from_lapse_to_death: 10 },
    ]) {
      expect(ClaimMembershipCheckedPayloadSchema.safeParse({ ...OLD, ...extra }).success, JSON.stringify(extra)).toBe(false);
    }
  });
});
