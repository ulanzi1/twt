// News/Blog publish worker — Story 10.5 (Task 5), rebuilt by Story 10.31 (`2026-12-31-752`): a news post is never lost.
//
// The pg-boss consumer of the `NEWS_PUBLISH` queue. It does two things, and each goes by the POST's state, ⛔ not by who queued the job:
//   1. PUBLISH a scheduled post whose time has come, however late it is found (DL2). Never before its time, and once.
//   2. TELL its members, by an app notification only (DL0), for 7 days from the publication (DL3).
// A job is queued by the API (`schedule`: delayed until the time; `publish`: at once) and again by `news-sweep.ts`, every 15 minutes, while a post is
// late or its members are not all told. So a job may run many times for one post, and two may run at once.
//
// ── ⭐ `mode` SAYS ONE THING: MAY THIS JOB TELL (F14) ─────────────────────────────────────────────────────────────────────────────
// The jobs of this queue run ONE AT A TIME and telling a large Pariwar may take 10 minutes, so the publication of another Pariwar's post would wait
// behind it. A `scheduled` job therefore never tells: it publishes, queues an `immediate` job at normal priority, and ends. `scheduled` jobs are queued
// with a higher priority, so a publication waits for the one run that is already at work and for nothing else.
//
// ── ⭐ NOT LOST, AND NEVER SENT TWICE ─────────────────────────────────────────────────────────────────────────────────────────────
// The sending is `member-notice.ts`, shared with polls (Story 7.29). The keys of a post:
//   · `news.publish:<alert>:<member>` · `news.notice.retry:<alert>:<member>` · `news.notice.run:<post>` · `news.notice.done:<post>`
// The marks are kept 30 days from the publication and nothing is sent after the first 7, so an old job that fires weeks later tells nobody (F4).
//
// ── The fan-out lives HERE, not in apps/api (the 10.4 crypto-boundary lesson) ─────────────────────────
// Resolving a member's phone needs MEMBER Tier-1 field crypto; apps/jobs has it, apps/api's request path carries ADMIN-identity keys
// ([[project_helpdesk_responder_surface_104]]).
//
// ⛔ No transaction is open while a message is being sent: the jobs pool has 2 connections.

import { createHash } from 'node:crypto';

import { Alert } from '@twt/contracts';
import { audit, geoTree, ids, newsBlog, withPariwarScope } from '@twt/domain';
import type { schema } from '@twt/domain';
import type { Locale } from '@twt/i18n';
import { getLogger } from '@twt/logger';
import { QUEUE_NAMES, type Job, type JobEnvelope, type QueueClient } from '@twt/queue';

import type { ContributionNotifyDeps } from './contribution-notify.js';
import { noticeCopy, runMemberNotice, truncateNoticeBody, type MemberNoticeResult } from './member-notice.js';

type NewsPostRow = schema.NewsPostRow;

/** This member was told of this post, or it is not certain that they were not. On its own prefix in the shared keyed store. */
function newsMemberKey(alertId: string, memberId: string): string {
  return `news.publish:${alertId}:${memberId}`;
}

/** A member a run could NOT reach: told apart from one not yet tried, who comes first. */
function newsRetryKey(alertId: string, memberId: string): string {
  return `news.notice.retry:${alertId}:${memberId}`;
}

const newsRunKey = (postId: string): string => `news.notice.run:${postId}`;

/** The marks are kept this long from the publication (DL3). ⚠ Far past `NEWS_NOTICE_WINDOW_MS`, the last moment at which anything is sent. */
const MARKS_KEPT_MS = 30 * 24 * 60 * 60 * 1000;

/** The NEWS_PUBLISH job payload (structurally aligned with apps/api's `NewsPublishJobPayload`). */
export interface NewsPublishPayload {
  postId: string;
  /** `scheduled`: this job publishes and hands the telling on. `immediate`: this job may tell. */
  mode: 'immediate' | 'scheduled';
}

export interface NewsPublishWorkerDeps {
  /** The shipped contribution-notify fan-out deps (BYPASSRLS pool + member Tier-1 crypto + audit). */
  readonly notify: ContributionNotifyDeps;
  /** Where a `scheduled` job queues the telling. Without it that job tells at once. */
  readonly queue?: Pick<QueueClient, 'send'>;
  /** Injectable clock (tests freeze it). Defaults to a real clock. */
  readonly now?: () => Date;
  /** Failure/observability alarm sink — a console stub by default. */
  readonly onAlarm?: (message: string) => void;
}

/**
 * The PINNED namespace UUID for deterministic news alert_id derivation (the `ALERT_ID_NAMESPACE_UUID`
 * discipline — a stable id per post makes the `announcements/:alert_id` deep link + any future
 * idempotency stable across a pg-boss redelivery). Distinct from the alert/pool namespaces.
 */
const NEWS_ALERT_ID_NAMESPACE_UUID = 'f2a9c1d4-3e57-4b80-9c6a-1d8e0b5a2f93';
const NEWS_NS_BYTES = Buffer.from(NEWS_ALERT_ID_NAMESPACE_UUID.replace(/-/g, ''), 'hex');

