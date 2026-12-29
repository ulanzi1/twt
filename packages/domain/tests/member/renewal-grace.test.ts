// Story 3.17a (Tasks 1.3, 2.2; AC1, AC2, AC4, AC4a) — when a grace ends, and what the tick does with every state × year × switch row.
// Pure, DB-free. AC1's table row by row with both edges of the on-time band; AC2 (an old event; paid while in grace; neither value);
// the classifier's FULL table (3 states × 4 years × 3 switch answers — no row without an answer).

import { describe, expect, it } from 'vitest';

import { GraceEnteredPayloadSchema } from '../../src/member/events.js';
import { istMidnightAt, addCalendarDays } from '../../src/cycle-calendar/holiday-resolver.js';
import { addUtcDays, foldPaidThrough, type MembershipYear } from '../../src/member/membership-year.js';
import { bankPaymentCoversDeath, effectiveGraceEnd, graceEndFor, graceEndsAtOf, lapseDayAfterPaidThrough, paymentOutranksLapse } from '../../src/member/renewal-grace.js';
import { classifyRenewalCandidate, type FeeSwitch, type RenewalClassification } from '../../src/member/renewal-scheduler.js';

const P = new Date('2028-02-01T10:00:00.000Z'); // a leap year — calendar-day arithmetic across 29 Feb
const plus = (days: number, ms = 0): Date => new Date(addUtcDays(P, days).getTime() + ms);

describe('graceEndFor (AC1)', () => {
  it('paid: ⛔ grace before P + 1 d; from P + 1 d until P + 2 d the on-time end, P + 91 d', () => {
    expect(graceEndFor({ paidThrough: P, now: P })).toBeNull();
    expect(graceEndFor({ paidThrough: P, now: plus(1, -1) })).toBeNull();
    expect(graceEndFor({ paidThrough: P, now: plus(1) })).toEqual(plus(91));
    expect(graceEndFor({ paidThrough: P, now: plus(2, -1) })).toEqual(plus(91));
  });

  it('paid, from P + 2 d on: a full 90 days from now', () => {
    expect(graceEndFor({ paidThrough: P, now: plus(2) })).toEqual(plus(92));
    expect(graceEndFor({ paidThrough: P, now: plus(200) })).toEqual(plus(290));
  });

  it('never paid: 90 days from now', () => {
    expect(graceEndFor({ paidThrough: null, now: P })).toEqual(plus(90));
  });
});

describe('effectiveGraceEnd (AC2)', () => {
  it('the later of the two; either alone; null for neither', () => {
    expect(effectiveGraceEnd({ paidThrough: P, recordedGraceEnd: null })).toEqual(plus(91)); // an event written before 3.17a
    expect(effectiveGraceEnd({ paidThrough: P, recordedGraceEnd: plus(290) })).toEqual(plus(290));
    expect(effectiveGraceEnd({ paidThrough: P, recordedGraceEnd: plus(-30) })).toEqual(plus(91)); // paid while in grace: ⛔ the old end
    expect(effectiveGraceEnd({ paidThrough: null, recordedGraceEnd: plus(40) })).toEqual(plus(40));
    expect(effectiveGraceEnd({ paidThrough: null, recordedGraceEnd: null })).toBeNull();
  });
});

describe('grace_ends_at on the event', () => {
  const audit = { from_state: 'active', to_state: 'active-in-grace', trigger: 'grace_entered', actor: 'system' };
  it('is optional, an ISO instant, and the schema stays strict', () => {
    expect(GraceEnteredPayloadSchema.safeParse(audit).success).toBe(true);
    expect(GraceEnteredPayloadSchema.safeParse({ ...audit, grace_ends_at: P.toISOString() }).success).toBe(true);
    expect(GraceEnteredPayloadSchema.safeParse({ ...audit, grace_ends_at: 'soon' }).success).toBe(false);
    expect(GraceEnteredPayloadSchema.safeParse({ ...audit, ends: P.toISOString() }).success).toBe(false);
  });
  it('graceEndsAtOf is total', () => {
    expect(graceEndsAtOf({ ...audit, grace_ends_at: P.toISOString() })).toEqual(P);
    for (const bad of [undefined, null, 'x', audit, { grace_ends_at: 5 }, { grace_ends_at: 'soon' }]) expect(graceEndsAtOf(bad)).toBeNull();
  });
});

