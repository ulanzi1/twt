// Story 6.46 (AC5; DL2) — the one table of what the helpline can tell, row by row, and over ALL 16 claim states. Pure.

import { describe, expect, it } from 'vitest';

import { HELPLINE_ANSWERS, helplineAnswerOf, type HelplineAnswer, type HelplineAnswerFacts } from '../../src/claim/helpline-answer.js';
import { requestStep } from '../../src/claim/request-step.js';
import { CLAIM_LIFECYCLE_STATES, type ClaimLifecycleState } from '../../src/schema/claims.js';
import { POOL_LIFECYCLE_STATES } from '../../src/schema/pools.js';

const facts = (state: ClaimLifecycleState, over: Partial<HelplineAnswerFacts> = {}): HelplineAnswerFacts => ({
  foundAlive: false, state, appealStatus: null, stillUnderReview: false, pool: null, paidOnAnother: false, holderGoesAhead: false, canFileAgain: false, ...over,
});
const answer = (state: ClaimLifecycleState, over: Partial<HelplineAnswerFacts> = {}) => helplineAnswerOf(facts(state, over));

/** With ⛔ appeal and nothing else known; and with a WON one. Typed by hand, so a 17th state fails here. */
const BY_STATE: Readonly<Record<ClaimLifecycleState, readonly [plain: HelplineAnswer | null, won: HelplineAnswer | null]>> = {
  intake_pending: [null, 'review_won'],
  intake_converged: [null, 'review_won'],
  documents_pending: [null, 'review_won'],
  verification_in_progress: [null, 'review_won'],
  verifier_review: [null, 'review_won'],
  verifier_approved: [null, 'review_won'],
  state_trustee_freeze: [null, 'review_won'],
  // ⭐ Won, and then finally approved: the approval is the answer (Trap 3).
  state_trustee_approved: ['approved', 'approved'],
  approved: ['approved', 'approved'],
  denied: [null, null],
  appeal_stage_1: [null, null],
  appeal_stage_2: [null, null],
  appeal_stage_3: [null, null],
  reversed: [null, 'review_won'],
  settled: [null, null],
  closed: [null, null],
};

describe('Story 6.46 — what the helpline can tell', () => {
  it.each(CLAIM_LIFECYCLE_STATES.map((s) => [s]))('%s: with ⛔ appeal, with a won one, and ⭐ nothing at all once the member was found alive', (state) => {
    const [plain, won] = BY_STATE[state];
    expect(answer(state)).toBe(plain);
    expect(answer(state, { appealStatus: 'reversed' })).toBe(won);
    for (const appealStatus of ['open', 'upheld_final'] as const) expect(answer(state, { appealStatus })).toBe(plain);
    // Every other fact at its best for an answer.
    for (const appealStatus of [null, 'reversed'] as const) {
      for (const stillUnderReview of [false, true]) {
        for (const pool of [null, ...POOL_LIFECYCLE_STATES]) {
          expect(answer(state, { foundAlive: true, appealStatus, stillUnderReview, pool, paidOnAnother: true, holderGoesAhead: true, canFileAgain: true })).toBeNull();
        }
      }
    }
  });

  it.each([
    [null, 'approved'],
    ['spawned', 'approved'],
    ['live', 'collection_open'],
    ['closed', 'collection_closed'],
    ['settled', null],
  ] as const)('approved, its pool %s ⇒ %s', (pool, told) => {
    expect(answer('approved', { pool })).toBe(told);
  });

  it('⭐ `2027-01-01-785` — while a collection is to open, open or being checked, the phone and the app name the same step; ⛔ after it', () => {
    const app = (poolState: HelplineAnswerFacts['pool']) => requestStep({ claimState: 'approved', poolState, hasConfirmedPayment: true, foundAlive: false, closedNoResponse: false });
    for (const pool of [null, 'spawned', 'live', 'closed'] as const) expect(answer('approved', { pool }), String(pool)).toBe(app(pool));
    expect([answer('approved', { pool: 'settled' }), app('settled')]).toEqual([null, 'completed']);
  });

  it('closed: paid on another ⇒ that, before "goes ahead", before "file again"; none of the three ⇒ nothing', () => {
    expect(answer('closed', { paidOnAnother: true, holderGoesAhead: true, canFileAgain: true })).toBe('closed_paid_elsewhere');
    expect(answer('closed', { holderGoesAhead: true, canFileAgain: true })).toBe('closed_other_goes_ahead');
    expect(answer('closed', { canFileAgain: true })).toBe('closed_can_file_again');
    // A review won on a death already being paid (`2026-12-29-712` Q1 B): the closure is what is told.
    expect(answer('closed', { appealStatus: 'reversed', paidOnAnother: true })).toBe('closed_paid_elsewhere');
    expect(answer('closed', { appealStatus: 'reversed' })).toBeNull();
  });

  it('the closed facts say ⛔ about a claim that is ⛔ closed', () => {
    for (const state of CLAIM_LIFECYCLE_STATES.filter((s) => s !== 'closed')) {
      expect(answer(state, { paidOnAnother: true, holderGoesAhead: true, canFileAgain: true })).toBe(BY_STATE[state][0]);
    }
  });

  it('a won review still being looked at ⇒ the review line, ⛔ "Good news"; ⛔ once finally approved', () => {
    for (const state of ['verifier_approved', 'reversed', 'state_trustee_freeze'] as const) {
      expect(answer(state, { appealStatus: 'reversed', stillUnderReview: true })).toBe('being_reviewed_again');
    }
    expect(answer('state_trustee_approved', { appealStatus: 'reversed', stillUnderReview: true })).toBe('approved');
  });

  it('every answer of the tuple can be given', () => {
    const given = new Set([
      answer('approved'), answer('approved', { pool: 'live' }), answer('approved', { pool: 'closed' }), answer('closed', { paidOnAnother: true }), answer('closed', { holderGoesAhead: true }),
      answer('closed', { canFileAgain: true }), answer('reversed', { appealStatus: 'reversed' }), answer('reversed', { appealStatus: 'reversed', stillUnderReview: true }),
    ]);
    expect([...given].sort()).toEqual([...HELPLINE_ANSWERS].sort());
  });
});
