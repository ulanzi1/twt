// field_worker_visit_plans table + RLS policy regression — Story 13.3c (Task 1.1, 1.6; migration 0234; AC7; I1; architecture "every RLS
// policy ships with a test"). Mirrors field-worker-move-requests-policy-regression: the catalog shape (EXACTLY the closed-field columns —
// I1's column test, RED against a `place` / `note` column —, the named CHECKs with the kind / status value lists sourced from the domain
// tuples, the FK-target UNIQUE, the one index), the grants, ENABLE + FORCE with three per-command policies, positive + negative
// isolation, the withCheck 42501, the fail-closed probe, the delete / truncate triggers, and the guard trigger (C1; QC2 (a)). Raw INSERTs
// set the writer guards so the triggers step aside. Live DB only.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { FIELD_WORKER_VISIT_KINDS, FIELD_WORKER_VISIT_STATUSES } from '../../../src/schema/field_worker_visit_plans.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import { GUARD_OFF, GUARD_ON, RAW_INSERT_SQL, expectSqlRejected, pgErrorOf, rawInsertParams } from '../field-worker/_fixtures.js';

const VISIT_ON = "SET LOCAL app.field_worker_visit_writer = 'on'";
const VISIT_OFF = "SET LOCAL app.field_worker_visit_writer = 'off'";
const VISIT_PREFIX = 'field_worker_visit_plans direct write rejected';

/** An opening-shaped visit INSERT — 5 parameters. */
const VISIT_INSERT_SQL = `INSERT INTO field_worker_visit_plans
  (visit_id, pariwar_id, field_worker_id, planned_on, kind, district, expected_people, status, met_people, state_event_version)
  VALUES ($1, $2, $3, $4::date, $5, 'Patna', 12, 'planned', NULL, 1)`;

const normalise = (sql: string): string => sql.replace(/[()\s]+/g, ' ').trim().toLowerCase();
const literals = (def: string): string[] => [...def.matchAll(/'([a-z0-9_]+)'::text/g)].map((m) => m[1]!);

async function tryVisitUpdate(client: pg.PoolClient, visitId: string, sets: string): Promise<{ code?: string; constraint?: string; message: string } | null> {
  await client.query('SAVEPOINT u');
  try {
    await client.query(`UPDATE field_worker_visit_plans SET ${sets} WHERE visit_id = $1`, [visitId]);
    await client.query('RELEASE SAVEPOINT u');
    return null;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT u');
    const x = err as { code?: string; constraint?: string; message?: string };
    return { code: x.code, constraint: x.constraint, message: x.message ?? '' };
  }
}

