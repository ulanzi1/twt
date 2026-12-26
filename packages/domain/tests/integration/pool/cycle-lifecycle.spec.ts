// Story 7.12 (AC1, AC2) — a cycle's pools open and close WITH its alert, in the alert's own transaction. Per-test rollback; the
// two-connection half (AC3) is `cycle-lifecycle-concurrency.spec.ts`.

import { eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { closeCycleAlert, openCycleAlert, projectAlertState, CLOSE_OF_CYCLE_TRIGGER } from '../../../src/alert/index.js';
import { cycleFreezeCommitId as toCycleId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope } from '../_helpers.js';
import { CLOSE_AT, poolStates, seedCycleCommit, spawnToFrozen, streamEvents, type SpawnedCycle } from './_cycle-fixture.js';

async function frozenCycle(poolCount: number): Promise<SpawnedCycle> {
  const { client } = getTx();
  const seeded = await seedCycleCommit(client, PARIWAR_A, poolCount);
  await enterAppScope(client, PARIWAR_A);
  return spawnToFrozen(client, PARIWAR_A, seeded);
}

/** Mint the alert to `live` WITHOUT moving the pools — the state old development data is in. */
async function mintAlertOnly(cycle: SpawnedCycle): Promise<void> {
  const { client } = getTx();
  const common = {
    alertId: cycle.alertId,
    cycleId: toCycleId(cycle.cycleId),
    pariwarId: PARIWAR_A,
    poolCount: cycle.poolIds.length,
    createdByActor: 'trustee-actor-1',
    actorId: null,
  } as const;
  await projectAlertState(client, {
    ...common,
    eventType: 'alert.frozen',
    payload: {
      from_state: 'draft', to_state: 'frozen', trigger: 'test', actor: 'system',
      cycle_id: cycle.cycleId, pariwar_id: PARIWAR_A, pool_count: cycle.poolIds.length, pool_ids: cycle.poolIds,
      attestation: { actor_id: 'trustee-actor-1', actor_display: 'Trustee One', committed_at: '2026-07-15T06:00:00.000Z' },
    },
  });
  await projectAlertState(client, {
    ...common,
    eventType: 'alert.published',
    payload: { from_state: 'frozen', to_state: 'published', trigger: 'test', actor: 'system', time_critical: false },
  });
  await projectAlertState(client, {
    ...common,
    eventType: 'alert.live',
    payload: { from_state: 'published', to_state: 'live', trigger: 'test', actor: 'system' },
  });
}

const typesOf = async (streamId: string): Promise<string[]> =>
  (await streamEvents(getTx().client, streamId)).map((e) => e.type);

describe.skipIf(!hasDatabase)('Story 7.12 — pools open and close with their alert', () => {
  setupLiveDb();

  it('AC1: opening the cycle opens EVERY pool, once, with the ruled payload and the alert’s own instant', async () => {
    const { client } = getTx();
    const cycle = await frozenCycle(3);
    expect(await poolStates(client, cycle)).toEqual(['spawned', 'spawned', 'spawned']);

    const opened = await openCycleAlert(client, { cycleId: cycle.cycleId });
    expect(opened).toMatchObject({ minted: true, state: 'live' });

    expect(await poolStates(client, cycle)).toEqual(['live', 'live', 'live']);
    const live = (await streamEvents(client, cycle.alertId)).find((e) => e.type === 'alert.live')!;
    for (const poolId of cycle.poolIds) {
      const events = await streamEvents(client, poolId);
      expect(events.map((e) => e.type)).toEqual(['pool.spawned', 'pool.opened_for_contributions']);
      expect(events[1]!.payload).toEqual({
        from_state: 'spawned', to_state: 'live', trigger: 'cycle.frozen:cycle_open', actor: 'system',
      });
      expect(events[1]!.actorId).toBeNull();
      expect(events[1]!.occurredAt).toEqual(live.occurredAt);
    }
  });

  it('AC1: a pool count that does not match the alert’s throws', async () => {
    const { client, tx } = getTx();
    const cycle = await frozenCycle(2);
    // The freeze payload says 2; one pool row is gone.
    await client.query('RESET ROLE');
    await client.query("SET LOCAL session_replication_role = 'replica'"); // the snapshot FK would refuse the delete
    await tx.delete(schema.pools).where(eq(schema.pools.poolId, cycle.poolIds[1]!));
    await client.query("SET LOCAL session_replication_role = 'origin'");
    await enterAppScope(client, PARIWAR_A);
    await expect(openCycleAlert(client, { cycleId: cycle.cycleId })).rejects.toThrow(/found 1 pool\(s\).*pool_count is 2/);
  });

  it('AC1: a redelivery under a LIVE alert opens only the pools still spawned, and a second redelivery adds nothing', async () => {
    const { client } = getTx();
    const cycle = await frozenCycle(2);
    await mintAlertOnly(cycle);
    expect(await poolStates(client, cycle)).toEqual(['spawned', 'spawned']);

    expect(await openCycleAlert(client, { cycleId: cycle.cycleId })).toMatchObject({ minted: false, state: 'live' });
    expect(await poolStates(client, cycle)).toEqual(['live', 'live']);
    await openCycleAlert(client, { cycleId: cycle.cycleId });
    for (const poolId of cycle.poolIds) {
      expect(await typesOf(poolId)).toEqual(['pool.spawned', 'pool.opened_for_contributions']);
    }
  });

  it('AC1 + AC2: a pool still spawned under a live alert is neither opened nor closed by the close, is counted, and stays put on a later redelivery', async () => {
    const { client } = getTx();
    const cycle = await frozenCycle(2);
    await mintAlertOnly(cycle);

    const closed = await closeCycleAlert(client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT });
    expect(closed).toMatchObject({ closed: true, state: 'closed', poolsClosed: 0, poolsStillSpawned: 2 });
    expect(await poolStates(client, cycle)).toEqual(['spawned', 'spawned']);

    expect(await openCycleAlert(client, { cycleId: cycle.cycleId })).toMatchObject({ minted: false, state: 'closed' });
    expect(await poolStates(client, cycle)).toEqual(['spawned', 'spawned']);
    expect(await typesOf(cycle.poolIds[0]!)).toEqual(['pool.spawned']);
  });

  it('AC2: closing the alert closes every live pool at the SAME instant; a repeat closes nothing', async () => {
    const { client } = getTx();
    const cycle = await frozenCycle(2);
    await openCycleAlert(client, { cycleId: cycle.cycleId });

    const closed = await closeCycleAlert(client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT });
    expect(closed).toMatchObject({ closed: true, state: 'closed', poolsClosed: 2, poolsStillSpawned: 0 });
    expect(await poolStates(client, cycle)).toEqual(['closed', 'closed']);
    const alertClosed = (await streamEvents(client, cycle.alertId)).find((e) => e.type === 'alert.closed')!;
    for (const poolId of cycle.poolIds) {
      const last = (await streamEvents(client, poolId)).at(-1)!;
      expect(last.type).toBe('pool.closed');
      expect(last.payload).toEqual({
        from_state: 'live', to_state: 'closed', trigger: CLOSE_OF_CYCLE_TRIGGER, actor: 'system', close_at: CLOSE_AT.toISOString(),
      });
      expect(last.occurredAt).toEqual(alertClosed.occurredAt);
    }

    expect(await closeCycleAlert(client, { cycleId: cycle.cycleId, closeAt: CLOSE_AT })).toMatchObject({
      closed: false, poolsClosed: 0, poolsStillSpawned: 0,
    });
    expect((await typesOf(cycle.poolIds[0]!)).filter((t) => t === 'pool.closed')).toHaveLength(1);
  });

  it('a pool of ANOTHER cycle is never moved', async () => {
    const { client } = getTx();
    const a = await seedCycleCommit(client, PARIWAR_A, 1);
    const b = await seedCycleCommit(client, PARIWAR_A, 1, { seedAmount: false });
    await enterAppScope(client, PARIWAR_A);
    const cycleA = await spawnToFrozen(client, PARIWAR_A, a);
    const cycleB = await spawnToFrozen(client, PARIWAR_A, b);
    await openCycleAlert(client, { cycleId: cycleA.cycleId });
    expect(await poolStates(client, cycleA)).toEqual(['live']);
    expect(await poolStates(client, cycleB)).toEqual(['spawned']);
  });
});
