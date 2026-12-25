// Migration 0252 — member_invite_links (Story 13.7, Task 1; AC5 / AC9; Decision `2026-12-25-640` QE3 A / QE9 A).
// Live DB; per-test ROLLBACK. Every refusal runs under a SAVEPOINT so one test can assert several.
//   · the guard: an INSERT with a code is admitted; a NULL INSERT refused (23000); the erasure UPDATE (code → NULL, nothing else)
//     admitted; a changed code, a code given again, a second erasure and any other-column UPDATE refused (23000) — even as the superuser;
//   · the CHECK (a raw superuser INSERT): 11 / 13 characters and a non-base62 character refused (23514); 12 admitted;
//   · the UNIQUEs by name: a second row for a member, another member's code (23505);
//   · the grants: `twt_app` SELECT / INSERT / UPDATE ("link_code") only — ⛔ DELETE, ⛔ another column (42501); `twt_service` SELECT;
//   · RLS: ENABLED + FORCED; per-command policies; the cross-tenant reader sees nothing and cannot erase; a cross-tenant INSERT refused.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppRoleNoScope, enterAppScope, PARIWAR_A, PARIWAR_B, seedMember } from '../_helpers.js';

type Client = ReturnType<typeof getTx>['client'];

/** Run `text` under a SAVEPOINT; return the SQLSTATE and constraint (or null on success); roll the savepoint back on failure. */
async function attempt(client: Client, text: string, params: unknown[] = []): Promise<{ code: string | null; message: string; constraint: string | undefined }> {
  await client.query('SAVEPOINT probe');
  try {
    await client.query(text, params);
    await client.query('RELEASE SAVEPOINT probe');
    return { code: null, message: '', constraint: undefined };
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT probe');
    const e = err as { code?: string; message?: string; constraint?: string };
    return { code: e.code ?? 'unknown', message: e.message ?? '', constraint: e.constraint };
  }
}

const INSERT = `INSERT INTO member_invite_links (invite_link_id, pariwar_id, member_id, link_code) VALUES ($1, $2, $3, $4)`;
const code = (): string => randomUUID().replaceAll('-', '').slice(0, 12);

async function insert(client: Client, pariwarId: string, memberId: string, linkCode: string): Promise<string> {
  const id = randomUUID();
  await client.query(INSERT, [id, pariwarId, memberId, linkCode]);
  return id;
}

