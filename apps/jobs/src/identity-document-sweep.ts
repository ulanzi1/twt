// Story 3.16 (DL7 (i), (a2), (e); AC 11) — the identity photos' sweep, every 15 minutes:
//   (i)  RETRIES every destroyed row whose OBJECT is not yet deleted (a failed delete after COMMIT, a withdrawal — DL7 (b) leaves
//        its objects here, an erasure's best-effort delete). The backoff is sized in TIME — the cadence itself; ⛔ a flat attempt
//        count — and a row tried this run is ⛔ tried again this run, so one always-failing row never blocks the rows behind it
//        (footgun #68 (a)–(b)); a row still pending a day after it was destroyed is REPORTED. ⚠ DELIBERATE — no death-report check
//        here: the decision to destroy was taken before any report (DL7 Mechanics), and deleting an object whose copy is already
//        destroyed erases nothing a report protects. RE-EXAMINE WHEN the retry starts to delete anything but the object of an
//        ALREADY-destroyed copy, or when `-502` item 3 / `-531` Q4 is superseded so that a report must stop object deletion.
//   (ii) MARKS (a2) `draft_abandoned` and (e) `signup_not_finished` — the selection runs UNLOCKED; each mark is its OWN transaction
//        that takes the intake lock first and re-reads the facts (`sweepMarkIdentityDocumentSet` — footgun #74 (a)); under a
//        standing death report the mark is refused and the copy stays held. Its objects are deleted after COMMIT.
// The jobs login is BYPASSRLS ⇒ every query names `pariwar_id` (footgun #62 (b)); the sweep has its OWN pool (Trap 5). One row's
// failure is logged and the sweep moves on (per-row isolation). ⛔ A key or a member id in a log line.

import type { IdentityDocumentStorage } from '@twt/contracts';
import { bindScopedDb, encryption, ids, kyc, withPariwarScope, type Db } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import type { JobsEncryptionDeps } from './deps.js';
import { errorClass } from './sms-delivery-correlator.js';

export const DEFAULT_IDENTITY_DOCUMENT_SWEEP_CRON = '*/15 * * * *';
export const IDENTITY_DOCUMENT_SWEEP_TZ = 'Asia/Kolkata';
/** Rows read per query. */
export const IDENTITY_DOCUMENT_SWEEP_BATCH = 50;
/** The most rows one run touches in each half — the rest wait 15 minutes. */
export const IDENTITY_DOCUMENT_SWEEP_RUN_CAP = 500;
/** A destroyed row whose object is still not deleted after this long is reported. */
export const IDENTITY_DOCUMENT_OBJECT_STUCK_MS = 24 * 60 * 60 * 1000;

export interface IdentityDocumentSweepDeps {
  readonly pool: pg.Pool;
  readonly storage: Pick<IdentityDocumentStorage, 'delete'>;
  readonly encryption: Pick<JobsEncryptionDeps, 'kms' | 'kekRef'>;
  readonly now?: () => Date;
  /** The report line for a stuck row / a failure; defaults to `console.error`. */
  readonly alarm?: (line: string) => void;
}

export interface IdentityDocumentSweepResult {
  readonly marked: number;
  readonly skipped: number;
  readonly refusedDeathReported: number;
  readonly markFailed: number;
  readonly objectsDeleted: number;
  readonly objectDeleteFailed: number;
  readonly objectsStuck: number;
}

async function decryptKey(serialized: string, pariwarId: string, enc: IdentityDocumentSweepDeps['encryption']): Promise<string> {
  const bytes = await encryption.decryptTier1(
    encryption.parseEnvelope(serialized),
    { pariwarId, fieldClass: encryption.MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS },
    enc.kms,
    enc.kekRef,
  );
  return Buffer.from(bytes).toString('utf-8');
}

/** Delete ONE destroyed row's object and record it (key NULLed). Throws on failure — the caller isolates. */
async function deleteObject(
  deps: IdentityDocumentSweepDeps,
  pariwarId: string,
  documentId: string,
  keyCiphertext: string,
): Promise<void> {
  await deps.storage.delete(await decryptKey(keyCiphertext, pariwarId, deps.encryption));
  await withPariwarScope(deps.pool, pariwarId, (db) =>
    kyc.recordIdentityDocumentObjectDeleted(db, ids.pariwarId(pariwarId), ids.identityDocumentId(documentId)),
  );
}

