// A settings change whose COMMIT fails is not recorded as done: masking schedule and directory switch (Story 11b.24, AC 8), and the
// drive-target reveal (Story 11b.18, AC 8).
//
// The handlers used to leave the COMMIT to the `onSend` hook, which runs after the audit line is final. A failed COMMIT then left the
// log saying a change was made that was not, with no `_rolled_back` line after it. The COMMIT is now inside `mutate`.
//
// ⚠ The failure is a REAL one: `closeScopeTx` is wrapped, and for one armed commit it really ROLLS BACK and then throws. A mock that
// only threw would leave the rollback to `onSend`, so it would not test the commit inside `mutate`.
// ⭐ With the commit back in `onSend` the wrapper still fires there (the hook imports the same module), the answer is still an error and
// the row is still absent. What goes missing is the `_rolled_back` line, and that is the assertion that matters.
//
// ⚠ Own-committing. A fresh Pariwar per test.

import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

// `lostAnswer` (Story 11b.18 review): the commit really LANDS and then throws, as when the connection breaks before the answer arrives.
const commit = vi.hoisted(() => ({ failNext: false, failed: 0, lostAnswer: false }));
vi.mock('../../../src/modules/multi-tenant/scope-tx.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/modules/multi-tenant/scope-tx.js')>();
  return {
    ...actual,
    closeScopeTx: async (tx: Parameters<typeof actual.closeScopeTx>[0], doCommit: boolean): Promise<void> => {
      if (doCommit && commit.lostAnswer) {
        commit.lostAnswer = false;
        await actual.closeScopeTx(tx, true);
        throw new Error('Connection terminated unexpectedly (test)');
      }
      if (!doCommit || !commit.failNext) return actual.closeScopeTx(tx, doCommit);
      commit.failNext = false;
      commit.failed += 1;
      await actual.closeScopeTx(tx, false);
      throw new Error('COMMIT failed (test)');
    },
  };
});

