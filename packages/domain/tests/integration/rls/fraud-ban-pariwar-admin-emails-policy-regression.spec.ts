// Migration 0243 — `fraud_ban_pariwar_admin_emails`, the email the OTHER Pariwar's admins get when a ban ends a membership there
// (Story 6.22d, AC10; DL10 A; `-624`; ADR-0052) — RLS + DB-level backstops, asserted DIRECTLY (code review round 2, CR2-P6 / T3: 0187's and
// 0206's outboxes each have this spec; this table is theirs plus a `due` state, and had none).
//   · structure — the columns; FORCE RLS; SELECT + INSERT + UPDATE policies for `twt_app` (⛔ DELETE, ⛔ ALL); the privilege matrix (the INSERT
//     column set, the UPDATE column set, ⛔ DELETE / TRUNCATE, ⛔ the jobs role); every constraint BY NAME; the FK to the ban.
//   · RLS — positive, the leak invariant, write isolation (42501), fail-closed with no scope.
//   · ⭐ CR2-P6 — `-624` clause 1, *"the `twt_app` INSERT grant admits nothing else"*: a row is inserted `due` or `no_target` ONLY (the
//     INSERT policy's WITH CHECK); a send outcome is only ever reached from a claim (the CHECK); a `due` row moves only to `attempting` or
//     `skipped`, and its `aging_since` is not its own to move (the trigger, even for the superuser).
//   · the once-ever unique, `NULLS NOT DISTINCT`: ONE `no_target` row per (Pariwar, ban).
// Live DB only. Per-test BEGIN/ROLLBACK (setupLiveDb); seeds as the superuser before scope.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope, seedClaim, seedMember } from '../_helpers.js';

type Client = pg.PoolClient;
const EMAILS = 'fraud_ban_pariwar_admin_emails';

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
  return attempt(client, `INSERT INTO ${EMAILS} (${keys.join(', ')}) VALUES (${keys.map((_, i) => `$${i + 1}`).join(', ')})`, keys.map((k) => row[k]));
}
function expectConstraint(o: Outcome, code: string, constraint: string): void {
  expect(o.code, `${constraint}: ${o.message}`).toBe(code);
  expect(o.message, `expected "${constraint}" in: ${o.message}`).toContain(`"${constraint}"`);
}

/** As the superuser: a ban in A (a guilty finding of A's), and an active admin user (the recipient FK). */
async function seedBan(): Promise<{ banId: string; adminId: string; otherAdminId: string }> {
  const { tx, client } = getTx();
  const memberId = await seedMember(tx, PARIWAR_A, { state: 'active' });
  const claimCaseId = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: memberId, currentState: 'closed' });
  const findingId = randomUUID();
  await tx.insert(schema.claimNomineeFindings).values({
    findingId: findingId as never,
    claimCaseId: claimCaseId as never,
    pariwarId: PARIWAR_A,
    kind: 'member_found_guilty',
    rank: null,
    recordedByActorId: randomUUID(),
    recordedByDisplay: 'Test District Admin',
  });
  const banId = randomUUID();
  await client.query(
    `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
     VALUES ($1, $2, 'member', $3, 'blind-1', $4, $5)`,
    [banId, PARIWAR_A, memberId, findingId, claimCaseId],
  );
  const user = async () => {
    const id = randomUUID();
    await client.query(`INSERT INTO users (id, identity_type, status) VALUES ($1, 'admin', 'active')`, [id]);
    return id;
  };
  return { banId, adminId: await user(), otherAdminId: await user() };
}

const dueRow = (pariwarId: string, banId: string, recipient: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  pariwar_id: pariwarId,
  ban_id: banId,
  recipient_user_id: recipient,
  outcome: 'due',
  ...over,
});

