// Daily renewal-lifecycle cron — Story 3.8 (Task 5; AC1/AC3).
//
// The FIRST scheduler/emitter of the member renewal-grace lifecycle. Registers a daily pg-boss cron
// (IST) that runs `member.runRenewalLifecycleTick` (the @twt/domain core — Story 3.19: a member scan keyed on the
// membership year, then the monotonic, idempotent emit of valid_through_reached/grace_entered/grace_expired via
// projectMemberState(actorId=null SIE)) and PUBLISHES the renewal-reminder nudges due this tick to the
// reserved RENEWAL_REMINDER queue. Mirrors the digilocker-cert-refresh cron (createQueue → work →
// schedule in IST) + the boot.ts registration.
//
// ── Thin runtime ────────────────────────────────────────────────────────────────────────────────────
// The DB/event logic lives in @twt/domain (apps/jobs already depends on it); this file is glue: it owns
// the cron cadence/tz, the reminder publish (the only pg-boss-touching step — domain stays queue-free),
// and the no-op reminder SINK that drains the queue until Epic 5's dispatcher subscribes (Decision 5).
//
// ── Reminder idempotency (Decision 4) ───────────────────────────────────────────────────────────────
// Each reminder is published with a pg-boss `singletonKey` of `{memberId}-{P-date}-{offset}` (P = the membership
// year's paid-through date, Story 3.19) so a same-day double-run (or a retried tick) cannot enqueue the same nudge
// twice. The tick itself only surfaces an offset on the IST calendar day of `P + offset`, so across the daily
// cadence each of the four reminders fires at most once per renewal cycle.
//
// ── Story 3.17 (DL7) — the joining fee OPTIONAL by default: ⛔ grace and ⛔ reminders unless it is required ───────────
// This wrapper SUPPLIES the tick's `isFeeRequired` (`createJoiningFeeRequiredReader`): it reads `joining_fee_required`
// with context `{ pariwarId }` ONLY, under a named SAVEPOINT on the candidate's own scope tx (the restoration-discipline
// pattern — a SQL failure would otherwise leave Postgres at 25P02 even when JS catches it), and MEMOISES the answer per
// Pariwar for this tick (⛔ a per-member read; ⭐ Story 3.17a — asked once before the candidates, for each Pariwar with a never-paid,
// in-grace or lapsed member, on a transaction of its own). An unreadable switch is memoised too, so that Pariwar's candidates are
// skipped for this tick (grace, expiry, reminders) and the next Pariwar's are processed.
//
// ── ⭐ Story 3.19 (AC6, AC8; `-587` DL6) — the tick scans MEMBERS and keys everything on P ───────────────────────────────────
// P = the membership year's paid-through date (`member/membership-year.ts`; ⛔ a receipt's own `valid_through`). The reminder's
// `singletonKey` and the nudge's `valid_through` carry P. The tick runs on its OWN pool (`boot.ts`, with `queryTimeoutMillis`
// — ⛔ the shared max-2 pool, [[project_jobs_pool_two_connection_starvation]]), under a wall-clock budget, with the job's abort
// signal and a ring resume point held in process memory (3.14's shape). ONE aggregated alarm per tick per kind: `noAnchor` (an
// `active` member with no year, or one in grace or lapsed where the fee is required — should be zero), `restoredPaid` (a payment whose
// event was lost, repaired), `graceWithoutEnd` (in grace with no known end — ⛔ lapsed), failed candidates, lock
// timeouts, the budget running out; and one alarm per Pariwar whose switch could not be read (the reader's own `onError`, or
// ⭐ Story 3.17a `switchReadFailed` — a failure around the read; never both for one Pariwar). ⛔ An alarm for `neverPaid` — the normal
// fee-optional population —, for `liftHeld` (3.17a, `2026-12-25-643`: a member reported dead or removed is not returned to active), or for `deathReported`
// (⭐ Story 3.14a, DL1 A: a reminder withheld because a death report stands for the member — a normal population too; counted
// on the info line and in the worker's return object only), or for `removed` (⭐ Story 3.14b, `2026-12-19-613` DL5 A: a reminder
// withheld because the member is removed — moderation status `terminated`; a normal population, counted the same way).

