// Scheduling and publishing a news post: saved FIRST, then the audit line, then the job — Story 10.31 (AC 3; F2). Live DB.
//
// ⚠ The lost answer is a real one: `closeScopeTx` is wrapped, and for one armed commit it really COMMITS (or really rolls back) and then throws, as in
// `../settings/failed-commit.spec.ts`. ⚠ Own-committing. A fresh Pariwar per test.

import { randomUUID } from 'node:crypto';

import { createDb, schema, type CreatedDb } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { buildServer } from '../../../src/server.js';
import { CapturingNewsPublishQueue, buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

const commit = vi.hoisted(() => ({ next: 'normal' as 'normal' | 'landsButThrows' | 'undone' }));
vi.mock('../../../src/modules/multi-tenant/scope-tx.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/modules/multi-tenant/scope-tx.js')>();
  return {
    ...actual,
    closeScopeTx: async (tx: Parameters<typeof actual.closeScopeTx>[0], doCommit: boolean): Promise<void> => {
      if (!doCommit || commit.next === 'normal') return actual.closeScopeTx(tx, doCommit);
      const lands = commit.next === 'landsButThrows';
      commit.next = 'normal';
      await actual.closeScopeTx(tx, lands);
      throw new Error('Connection terminated unexpectedly (test)');
    },
  };
});

/** What another connection reads at the moment the job is queued. */
class LookingQueue extends CapturingNewsPublishQueue {
  public seen: unknown[] = [];
  public look: ((postId: string) => Promise<unknown>) | null = null;
  public away = false;
  public override async enqueuePublish(input: Parameters<CapturingNewsPublishQueue['enqueuePublish']>[0]): Promise<void> {
    if (this.look) this.seen.push(await this.look(input.postId));
    if (this.away) throw new Error('the queue is away');
    await super.enqueuePublish(input);
  }
}

