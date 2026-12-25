// Vyawastha Shulk renewal-status derivation — pure, DB-free unit tests (Story 3.8, Task 1; AC4/AC5).
//
// `getVyawasthaShulkStatus` issues two targeted reads (getMemberStateAt + getMembershipYear — Story 3.19: P, the
// membership year's paid-through date, ⛔ a receipt's own `valid_through`; Story 3.17a: + the recorded grace end) and maps
// the result via the pure `deriveVyawasthaShulkStatus` seam — the same shape as `getMemberStateAt`
// delegating to `replayMemberState`. The DB composition is exercised end-to-end by the API integration
// test (renewal-status.spec.ts); HERE we replay the derivation with fixtures across every lifecycle
// position, asserting the boundary arithmetic (P + 91d), the state-is-authority grace flag,
// and AS-OF correctness (AC5 — a member who was in grace at T reads in_renewal_grace=true at T even
// after later lapsing).

import { describe, expect, it } from 'vitest';

import { deriveVyawasthaShulkStatus } from '../../src/member/renewal-read.js';

/** P (the membership year's paid-through date — Story 3.19): the renewal-due instant. Grace-end = P + 91 days. */
const paidThrough = new Date('2026-06-01T00:00:00.000Z');
/** paidThrough + 91 days (leap-safe calendar arithmetic) — the lapse boundary. */
const graceEnd = new Date('2026-08-31T00:00:00.000Z'); // Jun(30) + Jul(31) + Aug(30) past Jun 1 = +91d
/** A day offset from paidThrough, as a Date. */
const at = (days: number): Date => new Date(paidThrough.getTime() + days * 24 * 60 * 60 * 1000);

