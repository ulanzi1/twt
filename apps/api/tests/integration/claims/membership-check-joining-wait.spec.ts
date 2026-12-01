// Story 6.39b (Task 3.4; AC4; DL2, DL5, DL7) — the membership check computes and stores the JOINING WAIT, over HTTP.
//
// Real routes, real sessions, real Postgres. The world is `_fee-bank-date-world.ts` (a payer; the death on 1 May 2026), with
// `paidAt` / `lockInDays` set per leg (TR2) — every leg states the length it asserts (TR4: ⛔ the dev seed's 30, ⛔ 15 assumed).
//   (i)   a payer, the death on the LAST day of the wait ⇒ `within_wait`, `wait_blocks_approval: true`;
//   (ii)  the next day ⇒ `wait_completed`;
//   (iii) a Submit-joiner — in `membership-check-submitted.spec.ts` (its Submit world);
//   (iv)  a payer with a CONSIDERED bank date earlier than the recorded one ⇒ the wait counted from the BANK day — the recorded
//         day says within (it is after the death), the bank day says completed; and a bank day that leaves the death within
//         the wait holds the claim on the WAIT alone (G10 — the finance officer may still correct it);
//   (v)   ⛔ `member.lock_in_entered` ⇒ GET 200 `joining_wait_found: false` + null wait fields; POST 409
//         `membership_check.joining_wait_unreadable`, ⛔ row, audited `_rejected`;
//   (vi)  the IST boundary — a joining instant at 18:30:00Z counts as the NEXT Indian day (and 18:29:59Z as the same day);
//   (vii) a death ON the joining day ⇒ `fee_blocks_approval: true`, `within_wait`, `wait_blocks_approval: false` (N5).

import { Writable } from 'node:stream';

import { FEE_BANK_DATE_STEP_UP_CONTEXT } from '@twt/contracts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { DEATH, errCode, feeBankDateWorld, j, type FeeBankDateWorld, type Json, type Staff, type World } from './_fee-bank-date-world.js';