/** One sweep run: the marks first (their objects deleted at once), then the retries of every object still pending. */
export async function runIdentityDocumentSweep(deps: IdentityDocumentSweepDeps): Promise<IdentityDocumentSweepResult> {
  const alarm = deps.alarm ?? ((line: string): void => getLogger().error(line));
  const now = (deps.now ?? (() => new Date()))();
  let marked = 0;
  let skipped = 0;
  let refusedDeathReported = 0;
  let markFailed = 0;
  let objectsDeleted = 0;
  let objectDeleteFailed = 0;
  let objectsStuck = 0;
  const tried = new Set<string>();

  // ── (ii) the marks — (a2) and (e) — longest-eligible first; a member with a standing death report is ⛔ selected at all
  // (code review R17), so a set the mark can only refuse never fills the window run after run ──
  const candidates = await withPariwarScopeless(deps.pool, (db) =>
    kyc.selectIdentityDocumentSweepCandidates(db, { limit: IDENTITY_DOCUMENT_SWEEP_RUN_CAP }),
  );
  for (const candidate of candidates) {
    let destroyed: readonly kyc.DestroyedCopy[] = [];
    try {
      const result = await withPariwarScope(deps.pool, candidate.pariwarId, (_db, client) =>
        kyc.sweepMarkIdentityDocumentSet(client, candidate),
      );
      if (result.outcome === 'death_reported') refusedDeathReported += 1;
      else if (result.outcome === 'skipped') skipped += 1;
      else {
        marked += 1;
        destroyed = result.destroyed;
      }
    } catch (err) {
      markFailed += 1;
      alarm(`[jobs] identity-document-sweep: a mark failed (${errorClass(err)}) — the next run tries again`);
      continue;
    }
    for (const copy of destroyed) {
      tried.add(copy.documentId);
      try {
        await deleteObject(deps, candidate.pariwarId, copy.documentId, copy.storageObjectKeyCiphertext);
        objectsDeleted += 1;
      } catch (err) {
        objectDeleteFailed += 1;
        alarm(`[jobs] identity-document-sweep: an object delete failed (${errorClass(err)}) — retried in 15 minutes`);
      }
    }
  }

  // ── (i) the retries — oldest first; a row tried this run is ⛔ tried again this run ──
  for (let seen = 0; seen < IDENTITY_DOCUMENT_SWEEP_RUN_CAP; ) {
    const batch = await withPariwarScopeless(deps.pool, (db) =>
      kyc.selectIdentityDocumentObjectRetries(db, {
        limit: IDENTITY_DOCUMENT_SWEEP_BATCH,
        excludeDocumentIds: [...tried].map((d) => ids.identityDocumentId(d)),
      }),
    );
    if (batch.length === 0) break;
    for (const row of batch) {
      seen += 1;
      tried.add(row.documentId);
      try {
        await deleteObject(deps, row.pariwarId, row.documentId, row.storageObjectKeyCiphertext);
        objectsDeleted += 1;
      } catch (err) {
        objectDeleteFailed += 1;
        if (now.getTime() - row.destroyedAt.getTime() > IDENTITY_DOCUMENT_OBJECT_STUCK_MS) {
          objectsStuck += 1;
          alarm(
            `[jobs] identity-document-sweep: document ${row.documentId} has been destroyed for over a day and its photo is still stored (${errorClass(err)})`,
          );
        }
      }
    }
  }

  return { marked, skipped, refusedDeathReported, markFailed, objectsDeleted, objectDeleteFailed, objectsStuck };
}

/**
 * A read across every Pariwar on the BYPASSRLS jobs pool — the selection queries name `pariwar_id` themselves and return it per
 * row (Trap 5); ⛔ a scope is set (there is none to set). ⛔ A write here.
 */
async function withPariwarScopeless<T>(pool: pg.Pool, fn: (db: Db) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    return await fn(bindScopedDb(client));
  } finally {
    client.release();
  }
}

export async function registerIdentityDocumentSweepCron(
  boss: QueueClient,
  deps: IdentityDocumentSweepDeps,
  opts: { cron?: string; tz?: string } = {},
): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.IDENTITY_DOCUMENT_SWEEP);
  await boss.work(QUEUE_NAMES.IDENTITY_DOCUMENT_SWEEP, async (jobs: Job[]) => {
    try {
      const result = await runIdentityDocumentSweep(deps);
      getLogger().info({ ...result, component: 'jobs', jobs: jobs.length }, 'identity-document-sweep');
      return result;
    } catch (err) {
      getLogger().error({ component: 'jobs', errorClass: errorClass(err) }, 'identity-document-sweep failed'); // ⛔ the message (it can quote a value)
      throw err;
    }
  });
  await boss.schedule(QUEUE_NAMES.IDENTITY_DOCUMENT_SWEEP, opts.cron ?? DEFAULT_IDENTITY_DOCUMENT_SWEEP_CRON, {}, {
    tz: opts.tz ?? IDENTITY_DOCUMENT_SWEEP_TZ,
  });
}
