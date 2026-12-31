// Story 6.44 (AC1, AC4; DL3 to DL5, DL10) — the one table of a family's status line, over ALL 16 claim states × each pool state and none × a confirmed payment or not
// × the member found alive or not. Pure.

import { describe, expect, it } from 'vitest';

import { REQUEST_STEPS, requestStep, type RequestStep, type RequestStepFacts } from '../../src/claim/request-step.js';
import { CLAIM_LIFECYCLE_STATES, type ClaimLifecycleState } from '../../src/schema/claims.js';
import { POOL_LIFECYCLE_STATES } from '../../src/schema/pools.js';

const step = (claimState: ClaimLifecycleState, over: Partial<RequestStepFacts> = {}): RequestStep | null =>
  requestStep({ claimState, poolState: null, hasConfirmedPayment: false, foundAlive: false, closedNoResponse: false, ...over });

/** The states whose answer does ⛔ depend on the pool, the payments or the alive check. Typed by hand, so a 17th state fails here too. */
const FIXED = {
  intake_pending: 'received',
  intake_converged: 'received',
  documents_pending: 'received',
  verification_in_progress: 'being_checked',
  verifier_review: 'being_checked',
  verifier_approved: 'being_checked',
  state_trustee_freeze: 'being_checked',
  reversed: 'being_checked',
  denied: null,
  appeal_stage_1: null,
  appeal_stage_2: null,
  appeal_stage_3: null,
  closed: 'closed',
} as const satisfies Partial<Record<ClaimLifecycleState, RequestStep | null>>;
const READS_MORE = ['state_trustee_approved', 'approved', 'settled'] as const;

const POOLS = [null, ...POOL_LIFECYCLE_STATES] as const;
const everyFact = POOLS.flatMap((poolState) =>
  [false, true].flatMap((hasConfirmedPayment) => [false, true].map((foundAlive) => ({ poolState, hasConfirmedPayment, foundAlive }))),
);

describe('Story 6.44 — which line stands when', () => {
  it('the two lists above are all 16 states', () => {
    expect([...Object.keys(FIXED), ...READS_MORE].sort()).toEqual([...CLAIM_LIFECYCLE_STATES].sort());
    expect(CLAIM_LIFECYCLE_STATES).toHaveLength(16);
  });

  it.each(CLAIM_LIFECYCLE_STATES.map((s) => [s]))('%s: always one of the seven steps, or nothing', (state) => {
    for (const f of everyFact) {
      const s = step(state, f);
      if (s !== null) expect(REQUEST_STEPS).toContain(s);
    }
  });

  it.each(Object.entries(FIXED) as [ClaimLifecycleState, RequestStep | null][])('%s ⇒ %s, whatever a pool, a payment or a finding says', (state, expected) => {
    for (const f of everyFact) expect(step(state, f), JSON.stringify(f)).toBe(expected);
  });

  it('refused ⇒ nothing; refused because the closure for no response stands ⇒ closed. The closure row moves ⛔ other state', () => {
    expect(step('denied')).toBeNull();
    expect(step('denied', { closedNoResponse: true })).toBe('closed');
    for (const state of CLAIM_LIFECYCLE_STATES.filter((s) => s !== 'denied')) {
      for (const f of everyFact) expect(step(state, { ...f, closedNoResponse: true }), state).toBe(step(state, f));
    }
  });

  it('⭐ found alive ⇒ nothing from "Approved" on (DL10)', () => {
    for (const state of READS_MORE) for (const f of everyFact) expect(step(state, { ...f, foundAlive: true }), `${state} ${JSON.stringify(f)}`).toBeNull();
  });

  it('voted, ⛔ committed ⇒ approved, whatever a pool says', () => {
    for (const f of everyFact.filter((x) => !x.foundAlive)) expect(step('state_trustee_approved', f)).toBe('approved');
  });

  it('⭐ approved: the POOL says which line is true (F2)', () => {
    for (const hasConfirmedPayment of [false, true]) {
      expect(step('approved', { hasConfirmedPayment })).toBe('approved');
      expect(step('approved', { poolState: 'spawned', hasConfirmedPayment })).toBe('approved');
      expect(step('approved', { poolState: 'live', hasConfirmedPayment })).toBe('collection_open');
      expect(step('approved', { poolState: 'closed', hasConfirmedPayment })).toBe('collection_closed');
    }
  });

  it('⭐ completed needs a settled pool, or a settled claim, AND a confirmed payment (F4, DL4)', () => {
    expect(step('approved', { poolState: 'settled', hasConfirmedPayment: true })).toBe('completed');
    expect(step('approved', { poolState: 'settled' })).toBeNull();
    for (const poolState of POOLS) {
      expect(step('settled', { poolState, hasConfirmedPayment: true })).toBe('completed');
      expect(step('settled', { poolState })).toBeNull();
    }
  });
});
