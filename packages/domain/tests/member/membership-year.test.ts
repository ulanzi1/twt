// The membership year — pure unit tests (Story 3.19, Task 1.5; AC1, AC3, AC4).
//
// "The rule" table of the story file, pinned: the anchor A = max(first lock-in start, identity-verified moment); anniversaries G_k
// in UTC, leap-safe; paid-through P = the fold of payments over the grid. The fold rows for repeated prepayments and a payment after
// a lapse are the Panel's ruling (`2026-12-13-588` Q2 A, Q3 A — `FOLD_RULE`); a different ruling changes THIS table and the fold.
// The lockstep against `validity-service`'s `addCalendarYears` and the `TZ` leg live in
// `packages/validity-service/tests/membership-year-lockstep.test.ts` (the domain may not import validity-service).

import { describe, expect, it } from 'vitest';

import {
  FOLD_RULE,
  type MembershipPayment,
  addMembershipYears,
  addUtcDays,
  anniversaryContaining,
  deriveMembershipAnchor,
  deriveMembershipYear,
  foldPaidThrough,
} from '../../src/member/membership-year.js';

const A = new Date('2025-03-10T06:30:00.000Z');
const G = (k: number): Date => addMembershipYears(A, k);
const pay = (at: Date, id = `r-${at.toISOString()}`): MembershipPayment => ({ paidAt: at, receiptId: id });
const days = (d: Date, n: number): Date => addUtcDays(d, n);

describe('deriveMembershipAnchor (AC1; -587 DL2)', () => {
  const L = new Date('2025-03-01T00:00:00.000Z');
  it('V before L (DigiLocker precedes lock-in) ⇒ A = L', () => {
    const v = new Date('2025-02-27T00:00:00.000Z');
    expect(deriveMembershipAnchor({ lockInRows: [{ occurredAt: L, eventVersion: 3 }], identityVerifiedAt: v }).anchor).toEqual(L);
  });
  it('V after L (staff confirmed during lock-in) ⇒ A = V', () => {
    const v = new Date('2025-03-20T00:00:00.000Z');
    expect(deriveMembershipAnchor({ lockInRows: [{ occurredAt: L, eventVersion: 3 }], identityVerifiedAt: v }).anchor).toEqual(v);
  });
  it('V null ⇒ no year yet', () => {
    const r = deriveMembershipAnchor({ lockInRows: [{ occurredAt: L, eventVersion: 3 }], identityVerifiedAt: null });
    expect(r).toEqual({ lockInStart: L, identityVerifiedAt: null, anchor: null });
  });
  it('L null (never entered lock-in) ⇒ no year yet', () => {
    const v = new Date('2025-03-20T00:00:00.000Z');
    expect(deriveMembershipAnchor({ lockInRows: [], identityVerifiedAt: v })).toEqual({
      lockInStart: null,
      identityVerifiedAt: v,
      anchor: null,
    });
  });
  it('a second lock_in_entered never moves the year — the FIRST (lowest event_version) wins, whatever the occurred_at order', () => {
    const later = new Date('2026-01-01T00:00:00.000Z');
    const earlierInstantHigherVersion = new Date('2024-01-01T00:00:00.000Z');
    const r = deriveMembershipAnchor({
      lockInRows: [
        { occurredAt: later, eventVersion: 9 },
        { occurredAt: L, eventVersion: 3 },
        { occurredAt: earlierInstantHigherVersion, eventVersion: 12 }, // occurred_at out of version order
      ],
      identityVerifiedAt: new Date('2020-01-01T00:00:00.000Z'),
    });
    expect(r.lockInStart).toEqual(L);
    expect(r.anchor).toEqual(L);
  });
});

describe('addMembershipYears / anniversaryContaining (AC3)', () => {
  it('29 Feb anchor ⇒ 28 Feb in a common year, 29 Feb in a leap year (each from the anchor, never chained)', () => {
    const leap = new Date('2024-02-29T10:00:00.000Z');
    expect(addMembershipYears(leap, 1).toISOString()).toBe('2025-02-28T10:00:00.000Z');
    expect(addMembershipYears(leap, 4).toISOString()).toBe('2028-02-29T10:00:00.000Z');
    expect(addMembershipYears(leap, 5).toISOString()).toBe('2029-02-28T10:00:00.000Z');
  });
  it('31 Dec 23:59:59.999 UTC stays on 31 Dec', () => {
    expect(addMembershipYears(new Date('2025-12-31T23:59:59.999Z'), 1).toISOString()).toBe('2026-12-31T23:59:59.999Z');
  });
  it('a payment exactly AT G_{k-1} belongs to year k; one ms before belongs to year k-1; before A is year 1', () => {
    expect(anniversaryContaining(A, G(1))).toBe(2);
    expect(anniversaryContaining(A, new Date(G(1).getTime() - 1))).toBe(1);
    expect(anniversaryContaining(A, A)).toBe(1);
    expect(anniversaryContaining(A, days(A, -40))).toBe(1);
    expect(anniversaryContaining(A, days(G(4), 3))).toBe(5);
  });
  it('29 Feb anchor: an instant on 28 Feb of a common year AT the anniversary is the next year', () => {
    const leap = new Date('2024-02-29T00:00:00.000Z');
    expect(anniversaryContaining(leap, new Date('2025-02-28T00:00:00.000Z'))).toBe(2);
    expect(anniversaryContaining(leap, new Date('2025-02-27T23:59:59.999Z'))).toBe(1);
  });
});

