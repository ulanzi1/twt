// Story 6.43 (code review; DL14, AC10; `2026-12-30-737` Q3) — the retry of a darkened paper's FIRST file, every 15 minutes.
//
// A darkening stores the blacked-out copy, then deletes the first file, which still shows the full Aadhaar number. Where that delete fails, the page's own retry
// needs somebody who may still read the paper, and after the review's last answer NOBODY may. So the retry lives here, with ⛔ reader rule: the delete is already
// owed, and it removes only a file whose darkened copy has taken its place. Deleting a file already gone is harmless (both adapters ignore it).
//
// ⚠ DELIBERATE, both bypasses (checklist family 9): the read CROSSES Pariwars (one job for all of them; it returns ids and a sealed key, nothing a person reads),
// and ⛔ reader rule is asked. RE-EXAMINE WHEN the job starts to delete anything but the first copy of a paper already darkened, or when the jobs login loses
// BYPASSRLS (roster Row 26), or when a hold on deleting family papers is ruled.
//
// A row tried this run is ⛔ tried again this run, so one always-failing row never blocks the rows behind it; a row still waiting a day after its darkening is
// REPORTED. Every run starts again from the oldest, so rows that never leave (erased, or always failing) fill the run's cap once there are that many: a run that
// reaches the cap says so. The jobs login is BYPASSRLS ⇒ one read across the Pariwars, and each record in that row's own scope. ⛔ A key, a member or a claim in a log line.

