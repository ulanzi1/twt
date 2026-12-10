// Story 11b.5b (KR9) — what the Trust's reviewer is told about the helpline's kinship removals, per version of a chain. Pure.
// `-428` PQ2 B's accepted cost: "if the family later sends a new version naming them again, the reviewer must be told"; `-575` Q1 A
// (told ONLY — ⛔ no new control, ⛔ no fifth reason) and Q2 A (a withdraw-approval may bring an older version back WITH the name —
// the reviewer is warned first).
//
// ⭐ Matching is CODE-POINT EQUALITY on the raw relation + name (Trap 6) — ⛔ no `trim()`, ⛔ no `normalize()`, ⛔ no case-folding
// ([[feedback_never_mangle_member_names]]). A respelt name is ⛔ not matched: a recorded gap, ⛔ never fuzzy matching.

import type { MemorialKinshipEntry, MemorialKinshipRelation } from '@twt/contracts';

/** One version as the detail already read it: its id, its decrypted list (`null` ⇔ ⛔ none or unreadable), its review omissions. */
export interface ReviewKinshipVersionInput {
  readonly submissionId: string;
  readonly list: readonly MemorialKinshipEntry[] | null;
  readonly omittedIndexes: readonly number[];
  /** An `approved` / `approved_with_omissions` decision with ⛔ no withdrawal — a version the page can show. */
  readonly standingApproval: boolean;
}

/** One removal marker (positions only), oldest first. */
export interface ReviewKinshipRemovalInput {
  readonly submissionId: string;
  readonly entryIndex: number;
  readonly removedAt: Date;
}

export interface ReviewKinshipRemovalFields {
  readonly kinshipRemovedOnRequest: { relation: MemorialKinshipRelation; name: string; removedAt: string; fromSubmissionId: string }[];
  readonly kinshipRemovedHere: number[];
  /** Per entry of the version's own list (same order); `[]` when the list is `null`. */
  readonly sameAsRemoved: boolean[];
  readonly kinshipReturnsOnFallback: { relation: MemorialKinshipRelation; name: string }[];
}

const same = (a: { relation: string; name: string }, b: { relation: string; name: string }): boolean =>
  a.relation === b.relation && a.name === b.name;

/** The (relation, name) a marker removed, read from ITS version's list — `null` when that list is unreadable or the index is gone. */
function removedEntry(
  versions: readonly ReviewKinshipVersionInput[],
  r: ReviewKinshipRemovalInput,
): { relation: MemorialKinshipRelation; name: string } | null {
  const v = versions.find((x) => x.submissionId === r.submissionId);
  const e = v?.list?.[r.entryIndex];
  return e === undefined ? null : { relation: e.relation, name: e.name };
}

/**
 * The removal fields for EVERY version of the chain (oldest → newest, the same order as `versions`).
 * `withdrawTargetIndex` — the chain's withdraw-approval target (the latest standing approval), or -1.
 */
export function reviewKinshipRemovalFields(
  versions: readonly ReviewKinshipVersionInput[],
  removals: readonly ReviewKinshipRemovalInput[],
  withdrawTargetIndex: number,
): ReviewKinshipRemovalFields[] {
  const indexOf = new Map(versions.map((v, i) => [v.submissionId, i]));
  const sorted = [...removals].sort((a, b) => a.removedAt.getTime() - b.removedAt.getTime() || a.entryIndex - b.entryIndex);

  // KR9 (c) — the version that would come BACK if the target were withdrawn: the newest OLDER standing approval.
  let returning = -1;
  if (withdrawTargetIndex >= 0) {
    for (let i = withdrawTargetIndex - 1; i >= 0; i -= 1) {
      if (versions[i]!.standingApproval) {
        returning = i;
        break;
      }
    }
  }

  return versions.map((v, i) => {
    // (a) every removal on an OLDER version — one row per (relation, name), the earliest `removedAt`.
    const earlier: ReviewKinshipRemovalFields['kinshipRemovedOnRequest'] = [];
    for (const r of sorted) {
      const at = indexOf.get(r.submissionId);
      if (at === undefined || at >= i) continue;
      const e = removedEntry(versions, r);
      if (e === null || earlier.some((x) => same(x, e))) continue;
      earlier.push({ relation: e.relation, name: e.name, removedAt: r.removedAt.toISOString(), fromSubmissionId: r.submissionId });
    }
    const kinshipRemovedHere = sorted
      .filter((r) => r.submissionId === v.submissionId)
      .map((r) => r.entryIndex)
      .sort((a, b) => a - b);
    const sameAsRemoved = (v.list ?? []).map((e) => earlier.some((x) => same(x, e)));

    // (c) only on the withdraw target: names removed on a version NEWER than the returning one that it still lists VISIBLY.
    const kinshipReturnsOnFallback: ReviewKinshipRemovalFields['kinshipReturnsOnFallback'] = [];
    if (i === withdrawTargetIndex && returning >= 0) {
      const back = versions[returning]!;
      const hidden = new Set([
        ...back.omittedIndexes,
        ...sorted.filter((r) => r.submissionId === back.submissionId).map((r) => r.entryIndex),
      ]);
      const visible = (back.list ?? []).filter((_, idx) => !hidden.has(idx));
      for (const r of sorted) {
        const at = indexOf.get(r.submissionId);
        if (at === undefined || at <= returning) continue;
        const e = removedEntry(versions, r);
        if (e === null || !visible.some((x) => same(x, e)) || kinshipReturnsOnFallback.some((x) => same(x, e))) continue;
        kinshipReturnsOnFallback.push(e);
      }
    }
    return { kinshipRemovedOnRequest: earlier, kinshipRemovedHere, sameAsRemoved, kinshipReturnsOnFallback };
  });
}
