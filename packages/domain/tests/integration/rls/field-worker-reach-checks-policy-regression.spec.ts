// field_worker_reach_checks table + RLS policy regression — Story 13.6a (Task 1.2; migration 0268; I5, I6; "every RLS policy ships with a test").
// The catalog shape (EXACTLY the columns — I5: ⛔ a member id, a name, a mobile, a code, a note), the CHECKs against the domain tuples, the
// indexes, the grants (`twt_service` reads for the data download), ENABLE + FORCE with three per-command policies, isolation both ways, fail-closed with
// no scope, the composite FKs, the delete / truncate triggers, and the guard (I6): born open; one move; then frozen; the clock rule. Live DB only.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { FIELD_WORKER_REACH_CHECK_OUTCOMES, FIELD_WORKER_REACH_CHECK_STATUSES } from '../../../src/schema/field_worker_reach_checks.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import { expectSqlRejected, pgErrorOf, seedFieldWorker } from '../field-worker/_fixtures.js';
import { openCheck, reachPerson } from '../field-worker/_reach-fixtures.js';

const T = 'field_worker_reach_checks';
const PREFIX = `${T} direct write rejected`;
const OPEN_SQL = `INSERT INTO ${T} (check_id, pariwar_id, field_worker_id, attribution_id) VALUES ($1, $2, $3, $4)`;
const WITHDRAW = "status = 'withdrawn', withdrawn_at = clock_timestamp()";
const ANSWER = "status = 'checked', checked_at = clock_timestamp(), checked_by = gen_random_uuid(), checked_by_display = 'Meera', outcome = 'reached'";
const literals = (def: string): string[] => [...def.matchAll(/'([a-z_]+)'::text/g)].map((m) => m[1]!);
const normalise = (s: string): string => s.replace(/[()\s]+/g, ' ').trim().toLowerCase();

interface Seeded {
  readonly workerId: string;
  readonly attributionId: string;
  readonly checkId: string;
}

async function seed(client: pg.PoolClient, p: string): Promise<Seeded> {
  await client.query('RESET ROLE');
  const workerId = await seedFieldWorker(client, p);
  const { attributionId } = await reachPerson(client, p, '720001');
  await enterAppScope(client, p);
  return { workerId, attributionId, checkId: await openCheck(client, p, workerId, attributionId) };
}

async function tryUpdate(client: pg.PoolClient, checkId: string, sets: string): Promise<{ code?: string; constraint?: string; message: string } | null> {
  await client.query('SAVEPOINT u');
  try {
    const r = await client.query(`UPDATE ${T} SET ${sets} WHERE check_id = $1`, [checkId]);
    expect(r.rowCount).toBe(1); // ⛔ a vacuous pass: the row was reached
    await client.query('RELEASE SAVEPOINT u');
    return null;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT u');
    const x = err as { code?: string; constraint?: string; message?: string };
    return { code: x.code, constraint: x.constraint, message: x.message ?? '' };
  }
}

