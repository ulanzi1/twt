// Story 3.16 (AC 2, AC 5, AC 6; I3, I5, I9) — the member's identity-photo routes end to end, live DB, in-memory object store.
// Every member is its own Pariwar (explicit values; no assertion counts over shared rows).

import { randomUUID } from 'node:crypto';

import { IDENTITY_DOCUMENT_MAX_BYTES } from '@twt/contracts';
import { ids, kyc, member as memberDomain } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { jpegWithGps, memberInject, multipart, rows, type Part } from '../memorial/_fixture.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const BASE = '/api/v1/member/kyc/documents';

interface Member {
  readonly memberId: string;
  readonly pariwarId: string;
  readonly token: string;
}

async function seedMember(t: TestApp, opts: { pendingFee?: boolean } = {}): Promise<Member> {
  const memberId = randomUUID();
  const pariwarId = randomUUID();
  const tx = await openScopeTx(t.deps, pariwarId);
  try {
    await memberDomain.projectMemberState(tx.client, {
      memberId: ids.memberId(memberId),
      pariwarId: ids.pariwarId(pariwarId),
      eventType: 'member.signup_initiated',
      payload: { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' },
      actorId: memberId,
    });
    if (opts.pendingFee === true) {
      await memberDomain.projectMemberState(tx.client, {
        memberId: ids.memberId(memberId),
        pariwarId: ids.pariwarId(pariwarId),
        eventType: 'member.kyc_manual_fallback',
        payload: { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'manual_fallback' },
        actorId: memberId,
      });
    }
    await closeScopeTx(tx, true);
  } catch (err) {
    await closeScopeTx(tx, false);
    throw err;
  }
  return { memberId, pariwarId, token: signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS) };
}

const jpeg = (): Buffer => jpegWithGps();
const filePart = (bytes: Buffer, contentType = 'image/jpeg'): Part => ({ kind: 'file', name: 'file', filename: 'photo.jpg', contentType, bytes });

async function upload(
  t: TestApp,
  m: Member,
  kind: string,
  parts: readonly Part[] = [filePart(jpeg())],
  opts: { key?: string | null } = {},
): Promise<{ status: number; body: Record<string, unknown> }> {
  const { body, ct } = multipart(parts);
  const headers: Record<string, string> = { 'content-type': ct };
  if (opts.key !== null) headers['idempotency-key'] = opts.key ?? randomUUID();
  const r = await memberInject(t, 'POST', `${BASE}?kind=${kind}`, { payload: body, token: m.token, headers });
  return { status: r.status, body: r.body };
}

const consent = (t: TestApp, m: Member) => memberInject(t, 'POST', `${BASE}/consent`, { payload: { locale: 'hi' }, token: m.token });
const status = (t: TestApp, m: Member) => memberInject(t, 'GET', BASE, { token: m.token });
const submit = (t: TestApp, m: Member) =>
  memberInject(t, 'POST', `${BASE}/submit`, { payload: { name: 'Sunita Devi', dob: '1980-01-18' }, token: m.token });

const errCode = (r: { body: Record<string, unknown> }) => (r.body.error as { code?: string } | undefined)?.code;

async function docRows(t: TestApp, m: Member) {
  return rows<{
    document_id: string;
    kind: string;
    destroyed_reason: string | null;
    object_deleted_at: Date | null;
    storage_object_key_ciphertext: string | null;
  }>(t, `SELECT * FROM member_identity_documents WHERE pariwar_id = $1 ORDER BY captured_at, document_id`, [m.pariwarId]);
}

