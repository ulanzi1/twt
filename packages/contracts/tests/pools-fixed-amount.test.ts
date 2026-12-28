// Fixed-amount schedule contracts — LOCKSTEP + strict-schema tests (Story 7.5).
//
// A contracts SOURCE file cannot import @twt/domain (turbo cycle), so the change-type wire enum is
// RE-DECLARED in src/pools/fixed-amount.ts. THIS test is the anti-drift guard (the TcLegalReviewStatus
// / BenefitMechanism / ConsentType precedent): it imports the domain pgEnum + the contracts z.enum and
// asserts value-alignment, plus pins the `.strict()` rejection of smuggled fields.

import { pool, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  POOL_FIXED_AMOUNT_MAX_INR,
  POOL_FIXED_AMOUNT_REASON_MAX_CHARS,
  PoolFixedAmountApprovalResponse,
  PoolFixedAmountChangeType,
  PoolFixedAmountEmergencyProposalRequest,
  PoolFixedAmountFirstProposalRequest,
  PoolFixedAmountLastClosedChange,
  PoolFixedAmountMissingListResponse,
  PoolFixedAmountMissingQuery,
  PoolFixedAmountProposalKind,
  PoolFixedAmountProposalResponse,
  PoolFixedAmountScheduleEntry,
  PoolFixedAmountStandardProposalRequest,
  PoolFixedAmountUpcomingChange,
  PoolFixedAmountView,
  PoolFixedAmountWaitingChange,
} from '../src/pools/fixed-amount.js';

describe('pool fixed-amount change_type — domain ↔ contracts lockstep', () => {
  it('domain pool_fixed_amount_change_type enumValues === contracts PoolFixedAmountChangeType.options', () => {
    expect([...schema.poolFixedAmountChangeTypeEnum.enumValues].sort()).toEqual(
      [...PoolFixedAmountChangeType.options].sort(),
    );
  });

  it('the kinds, the outcomes and the limits of a change are the same on both sides (Story 7.21)', () => {
    expect([...PoolFixedAmountProposalKind.options]).toEqual([...schema.FIXED_AMOUNT_PROPOSAL_KINDS]);
    expect([...PoolFixedAmountLastClosedChange.shape.outcome.options]).toEqual([...schema.FIXED_AMOUNT_PROPOSAL_CLOSE_REASONS]);
    expect(POOL_FIXED_AMOUNT_REASON_MAX_CHARS).toBe(pool.FIXED_AMOUNT_REASON_MAX_CHARS);
    expect(POOL_FIXED_AMOUNT_MAX_INR).toBe(pool.MAX_POOL_FIXED_AMOUNT_INR);
  });
});

/** The top-level fields a refusal names. Since `expected_version` is required (Story 11b.24), `success === false` alone would also be
 *  true of any body that merely leaves it out. */
function refusedFor(schema: { safeParse: (v: unknown) => z.SafeParseReturnType<unknown, unknown> }, body: unknown): string[] {
  const parsed = schema.safeParse(body);
  if (parsed.success) return [];
  return parsed.error.issues.map((i) => (i.code === 'unrecognized_keys' ? i.keys.join() : String(i.path[0])));
}

