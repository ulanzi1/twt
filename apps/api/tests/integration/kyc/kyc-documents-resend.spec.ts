// Story 3.16a (Task 3.4; AC 5, AC 6, AC 10; DL4, DL9; I2, I5, I6) — a JOINED member whose photos staff could not read sends them
// again, over HTTP: the gate's `'resend'` mode on consent / status / upload, the NEW `POST …/kyc/documents/resend`, the signup
// submit refusing it, one set at a time, the refusals' codes per route, the identity left untouched, the notice's `resend` end to
// end, and two concurrent re-sends. Live DB, in-memory object store; every member its own Pariwar.

import { randomUUID } from 'node:crypto';

import { claim, ids, member as memberDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { PARIWAR_SELECT_TYP, SIGNUP_CONTINUATION_TYP } from '../../../src/plugins/jwt/index.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { jpegWithGps, memberInject, multipart, rows } from '../memorial/_fixture.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const BASE = '/api/v1/member/kyc/documents';
const NOTICE = '/api/v1/member/identity-check-notice';
const KINDS = ['pan_card', 'aadhaar_masked', 'selfie'] as const;
const STAFF = randomUUID();

interface Member {
  readonly memberId: string;
  readonly pariwarId: string;
  readonly token: string;
}

async function inScope<T>(t: TestApp, pariwarId: string, fn: (s: Awaited<ReturnType<typeof openScopeTx>>) => Promise<T>): Promise<T> {
  const s = await openScopeTx(t.deps, pariwarId);
  try {
    const out = await fn(s);
    await closeScopeTx(s, true);
    return out;
  } catch (err) {
    await closeScopeTx(s, false);
    throw err;
  }
}

const consent = (t: TestApp, m: Member) => memberInject(t, 'POST', `${BASE}/consent`, { payload: { locale: 'hi' }, token: m.token });
const status = (t: TestApp, m: Member) => memberInject(t, 'GET', BASE, { token: m.token });
const submit = (t: TestApp, m: Member) => memberInject(t, 'POST', `${BASE}/submit`, { payload: { name: 'Sunita Devi', dob: '1980-01-18' }, token: m.token });
const resend = (t: TestApp, m: Member) => memberInject(t, 'POST', `${BASE}/resend`, { payload: {}, token: m.token });
const notice = (t: TestApp, m: Member) => memberInject(t, 'GET', NOTICE, { token: m.token });
async function upload(t: TestApp, m: Member, kind: string): Promise<{ status: number; body: Record<string, unknown> }> {
  const { body, ct } = multipart([{ kind: 'file', name: 'file', filename: 'photo.jpg', contentType: 'image/jpeg', bytes: jpegWithGps() }]);
  const r = await memberInject(t, 'POST', `${BASE}?kind=${kind}`, { payload: body, token: m.token, headers: { 'content-type': ct, 'idempotency-key': randomUUID() } });
  return { status: r.status, body: r.body };
}
const errCode = (r: { body: Record<string, unknown> }) => (r.body.error as { code?: string } | undefined)?.code;
async function sendAll(t: TestApp, m: Member): Promise<void> {
  for (const kind of KINDS) expect((await upload(t, m, kind)).status, kind).toBe(201);
}

/** A member who JOINED with photos (Story 3.16's real routes), paid (`lock-in`), and — unless `review: false` — whose photos staff found unreadable. */
async function joined(t: TestApp, opts: { reason?: 'documents_unreadable' | 'photo_does_not_match'; review?: boolean } = {}): Promise<Member & { setId: string }> {
  const memberId = randomUUID();
  const pariwarId = randomUUID();
  const m: Member = { memberId, pariwarId, token: signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS) };
  await inScope(t, pariwarId, (s) =>
    memberDomain.projectMemberState(s.client, {
      memberId: ids.memberId(memberId),
      pariwarId: ids.pariwarId(pariwarId),
      eventType: 'member.signup_initiated',
      payload: { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' },
      actorId: memberId,
    }),
  );
  await consent(t, m);
  await sendAll(t, m);
  expect((await submit(t, m)).status).toBe(200);
  await inScope(t, pariwarId, (s) =>
    memberDomain.projectMemberState(s.client, {
      memberId: ids.memberId(memberId),
      pariwarId: ids.pariwarId(pariwarId),
      eventType: 'member.vyawastha_shulk_paid',
      payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'vyawastha_shulk_paid', actor: 'member', utr: `UTR-${randomUUID()}`, amount_inr: 100 } as never,
      actorId: memberId,
    }),
  );
  const setId = (await currentSetId(t, m))!;
  if (opts.review !== false) await review(t, m, setId, opts.reason ?? 'documents_unreadable');
  return { ...m, setId };
}

