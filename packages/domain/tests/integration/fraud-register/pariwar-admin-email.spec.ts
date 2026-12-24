// Story 6.22d, AC10 (DL10 A; the Panel's `-623` Q6 A; ADR-0052) — THE OTHER PARIWAR IS TOLD: the ban's Pariwar Admin email outbox
// against the LIVE database. The write (as `twt_app`, scoped to the TOLD Pariwar, as the imposing transaction's hop is): one `due` row
// per eligible Pariwar Admin there (Q5), ⛔ for a credential-less, disabled or wrongly-scoped one, ⛔ for the origin; a second call
// writes ⛔; ⛔ admin ⇒ ONE `no_target` row. RLS per command; 0243's column grants; the finished-row guard. The claim (13.1g's
// `begun` / `skipped` / `past_cutoff` / `expired`), the park and the give-up, and the detail grammar's lockstep with 0243.
// The ban rows are seeded as the superuser (RLS off; 0241's append-only guard admits an INSERT) — the writers are `writers.spec.ts`'s.
// A fresh pair of Pariwars per test; per-test ROLLBACK.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { beforeEach, describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import {
  FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY,
  beginFraudBanPariwarAdminEmail,
  expireExhaustedFraudBanPariwarAdminEmails,
  finaliseFraudBanPariwarAdminEmail,
  fraudBanPariwarAdminEmailDetail,
  fraudBanPariwarAdminEmailReclaimCutoff,
  isFraudBanPariwarAdminEmailDetail,
  parkHeldFraudBanPariwarAdminEmails,
  recordFraudBanPariwarAdminEmails,
  selectDueFraudBanPariwarAdminEmails,
} from '../../../src/fraud-register/index.js';
import { fraudRegisterBanId as toBanId, pariwarId as toPariwarId, type FraudRegisterBanId, type PariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN, FRAUD_BAN_PARIWAR_ADMIN_EMAIL_OUTCOMES } from '../../../src/schema/fraud_ban_pariwar_admin_emails.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedClaim, seedMember } from '../_helpers.js';

type Client = pg.PoolClient;