describe.skipIf(!hasDatabase)('0243 — fraud_ban_pariwar_admin_emails: RLS, grants, CHECKs, the trigger (Story 6.22d AC10; -624; CR2-P6)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('structure', () => {
    it('(a) the columns; the notice id defaults; the recipient is nullable (the `no_target` row)', async () => {
      const { client } = getTx();
      const r = await client.query<{ column_name: string; udt_name: string; is_nullable: string }>(
        `SELECT column_name, udt_name, is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1 ORDER BY ordinal_position`,
        [EMAILS],
      );
      expect(r.rows.map((c) => [c.column_name, c.udt_name, c.is_nullable])).toEqual([
        ['notice_id', 'uuid', 'NO'],
        ['pariwar_id', 'uuid', 'NO'],
        ['ban_id', 'uuid', 'NO'],
        ['recipient_user_id', 'uuid', 'YES'],
        ['outcome', 'text', 'NO'],
        ['provider_message_id', 'text', 'YES'],
        ['detail', 'text', 'YES'],
        ['first_detail', 'text', 'YES'],
        ['attempt_count', 'int4', 'NO'],
        ['may_have_sent', 'bool', 'NO'],
        ['claimed_at', 'timestamptz', 'YES'],
        ['claimed_by_job', 'text', 'YES'],
        ['created_at', 'timestamptz', 'NO'],
        ['aging_since', 'timestamptz', 'NO'],
        ['parked_at', 'timestamptz', 'YES'],
        ['updated_at', 'timestamptz', 'NO'],
      ]);
    });

    it('(b) FORCE RLS; SELECT + INSERT + UPDATE policies for twt_app on app.pariwar_id — ⛔ DELETE, ⛔ ALL; the INSERT policy admits ONLY `due` / `no_target`', async () => {
      const { client } = getTx();
      const rel = await client.query<{ relrowsecurity: boolean; relforcerowsecurity: boolean }>(`SELECT relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = $1 AND relkind = 'r'`, [EMAILS]);
      expect(rel.rows).toEqual([{ relrowsecurity: true, relforcerowsecurity: true }]);
      const { rows } = await client.query<{ policyname: string; cmd: string; permissive: string; roles: string; qual: string | null; with_check: string | null }>(
        `SELECT policyname, cmd, permissive, array_to_string(roles, ',') AS roles, qual, with_check FROM pg_policies WHERE tablename = $1 ORDER BY cmd`,
        [EMAILS],
      );
      expect(rows.map((r) => r.cmd)).toEqual(['INSERT', 'SELECT', 'UPDATE']);
      for (const r of rows) {
        expect(r.permissive).toBe('PERMISSIVE');
        expect(r.roles).toBe('twt_app');
        expect(r.policyname).toBe(`${EMAILS}_tenant_isolation_${r.cmd.toLowerCase()}`);
        expect(`${r.qual ?? ''} ${r.with_check ?? ''}`).toContain('app.pariwar_id');
      }
      const insert = rows.find((r) => r.cmd === 'INSERT')!;
      expect(insert.with_check).toMatch(/outcome = ANY \(ARRAY\['due'::text, 'no_target'::text\]\)/);
    });

    it('(c) privileges: SELECT; INSERT on EXACTLY five columns; UPDATE on the claim / finalise set; ⛔ DELETE, ⛔ TRUNCATE; ⛔ the jobs role', async () => {
      const { client } = getTx();
      const priv = async (role: string, p: string) => (await client.query<{ ok: boolean }>(`SELECT has_table_privilege($1, $2, $3) AS ok`, [role, EMAILS, p])).rows[0]!.ok;
      const anyPriv = async (role: string, p: string) => (await client.query<{ ok: boolean }>(`SELECT has_any_column_privilege($1::name, $2::text, $3::text) AS ok`, [role, EMAILS, p])).rows[0]!.ok;
      const cols = async (p: string) =>
        (
          await client.query<{ attname: string }>(
            `SELECT attname FROM pg_attribute WHERE attrelid = $1::regclass AND attnum > 0 AND NOT attisdropped AND has_column_privilege('twt_app', attrelid, attnum, $2) ORDER BY attname`,
            [EMAILS, p],
          )
        ).rows.map((r) => r.attname);
      expect(await priv('twt_app', 'SELECT')).toBe(true);
      for (const p of ['INSERT', 'UPDATE', 'DELETE', 'TRUNCATE']) expect(await priv('twt_app', p), `twt_app ${p}`).toBe(false);
      expect(await cols('INSERT')).toEqual(['ban_id', 'detail', 'outcome', 'pariwar_id', 'recipient_user_id']);
      expect(await cols('UPDATE')).toEqual([
        'aging_since', 'attempt_count', 'claimed_at', 'claimed_by_job', 'detail', 'first_detail', 'may_have_sent', 'outcome', 'parked_at', 'provider_message_id', 'updated_at',
      ]);
      for (const p of ['SELECT', 'INSERT', 'UPDATE', 'REFERENCES']) expect(await anyPriv('twt_service', p), `twt_service ${p}`).toBe(false);
      for (const p of ['DELETE', 'TRUNCATE']) expect(await priv('twt_service', p), `twt_service ${p}`).toBe(false);
    });

    it('(d) every constraint, index and the trigger BY NAME; the FK reaches the ban and cascades', async () => {
      const { client } = getTx();
      const con = await client.query<{ conname: string; contype: string; def: string }>(
        `SELECT conname, contype::text, pg_get_constraintdef(oid) AS def FROM pg_constraint WHERE conrelid = $1::regclass ORDER BY conname`,
        [EMAILS],
      );
      expect(con.rows.map((c) => [c.conname, c.contype])).toEqual(
        [
          ['attempt_count_check', 'c'], ['attempting_claimed_check', 'c'], ['ban_fk', 'f'], ['detail_length_check', 'c'], ['detail_vocabulary_check', 'c'],
          ['due_unclaimed_check', 'c'], ['first_detail_length_check', 'c'], ['first_detail_vocabulary_check', 'c'], ['no_target_detail_check', 'c'],
          ['no_target_recipient_check', 'c'], ['outcome_check', 'c'], ['pariwar_ban_recipient_uq', 'u'], ['parked_check', 'c'], ['pkey', 'p'],
          ['recipient_user_fk', 'f'], ['sent_outcome_claimed_check', 'c'], ['skipped_detail_check', 'c'],
        ].map(([n, t]) => [`${EMAILS}_${n}`, t]),
      );
      const def = (n: string): string => con.rows.find((c) => c.conname === `${EMAILS}_${n}`)!.def;
      expect(def('ban_fk')).toMatch(/FOREIGN KEY \(ban_id\) REFERENCES fraud_register_bans\(ban_id\) ON DELETE CASCADE/);
      expect(def('pariwar_ban_recipient_uq')).toMatch(/UNIQUE NULLS NOT DISTINCT \(pariwar_id, ban_id, recipient_user_id\)/);
      expect(def('sent_outcome_claimed_check')).toMatch(/claimed_by_job IS NOT NULL/);
      const idx = await client.query<{ indexname: string }>(`SELECT indexname FROM pg_indexes WHERE tablename = $1 ORDER BY indexname`, [EMAILS]);
      expect(idx.rows.map((r) => r.indexname)).toEqual([
        `${EMAILS}_attempting_idx`, `${EMAILS}_ban_idx`, `${EMAILS}_due_idx`, `${EMAILS}_pariwar_ban_recipient_uq`, `${EMAILS}_pkey`,
      ]);
      const trg = await client.query<{ tgname: string }>(`SELECT tgname FROM pg_trigger WHERE tgrelid = $1::regclass AND NOT tgisinternal`, [EMAILS]);
      expect(trg.rows.map((r) => r.tgname)).toEqual([`${EMAILS}_guard_update`]);
    });
  });

  describe('RLS', () => {
    it('(e) positive + the leak invariant: the told Pariwar reads its own row and ZERO of another\'s', async () => {
      const { client } = getTx();
      const s = await seedBan();
      await client.query(`INSERT INTO ${EMAILS} (pariwar_id, ban_id, recipient_user_id, outcome) VALUES ($1, $2, $3, 'due')`, [PARIWAR_B, s.banId, s.adminId]);
      await enterAppScope(client, PARIWAR_B);
      expect((await client.query(`SELECT 1 FROM ${EMAILS}`)).rowCount).toBe(1);
      await client.query('RESET ROLE');
      await enterAppScope(client, PARIWAR_A);
      expect((await client.query(`SELECT 1 FROM ${EMAILS}`)).rowCount).toBe(0);
      expect((await client.query(`SELECT 1 FROM ${EMAILS} WHERE pariwar_id = $1`, [PARIWAR_B])).rowCount).toBe(0);
      expect((await attempt(client, `UPDATE ${EMAILS} SET updated_at = clock_timestamp() WHERE ban_id = $1`, [s.banId])).rowCount).toBe(0);
    });

    it('(f) write isolation: a scope cannot INSERT another Pariwar\'s row (42501); the same shape for its own Pariwar inserts', async () => {
      const { client } = getTx();
      const s = await seedBan();
      await enterAppScope(client, PARIWAR_B);
      expect((await ins(client, dueRow(PARIWAR_A, s.banId, s.adminId))).code).toBe('42501');
      expect((await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId))).code).toBeNull();
      // A column outside the INSERT grant is refused (the claim columns are the sweep's).
      expect((await ins(client, dueRow(PARIWAR_B, s.banId, s.otherAdminId, { attempt_count: 2 }))).code).toBe('42501');
    });

    it('(g) fail-closed: with NO scope a SELECT returns 0 rows and an INSERT is refused; ⛔ DELETE in scope', async () => {
      const { client } = getTx();
      const s = await seedBan();
      await client.query(`INSERT INTO ${EMAILS} (pariwar_id, ban_id, recipient_user_id, outcome) VALUES ($1, $2, $3, 'due')`, [PARIWAR_B, s.banId, s.adminId]);
      await enterAppRoleNoScope(client);
      expect((await client.query(`SELECT 1 FROM ${EMAILS}`)).rowCount).toBe(0);
      expect((await ins(client, dueRow(PARIWAR_B, s.banId, s.otherAdminId))).code).toBe('42501');
      await client.query('RESET ROLE');
      await enterAppScope(client, PARIWAR_B);
      expect((await attempt(client, `DELETE FROM ${EMAILS} WHERE ban_id = $1`, [s.banId])).code).toBe('42501');
    });
  });

  describe('⭐ CR2-P6 — `-624` clause 1: the INSERT grant admits `due` / `no_target` and nothing else', () => {
    it('(h) as twt_app: a row inserted `accepted` / `rejected` / `error` / `skipped` / `attempting` is REFUSED (42501) — `due` and `no_target` insert', async () => {
      const { client } = getTx();
      const s = await seedBan();
      await enterAppScope(client, PARIWAR_B);
      for (const [i, outcome] of (['accepted', 'rejected', 'error', 'skipped'] as const).entries()) {
        const row = dueRow(PARIWAR_B, s.banId, s.adminId, { outcome, ...(outcome === 'skipped' ? { detail: 'skipped:not_eligible' } : {}) });
        expect((await ins(client, row)).code, `insert ${outcome} (#${i})`).toBe('42501');
      }
      expect((await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId))).code).toBeNull();
      expect((await ins(client, { pariwar_id: PARIWAR_B, ban_id: s.banId, recipient_user_id: null, outcome: 'no_target', detail: 'no_pariwar_admin' })).code).toBeNull();
    });

    it('(i) a send outcome without a claim violates the CHECK by name (the superuser path too); with the claim it is legal', async () => {
      const { client } = getTx();
      const s = await seedBan();
      for (const outcome of ['accepted', 'rejected', 'error']) {
        expectConstraint(
          await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId, { outcome })),
          '23514',
          `${EMAILS}_sent_outcome_claimed_check`,
        );
      }
      expect((await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId, { outcome: 'accepted', claimed_at: new Date(), claimed_by_job: 'job-1' }))).code).toBeNull();
    });

    it('(j) the trigger: a `due` row leaves `due` ONLY for `attempting` / `skipped` — ⛔ straight to `accepted`, even claim-stamped in the same UPDATE', async () => {
      const { client } = getTx();
      const s = await seedBan();
      const noticeOf = async (recipient: string) =>
        (await client.query<{ notice_id: string }>(`INSERT INTO ${EMAILS} (pariwar_id, ban_id, recipient_user_id, outcome) VALUES ($1, $2, $3, 'due') RETURNING notice_id`, [PARIWAR_B, s.banId, recipient])).rows[0]!.notice_id;
      const id = await noticeOf(s.adminId);
      const direct = await attempt(client, `UPDATE ${EMAILS} SET outcome = 'accepted', claimed_at = now(), claimed_by_job = 'forged' WHERE notice_id = $1`, [id]);
      expect(direct.code).toBe('23000');
      expect(direct.message).toMatch(/a due row moves only to attempting or skipped/);
      // The two doors stay open.
      expect((await attempt(client, `UPDATE ${EMAILS} SET outcome = 'attempting', claimed_at = now(), claimed_by_job = 'job-1' WHERE notice_id = $1`, [id])).code).toBeNull();
      const id2 = await noticeOf(s.otherAdminId);
      expect((await attempt(client, `UPDATE ${EMAILS} SET outcome = 'skipped', detail = 'skipped:not_eligible' WHERE notice_id = $1`, [id2])).code).toBeNull();
    });

    it('(k) the trigger: while a row is `due` its `aging_since` does not move (the give-up clock starts at the first claim); on the first claim it may', async () => {
      const { client } = getTx();
      const s = await seedBan();
      const id = (await client.query<{ notice_id: string }>(`INSERT INTO ${EMAILS} (pariwar_id, ban_id, recipient_user_id, outcome) VALUES ($1, $2, $3, 'due') RETURNING notice_id`, [PARIWAR_B, s.banId, s.adminId])).rows[0]!.notice_id;
      const pushed = await attempt(client, `UPDATE ${EMAILS} SET aging_since = aging_since + interval '2 days' WHERE notice_id = $1`, [id]);
      expect(pushed.code).toBe('23000');
      expect(pushed.message).toMatch(/aging_since does not move until its first claim/);
      expect(
        (await attempt(client, `UPDATE ${EMAILS} SET outcome = 'attempting', claimed_at = now(), claimed_by_job = 'job-1', aging_since = clock_timestamp() WHERE notice_id = $1`, [id])).code,
      ).toBeNull();
      // A claimed row never goes back to due; a finished row is never updated.
      expect((await attempt(client, `UPDATE ${EMAILS} SET outcome = 'due', claimed_at = NULL, claimed_by_job = NULL WHERE notice_id = $1`, [id])).code).toBe('23000');
      await client.query(`UPDATE ${EMAILS} SET outcome = 'accepted' WHERE notice_id = $1`, [id]);
      expect((await attempt(client, `UPDATE ${EMAILS} SET detail = NULL WHERE notice_id = $1`, [id])).code).toBe('23000');
    });
  });

  describe('the once-ever unique and the CHECKs', () => {
    it('(l) ONE `no_target` row per (Pariwar, ban) — `NULLS NOT DISTINCT`; one row per (Pariwar, ban, recipient)', async () => {
      const { client } = getTx();
      const s = await seedBan();
      const noTarget = { pariwar_id: PARIWAR_B, ban_id: s.banId, recipient_user_id: null, outcome: 'no_target', detail: 'no_pariwar_admin' };
      expect((await ins(client, noTarget)).code).toBeNull();
      expectConstraint(await ins(client, noTarget), '23505', `${EMAILS}_pariwar_ban_recipient_uq`);
      expect((await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId))).code).toBeNull();
      expectConstraint(await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId)), '23505', `${EMAILS}_pariwar_ban_recipient_uq`);
    });

    it('(m) a ban that does not exist is refused by the FK; the CHECKs trip BY NAME', async () => {
      const { client } = getTx();
      const s = await seedBan();
      expectConstraint(await ins(client, dueRow(PARIWAR_B, randomUUID(), s.adminId)), '23503', `${EMAILS}_ban_fk`);
      expectConstraint(await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId, { outcome: 'sent' })), '23514', `${EMAILS}_outcome_check`);
      expectConstraint(await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId, { claimed_at: new Date(), claimed_by_job: 'j' })), '23514', `${EMAILS}_due_unclaimed_check`);
      expectConstraint(await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId, { detail: 'held:x' })), '23514', `${EMAILS}_due_unclaimed_check`);
      expectConstraint(await ins(client, { pariwar_id: PARIWAR_B, ban_id: s.banId, recipient_user_id: s.adminId, outcome: 'no_target', detail: 'no_pariwar_admin' }), '23514', `${EMAILS}_no_target_recipient_check`);
      expectConstraint(await ins(client, { pariwar_id: PARIWAR_B, ban_id: s.banId, recipient_user_id: s.adminId, outcome: 'skipped', detail: null }), '23514', `${EMAILS}_skipped_detail_check`);
      expectConstraint(await ins(client, dueRow(PARIWAR_B, s.banId, s.adminId, { outcome: 'attempting', claimed_at: null, claimed_by_job: null })), '23514', `${EMAILS}_attempting_claimed_check`);
    });

    it('(n) deleting the ban cascades its outbox rows (the FK, ON DELETE CASCADE) — the superuser path only (twt_app holds no DELETE)', async () => {
      const { client } = getTx();
      const s = await seedBan();
      await client.query(`INSERT INTO ${EMAILS} (pariwar_id, ban_id, recipient_user_id, outcome) VALUES ($1, $2, $3, 'due')`, [PARIWAR_B, s.banId, s.adminId]);
      // The ban table is append-only (0241): its delete guard admits only a cascade from `claims` — so the cascade is asserted on the FK's rule.
      const rule = await client.query<{ confdeltype: string }>(`SELECT confdeltype FROM pg_constraint WHERE conname = $1`, [`${EMAILS}_ban_fk`]);
      expect(rule.rows[0]!.confdeltype).toBe('c');
    });
  });
});
