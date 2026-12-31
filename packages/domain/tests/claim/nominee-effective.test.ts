// The EFFECTIVE nominee declaration — pure unit tests (Story 6.20, Task 3/9; D5, D6, D17; AC4, AC5, AC6).
//
// `resolveEffectiveNomineeDeclaration` is the selection rule the live accessor applies to its one-query
// raw row, and `versionStandsAt` is the D6 cutoff the determination writer VALIDATES marks against.
// Both are pure, so the boundary, the per-rank rule, the tombstone, the re-rank and every fail-closed
// state are pinned here DB-free; the live specs prove the SQL feeds them the right rows.

import { describe, expect, it } from 'vitest';

import {
  resolveEffectiveNomineeDeclaration,
  versionStandsAt,
} from '../../src/claim/nominee-effective.js';

const CLAIM = '00000000-0000-4000-8000-0000000000c1';
const MEMBER = '00000000-0000-4000-8000-0000000000a1';
const DET = '00000000-0000-4000-8000-0000000000d1';
const V = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const T = new Date('2026-03-01T06:00:00.000Z');

type Input = Parameters<typeof resolveEffectiveNomineeDeclaration>[0];
type Standing = Omit<Input['standing'][number], 'rootVersionId'> & { rootVersionId?: string };

/** A version that corrects nothing is its own root; a leg names another root only when it is about one (Story 6.22c DL3). */
function resolve(over: Partial<Omit<Input, 'standing'>> & { standing?: readonly Standing[] } = {}) {
  const { standing, ...rest } = over;
  return resolveEffectiveNomineeDeclaration({
    claimCaseId: CLAIM,
    deceasedMemberId: MEMBER,
    determinationId: DET,
    projectionRanks: [1],
    versionedRanks: [1],
    findings: [],
    ...rest,
    standing: (standing ?? [{ rank: 1, versionId: V(1), versionNo: 1, kind: 'declared', effectiveAt: T }]).map((s) => ({
      ...s,
      rootVersionId: s.rootVersionId ?? s.versionId,
    })),
  });
}

/** A finding against the person whose chain starts at `root`, recorded while `beside` also stood. */
const finding = (findingId: string, root: string, beside: string | null, steps: Input['findings'][number]['steps'] = []) => ({
  findingId,
  rootVersionId: root,
  besideRootVersionId: beside,
  steps,
});

describe('versionStandsAt — the D6 cutoff (IST start of the certificate day)', () => {
  it('⭐ a change at 23:59:59.999 IST the day BEFORE the death STANDS', () => {
    // 2026-03-10 00:00 IST == 2026-03-09T18:30:00Z; one millisecond earlier is the day before.
    expect(versionStandsAt(new Date('2026-03-09T18:29:59.999Z'), '2026-03-10')).toBe(true);
  });

  it('⭐ a change at 00:00:00.000 IST ON the day of death is DISCARDED', () => {
    expect(versionStandsAt(new Date('2026-03-09T18:30:00.000Z'), '2026-03-10')).toBe(false);
  });

  it('a change the day AFTER is discarded; a change a month before stands', () => {
    expect(versionStandsAt(new Date('2026-03-11T06:00:00.000Z'), '2026-03-10')).toBe(false);
    expect(versionStandsAt(new Date('2026-02-10T06:00:00.000Z'), '2026-03-10')).toBe(true);
  });

  it('⚠ a UTC-midnight instant is NOT the cutoff: 2026-03-10T00:00Z is already 05:30 IST on the day', () => {
    expect(versionStandsAt(new Date('2026-03-10T00:00:00.000Z'), '2026-03-10')).toBe(false);
  });
});

