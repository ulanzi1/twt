// Survey publish fan-out worker — Story 10.15 (Task 10; AC8).
//
// The pg-boss consumer of the `SURVEY_PUBLISH` queue. ONE job shape, queued at the approval and again by the check (Story 7.29).
//
// ⭐ SIMPLER THAN `news-publish.ts`, AND THE DIFFERENCE IS THE DESIGN, NOT AN OMISSION. That worker also PUBLISHES: a scheduled news post has a
// transition to make when its time comes, and its `mode` says whether the job may tell. A survey has neither: it is
// ALREADY `published` when this job is enqueued (a trustee approved it; Story 7.22), and the job starts when it OPENS (`startAfter`); until then
// it simply reads as `scheduled` off that published row — the response window is a pure
// read-time derivation, with no job that opens or closes a poll (AC2). The sending itself is the same for both (`member-notice.ts`).
// ⛔ So this worker NEVER writes to `surveys`. It reads one row and notifies. If you find yourself
// adding a transition here, the design has drifted.
//
// ── The fan-out lives HERE, not in apps/api (the 10.4 crypto-boundary lesson) ─────────────────────
// `resolvePushTargets`/`fanOutAlert` need MEMBER Tier-1 field crypto; apps/jobs has the
// member-field-crypto deps, apps/api's request path carries ADMIN-identity keys
// ([[project_helpdesk_responder_surface_104]]). So the audience resolution + the `alert_published`
// fan-out belong in this worker.
//
// ── ⭐ ONE AUDIENCE AUTHORITY (AC8) ───────────────────────────────────────────────────────────────
// Who is told is `surveys.resolveSurveyAudienceMemberIds`' answer and nothing else. ⛔ Not a parallel SQL filter here.
//
// ── ⭐ A NOTICE THAT IS NOT LOST, AND NEVER SENT TWICE (Story 7.29; `2026-12-30-741` DL1 to DL5, `2026-12-30-744`) ─────────────────
// The sending is `member-notice.ts`, shared with news (Story 10.31): the marks, the retries, one run at a time, and that it is an app notification
// only. This file says what is a poll's own: when its notice is due, who is asked, the words, and the spelling of its keys:
//   · `survey.publish:<alert>:<member>` · `survey.notice.retry:<alert>:<member>` · `survey.notice.run:<poll>` · `survey.notice.done:<poll>`
// The job may run many times for one poll: queued at the approval, and again by `survey-notice-sweep.ts` every 15 minutes until it is finished.

import { createHash } from 'node:crypto';

import { Alert } from '@twt/contracts';
import { ids, surveys, withPariwarScope } from '@twt/domain';
import type { schema } from '@twt/domain';
import type { Locale } from '@twt/i18n';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';

import type { ContributionNotifyDeps } from './contribution-notify.js';
import { MEMBER_NOTICE_RETRY_WINDOW_MS, MEMBER_NOTICE_RUN_BUDGET_MS, noticeCopy, runMemberNotice, truncateNoticeBody } from './member-notice.js';

export { nothingWasSent, PUSH_NOT_SENT_CODES, type PushAnswer } from './member-notice.js';

type SurveyRow = schema.SurveyRow;

/** Namespaced idempotency key for one (survey, member) send — on its own `survey.publish:` prefix so
 *  the family never collides with `news.publish:` / `contribution.notify:` in the shared keyed store. */
function surveyMemberKey(alertId: string, memberId: string): string {
  return `survey.publish:${alertId}:${memberId}`;
}

/** A member a run could NOT reach: told apart from one not yet tried, who comes first. Its presence is all it says. */
function surveyRetryKey(alertId: string, memberId: string): string {
  return `survey.notice.retry:${alertId}:${memberId}`;
}

const surveyRunKey = (surveyId: string): string => `survey.notice.run:${surveyId}`;

/** A run stops by itself after this, between two members; the next check goes on from there. */
export const SURVEY_NOTICE_RUN_BUDGET_MS = MEMBER_NOTICE_RUN_BUDGET_MS;
/** How long members who could not be reached are tried again, from the opening of the poll (DL3). */
export const SURVEY_NOTICE_RETRY_WINDOW_MS = MEMBER_NOTICE_RETRY_WINDOW_MS;
/** The marks outlive the poll by this. */
const MARK_KEPT_AFTER_THE_END_MS = 30 * 24 * 60 * 60 * 1000;

