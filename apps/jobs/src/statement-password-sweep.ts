// The daily job that deletes a statement file's password 180 days after it last opened a file — Story 7.19 (AC9; `2026-12-27-681` DL5).
//
// Normally a password goes in the transaction that marks its drive Verified (`alert/settle.ts`). This is for the drive that never is. The
// jobs login is BYPASSRLS ⇒ the first read names the Pariwars, and each delete runs in that Pariwar's own scope. One Pariwar's failure is
// logged and the others go on. ⛔ Nothing of a password in a log line: counts only.

import { bindScopedDb, reconciliation, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import { errorClass } from './sms-delivery-correlator.js';

export const DEFAULT_STATEMENT_PASSWORD_SWEEP_CRON = '40 3 * * *'; // 03:40 IST daily
export const STATEMENT_PASSWORD_SWEEP_TZ = 'Asia/Kolkata';

export interface StatementPasswordSweepDeps {
  readonly pool: pg.Pool;
  readonly now?: () => Date;
}

/** One sweep. */
export async function runStatementPasswordSweep(deps: StatementPasswordSweepDeps): Promise<{ readonly deleted: number; readonly failed: number }> {
  const now = (deps.now ?? (() => new Date()))();
  const client = await deps.pool.connect();
  const pariwarIds = await reconciliation
    .listPariwarsWithUnusedStatementPasswords(bindScopedDb(client), { now })
    .finally(() => client.release());
  let deleted = 0;
  let failed = 0;
  for (const pariwarId of pariwarIds) {
    try {
      deleted += await withPariwarScope(deps.pool, pariwarId, (db) => reconciliation.deleteUnusedStatementPasswords(db, { pariwarId, now }));
    } catch (err) {
      failed += 1;
      getLogger().error({ component: 'jobs', errorClass: errorClass(err) }, 'statement-password-sweep: one Pariwar failed; the next run tries again');
    }
  }
  return { deleted, failed };
}

export async function registerStatementPasswordSweepCron(
  boss: QueueClient,
  deps: StatementPasswordSweepDeps,
  opts: { cron?: string; tz?: string } = {},
): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.STATEMENT_PASSWORD_SWEEP);
  await boss.work(QUEUE_NAMES.STATEMENT_PASSWORD_SWEEP, async (jobs: Job[]) => {
    try {
      const result = await runStatementPasswordSweep(deps);
      getLogger().info({ component: 'jobs', jobs: jobs.length, ...result }, 'statement-password-sweep');
      return result;
    } catch (err) {
      getLogger().error({ component: 'jobs', errorClass: errorClass(err) }, 'statement-password-sweep failed'); // ⛔ the message
      throw err;
    }
  });
  await boss.schedule(QUEUE_NAMES.STATEMENT_PASSWORD_SWEEP, opts.cron ?? DEFAULT_STATEMENT_PASSWORD_SWEEP_CRON, {}, {
    tz: opts.tz ?? STATEMENT_PASSWORD_SWEEP_TZ,
  });
}
