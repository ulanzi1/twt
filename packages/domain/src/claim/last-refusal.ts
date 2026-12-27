// The LAST refusal lets the dead member's account go — Story 6.16a (DL9; `2026-12-26-662`'s dated line, `2026-12-27-680`). Transport-free.
//
// A family has ONE appeal. A claim refused again after that appeal was used cannot be appealed, so nothing would ever end the `account-frozen` overlay:
// `claim.denied_no_appeal` is the event that does (`member/overlay.ts`). An existing rule, ⛔ a new one — it was missed by the final vote and by the R9 panel.
//
// ⛔ The District Admin needs no call: no event leads from `reversed` back to `verifier_review`, so they cannot refuse a claim after a won appeal (F15).
//
// ⛔ IMPORT DISCIPLINE: a LEAF — `projectClaimState`, the schema and types only. `correction-closure.ts` imports `state-trustee-decision-persist.ts`, so this
// in either of them would close a cycle.

import { and, eq } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import { claimAppeals } from '../schema/claim_appeals.js';
import type { ClaimIntakeChannel } from '../schema/claims.js';
import type { ClaimEventActor } from './events.js';
import { projectClaimState, type ProjectClaimStateResult } from './project.js';

export interface LastRefusalInput {
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  readonly deceasedMemberId: MemberId;
  readonly intakeChannels: readonly ClaimIntakeChannel[];
  readonly claimantActorId: string | null;
  readonly actorId: string;
  readonly actor: ClaimEventActor;
  readonly auditId?: string;
}

/**
 * Emit `claim.denied_no_appeal` when the claim's one appeal is already SPENT; a no-op on a claim that never had one (its family can still appeal). Any
 * `claim_appeals` row means spent: the caller has just moved the claim to `denied` by a NEW refusal, which no open appeal allows.
 * MUST run in the refusal's own transaction, under its claim lock, AFTER the refusal's event and its decision row.
 *
 * @returns the event written, or `null` when the family can still appeal. ⛔ Its version is NOT the refusal's: a caller keeps returning its own.
 */
export async function emitDeniedNoAppealIfAppealSpent(
  client: pg.PoolClient,
  input: LastRefusalInput,
  trigger: string,
): Promise<ProjectClaimStateResult | null> {
  const appeals = await bindScopedDb(client)
    .select({ id: claimAppeals.appealId })
    .from(claimAppeals)
    .where(and(eq(claimAppeals.pariwarId, input.pariwarId), eq(claimAppeals.claimCaseId, input.claimCaseId)))
    .limit(1);
  if (appeals.length === 0) return null;
  return projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: input.deceasedMemberId,
    intakeChannels: input.intakeChannels,
    claimantActorId: input.claimantActorId,
    eventType: 'claim.denied_no_appeal',
    payload: {
      from_state: 'denied',
      to_state: 'denied',
      trigger,
      actor: input.actor,
      deceased_member_id: input.deceasedMemberId,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });
}