function bytesToUuid(buf: Buffer): string {
  const h = buf.toString('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** Derive a deterministic UUIDv5 alert id from the post id (idempotent across redeliveries). */
export function deriveNewsAlertId(postId: string): string {
  const hash = createHash('sha1').update(Buffer.concat([NEWS_NS_BYTES, Buffer.from(postId, 'utf8')])).digest();
  const bytes = hash.subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // RFC-4122 variant
  return bytesToUuid(bytes);
}

/**
 * Build the `alert_published` Alert for ONE member from a post (PURE), in the member's language (`-752` DL6): `locale` is their own choice, else their
 * Pariwar's. Reuses the SHIPPED `alert_published` category verbatim (no new category).
 *
 * ⛔ No `opens`: the app has no page for news (F6), so a tap opens Home (Story 5.15, DL7). Row `10-32` builds the page and adds the value.
 */
export function buildNewsAlert(post: NewsPostRow, memberId: string, now: Date, locale: Locale): Alert {
  const { title, body } = noticeCopy({ en: { title: post.title, body: post.bodyMarkdown }, hi: { title: post.titleHi, body: post.bodyMarkdownHi } }, locale);
  return Alert.parse({
    alert_id: deriveNewsAlertId(post.postId),
    pariwar_id: post.pariwarId,
    member_id: memberId,
    time_critical: false, // a News/Blog announcement is never AR-18 time-critical
    provenance_refs: {},
    created_at: now.toISOString(),
    created_by_actor: 'system',
    alert_category: 'alert_published',
    payload_data: { title, body: truncateNoticeBody(body) },
  });
}

type Told = Extract<MemberNoticeResult, { notified: true }>;

export interface NewsPublishResult {
  /** The post is published, by this run or before it. */
  readonly published: boolean;
  /** THIS run published it. */
  readonly publishedNow?: true;
  /**
   * Why this run told nobody. `not-scheduled` / `not-published`: the post is not published, and its time has not come (or it was never scheduled).
   * `not-due`: published, and nobody is to be told (any more). `handed-on`: an `immediate` job was queued for it. `running`: another run holds the post.
   */
  readonly reason?: 'not-scheduled' | 'not-published' | 'not-found' | 'not-due' | 'handed-on' | MemberNoticeReason;
  readonly memberCount?: number;
  readonly told?: number;
  readonly toRetry?: number;
  readonly stopped?: Told['stopped'];
  readonly finished?: boolean;
}
type MemberNoticeReason = Extract<MemberNoticeResult, { notified: false }>['reason'];

/** The worker CORE (pure of pg-boss). Returns a structured result, so tests can assert the no-op arms without a queue. */
export async function runNewsPublish(
  deps: NewsPublishWorkerDeps,
  payload: NewsPublishPayload,
  pariwarId: string,
  trace: { readonly requestId: string; readonly traceId: string } = { requestId: `news.publish:${payload.postId}`, traceId: `news.publish:${payload.postId}` },
): Promise<NewsPublishResult> {
  const clock = deps.now ?? (() => new Date());
  const alarm = deps.onAlarm ?? ((m: string): void => getLogger().warn(m));

  const { post, publishedNow } = await publishIfDue(deps, payload.postId, pariwarId, clock);
  if (post === null) return { published: false, reason: 'not-found' };
  if (publishedNow) await recordPublication(deps, post, trace.traceId, alarm);
  if (post.status !== 'published' || post.publishedAt === null) {
    return { published: false, reason: payload.mode === 'scheduled' ? 'not-scheduled' : 'not-published' };
  }
  const done = { published: true, ...(publishedNow ? { publishedNow } : {}) } as const;
  if (!newsBlog.isNewsNoticeDue(post, clock())) return { ...done, reason: 'not-due' };

  // ⭐ F14: make way for the next publication. ⚠ Also when it was published already: a post's own job and one from the check can both come.
  if (payload.mode === 'scheduled' && deps.queue !== undefined) {
    try {
      const envelope: JobEnvelope<NewsPublishPayload> = { ...trace, actorId: null, pariwarId, payload: { postId: post.postId, mode: 'immediate' } };
      await deps.queue.send(QUEUE_NAMES.NEWS_PUBLISH, envelope);
      return { ...done, reason: 'handed-on' };
    } catch (err) {
      alarm(`[jobs] news-publish: the telling of post ${post.postId} could not be queued, so this run tells its members — ${String(err)}`);
    }
  }

  const result = await tellMembers(deps, post, post.publishedAt, clock);
  if (!result.notified) return { ...done, reason: result.reason };
  const { memberCount, told, toRetry, unproven, stopped, finished } = result;
  if (finished && memberCount === 0 && post.audienceScope === 'state') {
    alarm(`[jobs] news-publish: post ${post.postId} is for the state "${post.audienceScopeValue ?? ''}" and reached nobody: no member is posted there, or the name is not the one in the published geography`);
  }
  getLogger().info({ component: 'news-publish', postId: post.postId, members: memberCount, told, toRetry, unproven, stopped: stopped ?? null, finished }, 'news-publish run');
  return { ...done, memberCount, told, toRetry, finished, ...(stopped === undefined ? {} : { stopped }) };
}

/** Publish the post if it is scheduled and its time has come; either way, how it stands now. */
async function publishIfDue(
  deps: NewsPublishWorkerDeps,
  postId: string,
  pariwarId: string,
  clock: () => Date,
): Promise<{ readonly post: NewsPostRow | null; readonly publishedNow: boolean }> {
  const read = (publish: boolean) =>
    withPariwarScope(deps.notify.pool, pariwarId, async (db) => {
      const post = await newsBlog.getPost(db, ids.pariwarId(pariwarId), ids.newsPostId(postId));
      if (!publish || post === null || !newsBlog.isScheduledPostDue(post, clock())) return { post, publishedNow: false };
      return { post: await newsBlog.publish(db, post.pariwarId, post.postId, clock()), publishedNow: true };
    });
  try {
    return await read(true);
  } catch (err) {
    if (!(err instanceof newsBlog.NewsPostStateError)) throw err;
    return read(false); // another run, or an admin, published it first
  }
}

/** The audit line of a publication by the system (FR-51, AC 4), after its COMMIT. ⛔ No name and no words of the post in it; a fault is no reason to stop. */
async function recordPublication(deps: NewsPublishWorkerDeps, post: NewsPostRow, traceId: string, alarm: (m: string) => void): Promise<void> {
  const action = 'news.published';
  try {
    await audit.writeAuditEntry(deps.notify.pool, {
      pariwarId: post.pariwarId,
      actorId: null,
      actorRole: null,
      action,
      resourceLocator: newsBlog.newsResourceLocator(post.postId),
      requestPayloadHash: createHash('sha256').update(`${action}:${post.postId}`, 'utf8').digest('hex'),
      responseStatus: 200,
      traceId,
    });
  } catch (err) {
    alarm(`[jobs] news-publish: post ${post.postId} was published, but its audit line could not be written — ${String(err)}`);
  }
}

function tellMembers(deps: NewsPublishWorkerDeps, post: NewsPostRow, publishedAt: Date, clock: () => Date): Promise<MemberNoticeResult> {
  const { pariwarId, postId } = post;
  const alertId = deriveNewsAlertId(postId);
  return runMemberNotice(
    { notify: deps.notify, clock, ...(deps.onAlarm ? { onAlarm: deps.onAlarm } : {}) },
    {
      job: 'news-publish',
      subject: 'post',
      subjectId: postId,
      pariwarId,
      memberKey: (memberId) => newsMemberKey(alertId, memberId),
      retryKey: (memberId) => newsRetryKey(alertId, memberId),
      runKey: newsRunKey(postId),
      doneKey: newsBlog.newsNoticeDoneKey(postId),
      retryFrom: publishedAt,
      retryFromWords: { since: 'its publication', from: 'its publication' },
      marksUntil: new Date(publishedAt.getTime() + MARKS_KEPT_MS),
      readAudience: async (db, now) => {
        // ⭐ The geography is loaded ONCE, on the scoped read of the audience, and only for a post for one state. ⛔ The tree and the instant travel
        // together (Story 1.19). No published tree ⇒ `null` ⇒ nobody: ⛔ never a fallback to all members (ADR-0038).
        const tree = post.audienceScope === 'state' ? await geoTree.loadGeoTree(db, pariwarId, now) : null;
        return newsBlog.resolveAudienceMemberIds(db, pariwarId, post.audienceScope, post.audienceScopeValue, undefined, { tree, now });
      },
      buildAlert: (memberId, now, locale) => buildNewsAlert(post, memberId, now, locale),
      stillDue: async (db, now) => {
        const current = await newsBlog.getPost(db, pariwarId, postId);
        return current !== null && newsBlog.isNewsNoticeDue(current, now);
      },
    },
  );
}

/** Register the NEWS_PUBLISH worker on the pg-boss client (boot.ts wires the deps). It queues the telling on the same client. */
export async function registerNewsPublishWorker(boss: QueueClient, deps: NewsPublishWorkerDeps): Promise<void> {
  await boss.createQueue(QUEUE_NAMES.NEWS_PUBLISH);
  await boss.work(QUEUE_NAMES.NEWS_PUBLISH, async (jobs: Job[]) => {
    for (const job of jobs) {
      const env = job.data as JobEnvelope<NewsPublishPayload>;
      if (!env?.pariwarId || !env.payload?.postId) {
        getLogger().error({ component: 'jobs', id: job.id }, 'news-publish: malformed job envelope — skipping');
        continue;
      }
      await runNewsPublish({ queue: boss, ...deps }, env.payload, env.pariwarId, { requestId: env.requestId, traceId: env.traceId });
    }
  });
}
