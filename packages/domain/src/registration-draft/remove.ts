// Story 13.9 — THE one way a draft is deleted (I10, I18). Refused, dismissed, stopped before its text went, replaced, submitted, erased or past
// day 30: every path ends here. A source fence (`tests/registration-draft/one-remover.test.ts`) refuses another `DELETE` or `.delete(` of it.
//
// The row goes for real: nothing of the person is kept, except a refusal's record (I19), which `commands.ts` writes first.
// ⚠ Part 2 (row 13-9a) marks the draft's photos HERE, in the same statement's transaction: the photo table has no foreign key, so nothing else
// would. It takes a drizzle `Db` because erasure (`member/anonymize.ts`) has no client; `bindScopedDb(client)` gives one everywhere else.

import { and, eq, inArray } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { PariwarId, RegistrationDraftId } from '../ids/index.js';
import { registrationDrafts } from '../schema/registration_drafts.js';

/** Delete these drafts of one Pariwar on the caller's transaction. Returns the ids that were there. */
export async function removeRegistrationDrafts(
  db: Db,
  pariwarId: PariwarId,
  draftIds: readonly RegistrationDraftId[],
): Promise<RegistrationDraftId[]> {
  if (draftIds.length === 0) return [];
  const gone = await db
    .delete(registrationDrafts)
    .where(and(eq(registrationDrafts.pariwarId, pariwarId), inArray(registrationDrafts.draftId, [...draftIds])))
    .returning({ draftId: registrationDrafts.draftId });
  return gone.map((r) => r.draftId);
}
