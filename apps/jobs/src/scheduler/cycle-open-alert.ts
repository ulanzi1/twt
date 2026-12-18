// Cycle-open alert trigger — Story 8.1 (Task 8; AC3/AC4/AC6). The apps/jobs runtime driver
// for the alert lifecycle: it consumes Epic 7's `cycle.frozen` and mints the cycle's canonical
// alert, driving it draft → frozen → published → live (the contribution window opens). The
// domain half is @twt/domain alert/project.ts (openCycleAlert); this is the pg-boss trigger driver
// (architecture §4.4 :4320 scheduler home).
//
// ── D4 — enqueue is primary, the sweep is recovery (DECIDED — build BOTH) ──────
// There is no generic events_log fan-out subscriber. The cycle-open alert is minted via two
// paths with DISTINCT roles:
//   1. PRIMARY — the cycle-spawn CHILD worker enqueues a CYCLE_OPEN_ALERT job POST-COMMIT the
//      instant `finalizeCycleIfComplete` returns `frozen: true` (the enqueue seam in
//      cycle-spawn.ts). This is the normal route by which every cycle-open alert is minted.
//   2. RECOVERY — a periodic self-healing sweep (runCycleOpenAlertSweep) scans for cycle streams
//      with a `cycle.frozen` but NO minted alert and re-enqueues. It exists ONLY to heal a
//      dropped/failed primary enqueue — NOT to be the hot path.
// Idempotency is guaranteed by the deterministic alert_id (alert.deriveAlertId): at-least-once
// delivery from EITHER path is safe (a redelivery genesis-races to a no-op; no second alert). A
// failed enqueue never rolls back the committed freeze — the sweep is the safety net.
//
// ── AC4 degraded-mode ─────────────────────────────────────────────────────────
// openCycleAlert (domain) reads the Pariwar's degraded-mode state at the cycle-freeze
// committed_at and sets `time_critical: true` on the emitted alert.published when a
// `cycle_open_sms_bridge` declaration is active. This module still does NOT send bytes —
// Story 8.8 owns the fan-out. What 8.8 adds here is the POST-COMMIT ENQUEUE seam (below):
// the instant this worker drives the alert to `live`, it hands the alert id + the
// `time_critical` signal to the contribution-notify parent. `time_critical` is threaded
// VERBATIM and never re-derived — the AR-18 signal was resolved at the cycle-freeze
// instant, so re-reading degraded mode at notify time would break replay determinism.

