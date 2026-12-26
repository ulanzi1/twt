// Story 6.39a, Task 4.1 / AC7 (DL7, N4) — the gate's NEW wait reason `bank_date_recorded`: a check computed before the
// claim's CURRENT live bank-date record (or naming one that is no longer live) is not current. Pure; the live legs are in
// `membership-check-approval.spec.ts` and the API specs.

import { describe, expect, it } from 'vitest';

import { MEMBERSHIP_CHECK_WAIT_REASONS } from '../../src/claim/errors.js';
import { type MembershipCheckFacts, resolveMembershipCheckApprovalState } from '../../src/claim/membership-check-approval.js';

const R1 = '11111111-1111-4111-8111-111111111111';
const R2 = '22222222-2222-4222-8222-222222222222';

const facts = (over: {
  feeOutcome?: 'before_death' | 'same_day' | 'after_death';
  feeBankDateId?: string | null;
  liveFeeBankDateId?: string | null;
  reviewCurrent?: boolean;
  identityOutcome?: 'not_required' | 'confirmed' | 'not_confirmed';
  /** Story 6.39b — `undefined` key ⇒ the default `wait_completed`; pass `null` / any string explicitly. */
  joiningWaitOutcome?: string | null;
  /** Story 6.39c — likewise: the default is `not_lapsed`. */
  lapseOutcome?: string | null;
  lapseExceptionAllowed?: boolean;
} = {}): MembershipCheckFacts => ({
  liveCheck: {
    checkId: 'c' as never,
    deathCertificateReviewId: 'R' as never,
    feeOutcome: over.feeOutcome ?? 'before_death',
    feeBankDateId: (over.feeBankDateId ?? null) as never,
    identityRequired: true,
    identityOutcome: over.identityOutcome ?? 'confirmed',
    joiningWaitOutcome: 'joiningWaitOutcome' in over ? (over.joiningWaitOutcome as never) : 'wait_completed',
    lapseOutcome: 'lapseOutcome' in over ? (over.lapseOutcome as never) : 'not_lapsed',
  },
  lapseExceptionAllowed: over.lapseExceptionAllowed ?? false,
  currentAcceptedReviewId: (over.reviewCurrent === false ? 'OTHER' : 'R') as never,
  liveFeeBankDateId: (over.liveFeeBankDateId ?? null) as never,
  kyc: null,
});

