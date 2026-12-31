// Story 3.16 (AC 9, AC 10; DL8, DL8a, DL9; I1, I6) — the staff review of uploaded photos over HTTP: the detail's photos, the
// audited 300 s link, the "Check the uploaded photos" form, the destroy act. Real routes, real sessions, real Postgres (the story's
// own container), each test its own Pariwar; the object store is the in-memory fake (its metadata, links and deletes recorded).

import { randomUUID } from 'node:crypto';
import { PassThrough } from 'node:stream';

import { claim, encryption, ids, kyc, member as memberDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../../src/context.js';
import * as service from '../../../src/modules/auth/admin/admin-auth.service.js';
import * as memberAuthRepo from '../../../src/modules/auth/member/member-auth.repo.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { encryptIdentityDocumentKey, identityDocumentObjectKey } from '../../../src/modules/kyc-documents/crypto.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { buildServer } from '../../../src/server.js';
import { buildTestDeps, hasDatabase, makeClient, type TestDeps } from '../_setup.js';
import { failIntakeCommitOnce } from '../_commit-fault.js';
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
  let logged = '';
  const createdUserIds: string[] = [];

  beforeAll(async () => {
    fakeWebauthn = new FakeWebAuthnProvider();
    td = await buildTestDeps({ webauthn: fakeWebauthn });
    deps = td.deps;
    const logStream = new PassThrough();
    logStream.on('data', (chunk: Buffer) => (logged += chunk.toString('utf8')));
    app = await buildServer(deps, { logStream });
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

  async function actor(pariwarId: string, role: string, dim: string, value: string | null, displayName: string | null = 'Asha (Staff)') {
    const { client, userId } = await authenticate(displayName);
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
    /** Story 3.16a — the seeded set (the review names it, DL6). */
    readonly setId: string;
  }

  /**
   * Story 3.16a (AC 7, AC 8 — the FORCED edit, confined to this helper): the review now names the set staff saw (`set_id`) and the
   * destroy act the photo (`document_id`), both REQUIRED. A body that names neither gets the SEEDED member's set / Aadhaar photo, so
   * every 3.16 leg below sends what the admin would have sent and keeps its own assertions unchanged.
   */
  const seeded = new Map<string, { setId: string; aadhaarId: string }>();

  /**
   * A member who sent all three photos and submitted them: `lock-in` (awaiting a check) by default; `pending-fee` (not yet
   * joined); `confirmed` (trustee-verified); `terminated` (a moderation overlay). `submitted: false` leaves the set a DRAFT.
   */
  async function seedE(opts: { state?: 'lock-in' | 'pending-fee' | 'active'; confirmed?: boolean; terminated?: boolean; submitted?: boolean; posted?: boolean; pariwarId?: string; district?: string; unreadableKey?: Kind } = {}): Promise<Seed> {
    const pariwarId = opts.pariwarId ?? randomUUID();
    const district = opts.district ?? `D-${randomUUID().slice(0, 8)}`;
    const memberId = randomUUID();
    const docs = {} as Record<Kind, string>;
    const keys = {} as Record<Kind, string>;
    let setIdOut = '';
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
      setIdOut = set.rows[0]!.set_id;
      for (const kind of KINDS) {
        const documentId = randomUUID();
        const key = identityDocumentObjectKey(pariwarId, memberId, documentId);
        await s.client.query(
          `INSERT INTO member_identity_documents (document_id, pariwar_id, member_id, set_id, kind, storage_object_key_ciphertext, byte_size)
           VALUES ($1, $2, $3, $4, $5, $6, 100)`,
          [documentId, pariwarId, memberId, set.rows[0]!.set_id, kind, opts.unreadableKey === kind ? 'not-an-envelope' : await encryptIdentityDocumentKey(key, pariwarId, deps.encryption)],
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
    seeded.set(memberId, { setId: setIdOut, aadhaarId: docs.aadhaar_masked });
    return { pariwarId, district, memberId, docs, keys, setId: setIdOut };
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
  const withSeededIds = (url: string, payload: Json): Json => {
    const m = url.match(/\/admin\/members\/([0-9a-f-]+)\/identity-check\/(documents-review|aadhaar-destroy)$/);
    const seed = m === null ? undefined : seeded.get(m[1]!);
    if (m === null || seed === undefined) return payload;
    if (m[2] === 'documents-review') return 'set_id' in payload ? payload : { set_id: seed.setId, ...payload };
    return 'document_id' in payload ? payload : { document_id: seed.aadhaarId, ...payload };
  };
  const post = (client: Client, url: string, payload: Json, key: string | null = randomUUID()) =>
    client.inject({ method: 'POST', url, payload: withSeededIds(url, payload), headers: key === null ? {} : { 'idempotency-key': key } });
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

  it('Story 13.9a (P8) — the store’s own error, which names the object, does not reach the log', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const broken = vi.spyOn(td.identityDocumentStorage, 'signedReadUrl').mockImplementationOnce((key: string) => Promise.reject(new Error(`No such object: bucket/${key}`)));
    expect((await client.inject({ method: 'GET', url: linkUrl(w, w.docs.selfie) })).statusCode).toBe(500);
    broken.mockRestore();
    expect(logged).toContain('the photo store failed [Error]');
    expect(logged).not.toContain(w.keys.selfie);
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
    expect(j(notice)).toEqual({ notice: { reason: 'aadhaar_number_visible', resend: null }, waiting: false }); // Story 3.16a (AC 10): `resend` required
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
    const withdrawal = await memberCall(leaving, '/api/v1/member/withdrawal', 'withdrawal', { reasonCode: 'relocation' });
    expect([withdrawal.statusCode, errCode(j(withdrawal))], withdrawal.body).toEqual([409, 'withdrawal.death_reported']);
    const erasing = await seedE({ terminated: true });
    await fileClaim(erasing);
    const erasure = await memberCall(erasing, '/api/v1/member/rtbf', 'rtbf', {});
    expect(erasure.statusCode, erasure.body).toBe(409);
    expect(errCode(j(erasure)), erasure.body).toMatch(/death_reported/);
    for (const w of [leaving, erasing]) {
      expect((await copies(w)).every((c) => c.destroyed_reason === null && c.key_kept)).toBe(true);
      expect(stored(w)).toEqual([...KINDS]);
    }
  });

  // ── Code review R4 / R13 / R14 / R18 / R20 ────────────────────────────────────────────────────────────────────────────

  it('⭐ R4 / `-504` P13 — the destroy audit write fails AFTER the commit: 503, the destruction stands, and the SAME key is ⛔ answered 200 (no result was stored for a lost line)', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const key = randomUUID();
    const r = await withAuditWriteFailing(() => post(client, destroyUrl(w), { note: 'Whole number' }, key));
    expect([r.statusCode, errCode(j(r))], r.body).toEqual([503, 'identity_validation.audit_unavailable']);
    // the message is ABOUT A DESTROY (patch review F2) — ⛔ "so it was not shown", the disclosure routes' words
    expect((j(r).error as Json).message).toMatch(/was deleted, but the record of it could not be written/);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_reason).toBe('aadhaar_number_visible'); // the destruction stands
    expect(await persisted('admin_identity_check.identity_document_destroyed', w.memberId)).toHaveLength(0); // the line is lost …
    const replay = await post(client, destroyUrl(w), { note: 'Whole number' }, key);
    expect(replay.statusCode, replay.body).not.toBe(200); // … and a replay does NOT pretend it was written
    expect(errCode(j(replay))).toBe('identity_validation.idempotency_in_progress');
  });

  it('⭐ R20 / family 8 — a destroy that finds nothing to mark is 409 AND leaves a `destroy_rejected` line (`no_held_aadhaar`); so does a second destroy', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const spy = vi.spyOn(kyc, 'destroyIdentityDocuments').mockResolvedValueOnce([]);
    try {
      const r = await post(client, destroyUrl(w), { note: 'x' });
      expect([r.statusCode, errCode(j(r))], r.body).toEqual([409, 'identity_validation.not_eligible']);
    } finally {
      spy.mockRestore();
    }
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    expect((await post(client, destroyUrl(w), { note: 'Whole number' })).statusCode).toBe(200);
    expect((await post(client, destroyUrl(w), { note: 'again' })).statusCode).toBe(409);
    const reasons = td.auditSink
      .ofType('admin_identity_check.identity_document_destroy_rejected')
      .filter((e) => (e.context as Json).member_id === w.memberId)
      .map((e) => (e.context as Json).reason);
    expect(reasons).toEqual(['no_held_aadhaar', 'no_held_aadhaar']);
  });

  it('⭐ R4 — the destroy COMMIT throws AFTER it landed (the answer was lost): read back — the act COMPLETES (200, the object deleted, the audit line written); ⛔ a retry that finds it gone and a line never written', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const fault = failIntakeCommitOnce(deps.pool, { lands: true, intakeKey: claim.intakeAdvisoryLockKey(w.pariwarId, w.memberId) });
    let r;
    try {
      r = await post(client, destroyUrl(w), { note: 'Whole number' });
    } finally {
      fault.restore();
    }
    expect(fault.fired(), 'the injected COMMIT fault never fired').toBe(true);
    expect(r.statusCode, r.body).toBe(200);
    expect(j(r)).toMatchObject({ document_id: w.docs.aadhaar_masked, object_deleted: true });
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_reason).toBe('aadhaar_number_visible');
    expect(td.identityDocumentStorage.store.has(w.keys.aadhaar_masked)).toBe(false);
    expect(await persisted('admin_identity_check.identity_document_destroyed', w.memberId)).toHaveLength(1);
  });

  it('⭐ R4 — the destroy COMMIT throws and NOTHING landed: the failure is shown (⛔ a pretended success), the copy is still held, and the SAME key retries and lands', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const key = randomUUID();
    const fault = failIntakeCommitOnce(deps.pool, { lands: false, intakeKey: claim.intakeAdvisoryLockKey(w.pariwarId, w.memberId) });
    let r;
    try {
      r = await post(client, destroyUrl(w), { note: 'Whole number' }, key);
    } finally {
      fault.restore();
    }
    expect(fault.fired(), 'the injected COMMIT fault never fired').toBe(true);
    expect(r.statusCode, r.body).toBeGreaterThanOrEqual(500);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    expect(await persisted('admin_identity_check.identity_document_destroyed', w.memberId)).toHaveLength(0);
    const retry = await post(client, destroyUrl(w), { note: 'Whole number' }, key); // the claim was released
    expect(retry.statusCode, retry.body).toBe(200);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_reason).toBe('aadhaar_number_visible');
  });

  it('⭐ R30 — the first destroy\'s COMMIT rolls back and a SECOND staff member\'s destroy lands before its read-back: the read-back answers for THIS act (a failure) — ⛔ "landed", a 200 and a line naming the wrong actor', async () => {
    const w = await seedE();
    const a = await da(w);
    const b = await pa(w);
    let second: Awaited<ReturnType<typeof post>> | undefined;
    const fault = failIntakeCommitOnce(deps.pool, {
      lands: false,
      intakeKey: claim.intakeAdvisoryLockKey(w.pariwarId, w.memberId),
      afterEnd: async () => {
        second = await post(b.client, destroyUrl(w), { note: 'Whole number' }); // lands in the window between the rollback and the read-back
      },
    });
    let first;
    try {
      first = await post(a.client, destroyUrl(w), { note: 'Whole number' });
    } finally {
      fault.restore();
    }
    expect(fault.fired(), 'the injected COMMIT fault never fired').toBe(true);
    expect(second?.statusCode, second?.body).toBe(200);
    expect(first.statusCode, first.body).toBeGreaterThanOrEqual(500);
    expect(await persisted('admin_identity_check.identity_document_destroyed', w.memberId)).toHaveLength(1); // the second act's, ⛔ two
  });

  it('⭐ R31 / family 2 — two staff members destroy the same Aadhaar copy at once (two connections, two keys): exactly ONE 200, the other a 409, ONE destroyed line', async () => {
    const w = await seedE();
    const a = await da(w);
    const b = await pa(w);
    const [ra, rb] = await Promise.all([post(a.client, destroyUrl(w), { note: 'Whole number' }), post(b.client, destroyUrl(w), { note: 'Whole number' })]);
    expect([ra.statusCode, rb.statusCode].sort(), `${ra.body} ${rb.body}`).toEqual([200, 409]);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_reason).toBe('aadhaar_number_visible');
    expect(await persisted('admin_identity_check.identity_document_destroyed', w.memberId)).toHaveLength(1);
  });

  it('⭐ R31 / family 2 — a destroy and the E-form review at once: no 500, the Aadhaar copy destroyed once, at most ONE validation record', async () => {
    const w = await seedE();
    const a = await da(w);
    const b = await pa(w);
    const [d, rv] = await Promise.all([post(a.client, destroyUrl(w), { note: 'Whole number' }), post(b.client, reviewUrl(w), { outcome: 'confirmed' })]);
    expect(d.statusCode, d.body).toBe(200);
    expect([201, 400, 409], rv.body).toContain(rv.statusCode); // confirmed first, or refused because a photo is gone — ⛔ a 500
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_reason).toBe('aadhaar_number_visible');
    const recs = await td.pool.query(`SELECT count(*)::int AS n FROM member_identity_validations WHERE member_id = $1`, [w.memberId]);
    expect((recs.rows[0] as { n: number }).n).toBeLessThanOrEqual(1);
  });

  it('⭐ R20 — a concurrent change of the member during the destroy is 409 `concurrent` (as the record routes answer), ⛔ a 500; nothing landed; the claim is released and a retry lands', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const key = randomUUID();
    const spy = vi
      .spyOn(memberDomain, 'recordIdentityValidation')
      .mockRejectedValueOnce(new memberDomain.MemberStreamConcurrencyError(w.memberId, 9));
    try {
      const r = await post(client, destroyUrl(w), { note: 'Whole number' }, key);
      expect([r.statusCode, errCode(j(r))], r.body).toEqual([409, 'identity_validation.concurrent']);
    } finally {
      spy.mockRestore();
    }
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull(); // the transaction rolled back
    const lines = td.auditSink
      .ofType('admin_identity_check.identity_document_destroy_rejected')
      .filter((e) => (e.context as Json).member_id === w.memberId)
      .map((e) => (e.context as Json).reason);
    expect(lines).toEqual(['concurrent']);
    const retry = await post(client, destroyUrl(w), { note: 'Whole number' }, key);
    expect(retry.statusCode, retry.body).toBe(200);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_reason).toBe('aadhaar_number_visible');
  });

  it('⭐ family 8 — a staff user with NO display name can neither record the review nor destroy (409 `admin.display_name_missing`; ⛔ row, ⛔ copy gone); the control with a name does', async () => {
    const w = await seedE();
    const { client: nameless } = await actor(w.pariwarId, 'district_admin', 'district', w.district, null);
    for (const [label, r] of [
      ['form', await post(nameless, reviewUrl(w), { outcome: 'confirmed' })],
      ['destroy', await post(nameless, destroyUrl(w), { note: 'Whole number' })],
    ] as const) {
      expect([r.statusCode, errCode(j(r))], `${label}: ${r.body}`).toEqual([409, 'admin.display_name_missing']);
    }
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    expect((await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows).toHaveLength(0);
    const { client: named } = await da(w);
    expect((await post(named, destroyUrl(w), { note: 'Whole number' })).statusCode).toBe(200);
  });

  it('⭐ DL9 (b) / Trap 11 — a photo whose key cannot be decrypted is 503 `document_unreadable`: ⛔ link, ⛔ viewed line; its sibling opens', async () => {
    const w = await seedE({ unreadableKey: 'pan_card' });
    const { client } = await da(w);
    const before = td.identityDocumentStorage.signedUrlCalls.length;
    const bad = await client.inject({ method: 'GET', url: linkUrl(w, w.docs.pan_card) });
    expect([bad.statusCode, errCode(j(bad))], bad.body).toEqual([503, 'identity_validation.document_unreadable']);
    expect(td.identityDocumentStorage.signedUrlCalls.length).toBe(before);
    expect(await persisted('admin_identity_check.identity_document_viewed', w.memberId)).toHaveLength(0);
    expect((await client.inject({ method: 'GET', url: linkUrl(w, w.docs.selfie) })).statusCode).toBe(200); // the control
  });

  it('⭐ DL8a / R13 — an ANONYMIZED member: the photo link and the destroy act are the generic 409 `not_eligible` (the pure function’s `anonymized` arm), each with its audited reason', async () => {
    const w = await seedE();
    await inScope(w.pariwarId, async (s) => {
      await memberDomain.projectMemberState(s.client, {
        memberId: ids.memberId(w.memberId),
        pariwarId: ids.pariwarId(w.pariwarId),
        eventType: 'member.rtbf_anonymized' as never,
        payload: { from_state: 'lock-in', to_state: 'anonymized', trigger: 'rtbf_anonymized', actor: 'system' } as never,
        actorId: null,
      });
    });
    const { client } = await da(w);
    const link = await client.inject({ method: 'GET', url: linkUrl(w, w.docs.pan_card) });
    expect([link.statusCode, errCode(j(link))], link.body).toEqual([409, 'identity_validation.not_eligible']);
    const destroy = await post(client, destroyUrl(w), { note: 'x' });
    expect([destroy.statusCode, errCode(j(destroy))], destroy.body).toEqual([409, 'identity_validation.not_eligible']);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    const viewed = td.auditSink.ofType('admin_identity_check.identity_document_view_rejected').filter((e) => (e.context as Json).member_id === w.memberId);
    const destroyed = td.auditSink.ofType('admin_identity_check.identity_document_destroy_rejected').filter((e) => (e.context as Json).member_id === w.memberId);
    expect(viewed.map((e) => (e.context as Json).reason)).toEqual(['anonymized']);
    expect(destroyed.map((e) => (e.context as Json).reason)).toEqual(['anonymized']);
  });

  it('⭐ DL9 (e) / R13 — the queue says "documents" while the submitted set HOLDS a copy and "typed" once none is held (the strength outlives the copies — ⛔ derive the route from it)', async () => {
    const w = await seedE();
    const { client } = await da(w);
    const route = async () => ((j(await client.inject({ method: 'GET', url: `${base(w)}/identity-checks` })).entries as Json[]).find((e) => e.member_id === w.memberId) as Json | undefined)?.route;
    expect(await route()).toBe('documents');
    await td.pool.query(`UPDATE member_identity_documents SET destroyed_at = now(), destroyed_reason = 'erased' WHERE member_id = $1`, [w.memberId]);
    expect((await td.pool.query(`SELECT verification_strength FROM member_kyc_profiles WHERE member_id = $1`, [w.memberId])).rows[0]).toEqual({ verification_strength: 'documents_uploaded' });
    expect(await route()).toBe('typed');
  });

  it('⭐ R6 / family 3 — an admin of ANOTHER Pariwar, and a District Admin of another district, are refused the photo, the form and the destroy act; nothing is signed or destroyed', async () => {
    const w = await seedE();
    const stranger = await seedE(); // another Pariwar
    const { client: foreign } = await actor(stranger.pariwarId, 'pariwar_admin', 'pariwar', stranger.pariwarId);
    const { client: elsewhere } = await actor(w.pariwarId, 'district_admin', 'district', `D-other-${randomUUID().slice(0, 6)}`);
    const before = td.identityDocumentStorage.signedUrlCalls.length;
    // Another Pariwar's path is answered as if the Pariwar did not exist (404 `pariwar.not_found` — the platform's tenant isolation,
    // stronger than a 403: it does not even say the Pariwar is there); another district's admin is a 403.
    for (const [who, c, expected] of [
      ['another Pariwar', foreign, [404, 'pariwar.not_found']],
      ['another district', elsewhere, [403, undefined]],
    ] as const) {
      for (const [label, r] of [
        ['photo', await c.inject({ method: 'GET', url: linkUrl(w, w.docs.pan_card) })],
        ['form', await post(c, reviewUrl(w), { outcome: 'confirmed' })],
        ['destroy', await post(c, destroyUrl(w), { note: 'x' })],
      ] as const) {
        expect(r.statusCode, `${who} ${label}: ${r.body}`).toBe(expected[0]);
        if (expected[1] !== undefined) expect(errCode(j(r)), `${who} ${label}`).toBe(expected[1]);
      }
    }
    expect(td.identityDocumentStorage.signedUrlCalls.length).toBe(before);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    expect((await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows).toHaveLength(0);
  });

  it('⭐ I7 / R18 — under a standing death report `destroyIdentityDocuments` marks the AADHAAR copy only, whatever ids it is given (a control without the report marks all three)', async () => {
    const w = await seedE();
    const free = await seedE(); // the control: no death report
    await fileClaim(w);
    const destroyAll = (m: Seed) =>
      inScope(m.pariwarId, (s) =>
        kyc.destroyIdentityDocuments(s.client, {
          pariwarId: ids.pariwarId(m.pariwarId),
          memberId: ids.memberId(m.memberId),
          documentIds: KINDS.map((k) => ids.identityDocumentId(m.docs[k])),
          reason: 'aadhaar_number_visible',
          actorId: randomUUID(),
        }),
      );
    expect((await destroyAll(w)).map((c) => c.kind)).toEqual(['aadhaar_masked']);
    expect((await docRow(w.docs.pan_card)).destroyed_at).toBeNull();
    expect((await docRow(w.docs.selfie)).destroyed_at).toBeNull();
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).not.toBeNull();
    expect((await destroyAll(free)).map((c) => c.kind).sort()).toEqual([...KINDS].sort());
  });

  it('⭐ R18 — the destroy route’s record is written only after THIS actor destroyed the Aadhaar photo (another actor’s destroy, even in the same transaction, does not satisfy it)', async () => {
    const w = await seedE();
    const a = await da(w);
    const b = await da(w);
    const record = (actorUserId: string, clientOf: { client: { query: unknown } }) =>
      memberDomain.recordIdentityValidation(clientOf.client as never, {
        outcome: 'not_confirmed',
        evidenceKind: 'uploaded_documents',
        documentKind: null,
        notConfirmedReason: 'aadhaar_number_visible',
        noteCiphertext: 'note-ciphertext',
        pariwarId: ids.pariwarId(w.pariwarId),
        memberId: ids.memberId(w.memberId),
        actorId: actorUserId,
        actorDisplay: 'Asha (Staff)',
        route: 'destroy',
      });
    // B tries to record on the strength of A's destroy: refused (and the transaction rolls back, so A's destroy is not kept).
    await expect(
      inScope(w.pariwarId, async (s) => {
        await kyc.destroyIdentityDocuments(s.client, {
          pariwarId: ids.pariwarId(w.pariwarId),
          memberId: ids.memberId(w.memberId),
          documentIds: [ids.identityDocumentId(w.docs.aadhaar_masked)],
          reason: 'aadhaar_number_visible',
          actorId: a.userId,
        });
        return record(b.userId, s);
      }),
    ).rejects.toThrow(/destroy act records only after it destroyed the Aadhaar photo/);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    // The control: the SAME actor destroys and records.
    await inScope(w.pariwarId, async (s) => {
      await kyc.destroyIdentityDocuments(s.client, {
        pariwarId: ids.pariwarId(w.pariwarId),
        memberId: ids.memberId(w.memberId),
        documentIds: [ids.identityDocumentId(w.docs.aadhaar_masked)],
        reason: 'aadhaar_number_visible',
        actorId: a.userId,
      });
      return record(a.userId, s);
    });
    expect((await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows).toHaveLength(1);
  });

  // ── Story 3.16a (AC 7, AC 8, AC 9; DL6, DL7, DL8) — after a member RE-SENT their photos ────────────────────────────────────

  /** Staff find `w`'s current photos unreadable, then the member re-sends: the seeded set becomes EARLIER, a new one current. */
  async function resendE(w: Seed): Promise<{ setId: string; docs: Record<Kind, string> }> {
    await inScope(w.pariwarId, (s) =>
      memberDomain.recordIdentityValidation(s.client, {
        outcome: 'not_confirmed',
        evidenceKind: 'uploaded_documents',
        documentKind: null,
        notConfirmedReason: 'documents_unreadable',
        noteCiphertext: 'note-ciphertext',
        pariwarId: ids.pariwarId(w.pariwarId),
        memberId: ids.memberId(w.memberId),
        actorId: randomUUID(),
        actorDisplay: 'Ravi (Staff)',
        route: 'uploaded_documents',
        reviewedSetId: w.setId,
      }),
    );
    const docs = {} as Record<Kind, string>;
    let setId = '';
    await inScope(w.pariwarId, async (s) => {
      const draft = await s.client.query<{ set_id: string }>(
        `INSERT INTO member_identity_document_sets (pariwar_id, member_id) VALUES ($1, $2) RETURNING set_id`,
        [w.pariwarId, w.memberId],
      );
      setId = draft.rows[0]!.set_id;
      for (const kind of KINDS) {
        const documentId = randomUUID();
        const key = identityDocumentObjectKey(w.pariwarId, w.memberId, documentId);
        await s.client.query(
          `INSERT INTO member_identity_documents (document_id, pariwar_id, member_id, set_id, kind, storage_object_key_ciphertext, byte_size)
           VALUES ($1, $2, $3, $4, $5, $6, 100)`,
          [documentId, w.pariwarId, w.memberId, setId, kind, await encryptIdentityDocumentKey(key, w.pariwarId, deps.encryption)],
        );
        await td.identityDocumentStorage.put(key, new Uint8Array([0xff, 0xd8, 0xff]), { contentType: 'image/jpeg' });
        docs[kind] = documentId;
      }
      const r = await kyc.supersedeAndSubmitIdentityDocumentSet(s.tx, ids.pariwarId(w.pariwarId), ids.memberId(w.memberId));
      expect(r.ok).toBe(true);
    });
    return { setId, docs };
  }
  const memberToken = (w: Seed) => signAccessToken(app, { memberId: w.memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 15 * 60 * 1000);
  const noticeOf = async (w: Seed) =>
    j(await app.inject({ method: 'GET', url: '/api/v1/member/identity-check-notice', headers: { authorization: `Bearer ${memberToken(w)}` } }));
  const docStatus = async (documentId: string) =>
    (await td.pool.query<{ destroyed_reason: string | null }>(`SELECT destroyed_reason FROM member_identity_documents WHERE document_id = $1`, [documentId])).rows[0];

  it('⭐ Story 3.16a AC 7 / AC 9 — the detail names the CURRENT set; after a re-send the queue and the detail say new photos, a save naming the EARLIER set is refused 400 `invalid_shape` (no row) and the current set’s save is 201', async () => {
    const w = await seedE();
    const { client } = await pa(w);
    const before = j(await client.inject({ method: 'GET', url: detailUrl(w) }));
    expect(before.documents_set_id).toBe(w.setId);
    expect(typeof before.documents_sent_at).toBe('string');
    expect(before.new_set_to_check).toBe(false);
    expect(before.earlier_documents).toEqual([]);
    const sent = await resendE(w);
    const after = j(await client.inject({ method: 'GET', url: detailUrl(w) }));
    expect(after.documents_set_id).toBe(sent.setId);
    expect(after.new_set_to_check).toBe(true);
    const q = j(await client.inject({ method: 'GET', url: `${base(w)}/identity-checks` }));
    expect((q.entries as Json[]).find((e) => e.member_id === w.memberId)?.new_set_to_check).toBe(true);
    const rows = async () => (await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows.length;
    const n = await rows();
    const stale = await post(client, reviewUrl(w), { set_id: w.setId, outcome: 'confirmed' });
    expect(stale.statusCode).toBe(400);
    expect(errCode(j(stale))).toBe('identity_validation.invalid_shape');
    expect(await rows()).toBe(n);
    const key = randomUUID();
    const ok = await post(client, reviewUrl(w), { set_id: sent.setId, outcome: 'confirmed' }, key);
    expect(ok.statusCode, ok.body).toBe(201);
    expect(await rows()).toBe(n + 1);
    const replay = await post(client, reviewUrl(w), { set_id: sent.setId, outcome: 'confirmed' }, key);
    expect(j(replay)).toEqual(j(ok)); // a replay of the stored answer returns it unchanged
    const done = j(await client.inject({ method: 'GET', url: detailUrl(w) }));
    expect(done.new_set_to_check).toBe(false);
  });

  it('⭐ Story 3.16a AC 8 — the detail lists the EARLIER photos; each opens through the audited link; deleting an EARLIER Aadhaar while a check is awaited writes NO record and leaves the notice as it was (PQ3 A) — the photo IS deleted', async () => {
    const w = await seedE();
    const sent = await resendE(w);
    const { client } = await pa(w);
    const d = j(await client.inject({ method: 'GET', url: detailUrl(w) }));
    const earlier = d.earlier_documents as { set_id: string; documents: { document_id: string; kind: string }[] }[];
    expect(earlier).toHaveLength(1);
    expect(earlier[0]!.set_id).toBe(w.setId);
    expect(earlier[0]!.documents.map((x) => x.kind).sort()).toEqual([...KINDS].sort());
    const link = await client.inject({ method: 'GET', url: linkUrl(w, w.docs.pan_card) });
    expect(link.statusCode, link.body).toBe(200);
    const before = td.identityDocumentStorage.signedUrlCalls.length;
    expect((await client.inject({ method: 'GET', url: linkUrl(w, w.docs.selfie) })).statusCode).toBe(200);
    expect(td.identityDocumentStorage.signedUrlCalls.slice(before)).toEqual([{ key: w.keys.selfie, ttlSeconds: 300 }]); // the EARLIER set's object
    expect(await persisted('admin_identity_check.identity_document_viewed', w.memberId)).toHaveLength(2); // audited as today
    expect(await noticeOf(w)).toEqual({ notice: { reason: 'documents_unreadable', resend: 'sent' }, waiting: false });
    const validations = async () => (await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows.length;
    const n = await validations();
    const r = await post(client, destroyUrl(w), { document_id: w.docs.aadhaar_masked, note: 'The old photo showed the whole number' });
    expect(r.statusCode, r.body).toBe(200);
    expect(j(r)).toMatchObject({ document_id: w.docs.aadhaar_masked, record_written: false });
    expect(await docStatus(w.docs.aadhaar_masked)).toEqual({ destroyed_reason: 'aadhaar_number_visible' });
    expect(await docStatus(sent.docs.aadhaar_masked)).toEqual({ destroyed_reason: null }); // the CURRENT Aadhaar is untouched
    expect(await validations()).toBe(n);
    expect(await noticeOf(w)).toEqual({ notice: { reason: 'documents_unreadable', resend: 'sent' }, waiting: false });
    // the control: the CURRENT set's Aadhaar writes the record, as before
    const cur = await post(client, destroyUrl(w), { document_id: sent.docs.aadhaar_masked, note: 'Whole number' });
    expect(j(cur)).toMatchObject({ record_written: true });
    expect(await validations()).toBe(n + 1);
  });

  it('⭐ Story 3.16a AC 8 — an earlier Aadhaar stays deletable after the member is CONFIRMED; a named photo that is not a held Aadhaar is 409; a replay under a stored key with ANOTHER `document_id` returns the stored answer', async () => {
    const w = await seedE();
    const sent = await resendE(w);
    const { client } = await pa(w);
    expect((await post(client, reviewUrl(w), { set_id: sent.setId, outcome: 'confirmed' })).statusCode).toBe(201);
    expect((await post(client, destroyUrl(w), { document_id: w.docs.pan_card, note: 'x' })).statusCode).toBe(409);
    expect((await post(client, destroyUrl(w), { document_id: randomUUID(), note: 'x' })).statusCode).toBe(409);
    const key = randomUUID();
    const r = await post(client, destroyUrl(w), { document_id: w.docs.aadhaar_masked, note: 'Whole number' }, key);
    expect(r.statusCode, r.body).toBe(200);
    expect(j(r)).toMatchObject({ document_id: w.docs.aadhaar_masked, record_written: false });
    const replay = await post(client, destroyUrl(w), { document_id: sent.docs.aadhaar_masked, note: 'Whole number' }, key);
    expect(j(replay)).toEqual(j(r));
    expect(await docStatus(sent.docs.aadhaar_masked)).toEqual({ destroyed_reason: null });
  });

  // ── Story 3.16a code review P4 / P5 / P6 — the new client-supplied ids, the queue, the required fields ────────────────────

  it('⭐ code review P4 / checklist 12 (a) — a destroy that names ANOTHER member’s held Aadhaar (the same Pariwar, BOTH ways round, or another Pariwar) is the generic 409 and destroys nothing — ⛔ a lookup by `document_id` alone', async () => {
    const w = await seedE();
    const neighbour = await seedE({ pariwarId: w.pariwarId, district: w.district });
    const elsewhere = await seedE();
    const { client } = await pa(w);
    // BOTH ways round: a lookup that forgot the member returns ONE set of the Pariwar — whichever it is, one direction names ITS photo.
    for (const [label, acting, documentId] of [
      ['the member names the neighbour’s', w, neighbour.docs.aadhaar_masked],
      ['the neighbour names the member’s', neighbour, w.docs.aadhaar_masked],
      ['another Pariwar’s', w, elsewhere.docs.aadhaar_masked],
    ] as const) {
      const r = await post(client, destroyUrl(acting), { document_id: documentId, note: 'x' });
      expect([r.statusCode, errCode(j(r))], `${label}: ${r.body}`).toEqual([409, 'identity_validation.not_eligible']);
      expect((await docRow(documentId)).destroyed_at, label).toBeNull();
    }
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    const ok = await post(client, destroyUrl(w), { document_id: w.docs.aadhaar_masked, note: 'Whole number' }); // the control: the same act on their OWN photo
    expect(ok.statusCode, ok.body).toBe(200);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).not.toBeNull();
    expect((await docRow(neighbour.docs.aadhaar_masked)).destroyed_at).toBeNull();
  });

  it('⭐ code review P4 / checklist 12 (a) — a review that names ANOTHER member’s current set (the same Pariwar, BOTH ways round, or another Pariwar) is 400 `invalid_shape` and writes nothing', async () => {
    const w = await seedE();
    const neighbour = await seedE({ pariwarId: w.pariwarId, district: w.district });
    const elsewhere = await seedE();
    const { client } = await pa(w);
    const rows = async () =>
      (await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = ANY($1)`, [[w.memberId, neighbour.memberId, elsewhere.memberId]])).rows.length;
    const n = await rows();
    for (const [label, acting, setId] of [
      ['the member names the neighbour’s', w, neighbour.setId],
      ['the neighbour names the member’s', neighbour, w.setId],
      ['another Pariwar’s', w, elsewhere.setId],
    ] as const) {
      const r = await post(client, reviewUrl(acting), { set_id: setId, outcome: 'confirmed' });
      expect([r.statusCode, errCode(j(r))], `${label}: ${r.body}`).toEqual([400, 'identity_validation.invalid_shape']);
    }
    expect(await rows()).toBe(n);
    const ok = await post(client, reviewUrl(w), { set_id: w.setId, outcome: 'confirmed' }); // the control: their OWN current set
    expect(ok.statusCode, ok.body).toBe(201);
    expect(await rows()).toBe(n + 1);
  });

  it('⭐ code review P5 / AC 3 — the queue says "documents" while ONLY an EARLIER set still holds copies (the current set’s are gone), and "typed" once none is held', async () => {
    const w = await seedE();
    const sent = await resendE(w);
    const { client } = await da(w);
    const route = async () =>
      ((j(await client.inject({ method: 'GET', url: `${base(w)}/identity-checks` })).entries as Json[]).find((e) => e.member_id === w.memberId) as Json | undefined)?.route;
    expect(await route()).toBe('documents');
    await td.pool.query(`UPDATE member_identity_documents SET destroyed_at = now(), destroyed_reason = 'erased' WHERE set_id = $1`, [sent.setId]);
    expect(await route()).toBe('documents'); // ⛔ "typed" — the EARLIER set still holds all three copies
    await td.pool.query(`UPDATE member_identity_documents SET destroyed_at = now(), destroyed_reason = 'erased' WHERE member_id = $1 AND destroyed_at IS NULL`, [w.memberId]); // ⛔ re-stamping a destroyed copy: the one-way guard refuses it
    expect(await route()).toBe('typed');
  });

  it('⭐ code review P6 / AC 7 — the wire REQUIRES `set_id` (the review) and `document_id` (the destroy): a body without them is 400 and writes nothing — sent RAW, ⛔ through `post`’s helper that fills them in', async () => {
    const w = await seedE();
    const { client } = await pa(w);
    const raw = (url: string, payload: Json) => client.inject({ method: 'POST', url, payload, headers: { 'idempotency-key': randomUUID() } });
    const validations = async () => (await td.pool.query(`SELECT 1 FROM member_identity_validations WHERE member_id = $1`, [w.memberId])).rows.length;
    const noSet = await raw(reviewUrl(w), { outcome: 'confirmed' });
    expect(noSet.statusCode, noSet.body).toBe(400);
    const noDocument = await raw(destroyUrl(w), { note: 'Whole number' });
    expect(noDocument.statusCode, noDocument.body).toBe(400);
    expect(await validations()).toBe(0);
    expect((await docRow(w.docs.aadhaar_masked)).destroyed_at).toBeNull();
    const ok = await raw(reviewUrl(w), { set_id: w.setId, outcome: 'confirmed' }); // the control: the same raw call WITH the field
    expect(ok.statusCode, ok.body).toBe(201);
  });
});
