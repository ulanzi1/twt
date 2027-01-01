// The check for a news post that is late, or whose members are not all told — Story 10.31 (Task 4; AC 1, 5, 12; `2026-12-31-752` DL2, DL3).
//
// The API queues a post's job once, best effort. If that failed, or the job died, a scheduled post was never published and members were never told, and
// nobody noticed. Every 15 minutes this looks for both and queues the SAME job again. ⛔ It publishes and sends nothing by itself: one path does, and
// that path decides what is still owed (`news-publish.ts`). A job too many is harmless.
//
// A post still to be published goes first (`priority`): ⛔ it must not wait behind the telling of others (F14).
//
// It refuses to run on a login that cannot see every row (roster Row 26): it would find nothing due, and say nothing, for ever.

import { randomUUID } from 'node:crypto';

import { type Db, newsBlog, smsDelivery } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import type { NewsPublishPayload } from './news-publish.js';

export const DEFAULT_NEWS_SWEEP_CRON = '*/15 * * * *';
export const NEWS_SWEEP_TZ = 'Asia/Kolkata';

/** A scheduled post found this late had no job, or its job did not do its work: somebody should know. */
const LATE_MS = 5 * 60_000;

export interface NewsSweepDeps {
  /** The BYPASSRLS service pool, and the Drizzle handle on it. */
  readonly pool: pg.Pool;
  readonly db: Db;
  readonly now?: () => Date;
  readonly onAlarm?: (message: string) => void;
  /** The most posts one run queues (tests narrow it). */
  readonly limit?: number;
}

export interface NewsSweepResult {
  readonly refused: boolean;
  readonly queued: number;
  readonly failed: number;
}

export async function runNewsSweep(deps: NewsSweepDeps, boss: Pick<QueueClient, 'send'>): Promise<NewsSweepResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
    alarm('[jobs] news-sweep: rls_bound_role — the login cannot read across Pariwars (roster Row 26); a news post that was lost is NOT being found');
    return { refused: true, queued: 0, failed: 0 };
  }
  const now = (deps.now ?? (() => new Date()))();
  const limit = deps.limit ?? newsBlog.NEWS_POSTS_OWED_MAX;
  const owed = await newsBlog.listNewsPostsOwed(deps.db, now, limit);
  const run = `news.sweep:${randomUUID()}`;
  let queued = 0;
  let failed = 0;
  for (const { pariwarId, postId, scheduledPublishAt } of owed) {
    const lateMs = scheduledPublishAt === null ? 0 : now.getTime() - scheduledPublishAt.getTime();
    if (lateMs > LATE_MS) {
      alarm(`[jobs] news-sweep: post ${postId} (pariwar ${pariwarId}) should have been published ${Math.floor(lateMs / 60_000)} minutes ago; it is queued again now`);
    }
    try {
      const publishes = scheduledPublishAt !== null;
      const envelope: JobEnvelope<NewsPublishPayload> = { requestId: run, traceId: run, actorId: null, pariwarId, payload: { postId, mode: publishes ? 'scheduled' : 'immediate' } };
      if (publishes) await boss.send(QUEUE_NAMES.NEWS_PUBLISH, envelope, { priority: 1 });
      else await boss.send(QUEUE_NAMES.NEWS_PUBLISH, envelope);
      queued += 1;
    } catch (err) {
      failed += 1;
      alarm(`[jobs] news-sweep: post ${postId} (pariwar ${pariwarId}) could not be queued; the next check tries again — ${String(err)}`);
    }
  }
  if (owed.length >= limit) {
    alarm(`[jobs] news-sweep: a full batch of ${limit} posts that are late or not finished; the rest wait for the next check`);
  }
  return { refused: false, queued, failed };
}

/** ⚠ After `registerNewsPublishWorker`, which creates the queue that this one sends to. */
export async function registerNewsSweepCron(boss: QueueClient, deps: NewsSweepDeps, opts: { cron?: string; tz?: string } = {}): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.NEWS_SWEEP);
  await boss.work(QUEUE_NAMES.NEWS_SWEEP, { localConcurrency: 1 }, async (jobs: Job[]) => {
    const result = await runNewsSweep(deps, boss);
    getLogger().info({ component: 'jobs', jobs: jobs.length, ...result }, 'news-sweep');
    return result;
  });
  await boss.schedule(QUEUE_NAMES.NEWS_SWEEP, opts.cron ?? DEFAULT_NEWS_SWEEP_CRON, {}, { tz: opts.tz ?? NEWS_SWEEP_TZ });
}
