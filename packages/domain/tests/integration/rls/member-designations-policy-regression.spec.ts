// Migration 0248 — member_designations (Story 3.20, Task 1; AC1; Decision `2026-12-24-632` DL1 A / DL5 A).
// Live DB; per-test ROLLBACK. Every refusal runs under a SAVEPOINT so one test can assert several.
//   · the guard: an INSERT with text is admitted; a NULL INSERT refused (23000); the erasure UPDATE (text → NULL, nothing else)
//     admitted; a rewrite, an un-erase, a second erasure and any other-column UPDATE refused (23000) — even as the superuser;
//   · the CHECKs (a raw superuser INSERT): 1 / 81 code points and a seven-ASCII-digit run refused (23514); 2 / 80 admitted;
//   · the grants: `twt_app` SELECT / INSERT / UPDATE ("designation") only — ⛔ DELETE (42501), ⛔ another column (42501);
//     `twt_service` SELECT; ⛔ DELETE / TRUNCATE to either;
//   · RLS: ENABLED + FORCED; per-command policies; the cross-tenant reader sees nothing and cannot erase; a cross-tenant INSERT
//     refused (42501); the unscoped probe sees nothing.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppRoleNoScope, enterAppScope, PARIWAR_A, PARIWAR_B, seedMember } from '../_helpers.js';

type Client = ReturnType<typeof getTx>['client'];