describe('resolveEffectiveNomineeDeclaration — the fail-closed states (D1, D5, D15, D17)', () => {
  it('no live determination ⇒ `undetermined`, no entries', () => {
    const e = resolve({ determinationId: null });
    expect(e.status).toBe('undetermined');
    expect(e.entries).toEqual([]);
  });

  it('⭐ a projection rank with NO version ⇒ `unversioned` (⛔ no backfill) — even with a determination', () => {
    expect(resolve({ projectionRanks: [1, 2], versionedRanks: [1] }).status).toBe('unversioned');
  });

  it('nobody stands ⇒ `empty` (recordable, but can never approve)', () => {
    expect(resolve({ standing: [] }).status).toBe('empty');
  });

  it('a lone rank-2 survivor WITHOUT a disqualification ⇒ `incoherent`', () => {
    const e = resolve({
      standing: [{ rank: 2, versionId: V(2), versionNo: 1, kind: 'declared', effectiveAt: T }],
      projectionRanks: [2],
      versionedRanks: [2],
    });
    expect(e.status).toBe('incoherent');
  });

  it('every fail-closed state has its OWN token, distinct from the effective one', () => {
    const tokens = new Set([
      resolve({ determinationId: null }).token,
      resolve({ projectionRanks: [1, 2], versionedRanks: [1] }).token,
      resolve({ standing: [] }).token,
      resolve({
        standing: [{ rank: 2, versionId: V(2), versionNo: 1, kind: 'declared', effectiveAt: T }],
        projectionRanks: [2],
        versionedRanks: [2],
      }).token, // incoherent
      resolve().token,
    ]);
    expect(tokens.size).toBe(5);
  });

  it('⭐⭐ the `undetermined` token MOVES when a version is added — an old name check never revives (code review 2026-09-24)', () => {
    // Before any determination: rank 1 head is v1. A correction later supersedes a determination AND
    // appends v2 — the claim is `undetermined` again, but it must ⛔ not match the pre-determination token.
    const before = resolve({ determinationId: null, versionHeads: ['1:1'] });
    const afterCorrection = resolve({ determinationId: null, versionHeads: ['1:2'] });
    expect(before.status).toBe('undetermined');
    expect(afterCorrection.status).toBe('undetermined');
    expect(afterCorrection.token).not.toBe(before.token);
    // …and the heads are order-independent.
    expect(resolve({ determinationId: null, versionHeads: ['1:1', '2:3'] }).token).toBe(
      resolve({ determinationId: null, versionHeads: ['2:3', '1:1'] }).token,
    );
  });
});

describe('resolveEffectiveNomineeDeclaration — the selection rule and the splits (D5, D17(a))', () => {
  it('a sole standing nominee is rank 1 at 100%', () => {
    const e = resolve();
    expect(e.status).toBe('effective');
    expect(e.entries).toEqual([
      { rank: 1, declaredRank: 1, versionId: V(1), versionNo: 1, effectiveAt: T, splitPct: 100 },
    ]);
  });

  it('two standing nominees are 75 / 25', () => {
    const e = resolve({
      standing: [
        { rank: 1, versionId: V(1), versionNo: 1, kind: 'declared', effectiveAt: T },
        { rank: 2, versionId: V(2), versionNo: 1, kind: 'declared', effectiveAt: T },
      ],
      projectionRanks: [1, 2],
      versionedRanks: [1, 2],
    });
    expect(e.entries.map((x) => [x.rank, x.splitPct])).toEqual([
      [1, 75],
      [2, 25],
    ]);
  });

  it('⭐ T9 — a standing TOMBSTONE empties its rank: rank 2 reverts to VACATED, ⛔ not to its v1', () => {
    // The SQL picks the HIGHEST standing version per rank; for rank 2 on a 2 → 1 before the death that
    // is the tombstone, and the rank is empty. Rank 1 alone ⇒ 100% (the split is DERIVED).
    const e = resolve({
      standing: [
        { rank: 1, versionId: V(3), versionNo: 2, kind: 'declared', effectiveAt: T },
        { rank: 2, versionId: V(4), versionNo: 2, kind: 'vacated', effectiveAt: T },
      ],
      projectionRanks: [1],
      versionedRanks: [1, 2],
    });
    expect(e.status).toBe('effective');
    expect(e.entries.map((x) => [x.rank, x.versionId, x.splitPct])).toEqual([[1, V(3), 100]]);
  });
});

