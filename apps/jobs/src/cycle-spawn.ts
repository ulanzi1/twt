// Pool spawn saga workers — Story 7.3 (Task 5; AC1/AC2/AC3).
//
// The pg-boss runtime half of the parent → N-child spawn saga (the domain half is
// @twt/domain pool/spawn.ts). Registered in boot.ts. Two Class-A queues:
//   · CYCLE_SPAWN_PARENT — one per cycle-freeze commit (enqueued by the apps/api post-commit
//     trigger). Plans the cycle (reserve names + allocate identifiers + derive N pool ids) and
//     fans out N child jobs. The plan's canonical-identifier allocation is the one NON-idempotent
//     step (it bumps a counter), so it is wrapped in the run-once keyed store: a parent retry
//     reuses the recorded child specs, never re-allocating (which would burn identifier sequences
//     and hand different children different ids). Children are ALWAYS (re-)enqueued from the
//     stable specs — re-enqueue is safe because children are idempotent + singleton-keyed.
//   · CYCLE_SPAWN_CHILD — one per pool, dispatched concurrently. Spawns the pool in its own tx,
//     then finalizes the cycle if it was the last to commit. On a spawn FAILURE it records a
//     retryable `cycle.spawn.aborted` breadcrumb and rethrows so pg-boss retries/DLQs.
//
// Register the CHILD queue BEFORE the PARENT so the child queue exists when the parent enqueues
// onto it (the OCR→SELECT ordering precedent).