describe.skipIf(!hasDatabase)('Story 3.16 — the member identity-photo routes (live DB)', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(async () => {
    await teardown(t);
  });

  // ── AC 2 — consent first ─────────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 2 — an upload before the consent is refused 409 `consent_required` and stores nothing; the consent then lets it through', async () => {
    const m = await seedMember(t);
    const before = await upload(t, m, 'pan_card');
    expect(before.status).toBe(409);
    expect(errCode(before)).toBe('kyc_documents.consent_required');
    expect(t.identityDocumentStorage.store.size === 0 || ![...t.identityDocumentStorage.store.keys()].some((k) => k.includes(m.memberId))).toBe(true);
    expect((await consent(t, m)).body).toEqual({ consent_current: true });
    expect((await upload(t, m, 'pan_card')).status).toBe(201);
  });

  it('⭐ AC 2 — the consent is idempotent for the current version (ONE row), carries `copyVersion`, and `status` reports it', async () => {
    const m = await seedMember(t);
    expect((await status(t, m)).body).toEqual({ held: [], consent_current: false });
    await consent(t, m);
    await consent(t, m);
    const consents = await rows<{ consent_payload: Record<string, unknown> }>(
      t,
      `SELECT consent_payload FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`,
      [m.pariwarId],
    );
    expect(consents).toHaveLength(1);
    expect(consents[0]!.consent_payload).toMatchObject({ copyVersion: kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION, locale: 'hi' });
    expect((await status(t, m)).body).toEqual({ held: [], consent_current: true });
  });

  it('⭐ AC 2 — a person holding only an OLDER consent version is refused and asked again', async () => {
    const m = await seedMember(t);
    const c = await t.pool.connect();
    try {
      await c.query(
        `INSERT INTO consent_records (pariwar_id, subject_id, consent_type, granted_via_actor, consent_payload)
         VALUES ($1, $2, 'identity_document_storage', 'member_self', '{"copyVersion":"identity-document-storage-2026-01-01"}')`,
        [m.pariwarId, m.memberId],
      );
    } finally {
      c.release();
    }
    expect((await status(t, m)).body).toMatchObject({ consent_current: false });
    expect(errCode(await upload(t, m, 'pan_card'))).toBe('kyc_documents.consent_required');
  });

  // ── AC 6 (a) — the upload ────────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 6 (a) — 201 `{ document_id, kind }`; the object is the STRIPPED JPEG with `Cache-Control: private, no-store`; the row holds an ENCRYPTED key', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const r = await upload(t, m, 'aadhaar_masked');
    expect(r.status).toBe(201);
    expect(Object.keys(r.body).sort()).toEqual(['document_id', 'kind']);
    expect(r.body.kind).toBe('aadhaar_masked');
    const [row] = await docRows(t, m);
    expect(row!.document_id).toBe(r.body.document_id);
    const objectKey = `pariwar/${m.pariwarId}/identity-documents/${m.memberId}/${String(r.body.document_id)}`;
    const stored = t.identityDocumentStorage.store.get(objectKey);
    expect(stored?.contentType).toBe('image/jpeg');
    expect(stored?.cacheControl).toBe('private, no-store');
    expect(Buffer.from(stored!.bytes).includes(Buffer.from('GPS-26.8467N'))).toBe(false); // metadata stripped
    expect(row!.storage_object_key_ciphertext).not.toContain(m.memberId); // Tier-1, ⛔ the plain key
    expect(row!.storage_object_key_ciphertext!.startsWith('enc:v1:')).toBe(true);
  });

  it('⭐ AC 6 (a) — an unknown `kind` is a 400 BEFORE the body is read; ⛔ Idempotency-Key ⇒ 400', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const unknown = await memberInject(t, 'POST', `${BASE}?kind=voter_id`, {
      payload: 'this is not a multipart body',
      token: m.token,
      headers: { 'content-type': 'multipart/form-data; boundary=x', 'idempotency-key': randomUUID() },
    });
    expect(unknown.status).toBe(400);
    expect(errCode(await upload(t, m, 'pan_card', undefined, { key: null }))).toBe('kyc_documents.idempotency_key_required');
  });

  it('⭐ AC 6 (a) — a PNG is 415; an empty file is 400; over 10 MiB is 413; ⛔ object is stored for any of them', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const pngR = await upload(t, m, 'pan_card', [filePart(png, 'image/png')]);
    expect([pngR.status, errCode(pngR)]).toEqual([415, 'kyc_documents.unsupported_type']);
    const empty = await upload(t, m, 'pan_card', [filePart(Buffer.alloc(0))]);
    expect([empty.status, errCode(empty)]).toEqual([400, 'kyc_documents.empty']);
    const huge = Buffer.concat([jpeg().subarray(0, -2), Buffer.alloc(IDENTITY_DOCUMENT_MAX_BYTES + 128 * 1024, 0x11), Buffer.from([0xff, 0xd9])]);
    const big = await upload(t, m, 'pan_card', [filePart(huge)]);
    expect([big.status, errCode(big)]).toEqual([413, 'kyc_documents.too_large']);
    expect(await docRows(t, m)).toEqual([]);
    expect([...t.identityDocumentStorage.store.keys()].filter((k) => k.includes(m.memberId))).toEqual([]);
  });

  it('⭐ AC 5 — a text field beside the file (a number, OCR text …) is refused 400 and nothing is stored', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const r = await upload(t, m, 'aadhaar_masked', [filePart(jpeg()), { kind: 'field', name: 'ocr', value: '0123 4567 8901' }]);
    expect([r.status, errCode(r)]).toEqual([400, 'kyc_documents.field_not_allowed']);
    expect(await docRows(t, m)).toEqual([]);
  });

  it('⭐ AC 6 (a) — a replayed Idempotency-Key returns the FIRST response and stores ONE copy', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const key = randomUUID();
    const first = await upload(t, m, 'selfie', undefined, { key });
    const second = await upload(t, m, 'selfie', undefined, { key });
    expect(first.status).toBe(201);
    expect(second).toEqual(first);
    expect(await docRows(t, m)).toHaveLength(1);
  });

  it('⭐ AC 6 (a) — a re-take of the same kind destroys the earlier copy (`replaced_before_submit`) and deletes its object after COMMIT', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const first = await upload(t, m, 'pan_card');
    const second = await upload(t, m, 'pan_card');
    expect(second.status).toBe(201);
    const docs = await docRows(t, m);
    expect(docs.map((d) => [d.document_id, d.destroyed_reason, d.object_deleted_at !== null, d.storage_object_key_ciphertext === null])).toEqual([
      [first.body.document_id, 'replaced_before_submit', true, true],
      [second.body.document_id, null, false, false],
    ]);
    expect(t.identityDocumentStorage.store.has(`pariwar/${m.pariwarId}/identity-documents/${m.memberId}/${String(first.body.document_id)}`)).toBe(false);
    expect((await status(t, m)).body).toEqual({ held: ['pan_card'], consent_current: true });
  });

  it('⭐ AC 6 (a) / Trap 19 — a failure BEFORE the COMMIT deletes the new object (nothing landed)', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const spy = vi.spyOn(kyc, 'storeIdentityDocumentCopy').mockRejectedValueOnce(new Error('injected failure inside the transaction'));
    try {
      const r = await upload(t, m, 'pan_card');
      expect(r.status).toBe(500);
    } finally {
      spy.mockRestore();
    }
    expect(await docRows(t, m)).toEqual([]);
    expect([...t.identityDocumentStorage.store.keys()].filter((k) => k.includes(m.memberId))).toEqual([]);
  });

  it('⭐ AC 6 (a) / Trap 19 — a COMMIT whose outcome is UNKNOWN (it threw, and the read-back failed) KEEPS the object', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const realStore = kyc.storeIdentityDocumentCopy;
    let armed = false;
    let fired = false;
    const storeSpy = vi.spyOn(kyc, 'storeIdentityDocumentCopy').mockImplementation(async (client, input) => {
      const out = await realStore(client, input);
      armed = true;
      return out;
    });
    const pool = t.deps.pool;
    const realConnect = pool.connect.bind(pool) as (...a: unknown[]) => Promise<pg.PoolClient> | undefined;
    const patched = new Set<pg.PoolClient>();
    const connectSpy = vi.spyOn(pool, 'connect').mockImplementation(((...args: unknown[]) => {
      if (typeof args[0] === 'function') return realConnect(...args);
      if (fired) return Promise.reject(new Error('the read-back cannot connect')); // the read-back fails ⇒ unknown
      return (async () => {
        const client = (await realConnect())!;
        if (!patched.has(client)) {
          patched.add(client);
          const realQuery = client.query.bind(client) as (...a: unknown[]) => Promise<unknown>;
          (client as { query: unknown }).query = async (...a: unknown[]) => {
            if (armed && !fired && a[0] === 'COMMIT') {
              fired = true;
              await realQuery('COMMIT'); // the row lands; the acknowledgement is lost
              throw new Error('Connection terminated unexpectedly');
            }
            return realQuery(...a);
          };
        }
        return client;
      })();
    }) as never);
    let r: Awaited<ReturnType<typeof upload>>;
    try {
      r = await upload(t, m, 'aadhaar_masked');
    } finally {
      for (const c of patched) delete (c as { query?: unknown }).query;
      connectSpy.mockRestore();
      storeSpy.mockRestore();
    }
    expect(fired).toBe(true);
    expect(r.status).toBe(500);
    const docs = await docRows(t, m);
    expect(docs).toHaveLength(1); // it landed
    expect(t.identityDocumentStorage.store.has(`pariwar/${m.pariwarId}/identity-documents/${m.memberId}/${docs[0]!.document_id}`)).toBe(true);
  });

  // ── AC 6 (b), (c) — status and submit ────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 6 (b) — the status names the kinds held and nothing else (⛔ ids, ⛔ bytes, ⛔ URL)', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    await upload(t, m, 'selfie');
    await upload(t, m, 'pan_card');
    const s = await status(t, m);
    expect(s.body).toEqual({ held: ['pan_card', 'selfie'], consent_current: true });
  });

  it('⭐ AC 6 (c) — an incomplete set is 409 `incomplete` naming the missing kinds; nothing moves', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    await upload(t, m, 'pan_card');
    const r = await submit(t, m);
    expect([r.status, errCode(r)]).toEqual([409, 'kyc_documents.incomplete']);
    expect((r.body.error as { details?: unknown }).details).toEqual({ missing: ['aadhaar_masked', 'selfie'] });
    const events = await rows<{ event_type: string }>(t, `SELECT event_type FROM events_log WHERE stream_id = $1`, [m.memberId]);
    expect(events.map((e) => e.event_type)).toEqual(['member.signup_initiated']);
  });

  it('⭐ AC 6 (c) — Submit: the profile is `documents_uploaded` (manual, ⛔ photo), the set submitted, ONE `kyc_manual_fallback` with reason `documents_uploaded`; uploads then refused', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    for (const kind of ['pan_card', 'aadhaar_masked', 'selfie']) expect((await upload(t, m, kind)).status).toBe(201);
    const r = await submit(t, m);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ memberKycState: 'manual_pending', lifecycleState: 'pending-fee' });
    const [profile] = await rows<Record<string, unknown>>(t, `SELECT * FROM member_kyc_profiles WHERE member_id = $1`, [m.memberId]);
    expect(profile).toMatchObject({ verification_strength: 'documents_uploaded', source: 'manual', trustee_verified: false, photo_ciphertext: null });
    const events = await rows<{ event_type: string; payload: Record<string, unknown> }>(
      t,
      `SELECT event_type, payload FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
      [m.memberId],
    );
    expect(events.map((e) => e.event_type)).toEqual(['member.signup_initiated', 'member.kyc_manual_fallback']);
    expect(events[1]!.payload).toMatchObject({ reason: 'documents_uploaded', to_state: 'pending-fee' });
    const sets = await rows<{ submitted_at: Date | null }>(t, `SELECT submitted_at FROM member_identity_document_sets WHERE member_id = $1`, [m.memberId]);
    expect(sets.map((s) => s.submitted_at !== null)).toEqual([true]);
    expect(errCode(await upload(t, m, 'pan_card'))).toBe('kyc.not_pending');
    expect(t.auditSink.ofType('member_kyc.documents_submitted').filter((e) => e.actorId === m.memberId)).toHaveLength(1);
  });

  it('⭐ I9 / AC 6 (c) — two CONCURRENT submits produce exactly ONE event (one 200, one 409 `kyc.not_pending`)', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    for (const kind of ['pan_card', 'aadhaar_masked', 'selfie']) await upload(t, m, kind);
    // Make the overlap REAL: the FIRST submit to reach the set pauses inside its transaction (after its state read) long
    // enough for the second to arrive. With the intake lock the second waits at the lock and then sees `pending-fee`; without
    // it, both pass the gate and the second fails on the set the first stamped (red with the lock removed — mutation-checked).
    const realSubmit = kyc.submitIdentityDocumentSet;
    let calls = 0;
    const spy = vi.spyOn(kyc, 'submitIdentityDocumentSet').mockImplementation(async (db, p, mid) => {
      calls += 1;
      if (calls === 1) await new Promise((r) => setTimeout(r, 400));
      return realSubmit(db, p, mid);
    });
    let a: Awaited<ReturnType<typeof submit>>;
    let b: Awaited<ReturnType<typeof submit>>;
    try {
      const first = submit(t, m);
      await new Promise((r) => setTimeout(r, 100));
      [a, b] = await Promise.all([first, submit(t, m)]);
    } finally {
      spy.mockRestore();
    }
    expect([a.status, b.status].sort()).toEqual([200, 409]);
    expect(errCode(a.status === 409 ? a : b)).toBe('kyc.not_pending');
    const events = await rows<{ event_type: string }>(
      t,
      `SELECT event_type FROM events_log WHERE stream_id = $1 AND event_type = 'member.kyc_manual_fallback'`,
      [m.memberId],
    );
    expect(events).toHaveLength(1);
  });

  // ── AC 6 — the shared gates ──────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 6 — a member who is not `pending-kyc` is refused 409 `kyc.not_pending` on every route', async () => {
    const m = await seedMember(t, { pendingFee: true });
    for (const r of [await consent(t, m), await status(t, m), await upload(t, m, 'pan_card'), await submit(t, m)]) {
      expect(errCode(r)).toBe('kyc.not_pending');
    }
  });

  it('⭐ AC 6 — a DigiLocker profile already held refuses 409 `kyc.digilocker_profile_exists`', async () => {
    const m = await seedMember(t);
    const tx = await openScopeTx(t.deps, m.pariwarId);
    try {
      await kyc.upsertMemberKycProfile(tx.tx, {
        memberId: ids.memberId(m.memberId),
        pariwarId: ids.pariwarId(m.pariwarId),
        nameCiphertext: 'enc:v1:x',
        dobCiphertext: 'enc:v1:y',
        photoCiphertext: null,
        aadhaarMaskedId: 'XXXX1234',
        verificationStrength: 'aadhaar_kyc',
        source: 'digilocker',
        trusteeVerified: false,
        kycTransactionId: null,
      });
      await closeScopeTx(tx, true);
    } catch (err) {
      await closeScopeTx(tx, false);
      throw err;
    }
    expect(errCode(await consent(t, m))).toBe('kyc.digilocker_profile_exists');
    expect(errCode(await submit(t, m))).toBe('kyc.digilocker_profile_exists');
  });

  it('⭐ AC 6 — the fallback seam OFF refuses 409 `kyc.manual_fallback_disabled` (the typed-in route’s seam)', async () => {
    const off = await createTestApp();
    (off.deps.config.digilocker as { manualFallbackEnabled: boolean }).manualFallbackEnabled = false;
    try {
      const m = await seedMember(off);
      for (const r of [await consent(off, m), await status(off, m), await upload(off, m, 'pan_card'), await submit(off, m)]) {
        expect(errCode(r)).toBe('kyc.manual_fallback_disabled');
      }
    } finally {
      await teardown(off);
    }
  });
});
