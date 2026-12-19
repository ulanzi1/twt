// The per-Pariwar Sahyog totals wire shape — Story 11b.7 (Task 4; AC7).
//
// `.strict()` everywhere, camelCase, non-negative integers, and a discriminated `contributions`
// union whose `unavailable` arm carries ⛔ no figure (unknown is never sent as `0`).

import { describe, expect, it } from 'vitest';

import { PariwarSahyogTotalsResponse } from '../src/index.js';

const counted = {
  asOf: '2026-12-19T06:30:00.000Z',
  drives: 12,
  liveDrives: 2,
  contributions: { kind: 'counted', membersWithConfirmed: 389, confirmedAmountInr: 1_945_000 },
};

describe('PariwarSahyogTotalsResponse', () => {
  it('parses a counted body and an unavailable body', () => {
    expect(PariwarSahyogTotalsResponse.parse(counted)).toEqual(counted);
    const unavailable = { ...counted, contributions: { kind: 'unavailable' } };
    expect(PariwarSahyogTotalsResponse.parse(unavailable)).toEqual(unavailable);
  });

  it('the unavailable arm carries NO figure — a zero smuggled in is rejected', () => {
    const smuggled = {
      ...counted,
      contributions: { kind: 'unavailable', membersWithConfirmed: 0, confirmedAmountInr: 0 },
    };
    expect(PariwarSahyogTotalsResponse.safeParse(smuggled).success).toBe(false);
  });

  it('is strict at both levels', () => {
    expect(PariwarSahyogTotalsResponse.safeParse({ ...counted, target: 1 }).success).toBe(false);
    expect(
      PariwarSahyogTotalsResponse.safeParse({
        ...counted,
        contributions: { ...counted.contributions, percentage: 10 },
      }).success,
    ).toBe(false);
  });

  it('rejects a negative or fractional figure, and a non-ISO asOf', () => {
    expect(PariwarSahyogTotalsResponse.safeParse({ ...counted, drives: -1 }).success).toBe(false);
    expect(PariwarSahyogTotalsResponse.safeParse({ ...counted, liveDrives: 1.5 }).success).toBe(false);
    expect(
      PariwarSahyogTotalsResponse.safeParse({
        ...counted,
        contributions: { kind: 'counted', membersWithConfirmed: 1, confirmedAmountInr: -500 },
      }).success,
    ).toBe(false);
    expect(PariwarSahyogTotalsResponse.safeParse({ ...counted, asOf: '19 Dec 2026' }).success).toBe(
      false,
    );
  });
});
