// field_worker_login_index — migration 0232 + RLS policy regression (Story 13.3a, Task 1.1). Tenant-isolated select + insert (the 0202
// shape); the composite FK to a real worker of the SAME Pariwar; ⛔ UNIQUE on the hash (one number may be live in two Pariwars); one row per
// worker id (PK); `twt_service` holds SELECT + INSERT (the pre-scope lookup and the backfill). CHANGED ON PURPOSE by Story 13.3e (migration
// 0235; `2026-12-09-572` QE3 A): `twt_app` may UPDATE `blind_index` ONLY (a column grant), in its own Pariwar ONLY (a per-command UPDATE
// policy) — the worker's one row is replaced when they are given a new number after an allowed appeal; ⛔ DELETE still. Live DB; per-test
// ROLLBACK.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { seedFieldWorker } from '../attribution-code/_fixtures.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import {
  DENIED,
  RLS_DENIED,
  expectAccepted,
  expectPgError,
  forceRls,
  onFreshBackend,
  policyCommands,
  scopeGuc,
  tableGrants,
  weakenedPolicyAdmits,
  type Client,
} from './_field-worker-login-shared.js';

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

  // Code review 2026-12-07, tightened in round 2 — the select leg above proves "no scope ⇒ no rows"; nothing proved the INSERT half, and
  // the first INSERT leg's "unset" case was not unset: on a pooled backend that an earlier test had scoped, `app.pariwar_id` reads '' (not
  // NULL), so it was the empty-string case twice. Two DIFFERENT cases now, and a proof that the NULL one is the only one that sees the
  // mutation `… OR current_setting('app.pariwar_id', true) IS NULL`.
  it('FAIL-CLOSED INSERT (NULL scope): a FRESH backend where app.pariwar_id was NEVER set cannot insert — the WITH CHECK is NULL, not true', async () => {
    await onFreshBackend(async (fresh) => {
      expect(await scopeGuc(fresh)).toBeNull();
      await fresh.query('SET LOCAL ROLE twt_app');
      // A random worker id: the RLS check refuses the row before any FK is looked at (a weakened policy would fail here with 23503 instead).
      await expectPgError(fresh, () => insert(fresh, { pariwar_id: PARIWAR_A, field_worker_id: randomUUID(), blind_index: 'h-null' }), RLS_DENIED);
    });
  });

  it('FAIL-CLOSED INSERT (empty-string scope): twt_app on the pooled client with app.pariwar_id = \'\' cannot insert — a different case from NULL', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    await enterAppRoleNoScope(client);
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    expect(await scopeGuc(client)).toBe('');
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, blind_index: 'h-emptyscope' }), RLS_DENIED);
  });

  it('the NULL leg BITES: on a pg_temp clone with `… OR current_setting(…) IS NULL` added, NULL is admitted and the empty string is not', async () => {
    const r = await weakenedPolicyAdmits(TABLE, ['pariwar_id', 'field_worker_id', 'blind_index'], [PARIWAR_A, randomUUID(), 'h-weakened']);
    // ONLY the fresh-backend NULL leg can see this mutation; the empty-string leg stays green under it (the old "unset" leg was that one).
    expect(r).toEqual({ nullScopeAdmitted: true, emptyScopeAdmitted: false });
  });

  it('FORCE RLS; per-command SELECT + INSERT + UPDATE policies (13.3e); table grants: twt_app and twt_service SELECT + INSERT; twt_app UPDATE on blind_index ONLY', async () => {
    const { client } = getTx();
    expect(await forceRls(client, TABLE)).toBe(true);
    expect(await policyCommands(client, TABLE)).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    expect(await tableGrants(client, TABLE, 'twt_app')).toEqual(['INSERT', 'SELECT']);
    expect(await tableGrants(client, TABLE, 'twt_service')).toEqual(['INSERT', 'SELECT']);
    const cols = async (grantee: string) =>
      (
        await client.query<{ column_name: string }>(
          `SELECT column_name FROM information_schema.column_privileges WHERE table_name = $1 AND grantee = $2 AND privilege_type = 'UPDATE' ORDER BY column_name`,
          [TABLE, grantee],
        )
      ).rows.map((r) => r.column_name);
    expect(await cols('twt_app')).toEqual(['blind_index']);
    expect(await cols('twt_service')).toEqual([]);
  });

  it('Story 13.3e — under twt_app in the worker’s Pariwar the blind_index UPDATE lands; pariwar_id / field_worker_id are refused (column grant); another Pariwar’s row is not touched (USING)', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const b = await seedFieldWorker(client, PARIWAR_B);
    const a2 = await seedFieldWorker(client, PARIWAR_A);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, blind_index: 'h-old' });
    await insert(client, { pariwar_id: PARIWAR_B, field_worker_id: b, blind_index: 'h-b' });
    await enterAppScope(client, PARIWAR_A);
    const own = await client.query(`UPDATE ${TABLE} SET blind_index = 'h-new' WHERE field_worker_id = $1`, [a]);
    expect(own.rowCount).toBe(1);
    // Another Pariwar's row is invisible to the USING clause: 0 rows, nothing changed (the control is read back below, as the owner).
    const foreign = await client.query(`UPDATE ${TABLE} SET blind_index = 'h-stolen' WHERE field_worker_id = $1`, [b]);
    expect(foreign.rowCount).toBe(0);
    await expectPgError(client, () => client.query(`UPDATE ${TABLE} SET pariwar_id = $2 WHERE field_worker_id = $1`, [a, PARIWAR_B]), DENIED);
    await expectPgError(client, () => client.query(`UPDATE ${TABLE} SET field_worker_id = $2 WHERE field_worker_id = $1`, [a, a2]), DENIED);
    await client.query('RESET ROLE');
    const rows = (await client.query<{ field_worker_id: string; blind_index: string }>(`SELECT field_worker_id, blind_index FROM ${TABLE} WHERE field_worker_id = ANY($1::uuid[])`, [[a, b]])).rows;
    expect(Object.fromEntries(rows.map((r) => [r.field_worker_id, r.blind_index]))).toEqual({ [a]: 'h-new', [b]: 'h-b' });
  });

  it('under twt_app in the worker’s Pariwar the insert lands; DELETE is refused; cross-tenant WITH CHECK refuses', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const b = await seedFieldWorker(client, PARIWAR_B);
    const existing = await seedFieldWorker(client, PARIWAR_A);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: existing, blind_index: 'h-x' });
    await enterAppScope(client, PARIWAR_A);
    await expectAccepted(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, blind_index: 'h-1' }));
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_B, field_worker_id: b, blind_index: 'h-2' }), RLS_DENIED);
    // Story 13.3e (0235, on purpose): the blind_index UPDATE is no longer refused — the leg above proves its scope; DELETE stays refused.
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
