// Which line stands on top of a family's request page — Story 6.44 (Task 1; DL2 to DL5, DL10; `2026-12-16-596` items 2 and 5; `2026-12-31-770` Q3 A).
//
// ── The one definition: the FIRST line that applies ──────────────────────────────────────────────────────────────────────────────────────────
//   | the request                                                                                      | step                |
//   | `closed`; `denied` and closed for no response                                                    | `closed`            |
//   | `denied`, the three appeal stages                                                                | ⛔ (the appeal card) |
//   | `intake_pending`, `intake_converged`, `documents_pending`                                        | `received`          |
//   | `verification_in_progress`, `verifier_review`, `verifier_approved`, `state_trustee_freeze`, `reversed` | `being_checked` |
//   | any state below, the member found alive                                                          | ⛔                  |
//   | `state_trustee_approved`; `approved` with ⛔ pool, or a `spawned` one                             | `approved`          |
//   | `approved`, its pool `live`                                                                      | `collection_open`   |
//   | `approved`, its pool `closed`                                                                    | `collection_closed` |
//   | `approved` with a `settled` pool, or `settled`; at least one confirmed payment                   | `completed`         |
//   | the same, ⛔ payment confirmed                                                                    | ⛔                  |
//
// ⭐ The claim's state alone does ⛔ say which line is true: a claim stays `approved` from the monthly commit on, while its collection opens, closes and is
// checked. And a pool also settles when ⛔ payment was confirmed; *"The support has been paid"* is then untrue.
// ⛔ Why a request waits: a correction, a review by nine trustees, an open doubt and an ordinary wait give the same step (`-596` item 2).
// ⛔ Here: *Document needed*. The phone puts it together from the certificate notice it already has (DL6).
// ⛔ Locks, ⛔ writes, ⛔ decrypts. A read that fails THROWS: a "no" in its place could tell the family of a living member that its request is approved.

import { and, eq } from 'drizzle-orm';

import { poolHasLiveConfirmation } from '../contribution/read.js';
import type { Db } from '../db.js';
import type { ClaimId, PariwarId, PoolId } from '../ids/index.js';
import { NO_LATER_ALIVE_FINDING } from '../pool/public-read.js';
import { type ClaimLifecycleState, claims } from '../schema/claims.js';
import { type PoolLifecycleState, pools } from '../schema/pools.js';

/** ⚠ MIRRORED by the contract's `RequestStep` (`request-step-lockstep.test.ts`, apps/api). `collection_closed` is a seventh VALUE, ⛔ a sixth step: both collection lines are step 4. */
export const REQUEST_STEPS = ['received', 'being_checked', 'approved', 'collection_open', 'collection_closed', 'completed', 'closed'] as const;
export type RequestStep = (typeof REQUEST_STEPS)[number];

export interface RequestStepFacts {
  readonly claimState: ClaimLifecycleState;
  /** `null` — ⛔ pool for this claim. */
  readonly poolState: PoolLifecycleState | null;
  /** At least one payment of the collection is confirmed and was ⛔ walked back. */
  readonly hasConfirmedPayment: boolean;
  /** A finding, on ANY claim of the member, recorded since this one was filed. */
  readonly foundAlive: boolean;
  /** The claim was closed because the corrected bank details never came. */
  readonly closedNoResponse: boolean;
}

/** The table above. `null` — ⛔ line. Pure; a 17th claim state or a 5th pool state does ⛔ compile. */
export function requestStep(f: RequestStepFacts): RequestStep | null {
  switch (f.claimState) {
    case 'closed':
      return 'closed';
    case 'denied':
      return f.closedNoResponse ? 'closed' : null;
    case 'appeal_stage_1':
    case 'appeal_stage_2':
    case 'appeal_stage_3':
      return null;
    case 'intake_pending':
    case 'intake_converged':
    case 'documents_pending':
      return 'received';
    case 'verification_in_progress':
    case 'verifier_review':
    case 'verifier_approved':
    case 'state_trustee_freeze':
    case 'reversed':
      return 'being_checked';
    case 'state_trustee_approved':
      return f.foundAlive ? null : 'approved';
    case 'approved':
      return f.foundAlive ? null : collectionStep(f.poolState, f.hasConfirmedPayment);
    case 'settled':
      return f.foundAlive || !f.hasConfirmedPayment ? null : 'completed';
    default:
      return unreachable(f.claimState);
  }
}

function collectionStep(poolState: PoolLifecycleState | null, hasConfirmedPayment: boolean): RequestStep | null {
  switch (poolState) {
    case null:
    case 'spawned':
      return 'approved';
    case 'live':
      return 'collection_open';
    case 'closed':
      return 'collection_closed';
    case 'settled':
      return hasConfirmedPayment ? 'completed' : null;
    default:
      return unreachable(poolState);
  }
}

function unreachable(state: never): never {
  throw new Error(`request-step: a state without an answer: ${String(state)}`);
}

const POOL_ORDER: readonly PoolLifecycleState[] = ['live', 'closed', 'settled', 'spawned'];

/**
 * Which pool speaks for a claim. The database does ⛔ prevent two for one claim: an open collection wins, then one still being checked, then a finished one.
 * ⭐ One rule for the app and the helpline (`helpline-answer.ts`), so the two cannot name different collections.
 */
export function poolStateOfClaim(states: readonly PoolLifecycleState[]): PoolLifecycleState | null {
  return POOL_ORDER.find((state) => states.includes(state)) ?? null;
}

/** The step of ONE request, now. The pool and the alive check are read only for the states that ask for them. */
export async function readRequestStep(
  db: Db,
  pariwarId: PariwarId,
  claimRow: { readonly claimCaseId: ClaimId; readonly currentState: ClaimLifecycleState },
  closedNoResponse: boolean,
): Promise<RequestStep | null> {
  const { claimCaseId, currentState: claimState } = claimRow;
  const plain: RequestStepFacts = { claimState, poolState: null, hasConfirmedPayment: false, foundAlive: false, closedNoResponse };
  if (claimState !== 'state_trustee_approved' && claimState !== 'approved' && claimState !== 'settled') return requestStep(plain);

  // ⚠ `NO_LATER_ALIVE_FINDING` names the bare `"claims"`: ⛔ alias it here. ⛔ Row ⇒ nothing is known, so ⛔ line.
  const [alive] = await db
    .select({ none: NO_LATER_ALIVE_FINDING })
    .from(claims)
    .where(and(eq(claims.pariwarId, pariwarId), eq(claims.claimCaseId, claimCaseId)))
    .limit(1);
  if (alive?.none !== true) return requestStep({ ...plain, foundAlive: true });
  if (claimState === 'state_trustee_approved') return requestStep(plain);

  const rows = await db
    .select({ poolId: pools.poolId, state: pools.currentState })
    .from(pools)
    .where(and(eq(pools.pariwarId, pariwarId), eq(pools.claimCaseId, claimCaseId)));
  const poolState = poolStateOfClaim(rows.map((r) => r.state));
  const settled: PoolId[] = rows.filter((r) => r.state === 'settled').map((r) => r.poolId);
  // Asked only where the answer decides: a claim that is itself `settled`, or whose winning pool is.
  const asks = claimState === 'settled' || poolState === 'settled';
  const hasConfirmedPayment = asks && (await poolHasLiveConfirmation(db, { pariwarId, poolIds: settled }));
  return requestStep({ ...plain, poolState, hasConfirmedPayment });
}