describe(`foldPaidThrough — the fold (AC4; ${FOLD_RULE})`, () => {
  const rows: ReadonlyArray<[string, readonly MembershipPayment[], Date | null]> = [
    ['joining payment before A ⇒ G_1', [pay(days(A, -15))], G(1)],
    ['no payment ⇒ null', [], null],
    ['paid at joining, then 20 days before G_1 (early renewal = prepayment) ⇒ G_2', [pay(days(A, -15)), pay(days(G(1), -20))], G(2)],
    ['paid at joining, then on G_1 + 40 d (grace) ⇒ G_2 — NOT G_1 + 40 d + 1 y', [pay(days(A, -15)), pay(days(G(1), 40))], G(2)],
    // ⭐ 2026-12-13-588 Q3 A — a payment after a lapse buys the rest of the year it falls in.
    ['Q3 A: paid year 1, nothing in year 2, paid in year 3 ⇒ G_3', [pay(days(A, -15)), pay(days(G(2), 200))], G(3)],
    // ⭐ 2026-12-13-588 Q2 A — repeated prepayments add up.
    ['Q2 A: joining payment + two prepayments in year 1 ⇒ G_3', [pay(days(A, -15)), pay(days(A, 100)), pay(days(A, 200))], G(3)],
    ['a Submit-joiner (fee optional) who pays in month 5 ⇒ G_1', [pay(days(A, 150))], G(1)],
    ['Q2 A: two joining receipts before A (a duplicate confirm) ⇒ G_2', [pay(days(A, -15), 'a'), pay(days(A, -14), 'b')], G(2)],
    ['a payment exactly AT G_1 pays year 2 (after a joining payment ⇒ G_2)', [pay(days(A, -1)), pay(G(1))], G(2)],
    ['a single payment exactly AT G_1 (nothing in year 1) pays year 2 ⇒ G_2', [pay(G(1))], G(2)],
    ['input order is irrelevant (sorted by paid_at)', [pay(days(G(1), 40)), pay(days(A, -15))], G(2)],
  ];
  it.each(rows)('%s', (_name, payments, expected) => {
    expect(foldPaidThrough(A, payments)).toEqual(expected);
  });

  it('no anchor ⇒ P null even if the member paid', () => {
    expect(foldPaidThrough(null, [pay(days(A, -15))])).toBeNull();
  });

  // ⭐ Code review rounds 2–3 (R14, R20) — what this leg pins is that two receipts with ONE `paid_at` (a duplicate confirm at the same
  // instant) BOTH count: a fold that de-duplicated identical timestamps would give G_1. (Its old title claimed the `receipt_id` order
  // as well; the fold reads `paid_at` alone, so removing the tie-break from `comparePayments` cannot move P — a declared equivalent
  // mutant, and the order comparison that used to sit here could not fail, so it is gone.)
  it('two receipts with the SAME paid_at both count ⇒ G_2 (AC4, Q2 A — a duplicate confirm at one instant is not de-duplicated)', () => {
    const same = days(A, -10);
    expect(foldPaidThrough(A, [pay(same, 'a'), pay(same, 'b')])).toEqual(G(2));
  });

  it('paying NEVER moves an anniversary: P is always a grid point', () => {
    const payments = [pay(days(A, -15)), pay(days(G(1), 17)), pay(days(G(1), 300)), pay(days(G(5), 3))];
    const p = foldPaidThrough(A, payments);
    const grid = [1, 2, 3, 4, 5, 6, 7].map((k) => G(k).getTime());
    expect(grid).toContain(p!.getTime());
    expect(p).toEqual(G(6)); // year 1, year 2, prepaid year 3, then year 6 (after a lapse)
  });
});

describe('deriveMembershipYear (AC1, DL5)', () => {
  const L = new Date('2025-03-01T00:00:00.000Z');
  it('payment but no anchor ⇒ P null, everPaid true', () => {
    const r = deriveMembershipYear({
      lockInRows: [{ occurredAt: L, eventVersion: 2 }],
      identityVerifiedAt: null,
      payments: [pay(L)],
    });
    expect(r.paidThrough).toBeNull();
    expect(r.everPaid).toBe(true);
  });
  it('no payment ⇒ P null, everPaid false (the anchor still exists)', () => {
    const r = deriveMembershipYear({ lockInRows: [{ occurredAt: L, eventVersion: 2 }], identityVerifiedAt: L, payments: [] });
    expect(r.anchor).toEqual(L);
    expect(r.paidThrough).toBeNull();
    expect(r.everPaid).toBe(false);
  });
  it('a member who paid while unverified gets P the moment they are verified', () => {
    const v = days(L, 60);
    const r = deriveMembershipYear({
      lockInRows: [{ occurredAt: L, eventVersion: 2 }],
      identityVerifiedAt: v,
      payments: [pay(L)],
    });
    expect(r.anchor).toEqual(v);
    expect(r.paidThrough).toEqual(addMembershipYears(v, 1));
  });
});
