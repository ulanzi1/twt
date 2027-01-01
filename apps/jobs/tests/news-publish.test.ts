// News/Blog publish worker — Story 10.5 (Task 5; AC4, AC5), Story 10.31.
//
// TWO layers:
//   (1) PURE — `buildNewsAlert` reuses the shipped `alert_published` category verbatim ({title, body}), in ONE language; `deriveNewsAlertId` is a
//       deterministic UUIDv5 (so a mark is found again by every later job); the text is cut between two characters.
//   (2) LIVE-DB — `runNewsPublish`: what it does with a post in each state, and the worker's wiring.
//       ⭐ Everything about a post that is late, a job that stops part-way or runs twice, and who is told: `news-notice-live.test.ts`.

import { randomUUID } from 'node:crypto';

import { createDb, schema, type CreatedDb } from '@twt/domain';
import type { Job, QueueClient } from '@twt/queue';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { buildNewsAlert, deriveNewsAlertId, registerNewsPublishWorker } from '../src/scheduler/news-publish.js';
import { HOUR, from, world } from './_survey-notice-world.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const MEMBER = 'cccccccc-cccc-cccc-cccc-cccccccccccc';
const NOW = from(0);

function fakePost(overrides: Partial<schema.NewsPostRow> = {}): schema.NewsPostRow {
  return {
    postId: '11111111-1111-1111-1111-111111111111',
    pariwarId: '22222222-2222-2222-2222-222222222222',
    title: 'Big News',
    bodyMarkdown: '# hello world',
    titleHi: 'बड़ी ख़बर',
    bodyMarkdownHi: '# नमस्ते',
    audienceScope: 'members-all',
    audienceScopeValue: null,
    channels: ['push'],
    scheduledPublishAt: null,
    status: 'published',
    authorActorId: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    reviewerActorId: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    toneSignoffContentHash: null,
    toneSignoffReviewedAt: null,
    publishedAt: NOW,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  } as schema.NewsPostRow;
}
const payload = (post: schema.NewsPostRow, locale: 'hi' | 'en') => buildNewsAlert(post, MEMBER, NOW, locale).payload_data as Record<string, unknown>;

describe('buildNewsAlert + deriveNewsAlertId (pure)', () => {
  it('builds a valid alert_published Alert with the post title/body; ⛔ it opens nothing: the app has no page for news', () => {
    const alert = buildNewsAlert(fakePost(), MEMBER, NOW, 'en');
    expect(alert).toMatchObject({ alert_category: 'alert_published', member_id: MEMBER, time_critical: false });
    expect(alert.payload_data).toEqual({ title: 'Big News', body: '# hello world' });
  });

  it.each<[string, Partial<schema.NewsPostRow>, string, string]>([
    ['both languages', {}, 'बड़ी ख़बर', 'Big News'],
    ['no Hindi text', { bodyMarkdownHi: null }, 'Big News', 'Big News'],
    ['a Hindi title of spaces', { titleHi: '  ' }, 'Big News', 'Big News'],
    ['a blank English text', { bodyMarkdown: ' ' }, 'बड़ी ख़बर', 'बड़ी ख़बर'],
  ])('⭐ AC 11 — %s: title and text always come from the same language', (_why, over, hi, en) => {
    const post = fakePost(over);
    expect([payload(post, 'hi')['title'], payload(post, 'en')['title']]).toEqual([hi, en]);
    const bodyOf = (title: string) => (title === 'Big News' ? post.bodyMarkdown : post.bodyMarkdownHi);
    expect([payload(post, 'hi')['body'], payload(post, 'en')['body']]).toEqual([bodyOf(hi), bodyOf(en)]);
  });

  it('derives a deterministic UUIDv5 alert id from the post id', () => {
    const a = deriveNewsAlertId('11111111-1111-1111-1111-111111111111');
    expect(a).toBe(deriveNewsAlertId('11111111-1111-1111-1111-111111111111'));
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(deriveNewsAlertId('other')).not.toBe(a);
  });

  it('⭐ AC 11 — a long text is cut to 240 with an ellipsis, ⛔ never inside a Devanagari syllable', () => {
    expect(payload(fakePost({ bodyMarkdown: 'x'.repeat(500) }), 'en')['body']).toBe(`${'x'.repeat(239)}…`);
    // `क्षि` is four code points: 59 of them are 236, and a cut by code points would keep three quarters of the next.
    const body = payload(fakePost({ bodyMarkdownHi: 'क्षि'.repeat(100) }), 'hi')['body'];
    expect(body).toBe(`${'क्षि'.repeat(59)}…`);
  });
});

