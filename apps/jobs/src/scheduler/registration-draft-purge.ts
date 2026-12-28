// The hourly deletion of registration drafts past day 30, whatever their state, and of what a refusal kept — Story 13.9 (Task 6; AC12; I10, I17, I19).
//
// "30 days, then it and its photos are deleted for good" (`2026-11-27-516` Q2 A). Every read already treats an expired row as gone; this makes it so.
// Each Pariwar's drafts go in one transaction through the ONE remover. One Pariwar's failure is alarmed and the others go on; the next hour tries
// again, without limit. It refuses to run on a login that cannot see every row: it would find nothing due, and say so, for ever.
// ⛔ Anything in a log line but counts, a Pariwar id and an error's class.

import { type ids, registrationDraft as drafts, smsDelivery, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { type Job, QUEUE_NAMES, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import { faultClass } from './field-worker-code-sms.js';

export const DEFAULT_REGISTRATION_DRAFT_PURGE_CRON = '17 * * * *';
export const REGISTRATION_DRAFT_TZ = 'Asia/Kolkata';
/** The most drafts one run deletes; the next hour takes the rest. */
export const REGISTRATION_DRAFT_PURGE_MAX = 5000;

/** The SQLSTATE where there is one: drizzle wraps the database's error in its own. */
const faultOf = (err: unknown): string => faultClass((err as { cause?: unknown } | null)?.cause ?? err);

export interface RegistrationDraftPurgeDeps {
  readonly pool: pg.Pool;
  readonly onAlarm?: (message: string) => void;
}
export interface RegistrationDraftPurgeResult {
  readonly refused: boolean;
  readonly drafts: number;
  readonly refusals: number;
  readonly failed: number;
}

export async function runRegistrationDraftPurge(deps: RegistrationDraftPurgeDeps): Promise<RegistrationDraftPurgeResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
    alarm('[jobs] registration-draft-purge: rls_bound_role — the login cannot read across Pariwars (roster Row 26); expired registrations are NOT being deleted');
    return { refused: true, drafts: 0, refusals: 0, failed: 0 };
  }
  const byPariwar = new Map<ids.PariwarId, ids.RegistrationDraftId[]>();
  for (const { pariwarId, draftId } of await drafts.expiredRegistrationDrafts(deps.pool, REGISTRATION_DRAFT_PURGE_MAX)) {
    byPariwar.set(pariwarId, [...(byPariwar.get(pariwarId) ?? []), draftId]);
  }
  let deleted = 0;
  let failed = 0;
  for (const [pariwarId, due] of byPariwar) {
    try {
      deleted += (await withPariwarScope(deps.pool, pariwarId, (db) => drafts.removeRegistrationDrafts(db, pariwarId, due))).length;
    } catch (err) {
      failed += 1;
      alarm(`[jobs] registration-draft-purge: ${due.length} expired registrations could not be deleted [${faultOf(err)}]; the next run tries again — pariwar ${pariwarId}`);
    }
  }
  return { refused: false, drafts: deleted, refusals: await drafts.purgeExpiredRefusals(deps.pool), failed };
}

export async function registerRegistrationDraftPurgeCron(boss: QueueClient, deps: RegistrationDraftPurgeDeps, opts: { cron?: string; tz?: string } = {}): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.REGISTRATION_DRAFT_PURGE);
  await boss.work(QUEUE_NAMES.REGISTRATION_DRAFT_PURGE, { localConcurrency: 1 }, async (jobs: Job[]) => {
    try {
      const result = await runRegistrationDraftPurge(deps);
      getLogger().info({ component: 'jobs', jobs: jobs.length, ...result }, 'registration-draft-purge');
      return result;
    } catch (err) {
      (deps.onAlarm ?? ((m: string): void => getLogger().warn(m)))(`[jobs] registration-draft-purge failed [${faultOf(err)}]; the next run tries again`);
      throw err;
    }
  });
  await boss.schedule(QUEUE_NAMES.REGISTRATION_DRAFT_PURGE, opts.cron ?? DEFAULT_REGISTRATION_DRAFT_PURGE_CRON, {}, { tz: opts.tz ?? REGISTRATION_DRAFT_TZ });
}