import type { RenewalReminderNudge } from '@twt/contracts';
import { featureFlags, member } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type QueueClient, type Job } from '@twt/queue';
import type pg from 'pg';

/** Default daily cadence (IST) — operations policy, overridable via env (like VACUUM_CRON). */
export const DEFAULT_RENEWAL_LIFECYCLE_CRON = '0 3 * * *'; // 03:00 IST daily
export const RENEWAL_LIFECYCLE_TZ = 'Asia/Kolkata';

/** ⭐ Story 3.19 — the tick's bounds (3.14's values; a daily job, so the budget is well inside the day). */
export const RENEWAL_LIFECYCLE_BUDGET_MS = 40 * 60 * 1000;
export const RENEWAL_LIFECYCLE_LOCK_TIMEOUT_MS = 5_000;
export const RENEWAL_LIFECYCLE_STATEMENT_TIMEOUT_MS = 30_000;
/** The pool's client-side `query_timeout` (`boot.ts`) — just ABOVE the statement timeout, for a stall the server cannot see. */
export const RENEWAL_LIFECYCLE_QUERY_TIMEOUT_MS = RENEWAL_LIFECYCLE_STATEMENT_TIMEOUT_MS + 10_000;
/** The job's pg-boss expiry, STATED — above the budget plus one candidate's tail. */
export const RENEWAL_LIFECYCLE_EXPIRE_SECONDS = 50 * 60;
/** ⛔ Retry: the next daily tick IS the retry. */
export const RENEWAL_LIFECYCLE_RETRY = { retryLimit: 0 } as const;
/** At most this many member ids are named in one aggregated alarm line (the count is always exact). */
const ALARM_ID_SAMPLE = 20;

/** The ring position kept between ticks — mutated by {@link runMemberRenewalLifecycleTick} after a tick that returns. */
export interface RenewalLifecycleProgress {
  startAfter: string | null;
}

export interface RenewalLifecycleDeps {
  /** The tick's OWN pool (`boot.ts`) — the cross-tenant scan and the per-candidate scope transactions. */
  readonly pool: pg.Pool;
  /** Injectable clock (deterministic tests). */
  readonly now?: () => Date;
  /** Failure alarm sink — a console stub by default (later-epic observability transport). */
  readonly onAlarm?: (message: string) => void;
  /** Overrides for tests; production passes none. */
  readonly budgetMs?: number;
  readonly lockTimeoutMs?: number;
  readonly statementTimeoutMs?: number;
  /** ⚠ TEST SEAM (the live suites run in parallel) — scope the scan to these Pariwars. Production passes none. */
  readonly pariwarIds?: readonly string[];
  /** The resume point between ticks. Omitted ⇒ every tick starts from the lowest id. */
  readonly progress?: RenewalLifecycleProgress;
  /** The job's abort signal — an aborted job starts no further candidate. */
  readonly signal?: AbortSignal;
}

function sample(idsList: readonly string[]): string {
  const head = idsList.slice(0, ALARM_ID_SAMPLE).join(', ');
  return idsList.length > ALARM_ID_SAMPLE ? `${head}, … (+${idsList.length - ALARM_ID_SAMPLE} more)` : head;
}

/** The capability-bar-admitted switch (`governance_boundary.yaml`, `member_flow`) — Story 3.17. */
export const JOINING_FEE_REQUIRED_FLAG = 'joining_fee_required';

/**
 * Story 3.17 (DL7) — ONE tick's `isFeeRequired`: reads `joining_fee_required` once per Pariwar (memoised, errors too)
 * under the SAVEPOINT `renewal_joining_fee_flag`. `resolve` is injectable for the live-DB legs (a counting or throwing
 * read); production passes nothing. A memoised error is re-thrown for every later candidate of that Pariwar this tick.
 */
