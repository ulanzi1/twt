// A named relative's own name removed from the memorial's family list through the helpline — the domain half (Story 11b.5b,
// Task 3; `#decision-2026-10-31-428` item 2 PQ2 B and item 3 PC1 A (Trustee-ratified), `-431` KL14, `-574` KR1–KR10 (author-commit),
// `-575` Q1 A / Q2 A / Q3 A (Trustee-ratified)).
//
// ⭐ A MARKER, ⛔ NEVER A SPLICE (11b.5a RD2, Trap 1): the family list is ONE write-once Tier-1 ciphertext on the submission; a removal
// is a row `(submission_id, entry_index)` in `memorial_kinship_removals`. ⛔ Nothing here re-encrypts, filters-and-stores or rewrites
// `kinship_ciphertext` — an entry's position is stable ONLY because the list is write-once.
// ⭐ THE VERSION SHOWN ONLY (`-428`: "The removal holds only for the version shown"; `-575` Q2 A): a marker is written on the shown
// submission alone — ⛔ no carried marker on an older version (a Trust withdraw-approval brings an older version back WITH the name;
// the reviewer is warned first — the review detail's `kinshipReturnsOnFallback`).
// ⭐ ONE ENTRY PER ACT (KR2): the chosen position only — two identical entries may be two people.
// ⭐ The writer takes `lockMemorialPool` FIRST, then re-reads the chain (the 11b.4 MA9 lock), in `recordMemorialTakedownRequest`'s
// refusal order. ⛔ Nothing here decrypts: the API decrypts the shown list BEFORE the transaction (⛔ no KMS call under the lock —
// `submission.ts` header) and passes its LENGTH in with the submission it decrypted; the lock re-check of `shownSubmissionId` binds
// the two.
// ⛔ No family data is written: ids, an index, a timestamp — and the operator's display NAME snapshot, kept as governance history
// (the 0187 convention: staff display snapshots, ⛔ not scrubbed; the append-only grants allow no UPDATE).

import type { Db } from '../db.js';
import type { PariwarId, PoolId, UserId } from '../ids/index.js';
import { memorialKinshipRemovals, type MemorialKinshipRemovalRow } from '../schema/memorial_kinship_removals.js';
import { kinshipRemovedIndexesOf, readMemorialKinshipRemovals } from './kinship-removal-read.js';
import { shownMemorialLink } from './public-read.js';
import { lockMemorialPool, readMemorialChain } from './submission.js';
import { isDeceasedErased } from './takedown.js';

export type RecordMemorialKinshipRemovalResult =
  | {
      readonly ok: true;
      readonly removal: MemorialKinshipRemovalRow;
      /** Markers written on other versions — always 0 (`-575` Q2 A: the shown version only). */
      readonly carried: 0;
    }
  | { readonly ok: false; readonly refusal: 'not_found' | 'shown_changed' | 'entry_not_shown' };

/**
 * ⭐ Remove ONE entry of the shown version's family list at that person's own request — UNDER THE POOL LOCK, in the caller's scope
 * transaction. Refused, in `recordMemorialTakedownRequest`'s order: ⛔ nothing shown (`not_found`); the deceased ERASED
 * (`not_found`); the version on the page is ⛔ not the one the operator was looking at (`shown_changed`); the position is ⛔ not visible now
 * — out of range of the list as decrypted (`entryCount`), left out by the review, or already removed (`entry_not_shown`).
 * `entryCount` is the length of `shownSubmissionId`'s list as the API decrypted it BEFORE this transaction (0 when it has ⛔ no list).
 */
export async function recordMemorialKinshipRemoval(
  db: Db,
  input: {
    readonly pariwarId: PariwarId;
    readonly poolId: PoolId;
    /** The version the operator was LOOKING AT — the drive view's `shown.submissionId`; its list is the one decrypted. */
    readonly shownSubmissionId: string;
    readonly entryCount: number;
    readonly index: number;
    readonly actorId: UserId;
    readonly actorDisplay: string;
  },
): Promise<RecordMemorialKinshipRemovalResult> {
  const { pariwarId, poolId } = input;
  await lockMemorialPool(db, poolId);
  const chain = await readMemorialChain(db, { pariwarId, poolId });
  const shown = shownMemorialLink(chain);
  if (shown === null) return { ok: false, refusal: 'not_found' };
  if (await isDeceasedErased(db, pariwarId, shown.submission.deceasedMemberId)) return { ok: false, refusal: 'not_found' };
  if (shown.submission.submissionId !== input.shownSubmissionId) return { ok: false, refusal: 'shown_changed' };
  const { index, entryCount } = input;
  // The count is the CALLER's (the API decrypted the list) — ⛔ trusted for nothing but a range: a non-integer or negative count (NaN
  // makes `index >= entryCount` false) is refused here, ⛔ never left to reach the `entry_index` CHECK as a raw `23514`.
  if (!Number.isInteger(entryCount) || entryCount < 0) return { ok: false, refusal: 'entry_not_shown' };
  if (!Number.isInteger(index) || index < 0 || !(index < entryCount)) return { ok: false, refusal: 'entry_not_shown' };
  if ((shown.decision?.kinshipOmissions ?? []).some((k) => k.index === index)) return { ok: false, refusal: 'entry_not_shown' };
  const removals = await readMemorialKinshipRemovals(db, { pariwarId, poolId });
  if (kinshipRemovedIndexesOf(removals, shown.submission.submissionId).includes(index)) {
    return { ok: false, refusal: 'entry_not_shown' };
  }
  const [removal] = await db
    .insert(memorialKinshipRemovals)
    .values({
      pariwarId,
      poolId,
      submissionId: shown.submission.submissionId,
      entryIndex: index,
      actorId: input.actorId,
      actorDisplay: input.actorDisplay,
    })
    .returning();
  return { ok: true, removal: removal!, carried: 0 };
}
