// packages/domain/src/reconciliation/read.ts
//
// The DB-scoped reads the Story 9.3 upload transport needs — over data that ALREADY EXISTS (pools +
// events_log). NO write path here (the API handler appends events via @twt/events); NO new schema.
//
//   resolveStatementPoolByClaim — the STAFF upload path resolves the target pool from a `claim_case_id`
//   (the operator names which claim's statement they are transcribing). The member path uses
//   `resolveActiveNomineePool` instead (the Ravi-mode session-as-deceased identity). BOTH choose with
//   {@link chooseStatementPool}.
//
// ⭐ Story 7.12 (AC4; DL3) — a pool accepts statements while it is `live` AND while it is `closed`, until it is `settled`. A payment made
// on the last day only shows in a statement that arrives AFTER the close, and a late confirmation still counts (the Panel, 2026-08-05
// and 2026-08-07), so refusing that statement would record a member who paid in time as having missed the drive.
//
// Tenant-scoped (every query leads with `pariwar_id`, RLS-aware). DB-touching, so it lives in @twt/domain
// (NEVER imported by @twt/contracts — the bundle boundary, [[project_contracts_domain_bundle_boundary]]).

import { and, eq, inArray } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, PariwarId, PoolId } from '../ids/index.js';
import { claims } from '../schema/claims.js';
import { pools, type PoolLifecycleState, type PoolRow } from '../schema/pools.js';

/** The pool states in which a bank statement is accepted and matched (DL3). ⛔ `spawned` (never opened), ⛔ `settled` (finished). */
export const STATEMENT_POOL_STATES = ['live', 'closed'] as const satisfies readonly PoolLifecycleState[];

/**
 * Choose ONE pool among those that accept statements: a `live` pool before any `closed` one, then the most recent, then the lowest
 * `pool_index`. More than one is not expected in v1 (one death → one claim → one pool); the choice is deterministic so the transport is
 * stable. Returns `null` on an empty list.
 */
export function chooseStatementPool(candidates: readonly PoolRow[]): PoolRow | null {
  const rank = (p: PoolRow): number => (p.currentState === 'live' ? 0 : 1);
  return (
    [...candidates].sort(
      (a, b) =>
        rank(a) - rank(b) || b.createdAt.getTime() - a.createdAt.getTime() || a.poolIndex - b.poolIndex,
    )[0] ?? null
  );
}

/**
 * Resolve the pool a `claim_case_id`'s statement is filed against (the STAFF upload path), or `null`. Tenant-scoped join
 * pools→claims on `(pariwar_id, claim_case_id)`, over the pools in {@link STATEMENT_POOL_STATES}.
 */
export async function resolveStatementPoolByClaim(
  db: Db,
  { pariwarId, claimCaseId }: { readonly pariwarId: PariwarId; readonly claimCaseId: ClaimId },
): Promise<PoolRow | null> {
  const rows = await db
    .select({ pool: pools })
    .from(pools)
    .innerJoin(
      claims,
      and(eq(claims.pariwarId, pools.pariwarId), eq(claims.claimCaseId, pools.claimCaseId)),
    )
    .where(
      and(
        eq(pools.pariwarId, pariwarId),
        eq(pools.claimCaseId, claimCaseId),
        inArray(pools.currentState, [...STATEMENT_POOL_STATES]),
      ),
    );
  return chooseStatementPool(rows.map((r) => r.pool));
}

/** Whether the pool has settled (Story 7.12) — asked by the upload under the payment-decision lock. A pool not found answers `false`. */
export async function isStatementPoolSettled(
  db: Db,
  { pariwarId, poolId }: { readonly pariwarId: PariwarId; readonly poolId: PoolId },
): Promise<boolean> {
  const [pool] = await db
    .select({ state: pools.currentState })
    .from(pools)
    .where(and(eq(pools.pariwarId, pariwarId), eq(pools.poolId, poolId)));
  return pool?.state === 'settled';
}
