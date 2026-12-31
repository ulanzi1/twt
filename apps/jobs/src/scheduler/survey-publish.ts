// Survey publish fan-out worker — Story 10.15 (Task 10; AC8).
//
// The pg-boss consumer of the `SURVEY_PUBLISH` queue. ONE job shape, queued at the approval and again by the check (Story 7.29).
//
// ⭐ SIMPLER THAN `news-publish.ts`, AND THE DIFFERENCE IS THE DESIGN, NOT AN OMISSION. That worker
// carries a `mode` discriminator and a status-transition arm because a news post has a
// scheduled-publish TRANSITION the worker may have to perform at fire time. A survey has none: it is
// ALREADY `published` when this job is enqueued (a trustee approved it; Story 7.22), and the job starts when it OPENS (`startAfter`); until then
// it simply reads as `scheduled` off that published row — the response window is a pure
// read-time derivation, with no job that opens or closes a poll (AC2).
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
// The job may run many times for one poll: queued at the approval, and again by `survey-notice-sweep.ts` every 15 minutes until the notice is
// FINISHED. Four keys in `idempotency_keys` carry that, and there is no table of its own:
//   · `survey.publish:<alert>:<member>`  this member was told, or it is not certain that they were not. ⚠ It outlives the poll (30 days past its end):
//                                        a mark that the hourly clean-up took away while the poll was open would tell everyone again.
//   · `survey.notice.retry:<alert>:<member>`  a run could NOT reach this member. They have no mark, and come after every member not yet tried, so that
//                                        retries never fill a run ahead of those nobody has tried. After 24 hours they are not tried again.
//   · `survey.notice.run:<poll>`         one run at a time. ⛔ Not what prevents a second message: it can expire under a run that hangs.
//   · `survey.notice.done:<poll>`        finished. The check leaves the poll alone, and a job still in the queue does nothing.
// A member is marked just before THEIR send, ⛔ not all of them at the start: a run that dies leaves out one member, not the rest.
// "Never twice" wins over "surely once" (DL2): a mark is given back only where it is CERTAIN that nothing was sent ({@link nothingWasSent}).
//
// ⛔ ONLY AN APP NOTIFICATION (`-744`): never a member's own WhatsApp, Telegram or SMS, and their mobile number is not read. So this file resolves the
// push targets by itself, and does not call `resolveMemberDeliveryContext`.

import { createHash } from 'node:crypto';

import {
  DEFAULT_PROVIDER_REGISTRY,
  isUnrecoverableTokenRejection,
  PUSH_NOT_PROVISIONED_CODE,
  type Channel,
  type ChannelProvider,
  type SendResult,
} from '@twt/channels';
import { Alert } from '@twt/contracts';
import { deviceToken, idempotency, ids, member as memberDomain, notifications, surveys, withPariwarScope } from '@twt/domain';
import type { schema } from '@twt/domain';
import { DEFAULT_LOCALE, type Locale } from '@twt/i18n';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';

import { fanOutAlert, serializeFanOutResult, type ContributionNotifyDeps } from './contribution-notify.js';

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

const MINUTE_MS = 60_000;
/** How long the run mark holds. ⚠ As long as pg-boss lets a job run before it starts it again. */
const RUN_MARK_SECONDS = 15 * 60;
/** A run stops by itself after this, between two members; the next check goes on from there. ⛔ It never relies on being cut off. */
export const SURVEY_NOTICE_RUN_BUDGET_MS = 10 * MINUTE_MS;
/** How long members who could not be reached are tried again, from the opening of the poll (DL3). */
export const SURVEY_NOTICE_RETRY_WINDOW_MS = 24 * 60 * MINUTE_MS;
/** The marks outlive the poll by this. */
const MARK_KEPT_AFTER_THE_END_SECONDS = 30 * 24 * 60 * 60;
/** How many members are looked up at once. */
const CHUNK = 500;