export function createJoiningFeeRequiredReader(
  at: Date,
  opts: { resolve?: typeof featureFlags.resolveFlagAudited; onError?: (pariwarId: string, err: unknown) => void } = {},
): member.FeeRequiredReader {
  const resolve = opts.resolve ?? featureFlags.resolveFlagAudited;
  const memo = new Map<string, { ok: true; required: boolean } | { ok: false; err: unknown }>();
  return async (tx, client, pariwarId) => {
    const key = String(pariwarId);
    let hit = memo.get(key);
    if (hit === undefined) {
      try {
        // ⭐ 3.17a code review — INSIDE the `try`: a SAVEPOINT that fails must alarm too, or the Pariwar is skipped unseen.
        await client.query('SAVEPOINT renewal_joining_fee_flag');
        const decision = await resolve(tx, JOINING_FEE_REQUIRED_FLAG, pariwarId, { pariwarId: key }, at, false);
        await client.query('RELEASE SAVEPOINT renewal_joining_fee_flag');
        hit = { ok: true, required: decision.enabled === true };
      } catch (err) {
        // ⭐ R17 — memoise the ORIGINAL error FIRST: a throwing alarm sink or a failing `ROLLBACK TO` (the tx is dead then —
        // its error still propagates to THIS candidate) must not leave the Pariwar un-memoised, or every later candidate
        // would re-read, re-savepoint and re-alarm — the "once per Pariwar" invariant broken on exactly the failure path.
        hit = { ok: false, err };
        memo.set(key, hit);
        try {
          opts.onError?.(key, err);
        } catch (sinkErr) {
          getLogger().error(
            { component: 'member-renewal-lifecycle', pariwarId: key, err: sinkErr },
            'the joining_fee_required alarm sink threw',
          );
        }
        await client.query('ROLLBACK TO SAVEPOINT renewal_joining_fee_flag');
        await client.query('RELEASE SAVEPOINT renewal_joining_fee_flag');
      }
      memo.set(key, hit);
    }
    if (!hit.ok) throw hit.err instanceof Error ? hit.err : new Error(String(hit.err));
    return hit.required;
  };
}

/** One Pariwar's switch could not be read this tick — by the reader, or because its transaction could not be opened (Story 3.17a). */
function switchUnreadableAlarm(pariwarId: string, error: string): string {
  return `[jobs] member-renewal-lifecycle: joining_fee_required unreadable for Pariwar ${pariwarId} — its grace, expiry, returns to active and the reminders due today skipped this tick (reminders fire only on their exact day and are not retried): ${error}`;
}

/** Map a domain RenewalReminder to the canonical FR-23 nudge contract (snake_case, NON-PII). `valid_through` = B, the reminder cycle's date
 * (P for an on-time grace — Story 3.19; the day before a late grace started — Story 3.17a AC5). */
function toNudge(r: member.RenewalReminder): RenewalReminderNudge {
  return {
    member_id: r.memberId,
    pariwar_id: r.pariwarId,
    reminder_offset_days: r.reminderOffsetDays as RenewalReminderNudge['reminder_offset_days'],
    valid_through: r.validThrough.toISOString(),
    grace_remaining_days: r.graceRemainingDays,
  };
}

/** The per-cycle singleton key — one nudge per (member, renewal cycle, offset); the cycle is B (3.17a AC5; P for an on-time grace, Story 3.19 AC8). */
function reminderSingletonKey(r: member.RenewalReminder): string {
  return `${r.memberId}-${r.validThrough.toISOString().slice(0, 10)}-${r.reminderOffsetDays}`;
}

/**
 * The worker body: run one tick + publish the reminders due. Testable in isolation (drive it with a
 * controlled `now`). Returns the tick result (also stored in the pg-boss job `output`). NOT fail-closed
 * on a publish failure — a single nudge that fails to enqueue alarms but does not abort the lifecycle
 * emits already committed by the tick (those are the load-bearing transitions).
 */