/** As the superuser: a user (status), an admin login unless `credentials: false`, and ONE grant at `P`. */
async function admin(
  c: Client,
  P: string,
  o: { credentials?: boolean; status?: 'active' | 'suspended' | 'disabled'; role?: string; dimension?: string; value?: string | null } = {},
): Promise<string> {
  const id = randomUUID();
  await c.query(`INSERT INTO users (id, identity_type, status) VALUES ($1, 'admin', $2)`, [id, o.status ?? 'active']);
  if (o.credentials !== false) {
    await c.query(`INSERT INTO admin_credentials (user_id, email_ciphertext, email_blind_index, password_hash) VALUES ($1, 'enc:v1:x', $2, 'hash')`, [id, `bidx-622d-${id}`]);
  }
  await c.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`, [
    id,
    P,
    o.role ?? 'pariwar_admin',
    o.dimension ?? 'pariwar',
    o.value === undefined ? P : o.value,
  ]);
  return id;
}

/**
 * As the superuser: a ban IMPOSED in `origin` on a guilty finding there, whose `member_id` keys name `origin` and every Pariwar in
 * `ended` (the memberships it ended) — 0241's shape, the keys written in the origin as the API does before its hop.
 */
async function seedImposedBan(origin: string, ended: readonly string[]): Promise<FraudRegisterBanId> {
  const { tx, client: c } = getTx();
  const memberO = await seedMember(tx, origin, { state: 'lock-in' });
  const claimCaseId = await seedClaim(tx, origin, { deceasedMemberId: memberO, currentState: 'closed' });
  const findingId = randomUUID();
  await tx.insert(schema.claimNomineeFindings).values({
    findingId: findingId as never,
    claimCaseId: claimCaseId as never,
    pariwarId: origin as PariwarId,
    kind: 'member_found_guilty',
    rank: null,
    recordedByActorId: randomUUID(),
    recordedByDisplay: 'District Admin',
  });
  const banId = toBanId(randomUUID());
  await c.query(
    `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
     VALUES ($1, $2, 'member', $3, $4, $5, $6)`,
    [banId, origin, memberO, `blind-${banId}`, findingId, claimCaseId],
  );
  for (const step of ['referred', 'imposed']) {
    await c.query(
      `INSERT INTO fraud_register_ban_steps (step_id, ban_id, pariwar_id, step, rationale_ciphertext, actor_id, actor_display)
       VALUES ($1, $2, $3, $4, 'enc:v1:why', $5, 'Trustee One')`,
      [randomUUID(), banId, origin, step, randomUUID()],
    );
  }
  for (const P of [origin, ...ended]) {
    await c.query(
      `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id) VALUES ($1, $2, 'member_id', $3, $4)`,
      [banId, origin, randomUUID(), P],
    );
  }
  return banId;
}

interface OutboxRow {
  notice_id: string;
  pariwar_id: string;
  recipient_user_id: string | null;
  outcome: string;
  detail: string | null;
  attempt_count: number;
  may_have_sent: boolean;
  claimed_by_job: string | null;
}
/** As the superuser (RLS off) — every row of the ban, whichever Pariwar. */
async function rowsOf(c: Client, banId: string): Promise<OutboxRow[]> {
  return (
    await c.query<OutboxRow>(
      `SELECT notice_id, pariwar_id, recipient_user_id, outcome, detail, attempt_count, may_have_sent, claimed_by_job
         FROM fraud_ban_pariwar_admin_emails WHERE ban_id = $1 ORDER BY notice_id`,
      [banId],
    )
  ).rows;
}

/** A DB error's SQLSTATE, inside a SAVEPOINT (so the test's transaction survives it). */
async function sqlstateOf(c: Client, fn: () => Promise<unknown>): Promise<string | undefined> {
  await c.query('SAVEPOINT expect_refused');
  try {
    await fn();
    await c.query('RELEASE SAVEPOINT expect_refused');
    return undefined;
  } catch (e) {
    await c.query('ROLLBACK TO SAVEPOINT expect_refused');
    return (e as { code?: string }).code;
  }
}

/** The DATABASE clock ([[project_ist_vs_utc_test_date_window]]). */
async function dbNow(c: Client): Promise<Date> {
  return (await c.query<{ n: Date }>('SELECT now() AS n')).rows[0]!.n;
}

describe.skipIf(!hasDatabase)('Story 6.22d AC10 — the other Pariwar is told (the ban email outbox, live DB)', { timeout: 30000 }, () => {
  setupLiveDb();
  let c: Client;
  let O: PariwarId;
  let B: PariwarId;

  beforeEach(() => {
    c = getTx().client;
    O = toPariwarId(randomUUID());
    B = toPariwarId(randomUUID());
  });

  it('the detail builder emits ONLY the 0243 grammar (lockstep with BOTH CHECKs); the outcomes match the CHECK; the parked marker is 6.25\'s', async () => {
    const built = [
      fraudBanPariwarAdminEmailDetail({ kind: 'no_pariwar_admin' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'not_eligible' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'transient', name: 'timeout' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'transient', name: 'user@example.com said no' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'held', name: 'AccountSuspendedException' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'pre_call', step: 'render_failed' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'rejected', http: 400, name: 'MessageRejected' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'error', reason: 'invalid_address' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'exhausted_three_days' }),
      fraudBanPariwarAdminEmailDetail({ kind: 'recheck_not_eligible' }),
    ];
    for (const d of built) expect(isFraudBanPariwarAdminEmailDetail(d), d).toBe(true);
    expect(built.join(' ')).not.toContain('@');
    expect(isFraudBanPariwarAdminEmailDetail('no_approver')).toBe(false);
    expect(FRAUD_BAN_PARIWAR_ADMIN_EMAIL_PARKED_BY).toBe('sweep:held');
    const defs = (
      await c.query<{ conname: string; def: string }>(
        `SELECT conname, pg_get_constraintdef(oid) AS def FROM pg_constraint
          WHERE conrelid = 'fraud_ban_pariwar_admin_emails'::regclass AND conname LIKE '%vocabulary_check' OR (conrelid = 'fraud_ban_pariwar_admin_emails'::regclass AND conname LIKE '%outcome_check')`,
      )
    ).rows;
    const vocab = defs.filter((d) => d.conname.endsWith('vocabulary_check'));
    expect(vocab).toHaveLength(2);
    for (const d of vocab) expect(d.def, d.conname).toContain(`'${FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN}'`);
    const outcome = defs.find((d) => d.conname.endsWith('outcome_check'))!.def;
    for (const o of FRAUD_BAN_PARIWAR_ADMIN_EMAIL_OUTCOMES) expect(outcome).toContain(`'${o}'`);
    expect([...outcome.matchAll(/'(\w+)'::text/g)].map((m) => m[1]).sort()).toEqual([...FRAUD_BAN_PARIWAR_ADMIN_EMAIL_OUTCOMES].sort());
  });

  it('AC10 — rows ONLY for the told Pariwar\'s active Pariwar Admins with a login (⛔ credential-less, disabled, wrongly scoped, district admin, the origin\'s); a second call writes ⛔', async () => {
    const pa1 = await admin(c, B);
    const pa2 = await admin(c, B);
    await admin(c, B, { credentials: false });
    await admin(c, B, { status: 'disabled' });
    await admin(c, B, { value: O }); // a `pariwar` grant at B naming ANOTHER Pariwar
    await admin(c, B, { role: 'district_admin', dimension: 'district', value: 'Patna' });
    await admin(c, O); // the origin's own Pariwar Admin — ⛔ told by this outbox
    const banId = await seedImposedBan(O, [B]);

    await enterAppScope(c, B); // the imposing transaction's hop to B
    const first = await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B });
    expect(first).toEqual({ rows: 2, noTarget: false });
    const second = await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B });
    expect(second).toEqual({ rows: 0, noTarget: false });

    await c.query('RESET ROLE');
    const rows = await rowsOf(c, banId);
    expect(rows.map((r) => r.recipient_user_id).sort()).toEqual([pa1, pa2].sort());
    for (const r of rows) {
      expect(r).toMatchObject({ pariwar_id: B, outcome: 'due', detail: null, attempt_count: 1, may_have_sent: false, claimed_by_job: null });
    }
  });

  it('AC10 — the ORIGIN is ⛔ told, and a Pariwar ⛔ key names is ⛔ told (the precondition throws; ⛔ row written)', async () => {
    await admin(c, O);
    const stranger = toPariwarId(randomUUID());
    await admin(c, stranger);
    const banId = await seedImposedBan(O, [B]);
    await enterAppScope(c, O);
    await expect(recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: O })).rejects.toThrow(/⛔ told/);
    await enterAppScope(c, stranger);
    await expect(recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: stranger })).rejects.toThrow(/⛔ told/);
    await c.query('RESET ROLE');
    expect(await rowsOf(c, banId)).toEqual([]);
  });

  it('AC10 — ⛔ Pariwar Admin who can be emailed ⇒ ONE `no_target` row (recipient NULL, `no_pariwar_admin`); a second call writes ⛔', async () => {
    await admin(c, B, { credentials: false });
    const banId = await seedImposedBan(O, [B]);
    await enterAppScope(c, B);
    expect(await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B })).toEqual({ rows: 1, noTarget: true });
    expect(await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B })).toEqual({ rows: 0, noTarget: false });
    await c.query('RESET ROLE');
    // An admin appointed AFTER the act is ⛔ told beside the `no_target` row (the recipients are frozen at the act).
    await admin(c, B);
    await enterAppScope(c, B);
    expect(await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B })).toEqual({ rows: 0, noTarget: false });
    await c.query('RESET ROLE');
    const rows = await rowsOf(c, banId);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ pariwar_id: B, recipient_user_id: null, outcome: 'no_target', detail: 'no_pariwar_admin' });
  });

  it('RLS + grants — a row is invisible from another scope; ⛔ insert into another Pariwar; ⛔ `attempting` insert (0243\'s column grant)', async () => {
    await admin(c, B);
    const banId = await seedImposedBan(O, [B]);
    await enterAppScope(c, B);
    await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B });
    expect((await c.query('SELECT 1 FROM fraud_ban_pariwar_admin_emails WHERE ban_id = $1', [banId])).rows).toHaveLength(1);
    await enterAppScope(c, O);
    expect((await c.query('SELECT 1 FROM fraud_ban_pariwar_admin_emails WHERE ban_id = $1', [banId])).rows).toEqual([]);
    // ⛔ An UPDATE reaches it from O either (0 rows — the USING clause hides it).
    const touched = await c.query(`UPDATE fraud_ban_pariwar_admin_emails SET updated_at = clock_timestamp() WHERE ban_id = $1`, [banId]);
    expect(touched.rowCount).toBe(0);
    // From O, a row naming B is refused by the INSERT policy.
    expect(
      await sqlstateOf(c, () =>
        c.query(`INSERT INTO fraud_ban_pariwar_admin_emails (pariwar_id, ban_id, recipient_user_id, outcome, detail) VALUES ($1, $2, NULL, 'no_target', 'no_pariwar_admin')`, [B, banId]),
      ),
    ).toBe('42501');
    // `twt_app` cannot write an `attempting` row: `claimed_at` / `claimed_by_job` are outside the INSERT grant.
    await enterAppScope(c, B);
    const pa = randomUUID();
    expect(
      await sqlstateOf(c, () =>
        c.query(
          `INSERT INTO fraud_ban_pariwar_admin_emails (pariwar_id, ban_id, recipient_user_id, outcome, claimed_at, claimed_by_job) VALUES ($1, $2, $3, 'attempting', now(), 'job')`,
          [B, banId, pa],
        ),
      ),
    ).toBe('42501');
    // ⛔ DELETE grant.
    expect(await sqlstateOf(c, () => c.query('DELETE FROM fraud_ban_pariwar_admin_emails WHERE ban_id = $1', [banId]))).toBe('42501');
  });

  it('the claim — `due → attempting` (begun), then finalised; a FINISHED row is never updated (the guard, every role); `due → skipped` when Q5 now fails', async () => {
    const pa1 = await admin(c, B);
    const pa2 = await admin(c, B);
    const banId = await seedImposedBan(O, [B]);
    await enterAppScope(c, B);
    await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B });
    const now = await dbNow(c);
    await c.query('RESET ROLE');
    const [r1, r2] = (await rowsOf(c, banId)).sort((a, b) => (a.recipient_user_id === pa1 ? -1 : b.recipient_user_id === pa1 ? 1 : 0));
    expect(r1!.recipient_user_id).toBe(pa1);
    // The selector (cross-tenant, superuser) finds both `due` rows, ids only.
    const page = await selectDueFraudBanPariwarAdminEmails(c, { after: null, limit: 100, now, allow: [B] });
    expect(page.due.map((d) => [d.noticeId, d.pariwarId, d.hasAttemptingRow]).sort()).toEqual([r1!.notice_id, r2!.notice_id].sort().map((id) => [id, B, false]));
    // pa2 loses the grant before the sweep reaches its row.
    await c.query('DELETE FROM role_grants WHERE user_id = $1', [pa2]);

    await enterAppScope(c, B);
    const begun = await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: r1!.notice_id, jobId: 'job-1', now });
    expect(begun).toEqual({ kind: 'begun', noticeId: r1!.notice_id, recipientUserId: pa1, attemptCount: 1, previousDetail: null, mayHaveSent: false });
    expect(await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: r1!.notice_id, jobId: 'job-2', now })).toEqual({ kind: 'held_by_other' });
    expect(await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: r2!.notice_id, jobId: 'job-1', now })).toEqual({ kind: 'skipped' });
    const db = bindScopedDb(c);
    expect(await finaliseFraudBanPariwarAdminEmail(db, { pariwarId: B, noticeId: r1!.notice_id, jobId: 'job-2', outcome: 'accepted' })).toBeNull();
    expect(await finaliseFraudBanPariwarAdminEmail(db, { pariwarId: B, noticeId: r1!.notice_id, jobId: 'job-1', outcome: 'accepted', providerMessageId: 'msg-1' })).toEqual({ mayHaveSent: false });
    expect(await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: r1!.notice_id, jobId: 'job-1', now })).toEqual({ kind: 'already_final' });

    await c.query('RESET ROLE');
    const after = await rowsOf(c, banId);
    expect(after.find((r) => r.notice_id === r1!.notice_id)).toMatchObject({ outcome: 'accepted', claimed_by_job: 'job-1', attempt_count: 1 });
    expect(after.find((r) => r.notice_id === r2!.notice_id)).toMatchObject({ outcome: 'skipped', detail: 'skipped:not_eligible', claimed_by_job: null });
    // The guard — a finished row is never updated, as the superuser too (23000).
    for (const id of [r1!.notice_id, r2!.notice_id]) {
      expect(await sqlstateOf(c, () => c.query(`UPDATE fraud_ban_pariwar_admin_emails SET updated_at = clock_timestamp() WHERE notice_id = $1`, [id]))).toBe('23000');
    }
    expect((await selectDueFraudBanPariwarAdminEmails(c, { after: null, limit: 100, now, allow: [B] })).due).toEqual([]);
  });

  it('the Q-2 rule — a `due` row older than the cutoff is ⛔ selected and ⛔ claimed (past_cutoff, ⛔ written); an `attempting` row whose recipient left is `expired`', async () => {
    await admin(c, B);
    const pa2 = await admin(c, B);
    const banId = await seedImposedBan(O, [B]);
    await enterAppScope(c, B);
    await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B });
    const now = await dbNow(c);
    await c.query('RESET ROLE');
    const rows = await rowsOf(c, banId);
    const old = rows.find((r) => r.recipient_user_id !== pa2)!;
    const live = rows.find((r) => r.recipient_user_id === pa2)!;
    const cutoff = fraudBanPariwarAdminEmailReclaimCutoff(now);
    await c.query(`UPDATE fraud_ban_pariwar_admin_emails SET created_at = $2 WHERE notice_id = $1`, [old.notice_id, new Date(cutoff.getTime() - 60_000)]);
    expect((await selectDueFraudBanPariwarAdminEmails(c, { after: null, limit: 100, now, allow: [B] })).due.map((d) => d.noticeId)).toEqual([live.notice_id]);

    await enterAppScope(c, B);
    expect(await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: old.notice_id, jobId: 'job-1', now })).toEqual({ kind: 'past_cutoff' });
    expect((await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: live.notice_id, jobId: 'job-1', now })).kind).toBe('begun');
    // The holder's lease runs out; meanwhile pa2's login is removed ⇒ the re-claim finishes it `error` / recheck (a prior attempt may have sent).
    await c.query('RESET ROLE');
    await c.query('DELETE FROM admin_credentials WHERE user_id = $1', [pa2]);
    await enterAppScope(c, B);
    const later = new Date(now.getTime() + 31 * 60_000);
    expect(await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: live.notice_id, jobId: 'job-2', now: later })).toEqual({
      kind: 'expired',
      detail: 'exhausted:recheck_not_eligible',
    });
    await c.query('RESET ROLE');
    const final = await rowsOf(c, banId);
    expect(final.find((r) => r.notice_id === old.notice_id)).toMatchObject({ outcome: 'due', claimed_by_job: null });
    expect(final.find((r) => r.notice_id === live.notice_id)).toMatchObject({ outcome: 'error', detail: 'exhausted:recheck_not_eligible', may_have_sent: true });
  });

  it('the hold park and the give-up — a parked row is ⛔ given up and its re-claim is credited the parked time; an un-parked stale one is given up', async () => {
    const pa1 = await admin(c, B);
    await admin(c, B);
    const banId = await seedImposedBan(O, [B]);
    await enterAppScope(c, B);
    await recordFraudBanPariwarAdminEmails(c, { banId, pariwarId: B });
    const now = await dbNow(c);
    await c.query('RESET ROLE');
    const rows = await rowsOf(c, banId);
    const a = rows.find((r) => r.recipient_user_id === pa1)!;
    const b = rows.find((r) => r.recipient_user_id !== pa1)!;
    await enterAppScope(c, B);
    for (const r of [a, b]) expect((await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: r.notice_id, jobId: 'job-1', now })).kind).toBe('begun');
    await c.query('RESET ROLE');
    // Both claims are 4 days old (aging and lease) — backdated as the owner with triggers off (the guard refuses a backward
    // `aging_since` for EVERY role).
    const old = new Date(now.getTime() - 4 * 24 * 3600_000);
    await c.query("SET LOCAL session_replication_role = 'replica'");
    await c.query(`UPDATE fraud_ban_pariwar_admin_emails SET claimed_at = $2, aging_since = $2 WHERE ban_id = $1`, [banId, old]);
    await c.query("SET LOCAL session_replication_role = 'origin'");
    // A HELD run parks both stale rows; a parked row is ⛔ given up.
    expect(await parkHeldFraudBanPariwarAdminEmails(c, { now, allow: [B] })).toBe(2);
    expect(await expireExhaustedFraudBanPariwarAdminEmails(c, { cutoff: fraudBanPariwarAdminEmailReclaimCutoff(now), now, allow: [B] })).toEqual([]);
    // The re-claim of a parked row is credited the parked time (aging moves forward only), attempt 2.
    await enterAppScope(c, B);
    const reclaimed = await beginFraudBanPariwarAdminEmail(c, { pariwarId: B, noticeId: a.notice_id, jobId: 'job-3', now });
    expect(reclaimed).toMatchObject({ kind: 'begun', attemptCount: 2 });
    // `b` stays parked; un-park it the way a crashed holder would look (claimed long ago, ⛔ parked) and give it up.
    await c.query('RESET ROLE');
    await c.query(`UPDATE fraud_ban_pariwar_admin_emails SET claimed_by_job = 'job-1', parked_at = NULL WHERE notice_id = $1`, [b.notice_id]);
    const gaveUp = await expireExhaustedFraudBanPariwarAdminEmails(c, { cutoff: fraudBanPariwarAdminEmailReclaimCutoff(now), now, allow: [B] });
    expect(gaveUp).toEqual([{ noticeId: b.notice_id, pariwarId: B }]);
    const final = await rowsOf(c, banId);
    expect(final.find((r) => r.notice_id === b.notice_id)).toMatchObject({ outcome: 'error', detail: 'exhausted:attempting_three_days', may_have_sent: true });
    expect(final.find((r) => r.notice_id === a.notice_id)).toMatchObject({ outcome: 'attempting', claimed_by_job: 'job-3' });
  });
});
