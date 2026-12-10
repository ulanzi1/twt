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
  listUnreadable: false,
  omittedIndexes: [],
  standingApproval: false,
  ...over,
});
// R2-6 — `list: null` means TWO things, and the fixtures say which: a version that never carried a list (every pre-11b.5a memorial),
// and one whose list could ⛔ not be read. The removal notes are incomplete only for the second.
const none = (submissionId: string, over: Partial<ReviewKinshipVersionInput> = {}): ReviewKinshipVersionInput => v(submissionId, null, over);
const unreadable = (submissionId: string, over: Partial<ReviewKinshipVersionInput> = {}): ReviewKinshipVersionInput =>
  v(submissionId, null, { ...over, listUnreadable: true });
const at = (m: number) => new Date(Date.UTC(2026, 11, 10, 10, m));

describe('reviewKinshipRemovalFields (Story 11b.5b KR9)', () => {
  it('a later version naming the person again: one K-3 row from the older version; `sameAsRemoved` on the matching entry only; the carrying version marks its own position', () => {
    const f = reviewKinshipRemovalFields([v('v1', [A, W, B]), v('v2', [W, B, A])], [{ submissionId: 'v1', entryIndex: 2, removedAt: at(1) }], -1);
    expect(f[0]).toEqual({
      kinshipRemovedOnRequest: [],
      kinshipRemovedHere: [2],
      sameAsRemoved: [false, false, false],
      kinshipReturnsOnFallback: [],
      kinshipRemovalsIncomplete: false,
      kinshipReturnsIncomplete: false,
    });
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
    const f = reviewKinshipRemovalFields([unreadable('v1'), v('v2', [A])], [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }, { submissionId: 'v1', entryIndex: 0, removedAt: at(0) }], -1);
    expect(f[0]!.kinshipRemovedOnRequest).toEqual([]);
    expect(f[0]!.sameAsRemoved).toEqual([]);
    expect(f[1]!.kinshipRemovedOnRequest).toEqual([]);
    expect(f[1]!.kinshipRemovedHere).toEqual([0]);
  });

  describe('P25 / R2-6 — an unreadable list says "unknown", ⛔ never "nobody was removed" — and a version with NO list is ⛔ unreadable', () => {
    it('a marker on an UNREADABLE older version: the newer version that draws a list is flagged (its notes may miss a name)', () => {
      const f = reviewKinshipRemovalFields([unreadable('v1'), v('v2', [A])], [{ submissionId: 'v1', entryIndex: 0, removedAt: at(1) }], -1);
      expect(f[1]!.kinshipRemovedOnRequest).toEqual([]);
      expect(f[1]!.kinshipRemovalsIncomplete).toBe(true);
      // The unreadable version's own card draws no list block, so K-3 / K-4 do not apply to it — ⛔ not flagged by its own marker.
      expect(f[0]!.kinshipRemovalsIncomplete).toBe(false);
    });
    it('a newer version with ⛔ a list of its own is not flagged by an older unreadable marker (nothing to tell it)', () => {
      const f = reviewKinshipRemovalFields([unreadable('v1'), none('v2')], [{ submissionId: 'v1', entryIndex: 0, removedAt: at(1) }], -1);
      expect(f[1]!.kinshipRemovalsIncomplete).toBe(false);
    });
    it('every list readable ⇒ ⛔ flagged: a clean read looks clean', () => {
      const f = reviewKinshipRemovalFields([v('v1', [A, B]), v('v2', [B])], [{ submissionId: 'v1', entryIndex: 1, removedAt: at(1) }], -1);
      expect(f.map((x) => x.kinshipRemovalsIncomplete)).toEqual([false, false]);
    });
    it('K-13: the RETURNING version UNREADABLE while a newer version holds a removal ⇒ the TARGET is flagged', () => {
      const chain = [unreadable('v1', { standingApproval: true }), v('v2', [A, W], { standingApproval: true })];
      const f = reviewKinshipRemovalFields(chain, [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }], 1);
      expect(f[1]!.kinshipReturnsOnFallback).toEqual([]);
      expect(f[1]!.kinshipReturnsIncomplete).toBe(true);
      // R3-6 — the K-13 cause is ⛔ the card's: the target's K-3 / K-4 notes are complete (a removal on ITS OWN version is not "earlier").
      expect(f[1]!.kinshipRemovalsIncomplete).toBe(false);
    });
    it('⭐ R2-6 K-13: the returning version has NO list at all (a pre-11b.5a memorial) while a newer version holds a removal ⇒ ⛔ NOT flagged — nothing can come back, nothing was unreadable', () => {
      const chain = [none('v1', { standingApproval: true }), v('v2', [A, W], { standingApproval: true })];
      const f = reviewKinshipRemovalFields(chain, [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }], 1);
      expect(f[1]!.kinshipReturnsOnFallback).toEqual([]);
      expect(f[1]!.kinshipReturnsIncomplete).toBe(false);
      expect(f[1]!.kinshipRemovalsIncomplete).toBe(false);
    });
    it('K-13: the returning version unreadable but ⛔ no removal on any newer version ⇒ nothing to miss, ⛔ not flagged', () => {
      const chain = [unreadable('v1', { standingApproval: true }), v('v2', [A, W], { standingApproval: true })];
      const f = reviewKinshipRemovalFields(chain, [], 1);
      expect(f[1]!.kinshipReturnsIncomplete).toBe(false);
      expect(f[1]!.kinshipRemovalsIncomplete).toBe(false);
    });
    it('K-13: a removal on the newer version whose OWN list is unreadable ⇒ the target is flagged', () => {
      const chain = [v('v1', [A, W], { standingApproval: true }), unreadable('v2', { standingApproval: true })];
      const f = reviewKinshipRemovalFields(chain, [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }], 1);
      expect(f[1]!.kinshipReturnsIncomplete).toBe(true);
    });
    it('⭐ R2-8 the flag is on the version the warning belongs to, ⛔ not the first or the last: a THREE-version chain, the target in the MIDDLE, its returning version unreadable', () => {
      // v1 (approved, unreadable) · v2 (approved — the withdraw target, a removal on it) · v3 (pending, readable).
      const chain = [unreadable('v1', { standingApproval: true }), v('v2', [A, W], { standingApproval: true }), v('v3', [A, W])];
      const f = reviewKinshipRemovalFields(chain, [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }], 1);
      expect(f.map((x) => x.kinshipReturnsIncomplete)).toEqual([false, true, false]);
      expect(f.map((x) => x.kinshipRemovalsIncomplete)).toEqual([false, false, false]);
    });
    it('⭐ R3-6 trigger A: v1 UNREADABLE with a marker but ⛔ not a standing approval, v2 the readable target ⇒ ONLY the card flag on v2 — ⛔ the form is not told a name could come back (nothing can: no older approval stands)', () => {
      const chain = [unreadable('v1'), v('v2', [A, W], { standingApproval: true })];
      const f = reviewKinshipRemovalFields(chain, [{ submissionId: 'v1', entryIndex: 0, removedAt: at(1) }], 1);
      expect(f[1]!.kinshipRemovalsIncomplete).toBe(true);
      expect(f[1]!.kinshipReturnsIncomplete).toBe(false);
    });
    it('⭐ R3-6 trigger B: v1 UNREADABLE and standing, v2 the readable target with its OWN marker ⇒ ONLY the returns flag on v2 — ⛔ its card is not told a name may be missing (its earlier-removal notes are complete)', () => {
      const chain = [unreadable('v1', { standingApproval: true }), v('v2', [A, W], { standingApproval: true })];
      const f = reviewKinshipRemovalFields(chain, [{ submissionId: 'v2', entryIndex: 1, removedAt: at(1) }], 1);
      expect(f[1]!.kinshipReturnsIncomplete).toBe(true);
      expect(f[1]!.kinshipRemovalsIncomplete).toBe(false);
    });
    it('⭐ R2-8 the earlier-removal flag lands on the version that DRAWS a list after the unreadable one, ⛔ not on the one before it or on a version without a list', () => {
      // v1 readable · v2 unreadable, carrying a marker · v3 readable (draws a list) · v4 NO list.
      const chain = [v('v1', [A]), unreadable('v2'), v('v3', [A]), none('v4')];
      const f = reviewKinshipRemovalFields(chain, [{ submissionId: 'v2', entryIndex: 0, removedAt: at(1) }], -1);
      expect(f.map((x) => x.kinshipRemovalsIncomplete)).toEqual([false, false, true, false]);
    });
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
