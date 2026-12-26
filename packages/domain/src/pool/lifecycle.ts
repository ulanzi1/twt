// Moving a cycle's pools TOGETHER — Story 7.12 (AC1–AC3). The production producer of `pool.opened_for_contributions`, `pool.closed`
// and `pool.settled`: `alert/project.ts` opens and closes a cycle's pools in the alert's own transaction, `alert/settle.ts` settles
// the ones that are ready.
//
// ── Why every append retries, and re-reads first (AC3) ───────────────────────────────────────────
// A pool's stream has other writers: statement uploads and the matcher's `reconciliation.statement-read` land on it too. An upload
// that takes the version slot first makes our append a 23505, which ABORTS the transaction — so each attempt runs under a
// SAVEPOINT. ⛔ And each attempt RE-READS the pool's state before appending: `projectPoolState` does ⛔ not check the transition (the
// reducer treats an inapplicable event as identity), so a blind retry would append a second `pool.closed` that changes nothing and
// stays in the log for ever.
//
// ── Why exhaustion is its OWN error ──────────────────────────────────────────────────────────────
// `PoolStreamConcurrencyError` is thrown for the ALERT stream as well, and the close sweep counts it as "another worker already closed
// this" and raises ⛔ no alarm. A busy POOL stream must ⛔ never surface as that error.
//
// ⛔ Imports nothing from `alert/` (a runtime import cycle typecheck cannot see). The caller owns the transaction and the scope.

import { and, asc, eq, inArray } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type { CycleFreezeCommitId, PariwarId, PoolId } from '../ids/index.js';
import { pools } from '../schema/pools.js';
import {
  PoolLifecycleAppendRetryExhaustedError,
  PoolStreamConcurrencyError,
  isPoolStreamVersionConflict,
} from './errors.js';
import type { PoolEventType } from './events.js';
import { projectPoolState } from './project.js';
import { type PoolLifecycleState, poolStateMachine } from './state.js';

/** Bounded retry budget for one stream's `(stream_id, event_version)` race (the reconciliation writers' budget). */
export const MAX_LIFECYCLE_VERSION_RETRIES = 8;

function versionRetryBackoffMs(attempt: number): number {
  return Math.min(200, 10 * 2 ** attempt);
}

/**
 * Run `attempt` under a SAVEPOINT, again after each stream-version conflict, up to {@link MAX_LIFECYCLE_VERSION_RETRIES} times.
 * ⭐ `attempt` must re-read whatever state decides the append: it runs from the top each time. Any other error propagates at once.
 */
export async function withStreamVersionRetry<T>(
  client: pg.PoolClient,
  streamId: string,
  attempt: () => Promise<T>,
): Promise<T> {
  for (let i = 0; i < MAX_LIFECYCLE_VERSION_RETRIES; i += 1) {
    await client.query('SAVEPOINT lifecycle_append');
    try {
      const result = await attempt();
      await client.query('RELEASE SAVEPOINT lifecycle_append');
      return result;
    } catch (err) {
      // A failed rollback (a broken connection) must ⛔ replace the real cause.
      await client.query('ROLLBACK TO SAVEPOINT lifecycle_append').catch(() => {
        throw err;
      });
      if (!(err instanceof PoolStreamConcurrencyError) && !isPoolStreamVersionConflict(err)) throw err;
      await new Promise((resolve) => setTimeout(resolve, versionRetryBackoffMs(i)));
    }
  }
  throw new PoolLifecycleAppendRetryExhaustedError(streamId, MAX_LIFECYCLE_VERSION_RETRIES);
}

export interface AdvanceCyclePoolsInput {
  readonly pariwarId: PariwarId;
  readonly cycleId: CycleFreezeCommitId;
  /** The Day-15 instant, recorded on `pool.closed` (what "Closed on" shows). The close passes it; nothing else does. */
  readonly closeAt?: Date;
  /** Only pools in this state move. Any other pool of the cycle is left as it is — a cycle's pools need ⛔ not share a state. */
  readonly from: PoolLifecycleState;
  readonly eventType: Exclude<PoolEventType, 'pool.spawned'>;
  /** The audit `trigger` string on every event appended. */
  readonly trigger: string;
  /** Restrict the move to these pools (settling is per pool). Omitted ⇒ every pool of the cycle. */
  readonly only?: readonly PoolId[];
}

export interface AdvanceCyclePoolsResult {
  /** Every pool of the cycle, whatever its state and whatever `only` said. */
  readonly total: number;
  /** Pools THIS call moved. */
  readonly advanced: number;
  /** The cycle's pools by state AFTER the call. */
  readonly byState: Readonly<Record<PoolLifecycleState, number>>;
}

/**
 * Append `eventType` to every pool of the cycle that is in `from`, in `pool_index` order, through `projectPoolState`. Idempotent: a
 * pool that has already moved is skipped, on any path, retries included.
 *
 * ⚠ Filters `pariwar_id` ITSELF: the jobs pool bypasses RLS.
 *
 * @throws PoolLifecycleAppendRetryExhaustedError when one pool's stream stays busy for the whole retry budget.
 */
export async function advanceCyclePools(
  client: pg.PoolClient,
  input: AdvanceCyclePoolsInput,
): Promise<AdvanceCyclePoolsResult> {
  const to = poolStateMachine.step(input.from, { type: input.eventType, payload: null });
  if (to === input.from) {
    throw new Error(`[advanceCyclePools] '${input.eventType}' does not move a pool out of '${input.from}'`);
  }

  const db = bindScopedDb(client);
  const ofCycle = and(eq(pools.pariwarId, input.pariwarId), eq(pools.cycleId, input.cycleId));
  const rows = await db.select({ poolId: pools.poolId }).from(pools).where(ofCycle).orderBy(asc(pools.poolIndex));
  const only = input.only === undefined ? null : new Set<string>(input.only);

  let advanced = 0;
  for (const { poolId } of rows) {
    if (only !== null && !only.has(poolId)) continue;
    const moved = await withStreamVersionRetry(client, poolId, async () => {
      const [pool] = await db
        .select()
        .from(pools)
        .where(and(eq(pools.pariwarId, input.pariwarId), inArray(pools.poolId, [poolId])));
      if (pool === undefined || pool.currentState !== input.from) return false;
      await projectPoolState(client, {
        poolId: pool.poolId,
        pariwarId: pool.pariwarId,
        cycleId: pool.cycleId,
        claimCaseId: pool.claimCaseId,
        poolIndex: pool.poolIndex,
        poolCanonicalIdentifier: pool.poolCanonicalIdentifier,
        supportCategory: pool.supportCategory,
        benefitMechanism: pool.benefitMechanism,
        fixedAmount: pool.fixedAmount,
        eventType: input.eventType,
        payload: {
          from_state: input.from, to_state: to, trigger: input.trigger, actor: 'system',
          ...(input.closeAt === undefined ? {} : { close_at: input.closeAt.toISOString() }),
        },
        actorId: null,
      });
      return true;
    });
    if (moved) advanced += 1;
  }

  const byState: Record<PoolLifecycleState, number> = { spawned: 0, live: 0, closed: 0, settled: 0 };
  const after = await db.select({ state: pools.currentState }).from(pools).where(ofCycle);
  for (const { state } of after) byState[state] += 1;
  return { total: after.length, advanced, byState };
}
