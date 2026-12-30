// Survey publish job producer — Story 10.15 (Task 6; AC8). The apps/api SEND-ONLY enqueuer.
//
// Mirrors `createPgBossNewsPublishEnqueuer`: constructs a send-only pg-boss client + the
// SURVEY_PUBLISH queue, and posts a job carrying the ALS envelope + `{ surveyId }`.
//
// ⛔ THIS FILE NEVER CALLS `boss.work()`. apps/api ENQUEUES; apps/jobs FANS OUT. The reason is the
// 10.4 crypto-boundary lesson ([[project_helpdesk_responder_surface_104]]):
// `resolveMemberDeliveryContext` / `fanOutAlert` resolve MEMBER Tier-1 field crypto, and apps/api's
// request path carries ADMIN-identity keys. A fan-out here would need member key material in the
// admin process.
//
// ⭐ ONE trigger, one job shape (⛔ no `mode`, unlike NEWS_PUBLISH: a survey has no scheduled-publish TRANSITION). Since Story 7.22 the job STARTS AFTER the instant
// the poll opens: sent at the approval, it told members of a poll they could not find yet. pg-boss keeps a delayed job from its start, so a far date is safe.
//
// ⚠ `singletonKey = <surveyId>` only labels the job: the queue is `standard`, which de-duplicates nothing. A second approval is refused by the poll's
// state, and redelivery safety is the WORKER's per-member idempotency claims.

import {
  createQueueClient,
  QUEUE_NAMES,
  stopQueueClient,
  type JobEnvelope,
  type QueueClient,
} from '@twt/queue';

import type { SurveyPublishEnqueuer } from '../../context.js';

/** The SURVEY_PUBLISH job payload (structurally aligned with the apps/jobs worker's own type). */
export interface SurveyPublishJobPayload {
  surveyId: string;
}

export async function createPgBossSurveyPublishEnqueuer(connectionString: string): Promise<SurveyPublishEnqueuer> {
  const boss: QueueClient = createQueueClient(connectionString, { applicationName: 'twt-api' });
  await boss.start();
  await boss.createQueue(QUEUE_NAMES.SURVEY_PUBLISH);

  return {
    async enqueuePublish(input): Promise<void> {
      await boss.send(
        QUEUE_NAMES.SURVEY_PUBLISH,
        {
          requestId: input.requestId,
          pariwarId: input.pariwarId,
          actorId: input.actorId,
          traceId: input.traceId,
          payload: { surveyId: input.surveyId },
        } satisfies JobEnvelope<SurveyPublishJobPayload>,
        { singletonKey: input.surveyId, startAfter: input.startAfter },
      );
    },
    async close(): Promise<void> {
      await stopQueueClient(boss);
    },
  };
}