async function review(t: TestApp, m: Member, setId: string, reason: 'documents_unreadable' | 'photo_does_not_match' = 'documents_unreadable'): Promise<void> {
  await inScope(t, m.pariwarId, (s) =>
    memberDomain.recordIdentityValidation(s.client, {
      outcome: 'not_confirmed',
      evidenceKind: 'uploaded_documents',
      documentKind: null,
      notConfirmedReason: reason,
      noteCiphertext: 'enc:v1:note',
      actorId: STAFF,
      actorDisplay: 'Asha District Admin',
      route: 'uploaded_documents',
      reviewedSetId: setId,
      pariwarId: ids.pariwarId(m.pariwarId),
      memberId: ids.memberId(m.memberId),
    }),
  );
}

async function currentSetId(t: TestApp, m: Member): Promise<string | null> {
  const r = await rows<{ set_id: string }>(
    t,
    `SELECT set_id FROM member_identity_document_sets WHERE pariwar_id = $1 AND submitted_at IS NOT NULL AND superseded_at IS NULL`,
    [m.pariwarId],
  );
  return r[0]?.set_id ?? null;
}

async function identity(t: TestApp, m: Member) {
  const kycRow = await rows<Record<string, unknown>>(
    t,
    `SELECT name_ciphertext, dob_ciphertext, verification_strength::text AS strength, trustee_verified, source::text AS source, updated_at FROM member_kyc_profiles WHERE pariwar_id = $1`,
    [m.pariwarId],
  );
  const events = await rows<{ n: number }>(t, `SELECT count(*)::int AS n FROM events_log WHERE pariwar_id = $1 AND stream_id = $2`, [m.pariwarId, m.memberId]);
  const state = await rows<{ state: string }>(t, `SELECT state::text AS state FROM members WHERE member_id = $1`, [m.memberId]);
  const standing = await inScope(t, m.pariwarId, (s) => claim.readDeceasedKycStanding(s.tx, ids.pariwarId(m.pariwarId), ids.memberId(m.memberId)));
  return { kyc: kycRow[0], events: events[0]!.n, state: state[0]!.state, standing };
}

async function fileClaim(t: TestApp, m: Member): Promise<void> {
  await inScope(t, m.pariwarId, (s) =>
    claim.projectClaimState(s.client, {
      claimCaseId: ids.claimId(randomUUID()),
      pariwarId: ids.pariwarId(m.pariwarId),
      deceasedMemberId: ids.memberId(m.memberId),
      intakeChannels: ['helpline'],
      claimantActorId: null,
      eventType: 'claim.intake_initiated' as never,
      payload: { from_state: null, to_state: 'intake_pending', trigger: 'seed', actor: 'system', deceased_member_id: m.memberId, intake_channel: 'helpline', claimant_actor_id: null } as never,
      actorId: null,
    }),
  );
}

