// field_worker_signals table + RLS policy regression — Story 13.6 (Task 2.1; migration 0246; AC6 (c); I3, I5, I6; architecture "every RLS
// policy ships with a test"). Mirrors field-worker-visit-plans-policy-regression: the catalog shape (EXACTLY the columns — I5's column test:
// ⛔ a member id, a name, a mobile, a code, a score / severity / recommended-action column), the named CHECKs with the kind / status /
// outcome / context value lists sourced from the domain tuples, the indexes, the grants, ENABLE + FORCE with three per-command policies,
// positive + negative isolation, the withCheck 42501, fail-closed with no scope, the delete / truncate triggers, and the guard trigger (I6):
// born open; `open → reviewed` exactly once; then frozen (⛔ edit, ⛔ re-open, ⛔ the note scrub — row 13-1e's, KD2); the CHECK already
// admits the scrub's shape (an OWNER leg in replica mode — the triggers off, the CHECKs on). Live DB only.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import {
  FIELD_WORKER_SIGNAL_CONTEXTS,
  FIELD_WORKER_SIGNAL_KINDS,
  FIELD_WORKER_SIGNAL_OUTCOMES,
  FIELD_WORKER_SIGNAL_STATUSES,
} from '../../../src/schema/field_worker_signals.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope } from '../_helpers.js';
import { GUARD_OFF, GUARD_ON, RAW_INSERT_SQL, expectSqlRejected, pgErrorOf, rawInsertParams } from '../field-worker/_fixtures.js';

const PREFIX = 'field_worker_signals direct write rejected';

/** An OPEN `many_signups` pattern — 3 parameters (signal id, Pariwar, worker). */
const OPEN_SQL = `INSERT INTO field_worker_signals
  (signal_id, pariwar_id, field_worker_id, kind, window_from, window_to, observed, checked, threshold_count, threshold_percent)
  VALUES ($1, $2, $3, 'many_signups', now() - interval '24 hours', now(), 25, NULL, 20, NULL)`;
/** The review an officer records. */
const REVIEW_SETS = "status = 'reviewed', reviewed_at = now(), reviewed_by = gen_random_uuid(), reviewed_by_display = 'Meera', outcome = 'has_reason', context = 'school_or_campus', note_ciphertext = 'v1:sealed'";

const normalise = (sql: string): string => sql.replace(/[()\s]+/g, ' ').trim().toLowerCase();
const literals = (def: string): string[] => [...def.matchAll(/'([a-z0-9_]+)'::text/g)].map((m) => m[1]!);

async function tryUpdate(client: pg.PoolClient, signalId: string, sets: string): Promise<{ code?: string; constraint?: string; message: string } | null> {
  await client.query('SAVEPOINT u');
  try {
    await client.query(`UPDATE field_worker_signals SET ${sets} WHERE signal_id = $1`, [signalId]);
    await client.query('RELEASE SAVEPOINT u');
    return null;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT u');
    const x = err as { code?: string; constraint?: string; message?: string };
    return { code: x.code, constraint: x.constraint, message: x.message ?? '' };
  }
}