import type { ClaimDocumentStorage } from '@twt/contracts';
import { bindScopedDb, claim, encryption, ids, member as memberDomain, smsDelivery, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import type { JobsEncryptionDeps } from './deps.js';
import { errorClass } from './sms-delivery-correlator.js';

export const DEFAULT_APPEAL_PAPER_ORIGINAL_SWEEP_CRON = '*/15 * * * *';
export const APPEAL_PAPER_ORIGINAL_SWEEP_TZ = 'Asia/Kolkata';
/** Rows read per query. */
export const APPEAL_PAPER_ORIGINAL_SWEEP_BATCH = 50;
/** The most rows one run touches (the header: a run that reaches it says so). */
export const APPEAL_PAPER_ORIGINAL_SWEEP_RUN_CAP = 500;
/** A first file still stored this long after its darkening is reported. */
export const APPEAL_PAPER_ORIGINAL_STUCK_MS = 24 * 60 * 60 * 1000;

type Storage = Pick<ClaimDocumentStorage, 'delete'>;

export interface AppealPaperOriginalSweepDeps {
  readonly pool: pg.Pool;
  readonly storage: Storage;
  readonly encryption: Pick<JobsEncryptionDeps, 'kms' | 'kekRef'>;
  readonly now?: () => Date;
  /** The report line for a stuck row; defaults to the logger's `error`. */
  readonly alarm?: (line: string) => void;
}

export interface AppealPaperOriginalSweepResult {
  readonly deleted: number;
  readonly failed: number;
  readonly stuck: number;
  /** Rows whose member was erased: the erasure deleted the files itself, and the key that would say which is gone. */
  readonly erased: number;
}

/**
 * The claim-document store this sweep may delete from. ⚠ A PRODUCTION process with ⛔ `CLAIM_DOCUMENT_BUCKET` holds the local-disk fake, where the api's file is
 * ⛔ to be found and "delete" succeeds by finding nothing: the row would say the number is gone while it is stored. There every call is refused (the identity
 * sweep's rule, Story 3.16).
 */
export function appealPaperSweepStorage(env: { readonly CLAIM_DOCUMENT_BUCKET?: string | undefined; readonly NODE_ENV?: string | undefined }, store: Storage): Storage {
  const bucket = env.CLAIM_DOCUMENT_BUCKET?.trim();
  if ((bucket !== undefined && bucket !== '') || env.NODE_ENV?.trim().toLowerCase() !== 'production') return store;
  return {
    async delete() {
      throw new Error('CLAIM_DOCUMENT_BUCKET is not set — no paper is deleted by this process');
    },
  };
}

/** `erased` — ⛔ nothing here to delete and ⛔ nothing to record. */
async function deleteOne(deps: AppealPaperOriginalSweepDeps, row: claim.WaitingAppealPaperOriginal): Promise<'deleted' | 'erased'> {
  const bytes = await encryption.decryptTier1(
    encryption.parseEnvelope(row.originalKeyCiphertext),
    { pariwarId: row.pariwarId, fieldClass: encryption.CLAIM_APPEAL_FAMILY_FIELD_CLASS },
    deps.encryption.kms,
    deps.encryption.kekRef,
  );
  const key = Buffer.from(bytes).toString('utf-8');
  // An erased key names nothing: deleting "it" would record a file as gone that was never touched. The erasure deletes the files itself and logs a failure.
  if (key === memberDomain.ANONYMIZED_SENTINEL) return 'erased';
  if (typeof deps.storage.delete !== 'function') throw new Error('this storage cannot delete');
  await deps.storage.delete(key);
  await withPariwarScope(deps.pool, row.pariwarId, (db) =>
    claim.recordAppealPaperOriginalDeleted(db, {
      pariwarId: ids.pariwarId(row.pariwarId),
      claimCaseId: row.claimCaseId,
      paperId: row.paperId,
      originalKeyCiphertext: row.originalKeyCiphertext,
    }),
  );
  return 'deleted';
}

/** One sweep run. */
export async function runAppealPaperOriginalSweep(deps: AppealPaperOriginalSweepDeps): Promise<AppealPaperOriginalSweepResult> {
  const alarm = deps.alarm ?? ((line: string): void => getLogger().error(line));
  const now = (deps.now ?? (() => new Date()))();
  let deleted = 0;
  let failed = 0;
  let stuck = 0;
  let erased = 0;
  const tried: ids.ClaimAppealPaperId[] = [];
  // Under a login that cannot read across Pariwars (roster Row 26) the read finds nothing, ⛔ an error: say so (the SMS silence check's rule).
  if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
    alarm('[jobs] appeal-paper-original-sweep: appeal_paper.rls_bound_role — ⛔ nothing retried');
    return { deleted, failed, stuck, erased };
  }
  while (tried.length < APPEAL_PAPER_ORIGINAL_SWEEP_RUN_CAP) {
    const client = await deps.pool.connect();
    const batch = await claim
      .selectAppealPaperOriginalsWaiting(bindScopedDb(client), { limit: APPEAL_PAPER_ORIGINAL_SWEEP_BATCH, excludePaperIds: tried })
      .finally(() => client.release());
    if (batch.length === 0) break;
    for (const row of batch) {
      tried.push(row.paperId);
      try {
        if ((await deleteOne(deps, row)) === 'erased') erased += 1;
        else deleted += 1;
      } catch (err) {
        failed += 1;
        if (now.getTime() - row.darkenedAt.getTime() > APPEAL_PAPER_ORIGINAL_STUCK_MS) {
          stuck += 1;
          alarm(
            `[jobs] appeal-paper-original-sweep: paper ${row.paperId} was darkened over a day ago and its first copy is still stored (${errorClass(err)})`,
          );
        }
      }
    }
  }
  if (tried.length >= APPEAL_PAPER_ORIGINAL_SWEEP_RUN_CAP) {
    alarm(
      `[jobs] appeal-paper-original-sweep: appeal_paper.run_cap_reached — ${tried.length} rows tried (${failed} failed, ${erased} erased); any newer waiting row was ⛔ read`,
    );
  }
  return { deleted, failed, stuck, erased };
}

export async function registerAppealPaperOriginalSweepCron(
  boss: QueueClient,
  deps: AppealPaperOriginalSweepDeps,
  opts: { cron?: string; tz?: string } = {},
): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.APPEAL_PAPER_ORIGINAL_SWEEP);
  await boss.work(QUEUE_NAMES.APPEAL_PAPER_ORIGINAL_SWEEP, async (jobs: Job[]) => {
    try {
      const result = await runAppealPaperOriginalSweep(deps);
      getLogger().info({ ...result, component: 'jobs', jobs: jobs.length }, 'appeal-paper-original-sweep');
      return result;
    } catch (err) {
      getLogger().error({ component: 'jobs', errorClass: errorClass(err) }, 'appeal-paper-original-sweep failed'); // ⛔ the message (it can quote a value)
      throw err;
    }
  });
  await boss.schedule(QUEUE_NAMES.APPEAL_PAPER_ORIGINAL_SWEEP, opts.cron ?? DEFAULT_APPEAL_PAPER_ORIGINAL_SWEEP_CRON, {}, {
    tz: opts.tz ?? APPEAL_PAPER_ORIGINAL_SWEEP_TZ,
  });
}
