// Story 3.16 (AC 2, AC 5, AC 6; I3, I5, I9) — the member's identity-photo routes end to end, live DB, in-memory object store.
// Every member is its own Pariwar (explicit values; no assertion counts over shared rows).

import { randomUUID } from 'node:crypto';

import { IDENTITY_DOCUMENT_MAX_BYTES } from '@twt/contracts';
import { audit, claim, ids, kyc, member as memberDomain } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { authEventToAuditInput } from '../../../src/audit/audit-log-sink.js';
import { readAfterAmbiguousCommit } from '../../../src/lib/intake-readback.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { failIntakeCommitOnce } from '../_commit-fault.js';
import { expectScannedBeforeStored, saidBy } from '../_safety-scan.js';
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

  it('⭐ Story 7.23 — the safety scan stands between an ID photo of the member and the store', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const key = randomUUID();
    await expectScannedBeforeStored({
      deps: t.deps,
      auditSink: t.auditSink,
      store: t.identityDocumentStorage,
      send: () => saidBy(upload(t, m, 'pan_card', undefined, { key })), // the SAME key each time: a refusal gives it back
      traces: async () => (await docRows(t, m)).length,
      refused: { status: 400, code: 'kyc_documents.refused' },
      at: 'upload:identity_photo',
      clean: 201,
    });
  });

  // ── AC 2 — consent first ─────────────────────────────────────────────────────────────────────────────────────────────

  it('⭐ AC 2 — an upload before the consent is refused 409 `consent_required` and stores nothing; the consent then lets it through', async () => {
    const m = await seedMember(t);
    const before = await upload(t, m, 'pan_card');
    expect(before.status).toBe(409);
    expect(errCode(before)).toBe('kyc_documents.consent_required');
    expect([...t.identityDocumentStorage.store.keys()].filter((k) => k.includes(m.memberId))).toEqual([]);
    expect((await consent(t, m)).body).toEqual({ consent_current: true });
    expect((await upload(t, m, 'pan_card')).status).toBe(201);
  });

  it('⭐ AC 2 — the consent is idempotent for the current version (ONE row), carries `copyVersion`, and `status` reports it', async () => {
    const m = await seedMember(t);
    expect((await status(t, m)).body).toEqual({ held: [], consent_current: false, from_field_worker: null });
    await consent(t, m);
    await consent(t, m);
    const consents = await rows<{ consent_payload: Record<string, unknown> }>(
      t,
      `SELECT consent_payload FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`,
      [m.pariwarId],
    );
    expect(consents).toHaveLength(1);
    expect(consents[0]!.consent_payload).toMatchObject({ copyVersion: kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION, locale: 'hi' });
    expect((await status(t, m)).body).toEqual({ held: [], consent_current: true, from_field_worker: null });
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
    expect((await status(t, m)).body).toEqual({ held: ['pan_card'], consent_current: true, from_field_worker: null });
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
    expect(s.body).toEqual({ held: ['pan_card', 'selfie'], consent_current: true, from_field_worker: null });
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
    // Code review R15 — the overlap is OBSERVED, ⛔ timed: the first submit, inside its transaction after its state read, waits
    // until the second is either WAITING on this member's intake advisory lock (the lock held — the expected path) or has
    // reached the writer itself (the lock gone — the mutant), and only then carries on. No fixed sleep decides the overlap.
    const realSubmit = kyc.submitIdentityDocumentSet;
    const lockKey = claim.intakeAdvisoryLockKey(m.pariwarId, m.memberId);
    const lockClass = String(lockKey >> 32n);
    const lockObj = String(lockKey & 0xffffffffn);
    let calls = 0;
    let firstInside!: () => void;
    const firstIsInside = new Promise<void>((resolve) => {
      firstInside = resolve;
    });
    const spy = vi.spyOn(kyc, 'submitIdentityDocumentSet').mockImplementation(async (db, p, mid) => {
      calls += 1;
      if (calls === 1) {
        firstInside();
        const deadline = Date.now() + 10_000;
        while (calls < 2 && Date.now() < deadline) {
          const waiting = await t.pool.query(
            `SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND classid = $1::oid AND objid = $2::oid AND objsubid = 1`,
            [lockClass, lockObj],
          );
          if ((waiting.rowCount ?? 0) > 0) break;
          await new Promise((resolve) => setTimeout(resolve, 10));
        }
      }
      return realSubmit(db, p, mid);
    });
    let a: Awaited<ReturnType<typeof submit>>;
    let b: Awaited<ReturnType<typeof submit>>;
    try {
      const first = submit(t, m);
      await firstIsInside;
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

  // ── Code review R3 / R14 — the consent's audit chain, the upload's audit line, the rate limit, Z1's middle branch ──────────

  it('⭐ AC 2 / R3 — the consent row carries the audit line written FIRST (`audit_id` set, a real line, a NON-PII hash); a reuse writes neither a second row nor a second line', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const consents = await rows<{ audit_id: string | null }>(
      t,
      `SELECT audit_id FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`,
      [m.pariwarId],
    );
    expect(consents).toHaveLength(1);
    expect(consents[0]!.audit_id).not.toBeNull();
    const line = await rows<{ action: string; request_payload_hash: string }>(
      t,
      `SELECT action, request_payload_hash FROM audit_log_entries WHERE audit_id = $1`,
      [consents[0]!.audit_id],
    );
    expect(line).toHaveLength(1);
    expect(line[0]!.action).toBe('member_kyc.document_consent_recorded');
    expect(line[0]!.request_payload_hash).toMatch(/^[0-9a-f]{64}$/);
    // ⛔ a SECOND line from the auth sink (patch review F3): in production that sink writes the table too — two rows for one consent.
    // The test app's sink only captures, so the duplicate is invisible in the table above: it is pinned HERE.
    expect(t.auditSink.ofType('member_kyc.document_consent_recorded')).toHaveLength(0);
    await consent(t, m); // an open consent of the current version is reused
    expect(
      await rows(t, `SELECT 1 FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`, [m.pariwarId]),
    ).toHaveLength(1);
    expect(
      await rows(t, `SELECT 1 FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'member_kyc.document_consent_recorded'`, [m.pariwarId]),
    ).toHaveLength(1);
    expect(t.auditSink.ofType('member_kyc.document_consent_recorded')).toHaveLength(0);
  });

  it('⭐ R3 — a consent whose COMMIT FAILS settles the audit chain with its `_rolled_back` line: ⛔ a standing intent line for a consent that never landed; the person can consent again', async () => {
    const m = await seedMember(t);
    const fault = failIntakeCommitOnce(t.deps.pool, { lands: false, intakeKey: claim.intakeAdvisoryLockKey(m.pariwarId, m.memberId) });
    let r: Awaited<ReturnType<typeof consent>>;
    try {
      r = await consent(t, m);
    } finally {
      fault.restore();
    }
    expect(fault.fired(), 'the injected COMMIT fault never fired').toBe(true);
    expect(r.status).toBeGreaterThanOrEqual(500);
    expect(await rows(t, `SELECT 1 FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`, [m.pariwarId])).toHaveLength(0);
    const lines = await rows<{ action: string }>(
      t,
      `SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'member_kyc.document_consent_recorded%' ORDER BY seq`,
      [m.pariwarId],
    );
    expect(lines.map((l) => l.action)).toEqual(['member_kyc.document_consent_recorded', 'member_kyc.document_consent_recorded_rolled_back']);
    expect((await consent(t, m)).status).toBe(200);
  });

  it('⭐ R29 — a consent whose COMMIT LANDS but whose acknowledgement is lost is answered as RECORDED: one row, ONE intent line, ⛔ a `_rolled_back` line for a consent that stands; the retry reuses it', async () => {
    const m = await seedMember(t);
    const fault = failIntakeCommitOnce(t.deps.pool, { lands: true, intakeKey: claim.intakeAdvisoryLockKey(m.pariwarId, m.memberId) });
    let r: Awaited<ReturnType<typeof consent>>;
    try {
      r = await consent(t, m);
    } finally {
      fault.restore();
    }
    expect(fault.fired(), 'the injected COMMIT fault never fired').toBe(true);
    expect(r.status).toBe(200);
    expect(await rows(t, `SELECT 1 FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`, [m.pariwarId])).toHaveLength(1);
    const lines = await rows<{ action: string }>(
      t,
      `SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'member_kyc.document_consent_recorded%' ORDER BY seq`,
      [m.pariwarId],
    );
    expect(lines.map((l) => l.action)).toEqual(['member_kyc.document_consent_recorded']);
    expect((await consent(t, m)).status).toBe(200);
    expect(await rows(t, `SELECT 1 FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`, [m.pariwarId])).toHaveLength(1);
  });

  it('⭐ R30 — a COMMIT read-back WAITS for the member\'s intake lock (an in-doubt transaction still holds it) and answers once it is released — ⛔ a bare fresh read that says "not landed" while the old transaction is about to commit', async () => {
    const m = await seedMember(t);
    const pariwarId = ids.pariwarId(m.pariwarId);
    const memberId = ids.memberId(m.memberId);
    const holder = await openScopeTx(t.deps, m.pariwarId);
    let released = false;
    try {
      await claim.lockAndReadDeathReport(holder.client, pariwarId, memberId); // the "original transaction", still open
      let settled = false;
      const read = readAfterAmbiguousCommit(t.deps, m.pariwarId, pariwarId, memberId, async () => 'answered').then((v) => {
        settled = true;
        return v;
      });
      // OBSERVE the wait (round 2, S7): a backend is waiting on an advisory lock — ⛔ a fixed sleep, which a slow pool passes by luck.
      const waiting = async (): Promise<boolean> => (await t.deps.pool.query(`SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND NOT granted`)).rows.length > 0;
      for (let i = 0; i < 100 && !(await waiting()); i += 1) await new Promise((r) => setTimeout(r, 20));
      expect(await waiting(), 'no backend is waiting on the intake lock').toBe(true);
      expect(settled, 'the read-back answered while the intake lock was still held').toBe(false);
      released = true;
      await closeScopeTx(holder, false); // the original transaction ends: the lock is released
      expect(await read).toBe('answered');
    } finally {
      if (!released) await closeScopeTx(holder, false);
    }
  });

  it('⭐ R30 / S1 — END TO END: a consent whose COMMIT did not land HERE while the in-doubt transaction still holds the lock and LANDS the consent a moment later — the handler\'s read-back waits, sees it landed, and answers 200 with ONE line (⛔ "not landed", a `_rolled_back` line and a 500)', async () => {
    const m = await seedMember(t);
    const pariwarId = ids.pariwarId(m.pariwarId);
    const memberId = ids.memberId(m.memberId);
    let holder: Awaited<ReturnType<typeof openScopeTx>> | undefined;
    const fault = failIntakeCommitOnce(t.deps.pool, {
      lands: false,
      intakeKey: claim.intakeAdvisoryLockKey(m.pariwarId, m.memberId),
      afterEnd: async () => {
        // The "original backend": it takes the lock the faulted transaction just released and writes the consent — then finishes LATER.
        const intent = await rows<{ audit_id: string }>(
          t,
          `SELECT audit_id FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'member_kyc.document_consent_recorded' ORDER BY seq DESC LIMIT 1`,
          [m.pariwarId],
        );
        holder = await openScopeTx(t.deps, m.pariwarId);
        await claim.lockAndReadDeathReport(holder.client, pariwarId, memberId);
        await kyc.recordIdentityDocumentStorageConsent(holder.tx, { pariwarId, memberId, locale: 'hi', auditId: intent[0]!.audit_id, version: kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION });
        const h = holder;
        setTimeout(() => void closeScopeTx(h, true), 400);
      },
    });
    const started = Date.now();
    let r: Awaited<ReturnType<typeof consent>>;
    try {
      r = await consent(t, m);
    } finally {
      fault.restore();
    }
    expect(fault.fired(), 'the injected COMMIT fault never fired').toBe(true);
    expect(Date.now() - started, 'the read-back did not wait for the in-doubt transaction').toBeGreaterThanOrEqual(300);
    expect(r.status).toBe(200);
    const lines = await rows<{ action: string }>(
      t,
      `SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'member_kyc.document_consent_recorded%' ORDER BY seq`,
      [m.pariwarId],
    );
    expect(lines.map((l) => l.action)).toEqual(['member_kyc.document_consent_recorded']);
    expect(await rows(t, `SELECT 1 FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`, [m.pariwarId])).toHaveLength(1);
  });

  it('⭐ R29 / S3 — the consent COMMIT did not land AND the read-back itself FAILS: the outcome is UNKNOWN — a 5xx, the intent line stands with ⛔ no `_rolled_back` (a consent may stand), and the retry still works', async () => {
    const m = await seedMember(t);
    const fault = failIntakeCommitOnce(t.deps.pool, { lands: false, intakeKey: claim.intakeAdvisoryLockKey(m.pariwarId, m.memberId) });
    const spy = vi.spyOn(kyc, 'identityDocumentConsentLanded').mockRejectedValueOnce(new Error('read-back connection lost'));
    let r: Awaited<ReturnType<typeof consent>>;
    try {
      r = await consent(t, m);
    } finally {
      fault.restore();
      spy.mockRestore();
    }
    expect(fault.fired(), 'the injected COMMIT fault never fired').toBe(true);
    expect(r.status).toBeGreaterThanOrEqual(500);
    const lines = await rows<{ action: string }>(
      t,
      `SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'member_kyc.document_consent_recorded%' ORDER BY seq`,
      [m.pariwarId],
    );
    expect(lines.map((l) => l.action)).toEqual(['member_kyc.document_consent_recorded']); // ⛔ `_rolled_back`: the row MAY exist
    expect((await consent(t, m)).status).toBe(200);
  });

  it('⭐ R31 — a request whose transaction BEGAN before the winner\'s still sees the winner\'s consent (⛔ `granted_at <= now()` is the transaction START: a second row and a second line)', async () => {
    const m = await seedMember(t);
    const pariwarId = ids.pariwarId(m.pariwarId);
    const memberId = ids.memberId(m.memberId);
    const loser = await openScopeTx(t.deps, m.pariwarId); // BEGIN first …
    let winner: Awaited<ReturnType<typeof openScopeTx>> | undefined;
    try {
      await new Promise((r) => setTimeout(r, 40));
      winner = await openScopeTx(t.deps, m.pariwarId); // … the winner's transaction starts LATER, takes the lock first, commits
      const intent = await audit.writeAuditEntry(t.deps.servicePool, {
        pariwarId: m.pariwarId,
        actorId: m.memberId,
        actorRole: null,
        action: 'member_kyc.document_consent_recorded',
        resourceLocator: `member:${m.memberId}:identity-document-consent`,
        requestPayloadHash: 'a'.repeat(64),
        traceId: null,
        responseStatus: 200,
      });
      await kyc.recordIdentityDocumentStorageConsent(winner.tx, { pariwarId, memberId, locale: 'hi', auditId: intent.auditId, version: kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION });
      const done = winner;
      winner = undefined;
      await closeScopeTx(done, true);
      expect(await kyc.hasOpenIdentityDocumentStorageConsent(loser.tx, pariwarId, memberId, kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION)).toBe(true);
    } finally {
      if (winner !== undefined) await closeScopeTx(winner, false); // a write that threw must not leak the winner's client
      await closeScopeTx(loser, false);
    }
  });

  // ⚠ This leg proves the INVARIANT under real concurrency; it does not by itself catch the old `now()` bug (that needs the loser's BEGIN
  // to land before the winner's — only the deterministic leg above guards R31).
  it('⭐ R31 / family 2 — two consents at once (two connections): exactly ONE row and ONE line, both answered 200', async () => {
    const m = await seedMember(t);
    const [a, b] = await Promise.all([consent(t, m), consent(t, m)]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(await rows(t, `SELECT 1 FROM consent_records WHERE pariwar_id = $1 AND consent_type = 'identity_document_storage'`, [m.pariwarId])).toHaveLength(1);
    expect(
      await rows(t, `SELECT 1 FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'member_kyc.document_consent_recorded'`, [m.pariwarId]),
    ).toHaveLength(1);
  });

  it('⭐ AC 6 / R14 — an upload emits ONE `document_uploaded` line naming the id, the kind and the size — ⛔ the key, ⛔ the bytes', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    const r = await upload(t, m, 'pan_card');
    expect(r.status).toBe(201);
    const lines = t.auditSink.ofType('member_kyc.document_uploaded').filter((e) => e.actorId === m.memberId);
    expect(lines).toHaveLength(1);
    expect(lines[0]!.context).toMatchObject({ document_id: r.body.document_id, kind: 'pan_card', replaced: 0 });
    // R34 — `context` is only HASHED into the persisted row: the LOCATOR is what names the document there.
    expect(lines[0]!.resourceLocator).toBe(`member:${m.memberId}:identity-document:${r.body.document_id}`);
    // … and through the PRODUCTION mapping (code review round 2, S5): the capturing sink applies no locator-shape guard, production's
    // does — a locator it rejects silently falls back to `user:<actor>`.
    expect(authEventToAuditInput(lines[0]!).resourceLocator).toBe(`member:${m.memberId}:identity-document:${r.body.document_id}`);
    expect(JSON.stringify(lines[0])).not.toContain('identity-documents/');
  });

  it('⭐ R8 — the member write routes are limited PER MEMBER: the N+1th consent / upload / submit is 429; another member and the status read are untouched', async () => {
    const limited = await createTestApp({ env: { WRITE_RATE_MAX: '2' } });
    try {
      const a = await seedMember(limited);
      const b = await seedMember(limited);
      // Each route keeps its OWN count (the limiter is per route): the third request of each is the 429, wherever the first two went.
      const codes = async (call: () => Promise<{ status: number }>): Promise<number[]> => [(await call()).status, (await call()).status, (await call()).status];
      expect(await codes(() => consent(limited, a))).toEqual([200, 200, 429]);
      expect(await codes(() => upload(limited, a, 'pan_card'))).toEqual([201, 201, 429]);
      expect(await codes(() => submit(limited, a))).toEqual([409, 409, 429]); // an incomplete set is a 409 — it still counts
      expect(await codes(() => status(limited, a))).toEqual([200, 200, 200]); // the read is not limited
      expect((await consent(limited, b)).status).toBe(200); // another member's bucket is untouched
    } finally {
      await teardown(limited);
    }
  });

  it('⭐ I9 / R14 — an UPLOAD that arrives while a submit is in flight WAITS for it: the submit never pairs photos from two attempts (the held copies are unchanged; the late upload is 409 `kyc.not_pending`)', async () => {
    const m = await seedMember(t);
    await consent(t, m);
    for (const kind of ['pan_card', 'aadhaar_masked', 'selfie']) await upload(t, m, kind);
    const heldBefore = (await docRows(t, m)).map((d) => d.document_id).sort();
    // The overlap is OBSERVED (R15): the submit, inside its transaction, waits until the upload is either WAITING on this member's
    // intake advisory lock (the lock held — the expected path) or has reached the writer itself (the lock gone — the mutant).
    const lockKey = claim.intakeAdvisoryLockKey(m.pariwarId, m.memberId);
    const lockClass = String(lockKey >> 32n);
    const lockObj = String(lockKey & 0xffffffffn);
    const realStore = kyc.storeIdentityDocumentCopy;
    let uploadReachedWriter = false;
    const storeSpy = vi.spyOn(kyc, 'storeIdentityDocumentCopy').mockImplementation(async (client, input) => {
      uploadReachedWriter = true;
      return realStore(client, input);
    });
    const realSubmit = kyc.submitIdentityDocumentSet;
    let submitInside!: () => void;
    const submitIsInside = new Promise<void>((resolve) => {
      submitInside = resolve;
    });
    const submitSpy = vi.spyOn(kyc, 'submitIdentityDocumentSet').mockImplementation(async (db, p, mid) => {
      submitInside();
      const deadline = Date.now() + 10_000;
      while (!uploadReachedWriter && Date.now() < deadline) {
        const waiting = await t.pool.query(
          `SELECT 1 FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND classid = $1::oid AND objid = $2::oid AND objsubid = 1`,
          [lockClass, lockObj],
        );
        if ((waiting.rowCount ?? 0) > 0) break;
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
      return realSubmit(db, p, mid);
    });
    let submitted: Awaited<ReturnType<typeof submit>>;
    let retake: Awaited<ReturnType<typeof upload>>;
    try {
      const inFlight = submit(t, m);
      await submitIsInside;
      [submitted, retake] = await Promise.all([inFlight, upload(t, m, 'pan_card')]); // a re-take of the PAN, mid-submit
    } finally {
      submitSpy.mockRestore();
      storeSpy.mockRestore();
    }
    expect(submitted.status).toBe(200);
    expect([retake.status, errCode(retake)]).toEqual([409, 'kyc.not_pending']);
    const after = await docRows(t, m);
    expect(after).toHaveLength(3); // no fourth copy
    expect(after.every((d) => d.destroyed_reason === null)).toBe(true); // the PAN was NOT replaced
    expect(after.map((d) => d.document_id).sort()).toEqual(heldBefore);
    expect([...t.identityDocumentStorage.store.keys()].filter((k) => k.includes(m.memberId))).toHaveLength(3); // the late object was cleaned up
  });

  it('⭐ AC 6 (a) / Trap 19 / R14 — a COMMIT that threw and whose read-back says it did NOT land deletes the new object', async () => {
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
      return (async () => {
        const client = (await realConnect())!;
        if (!patched.has(client)) {
          patched.add(client);
          const realQuery = client.query.bind(client) as (...a: unknown[]) => Promise<unknown>;
          (client as { query: unknown }).query = async (...a: unknown[]) => {
            if (armed && !fired && a[0] === 'COMMIT') {
              fired = true;
              await realQuery('ROLLBACK'); // nothing lands …
              throw new Error('Connection terminated unexpectedly'); // … and the COMMIT reports a failure; the read-back CAN connect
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
    expect(await docRows(t, m)).toEqual([]); // nothing landed
    expect([...t.identityDocumentStorage.store.keys()].filter((k) => k.includes(m.memberId))).toEqual([]); // and the object is gone
  });
});
