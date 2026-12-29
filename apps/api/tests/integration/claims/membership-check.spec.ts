// Story 6.39 — the staff MEMBERSHIP CHECK before any drive, over HTTP (Task 3.6; AC3, AC4, AC8, AC9, AC10; DL2, DL3,
// DL4, DL7, DL8, DL10, DL11).
//
// Real routes, real sessions, real Postgres (the story's own container), each test minting its own Pariwar:
//   · AC4 — recording a check for each identity record (DigiLocker / typed in / the two fail-closed fixtures), every
//     HTTP-reachable REFUSAL with its wire code AND its `_rejected` audit line, and a re-check superseding the first;
//   · AC3 — a member whose joining receipt cannot be identified ⇒ 409 `membership_check.no_fee_receipt`, ⛔ row;
//   · AC8 / AC15 — a fee paid ON the day of death is shown as its own outcome (`same_day`) and STOPS the drive (`-473` Q1 B);
//   · AC9 — `claim.membership_checked` per write, the state unchanged; ⛔ the date of death, ⛔ the fee date, ⛔ the
//     note and ⛔ the name in ANY audit line or event payload (planted values, searched in the serialized lines);
//   · AC10 — 403 without `claim.check_membership`, and for a District Admin of ANOTHER district.
//
// ⚠ The fee receipt is RAW-inserted with an explicit `paid_at` (G3: the real writer never passes it).

import { randomUUID } from 'node:crypto';

