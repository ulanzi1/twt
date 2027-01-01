// A Pariwar with members who have phones, and a push service that answers what a test tells it — Story 7.29 (polls), Story 10.31 (news).
//
// ⚠ Every instant is RELATIVE to the real clock: the marks carry the job's clock, and their clean-up runs on the database's.
// ⚠ Every Pariwar here is new and its rows are committed: exact counts are per Pariwar.

import { randomUUID } from 'node:crypto';

import { createAuditPort, createRenderedMessageHash, type ChannelProvider, type SendResult } from '@twt/channels';
import { encryption, geoTree, ids, newsBlog, schema, surveys, withPariwarScope, type CreatedDb } from '@twt/domain';
import { sql } from 'drizzle-orm';

import type { ContributionNotifyDeps } from '../src/scheduler/contribution-notify.js';
import { deriveNewsAlertId, runNewsPublish, type NewsPublishPayload, type NewsPublishResult, type NewsPublishWorkerDeps } from '../src/scheduler/news-publish.js';
import { deriveSurveyAlertId, runSurveyPublish, type SurveyPublishResult } from '../src/scheduler/survey-publish.js';

export const HOUR = 3_600_000;
export const DAY = 24 * HOUR;
/** `ms` from now. */
export const from = (ms: number): Date => new Date(Date.now() + ms);