/**
 * The answers that PROVE the message was not taken: Google's push service refused it, or our side could not sign in to it, so no request was made
 * (`app/invalid-credential`; `-744`'s dated line of 2026-12-31), or has no key at all ({@link PUSH_NOT_PROVISIONED_CODE}, Story 5.15). ⛔ Every other one proves nothing: after a timeout, a network error, an
 * `internal-error` or an unknown code the message may have arrived, and that member is not sent it again (DL2).
 */
export const PUSH_NOT_SENT_CODES: ReadonlySet<string> = new Set([
  'messaging/message-rate-exceeded',
  'messaging/device-message-rate-exceeded',
  'messaging/server-unavailable',
  'messaging/third-party-auth-error',
  'messaging/authentication-error',
  'messaging/mismatched-credential',
  'app/invalid-credential',
  PUSH_NOT_PROVISIONED_CODE,
]);

/** What a push provider answered for ONE phone, or that it threw. */
export type PushAnswer = Pick<SendResult, 'status' | 'detail'> | 'threw';

/** This phone's registration is dead: nothing was sent to it, and nothing ever will be. */
function isGone(answer: PushAnswer): boolean {
  return answer !== 'threw' && answer.status === 'rejected' && isUnrecoverableTokenRejection({ ...answer, channel: 'push', provider: 'fcm', providerMessageId: null });
}

const describeAnswers = (answers: readonly PushAnswer[]): string => answers.map((a) => (a === 'threw' ? a : (a.detail ?? a.status))).join(', ');

/**
 * PURE: is it certain that no phone of this member got the message, and is it worth trying again? Every answer must be a refusal that proves it, and
 * at least one must be a passing one: a member all of whose phones are gone for good is not tried again.
 * ⚠ `rejected` alone proves nothing: the push providers answer it for every failure, also a timeout.
 */
export function nothingWasSent(answers: readonly PushAnswer[]): boolean {
  let passing = false;
  for (const answer of answers) {
    if (answer === 'threw' || answer.status !== 'rejected') return false;
    if (isGone(answer)) continue;
    const code = /^transient:(.*)$/.exec(answer.detail ?? '')?.[1];
    if (code === undefined || !PUSH_NOT_SENT_CODES.has(code)) return false;
    passing = true;
  }
  return passing;
}

type Registry = Readonly<Record<Channel, readonly ChannelProvider[]>>;

/** The same registry, whose push providers also hand each answer to `note`: the fan-out's own result keeps the LAST phone's only. */
function notingPushAnswers(registry: Registry, note: (answer: PushAnswer) => void): Registry {
  return {
    ...registry,
    push: registry.push.map((provider) => ({
      id: provider.id,
      channel: provider.channel,
      scope: provider.scope,
      getStatus: (messageId) => provider.getStatus(messageId),
      async send(rendered, target) {
        try {
          const result = await provider.send(rendered, target);
          note(result);
          return result;
        } catch (err) {
          note('threw');
          throw err;
        }
      },
    })),
  };
}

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

/** Push-body cap — an invitation to answer is a teaser, not the questionnaire. */
const SURVEY_PUSH_BODY_MAX = 240;

/**
 * Cut to `maxLen` code points, the "…" included, and only between two characters as a reader sees them: a Devanagari syllable or an emoji is several
 * code points, and half of one is a different letter.
 */
function truncatePushBody(text: string, maxLen: number): string {
  if (Array.from(text).length <= maxLen) return text;
  let kept = '';
  let length = 0;
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) {
    length += Array.from(segment).length;
    if (length > maxLen - 1) break;
    kept += segment;
  }
  return `${kept}…`;
}