// Story 6.39d (DL2; F4) — what a payment the bank dates before the death would have bought. The fold is the real one; anniversary 10 January.
describe('bankPaymentCoversDeath and the day a lapse moves to (6.39d, AC1)', () => {
  const ANCHOR = new Date('2024-01-10T12:00:00+05:30');
  /** The last millisecond of the bank's IST day, as `readLapseAtDeath` places it. */
  const endOfIstDay = (day: string): Date => new Date(istMidnightAt(addCalendarDays(day, 1)).getTime() - 1);
  const ask = (bankDay: string, deathDate: string, opts: { anchor?: Date | null; earlier?: string[]; graceAt?: Date | null } = {}) => {
    const paidAt = endOfIstDay(bankDay);
    const earlier = (opts.earlier ?? ['2024-01-10']).map((d, i) => ({ paidAt: new Date(`${d}T12:00:00+05:30`), receiptId: `r${i}` }));
    const paidThrough = foldPaidThrough(opts.anchor === undefined ? ANCHOR : opts.anchor, [...earlier, { paidAt, receiptId: 'bank' }]);
    return {
      covers: bankPaymentCoversDeath({ paidThrough, paidAt, latestGraceEnteredAt: opts.graceAt ?? null, deathDate }),
      ranOutOn: paidThrough === null ? null : lapseDayAfterPaidThrough(paidThrough),
      paidThrough,
    };
  };

  it("F4 row 1 — paid 5 Jan 2025, before the year ended; died 20 Feb 2026, in the NEXT grace ⇒ covered, where the nightly job's test says lapsed", () => {
    const r = ask('2025-01-05', '2026-02-20');
    expect(r).toMatchObject({ covers: true, ranOutOn: '2026-04-12' });
    // The control: the test it must NOT be.
    expect(paymentOutranksLapse({ paidThrough: r.paidThrough, at: istMidnightAt('2026-02-20'), paidSinceGrace: false })).toBe(false);
  });

  it('F4 row 2 — paid 1 Feb 2025; died 1 Jul 2026, 17 months on ⇒ lapsed, the paid time ran out on 12 April 2026', () => {
    const r = ask('2025-02-01', '2026-07-01');
    expect(r).toMatchObject({ covers: false, ranOutOn: '2026-04-12' });
    expect(paymentOutranksLapse({ paidThrough: r.paidThrough, at: istMidnightAt('2026-07-01'), paidSinceGrace: true })).toBe(true);
  });

  it('the last covered day is the day of the lapse itself (`-656` item 1); the next is not', () => {
    expect(ask('2025-02-01', '2026-04-12').covers).toBe(true);
    expect(ask('2025-02-01', '2026-04-13').covers).toBe(false);
  });

  it('money ON the anniversary buys the year beginning that day, ⛔ the one just ending', () => {
    // Nothing paid for the first year: at the first instant of 10 Jan 2025 the payment would buy the year ending that day.
    expect(ask('2025-01-10', '2026-02-20', { earlier: [] }).covers).toBe(true);
    expect(ask('2025-01-09', '2026-02-20', { earlier: [] })).toMatchObject({ covers: false, ranOutOn: '2025-04-12' });
  });

  it('a 29 February anniversary falls on 28 February in a common year', () => {
    const anchor = new Date('2024-02-29T12:00:00+05:30');
    // P = 28 Feb 2026; + 91 days = 30 May; the day after = 31 May.
    const r = ask('2025-03-10', '2026-05-31', { anchor, earlier: ['2024-02-29'] });
    expect(r).toMatchObject({ covers: true, ranOutOn: '2026-05-31' });
    expect(ask('2025-03-10', '2026-06-01', { anchor, earlier: ['2024-02-29'] }).covers).toBe(false);
  });

  it('no membership year yet ⇒ only money that came after the latest grace began', () => {
    const none = { anchor: null, earlier: [] };
    const graceAt = new Date('2026-01-12T03:00:00+05:30');
    expect(ask('2026-01-12', '2026-06-01', { ...none, graceAt })).toMatchObject({ covers: true, ranOutOn: null }); // the day of the grace itself
    expect(ask('2026-01-11', '2026-06-01', { ...none, graceAt }).covers).toBe(false);
    expect(ask('2026-01-12', '2026-06-01', none).covers).toBe(false); // no grace on the record
  });
});

describe('classifyRenewalCandidate — the whole table (AC4, AC4a)', () => {
  const now = P;
  const base = { lockInStart: P, identityVerifiedAt: P };
  const YEARS: Record<string, MembershipYear> = {
    'no anchor': { ...base, anchor: null, paidThrough: null, everPaid: true },
    'never paid': { ...base, anchor: P, paidThrough: null, everPaid: false },
    'paid ahead': { ...base, anchor: P, paidThrough: plus(0, 1), everPaid: true },
    'past P': { ...base, anchor: P, paidThrough: P, everPaid: true }, // now = P exactly: past
  };
  type Row = [required: RenewalClassification, optional: RenewalClassification, unreadable: RenewalClassification];
  const TABLE: Record<string, Record<string, Row>> = {
    active: {
      'no anchor': ['no-anchor', 'no-anchor', 'no-anchor'],
      'never paid': ['due', 'never-paid', 'switch-unreadable'],
      'paid ahead': ['not-due', 'not-due', 'not-due'],
      'past P': ['due', 'due', 'due'],
    },
    'active-in-grace': {
      'no anchor': ['no-anchor', 'lift', 'switch-unreadable'],
      'never paid': ['due', 'lift', 'switch-unreadable'],
      'paid ahead': ['restore', 'restore', 'restore'],
      'past P': ['due', 'lift', 'due'],
    },
    'lapsed-unpaid': {
      'no anchor': ['no-anchor', 'lift', 'switch-unreadable'],
      'never paid': ['lapsed', 'lift', 'switch-unreadable'],
      'paid ahead': ['restore', 'restore', 'restore'],
      'past P': ['lapsed', 'lift', 'switch-unreadable'],
    },
  };
  const FEES: FeeSwitch[] = ['required', 'optional', 'unreadable'];
  for (const [state, years] of Object.entries(TABLE)) {
    for (const [year, row] of Object.entries(years)) {
      it(`${state} · ${year}`, () => {
        expect(FEES.map((fee) => classifyRenewalCandidate(state, YEARS[year]!, now, fee, false))).toEqual(row);
      });
    }
  }

  // ⭐ `-647` — paid since the grace began: restored whatever the year or the switch says.
  for (const state of ['active-in-grace', 'lapsed-unpaid']) {
    it(`${state} · paid since their grace began ⇒ restore on every year × switch row`, () => {
      for (const year of Object.values(YEARS)) {
        expect(FEES.map((fee) => classifyRenewalCandidate(state, year, now, fee, true))).toEqual(['restore', 'restore', 'restore']);
      }
    });
  }
});
