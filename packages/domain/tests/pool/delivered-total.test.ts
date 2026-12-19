// The ONE delivered-amount helper — Story 11b.7 (Task 2; AC5, DL3).
//
// ⚠ No database. `public-read.ts` and `sahyog-totals.ts` both call this helper; their live-DB suites
// prove the wiring (`tests/integration/pool/sahyog-drive-public-read.spec.ts`,
// `tests/integration/pool/sahyog-totals.spec.ts`).

import { describe, expect, it } from 'vitest';

import { pool } from '../../src/index.js';

describe('poolDeliveredTotalInr — max(0, confirmedCount × fixedAmount)', () => {
  it('a pool with no confirmations delivered 0', () => {
    expect(pool.poolDeliveredTotalInr(0, 500)).toBe(0);
  });

  it('a positive fixed amount multiplies through', () => {
    expect(pool.poolDeliveredTotalInr(3, 500)).toBe(1500);
    expect(pool.poolDeliveredTotalInr(1, 1)).toBe(1);
  });

  it('a zero fixed amount delivers 0', () => {
    expect(pool.poolDeliveredTotalInr(7, 0)).toBe(0);
  });

  it('a NEGATIVE fixed amount is clamped to 0, never negative (the 2026-09-08 review finding)', () => {
    expect(pool.poolDeliveredTotalInr(4, -250)).toBe(0);
    // `Math.max(0, -0)` is +0 in JS only by argument order; pin that the result is not `-0`.
    expect(Object.is(pool.poolDeliveredTotalInr(0, -250), -0)).toBe(false);
  });
});