describe.skipIf(!hasDatabase)('Story 3.16a — the re-send over HTTP (live DB)', { timeout: 60000 }, () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(async () => {
    await teardown(t);
  });

  it('⭐ AC 5 (b) / AC 6 — a resend-eligible member: consent REUSED (⛔ a new row), status and upload work, the signup submit is refused, the resend supersedes in ONE go — and the identity, the lifecycle and 6.39’s reading are untouched', async () => {
    const m = await joined(t);
    const before = await identity(t, m);
    const consentsBefore = await rows<{ n: number }>(t, `SELECT count(*)::int AS n FROM consent_records WHERE pariwar_id = $1`, [m.pariwarId]);
    expect((await consent(t, m)).status).toBe(200);
    expect((await rows<{ n: number }>(t, `SELECT count(*)::int AS n FROM consent_records WHERE pariwar_id = $1`, [m.pariwarId]))[0]!.n).toBe(consentsBefore[0]!.n);
    expect((await status(t, m)).body).toEqual({ held: [], consent_current: true, from_field_worker: null });
    await sendAll(t, m);
    expect((await status(t, m)).body).toEqual({ held: [...KINDS], consent_current: true, from_field_worker: null });
    const signup = await submit(t, m);
    expect(signup.status).toBe(409);
    expect(errCode(signup)).toBe('kyc.not_pending');
    const r = await resend(t, m);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.body).toEqual({ held: [], consent_current: true, from_field_worker: null });
    const sets = await rows<{ set_id: string; current: boolean }>(
      t,
      `SELECT set_id, (submitted_at IS NOT NULL AND superseded_at IS NULL) AS current FROM member_identity_document_sets WHERE pariwar_id = $1 ORDER BY created_at`,
      [m.pariwarId],
    );
    expect(sets.map((s) => s.current)).toEqual([false, true]);
    expect(sets[0]!.set_id).toBe(m.setId);
    expect(await identity(t, m)).toEqual(before); // ⛔ event, ⛔ KYC write (name, date, strength, verified), the same 6.39 standing
    expect(t.auditSink.ofType('member_kyc.documents_resent').filter((e) => e.actorId === m.memberId)).toHaveLength(1);
  });

  it('⭐ AC 5 (c) — missing a photo ⇒ 409 `kyc_documents.incomplete` with `details.missing`, and the current set is NOT superseded', async () => {
    const m = await joined(t);
    expect((await upload(t, m, 'pan_card')).status).toBe(201);
    const r = await resend(t, m);
    expect(r.status).toBe(409);
    expect(errCode(r)).toBe('kyc_documents.incomplete');
    expect((r.body.error as { details?: unknown }).details).toEqual({ missing: ['aadhaar_masked', 'selfie'] });
    expect(await currentSetId(t, m)).toBe(m.setId);
  });

  it('⭐ AC 5 (d) / AC 10 — one set at a time: a second resend while the first awaits review ⇒ 409 `kyc.not_pending`; the notice goes `available` → `sent` → (staff find it unreadable again) `available`', async () => {
    const m = await joined(t);
    expect((await notice(t, m)).body).toEqual({ notice: { reason: 'documents_unreadable', resend: 'available' }, waiting: false });
    await sendAll(t, m);
    expect((await resend(t, m)).status).toBe(200);
    expect((await notice(t, m)).body).toEqual({ notice: { reason: 'documents_unreadable', resend: 'sent' }, waiting: false });
    for (const r of [await resend(t, m), await consent(t, m), await status(t, m), await upload(t, m, 'pan_card')]) {
      expect(r.status).toBe(409);
      expect(errCode(r)).toBe('kyc.not_pending');
    }
    await review(t, m, (await currentSetId(t, m))!);
    expect((await notice(t, m)).body).toEqual({ notice: { reason: 'documents_unreadable', resend: 'available' }, waiting: false });
    expect((await status(t, m)).status).toBe(200);
  });

  it('⭐ AC 5 (e) — every population DL3 refuses gets the SAME 409 `kyc.not_pending` on consent, status, upload and resend', async () => {
    const other = await joined(t, { reason: 'photo_does_not_match' });
    const unreviewed = await joined(t, { review: false });
    const verified = await joined(t);
    await inScope(t, verified.pariwarId, (s) =>
      s.client.query(`UPDATE member_kyc_profiles SET trustee_verified = true WHERE member_id = $1`, [verified.memberId]),
    );
    for (const [label, m] of [['another reason', other], ['never reviewed', unreviewed], ['verified', verified]] as const) {
      for (const r of [await consent(t, m), await status(t, m), await upload(t, m, 'pan_card'), await resend(t, m)]) {
        expect(r.status, label).toBe(409);
        expect(errCode(r), label).toBe('kyc.not_pending');
      }
    }
    // the control: the same set-up with "could not be read" is admitted
    const ok = await joined(t);
    expect((await status(t, ok)).status).toBe(200);
  });

  it('⭐ AC 5 (e) — a `pending-kyc` person on resend ⇒ 409 `kyc.not_pending` (they use Story 3.16’s submit); a `pending-fee` person who already submitted ⇒ `kyc.not_pending` everywhere, as before', async () => {
    const memberId = randomUUID();
    const pariwarId = randomUUID();
    const m: Member = { memberId, pariwarId, token: signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS) };
    await inScope(t, pariwarId, (s) =>
      memberDomain.projectMemberState(s.client, {
        memberId: ids.memberId(memberId),
        pariwarId: ids.pariwarId(pariwarId),
        eventType: 'member.signup_initiated',
        payload: { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' },
        actorId: memberId,
      }),
    );
    await consent(t, m);
    await sendAll(t, m);
    const early = await resend(t, m);
    expect(early.status).toBe(409);
    expect(errCode(early)).toBe('kyc.not_pending');
    expect((await submit(t, m)).status).toBe(200); // the signup path, unchanged
    for (const r of [await consent(t, m), await status(t, m), await upload(t, m, 'pan_card'), await submit(t, m), await resend(t, m)]) {
      expect(errCode(r)).toBe('kyc.not_pending');
    }
  });

  it('⭐ AC 5 (e) — a death report on a joined member: `kyc_documents.not_available` on consent and resend (the intake lock), `kyc.not_pending` on status and upload (⛔ lock / the unlocked pre-check)', async () => {
    const m = await joined(t);
    await fileClaim(t, m);
    for (const r of [await consent(t, m), await resend(t, m)]) expect(errCode(r)).toBe('kyc_documents.not_available');
    for (const r of [await status(t, m), await upload(t, m, 'pan_card')]) expect(errCode(r)).toBe('kyc.not_pending');
    expect((await notice(t, m)).body).toEqual({ notice: null, waiting: false });
  });

  it('⭐ AC 5 (e) / AC 10 (PQ5 A) — the fallback seam CLOSED ⇒ `kyc.manual_fallback_disabled` for a joined member on every route, and the notice offers no re-send', async () => {
    const off = await createTestApp();
    try {
      const m = await joined(off);
      expect((await notice(off, m)).body).toEqual({ notice: { reason: 'documents_unreadable', resend: 'available' }, waiting: false });
      (off.deps.config.digilocker as { manualFallbackEnabled: boolean }).manualFallbackEnabled = false;
      for (const r of [await consent(off, m), await status(off, m), await upload(off, m, 'pan_card'), await resend(off, m)]) {
        expect(errCode(r)).toBe('kyc.manual_fallback_disabled');
      }
      expect((await notice(off, m)).body).toEqual({ notice: { reason: 'documents_unreadable', resend: null }, waiting: false });
    } finally {
      await teardown(off);
    }
  });

  it('⭐ AC 10 — photos sent BEFORE the switch closed stay `sent`', async () => {
    const off = await createTestApp();
    try {
      const m = await joined(off);
      await sendAll(off, m);
      expect((await resend(off, m)).status).toBe(200);
      (off.deps.config.digilocker as { manualFallbackEnabled: boolean }).manualFallbackEnabled = false;
      expect((await notice(off, m)).body).toEqual({ notice: { reason: 'documents_unreadable', resend: 'sent' }, waiting: false });
    } finally {
      await teardown(off);
    }
  });

  it('⭐ AC 5 (f) — two concurrent resends: exactly one 200 and one 409, ⛔ a 500 (the intake lock)', async () => {
    const m = await joined(t);
    await sendAll(t, m);
    const [a, b] = await Promise.all([resend(t, m), resend(t, m)]);
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(errCode(a.status === 409 ? a : b)).toBe('kyc.not_pending');
    const current = await rows<{ n: number }>(
      t,
      `SELECT count(*)::int AS n FROM member_identity_document_sets WHERE pariwar_id = $1 AND submitted_at IS NOT NULL AND superseded_at IS NULL`,
      [m.pariwarId],
    );
    expect(current[0]!.n).toBe(1);
  });

  it('AC 5 (g) — the resend route is a member-session route: ⛔ token ⇒ 401', async () => {
    const r = await t.app.inject({ method: 'POST', url: `${BASE}/resend`, payload: {}, headers: { origin: 'http://localhost:3001' } });
    expect(r.statusCode).toBe(401);
  });

  it('⭐ code review P4 (round 2) / checklist 3 — the resend route admits ONLY a member access token: a sign-up continuation or a Pariwar-select token that carries THIS member and Pariwar, a tampered access token and a garbage bearer are each 401 `auth.session_required` and supersede nothing (the control: the member’s own token is 200)', async () => {
    const m = await joined(t);
    await sendAll(t, m);
    const superseded = async () =>
      (await rows<{ n: number }>(t, `SELECT count(*)::int AS n FROM member_identity_document_sets WHERE pariwar_id = $1 AND superseded_at IS NOT NULL`, [m.pariwarId]))[0]!.n;
    const before = await superseded();
    // ⭐ The wrong-typed tokens carry the member id and the Pariwar: ⛔ a token with no `pariwar_id` is refused by `memberCtx` whatever its
    // type, which would leave the guard's `typ` check unproven. With these, only that check stands between them and the route.
    const signed = (typ: string, extra: Record<string, unknown>): string =>
      t.app.jwt.sign({ typ, sub: m.memberId, pariwar_id: m.pariwarId, device_id: 'test-device', ...extra } as never, { expiresIn: 900 });
    const wrong = {
      'a sign-up continuation naming this member and Pariwar': signed(SIGNUP_CONTINUATION_TYP, { intent: 'signup', jti: randomUUID() }),
      'a Pariwar-select token naming this member and Pariwar': signed(PARIWAR_SELECT_TYP, { jti: randomUUID() }),
      'a tampered access token': `${m.token.slice(0, -8)}AAAAAAAA`,
      'a garbage bearer': 'not-a-jwt',
    };
    expect(wrong['a tampered access token']).not.toBe(m.token);
    for (const [label, token] of Object.entries(wrong)) {
      const r = await memberInject(t, 'POST', `${BASE}/resend`, { payload: {}, token });
      expect([r.status, errCode(r)], label).toEqual([401, 'auth.session_required']);
    }
    expect(await superseded()).toBe(before);
    expect((await resend(t, m)).status).toBe(200);
    expect(await superseded()).toBe(before + 1);
  });
});