/** The SURVEY_PUBLISH job payload (structurally aligned with apps/api's `SurveyPublishJobPayload`). */
export interface SurveyPublishPayload {
  surveyId: string;
}

export interface SurveyPublishWorkerDeps {
  /** The shipped contribution-notify fan-out deps (BYPASSRLS pool + member Tier-1 crypto + audit). */
  readonly notify: ContributionNotifyDeps;
  /** Injectable clock (tests freeze it). Defaults to a real clock. */
  readonly now?: () => Date;
  /** Failure/observability alarm sink — a console stub by default. */
  readonly onAlarm?: (message: string) => void;
}

/**
 * The PINNED namespace UUID for deterministic survey alert_id derivation (the
 * `ALERT_ID_NAMESPACE_UUID` discipline — a stable id per survey makes the per-member idempotency key
 * stable across a pg-boss redelivery, which is what actually prevents a duplicate send). Distinct
 * from the news/alert/pool namespaces.
 */
const SURVEY_ALERT_ID_NAMESPACE_UUID = '6b3f8d21-9c47-4a15-8e02-7d5a1c9b4e63';
const SURVEY_NS_BYTES = Buffer.from(SURVEY_ALERT_ID_NAMESPACE_UUID.replace(/-/g, ''), 'hex');

function bytesToUuid(buf: Buffer): string {
  const h = buf.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** Derive a deterministic UUIDv5 alert id from the survey id (idempotent across redeliveries). */
export function deriveSurveyAlertId(surveyId: string): string {
  const hash = createHash('sha1').update(Buffer.concat([SURVEY_NS_BYTES, Buffer.from(surveyId, 'utf8')])).digest();
  const bytes = hash.subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // RFC-4122 variant
  return bytesToUuid(bytes);
}

/**
 * Build the `alert_published` Alert for ONE member from a survey (PURE).
 *
 * ⛔ REUSES THE SHIPPED `alert_published` CATEGORY VERBATIM — no new alert variant, no new alert
 * category, no `packages/events` registration, no new event vocabulary (LBD-2/LBD-8). A survey
 * announcement is an announcement; minting a category for it would add a stream nothing else reads.
 *
 * ⚠ The copy is the survey's own title/body — ⛔ never a question, never an option label, and never
 * anything about how anyone has answered. A push that quoted the questionnaire would put authored
 * content into a channel the tone gate reviewed only as a survey surface.
 *
 * In the MEMBER's language (Story 7.29, DL5): `locale` is their own choice, else their Pariwar's.
 */
export function buildSurveyAlert(survey: SurveyRow, memberId: string, now: Date, locale: Locale): Alert {
  const { title, body } = noticeCopy({ en: { title: survey.title, body: survey.body }, hi: { title: survey.titleHi, body: survey.bodyHi } }, locale);
  return Alert.parse({
    alert_id: deriveSurveyAlertId(survey.surveyId),
    pariwar_id: survey.pariwarId,
    member_id: memberId,
    time_critical: false, // a survey invitation is never AR-18 time-critical
    provenance_refs: {},
    created_at: now.toISOString(),
    created_by_actor: 'system',
    alert_category: 'alert_published',
    // ⭐ `opens` (Story 5.15): a tap goes to THIS poll. ⛔ The alert's own id says nothing about it.
    payload_data: { title, body: truncateNoticeBody(body), opens: { resource: 'polls', resource_id: survey.surveyId } },
  });
}

export interface SurveyPublishResult {
  /** The run went through (part of) the audience. */
  readonly notified: boolean;
  /** Why it did not. `not-due`: not open yet, not approved by a trustee, or not for all members. `running`: another run holds the poll. */
  readonly reason?: 'not-found' | 'not-published' | 'ended' | 'not-due' | 'finished' | 'running';
  readonly memberCount?: number;
  /** Members this run sent to, or marked without being certain. */
  readonly told?: number;
  /** Members for whom it is certain that nothing was sent: the next check tries them again, for 24 hours from the opening. */
  readonly toRetry?: number;
  /** Why the run ended before the last member. `poll`: it was stopped, or ended. */
  readonly stopped?: 'budget' | 'settings' | 'poll';
  /** The notice of this poll is finished, by this run. */
  readonly finished?: boolean;
}

function whyNotDue(survey: SurveyRow | null, now: Date): SurveyPublishResult['reason'] | null {
  if (survey === null) return 'not-found';
  if (survey.status !== 'published') return 'not-published';
  if (surveys.deriveSurveyDisplayState(survey, now) === 'expired') return 'ended';
  return surveys.isNoticeDue(survey, now) ? null : 'not-due';
}

/**
 * The worker CORE (pure of pg-boss). Returns a structured result, so tests can assert the no-op arms without a queue.
 *
 * ⚠ A poll whose notice is not due is a clean NO-OP, not an error: a trustee stopped it, it has ended (a job that comes that late would ask members to
 * vote in a poll they can no longer vote in), or its notice is finished.
 */
export async function runSurveyPublish(
  deps: SurveyPublishWorkerDeps,
  payload: SurveyPublishPayload,
  pariwarId: string,
): Promise<SurveyPublishResult> {
  const clock = deps.now ?? (() => new Date());
  const survey = await withPariwarScope(deps.notify.pool, pariwarId, (db) => surveys.getSurvey(db, ids.pariwarId(pariwarId), ids.surveyId(payload.surveyId)));
  const reason = whyNotDue(survey, clock());
  if (survey === null || reason !== null) return { notified: false, reason: reason ?? 'not-found' };

  const { surveyId } = survey;
  const alertId = deriveSurveyAlertId(surveyId);
  const result = await runMemberNotice(
    { notify: deps.notify, clock, ...(deps.onAlarm ? { onAlarm: deps.onAlarm } : {}) },
    {
      job: 'survey-publish',
      subject: 'survey',
      subjectId: surveyId,
      pariwarId: survey.pariwarId,
      memberKey: (memberId) => surveyMemberKey(alertId, memberId),
      retryKey: (memberId) => surveyRetryKey(alertId, memberId),
      runKey: surveyRunKey(surveyId),
      doneKey: surveys.surveyNoticeDoneKey(surveyId),
      retryFrom: survey.validFrom,
      retryFromWords: { since: 'it opened', from: 'its opening' },
      marksUntil: new Date(survey.validUntil.getTime() + MARK_KEPT_AFTER_THE_END_MS),
      // ⚠ No geography: a poll is due only when it is for all members (`isNoticeDue`), and that arm asks for none.
      readAudience: (db, now) => surveys.resolveSurveyAudienceMemberIds(db, survey.pariwarId, survey.audienceScope, survey.audienceScopeValue, { tree: null, now }),
      buildAlert: (memberId, now, locale) => buildSurveyAlert(survey, memberId, now, locale),
      // A trustee may stop the poll, or it may end, while the notice is going out (Story 7.22).
      stillDue: async (db, now) => {
        const current = await surveys.getSurvey(db, survey.pariwarId, surveyId);
        return current !== null && surveys.isNoticeDue(current, now);
      },
    },
  );
  if (!result.notified) return result;
  const { memberCount, told, toRetry, unproven, finished } = result;
  const stopped = result.stopped === 'over' ? 'poll' : result.stopped;
  getLogger().info({ component: 'survey-publish', surveyId, members: memberCount, told, toRetry, unproven, stopped: stopped ?? null, finished }, 'survey-publish run');
  return { notified: true, memberCount, told, toRetry, finished, ...(stopped === undefined ? {} : { stopped }) };
}

/** Register the SURVEY_PUBLISH worker on the pg-boss client (boot.ts wires the deps). */
export async function registerSurveyPublishWorker(boss: QueueClient, deps: SurveyPublishWorkerDeps): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.SURVEY_PUBLISH);
  await boss.work(QUEUE_NAMES.SURVEY_PUBLISH, async (jobs: Job[]) => {
    for (const job of jobs) {
      const env = job.data as JobEnvelope<SurveyPublishPayload>;
      if (!env?.pariwarId || !env.payload?.surveyId) {
        getLogger().error({ component: 'jobs', id: job.id }, 'survey-publish: malformed job envelope — skipping');
        continue;
      }
      await runSurveyPublish(deps, env.payload, env.pariwarId);
    }
  });
}