import { alert as alertDomain, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';
import type pg from 'pg';

/** Default recovery-sweep cadence (IST) — RECOVERY only, so an hourly tick is ample (the primary
 *  enqueue mints in real time). Operations policy, overridable via env. */
export const DEFAULT_CYCLE_OPEN_ALERT_SWEEP_CRON = '20 * * * *'; // hourly at :20 IST
export const CYCLE_OPEN_ALERT_SWEEP_TZ = 'Asia/Kolkata';

/** The max cycles one sweep run re-enqueues. Bounds the recovery scan; a full batch is logged
 *  (no silent cap — the next tick picks up the remainder). */
export const DEFAULT_CYCLE_OPEN_ALERT_SWEEP_LIMIT = 500;

export interface CycleOpenAlertDeps {
  /** BYPASSRLS service pool. The worker uses it as the withPariwarScope pool; the sweep uses it
   *  for the cross-tenant "frozen-but-no-alert" scan. */
  readonly pool: pg.Pool;
  /** Recovery-sweep batch bound. Defaults to {@link DEFAULT_CYCLE_OPEN_ALERT_SWEEP_LIMIT}. */
  readonly sweepLimit?: number;
  /**
   * Story 8.8 (Task 5) — the PRIMARY contribution-notify enqueue seam. Called POST-COMMIT the instant
   * this worker mints/opens the alert, carrying the alert id + the `time_critical` signal read off the
   * `alert.published` payload. Best-effort: a failed enqueue NEVER fails the mint (the alert is already
   * committed and members can see the cycle in-app) — the notify recovery sweep heals a dropped job.
   * Omitted ⇒ no notification (the pre-8.8 behaviour; tests omit it).
   */
  readonly enqueueContributionNotify?: (input: {
    readonly alertId: string;
    readonly cycleId: string;
    readonly pariwarId: string;
    readonly timeCritical: boolean;
    readonly requestId: string;
    readonly actorId: string | null;
    readonly traceId: string;
  }) => Promise<void>;
  /**
   * Story 5.14 (AC5 (i)) — the Trust's announcement channel CYCLE job, sent POST-COMMIT beside the contribution-notify enqueue (also on
   * the `minted: false` path). Best-effort with its own alarm: a failure NEVER fails the mint (I9) — the contribution-notify recovery
   * sweep re-sends the cycle job for a live alert whose pools lack a post row. Omitted ⇒ no post (tests omit it).
   */
  readonly enqueueAnnouncementPost?: (input: {
    readonly alertId: string;
    readonly cycleId: string;
    readonly pariwarId: string;
    readonly requestId: string;
    readonly actorId: string | null;
    readonly traceId: string;
  }) => Promise<void>;
  /** Failure alarm sink — a console stub by default. */
  readonly onAlarm?: (message: string) => void;
}

/** CYCLE_OPEN_ALERT payload (wrapped in a JobEnvelope; pariwarId rides the envelope). NON-PII. */
export interface CycleOpenAlertPayload {
  /** The cycle boundary == cycle_freeze_commits.commit_id == the cycle stream_id. */
  readonly cycleId: string;
}

/** Result of one CYCLE_OPEN_ALERT run (stored in the pg-boss job `output`). NON-PII. */
export interface CycleOpenAlertResult {
  readonly cycleId: string;
  readonly alertId: string;
  /** `false` on the idempotent no-op path (the alert was already minted). */
  readonly minted: boolean;
  readonly state: string;
  readonly timeCritical: boolean;
}

/** The envelope context a CYCLE_OPEN_ALERT enqueue carries (threaded from the originating
 *  cycle-spawn child job, or synthesized by the recovery sweep). */
export interface CycleOpenAlertEnqueueInput {
  readonly cycleId: string;
  readonly pariwarId: string;
  readonly requestId: string;
  readonly actorId: string | null;
  readonly traceId: string;
}

/**
 * Enqueue a CYCLE_OPEN_ALERT job (send-only, at-least-once). singletonKey = cycle_id so a
 * duplicate enqueue for the same cycle collapses; the mint is idempotent regardless. This is the
 * ONE place the CYCLE_OPEN_ALERT queue/envelope is constructed — both the primary (cycle-spawn
 * child) seam and the recovery sweep call it.
 */
export async function enqueueCycleOpenAlert(
  boss: Pick<QueueClient, 'send'>,
  input: CycleOpenAlertEnqueueInput,
): Promise<void> {
  await boss.send(
    QUEUE_NAMES.CYCLE_OPEN_ALERT,
    {
      requestId: input.requestId,
      pariwarId: input.pariwarId,
      actorId: input.actorId,
      traceId: input.traceId,
      payload: { cycleId: input.cycleId },
    } satisfies JobEnvelope<CycleOpenAlertPayload>,
    { singletonKey: input.cycleId },
  );
}

/**
 * The CYCLE_OPEN_ALERT worker body. Drive it in isolation with a fake pool. In one scoped tx it
 * loads the cycle.frozen payload, resolves the AR-18 time_critical signal, and mints + opens the
 * alert (draft → frozen → published → live) via the domain orchestration. Idempotent: a
 * redelivery for an already-minted cycle no-ops (minted: false). Throws on a missing pariwarId or
 * a cycle with no cycle.frozen (a real defect — the trigger fires only after the freeze) so
 * pg-boss retries/DLQs.
 */
export async function runCycleOpenAlert(
  deps: CycleOpenAlertDeps,
  envelope: JobEnvelope<CycleOpenAlertPayload>,
): Promise<CycleOpenAlertResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const { pariwarId } = envelope;
  const { cycleId } = envelope.payload;

  if (!pariwarId) {
    alarm(`[jobs] cycle-open-alert: missing pariwarId for cycle ${cycleId}`);
    throw new Error(`[jobs] cycle-open-alert: missing pariwarId for cycle ${cycleId}`);
  }

  const result = await withPariwarScope(deps.pool, pariwarId, (_db, client) =>
    alertDomain.openCycleAlert(client, { cycleId }),
  );

  // Story 8.8 (Task 5) — the PRIMARY contribution-notify enqueue, POST-COMMIT (the scoped tx above has
  // already committed). Fired on the idempotent no-op path too: `minted: false` means a redelivery
  // found the alert already open, and the NOTIFICATION for that alert may still never have been
  // enqueued (a job dropped between mint and notify). The parent is singleton-keyed on alert_id and
  // every member send is idempotent, so a duplicate enqueue costs nothing while a missed one costs a
  // member their notification. Best-effort — a failure here never fails the committed mint.
  if (deps.enqueueContributionNotify) {
    try {
      await deps.enqueueContributionNotify({
        alertId: result.alertId,
        cycleId,
        pariwarId,
        // VERBATIM from the alert.published payload (AC1 / invariant 6) — never re-derived here.
        timeCritical: result.timeCritical,
        requestId: envelope.requestId,
        actorId: envelope.actorId,
        traceId: envelope.traceId,
      });
    } catch (err) {
      alarm(
        `[jobs] cycle-open-alert: failed to enqueue the contribution-notify fan-out for cycle ${cycleId} — ` +
          `${String(err)} (the alert is committed; the notify recovery sweep will heal it)`,
      );
    }
  }

  // Story 5.14 (AC5 (i); I9) — the Trust's channel post's CYCLE job, post-commit and best-effort (its own alarm). Whether anything is
  // POSTED is decided at post time by the Pariwar's "channels live" switch (I1) — this only hands the alert over.
  if (deps.enqueueAnnouncementPost) {
    try {
      await deps.enqueueAnnouncementPost({
        alertId: result.alertId,
        cycleId,
        pariwarId,
        requestId: envelope.requestId,
        actorId: envelope.actorId,
        traceId: envelope.traceId,
      });
    } catch (err) {
      alarm(
        `[jobs] cycle-open-alert: failed to enqueue the announcement channel post for cycle ${cycleId} — ${String(err)} ` +
          `(the alert is committed; the contribution-notify recovery sweep re-sends it)`,
      );
    }
  }

  getLogger().info(
    {
      component: 'jobs',
      cycleId,
      alertId: result.alertId,
      minted: result.minted,
      state: result.state,
      timeCritical: result.timeCritical,
    },
    'cycle-open-alert',
  );
  return {
    cycleId,
    alertId: result.alertId,
    minted: result.minted,
    state: result.state,
    timeCritical: result.timeCritical,
  };
}

