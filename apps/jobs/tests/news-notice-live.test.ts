// A news post is published on time, its members are told, and nobody twice — Story 10.31 (AC 1 to 12; `2026-12-31-752`). Live DB.
//
// The sending is shared with polls (`member-notice.ts`): its finer legs are in `survey-notice-live.test.ts`. Here: what is a news post's own.
// ⚠ The check touches every Pariwar: assert on own ids, ⛔ never on counts.

import { randomUUID } from 'node:crypto';

import { createDb, encryption, idempotency, ids, schema, withPariwarScope, type CreatedDb } from '@twt/domain';
import type { QueueClient } from '@twt/queue';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { resolveMemberDeliveryContext } from '../src/scheduler/contribution-notify.js';
import { runNewsPublish, type NewsPublishPayload } from '../src/scheduler/news-publish.js';
import { runNewsSweep } from '../src/scheduler/news-sweep.js';
import { DAY, HOUR, enc, from, world } from './_survey-notice-world.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const MINUTE = 60_000;
const RATE = 'transient:messaging/message-rate-exceeded';
type NewsOver = Partial<typeof schema.newsPosts.$inferInsert>;
/** Something a test waits for, ⛔ a timer. */
const barrier = () => {
  let open!: () => void;
  const opened = new Promise<void>((resolve) => (open = resolve));
  return { open, opened };
};