/** The poll's title and text in this language; BOTH in the other one when either is blank. ⛔ A message never mixes two languages (AC 7). */
function noticeCopy(survey: SurveyRow, locale: Locale): { title: string; body: string } {
  const copy = { hi: { title: survey.titleHi ?? '', body: survey.bodyHi ?? '' }, en: { title: survey.title ?? '', body: survey.body ?? '' } };
  const whole = (l: Locale): boolean => copy[l].title.trim() !== '' && copy[l].body.trim() !== '';
  const other: Locale = locale === 'hi' ? 'en' : 'hi';
  return copy[whole(locale) || !whole(other) ? locale : other];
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
  const { title, body } = noticeCopy(survey, locale);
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
    payload_data: { title, body: truncatePushBody(body, SURVEY_PUSH_BODY_MAX), opens: { resource: 'polls', resource_id: survey.surveyId } },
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
  const { pool } = deps.notify;
  // ⚠ The store runs on the job's own clock: a lifetime counted from `valid_until` by one clock and checked by another can be negative.
  const store = idempotency.createKeyedStore(pool, { clock });

  const survey = await withPariwarScope(pool, pariwarId, (db) => surveys.getSurvey(db, ids.pariwarId(pariwarId), ids.surveyId(payload.surveyId)));
  const reason = whyNotDue(survey, clock());
  if (survey === null || reason !== null) return { notified: false, reason: reason ?? 'not-found' };

  const runKey = surveyRunKey(survey.surveyId);
  const startedAt = clock();
  if ((await store.claim(runKey, RUN_MARK_SECONDS)) !== 'acquired') return { notified: false, reason: 'running' };
  try {
    // ⚠ Read UNDER the run mark: read before it, a run could walk a poll that another had finished a moment earlier.
    if ((await store.inspect(surveys.surveyNoticeDoneKey(survey.surveyId)))?.status === 'completed') return { notified: false, reason: 'finished' };
    return await tellAudience(deps, survey, store, clock, startedAt);
  } finally {
    // ⚠ Once it has expired it may be another run's: ⛔ not ours to drop.
    if (clock().getTime() - startedAt.getTime() < RUN_MARK_SECONDS * 1000) {
      await store.release(runKey).catch((err: unknown) => {
        getLogger().warn(`[jobs] survey-publish: the run mark of survey ${survey.surveyId} could not be dropped; it expires by itself — ${String(err)}`);
      });
    }
  }
}

