// Migration 0236 — `memorial_kinship_removals`: a named relative's own name removed from the memorial's family list by the helpline
// (Story 11b.5b AC1; `-428` PQ2 B, `-431` KL14, `-574` KR1, `-575` Q2 A; AI-6-5 family 5 — the 0187 spec's shape).
//   · structure — ENABLE + FORCE; per-command policies SELECT + INSERT only (append-only by GRANTS, ⛔ never a trigger); the privilege matrix
//     (⛔ UPDATE, ⛔ DELETE, ⛔ TRUNCATE); every CHECK, the unique constraint and the index BY NAME; ⛔ no personal-data column (the exact
//     column list) and ⛔ no `origin_removal_id` (`-575` Q2 A: the shown version only).
//   · RLS — positive, the leak invariant, write isolation (42501), fail-closed with ⛔ no scope; UPDATE and DELETE refused.
//   · the foreign keys — the version is THIS Pariwar's and THIS pool's.
//   · the CHECKs — `entry_index` in 0..19 (`MEMORIAL_KINSHIP_MAX_ENTRIES`), a display name; ONE removal per (submission, entry).
//   · the TRIGGER-ABSENCE half of the splice pin (11b.5a RD2) — a raw marker INSERT leaves the submission's `kinship_ciphertext`
//     byte-identical, so it goes RED only if a trigger on this table rewrites the list (leg (d) also asserts there is none). ⛔ It does
//     NOT pin that the writer never splices: that leg is `recordMemorialKinshipRemoval`'s own, "AC1 — the splice pin" in
//     `tests/integration/memorial/kinship-removal.spec.ts` (Story 11b.5b code review P5).
// Live DB only — skips when DATABASE_URL is unset. Per-test BEGIN/ROLLBACK (setupLiveDb); seeds as the superuser before scope.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope, seedClaim, seedMember, seedPool, seedUser } from '../_helpers.js';

type Client = ReturnType<typeof getTx>['client'];

const T = 'memorial_kinship_removals';

interface Outcome {
  code: string | null;
  message: string;
  rowCount: number;
}

async function attempt(client: Client, text: string, params: unknown[] = []): Promise<Outcome> {
  await client.query('SAVEPOINT probe');
  try {
    const r = await client.query(text, params);
    await client.query('RELEASE SAVEPOINT probe');
    return { code: null, message: '', rowCount: r.rowCount ?? 0 };
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT probe');
    const e = err as { code?: string; message?: string };
    return { code: e.code ?? 'unknown', message: e.message ?? '', rowCount: 0 };
  }
}

function ins(client: Client, row: Record<string, unknown>): Promise<Outcome> {
  const keys = Object.keys(row);
  return attempt(client, `INSERT INTO ${T} (${keys.join(', ')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})`, keys.map((k) => row[k]));
}

async function insOk(client: Client, row: Record<string, unknown>): Promise<void> {
  await client.query('SAVEPOINT ok');
  const out = await ins(client, row);
  expect(out.code, out.message).toBeNull();
  await client.query('ROLLBACK TO SAVEPOINT ok');
}

function expectConstraint(o: Outcome, code: string, constraint: string): void {
  expect(o.code, `${constraint}: ${o.message}`).toBe(code);
  expect(o.message, `expected "${constraint}" in: ${o.message}`).toContain(`"${constraint}"`);
}
const expectCheck = (o: Outcome, c: string) => expectConstraint(o, '23514', c);

interface World {
  readonly pariwarId: string;
  readonly poolId: string;
  readonly submissionId: string;
  readonly otherPoolSubmissionId: string;
  readonly userId: string;
}

