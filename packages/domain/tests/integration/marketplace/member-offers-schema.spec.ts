// Story 12.3 (Task 1; AC9 grants, AC10 positions; Decision `2026-12-01-538` QE3 A, QE18) — migration 0227, live. Per-test ROLLBACK.
// (1) The data export's read grants for the jobs login: `twt_service` SELECT on `marketplace_lead_handoffs` and `marketplace_partners`
// and NOTHING that writes (TR25 / TR34 — CI connects as the superuser, so this catalog read is the only check before production).
// (2) `marketplace_module_shelf_positions`: the grants (INSERT / UPDATE narrowed by column, ⛔ DELETE, ⛔ `twt_service`), FORCE RLS with
// the three per-command policies on the Pariwar GUC (each REQUIRED clause present — 12.5b RP5), the position CHECK at 0 / 1 / 9999 /
// 10000, the composite FK refusing another Pariwar's module, and the policies WORKING as `twt_app`.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  SHELF_POSITION_MAX,
  SHELF_POSITION_MIN,
  SHELF_UNPOSITIONED_SENTINEL,
} from '../../../src/schema/marketplace_module_shelf_positions.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import { expectSqlRejected, seedPartner } from './_fixtures.js';
import { expectRefused, seedModule } from './_lead-handoff-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const POSITIONS = 'marketplace_module_shelf_positions';
const HANDOFFS = 'marketplace_lead_handoffs';
const PARTNERS = 'marketplace_partners';

async function insertPosition(client: Client, pariwarId: string, moduleId: string, position: number): Promise<void> {
  await client.query(
    `INSERT INTO ${POSITIONS} (module_id, pariwar_id, position, set_by_actor_id, audit_id) VALUES ($1, $2, $3, $4, $5)`,
    [moduleId, pariwarId, position, randomUUID(), randomUUID()],
  );
}

