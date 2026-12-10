// Story 11b.5b (KR9) — what the reviewer is told about the helpline's kinship removals, per version (`reviewKinshipRemovalFields`,
// pure). `-428` PQ2 B: "the reviewer must be told"; `-575` Q1 A (told only) and Q2 A (warned before a fall-back). Matching is
// CODE-POINT equality on the raw strings (Trap 6): a Devanagari name in another normal form, or with a zero-width character, is ⛔ not matched.

import { describe, expect, it } from 'vitest';

import { reviewKinshipRemovalFields, type ReviewKinshipVersionInput } from '../../src/modules/memorial-review/kinship-removals.js';

const A = { relation: 'son' as const, name: 'परीक्षा-पुत्र एक' };
const B = { relation: 'son' as const, name: 'परीक्षा-पुत्र ‮दो' };
const W = { relation: 'wife' as const, name: 'परीक्षा-पत्नी' };
// W in NFD with a zero-width non-joiner appended looks the same and differs by code points — ⛔ not the same person to the matcher.
const W_NFD = { relation: 'wife' as const, name: W.name.normalize('NFD') + '‌' };

const v = (submissionId: string, list: ReviewKinshipVersionInput['list'], over: Partial<ReviewKinshipVersionInput> = {}): ReviewKinshipVersionInput => ({
  submissionId,
  list,
  omittedIndexes: [],
  standingApproval: false,
  ...over,
});
const at = (m: number) => new Date(Date.UTC(2026, 11, 10, 10, m));

describe('reviewKinshipRemovalFields (Story 11b.5b KR9)', () => {
  it('a later version naming the person again: one K-3 row from the older version; `sameAsRemoved` on the matching entry only; the carrying version marks its own position', () => {
    const f = reviewKinshipRemovalFields([v('v1', [A, W, B]), v('v2', [W, B, A])], [{ submissionId: 'v1', entryIndex: 2, removedAt: at(1) }], -1);
    expect(f[0]).toEqual({ kinshipRemovedOnRequest: [], kinshipRemovedHere: [2], sameAsRemoved: [false, false, false], kinshipReturnsOnFallback: [] });
    expect(f[1]!.kinshipRemovedOnRequest).toEqual([{ ...B, removedAt: at(1).toISOString(), fromSubmissionId: 'v1' }]);
    expect(f[1]!.sameAsRemoved).toEqual([false, true, false]);
    expect(f[1]!.kinshipRemovedHere).toEqual([]);
  });

  it('the same person removed on two older versions is ONE row, with the EARLIEST time', () => {
    const f = reviewKinshipRemovalFields(
      [v('v1', [B]), v('v2', [B]), v('v3', [B])],
      [
        { submissionId: 'v2', entryIndex: 0, removedAt: at(5) },
        { submissionId: 'v1', entryIndex: 0, removedAt: at(2) },
      ],
      -1,
    );
    expect(f[2]!.kinshipRemovedOnRequest).toEqual([{ ...B, removedAt: at(2).toISOString(), fromSubmissionId: 'v1' }]);
  });

  it('code-point equality only: another normal form, a zero-width character or another relation is ⛔ not "the same person"', () => {
    const f = reviewKinshipRemovalFields(
      [v('v1', [W]), v('v2', [W_NFD, { relation: 'son', name: W.name }, W])],
      [{ submissionId: 'v1', entryIndex: 0, removedAt: at(1) }],
      -1,
    );
    expect(f[1]!.sameAsRemoved).toEqual([false, false, true]);
  });

  it('a removal on a NEWER version is ⛔ not told to an older one; an unreadable list yields ⛔ no row and ⛔ no crash', () => {
    const f = reviewKinshipRemovalFields([v('v1', null), v('v2', [A])], [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }, { submissionId: 'v1', entryIndex: 0, removedAt: at(0) }], -1);
    expect(f[0]!.kinshipRemovedOnRequest).toEqual([]);
    expect(f[0]!.sameAsRemoved).toEqual([]);
    expect(f[1]!.kinshipRemovedOnRequest).toEqual([]);
    expect(f[1]!.kinshipRemovedHere).toEqual([0]);
  });

  describe('KR9 (c) — the withdraw-approval warning (`-575` Q2 A)', () => {
    const chain = [
      v('v1', [A, W, B], { standingApproval: true, omittedIndexes: [1] }),
      v('v2', [A, W, B], { standingApproval: true }),
    ];
    it('on the TARGET only: the names removed on a newer version that the returning version still lists VISIBLY', () => {
      const f = reviewKinshipRemovalFields(
        chain,
        [
          { submissionId: 'v1', entryIndex: 2, removedAt: at(1) }, // B off v1 already
          { submissionId: 'v2', entryIndex: 0, removedAt: at(2) }, // A — v1 still shows A
          { submissionId: 'v2', entryIndex: 1, removedAt: at(3) }, // W — v1's review left W out
          { submissionId: 'v2', entryIndex: 2, removedAt: at(4) }, // B — hidden on v1 by its own marker
        ],
        1,
      );
      expect(f[1]!.kinshipReturnsOnFallback).toEqual([A]);
      expect(f[0]!.kinshipReturnsOnFallback).toEqual([]);
    });
    it('⛔ no warning when no older STANDING approval would return (a withdrawn or declined v1)', () => {
      const f = reviewKinshipRemovalFields(
        [v('v1', [A], { standingApproval: false }), v('v2', [A], { standingApproval: true })],
        [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }],
        1,
      );
      expect(f[1]!.kinshipReturnsOnFallback).toEqual([]);
    });
    it('the returning version is the NEWEST older standing approval, ⛔ not the oldest', () => {
      const f = reviewKinshipRemovalFields(
        [v('v1', [A], { standingApproval: true }), v('v2', [W], { standingApproval: true }), v('v3', [A, W], { standingApproval: true })],
        [
          { submissionId: 'v3', entryIndex: 0, removedAt: at(1) },
          { submissionId: 'v3', entryIndex: 1, removedAt: at(2) },
        ],
        2,
      );
      expect(f[2]!.kinshipReturnsOnFallback).toEqual([W]);
    });
  });
});