describe.skipIf(!hasDatabase)('field_worker_visit_plans table + RLS policy regression (Story 13.3c)', () => {
  setupLiveDb();

  /** A worker in `pariwarId` (raw, guarded) plus one opening-shaped visit. Leaves the session in that scope. */
  async function seedVisit(client: pg.PoolClient, pariwarId: string): Promise<{ workerId: string; visitId: string }> {
    const workerId = randomUUID();
    const visitId = randomUUID();
    await enterAppScope(client, pariwarId);
    await client.query(GUARD_ON);
    await client.query(RAW_INSERT_SQL, rawInsertParams(workerId, pariwarId));
    await client.query(GUARD_OFF);
    await client.query(VISIT_ON);
    await client.query(VISIT_INSERT_SQL, [visitId, pariwarId, workerId, '2026-12-10', 'school_visit']);
    await client.query(VISIT_OFF);
    return { workerId, visitId };
  }

  it('I1 — EXACTLY the closed-field columns, their types and NOT NULLs (⛔ a place, a note, a name, an audit id); only the two timestamps default', async () => {
    const { client } = getTx();
    const r = await client.query<{ column_name: string; udt_name: string; is_nullable: string; column_default: string | null }>(
      `SELECT column_name, udt_name, is_nullable, column_default FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'field_worker_visit_plans' ORDER BY ordinal_position`,
    );
    expect(r.rows.map((c) => [c.column_name, c.udt_name, c.is_nullable])).toEqual([
      ['visit_id', 'uuid', 'NO'],
      ['pariwar_id', 'uuid', 'NO'],
      ['field_worker_id', 'uuid', 'NO'],
      ['planned_on', 'date', 'NO'],
      ['kind', 'text', 'NO'],
      ['district', 'text', 'NO'],
      ['expected_people', 'int4', 'NO'],
      ['status', 'text', 'NO'],
      ['met_people', 'int4', 'YES'],
      ['state_event_version', 'int8', 'NO'],
      ['created_at', 'timestamptz', 'NO'],
      ['updated_at', 'timestamptz', 'NO'],
    ]);
    const defaults = Object.fromEntries(r.rows.filter((c) => c.column_default !== null).map((c) => [c.column_name, c.column_default]));
    expect(defaults).toEqual({ created_at: 'now()', updated_at: 'now()' }); // ⛔ default on the id (server-minted — the stream id)
  });

  it('the named constraints — and nothing else; the kind / status CHECKs carry exactly the domain tuples (LOCKSTEP, Task 1.6)', async () => {
    const { client } = getTx();
    const r = await client.query<{ conname: string; contype: string; def: string }>(
      `SELECT conname, contype, pg_get_constraintdef(oid) AS def FROM pg_constraint
        WHERE conrelid = 'field_worker_visit_plans'::regclass ORDER BY conname`,
    );
    expect(r.rows.map((c) => [c.conname, c.contype])).toEqual([
      ['field_worker_visit_plans_district_nonblank', 'c'],
      ['field_worker_visit_plans_expected_people_check', 'c'],
      ['field_worker_visit_plans_kind_check', 'c'],
      ['field_worker_visit_plans_met_people_check', 'c'],
      ['field_worker_visit_plans_met_people_pair', 'c'],
      ['field_worker_visit_plans_pariwar_visit_uq', 'u'],
      ['field_worker_visit_plans_pkey', 'p'],
      ['field_worker_visit_plans_status_check', 'c'],
      ['field_worker_visit_plans_worker_fk', 'f'],
    ]);
    const def = (n: string): string => r.rows.find((c) => c.conname === n)!.def;
    expect(literals(def('field_worker_visit_plans_kind_check'))).toEqual([...FIELD_WORKER_VISIT_KINDS]);
    expect(literals(def('field_worker_visit_plans_status_check'))).toEqual([...FIELD_WORKER_VISIT_STATUSES]);
    expect(def('field_worker_visit_plans_pariwar_visit_uq')).toBe('UNIQUE (pariwar_id, visit_id)');
    expect(def('field_worker_visit_plans_worker_fk')).toBe('FOREIGN KEY (pariwar_id, field_worker_id) REFERENCES field_workers(pariwar_id, field_worker_id)');
  });

  it('the one index serves both views and the cap: (pariwar_id, field_worker_id, status, planned_on, visit_id)', async () => {
    const { client } = getTx();
    const r = await client.query<{ indexname: string; def: string }>(
      `SELECT c.relname AS indexname, pg_get_indexdef(i.indexrelid) AS def
         FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
        WHERE i.indrelid = 'field_worker_visit_plans'::regclass ORDER BY c.relname`,
    );
    expect(r.rows.map((x) => x.indexname)).toEqual([
      'field_worker_visit_plans_pariwar_visit_uq',
      'field_worker_visit_plans_pkey',
      'field_worker_visit_plans_worker_status_idx',
    ]);
    const idx = r.rows.find((x) => x.indexname === 'field_worker_visit_plans_worker_status_idx')!;
    expect(normalise(idx.def).replace(/^.* using btree /, '')).toBe('pariwar_id, field_worker_id, status, planned_on, visit_id');
  });

  it('twt_app holds SELECT, INSERT, UPDATE — ⛔ DELETE, ⛔ TRUNCATE; ENABLE + FORCE with three per-command policies', async () => {
    const { client } = getTx();
    const grants = await client.query<{ privilege_type: string }>(
      `SELECT privilege_type FROM information_schema.role_table_grants
        WHERE table_name = 'field_worker_visit_plans' AND grantee = 'twt_app' ORDER BY privilege_type`,
    );
    expect(grants.rows.map((g) => g.privilege_type)).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    const rel = await client.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = 'field_worker_visit_plans'::regclass`,
    );
    expect(rel.rows[0]).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
    const pol = await client.query<{ policyname: string; cmd: string; roles: string[] }>(
      `SELECT policyname, cmd, roles::text[] AS roles FROM pg_policies WHERE tablename = 'field_worker_visit_plans' ORDER BY policyname`,
    );
    expect(pol.rows.map((p) => [p.policyname, p.cmd, p.roles])).toEqual([
      ['field_worker_visit_plans_tenant_isolation_insert', 'INSERT', ['twt_app']],
      ['field_worker_visit_plans_tenant_isolation_select', 'SELECT', ['twt_app']],
      ['field_worker_visit_plans_tenant_isolation_update', 'UPDATE', ['twt_app']],
    ]);
  });

  it('positive / negative isolation; withCheck 42501; an UPDATE cannot reach another tenant; fail-closed with no scope', async () => {
    const { client } = getTx();
    const b = await seedVisit(client, PARIWAR_B);
    const a = await seedVisit(client, PARIWAR_A);
    const ids = [a.visitId, b.visitId];
    const read = async () => (await client.query('SELECT visit_id FROM field_worker_visit_plans WHERE visit_id = ANY($1)', [ids])).rows;
    expect(await read()).toEqual([{ visit_id: a.visitId }]);
    await enterAppScope(client, PARIWAR_B);
    expect(await read()).toEqual([{ visit_id: b.visitId }]);
    await client.query(VISIT_ON);
    await expectSqlRejected(client, VISIT_INSERT_SQL, [randomUUID(), PARIWAR_A, a.workerId, '2026-12-10', 'other'], '42501');
    const u = await client.query('UPDATE field_worker_visit_plans SET state_event_version = 2 WHERE visit_id = $1', [a.visitId]);
    expect(u.rowCount).toBe(0);
    await client.query(VISIT_OFF);
    await enterAppRoleNoScope(client);
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    expect(await read()).toHaveLength(0);
  });

  it('as twt_app: DELETE and TRUNCATE are refused (42501); as the OWNER: by their own triggers (P0001), with a CONTROL', async () => {
    const { client } = getTx();
    const a = await seedVisit(client, PARIWAR_A);
    await expectSqlRejected(client, 'DELETE FROM field_worker_visit_plans WHERE visit_id = $1', [a.visitId], '42501');
    await expectSqlRejected(client, 'TRUNCATE field_worker_visit_plans', [], '42501');
    await client.query('RESET ROLE');
    await client.query('SAVEPOINT own_delete');
    const del = await pgErrorOf(() => client.query('DELETE FROM field_worker_visit_plans WHERE visit_id = $1', [a.visitId]));
    await client.query('ROLLBACK TO SAVEPOINT own_delete');
    expect(del.code).toBe('P0001');
    expect(del.message).toContain('a visit is never deleted');
    await client.query('SAVEPOINT own_truncate');
    const trunc = await pgErrorOf(() => client.query('TRUNCATE field_worker_visit_plans'));
    await client.query('ROLLBACK TO SAVEPOINT own_truncate');
    expect(trunc.code).toBe('P0001');
    expect(trunc.message).toContain('TRUNCATE rejected');
    // CONTROL — with the triggers off the same owner DELETE removes the row, so the TRIGGER refused it above.
    await client.query('SAVEPOINT own_control');
    await client.query("SET LOCAL session_replication_role = 'replica'");
    const gone = await client.query('DELETE FROM field_worker_visit_plans WHERE visit_id = $1', [a.visitId]);
    await client.query('ROLLBACK TO SAVEPOINT own_control');
    expect(gone.rowCount).toBe(1);
  });

  it('the guard (C1): an unguarded INSERT or UPDATE is refused', async () => {
    const { client } = getTx();
    const a = await seedVisit(client, PARIWAR_A);
    await client.query('SAVEPOINT s');
    const ins = await pgErrorOf(() => client.query(VISIT_INSERT_SQL, [randomUUID(), PARIWAR_A, a.workerId, '2026-12-10', 'other']));
    await client.query('ROLLBACK TO SAVEPOINT s');
    expect(ins.code).toBe('P0001');
    expect(ins.message).toContain(`${VISIT_PREFIX} — only the visit projector may create a visit`);
    const upd = await tryVisitUpdate(client, a.visitId, 'state_event_version = 2');
    expect(upd?.code).toBe('P0001');
    expect(upd?.message).toContain('only the visit projector may update a visit');
  });

  it('the guard (I1): an opening INSERT that is not planned / version 1 / no people met is refused — with a CONTROL', async () => {
    const { client } = getTx();
    const a = await seedVisit(client, PARIWAR_A);
    await client.query(VISIT_ON);
    const shaped = `INSERT INTO field_worker_visit_plans
      (visit_id, pariwar_id, field_worker_id, planned_on, kind, district, expected_people, status, met_people, state_event_version)
      VALUES ($1, $2, $3, '2026-12-10', 'other', 'Patna', 1, $4, $5, $6)`;
    for (const [status, met, version] of [
      ['done', 3, 1],
      ['cancelled', null, 1],
      ['planned', null, 2],
    ] as const) {
      await client.query('SAVEPOINT s');
      const e = await pgErrorOf(() => client.query(shaped, [randomUUID(), PARIWAR_A, a.workerId, status, met, version]));
      await client.query('ROLLBACK TO SAVEPOINT s');
      expect(e.code, `${status}/${String(version)}`).toBe('P0001');
      expect(e.message).toContain('an opening INSERT must be planned');
    }
    await client.query(shaped, [randomUUID(), PARIWAR_A, a.workerId, 'planned', null, 1]); // CONTROL
  });

  it('the guard: identity and district are immutable; the version strictly increases; a projected change at version + 1 is admitted (CONTROL)', async () => {
    const { client } = getTx();
    const a = await seedVisit(client, PARIWAR_A);
    await client.query(VISIT_ON);
    for (const sets of ["district = 'Gaya', state_event_version = 2", `field_worker_id = '${randomUUID()}', state_event_version = 2`, "created_at = now() - interval '1 day', state_event_version = 2"]) {
      expect((await tryVisitUpdate(client, a.visitId, sets))?.message, sets).toContain('identity and district are immutable');
    }
    expect((await tryVisitUpdate(client, a.visitId, "kind = 'other', state_event_version = 1"))?.message).toContain('must strictly increase');
    expect(await tryVisitUpdate(client, a.visitId, "planned_on = '2026-12-12', kind = 'union_hall', expected_people = 40, state_event_version = 2")).toBeNull();
  });

  it('the guard (QC2 (a)): a done or cancelled visit is FROZEN', async () => {
    const { client } = getTx();
    for (const sets of ["status = 'done', met_people = 4, state_event_version = 2", "status = 'cancelled', state_event_version = 2"]) {
      const a = await seedVisit(client, PARIWAR_A);
      await client.query(VISIT_ON);
      expect(await tryVisitUpdate(client, a.visitId, sets)).toBeNull();
      const e = await tryVisitUpdate(client, a.visitId, "status = 'planned', met_people = NULL, state_event_version = 3");
      expect(e?.code).toBe('P0001');
      expect(e?.message).toContain('a final visit');
    }
  });

  it('the CHECKs fire: a kind outside the four, counts outside 0–999, met people without done (and done without them), a blank district; the FK (23503)', async () => {
    const { client } = getTx();
    const a = await seedVisit(client, PARIWAR_A);
    await client.query(VISIT_ON);
    expect((await tryVisitUpdate(client, a.visitId, "kind = 'market', state_event_version = 2"))?.constraint).toBe('field_worker_visit_plans_kind_check');
    expect((await tryVisitUpdate(client, a.visitId, 'expected_people = 1000, state_event_version = 2'))?.constraint).toBe(
      'field_worker_visit_plans_expected_people_check',
    );
    expect((await tryVisitUpdate(client, a.visitId, 'expected_people = -1, state_event_version = 2'))?.constraint).toBe(
      'field_worker_visit_plans_expected_people_check',
    );
    expect((await tryVisitUpdate(client, a.visitId, 'met_people = 3, state_event_version = 2'))?.constraint).toBe('field_worker_visit_plans_met_people_pair');
    expect((await tryVisitUpdate(client, a.visitId, "status = 'done', state_event_version = 2"))?.constraint).toBe('field_worker_visit_plans_met_people_pair');
    expect((await tryVisitUpdate(client, a.visitId, "status = 'done', met_people = 1000, state_event_version = 2"))?.constraint).toBe(
      'field_worker_visit_plans_met_people_check',
    );
    await client.query('SAVEPOINT s');
    const blank = await pgErrorOf(() =>
      client.query(
        `INSERT INTO field_worker_visit_plans (visit_id, pariwar_id, field_worker_id, planned_on, kind, district, expected_people, status, state_event_version)
         VALUES ($1, $2, $3, '2026-12-10', 'other', '  ', 1, 'planned', 1)`,
        [randomUUID(), PARIWAR_A, a.workerId],
      ),
    );
    await client.query('ROLLBACK TO SAVEPOINT s');
    expect(blank.constraint).toBe('field_worker_visit_plans_district_nonblank');
    await client.query('SAVEPOINT s');
    const fk = await pgErrorOf(() => client.query(VISIT_INSERT_SQL, [randomUUID(), PARIWAR_A, randomUUID(), '2026-12-10', 'other']));
    await client.query('ROLLBACK TO SAVEPOINT s');
    expect(fk.code).toBe('23503');
  });
});