describe.skipIf(!hasDatabase)('field_worker_reach_checks table + RLS policy regression (Story 13.6a)', () => {
  setupLiveDb();

  it('I5 — EXACTLY these columns; the stamp’s default is the statement’s clock, not the transaction’s (F15)', async () => {
    const { client } = getTx();
    const r = await client.query<{ column_name: string; udt_name: string; is_nullable: string; column_default: string | null }>(
      `SELECT column_name, udt_name, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`,
      [T],
    );
    expect(r.rows.map((c) => [c.column_name, c.udt_name, c.is_nullable])).toEqual([
      ['check_id', 'uuid', 'NO'],
      ['pariwar_id', 'uuid', 'NO'],
      ['field_worker_id', 'uuid', 'NO'],
      ['attribution_id', 'uuid', 'NO'],
      ['status', 'text', 'NO'],
      ['asked_at', 'timestamptz', 'NO'],
      ['withdrawn_at', 'timestamptz', 'YES'],
      ['checked_at', 'timestamptz', 'YES'],
      ['checked_by', 'uuid', 'YES'],
      ['checked_by_display', 'text', 'YES'],
      ['outcome', 'text', 'YES'],
    ]);
    expect(Object.fromEntries(r.rows.filter((c) => c.column_default !== null).map((c) => [c.column_name, c.column_default]))).toEqual({
      check_id: 'gen_random_uuid()',
      status: "'open'::text",
      asked_at: 'clock_timestamp()',
    });
  });

  it('the named constraints — and nothing else; both FKs composite; the two value CHECKs carry the domain tuples (LOCKSTEP); the indexes', async () => {
    const { client } = getTx();
    const r = await client.query<{ conname: string; contype: string; def: string }>(
      `SELECT conname, contype, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = $1::regclass ORDER BY conname`,
      [T],
    );
    expect(r.rows.map((c) => [c.conname, c.contype])).toEqual([
      [`${T}_attribution_fk`, 'f'],
      [`${T}_checked_by_display_nonblank`, 'c'],
      [`${T}_outcome_check`, 'c'],
      [`${T}_pkey`, 'p'],
      [`${T}_status_check`, 'c'],
      [`${T}_status_shape`, 'c'],
      [`${T}_worker_fk`, 'f'],
    ]);
    const def = (n: string): string => r.rows.find((c) => c.conname === `${T}_${n}`)!.def;
    expect(literals(def('status_check'))).toEqual([...FIELD_WORKER_REACH_CHECK_STATUSES]);
    expect(literals(def('outcome_check'))).toEqual([...FIELD_WORKER_REACH_CHECK_OUTCOMES]);
    expect(def('worker_fk')).toBe('FOREIGN KEY (pariwar_id, field_worker_id) REFERENCES field_workers(pariwar_id, field_worker_id)');
    expect(def('attribution_fk')).toBe('FOREIGN KEY (pariwar_id, attribution_id) REFERENCES member_attribution(pariwar_id, attribution_id)');
    const i = await client.query<{ name: string; def: string }>(
      `SELECT c.relname AS name, pg_get_indexdef(i.indexrelid) AS def FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid WHERE i.indrelid = $1::regclass ORDER BY 1`,
      [T],
    );
    expect(i.rows.map((x) => [x.name, normalise(x.def).replace(/^.* using btree /, '')])).toEqual([
      [`${T}_attribution_idx`, 'pariwar_id, attribution_id, asked_at desc'],
      [`${T}_one_open_uq`, "pariwar_id, attribution_id where status = 'open'::text"],
      [`${T}_pkey`, 'check_id'],
      [`${T}_queue_idx`, 'pariwar_id, status, asked_at desc, check_id desc'],
    ]);
    expect(i.rows.find((x) => x.name === `${T}_one_open_uq`)!.def).toMatch(/^CREATE UNIQUE INDEX/);
  });

  it('grants: twt_app SELECT, INSERT, UPDATE; twt_service SELECT (the data download); ⛔ DELETE to anyone; ENABLE + FORCE, three per-command policies', async () => {
    const { client } = getTx();
    const g = await client.query<{ g: string }>(
      `SELECT grantee || ' ' || privilege_type AS g FROM information_schema.role_table_grants WHERE table_name = $1 AND grantee IN ('twt_app', 'twt_service', 'PUBLIC') ORDER BY 1`,
      [T],
    );
    expect(g.rows.map((x) => x.g)).toEqual(['twt_app INSERT', 'twt_app SELECT', 'twt_app UPDATE', 'twt_service SELECT']);
    const rel = await client.query(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = $1::regclass`, [T]);
    expect(rel.rows[0]).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
    const pol = await client.query<{ policyname: string; cmd: string; roles: string[] }>(`SELECT policyname, cmd, roles::text[] AS roles FROM pg_policies WHERE tablename = $1 ORDER BY 1`, [T]);
    expect(pol.rows.map((p) => [p.policyname, p.cmd, p.roles])).toEqual([
      [`${T}_tenant_isolation_insert`, 'INSERT', ['twt_app']],
      [`${T}_tenant_isolation_select`, 'SELECT', ['twt_app']],
      [`${T}_tenant_isolation_update`, 'UPDATE', ['twt_app']],
    ]);
  });

  it('positive / negative isolation; withCheck 42501; an UPDATE cannot reach another tenant; fail-closed with no scope', async () => {
    const { client } = getTx();
    const b = await seed(client, PARIWAR_B);
    const a = await seed(client, PARIWAR_A);
    const read = async () => (await client.query(`SELECT check_id FROM ${T} WHERE check_id = ANY($1)`, [[a.checkId, b.checkId]])).rows;
    expect(await read()).toEqual([{ check_id: a.checkId }]);
    await enterAppScope(client, PARIWAR_B);
    expect(await read()).toEqual([{ check_id: b.checkId }]);
    await expectSqlRejected(client, OPEN_SQL, [randomUUID(), PARIWAR_A, a.workerId, a.attributionId], '42501');
    expect((await client.query(`UPDATE ${T} SET ${WITHDRAW} WHERE check_id = $1`, [a.checkId])).rowCount).toBe(0);
    await enterAppRoleNoScope(client);
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    expect(await read()).toHaveLength(0);
  });

  it('a check naming another Pariwar’s worker or line is refused by its COMPOSITE FK, as the OWNER too; one open per line (23505)', async () => {
    const { client } = getTx();
    const b = await seed(client, PARIWAR_B);
    const a = await seed(client, PARIWAR_A);
    await client.query('RESET ROLE');
    const tryInsert = async (worker: string, line: string) => {
      await client.query('SAVEPOINT s');
      const e = await pgErrorOf(() => client.query(OPEN_SQL, [randomUUID(), PARIWAR_A, worker, line]));
      await client.query('ROLLBACK TO SAVEPOINT s');
      return [e.code, e.constraint];
    };
    expect(await tryInsert(a.workerId, a.attributionId)).toEqual(['23505', `${T}_one_open_uq`]);
    const fresh = await reachPerson(client, PARIWAR_A, '720001');
    expect(await tryInsert(b.workerId, fresh.attributionId)).toEqual(['23503', `${T}_worker_fk`]);
    expect(await tryInsert(a.workerId, b.attributionId)).toEqual(['23503', `${T}_attribution_fk`]);
    await client.query(OPEN_SQL, [randomUUID(), PARIWAR_A, a.workerId, fresh.attributionId]); // CONTROL
  });

  it('DELETE and TRUNCATE: refused to twt_app (42501) and, for the OWNER, by their triggers (P0001), with a CONTROL', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    await expectSqlRejected(client, `DELETE FROM ${T} WHERE check_id = $1`, [a.checkId], '42501');
    await expectSqlRejected(client, `TRUNCATE ${T}`, [], '42501');
    await client.query('RESET ROLE');
    for (const [q, params] of [[`DELETE FROM ${T} WHERE check_id = $1`, [a.checkId]], [`TRUNCATE ${T}`, []]] as const) {
      await client.query('SAVEPOINT s');
      const e = await pgErrorOf(() => client.query(q, [...params]));
      await client.query('ROLLBACK TO SAVEPOINT s');
      expect(e.code).toBe('P0001');
      expect(e.message).toContain('a check is never deleted');
    }
    await client.query("SET LOCAL session_replication_role = 'replica'");
    expect((await client.query(`DELETE FROM ${T} WHERE check_id = $1`, [a.checkId])).rowCount).toBe(1);
    await client.query("SET LOCAL session_replication_role = 'origin'");
  });

  it('I6 — born OPEN and never in the future', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    await client.query('RESET ROLE');
    const fresh = await reachPerson(client, PARIWAR_A, '720001');
    await enterAppScope(client, PARIWAR_A);
    const insert = async (cols: string, vals: string) => {
      await client.query('SAVEPOINT s');
      const e = await pgErrorOf(() => client.query(`INSERT INTO ${T} (pariwar_id, field_worker_id, attribution_id, ${cols}) VALUES ($1, $2, $3, ${vals})`, [PARIWAR_A, a.workerId, fresh.attributionId]));
      await client.query('ROLLBACK TO SAVEPOINT s');
      return e;
    };
    expect((await insert('status, withdrawn_at', "'withdrawn', clock_timestamp()")).message).toContain(`${PREFIX} — a check is asked, never inserted answered or taken back`);
    expect((await insert('asked_at', "clock_timestamp() + interval '1 minute'")).message).toContain('never in the future');
  });

  it.each([
    ['taken back', WITHDRAW],
    ['answered', ANSWER],
  ])('I6 — %s ONCE, then FROZEN: ⛔ the other move, ⛔ an edit, ⛔ a re-open', async (_name, move) => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    expect(await tryUpdate(client, a.checkId, move)).toBeNull();
    for (const sets of [WITHDRAW, ANSWER, "outcome = 'not_reached'", "status = 'open', withdrawn_at = NULL, checked_at = NULL, checked_by = NULL, checked_by_display = NULL, outcome = NULL"]) {
      const e = await tryUpdate(client, a.checkId, sets);
      expect([e?.code, e?.message.includes('is never changed')], sets).toEqual(['P0001', true]);
    }
  });

  it('I6 — an open check changes only by its two moves; its worker, line and ask are immutable; the stamp is the database’s (F15)', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    expect((await tryUpdate(client, a.checkId, "asked_at = clock_timestamp() - interval '1 day'"))?.message).toContain('changes only by being taken back or answered');
    for (const extra of ['field_worker_id = gen_random_uuid()', 'attribution_id = gen_random_uuid()', "asked_at = asked_at - interval '1 day'"]) {
      expect((await tryUpdate(client, a.checkId, `${WITHDRAW}, ${extra}`))?.message, extra).toContain('are immutable');
    }
    for (const at of ["clock_timestamp() + interval '1 minute'", "asked_at - interval '1 second'"]) {
      expect((await tryUpdate(client, a.checkId, WITHDRAW.replace('clock_timestamp()', at)))?.message, at).toContain('is stamped by the database clock');
      expect((await tryUpdate(client, a.checkId, ANSWER.replace('clock_timestamp()', at)))?.message, at).toContain('is stamped by the database clock');
    }
    expect(await tryUpdate(client, a.checkId, WITHDRAW.replace('clock_timestamp()', 'asked_at'))).toBeNull(); // CONTROL — the boundary
  });

  it('the shape CHECK: each status carries its own columns only; a blank officer name is refused', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    for (const sets of [`${WITHDRAW}, outcome = 'reached'`, "status = 'withdrawn'", `${ANSWER}, withdrawn_at = clock_timestamp()`, ANSWER.replace("outcome = 'reached'", 'outcome = NULL'), ANSWER.replace('checked_by = gen_random_uuid()', 'checked_by = NULL')]) {
      expect((await tryUpdate(client, a.checkId, sets))?.constraint, sets).toBe(`${T}_status_shape`);
    }
    expect((await tryUpdate(client, a.checkId, ANSWER.replace("'Meera'", "'  '")))?.constraint).toBe(`${T}_checked_by_display_nonblank`);
    expect((await tryUpdate(client, a.checkId, ANSWER.replace("'reached'", "'gone'")))?.constraint).toBe(`${T}_outcome_check`);
  });
});
