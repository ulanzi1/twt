// Story 3.17 (DL8, DL10; AC 7, AC 9; Task 5.4) — the claim's fee half for a member who JOINED WITHOUT PAYING. E2E.
//
// A member whose joining event is `member.joining_submitted` (pressed Submit at a chosen instant), a claim for their death
// in `verifier_review` with an ACCEPTED certificate dated `DEATH` (2026-05-01):
//   · Submit's IST day before / on / after the death ⇒ `before_death` / `same_day` / `after_death` — the preview says
//     `fee_date_source: 'submitted'` + `submitted_on`; recording stores `fee_receipt_id` NULL, `'submitted'`, the event id;
//     ⚠ the IST day, ⛔ the UTC one (TR10): 2026-04-30T20:00Z is 1 May in India;
//   · a payment AFTER Submit — before or after the death — changes none of it (`-522` F4 A);
//   · the fee made REQUIRED in the Pariwar before the check changes none of it (`-525` P2 A — the claim root reads the
//     recorded event, ⛔ the switch);
//   · AC 9 — such a check never enters the finance officer's list, and the bank-date writer refuses it `no_fee_receipt`;
//     ⭐ R30 (code review 2026-11-28): beside a PAYER's blocking check in the SAME Pariwar, listed for the SAME finance officer —
//     so "not listed" cannot be an empty list for scope reasons;
//   · R33 — the `admin_claim.membership_checked` write line names the joining event (an id), as the read line does.

import { randomUUID } from 'node:crypto';

