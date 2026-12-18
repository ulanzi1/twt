// The 5-minute partner-module ARCHIVE sweep — Story 12.6 (`2026-12-04-552` QE1 (A), QE3, QE4, QE9, QE11 (B); 12.1 C2 (a),
// (c); RVD5's archive leg; the under-lock recheck and its second skip: `2026-12-05-553`).
//
// An offer ENDS when its end date passes or its last place goes; this cron records it — the admin's OWN end date and
// capacity, executed (§0 edges 1–2: author). Members never depended on it: the shelf's own rule already hides an offer
// outside its window or out of places (QE10, I1); the sweep makes the record agree. An automatic archive cancels NOTHING
// (`-483` QE22 (A); I5): the lead transport cancels only a WITHDRAWN offer's sends (`trustee_archived`). The activation
// sweep's twin (`module-activation.ts`) — copied, ⛔ "improved" (story TR1).
//
// ── The tick ────────────────────────────────────────────────────────────────────────────────────────
//   1. ⭐ The roster Row 26 guard FIRST (`jobs-db-role`, OPEN): under an RLS-bound (⛔ BYPASSRLS) login the UNSCOPED due scan
//      returns ⛔ row with ⛔ error (TR2). So `smsDelivery.canReadAcrossPariwars(tickPool)` false ⇒ ONE
//      `module_archive.rls_bound_role` alarm and the tick ends.
//   2. `marketplace.selectDueArchiveModules(tickPool)` — the domain's cross-tenant scan at DB `now()` (≤ 500): past-end draft /
//      scheduled / active offers (`valid_until_reached` — it wins when both hold) and active offers at 0 places
//      (`slot_capacity_exhausted`), each only once NONE of its sends is pending (QE11 (B): an archived offer can no longer be
//      withdrawn, and the withdraw is the Trust's stop of a pending send).
//   3. Per candidate, `archiveDueModule` — its OWN audit pairing and transaction:
//      `audit.withCompensatingAudit(auditPool, { intent: 'module.archived', actorId: null, … }, mutate)` where `mutate` is
//      `withPariwarScope(tickPool, pariwarId, (_db, client) => marketplace.archiveModule(client, { actor: 'system', reason }))`
//      — BEGIN (READ COMMITTED) + `setPariwarScope` (⛔ `SET LOCAL ROLE twt_app` — 12.2 G13), COMMITTED inside the callback,
//      i.e. inside `mutate`. ⛔ `closeScopeTx` (apps/api only). Lock the module FIRST, then recheck pending sends in a NEW
//      statement (READ COMMITTED sees a lead that committed while the lock waited; R12.6-1), then call `archiveModule`
//      under that same lock. The unlocked scan alone cannot enforce QE11 (B).
//   An already-archived row (a racing withdraw, or an earlier tick — `ModuleIllegalTransitionError`) is `skipped`
//   (`marketplace.classifyArchiveOutcome`) — thrown inside `mutate`, so it leaves the intent + `module.archived_rolled_back`
//   lines (accepted: the activation precedent; an archived row is never re-selected). A pending send found under the lock
//   is also `skipped`, with the same audit compensation; the scan selects it again only once its sends settle (`-553`: a second
//   skip of the JOB, raised by its own error — ⛔ `classifyArchiveOutcome` is not widened).
//   Anything else — a reason the DB refuses
//   included (unreachable in production: a bug) — is `failed`: logged, the next candidate runs, the next tick retries it.
//
// ── Pools ───────────────────────────────────────────────────────────────────────────────────────────
// ONE dedicated pool for the tick (`max: 3`, built in boot.ts) with worker `localConcurrency: 1` — ⛔ the shared `max: 2`
// jobs pool ([[project_jobs_pool_two_connection_starvation]]). `auditPool` defaults to the tick pool.
//
// ⚠ The access-wrapper gate does ⛔ scan `apps/jobs` (its README says so); this file's audit pairing is pinned by its test.
// ⛔ PII in the audit line or a log: ids, reasons and counts only (I8).

import { createHash } from 'node:crypto';

import { audit, canonicalJsonStringify, marketplace, smsDelivery, withPariwarScope, type Db } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import type pg from 'pg';

/** Every 5 minutes (QE1 (A) — a variance from the epic's "daily", recorded by name in `-552`). */
export const DEFAULT_MODULE_ARCHIVE_CRON = '*/5 * * * *';
export const MODULE_ARCHIVE_TZ = 'Asia/Kolkata';
/** The audit action — equals the event type (12.1 QE3). */
export const MODULE_ARCHIVED_ACTION = 'module.archived';

export interface ModuleArchiveDeps {
  /** The tick's OWN pool (`max: 3`) — the cross-tenant scan and each candidate's scope transaction. */
  readonly pool: pg.Pool;
  /** Where the audit lines are written; defaults to `pool`. */
  readonly auditPool?: pg.Pool;
  /** The alarm sink (the `claim-contact-ladder.ts` shape); defaults to `console.warn`. */
  readonly onAlarm?: (message: string) => void;
}

/** Per-reason counts of the archives one tick made. */
export interface ModuleArchivedByReason {
  readonly valid_until_reached: number;
  readonly slot_capacity_exhausted: number;
}

export interface ModuleArchiveTickResult {
  /** True when the Row 26 guard refused to sweep. */
  readonly refused: boolean;
  readonly selected: number;
  readonly archived: number;
  readonly archivedByReason: ModuleArchivedByReason;
  readonly skipped: number;
  readonly failed: number;
}

function alarmOf(deps: Pick<ModuleArchiveDeps, 'onAlarm'>): (m: string) => void {
  return deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
}

