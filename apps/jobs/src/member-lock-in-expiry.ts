// Hourly lock-in expiry cron — Story 3.14 (AC8; Decision `2026-12-12-582` DL1, DL2, DL7).
//
// THIN GLUE around `member.runLockInExpiryTick` (`packages/domain/src/member/lock-in-expiry.ts` — the candidate scan, the
// intake key, the state / clock / KYC reads and the one `member.lock_in_expired` emit all live there). This file owns:
//   · the cadence — hourly at :10 IST (DL2), overridable by `MEMBER_LOCK_IN_EXPIRY_CRON` (validated in `boot.ts`);
//   · the pool — its OWN (`boot.ts`), ⛔ the shared `max: 2` pool ([[project_jobs_pool_two_connection_starvation]]): the scan,
//     then one connection per candidate, sequentially;
//   · the bounds — per-candidate `lock_timeout` / `statement_timeout` (passed to the domain, which sets them `SET LOCAL`),
//     a wall-clock BUDGET per tick, and the pg-boss expiry / retry STATED (⛔ pg-boss's 15-minute expiry and 2 immediate
//     retries — a long first run would be retried while still running). ⚠ The budget is checked BETWEEN candidates, so a
//     tick overruns it by at most one candidate's tail, which the two timeouts bound;
//   · the resume point — the domain's ring position between ticks (code review R1-P2): a budget-limited tick's `resumeAfter`
//     becomes the next tick's `startAfter`, so an unchanged prefix of members that never leave cannot starve the rest. Held in
//     PROCESS MEMORY (`registerMemberLockInExpiryCron` makes one holder): a restart starts the ring from the lowest id again —
//     at most one budget-limited tick of order, ⛔ correctness (each tick still advances by at least one candidate — except a
//     tick aborted before its first candidate, which starts none and hands back the `startAfter` it was given, Story 3.14a AC7);
//   · the alarms — ONE aggregated line per tick per kind (⛔ one per member per hour): members with no readable lock-in
//     marker (DL7 — they stay in `lock-in` until the record is repaired), failed candidates, candidates whose lock timed out
//     (R2-P5), the budget running out. A scan that throws fails the pg-boss job — that failed job is its signal.
// Two overlapping ticks stay correct (the domain's state guard under the intake key); only their counts double.
// ⛔ Logic here. ⛔ A feature flag (DL5 A — go-live is roster Row 66).

import { member } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import type pg from 'pg';

/** Hourly at :10 IST (DL2 A) — operations policy, overridable via `MEMBER_LOCK_IN_EXPIRY_CRON`. */
export const DEFAULT_LOCK_IN_EXPIRY_CRON = '10 * * * *';
export const LOCK_IN_EXPIRY_TZ = 'Asia/Kolkata';
/** The tick's wall-clock budget — well inside the hour, so a slow tick ends before the next one is due. */
export const LOCK_IN_EXPIRY_BUDGET_MS = 40 * 60 * 1000;
/** Per-candidate waits (`SET LOCAL`): the intake key (a staff check or a claim intake holds it briefly) and one statement. */
export const LOCK_IN_EXPIRY_LOCK_TIMEOUT_MS = 5_000;
export const LOCK_IN_EXPIRY_STATEMENT_TIMEOUT_MS = 30_000;
/** The pool's client-side `query_timeout` (`boot.ts`) — just ABOVE the statement timeout, for a stall the server cannot see. */
export const LOCK_IN_EXPIRY_QUERY_TIMEOUT_MS = LOCK_IN_EXPIRY_STATEMENT_TIMEOUT_MS + 10_000;
/**
 * ⚠ The job's pg-boss expiry, STATED — ABOVE the budget plus one candidate's tail (5 s + a few 30 s statements), so a
 * long tick is never expired (and re-run) while it is still running. Set on BOTH `createQueue` and `schedule`
 * (`createQueue` is `ON CONFLICT DO NOTHING`; `schedule` upserts its options and pg-boss copies them onto each job).
 */
export const LOCK_IN_EXPIRY_EXPIRE_SECONDS = 50 * 60;
/** ⛔ Retry: the next hourly tick IS the retry (every outcome is re-evaluated then); a retry would only overlap it. */
export const LOCK_IN_EXPIRY_RETRY = { retryLimit: 0 } as const;
/** At most this many member ids are named in one aggregated alarm line (the count is always exact). */
const ALARM_ID_SAMPLE = 20;

/** The ring position kept between ticks (R1-P2) — mutated by {@link runMemberLockInExpiryTick} after a tick that returns. */
export interface LockInExpiryProgress {
  startAfter: string | null;
}

export interface LockInExpiryDeps {
  /** The tick's OWN pool (`boot.ts`) — the cross-tenant scan and the per-candidate scope transactions. */
  readonly pool: pg.Pool;
  /** Injectable clock (deterministic tests). */
  readonly now?: () => Date;
  /** Alarm sink — a console stub by default (later-epic observability transport). */
  readonly onAlarm?: (message: string) => void;
  /** Overrides for tests; production passes none. */
  readonly budgetMs?: number;
  readonly lockTimeoutMs?: number;
  readonly statementTimeoutMs?: number;
  /** ⚠ TEST SEAM (the live suites run in parallel) — scope the scan to these Pariwars. Production passes none. */
  readonly pariwarIds?: readonly string[];
  /** The resume point between ticks (R1-P2). Omitted ⇒ every tick starts from the lowest id (the stateless form tests use). */
  readonly progress?: LockInExpiryProgress;
  /** The job's abort signal (R2-P6) — an aborted job starts no further candidate. */
  readonly signal?: AbortSignal;
}