describe.skipIf(!DATABASE_URL)('a news post is never lost (live DB)', { timeout: 30_000 }, () => {
  let created: CreatedDb;
  beforeAll(() => {
    created = createDb(DATABASE_URL!, { ssl: false });
  });
  afterAll(async () => {
    await created.pool.end();
  });

  /** One check. `of`: what it queued for this post. */
  async function sweep() {
    const send = vi.fn<(...args: unknown[]) => Promise<string>>(async () => 'id');
    await runNewsSweep({ pool: created.pool, db: created.db, onAlarm: () => undefined }, { send } as unknown as Pick<QueueClient, 'send'>);
    type Envelope = { pariwarId: string; payload: NewsPublishPayload };
    return { of: (postId: string) => send.mock.calls.filter((c) => (c[1] as Envelope).payload.postId === postId).map((c) => ({ queue: c[0], job: c[1] as Envelope, options: c[2] })) };
  }

  describe('AC 1, 5, 12 — the check, and the job it queues', () => {
    it.each(['members-all', 'public'] as const)('⭐⭐ a scheduled post (%s) whose job was lost: published by the next check, with its audit line', async (audienceScope) => {
      const w = world(created);
      await w.member(['p1']);
      const postId = await w.scheduled(from(-HOUR), { audienceScope, ...(audienceScope === 'public' ? { channels: [] } : {}) });
      const [found, ...more] = (await sweep()).of(postId);
      expect(more).toEqual([]);
      expect(found).toMatchObject({ queue: 'news.publish', job: { pariwarId: w.pariwarId, payload: { postId, mode: 'scheduled' } }, options: { priority: 1 } });
      const queued: unknown[][] = [];
      const queue = { send: async (...args: unknown[]) => (queued.push(args), 'id') } as unknown as Pick<QueueClient, 'send'>;
      await runNewsPublish({ notify: w.notify, queue }, found!.job.payload, found!.job.pariwarId);
      expect((await w.post(postId)).status).toBe('published');
      expect(await w.audits(postId)).toHaveLength(1);
      if (audienceScope === 'public') {
        expect(queued).toEqual([]);
        expect((await sweep()).of(postId)).toEqual([]);
        return;
      }
      await w.runNews(postId, { mode: (queued[0]![1] as { payload: NewsPublishPayload }).payload.mode });
      expect(w.times('p1')).toBe(1);
      expect((await sweep()).of(postId)).toEqual([]);
    });

    it('⭐⭐ a published post whose message was never sent is queued again, and its members are told; then it is left alone', async () => {
      const w = world(created);
      await w.member(['p1']);
      const postId = await w.news({ publishedAt: from(-6 * DAY) });
      const [found] = (await sweep()).of(postId);
      expect(found).toMatchObject({ job: { payload: { mode: 'immediate' } }, options: undefined });
      expect(await w.runNews(postId)).toMatchObject({ told: 1, finished: true });
      expect((await sweep()).of(postId)).toEqual([]);
    });
  });

  describe('AC 2 — never before its time, and once', () => {
    it('10 minutes early: nothing happens. 30 seconds early: it is published, for the two clocks are not the same', async () => {
      const w = world(created);
      const at = from(HOUR);
      const postId = await w.scheduled(at);
      const early = (ms: number) => ({ mode: 'scheduled' as const, now: () => new Date(at.getTime() - ms) });
      expect(await w.runNews(postId, early(10 * MINUTE))).toEqual({ published: false, reason: 'not-scheduled' });
      expect(await w.audits(postId)).toEqual([]);
      expect(await w.runNews(postId, early(30_000))).toMatchObject({ published: true, publishedNow: true });
    });

    it('⭐⭐ two jobs at once: one publication, one audit line, one message', async () => {
      const w = world(created);
      await w.member(['p1']);
      const postId = await w.scheduled(from(-HOUR));
      // ⭐ Both have READ the post as scheduled before either may write: the second write finds it published.
      const both = barrier();
      let read = 0;
      const pool = new Proxy(created.pool, {
        get(target, name) {
          const value: unknown = Reflect.get(target, name);
          if (name !== 'connect') return typeof value === 'function' ? value.bind(target) : value;
          return async () =>
            new Proxy(await target.connect(), {
              get(client, what) {
                const inner: unknown = Reflect.get(client, what);
                if (what !== 'query') return typeof inner === 'function' ? inner.bind(client) : inner;
                return async (...args: unknown[]) => {
                  const text = typeof args[0] === 'string' ? args[0] : (args[0] as { text?: string }).text;
                  if (/^update "news_posts"/.test(text ?? '')) {
                    read += 1;
                    if (read === 2) both.open();
                    await both.opened;
                  }
                  return (client.query as (...a: unknown[]) => unknown).apply(client, args);
                };
              },
            });
        },
      });
      const run = () => runNewsPublish({ notify: { ...w.notify, pool } }, { postId, mode: 'immediate' }, w.pariwarId);
      const results = await Promise.all([run(), run()]);
      expect(read).toBe(2);
      expect(results.filter((r) => r.publishedNow)).toHaveLength(1);
      expect(results.every((r) => r.published)).toBe(true);
      expect(await w.audits(postId)).toHaveLength(1);
      expect(w.times('p1')).toBe(1);
    });
  });

  describe('AC 1 (F14) — a publication does not wait behind the telling of others', () => {
    const queueOf = (send: (...args: unknown[]) => Promise<string>) => ({ send }) as unknown as Pick<QueueClient, 'send'>;
    it.each<[string, NewsOver]>([
      ['one it publishes', { status: 'scheduled', scheduledPublishAt: from(-HOUR), publishedAt: null }],
      ['one that is published already', {}],
    ])('⭐ a `scheduled` job never tells: it queues one `immediate` job, at normal priority (%s)', async (_why, over) => {
      const w = world(created);
      await w.member(['p1']);
      const postId = await w.news(over);
      const send = vi.fn<(...args: unknown[]) => Promise<string>>(async () => 'id');
      expect(await w.runNews(postId, { mode: 'scheduled', queue: queueOf(send) })).toMatchObject({ published: true, reason: 'handed-on' });
      expect(w.sent).toEqual([]);
      expect(send.mock.calls).toEqual([['news.publish', expect.objectContaining({ pariwarId: w.pariwarId, payload: { postId, mode: 'immediate' } })]]);
      // The job it queued tells, and queues nothing.
      expect(await w.runNews(postId, { queue: queueOf(send) })).toMatchObject({ told: 1, finished: true });
      expect(send).toHaveBeenCalledTimes(1);
    });

    it('⭐ when the telling cannot be queued, or there is no queue, it tells in this run', async () => {
      const w = world(created);
      await w.passport('hi');
      await w.member(['p1']);
      const away = queueOf(() => Promise.reject(new Error('the queue is away')));
      expect(await w.runNews(await w.scheduled(from(-HOUR)), { mode: 'scheduled', queue: away })).toMatchObject({ publishedNow: true, told: 1 });
      expect(w.alarms).toEqual([expect.stringContaining('the queue is away')]);
      expect(await w.runNews(await w.scheduled(from(-HOUR)), { mode: 'scheduled' })).toMatchObject({ publishedNow: true, told: 1 });
    });
  });

  it('⭐ AC 4 — one audit line for a publication by the system, without a person and without a word of the post; none from a run that found it published', async () => {
    const w = world(created);
    const postId = await w.scheduled(from(-HOUR), { title: 'SECRET-TITLE', bodyMarkdown: 'SECRET-TEXT' });
    await w.runNews(postId, { mode: 'scheduled' });
    await w.runNews(postId, { mode: 'scheduled' });
    const lines = await w.audits(postId);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatchObject({ action: 'news.published', actor_id: null, actor_role: null, response_status: 200 });
    expect(JSON.stringify(lines)).not.toContain('SECRET');
    const byHand = await w.news();
    await w.runNews(byHand);
    expect(await w.audits(byHand)).toEqual([]);
  });

  it('⭐ AC 4 — the audit line cannot be written: one alarm, and the members are told all the same', async () => {
    const w = world(created);
    await w.passport('hi');
    await w.member(['p1']);
    const postId = await w.scheduled(from(-HOUR));
    const pool = new Proxy(created.pool, {
      get(target, name) {
        const value: unknown = Reflect.get(target, name);
        if (name !== 'connect') return typeof value === 'function' ? value.bind(target) : value;
        return async () =>
          new Proxy(await target.connect(), {
            get(client, what) {
              const inner: unknown = Reflect.get(client, what);
              if (what !== 'query') return typeof inner === 'function' ? inner.bind(client) : inner;
              return (...args: unknown[]) => {
                const text = typeof args[0] === 'string' ? args[0] : ((args[0] as { text?: string }).text ?? '');
                if (text.includes('audit_log_entries')) return Promise.reject(new Error('the log is away'));
                return (client.query as (...a: unknown[]) => unknown).apply(client, args);
              };
            },
          });
      },
    });
    const alarms: string[] = [];
    expect(await runNewsPublish({ notify: { ...w.notify, pool }, onAlarm: (m) => alarms.push(m) }, { postId, mode: 'immediate' }, w.pariwarId)).toMatchObject({ publishedNow: true, told: 1 });
    expect(alarms).toEqual([expect.stringContaining('audit line could not be written')]);
  });

  it('⭐ AC 5 — a post whose time of publication is 5 seconds ahead of the job\'s clock: told', async () => {
    const w = world(created);
    await w.member(['p1']);
    expect(await w.runNews(await w.news({ publishedAt: from(5_000) }))).toMatchObject({ told: 1, finished: true });
  });

  it('⭐⭐ AC 6 — what a dead run leaves: the next one tells those not reached, and nobody else', async () => {
    const w = world(created);
    const [done, busy] = [await w.member(['done']), await w.member(['busy'])];
    await w.member(['left']);
    const postId = await w.news();
    const before = idempotency.createKeyedStore(created.pool, { clock: () => from(-20 * MINUTE) });
    await before.claim(w.newsKey(postId, done), (30 * DAY) / 1000);
    await before.recordResult(w.newsKey(postId, done), { delivered: true });
    await before.claim(w.newsKey(postId, busy), (30 * DAY) / 1000);
    await before.claim(`news.notice.run:${postId}`, 15 * 60);
    expect(await w.runNews(postId)).toMatchObject({ told: 1, toRetry: 0, finished: true });
    expect(w.sent.map((s) => s.address)).toEqual(['left']);
    expect(await w.isNewsFinished(postId)).toBe(true);
  });

  describe('AC 7 — never twice', () => {
    it('⭐⭐ after the clean-up of old marks (F4): the first run was 25 hours ago and is not finished', async () => {
      const w = world(created);
      await w.member(['told']);
      const lost = await w.member(['lost']);
      const postId = await w.news({ publishedAt: from(-26 * HOUR) });
      await w.unreadable(lost, null); // so it is NOT finished: else that would hide what is tested here
      expect(await w.runNews(postId, { now: () => from(-25 * HOUR) })).toMatchObject({ told: 1, toRetry: 1, finished: false });
      await w.cleanUpNews(postId);
      await w.unreadable(lost, 'lost');
      expect(await w.runNews(postId, { now: () => from(-3 * HOUR) })).toMatchObject({ told: 1, finished: true });
      expect([w.times('told'), w.times('lost')]).toEqual([1, 1]);
    });

    it('⭐⭐ published by hand 40 days ago, every mark gone, and the old job of its schedule fires: nobody', async () => {
      const w = world(created);
      await w.member(['p1']);
      const postId = await w.news({ publishedAt: from(-40 * DAY), scheduledPublishAt: from(-HOUR) });
      for (const mode of ['scheduled', 'immediate'] as const) expect(await w.runNews(postId, { mode })).toEqual({ published: true, reason: 'not-due' });
      expect(w.sent).toEqual([]);
    });

    it('⭐ two jobs at once: the second finds the first at work; and after the first one\'s run mark has expired, one message for each member', async () => {
      const w = world(created);
      for (const phone of ['p1', 'p2', 'p3']) await w.member([phone]);
      const postId = await w.news();
      const [sending, go] = [barrier(), barrier()];
      let held = false;
      w.hooks.onSend = () => {
        if (held) return undefined;
        held = true;
        sending.open();
        return go.opened;
      };
      const first = w.runNews(postId);
      await sending.opened;
      expect(await w.runNews(postId)).toEqual({ published: true, reason: 'running' });
      await created.pool.query(`UPDATE idempotency_keys SET expires_at = now() - interval '1 minute' WHERE key = $1`, [`news.notice.run:${postId}`]);
      expect(await w.runNews(postId)).toMatchObject({ told: 2 });
      go.open();
      expect(await first).toMatchObject({ told: 1 });
      expect(['p1', 'p2', 'p3'].map(w.times)).toEqual([1, 1, 1]);
    });

    it.each(['throws', 'transient:app/network-timeout', 'transient:unknown'] as const)('⭐ F5 — the send ended `%s`: that member is not sent it again', async (answer) => {
      const w = world(created);
      const m = await w.member(['p1']);
      w.answers.set('p1', answer);
      const postId = await w.news();
      expect(await w.runNews(postId)).toMatchObject({ told: 1, toRetry: 0 });
      expect(await w.newsMark(postId, m)).not.toBeNull();
      await created.pool.query('DELETE FROM idempotency_keys WHERE key = $1', [`news.notice.done:${postId}`]); // so that it is the member's own mark which holds
      await w.runNews(postId);
      expect(w.times('p1')).toBe(1);
    });
  });

  describe('AC 8 — it ends', () => {
    it('⭐ a refusal that proves nothing was sent: tried again at 23 hours, given up at 25', async () => {
      const w = world(created);
      await w.passport('hi');
      await w.member(['p1']);
      w.answers.set('p1', RATE);
      const publishedAt = from(-HOUR);
      const postId = await w.news({ publishedAt });
      const at = (hours: number) => ({ now: () => new Date(publishedAt.getTime() + hours * HOUR) });
      for (const hours of [1, 23]) expect(await w.runNews(postId, at(hours))).toMatchObject({ told: 0, toRetry: 1, finished: false });
      expect(await w.runNews(postId, at(25))).toMatchObject({ told: 0, toRetry: 1, finished: true });
      expect(w.sent).toHaveLength(2);
      expect(w.alarms.at(-1)).toMatch(/24 hours have passed since its publication, so they are not tried again/);
    });

    it('⭐ found for the first time on day 3: everyone is tried once, and it is finished', async () => {
      const w = world(created);
      await w.member(['p1']);
      await w.member(['p2']);
      w.answers.set('p2', RATE);
      expect(await w.runNews(await w.news({ publishedAt: from(-3 * DAY) }))).toMatchObject({ told: 1, toRetry: 1, finished: true });
    });

    it('⭐ on day 8 nothing is sent, and a telling that reaches the end of the 7 days stops', async () => {
      const w = world(created);
      await w.member(['p1']);
      await w.member(['p2']);
      expect(await w.runNews(await w.news({ publishedAt: from(-8 * DAY) }))).toEqual({ published: true, reason: 'not-due' });
      let later = 0;
      w.hooks.onSend = () => (later = 2 * MINUTE);
      const postId = await w.news({ publishedAt: from(-7 * DAY + MINUTE) });
      expect(await w.runNews(postId, { now: () => from(later) })).toMatchObject({ told: 1, stopped: 'over', finished: false });
      expect(w.sent).toHaveLength(1);
    });
  });

  describe('AC 9 — only an app notification', () => {
    it('⭐⭐ all four were ticked, and the member has all four ways: one push and nothing else; their number is not read', async () => {
      const w = world(created);
      const [pariwarId, m] = [ids.pariwarId(w.pariwarId), await w.member(['p1'])];
      await created.db.insert(schema.pariwarWaConfig).values({ pariwarId, enabled: true });
      await created.db.insert(schema.pariwarTelegramConfig).values({ pariwarId, enabled: true });
      await created.pool.query(
        `INSERT INTO member_wa_opt_in (pariwar_id, member_id, state, verification_phrase, mobile_blind_index, matched_at) VALUES ($1, $2, 'ACTIVE', $3, $4, now())`,
        [pariwarId, m, `TWT-${randomUUID().slice(0, 8).toUpperCase()}`, 'a'.repeat(64)],
      );
      await created.pool.query(
        `INSERT INTO member_telegram_opt_in (pariwar_id, member_id, state, verification_code, chat_id, matched_at) VALUES ($1, $2, 'ACTIVE', $3, '555', now())`,
        [pariwarId, m, `TWT-${randomUUID().slice(0, 8).toUpperCase()}`],
      );
      const mobileCiphertext = await encryption.encryptMobile('+919999999999', enc);
      await withPariwarScope(created.pool, w.pariwarId, (db) =>
        db.insert(schema.memberIdentities).values({ memberId: ids.memberId(m), pariwarId, mobileCiphertext, mobileBlindIndex: randomUUID().replace(/-/g, '').repeat(2) }),
      );
      // The fixture is real: the other messages of the Trust would reach this member on all four ways.
      const all = await withPariwarScope(created.pool, w.pariwarId, (db) => resolveMemberDeliveryContext(db, enc, w.pariwarId, m, new Date()));
      expect([all.targets.push.length, all.targets.whatsapp?.channel, all.targets.sms?.channel, all.targets.telegram?.channel]).toEqual([1, 'whatsapp', 'sms', 'telegram']);

      // ⚠ The phone refuses it, so that a next way would be tried if there were one.
      w.answers.set('p1', 'unrecoverable_token:messaging/registration-token-not-registered');
      await w.runNews(await w.news({ channels: ['push', 'whatsapp', 'sms', 'telegram'] }));
      expect(w.sent.map((s) => s.channel)).toEqual(['push']);
      expect(w.hooks.decrypts).toBe(1); // the phone's registration
    });

    it.each<[string, NewsOver['channels']]>([
      ['only WhatsApp was ticked', ['whatsapp']],
      ['nothing was ticked', []],
    ])('⭐ %s: published, and nobody is told', async (_why, channels) => {
      const w = world(created);
      await w.member(['p1']);
      const postId = await w.scheduled(from(-HOUR), { channels });
      expect(await w.runNews(postId, { mode: 'scheduled' })).toEqual({ published: true, publishedNow: true, reason: 'not-due' });
      expect((await w.post(postId)).status).toBe('published');
      expect(w.sent).toEqual([]);
    });
  });

  describe('AC 10 — to whom', () => {
    const JOINED = ['lock-in', 'pending-valid', 'active', 'active-in-grace', 'lapsed-unpaid'] as const;
    const NOT = ['pending-kyc', 'pending-fee', 'withdrawn', 'anonymized'] as const;
    it.each<[string, NewsOver]>([
      ['all members', {}],
      ['one state', { audienceScope: 'state', audienceScopeValue: 'Bihar' }],
    ])('⭐⭐ for %s: everyone who has joined; ⛔ not who has not or has left, not a removed member, not one whose death is reported', async (_why, over) => {
      const w = world(created);
      await w.geography();
      for (const state of [...JOINED, ...NOT]) await w.postTo(await w.member([state], { state }), 'Patna');
      const [removed, reported] = [await w.member(['removed']), await w.member(['reported'])];
      for (const m of [removed, reported]) await w.postTo(m, 'Patna');
      await w.postTo(await w.member(['elsewhere']), 'Lucknow');
      for (const [version, type] of ['suspended', 'terminated'].entries()) {
        await created.pool.query(
          `INSERT INTO events_log (event_id, stream_id, event_type, event_version, payload, pariwar_id, occurred_at) VALUES ($1, $2, $3, $4, '{"reason_code":"conduct"}'::jsonb, $5, now())`,
          [randomUUID(), removed, `member.moderation.${type}`, 900 + version, w.pariwarId],
        );
      }
      await w.reportDead(reported);
      await w.runNews(await w.news(over));
      expect(w.sent.map((s) => s.address).sort()).toEqual([...JOINED, ...(over.audienceScope === 'state' ? [] : ['elsewhere'])].sort());
    });

    it('⭐ a state that is not in the geography: nobody, ONE alarm with the post and the name, and it is finished', async () => {
      const w = world(created);
      await w.geography();
      await w.postTo(await w.member(['p1']), 'Patna');
      const postId = await w.news({ audienceScope: 'state', audienceScopeValue: 'Bihaar' });
      expect(await w.runNews(postId)).toMatchObject({ memberCount: 0, finished: true });
      await w.runNews(postId);
      expect(w.sent).toEqual([]);
      expect(w.alarms).toEqual([expect.stringMatching(new RegExp(`${postId}.*"Bihaar"`))]);
    });
  });

  describe('AC 11 — the language', () => {
    it.each<['hi' | 'en', string]>([
      ['hi', 'श/ब'],
      ['en', 'T/B'],
    ])('⭐ each member gets their own; who never chose gets the Pariwar\'s (%s)', async (locale, never) => {
      const w = world(created);
      await w.passport(locale);
      await w.member(['chose-hi'], { preferredLocale: 'hi', preferredLocaleSetAt: new Date() });
      await w.member(['chose-en'], { preferredLocale: 'en', preferredLocaleSetAt: new Date() });
      await w.member(['never']);
      await w.runNews(await w.news());
      expect(Object.fromEntries(w.sent.map((s) => [s.address, `${s.title}/${s.body}`]))).toEqual({ 'chose-hi': 'श/ब', 'chose-en': 'T/B', never });
    });

    it('a post for one state without Hindi: English for all', async () => {
      const w = world(created);
      await w.passport('hi');
      await w.geography();
      await w.postTo(await w.member(['chose-hi'], { preferredLocale: 'hi', preferredLocaleSetAt: new Date() }), 'Patna');
      await w.runNews(await w.news({ audienceScope: 'state', audienceScopeValue: 'Bihar', titleHi: null, bodyMarkdownHi: null }));
      expect(w.sent.map((s) => `${s.title}/${s.body}`)).toEqual(['T/B']);
    });
  });

  it('⭐ AC 12 — the channel settings cannot be loaded: nobody is marked, one alarm, not finished; the next run tells everyone', async () => {
    const w = world(created);
    await w.passport('hi');
    await w.member(['p1']);
    const postId = await w.news();
    w.hooks.settings = () => {
      throw new Error('Secret Manager');
    };
    expect(await w.runNews(postId)).toMatchObject({ told: 0, stopped: 'settings', finished: false });
    expect(w.alarms).toHaveLength(1);
    w.hooks.settings = undefined;
    expect(await w.runNews(postId)).toMatchObject({ told: 1, finished: true });
  });
});