describe('resolveEffectiveNomineeDeclaration — the disqualified primary (D17(c), `-240` cl.4)', () => {
  const two = {
    standing: [
      { rank: 1, versionId: V(1), versionNo: 1, kind: 'declared', effectiveAt: T },
      { rank: 2, versionId: V(2), versionNo: 1, kind: 'declared', effectiveAt: T },
    ],
    projectionRanks: [1, 2],
    versionedRanks: [1, 2],
  };

  it('⭐ rank 1 disqualified ⇒ the survivor is RE-RANKED to rank 1 at 100% (⛔ never a lone {2})', () => {
    const e = resolve({ ...two, findings: [finding('f1', V(1), V(2))] });
    expect(e.status).toBe('effective');
    expect(e.entries).toEqual([
      { rank: 1, declaredRank: 2, versionId: V(2), versionNo: 1, effectiveAt: T, splitPct: 100 },
    ]);
  });

  it('rank 2 disqualified ⇒ rank 1 alone at 100% (a secondary named at 25% would otherwise be the rest)', () => {
    const e = resolve({ ...two, findings: [finding('f2', V(2), V(1))] });
    expect(e.entries.map((x) => [x.rank, x.versionId, x.splitPct])).toEqual([[1, V(1), 100]]);
  });

  it('both disqualified ⇒ `empty` (the succession path is the fraud register\'s, ⛔ not 6.20\'s)', () => {
    const e = resolve({ ...two, findings: [finding('a', V(1), V(2)), finding('b', V(2), null)] });
    expect([e.status, e.emptiedBy]).toEqual(['empty', 'disqualification']);
  });
});

describe('the token (AC5) — ⛔ never a name', () => {
  it('is deterministic', () => {
    expect(resolve().token).toBe(resolve().token);
  });

  it('⭐ moves on a NEW DETERMINATION (AC4 — "a new determination stales any earlier name check")', () => {
    expect(resolve({ determinationId: '00000000-0000-4000-8000-0000000000d2' }).token).not.toBe(resolve().token);
  });

  it('⭐ moves when a DIFFERENT version stands (a correction, a redetermination)', () => {
    const other = resolve({
      standing: [{ rank: 1, versionId: V(9), versionNo: 2, kind: 'declared', effectiveAt: T }],
    });
    expect(other.token).not.toBe(resolve().token);
  });

  it('moves on a disqualification finding', () => {
    const two = {
      standing: [
        { rank: 1, versionId: V(1), versionNo: 1, kind: 'declared', effectiveAt: T },
        { rank: 2, versionId: V(2), versionNo: 1, kind: 'declared', effectiveAt: T },
      ],
      projectionRanks: [1, 2],
      versionedRanks: [1, 2],
    };
    expect(resolve({ ...two, findings: [finding('f', V(2), V(1))] }).token).not.toBe(
      resolve(two).token,
    );
  });

  it('is 32 hex characters and carries no id verbatim', () => {
    const t = resolve().token;
    expect(t).toMatch(/^[0-9a-f]{32}$/);
    for (const id of [V(1), DET, CLAIM, MEMBER]) expect(t).not.toContain(id.slice(-12));
  });

  it('⭐ is ORDER-INDEPENDENT — the SQL pins no row order for `standing` or the findings', () => {
    const r1 = { rank: 1, versionId: V(1), versionNo: 1, kind: 'declared', effectiveAt: T };
    const r2 = { rank: 2, versionId: V(2), versionNo: 1, kind: 'declared', effectiveAt: T };
    const base = { projectionRanks: [1, 2], versionedRanks: [1, 2] };
    expect(resolve({ ...base, standing: [r2, r1] }).token).toBe(resolve({ ...base, standing: [r1, r2] }).token);
    expect(resolve({ ...base, standing: [r2, r1] }).entries.map((e) => e.rank)).toEqual([1, 2]);
    const x = { ...base, standing: [r1, r2] };
    const a = finding('a', V(2), V(1));
    const b = finding('b', V(2), V(1));
    expect(resolve({ ...x, findings: [b, a] }).token).toBe(resolve({ ...x, findings: [a, b] }).token);
  });

  it('⭐ a nominee ADDED or REMOVED moves it ({1} vs {1,2})', () => {
    const one = resolve();
    const two = resolve({
      standing: [
        { rank: 1, versionId: V(1), versionNo: 1, kind: 'declared', effectiveAt: T },
        { rank: 2, versionId: V(2), versionNo: 1, kind: 'declared', effectiveAt: T },
      ],
      projectionRanks: [1, 2],
      versionedRanks: [1, 2],
    });
    expect(two.token).not.toBe(one.token);
  });
});