function sample(idsList: readonly string[]): string {
  const head = idsList.slice(0, ALARM_ID_SAMPLE).join(', ');
  return idsList.length > ALARM_ID_SAMPLE ? `${head}, … (+${idsList.length - ALARM_ID_SAMPLE} more)` : head;
}

/**
 * The worker body: one tick, then at most one alarm per kind. Testable in isolation (a controlled `now`). A throw from
 * the SCAN propagates (the job fails; the next hourly tick runs anyway — ⛔ retry); a candidate's failure never does.
 */
export async function runMemberLockInExpiryTick(deps: LockInExpiryDeps): Promise<member.LockInExpiryTickResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const now = deps.now ? deps.now() : new Date();
  const result = await member.runLockInExpiryTick(deps.pool, now, {
    budgetMs: deps.budgetMs ?? LOCK_IN_EXPIRY_BUDGET_MS,
    lockTimeoutMs: deps.lockTimeoutMs ?? LOCK_IN_EXPIRY_LOCK_TIMEOUT_MS,
    statementTimeoutMs: deps.statementTimeoutMs ?? LOCK_IN_EXPIRY_STATEMENT_TIMEOUT_MS,
    ...(deps.pariwarIds ? { pariwarIds: deps.pariwarIds } : {}),
    ...(deps.progress?.startAfter ? { startAfter: deps.progress.startAfter } : {}),
    ...(deps.signal ? { signal: deps.signal } : {}),
  });
  // Only a tick that RETURNED moves the ring (a throw above leaves it where it was).
  if (deps.progress) deps.progress.startAfter = result.resumeAfter;

  if (result.skippedNoClock.length > 0) {
    alarm(
      `[jobs] member-lock-in-expiry: ${result.skippedNoClock.length} member(s) in lock-in have no readable lock-in start record and will stay in lock-in until it is repaired: ${sample(result.skippedNoClock)}`,
    );
  }
  if (result.failed.length > 0) {
    alarm(
      `[jobs] member-lock-in-expiry: ${result.failed.length} member(s) failed this tick and will be retried next tick: ${sample(
        result.failed.map((f) => `${f.memberId} (${f.error})`),
      )}`,
    );
  }
  // R2-P5 — a member whose intake key is held past the lock timeout, tick after tick, never leaves `lock-in`: one aggregated line.
  if (result.skippedLockTimeout.length > 0) {
    alarm(
      `[jobs] member-lock-in-expiry: ${result.skippedLockTimeout.length} member(s) timed out waiting for their lock and will be retried next tick (a member named on every tick has a stuck lock): ${sample(result.skippedLockTimeout)}`,
    );
  }
  if (result.unprocessed.length > 0) {
    alarm(
      `[jobs] member-lock-in-expiry: the tick's time budget ran out — ${result.unprocessed.length} member(s) left for the next tick`,
    );
  }

  getLogger().info(
    {
      component: 'jobs',
      candidates: result.candidates,
      expiredActive: result.expiredActive.length,
      expiredPendingValid: result.expiredPendingValid.length,
      skippedNoClock: result.skippedNoClock.length,
      skippedRaced: result.skippedRaced.length,
      skippedLockTimeout: result.skippedLockTimeout.length,
      failed: result.failed.length,
      unprocessed: result.unprocessed.length,
    },
    'member-lock-in-expiry',
  );
  return result;
}

/** Register the queue, its worker and the hourly cron (IST) with the stated expiry and retry. */
export async function registerMemberLockInExpiryCron(
  boss: QueueClient,
  deps: LockInExpiryDeps,
  opts: { cron?: string; tz?: string } = {},
): Promise<void> {
  // ONE resume-point holder for this process's worker (R1-P2).
  const withProgress: LockInExpiryDeps = { ...deps, progress: deps.progress ?? { startAfter: null } };
  await boss.createQueue(QUEUE_NAMES.MEMBER_LOCK_IN_EXPIRY, { expireInSeconds: LOCK_IN_EXPIRY_EXPIRE_SECONDS });
  await boss.work(QUEUE_NAMES.MEMBER_LOCK_IN_EXPIRY, async (jobs: Job[]) => {
    const result = await runMemberLockInExpiryTick({ ...withProgress, signal: jobs[0]?.signal });
    return {
      jobs: jobs.length,
      candidates: result.candidates,
      expiredActive: result.expiredActive.length,
      expiredPendingValid: result.expiredPendingValid.length,
      skippedNoClock: result.skippedNoClock.length,
      failed: result.failed.length,
    };
  });
  await boss.schedule(
    QUEUE_NAMES.MEMBER_LOCK_IN_EXPIRY,
    opts.cron ?? DEFAULT_LOCK_IN_EXPIRY_CRON,
    {},
    { tz: opts.tz ?? LOCK_IN_EXPIRY_TZ, ...LOCK_IN_EXPIRY_RETRY, expireInSeconds: LOCK_IN_EXPIRY_EXPIRE_SECONDS },
  );
}