describe('deriveVyawasthaShulkStatus (Story 3.8 renewal status — AC4/AC5)', () => {
  it('active pre-grace (P in the future) → not in grace, daysUntilGraceEnds > 90', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'active', paidThrough, everPaid: true, recordedGraceEnd: null }, at(-10));
    expect(status.inRenewalGrace).toBe(false);
    expect(status.graceRemainingDays).toBeNull();
    expect(status.paidThrough).toEqual(paidThrough);
    expect(status.everPaid).toBe(true);
    // 10 days before P → 91 + 10 = 101 days until the grace-end boundary.
    expect(status.daysUntilGraceEnds).toBe(101);
  });

  it('active at Day 0 (P reached, not yet grace) → still active, countdown = 91', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'active', paidThrough, everPaid: true, recordedGraceEnd: null }, paidThrough);
    expect(status.inRenewalGrace).toBe(false);
    expect(status.daysUntilGraceEnds).toBe(91);
    expect(status.graceRemainingDays).toBeNull();
  });

  it('active-in-grace at +30 → in grace, graceRemainingDays counts down (61)', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'active-in-grace', paidThrough, everPaid: true, recordedGraceEnd: null }, at(30));
    expect(status.inRenewalGrace).toBe(true);
    expect(status.daysUntilGraceEnds).toBe(61);
    expect(status.graceRemainingDays).toBe(61);
  });

  it('active-in-grace at +60 → graceRemainingDays = 31', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'active-in-grace', paidThrough, everPaid: true, recordedGraceEnd: null }, at(60));
    expect(status.inRenewalGrace).toBe(true);
    expect(status.graceRemainingDays).toBe(31);
  });

  it('active-in-grace at +89 → graceRemainingDays = 2', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'active-in-grace', paidThrough, everPaid: true, recordedGraceEnd: null }, at(89));
    expect(status.graceRemainingDays).toBe(2);
  });

  it('lapsed-unpaid at +91 (boundary reached) → daysUntilGraceEnds clamped to 0, not in grace', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'lapsed-unpaid', paidThrough, everPaid: true, recordedGraceEnd: null }, at(91));
    expect(status.inRenewalGrace).toBe(false);
    expect(status.daysUntilGraceEnds).toBe(0);
    expect(status.graceRemainingDays).toBeNull();
  });

  it('lapsed-unpaid well past +91 → daysUntilGraceEnds stays clamped at 0 (never negative)', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'lapsed-unpaid', paidThrough, everPaid: true, recordedGraceEnd: null }, at(200));
    expect(status.daysUntilGraceEnds).toBe(0);
  });

  it('the grace-end boundary is P + 91 calendar days (leap-safe)', () => {
    // One ms before the boundary → ceil to 1 day remaining; at the boundary → 0.
    const justBefore = new Date(graceEnd.getTime() - 1);
    expect(
      deriveVyawasthaShulkStatus({ state: 'active-in-grace', paidThrough, everPaid: true, recordedGraceEnd: null }, justBefore)
        .graceRemainingDays,
    ).toBe(1);
    expect(
      deriveVyawasthaShulkStatus({ state: 'lapsed-unpaid', paidThrough, everPaid: true, recordedGraceEnd: null }, graceEnd)
        .daysUntilGraceEnds,
    ).toBe(0);
  });

  it('never paid (P null, everPaid false) → all figures null/false', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'pending-fee', paidThrough: null, everPaid: false, recordedGraceEnd: null }, at(0));
    expect(status).toEqual({
      paidThrough: null,
      everPaid: false,
      daysUntilGraceEnds: null,
      inRenewalGrace: false,
      graceRemainingDays: null,
    });
  });

  it('Story 3.19 DL5 — paid but no membership year yet (identity not confirmed): P null, everPaid TRUE', () => {
    const status = deriveVyawasthaShulkStatus({ state: 'lock-in', paidThrough: null, everPaid: true, recordedGraceEnd: null }, at(0));
    expect(status).toEqual({
      paidThrough: null,
      everPaid: true,
      daysUntilGraceEnds: null,
      inRenewalGrace: false,
      graceRemainingDays: null,
    });
  });

  it('Story 3.19 — the +91 d boundary is UTC: a P across the end of February in a leap year (29 Feb counted)', () => {
    const p = new Date('2028-02-01T20:00:00.000Z'); // + 91 d = 2 May 2028 (Feb has 29 days)
    const was = process.env['TZ'];
    try {
      process.env['TZ'] = 'America/New_York';
      // Story 3.17a (AC7) — `active-in-grace`: an `active` payer past the boundary now reads 91 (due), so it can no longer show the 0.
      const s1 = deriveVyawasthaShulkStatus({ state: 'active-in-grace', paidThrough: p, everPaid: true, recordedGraceEnd: null }, new Date('2028-05-02T19:59:59.999Z'));
      expect(s1.daysUntilGraceEnds).toBe(1);
      const s0 = deriveVyawasthaShulkStatus({ state: 'active-in-grace', paidThrough: p, everPaid: true, recordedGraceEnd: null }, new Date('2028-05-02T20:00:00.000Z'));
      expect(s0.daysUntilGraceEnds).toBe(0);
    } finally {
      if (was === undefined) delete process.env['TZ'];
      else process.env['TZ'] = was;
    }
  });

  it('AS-OF correctness (AC5): a member who was in grace at T reads in_renewal_grace=true at T', () => {
    // The caller passes the state AS REPLAYED at T (getMemberStateAt replays ≤ T). Even if the member
    // later lapsed, the as-of read at T (state='active-in-grace') is a truthful historical snapshot.
    const atDeath = at(45);
    const status = deriveVyawasthaShulkStatus(
      { state: 'active-in-grace', paidThrough, everPaid: true, recordedGraceEnd: null },
      atDeath,
    );
    expect(status.inRenewalGrace).toBe(true);
    expect(status.graceRemainingDays).toBe(46); // 91 - 45 = 46 days of grace remained at T
  });

  describe('Story 3.17a — AC7’s table (state × P × the recorded grace end)', () => {
    const recorded = at(150); // 59 days after P + 91
    const derive = (
      state: Parameters<typeof deriveVyawasthaShulkStatus>[0]['state'],
      p: Date | null,
      recordedGraceEnd: Date | null,
      when: Date,
    ) => {
      const r = deriveVyawasthaShulkStatus({ state, paidThrough: p, everPaid: p !== null, recordedGraceEnd }, when);
      return [r.daysUntilGraceEnds, r.inRenewalGrace, r.graceRemainingDays];
    };

    it('in grace: the LATER of the recorded end and P + 91 d', () => {
      expect(derive('active-in-grace', paidThrough, recorded, at(60))).toEqual([90, true, 90]);
      expect(derive('active-in-grace', paidThrough, at(80), at(60))).toEqual([31, true, 31]); // an old end never shortens P + 91
      expect(derive('active-in-grace', null, recorded, at(60))).toEqual([90, true, 90]); // never paid
    });

    it('in grace with no known end: in grace, ⛔ a count', () => {
      expect(derive('active-in-grace', null, null, at(60))).toEqual([null, true, null]);
    });

    it('lapsed: 0, never paid included — except paid but not yet restored (> 91, so no card asks them to pay again)', () => {
      expect(derive('lapsed-unpaid', null, recorded, at(160))).toEqual([0, false, null]);
      expect(derive('lapsed-unpaid', paidThrough, null, at(0))).toEqual([0, false, null]); // at = P exactly: not ahead
      expect(derive('lapsed-unpaid', paidThrough, null, at(-1))).toEqual([92, false, null]);
    });

    it('active past P + 91 d reads 91 (due, ⛔ lapsed), from the boundary on; one ms before it, 1', () => {
      expect(derive('active', paidThrough, null, new Date(graceEnd.getTime() - 1))).toEqual([1, false, null]);
      expect(derive('active', paidThrough, null, graceEnd)).toEqual([91, false, null]);
      expect(derive('active', paidThrough, null, at(400))).toEqual([91, false, null]);
    });

    it('active: a recorded end left from an EARLIER grace is not read', () => {
      expect(derive('active', paidThrough, recorded, at(10))).toEqual([81, false, null]);
      expect(derive('active', null, recorded, at(10))).toEqual([null, false, null]);
    });
  });
});
