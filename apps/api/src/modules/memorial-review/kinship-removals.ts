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
  /**
   * ⭐ R2-6 — `list === null` because the list could ⛔ NOT be read (a decrypt or parse failure), ⛔ not because the version never
   * carried one (every pre-11b.5a memorial has none). The two look alike in `list`; only THIS says which. Only a list that was
   * UNREADABLE makes the reviewer's removal notes incomplete — a version with no list has nothing to come back and nothing removed.
   */
  readonly listUnreadable: boolean;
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
  /**
   * ⭐ K-3 / K-4 (`kinshipRemovedOnRequest`, `sameAsRemoved`) could ⛔ NOT be computed in full: a marker's name lives only in ITS
   * version's list, and that older list was unreadable. Without this the reviewer sees `[]` — the same as "nobody was ever
   * removed" (code review P25; `-575` Q1 A / Q2 A: the reviewer is told, so the telling must not fail OPEN). The CARD reads this.
   */
  readonly kinshipRemovalsIncomplete: boolean;
  /**
   * ⭐ K-13 (`kinshipReturnsOnFallback`) could ⛔ NOT be computed in full: the version that would come back, or a newer version
   * holding a removal, had an unreadable list — a withdrawal might bring a removed name back with ⛔ a word of warning (round-3
   * review R3-6: ⛔ one flag for both made a sentence false for its cause). Only the withdraw TARGET carries it `true`; the
   * WITHDRAW FORM reads this.
   */
  readonly kinshipReturnsIncomplete: boolean;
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
    // P25 — a marker whose name cannot be read says NOTHING to this version's reader, ⛔ not "nobody was removed". Only a version
    // that draws a list at all (K-3 / K-4 live inside the list block) can be told something it cannot be shown.
    let removalsIncomplete = false;
    // R3-6 — the K-13 branch's own flag (the withdraw form reads it): ⛔ never the card's.
    let returnsIncomplete = false;
    for (const r of sorted) {
      const at = indexOf.get(r.submissionId);
      if (at === undefined || at >= i) continue;
      const e = removedEntry(versions, r);
      if (e === null) {
        // A marker can only have been written against a list the writer was given (it takes the list's length and refuses a
        // position outside it), so a marker whose own version now has no readable list means that list is UNREADABLE — ⛔ `none`.
        if (v.list !== null) removalsIncomplete = true;
        continue;
      }
      if (earlier.some((x) => same(x, e))) continue;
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
      // P25 — the returning version's visible set cannot be known when its list is unreadable, and a removal's name cannot be
      // known when ITS version's list is: either way the (empty) warning below is ⛔ "nothing would come back". ⭐ R2-6: the
      // returning version is flagged on `listUnreadable` ONLY — a version that never had a list shows nothing when it comes back,
      // and a note "we could not read it" on healthy data teaches reviewers to ignore the note when it is real.
      if (back.listUnreadable && sorted.some((r) => (indexOf.get(r.submissionId) ?? -1) > returning)) returnsIncomplete = true;
      const hidden = new Set([
        ...back.omittedIndexes,
        ...sorted.filter((r) => r.submissionId === back.submissionId).map((r) => r.entryIndex),
      ]);
      const visible = (back.list ?? []).filter((_, idx) => !hidden.has(idx));
      for (const r of sorted) {
        const at = indexOf.get(r.submissionId);
        if (at === undefined || at <= returning) continue;
        const e = removedEntry(versions, r);
        if (e === null) {
          // As above: a marker whose own version has no readable list (the writer's invariant) — the name is UNKNOWN.
          returnsIncomplete = true;
          continue;
        }
        if (!visible.some((x) => same(x, e)) || kinshipReturnsOnFallback.some((x) => same(x, e))) continue;
        kinshipReturnsOnFallback.push(e);
      }
    }
    return {
      kinshipRemovedOnRequest: earlier,
      kinshipRemovedHere,
      sameAsRemoved, kinshipReturnsOnFallback,
      kinshipRemovalsIncomplete: removalsIncomplete,
      kinshipReturnsIncomplete: returnsIncomplete,
    };
  });
}