interface FrozenWithoutAlertRow {
  readonly cycle_id: string;
  readonly pariwar_id: string;
}

/**
 * The RECOVERY sweep body (D4). Scans (cross-tenant, on the BYPASSRLS service pool) for cycle
 * streams that carry a `cycle.frozen` but have no minted alert — a dropped/failed primary enqueue
 * — and re-enqueues CYCLE_OPEN_ALERT for each. Bounded per run; a full batch is logged so the cap
 * is never silent. Returns the number of cycles re-enqueued. Recovery-only — the post-commit
 * enqueue is the normal route.
 */
export async function runCycleOpenAlertSweep(
  deps: CycleOpenAlertDeps,
  boss: Pick<QueueClient, 'send'>,
): Promise<number> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  // Guard against a misconfigured 0/negative sweepLimit (Review Finding): 0 would produce a
  // misleading "cap hit" alarm on every tick, and a negative value would malform the SQL LIMIT.
  const limit = Math.max(1, deps.sweepLimit ?? DEFAULT_CYCLE_OPEN_ALERT_SWEEP_LIMIT);

  // A cycle.frozen event whose cycle_id has no row in `alerts` = a cycle-open alert that the
  // primary enqueue never delivered (or whose worker never ran). LEFT JOIN + NULL is the gap.
  // ORDER BY the event's occurred_at (Review Finding) so repeated ticks make deterministic,
  // oldest-first progress through the backlog instead of an arbitrary unordered slice.
  const { rows } = await deps.pool.query<FrozenWithoutAlertRow>(
    `SELECT e.stream_id AS cycle_id, e.pariwar_id
       FROM events_log e
       LEFT JOIN alerts a ON a.cycle_id = e.stream_id
      WHERE e.event_type = 'cycle.frozen' AND a.alert_id IS NULL
      ORDER BY e.occurred_at ASC
      LIMIT $1`,
    [limit],
  );

  // Review Finding fix: the return value must reflect cycles actually RE-ENQUEUED, not merely
  // scanned — a per-row enqueue failure is caught/logged (must not abort the whole sweep) but
  // must not count toward the reported success total either.
  let reEnqueued = 0;
  for (const row of rows) {
    try {
      await enqueueCycleOpenAlert(boss, {
        cycleId: row.cycle_id,
        pariwarId: row.pariwar_id,
        requestId: `cycle.open.alert.sweep:${row.cycle_id}`,
        actorId: null,
        traceId: `cycle.open.alert.sweep:${row.cycle_id}`,
      });
      reEnqueued += 1;
    } catch (err) {
      // One cycle failing to re-enqueue must not abort the whole sweep — the next tick retries it.
      alarm(`[jobs] cycle-open-alert-sweep: failed to re-enqueue cycle ${row.cycle_id} — ${String(err)}`);
    }
  }

  if (rows.length >= limit) {
    alarm(
      `[jobs] cycle-open-alert-sweep: hit the ${String(limit)}-cycle batch cap — more frozen-but-unminted ` +
        `cycles remain; the next tick will pick them up (raise sweepLimit if this recurs)`,
    );
  }
  getLogger().info({ component: 'jobs', reEnqueued, scanned: rows.length, limit }, 'cycle-open-alert-sweep');
  return reEnqueued;
}