/** A racing lead committed after selection: abort the attempt so the audit intent is compensated. */
class ModuleArchivePendingSendError extends Error {}

/**
 * Archive ONE due module, with the scan's reason, in its own audited transaction. EXPORTED so a test can withdraw a module
 * BETWEEN selection and archive (AC3, RVD5). Never throws: `'archived' | 'skipped' | 'failed'`.
 */
export async function archiveDueModule(
  deps: ModuleArchiveDeps,
  candidate: marketplace.DueArchiveModule,
): Promise<'archived' | 'skipped' | 'failed'> {
  const { pariwarId, moduleId, reason } = candidate;
  try {
    await audit.withCompensatingAudit(deps.auditPool ?? deps.pool, {
      auditIntent: {
        pariwarId,
        actorId: null,
        actorRole: null,
        action: MODULE_ARCHIVED_ACTION,
        resourceLocator: marketplace.moduleResourceLocator(moduleId),
        requestPayloadHash: createHash('sha256')
          .update(canonicalJsonStringify({ module_id: moduleId, reason, trigger: 'module_archive_sweep' }), 'utf8')
          .digest('hex'),
        traceId: null,
      },
      mutate: ({ auditId }) =>
        withPariwarScope(deps.pool, pariwarId, async (_db: Db, client: pg.PoolClient) => {
          await client.query(
            'SELECT module_id FROM marketplace_modules WHERE pariwar_id = $1 AND module_id = $2 FOR UPDATE',
            [pariwarId, moduleId],
          );
          // Keep this a SEPARATE statement after the lock: a query's snapshot is taken BEFORE it waits on a row lock.
          const pending = await client.query<{ pending: boolean }>(
            `SELECT EXISTS (SELECT 1 FROM marketplace_lead_handoffs
              WHERE pariwar_id = $1 AND module_id = $2 AND status IN (${marketplace.PENDING_SEND_STATUS_SQL_LIST})) AS pending`,
            [pariwarId, moduleId],
          );
          if (pending.rows[0]!.pending) throw new ModuleArchivePendingSendError();
          return marketplace.archiveModule(client, { pariwarId, moduleId, auditId, actor: 'system', actorId: null, reason });
        }),
    });
    return 'archived';
  } catch (err) {
    const outcome = err instanceof ModuleArchivePendingSendError ? 'skipped' : marketplace.classifyArchiveOutcome(err);
    if (outcome === 'failed') {
      // The SQLSTATE found by walking `cause` (12.2 review RB6): pg's `DatabaseError.name` is `"error"` and drizzle wraps it,
      // so `err.name` alone says nothing. Ids, the reason and a code only (⛔ the message — it can carry bound values).
      getLogger().error(
        {
          component: 'jobs',
          pariwarId,
          moduleId,
          reason,
          error: err instanceof Error ? err.name : 'unknown',
          sqlstate: marketplace.pgSqlstateOf(err),
        },
        'module-archive: archive failed — the next tick retries it',
      );
    }
    return outcome;
  }
}

/** One sweep: the Row 26 guard, the due scan, then each candidate in turn. */
export async function runModuleArchiveTick(deps: ModuleArchiveDeps): Promise<ModuleArchiveTickResult> {
  const alarm = alarmOf(deps);
  if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
    alarm(
      '[jobs] module-archive: module_archive.rls_bound_role — the pool role cannot read across Pariwars (roster Row 26); ' +
        '⛔ swept — an ended partner offer stays recorded as live until it can (members are unaffected: the shelf hides it)',
    );
    return {
      refused: true,
      selected: 0,
      archived: 0,
      archivedByReason: { valid_until_reached: 0, slot_capacity_exhausted: 0 },
      skipped: 0,
      failed: 0,
    };
  }
  const due = await marketplace.selectDueArchiveModules(deps.pool);
  const archivedByReason = { valid_until_reached: 0, slot_capacity_exhausted: 0 };
  let skipped = 0;
  let failed = 0;
  for (const candidate of due) {
    const outcome = await archiveDueModule(deps, candidate);
    if (outcome === 'archived') archivedByReason[candidate.reason] += 1;
    else if (outcome === 'skipped') skipped += 1;
    else failed += 1;
  }
  const archived = archivedByReason.valid_until_reached + archivedByReason.slot_capacity_exhausted;
  if (due.length > 0) {
    getLogger().info(
      { component: 'jobs', selected: due.length, archived, ...archivedByReason, skipped, failed },
      'module-archive tick',
    );
  }
  return { refused: false, selected: due.length, archived, archivedByReason, skipped, failed };
}

/**
 * Register the archive queue + worker + 5-minute cron (IST). `localConcurrency: 1` — ONE tick at a time on the tick's own pool
 * (pg-boss `^12` hands the handler an ARRAY of jobs).
 */
export async function registerModuleArchiveCron(
  boss: QueueClient,
  deps: ModuleArchiveDeps,
  opts: { cron?: string; tz?: string } = {},
): Promise<void> {
  const cron = opts.cron ?? DEFAULT_MODULE_ARCHIVE_CRON;
  const tz = opts.tz ?? MODULE_ARCHIVE_TZ;
  await boss.createQueue(QUEUE_NAMES.MODULE_ARCHIVE);
  await boss.work(QUEUE_NAMES.MODULE_ARCHIVE, { localConcurrency: 1 }, async (jobs: Job[]) => {
    const result = await runModuleArchiveTick(deps);
    return { jobs: jobs.length, ...result };
  });
  await boss.schedule(QUEUE_NAMES.MODULE_ARCHIVE, cron, {}, { tz });
}