import { ids, idempotency, pool as poolDomain, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { type Job, type JobEnvelope, type QueueClient, QUEUE_NAMES } from '@twt/queue';

import type { AssignableRosterResolver } from './assignable-roster.js';

/** How long the parent's run-once idempotency claim is held. MUST exceed the parent's runtime
 *  (a few DB round-trips), with generous headroom — a claim that expires mid-run could be
 *  reclaimed by a concurrent retry and re-allocate identifiers. 5 min is ample. */
export const DEFAULT_PARENT_IDEMPOTENCY_TTL_SECONDS = 300;

/** Default number of CYCLE_SPAWN_CHILD workers pg-boss spawns for this node (its
 *  `localConcurrency`) when `POOL_SPAWN_CHILD_CONCURRENCY` is unset. Each worker polls +
 *  processes one child job independently — this is what makes children ACTUALLY dispatched
 *  concurrently (a sequential per-batch loop with a single worker would serialize them,
 *  contradicting the "no inter-pool serialization" design commitment the <60s p95 envelope
 *  depends on). Named-env-var override, not an inline magic number (the
 *  PEER_MESH_WINDOW_SECONDS precedent). */
export const DEFAULT_CHILD_LOCAL_CONCURRENCY = 8;

/**
 * Story 7.5 retired the config-backed `fixedAmount` dep: `planCycleSpawn` now resolves the amount
 * INTERNALLY from the per-Pariwar effective-dated schedule at the cycle-freeze `committed_at`
 * (pool/fixed-amount.ts `getEffectiveFixedAmount`), so the worker no longer threads it. The snapshot
 * each pool carries is the policy-correct amount at the instant the cycle froze — atomic + replay-safe.
 */
export interface CycleSpawnDeps {
  /** The domain-table pool. withPariwarScope sets the tenant scope per job. */
  readonly pool: import('pg').Pool;
  /** The deterministic member-assignment seam. Story 7.4 fills it (createPoolAssignmentSeam, wired
   *  in boot.ts); the default is the no-op emptyAssignmentSeam. */
  readonly assignmentSeam?: poolDomain.PoolAssignmentSeam;
  /** The freeze-time assignable-roster resolver (AI-7-2, createAssignableRosterResolver, wired in
   *  boot.ts). Resolved per-child (D2), its member-id set threads into spawnChildPool as the real
   *  `memberSet`. Omitted → an empty roster (the pre-AI-7-2 behaviour; only tests omit it). */
  readonly resolveAssignableRoster?: AssignableRosterResolver;
  /** Parent run-once claim TTL (seconds). */
  readonly parentIdempotencyTtlSeconds?: number;
  /** CYCLE_SPAWN_CHILD worker count (pg-boss `localConcurrency`) — sourced from
   *  `POOL_SPAWN_CHILD_CONCURRENCY` in boot.ts. Defaults to {@link DEFAULT_CHILD_LOCAL_CONCURRENCY}. */
  readonly childConcurrency?: number;
  /**
   * Story 8.1 (Task 8; D4) — the PRIMARY cycle-open-alert enqueue seam. Called POST-COMMIT the
   * instant this child's finalize emits `cycle.frozen` (`fin.frozen === true`), carrying the cycle
   * coordinates + the originating envelope context. Best-effort: a failed enqueue NEVER fails the
   * child (the freeze is already committed) — the cycle-open recovery sweep heals a dropped job.
   * Omitted → no enqueue (the pre-8.1 behaviour; tests omit it). boot.ts wires the real
   * enqueueCycleOpenAlert (scheduler/cycle-open-alert.ts).
   */
  readonly enqueueCycleOpenAlert?: (input: {
    readonly cycleId: string;
    readonly pariwarId: string;
    readonly requestId: string;
    readonly actorId: string | null;
    readonly traceId: string;
  }) => Promise<void>;
  /** Failure alarm sink — a console stub by default. */
  readonly onAlarm?: (message: string) => void;
}

/** CYCLE_SPAWN_PARENT payload (wrapped in a JobEnvelope; pariwarId rides the envelope). NON-PII. */
export interface CycleSpawnParentPayload {
  /** The cycle boundary == cycle_freeze_commits.commit_id. */
  readonly cycleId: string;
  /** The committed claim set — ORDERED (index i → pool_index i). */
  readonly frozenClaims: readonly { readonly claimCaseId: string }[];
}

/** CYCLE_SPAWN_CHILD payload == the domain ChildSpawnSpec (JSON-serializable). */
export type CycleSpawnChildPayload = poolDomain.ChildSpawnSpec;

/** Result of one parent run (stored in the pg-boss job `output`). NON-PII. */
export interface CycleSpawnParentResult {
  readonly cycleId: string;
  readonly poolCount: number;
  /** `true` on the fresh-plan path, `false` on the idempotent replay path. */
  readonly planned: boolean;
}

/** Result of one child run. NON-PII. */
export interface CycleSpawnChildResult {
  readonly poolId: string;
  readonly spawned: boolean;
  readonly frozen: boolean;
}

interface StoredParentPlan {
  readonly children: poolDomain.ChildSpawnSpec[];
}

/**
 * The parent worker body. Drive it in isolation with a fake pool + a capturing enqueue callback.
 * Throws on an unrecoverable condition (missing pariwarId; the keyed-store result not yet recorded
 * by a concurrent claimant) so pg-boss retries/DLQs.
 */
export async function runCycleSpawnParent(
  deps: CycleSpawnDeps,
  boss: Pick<QueueClient, 'send'>,
  envelope: JobEnvelope<CycleSpawnParentPayload>,
): Promise<CycleSpawnParentResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const { pariwarId } = envelope;
  const p = envelope.payload;

  if (!pariwarId) {
    alarm(`[jobs] cycle-spawn-parent: missing pariwarId for cycle ${p.cycleId}`);
    throw new Error(`[jobs] cycle-spawn-parent: missing pariwarId for cycle ${p.cycleId}`);
  }

  const store = idempotency.createKeyedStore(deps.pool);
  const ttl = deps.parentIdempotencyTtlSeconds ?? DEFAULT_PARENT_IDEMPOTENCY_TTL_SECONDS;
  const key = `cycle.spawn.parent:${p.cycleId}`;
  const brandedPariwarId = ids.pariwarId(pariwarId);
  const brandedCycleId = ids.cycleFreezeCommitId(p.cycleId);

  let children: poolDomain.ChildSpawnSpec[];
  let planned: boolean;

  const outcome = await store.claim(key, ttl);
  if (outcome === 'acquired') {
    try {
      const result = await withPariwarScope(deps.pool, pariwarId, async (db) => {
        const planResult = await poolDomain.planCycleSpawn(db, {
          pariwarId: brandedPariwarId,
          cycleId: brandedCycleId,
          frozenClaims: p.frozenClaims,
        });
        // Durable "parent-job-started" audit marker (AC4) — same tx as the plan, so a planning
        // failure never leaves it behind without the plan it describes.
        await poolDomain.appendCycleSpawnStarted(db, {
          pariwarId: brandedPariwarId,
          cycleId: brandedCycleId,
          poolCount: planResult.children.length,
        });
        return planResult;
      });
      children = result.children;
      await store.recordResult(key, { children } satisfies StoredParentPlan);
      planned = true;
    } catch (err) {
      // Planning (or recording the plan) failed — release the claim immediately instead of
      // making every retry before now wait out the full TTL. If planCycleSpawn's counter-bump
      // had already committed before this failure (e.g. recordResult itself is what failed),
      // that canonical-identifier range is orphaned on the next attempt — an accepted gap
      // (identifiers only need to be unique, not contiguous, like an invoice/sequence number),
      // not a correctness bug.
      //
      // A PoolFixedAmountNotConfiguredError means the Pariwar had NO contribution amount in force at the
      // cycle's `committed_at`. Since Story 7.20 the approval itself refuses that (`commitCycleFreeze`, the
      // same instant), so this is a broken invariant, not a transient failure. pg-boss still retries it like any
      // other planning failure (this codebase has no retryable/non-retryable error split — every
      // worker relies on pg-boss's own retryLimit + DLQ), but the alarm is distinguished so an
      // operator scanning logs can tell "will keep failing on every retry" apart
      // from a transient planning error.
      const alarmMessage =
        err instanceof poolDomain.PoolFixedAmountNotConfiguredError
          ? `[jobs] cycle-spawn-parent: CONFIG GAP — no fixed_amount schedule for cycle ${p.cycleId} ` +
            `(PoolFixedAmountNotConfiguredError; the approval should have refused this; check the Pariwar's contribution amount at committed_at) — operator action required — ${String(err)}`
          : `[jobs] cycle-spawn-parent: planning failed for cycle ${p.cycleId} — ${String(err)}`;
      alarm(alarmMessage);
      await store.release(key).catch((releaseErr: unknown) => {
        alarm(
          `[jobs] cycle-spawn-parent: failed to release claim for cycle ${p.cycleId} — ${String(releaseErr)}`,
        );
      });
      throw err;
    }
  } else {
    const stored = (await store.getResult(key)) as StoredParentPlan | null;
    if (!stored) {
      // A concurrent claimant holds the key but has not recorded the plan yet (in-flight), or the
      // completed result expired + was vacuumed. Either way, retry: pg-boss re-runs the parent and
      // the recorded plan (or a fresh claim) resolves it.
      throw new Error(`[jobs] cycle-spawn-parent: plan not yet recorded for cycle ${p.cycleId} — retry`);
    }
    children = stored.children;
    planned = false;
  }

  // Fan out the child jobs from the stable specs. Re-enqueue is idempotent (children are
  // singleton-keyed + idempotent), so re-running the parent never double-spawns.
  for (const spec of children) {
    await boss.send(
      QUEUE_NAMES.CYCLE_SPAWN_CHILD,
      {
        requestId: envelope.requestId,
        pariwarId: envelope.pariwarId,
        actorId: envelope.actorId,
        traceId: envelope.traceId,
        payload: spec,
      } satisfies JobEnvelope<CycleSpawnChildPayload>,
      { singletonKey: `${spec.cycleId}:${String(spec.poolIndex)}` },
    );
  }

  const poolCount = children.length;
  getLogger().info({ component: 'jobs', cycleId: p.cycleId, poolCount, planned }, 'cycle-spawn-parent');
  return { cycleId: p.cycleId, poolCount, planned };
}