describe.skipIf(!hasDatabase)('Story 12.3 — the export grants (0227, QE18)', () => {
  setupLiveDb();

  it('AC9 / TR34: twt_service holds SELECT on the handoffs and the partners — and nothing that writes, at any granularity', async () => {
    const { client } = getTx();
    const can = async (role: string, table: string, priv: string): Promise<boolean> =>
      (await client.query<{ ok: boolean }>('SELECT has_table_privilege($1, $2, $3) AS ok', [role, table, priv])).rows[0]!.ok;
    const canAnyColumn = async (role: string, table: string, priv: string): Promise<boolean> =>
      (await client.query<{ ok: boolean }>('SELECT has_any_column_privilege($1, $2, $3) AS ok', [role, table, priv])).rows[0]!.ok;
    for (const t of [HANDOFFS, PARTNERS]) {
      expect(await can('twt_service', t, 'SELECT'), `twt_service SELECT ${t}`).toBe(true);
      for (const priv of ['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) {
        expect(await can('twt_service', t, priv), `twt_service ${priv} ${t}`).toBe(false);
      }
      expect(await canAnyColumn('twt_service', t, 'INSERT'), `twt_service any-column INSERT ${t}`).toBe(false);
      expect(await canAnyColumn('twt_service', t, 'UPDATE'), `twt_service any-column UPDATE ${t}`).toBe(false);
    }
    // By literal grantee too (`has_*_privilege` would also be true through a PUBLIC grant — the grant is THIS one).
    const { rows } = await client.query<{ table_name: string; privilege_type: string }>(
      `SELECT table_name, privilege_type FROM information_schema.role_table_grants
        WHERE grantee = 'twt_service' AND table_name = ANY($1::text[]) ORDER BY table_name, privilege_type`,
      [[HANDOFFS, PARTNERS]],
    );
    expect(rows.map((r) => `${r.table_name}:${r.privilege_type}`)).toEqual([`${HANDOFFS}:SELECT`, `${PARTNERS}:SELECT`]);
  });
});

describe.skipIf(!hasDatabase)('Story 12.3 — the shelf positions (0227, QE3 A)', () => {
  setupLiveDb();

  it('AC10 / TR25: the grants are exactly SELECT + narrowed INSERT / UPDATE for twt_app; ⛔ DELETE; ⛔ twt_service', async () => {
    const { client } = getTx();
    const table = await client.query<{ grantee: string; privilege_type: string }>(
      `SELECT grantee, privilege_type FROM information_schema.role_table_grants
        WHERE grantee IN ('twt_app', 'twt_service') AND table_name = $1 ORDER BY grantee, privilege_type`,
      [POSITIONS],
    );
    expect(table.rows.map((r) => `${r.grantee}:${r.privilege_type}`)).toEqual(['twt_app:SELECT']);
    const cols = await client.query<{ grantee: string; privilege_type: string; column_name: string }>(
      `SELECT grantee, privilege_type, column_name FROM information_schema.column_privileges
        WHERE grantee IN ('twt_app', 'twt_service') AND table_name = $1 AND privilege_type IN ('INSERT', 'UPDATE')`,
      [POSITIONS],
    );
    const of = (g: string, p: string) => cols.rows.filter((r) => r.grantee === g && r.privilege_type === p).map((r) => r.column_name).sort();
    expect(of('twt_app', 'INSERT')).toEqual(['audit_id', 'module_id', 'pariwar_id', 'position', 'set_by_actor_id']);
    expect(of('twt_app', 'UPDATE')).toEqual(['audit_id', 'position', 'set_by_actor_id', 'updated_at']);
    expect(of('twt_service', 'INSERT')).toEqual([]);
    expect(of('twt_service', 'UPDATE')).toEqual([]);
    const can = async (role: string, priv: string): Promise<boolean> =>
      (await client.query<{ ok: boolean }>('SELECT has_table_privilege($1, $2, $3) AS ok', [role, POSITIONS, priv])).rows[0]!.ok;
    expect(await can('twt_app', 'DELETE')).toBe(false);
    expect(await can('twt_app', 'TRUNCATE')).toBe(false);
    for (const priv of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) expect(await can('twt_service', priv), `twt_service ${priv}`).toBe(false);
  });

  it('AC10: FORCE RLS with exactly the select / insert / update policies (⛔ FOR ALL), each REQUIRED clause on the Pariwar GUC', async () => {
    const { client } = getTx();
    const rel = await client.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = $1`,
      [POSITIONS],
    );
    expect(rel.rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
    const pol = await client.query<{ policyname: string; cmd: string; roles: string; qual: string | null; with_check: string | null }>(
      `SELECT policyname, cmd, roles::text AS roles, qual, with_check FROM pg_policies WHERE tablename = $1 ORDER BY cmd`,
      [POSITIONS],
    );
    expect(pol.rows.map((r) => r.cmd)).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    const onGuc = /^\(pariwar_id = \(NULLIF\(current_setting\('app\.pariwar_id'::text, true\), ''::text\)\)::uuid\)$/;
    const required: Record<string, { qual: boolean; withCheck: boolean }> = {
      SELECT: { qual: true, withCheck: false },
      INSERT: { qual: false, withCheck: true },
      UPDATE: { qual: true, withCheck: true },
    };
    for (const p of pol.rows) {
      expect(p.roles).toBe('{twt_app}');
      expect(p.policyname).toBe(`${POSITIONS}_tenant_isolation_${p.cmd.toLowerCase()}`);
      const need = required[p.cmd]!;
      if (need.qual) expect(p.qual, `${p.policyname} USING`).toMatch(onGuc);
      else expect(p.qual, `${p.policyname} USING`).toBeNull();
      if (need.withCheck) expect(p.with_check, `${p.policyname} WITH CHECK`).toMatch(onGuc);
      else expect(p.with_check, `${p.policyname} WITH CHECK`).toBeNull();
    }
  });

  it('AC10: the CHECK refuses 0 and 10000 (23514, by name); 1 and 9999 land; the constants are the CHECK\'s bounds', async () => {
    const { client } = getTx();
    expect([SHELF_POSITION_MIN, SHELF_POSITION_MAX, SHELF_UNPOSITIONED_SENTINEL]).toEqual([1, 9999, 10_000]);
    const { rows } = await client.query<{ def: string }>(
      `SELECT pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conname = 'marketplace_module_shelf_positions_position_check'`,
    );
    expect(rows[0]!.def).toBe('CHECK ((("position" >= 1) AND ("position" <= 9999)))');
    const partnerId = await seedPartner(client, PARIWAR_A);
    for (const bad of [0, 10_000, -1]) {
      const m = await seedModule(client, PARIWAR_A, partnerId);
      await expectRefused(
        client,
        `INSERT INTO ${POSITIONS} (module_id, pariwar_id, position, set_by_actor_id, audit_id) VALUES ($1, $2, $3, $4, $5)`,
        [m, PARIWAR_A, bad, randomUUID(), randomUUID()],
        '23514',
        { constraint: 'marketplace_module_shelf_positions_position_check' },
      );
    }
    // Controls: both edges land.
    for (const good of [1, 9999]) await insertPosition(client, PARIWAR_A, await seedModule(client, PARIWAR_A, partnerId), good);
  });

  it('AC10: the composite FK refuses another Pariwar\'s module and an unknown module (23503, by name)', async () => {
    const { client } = getTx();
    const mb = await seedModule(client, PARIWAR_B, await seedPartner(client, PARIWAR_B));
    for (const moduleId of [mb, randomUUID()]) {
      await expectRefused(
        client,
        `INSERT INTO ${POSITIONS} (module_id, pariwar_id, position, set_by_actor_id, audit_id) VALUES ($1, $2, 1, $3, $4)`,
        [moduleId, PARIWAR_A, randomUUID(), randomUUID()],
        '23503',
        { constraint: 'marketplace_module_shelf_positions_module_fk' },
      );
    }
    // Control: B's module under B lands.
    await insertPosition(client, PARIWAR_B, mb, 3);
  });

  it('AC10 / RP5: as twt_app, another Pariwar\'s position is invisible and un-updatable; a row for another Pariwar or with ⛔ scope is refused; ⛔ DELETE; ⛔ updated_at on INSERT', async () => {
    const { client } = getTx();
    const ma = await seedModule(client, PARIWAR_A, await seedPartner(client, PARIWAR_A));
    const ma2 = await seedModule(client, PARIWAR_A, await seedPartner(client, PARIWAR_A));
    const mb = await seedModule(client, PARIWAR_B, await seedPartner(client, PARIWAR_B));
    await insertPosition(client, PARIWAR_B, mb, 7); // B's row, as the superuser
    await enterAppScope(client, PARIWAR_A);
    // Control: A's own UPSERT lands, is seen and is updated (the DO UPDATE arm sets updated_at from the DB clock).
    const upsert = `INSERT INTO ${POSITIONS} (module_id, pariwar_id, position, set_by_actor_id, audit_id) VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (module_id) DO UPDATE SET position = EXCLUDED.position, set_by_actor_id = EXCLUDED.set_by_actor_id,
        audit_id = EXCLUDED.audit_id, updated_at = clock_timestamp()`;
    expect((await client.query(upsert, [ma, PARIWAR_A, 2, randomUUID(), randomUUID()])).rowCount).toBe(1);
    expect((await client.query(upsert, [ma, PARIWAR_A, 5, randomUUID(), randomUUID()])).rowCount).toBe(1);
    expect((await client.query(`SELECT pariwar_id, position FROM ${POSITIONS} WHERE module_id = ANY($1::uuid[])`, [[ma, mb]])).rows).toEqual([
      { pariwar_id: PARIWAR_A, position: 5 },
    ]);
    // B's row: invisible, and an UPDATE matches nothing.
    expect((await client.query(`UPDATE ${POSITIONS} SET position = 1 WHERE module_id = $1`, [mb])).rowCount).toBe(0);
    // A row naming B, from A's scope → the INSERT WITH CHECK (42501).
    await expectSqlRejected(client, upsert, [mb, PARIWAR_B, 1, randomUUID(), randomUUID()], '42501');
    // ⛔ DELETE, ⛔ a caller-chosen updated_at (column grant) — both 42501.
    await expectSqlRejected(client, `DELETE FROM ${POSITIONS} WHERE module_id = $1`, [ma], '42501');
    await expectSqlRejected(
      client,
      `INSERT INTO ${POSITIONS} (module_id, pariwar_id, position, set_by_actor_id, audit_id, updated_at) VALUES ($1, $2, 1, $3, $4, now() - interval '9 days')`,
      [ma2, PARIWAR_A, randomUUID(), randomUUID()],
      '42501',
    );
    // ⛔ scope: nothing seen, nothing updated, nothing inserted.
    await client.query('RESET ROLE');
    await enterAppRoleNoScope(client);
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    expect((await client.query(`SELECT 1 FROM ${POSITIONS} WHERE module_id = ANY($1::uuid[])`, [[ma, mb]])).rows).toHaveLength(0);
    expect((await client.query(`UPDATE ${POSITIONS} SET position = 1 WHERE module_id = ANY($1::uuid[])`, [[ma, mb]])).rowCount).toBe(0);
    await expectSqlRejected(client, upsert, [ma2, PARIWAR_A, 1, randomUUID(), randomUUID()], '42501');
    await client.query('RESET ROLE');
    // B's row is exactly as the superuser wrote it.
    expect((await client.query(`SELECT position FROM ${POSITIONS} WHERE module_id = $1`, [mb])).rows).toEqual([{ position: 7 }]);
  });

  it('the named constraints and the only index (the primary key) are exactly these', async () => {
    const { client } = getTx();
    const con = await client.query<{ conname: string }>(
      `SELECT conname FROM pg_constraint WHERE conrelid = $1::regclass AND contype IN ('c', 'f', 'p') ORDER BY conname`,
      [POSITIONS],
    );
    expect(con.rows.map((r) => r.conname)).toEqual([
      'marketplace_module_shelf_positions_module_fk',
      'marketplace_module_shelf_positions_pkey',
      'marketplace_module_shelf_positions_position_check',
    ]);
    const idx = await client.query<{ indexdef: string }>(`SELECT indexdef FROM pg_indexes WHERE tablename = $1`, [POSITIONS]);
    expect(idx.rows.map((r) => /\((.*)\)\s*$/.exec(r.indexdef)?.[1])).toEqual(['module_id']);
  });
});