describe.skipIf(!hasDatabase)('Stories 11b.24, 11b.18 — a failed COMMIT on the three settings (:live)', () => {
  let td: TestDeps;
  let deps: AppDeps;
  let fakeWebauthn: FakeWebAuthnProvider;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const userIds: string[] = [];
  const pariwarIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    app = await buildServer(deps);
  });

  afterAll(async () => {
    await app.close();
    for (const table of ['pariwar_nominee_bank_masking_schedule', 'pariwar_directory_publication', 'pariwar_drive_target_visibility']) {
      await td.pool.query(`DELETE FROM ${table} WHERE pariwar_id = ANY($1)`, [pariwarIds]);
    }
    await td.pool.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [userIds]);
    await td.pool.query('DELETE FROM role_grants WHERE user_id = ANY($1)', [userIds]);
    await td.pool.query('DELETE FROM users WHERE id = ANY($1)', [userIds]);
    await td.pool.end();
  });

  /** A signed-in super_admin and a fresh Pariwar. */
  async function superAdmin() {
    const pariwarId = randomUUID();
    pariwarIds.push(pariwarId);
    const email = `fc-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password, displayName: 'Asha Verma' });
    userIds.push(userId);
    const credentialId = `cred-${userId}`;
    fakeWebauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(app);
    const enrollmentToken = service.mintEnrollmentToken(deps, userId);
    const post = (url: string, payload: Record<string, unknown>) => client.inject({ method: 'POST', url: `/api/v1/auth/${url}`, payload });
    await post('passkey/register/options', { enrollmentToken });
    await post('passkey/register/verify', { response: { id: 'b' }, enrollmentToken });
    await post('login', { email, password });
    await post('passkey/authenticate/options', {});
    expect((await post('passkey/authenticate/verify', { response: { id: credentialId } })).statusCode).toBe(200);
    await td.pool.query(
      `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'super_admin', 'global', NULL)`,
      [userId, pariwarId],
    );
    return { client, pariwarId };
  }

  const count = async (table: string, pariwarId: string): Promise<number> =>
    Number((await td.pool.query<{ n: string }>(`SELECT count(*) AS n FROM ${table} WHERE pariwar_id = $1`, [pariwarId])).rows[0]!.n);
  const auditActions = async (pariwarId: string, prefix: string): Promise<string[]> =>
    (
      await td.pool.query<{ action: string }>(
        'SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE $2 ORDER BY seq',
        [pariwarId, `${prefix}%`],
      )
    ).rows.map((r) => r.action);

  it.each([
    {
      name: 'masking schedule',
      path: 'nominee-bank-masking/schedule',
      table: 'pariwar_nominee_bank_masking_schedule',
      action: 'pariwar.nominee_bank_masking.changed',
      payload: { setting: { mode: 'permanent' }, expectedVersion: null, rationale: 'r' },
    },
    {
      name: 'directory switch',
      path: 'directory-publication/status',
      table: 'pariwar_directory_publication',
      action: 'pariwar.directory_publication.changed',
      payload: { enabled: false, rationale: 'r' },
    },
    {
      name: 'drive-target reveal',
      path: 'drive-target/visibility',
      table: 'pariwar_drive_target_visibility',
      action: 'pariwar.drive_target_visibility.changed',
      payload: { visibility: { revealToMembers: true, revealToPublic: false }, rationale: 'r' },
    },
  ])('⭐⭐ $name: an error answer, no row, a `_rolled_back` line; the same request then succeeds', async ({ path, table, action, payload }) => {
    const { client, pariwarId } = await superAdmin();
    const key = randomUUID(); // the directory switch takes no key and ignores it
    const put = () =>
      client.inject({
        method: 'PUT',
        url: `/api/v1/p/${pariwarId}/admin/${path}`,
        headers: { 'idempotency-key': key },
        payload,
      });

    const failedBefore = commit.failed;
    commit.failNext = true;
    const res = await put();
    expect(commit.failed).toBe(failedBefore + 1); // the armed commit was reached, and only it
    expect(res.statusCode).toBeGreaterThanOrEqual(500);
    expect(await count(table, pariwarId)).toBe(0);
    expect(await auditActions(pariwarId, action)).toEqual([action, `${action}_rolled_back`]);

    // The failure freed the key: the very same request is not answered from a record of a change that never landed.
    const again = await put();
    expect(again.statusCode).toBe(200);
    expect(await count(table, pariwarId)).toBe(1);
    expect(await auditActions(pariwarId, action)).toEqual([action, `${action}_rolled_back`, action]);
  });

  // ── The answer to the COMMIT is lost (Story 11b.18 review). Only the reveal asks Postgres what became of it. ──

  const ACTION = 'pariwar.drive_target_visibility.changed';
  const TABLE = 'pariwar_drive_target_visibility';
  const reveal = (client: Awaited<ReturnType<typeof superAdmin>>['client'], pariwarId: string, key?: string) =>
    client.inject({
      method: 'PUT',
      url: `/api/v1/p/${pariwarId}/admin/drive-target/visibility`,
      ...(key === undefined ? {} : { headers: { 'idempotency-key': key } }),
      payload: { visibility: { revealToMembers: true, revealToPublic: false }, rationale: 'r' },
    });

  it('⭐⭐ the reveal: the COMMIT landed and only its answer was lost — saved, ⛔ no `_rolled_back` line, and a retry is a replay', async () => {
    const { client, pariwarId } = await superAdmin();
    const key = randomUUID();
    commit.lostAnswer = true;
    const res = await reveal(client, pariwarId, key);
    expect(commit.lostAnswer).toBe(false); // the armed commit was reached
    expect(res.statusCode).toBe(200);
    expect(await count(TABLE, pariwarId)).toBe(1);
    expect(await auditActions(pariwarId, ACTION)).toEqual([ACTION]);

    const again = await reveal(client, pariwarId, key);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toEqual(res.json());
    expect(await auditActions(pariwarId, ACTION)).toEqual([ACTION]);
  });

  it.each([['with a key', randomUUID()], ['without a key', undefined]])(
    '⭐⭐ the reveal, %s: Postgres cannot be asked either — a 503 of its own, ⛔ no `_rolled_back` line',
    async (_label, key) => {
      const { client, pariwarId } = await superAdmin();
      // The one question `commitScopeTx` asks on another connection. Everything else goes to the real database.
      const ask = deps.pool.query.bind(deps.pool) as (...args: unknown[]) => unknown;
      const unreachable = vi.spyOn(deps.pool, 'query').mockImplementation(((...args: unknown[]) =>
        String(args[0]).includes('pg_xact_status') ? Promise.reject(new Error('unreachable (test)')) : ask(...args)) as never);
      commit.lostAnswer = true;
      const res = await reveal(client, pariwarId, key).finally(() => unreachable.mockRestore());
      expect(res.statusCode).toBe(503);
      expect(res.json<{ error: { code: string } }>().error.code).toBe('pariwar.drive_target_outcome_unknown');
      expect(await auditActions(pariwarId, ACTION)).toEqual([ACTION]);

      if (key === undefined) return;
      // The key was not freed. The change had landed, and its answer with it: the retry reads that answer and saves nothing.
      const again = await reveal(client, pariwarId, key);
      expect(again.statusCode).toBe(200);
      expect(await auditActions(pariwarId, ACTION)).toEqual([ACTION]);
    },
  );
});