describe.skipIf(!hasDatabase)('a news post is saved before its job is queued (:live)', { timeout: 30_000 }, () => {
  let td: TestDeps;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let other: CreatedDb;
  let client: ReturnType<typeof makeClient>;
  let userId: string;
  const queue = new LookingQueue();

  beforeAll(async () => {
    other = createDb(process.env['DATABASE_URL']!, { ssl: false, max: 1 });
    const webauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn, newsPublishQueue: queue });
    app = await buildServer(td.deps);
    const email = `nsf-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    userId = await service.createAdminAccount(td.deps, { email, password, displayName: 'Asha Verma' });
    webauthn.nextRegistration = { verified: true, credential: { id: `cred-${userId}`, publicKey: 'pk', counter: 0 } };
    webauthn.nextAuthentication = { verified: true, newCounter: 1 };
    client = makeClient(app);
    const enrollmentToken = service.mintEnrollmentToken(td.deps, userId);
    const post = (url: string, payload: Record<string, unknown>) => client.inject({ method: 'POST', url: `/api/v1/auth/${url}`, payload });
    await post('passkey/register/options', { enrollmentToken });
    await post('passkey/register/verify', { response: { id: 'b' }, enrollmentToken });
    await post('login', { email, password });
    await post('passkey/authenticate/options', {});
    expect((await post('passkey/authenticate/verify', { response: { id: `cred-${userId}` } })).statusCode).toBe(200);
  });
  afterAll(async () => {
    await app.close();
    await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = $1`, [userId]);
    await td.pool.query('DELETE FROM role_grants WHERE user_id = $1', [userId]);
    await td.pool.query('DELETE FROM users WHERE id = $1', [userId]);
    await td.pool.end();
    await other.pool.end();
  });

  const statusOf = async (postId: string) => (await other.pool.query<{ status: string }>('SELECT status FROM news_posts WHERE post_id = $1', [postId])).rows[0]!.status;

  /** An approved post in a fresh Pariwar, and the two acts on it. */
  async function approved() {
    queue.seen = [];
    queue.look = statusOf;
    queue.away = false;
    const pariwarId = randomUUID();
    await td.pool.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'pariwar_admin', 'pariwar', $3)`, [userId, pariwarId, pariwarId]);
    const [row] = await other.db
      .insert(schema.newsPosts)
      .values({ pariwarId: pariwarId as never, title: 'T', bodyMarkdown: 'B', titleHi: 'श', bodyMarkdownHi: 'ब', audienceScope: 'members-all', channels: ['push'], status: 'approved', authorActorId: randomUUID() as never })
      .returning();
    const postId = row!.postId as string;
    const act = (name: 'schedule' | 'publish') =>
      client.inject({
        method: 'POST',
        url: `/api/v1/p/${pariwarId}/news/${postId}/${name}`,
        payload: name === 'schedule' ? { scheduled_publish_at: new Date(Date.now() + 3_600_000).toISOString() } : {},
      });
    const lines = async () =>
      (await other.pool.query<{ action: string }>(`SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND resource_locator = $2`, [pariwarId, `news:post:${postId}`])).rows.map((r) => r.action);
    return { postId, act, lines, jobs: () => queue.enqueued.filter((j) => j.postId === postId) };
  }

  /** ⚠ A line is written in the background: only once a LATER one has landed does "there is no line" say something. */
  async function aLaterLineIsWritten(): Promise<void> {
    const later = await approved();
    expect((await later.act('publish')).statusCode).toBe(200);
    await vi.waitFor(async () => expect(await later.lines()).toEqual(['news.published']));
  }

  const ACTS = [
    { act: 'schedule', status: 'scheduled', line: 'news.scheduled', mode: 'scheduled' },
    { act: 'publish', status: 'published', line: 'news.published', mode: 'immediate' },
  ] as const;

  it.each(ACTS)('⭐⭐ $act: at the moment the job is queued, another connection already reads `$status`', async ({ act, status, line, mode }) => {
    const p = await approved();
    const res = await p.act(act);
    expect([res.statusCode, res.json<{ status: string }>().status]).toEqual([200, status]);
    expect(queue.seen).toEqual([status]);
    expect(p.jobs()).toEqual([expect.objectContaining({ mode })]);
    await vi.waitFor(async () => expect(await p.lines()).toEqual([line]));
  });

  it.each(ACTS)('⭐ $act: the queue is away — 200, and the post stands', async ({ act, status }) => {
    const p = await approved();
    queue.away = true;
    expect((await p.act(act)).statusCode).toBe(200);
    expect(await statusOf(p.postId)).toBe(status);
    expect(p.jobs()).toEqual([]);
  });

  it.each(ACTS)('⭐ $act: only the answer to the COMMIT was lost — Postgres is asked, and all is as usual', async ({ act, status, line }) => {
    const p = await approved();
    commit.next = 'landsButThrows';
    expect((await p.act(act)).statusCode).toBe(200);
    expect(await statusOf(p.postId)).toBe(status);
    expect(p.jobs()).toHaveLength(1);
    await vi.waitFor(async () => expect(await p.lines()).toEqual([line]));
  });

  it.each(ACTS)('⭐⭐ $act: Postgres cannot be asked either — a 503 that says so, ⛔ no line and no job', async ({ act }) => {
    const p = await approved();
    const ask = td.deps.pool.query.bind(td.deps.pool) as (...args: unknown[]) => unknown;
    const unreachable = vi
      .spyOn(td.deps.pool, 'query')
      .mockImplementation(((...args: unknown[]) => (String(args[0]).includes('pg_xact_status') ? Promise.reject(new Error('unreachable (test)')) : ask(...args))) as never);
    commit.next = 'landsButThrows';
    const res = await p.act(act).finally(() => unreachable.mockRestore());
    expect([res.statusCode, res.json<{ error: { code: string } }>().error.code]).toEqual([503, 'news.outcome_unknown']);
    expect(p.jobs()).toEqual([]);
    await aLaterLineIsWritten();
    expect(await p.lines()).toEqual([]);
  });

  it.each(ACTS)('⭐ $act: the COMMIT was undone — an error, the post as it was, ⛔ no line and no job', async ({ act }) => {
    const p = await approved();
    commit.next = 'undone';
    expect((await p.act(act)).statusCode).toBeGreaterThanOrEqual(500);
    expect(await statusOf(p.postId)).toBe('approved');
    expect(p.jobs()).toEqual([]);
    await aLaterLineIsWritten();
    expect(await p.lines()).toEqual([]);
  });
});