describe.skipIf(!DATABASE_URL)('runNewsPublish (live DB)', { timeout: 20_000 }, () => {
  let created: CreatedDb;
  beforeAll(() => {
    created = createDb(DATABASE_URL!, { ssl: false });
  });
  afterAll(async () => {
    await created.pool.end();
  });

  it('a scheduled post whose time has come is published, also with nobody to tell', async () => {
    const w = world(created);
    const postId = await w.scheduled(from(-HOUR));
    expect(await w.runNews(postId, { mode: 'scheduled' })).toMatchObject({ published: true, publishedNow: true, memberCount: 0 });
    expect(w.alarms).toEqual([]); // ⛔ the alarm of a post for one state that reaches nobody
    const after = await w.post(postId);
    expect(after.status).toBe('published');
    // ⭐ The time at which it really happened, ⛔ not the planned one.
    expect(after.published_at!.getTime()).toBeGreaterThan(from(-HOUR / 2).getTime());
  });

  it.each<['scheduled' | 'immediate', string]>([
    ['scheduled', 'not-scheduled'],
    ['immediate', 'not-published'],
  ])('an approved post under `%s`: nothing happens (%s)', async (mode, reason) => {
    const w = world(created);
    await w.member(['p1']);
    const postId = await w.news({ status: 'approved', publishedAt: null });
    expect(await w.runNews(postId, { mode })).toEqual({ published: false, reason });
    expect((await w.post(postId)).status).toBe('approved');
    expect(w.sent).toEqual([]);
  });

  it('a published post: its members are told, and what was recorded for each stays', async () => {
    const w = world(created);
    const [m, without] = [await w.member(['p1']), await w.member()];
    const postId = await w.news();
    expect(await w.runNews(postId)).toEqual({ published: true, memberCount: 2, told: 1, toRetry: 0, finished: true });
    expect([await w.newsMark(postId, m), await w.newsMark(postId, without)]).toEqual(['completed', null]); // who has no phone has no mark
    expect(await w.runNews(postId)).toEqual({ published: true, reason: 'finished' });
    expect(w.times('p1')).toBe(1);
  });

  it('a missing post is a clean not-found no-op', async () => {
    expect(await world(created).runNews(randomUUID(), { mode: 'scheduled' })).toEqual({ published: false, reason: 'not-found' });
  });

  it('⭐ the worker hands the telling to its own queue, with the ids of the request; a job without a post is skipped', async () => {
    const w = world(created);
    await w.member(['p1']);
    const postId = await w.scheduled(from(-HOUR));
    const send = vi.fn(async () => 'id');
    const boss = { createQueue: vi.fn(), work: vi.fn(), send } as unknown as QueueClient;
    await registerNewsPublishWorker(boss, { notify: w.notify });
    const worker = vi.mocked(boss.work).mock.calls[0]![1] as unknown as (jobs: Partial<Job>[]) => Promise<unknown>;
    const envelope = { requestId: 'r', traceId: 't', actorId: null, pariwarId: w.pariwarId };
    await worker([{ id: '1', data: { ...envelope, payload: {} } }, { id: '2', data: { ...envelope, payload: { postId, mode: 'scheduled' } } }]);
    expect(send.mock.calls).toEqual([['news.publish', { ...envelope, payload: { postId, mode: 'immediate' } }]]);
    expect(w.sent).toEqual([]);
    expect((await w.audits(postId)).map((a) => a['trace_id'])).toEqual(['t']);
  });
});