describe('entering a change — the three requests (Story 7.21)', () => {
  const first = { expected_version: null, fixed_amount: 310, reason: 'reserve adequacy' };
  const dated = { ...first, expected_version: 1, requested_from: '2027-08-01T00:00:00.000Z' };
  const REQUESTS = [
    ['first', PoolFixedAmountFirstProposalRequest, first],
    ['standard', PoolFixedAmountStandardProposalRequest, dated],
    ['emergency', PoolFixedAmountEmergencyProposalRequest, dated],
  ] as const;

  it.each(REQUESTS)('%s: whole rupees above 0 and at most 1 crore; a reason of 1 to 1,000 characters, trimmed', (_kind, request, ok) => {
    expect(refusedFor(request, ok)).toEqual([]);
    for (const fixed_amount of [0, -1, 1.5, '310', POOL_FIXED_AMOUNT_MAX_INR + 1]) expect(refusedFor(request, { ...ok, fixed_amount })).toEqual(['fixed_amount']);
    expect(refusedFor(request, { ...ok, fixed_amount: POOL_FIXED_AMOUNT_MAX_INR })).toEqual([]);
    for (const reason of [undefined, '', '   ', 'x'.repeat(1001)]) expect(refusedFor(request, { ...ok, reason })).toEqual(['reason']);
    expect(request.parse({ ...ok, reason: `  ${'x'.repeat(1000)} ` }).reason).toHaveLength(1000);
  });

  it.each(REQUESTS)('%s: expected_version is required and nullable (Story 11b.24)', (_kind, request, ok) => {
    for (const good of [null, 4]) expect(refusedFor(request, { ...ok, expected_version: good })).toEqual([]);
    for (const bad of [undefined, 0, -1, 1.5, '4']) expect(refusedFor(request, { ...ok, expected_version: bad })).toEqual(['expected_version']);
  });

  it.each(REQUESTS)('⭐ %s: it cannot name a person, a kind or an approval: the server knows who acts', (_kind, request, ok) => {
    for (const extra of ['panel_actor_ids', 'kind', 'change_type', 'approved_by', 'entered_by', 'effective_from']) {
      expect(refusedFor(request, { ...ok, [extra]: 'x' })).toEqual([extra]);
    }
  });

  it('a first amount has no date; the other two have one that may be empty (`null`), ⛔ not left out', () => {
    expect(refusedFor(PoolFixedAmountFirstProposalRequest, { ...first, requested_from: null })).toEqual(['requested_from']);
    for (const request of [PoolFixedAmountStandardProposalRequest, PoolFixedAmountEmergencyProposalRequest]) {
      expect(refusedFor(request, { ...dated, requested_from: null })).toEqual([]);
      for (const bad of [undefined, '', '2027-08-01']) expect(refusedFor(request, { ...dated, requested_from: bad })).toEqual(['requested_from']);
    }
  });
});

describe('what the page is told (Story 7.21)', () => {
  const ID = '11111111-1111-4111-8111-111111111111';
  const AT = '2027-08-01T00:00:00.000Z';
  const waiting = {
    proposal_id: ID, kind: 'standard', fixed_amount: 700, reason: 'r', entered_by_display: 'A', entered_at: AT, expires_at: AT,
    start_rule: 'notice', starts_at: AT, cancels: [{ fixed_amount: 600, effective_from: AT }], approve_block: null,
  };
  const entry = {
    version: 1, fixed_amount: 700, effective_from: AT, effective_until: null, change_type: 'standard', created_by_actor: 'a', created_at: AT,
    emergency_record: null, decided_by: { entered_by: 'A', approved_by: 'B' },
  };

  it('the waiting change says WHY it cannot be approved, ⛔ not a bare yes or no, and carries no account id', () => {
    for (const approve_block of [null, 'entered_by_you', 'first_trustee_left']) expect(refusedFor(PoolFixedAmountWaitingChange, { ...waiting, approve_block })).toEqual([]);
    for (const approve_block of [true, false, 'other', undefined]) expect(refusedFor(PoolFixedAmountWaitingChange, { ...waiting, approve_block })).toEqual(['approve_block']);
    expect(refusedFor(PoolFixedAmountWaitingChange, { ...waiting, entered_by_actor_id: 'x' })).toEqual(['entered_by_actor_id']);
  });

  it('an amount names its two trustees, or nobody when it was written before; the field is never left out', () => {
    expect(refusedFor(PoolFixedAmountScheduleEntry, entry)).toEqual([]);
    expect(refusedFor(PoolFixedAmountScheduleEntry, { ...entry, decided_by: null })).toEqual([]);
    expect(refusedFor(PoolFixedAmountScheduleEntry, { ...entry, decided_by: undefined })).toEqual(['decided_by']);
  });

  it('the answers are strict', () => {
    expect(refusedFor(PoolFixedAmountProposalResponse, { proposal_id: ID, fixed_amount: 700 })).toEqual([]);
    expect(refusedFor(PoolFixedAmountProposalResponse, { proposal_id: ID, fixed_amount: 700, entry })).toEqual(['entry']);
    expect(refusedFor(PoolFixedAmountApprovalResponse, { proposal_id: ID, entry })).toEqual([]);
    expect(refusedFor(PoolFixedAmountApprovalResponse, { proposal_id: ID })).toEqual(['entry']);
  });
});