/**
 * The child worker body. Drive it in isolation with a fake pool. Spawns the pool in its own tx,
 * then (in a second tx) finalizes the cycle if it was the last to commit. On a spawn failure it
 * records a retryable `cycle.spawn.aborted` breadcrumb, then rethrows so pg-boss retries/DLQs — the
 * breadcrumb never gates a retry (a cycle stream may carry many aborted events before cycle.frozen).
 */
export async function runCycleSpawnChild(
  deps: CycleSpawnDeps,
  envelope: JobEnvelope<CycleSpawnChildPayload>,
): Promise<CycleSpawnChildResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const { pariwarId } = envelope;
  const spec = envelope.payload;

  if (!pariwarId) {
    alarm(`[jobs] cycle-spawn-child: missing pariwarId for cycle ${spec.cycleId} pool ${String(spec.poolIndex)}`);
    throw new Error(`[jobs] cycle-spawn-child: missing pariwarId for cycle ${spec.cycleId}`);
  }
  const assignmentSeam = deps.assignmentSeam ?? poolDomain.emptyAssignmentSeam;
  const brandedPariwarId = ids.pariwarId(pariwarId);
  const brandedCycleId = ids.cycleFreezeCommitId(spec.cycleId);

  // Best-effort `cycle.spawn.aborted` breadcrumb (its own tx) — used by BOTH failure points
  // below. Never throws: a breadcrumb-recording failure only alarms, it never masks or replaces
  // the real error the caller is about to rethrow.
  const recordAborted = async (err: unknown): Promise<void> => {
    const reason = err instanceof Error ? err.message : String(err);
    try {
      await withPariwarScope(deps.pool, pariwarId, (_db, client) =>
        poolDomain.appendCycleAborted(client, {
          pariwarId: brandedPariwarId,
          cycleId: brandedCycleId,
          reason,
        }),
      );
    } catch (abortErr) {
      alarm(
        `[jobs] cycle-spawn-child: failed to record cycle.spawn.aborted for cycle ${spec.cycleId} — ${String(abortErr)}`,
      );
    }
  };

  // (0a) Skip the (expensive) roster resolution entirely on a retry of an ALREADY-spawned pool — an
  // idempotent redelivery only needs finalize to (maybe) re-run, not a full O(M) roster recompute.
  // `spawnChildPool`'s own fast path would discard that recompute anyway; this cheap advisory check
  // (never authoritative — spawnChildPool's own check + the DB unique index remain the real guard)
  // also stops a transient validity-read hiccup on a redelivery from aborting an otherwise-healthy
  // idempotent retry (AI-7-2 review finding).
  const alreadySpawned = await withPariwarScope(deps.pool, pariwarId, (db) =>
    poolDomain.isPoolAlreadySpawned(db, spec.cycleId, spec.poolIndex),
  );

  // (0b) Resolve the freeze-time assignable roster (AI-7-2) BEFORE the spawn tx. Its own read tx
  // (validity at the cycle-freeze committed_at, NEVER now()). A resolution failure — e.g. a per-member
  // validity read error — FAILS THE WHOLE CYCLE: a silently-dropped member would resolve to
  // { assigned:false } and be told they have no pool (real money misrouted), so we record the breadcrumb
  // + rethrow exactly like a spawn failure rather than degrade to a partial/empty roster.
  const resolveRoster = deps.resolveAssignableRoster;
  // `rosterWired` reflects whether a REAL resolver was supplied, not whether memberSet is non-empty (a
  // genuine query can legitimately resolve to an empty roster) — threaded straight into the persisted
  // `assignment_roster_wired` audit flag so a future wiring regression (this dep silently omitted) is
  // never mistaken for "queried, none assignable."
  const rosterWired = resolveRoster !== undefined;
  let memberSet: readonly string[];
  try {
    memberSet = alreadySpawned || !resolveRoster ? [] : await resolveRoster({ pariwarId, cycleId: spec.cycleId });
  } catch (err) {
    await recordAborted(err);
    throw err;
  }

  // (1) Spawn the pool (its own tx), threading the resolved roster in. A real failure records the
  // breadcrumb + rethrows; an idempotent no-op returns normally.
  let spawnResult: poolDomain.SpawnChildPoolResult;
  try {
    spawnResult = await withPariwarScope(deps.pool, pariwarId, (_db, client) =>
      poolDomain.spawnChildPool(client, spec, assignmentSeam, memberSet, rosterWired),
    );
  } catch (err) {
    // deferred-work.md:2099 — with a real (m>0) roster now flowing, `assignMembersToPools`'s
    // post-balancing invariant throw is reachable in the live worker. It is a CORRUPTION signal (a
    // capacity/placement logic bug), not a transient failure, so alarm on it DISTINCTLY (P0) before the
    // breadcrumb — never a silent empty-roster success, never a swallowed corruption. It still rethrows
    // (pg-boss retries/DLQs); the throw is deterministic for the frozen roster, so it will DLQ loudly
    // rather than spawn a mis-balanced cycle.
    if (poolDomain.isPoolAssignmentBalancingError(err)) {
      // err's own message already carries `m=…, n=…` (PoolAssignmentBalancingError) — don't
      // re-derive/duplicate those values here, just add the cycle/pool identifiers it doesn't know.
      alarm(
        `[jobs] cycle-spawn-child: P0 assignment-balancing invariant violated for cycle ${spec.cycleId} ` +
          `pool ${String(spec.poolIndex)} — roster corruption, failing loud ` +
          `(NOT spawning a silently-unbalanced pool) — ${String(err)}`,
      );
    }
    await recordAborted(err);
    throw err;
  }

  // (2) Finalize the cycle if this child was the last to commit (its own tx). A finalize failure
  // records the same breadcrumb (previously silent — the spawn succeeded but the failure had no
  // trace on the stream), then rethrows → pg-boss retries → the spawn no-ops + the finalize
  // recomputes (forward recovery).
  let fin: poolDomain.FinalizeCycleResult;
  try {
    fin = await withPariwarScope(deps.pool, pariwarId, (_db, client) =>
      poolDomain.finalizeCycleIfComplete(client, {
        pariwarId: brandedPariwarId,
        cycleId: brandedCycleId,
        poolCount: spec.poolCount,
      }),
    );
  } catch (err) {
    await recordAborted(err);
    throw err;
  }

  // (3) Story 8.1 (D4) — PRIMARY cycle-open-alert enqueue. THIS child was the last to commit and
  // emitted cycle.frozen, so it is the single point that knows the cycle just froze. Enqueue the
  // cycle-open alert POST-COMMIT (the freeze tx above already committed). Best-effort: a failed
  // enqueue never fails the child (the freeze is durable) — the recovery sweep re-enqueues any
  // cycle left with a cycle.frozen but no alert.
  if (fin.frozen && deps.enqueueCycleOpenAlert) {
    try {
      await deps.enqueueCycleOpenAlert({
        cycleId: spec.cycleId,
        pariwarId,
        requestId: envelope.requestId,
        actorId: envelope.actorId,
        traceId: envelope.traceId,
      });
    } catch (err) {
      alarm(
        `[jobs] cycle-spawn-child: failed to enqueue cycle-open alert for cycle ${spec.cycleId} — ` +
          `${String(err)} (freeze is committed; the recovery sweep will heal it)`,
      );
    }
  }

  getLogger().info(
    {
      component: 'jobs',
      cycleId: spec.cycleId,
      poolIndex: spec.poolIndex,
      spawned: spawnResult.spawned,
      frozen: fin.frozen,
      committedCount: fin.committedCount,
    },
    'cycle-spawn-child',
  );
  return { poolId: spawnResult.poolId, spawned: spawnResult.spawned, frozen: fin.frozen };
}

