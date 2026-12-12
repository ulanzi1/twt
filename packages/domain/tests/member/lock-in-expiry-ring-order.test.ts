// Story 3.14, code review R1-P2 — the lock-in expiry tick's RING order. A budget-limited tick must not start from the lowest
// member id every hour (an unchanged prefix of members that never leave would starve the rest), so it starts AFTER the previous
// tick's `resumeAfter` and wraps round. Pure: the live leg is `tests/integration/member/lock-in-expiry.spec.ts` (R1-P2).

import { describe, expect, it } from 'vitest';

import { orderLockInCandidatesFrom } from '../../src/member/lock-in-expiry.js';

const ids = ['10000000-0000-4000-8000-000000000000', '50000000-0000-4000-8000-000000000000', 'a0000000-0000-4000-8000-000000000000'];
const c = ids.map((memberId) => ({ memberId }));
const order = (startAfter?: string) => orderLockInCandidatesFrom(c, startAfter).map((x) => x.memberId);

describe('orderLockInCandidatesFrom (R1-P2)', () => {
  it('no resume point ⇒ the scan order unchanged (a copy, ⛔ the same array)', () => {
    expect(order()).toEqual(ids);
    expect(orderLockInCandidatesFrom(c, undefined)).not.toBe(c);
  });

  it('starts at the first id ABOVE the resume point and wraps round', () => {
    expect(order(ids[0])).toEqual([ids[1], ids[2], ids[0]]);
    expect(order(ids[1])).toEqual([ids[2], ids[0], ids[1]]);
  });

  it('the LAST id, or one above every candidate ⇒ a full pass from the lowest', () => {
    expect(order(ids[2])).toEqual(ids);
    expect(order('ffffffff-ffff-4fff-bfff-ffffffffffff')).toEqual(ids);
  });

  it('a STALE resume point (that member has since left lock-in) starts at the next id above it', () => {
    expect(order('30000000-0000-4000-8000-000000000000')).toEqual([ids[1], ids[2], ids[0]]);
    expect(order('00000000-0000-4000-8000-000000000000')).toEqual(ids);
  });

  it('compares as Postgres orders uuid (bytes = lower-case hex): an upper-case resume point lands in the same place', () => {
    expect(order('5' + '0000000-0000-4000-8000-000000000000'.toUpperCase())).toEqual([ids[2], ids[0], ids[1]]);
    expect(order('A0000000-0000-4000-8000-000000000000')).toEqual(ids);
  });

  it('an empty scan stays empty', () => {
    expect(orderLockInCandidatesFrom([], ids[0])).toEqual([]);
  });
});