export async function runMemberRenewalLifecycleTick(
  boss: QueueClient,
  deps: RenewalLifecycleDeps,
): Promise<member.RenewalTickResult> {
  const sink = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  // ⭐ Code review round 2 (R7) — a throwing sink must not stop the tick's later work: the transitions are already committed, and
  // the day's reminders fire only on their exact IST day and are not retried. Every alarm goes through this guard (the fee-reader's
  // own sink guard, `createJoiningFeeRequiredReader`, stays — it is also reached directly).
  const alarm = (m: string): void => {
    try {
      sink(m);
    } catch (sinkErr) {
      getLogger().error({ component: 'member-renewal-lifecycle', alarm: m, err: sinkErr }, 'the alarm sink threw while raising an alarm');
    }
  };
  const now = deps.now ? deps.now() : new Date();
  const result = await member.runRenewalLifecycleTick(deps.pool, now, {
    budgetMs: deps.budgetMs ?? RENEWAL_LIFECYCLE_BUDGET_MS,
    lockTimeoutMs: deps.lockTimeoutMs ?? RENEWAL_LIFECYCLE_LOCK_TIMEOUT_MS,
    statementTimeoutMs: deps.statementTimeoutMs ?? RENEWAL_LIFECYCLE_STATEMENT_TIMEOUT_MS,
    ...(deps.pariwarIds ? { pariwarIds: deps.pariwarIds } : {}),
    ...(deps.progress?.startAfter ? { startAfter: deps.progress.startAfter } : {}),
    ...(deps.signal ? { signal: deps.signal } : {}),
    isFeeRequired: createJoiningFeeRequiredReader(now, {
      onError: (pariwarId, err) =>
        alarm(switchUnreadableAlarm(pariwarId, err instanceof Error ? err.message : String(err))),
    }),
  });

  // Only a tick that RETURNED moves the ring.
  if (deps.progress) deps.progress.startAfter = result.resumeAfter;

  // ⭐ Story 3.19 (AC6) — ONE aggregated line per kind. ⛔ `neverPaid` (the normal fee-optional population).
  if (result.noAnchor.length > 0) {
    alarm(
      `[jobs] member-renewal-lifecycle: ${result.noAnchor.length} member(s) have no membership year (no lock-in start or no confirmed identity) — their renewal is not counted until the record is repaired: ${sample(result.noAnchor)}`,
    );
  }
  if (result.restoredPaid.length > 0) {
    alarm(
      `[jobs] member-renewal-lifecycle: ${result.restoredPaid.length} member(s) had paid but were still in grace or lapsed (the event of a stored payment was lost) — returned to active by this tick: ${sample(result.restoredPaid)}`,
    );
  }
  if (result.graceWithoutEnd.length > 0) {
    alarm(
      `[jobs] member-renewal-lifecycle: ${result.graceWithoutEnd.length} member(s) are in grace with no recorded end — left in grace, never lapsed by this tick until the record is repaired: ${sample(result.graceWithoutEnd)}`,
    );
  }
  for (const { pariwarId, error } of result.switchReadFailed) alarm(switchUnreadableAlarm(pariwarId, error));
  if (result.failed.length > 0) {
    alarm(
      `[jobs] member-renewal-lifecycle: ${result.failed.length} member(s) failed this tick and will be retried next tick: ${sample(
        result.failed.map((f) => `${f.memberId} (${f.error})`),
      )}`,
    );
  }
  if (result.skippedLockTimeout.length > 0) {
    alarm(
      `[jobs] member-renewal-lifecycle: ${result.skippedLockTimeout.length} member(s) timed out waiting for their lock and will be retried next tick: ${sample(result.skippedLockTimeout)}`,
    );
  }
  if (result.unprocessed.length > 0) {
    alarm(
      `[jobs] member-renewal-lifecycle: the tick stopped early (its time budget ran out, or the job was cancelled) — ${result.unprocessed.length} member(s) left for the next tick`,
    );
  }

  for (const reminder of result.remindersDue) {
    try {
      await boss.send(QUEUE_NAMES.RENEWAL_REMINDER, toNudge(reminder), {
        singletonKey: reminderSingletonKey(reminder),
      });
    } catch (err) {
      const e = err as Error & { code?: string };
      alarm(
        `[jobs] member-renewal-lifecycle: failed to publish reminder ` +
          `${reminderSingletonKey(reminder)} — ${e?.code ?? 'NO_CODE'} ${e?.message ?? String(err)}`,
      );
    }
  }

  getLogger().info(
    {
      component: 'jobs',
      scanned: result.scanned,
      candidates: result.candidates,
      noAnchor: result.noAnchor.length,
      neverPaid: result.neverPaid.length,
      restoredPaid: result.restoredPaid.length,
      graceWithoutEnd: result.graceWithoutEnd.length,
      liftHeld: result.liftHeld.length,
      switchReadFailed: result.switchReadFailed.length,
      deathReported: result.deathReported.length,
      removed: result.removed.length,
      skippedRaced: result.skippedRaced.length,
      skippedLockTimeout: result.skippedLockTimeout.length,
      failed: result.failed.length,
      unprocessed: result.unprocessed.length,
      validThroughReached: result.validThroughReached,
      graceEntered: result.graceEntered,
      graceExpired: result.graceExpired,
      lifted: result.lifted,
      remindersDue: result.remindersDue.length,
    },
    'member-renewal-lifecycle',
  );
  return result;
}