/**
 * Register the CYCLE_OPEN_ALERT worker + the recovery-sweep queue/worker/cron. Mirrors the
 * registerCycleSpawnWorkers + registerDeviceTokenCleanupCron shapes. The primary enqueue seam is
 * wired separately (into registerCycleSpawnWorkers' deps in boot.ts).
 */
export async function registerCycleOpenAlertWorkers(
  boss: QueueClient,
  deps: CycleOpenAlertDeps,
  opts: { sweepCron?: string; sweepTz?: string } = {},
): Promise<void> {
  // The mint worker (the primary + recovery both enqueue onto THIS queue).
  await boss.createQueue(QUEUE_NAMES.CYCLE_OPEN_ALERT);
  await boss.work(QUEUE_NAMES.CYCLE_OPEN_ALERT, async (jobs: Job[]) => {
    const results: CycleOpenAlertResult[] = [];
    for (const job of jobs) {
      results.push(await runCycleOpenAlert(deps, job.data as JobEnvelope<CycleOpenAlertPayload>));
    }
    return { processed: results.length, results };
  });

  // The recovery-sweep cron.
  const sweepCron = opts.sweepCron ?? DEFAULT_CYCLE_OPEN_ALERT_SWEEP_CRON;
  const sweepTz = opts.sweepTz ?? CYCLE_OPEN_ALERT_SWEEP_TZ;
  await boss.createQueue(QUEUE_NAMES.CYCLE_OPEN_ALERT_SWEEP);
  await boss.work(QUEUE_NAMES.CYCLE_OPEN_ALERT_SWEEP, async (jobs: Job[]) => {
    try {
      const reEnqueued = await runCycleOpenAlertSweep(deps, boss);
      getLogger().info({ component: 'jobs', jobs: jobs.length, reEnqueued }, 'cycle-open-alert-sweep tick');
      return { reEnqueued };
    } catch (err) {
      getLogger().error({ component: 'jobs', err }, 'cycle-open-alert-sweep failed');
      throw err;
    }
  });
  await boss.schedule(QUEUE_NAMES.CYCLE_OPEN_ALERT_SWEEP, sweepCron, {}, { tz: sweepTz });
}
