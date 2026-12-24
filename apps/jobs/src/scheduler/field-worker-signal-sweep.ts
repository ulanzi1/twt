// The field-worker PATTERN sweep — Story 13.6 (Task 3; AC1; I1, I4, I7; decision `2026-12-24-628` QE1 A, QE2 A, QE11 A, QE12 A, QE14 A).
//
// Hourly (`'41 * * * *'`, Asia/Kolkata), ONE tick at a time on its OWN pool ([[project_jobs_pool_two_connection_starvation]] — each opened
// row's scope transaction holds one connection while its system audit line commits on another). A tick:
//   1. refuses — ONE `rls_bound_role` alarm — under a login that cannot read across Pariwars (roster Row 26, the 13.1d sweep's guard);
//   2. reads the Pariwars that have a worker who could be swept (`fieldWorker.findSignalPariwars` — bounded; there is ⛔ `pariwars` table);
//   3. per Pariwar, in ITS OWN scoped transaction, reads the (worker, kind) pairs whose numbers crossed a threshold
//      (`attributionCode.findSignalCandidates` — READ-ONLY; it proves the scope with `assertTxBoundScope` and binds `pariwar_id` in every
//      statement — I4);
//   4. per candidate: ONE system audit line (`actorId: null`, `actorRole: 'system'`, action `field_worker.signal_opened`) whose `mutate`
//      opens the pattern in the Pariwar's scope transaction (`fieldWorker.openSignal`). A pattern opened meanwhile (the one-open index — a
//      race only) writes the intent's `_rolled_back` twin and is counted skipped.
// ⭐ I7 — a quiet tick writes NOTHING: the candidate read already excludes a (worker, kind) with an OPEN pattern, and after a review counts
//   only what came after it, so a still-open pattern writes ⛔ audit line and ⛔ twin each hour.
// ⭐⭐ I1 — a pattern NEVER ACTS: this file calls ⛔ lifecycle command (suspend, end, …) by import OR by property access, and writes ⛔
//   `events_log` / `field_workers` row — the signals source fence (`apps/api/tests/unit/field-worker-signals-fence.test.ts`) fails it if it
//   does. It changes ⛔ a code, ⛔ a credit, ⛔ what a member is told; only an officer's own act can (FR-86; `-493` A).
//
// ⭐ THE REACH FENCE (QE11 A; 13.2 C4: *"a reviewed entry in the reach fence's allow-list naming its Pariwar source"*) — this file is the
//   SECOND reviewed `ALLOWED` entry (after the code-SMS sweep). Its NAMED Pariwar source is `fieldWorker.findSignalPariwars` (each id is
//   passed to `withPariwarScope`, and `assertTxBoundScope` re-proves it on the connection). It calls ONE registry function,
//   `findSignalCandidates` (READ-ONLY); ⛔ it allocates, resolves or reads a code.
// ⚠ DELIBERATE (the 13.1d sweep's CR39): the pool's login is the jobs / service login (BYPASSRLS), and `withPariwarScope` sets
//   `app.pariwar_id` WITHOUT dropping to `twt_app` — tenant separation rests on the explicit `pariwar_id` predicate of each statement and
//   the composite FK (the domain's owner-posture legs prove them), ⛔ on RLS. RE-EXAMINE if the login becomes RLS-bound (the guard then
//   refuses every tick) or a statement loses its predicate.
// ⚠ GRANTS (roster Row 76 (c), Row 26): 0246 grants only `twt_app`, and BYPASSRLS does not waive a GRANT check — on the production login
//   this sweep cannot read or write `field_worker_signals` until Row 26 closes or the login is granted them; the alarm then reads `code:42501`.
//
// ⭐ QE14 A — the config (the cron and the five thresholds, QE2 A) is parsed ONCE (`parseFieldWorkerSignalConfig`, called by `boot.ts`). A bad
//   value SKIPS THIS CRON ONLY: ⛔ queue, ⛔ worker, ⛔ schedule, and `boss.unschedule` (pg-boss schedules persist in the database — one left
//   by an earlier deploy would keep enqueueing jobs no worker takes), with ONE `logger.error` alarm; every other job starts. A cron whose
//   FIELD VALUES are bad (`61 * * * *`) is only seen by pg-boss's `schedule` (⛔ a dependency here): ONLY the parser-shaped error it throws
//   (one with ⛔ a SQLSTATE / Node / TLS `code`, ⛔ a fault message, ⛔ a fault in its `cause` or `errors[]` — see `isInfrastructureFault`) is
//   the same skip — ⛔ worker, schedule removed, the same one alarm, ⛔ a throw out of `main()`. A database or network fault (a `code` —
//   SQLSTATE, `E…` incl. `EAI_AGAIN` / `ERR_…`, `CERT_…`; pg's connection / closed-client / ended-pool messages; pg-boss's handler timeout —
//   in the error, its `cause` or any `AggregateError` entry) is ⛔ a bad cron: it is RETHROWN (the process restarts, as every
//   other job's registration does), ⛔ `unschedule` (a valid schedule from an earlier deploy stays), ⛔ the "must be a valid cron" alarm. If `boss.work` throws after a good `schedule`, the schedule is removed (best effort) and the error
//   rethrown — a schedule is never left enqueueing jobs no worker takes. A NAMED departure from `boot.ts`'s throw-on-bad-cron precedent
//   (cost: a mistyped value disables pattern-noticing, silently but for the alarm).