describe.skipIf(!hasDatabase)('0252 — member_invite_links', { timeout: 20000 }, () => {
  setupLiveDb();

  describe('the guard — an INSERT carries a code; the ONLY update is the erasure', () => {
    it('an INSERT with a code is admitted; a NULL INSERT is refused (23000)', async () => {
      const { tx, client } = getTx();
      const [m, n] = [await seedMember(tx, PARIWAR_A), await seedMember(tx, PARIWAR_A)];
      expect((await attempt(client, INSERT, [randomUUID(), PARIWAR_A, m, code()])).code).toBeNull();
      const nul = await attempt(client, INSERT, [randomUUID(), PARIWAR_A, n, null]);
      expect(nul.code).toBe('23000');
      expect(nul.message).toMatch(/NULL only by erasure/);
    });

    it('the erasure (code → NULL, every other column unchanged) is admitted — for twt_app in scope, through the column grant', async () => {
      const { tx, client } = getTx();
      const m = await seedMember(tx, PARIWAR_A);
      const id = await insert(client, PARIWAR_A, m, code());
      await enterAppScope(client, PARIWAR_A);
      const r = await client.query(`UPDATE member_invite_links SET link_code = NULL WHERE pariwar_id = $1 AND member_id = $2 AND link_code IS NOT NULL`, [PARIWAR_A, m]);
      expect(r.rowCount).toBe(1);
      expect((await client.query(`SELECT link_code FROM member_invite_links WHERE invite_link_id = $1`, [id])).rows).toEqual([{ link_code: null }]);
    });

    it('a changed code, a code given again, a second erasure and an other-column change are refused (23000) — even as the superuser', async () => {
      const { tx, client } = getTx();
      const [m, other] = [await seedMember(tx, PARIWAR_A), await seedMember(tx, PARIWAR_A)];
      const live = await insert(client, PARIWAR_A, m, code());
      const upd = (set: string) => attempt(client, `UPDATE member_invite_links SET ${set} WHERE invite_link_id = $1`, [live]);
      for (const set of [
        `link_code = '${code()}'`,
        `member_id = '${other}'`,
        `pariwar_id = '${PARIWAR_B}'`,
        `created_at = created_at - interval '1 day'`,
        `invite_link_id = gen_random_uuid()`,
        `link_code = NULL, created_at = created_at - interval '1 second'`,
        `link_code = link_code`,
      ]) {
        const r = await upd(set);
        expect(r.code, set).toBe('23000');
        expect(r.message, set).toMatch(/never changed or given again/);
      }
      expect((await upd(`link_code = NULL`)).code).toBeNull();
      expect((await upd(`link_code = '${code()}'`)).code).toBe('23000');
      expect((await upd(`link_code = NULL`)).code).toBe('23000');
    });
  });

  it('the CHECK: exactly 12 base62 characters; the UNIQUEs: one row per member, one member per code', async () => {
    const { tx, client } = getTx();
    const [m, n] = [await seedMember(tx, PARIWAR_A), await seedMember(tx, PARIWAR_A)];
    for (const bad of ['Ab3dE5gH9kL', 'Ab3dE5gH9kLmN', 'Ab3dE5gH9k-m', 'Ab3dE5gH9kL\n', '']) {
      expect((await attempt(client, INSERT, [randomUUID(), PARIWAR_A, m, bad])).code, JSON.stringify(bad)).toBe('23514');
    }
    const mine = code();
    expect((await attempt(client, INSERT, [randomUUID(), PARIWAR_A, m, mine])).code).toBeNull();
    expect(await attempt(client, INSERT, [randomUUID(), PARIWAR_A, m, code()])).toMatchObject({ code: '23505', constraint: 'member_invite_links_member_id_uq' });
    expect(await attempt(client, INSERT, [randomUUID(), PARIWAR_A, n, mine])).toMatchObject({ code: '23505', constraint: 'member_invite_links_link_code_uq' });
  });

  it('the grants — twt_app: SELECT, INSERT, UPDATE of link_code only, ⛔ DELETE; twt_service: SELECT', async () => {
    const { tx, client } = getTx();
    const m = await seedMember(tx, PARIWAR_A);
    const id = await insert(client, PARIWAR_A, m, code());
    const priv = await client.query(
      `SELECT r AS role,
              has_table_privilege(r, 'member_invite_links', 'SELECT') AS s,
              has_table_privilege(r, 'member_invite_links', 'INSERT') AS i,
              has_table_privilege(r, 'member_invite_links', 'UPDATE') AS u,
              has_table_privilege(r, 'member_invite_links', 'DELETE') AS d,
              has_table_privilege(r, 'member_invite_links', 'TRUNCATE') AS t
         FROM unnest(ARRAY['twt_app', 'twt_service']) AS r ORDER BY r`,
    );
    expect(priv.rows).toEqual([
      { role: 'twt_app', s: true, i: true, u: false, d: false, t: false },
      { role: 'twt_service', s: true, i: false, u: false, d: false, t: false },
    ]);
    const col = await client.query<{ c: string; u: boolean }>(
      `SELECT c, has_column_privilege('twt_app', 'member_invite_links', c, 'UPDATE') AS u
         FROM unnest(ARRAY['link_code', 'invite_link_id', 'member_id', 'pariwar_id', 'created_at']) AS c`,
    );
    expect(col.rows.filter((r) => r.u).map((r) => r.c)).toEqual(['link_code']);
    await enterAppScope(client, PARIWAR_A);
    expect((await attempt(client, `DELETE FROM member_invite_links WHERE invite_link_id = $1`, [id])).code).toBe('42501');
    expect((await attempt(client, `UPDATE member_invite_links SET created_at = now() WHERE invite_link_id = $1`, [id])).code).toBe('42501');
  });

  describe('RLS', () => {
    it('ENABLED + FORCED; per-command policies (⛔ FOR ALL, ⛔ DELETE)', async () => {
      const { client } = getTx();
      const { rows } = await client.query(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = 'member_invite_links'`);
      expect(rows[0]).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
      const pol = await client.query(`SELECT polname, polcmd FROM pg_policy WHERE polrelid = 'member_invite_links'::regclass ORDER BY polname`);
      expect(pol.rows.map((r) => `${r.polname}:${r.polcmd}`)).toEqual([
        'member_invite_links_tenant_isolation_insert:a',
        'member_invite_links_tenant_isolation_select:r',
        'member_invite_links_tenant_isolation_update:w',
      ]);
    });

    it('as twt_app: a cross-tenant reader sees nothing and erases nothing; a cross-tenant INSERT is refused (42501); the unscoped probe sees nothing', async () => {
      const { tx, client } = getTx();
      const [a, b] = [await seedMember(tx, PARIWAR_A), await seedMember(tx, PARIWAR_A)];
      const mine = code();
      const id = await insert(client, PARIWAR_A, a, mine);
      const read = async () => (await client.query(`SELECT link_code FROM member_invite_links WHERE invite_link_id = $1`, [id])).rows;
      await client.query('SAVEPOINT scope');
      await enterAppScope(client, PARIWAR_A);
      expect(await read()).toEqual([{ link_code: mine }]); // control: the owner Pariwar DOES see it
      await client.query('ROLLBACK TO SAVEPOINT scope');
      await enterAppScope(client, PARIWAR_B);
      expect(await read()).toHaveLength(0);
      expect((await attempt(client, INSERT, [randomUUID(), PARIWAR_A, b, code()])).code).toBe('42501');
      await client.query('ROLLBACK TO SAVEPOINT scope');
      // The UPDATE policy's OWN predicate: an erasure with ⛔ WHERE reads no column, so only its USING keeps another Pariwar's row out.
      await enterAppScope(client, randomUUID());
      await client.query(`UPDATE member_invite_links SET link_code = NULL`);
      await client.query('RESET ROLE'); // read back as the superuser BEFORE the rollback (a rollback would hide an erasure)
      expect(await read()).toEqual([{ link_code: mine }]);
      await client.query('ROLLBACK TO SAVEPOINT scope');
      await enterAppRoleNoScope(client);
      expect(await read()).toHaveLength(0);
    });

    it('the member FK cascades: deleting the member removes the link row', async () => {
      const { tx, client } = getTx();
      const m = await seedMember(tx, PARIWAR_A);
      await insert(client, PARIWAR_A, m, code());
      await client.query(`DELETE FROM members WHERE member_id = $1`, [m]);
      expect((await client.query(`SELECT 1 FROM member_invite_links WHERE member_id = $1`, [m])).rows).toHaveLength(0);
    });
  });
});
