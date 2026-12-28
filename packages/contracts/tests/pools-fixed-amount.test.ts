// Fixed-amount schedule contracts — LOCKSTEP + strict-schema tests (Story 7.5).
//
// A contracts SOURCE file cannot import @twt/domain (turbo cycle), so the change-type wire enum is
// RE-DECLARED in src/pools/fixed-amount.ts. THIS test is the anti-drift guard (the TcLegalReviewStatus
// / BenefitMechanism / ConsentType precedent): it imports the domain pgEnum + the contracts z.enum and
// asserts value-alignment, plus pins the `.strict()` rejection of smuggled fields.

import { schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import {
  POOL_FIXED_AMOUNT_MAX_INR,
  PoolFixedAmountChangeType,
  PoolFixedAmountEligibleAttestor,
  PoolFixedAmountEligibleAttestorsResponse,
  PoolFixedAmountFirstRequest,
  PoolFixedAmountMissingListResponse,
  PoolFixedAmountMissingQuery,
  PoolFixedAmountEmergencyRequest,
  PoolFixedAmountScheduleRequest,
  PoolFixedAmountUpcomingChange,
  PoolFixedAmountView,
} from '../src/pools/fixed-amount.js';

describe('pool fixed-amount change_type — domain ↔ contracts lockstep', () => {
  it('domain pool_fixed_amount_change_type enumValues === contracts PoolFixedAmountChangeType.options', () => {
    expect([...schema.poolFixedAmountChangeTypeEnum.enumValues].sort()).toEqual(
      [...PoolFixedAmountChangeType.options].sort(),
    );
  });
});

/** The top-level fields a refusal names. Since `expected_version` is required (Story 11b.24), `success === false` alone would also be
 *  true of any body that merely leaves it out. */
function refusedFor(schema: { safeParse: (v: unknown) => z.SafeParseReturnType<unknown, unknown> }, body: unknown): string[] {
  const parsed = schema.safeParse(body);
  if (parsed.success) return [];
  return parsed.error.issues.map((i) => (i.code === 'unrecognized_keys' ? i.keys.join() : String(i.path[0])));
}

describe('PoolFixedAmountScheduleRequest — strict validation', () => {
  const valid = { expected_version: 1, fixed_amount: 600, effective_from: '2027-08-01T00:00:00.000Z' };
  const refused = (over: Record<string, unknown>) => refusedFor(PoolFixedAmountScheduleRequest, { ...valid, ...over });

  it('accepts a well-formed standard-change body', () => {
    expect(PoolFixedAmountScheduleRequest.parse(valid).fixed_amount).toBe(600);
  });

  it('rejects a non-positive amount', () => {
    expect(refused({ fixed_amount: 0 })).toEqual(['fixed_amount']);
  });

  it('rejects an unknown (smuggled) field', () => {
    expect(refused({ change_type: 'emergency' })).toEqual(['change_type']); // the client never picks the discriminator
  });

  it('rejects an amount over the guard-rail ceiling', () => {
    expect(refused({ fixed_amount: POOL_FIXED_AMOUNT_MAX_INR + 1 })).toEqual(['fixed_amount']);
  });
});

describe('PoolFixedAmountEmergencyRequest — strict validation', () => {
  const valid = {
    expected_version: 1,
    fixed_amount: 650,
    effective_from: '2026-07-18T00:00:00.000Z',
    documented_reason: 'reserve adequacy — actuarial review',
    panel_actor_ids: ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'],
  };
  const refused = (over: Record<string, unknown>) => refusedFor(PoolFixedAmountEmergencyRequest, { ...valid, ...over });

  it('accepts a well-formed emergency body', () => {
    expect(PoolFixedAmountEmergencyRequest.parse(valid).panel_actor_ids).toHaveLength(2);
  });

  it('rejects a blank documented_reason', () => {
    expect(refused({ documented_reason: '   ' })).toEqual(['documented_reason']);
  });

  it('rejects an empty panel roster', () => {
    expect(refused({ panel_actor_ids: [] })).toEqual(['panel_actor_ids']);
  });

  it('rejects a lone-actor panel (below the minimum panel size)', () => {
    expect(refused({ panel_actor_ids: [valid.panel_actor_ids[0]] })).toEqual(['panel_actor_ids']);
  });

  it('rejects a panel with a duplicate actor id', () => {
    expect(refused({ panel_actor_ids: [valid.panel_actor_ids[0], valid.panel_actor_ids[0]] })).toEqual(['panel_actor_ids']);
  });

  it('rejects an amount over the guard-rail ceiling', () => {
    expect(refused({ fixed_amount: POOL_FIXED_AMOUNT_MAX_INR + 1 })).toEqual(['fixed_amount']);
  });

  it('rejects a smuggled server-resolved display in the panel', () => {
    // The server resolves displays, never the client.
    expect(refused({ panel: [{ actor_id: 'x', actor_display: 'X' }] })).toEqual(['panel']);
  });
});

describe('expected_version — required and nullable on BOTH amount requests (Story 11b.24)', () => {
  const standard = { fixed_amount: 600, effective_from: '2027-08-01T00:00:00.000Z' };
  const emergency = {
    ...standard,
    documented_reason: 'reserve adequacy',
    panel_actor_ids: ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'],
  };
  it.each([
    ['standard', PoolFixedAmountScheduleRequest, standard],
    ['emergency', PoolFixedAmountEmergencyRequest, emergency],
  ] as const)('%s', (_label, schema, body) => {
    expect(refusedFor(schema, { ...body, expected_version: null })).toEqual([]);
    expect(refusedFor(schema, { ...body, expected_version: 4 })).toEqual([]);
    for (const bad of [undefined, 0, -1, 1.5, '4']) {
      expect(refusedFor(schema, { ...body, expected_version: bad })).toEqual(['expected_version']);
    }
    expect(refusedFor(schema, body)).toEqual(['expected_version']); // left out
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

describe('PoolFixedAmountEligibleAttestor — Story 10.13 AC2', () => {
  const attestor = {
    actor_id: '22222222-2222-4222-8222-222222222222',
    display_name: 'A. Trustee',
  };

  it('accepts an actor id + display name', () => {
    expect(PoolFixedAmountEligibleAttestor.safeParse(attestor).success).toBe(true);
  });

  it('rejects a blank display name', () => {
    // The directory excludes display-less key-holders at the source; this pins that a blank can never
    // reach the wire even if a producer regressed, because offering one guarantees a 409 on submit.
    expect(PoolFixedAmountEligibleAttestor.safeParse({ ...attestor, display_name: '' }).success).toBe(false);
  });

  it('rejects a smuggled role or grant field (.strict())', () => {
    // The picker needs a name and an id. Leaking WHICH role confers eligibility would turn a
    // convenience list into a grant-structure disclosure.
    expect(PoolFixedAmountEligibleAttestor.safeParse({ ...attestor, role: 'trustee_panel' }).success).toBe(false);
  });

  it('accepts an EMPTY attestor list — a real, renderable state', () => {
    // A Pariwar with fewer than two eligible attestors cannot form a panel at all. That must arrive as
    // a well-formed empty list the UI can explain, never as an error the trustee has to decode.
    expect(
      PoolFixedAmountEligibleAttestorsResponse.safeParse({
        pariwar_id: '11111111-1111-4111-8111-111111111111',
        attestors: [],
      }).success,
    ).toBe(true);
  });
});

describe('Story 7.20 — PoolFixedAmountFirstRequest', () => {
  const ok = { expected_version: null, fixed_amount: 310 };
  it('takes an amount and the version seen, and nothing else', () => {
    expect(PoolFixedAmountFirstRequest.parse(ok)).toEqual(ok);
    expect(PoolFixedAmountFirstRequest.safeParse({ ...ok, expected_version: 2 }).success).toBe(true);
    expect(PoolFixedAmountFirstRequest.safeParse({ fixed_amount: 310 }).success).toBe(false);
    // ⛔ No date: it starts at once (`2026-12-28-696` DL1).
    expect(PoolFixedAmountFirstRequest.safeParse({ ...ok, effective_from: '2027-01-01T00:00:00.000Z' }).success).toBe(false);
  });
  it('whole rupees, above 0, at most 1 crore', () => {
    for (const fixed_amount of [0, -1, 1.5, POOL_FIXED_AMOUNT_MAX_INR + 1]) expect(PoolFixedAmountFirstRequest.safeParse({ ...ok, fixed_amount }).success).toBe(false);
    expect(PoolFixedAmountFirstRequest.safeParse({ ...ok, fixed_amount: POOL_FIXED_AMOUNT_MAX_INR }).success).toBe(true);
  });
});

describe('Story 7.20 — the Pariwars with no amount', () => {
  it('the query is bounded 1 to 500 and strict; the answer is strict', () => {
    expect(PoolFixedAmountMissingQuery.parse({ limit: '500' })).toEqual({ limit: 500 });
    for (const q of [{ limit: '0' }, { limit: '501' }, { other: '1' }]) expect(PoolFixedAmountMissingQuery.safeParse(q).success).toBe(false);
    const item = { pariwar_id: '11111111-1111-4111-8111-111111111111', display_name: 'Asha', can_open: false };
    expect(PoolFixedAmountMissingListResponse.safeParse({ items: [item], limit: 500, truncated: false }).success).toBe(true);
    expect(PoolFixedAmountMissingListResponse.safeParse({ items: [{ ...item, legal_name: 'x' }], limit: 500, truncated: false }).success).toBe(false);
  });
});
