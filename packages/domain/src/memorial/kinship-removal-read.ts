// The helpline's kinship removal markers — the READS every reader of a memorial version uses (Story 11b.5b KR5 / KR7 / KR8 / KR9;
// migration 0236). A module of its own so `public-read.ts` and `takedown.ts` can import it without a cycle through the writer
// (`kinship-removal.ts` imports both). ⛔ Nothing here decrypts; a marker is a (submission, position) pair — ⛔ never a name.

import { and, asc, eq } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { PariwarId, PoolId } from '../ids/index.js';
import { memorialKinshipRemovals, type MemorialKinshipRemovalRow } from '../schema/memorial_kinship_removals.js';

/** Every removal marker of the pool, oldest first (tenant-scoped). */
export async function readMemorialKinshipRemovals(
  db: Db,
  { pariwarId, poolId }: { readonly pariwarId: PariwarId; readonly poolId: PoolId },
): Promise<MemorialKinshipRemovalRow[]> {
  return db
    .select()
    .from(memorialKinshipRemovals)
    .where(and(eq(memorialKinshipRemovals.pariwarId, pariwarId), eq(memorialKinshipRemovals.poolId, poolId)))
    .orderBy(asc(memorialKinshipRemovals.removedAt), asc(memorialKinshipRemovals.entryIndex));
}

/** The removed positions of ONE submission's list (ascending) — `[]` for a submission with ⛔ none. */
export function kinshipRemovedIndexesOf(removals: readonly MemorialKinshipRemovalRow[], submissionId: string): number[] {
  return removals
    .filter((r) => r.submissionId === submissionId)
    .map((r) => r.entryIndex)
    .sort((a, b) => a - b);
}
