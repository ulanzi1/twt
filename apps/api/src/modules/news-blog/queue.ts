// News/Blog publish job producer — Story 10.5 (Task 4/5). The apps/api send-only enqueuer.
//
// Mirrors `createPgBossReconciliationMatchEnqueuer`: constructs a send-only pg-boss client + the
// NEWS_PUBLISH queue, and posts a job carrying the ALS envelope + `{ postId, mode }`. `singletonKey =
// "<postId>:<mode>"` only labels the job: the queue is `standard`, which de-duplicates nothing. A second job for a post is harmless,
// because the post's state lets it be published once and a mark per member lets each be told once (apps/jobs `news-publish.ts`).
// The DELAYED (`startAfter`) form is used for the scheduled trigger, with `priority: 1`: a publication must not wait behind the telling
// of other posts (Story 10.31, F14). A job that could not be queued, or died, is queued again by apps/jobs `news-sweep.ts`.
// The apps/jobs worker consumes it (NEVER `boss.work()` here): the sending needs member Tier-1 crypto (the 10.4 lesson).

import {
  createQueueClient,
  QUEUE_NAMES,
  stopQueueClient,
  type JobEnvelope,
  type QueueClient,
} from '@twt/queue';

import type { NewsPublishEnqueuer } from '../../context.js';

/** The NEWS_PUBLISH job payload (structurally aligned with the apps/jobs worker's `NewsPublishPayload`). */
export interface NewsPublishJobPayload {
  postId: string;
  mode: 'immediate' | 'scheduled';
}

export async function createPgBossNewsPublishEnqueuer(connectionString: string): Promise<NewsPublishEnqueuer> {
  const boss: QueueClient = createQueueClient(connectionString, { applicationName: 'twt-api' });
  await boss.start();
  await boss.createQueue(QUEUE_NAMES.NEWS_PUBLISH);

  return {
    async enqueuePublish(input): Promise<void> {
      await boss.send(
        QUEUE_NAMES.NEWS_PUBLISH,
        {
          requestId: input.requestId,
          pariwarId: input.pariwarId,
          actorId: input.actorId,
          traceId: input.traceId,
          payload: { postId: input.postId, mode: input.mode },
        } satisfies JobEnvelope<NewsPublishJobPayload>,
        // The scheduled trigger delays until `startAfter` and then goes first (see the header note).
        input.mode === 'scheduled' && input.at
          ? { singletonKey: `${input.postId}:scheduled`, startAfter: input.at, priority: 1 }
          : { singletonKey: `${input.postId}:immediate` },
      );
    },
    async close(): Promise<void> {
      await stopQueueClient(boss);
    },
  };
}