/**
 * Register the daily renewal-lifecycle queue + worker + cron, plus the reserved renewal-reminder queue
 * with its no-op/log SINK (Decision 5 — drains the nudges until Epic 5's dispatcher subscribes). Mirrors
 * registerDigiLockerCertRefreshCron. The tick uses `deps.pool` directly (it opens its own per-candidate
 * scope txs), so — unlike the digilocker registrar — no bound Drizzle `Db` handle is needed here.
 */
export async function registerMemberRenewalLifecycleCron(
  boss: QueueClient,
  deps: RenewalLifecycleDeps,
  opts: { cron?: string; tz?: string } = {},
): Promise<void> {
  const cron = opts.cron ?? DEFAULT_RENEWAL_LIFECYCLE_CRON;
  const tz = opts.tz ?? RENEWAL_LIFECYCLE_TZ;

  // The reserved reminder queue + its no-op/log sink (Epic 5 replaces the sink with real delivery).
  await boss.createQueue(QUEUE_NAMES.RENEWAL_REMINDER);
  await boss.work(QUEUE_NAMES.RENEWAL_REMINDER, async (jobs: Job[]) => {
    // Forward-compat no-op: log the nudge intents (NON-PII) so the seam is observable until Epic 5's
    // central dispatcher subscribes. Do NOT throw — a sink failure must not retry-storm.
    getLogger().info(
      { component: 'jobs', nudges: jobs.length },
      'renewal-reminder (no-op sink — Epic 5 delivers)',
    );
    return { drained: jobs.length };
  });

  // The lifecycle tick queue + worker + daily cron (IST). ⭐ Story 3.19 — ONE resume-point holder for this process's worker,
  // the job's abort signal, and the expiry / retry STATED on both `createQueue` and `schedule` (3.14's shape).
  const withProgress: RenewalLifecycleDeps = { ...deps, progress: deps.progress ?? { startAfter: null } };
  await boss.createQueue(QUEUE_NAMES.MEMBER_RENEWAL_LIFECYCLE, { expireInSeconds: RENEWAL_LIFECYCLE_EXPIRE_SECONDS });
  await boss.work(QUEUE_NAMES.MEMBER_RENEWAL_LIFECYCLE, async (jobs: Job[]) => {
    const result = await runMemberRenewalLifecycleTick(boss, { ...withProgress, signal: jobs[0]?.signal });
    return {
      jobs: jobs.length,
      scanned: result.scanned,
      candidates: result.candidates,
      validThroughReached: result.validThroughReached,
      graceEntered: result.graceEntered,
      graceExpired: result.graceExpired,
      lifted: result.lifted,
      remindersDue: result.remindersDue.length,
      noAnchor: result.noAnchor.length,
      neverPaid: result.neverPaid.length,
      restoredPaid: result.restoredPaid.length,
      graceWithoutEnd: result.graceWithoutEnd.length,
      liftHeld: result.liftHeld.length,
      switchReadFailed: result.switchReadFailed.length,
      failed: result.failed.length,
      deathReported: result.deathReported.length,
      removed: result.removed.length,
    };
  });
  await boss.schedule(QUEUE_NAMES.MEMBER_RENEWAL_LIFECYCLE, cron, {}, {
    tz,
    ...RENEWAL_LIFECYCLE_RETRY,
    expireInSeconds: RENEWAL_LIFECYCLE_EXPIRE_SECONDS,
  });
}