/** Run `text` under a SAVEPOINT; return the SQLSTATE (or null on success) and roll the savepoint back on failure. */
async function attempt(client: Client, text: string, params: unknown[] = []): Promise<{ code: string | null; message: string; rowCount: number }> {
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

const INSERT = `INSERT INTO member_designations (designation_id, pariwar_id, member_id, designation) VALUES ($1, $2, $3, $4)`;

async function insert(client: Client, pariwarId: string, memberId: string, designation: string | null): Promise<string> {
  const id = randomUUID();
  await client.query(INSERT, [id, pariwarId, memberId, designation]);
  return id;
}

describe.skipIf(!hasDatabase)('0248 — member_designations', { timeout: 20000 }, () => {
  setupLiveDb();

  describe('the guard — an INSERT carries text; the ONLY update is the erasure', () => {
    it('an INSERT with text is admitted; a NULL INSERT is refused (23000, ahead of the CHECKs)', async () => {
      const { tx, client } = getTx();
      const m = await seedMember(tx, PARIWAR_A);
      expect((await attempt(client, INSERT, [randomUUID(), PARIWAR_A, m, 'सहायक अध्यापक'])).code).toBeNull();
      const nul = await attempt(client, INSERT, [randomUUID(), PARIWAR_A, m, null]);
      expect(nul.code).toBe('23000');
      expect(nul.message).toMatch(/NULL only by erasure/);
    });

    it('the erasure (text → NULL, every other column unchanged) is admitted — for twt_app in scope, through the column grant', async () => {
      const { tx, client } = getTx();
      const m = await seedMember(tx, PARIWAR_A);
      const id = await insert(client, PARIWAR_A, m, 'लिपिक');
      await enterAppScope(client, PARIWAR_A);
      const r = await client.query(
        `UPDATE member_designations SET designation = NULL WHERE pariwar_id = $1 AND member_id = $2 AND designation IS NOT NULL`,
        [PARIWAR_A, m],
      );
      expect(r.rowCount).toBe(1);
      const { rows } = await client.query(`SELECT designation FROM member_designations WHERE designation_id = $1`, [id]);
      expect(rows).toEqual([{ designation: null }]);
    });

    it('a rewrite, an un-erase, a second erasure and an other-column change are refused (23000) — even as the superuser', async () => {
      const { tx, client } = getTx();
      const [m, other] = [await seedMember(tx, PARIWAR_A), await seedMember(tx, PARIWAR_A)];
      const live = await insert(client, PARIWAR_A, m, 'प्रधानाध्यापक');
      const upd = (id: string, set: string) => attempt(client, `UPDATE member_designations SET ${set} WHERE designation_id = $1`, [id]);
      for (const set of [
        `designation = 'Clerk'`,
        `member_id = '${other}'`,
        `pariwar_id = '${PARIWAR_B}'`,
        `created_at = created_at - interval '1 day'`,
        `designation_id = gen_random_uuid()`,
        // the erasure TOGETHER with another column
        `designation = NULL, created_at = created_at - interval '1 second'`,
      ]) {
        const r = await upd(live, set);
        expect(r.code, set).toBe('23000');
        expect(r.message, set).toMatch(/never rewritten/);
      }
      // a no-op write is ⛔ the erasure either (OLD = NEW, text kept)
      expect((await upd(live, `designation = designation`)).code).toBe('23000');
      // erase it, then: un-erase and a second erasure are refused
      expect((await upd(live, `designation = NULL`)).code).toBeNull();
      expect((await upd(live, `designation = 'Clerk'`)).code).toBe('23000');
      expect((await upd(live, `designation = NULL`)).code).toBe('23000');
    });
  });

  describe('the CHECKs — a literal backstop (raw superuser INSERTs)', () => {
    it('1 and 81 code points refused, 2 and 80 admitted (code points, ⛔ bytes); a seven-ASCII-digit run refused', async () => {
      const { tx, client } = getTx();
      const m = await seedMember(tx, PARIWAR_A);
      const ins = (d: string) => attempt(client, INSERT, [randomUUID(), PARIWAR_A, m, d]);
      expect((await ins('क')).code).toBe('23514');
      expect((await ins('क'.repeat(81))).code).toBe('23514');
      expect((await ins('कख')).code).toBeNull();
      // 80 code points of Devanagari = 240 UTF-8 bytes — admitted: the CHECK counts code points (char_length).
      expect((await ins('क'.repeat(80))).code).toBeNull();
      expect((await ins('Teacher 9876543')).code).toBe('23514');
      expect((await ins('Teacher 987654')).code).toBeNull();
      // ⚠ WEAKER than the app rule (documented in 0248): Devanagari digits and a spaced run pass the CHECK.
      expect((await ins('अध्यापक ९८७६५४३')).code).toBeNull();
    });
  });

  describe('the grants', () => {
    it('twt_app: ⛔ DELETE (42501); ⛔ an UPDATE of any column but designation (42501); twt_service: SELECT; ⛔ DELETE / TRUNCATE to either', async () => {
      const { tx, client } = getTx();
      const m = await seedMember(tx, PARIWAR_A);
      const id = await insert(client, PARIWAR_A, m, 'Head Teacher');
      const priv = await client.query<{ role: string; s: boolean; i: boolean; u: boolean; d: boolean; t: boolean }>(
        `SELECT r AS role,
                has_table_privilege(r, 'member_designations', 'SELECT') AS s,
                has_table_privilege(r, 'member_designations', 'INSERT') AS i,
                has_table_privilege(r, 'member_designations', 'UPDATE') AS u,
                has_table_privilege(r, 'member_designations', 'DELETE') AS d,
                has_table_privilege(r, 'member_designations', 'TRUNCATE') AS t
           FROM unnest(ARRAY['twt_app', 'twt_service']) AS r ORDER BY r`,
      );
      // `UPDATE` at table level is false for twt_app: its grant is COLUMN-scoped.
      expect(priv.rows).toEqual([
        { role: 'twt_app', s: true, i: true, u: false, d: false, t: false },
        { role: 'twt_service', s: true, i: false, u: false, d: false, t: false },
      ]);
      const col = await client.query<{ c: string; u: boolean }>(
        `SELECT c, has_column_privilege('twt_app', 'member_designations', c, 'UPDATE') AS u
           FROM unnest(ARRAY['designation', 'designation_id', 'member_id', 'pariwar_id', 'created_at']) AS c ORDER BY c`,
      );
      expect(col.rows.filter((r) => r.u).map((r) => r.c)).toEqual(['designation']);
      await enterAppScope(client, PARIWAR_A);
      expect((await attempt(client, `DELETE FROM member_designations WHERE designation_id = $1`, [id])).code).toBe('42501');
      expect((await attempt(client, `UPDATE member_designations SET created_at = now() WHERE designation_id = $1`, [id])).code).toBe('42501');
    });
  });

  describe('RLS', () => {
    it('ENABLED + FORCED; per-command policies (⛔ FOR ALL, ⛔ DELETE); the index by definition', async () => {
      const { client } = getTx();
      const { rows } = await client.query(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'member_designations'`);
      expect(rows[0]).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
      const pol = await client.query(`SELECT polname, polcmd FROM pg_policy WHERE polrelid = 'member_designations'::regclass ORDER BY polname`);
      expect(pol.rows.map((r) => `${r.polname}:${r.polcmd}`)).toEqual([
        'member_designations_tenant_isolation_insert:a',
        'member_designations_tenant_isolation_select:r',
        'member_designations_tenant_isolation_update:w',
      ]);
      const idx = await client.query<{ indexdef: string }>(
        `SELECT indexdef FROM pg_indexes WHERE indexname = 'member_designations_pariwar_member_created_idx'`,
      );
      expect(idx.rows[0]?.indexdef).toMatch(/USING btree \(pariwar_id, member_id, created_at DESC, designation_id DESC\)$/);
    });

    it('as twt_app: a cross-tenant reader sees nothing and erases nothing; a cross-tenant INSERT is refused (42501); the unscoped probe sees nothing', async () => {
      const { tx, client } = getTx();
      const a = await seedMember(tx, PARIWAR_A);
      const id = await insert(client, PARIWAR_A, a, 'सहायक अध्यापक');
      // control: the owner Pariwar's reader DOES see it (so the empty reads below are the policy, ⛔ a missing row)
      await client.query('SAVEPOINT scope');
      await enterAppScope(client, PARIWAR_A);
      expect((await client.query(`SELECT designation FROM member_designations WHERE designation_id = $1`, [id])).rows).toEqual([
        { designation: 'सहायक अध्यापक' },
      ]);
      await client.query('ROLLBACK TO SAVEPOINT scope');
      await enterAppScope(client, PARIWAR_B);
      expect((await client.query(`SELECT 1 FROM member_designations WHERE designation_id = $1`, [id])).rows).toHaveLength(0);
      const erase = await client.query(`UPDATE member_designations SET designation = NULL WHERE designation_id = $1`, [id]);
      expect(erase.rowCount).toBe(0);
      expect((await attempt(client, INSERT, [randomUUID(), PARIWAR_A, a, 'Clerk'])).code).toBe('42501');
      await client.query('ROLLBACK TO SAVEPOINT scope');
      // The UPDATE policy's OWN predicate: an erasure with ⛔ WHERE reads no column, so the SELECT policy does ⛔ apply — only the
      // UPDATE policy's USING keeps another Pariwar's row out (a fresh Pariwar id, so no committed row of any suite is in scope).
      await enterAppScope(client, randomUUID());
      await client.query(`UPDATE member_designations SET designation = NULL`);
      await client.query('RESET ROLE'); // read back as the superuser BEFORE the rollback (a rollback would hide an erasure)
      expect((await client.query(`SELECT designation FROM member_designations WHERE designation_id = $1`, [id])).rows).toEqual([
        { designation: 'सहायक अध्यापक' },
      ]);
      await client.query('ROLLBACK TO SAVEPOINT scope');
      await enterAppRoleNoScope(client);
      expect((await client.query(`SELECT 1 FROM member_designations WHERE designation_id = $1`, [id])).rows).toHaveLength(0);
    });

    it('the member FK cascades: deleting the member removes its designations (the RTBF row-delete path, 0031)', async () => {
      const { tx, client } = getTx();
      const m = await seedMember(tx, PARIWAR_A);
      await insert(client, PARIWAR_A, m, 'Clerk');
      await client.query(`DELETE FROM members WHERE member_id = $1`, [m]);
      expect((await client.query(`SELECT 1 FROM member_designations WHERE member_id = $1`, [m])).rows).toHaveLength(0);
    });
  });
});
