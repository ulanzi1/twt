// field_worker_login_index — migration 0232 + RLS policy regression (Story 13.3a, Task 1.1). Tenant-isolated select + insert only (the
// 0202 shape); the composite FK to a real worker of the SAME Pariwar; ⛔ UNIQUE on the hash (one number may be live in two Pariwars);
// one row per worker id (PK); `twt_service` holds SELECT + INSERT (the pre-scope lookup and the backfill). Live DB; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { seedFieldWorker } from '../attribution-code/_fixtures.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import { DENIED, RLS_DENIED, expectAccepted, expectPgError, forceRls, policyCommands, tableGrants, type Client } from './_field-worker-login-shared.js';

const TABLE = 'field_worker_login_index';

function insert(client: Client, v: { pariwar_id: string; field_worker_id: string; blind_index: string }) {
  return client.query(`INSERT INTO ${TABLE} (pariwar_id, field_worker_id, blind_index) VALUES ($1, $2, $3)`, [v.pariwar_id, v.field_worker_id, v.blind_index]);
}

describe.skipIf(!hasDatabase)('field_worker_login_index — migration 0232 + RLS policy regression', { timeout: 20000 }, () => {
  setupLiveDb();

  it('positive + negative: under scope A only A rows; the app role with no scope sees ⛔ row', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const b = await seedFieldWorker(client, PARIWAR_B);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, blind_index: 'h-a' });
    await insert(client, { pariwar_id: PARIWAR_B, field_worker_id: b, blind_index: 'h-b' });
    await enterAppScope(client, PARIWAR_A);
    const rows = (await client.query<{ pariwar_id: string }>(`SELECT pariwar_id FROM ${TABLE}`)).rows;
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.pariwar_id === PARIWAR_A)).toBe(true);
    await client.query('RESET ROLE');
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    await enterAppRoleNoScope(client);
    expect((await client.query(`SELECT 1 FROM ${TABLE}`)).rows).toHaveLength(0);
  });

  it('FORCE RLS; per-command SELECT + INSERT policies only; grants: twt_app and twt_service SELECT + INSERT', async () => {
    const { client } = getTx();
    expect(await forceRls(client, TABLE)).toBe(true);
    expect(await policyCommands(client, TABLE)).toEqual(['INSERT', 'SELECT']);
    expect(await tableGrants(client, TABLE, 'twt_app')).toEqual(['INSERT', 'SELECT']);
    expect(await tableGrants(client, TABLE, 'twt_service')).toEqual(['INSERT', 'SELECT']);
  });

  it('under twt_app in the worker’s Pariwar the insert lands; UPDATE and DELETE are refused; cross-tenant WITH CHECK refuses', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const b = await seedFieldWorker(client, PARIWAR_B);
    const existing = await seedFieldWorker(client, PARIWAR_A);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: existing, blind_index: 'h-x' });
    await enterAppScope(client, PARIWAR_A);
    await expectAccepted(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, blind_index: 'h-1' }));
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_B, field_worker_id: b, blind_index: 'h-2' }), RLS_DENIED);
    await expectPgError(client, () => client.query(`UPDATE ${TABLE} SET blind_index = 'z' WHERE field_worker_id = $1`, [existing]), DENIED);
    await expectPgError(client, () => client.query(`DELETE FROM ${TABLE} WHERE field_worker_id = $1`, [existing]), DENIED);
  });

  it('one row per worker (PK); the SAME hash may sit on two workers (two Pariwars, or an ended row and a new one)', async () => {
    const { client } = getTx();
    const a1 = await seedFieldWorker(client, PARIWAR_A);
    const a2 = await seedFieldWorker(client, PARIWAR_A);
    const b1 = await seedFieldWorker(client, PARIWAR_B);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a1, blind_index: 'same' });
    await expectAccepted(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a2, blind_index: 'same' }));
    await expectAccepted(client, () => insert(client, { pariwar_id: PARIWAR_B, field_worker_id: b1, blind_index: 'same' }));
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a1, blind_index: 'other' }), { code: '23505' });
  });

  it('the composite FK: a worker id of ANOTHER Pariwar, or no worker at all, is refused (23503)', async () => {
    const { client } = getTx();
    const b = await seedFieldWorker(client, PARIWAR_B);
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: b, blind_index: 'h' }), {
      code: '23503',
      constraint: 'field_worker_login_index_worker_fk',
    });
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: randomUUID(), blind_index: 'h' }), {
      code: '23503',
      constraint: 'field_worker_login_index_worker_fk',
    });
  });

  it('a non-unique index on the hash exists (the sign-in lookup)', async () => {
    const { client } = getTx();
    const { rows } = await client.query<{ indexdef: string }>(`SELECT indexdef FROM pg_indexes WHERE tablename = $1 AND indexname = 'field_worker_login_index_blind_index_idx'`, [TABLE]);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.indexdef).not.toMatch(/UNIQUE/);
  });
});