/** As the superuser: a deceased member's drive with ONE version carrying a list, a second drive's version, a staff user. */
async function seedWorld(pariwarId: string): Promise<World> {
  const { tx, client } = getTx();
  const memberId = await seedMember(tx, pariwarId, { state: 'active' });
  const sub = async (): Promise<{ poolId: string; submissionId: string }> => {
    const claimCaseId = await seedClaim(tx, pariwarId, { deceasedMemberId: memberId });
    const poolId = randomUUID();
    await seedPool(tx, pariwarId, { poolId, claimCaseId, poolCanonicalIdentifier: `P-2026-12-${poolId.slice(0, 8)}` });
    const submissionId = randomUUID();
    await client.query(
      `INSERT INTO memorial_submissions (submission_id, pariwar_id, pool_id, claim_case_id, deceased_member_id, body_ciphertext,
         kinship_ciphertext, authorisation_copy_version, authorisation_locale, handover_recipient, handover_nominee_ref)
       VALUES ($1, $2, $3, $4, $5, 'enc:v1:body', 'enc:v1:list-as-sent', '2026-10-31.v4-pending-hi-review', 'hi', 'latest', $6)`,
      [submissionId, pariwarId, poolId, claimCaseId, memberId, randomUUID()],
    );
    return { poolId, submissionId };
  };
  const a = await sub();
  const b = await sub();
  const userId = await seedUser(tx);
  return { pariwarId, poolId: a.poolId, submissionId: a.submissionId, otherPoolSubmissionId: b.submissionId, userId };
}

const row = (w: World, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  pariwar_id: w.pariwarId,
  pool_id: w.poolId,
  submission_id: w.submissionId,
  entry_index: 0,
  actor_id: w.userId,
  actor_display: 'Helpline Operator',
  ...over,
});

