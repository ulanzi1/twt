// field_worker_refresh_tokens — migration 0232 + RLS policy regression (Story 13.3a, Task 1.1). The `member_refresh_tokens` posture:
// GLOBAL (`USING (true) WITH CHECK (true)` for twt_app — the refresh runs pre-scope), FORCE RLS, full DML for twt_app, a UNIQUE token
// hash, the user FK cascading. Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope } from '../_helpers.js';
import { expectPgError, forceRls, policyCommands, seedWorkerUser, tableGrants, type Client } from './_field-worker-login-shared.js';

const TABLE = 'field_worker_refresh_tokens';

function insert(client: Client, v: { user_id: string; pariwar_id: string; token_hash: string }) {
  return client.query(
    `INSERT INTO ${TABLE} (user_id, field_worker_id, pariwar_id, device_id, token_hash, expires_at) VALUES ($1, $2, $3, 'dev-1', $4, now() + interval '1 day')`,
    [v.user_id, randomUUID(), v.pariwar_id, v.token_hash],
  );
}

describe.skipIf(!hasDatabase)('field_worker_refresh_tokens — migration 0232 + RLS policy regression', { timeout: 20000 }, () => {
  setupLiveDb();

  it('GLOBAL: twt_app with NO Pariwar scope reads, inserts, rotates and deletes rows of any Pariwar', async () => {
    const { client } = getTx();
    const u = await seedWorkerUser(client);
    await insert(client, { user_id: u, pariwar_id: PARIWAR_A, token_hash: `a-${randomUUID()}` });
    await enterAppRoleNoScope(client);
    expect((await client.query(`SELECT 1 FROM ${TABLE} WHERE user_id = $1`, [u])).rows).toHaveLength(1);
    expect((await insert(client, { user_id: u, pariwar_id: PARIWAR_B, token_hash: `b-${randomUUID()}` })).rowCount).toBe(1);
    expect((await client.query(`UPDATE ${TABLE} SET rotated_at = now() WHERE user_id = $1`, [u])).rowCount).toBe(2);
    expect((await client.query(`DELETE FROM ${TABLE} WHERE user_id = $1`, [u])).rowCount).toBe(2);
  });

  it('FORCE RLS; ONE permissive FOR ALL policy; twt_app holds SELECT / INSERT / UPDATE / DELETE', async () => {
    const { client } = getTx();
    expect(await forceRls(client, TABLE)).toBe(true);
    expect(await policyCommands(client, TABLE)).toEqual(['ALL']);
    expect(await tableGrants(client, TABLE, 'twt_app')).toEqual(['DELETE', 'INSERT', 'SELECT', 'UPDATE']);
  });

  it('the token hash is UNIQUE; the user FK refuses an unknown principal and cascades on delete', async () => {
    const { client } = getTx();
    const u = await seedWorkerUser(client);
    await insert(client, { user_id: u, pariwar_id: PARIWAR_A, token_hash: 'dup' });
    await expectPgError(client, () => insert(client, { user_id: u, pariwar_id: PARIWAR_A, token_hash: 'dup' }), {
      code: '23505',
      constraint: 'field_worker_refresh_tokens_token_hash_uq',
    });
    await expectPgError(client, () => insert(client, { user_id: randomUUID(), pariwar_id: PARIWAR_A, token_hash: 'x' }), {
      code: '23503',
      constraint: 'field_worker_refresh_tokens_user_fk',
    });
    await client.query(`DELETE FROM users WHERE id = $1`, [u]);
    expect((await client.query(`SELECT 1 FROM ${TABLE} WHERE user_id = $1`, [u])).rows).toHaveLength(0);
  });
});