/**
 * Register the CYCLE_SPAWN_CHILD + CYCLE_SPAWN_PARENT queues + workers. Mirrors
 * registerClaimShepherdAssignWorker's build shape. The CHILD queue is created first so it exists
 * when the parent enqueues onto it.
 */
export async function registerCycleSpawnWorkers(boss: QueueClient, deps: CycleSpawnDeps): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.CYCLE_SPAWN_CHILD);
  // `localConcurrency` workers, each polling + processing independently, is what actually
  // dispatches children concurrently (the batchSize-1 default + this single `for` loop only
  // determine how many jobs ONE worker's handler invocation receives, not how many workers run).
  await boss.work(
    QUEUE_NAMES.CYCLE_SPAWN_CHILD,
    { localConcurrency: deps.childConcurrency ?? DEFAULT_CHILD_LOCAL_CONCURRENCY },
    async (jobs: Job[]) => {
      const results: CycleSpawnChildResult[] = [];
      for (const job of jobs) {
        results.push(await runCycleSpawnChild(deps, job.data as JobEnvelope<CycleSpawnChildPayload>));
      }
      return { processed: results.length, results };
    },
  );

  await boss.createQueue(QUEUE_NAMES.CYCLE_SPAWN_PARENT);
  await boss.work(QUEUE_NAMES.CYCLE_SPAWN_PARENT, async (jobs: Job[]) => {
    const results: CycleSpawnParentResult[] = [];
    for (const job of jobs) {
      results.push(await runCycleSpawnParent(deps, boss, job.data as JobEnvelope<CycleSpawnParentPayload>));
    }
    return { processed: results.length, results };
  });
}