describe('the gate — `bank_date_recorded` (DL7, N4)', () => {
  it('the precedence is not_checked → stale → bank_date_recorded → fee_after_death → wait_not_checked → within_joining_wait → lapse_not_checked → lapsed_before_death → identity_not_confirmed (Story 6.39b DL6; 6.39c DL4)', () => {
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

  it('a live record the check did ⛔ consider ⇒ `bank_date_recorded` (the claim waits for a re-check)', () => {
    expect(resolveMembershipCheckApprovalState(facts({ liveFeeBankDateId: R1 }))).toEqual({ passed: false, reason: 'bank_date_recorded' });
  });

  it('⭐ a check naming a SUPERSEDED record (the live one is another) ⇒ `bank_date_recorded`', () => {
    expect(resolveMembershipCheckApprovalState(facts({ feeBankDateId: R1, liveFeeBankDateId: R2 }))).toEqual({
      passed: false,
      reason: 'bank_date_recorded',
    });
  });

  it('a check naming the live record ⇒ not this wait (ids compared lower-cased)', () => {
    expect(resolveMembershipCheckApprovalState(facts({ feeBankDateId: R1.toUpperCase(), liveFeeBankDateId: R1 }))).toEqual({ passed: true });
  });

  it('`stale` comes BEFORE `bank_date_recorded`; `bank_date_recorded` BEFORE `fee_after_death` and `identity_not_confirmed`', () => {
    expect(resolveMembershipCheckApprovalState(facts({ reviewCurrent: false, liveFeeBankDateId: R1 }))).toEqual({ passed: false, reason: 'stale' });
    expect(resolveMembershipCheckApprovalState(facts({ feeOutcome: 'after_death', liveFeeBankDateId: R1 }))).toEqual({
      passed: false,
      reason: 'bank_date_recorded',
    });
    expect(resolveMembershipCheckApprovalState(facts({ identityOutcome: 'not_confirmed', liveFeeBankDateId: R1 }))).toEqual({
      passed: false,
      reason: 'bank_date_recorded',
    });
  });

  it('⛔ record and ⛔ named record ⇒ 6.39 unchanged (a pass; a blocking fee ⇒ `fee_after_death`)', () => {
    expect(resolveMembershipCheckApprovalState(facts())).toEqual({ passed: true });
    expect(resolveMembershipCheckApprovalState(facts({ feeOutcome: 'same_day' }))).toEqual({ passed: false, reason: 'fee_after_death' });
  });

  it('a check naming a record when ⛔ record is live (can only be a raw row) ⇒ `bank_date_recorded` (fail closed)', () => {
    expect(resolveMembershipCheckApprovalState(facts({ feeBankDateId: R1, liveFeeBankDateId: null }))).toEqual({
      passed: false,
      reason: 'bank_date_recorded',
    });
  });
});

// ── Story 6.39b (AC6; DL6; N4, N5) — the joining wait at the gate. Pure; the live legs are in `membership-check-approval.spec.ts`.
describe('the gate — the joining wait (Story 6.39b DL6)', () => {
  const gate = (over: Parameters<typeof facts>[0]) => resolveMembershipCheckApprovalState(facts(over));

  it('`within_wait` ⇒ `within_joining_wait`; `wait_completed` with everything else passing ⇒ passes', () => {
    expect(gate({ joiningWaitOutcome: 'within_wait' })).toEqual({ passed: false, reason: 'within_joining_wait' });
    expect(gate({ joiningWaitOutcome: 'wait_completed' })).toEqual({ passed: true });
  });

  it('⭐ N4 — fail CLOSED: a NULL wait (a check recorded before 6.39b), an UNKNOWN string, `undefined` ⇒ `wait_not_checked`', () => {
    for (const joiningWaitOutcome of [null, 'nearly', '', 'WAIT_COMPLETED', undefined]) {
      expect(gate({ joiningWaitOutcome }), String(joiningWaitOutcome)).toEqual({ passed: false, reason: 'wait_not_checked' });
    }
  });

  it('⭐ N5 — a blocking fee answers `fee_after_death` FIRST: with a NULL wait (every check before 6.39b) and with `within_wait` (a death on the joining day)', () => {
    for (const feeOutcome of ['after_death', 'same_day'] as const) {
      expect(gate({ feeOutcome, joiningWaitOutcome: null }), `${feeOutcome}+null`).toEqual({ passed: false, reason: 'fee_after_death' });
      expect(gate({ feeOutcome, joiningWaitOutcome: 'within_wait' }), `${feeOutcome}+within`).toEqual({ passed: false, reason: 'fee_after_death' });
    }
  });

  it('within the wait AND the identity not confirmed ⇒ `within_joining_wait` (it cannot go ahead, whoever died); a stale check or a new bank date still answer first', () => {
    expect(gate({ joiningWaitOutcome: 'within_wait', identityOutcome: 'not_confirmed' })).toEqual({ passed: false, reason: 'within_joining_wait' });
    expect(gate({ joiningWaitOutcome: null, identityOutcome: 'not_confirmed' })).toEqual({ passed: false, reason: 'wait_not_checked' });
    expect(gate({ joiningWaitOutcome: 'wait_completed', identityOutcome: 'not_confirmed' })).toEqual({ passed: false, reason: 'identity_not_confirmed' });
    expect(gate({ joiningWaitOutcome: 'within_wait', reviewCurrent: false })).toEqual({ passed: false, reason: 'stale' });
    expect(gate({ joiningWaitOutcome: 'within_wait', liveFeeBankDateId: R1 })).toEqual({ passed: false, reason: 'bank_date_recorded' });
  });
});

describe('the leaf stays a leaf (Story 6.39b AC6; TR6)', () => {
  it('⭐ a RUNTIME import of the leaf succeeds and exposes the new guard (a type-only cycle would pass the typecheck — [[project_type_only_import_cycle_trap]])', async () => {
    const leaf = await import('../../src/claim/membership-check-approval.js');
    expect(typeof leaf.assertWithinJoiningWaitShown).toBe('function');
    expect(leaf.DIED_WITHIN_JOINING_WAIT_REASON_CODE).toBe('died_within_joining_wait');
    expect(typeof leaf.resolveMembershipCheckApprovalState).toBe('function');
  });
});

describe('N6 — the fee rule is unchanged (Story 6.39b AC13)', () => {
  it('⭐ the blocking fee outcomes are exactly `-473` Q1 B\'s two — pinned by value (this file\'s gate is edited)', async () => {
    const { MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES } = await import('../../src/claim/membership-check-approval.js');
    expect([...MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES]).toEqual(['after_death', 'same_day']);
  });
});

// ── Story 6.39c (AC3, AC7; DL4) — the lapse at the gate. Pure; the live legs (whose exception counts) are in `lapse-exception.spec.ts`.
describe('the gate — a lapsed membership (Story 6.39c DL4)', () => {
  const gate = (over: Parameters<typeof facts>[0]) => resolveMembershipCheckApprovalState(facts(over));
  const held = { passed: false, reason: 'lapsed_before_death' };

  it('`not_lapsed` passes; a lapse within or over 90 days ⇒ `lapsed_before_death`', () => {
    expect(gate({ lapseOutcome: 'not_lapsed' })).toEqual({ passed: true });
    expect(gate({ lapseOutcome: 'lapsed_within_90_days' })).toEqual(held);
    expect(gate({ lapseOutcome: 'lapsed_over_90_days' })).toEqual(held);
  });

  it('fail CLOSED: a NULL lapse (a check recorded before 6.39c), an UNKNOWN string, `undefined` ⇒ `lapse_not_checked` — an exception does not help', () => {
    for (const lapseOutcome of [null, 'lapsed', '', 'NOT_LAPSED', undefined]) {
      for (const lapseExceptionAllowed of [false, true]) {
        expect(gate({ lapseOutcome, lapseExceptionAllowed }), String(lapseOutcome)).toEqual({ passed: false, reason: 'lapse_not_checked' });
      }
    }
  });

  it('a trustee’s allowed exception passes a lapse WITHIN 90 days, ⛔ one over 90 (limit 4: a corrected date can end it)', () => {
    expect(gate({ lapseOutcome: 'lapsed_within_90_days', lapseExceptionAllowed: true })).toEqual({ passed: true });
    expect(gate({ lapseOutcome: 'lapsed_over_90_days', lapseExceptionAllowed: true })).toEqual(held);
  });

  it('AC7 — the exception passes the lapse half and NOTHING else: every other half still holds the claim', () => {
    const allowed = { lapseOutcome: 'lapsed_within_90_days', lapseExceptionAllowed: true };
    expect(gate({ ...allowed, reviewCurrent: false })).toEqual({ passed: false, reason: 'stale' });
    expect(gate({ ...allowed, liveFeeBankDateId: R1 })).toEqual({ passed: false, reason: 'bank_date_recorded' });
    expect(gate({ ...allowed, feeOutcome: 'after_death' })).toEqual({ passed: false, reason: 'fee_after_death' });
    expect(gate({ ...allowed, joiningWaitOutcome: 'within_wait' })).toEqual({ passed: false, reason: 'within_joining_wait' });
    expect(gate({ ...allowed, identityOutcome: 'not_confirmed' })).toEqual({ passed: false, reason: 'identity_not_confirmed' });
  });

  it('the order, each neighbour pair: the fee and the wait answer BEFORE the lapse, the lapse BEFORE the identity', () => {
    for (const lapseOutcome of [null, 'lapsed_within_90_days'] as const) {
      expect(gate({ lapseOutcome, feeOutcome: 'same_day' })).toEqual({ passed: false, reason: 'fee_after_death' });
      expect(gate({ lapseOutcome, joiningWaitOutcome: null })).toEqual({ passed: false, reason: 'wait_not_checked' });
      expect(gate({ lapseOutcome, joiningWaitOutcome: 'within_wait' })).toEqual({ passed: false, reason: 'within_joining_wait' });
    }
    expect(gate({ lapseOutcome: null, identityOutcome: 'not_confirmed' })).toEqual({ passed: false, reason: 'lapse_not_checked' });
    expect(gate({ lapseOutcome: 'lapsed_over_90_days', identityOutcome: 'not_confirmed' })).toEqual(held);
  });
});
