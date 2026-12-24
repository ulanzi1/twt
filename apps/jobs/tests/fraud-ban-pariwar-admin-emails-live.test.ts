// Story 6.22d (AC10; `2026-12-23-622` DL10 A; the Panel's `-623` Q6 A; ADR-0052) — the fraud register ban's Pariwar Admin EMAIL: the
// sweep and the child against the live DB. 13.1g's harness shape (`field-worker-notice-emails-live.test.ts`): own-committing (the sweep
// reads COMMITTED rows across tenants), an injected clock, a FAKE provider that captures `to`, a capturing queue, fresh Pariwars per test
// whose ids are the sweep's `pariwarAllowlist`. ⭐ REAL envelopes: each Pariwar Admin's address is encrypted under the admin email's Tier-1
// context with the SAME jobs KMS deps the child decrypts with. ⭐ The outbox rows are written by the REAL domain writer
// (`recordFraudBanPariwarAdminEmails`) in the told Pariwar's scope, as the imposing transaction's hop does.
// ⚠ The BAN row is seeded as the owner with FK triggers off (`session_replication_role = replica`): its claim and guilty finding are
// `writers.spec.ts`'s business, ⛔ this email's — the outbox's own FK to the ban holds (the ban row exists).
// ⚠ EVERY leg runs as the test superuser (BYPASSRLS): it proves BEHAVIOUR, ⛔ production privilege (roster Row 26). The one leg on a real
// RLS-bound login (`role = twt_app`) proves the step-0 refusal only.

import { randomUUID } from 'node:crypto';

import { encryption, fraudRegister, ids, withPariwarScope } from '@twt/domain';
import { getLogger } from '@twt/logger';
import type { JobEnvelope } from '@twt/queue';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildJobsEncryptionDeps } from '../src/deps.js';
import { ClaimCorrectionTransientError } from '../src/scheduler/claim-correction-reminders.js';
import {
  FRAUD_BAN_PARIWAR_ADMIN_EMAIL_QUEUES,
  FRAUD_BAN_PARIWAR_ADMIN_EMAIL_SUBJECT,
  FRAUD_BAN_PARIWAR_ADMIN_EMAIL_TEXT,
  runFraudBanPariwarAdminEmailChild,
  runFraudBanPariwarAdminEmailSweep,
  type FraudBanPariwarAdminEmailDeps,
  type FraudBanPariwarAdminEmailPayload,
} from '../src/scheduler/fraud-ban-pariwar-admin-emails.js';
import { createFakeStaffEmailClient, type FakeStaffEmailClient } from '../src/scheduler/staff-email-client.js';

import { captureLogs } from './_captured-logs.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const MIN = 60_000;
const enc = buildJobsEncryptionDeps('fraud-ban-pariwar-admin-email-live-pepper');