// ── Story 10.13 — the additive read shapes (AC2/AC4) ────────────────────────────────────────────

describe('PoolFixedAmountView.upcoming — Story 10.13 AC4', () => {
  const baseView = {
    pariwar_id: '11111111-1111-4111-8111-111111111111',
    effective_amount: 310,
    effective_version: 3,
    upcoming: null,
    schedule: [],
    schedule_has_more: false,
    can_act: false,
    waiting: null,
    last_closed: null,
  };

  it('accepts a null upcoming (no future change scheduled)', () => {
    expect(PoolFixedAmountView.safeParse(baseView).success).toBe(true);
  });

  it('accepts a populated upcoming', () => {
    const parsed = PoolFixedAmountView.safeParse({
      ...baseView,
      upcoming: {
        version: 4,
        fixed_amount: 400,
        effective_from: '2027-08-16T00:00:00.000Z',
        change_type: 'standard',
      },
    });
    expect(parsed.success).toBe(true);
  });

  it('REQUIRES the field to be present — it is nullable, not optional', () => {
    // The distinction is load-bearing: an OPTIONAL field lets a handler that forgot to resolve the
    // upcoming change ship a view that silently omits it, which is exactly how the value hid before
    // Story 10.13 (the resolver existed; nothing on this surface called it). Nullable-and-required
    // forces every producer to answer the question.
    const withoutUpcoming: Record<string, unknown> = { ...baseView };
    delete withoutUpcoming.upcoming;
    expect(PoolFixedAmountView.safeParse(withoutUpcoming).success).toBe(false);
  });

  it('⭐ the three fields of Story 7.21 are required too: a producer that forgot one is refused', () => {
    for (const field of ['can_act', 'waiting', 'last_closed']) expect(refusedFor(PoolFixedAmountView, { ...baseView, [field]: undefined })).toEqual([field]);
  });

  it('rejects a smuggled effective_until on upcoming (.strict())', () => {
    // An entry not yet in force has no meaningful close, and history's shape must not leak in here.
    expect(
      PoolFixedAmountUpcomingChange.safeParse({
        version: 4,
        fixed_amount: 400,
        effective_from: '2027-08-16T00:00:00.000Z',
        change_type: 'standard',
        effective_until: null,
      }).success,
    ).toBe(false);
  });

  it('accepts change_type emergency — a future-dated emergency is still an upcoming change', () => {
    expect(
      PoolFixedAmountUpcomingChange.safeParse({
        version: 9,
        fixed_amount: 350,
        effective_from: '2027-01-01T00:00:00.000Z',
        change_type: 'emergency',
      }).success,
    ).toBe(true);
  });
});

describe('Story 7.20 — the Pariwars with no amount', () => {
  it('the query is bounded 1 to 500 and strict; the answer is strict', () => {
    expect(PoolFixedAmountMissingQuery.parse({ limit: '500' })).toEqual({ limit: 500 });
    for (const q of [{ limit: '0' }, { limit: '501' }, { other: '1' }]) expect(PoolFixedAmountMissingQuery.safeParse(q).success).toBe(false);
    const pariwar = { pariwar_id: '11111111-1111-4111-8111-111111111111', display_name: 'Asha' };
    const item = { ...pariwar, can_set: false };
    const waits = { ...pariwar, proposal_id: pariwar.pariwar_id, fixed_amount: 310, expires_at: '2027-08-01T00:00:00.000Z' };
    const ok = { items: [item], limit: 500, truncated: false, waiting: [waits] };
    expect(refusedFor(PoolFixedAmountMissingListResponse, ok)).toEqual([]);
    expect(refusedFor(PoolFixedAmountMissingListResponse, { ...ok, items: [{ ...item, legal_name: 'x' }] })).toEqual(['legal_name']);
    expect(refusedFor(PoolFixedAmountMissingListResponse, { ...ok, waiting: [{ ...waits, reason: 'x' }] })).toEqual(['reason']); // the line says who and how much, ⛔ why
    expect(refusedFor(PoolFixedAmountMissingListResponse, { ...ok, waiting: undefined })).toEqual(['waiting']);
  });
});