describe.skipIf(!hasDatabase)('field_worker_signals table + RLS policy regression (Story 13.6)', () => {
  setupLiveDb();

  /** A worker in `pariwarId` (raw, guarded) plus one OPEN pattern. Leaves the session in that scope as twt_app. */
  async function seed(client: pg.PoolClient, pariwarId: string): Promise<{ workerId: string; signalId: string }> {
    const workerId = randomUUID();
    const signalId = randomUUID();
    await enterAppScope(client, pariwarId);
    await client.query(GUARD_ON);
    await client.query(RAW_INSERT_SQL, rawInsertParams(workerId, pariwarId));
    await client.query(GUARD_OFF);
    await client.query(OPEN_SQL, [signalId, pariwarId, workerId]);
    return { workerId, signalId };
  }

  it('I5 — EXACTLY these columns (⛔ a member id, name, mobile, code, score, severity or recommended action); defaults: the id, opened_at, status', async () => {
    const { client } = getTx();
    const r = await client.query<{ column_name: string; udt_name: string; is_nullable: string; column_default: string | null }>(
      `SELECT column_name, udt_name, is_nullable, column_default FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'field_worker_signals' ORDER BY ordinal_position`,
    );
    expect(r.rows.map((c) => [c.column_name, c.udt_name, c.is_nullable])).toEqual([
      ['signal_id', 'uuid', 'NO'],
      ['pariwar_id', 'uuid', 'NO'],
      ['field_worker_id', 'uuid', 'NO'],
      ['kind', 'text', 'NO'],
      ['window_from', 'timestamptz', 'NO'],
      ['window_to', 'timestamptz', 'NO'],
      ['observed', 'int4', 'NO'],
      ['checked', 'int4', 'YES'],
      ['threshold_count', 'int4', 'NO'],
      ['threshold_percent', 'int4', 'YES'],
      ['opened_at', 'timestamptz', 'NO'],
      ['status', 'text', 'NO'],
      ['reviewed_at', 'timestamptz', 'YES'],
      ['reviewed_by', 'uuid', 'YES'],
      ['reviewed_by_display', 'text', 'YES'],
      ['outcome', 'text', 'YES'],
      ['context', 'text', 'YES'],
      ['note_ciphertext', 'text', 'YES'],
      ['note_scrubbed_at', 'timestamptz', 'YES'],
    ]);
    const defaults = Object.fromEntries(r.rows.filter((c) => c.column_default !== null).map((c) => [c.column_name, c.column_default]));
    expect(defaults).toEqual({ signal_id: 'gen_random_uuid()', opened_at: 'now()', status: "'open'::text" });
  });

  it('the named constraints — and nothing else; the four value CHECKs carry exactly the domain tuples (LOCKSTEP)', async () => {
    const { client } = getTx();
    const r = await client.query<{ conname: string; contype: string; def: string }>(
      `SELECT conname, contype, pg_get_constraintdef(oid) AS def FROM pg_constraint
        WHERE conrelid = 'field_worker_signals'::regclass ORDER BY conname`,
    );
    expect(r.rows.map((c) => [c.conname, c.contype])).toEqual([
      ['field_worker_signals_context_check', 'c'],
      ['field_worker_signals_counts_check', 'c'],
      ['field_worker_signals_kind_check', 'c'],
      ['field_worker_signals_kind_columns', 'c'],
      ['field_worker_signals_outcome_check', 'c'],
      ['field_worker_signals_pkey', 'p'],
      ['field_worker_signals_review_shape', 'c'],
      ['field_worker_signals_reviewed_by_display_nonblank', 'c'],
      ['field_worker_signals_status_check', 'c'],
      ['field_worker_signals_window_check', 'c'],
      ['field_worker_signals_worker_fk', 'f'],
    ]);
    const def = (n: string): string => r.rows.find((c) => c.conname === n)!.def;
    expect(literals(def('field_worker_signals_kind_check'))).toEqual([...FIELD_WORKER_SIGNAL_KINDS]);
    expect(literals(def('field_worker_signals_status_check'))).toEqual([...FIELD_WORKER_SIGNAL_STATUSES]);
    expect(literals(def('field_worker_signals_outcome_check'))).toEqual([...FIELD_WORKER_SIGNAL_OUTCOMES]);
    expect(literals(def('field_worker_signals_context_check'))).toEqual([...FIELD_WORKER_SIGNAL_CONTEXTS, 'has_reason']);
    expect(def('field_worker_signals_worker_fk')).toBe('FOREIGN KEY (pariwar_id, field_worker_id) REFERENCES field_workers(pariwar_id, field_worker_id)');
  });

  it('the indexes: one OPEN per (worker, kind) (partial UNIQUE); the queue; the worker / floor read', async () => {
    const { client } = getTx();
    const r = await client.query<{ indexname: string; def: string }>(
      `SELECT c.relname AS indexname, pg_get_indexdef(i.indexrelid) AS def
         FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
        WHERE i.indrelid = 'field_worker_signals'::regclass ORDER BY c.relname`,
    );
    expect(r.rows.map((x) => x.indexname)).toEqual([
      'field_worker_signals_one_open_uq',
      'field_worker_signals_pkey',
      'field_worker_signals_queue_idx',
      'field_worker_signals_worker_idx',
    ]);
    const def = (n: string): string => normalise(r.rows.find((x) => x.indexname === n)!.def).replace(/^.* using btree /, '');
    expect(def('field_worker_signals_one_open_uq')).toBe("pariwar_id, field_worker_id, kind where status = 'open'::text");
    expect(r.rows.find((x) => x.indexname === 'field_worker_signals_one_open_uq')!.def).toMatch(/^CREATE UNIQUE INDEX/);
    expect(def('field_worker_signals_queue_idx')).toBe('pariwar_id, status, opened_at desc, signal_id desc');
    expect(def('field_worker_signals_worker_idx')).toBe('pariwar_id, field_worker_id, kind, reviewed_at');
  });

  it('twt_app holds SELECT, INSERT, UPDATE — ⛔ DELETE, ⛔ TRUNCATE; ENABLE + FORCE with three per-command policies', async () => {
    const { client } = getTx();
    const grants = await client.query<{ privilege_type: string }>(
      `SELECT privilege_type FROM information_schema.role_table_grants
        WHERE table_name = 'field_worker_signals' AND grantee = 'twt_app' ORDER BY privilege_type`,
    );
    expect(grants.rows.map((g) => g.privilege_type)).toEqual(['INSERT', 'SELECT', 'UPDATE']);
    const rel = await client.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      `SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE oid = 'field_worker_signals'::regclass`,
    );
    expect(rel.rows[0]).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
    const pol = await client.query<{ policyname: string; cmd: string; roles: string[] }>(
      `SELECT policyname, cmd, roles::text[] AS roles FROM pg_policies WHERE tablename = 'field_worker_signals' ORDER BY policyname`,
    );
    expect(pol.rows.map((p) => [p.policyname, p.cmd, p.roles])).toEqual([
      ['field_worker_signals_tenant_isolation_insert', 'INSERT', ['twt_app']],
      ['field_worker_signals_tenant_isolation_select', 'SELECT', ['twt_app']],
      ['field_worker_signals_tenant_isolation_update', 'UPDATE', ['twt_app']],
    ]);
  });

  it('positive / negative isolation; withCheck 42501; an UPDATE cannot reach another tenant; fail-closed with no scope', async () => {
    const { client } = getTx();
    const b = await seed(client, PARIWAR_B);
    const a = await seed(client, PARIWAR_A);
    const ids = [a.signalId, b.signalId];
    const read = async () => (await client.query('SELECT signal_id FROM field_worker_signals WHERE signal_id = ANY($1)', [ids])).rows;
    expect(await read()).toEqual([{ signal_id: a.signalId }]);
    await enterAppScope(client, PARIWAR_B);
    expect(await read()).toEqual([{ signal_id: b.signalId }]);
    await expectSqlRejected(client, OPEN_SQL, [randomUUID(), PARIWAR_A, a.workerId], '42501');
    const u = await client.query(`UPDATE field_worker_signals SET ${REVIEW_SETS} WHERE signal_id = $1`, [a.signalId]);
    expect(u.rowCount).toBe(0);
    await enterAppRoleNoScope(client);
    await client.query("SELECT set_config('app.pariwar_id', '', true)");
    expect(await read()).toHaveLength(0);
  });

  it('I4 — a pattern naming another Pariwar’s worker is refused by the COMPOSITE FK, as the OWNER too (the jobs login is BYPASSRLS)', async () => {
    const { client } = getTx();
    const b = await seed(client, PARIWAR_B);
    await client.query('RESET ROLE');
    await client.query('SAVEPOINT s');
    const cross = await pgErrorOf(() => client.query(OPEN_SQL, [randomUUID(), PARIWAR_A, b.workerId]));
    await client.query('ROLLBACK TO SAVEPOINT s');
    expect(cross.code).toBe('23503');
    // CONTROL — the same owner INSERT with the worker's OWN Pariwar is admitted (a second kind: the open-uq holds one many_signups).
    await client.query(
      `INSERT INTO field_worker_signals (pariwar_id, field_worker_id, kind, window_from, window_to, observed, checked, threshold_count, threshold_percent)
       VALUES ($1, $2, 'few_identity_checked', now() - interval '90 days', now() - interval '30 days', 30, 2, 20, 25)`,
      [PARIWAR_B, b.workerId],
    );
  });

  it('as twt_app: DELETE and TRUNCATE are refused (42501); as the OWNER: by their own triggers (P0001), with a CONTROL', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    await expectSqlRejected(client, 'DELETE FROM field_worker_signals WHERE signal_id = $1', [a.signalId], '42501');
    await expectSqlRejected(client, 'TRUNCATE field_worker_signals', [], '42501');
    await client.query('RESET ROLE');
    await client.query('SAVEPOINT own_delete');
    const del = await pgErrorOf(() => client.query('DELETE FROM field_worker_signals WHERE signal_id = $1', [a.signalId]));
    await client.query('ROLLBACK TO SAVEPOINT own_delete');
    expect(del.code).toBe('P0001');
    expect(del.message).toContain('a pattern is never deleted');
    await client.query('SAVEPOINT own_truncate');
    const trunc = await pgErrorOf(() => client.query('TRUNCATE field_worker_signals'));
    await client.query('ROLLBACK TO SAVEPOINT own_truncate');
    expect(trunc.code).toBe('P0001');
    expect(trunc.message).toContain('TRUNCATE rejected');
    await client.query('SAVEPOINT own_control');
    await client.query("SET LOCAL session_replication_role = 'replica'");
    const gone = await client.query('DELETE FROM field_worker_signals WHERE signal_id = $1', [a.signalId]);
    await client.query('ROLLBACK TO SAVEPOINT own_control');
    expect(gone.rowCount).toBe(1);
  });

  it('I6 — a pattern is born OPEN: inserting a reviewed row is refused by the guard (with a CONTROL: the open insert above)', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    await client.query('SAVEPOINT s');
    const e = await pgErrorOf(() =>
      client.query(
        `INSERT INTO field_worker_signals (pariwar_id, field_worker_id, kind, window_from, window_to, observed, threshold_count, status, reviewed_at, reviewed_by, reviewed_by_display, outcome, note_ciphertext)
         VALUES ($1, $2, 'many_signups', now() - interval '1 hour', now(), 1, 1, 'reviewed', now(), gen_random_uuid(), 'X', 'has_reason', 'v1:x')`,
        [PARIWAR_A, a.workerId],
      ),
    );
    await client.query('ROLLBACK TO SAVEPOINT s');
    expect(e.code).toBe('P0001');
    expect(e.message).toContain(`${PREFIX} — a pattern is opened, never inserted reviewed`);
  });

  it('I6 — open → reviewed ONCE (CONTROL); then ⛔ a second review, ⛔ an edit, ⛔ a re-open, ⛔ the note scrub (13.1e’s)', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    expect(await tryUpdate(client, a.signalId, REVIEW_SETS)).toBeNull(); // CONTROL — the review
    for (const sets of [
      REVIEW_SETS.replace("'has_reason'", "'concern_confirmed'").replace(", context = 'school_or_campus'", ''),
      "note_ciphertext = 'v1:other'",
      "status = 'open', reviewed_at = NULL, reviewed_by = NULL, reviewed_by_display = NULL, outcome = NULL, context = NULL, note_ciphertext = NULL",
      'note_ciphertext = NULL, note_scrubbed_at = now()',
    ]) {
      const e = await tryUpdate(client, a.signalId, sets);
      expect(e?.code, sets).toBe('P0001');
      expect(e?.message, sets).toContain('a reviewed pattern is never changed');
    }
  });

  // Story 13.6 code review (migration 0247) — `reviewed_at` is the I7 floor and the DATABASE's word, never the writer's. The CONTROL is the
  // ordinary review (`now()`), admitted by the same function (and, at the boundary, a stamp EQUAL to `opened_at`).
  it('I7 (0247) — as twt_app a review stamped in the FUTURE or BEFORE the pattern was opened is refused (P0001) and the pattern stays OPEN; the review at now() (and at opened_at) is admitted', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    const at = (expr: string): string => REVIEW_SETS.replace('reviewed_at = now()', `reviewed_at = ${expr}`);
    for (const expr of ["now() + interval '1 second'", "now() + interval '30 days'", "clock_timestamp() + interval '1 minute'", "now() - interval '1 second'", "now() - interval '1 year'"]) {
      const e = await tryUpdate(client, a.signalId, at(expr));
      expect(e?.code, expr).toBe('P0001');
      expect(e?.message, expr).toContain(`${PREFIX} — a review is stamped by the database clock`);
    }
    // The refusals changed nothing: still OPEN, no review column set.
    const still = await client.query<{ status: string; reviewed_at: Date | null }>('SELECT status, reviewed_at FROM field_worker_signals WHERE signal_id = $1', [a.signalId]);
    expect(still.rows[0]).toEqual({ status: 'open', reviewed_at: null });
    expect(await tryUpdate(client, a.signalId, at('opened_at'))).toBeNull(); // CONTROL — the boundary (reviewed_at = opened_at) is admitted
  });

  it('I7 (0247) — CONTROL: the ordinary review (reviewed_at = now()) is admitted, and the row then reads back reviewed; the guard function carries both bounds', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    expect(await tryUpdate(client, a.signalId, REVIEW_SETS)).toBeNull();
    const row = await client.query<{ status: string; same: boolean }>(
      'SELECT status, reviewed_at = now() AS same FROM field_worker_signals WHERE signal_id = $1',
      [a.signalId],
    );
    expect(row.rows[0]).toEqual({ status: 'reviewed', same: true });
    const fn = await client.query<{ src: string }>("SELECT prosrc AS src FROM pg_proc WHERE proname = 'field_worker_signals_reject_unguarded_write'");
    expect(fn.rows).toHaveLength(1);
    expect(normalise(fn.rows[0]!.src)).toContain('new.reviewed_at < old.opened_at or new.reviewed_at > now then');
  });

  it('I6 — an OPEN pattern changes only by its review: its numbers, window and worker are immutable; a review carrying the scrub stamp is refused', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    for (const sets of ['observed = 99', "window_from = now() - interval '2 days'", 'threshold_count = 1', `field_worker_id = '${randomUUID()}'`]) {
      const e = await tryUpdate(client, a.signalId, sets);
      expect(e?.code, sets).toBe('P0001');
      expect(e?.message, sets).toContain('an open pattern changes only by its review');
    }
    const e = await tryUpdate(client, a.signalId, `${REVIEW_SETS}, observed = 99`);
    expect(e?.message).toContain('numbers, window and worker are immutable');
    const scrub = await tryUpdate(client, a.signalId, `${REVIEW_SETS.replace("note_ciphertext = 'v1:sealed'", 'note_ciphertext = NULL')}, note_scrubbed_at = now()`);
    expect(scrub?.message).toContain('an open pattern changes only by its review');
  });

  it('KD2 — the CHECK ADMITS the eight-year scrub’s shape (owner, triggers off): note NULL + scrub stamp set; it refuses neither / both', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    expect(await tryUpdate(client, a.signalId, REVIEW_SETS)).toBeNull();
    await client.query('RESET ROLE');
    await client.query("SET LOCAL session_replication_role = 'replica'");
    expect((await tryUpdate(client, a.signalId, 'note_ciphertext = NULL'))?.constraint).toBe('field_worker_signals_review_shape');
    expect((await tryUpdate(client, a.signalId, 'note_scrubbed_at = now()'))?.constraint).toBe('field_worker_signals_review_shape');
    expect(await tryUpdate(client, a.signalId, 'note_ciphertext = NULL, note_scrubbed_at = now()')).toBeNull();
    await client.query("SET LOCAL session_replication_role = 'origin'");
  });

  it('the CHECKs fire: a context without "There is a reason"; a review missing its reviewer; a blank reviewer name; `checked` on many_signups; a window backwards; checked > observed', async () => {
    const { client } = getTx();
    const a = await seed(client, PARIWAR_A);
    expect((await tryUpdate(client, a.signalId, REVIEW_SETS.replace("'has_reason'", "'partly_explained'")))?.constraint).toBe('field_worker_signals_context_check');
    expect((await tryUpdate(client, a.signalId, REVIEW_SETS.replace('reviewed_by = gen_random_uuid()', 'reviewed_by = NULL')))?.constraint).toBe('field_worker_signals_review_shape');
    expect((await tryUpdate(client, a.signalId, REVIEW_SETS.replace("'Meera'", "'  '")))?.constraint).toBe('field_worker_signals_reviewed_by_display_nonblank');
    expect((await tryUpdate(client, a.signalId, REVIEW_SETS.replace("note_ciphertext = 'v1:sealed'", 'note_ciphertext = NULL')))?.constraint).toBe(
      'field_worker_signals_review_shape',
    );
    const bad = async (cols: string, vals: string) => {
      await client.query('SAVEPOINT s');
      const e = await pgErrorOf(() =>
        client.query(`INSERT INTO field_worker_signals (pariwar_id, field_worker_id, ${cols}) VALUES ($1, $2, ${vals})`, [PARIWAR_A, a.workerId]),
      );
      await client.query('ROLLBACK TO SAVEPOINT s');
      return e.constraint;
    };
    const base = 'kind, window_from, window_to, observed, checked, threshold_count, threshold_percent';
    expect(await bad(base, "'few_identity_checked', now() - interval '1 day', now(), 30, 2, 20, NULL")).toBe('field_worker_signals_kind_columns');
    expect(await bad(base, "'few_identity_checked', now(), now() - interval '1 day', 30, 2, 20, 25")).toBe('field_worker_signals_window_check');
    expect(await bad(base, "'few_identity_checked', now() - interval '1 day', now(), 3, 4, 20, 25")).toBe('field_worker_signals_counts_check');
    expect(await bad(base, "'few_identity_checked', now() - interval '1 day', now(), 30, 2, 20, 100")).toBe('field_worker_signals_counts_check');
    expect(await bad(base, "'surge', now() - interval '1 day', now(), 30, NULL, 20, NULL")).toBe('field_worker_signals_kind_check');
  });
});