describe.skipIf(!hasDatabase)('Story 6.39b — the membership check computes the joining wait — E2E', { timeout: 30000 }, () => {
  let td: TestDeps;
  let deps: AppDeps;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let fakeWebauthn: FakeWebAuthnProvider;
  let W: FeeBankDateWorld;
  const createdUserIds: string[] = [];
  // AC11 (footgun #73 (b)) — test servers run `logger: false` unless given a stream: capture EVERY log line of this server.
  const logLines: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = await buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    const logStream = new Writable({
      write(chunk: Buffer, _enc, done) {
        logLines.push(chunk.toString('utf-8'));
        done();
      },
    });
    app = await buildServer(deps, { logStream });
    await app.ready();
    W = feeBankDateWorld({ td, deps, app, fakeWebauthn, createdUserIds });
  });

  afterAll(async () => {
    await app.close();
    const c = await td.pool.connect();
    try {
      if (createdUserIds.length > 0) {
        await c.query(`DELETE FROM admin_sessions WHERE sess ->> 'userId' = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM role_grants WHERE user_id = ANY($1)`, [createdUserIds]);
        await c.query(`DELETE FROM users WHERE id = ANY($1)`, [createdUserIds]);
      }
    } finally {
      c.release();
    }
    await td.pool.end();
  });

  const checkUrl = (w: World) => `/api/v1/p/${w.pariwarId}/admin/claims/${w.claimCaseId}/membership-check`;
  const preview = async (a: Staff, w: World) => {
    const res = await a.client.inject({ method: 'GET', url: checkUrl(w) });
    expect(res.statusCode, res.body).toBe(200);
    return j(res);
  };
  async function recheck(a: Staff, w: World, over: Json = {}) {
    const p = await preview(a, w);
    return a.client.inject({
      method: 'POST',
      url: checkUrl(w),
      payload: {
        expected_live_review_id: p.expected_live_review_id,
        expected_live_check_id: (p.live_check as Json | null)?.check_id ?? null,
        expected_fee_bank_date_id: (p.fee_bank_date as Json | null)?.record_id ?? null,
        identity_outcome: p.identity_required ? 'confirmed' : 'not_required',
        ...over,
      },
    });
  }
  /** The family's certificate notice — `identity_check_waiting` (`-474` item 5, amended by `-535` item 7). */
  const family = async (w: World) =>
    j(
      await app.inject({
        method: 'GET',
        url: `/api/v1/member/claims/${w.claimCaseId}/death-certificate`,
        headers: { authorization: `Bearer ${signAccessToken(app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 15 * 60 * 1000)}` },
      }),
    );
  async function bankDate(a: Staff, w: World, date: string) {
    await W.stepUp(a, FEE_BANK_DATE_STEP_UP_CONTEXT);
    const res = await a.client.inject({ method: 'POST', url: W.postUrl(w), payload: await W.body(w, { bank_credit_date: date }) });
    expect(res.statusCode, res.body).toBe(201);
    return j(res).record_id as string;
  }
  const liveCheck = async (w: World) =>
    (
      await td.pool.query<{ fee_outcome: string; fee_date_source: string; joining_wait_outcome: string | null; joining_wait_days: number | null; lock_in_entered_event_id: string | null }>(
        `SELECT fee_outcome, fee_date_source, joining_wait_outcome, joining_wait_days, lock_in_entered_event_id
           FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL`,
        [w.claimCaseId],
      )
    ).rows[0];
  const checkCount = async (w: World) =>
    (await td.pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM claim_membership_checks WHERE claim_case_id = $1`, [w.claimCaseId])).rows[0]!.n;
  const lockInEventId = async (w: World) =>
    (await td.pool.query<{ event_id: string }>(`SELECT event_id FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`, [w.memberId])).rows[0]!.event_id;
  const waitFields = (p: Json) => ({
    fee_outcome: p.fee_outcome,
    fee_blocks_approval: p.fee_blocks_approval,
    joining_wait_found: p.joining_wait_found,
    joining_wait_days: p.joining_wait_days,
    joining_wait_last_day: p.joining_wait_last_day,
    joining_wait_outcome: p.joining_wait_outcome,
    wait_blocks_approval: p.wait_blocks_approval,
  });

  it("⭐ (i) a payer, the death ON the wait's last day (paid 17 April, 15 days ⇒ last day 1 May) ⇒ `within_wait`, the WAIT blocks; the POST stores it", async () => {
    const w = await W.world({ fee: 'before_death', paidAt: '2026-04-17T06:00:00.000Z', lockInDays: 15 });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    expect(waitFields(await preview(da, w))).toEqual({
      fee_outcome: 'before_death',
      fee_blocks_approval: false,
      joining_wait_found: true,
      joining_wait_days: 15,
      joining_wait_last_day: DEATH,
      joining_wait_outcome: 'within_wait',
      wait_blocks_approval: true,
    });
    const res = await recheck(da, w);
    expect(res.statusCode, res.body).toBe(201);
    expect(j(res).joining_wait_outcome).toBe('within_wait');
    expect(await liveCheck(w)).toEqual({
      fee_outcome: 'before_death',
      fee_date_source: 'recorded',
      joining_wait_outcome: 'within_wait',
      joining_wait_days: 15,
      lock_in_entered_event_id: await lockInEventId(w),
    });
    expect((await preview(da, w)).live_check).toMatchObject({ joining_wait_outcome: 'within_wait' });
  });

  it('⭐ (ii) the next day (paid 16 April ⇒ last day 30 April) ⇒ `wait_completed` — the death is covered', async () => {
    const w = await W.world({ fee: 'before_death', paidAt: '2026-04-16T06:00:00.000Z', lockInDays: 15 });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    expect(waitFields(await preview(da, w))).toEqual({
      fee_outcome: 'before_death',
      fee_blocks_approval: false,
      joining_wait_found: true,
      joining_wait_days: 15,
      joining_wait_last_day: '2026-04-30',
      joining_wait_outcome: 'wait_completed',
      wait_blocks_approval: false,
    });
    expect((await recheck(da, w)).statusCode).toBe(201);
    expect(await liveCheck(w)).toMatchObject({ joining_wait_outcome: 'wait_completed', joining_wait_days: 15 });
  });

  it('the length is the MEMBER\'S own (30 here): paid 1 April, 30 days ⇒ last day 30 April ⇒ `wait_completed`; 31 days ⇒ `within_wait`', async () => {
    for (const [days, outcome, last] of [[30, 'wait_completed', '2026-04-30'], [31, 'within_wait', DEATH]] as const) {
      const w = await W.world({ fee: 'before_death', paidAt: '2026-04-01T06:00:00.000Z', lockInDays: days });
      const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
      expect(waitFields(await preview(da, w)), String(days)).toMatchObject({ joining_wait_days: days, joining_wait_last_day: last, joining_wait_outcome: outcome });
    }
  });

  it('⭐⭐ (iv) the wait counts from the CONSIDERED bank day: recorded 10 May (after the death — within, and the fee blocks); bank 25 April ⇒ the fee passes but the death is within the wait (held by the WAIT alone); corrected to 10 April ⇒ covered', async () => {
    const w = await W.world({ fee: 'after_death', lockInDays: 15 });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    expect(waitFields(await preview(da, w))).toMatchObject({
      fee_outcome: 'after_death',
      fee_blocks_approval: true,
      joining_wait_last_day: '2026-05-24', // the RECORDED day + 14
      joining_wait_outcome: 'within_wait',
      wait_blocks_approval: false, // N5 — the fee answers first
    });
    expect((await recheck(da, w)).statusCode).toBe(201);
    const fo = await W.staff(w, ['finance_officer'], 'Meera (Finance Officer)');

    await bankDate(fo, w, '2026-04-25');
    expect(waitFields(await preview(da, w))).toEqual({
      fee_outcome: 'before_death',
      fee_blocks_approval: false,
      joining_wait_found: true,
      joining_wait_days: 15,
      joining_wait_last_day: '2026-05-09', // the BANK day + 14
      joining_wait_outcome: 'within_wait',
      wait_blocks_approval: true,
    });
    expect((await recheck(da, w)).statusCode).toBe(201);
    expect(await liveCheck(w)).toMatchObject({ fee_outcome: 'before_death', fee_date_source: 'bank', joining_wait_outcome: 'within_wait' });

    // G10 — the claim held only by the wait is still the finance officer's to correct; after a re-check the day moves the wait.
    await bankDate(fo, w, '2026-04-10');
    expect(waitFields(await preview(da, w))).toMatchObject({ joining_wait_last_day: '2026-04-24', joining_wait_outcome: 'wait_completed', wait_blocks_approval: false });
    expect((await recheck(da, w)).statusCode).toBe(201);
    expect(await liveCheck(w)).toMatchObject({ fee_date_source: 'bank', joining_wait_outcome: 'wait_completed' });
  });

  it('⭐ (v) ⛔ `member.lock_in_entered` ⇒ the GET answers 200 with `joining_wait_found: false` and null wait fields; the POST is 409 `joining_wait_unreadable`, ⛔ row, audited `_rejected`', async () => {
    const w = await W.world({ fee: 'before_death', paidAt: '2026-04-01T06:00:00.000Z', lockInDays: null });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    const p = await preview(da, w);
    expect(waitFields(p)).toEqual({
      fee_outcome: 'before_death',
      fee_blocks_approval: false,
      joining_wait_found: false,
      joining_wait_days: null,
      joining_wait_last_day: null,
      joining_wait_outcome: null,
      wait_blocks_approval: null,
    });
    // ⛔ A 409 on the GET (V-D4) — the read line names the missing wait by its nulls.
    expect(W.auditsFor('admin_claim.membership_check_read', w.claimCaseId).at(-1)!.context).toMatchObject({
      joining_wait_outcome: null,
      joining_wait_days: null,
      lock_in_entered_event_id: null,
    });
    const res = await recheck(da, w);
    expect(res.statusCode, res.body).toBe(409);
    expect(errCode(j(res))).toBe('membership_check.joining_wait_unreadable');
    expect(((j(res).error as Json).message as string)).toBe("The member's joining wait could not be read. Please tell the Super Admin.");
    expect(await checkCount(w)).toBe(0);
    expect(W.auditsFor('admin_claim.membership_check_rejected', w.claimCaseId).at(-1)!.context).toMatchObject({ reason: 'joining_wait_unreadable', on: 'write' });
    expect(W.auditsFor('admin_claim.membership_checked', w.claimCaseId)).toEqual([]);
  });

  it('⭐ (vi) the IST boundary: a joining instant at 18:30:00Z is the NEXT Indian day (17 April ⇒ within); 18:29:59Z the same day (16 April ⇒ covered)', async () => {
    const legs = [
      ['2026-04-16T18:30:00.000Z', '2026-05-01', 'within_wait'],
      ['2026-04-16T18:29:59.000Z', '2026-04-30', 'wait_completed'],
    ] as const;
    for (const [paidAt, last, outcome] of legs) {
      const w = await W.world({ fee: 'before_death', paidAt, lockInDays: 15 });
      const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
      expect(waitFields(await preview(da, w)), paidAt).toMatchObject({ joining_wait_last_day: last, joining_wait_outcome: outcome });
    }
  });

  it('⭐ (vii) a death ON the joining day ⇒ `fee_blocks_approval: true`, `within_wait`, `wait_blocks_approval: false` — the FEE answers (N5); the POST stores both', async () => {
    const w = await W.world({ fee: 'same_day', lockInDays: 15 });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    expect(waitFields(await preview(da, w))).toEqual({
      fee_outcome: 'same_day',
      fee_blocks_approval: true,
      joining_wait_found: true,
      joining_wait_days: 15,
      joining_wait_last_day: '2026-05-15',
      joining_wait_outcome: 'within_wait',
      wait_blocks_approval: false,
    });
    expect((await recheck(da, w)).statusCode).toBe(201);
    expect(await liveCheck(w)).toMatchObject({ fee_outcome: 'same_day', joining_wait_outcome: 'within_wait' });
    expect((await preview(da, w)).gate).toEqual({ passed: false, reason: 'fee_after_death' });
  });

  it('⛔ the request carries ⛔ wait field: a body naming the outcome, the length or the last day is a 400 from the contract', async () => {
    const w = await W.world({ fee: 'before_death', paidAt: '2026-04-17T06:00:00.000Z', lockInDays: 15 });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    const p = await preview(da, w);
    for (const extra of [{ joining_wait_outcome: 'wait_completed' }, { joining_wait_days: 1 }, { joining_wait_last_day: '2020-01-01' }]) {
      const res = await da.client.inject({
        method: 'POST',
        url: checkUrl(w),
        payload: { expected_live_review_id: p.expected_live_review_id, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'not_required', ...extra },
      });
      expect(res.statusCode, JSON.stringify(extra)).toBe(400);
    }
    expect(await checkCount(w)).toBe(0);
  });

  // ── ⭐ AC6 / TL5 — the family's identity-wait line is ⛔ shown while the WAIT holds the claim (`-535` item 7 amends `-474` item 5)
  it('⭐ AC6 — `identity_check_waiting` is FALSE under `within_joining_wait` (the identity unconfirmed too) and under `wait_not_checked`; TRUE once the wait is over (the control)', async () => {
    const notConfirmed = { identity_outcome: 'not_confirmed', identity_reason: 'name_differs', note: 'The name differs.' };
    // Within the wait (paid 17 April, 15 days): the gate answers the WAIT, so the family does ⛔ hear "We need to confirm…".
    const w = await W.world({ kyc: 'typed_in', fee: 'before_death', paidAt: '2026-04-17T06:00:00.000Z', lockInDays: 15 });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    expect((await recheck(da, w, notConfirmed)).statusCode).toBe(201);
    expect((await preview(da, w)).gate).toEqual({ passed: false, reason: 'within_joining_wait' });
    expect(await family(w)).toMatchObject({ identity_check_waiting: false });

    // A check recorded before 6.39b (its wait columns NULL — a raw copy of the live one): `wait_not_checked` ⇒ ⛔ the line either.
    await td.pool.query(
      `WITH old AS (
         UPDATE claim_membership_checks SET superseded_at = now(), superseded_reason = 're_checked'
          WHERE claim_case_id = $1 AND superseded_at IS NULL RETURNING *)
       INSERT INTO claim_membership_checks (claim_case_id, pariwar_id, deceased_member_id, death_certificate_review_id, fee_receipt_id,
         fee_outcome, fee_date_source, fee_bank_date_id, identity_required, identity_outcome, identity_reason, note_ciphertext,
         decided_by_actor_id, decided_by_display)
       SELECT claim_case_id, pariwar_id, deceased_member_id, death_certificate_review_id, fee_receipt_id,
              fee_outcome, fee_date_source, fee_bank_date_id, identity_required, identity_outcome, identity_reason, note_ciphertext,
              decided_by_actor_id, decided_by_display FROM old`,
      [w.claimCaseId],
    );
    expect((await preview(da, w)).gate).toEqual({ passed: false, reason: 'wait_not_checked' });
    expect(await family(w)).toMatchObject({ identity_check_waiting: false });

    // The control: the wait over (paid 1 April), the identity unconfirmed ⇒ the gate answers the identity and the line SHOWS.
    const over = await W.world({ kyc: 'typed_in', fee: 'before_death', paidAt: '2026-04-01T06:00:00.000Z', lockInDays: 15 });
    const da2 = await W.staff(over, ['district_admin'], 'Anita (District Admin)');
    expect((await recheck(da2, over, notConfirmed)).statusCode).toBe(201);
    expect((await preview(da2, over)).gate).toEqual({ passed: false, reason: 'identity_not_confirmed' });
    expect(await family(over)).toMatchObject({ identity_check_waiting: true });
  });

  // ── ⭐ AC11 (N8) — ⛔ date in an event payload, a captured log line or an audit context ──────────────────────────────
  it('⭐ AC11 — the planted date of death (1 May), joining day (10 April) and the wait\'s last day (24 April) reach ⛔ event, ⛔ log line, ⛔ audit — read, refusal and record', async () => {
    const JOINING_DAY = '2026-04-10';
    const LAST_DAY = '2026-04-24';
    const w = await W.world({ fee: 'before_death', paidAt: `${JOINING_DAY}T06:00:00.000Z`, lockInDays: 15 });
    const da = await W.staff(w, ['district_admin'], 'Anita (District Admin)');
    const before = logLines.length;
    // The read, a refusal (a stale review token), the record.
    const p = await preview(da, w);
    const refused = await da.client.inject({
      method: 'POST',
      url: checkUrl(w),
      payload: { expected_live_review_id: '00000000-0000-4000-8000-000000000000', expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'not_required' },
    });
    expect(refused.statusCode).toBe(409);
    expect((await recheck(da, w)).statusCode).toBe(201);

    // ⚠ The POSITIVE controls: the planted values ARE reachable by this test (the staff-only preview shows them), and the
    // captured stream DID record this test's requests (the claim id is in it) — so an empty search below means something.
    expect(p).toMatchObject({ date_of_death: DEATH, joining_wait_last_day: LAST_DAY, fee_paid_on: JOINING_DAY });
    const logs = logLines.slice(before).join('\n');
    expect(logs.length).toBeGreaterThan(0);
    expect(logs).toContain(w.claimCaseId);

    const events = await td.pool.query<{ payload: unknown }>(`SELECT payload FROM events_log WHERE stream_id = ANY($1::uuid[])`, [[w.claimCaseId, w.memberId]]);
    const audits = [
      ...W.auditsFor('admin_claim.membership_check_read', w.claimCaseId),
      ...W.auditsFor('admin_claim.membership_check_rejected', w.claimCaseId),
      ...W.auditsFor('admin_claim.membership_checked', w.claimCaseId),
    ];
    expect(audits.map((a) => a.type).sort()).toEqual(['admin_claim.membership_check_read', 'admin_claim.membership_check_read', 'admin_claim.membership_check_rejected', 'admin_claim.membership_checked']);
    // The success line DOES carry the wait (codes, the length, the lock-in id) — the control that the search is over real lines.
    expect(audits.find((a) => a.type === 'admin_claim.membership_checked')!.context).toMatchObject({ joining_wait_outcome: 'wait_completed', joining_wait_days: 15 });
    for (const [where, text] of [['events', JSON.stringify(events.rows)], ['logs', logs], ['audits', JSON.stringify(audits)]] as const) {
      for (const planted of [DEATH, JOINING_DAY, LAST_DAY]) expect(text, `${where} carry ${planted}`).not.toContain(planted);
    }
  });
});