import { createHash, randomUUID } from 'node:crypto';

import { attributionCode, audit, canonicalJsonStringify, fieldWorker, ids, smsDelivery, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import type pg from 'pg';

export const DEFAULT_FIELD_WORKER_SIGNAL_SWEEP_CRON = '41 * * * *';
export const FIELD_WORKER_SIGNAL_SWEEP_TZ = 'Asia/Kolkata';
export const FIELD_WORKER_SIGNAL_OPENED_AUDIT_ACTION = 'field_worker.signal_opened';

export type FieldWorkerSignalThresholds = attributionCode.FieldWorkerSignalThresholds;

/** QE2 A's defaults (BigDev, Task 0.2: "the defaults stated in the question accepted unchanged") — TOLD to the Panel. */
export const DEFAULT_FIELD_WORKER_SIGNAL_THRESHOLDS: FieldWorkerSignalThresholds = {
  manySignupsCount: 20,
  manySignupsWindowHours: 24,
  fewCheckedMin: 20,
  fewCheckedLookbackDays: 90,
  fewCheckedAgeDays: 30,
  fewCheckedPercent: 25,
};

/** The environment names (QE2 A) — `docs/field-worker-anti-fraud.md` lists them. */
export const FIELD_WORKER_SIGNAL_ENV = {
  cron: 'FIELD_WORKER_SIGNAL_SWEEP_CRON',
  manySignupsCount: 'FW_SIGNAL_MANY_SIGNUPS_COUNT',
  manySignupsWindowHours: 'FW_SIGNAL_MANY_SIGNUPS_WINDOW_HOURS',
  fewCheckedMin: 'FW_SIGNAL_FEW_CHECKED_MIN',
  fewCheckedLookbackDays: 'FW_SIGNAL_FEW_CHECKED_LOOKBACK_DAYS',
  fewCheckedAgeDays: 'FW_SIGNAL_FEW_CHECKED_AGE_DAYS',
  fewCheckedPercent: 'FW_SIGNAL_FEW_CHECKED_PERCENT',
} as const;

export type FieldWorkerSignalConfig =
  | { readonly ok: true; readonly cron: string; readonly thresholds: FieldWorkerSignalThresholds }
  | { readonly ok: false; readonly problems: readonly string[] };

/**
 * The ceilings — typo guards, ⛔ policy (the spec says only "integers > 0"; BigDev's defaults sit far below each). Hours: a year of hours
 * (8760). Days: ten years of days (3650). The two COUNTS (`manySignupsCount`, `fewCheckedMin`) have no ceiling of their own beyond the
 * `^\d{1,6}$` shape check in `int`, which bounds them at 999,999 — the typo guard against a stray extra digit; a legitimate count (5000)
 * is accepted. The percent is 1–99 (a rate; 0 would flag no one, 100 everyone).
 */
const HOURS_CEILING = 8760;
const DAYS_CEILING = 3650;
const COUNT_CEILING = 999_999;

/**
 * Parse the cron and the five thresholds ONCE (QE2 A, QE14 A). Every value is optional (the default applies); a PRESENT value must be a
 * decimal integer in range — ⛔ a silent default for a bad one. Ranges: the two counts 1–999999; the window 1–8760 hours; the lookback and
 * the age 1–3650 days; the percent 1–99; the lookback is longer than the age; the cron is five fields (`boot.ts`'s rule) and is returned
 * TRIMMED. `problems` names the variable and the rule, ⛔ echoes a value.
 * ⚠ The cron's FIELD VALUES (`61 * * * *`) are ⛔ checked here — `cron-parser` (pg-boss's own parser) is not a dependency of this package;
 * `registerFieldWorkerSignalSweepCron` catches what `boss.schedule` rejects and turns it into the same one alarm.
 */
export function parseFieldWorkerSignalConfig(env: Readonly<Record<string, string | undefined>>): FieldWorkerSignalConfig {
  const problems: string[] = [];
  const cron = (env[FIELD_WORKER_SIGNAL_ENV.cron] ?? DEFAULT_FIELD_WORKER_SIGNAL_SWEEP_CRON).trim();
  if (!/^(\S+\s+){4}\S+$/.test(cron)) problems.push(`${FIELD_WORKER_SIGNAL_ENV.cron} must be a 5-field cron expression`);
  const int = (key: keyof FieldWorkerSignalThresholds, min: number, max: number): number => {
    const name = FIELD_WORKER_SIGNAL_ENV[key];
    const raw = env[name];
    if (raw === undefined) return DEFAULT_FIELD_WORKER_SIGNAL_THRESHOLDS[key];
    const n = /^\d{1,6}$/.test(raw.trim()) ? Number(raw.trim()) : Number.NaN;
    if (!Number.isInteger(n) || n < min || n > max) {
      problems.push(`${name} must be a whole number from ${String(min)} to ${String(max)}`);
      return DEFAULT_FIELD_WORKER_SIGNAL_THRESHOLDS[key];
    }
    return n;
  };
  const thresholds: FieldWorkerSignalThresholds = {
    manySignupsCount: int('manySignupsCount', 1, COUNT_CEILING),
    manySignupsWindowHours: int('manySignupsWindowHours', 1, HOURS_CEILING),
    fewCheckedMin: int('fewCheckedMin', 1, COUNT_CEILING),
    fewCheckedLookbackDays: int('fewCheckedLookbackDays', 1, DAYS_CEILING),
    fewCheckedAgeDays: int('fewCheckedAgeDays', 1, DAYS_CEILING),
    fewCheckedPercent: int('fewCheckedPercent', 1, 99),
  };
  if (thresholds.fewCheckedLookbackDays <= thresholds.fewCheckedAgeDays) {
    problems.push(`${FIELD_WORKER_SIGNAL_ENV.fewCheckedLookbackDays} must be greater than ${FIELD_WORKER_SIGNAL_ENV.fewCheckedAgeDays}`);
  }
  return problems.length > 0 ? { ok: false, problems } : { ok: true, cron, thresholds };
}

export interface FieldWorkerSignalSweepDeps {
  /** The sweep's OWN pool — a login that can read across Pariwars (roster Row 26). */
  readonly pool: pg.Pool;
  readonly thresholds: FieldWorkerSignalThresholds;
  readonly onAlarm?: (message: string) => void;
  /** Tests only — sweep exactly these Pariwars (⛔ a whole-database tick on a shared test database). */
  readonly pariwarIds?: readonly string[];
}

export interface FieldWorkerSignalSweepTickResult {
  readonly refused: boolean;
  readonly pariwars: number;
  readonly opened: number;
  readonly skipped: number;
  readonly failed: number;
}

function errorName(err: unknown): string {
  return err instanceof Error ? err.name : typeof err;
}

/** The CLASS of a thrown error — a SQLSTATE or Node code, else its name (the 13.1d sweep's `faultClass`). */
function faultClass(err: unknown): string {
  const e = err as { code?: unknown; sqlstate?: unknown } | null | undefined;
  for (const c of [e?.code, e?.sqlstate]) {
    if (typeof c === 'string' && /^[A-Z0-9_]{3,24}$/.test(c)) return `code:${c}`;
  }
  return errorName(err);
}

/** A Postgres SQLSTATE (5 characters), a Node / libuv / OpenSSL code (`E…` — `ECONNRESET`, `EAI_AGAIN`, `ERR_SOCKET_CLOSED`, `ERR_TLS_…`), or a TLS verify code (`CERT_…`, `UNABLE_TO_…`, `DEPTH_ZERO_…`). */
const FAULT_CODE = /^(?:[0-9A-Z]{5}|E[A-Z0-9_]+|(?:CERT|UNABLE_TO|DEPTH_ZERO)_[A-Z0-9_]+)$/;
/** The code-less faults of `pg` / `pg-pool` / pg-boss — matched at the message START (a parser message echoes the operator's value). */
const FAULT_MESSAGE_START =
  /^(?:timeout exceeded when trying to connect|timeout expired|Connection terminated|Query read timeout|handler execution exceeded |Client has encountered a connection error and is not queryable|Client was closed and is not queryable|Cannot use a pool after calling end on the pool)/;

/** ONE error's own shape — its `code`, its `name`, the START of its `message` (no `cause`, no `errors[]`). */
function hasFaultShape(err: unknown): boolean {
  const e = err as { code?: unknown; name?: unknown; message?: unknown } | null | undefined;
  const code = e?.code;
  if (typeof code === 'string' && FAULT_CODE.test(code)) return true;
  if (e?.name === 'TimeoutError') return true;
  return typeof e?.message === 'string' && FAULT_MESSAGE_START.test(e.message);
}

/**
 * True for a DATABASE or NETWORK fault — never the parser-shaped error pg-boss's cron parsing throws (`Constraint error, got value 61 …`
 * carries ⛔ a `code`). A fault: a `code` that is a 5-character Postgres SQLSTATE (`23503`, `57P01`, `42P01`), a Node / libuv / OpenSSL
 * code (`E` + upper-case letters, digits, underscores: `ECONNRESET`, `ETIMEDOUT`, `EAI_AGAIN`, `ERR_SOCKET_CLOSED`, `ERR_TLS_…` — the
 * `ERR_` family is the `E` rule) or a TLS verify code (`CERT_HAS_EXPIRED`, `UNABLE_TO_VERIFY_LEAF_SIGNATURE`, `DEPTH_ZERO_SELF_SIGNED_CERT`);
 * `name: 'TimeoutError'`; or one of the code-less messages of `pg` / `pg-pool` / pg-boss (`timeout exceeded when trying to connect`,
 * `timeout expired`, `Connection terminated`, `Query read timeout`, `handler execution exceeded `, `Client has encountered a connection
 * error and is not queryable`, `Client was closed and is not queryable`, `Cannot use a pool after calling end on the pool`) — matched at
 * the message START, ⛔ anywhere in it (a parser message echoes the operator's value, so a cron containing `timeout expired` is not a fault).
 * The error's `cause` (ONE level) and every entry of an `AggregateError`'s `errors` are read the same way: a fault in ANY of them is a
 * fault (a wrapper that hides the real `code`, a connect that tried several addresses). ⛔ the structural inversion (only a positively
 * parser-shaped error is the skip) — deferred, CR3-W5.
 */
export function isInfrastructureFault(err: unknown): boolean {
  if (hasFaultShape(err)) return true;
  const e = err as { cause?: unknown; errors?: unknown } | null | undefined;
  const nested: unknown[] = [e?.cause, ...(Array.isArray(e?.errors) ? (e.errors as unknown[]) : [])];
  return nested.some(hasFaultShape);
}

/** One tick. It always resolves. */
export async function runFieldWorkerSignalSweepTick(deps: FieldWorkerSignalSweepDeps): Promise<FieldWorkerSignalSweepTickResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  let pariwars: readonly string[];
  try {
    if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
      alarm(
        '[jobs] field-worker-signal-sweep: field_worker_signal.rls_bound_role — the pool role cannot read across Pariwars (roster Row 26); ' +
          '⛔ swept — no pattern is noticed until it can',
      );
      return { refused: true, pariwars: 0, opened: 0, skipped: 0, failed: 0 };
    }
    pariwars = deps.pariwarIds ?? (await fieldWorker.findSignalPariwars(deps.pool));
  } catch (err) {
    alarm(`[jobs] field-worker-signal-sweep: field_worker_signal.sweep_failed:${faultClass(err)} — this tick noticed nothing`);
    return { refused: false, pariwars: 0, opened: 0, skipped: 0, failed: 0 };
  }
  if (pariwars.length >= fieldWorker.SIGNAL_PARIWARS_MAX) {
    alarm(`[jobs] field-worker-signal-sweep: the tick reached its Pariwar bound (${String(fieldWorker.SIGNAL_PARIWARS_MAX)}) — Pariwars past it are not swept`);
  }

  let opened = 0;
  let skipped = 0;
  let failed = 0;
  for (const p of pariwars) {
    const pariwarId = ids.pariwarId(p);
    let candidates: attributionCode.FieldWorkerSignalCandidate[];
    try {
      candidates = await withPariwarScope(deps.pool, pariwarId, async (_db, client) =>
        attributionCode.findSignalCandidates(client, { pariwarId, thresholds: deps.thresholds }),
      );
    } catch (err) {
      failed += 1;
      alarm(`[jobs] field-worker-signal-sweep: a Pariwar's read failed (${faultClass(err)}) — it is read again next tick — pariwar ${pariwarId}`);
      continue;
    }
    if (candidates.length >= attributionCode.SIGNAL_CANDIDATES_MAX) {
      alarm(`[jobs] field-worker-signal-sweep: a Pariwar reached the candidate bound — the rest are read next tick — pariwar ${pariwarId}`);
    }
    for (const c of candidates) {
      const signalId = randomUUID();
      const few = c.kind === 'few_identity_checked';
      try {
        await audit.withCompensatingAudit(deps.pool, {
          auditIntent: {
            pariwarId,
            actorId: null,
            actorRole: 'system',
            action: FIELD_WORKER_SIGNAL_OPENED_AUDIT_ACTION,
            resourceLocator: `field_worker_signal/${signalId}`,
            requestPayloadHash: createHash('sha256')
              .update(canonicalJsonStringify({ signal_id: signalId, field_worker_id: c.fieldWorkerId, kind: c.kind, observed: c.observed, checked: c.checked }), 'utf8')
              .digest('hex'),
            traceId: null,
          },
          mutate: async () =>
            withPariwarScope(deps.pool, pariwarId, async (_db, client) =>
              fieldWorker.openSignal(client, {
                pariwarId,
                signalId,
                fieldWorkerId: c.fieldWorkerId,
                kind: c.kind,
                windowFrom: c.windowFrom,
                windowTo: c.windowTo,
                observed: c.observed,
                checked: c.checked,
                thresholdCount: few ? deps.thresholds.fewCheckedMin : deps.thresholds.manySignupsCount,
                thresholdPercent: few ? deps.thresholds.fewCheckedPercent : null,
              }),
            ),
        });
        opened += 1;
      } catch (err) {
        if (err instanceof fieldWorker.FieldWorkerSignalAlreadyOpenError) {
          skipped += 1;
          continue;
        }
        failed += 1;
        alarm(`[jobs] field-worker-signal-sweep: a pattern could not be opened (${faultClass(err)}) — it is read again next tick — pariwar ${pariwarId}`);
      }
    }
  }
  if (opened + skipped + failed > 0) {
    getLogger().info({ component: 'jobs', pariwars: pariwars.length, opened, skipped, failed, tick: randomUUID() }, 'field-worker-signal-sweep tick');
  }
  return { refused: false, pariwars: pariwars.length, opened, skipped, failed };
}

