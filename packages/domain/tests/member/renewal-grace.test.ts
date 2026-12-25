// Story 3.17a (Tasks 1.3, 2.2; AC1, AC2, AC4, AC4a) — when a grace ends, and what the tick does with every state × year × switch row.
// Pure, DB-free. AC1's table row by row with both edges of the on-time band; AC2 (an old event; paid while in grace; neither value);
// the classifier's FULL table (3 states × 4 years × 3 switch answers — no row without an answer).

import { describe, expect, it } from 'vitest';

import { GraceEnteredPayloadSchema } from '../../src/member/events.js';
import { addUtcDays, type MembershipYear } from '../../src/member/membership-year.js';
import { effectiveGraceEnd, graceEndFor, graceEndsAtOf } from '../../src/member/renewal-grace.js';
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