describe.skipIf(!hasDatabase)('0236 — memorial_kinship_removals: RLS, FKs, CHECKs, grants, the splice pin', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('structure', () => {
    it('(a) FORCE RLS: relrowsecurity AND relforcerowsecurity', async () => {
      const { rows } = await getTx().client.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(
        `SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = $1 AND relkind = 'r'`,
        [T],
      );
      expect(rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
    });

    it('(b) policies: exactly INSERT + SELECT for twt_app, keyed on app.pariwar_id — ⛔ no UPDATE, ⛔ no DELETE, ⛔ never ALL', async () => {
      const { rows } = await getTx().client.query<{ policyname: string; cmd: string; permissive: string; roles: string; qual: string | null; with_check: string | null }>(
        `SELECT policyname, cmd, permissive, array_to_string(roles, ',') AS roles, qual, with_check FROM pg_policies WHERE tablename = $1 ORDER BY cmd`,
        [T],
      );
      expect(rows.map((r) => r.cmd)).toEqual(['INSERT', 'SELECT']);
      for (const r of rows) {
        expect(r.permissive).toBe('PERMISSIVE');
        expect(r.roles).toBe('twt_app');
        expect(r.policyname).toBe(`${T}_tenant_isolation_${r.cmd.toLowerCase()}`);
        expect(`${r.qual ?? ''} ${r.with_check ?? ''}`).toContain('app.pariwar_id');
      }
    });

    it('(c) privileges: append-only — SELECT + INSERT; ⛔ no UPDATE (table or any column), ⛔ no DELETE, ⛔ no TRUNCATE', async () => {
      const { client } = getTx();
      const priv = async (p: string) => (await client.query<{ ok: boolean }>(`SELECT has_table_privilege('twt_app', $1, $2) AS ok`, [T, p])).rows[0]!.ok;
      expect(await priv('SELECT')).toBe(true);
      expect(await priv('INSERT')).toBe(true);
      for (const p of ['UPDATE', 'DELETE', 'TRUNCATE']) expect(await priv(p)).toBe(false);
      const upd = await client.query<{ attname: string }>(
        `SELECT attname FROM pg_attribute WHERE attrelid = $1::regclass AND attnum > 0 AND NOT attisdropped
           AND has_column_privilege('twt_app', attrelid, attnum, 'UPDATE')`,
        [T],
      );
      expect(upd.rows).toEqual([]);
    });

    it('(d) the exact columns — ⛔ no name, ⛔ no relation, ⛔ no ciphertext, ⛔ no caller detail, ⛔ no origin_removal_id; the CHECKs, the UNIQUE and the index BY NAME', async () => {
      const { client } = getTx();
      const cols = await client.query<{ column_name: string }>(
        `SELECT column_name FROM information_schema.columns WHERE table_name = $1 ORDER BY column_name`,
        [T],
      );
      expect(cols.rows.map((r) => r.column_name)).toEqual([
        'actor_display',
        'actor_id',
        'entry_index',
        'pariwar_id',
        'pool_id',
        'removal_id',
        'removed_at',
        'submission_id',
      ]);
      const checks = await client.query<{ conname: string }>(
        `SELECT conname FROM pg_constraint WHERE conrelid = $1::regclass AND contype = 'c' ORDER BY conname`,
        [T],
      );
      expect(checks.rows.map((r) => r.conname)).toEqual(['memorial_kinship_removals_actor_display_check', 'memorial_kinship_removals_entry_index_check']);
      const def = async (name: string) =>
        (await client.query<{ d: string }>(`SELECT pg_get_constraintdef(oid) AS d FROM pg_constraint WHERE conname = $1`, [name])).rows[0]?.d ?? '';
      expect(await def('memorial_kinship_removals_submission_entry_uq')).toMatch(/UNIQUE \(submission_id, entry_index\)/);
      expect(await def('memorial_kinship_removals_entry_index_check')).toMatch(/entry_index >= 0\) AND \(entry_index < 20/);
      const triggers = await client.query(`SELECT 1 FROM pg_trigger WHERE tgrelid = $1::regclass AND NOT tgisinternal`, [T]);
      expect(triggers.rowCount).toBe(0);
      const idx = await client.query<{ indexdef: string }>(`SELECT indexdef FROM pg_indexes WHERE indexname = 'memorial_kinship_removals_pool_idx'`);
      expect(idx.rows[0]?.indexdef ?? '').toContain('(pariwar_id, pool_id)');
    });
  });

  describe('RLS', () => {
    it('(e) positive + the leak invariant: A reads its own marker and ZERO of B\'s, even with an explicit WHERE', async () => {
      const { client } = getTx();
      const a = await seedWorld(PARIWAR_A);
      const b = await seedWorld(PARIWAR_B);
      for (const w of [a, b]) await client.query(`INSERT INTO ${T} (pariwar_id, pool_id, submission_id, entry_index, actor_id, actor_display) VALUES ($1, $2, $3, 1, $4, 'Op')`, [w.pariwarId, w.poolId, w.submissionId, w.userId]);
      await enterAppScope(client, PARIWAR_A);
      const own = await client.query<{ submission_id: string }>(`SELECT submission_id FROM ${T}`);
      expect(own.rows.map((r) => r.submission_id)).toContain(a.submissionId);
      expect(own.rows.map((r) => r.submission_id)).not.toContain(b.submissionId);
      expect((await client.query(`SELECT 1 FROM ${T} WHERE pariwar_id = $1`, [PARIWAR_B])).rowCount).toBe(0);
    });

    it('(f) write isolation: an A session cannot INSERT a B marker (42501); the same marker for A inserts', async () => {
      const { client } = getTx();
      const a = await seedWorld(PARIWAR_A);
      const b = await seedWorld(PARIWAR_B);
      await enterAppScope(client, PARIWAR_A);
      expect((await ins(client, row(b))).code).toBe('42501');
      await insOk(client, row(a));
    });

    it('(g) fail-closed: with NO scope a SELECT returns 0 rows and an INSERT is refused', async () => {
      const { client } = getTx();
      const a = await seedWorld(PARIWAR_A);
      await client.query(`INSERT INTO ${T} (pariwar_id, pool_id, submission_id, entry_index, actor_id, actor_display) VALUES ($1, $2, $3, 0, $4, 'Op')`, [a.pariwarId, a.poolId, a.submissionId, a.userId]);
      await enterAppRoleNoScope(client);
      expect((await client.query(`SELECT 1 FROM ${T}`)).rowCount).toBe(0);
      expect((await ins(client, row(a, { entry_index: 1 }))).code).toBe('42501');
    });

    it('(h) append-only: the app role may ⛔ never UPDATE or DELETE a marker (42501) — ⛔ no undo (KR10 (a))', async () => {
      const { client } = getTx();
      const a = await seedWorld(PARIWAR_A);
      const r = await client.query<{ removal_id: string }>(
        `INSERT INTO ${T} (pariwar_id, pool_id, submission_id, entry_index, actor_id, actor_display) VALUES ($1, $2, $3, 2, $4, 'Op') RETURNING removal_id`,
        [a.pariwarId, a.poolId, a.submissionId, a.userId],
      );
      const id = r.rows[0]!.removal_id;
      await enterAppScope(client, PARIWAR_A);
      expect((await attempt(client, `UPDATE ${T} SET entry_index = 3 WHERE removal_id = $1`, [id])).code).toBe('42501');
      expect((await attempt(client, `DELETE FROM ${T} WHERE removal_id = $1`, [id])).code).toBe('42501');
      expect((await client.query(`SELECT entry_index FROM ${T} WHERE removal_id = $1`, [id])).rows).toEqual([{ entry_index: 2 }]);
    });
  });

  describe('the foreign keys', () => {
    it('(i) a marker names a version of THIS Pariwar and THIS pool', async () => {
      const { client } = getTx();
      const a = await seedWorld(PARIWAR_A);
      const b = await seedWorld(PARIWAR_B);
      await enterAppScope(client, PARIWAR_A);
      expectConstraint(await ins(client, row(a, { submission_id: a.otherPoolSubmissionId })), '23503', 'memorial_kinship_removals_pool_submission_fk');
      expectConstraint(await ins(client, row(a, { submission_id: b.submissionId, pool_id: b.poolId })), '23503', 'memorial_kinship_removals_submission_fk');
      // A version that does not exist trips both FKs — PG names whichever it checks first.
      expect((await ins(client, row(a, { submission_id: randomUUID() }))).code).toBe('23503');
    });
  });

  describe('the CHECK constraints and the UNIQUE', () => {
    it('(j) entry_index in 0..19; a display name; ONE removal per (submission, entry) — another entry of the same version inserts', async () => {
      const { client } = getTx();
      const a = await seedWorld(PARIWAR_A);
      await enterAppScope(client, PARIWAR_A);
      expectCheck(await ins(client, row(a, { entry_index: -1 })), 'memorial_kinship_removals_entry_index_check');
      expectCheck(await ins(client, row(a, { entry_index: 20 })), 'memorial_kinship_removals_entry_index_check');
      expectCheck(await ins(client, row(a, { actor_display: '   ' })), 'memorial_kinship_removals_actor_display_check');
      await insOk(client, row(a, { entry_index: 19 }));
      expect((await ins(client, row(a, { entry_index: 4 }))).code).toBeNull();
      expectConstraint(await ins(client, row(a, { entry_index: 4 })), '23505', 'memorial_kinship_removals_submission_entry_uq');
      expect((await ins(client, row(a, { entry_index: 5 }))).code).toBeNull();
    });
  });

  describe('the splice pin, trigger-absence half (11b.5a RD2 — the writer\'s own splice leg is in the domain spec)', () => {
    it('(k) a raw marker INSERT leaves the submission\'s kinship_ciphertext byte-identical (RED only if a trigger rewrites it)', async () => {
      const { client } = getTx();
      const a = await seedWorld(PARIWAR_A);
      const before = await client.query<{ k: string }>(`SELECT kinship_ciphertext AS k FROM memorial_submissions WHERE submission_id = $1`, [a.submissionId]);
      await enterAppScope(client, PARIWAR_A);
      expect((await ins(client, row(a, { entry_index: 0 }))).code).toBeNull();
      expect((await ins(client, row(a, { entry_index: 1 }))).code).toBeNull();
      const after = await client.query<{ k: string }>(`SELECT kinship_ciphertext AS k FROM memorial_submissions WHERE submission_id = $1`, [a.submissionId]);
      expect(after.rows[0]!.k).toBe('enc:v1:list-as-sent');
      expect(after.rows).toEqual(before.rows);
    });
  });
});
