// Shared cycle fixture — Story 7.12. Drives a cycle through the REAL spawn saga to `cycle.frozen`, so no pool or alert state is
// ever seeded by hand (the defect this story corrects hid behind seeded state). Works inside a rolled-back transaction and on an
// own-committing client alike: the caller owns BEGIN / COMMIT and the role.

import { randomUUID } from 'node:crypto';

import { and, asc, eq, inArray } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb } from '../../../src/db.js';
import {
  cycleFreezeCommitId as toCycleId,
  pariwarId as toPariwarId,
  type AlertId,
  type PoolId,
} from '../../../src/ids/index.js';
import { deriveAlertId } from '../../../src/alert/index.js';
import {
  createPoolAssignmentSeam,
  finalizeCycleIfComplete,
  planCycleSpawn,
  spawnChildPool,
} from '../../../src/pool/index.js';
import * as schema from '../../../src/schema/index.js';

export const COMMITTED_AT = new Date('2026-07-15T06:00:00Z');
export const CLOSE_AT = new Date(COMMITTED_AT.getTime() + 15 * 24 * 60 * 60 * 1000);
export const FIXED_AMOUNT = 500;

export interface SpawnedCycle {
  readonly cycleId: string;
  readonly alertId: AlertId;
  /** In `pool_index` order. */
  readonly poolIds: PoolId[];
  readonly claimIds: string[];
}

/** Seed the amount + the freeze commit (superuser rows), before the app role is entered. */
export async function seedCycleCommit(
  client: pg.PoolClient,
  pariwarId: string,
  poolCount: number,
  opts: { readonly committedAt?: Date; readonly seedAmount?: boolean } = {},
): Promise<{ cycleId: string; claimIds: string[] }> {
  const db = bindScopedDb(client);
  const cycleId = randomUUID();
  const claimIds = Array.from({ length: poolCount }, () => randomUUID());
  if (opts.seedAmount ?? true) {
    await db.insert(schema.poolFixedAmountSchedule).values({
      pariwarId: toPariwarId(pariwarId),
      version: 1,
      fixedAmount: FIXED_AMOUNT,
      effectiveFrom: new Date('2026-01-01T00:00:00Z'),
      effectiveUntil: null,
      changeType: 'standard',
      createdByActor: 'system:test-seed',
    });
  }
  await db.insert(schema.cycleFreezeCommits).values({
    commitId: toCycleId(cycleId),
    pariwarId: toPariwarId(pariwarId),
    actorId: 'trustee-actor-1',
    actorDisplay: 'Trustee One',
    committedClaimIds: claimIds,
    committedAt: opts.committedAt ?? COMMITTED_AT,
  });
  return { cycleId, claimIds };
}

/** The real spawn saga: plan → every child → `cycle.frozen`. Runs in the caller's scoped transaction. */
export async function spawnToFrozen(
  client: pg.PoolClient,
  pariwarId: string,
  { cycleId, claimIds }: { readonly cycleId: string; readonly claimIds: readonly string[] },
  roster: readonly string[] = [randomUUID()],
): Promise<SpawnedCycle> {
  const db = bindScopedDb(client);
  const plan = await planCycleSpawn(db, {
    pariwarId: toPariwarId(pariwarId),
    cycleId: toCycleId(cycleId),
    frozenClaims: claimIds.map((claimCaseId) => ({ claimCaseId })),
  });
  for (const child of plan.children) {
    await spawnChildPool(client, child, createPoolAssignmentSeam(), [...roster], true);
  }
  const fin = await finalizeCycleIfComplete(client, {
    pariwarId: toPariwarId(pariwarId),
    cycleId: toCycleId(cycleId),
    poolCount: claimIds.length,
  });
  if (!fin.frozen) throw new Error('[cycle-fixture] the spawn saga did not reach cycle.frozen');
  const rows = await db
    .select({ poolId: schema.pools.poolId })
    .from(schema.pools)
    .where(and(eq(schema.pools.pariwarId, toPariwarId(pariwarId)), eq(schema.pools.cycleId, toCycleId(cycleId))))
    .orderBy(asc(schema.pools.poolIndex));
  return { cycleId, alertId: deriveAlertId(cycleId), poolIds: rows.map((r) => r.poolId), claimIds: [...claimIds] };
}

/** `pool_id → current_state`, for the cycle's pools. */
export async function poolStates(client: pg.PoolClient, cycle: SpawnedCycle): Promise<string[]> {
  const rows = await bindScopedDb(client)
    .select({ state: schema.pools.currentState })
    .from(schema.pools)
    .where(inArray(schema.pools.poolId, [...cycle.poolIds]))
    .orderBy(asc(schema.pools.poolIndex));
  return rows.map((r) => r.state);
}

/** Every event on one stream, in version order. */
export async function streamEvents(client: pg.PoolClient, streamId: string) {
  return bindScopedDb(client)
    .select({
      type: schema.eventsLog.eventType,
      payload: schema.eventsLog.payload,
      actorId: schema.eventsLog.actorId,
      occurredAt: schema.eventsLog.occurredAt,
    })
    .from(schema.eventsLog)
    .where(eq(schema.eventsLog.streamId, streamId))
    .orderBy(asc(schema.eventsLog.eventVersion));
}