/**
 * Register the queue + worker + hourly cron (IST), or — QE14 A — when the config is BAD, register NOTHING for this queue, remove any
 * schedule an earlier deploy left (`boss.unschedule`) and raise ONE `logger.error` alarm; every other job is untouched. `localConcurrency: 1`
 * — ONE tick at a time (pg-boss `^12` hands the handler an ARRAY).
 * A `boss.schedule` error is the bad-cron skip ONLY when it is NOT an infrastructure fault (`isInfrastructureFault`); a fault is rethrown —
 * ⛔ unschedule, ⛔ the cron alarm. A `boss.work` failure (after a good `schedule`) removes the schedule best-effort, then rethrows.
 */
export async function registerFieldWorkerSignalSweepCron(
  boss: QueueClient,
  config: FieldWorkerSignalConfig,
  deps: Omit<FieldWorkerSignalSweepDeps, 'thresholds' | 'pariwarIds'>,
  opts: { tz?: string; onError?: (message: string) => void } = {},
): Promise<{ registered: boolean }> {
  const onError = opts.onError ?? ((m: string): void => getLogger().error(m));
  if (!config.ok) {
    let unscheduled = 'removed';
    try {
      await boss.unschedule(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    } catch (err) {
      unscheduled = `could not be removed (${faultClass(err)})`;
    }
    onError(
      `[jobs] field-worker-signal-sweep: NOT STARTED — bad config: ${config.problems.join('; ')}. No pattern is noticed until it is fixed; ` +
        `any earlier schedule ${unscheduled}. Every other job runs.`,
    );
    return { registered: false };
  }
  const tz = opts.tz ?? FIELD_WORKER_SIGNAL_SWEEP_TZ;
  const thresholds = config.thresholds;
  await boss.createQueue(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
  // ⭐ The schedule goes BEFORE the worker: pg-boss parses the cron inside `schedule` (so a semantically bad one — `61 * * * *` — throws
  // HERE, not in `parseFieldWorkerSignalConfig`), and a rejected cron must leave NO worker behind. The queue (idempotent, needed by the
  // schedule's foreign key) is the only thing left. The parser-shaped error `schedule` throws is the same QE14 A skip — ⛔ out of
  // `main()`; a database / network fault is NOT a bad cron and is rethrown (nothing unscheduled, no alarm blaming the operator).
  try {
    await boss.schedule(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP, config.cron.trim(), {}, { tz });
  } catch (err) {
    if (isInfrastructureFault(err)) throw err;
    let unscheduled = 'removed';
    try {
      await boss.unschedule(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    } catch (unscheduleErr) {
      unscheduled = `could not be removed (${faultClass(unscheduleErr)})`;
    }
    onError(
      `[jobs] field-worker-signal-sweep: NOT STARTED — the scheduler rejected ${FIELD_WORKER_SIGNAL_ENV.cron} (${faultClass(err)}); ` +
        `it must be a valid cron expression. No pattern is noticed until it is fixed; any earlier schedule ${unscheduled}. Every other job runs.`,
    );
    return { registered: false };
  }
  try {
    await boss.work(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP, { localConcurrency: 1 }, async (jobs: Job[]) => {
      const result = await runFieldWorkerSignalSweepTick({ ...deps, thresholds });
      return { jobs: jobs.length, ...result };
    });
  } catch (err) {
    // ⛔ a schedule left enqueueing jobs no worker takes: remove it (best effort — the original error is the one that matters), rethrow.
    try {
      await boss.unschedule(QUEUE_NAMES.FIELD_WORKER_SIGNAL_SWEEP);
    } catch {
      // the original error is rethrown below
    }
    throw err;
  }
  return { registered: true };
}
