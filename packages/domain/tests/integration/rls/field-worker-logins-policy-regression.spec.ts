// field_worker_logins — migration 0232 + RLS policy regression (Story 13.3a, Task 1.1). The LINK worker → principal: tenant-isolated
// select + insert only (⛔ UPDATE grant ⇒ ⛔ `FOR UPDATE` — TR28 takes an advisory lock instead); one link per worker (PK) and per user
// (UNIQUE); the composite FK to the worker; the user FK cascades. Live DB; per-test ROLLBACK.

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
  seedWorkerUser,
  tableGrants,
  weakenedPolicyAdmits,
  type Client,
} from './_field-worker-login-shared.js';

const TABLE = 'field_worker_logins';

function insert(client: Client, v: { pariwar_id: string; field_worker_id: string; user_id: string }) {
  return client.query(`INSERT INTO ${TABLE} (pariwar_id, field_worker_id, user_id) VALUES ($1, $2, $3)`, [v.pariwar_id, v.field_worker_id, v.user_id]);
}

describe.skipIf(!hasDatabase)('field_worker_logins — migration 0232 + RLS policy regression', { timeout: 20000 }, () => {
  setupLiveDb();

  it('positive + negative isolation; fail-closed with no scope', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const b = await seedFieldWorker(client, PARIWAR_B);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, user_id: await seedWorkerUser(client) });
    await insert(client, { pariwar_id: PARIWAR_B, field_worker_id: b, user_id: await seedWorkerUser(client) });
    await enterAppScope(client, PARIWAR_B);
    const rows = (await client.query<{ pariwar_id: string }>(`SELECT pariwar_id FROM ${TABLE}`)).rows;
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((r) => r.pariwar_id === PARIWAR_B)).toBe(true);
    await client.query('RESET ROLE');
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    await enterAppRoleNoScope(client);
    expect((await client.query(`SELECT 1 FROM ${TABLE}`)).rows).toHaveLength(0);
  });

  // Code review 2026-12-07, tightened in round 2 — the INSERT half of fail-closed (see the login-index spec for the full reasoning): an
  // unscoped `twt_app` must not write a link. The first leg's "unset" case was the empty-string case on a pooled backend (PostgreSQL keeps
  // a custom setting's placeholder once it was set), so NULL and '' are now two separate legs and the NULL one is proved to bite.
  it('FAIL-CLOSED INSERT (NULL scope): a FRESH backend where app.pariwar_id was NEVER set cannot insert — the WITH CHECK is NULL, not true', async () => {
    await onFreshBackend(async (fresh) => {
      expect(await scopeGuc(fresh)).toBeNull();
      await fresh.query('SET LOCAL ROLE twt_app');
      // Random ids: the RLS check refuses the row before any FK is looked at (a weakened policy would fail here with 23503 instead).
      await expectPgError(fresh, () => insert(fresh, { pariwar_id: PARIWAR_A, field_worker_id: randomUUID(), user_id: randomUUID() }), RLS_DENIED);
    });
  });

  it('FAIL-CLOSED INSERT (empty-string scope): twt_app on the pooled client with app.pariwar_id = \'\' cannot insert — a different case from NULL', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const user = await seedWorkerUser(client);
    await enterAppRoleNoScope(client);
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    expect(await scopeGuc(client)).toBe('');
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, user_id: user }), RLS_DENIED);
  });

  it('the NULL leg BITES: on a pg_temp clone with `… OR current_setting(…) IS NULL` added, NULL is admitted and the empty string is not', async () => {
    const r = await weakenedPolicyAdmits(TABLE, ['pariwar_id', 'field_worker_id', 'user_id'], [PARIWAR_A, randomUUID(), randomUUID()]);
    expect(r).toEqual({ nullScopeAdmitted: true, emptyScopeAdmitted: false });
  });

  it('FORCE RLS; SELECT + INSERT policies only; twt_app holds SELECT + INSERT only', async () => {
    const { client } = getTx();
    expect(await forceRls(client, TABLE)).toBe(true);
    expect(await policyCommands(client, TABLE)).toEqual(['INSERT', 'SELECT']);
    expect(await tableGrants(client, TABLE, 'twt_app')).toEqual(['INSERT', 'SELECT']);
  });

  it('twt_app inserts in its own Pariwar; cross-tenant WITH CHECK, UPDATE, DELETE and SELECT … FOR UPDATE are refused', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const b = await seedFieldWorker(client, PARIWAR_B);
    const linked = await seedFieldWorker(client, PARIWAR_A);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: linked, user_id: await seedWorkerUser(client) });
    const u1 = await seedWorkerUser(client);
    const u2 = await seedWorkerUser(client);
    await enterAppScope(client, PARIWAR_A);
    await expectAccepted(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, user_id: u1 }));
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_B, field_worker_id: b, user_id: u2 }), RLS_DENIED);
    await expectPgError(client, () => client.query(`UPDATE ${TABLE} SET created_at = now() WHERE field_worker_id = $1`, [linked]), DENIED);
    await expectPgError(client, () => client.query(`DELETE FROM ${TABLE} WHERE field_worker_id = $1`, [linked]), DENIED);
    // TR28 — the reason the sign-in takes an ADVISORY lock: a row lock needs UPDATE privilege.
    await expectPgError(client, () => client.query(`SELECT 1 FROM ${TABLE} WHERE field_worker_id = $1 FOR UPDATE`, [linked]), DENIED);
  });

  it('one link per worker and per user; FKs to the worker (composite) and to users', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const a2 = await seedFieldWorker(client, PARIWAR_A);
    const b = await seedFieldWorker(client, PARIWAR_B);
    const u = await seedWorkerUser(client);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, user_id: u });
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, user_id: randomUUID() }), { code: '23505' });
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a2, user_id: u }), {
      code: '23505',
      constraint: 'field_worker_logins_user_uq',
    });
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: b, user_id: randomUUID() }), {
      code: '23503',
      constraint: 'field_worker_logins_worker_fk',
    });
    await expectPgError(client, () => insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a2, user_id: randomUUID() }), {
      code: '23503',
      constraint: 'field_worker_logins_user_fk',
    });
  });

  it('deleting the principal takes its link with it (ON DELETE CASCADE from users)', async () => {
    const { client } = getTx();
    const a = await seedFieldWorker(client, PARIWAR_A);
    const u = await seedWorkerUser(client);
    await insert(client, { pariwar_id: PARIWAR_A, field_worker_id: a, user_id: u });
    await client.query(`DELETE FROM users WHERE id = $1`, [u]);
    expect((await client.query(`SELECT 1 FROM ${TABLE} WHERE field_worker_id = $1`, [a])).rows).toHaveLength(0);
  });
});