describe.skipIf(!hasDatabase)('Story 6.22d AC10 — the ban email to the other Pariwar (live DB, own-committing; as the superuser)', { timeout: 90000 }, () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  const users: string[] = [];
  const bans: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 8, ssl: false, connectionTimeoutMillis: 5000 });
    pool.on('error', (err) => console.error('[fraud-ban-pariwar-admin-emails-live] idle client error:', err.message));
  });
  afterAll(async () => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      // Replica mode — the FKs and 0241's append-only guards are off; the outbox rows go FIRST.
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('DELETE FROM fraud_ban_pariwar_admin_emails WHERE ban_id = ANY($1::uuid[])', [bans]);
      await c.query('DELETE FROM fraud_register_ban_keys WHERE ban_id = ANY($1::uuid[])', [bans]);
      await c.query('DELETE FROM fraud_register_ban_steps WHERE ban_id = ANY($1::uuid[])', [bans]);
      await c.query('DELETE FROM fraud_register_bans WHERE ban_id = ANY($1::uuid[])', [bans]);
      await c.query('DELETE FROM role_grants WHERE user_id = ANY($1::uuid[])', [users]);
      await c.query('DELETE FROM admin_credentials WHERE user_id = ANY($1::uuid[])', [users]);
      await c.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [users]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
      await pool.end();
    }
  }, 60_000);

  /** As the owner, triggers off (0243's guard refuses a backward `aging_since`; 0241's refuses every UPDATE). */
  async function asOwner(sql: string, params: unknown[]): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(sql, params);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  /** A Pariwar Admin of `pid` with a REAL admin-email envelope (`address`: the STORED value — default a unique one). */
  async function pariwarAdmin(pid: string, o: { address?: string; credentials?: boolean } = {}) {
    const id = randomUUID();
    users.push(id);
    const address = o.address ?? `pa-${id.slice(0, 8)}@trust.example`;
    await pool.query(`INSERT INTO users (id, identity_type, status) VALUES ($1, 'admin', 'active')`, [id]);
    if (o.credentials !== false) {
      const ct = await encryption.encryptTier1(Buffer.from(address, 'utf-8'), encryption.ADMIN_EMAIL_ENCRYPTION_CONTEXT, enc.kms, enc.kekRef);
      await pool.query(`INSERT INTO admin_credentials (user_id, email_ciphertext, email_blind_index, password_hash) VALUES ($1, $2, $3, 'hash')`, [
        id,
        encryption.serializeEnvelope(ct),
        `bidx-622d-live-${id}`,
      ]);
    }
    await pool.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'pariwar_admin', 'pariwar', $3)`, [id, pid, pid]);
    return { id, address };
  }

  /** An IMPOSED ban of origin `origin` whose `member_id` keys name `origin` and each of `ended` (seeded as the owner — see the header). */
  async function imposedBan(origin: string, ended: readonly string[]): Promise<string> {
    const banId = randomUUID();
    bans.push(banId);
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
         VALUES ($1, $2, 'member', $3, $4, $5, $6)`,
        [banId, origin, randomUUID(), `blind-${banId}`, randomUUID(), randomUUID()],
      );
      for (const P of [origin, ...ended]) {
        await c.query(
          `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id) VALUES ($1, $2, 'member_id', $3, $4)`,
          [banId, origin, randomUUID(), P],
        );
      }
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return banId;
  }

  interface World {
    origin: string;
    told: string;
    originPa: { id: string; address: string };
    pa1: { id: string; address: string };
    pa2: { id: string; address: string };
    banId: string;
  }
  /** Two Pariwars: the ban's origin (its own Pariwar Admin) and a told Pariwar (two Pariwar Admins + one with ⛔ login); the outbox written. */
  async function world(): Promise<World> {
    const origin = randomUUID();
    const told = randomUUID();
    pariwars.push(origin, told);
    const originPa = await pariwarAdmin(origin);
    const pa1 = await pariwarAdmin(told);
    const pa2 = await pariwarAdmin(told);
    await pariwarAdmin(told, { credentials: false });
    const banId = await imposedBan(origin, [told]);
    const written = await withPariwarScope(pool, told, (_db, client) =>
      fraudRegister.recordFraudBanPariwarAdminEmails(client, { banId: ids.fraudRegisterBanId(banId), pariwarId: ids.pariwarId(told) }),
    );
    expect(written).toEqual({ rows: 2, noTarget: false });
    return { origin, told, originPa, pa1, pa2, banId };
  }

  interface Harness {
    deps: FraudBanPariwarAdminEmailDeps;
    client: FakeStaffEmailClient;
    enqueued: { queue: string; data: JobEnvelope<FraudBanPariwarAdminEmailPayload>; key: string | undefined }[];
    alarms: string[];
  }
  function harness(allow: readonly string[], over: Partial<FraudBanPariwarAdminEmailDeps> = {}): Harness {
    const enqueued: Harness['enqueued'] = [];
    const alarms: string[] = [];
    const client = createFakeStaffEmailClient();
    const deps: FraudBanPariwarAdminEmailDeps = { pool, encryption: enc, staffEmail: client, onAlarm: (m) => alarms.push(m), pariwarAllowlist: [...allow], ...over };
    return { deps, client, enqueued, alarms };
  }
  const boss = (h: Harness) =>
    ({
      send: (queue: string, data: object, opts?: { singletonKey?: string }) => {
        h.enqueued.push({ queue, data: data as JobEnvelope<FraudBanPariwarAdminEmailPayload>, key: opts?.singletonKey });
        return Promise.resolve(randomUUID());
      },
    }) as unknown as Parameters<typeof runFraudBanPariwarAdminEmailSweep>[1];
  async function sweep(h: Harness) {
    h.enqueued.length = 0;
    return runFraudBanPariwarAdminEmailSweep(h.deps, boss(h));
  }
  async function tick(h: Harness) {
    await sweep(h);
    const out = [];
    for (const e of [...h.enqueued]) out.push(await runFraudBanPariwarAdminEmailChild(h.deps, e.data, randomUUID()));
    return out;
  }
  interface Row {
    notice_id: string;
    pariwar_id: string;
    recipient_user_id: string | null;
    outcome: string;
    detail: string | null;
    attempt_count: number;
    may_have_sent: boolean;
    claimed_by_job: string | null;
  }
  const rowsOf = (banId: string) =>
    pool
      .query<Row>(
        `SELECT notice_id, pariwar_id, recipient_user_id, outcome, detail, attempt_count, may_have_sent, claimed_by_job
           FROM fraud_ban_pariwar_admin_emails WHERE ban_id = $1 ORDER BY notice_id`,
        [banId],
      )
      .then((r) => r.rows);
  const rowFor = async (banId: string, userId: string) => (await rowsOf(banId)).find((r) => r.recipient_user_id === userId)!;
  const envelope = (pariwarId: string, noticeId: string): JobEnvelope<FraudBanPariwarAdminEmailPayload> => ({ pariwarId, requestId: 'r', actorId: null, traceId: 't', payload: { noticeId } });

  it('⭐ ONE email per told Pariwar Admin — to ITS address, the fixed DL10 words (⛔ name, ⛔ reason, ⛔ link); ⛔ the origin\'s admin; a re-run sends nothing; ⛔ address outside the provider', async () => {
    const w = await world();
    const h = harness([w.origin, w.told]);
    const cap = captureLogs();
    expect(getLogger()).toBe(cap.logger); // the capture IS the process logger the code under test logs through
    let results;
    try {
      results = await tick(h);
    } finally {
      cap.restore();
    }
    expect(results).toEqual([
      { status: 'sent', outcome: 'accepted' },
      { status: 'sent', outcome: 'accepted' },
    ]);
    expect(h.enqueued.every((e) => e.queue === FRAUD_BAN_PARIWAR_ADMIN_EMAIL_QUEUES.SEND && e.key === e.data.payload.noticeId && e.data.pariwarId === w.told)).toBe(true);
    expect(h.client.sent.map((m) => m.to).sort()).toEqual([w.pa1.address, w.pa2.address].sort());
    for (const m of h.client.sent) {
      expect({ subject: m.subject, text: m.text }).toEqual({
        subject: 'A Trust ban has ended a membership in your Pariwar',
        text: 'A Trust ban has ended a membership in your Pariwar. Open the fraud register in the admin console to see who.',
      });
    }
    expect([FRAUD_BAN_PARIWAR_ADMIN_EMAIL_SUBJECT, FRAUD_BAN_PARIWAR_ADMIN_EMAIL_TEXT].join(' ')).not.toMatch(/https?:|\/p\//);
    for (const u of [w.pa1, w.pa2]) expect(await rowFor(w.banId, u.id)).toMatchObject({ pariwar_id: w.told, outcome: 'accepted', attempt_count: 1, may_have_sent: false });
    expect((await rowsOf(w.banId)).every((r) => r.pariwar_id === w.told)).toBe(true); // ⛔ row for the origin
    const leaked = JSON.stringify({ enqueued: h.enqueued, alarms: h.alarms, logs: cap.raw() });
    for (const o of [w.pa1, w.pa2, w.originPa]) expect(leaked).not.toContain(o.address);
    expect(await tick(h)).toEqual([]);
    expect(h.client.sent).toHaveLength(2);
  });

  it('a HELD run (provider unset) claims ⛔ row and PARKS an in-flight one, ONE alarm; the recovered run sends both and re-claims the parked row', async () => {
    const w = await world();
    const a = await rowFor(w.banId, w.pa1.id);
    // A crashed send of `a`, past the 30-minute lease.
    await asOwner(
      `UPDATE fraud_ban_pariwar_admin_emails SET outcome = 'attempting', claimed_at = now() - interval '45 minutes', claimed_by_job = 'job-crashed',
              aging_since = now() - interval '45 minutes', detail = 'transient:timeout' WHERE notice_id = $1`,
      [a.notice_id],
    );
    const h = harness([w.told]);
    h.client.state.gap = 'config:provider_unset';
    expect(await sweep(h)).toMatchObject({ refused: false, failed: null, enqueued: 0, heldForConfig: 2 });
    expect(await rowFor(w.banId, w.pa2.id)).toMatchObject({ outcome: 'due', claimed_by_job: null });
    expect(await rowFor(w.banId, w.pa1.id)).toMatchObject({ outcome: 'attempting', claimed_by_job: 'sweep:held' });
    expect(h.alarms.filter((m) => m.includes('HELD'))).toHaveLength(1);
    // The child's race guard writes nothing while held.
    expect(await runFraudBanPariwarAdminEmailChild(h.deps, envelope(w.told, a.notice_id), 'job-1')).toEqual({ status: 'held_config', reason: 'config:provider_unset' });
    h.client.state.gap = null;
    expect(await tick(h)).toEqual([
      { status: 'sent', outcome: 'accepted' },
      { status: 'sent', outcome: 'accepted' },
    ]);
    expect(await rowFor(w.banId, w.pa1.id)).toMatchObject({ outcome: 'accepted', attempt_count: 2, may_have_sent: false });
    expect(await rowFor(w.banId, w.pa2.id)).toMatchObject({ outcome: 'accepted', attempt_count: 1 });
  });

  it('the Q-2 rule\'s exception, both ways: (i) a `due` row aged past the cutoff during a hold is NEVER emailed while one a day old IS; (ii) an un-parked `attempting` row 4 days old is given up, alarmed, never sent', async () => {
    const w = await world();
    const old = await rowFor(w.banId, w.pa1.id);
    const young = await rowFor(w.banId, w.pa2.id);
    await asOwner(`UPDATE fraud_ban_pariwar_admin_emails SET created_at = now() - interval '4 days' WHERE notice_id = $1`, [old.notice_id]);
    await asOwner(`UPDATE fraud_ban_pariwar_admin_emails SET created_at = now() - interval '1 day' WHERE notice_id = $1`, [young.notice_id]);
    const h = harness([w.told]);
    expect(await tick(h)).toEqual([{ status: 'sent', outcome: 'accepted' }]);
    expect(h.client.sent.map((m) => m.reference)).toEqual([young.notice_id]);
    expect(await rowFor(w.banId, w.pa1.id)).toMatchObject({ outcome: 'due' }); // (i) ⛔ claimed, ⛔ sent — ever
    expect(await tick(h)).toEqual([]);
    // (ii) a second world: a crashed send aging 4 days, claimed long ago, ⛔ parked.
    const w2 = await world();
    const stuck = await rowFor(w2.banId, w2.pa1.id);
    await asOwner(
      `UPDATE fraud_ban_pariwar_admin_emails SET outcome = 'attempting', claimed_at = now() - interval '4 days', claimed_by_job = 'job-crashed',
              aging_since = now() - interval '4 days', detail = 'transient:timeout' WHERE notice_id = $1`,
      [stuck.notice_id],
    );
    const h2 = harness([w2.told]);
    expect(await tick(h2)).toEqual([{ status: 'sent', outcome: 'accepted' }]); // the other admin's fresh row
    expect(await rowFor(w2.banId, w2.pa1.id)).toMatchObject({ outcome: 'error', detail: 'exhausted:attempting_three_days', may_have_sent: true });
    expect(h2.alarms).toEqual([expect.stringContaining(`gave up 1 email(s)`)]);
    expect(h2.alarms[0]).toContain(stuck.notice_id);
    expect(h2.client.sent.map((m) => m.to)).toEqual([w2.pa2.address]);
  });

  it('Q5 at the child: a Pariwar Admin suspended after the act is `skipped`, ⛔ sent; the other IS; ⛔ re-enqueued after', async () => {
    const w = await world();
    await pool.query(`UPDATE users SET status = 'suspended' WHERE id = $1`, [w.pa1.id]);
    const h = harness([w.told]);
    expect(await tick(h)).toEqual(expect.arrayContaining([{ status: 'skipped', reason: 'not_eligible' }, { status: 'sent', outcome: 'accepted' }]));
    expect(h.client.sent.map((m) => m.to)).toEqual([w.pa2.address]);
    expect(await rowFor(w.banId, w.pa1.id)).toMatchObject({ outcome: 'skipped', detail: 'skipped:not_eligible' });
    expect(await tick(h)).toEqual([]);
  });

  it('a told Pariwar with ⛔ Pariwar Admin who can be emailed holds ONE `no_target` row — ⛔ selected, ⛔ sent', async () => {
    const origin = randomUUID();
    const told = randomUUID();
    pariwars.push(origin, told);
    await pariwarAdmin(told, { credentials: false });
    const banId = await imposedBan(origin, [told]);
    expect(
      await withPariwarScope(pool, told, (_db, client) =>
        fraudRegister.recordFraudBanPariwarAdminEmails(client, { banId: ids.fraudRegisterBanId(banId), pariwarId: ids.pariwarId(told) }),
      ),
    ).toEqual({ rows: 1, noTarget: true });
    const h = harness([told]);
    expect(await tick(h)).toEqual([]);
    expect(h.client.sent).toEqual([]);
    expect(await rowsOf(banId)).toEqual([expect.objectContaining({ outcome: 'no_target', recipient_user_id: null, detail: 'no_pariwar_admin' })]);
  });

  it('the address: an empty envelope ⇒ `error:no_address`; an unsendable one ⇒ `error:invalid_address`; ⛔ send', async () => {
    const origin = randomUUID();
    const told = randomUUID();
    pariwars.push(origin, told);
    const empty = await pariwarAdmin(told, { address: '  ' });
    const bad = await pariwarAdmin(told, { address: '"x"<other@host.com>' });
    const banId = await imposedBan(origin, [told]);
    await withPariwarScope(pool, told, (_db, client) =>
      fraudRegister.recordFraudBanPariwarAdminEmails(client, { banId: ids.fraudRegisterBanId(banId), pariwarId: ids.pariwarId(told) }),
    );
    const h = harness([told]);
    expect(await tick(h)).toEqual(expect.arrayContaining([{ status: 'error', detail: 'error:no_address' }, { status: 'error', detail: 'error:invalid_address' }]));
    expect(await rowFor(banId, empty.id)).toMatchObject({ outcome: 'error', detail: 'error:no_address' });
    expect(await rowFor(banId, bad.id)).toMatchObject({ outcome: 'error', detail: 'error:invalid_address' });
    expect(h.client.sent).toEqual([]);
  });

  it('a row of the told Pariwar claimed under ANOTHER Pariwar\'s envelope: a transient (alarmed), ⛔ claimed, ⛔ sent', async () => {
    const w = await world();
    const r = await rowFor(w.banId, w.pa1.id);
    const h = harness([w.told]);
    await expect(runFraudBanPariwarAdminEmailChild(h.deps, envelope(w.origin, r.notice_id), 'job-1')).rejects.toBeInstanceOf(ClaimCorrectionTransientError);
    expect(h.alarms).toEqual([expect.stringContaining(`the claim of the email for row ${r.notice_id} failed`)]);
    expect(await rowFor(w.banId, w.pa1.id)).toMatchObject({ outcome: 'due', claimed_by_job: null });
    expect(h.client.sent).toEqual([]);
  });

  it('the race: two children for ONE row at once ⇒ ONE send (the UNIQUE + the row lock + the lease); a minute later another job is `held_by_other`', async () => {
    const w = await world();
    const r = await rowFor(w.banId, w.pa1.id);
    const slow = harness([w.told]);
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    slow.client.state.respond = async () => {
      await gate;
      return { kind: 'final', outcome: 'accepted', providerMessageId: 'fake-slow' };
    };
    const first = runFraudBanPariwarAdminEmailChild(slow.deps, envelope(w.told, r.notice_id), 'job-A');
    // Wait for job-A's claim to commit (the row turns `attempting`), then race a second job a minute later.
    for (let i = 0; i < 100 && (await rowFor(w.banId, w.pa1.id)).outcome !== 'attempting'; i += 1) await new Promise((res) => setTimeout(res, 20));
    const other = harness([w.told], { now: () => new Date(Date.now() + MIN) });
    expect(await runFraudBanPariwarAdminEmailChild(other.deps, envelope(w.told, r.notice_id), 'job-B')).toEqual({ status: 'skipped', reason: 'held_by_other' });
    release();
    expect(await first).toEqual({ status: 'sent', outcome: 'accepted' });
    expect([...slow.client.sent, ...other.client.sent].filter((m) => m.reference === r.notice_id)).toHaveLength(1);
  });

  it('a pool whose login is RLS-bound (role twt_app): ONE `rls_bound_role` alarm; nothing selected, parked, given up or sent', async () => {
    const w = await world();
    const bound = new pg.Pool({ connectionString: DATABASE_URL, max: 2, options: '-c role=twt_app' });
    try {
      expect((await bound.query<{ u: string }>('SELECT current_user AS u')).rows[0]!.u).toBe('twt_app'); // CONTROL
      const h = harness([w.told], { pool: bound });
      expect(await sweep(h)).toMatchObject({ refused: true, enqueued: 0, scannedRows: 0, finalisedStuck: 0 });
      expect(h.alarms).toEqual([expect.stringContaining('fraud_ban_pariwar_admin_email.rls_bound_role')]);
      expect(h.client.sent).toEqual([]);
    } finally {
      await bound.end();
    }
    expect((await rowsOf(w.banId)).every((r) => r.outcome === 'due')).toBe(true);
  });

  it('the test-only allow-list: EMPTY ⇒ refused (alarmed), nothing swept', async () => {
    const h = harness([]);
    expect(await sweep(h)).toMatchObject({ enqueued: 0, scannedRows: 0 });
    expect(h.alarms).toEqual([expect.stringContaining('`pariwarAllowlist` is EMPTY')]);
  });
});
