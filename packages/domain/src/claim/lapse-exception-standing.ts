// Could THIS trustee decide this lapse case (Story 6.39c DL10)? Moved here, unchanged, from `lapse-exception-persist.ts` by Story 6.43 (Task 2.2): who may read what
// a family sent asks it too, and `appeal-persist.ts` asks that — so the answer must live where neither closes an import cycle. Re-exported by
// `lapse-exception-persist.ts`: every caller keeps its import.

import type { Db } from '../db.js';
import type { PariwarId } from '../ids/index.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { getOriginalDeciderActorIds } from './appeal-eligibility.js';
import { isSameActorId } from './approver-own-visit.js';
import type { LapseCase } from './lapse-exception-read.js';

/** DL10 — a part in the refusal: anyone who decided the claim, recorded the live membership check, or filed the appeal. ACCOUNTS, ⛔ people. */
async function hadAPart(db: Db, pariwarId: PariwarId, lapseCase: LapseCase, actorId: string): Promise<boolean> {
  const deciders = await getOriginalDeciderActorIds(db, pariwarId, lapseCase.claimCaseId);
  const people = [...deciders.verifierIds, ...deciders.trusteeIds];
  if (lapseCase.liveCheck !== null) people.push(lapseCase.liveCheck.decidedByActorId);
  if (lapseCase.appeal !== null) people.push(lapseCase.appeal.initiatedByActor);
  // ⛔ `isOriginalDecider`: it is a raw `Set.has`, and an actor id's case can differ.
  return people.some((p) => isSameActorId(p, actorId));
}

export type LapseCaseViewerStanding = 'may_decide' | 'not_trustee' | 'had_a_part';

/**
 * Could this trustee decide this case (DL10)? The page asks BEFORE it offers a form, with the same two tests the writer refuses on — so no one is asked for a
 * step-up code for an act that was never theirs.
 */
export async function lapseCaseViewerStanding(db: Db, pariwarId: PariwarId, lapseCase: LapseCase, actorId: string): Promise<LapseCaseViewerStanding> {
  if (!(await holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel'))) return 'not_trustee';
  return (await hadAPart(db, pariwarId, lapseCase, actorId)) ? 'had_a_part' : 'may_decide';
}