/** Walk the audience once: first those not yet tried, then, during the first 24 hours, those a run could not reach. ⛔ No transaction is open while a message is being sent: the pool has 2 connections. */
async function tellAudience(
  deps: SurveyPublishWorkerDeps,
  survey: SurveyRow,
  store: idempotency.KeyedStore,
  clock: () => Date,
  startedAt: Date,
): Promise<SurveyPublishResult> {
  const { notify } = deps;
  const { pariwarId, surveyId } = survey;
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));
  const scoped = <T>(read: (db: Parameters<Parameters<typeof withPariwarScope<T>>[2]>[0]) => Promise<T>): Promise<T> => withPariwarScope(notify.pool, pariwarId, read);
  const alertId = deriveSurveyAlertId(surveyId);
  const markSeconds = Math.ceil((survey.validUntil.getTime() - startedAt.getTime()) / 1000) + MARK_KEPT_AFTER_THE_END_SECONDS;

  // ⚠ No geography: a poll is due only when it is for all members (`isNoticeDue`), and that arm asks for none.
  const audience: readonly string[] = await scoped((db) =>
    surveys.resolveSurveyAudienceMemberIds(db, pariwarId, survey.audienceScope, survey.audienceScopeValue, { tree: null, now: startedAt }),
  );

  let told = 0;
  let toRetry = 0;
  let firstFault: string | null = null;
  /** Marked, though no answer proves that the message was taken. */
  let unproven = 0;
  let firstUnproven: string | null = null;
  let stopped: SurveyPublishResult['stopped'];
  let languageAlarmed = false;
  let registry: Registry | null = null;
  let answers: PushAnswer[] = [];
  const retryOver = (): boolean => clock().getTime() >= survey.validFrom.getTime() + SURVEY_NOTICE_RETRY_WINDOW_MS;

  /** Nothing reached this member. ⚠ If this cannot be written they only count as not yet tried. */
  const notReached = async (memberId: string): Promise<void> => {
    toRetry += 1;
    await store.claim(surveyRetryKey(alertId, memberId), markSeconds).catch((err: unknown) => {
      getLogger().warn(`[jobs] survey-publish: a member to try again could not be noted (survey ${surveyId}) — ${String(err)}`);
    });
  };

  /** Send to these members, one by one. `false`: the run stops here (`stopped` says why). */
  const tell = async (owed: readonly string[]): Promise<boolean> => {
    if (owed.length === 0) return true;
    const languages = await scoped(async (db) => {
      const known = await memberDomain.readMemberTextLanguages(db, { pariwarId, memberIds: owed });
      if (known !== null) return known;
      if (!languageAlarmed) {
        languageAlarmed = true;
        alarm(`[jobs] survey-publish: pariwar ${pariwarId} has no passport, so no default language; members who never chose get ${DEFAULT_LOCALE} (survey ${surveyId})`);
      }
      // ⚠ No default does not take away the choice a member made.
      return memberDomain.readMemberChosenLanguages(db, { pariwarId, memberIds: owed });
    });

    for (const memberId of owed) {
      if (clock().getTime() - startedAt.getTime() >= SURVEY_NOTICE_RUN_BUDGET_MS) {
        stopped = 'budget';
        return false;
      }
      if (registry === null) {
        // ⭐ Once per run and BEFORE any mark. Loaded inside the fan-out, one fault here would have marked every member told with nothing sent.
        try {
          registry = notingPushAnswers(
            notify.resolveProviders ? await notify.resolveProviders({ pariwarId, category: 'alert_published' }) : DEFAULT_PROVIDER_REGISTRY,
            (answer) => answers.push(answer),
          );
        } catch (err) {
          stopped = 'settings';
          alarm(`[jobs] survey-publish: the channel settings of pariwar ${pariwarId} could not be loaded; nobody is marked and the next check tries again (survey ${surveyId}) — ${String(err)}`);
          return false;
        }
      }

      const key = surveyMemberKey(alertId, memberId);
      let send: { readonly alert: Alert; readonly push: Awaited<ReturnType<typeof notifications.resolvePushTargets>> };
      try {
        const push = await scoped(async (db) => {
          // ⭐ Asked again before each send (Story 7.22): a trustee may stop the poll, or it may end, while the notice is going out. The words being
          // sent may be the very mistake it is stopped for.
          const current = await surveys.getSurvey(db, pariwarId, surveyId);
          if (current === null || !surveys.isNoticeDue(current, clock())) return null;
          return notifications.resolvePushTargets(db, notify.encryption, pariwarId, 'member', memberId);
        });
        if (push === null) {
          stopped = 'poll';
          return false;
        }
        // ⚠ A phone IS registered. None here means that its registration could not be read (a key-service fault): ⛔ not "this member has no phone".
        if (push.length === 0) throw new Error('no registered phone of this member could be read');
        send = { alert: buildSurveyAlert(survey, memberId, startedAt, languages.get(memberId) ?? DEFAULT_LOCALE), push };
        if ((await store.claim(key, markSeconds)) !== 'acquired') continue; // another run took them
      } catch (err) {
        // Nothing was sent, and there is no mark.
        firstFault ??= String(err);
        await notReached(memberId);
        continue;
      }

      answers = [];
      const loaded = registry;
      try {
        const result = await fanOutAlert({ ...notify, resolveProviders: () => Promise.resolve(loaded) }, send.alert, {
          targets: { push: send.push, whatsapp: null, sms: null, telegram: null },
          costToggleEnabled: false,
          lastEngagementAt: null,
        });
        if (nothingWasSent(answers)) {
          firstFault ??= `the push service did not take the message (${describeAnswers(answers)})`;
          await store.release(key).catch((err: unknown) => {
            alarm(`[jobs] survey-publish: the mark of a member who was not told could not be dropped, so they will not be tried again (survey ${surveyId}) — ${String(err)}`);
          });
          await notReached(memberId);
          continue;
        }
        told += 1;
        // Neither taken by one phone, nor every phone gone: an outage looks like this, and ⛔ must not be silent.
        if (!answers.some((a) => a !== 'threw' && a.status === 'accepted') && !(answers.length > 0 && answers.every(isGone))) {
          unproven += 1;
          firstUnproven ??= answers.length === 0 ? 'no phone was sent to' : describeAnswers(answers);
        }
        await store.recordResult(key, serializeFanOutResult(result)).catch((err: unknown) => {
          alarm(`[jobs] survey-publish: a member's result could not be recorded; their mark stands (survey ${surveyId}) — ${String(err)}`);
        });
      } catch (err) {
        // ⛔ The mark stays: the message may have gone (DL2).
        told += 1;
        alarm(`[jobs] survey-publish: the send to member ${memberId} failed and may have gone out; they are not sent it again (survey ${surveyId}) — ${String(err)}`);
      }
    }
    return true;
  };

  /** Members a run could not reach before: after everyone not yet tried. */
  const again: string[] = [];
  for (let from = 0; from < audience.length; from += CHUNK) {
    const chunk = audience.slice(from, from + CHUNK);
    const reachable = await scoped((db) => deviceToken.listMembersWithActiveDevice(db, pariwarId, chunk));
    if (reachable.size === 0) continue;
    // ⚠ By the exact keys, and whatever their state: a mark left `pending` by a run that died is a member who may have been told.
    const { rows } = await notify.pool.query<{ key: string }>('SELECT key FROM idempotency_keys WHERE key = ANY($1::text[])', [
      [...reachable].flatMap((m) => [surveyMemberKey(alertId, m), surveyRetryKey(alertId, m)]),
    ]);
    const found = new Set(rows.map((r) => r.key));
    const owed = chunk.filter((m) => reachable.has(m) && !found.has(surveyMemberKey(alertId, m)));
    again.push(...owed.filter((m) => found.has(surveyRetryKey(alertId, m))));
    if (!(await tell(owed.filter((m) => !found.has(surveyRetryKey(alertId, m)))))) break;
  }
  if (stopped === undefined) {
    if (retryOver()) {
      toRetry += again.length; // certainly not told, and given up
    } else {
      for (let from = 0; from < again.length; from += CHUNK) {
        if (!(await tell(again.slice(from, from + CHUNK)))) break;
      }
    }
  }

  // ⛔ Not when the run stopped: somebody was not tried yet, or the poll is over and the check no longer finds it.
  const finished = stopped === undefined && (toRetry === 0 || retryOver());
  if (unproven > 0) {
    alarm(`[jobs] survey-publish: ${unproven} members may not have been told of survey ${surveyId}: nothing proves it either way, so they are not sent it again. The first: ${firstUnproven ?? 'unknown'}`);
  }
  if (toRetry > 0) {
    const then = retryOver() ? '24 hours have passed since it opened, so they are not tried again' : 'the next check tries them again, for 24 hours from its opening';
    alarm(`[jobs] survey-publish: ${toRetry} members were certainly not told of survey ${surveyId}; ${then}${firstFault === null ? '' : `. The first: ${firstFault}`}`);
  }
  if (finished) await recordFinished(store, surveyId, markSeconds);
  getLogger().info({ component: 'survey-publish', surveyId, members: audience.length, told, toRetry, unproven, stopped: stopped ?? null, finished }, 'survey-publish run');
  return { notified: true, memberCount: audience.length, told, toRetry, finished, ...(stopped === undefined ? {} : { stopped }) };
}

/** ⚠ Two writes. A run that died between them left the key `pending`: `already_claimed` is then no reason to stop. */
async function recordFinished(store: idempotency.KeyedStore, surveyId: string, seconds: number): Promise<void> {
  const key = surveys.surveyNoticeDoneKey(surveyId);
  await store.claim(key, seconds);
  try {
    await store.recordResult(key, { finished: true });
  } catch (err) {
    if ((await store.inspect(key))?.status !== 'completed') throw err; // else another run was first
  }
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
