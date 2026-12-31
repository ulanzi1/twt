// The hourly deletion of registration drafts past day 30, whatever their state, of what a refusal kept — Story 13.9 (Task 6; AC12; I10, I17, I19) — and of
// the photos nobody uses — Story 13.9a (Task 6; AC10; P5, P6).
//
// "30 days, then it and its photos are deleted for good" (`2026-11-27-516` Q2 A). Every read already treats an expired row as gone; this makes it so.
// Each Pariwar's drafts go in one transaction through the ONE remover. One Pariwar's failure is alarmed and the others go on; the next hour tries
// again, without limit. It refuses to run on a login that cannot see every row: it would find nothing due, and say so, for ever.
//
// THE PHOTOS, last: every one that was stored and is doomed (its draft ended, it was replaced, the person's identity went another way), and every one never
// confirmed stored after an hour. The object first, then the row; the longest due first, tried again every hour without limit, never the same one twice in a
// run, so one that always fails holds up nothing; still here a day after it was due ⇒ an alarm. ⚠ A photo not yet stored is not touched in its first hour:
// its upload may still be writing the object, and with the row gone nothing would ever lead to it. It runs whatever any switch says.
// ⛔ Anything in a log line but counts, a photo's id, a Pariwar id and an error's class.

import type { IdentityDocumentStorage } from '@twt/contracts';
import { type ids, registrationDraft as drafts, smsDelivery, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { type Job, QUEUE_NAMES, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import type { JobsEncryptionDeps } from '../deps.js';
import { faultClass } from './field-worker-code-sms.js';

export const DEFAULT_REGISTRATION_DRAFT_PURGE_CRON = '17 * * * *';
export const REGISTRATION_DRAFT_TZ = 'Asia/Kolkata';
/** The most drafts one run deletes; the next hour takes the rest. */
export const REGISTRATION_DRAFT_PURGE_MAX = 5000;
/** Photos read at a time, and the most one run deletes; the next hour takes the rest. */
export const REGISTRATION_DRAFT_PHOTO_BATCH = 50;
export const REGISTRATION_DRAFT_PHOTO_RUN_CAP = 1000;

/** The SQLSTATE where there is one: drizzle wraps the database's error in its own. */
const faultOf = (err: unknown): string => faultClass((err as { cause?: unknown } | null)?.cause ?? err);

export interface RegistrationDraftPurgeDeps {
  readonly pool: pg.Pool;
  /** The identity photos' own bucket — by the one rule the API uses (`resolveIdentityDocumentStorage`). */
  readonly storage: Pick<IdentityDocumentStorage, 'delete'>;
  readonly encryption: Pick<JobsEncryptionDeps, 'kms' | 'kekRef'>;
  readonly onAlarm?: (message: string) => void;
}
export interface RegistrationDraftPurgeResult {
  readonly refused: boolean;
  readonly drafts: number;
  readonly refusals: number;
  readonly failed: number;
  readonly photos: number;
  readonly photosFailed: number;
  readonly photosStuck: number;
}

type PhotoCounts = Pick<RegistrationDraftPurgeResult, 'photos' | 'photosFailed' | 'photosStuck'>;
const NO_PHOTOS: PhotoCounts = { photos: 0, photosFailed: 0, photosStuck: 0 };

export async function runRegistrationDraftPurge(deps: RegistrationDraftPurgeDeps): Promise<RegistrationDraftPurgeResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
    alarm('[jobs] registration-draft-purge: rls_bound_role — the login cannot read across Pariwars (roster Row 26); expired registrations and their photos are NOT being deleted');
    return { refused: true, drafts: 0, refusals: 0, failed: 0, ...NO_PHOTOS };
  }
  const byPariwar = new Map<ids.PariwarId, ids.RegistrationDraftId[]>();
  let deleted = 0;
  let failed = 0;
  // ⚠ Neither this read nor the refusals' delete may stop the photos: a fault that lasts would then keep every ID photo stored, with no alarm of theirs.
  try {
    for (const { pariwarId, draftId } of await drafts.expiredRegistrationDrafts(deps.pool, REGISTRATION_DRAFT_PURGE_MAX)) {
      byPariwar.set(pariwarId, [...(byPariwar.get(pariwarId) ?? []), draftId]);
    }
  } catch (err) {
    failed += 1;
    alarm(`[jobs] registration-draft-purge: the expired registrations could not be read [${faultOf(err)}]; the next run tries again`);
  }
  for (const [pariwarId, due] of byPariwar) {
    try {
      deleted += (await withPariwarScope(deps.pool, pariwarId, (db) => drafts.removeRegistrationDrafts(db, pariwarId, due))).length;
    } catch (err) {
      failed += 1;
      alarm(`[jobs] registration-draft-purge: ${due.length} expired registrations could not be deleted [${faultOf(err)}]; the next run tries again — pariwar ${pariwarId}`);
    }
  }
  let refusals = 0;
  try {
    refusals = await drafts.purgeExpiredRefusals(deps.pool);
  } catch (err) {
    failed += 1;
    alarm(`[jobs] registration-draft-purge: what old refusals kept could not be deleted [${faultOf(err)}]; the next run tries again`);
  }
  return { refused: false, drafts: deleted, refusals, failed, ...(await deletePhotos(deps, alarm)) };
}

async function deletePhotos(deps: RegistrationDraftPurgeDeps, alarm: (m: string) => void): Promise<PhotoCounts> {
  const tried: ids.RegistrationDraftPhotoId[] = [];
  let deleted = 0;
  let failed = 0;
  let stuck = 0;
  while (tried.length < REGISTRATION_DRAFT_PHOTO_RUN_CAP) {
    const due = await drafts.draftPhotosToDelete(deps.pool, { limit: REGISTRATION_DRAFT_PHOTO_BATCH, tried });
    if (due.length === 0) break;
    for (const photo of due) {
      tried.push(photo.photoId);
      try {
        const scoped = <T>(run: (client: pg.PoolClient) => Promise<T>): Promise<T> => withPariwarScope(deps.pool, photo.pariwarId, (_db, client) => run(client));
        // One never confirmed stored is doomed first: an upload that comes back this late is refused, instead of holding a photo whose object has gone.
        if (photo.neverStored && !(await scoped((c) => drafts.doomNeverStoredPhoto(c, photo)))) continue;
        await deps.storage.delete(await drafts.openDraftValue(photo.storageObjectKeyCiphertext, photo, deps.encryption));
        await scoped((c) => drafts.deleteDoomedPhotoRow(c, photo));
        deleted += 1;
      } catch (err) {
        failed += 1;
        if (photo.stuck) {
          stuck += 1;
          alarm(`[jobs] registration-draft-purge: photo ${photo.photoId} should have been deleted over a day ago and is still stored [${faultOf(err)}]; the next run tries again`);
        }
      }
    }
  }
  return { photos: deleted, photosFailed: failed, photosStuck: stuck };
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