describe('⭐ Story 6.22c — the finding follows the PERSON (DL3, N1; AC2)', () => {
  const at = (rank: number, v: number, root = v): Standing => ({ rank, versionId: V(v), versionNo: v, kind: 'declared', effectiveAt: T, rootVersionId: V(root) });
  const both = { projectionRanks: [1, 2], versionedRanks: [1, 2] };
  const A = 1; // the person found
  const B = 2; // the honest co-nominee
  const step = (kind: Input['findings'][number]['steps'][number]['step'], root: number, id = `s-${kind}-${root}`) => ({ stepId: id, step: kind, rootVersionId: V(root) });
  const F = (steps: Input['findings'][number]['steps'] = [], beside: string | null = V(B)) => finding('f', V(A), beside, steps);

  it('⭐ (i) the ordinary two-nominee case needs ⛔ further act: the co-nominee who stood beside them is ⛔ asked about (TR4, the fifth)', () => {
    const e = resolve({ ...both, standing: [at(1, A), at(2, B)], findings: [F()] });
    expect(e.status).toBe('effective');
    expect(e.entries.map((x) => [x.rank, x.versionId, x.splitPct])).toEqual([[1, V(B), 100]]);
    expect(e.standing.map((p) => [p.declaredRank, p.disqualifiedByFindingId, p.unansweredFindingIds])).toEqual([
      [1, 'f', []],
      [2, null, []],
    ]);
    expect([e.foundRootVersionIds, e.liveFindingIds]).toEqual([[V(A)], ['f']]);
  });

  it('(iii) a CORRECTED version of the person found is still the person found', () => {
    const e = resolve({ ...both, standing: [at(1, 9, A), at(2, B)], findings: [F()] });
    expect(e.entries.map((x) => x.versionId)).toEqual([V(B)]);
  });

  it('⭐⭐ (iv) an EARLIER nominee stands at the same rank after a redetermination ⇒ `person_unconfirmed`, ⛔ dropped and ⛔ paid', () => {
    const e = resolve({ ...both, standing: [at(1, 7), at(2, B)], findings: [F()] });
    expect(e.status).toBe('person_unconfirmed');
    expect(e.entries).toEqual([]);
    expect(e.standing.find((p) => p.declaredRank === 1)!.unansweredFindingIds).toEqual(['f']);
    expect(e.standing.find((p) => p.declaredRank === 2)!.unansweredFindingIds).toEqual([]);
  });

  it('(iv) answered DIFFERENT ⇒ they stand; answered SAME ⇒ disqualified, and the token moves each time', () => {
    const waiting = resolve({ ...both, standing: [at(1, 7), at(2, B)], findings: [F()] });
    const different = resolve({ ...both, standing: [at(1, 7), at(2, B)], findings: [F([step('version_different_person', 7)])] });
    const same = resolve({ ...both, standing: [at(1, 7), at(2, B)], findings: [F([step('version_same_person', 7)])] });
    expect(different.entries.map((x) => [x.rank, x.versionId, x.splitPct])).toEqual([
      [1, V(7), 75],
      [2, V(B), 25],
    ]);
    expect(same.entries.map((x) => [x.rank, x.versionId, x.splitPct])).toEqual([[1, V(B), 100]]);
    expect(new Set([waiting.token, different.token, same.token]).size).toBe(3);
  });

  it('(iv) a RANK SWAP: the person found stands at rank 2 under another root ⇒ asked about; the one beside them is ⛔', () => {
    // The member re-declared both, swapped: B's entry is now rank 1 with root 5, the found person's is rank 2 with root 6.
    const e = resolve({ ...both, standing: [at(1, 5), at(2, 6)], findings: [F()] });
    expect(e.status).toBe('person_unconfirmed');
    // ⚠ BOTH are new roots: the system ⛔ decides that rank 1 "is" the honest one (N1).
    expect(e.standing.map((p) => p.unansweredFindingIds)).toEqual([['f'], ['f']]);
    const answered = resolve({
      ...both,
      standing: [at(1, 5), at(2, 6)],
      findings: [F([step('version_different_person', 5), step('version_same_person', 6)])],
    });
    expect(answered.entries.map((x) => [x.rank, x.versionId, x.splitPct])).toEqual([[1, V(5), 100]]);
  });

  it('an answer is FOR ONE FINDING: a second finding asks again about the same entry', () => {
    const second = finding('f2', V(B), null);
    const e = resolve({
      ...both,
      standing: [at(1, 7)],
      projectionRanks: [1],
      findings: [F([step('version_different_person', 7)]), second],
    });
    expect(e.status).toBe('person_unconfirmed');
    expect(e.standing[0]!.unansweredFindingIds).toEqual(['f2']);
  });

  it('⭐ (v) `emptiedBy`: both found, a lone nominee found, and one discarded + the other found are the FINDING; all discarded is the determination', () => {
    const cause = (over: Parameters<typeof resolve>[0]) => {
      const e = resolve({ ...both, ...over });
      return [e.status, e.emptiedBy];
    };
    expect(cause({ standing: [at(1, A), at(2, B)], findings: [F(), finding('f2', V(B), null)] })).toEqual(['empty', 'disqualification']);
    expect(cause({ standing: [at(1, A)], findings: [F([], null)] })).toEqual(['empty', 'disqualification']);
    expect(cause({ standing: [] })).toEqual(['empty', 'determination']);
    // Rank 2 discarded, rank 1 found.
    expect(cause({ standing: [at(1, A)], findings: [F()] })).toEqual(['empty', 'disqualification']);
    // ⭐ A finding exists, but the determination alone removed everybody: ⛔ the succession route (TR3).
    expect(cause({ standing: [], findings: [F()] })).toEqual(['empty', 'determination']);
    expect(resolve().emptiedBy).toBeNull();
  });

  it('⭐ a SET-ASIDE finding is ignored: the person stands again with their share, and the PRE-FINDING token does ⛔ come back', () => {
    const before = resolve({ ...both, standing: [at(1, A), at(2, B)] });
    const after = resolve({ ...both, standing: [at(1, A), at(2, B)], findings: [F([step('review_set_aside', A)])] });
    expect(after.entries).toEqual(before.entries);
    expect([after.liveFindingIds, after.foundRootVersionIds]).toEqual([[], []]);
    expect(after.token).not.toBe(before.token);
  });

  it('a review sets aside the SAME-PERSON answer only for the person it added; at the finding\'s own person it ends the whole finding', () => {
    const extended = [step('version_same_person', 7)];
    const onlyAdded = resolve({ ...both, standing: [at(1, 7), at(2, B)], findings: [F([...extended, step('review_set_aside', 7)])] });
    expect(onlyAdded.status).toBe('effective');
    expect(onlyAdded.entries.map((x) => x.versionId)).toEqual([V(7), V(B)]);
    expect([onlyAdded.liveFindingIds, onlyAdded.foundRootVersionIds]).toEqual([['f'], [V(A)]]);
    const whole = resolve({ ...both, standing: [at(1, 7), at(2, B)], findings: [F([...extended, step('review_set_aside', A)])] });
    expect(whole.entries.map((x) => x.versionId)).toEqual([V(7), V(B)]);
    expect(whole.liveFindingIds).toEqual([]);
  });

  describe('⭐ Story 6.45 (DL5) — `clearedRootVersionIds`: settled by EVERY live finding, named by ⛔ one', () => {
    const cleared = (over: Parameters<typeof resolve>[0]) => resolve({ ...both, standing: [at(1, A), at(2, B)], ...over }).clearedRootVersionIds;

    it('whoever stood beside the person found; whoever was answered "a different person"; ⛔ the person found', () => {
      expect(cleared({ findings: [F()] })).toEqual([V(B)]);
      expect(cleared({ findings: [F([step('version_different_person', 7)])] })).toEqual([V(B), V(7)]);
      expect(cleared({ findings: [F([step('version_same_person', 7)])] })).toEqual([V(B)]);
    });

    it('added by "the same person" and then set aside on review ⇒ cleared', () => {
      expect(cleared({ findings: [F([step('version_same_person', 7), step('review_set_aside', 7)])] })).toEqual([V(B), V(7)]);
    });

    it('⭐ ⛔ a root only ONE of two live findings has settled; ⛔ one the other finding names', () => {
      const other = finding('f2', V(8), null);
      expect(cleared({ findings: [F([step('version_different_person', 7)]), other] })).toEqual([]);
      expect(cleared({ findings: [F([step('version_different_person', 7)]), finding('f2', V(8), V(7))] })).toEqual([V(7)]);
      // B stood beside A, and was found in their own right.
      expect(cleared({ findings: [F(), finding('f2', V(B), V(A))] })).toEqual([]);
    });

    it('⭐ by DEATH: the same on a claim whose determination discards that entry, and on one with ⛔ determination or ⛔ version', () => {
      const findings = [F([step('version_different_person', 7)])];
      expect(cleared({ standing: [at(1, 9)], findings })).toEqual([V(B), V(7)]);
      for (const over of [{ determinationId: null }, { versionedRanks: [1] }]) {
        const e = resolve({ ...both, standing: [], findings, ...over });
        expect([e.status, e.clearedRootVersionIds]).toEqual([over.determinationId === null ? 'undetermined' : 'unversioned', [V(B), V(7)]]);
      }
    });

    it('`[]` with ⛔ finding, and once the finding is set aside', () => {
      expect(cleared({})).toEqual([]);
      expect(cleared({ findings: [F([step('version_different_person', 7), step('review_set_aside', A)])] })).toEqual([]);
    });
  });

  describe('⭐ Story 6.45 (DL9) — a yes the claim was already approved on', () => {
    const S = '00000000-0000-4000-8000-0000000000e1';
    const alone = { standing: [at(1, A)], projectionRanks: [1], versionedRanks: [1] };
    const now = (steps: Input['findings'][number]['steps'], authorisation: Input['authorisation'], over: Parameters<typeof resolve>[0] = {}) => {
      const e = resolve({ ...alone, findings: [F(steps, null)], authorisation, ...over });
      return [e.status, e.successionClaimId, e.emptiedBy];
    };
    const givenOn = resolve({ ...alone, findings: [F([], null)] }).token;
    const later = [step('version_different_person', 7)];

    it('⭐ an answer since ⇒ an old token: `succession` still, where the claim was approved to pay THIS person; else `empty`, as before', () => {
      expect(now([], { successionClaimId: S, declarationToken: givenOn })).toEqual(['succession', S, 'disqualification']);
      expect(now(later, { successionClaimId: S, declarationToken: givenOn, paidToThem: true })).toEqual(['succession', S, 'disqualification']);
      expect(now(later, { successionClaimId: S, declarationToken: givenOn, paidToThem: false })).toEqual(['empty', null, 'disqualification']);
      expect(now(later, { successionClaimId: S, declarationToken: givenOn })).toEqual(['empty', null, 'disqualification']);
      expect(now(later, null)).toEqual(['empty', null, 'disqualification']);
    });

    it('⛔ with somebody standing, and ⛔ on a set the determination emptied: the branches before it are untouched', () => {
      const paid = { successionClaimId: S, declarationToken: givenOn, paidToThem: true };
      expect(now([], paid, { ...both, standing: [at(1, A), at(2, B)] })[0]).toBe('person_unconfirmed'); // `beside` is null: B is asked about
      expect(now([], paid, { standing: [] })).toEqual(['empty', null, 'determination']);
    });
  });

  it('⭐ a claim with ⛔ finding keeps the EXACT token it had before Story 6.22c (a name check on file stays current)', () => {
    // Computed at `a4e6ae200`, before this story touched the accessor.
    expect(resolve().token).toBe('583f5b20f95bd7f51ff2d08908d62997');
    expect(resolve({ determinationId: null, versionHeads: ['1:1'] }).token).toBe('d9006aba84b83e2be4837b56d28dffd8');
  });
});
