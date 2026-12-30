// The check for a poll's notice that is not finished — Story 7.29 (Task 3; AC 1, 8; `2026-12-30-741` DL1).
//
// The approval of a poll queues its notice once, best effort (apps/api). If that failed, or the job died, nobody noticed. Every 15 minutes this
// looks for the open polls whose notice is not finished and queues the SAME job again. ⛔ It sends nothing by itself: one path sends, and that path
// decides who is still owed the message (`survey-publish.ts`). A job too many is harmless: it finds the poll finished, or held by another run.
//
// It refuses to run on a login that cannot see every row (roster Row 26): it would find nothing due, and say nothing, for ever.

import { randomUUID } from 'node:crypto';

import { type Db, smsDelivery, surveys } from '@twt/domain';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';
import type pg from 'pg';

import type { SurveyPublishPayload } from './survey-publish.js';

export const DEFAULT_SURVEY_NOTICE_SWEEP_CRON = '*/15 * * * *';
export const SURVEY_NOTICE_SWEEP_TZ = 'Asia/Kolkata';

export interface SurveyNoticeSweepDeps {
  /** The BYPASSRLS service pool, and the Drizzle handle on it. */
  readonly pool: pg.Pool;
  readonly db: Db;
  readonly now?: () => Date;
  readonly onAlarm?: (message: string) => void;
  /** The most polls one run queues (tests narrow it). */
  readonly limit?: number;
}

export interface SurveyNoticeSweepResult {
  readonly refused: boolean;
  readonly queued: number;
  readonly failed: number;
}

export async function runSurveyNoticeSweep(deps: SurveyNoticeSweepDeps, boss: Pick<QueueClient, 'send'>): Promise<SurveyNoticeSweepResult> {
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  if (!(await smsDelivery.canReadAcrossPariwars(deps.pool))) {
    alarm('[jobs] survey-notice-sweep: rls_bound_role — the login cannot read across Pariwars (roster Row 26); a poll notice that was lost is NOT being found');
    return { refused: true, queued: 0, failed: 0 };
  }
  const limit = deps.limit ?? surveys.SURVEYS_OWED_NOTICE_MAX;
  const owed = await surveys.listSurveysOwedNotice(deps.db, (deps.now ?? (() => new Date()))(), limit);
  const run = `survey.notice.sweep:${randomUUID()}`;
  let queued = 0;
  let failed = 0;
  for (const { pariwarId, surveyId } of owed) {
    try {
      const envelope: JobEnvelope<SurveyPublishPayload> = { requestId: run, traceId: run, actorId: null, pariwarId, payload: { surveyId } };
      await boss.send(QUEUE_NAMES.SURVEY_PUBLISH, envelope);
      queued += 1;
    } catch (err) {
      failed += 1;
      alarm(`[jobs] survey-notice-sweep: the notice of survey ${surveyId} (pariwar ${pariwarId}) could not be queued; the next check tries again — ${String(err)}`);
    }
  }
  if (owed.length >= limit) {
    alarm(`[jobs] survey-notice-sweep: a full batch of ${limit} polls whose notice is not finished; the rest wait for the next check`);
  }
  return { refused: false, queued, failed };
}

/** ⚠ After `registerSurveyPublishWorker`, which creates the queue that this one sends to. */
export async function registerSurveyNoticeSweepCron(boss: QueueClient, deps: SurveyNoticeSweepDeps, opts: { cron?: string; tz?: string } = {}): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.SURVEY_NOTICE_SWEEP);
  await boss.work(QUEUE_NAMES.SURVEY_NOTICE_SWEEP, { localConcurrency: 1 }, async (jobs: Job[]) => {
    const result = await runSurveyNoticeSweep(deps, boss);
    getLogger().info({ component: 'jobs', jobs: jobs.length, ...result }, 'survey-notice-sweep');
    return result;
  });
  await boss.schedule(QUEUE_NAMES.SURVEY_NOTICE_SWEEP, opts.cron ?? DEFAULT_SURVEY_NOTICE_SWEEP_CRON, {}, { tz: opts.tz ?? SURVEY_NOTICE_SWEEP_TZ });
}