import { FEE_BANK_DATE_STEP_UP_CONTEXT } from '@twt/contracts';
import { claim, ids, member as memberDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import { buildServer } from '../../../src/server.js';
import { requireJoiningFee } from '../_joining-fee-flag.js';
import { FIXTURE_JOINING_WAIT_DAYS, appendLockInEntered } from '../_joining-wait-fixture.js';
import { ensureAcceptedDeathCertificate } from '../_nominee-name-check-fixture.js';
import { buildTestDeps, hasDatabase, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';
import { DEATH, JOINED_AT, errCode, feeBankDateWorld, j, type FeeBankDateWorld, type Json, type Staff } from './_fee-bank-date-world.js';

/** Submit instants (UTC; IST = UTC+05:30). */
// ⭐ Story 6.39b (TR2) — `before_death` RE-DATED from 20 April to 1 April: with the world's 15-day joining wait (covered from
// 16 April) the 1 May death is AFTER the wait, so the leg keeps its meaning (Submit at least the wait's length before the
// death). Its within-wait twin is the AC4 (iii) leg below.
const SUBMIT = {
  before_death: '2026-04-01T06:00:00.000Z',
  same_day_ist: '2026-04-30T20:00:00.000Z', // 30 April in UTC — 1 May 01:30 in India: the SAME day as the death
  after_death: '2026-05-10T06:00:00.000Z',
} as const;

describe.skipIf(!hasDatabase)('Story 3.17 — the membership check judges a Submit-joiner by the day of Submit — E2E', { timeout: 30000 }, () => {
  let td: TestDeps;
  let deps: AppDeps;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let fakeWebauthn: FakeWebAuthnProvider;
  let W: FeeBankDateWorld;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = await buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    app = await buildServer(deps);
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

  /**
   * The `_fee-bank-date-world.ts` world, with the joining PAYMENT replaced by `member.joining_submitted` at `submitAt` —
   * RAW-inserted at the stream's next version with an explicit `occurred_at` (the projector stamps the DB clock, and the
   * stream is append-only, so a Submit "before / on / after a death" cannot be seeded through it — the joining-receipt
   * spec's G3 posture). The `members.state` cache stays `pending-fee`: ⛔ read by the check (the stream is). ⛔ Receipt
   * unless `paidAt` is given — a voluntary payment AFTER Submit (no event).
   */
  async function submittedWorld(submitAt: string, opts: { paidAt?: string; lockInDays?: number | null } = {}) {
    const pariwarId = randomUUID();
    const district = `D-${randomUUID().slice(0, 8)}`;
    const memberId = randomUUID();
    const claimCaseId = randomUUID();
    await W.inScope(pariwarId, async (s) => {
      const mid = ids.memberId(memberId);
      const pid = ids.pariwarId(pariwarId);
      const memberEvent = (eventType: string, payload: Json) =>
        memberDomain.projectMemberState(s.client, { memberId: mid, pariwarId: pid, eventType: eventType as never, payload: payload as never, actorId: memberId });
      await memberEvent('member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' });
      await memberEvent('member.kyc_completed', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_completed', actor: 'member' });
      await s.client.query(
        `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
         VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false)`,
        [memberId, pariwarId],
      );
      await s.client.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id, occurred_at)
         VALUES ($1, 'member.joining_submitted', $2::jsonb, 3, $1, $3, $4)`,
        [memberId, JSON.stringify({ from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }), pariwarId, submitAt],
      );
      // ⭐ Story 6.39b (TR1) — the member's joining wait, right after the joining event (`enterLockIn`'s order). Through the
      // projector: the stream replays to `lock-in`, so the `members.state` cache now says `lock-in` (⛔ read by the check).
      if (opts.lockInDays !== null) await appendLockInEntered(s.client, pariwarId, memberId, opts.lockInDays ?? FIXTURE_JOINING_WAIT_DAYS);
      if (opts.paidAt !== undefined) {
        await s.client.query(
          `INSERT INTO vyawastha_shulk_receipts (receipt_id, member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
           VALUES ($1, $2, $3, $4, $5, 110, 'upi', $6, '2099-01-01T00:00:00Z')`,
          [randomUUID(), memberId, pariwarId, `TR-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, opts.paidAt],
        );
      }
      await s.client.query(
        `INSERT INTO member_postings (member_id, pariwar_id, district, is_retirement, created_at) VALUES ($1, $2, $3, false, now())`,
        [memberId, pariwarId, district],
      );
      const emit = (from: string | null, to: string, eventType: string, extra: Json = {}) =>
        claim.projectClaimState(s.client, {
          claimCaseId: ids.claimId(claimCaseId),
          pariwarId: pid,
          deceasedMemberId: mid,
          intakeChannels: ['helpline'],
          claimantActorId: null,
          eventType: eventType as never,
          payload: { from_state: from, to_state: to, trigger: 'seed', actor: 'system', ...extra } as never,
          actorId: null,
        });
      await emit(null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: memberId, intake_channel: 'helpline', claimant_actor_id: null });
      await emit('intake_pending', 'intake_converged', 'claim.intake_converged');
      await emit('intake_converged', 'documents_pending', 'claim.documents_received');
      await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', {
        selected_member_ids: [randomUUID()],
        metric_id: 'district_cohort_v1',
        metric_version: 1,
      });
      await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      await ensureAcceptedDeathCertificate(deps, s, pariwarId, claimCaseId, { date: DEATH });
    });
    const { rows } = await td.pool.query<{ event_id: string }>(
      `SELECT event_id FROM events_log WHERE stream_id = $1 AND event_type = 'member.joining_submitted'`,
      [memberId],
    );
    await td.pool.query(`UPDATE members SET created_at = $2 WHERE member_id = $1`, [memberId, JOINED_AT]);
    return { pariwarId, district, memberId, claimCaseId, joiningEventId: rows[0]!.event_id };
  }
  type SWorld = Awaited<ReturnType<typeof submittedWorld>>;

  const checkUrl = (w: SWorld) => `/api/v1/p/${w.pariwarId}/admin/claims/${w.claimCaseId}/membership-check`;
  async function preview(a: Staff, w: SWorld): Promise<Json> {
    const res = await a.client.inject({ method: 'GET', url: checkUrl(w) });
    expect(res.statusCode, res.body).toBe(200);
    return j(res);
  }
  async function record(a: Staff, w: SWorld) {
    const p = await preview(a, w);
    return a.client.inject({
      method: 'POST',
      url: checkUrl(w),
      payload: {
        expected_live_review_id: p['expected_live_review_id'],
        expected_live_check_id: (p['live_check'] as Json | null)?.['check_id'] ?? null,
        expected_fee_bank_date_id: null,
        identity_outcome: p['identity_required'] ? 'confirmed' : 'not_required',
      },
    });
  }
  const liveRow = async (w: SWorld) =>
    (
      await td.pool.query<{ fee_receipt_id: string | null; fee_date_source: string; joining_submitted_event_id: string | null; fee_outcome: string; fee_bank_date_id: string | null }>(
        `SELECT fee_receipt_id, fee_date_source, joining_submitted_event_id, fee_outcome, fee_bank_date_id FROM claim_membership_checks
          WHERE claim_case_id = $1 AND superseded_at IS NULL`,
        [w.claimCaseId],
      )
    ).rows[0];

  for (const [label, submitAt, outcome, blocks, submittedOn] of [
    ['before the death', SUBMIT.before_death, 'before_death', false, '2026-04-01'],
    ['on the day of death (the IST day — TR10)', SUBMIT.same_day_ist, 'same_day', true, '2026-05-01'],
    ['after the death', SUBMIT.after_death, 'after_death', true, '2026-05-10'],
  ] as const) {
    it(`AC 7: Submit ${label} ⇒ ${outcome}; recording stores ⛔ receipt, 'submitted' and the joining event`, async () => {
      const w = await submittedWorld(submitAt);
      const da = await W.staff(w, ['district_admin']);
      const p = await preview(da, w);
      expect(p['fee_date_source']).toBe('submitted');
      expect(p['submitted_on']).toBe(submittedOn);
      expect(p['fee_paid_on']).toBeNull();
      expect(p['fee_receipt_found']).toBe(false);
      expect(p['fee_bank_date']).toBeNull();
      expect(p['fee_outcome']).toBe(outcome);
      expect(p['fee_blocks_approval']).toBe(blocks);

      const res = await record(da, w);
      expect(res.statusCode, res.body).toBe(201);
      expect(j(res)['fee_outcome']).toBe(outcome);
      expect(await liveRow(w)).toEqual({
        fee_receipt_id: null,
        fee_date_source: 'submitted',
        joining_submitted_event_id: w.joiningEventId,
        fee_outcome: outcome,
        fee_bank_date_id: null,
      });
      // The gate reads the STORED outcome by the unchanged rule: a blocking one stops the drive.
      const after = await preview(da, w);
      expect((after['gate'] as Json)['passed']).toBe(!blocks);
      if (blocks) expect((after['gate'] as Json)['reason']).toBe('fee_after_death');
    });
  }

  // ⭐ Story 6.39b — AC4 (iii): a Submit-joiner's wait counts from the IST day of Submit (`-515` Q1 B, `-527` Q2 A's example).
  for (const [label, submitAt, last, outcome] of [
    ["the death on the wait's last day (Submit 17 April, 15 days ⇒ last day 1 May)", '2026-04-17T06:00:00.000Z', '2026-05-01', 'within_wait'],
    ['the death the day after it (Submit 16 April ⇒ last day 30 April)', '2026-04-16T06:00:00.000Z', '2026-04-30', 'wait_completed'],
    // The IST day of Submit, ⛔ its UTC day: 16 April 18:30Z is 17 April in India.
    ['Submit at 16 April 18:30Z — 17 April in India ⇒ last day 1 May', '2026-04-16T18:30:00.000Z', '2026-05-01', 'within_wait'],
  ] as const) {
    it(`⭐ Story 6.39b AC4 (iii): a Submit-joiner, ${label} ⇒ ${outcome}; the POST stores it`, async () => {
      const w = await submittedWorld(submitAt, { lockInDays: 15 });
      const da = await W.staff(w, ['district_admin']);
      const p = await preview(da, w);
      expect(p).toMatchObject({
        fee_date_source: 'submitted',
        fee_outcome: 'before_death',
        fee_blocks_approval: false,
        joining_wait_found: true,
        joining_wait_days: 15,
        joining_wait_last_day: last,
        joining_wait_outcome: outcome,
        wait_blocks_approval: outcome === 'within_wait',
      });
      const res = await record(da, w);
      expect(res.statusCode, res.body).toBe(201);
      expect(j(res)['joining_wait_outcome']).toBe(outcome);
      const row = (
        await td.pool.query<{ joining_wait_outcome: string; joining_wait_days: number }>(
          `SELECT joining_wait_outcome, joining_wait_days FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL`,
          [w.claimCaseId],
        )
      ).rows[0];
      expect(row).toEqual({ joining_wait_outcome: outcome, joining_wait_days: 15 });
    });
  }

  it('AC 7 (F4 A): a payment AFTER Submit — after the death, or before it — changes nothing: judged by Submit', async () => {
    // Submit after the death, then paid even later: still after_death (the payment is a gift).
    const late = await submittedWorld(SUBMIT.after_death, { paidAt: '2026-05-12T06:00:00.000Z' });
    // Submit before the death, paid after the death: still before_death.
    const early = await submittedWorld(SUBMIT.before_death, { paidAt: '2026-05-12T06:00:00.000Z' });
    for (const [w, outcome] of [[late, 'after_death'], [early, 'before_death']] as const) {
      const da = await W.staff(w, ['district_admin']);
      const p = await preview(da, w);
      expect(p['fee_date_source']).toBe('submitted');
      expect(p['fee_outcome']).toBe(outcome);
      expect((await record(da, w)).statusCode).toBe(201);
      expect((await liveRow(w))?.fee_receipt_id).toBeNull();
    }
  });

  it('AC 7 (`-525` P2 A): the fee made REQUIRED in the Pariwar before the check changes nothing', async () => {
    const w = await submittedWorld(SUBMIT.before_death);
    await requireJoiningFee(td.pool, w.pariwarId);
    const da = await W.staff(w, ['district_admin']);
    const p = await preview(da, w);
    expect(p['fee_date_source']).toBe('submitted');
    expect(p['fee_outcome']).toBe('before_death');
    expect((await record(da, w)).statusCode).toBe(201);
  });

  it('R33: the `admin_claim.membership_checked` write line names the joining event of a Submit-joiner (an id, ⛔ the day of Submit) — as the read line does', async () => {
    const w = await submittedWorld(SUBMIT.before_death);
    const da = await W.staff(w, ['district_admin']);
    expect((await record(da, w)).statusCode).toBe(201);
    const line = W.auditsFor('admin_claim.membership_checked', w.claimCaseId).at(-1)!;
    expect((line.context as Json)['joining_submitted_event_id']).toBe(w.joiningEventId);
    expect((line.context as Json)['fee_receipt_id']).toBeNull();
    expect((line.context as Json)['fee_date_source']).toBe('submitted');
    expect(JSON.stringify(line)).not.toContain('2026-04-01'); // ⛔ the day of Submit
    expect(JSON.stringify(line)).not.toContain('2026-04-15'); // ⛔ the wait's last day (Story 6.39b, N8)
    const read = W.auditsFor('admin_claim.membership_check_read', w.claimCaseId).at(-1)!;
    expect((read.context as Json)['joining_submitted_event_id']).toBe(w.joiningEventId);
  });

  it('AC 9: a `submitted` check never enters the finance officer’s list, and the bank-date writer refuses it `no_fee_receipt`', async () => {
    const w = await submittedWorld(SUBMIT.after_death);
    const da = await W.staff(w, ['district_admin']);
    expect((await record(da, w)).statusCode).toBe(201); // a BLOCKING check — 6.39a's list would show a payer's
    const fo = await W.staff(w, ['finance_officer']);
    const list = await fo.client.inject({ method: 'GET', url: W.listUrl(w.pariwarId) });
    expect(list.statusCode, list.body).toBe(200);
    expect(JSON.stringify(j(list))).not.toContain(w.claimCaseId);

    // ⭐ R30 — the positive control, in the SAME world: a PAYER's blocking check in the SAME Pariwar IS on the SAME finance officer's
    // list while the submitted check is not. An empty list for some other reason (scope, window, a broken read) cannot pass this —
    // and it pins the INNER join on the check's receipt (`fee-bank-date-read.ts`, DL10), which is otherwise guarded by a comment.
    const payer = await W.world({ pariwarId: w.pariwarId }); // a member who PAID (the fee after the death) — the 6.39a world
    await W.seedCheck(payer); // a live, blocking (`after_death`) check naming that payment
    const both = await fo.client.inject({ method: 'GET', url: W.listUrl(w.pariwarId) });
    expect(both.statusCode, both.body).toBe(200);
    const listed = [...((j(both) as { held: Json[]; recorded: Json[] }).held), ...((j(both) as { held: Json[]; recorded: Json[] }).recorded)].map(
      (r) => r['claim_case_id'],
    );
    expect(listed, 'the payer’s blocking check is on the list').toContain(payer.claimCaseId);
    expect(listed, 'the submitted check is not').not.toContain(w.claimCaseId);

    await W.stepUp(fo, FEE_BANK_DATE_STEP_UP_CONTEXT);
    const live = await td.pool.query<{ check_id: string }>(
      `SELECT check_id FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL`,
      [w.claimCaseId],
    );
    const res = await fo.client.inject({
      method: 'POST',
      url: `/api/v1/p/${w.pariwarId}/admin/claims/${w.claimCaseId}/fee-bank-date`,
      payload: {
        statement_reference: '123456789012',
        bank_credit_date: '2026-04-25',
        reason_code: 'recorded_by_family_after_death',
        note: 'SBI current account, May statement, line 14',
        expected_live_check_id: live.rows[0]!.check_id,
        expected_live_record_id: null,
      },
    });
    expect(res.statusCode, res.body).toBe(409);
    expect(errCode(j(res))).toBe('fee_bank_date.no_fee_receipt');
  });
});
