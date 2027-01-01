// Which news posts are late or not finished, and the jobs login's rights on them — Story 10.31 (AC 1, 5; F11; migration 0277).
//
// ⚠ The check reads every Pariwar: assert on the ids of this test, ⛔ never on counts. Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import { newsPostId, userId } from '../../../src/ids/index.js';
import { NEWS_POSTS_OWED_MAX, getPost, listNewsPostsOwed, newsNoticeDoneKey, publish } from '../../../src/news-blog/index.js';
import { newsPosts } from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B } from '../_helpers.js';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const from = (ms: number): Date => new Date(Date.now() + ms);

/** A post for all members, published an hour ago, unless `over` says otherwise. */
async function post(over: Partial<typeof newsPosts.$inferInsert> = {}): Promise<string> {
  const [row] = await getTx()
    .tx.insert(newsPosts)
    .values({
      pariwarId: PARIWAR_A,
      title: 'T',
      bodyMarkdown: 'B',
      audienceScope: 'members-all',
      channels: ['push'],
      status: 'published',
      publishedAt: from(-HOUR),
      authorActorId: userId(randomUUID()),
      ...over,
    })
    .returning();
  return row!.postId;
}
const scheduled = (at: Date, over: Partial<typeof newsPosts.$inferInsert> = {}) => post({ status: 'scheduled', scheduledPublishAt: at, publishedAt: null, ...over });

describe.skipIf(!hasDatabase)('listNewsPostsOwed', { timeout: 20_000 }, () => {
  setupLiveDb();

  const mark = (postId: string, status: 'pending' | 'completed') =>
    getTx().client.query(`INSERT INTO idempotency_keys (key, status, created_at, expires_at) VALUES ($1, $2, now(), now() + interval '1 day')`, [newsNoticeDoneKey(postId), status]);

  it('⭐ the scheduled ones whose time has come, of every audience, and the published ones whose members are not all told; ⛔ no other', async () => {
    const late = from(-HOUR);
    const toPublish = [
      await scheduled(late),
      await scheduled(late, { pariwarId: PARIWAR_B }),
      await scheduled(late, { audienceScope: 'public', channels: [] }),
      await scheduled(late, { audienceScope: 'role', audienceScopeValue: 'x' }),
      await scheduled(from(-60 * DAY)), // however late
    ];
    const toTell = [
      await post(),
      await post({ audienceScope: 'state', audienceScopeValue: 'Bihar', channels: ['whatsapp', 'push'] }),
      await post({ publishedAt: from(-7 * DAY + HOUR), pariwarId: PARIWAR_B }),
      await post(),
    ];
    await mark(toTell[3]!, 'pending'); // the job died between the two writes: not finished
    const not = {
      later: await scheduled(from(HOUR)),
      draft: await post({ status: 'draft', publishedAt: null, scheduledPublishAt: late }),
      submitted: await post({ status: 'submitted', publishedAt: null, scheduledPublishAt: late }),
      approved: await post({ status: 'approved', publishedAt: null, scheduledPublishAt: late }),
      finished: await post(),
      old: await post({ publishedAt: from(-8 * DAY) }),
      unticked: await post({ channels: [] }),
      whatsappOnly: await post({ channels: ['whatsapp', 'sms', 'telegram'] }),
      public: await post({ audienceScope: 'public' }),
      cohort: await post({ audienceScope: 'cohort', audienceScopeValue: 'x' }),
    };
    await mark(not.finished, 'completed');

    const found = new Map((await listNewsPostsOwed(getTx().tx, new Date())).map((f) => [f.postId as string, f]));
    for (const id of toPublish) expect(found.get(id)?.scheduledPublishAt, id).toBeInstanceOf(Date);
    for (const id of toTell) expect(found.get(id), id).toMatchObject({ scheduledPublishAt: null });
    for (const [why, id] of Object.entries(not)) expect(found.has(id), why).toBe(false);
    expect([found.get(toPublish[1]!)?.pariwarId, found.get(toPublish[0]!)?.pariwarId]).toEqual([PARIWAR_B, PARIWAR_A]);
  });

  it('⭐ those to publish come first, then those to tell of; the oldest at the head of each; a limit is kept', async () => {
    // Older than anything another test could have committed, so these are the head of the scheduled ones.
    const second = await scheduled(from(-9000 * DAY));
    const first = await scheduled(from(-9001 * DAY));
    expect((await listNewsPostsOwed(getTx().tx, new Date(), 2)).map((f) => f.postId)).toEqual([first, second]);

    const [newer, older] = [await post({ publishedAt: from(-2 * HOUR) }), await post({ publishedAt: from(-6 * DAY) })];
    const all = (await listNewsPostsOwed(getTx().tx, new Date())).map((f) => f.postId as string);
    expect(all.indexOf(second)).toBeLessThan(all.indexOf(older));
    expect(all.indexOf(older)).toBeLessThan(all.indexOf(newer));
    expect(NEWS_POSTS_OWED_MAX).toBe(500);
  });
});

describe.skipIf(!hasDatabase)('0277 — a login like production\'s jobs (BYPASSRLS, in `twt_service`, no superuser)', { timeout: 20_000 }, () => {
  setupLiveDb();

  /** Under a SAVEPOINT: the SQLSTATE, or the number of rows. */
  async function attempt(text: string, params: unknown[]): Promise<string | number> {
    const { client } = getTx();
    await client.query('SAVEPOINT probe');
    try {
      const { rowCount } = await client.query(text, params);
      await client.query('RELEASE SAVEPOINT probe');
      return rowCount ?? 0;
    } catch (err) {
      await client.query('ROLLBACK TO SAVEPOINT probe');
      return (err as { code?: string }).code ?? 'unknown';
    }
  }

  it('⭐⭐ it finds the post, reads it and publishes it; ⛔ it changes nothing else, adds none and deletes none', async () => {
    const { client } = getTx();
    const id = await scheduled(from(-HOUR));
    const role = `jobs_like_${randomUUID().slice(0, 8)}`;
    await client.query(`CREATE ROLE ${role} NOLOGIN BYPASSRLS IN ROLE twt_service`); // gone with the test's transaction
    await client.query(`SET LOCAL ROLE ${role}`);
    const db = bindScopedDb(client);

    expect((await listNewsPostsOwed(db, new Date())).map((f) => f.postId)).toContain(id);
    expect((await getPost(db, PARIWAR_A, newsPostId(id)))?.status).toBe('scheduled');
    expect((await publish(db, PARIWAR_A, newsPostId(id), new Date())).status).toBe('published');
    for (const column of ['title', 'body_markdown', 'title_hi', 'audience_scope', 'channels', 'scheduled_publish_at', 'author_actor_id', 'pariwar_id']) {
      expect(await attempt(`UPDATE news_posts SET ${column} = ${column} WHERE post_id = $1`, [id]), column).toBe('42501');
    }
    expect(await attempt('DELETE FROM news_posts WHERE post_id = $1', [id])).toBe('42501');
    expect(await attempt(`INSERT INTO news_posts (pariwar_id, title, body_markdown, audience_scope, status, author_actor_id) VALUES ($1, 'x', 'x', 'public', 'draft', $1)`, [PARIWAR_A])).toBe('42501');
  });
});
