// Story 3.16 (AC 9, AC 10; DL8, DL8a, DL9; I1, I6) — the staff review of uploaded photos over HTTP: the detail's photos, the
// audited 300 s link, the "Check the uploaded photos" form, the destroy act. Real routes, real sessions, real Postgres (the story's
// own container), each test its own Pariwar; the object store is the in-memory fake (its metadata, links and deletes recorded).

import { randomUUID } from 'node:crypto';

import { claim, encryption, ids, member as memberDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import * as memberAuthRepo from '../../../src/modules/auth/member/member-auth.repo.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { encryptIdentityDocumentKey, identityDocumentObjectKey } from '../../../src/modules/kyc-documents/crypto.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { FakeWebAuthnProvider } from '../_webauthn-fake.js';

type Client = ReturnType<typeof makeClient>;
type Json = Record<string, unknown>;
type Kind = 'pan_card' | 'aadhaar_masked' | 'selfie';
const KINDS: readonly Kind[] = ['pan_card', 'aadhaar_masked', 'selfie'];

describe.skipIf(!hasDatabase)('Story 3.16 — the staff review of uploaded photos — E2E', { timeout: 60000 }, () => {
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
    const email = `idr-${randomUUID()}@example.test`;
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

  async function actor(pariwarId: string, role: string, dim: string, value: string | null) {
    const { client, userId } = await authenticate('Asha (Staff)');
    await td.pool.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, $3, $4, $5)`, [
      userId,
      pariwarId,
      role,
      dim,
      value,
    ]);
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

  interface Seed {
    readonly pariwarId: string;
    readonly district: string;
    readonly memberId: string;
    readonly docs: Record<Kind, string>;
    readonly keys: Record<Kind, string>;
  }

  /**
   * A member who sent all three photos and submitted them: `lock-in` (awaiting a check) by default; `pending-fee` (not yet
   * joined); `confirmed` (trustee-verified); `terminated` (a moderation overlay). `submitted: false` leaves the set a DRAFT.
   */
  async function seedE(opts: { state?: 'lock-in' | 'pending-fee' | 'active'; confirmed?: boolean; terminated?: boolean; submitted?: boolean; posted?: boolean; pariwarId?: string; district?: string } = {}): Promise<Seed> {
    const pariwarId = opts.pariwarId ?? randomUUID();
    const district = opts.district ?? `D-${randomUUID().slice(0, 8)}`;
    const memberId = randomUUID();
    const docs = {} as Record<Kind, string>;
    const keys = {} as Record<Kind, string>;
    await inScope(pariwarId, async (s) => {
      const mid = ids.memberId(memberId);
      const pid = ids.pariwarId(pariwarId);
      const ev = (eventType: string, payload: Json) =>
        memberDomain.projectMemberState(s.client, { memberId: mid, pariwarId: pid, eventType: eventType as never, payload: payload as never, actorId: memberId });
      await ev('member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' });
      await ev('member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'documents_uploaded' });
      if ((opts.state ?? 'lock-in') !== 'pending-fee') {
        await ev('member.vyawastha_shulk_paid', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'vyawastha_shulk_paid', actor: 'member', utr: `UTR-${randomUUID()}`, amount_inr: 100 });
      }
      // Story 3.16 (AC 11, F18) — `active` is unreachable for real members today (row 3-14); the leg SEEDS `lock_in_expired`.
      if (opts.state === 'active') {
        await ev('member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'lock_in_expired', actor: 'system', kyc_verified: true });
      }
      await s.client.query(
        `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
         VALUES ($1, $2, $3, $4, 'documents_uploaded', 'manual', $5)`,
        [memberId, pariwarId, await encryption.encryptKycField('Sunita Devi', pariwarId, deps.encryption), await encryption.encryptKycField('1980-01-18', pariwarId, deps.encryption), opts.confirmed === true],
      );
      if (opts.posted !== false) {
        await s.client.query(
          `INSERT INTO member_postings (member_id, pariwar_id, district, is_retirement, created_at) VALUES ($1, $2, $3, false, now() - interval '1 minute')`,
          [memberId, pariwarId, district],
        );
      }
      const set = await s.client.query<{ set_id: string }>(
        `INSERT INTO member_identity_document_sets (pariwar_id, member_id, submitted_at) VALUES ($1, $2, $3) RETURNING set_id`,
        [pariwarId, memberId, opts.submitted === false ? null : new Date()],
      );
      for (const kind of KINDS) {
        const documentId = randomUUID();
        const key = identityDocumentObjectKey(pariwarId, memberId, documentId);
        await s.client.query(
          `INSERT INTO member_identity_documents (document_id, pariwar_id, member_id, set_id, kind, storage_object_key_ciphertext, byte_size)
           VALUES ($1, $2, $3, $4, $5, $6, 100)`,
          [documentId, pariwarId, memberId, set.rows[0]!.set_id, kind, await encryptIdentityDocumentKey(key, pariwarId, deps.encryption)],
        );
        await td.identityDocumentStorage.put(key, new Uint8Array([0xff, 0xd8, 0xff]), { contentType: 'image/jpeg' });
        docs[kind] = documentId;
        keys[kind] = key;
      }
    });
    if (opts.terminated === true) {
      await inScope(pariwarId, async (s) => {
        const v = Number(((await s.client.query(`SELECT max(event_version)::int AS v FROM events_log WHERE stream_id = $1`, [memberId])).rows[0] as { v: number }).v);
        for (const [i, type] of ['member.moderation.suspended', 'member.moderation.terminated'].entries()) {
          await s.client.query(
            `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id) VALUES ($1, $2, '{}'::jsonb, $3, NULL, $4)`,
            [memberId, type, v + 1 + i, pariwarId],
          );
        }
      });
    }
    return { pariwarId, district, memberId, docs, keys };
  }

  async function fileClaim(w: { pariwarId: string; memberId: string }) {
    await inScope(w.pariwarId, (s) =>
      claim.projectClaimState(s.client, {
        claimCaseId: ids.claimId(randomUUID()),
        pariwarId: ids.pariwarId(w.pariwarId),
        deceasedMemberId: ids.memberId(w.memberId),
        intakeChannels: ['helpline'],
        claimantActorId: null,
        eventType: 'claim.intake_initiated' as never,
        payload: { from_state: null, to_state: 'intake_pending', trigger: 'seed', actor: 'system', deceased_member_id: w.memberId, intake_channel: 'helpline', claimant_actor_id: null } as never,
        actorId: null,
      }),
    );
  }

  const base = (w: { pariwarId: string }) => `/api/v1/p/${w.pariwarId}/admin/members`;
  const detailUrl = (w: Seed) => `${base(w)}/${w.memberId}/identity-check`;
  const linkUrl = (w: Seed, documentId: string) => `${base(w)}/${w.memberId}/identity-check/documents/${documentId}`;
  const reviewUrl = (w: Seed) => `${base(w)}/${w.memberId}/identity-check/documents-review`;
  const destroyUrl = (w: Seed) => `${base(w)}/${w.memberId}/identity-check/aadhaar-destroy`;
  const j = (r: { json(): unknown }) => r.json() as Json;
  const errCode = (b: Json) => String((b.error as Json | undefined)?.code);
  const post = (client: Client, url: string, payload: Json, key: string | null = randomUUID()) =>
    client.inject({ method: 'POST', url, payload, headers: key === null ? {} : { 'idempotency-key': key } });
  const pa = (w: Seed) => actor(w.pariwarId, 'pariwar_admin', 'pariwar', w.pariwarId);
  const da = (w: Seed) => actor(w.pariwarId, 'district_admin', 'district', w.district);
  const persisted = async (type: string, memberId: string) =>
    (await td.pool.query(`SELECT action FROM audit_log_entries WHERE action = $1 AND resource_locator = $2`, [type, `member:${memberId}`])).rows;
  const docRow = async (documentId: string) =>
    (await td.pool.query(`SELECT * FROM member_identity_documents WHERE document_id = $1`, [documentId])).rows[0] as Json;
  async function withAuditWriteFailing<T>(fn: () => Promise<T>): Promise<T> {
    const real = deps.servicePool;
    (deps as { servicePool: unknown }).servicePool = {
      query: () => Promise.reject(new Error('audit store down')),
      connect: () => Promise.reject(new Error('audit store down')),
    };
    try {
      return await fn();
    } finally {
      (deps as { servicePool: unknown }).servicePool = real;
    }
  }

  // ── AC 9 — the detail ─────────────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 9 — an awaited E member: the three held photos listed (⛔ bytes, ⛔ keys) and `documents_reviewable`; the queue says "documents"', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const d = j(await client.inject({ method: 'GET', url: detailUrl(w) }));
    expect(d.documents_reviewable).toBe(true);
    const docs = d.documents as Json[];
    expect(docs.map((x) => x.kind).sort()).toEqual([...KINDS].sort());
    expect(Object.keys(docs[0]!).sort()).toEqual(['captured_at', 'document_id', 'kind']);
    expect(JSON.stringify(d)).not.toContain('identity-documents/');
    const q = j(await client.inject({ method: 'GET', url: `${base(w)}/identity-checks` }));
    expect((q.entries as Json[]).find((e) => e.member_id === w.memberId)?.route).toBe('documents');
  });

  it('⭐ AC 9 / DL8a — a CONFIRMED member’s held photos are listed (⛔ reviewable); a `pending-fee` person’s are listed for a Pariwar Admin', async () => {
    const confirmed = await seedE({ confirmed: true });
    const { client } = await da(confirmed);
    const d = j(await client.inject({ method: 'GET', url: detailUrl(confirmed) }));
    expect((d.documents as Json[]).length).toBe(3);
    expect(d.documents_reviewable).toBe(false);
    const pending = await seedE({ state: 'pending-fee', posted: false });
    const { client: p } = await pa(pending);
    const pd = j(await p.inject({ method: 'GET', url: detailUrl(pending) }));
    expect((pd.documents as Json[]).length).toBe(3);
    expect(pd.documents_reviewable).toBe(false);
  });

  it('⭐ AC 9 — under a standing death report the detail lists the AADHAAR photo only', async () => {
    const w = await seedE();
    await fileClaim(w);
    const { client } = await da(w);
    const d = j(await client.inject({ method: 'GET', url: detailUrl(w) }));
    expect((d.documents as Json[]).map((x) => x.kind)).toEqual(['aadhaar_masked']);
    expect(d.documents_reviewable).toBe(false);
  });

  // ── AC 9 — the photo link ─────────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 9 / I6 — a link: 300 s, ⛔ cached, ONE persisted audit line written BEFORE it; a CONFIRMED member’s photo too', async () => {
    const w = await seedE({ confirmed: true });
    const { client } = await da(w);
    const before = td.identityDocumentStorage.signedUrlCalls.length;
    const r = await client.inject({ method: 'GET', url: linkUrl(w, w.docs.pan_card) });
    expect(r.statusCode, r.body).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    const body = j(r);
    expect(Object.keys(body).sort()).toEqual(['expires_at', 'url']);
    expect(td.identityDocumentStorage.signedUrlCalls.slice(before)).toEqual([{ key: w.keys.pan_card, ttlSeconds: 300 }]);
    expect(new Date(String(body.expires_at)).getTime() - Date.now()).toBeGreaterThan(290_000);
    expect(await persisted('admin_identity_check.identity_document_viewed', w.memberId)).toHaveLength(1);
  });

  it('⭐ AC 9 — a failed audit write mints NO link: 503, `signedReadUrl` never called', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const before = td.identityDocumentStorage.signedUrlCalls.length;
    const r = await withAuditWriteFailing(() => client.inject({ method: 'GET', url: linkUrl(w, w.docs.selfie) }));
    expect(r.statusCode).toBe(503);
    expect(errCode(j(r))).toBe('identity_validation.audit_unavailable');
    expect(td.identityDocumentStorage.signedUrlCalls.length).toBe(before);
  });

  it('⭐ AC 9 — 404 for a destroyed copy, a DRAFT copy, another member’s photo id, another Pariwar’s photo', async () => {
    const w = await seedE();
    await td.pool.query(`UPDATE member_identity_documents SET destroyed_at = now(), destroyed_reason = 'erased' WHERE document_id = $1`, [w.docs.selfie]);
    const draft = await seedE({ submitted: false, pariwarId: w.pariwarId, district: w.district });
    const other = await seedE({ pariwarId: w.pariwarId, district: w.district });
    const elsewhere = await seedE();
    const { client } = await da(w);
    for (const [label, url] of [
      ['destroyed', linkUrl(w, w.docs.selfie)],
      ['draft', linkUrl(draft, draft.docs.pan_card)],
      ['another member’s id', linkUrl(w, other.docs.pan_card)],
      ['another Pariwar’s', `${base(w)}/${w.memberId}/identity-check/documents/${elsewhere.docs.pan_card}`],
    ] as const) {
      const r = await client.inject({ method: 'GET', url });
      expect(r.statusCode, `${label}: ${r.body}`).toBe(404);
    }
  });

  it('⭐ AC 9 / `-531` Q4 A — under a death report: the PAN and the selfie are the generic 409 `not_eligible` (the audit keeps `death_reported`); the Aadhaar photo is served', async () => {
    const w = await seedE();
    await fileClaim(w);
    const { client } = await da(w);
    for (const kind of ['pan_card', 'selfie'] as const) {
      const r = await client.inject({ method: 'GET', url: linkUrl(w, w.docs[kind]) });
      expect(r.statusCode).toBe(409);
      expect(errCode(j(r))).toBe('identity_validation.not_eligible');
      expect(r.body).not.toMatch(/died|death|claim/i);
    }
    const reasons = td.auditSink
      .ofType('admin_identity_check.identity_document_view_rejected')
      .filter((e) => (e.context as Json).member_id === w.memberId)
      .map((e) => (e.context as Json).reason);
    expect(reasons).toEqual(['death_reported', 'death_reported']);
    expect((await client.inject({ method: 'GET', url: linkUrl(w, w.docs.aadhaar_masked) })).statusCode).toBe(200);
  });

  // ── AC 9 — the "Check the uploaded photos" form ───────────────────────────────────────────────────────────────────────

  it('⭐ AC 9 — the E form confirms (201, `trustee_verified`, the record `uploaded_documents` / ⛔ document); a replay returns it; the audit line names the evidence', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const key = randomUUID();
    const r = await post(client, reviewUrl(w), { outcome: 'confirmed' }, key);
    expect(r.statusCode, r.body).toBe(201);
    const again = await post(client, reviewUrl(w), { outcome: 'confirmed' }, key);
    expect(again.statusCode).toBe(200);
    expect(j(again)).toEqual(j(r));
    const v = (await td.pool.query(`SELECT evidence_kind, document_kind FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows;
    expect(v).toEqual([{ evidence_kind: 'uploaded_documents', document_kind: null }]);
    const kycRow = (await td.pool.query(`SELECT trustee_verified FROM member_kyc_profiles WHERE member_id = $1`, [w.memberId])).rows[0];
    expect(kycRow).toEqual({ trustee_verified: true });
    const line = td.auditSink.ofType('admin_identity_check.identity_check_recorded').find((e) => (e.context as Json).member_id === w.memberId);
    expect((line?.context as Json).evidence_kind).toBe('uploaded_documents');
  });

  it('⭐ AC 9 — "could not be read" is recorded with its note; "whole number" is refused on the form (400 — Zod, the destroy act’s alone)', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const r = await post(client, reviewUrl(w), { outcome: 'not_confirmed', not_confirmed_reason: 'documents_unreadable', note: 'Blurred' });
    expect(r.statusCode, r.body).toBe(201);
    const bad = await post(client, reviewUrl(w), { outcome: 'not_confirmed', not_confirmed_reason: 'aadhaar_number_visible', note: 'x' });
    expect(bad.statusCode).toBe(400);
  });

  it('⭐ AC 9 — the form is refused once NOT reviewable (the Aadhaar photo gone): 400 `invalid_shape`, ⛔ record', async () => {
    const w = await seedE();
    await td.pool.query(`UPDATE member_identity_documents SET destroyed_at = now(), destroyed_reason = 'erased' WHERE document_id = $1`, [w.docs.aadhaar_masked]);
    const { client } = await da(w);
    expect(j(await client.inject({ method: 'GET', url: detailUrl(w) })).documents_reviewable).toBe(false);
    const r = await post(client, reviewUrl(w), { outcome: 'confirmed' });
    expect(r.statusCode).toBe(400);
    expect(errCode(j(r))).toBe('identity_validation.invalid_shape');
    expect((await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows).toHaveLength(0);
  });

  it('⭐ AC 8 / DL2 (h) — 3.13’s A route REFUSES `uploaded_documents` and both upload-only reasons (400 `invalid_shape`)', async () => {
    const w = await seedE();
    const { client } = await da(w);
    for (const body of [
      { outcome: 'confirmed', evidence_kind: 'uploaded_documents' },
      { outcome: 'not_confirmed', evidence_kind: 'uploaded_documents', not_confirmed_reason: 'documents_unreadable', note: 'x' },
      { outcome: 'not_confirmed', evidence_kind: 'uploaded_documents', not_confirmed_reason: 'aadhaar_number_visible', note: 'x' },
    ]) {
      const r = await post(client, detailUrl(w), body);
      expect(r.statusCode, JSON.stringify(body)).toBe(400);
      expect(errCode(j(r))).toBe('identity_validation.invalid_shape');
    }
  });

  it('⭐ AC 9 / I6 — a verifier and a helpline operator are refused the detail, the photo, the form and the destroy act (403) and keep the queue', async () => {
    const w = await seedE();
    for (const role of ['verifier', 'helpline_operator']) {
      const { client } = await actor(w.pariwarId, role, 'district', w.district);
      for (const [label, r] of [
        ['detail', await client.inject({ method: 'GET', url: detailUrl(w) })],
        ['photo', await client.inject({ method: 'GET', url: linkUrl(w, w.docs.pan_card) })],
        ['form', await post(client, reviewUrl(w), { outcome: 'confirmed' })],
        ['destroy', await post(client, destroyUrl(w), { note: 'x' })],
      ] as const) {
        expect(r.statusCode, `${role} ${label}`).toBe(403);
      }
      expect((await client.inject({ method: 'GET', url: `${base(w)}/identity-checks` })).statusCode).toBe(200);
    }
  });

  // ── AC 10 — the destroy act ───────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 10 — awaiting a check: destroyed, the object deleted, 3.13’s record written + the marker event; the member is told "whole number"', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const key = randomUUID();
    const r = await post(client, destroyUrl(w), { note: 'Showed all twelve digits' }, key);
    expect(r.statusCode, r.body).toBe(200);
    expect(j(r)).toEqual({ document_id: w.docs.aadhaar_masked, record_written: true, object_deleted: true });
    const row = await docRow(w.docs.aadhaar_masked);
    expect(row).toMatchObject({ destroyed_reason: 'aadhaar_number_visible', storage_object_key_ciphertext: null });
    expect(row.object_deleted_at).not.toBeNull();
    expect(td.identityDocumentStorage.store.has(w.keys.aadhaar_masked)).toBe(false);
    expect(td.identityDocumentStorage.store.has(w.keys.pan_card)).toBe(true);
    const v = (await td.pool.query(`SELECT outcome, evidence_kind, not_confirmed_reason FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows;
    expect(v).toEqual([{ outcome: 'not_confirmed', evidence_kind: 'uploaded_documents', not_confirmed_reason: 'aadhaar_number_visible' }]);
    const events = (await td.pool.query(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [w.memberId])).rows.map((x) => x.event_type);
    expect(events).toContain('member.identity_validation_recorded');
    const token = signAccessToken(app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 15 * 60 * 1000);
    const notice = await app.inject({ method: 'GET', url: '/api/v1/member/identity-check-notice', headers: { authorization: `Bearer ${token}`, origin: 'http://localhost:3001' } });
    expect(j(notice)).toEqual({ notice: { reason: 'aadhaar_number_visible' } });
    expect(await persisted('admin_identity_check.identity_document_destroyed', w.memberId)).toHaveLength(1);
    // idempotent on the key; a second destroy finds no held Aadhaar photo (409)
    expect(j(await post(client, destroyUrl(w), { note: 'again' }, key))).toEqual(j(r));
    const second = await post(client, destroyUrl(w), { note: 'again' });
    expect(second.statusCode).toBe(409);
  });

  for (const [label, opts] of [
    ['a `pending-fee` person (a Pariwar Admin)', { state: 'pending-fee' as const, posted: false }],
    ['a confirmed member', { confirmed: true }],
    ['a terminated member', { terminated: true }],
  ] as const) {
    it(`⭐ AC 10 — ${label}: destroyed, ⛔ record, ⛔ marker, the notice unchanged`, async () => {
      const w = await seedE(opts);
      const { client } = 'posted' in opts ? await pa(w) : await da(w);
      const r = await post(client, destroyUrl(w), { note: 'Whole number' });
      expect(r.statusCode, r.body).toBe(200);
      expect(j(r)).toMatchObject({ record_written: false, object_deleted: true });
      expect((await docRow(w.docs.aadhaar_masked)).destroyed_reason).toBe('aadhaar_number_visible');
      expect((await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows).toHaveLength(0);
      const events = (await td.pool.query(`SELECT event_type FROM events_log WHERE stream_id = $1`, [w.memberId])).rows.map((x) => x.event_type);
      expect(events).not.toContain('member.identity_validation_recorded');
    });
  }

  it('⭐ AC 10 / `-531` Q4 A — ALLOWED under a standing death report: destroyed, ⛔ record, ⛔ marker, every other copy still held', async () => {
    const w = await seedE();
    await fileClaim(w);
    const { client } = await da(w);
    const r = await post(client, destroyUrl(w), { note: 'Whole number' });
    expect(r.statusCode, r.body).toBe(200);
    expect(j(r)).toMatchObject({ record_written: false });
    expect((await docRow(w.docs.pan_card)).destroyed_at).toBeNull();
    expect((await docRow(w.docs.selfie)).destroyed_at).toBeNull();
    expect((await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows).toHaveLength(0);
  });

  it('⭐ AC 10 — a District Admin cannot reach a `pending-fee` person with no posting (403 — fails closed); out of district 403', async () => {
    const w = await seedE({ state: 'pending-fee', posted: false });
    const { client } = await da(w);
    expect((await post(client, destroyUrl(w), { note: 'x' })).statusCode).toBe(403);
    const posted = await seedE();
    const { client: other } = await actor(posted.pariwarId, 'district_admin', 'district', `D-other-${randomUUID().slice(0, 6)}`);
    expect((await post(other, destroyUrl(posted), { note: 'x' })).statusCode).toBe(403);
    expect((await docRow(posted.docs.aadhaar_masked)).destroyed_at).toBeNull();
  });

  it('⭐ AC 10 — a storage failure after COMMIT: the destruction stands, `object_deleted: false`, the key kept for the sweep', async () => {
    const w = await seedE();
    const { client } = await da(w);
    td.identityDocumentStorage.fail.delete = true;
    try {
      const r = await post(client, destroyUrl(w), { note: 'Whole number' });
      expect(r.statusCode, r.body).toBe(200);
      expect(j(r)).toMatchObject({ object_deleted: false });
    } finally {
      td.identityDocumentStorage.fail.delete = false;
    }
    const row = await docRow(w.docs.aadhaar_masked);
    expect(row.destroyed_reason).toBe('aadhaar_number_visible');
    expect(row.object_deleted_at).toBeNull();
    expect(row.storage_object_key_ciphertext).not.toBeNull();
  });

  it('the destroy act needs its note (400) and an Idempotency-Key (400)', async () => {
    const w = await seedE();
    const { client } = await da(w);
    expect((await post(client, destroyUrl(w), {})).statusCode).toBe(400);
    expect((await post(client, destroyUrl(w), { note: 'x' }, null)).statusCode).toBe(400);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
  });

  // ── AC 11 / DL7 (b), (c) — the member leaves: withdrawal marks; both erasures mark AND delete after COMMIT ──
  async function memberCall(w: Seed, url: string, context: string, payload: Json) {
    await memberAuthRepo.insertElevation(td.pool, { memberId: w.memberId, actionContext: context, elevatedUntil: new Date(Date.now() + 5 * 60 * 1000) });
    const tok = signAccessToken(app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 15 * 60 * 1000);
    return app.inject({ method: 'POST', url, payload, headers: { origin: 'http://localhost:3001', authorization: `Bearer ${tok}` } });
  }
  const copies = async (w: Seed) =>
    (
      await td.pool.query<{ kind: string; destroyed_reason: string | null; object_deleted: boolean; key_kept: boolean }>(
        `SELECT kind, destroyed_reason, object_deleted_at IS NOT NULL AS object_deleted, storage_object_key_ciphertext IS NOT NULL AS key_kept
           FROM member_identity_documents WHERE member_id = $1 ORDER BY kind`,
        [w.memberId],
      )
    ).rows;
  const stored = (w: Seed) => KINDS.filter((k) => td.identityDocumentStorage.store.has(w.keys[k]));

  it('⭐ AC 11 (b) — a withdrawal marks every held copy `member_withdrew` IN its transaction; the OBJECTS are left to the sweep', async () => {
    const w = await seedE({ state: 'active' });
    const res = await memberCall(w, '/api/v1/member/withdrawal', 'withdrawal', { reasonCode: 'relocation' });
    expect(res.statusCode, res.body).toBe(200);
    const after = await copies(w);
    expect(after).toHaveLength(3);
    expect(after.every((c) => c.destroyed_reason === 'member_withdrew' && !c.object_deleted && c.key_kept)).toBe(true);
    expect(stored(w)).toEqual([...KINDS]); // ⛔ the withdrawal module reaches the storage port (AC 13 (c))
  });

  it('⭐ AC 11 (c) — the member’s own erasure (a `terminated` overlay — F17) marks every copy `erased`, then deletes each object after COMMIT', async () => {
    const w = await seedE({ terminated: true });
    const res = await memberCall(w, '/api/v1/member/rtbf', 'rtbf', {});
    expect(res.statusCode, res.body).toBe(200);
    const after = await copies(w);
    expect(after).toHaveLength(3);
    expect(after.every((c) => c.destroyed_reason === 'erased' && c.object_deleted && !c.key_kept)).toBe(true);
    expect(stored(w)).toEqual([]);
  });

  it('⭐ AC 11 (c) — an erasure whose object delete fails still stands: marked `erased`, the key kept for the sweep', async () => {
    const w = await seedE({ terminated: true });
    td.identityDocumentStorage.fail.delete = true;
    try {
      const res = await memberCall(w, '/api/v1/member/rtbf', 'rtbf', {});
      expect(res.statusCode, res.body).toBe(200);
    } finally {
      td.identityDocumentStorage.fail.delete = false;
    }
    const after = await copies(w);
    expect(after.every((c) => c.destroyed_reason === 'erased' && !c.object_deleted && c.key_kept)).toBe(true);
    expect(stored(w)).toEqual([...KINDS]);
  });

  it('⭐ AC 11 — under a standing death report a withdrawal and an erasure are refused (unchanged) — every copy stays held', async () => {
    const leaving = await seedE({ state: 'active' });
    await fileClaim(leaving);
    expect((await memberCall(leaving, '/api/v1/member/withdrawal', 'withdrawal', { reasonCode: 'relocation' })).statusCode).not.toBe(200);
    const erasing = await seedE({ terminated: true });
    await fileClaim(erasing);
    expect((await memberCall(erasing, '/api/v1/member/rtbf', 'rtbf', {})).statusCode).not.toBe(200);
    for (const w of [leaving, erasing]) {
      expect((await copies(w)).every((c) => c.destroyed_reason === null && c.key_kept)).toBe(true);
      expect(stored(w)).toEqual([...KINDS]);
    }
  });
});