import { claim, ids, member as memberDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import { encryptDeathCertificateReviewField } from '../../../src/modules/claims/death-certificate-crypto.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { buildServer } from '../../../src/server.js';
import { FIXTURE_JOINING_WAIT_DAYS, appendLockInEntered } from '../_joining-wait-fixture.js';
import { ensureAcceptedDeathCertificate, insertDeathCertificate } from '../_nominee-name-check-fixture.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;
type Json = Record<string, unknown>;

/** The date of death on the accepted certificate — a PLANTED value: it must appear in ⛔ audit line or event. */
const DEATH = '2026-05-01';
/** Instants on the Indian calendar days before / of / after the death (IST = UTC+05:30). */
// ⭐ Story 6.39b (TR2) — `before_death` RE-DATED from 30 April to 1 April: with the world's 15-day joining wait (covered from
// 16 April) the death on 1 May falls AFTER the wait, so the passing legs still pass for the reason they always did. `same_day` and
// `after_death` are within the wait too (the death is on or before the joining day) and the FEE answers first (N5) — their legs assert it.
// ⛔ NOT in this spec: a fee paid BEFORE the death with the death INSIDE the wait (after the joining day) — `fee_blocks_approval: fee !==
// 'before_death'` would be wrong for such a key. That case lives in `membership-check-joining-wait.spec.ts` (AC4 (i)),
// `membership-check-submitted.spec.ts` and `fee-bank-date-check.spec.ts`.
const PAID = {
  before_death: '2026-04-01T06:00:00.000Z', // 1 April 11:30 IST — the wait's last day 15 April
  same_day: '2026-05-01T06:00:00.000Z', // 1 May 11:30 IST
  after_death: '2026-05-02T06:00:00.000Z', // 2 May 11:30 IST
} as const;
const FEE_DATE = { before_death: '2026-04-01', same_day: '2026-05-01', after_death: '2026-05-02' } as const;
/** The wait's LAST day per fee date, for the world's 15-day wait (joining day + 14). */
const WAIT_LAST_DAY = { before_death: '2026-04-15', same_day: '2026-05-15', after_death: '2026-05-16' } as const;
const NOTE = 'ZZ-MEMBERSHIP-NOTE-PLAINTEXT';
const NAME = 'ZZ-PLANTED-DECEASED-NAME';

type Kyc = 'digilocker' | 'typed_in' | 'unverified' | 'none';
type Fee = keyof typeof PAID | 'corrected_utr';

describe.skipIf(!hasDatabase)('Story 6.39 — the membership check surface — E2E', { timeout: 30000 }, () => {
  let td: TestDeps;
  let deps: AppDeps;
  let app: Awaited<ReturnType<typeof buildServer>>;
  let fakeWebauthn: FakeWebAuthnProvider;
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = await buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    app = await buildServer(deps);
    await app.ready();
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

  async function authenticate(displayName: string | null): Promise<{ client: Client; userId: string }> {
    const email = `mc-${randomUUID()}@example.test`;
    const password = 'CorrectHorseBatteryStaple9';
    const userId = await service.createAdminAccount(deps, { email, password });
    createdUserIds.push(userId);
    if (displayName !== null) await service.setAdminDisplayName(deps, userId, displayName);
    const credentialId = `cred-${userId}`;
    fakeWebauthn.nextRegistration = { verified: true, credential: { id: credentialId, publicKey: 'pk', counter: 0 } };
    fakeWebauthn.nextAuthentication = { verified: true, newCounter: 1 };
    const client = makeClient(app);
    const token = service.mintEnrollmentToken(deps, userId);
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/options', payload: { enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/register/verify', payload: { response: { id: 'b' }, enrollmentToken: token } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/login', payload: { email, password } });
    await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/options', payload: {} });
    const verify = await client.inject({ method: 'POST', url: '/api/v1/auth/passkey/authenticate/verify', payload: { response: { id: credentialId } } });
    expect(verify.statusCode).toBe(200);
    return { client, userId };
  }

  async function actor(pariwarId: string, role: string, dim: 'district' | 'pariwar', value: string, name: string | null = 'Anita (District Admin)') {
    const { client, userId } = await authenticate(name);
    await td.pool.query(
      `INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`,
      [userId, pariwarId, role, dim, value],
    );
    await client.inject({ method: 'POST', url: '/api/v1/auth/scope', payload: { pariwarId } });
    return { client, userId };
  }

  async function inScope<T>(pariwarId: string, fn: (s: Awaited<ReturnType<typeof openScopeTx>>) => Promise<T>): Promise<T> {
    const s = await openScopeTx(deps, pariwarId);
    try {
      const out = await fn(s);
      await closeScopeTx(s, true);
      return out;
    } catch (err) {
      await closeScopeTx(s, false);
      throw err;
    }
  }

  type Target = 'documents_pending' | 'verifier_review';

  /**
   * A member who joined (KYC by `kyc`, then the joining fee `fee`) and a claim for their death, driven to `target`,
   * with — unless `certificate: 'none'` — an ACCEPTED certificate dated `DEATH`.
   */
  async function world(opts: { kyc?: Kyc; fee?: Fee; target?: Target; certificate?: 'accepted' | 'none'; lockInDays?: number | null } = {}) {
    const kyc = opts.kyc ?? 'typed_in';
    const fee = opts.fee ?? 'before_death';
    const target = opts.target ?? 'verifier_review';
    const pariwarId = randomUUID();
    const district = `D-${randomUUID().slice(0, 8)}`;
    const memberId = randomUUID();
    const claimCaseId = randomUUID();
    const utr = `UTR-${randomUUID()}`;
    const receiptId = randomUUID();
    await inScope(pariwarId, async (s) => {
      const mid = ids.memberId(memberId);
      const pid = ids.pariwarId(pariwarId);
      const memberEvent = (eventType: string, payload: Json) =>
        memberDomain.projectMemberState(s.client, { memberId: mid, pariwarId: pid, eventType: eventType as never, payload: payload as never, actorId: memberId });
      await memberEvent('member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' });
      // The KYC step and its record. ⚠ `unverified` and the missing row are RAW fail-closed fixtures (unreachable today).
      if (kyc === 'digilocker') {
        await memberEvent('member.kyc_completed', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_completed', actor: 'member' });
      } else {
        await memberEvent('member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual_fallback', actor: 'member', reason: 'fixture' });
      }
      if (kyc !== 'none') {
        const [strength, source] =
          kyc === 'digilocker' ? ['aadhaar_kyc', 'digilocker'] : kyc === 'typed_in' ? ['self_declared', 'manual'] : ['unverified', 'manual'];
        await s.client.query(
          `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
           VALUES ($1, $2, $3, $4, $5, $6, false)`,
          [memberId, pariwarId, `enc:v1:${NAME}`, 'enc:v1:dob', strength, source],
        );
      }
      // The joining receipt — RAW, with an explicit `paid_at` — and the `pending-fee → lock-in` event carrying a UTR.
      await s.client.query(
        `INSERT INTO vyawastha_shulk_receipts (receipt_id, member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
         VALUES ($1, $2, $3, $4, $5, 100, 'upi', $6, '2099-01-01T00:00:00Z')`,
        [receiptId, memberId, pariwarId, `TR-${randomUUID()}`, utr, PAID[fee === 'corrected_utr' ? 'before_death' : fee]],
      );
      await memberEvent('member.vyawastha_shulk_paid', {
        from_state: 'pending-fee',
        to_state: 'lock-in',
        trigger: 'vyawastha_shulk_paid',
        actor: 'member',
        // An event whose UTR is on ⛔ receipt of this member — what a re-confirm with a corrected UTR wrote before `2026-11-21-475`
        // (G3). A RAW fixture: the fail-closed DEFENCE, unreachable through the door now.
        utr: fee === 'corrected_utr' ? `UTR-CORRECTED-${randomUUID()}` : utr,
        amount_inr: 100,
      });
      // ⭐ Story 6.39b (TR1) — the member's joining wait, right after the joining event (`enterLockIn`'s order); `null` = none.
      const lockInDays = opts.lockInDays === undefined ? FIXTURE_JOINING_WAIT_DAYS : opts.lockInDays;
      if (lockInDays !== null) await appendLockInEntered(s.client, pariwarId, memberId, lockInDays);
      await s.client.query(
        `INSERT INTO member_postings (member_id, pariwar_id, district, is_retirement, created_at) VALUES ($1, $2, $3, false, now())`,
        [memberId, pariwarId, district],
      );
      // Story 3.20 (`-633` Q3 B) — two designations; the preview shows the LATEST.
      await s.client.query(
        `INSERT INTO member_designations (member_id, pariwar_id, designation, created_at)
              VALUES ($1, $2, 'सहायक अध्यापक', now() - interval '1 day'), ($1, $2, 'प्रधानाध्यापक', now())`,
        [memberId, pariwarId],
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
      if (target === 'documents_pending') return;
      await emit('documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', {
        selected_member_ids: [randomUUID()],
        metric_id: 'district_cohort_v1',
        metric_version: 1,
      });
      await emit('verification_in_progress', 'verifier_review', 'claim.verifier_reviewing');
      if (opts.certificate !== 'none') await ensureAcceptedDeathCertificate(deps, s, pariwarId, claimCaseId, { date: DEATH });
    });
    return { pariwarId, district, memberId, claimCaseId, receiptId, utr };
  }

  type World = Awaited<ReturnType<typeof world>>;

  const url = (w: World) => `/api/v1/p/${w.pariwarId}/admin/claims/${w.claimCaseId}/membership-check`;
  const errCode = (b: Json) => String((b.error as Json | undefined)?.code);
  /** A response body as loose JSON. */
  const j = (r: { json(): unknown }) => r.json() as Json;
  const auditsFor = (type: string, claimCaseId: string) =>
    td.auditSink.ofType(type).filter((e) => (e.context as Json | undefined)?.claim_case_id === claimCaseId);
  const da = (w: World) => actor(w.pariwarId, 'district_admin', 'district', w.district);
  const reviewId = (w: World) =>
    inScope(w.pariwarId, async (s) => {
      const snap = await claim.readDeathCertificateSnapshot(s.tx, ids.pariwarId(w.pariwarId), ids.claimId(w.claimCaseId));
      return snap.currentReview!.reviewId as string;
    });
  const checks = async (w: World) =>
    (
      await td.pool.query<{ check_id: string; superseded_at: Date | null; superseded_reason: string | null; fee_outcome: string; identity_outcome: string; identity_required: boolean; identity_reason: string | null; note_ciphertext: string | null; fee_receipt_id: string; death_certificate_review_id: string; decided_by_display: string }>(
        `SELECT * FROM claim_membership_checks WHERE claim_case_id = $1 ORDER BY decided_at, check_id`,
        [w.claimCaseId],
      )
    ).rows;
  /** Story 6.39b — the member's `member.lock_in_entered` event id (the one the check reads its length from). */
  const lockInEventId = async (w: World): Promise<string> =>
    (await td.pool.query<{ event_id: string }>(`SELECT event_id FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`, [w.memberId])).rows[0]!.event_id;
  const checkedEvents = async (w: World) =>
    (
      await td.pool.query<{ payload: Json }>(
        `SELECT payload FROM events_log WHERE stream_id = $1 AND event_type = 'claim.membership_checked' ORDER BY event_version`,
        [w.claimCaseId],
      )
    ).rows.map((r) => r.payload);
  const claimState = async (w: World) =>
    (await td.pool.query<{ current_state: string }>(`SELECT current_state FROM claims WHERE claim_case_id = $1`, [w.claimCaseId])).rows[0]!.current_state;
  /** The claim's live check id (`null` ⇒ none) — what a staff member who just opened the check saw (code review 2026-11-21). */
  const liveCheckId = async (w: World): Promise<string | null> => (await checks(w)).find((r) => r.superseded_at === null)?.check_id ?? null;
  const body = async (w: World, over: Json = {}): Promise<Json> => ({
    expected_live_review_id: await reviewId(w),
    expected_live_check_id: await liveCheckId(w),
    // Story 6.39a — AC5 kind (i): the bank-date record the staff member saw (⛔ one in these worlds).
    expected_fee_bank_date_id: null,
    identity_outcome: 'confirmed',
    ...over,
  });

  // ── The preview ─────────────────────────────────────────────────────────────────────────────────────────────

  it.each([
    ['before_death', 'typed_in', true, 'typed_in_unchecked'],
    ['same_day', 'digilocker', false, 'digilocker'],
    ['after_death', 'typed_in', true, 'typed_in_unchecked'],
  ] as const)(
    'GET — the preview shows both dates and the comparison the system made: a fee paid %s (%s deceased)',
    async (fee, kyc, identityRequired, route) => {
      const w = await world({ fee, kyc });
      const { client } = await da(w);
      const res = await client.inject({ method: 'GET', url: url(w) });
      expect(res.statusCode, res.body).toBe(200);
      expect(j(res)).toEqual({
        claim_case_id: w.claimCaseId,
        window_open: true,
        expected_live_review_id: await reviewId(w),
        date_of_death: DEATH,
        fee_paid_on: FEE_DATE[fee],
        fee_receipt_found: true,
        fee_outcome: fee,
        // N1 — the SERVER says which outcomes stop the drive (`-473` Q1 B: `same_day` and `after_death`).
        fee_blocks_approval: fee !== 'before_death',
        identity_required: identityRequired,
        kyc_route: route,
        latest_posting_district: w.district,
        latest_designation: 'प्रधानाध्यापक', // Story 3.20 — the newer of the two
        live_check: null,
        gate: { passed: false, reason: 'not_checked' },
        // Story 6.39a — AC5 kind (iii): ⛔ bank-date record in these worlds.
        fee_date_source: 'recorded',
        fee_bank_date: null,
        // Story 3.17 — AC 13 kind (iii): the new preview field (a payer — ⛔ day of Submit).
        submitted_on: null,
        // ⭐ Story 6.39b (DL7) — the joining wait, counted from the same day: the death is after the wait for `before_death`
        // (re-dated, TR2); a fee on or after the death is within it, and the FEE — ⛔ the wait — is what blocks (N5).
        joining_wait_found: true,
        joining_wait_days: FIXTURE_JOINING_WAIT_DAYS,
        joining_wait_last_day: WAIT_LAST_DAY[fee],
        joining_wait_outcome: fee === 'before_death' ? 'wait_completed' : 'within_wait',
        wait_blocks_approval: false,
        // ⭐ Story 6.39c (AC2) — the lapse: read, and there was none.
        lapse_found: true,
        lapse_outcome: 'not_lapsed',
        lapsed_on: null,
        days_from_lapse_to_death: null,
        lapse_blocks_approval: false,
        lapse_exception_allowed_on: null,
        // Story 6.39d — the app's own records answered; ⛔ a yearly fee's bank date.
        lapse_date_source: 'recorded',
        renewal_bank_date: null,
        renewal_entered_on: null,
        lapse_recorded_on: null,
      });
      // ONE read audit line — ids and the outcome code; ⛔ either date.
      const reads = auditsFor('admin_claim.membership_check_read', w.claimCaseId);
      expect(reads).toHaveLength(1);
      expect(reads[0]!.context).toMatchObject({
        fee_outcome: fee,
        fee_receipt_found: true,
        live_check_id: null,
        // Story 6.39b (DL7, N8) — codes, the length and the lock-in event's id; ⛔ a date.
        joining_wait_outcome: fee === 'before_death' ? 'wait_completed' : 'within_wait',
        joining_wait_days: FIXTURE_JOINING_WAIT_DAYS,
      });
      const line = JSON.stringify(reads[0]);
      expect(line).not.toContain(DEATH);
      expect(line).not.toContain(FEE_DATE[fee]);
      expect(line).not.toContain(WAIT_LAST_DAY[fee]);
    },
  );

  it('GET — the two fail-closed identity fixtures (an `unverified` record; ⛔ KYC row at all) both REQUIRE the identity half', async () => {
    for (const [kyc, route] of [['unverified', 'unverified'], ['none', 'no_record']] as const) {
      const w = await world({ kyc });
      const { client } = await da(w);
      const res = await client.inject({ method: 'GET', url: url(w) });
      expect(res.statusCode, res.body).toBe(200);
      expect(j(res)).toMatchObject({ identity_required: true, kyc_route: route });
      // …and `not_required` is refused for them at the write (the writer re-reads the record under the lock).
      const post = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_required' }) });
      expect(post.statusCode, `${kyc}: ${post.body}`).toBe(400);
      expect(errCode(j(post))).toBe('membership_check.invalid_outcome');
      expect(await checks(w)).toEqual([]);
    }
  });

  it('GET — ⛔ accepted certificate yet: the preview answers 200 with ⛔ date and ⛔ comparison (the console’s disabled state)', async () => {
    const w = await world({ certificate: 'none' });
    const { client } = await da(w);
    const res = await client.inject({ method: 'GET', url: url(w) });
    expect(res.statusCode, res.body).toBe(200);
    expect(j(res)).toMatchObject({
      expected_live_review_id: null,
      date_of_death: null,
      fee_paid_on: FEE_DATE.before_death,
      fee_receipt_found: true,
      fee_outcome: null,
      gate: { passed: false, reason: 'not_checked' },
    });
  });

  // ── AC4 — recording ─────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC4 — a DigiLocker-verified deceased: `identity_required` false; a JUDGMENT is 400; `not_required` records the check', async () => {
    const w = await world({ kyc: 'digilocker' });
    const { client, userId } = await da(w);
    for (const identity_outcome of ['confirmed', 'not_confirmed'] as const) {
      const res = await client.inject({
        method: 'POST',
        url: url(w),
        payload: await body(w, { identity_outcome, ...(identity_outcome === 'not_confirmed' ? { identity_reason: 'other', note: NOTE } : {}) }),
      });
      expect(res.statusCode, `${identity_outcome}: ${res.body}`).toBe(400);
      expect(errCode(j(res))).toBe('membership_check.invalid_outcome');
    }
    expect(await checks(w)).toEqual([]);
    expect(auditsFor('admin_claim.membership_check_rejected', w.claimCaseId).map((e) => (e.context as Json).reason)).toEqual(['invalid_outcome', 'invalid_outcome']);

    const ok = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_required' }) });
    expect(ok.statusCode, ok.body).toBe(201);
    const rid = await reviewId(w);
    expect(j(ok)).toMatchObject({
      claim_case_id: w.claimCaseId,
      death_certificate_review_id: rid,
      fee_outcome: 'before_death',
      identity_required: false,
      identity_outcome: 'not_required',
      identity_reason: null,
      superseded_check_id: null,
    });
    const rows = await checks(w);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      check_id: j(ok).check_id,
      superseded_at: null,
      fee_outcome: 'before_death',
      identity_required: false,
      identity_outcome: 'not_required',
      identity_reason: null,
      note_ciphertext: null,
      fee_receipt_id: w.receiptId,
      death_certificate_review_id: rid,
      decided_by_display: 'Anita (District Admin)',
    });
    expect(auditsFor('admin_claim.membership_checked', w.claimCaseId)).toHaveLength(1);
    expect(auditsFor('admin_claim.membership_checked', w.claimCaseId)[0]).toMatchObject({ actorId: userId });
    // The gate now passes — the same state function the approval sites call.
    expect(j(await client.inject({ method: 'GET', url: url(w) }))).toMatchObject({ gate: { passed: true, reason: null } });
  });

  it('⭐ AC4 — a typed-in (`self_declared`) deceased: `identity_required` true; `not_required` is 400; `confirmed` records the check', async () => {
    const w = await world({ kyc: 'typed_in' });
    const { client } = await da(w);
    const bad = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_required' }) });
    expect(bad.statusCode, bad.body).toBe(400);
    expect(errCode(j(bad))).toBe('membership_check.invalid_outcome');
    expect(await checks(w)).toEqual([]);

    const ok = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'confirmed' }) });
    expect(ok.statusCode, ok.body).toBe(201);
    expect(j(ok)).toMatchObject({ identity_required: true, identity_outcome: 'confirmed', fee_outcome: 'before_death' });
    expect(j(await client.inject({ method: 'GET', url: url(w) }))).toMatchObject({
      gate: { passed: true, reason: null },
      live_check: { check_id: j(ok).check_id, identity_outcome: 'confirmed', has_note: false, decided_by_display: 'Anita (District Admin)' },
    });
  });

  it('⭐ AC4 — `not_confirmed` needs a reason AND a note (400 each way); with both it is recorded and the claim WAITS', async () => {
    const w = await world();
    const { client } = await da(w);
    for (const over of [
      { identity_outcome: 'not_confirmed' },
      { identity_outcome: 'not_confirmed', identity_reason: 'name_differs' },
      { identity_outcome: 'not_confirmed', note: NOTE },
      { identity_outcome: 'not_confirmed', identity_reason: 'name_differs', note: '   ' },
      { identity_outcome: 'confirmed', identity_reason: 'name_differs' },
    ]) {
      const res = await client.inject({ method: 'POST', url: url(w), payload: await body(w, over) });
      expect(res.statusCode, `${JSON.stringify(over)}: ${res.body}`).toBe(400);
      expect(errCode(j(res))).toBe('membership_check.invalid_outcome');
    }
    expect(await checks(w)).toEqual([]);

    const before = await claimState(w);
    const ok = await client.inject({
      method: 'POST',
      url: url(w),
      payload: await body(w, { identity_outcome: 'not_confirmed', identity_reason: 'age_or_birth_date_differs', note: NOTE }),
    });
    expect(ok.statusCode, ok.body).toBe(201);
    expect(j(ok)).toMatchObject({ identity_outcome: 'not_confirmed', identity_reason: 'age_or_birth_date_differs' });
    // N5 — ⛔ a denial, ⛔ a state change: the claim waits.
    expect(await claimState(w)).toBe(before);
    expect(j(await client.inject({ method: 'GET', url: url(w) }))).toMatchObject({
      gate: { passed: false, reason: 'identity_not_confirmed' },
      live_check: { identity_outcome: 'not_confirmed', identity_reason: 'age_or_birth_date_differs', has_note: true },
    });
    // The note is stored ENCRYPTED — ⛔ plaintext at rest.
    const [row] = await checks(w);
    expect(row!.note_ciphertext).toBeTruthy();
    expect(row!.note_ciphertext).not.toContain(NOTE);
  });

  it('⭐ AC4 — a STALE `expected_live_review_id` is 409 `membership_check.stale`, ⛔ row; after a RE-REVIEW the old token is stale too', async () => {
    const w = await world();
    const { client } = await da(w);
    const wrong = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { expected_live_review_id: randomUUID() }) });
    expect(wrong.statusCode, wrong.body).toBe(409);
    expect(errCode(j(wrong))).toBe('membership_check.stale');

    const old = await reviewId(w);
    // The certificate is re-reviewed (another date ⇒ a NEW accepted review) after the staff member opened the check.
    await inScope(w.pariwarId, (s) => ensureAcceptedDeathCertificate(deps, s, w.pariwarId, w.claimCaseId, { date: '2026-05-03' }));
    expect(await reviewId(w)).not.toBe(old);
    const stale = await client.inject({ method: 'POST', url: url(w), payload: { expected_live_review_id: old, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' } });
    expect(stale.statusCode, stale.body).toBe(409);
    expect(errCode(j(stale))).toBe('membership_check.stale');
    expect(await checks(w)).toEqual([]);
    expect(auditsFor('admin_claim.membership_check_rejected', w.claimCaseId).map((e) => (e.context as Json).reason)).toEqual(['stale', 'stale']);
    expect(auditsFor('admin_claim.membership_checked', w.claimCaseId)).toEqual([]);
  });

  it('⭐ AC4 — ⛔ accepted certificate (none, awaiting review, rejected) is 409 `membership_check.certificate_not_accepted`, ⛔ row', async () => {
    const w = await world({ certificate: 'none' });
    const { client } = await da(w);
    const post = () => client.inject({ method: 'POST', url: url(w), payload: { expected_live_review_id: randomUUID(), expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' } });
    // (i) no certificate at all.
    let res = await post();
    expect(res.statusCode, res.body).toBe(409);
    expect(errCode(j(res))).toBe('membership_check.certificate_not_accepted');
    // (ii) uploaded, not yet reviewed.
    await inScope(w.pariwarId, (s) => insertDeathCertificate(s, w.pariwarId, w.claimCaseId));
    res = await post();
    expect(errCode(j(res))).toBe('membership_check.certificate_not_accepted');
    // (iii) rejected.
    await inScope(w.pariwarId, async (s) => {
      const snap = await claim.readDeathCertificateSnapshot(s.tx, ids.pariwarId(w.pariwarId), ids.claimId(w.claimCaseId));
      await claim.recordDeathCertificateReview(s.client, {
        claimCaseId: ids.claimId(w.claimCaseId),
        pariwarId: ids.pariwarId(w.pariwarId),
        verdict: 'rejected',
        certificateToken: snap.currentUploadId!,
        acceptedDate: null,
        acceptedDateCiphertext: null,
        rejectionReason: 'date_of_death_unclear',
        noteCiphertext: await encryptDeathCertificateReviewField('rejected in the fixture', w.pariwarId, deps.encryption),
        expectedLiveReviewId: null,
        actorId: randomUUID(),
        actorDisplay: 'Fixture DA',
        actor: 'operator',
      });
    });
    res = await post();
    expect(res.statusCode, res.body).toBe(409);
    expect(errCode(j(res))).toBe('membership_check.certificate_not_accepted');
    expect(await checks(w)).toEqual([]);
  });

  it('⭐ AC4 — an ERASED (sentinel) or UNDECRYPTABLE certificate date is 409 `membership_check.certificate_date_unreadable` on BOTH routes — ⛔ a 500, ⛔ a comparison', async () => {
    for (const kind of ['anonymized', 'unreadable'] as const) {
      const w = await world();
      const { client } = await da(w);
      const rid = await reviewId(w);
      const ciphertext =
        kind === 'anonymized'
          ? await encryptDeathCertificateReviewField(memberDomain.ANONYMIZED_SENTINEL, w.pariwarId, deps.encryption)
          : 'enc:v1:not-an-envelope';
      // The RTBF scrub's own column grant — the ONE way this value changes in production.
      await inScope(w.pariwarId, (s) =>
        s.client.query(`UPDATE claim_death_certificate_reviews SET accepted_date_ciphertext = $1 WHERE review_id = $2`, [ciphertext, rid]),
      );
      const get = await client.inject({ method: 'GET', url: url(w) });
      expect(get.statusCode, `${kind}: ${get.body}`).toBe(409);
      expect(errCode(j(get))).toBe('membership_check.certificate_date_unreadable');
      const post = await client.inject({ method: 'POST', url: url(w), payload: { expected_live_review_id: rid, expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' } });
      expect(post.statusCode, `${kind}: ${post.body}`).toBe(409);
      expect(errCode(j(post))).toBe('membership_check.certificate_date_unreadable');
      expect(await checks(w)).toEqual([]);
      const rejected = auditsFor('admin_claim.membership_check_rejected', w.claimCaseId).map((e) => e.context as Json);
      expect(rejected.map((c) => [c.on, c.reason])).toEqual([
        ['read', 'certificate_date_unreadable'],
        ['write', 'certificate_date_unreadable'],
      ]);
      expect(rejected[0]!.date_state).toBe(kind);
    }
  });

  it('⭐ AC4 — OUTSIDE the review window is 409 `membership_check.window_closed` (before the certificate is even looked for), ⛔ row', async () => {
    const w = await world({ target: 'documents_pending' });
    const { client } = await da(w);
    const res = await client.inject({ method: 'POST', url: url(w), payload: { expected_live_review_id: randomUUID(), expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' } });
    expect(res.statusCode, res.body).toBe(409);
    expect(errCode(j(res))).toBe('membership_check.window_closed');
    expect(await checks(w)).toEqual([]);
    // The preview still answers, and says the window is closed.
    expect(j(await client.inject({ method: 'GET', url: url(w) }))).toMatchObject({ window_open: false });
  });

  it('⭐ AC3 (DEFENCE since -475) — a lock-in event whose UTR is on ⛔ receipt of the member is 409 `membership_check.no_fee_receipt`, ⛔ row; the preview SAYS so', async () => {
    const w = await world({ fee: 'corrected_utr' });
    const { client } = await da(w);
    const get = await client.inject({ method: 'GET', url: url(w) });
    expect(get.statusCode, get.body).toBe(200);
    expect(j(get)).toMatchObject({ fee_receipt_found: false, fee_paid_on: null, fee_outcome: null, date_of_death: DEATH });
    const res = await client.inject({ method: 'POST', url: url(w), payload: await body(w) });
    expect(res.statusCode, res.body).toBe(409);
    expect(errCode(j(res))).toBe('membership_check.no_fee_receipt');
    expect(await checks(w)).toEqual([]);
    expect(auditsFor('admin_claim.membership_check_rejected', w.claimCaseId).map((e) => (e.context as Json).reason)).toEqual(['no_fee_receipt']);
  });

  it('⭐ AC4 — a SECOND check supersedes the first (`re_checked`): ONE live row after, and the response names the one it replaced', async () => {
    const w = await world();
    const { client } = await da(w);
    const first = await client.inject({
      method: 'POST',
      url: url(w),
      payload: await body(w, { identity_outcome: 'not_confirmed', identity_reason: 'document_unreadable', note: NOTE }),
    });
    expect(first.statusCode, first.body).toBe(201);
    const second = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'confirmed' }) });
    expect(second.statusCode, second.body).toBe(201);
    expect(j(second).superseded_check_id).toBe(j(first).check_id);
    const rows = await checks(w);
    expect(rows).toHaveLength(2);
    const live = rows.filter((r) => r.superseded_at === null);
    expect(live.map((r) => r.check_id)).toEqual([j(second).check_id]);
    expect(rows.find((r) => r.check_id === j(first).check_id)).toMatchObject({ superseded_reason: 're_checked' });
    expect(j(await client.inject({ method: 'GET', url: url(w) }))).toMatchObject({ gate: { passed: true, reason: null } });
  });

  it('⭐ code review 2026-11-21 (family 12 (c)) — a re-check that did ⛔ see the live check is 409 `membership_check.check_changed`, ⛔ row: A\'s hold is ⛔ silently reversed by B', async () => {
    const w = await world();
    const { client } = await da(w);
    // A and B both open the check while there is ⛔ live check; A records "cannot confirm yet".
    const seenByBoth = await body(w, { identity_outcome: 'confirmed' });
    expect(seenByBoth.expected_live_check_id).toBeNull();
    const a = await client.inject({
      method: 'POST',
      url: url(w),
      payload: await body(w, { identity_outcome: 'not_confirmed', identity_reason: 'document_unreadable', note: NOTE }),
    });
    expect(a.statusCode, a.body).toBe(201);
    // B submits on the view it opened — refused, and A's hold stands.
    const b = await client.inject({ method: 'POST', url: url(w), payload: seenByBoth });
    expect(b.statusCode, b.body).toBe(409);
    expect(errCode(j(b))).toBe('membership_check.check_changed');
    const rows = await checks(w);
    expect(rows.map((r) => [r.check_id, r.superseded_at, r.identity_outcome])).toEqual([[j(a).check_id, null, 'not_confirmed']]);
    // The refusal is audited with the token B sent — the check B had ⛔ seen is then A's, the one live row (family 8).
    expect(auditsFor('admin_claim.membership_check_rejected', w.claimCaseId).map((e) => [(e.context as Json).reason, (e.context as Json).expected_live_check_id])).toEqual([
      ['check_changed', null],
    ]);
    // Re-opened (the console refetches on this code), B sees A's check and CAN supersede it deliberately.
    const reopened = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'confirmed' }) });
    expect(reopened.statusCode, reopened.body).toBe(201);
    expect(j(reopened).superseded_check_id).toBe(j(a).check_id);
  });

  it('a request that does ⛔ say which live check it saw is 400 (the token is REQUIRED — nullable, ⛔ optional)', async () => {
    const w = await world();
    const { client } = await da(w);
    const withoutToken: Json = { ...(await body(w)) };
    delete withoutToken.expected_live_check_id;
    const res = await client.inject({ method: 'POST', url: url(w), payload: withoutToken });
    expect(res.statusCode, res.body).toBe(400);
    expect(await checks(w)).toEqual([]);
  });

  it('a District Admin with ⛔ display name is refused 409 before anything is read — ⛔ row, audited (a check is attributed to a NAMED person)', async () => {
    const w = await world();
    const { client } = await actor(w.pariwarId, 'district_admin', 'district', w.district, null);
    const res = await client.inject({ method: 'POST', url: url(w), payload: await body(w) });
    expect(res.statusCode, res.body).toBe(409);
    expect(errCode(j(res))).toBe('admin.display_name_missing');
    expect(await checks(w)).toEqual([]);
    expect(auditsFor('admin_claim.membership_check_rejected', w.claimCaseId)).toHaveLength(1);
  });

  // ── DL10 — the verifier console's packet section ─────────────────────────────────────────────────────────────

  it('⭐ DL10 — the console packet\'s `membershipCheckGate` follows the check (not_checked → identity_not_confirmed → passed) and splits `canCheckMembership` SERVER-SIDE (a verifier sees the state, ⛔ the control)', async () => {
    const w = await world();
    const consoleUrl = `/api/v1/p/${w.pariwarId}/admin/claims/${w.claimCaseId}/verifier-console`;
    const admin = await da(w);
    const verifier = await actor(w.pariwarId, 'verifier', 'district', w.district, 'Vikram (Verifier)');
    const gateFor = async (client: Client) => {
      const res = await client.inject({ method: 'GET', url: consoleUrl });
      expect(res.statusCode, res.body).toBe(200);
      return (j(res).packet as Json).membershipCheckGate;
    };
    expect(await gateFor(admin.client)).toEqual({ available: true, passed: false, reason: 'not_checked', viewer: { canCheckMembership: true } });
    expect(await gateFor(verifier.client)).toEqual({ available: true, passed: false, reason: 'not_checked', viewer: { canCheckMembership: false } });

    await admin.client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_confirmed', identity_reason: 'other', note: NOTE }) });
    expect(await gateFor(admin.client)).toMatchObject({ passed: false, reason: 'identity_not_confirmed' });
    await admin.client.inject({ method: 'POST', url: url(w), payload: await body(w) });
    expect(await gateFor(admin.client)).toEqual({ available: true, passed: true, reason: null, viewer: { canCheckMembership: true } });
    // The packet carries ⛔ date and ⛔ note for this section.
    expect(JSON.stringify(await gateFor(admin.client))).not.toContain(DEATH);
  });

  it('DL10 — outside the check\'s window the console offers ⛔ control, even to the District Admin (every submit would 409 `window_closed`)', async () => {
    const w = await world({ target: 'documents_pending' });
    const admin = await da(w);
    const res = await admin.client.inject({ method: 'GET', url: `/api/v1/p/${w.pariwarId}/admin/claims/${w.claimCaseId}/verifier-console` });
    expect(res.statusCode, res.body).toBe(200);
    expect((j(res).packet as Json).membershipCheckGate).toEqual({ available: true, passed: false, reason: 'not_checked', viewer: { canCheckMembership: false } });
  });

  // ── AC17 — what the family sees while the identity waits (`2026-11-21-473` Q4 B; `-474` item 5) ──────────────────

  it('⭐ AC17 — the family\'s certificate read says `identity_check_waiting` ONLY while the check answers `identity_not_confirmed`; ⛔ before a check, ⛔ for a fee after the death, ⛔ once confirmed; ⛔ the gate\'s reason on the wire', async () => {
    const family = (w: World) =>
      app.inject({
        method: 'GET',
        url: `/api/v1/member/claims/${w.claimCaseId}/death-certificate`,
        headers: { authorization: `Bearer ${signAccessToken(app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 15 * 60 * 1000)}` },
      });
    const w = await world({ kyc: 'typed_in' });
    const { client } = await da(w);
    // Not yet checked (`not_checked`): ⛔ the line.
    let res = await family(w);
    expect(res.statusCode, res.body).toBe(200);
    expect(j(res)).toMatchObject({ status: 'accepted', identity_check_waiting: false });
    // Staff cannot confirm yet ⇒ the line.
    expect((await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_confirmed', identity_reason: 'name_differs', note: NOTE }) })).statusCode).toBe(201);
    res = await family(w);
    expect(j(res)).toMatchObject({ status: 'accepted', identity_check_waiting: true });
    expect(res.body).not.toMatch(/identity_not_confirmed|name_differs/);
    expect(res.body).not.toContain(NOTE);
    // Confirmed on a re-check ⇒ gone.
    expect((await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'confirmed' }) })).statusCode).toBe(201);
    expect(j(await family(w))).toMatchObject({ identity_check_waiting: false });

    // A fee after the death with the identity unconfirmed: the gate answers `fee_after_death` FIRST ⇒ ⛔ the line (the
    // Panel ruled it for the identity wait only).
    const late = await world({ kyc: 'typed_in', fee: 'after_death' });
    const lateDa = await da(late);
    expect((await lateDa.client.inject({ method: 'POST', url: url(late), payload: await body(late, { identity_outcome: 'not_confirmed', identity_reason: 'name_differs', note: NOTE }) })).statusCode).toBe(201);
    expect(j(await family(late))).toMatchObject({ status: 'accepted', identity_check_waiting: false });

    // AC17 (code review 2026-11-21) — `stale`: the identity still unconfirmed, but the certificate RE-REVIEWED since, so
    // the check names an old review; the gate answers `stale` FIRST ⇒ ⛔ the line.
    const reReviewed = await world({ kyc: 'typed_in' });
    const rrDa = await da(reReviewed);
    expect((await rrDa.client.inject({ method: 'POST', url: url(reReviewed), payload: await body(reReviewed, { identity_outcome: 'not_confirmed', identity_reason: 'name_differs', note: NOTE }) })).statusCode).toBe(201);
    expect(j(await family(reReviewed))).toMatchObject({ identity_check_waiting: true });
    await inScope(reReviewed.pariwarId, (s) => ensureAcceptedDeathCertificate(deps, s, reReviewed.pariwarId, reReviewed.claimCaseId, { date: '2026-05-03' }));
    expect(j(await family(reReviewed))).toMatchObject({ status: 'accepted', identity_check_waiting: false });

    // AC17 — a claim that is ⛔ longer in review (the window has closed: denied) ⇒ ⛔ the line, though the check still
    // answers `identity_not_confirmed` (`-474` item 5: "it goes away once … the claim refused").
    const refused = await world({ kyc: 'typed_in' });
    const rfDa = await da(refused);
    expect((await rfDa.client.inject({ method: 'POST', url: url(refused), payload: await body(refused, { identity_outcome: 'not_confirmed', identity_reason: 'name_differs', note: NOTE }) })).statusCode).toBe(201);
    expect(j(await family(refused))).toMatchObject({ identity_check_waiting: true });
    await inScope(refused.pariwarId, (s) =>
      claim.adjudicateClaim(s.client, {
        claimCaseId: ids.claimId(refused.claimCaseId),
        pariwarId: ids.pariwarId(refused.pariwarId),
        outcome: 'denied',
        reasonCode: 'other',
        rationaleCiphertext: 'enc:v1:deny',
        actorId: randomUUID(),
        actorDisplay: 'A District Admin',
        actor: 'operator',
      }),
    );
    expect(await claimState(refused)).toBe('denied');
    const after = await family(refused);
    expect(after.statusCode, after.body).toBe(200);
    expect(j(after)).toMatchObject({ identity_check_waiting: false });
  });

  // ── AC8 / AC15 — the day of death (PQ1 (a), RULED B — `2026-11-21-473` Q1) ─────────────────────────────────────

  it('⭐ AC8 / AC15 — a fee paid ON the day of death is recorded as `same_day` and the gate answers `fee_after_death` (`-473` Q1 B: the same day counts as after; until the ruling it passed)', async () => {
    const w = await world({ fee: 'same_day', kyc: 'digilocker' });
    const { client } = await da(w);
    const res = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_required' }) });
    expect(res.statusCode, res.body).toBe(201);
    expect(j(res).fee_outcome).toBe('same_day');
    expect(j(await client.inject({ method: 'GET', url: url(w) }))).toMatchObject({
      fee_outcome: 'same_day',
      live_check: { fee_outcome: 'same_day' },
      gate: { passed: false, reason: 'fee_after_death' },
    });
  });

  it('a fee paid AFTER the death is recorded `after_death` — the check is written (⛔ refused), the gate says `fee_after_death`, the claim’s state is unchanged', async () => {
    const w = await world({ fee: 'after_death' });
    const { client } = await da(w);
    const before = await claimState(w);
    const res = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'confirmed' }) });
    expect(res.statusCode, res.body).toBe(201);
    expect(j(res).fee_outcome).toBe('after_death');
    expect(await claimState(w)).toBe(before);
    expect(j(await client.inject({ method: 'GET', url: url(w) }))).toMatchObject({ gate: { passed: false, reason: 'fee_after_death' } });
  });

  it('⛔ a client cannot supply the comparison: a body carrying `fee_outcome` (or a date) is a 400 from the contract — and the stored outcome is the server’s', async () => {
    const w = await world({ fee: 'after_death' });
    const { client } = await da(w);
    for (const extra of [{ fee_outcome: 'before_death' }, { date_of_death: '2099-01-01' }, { fee_paid_on: '2000-01-01' }]) {
      const res = await client.inject({ method: 'POST', url: url(w), payload: await body(w, extra) });
      expect(res.statusCode, `${JSON.stringify(extra)}: ${res.body}`).toBe(400);
    }
    expect(await checks(w)).toEqual([]);
  });

  // ── AC9 — events and audits ─────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC9 — `claim.membership_checked` per write, the state unchanged; ⛔ the date of death, ⛔ the fee date, ⛔ the note and ⛔ the name in ANY audit line or event payload', async () => {
    const w = await world({ fee: 'same_day' });
    const { client } = await da(w);
    const before = await claimState(w);
    await client.inject({ method: 'GET', url: url(w) });
    // A refusal, a `not_confirmed` with the planted note, then a `confirmed` re-check — three audited writes, two events.
    await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_required' }) });
    const r1 = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'not_confirmed', identity_reason: 'name_differs', note: NOTE }) });
    const r2 = await client.inject({ method: 'POST', url: url(w), payload: await body(w, { identity_outcome: 'confirmed', note: NOTE }) });
    expect([r1.statusCode, r2.statusCode]).toEqual([201, 201]);
    expect(await claimState(w)).toBe(before);

    const events = await checkedEvents(w);
    expect(events).toHaveLength(2);
    const rid = await reviewId(w);
    expect(events[0]).toEqual({
      from_state: before,
      to_state: before,
      trigger: 'membership_check',
      actor: 'operator',
      check_id: j(r1).check_id,
      death_certificate_review_id: rid,
      fee_outcome: 'same_day',
      identity_required: true,
      identity_outcome: 'not_confirmed',
      identity_reason: 'name_differs',
      // Story 6.39b (DL12) — a fee ON the day of death: the death is within the wait too (N5 — the fee answers first).
      joining_wait_outcome: 'within_wait',
      lapse_outcome: 'not_lapsed', // Story 6.39c
    });
    expect(events[1]).toMatchObject({ check_id: j(r2).check_id, identity_outcome: 'confirmed', identity_reason: null });

    const lines = [
      ...auditsFor('admin_claim.membership_check_read', w.claimCaseId),
      ...auditsFor('admin_claim.membership_check_rejected', w.claimCaseId),
      ...auditsFor('admin_claim.membership_checked', w.claimCaseId),
    ];
    expect(lines.map((l) => l.type).sort()).toEqual([
      'admin_claim.membership_check_read',
      'admin_claim.membership_check_rejected',
      'admin_claim.membership_checked',
      'admin_claim.membership_checked',
    ]);
    const serialized = JSON.stringify([lines, events]);
    // The planted values — the fee was paid ON the day of death, so `DEATH` is BOTH dates here.
    for (const planted of [DEATH, NOTE, NAME, '2026-05', PAID.same_day]) {
      expect(serialized, planted).not.toContain(planted);
    }
    // ⚠ The control that makes the search meaningful: the same values ARE reachable by this test.
    expect(JSON.stringify(j(await client.inject({ method: 'GET', url: url(w) })))).toContain(DEATH);
    // The success line carries the ids and the codes.
    expect(auditsFor('admin_claim.membership_checked', w.claimCaseId)[0]!.context).toEqual({
      claim_case_id: w.claimCaseId,
      check_id: j(r1).check_id,
      death_certificate_review_id: rid,
      fee_receipt_id: w.receiptId,
      fee_outcome: 'same_day',
      fee_date_source: 'recorded', // Story 6.39a — AC5 kind (ii)
      fee_bank_date_id: null, // Story 6.39a — AC5 kind (ii) (code review 2026-11-27: the record considered — ⛔ one here)
      // ⭐ Story 6.39b (DL7, AC4) — the expected edit to this pin: the wait's outcome, length and lock-in event; ⛔ a date.
      joining_wait_outcome: 'within_wait',
      lapse_outcome: 'not_lapsed', // Story 6.39c — the outcome and the event id, ⛔ a date
      grace_expired_event_id: null,
      lapse_date_source: 'recorded', // Story 6.39d — a code
      joining_wait_days: FIXTURE_JOINING_WAIT_DAYS,
      lock_in_entered_event_id: await lockInEventId(w),
      identity_required: true,
      identity_outcome: 'not_confirmed',
      identity_reason: 'name_differs',
      superseded_check_id: null,
    });
  });

  // ── AC10 — who ──────────────────────────────────────────────────────────────────────────────────────────────

  it.each([
    ['verifier', 'district'],
    ['pariwar_admin', 'pariwar'],
    ['helpline_operator', 'pariwar'],
  ] as const)('⭐ AC10 — a %s is 403 on BOTH routes (⛔ read of the date, ⛔ write)', async (role, dim) => {
    const w = await world();
    const { client } = await actor(w.pariwarId, role, dim, dim === 'district' ? w.district : w.pariwarId, 'Someone Else');
    expect((await client.inject({ method: 'GET', url: url(w) })).statusCode).toBe(403);
    expect((await client.inject({ method: 'POST', url: url(w), payload: await body(w) })).statusCode).toBe(403);
    expect(await checks(w)).toEqual([]);
    expect(auditsFor('admin_claim.membership_check_read', w.claimCaseId)).toEqual([]);
  });

  it('⭐ AC10 — a District Admin of ANOTHER district is 403 on both routes; the claim’s OWN District Admin is not (the positive control)', async () => {
    const w = await world();
    const other = await actor(w.pariwarId, 'district_admin', 'district', `D-OTHER-${randomUUID().slice(0, 8)}`, 'Other District Admin');
    expect((await other.client.inject({ method: 'GET', url: url(w) })).statusCode).toBe(403);
    expect((await other.client.inject({ method: 'POST', url: url(w), payload: await body(w) })).statusCode).toBe(403);
    expect(await checks(w)).toEqual([]);
    const own = await da(w);
    expect((await own.client.inject({ method: 'GET', url: url(w) })).statusCode).toBe(200);
    expect((await own.client.inject({ method: 'POST', url: url(w), payload: await body(w) })).statusCode).toBe(201);
  });

  it('a District Admin of ANOTHER Pariwar cannot reach the claim (403 / 404 — ⛔ existence leaked, ⛔ write)', async () => {
    const w = await world();
    const x = await world();
    const { client } = await da(x);
    for (const method of ['GET', 'POST'] as const) {
      const res = await client.inject({
        method,
        url: `/api/v1/p/${x.pariwarId}/admin/claims/${w.claimCaseId}/membership-check`,
        ...(method === 'POST' ? { payload: { expected_live_review_id: randomUUID(), expected_live_check_id: null, expected_fee_bank_date_id: null, identity_outcome: 'confirmed' } } : {}),
      });
      expect([403, 404], `${method}: ${res.body}`).toContain(res.statusCode);
    }
    expect(await checks(w)).toEqual([]);
  });
});