const ACTOR = ids.userId('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
/** ⚠ Not the writer: nobody approves their own poll (0272's CHECK). */
const TRUSTEE = ids.userId('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
const FAKE = encryption.createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
const REF: encryption.KmsKeyRef = { resourceName: 'fake/survey-notice-test' };
export const enc = { kms: FAKE, kekRef: REF, hmacKeyRef: REF };

/** What the push service does with one message: an answer (`rejected` carries its detail), or a throw. */
export type Answer = 'accepted' | 'throws' | `transient:${string}` | `unrecoverable_token:${string}`;
export interface Sent {
  readonly channel: string;
  readonly address: string;
  readonly title: string | null;
  readonly body: string;
  readonly deepLink: string | null;
}

export function world(created: CreatedDb) {
  const { pool } = created;
  const pariwarId = randomUUID();
  /** Everything that reached a provider, of any channel, taken or not. */
  const sent: Sent[] = [];
  const alarms: string[] = [];
  /** Phone → what the service answers. Anything not named is accepted. */
  const answers = new Map<string, Answer>();
  /** Runs inside each send, before the answer. */
  const hooks: { onSend?: (address: string) => Promise<unknown> | unknown; settings?: () => void; decrypts: number } = { decrypts: 0 };

  const provider = (id: ChannelProvider['id'], channel: ChannelProvider['channel']): ChannelProvider => ({
    id,
    channel,
    scope: 'global',
    async send(rendered, target): Promise<SendResult> {
      sent.push({ channel, address: target.address, title: rendered.title, body: rendered.body, deepLink: rendered.deepLink });
      await hooks.onSend?.(target.address);
      const answer = answers.get(target.address) ?? 'accepted';
      if (answer === 'throws') throw new Error('the connection broke');
      if (answer === 'accepted') return { channel, provider: id, status: 'accepted', providerMessageId: 'm' };
      return { channel, provider: id, status: 'rejected', providerMessageId: null, detail: answer };
    },
    getStatus: (providerMessageId) => Promise.resolve({ providerMessageId, state: 'unknown' }),
  });
  const kms: encryption.KmsProvider = new Proxy(FAKE, {
    get(target, key) {
      const value: unknown = Reflect.get(target, key);
      if (typeof value !== 'function') return value;
      return (...args: unknown[]) => {
        if (key === 'decryptDek') hooks.decrypts += 1;
        return (value as (...a: unknown[]) => unknown).apply(target, args);
      };
    },
  });
  const notify: ContributionNotifyDeps = {
    pool,
    serviceDb: created.db,
    encryption: { ...enc, kms },
    audit: createAuditPort(pool),
    hashRendered: createRenderedMessageHash({ kms: FAKE, hmacKeyRef: REF }),
    onAlarm: (m) => alarms.push(m),
    resolveProviders: () => {
      hooks.settings?.();
      return Promise.resolve({
        push: [provider('fcm', 'push'), provider('apns', 'push')],
        whatsapp: [provider('whatsapp-business', 'whatsapp')],
        sms: [provider('sms-dlt', 'sms')],
        telegram: [provider('telegram', 'telegram')],
      });
    },
  };

  const w = {
    pariwarId,
    sent,
    alarms,
    answers,
    hooks,
    notify,
    /** The Pariwar's own default language. Without it there is no passport row. */
    passport: (locale: 'hi' | 'en') =>
      pool.query(
        `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
         VALUES ($1, 'Test Pariwar EN', 'परीक्षण परिवार', 'Test Welfare Trust', $2, $3)`,
        [pariwarId, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' }), locale],
      ),
    /** A member who has joined, with these phones (none: `[]`). */
    async member(phones: readonly string[] = [], over: Partial<typeof schema.members.$inferInsert> = {}): Promise<string> {
      const memberId = ids.memberId(randomUUID());
      await withPariwarScope(pool, pariwarId, (db) =>
        db.insert(schema.members).values({ memberId, pariwarId: ids.pariwarId(pariwarId), state: 'active', stateEventVersion: 1, ...over }),
      );
      for (const phone of phones) await w.phone(memberId, phone);
      return memberId;
    },
    async phone(memberId: string, address: string, over: Partial<typeof schema.memberDeviceTokens.$inferInsert> = {}): Promise<void> {
      const tokenCiphertext = await encryption.encryptDeviceToken(address, pariwarId, enc);
      await withPariwarScope(pool, pariwarId, (db) =>
        db.insert(schema.memberDeviceTokens).values({
          pariwarId: ids.pariwarId(pariwarId),
          principalType: 'member',
          principalId: memberId,
          memberId: ids.memberId(memberId),
          platform: 'android',
          tokenCiphertext,
          tokenBlindIndex: randomUUID().replace(/-/g, '').repeat(2),
          status: 'active',
          ...over,
        }),
      );
    },
    /** The registration of this member's phones cannot be read (what a key-service fault looks like), or can again. */
    async unreadable(memberId: string, address: string | null): Promise<void> {
      const ciphertext = address === null ? 'enc:v1:broken' : await encryption.encryptDeviceToken(address, pariwarId, enc);
      await pool.query('UPDATE member_device_tokens SET token_ciphertext = $2 WHERE principal_id = $1', [memberId, ciphertext]);
    },
    /** An open poll that a trustee approved, unless `over` says otherwise. Written by the OWNER: 0272's triggers bind the app role only. */
    async poll(over: Partial<typeof schema.surveys.$inferInsert> = {}): Promise<string> {
      const [row] = await created.db
        .insert(schema.surveys)
        .values({
          pariwarId: ids.pariwarId(pariwarId),
          title: 'T',
          body: 'B',
          titleHi: 'श',
          bodyHi: 'ब',
          questions: [],
          audienceScope: 'members-all',
          validFrom: from(-HOUR),
          validUntil: from(30 * DAY),
          createdByActorId: ACTOR,
          writerActorIds: [ACTOR],
          status: 'published',
          publishedAt: from(-HOUR),
          toneSignoffReviewedBy: TRUSTEE,
          approvedByDisplay: 'Trustee',
          ...over,
        })
        .returning();
      return row!.surveyId;
    },
    stop: (surveyId: string) =>
      pool.query(`UPDATE surveys SET status = 'closed', closed_at = now(), closed_by_actor_id = $2, closed_by_display = 'T', closed_note = 'x' WHERE survey_id = $1`, [surveyId, TRUSTEE]),
    /** Run the job; `now` defaults to the real clock. */
    run: (surveyId: string, now?: () => Date): Promise<SurveyPublishResult> =>
      runSurveyPublish({ notify, onAlarm: (m) => alarms.push(m), ...(now ? { now } : {}) }, { surveyId }, pariwarId),
    /** How often each phone was sent to. */
    times: (address: string): number => sent.filter((s) => s.address === address).length,
    markKey: (surveyId: string, memberId: string): string => `survey.publish:${deriveSurveyAlertId(surveyId)}:${memberId}`,
    retryKey: (surveyId: string, memberId: string): string => `survey.notice.retry:${deriveSurveyAlertId(surveyId)}:${memberId}`,
    /** The status of this member's mark, or null. */
    async mark(surveyId: string, memberId: string): Promise<string | null> {
      return (await pool.query<{ status: string }>('SELECT status FROM idempotency_keys WHERE key = $1', [w.markKey(surveyId, memberId)])).rows[0]?.status ?? null;
    },
    async isFinished(surveyId: string): Promise<boolean> {
      return (await pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1 AND status = $2', [surveys.surveyNoticeDoneKey(surveyId), 'completed'])).rowCount === 1;
    },
    /** What `purgeExpiredKeys` does, for one poll's keys only: ⛔ the whole table, which other suites use at the same time. */
    async cleanUp(surveyId: string): Promise<void> {
      await pool.query('DELETE FROM idempotency_keys WHERE expires_at < now() AND (key LIKE $1 OR key LIKE $2 OR key LIKE $3)', [
        `survey.publish:${deriveSurveyAlertId(surveyId)}:%`,
        `survey.notice.%:${surveyId}`,
        `survey.notice.retry:${deriveSurveyAlertId(surveyId)}:%`,
      ]);
    },

    /** A post for all members that was published an hour ago, unless `over` says otherwise. */
    async news(over: Partial<typeof schema.newsPosts.$inferInsert> = {}): Promise<string> {
      const [row] = await created.db
        .insert(schema.newsPosts)
        .values({
          pariwarId: ids.pariwarId(pariwarId),
          title: 'T',
          bodyMarkdown: 'B',
          titleHi: 'श',
          bodyMarkdownHi: 'ब',
          audienceScope: 'members-all',
          channels: ['push'],
          status: 'published',
          publishedAt: from(-HOUR),
          authorActorId: ACTOR,
          ...over,
        })
        .returning();
      return row!.postId;
    },
    /** One that is scheduled for `at`. */
    scheduled: (at: Date, over: Partial<typeof schema.newsPosts.$inferInsert> = {}) => w.news({ status: 'scheduled', scheduledPublishAt: at, publishedAt: null, ...over }),
    /** Run the news job; `immediate` unless told otherwise, on the real clock, without a queue. */
    runNews: (postId: string, over: Partial<Omit<NewsPublishWorkerDeps, 'notify'>> & { mode?: NewsPublishPayload['mode'] } = {}): Promise<NewsPublishResult> => {
      const { mode = 'immediate', ...deps } = over;
      return runNewsPublish({ notify, onAlarm: (m) => alarms.push(m), ...deps }, { postId, mode }, pariwarId);
    },
    post: async (postId: string) => (await created.pool.query<{ status: string; published_at: Date | null }>('SELECT status, published_at FROM news_posts WHERE post_id = $1', [postId])).rows[0]!,
    /** The audit lines about this post. */
    audits: async (postId: string) =>
      (await created.pool.query<Record<string, unknown>>('SELECT * FROM audit_log_entries WHERE pariwar_id = $1 AND resource_locator = $2', [pariwarId, `news:post:${postId}`])).rows,
    newsKey: (postId: string, memberId: string): string => `news.publish:${deriveNewsAlertId(postId)}:${memberId}`,
    async newsMark(postId: string, memberId: string): Promise<string | null> {
      return (await pool.query<{ status: string }>('SELECT status FROM idempotency_keys WHERE key = $1', [w.newsKey(postId, memberId)])).rows[0]?.status ?? null;
    },
    async isNewsFinished(postId: string): Promise<boolean> {
      return (await pool.query('SELECT 1 FROM idempotency_keys WHERE key = $1 AND status = $2', [newsBlog.newsNoticeDoneKey(postId), 'completed'])).rowCount === 1;
    },
    /** What `purgeExpiredKeys` does, for one post's keys only. */
    async cleanUpNews(postId: string): Promise<void> {
      await pool.query('DELETE FROM idempotency_keys WHERE expires_at < now() AND (key LIKE $1 OR key LIKE $2 OR key LIKE $3)', [
        `news.publish:${deriveNewsAlertId(postId)}:%`,
        `news.notice.%:${postId}`,
        `news.notice.retry:${deriveNewsAlertId(postId)}:%`,
      ]);
    },
    /** A claim for this member's death. The guard is the projector's own: the trigger refuses a plain insert. */
    reportDead: (memberId: string) =>
      withPariwarScope(pool, pariwarId, async (db) => {
        await db.execute(sql.raw("SET LOCAL app.claim_state_writer = 'on'"));
        await db.insert(schema.claims).values({
          claimCaseId: ids.claimId(randomUUID()),
          pariwarId: ids.pariwarId(pariwarId),
          deceasedMemberId: ids.memberId(memberId),
          intakeChannels: ['member_app'],
          currentState: 'intake_pending',
          stateEventVersion: 1,
        });
      }),
    /** The published geography: Patna is in Bihar, Lucknow in UP. */
    geography: () =>
      withPariwarScope(pool, pariwarId, (db) =>
        geoTree.createGeoTreeVersion(db, {
          pariwarId: ids.pariwarId(pariwarId),
          effectiveAt: from(-DAY),
          nodes: [
            { dimension: 'state', value: 'Bihar', parent_dimension: null, parent_value: null },
            { dimension: 'state', value: 'UP', parent_dimension: null, parent_value: null },
            { dimension: 'district', value: 'Patna', parent_dimension: 'state', parent_value: 'Bihar' },
            { dimension: 'district', value: 'Lucknow', parent_dimension: 'state', parent_value: 'UP' },
          ],
        }),
      ),
    postTo: (memberId: string, district: string) =>
      withPariwarScope(pool, pariwarId, (db) =>
        db.insert(schema.memberPostings).values({ postingId: ids.postingId(randomUUID()), memberId: ids.memberId(memberId), pariwarId: ids.pariwarId(pariwarId), district, isRetirement: false, createdAt: from(-DAY) }),
      ),
  };
  return w;
}
export type World = ReturnType<typeof world>;
