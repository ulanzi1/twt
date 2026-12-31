// The shared harness of Story 13.9's API specs (live DB, own-committing): a Pariwar people sign up to, field workers and people who sign in with
// their real code, officers with a real session (`field-worker/_registration-harness.ts`). Every name and number is made up, and unique, so a leg can
// ask "is this text anywhere?" of the whole database.

import { randomInt, randomUUID } from 'node:crypto';

import { encryption, featureFlags } from '@twt/domain';
import { expect } from 'vitest';

import { encryptFieldWorkerField } from '../../../src/modules/field-worker/field-worker-crypto.js';
import { normalizeMobile } from '../../../src/modules/auth/shared/mobile-index.js';
import { createHarness, type Harness, type Json } from '../field-worker/_registration-harness.js';
import { jpegWithGps, multipart, type Part } from '../memorial/_fixture.js';

export const START = '/api/v1/field-worker/me/registrations';
export const MINE = '/api/v1/member/registration-draft';
const ORIGIN = { origin: 'http://localhost:3001' };

export const mobileNumber = (): string => String(randomInt(6, 10)) + String(randomInt(0, 1_000_000_000)).padStart(9, '0');
/** An English name nobody else has: letters only (`EnglishScriptName`). */
export const personName = (): string => `Asha ${randomUUID().replace(/[^a-f]/g, '')}zq`;

export interface Res {
  readonly status: number;
  readonly body: Json;
  readonly raw: string;
  readonly headers: Record<string, unknown>;
}
export const codeOf = (r: Res): string | undefined => (r.body['error'] as { code?: string } | undefined)?.code;

export interface Worker {
  readonly id: string;
  readonly name: string;
  readonly mobile: string;
  readonly token: string;
  readonly code: string;
}
export interface Person {
  readonly memberId: string;
  readonly token: string;
}

/** The form's one field, as the phone sends it: a JPEG with a place in its metadata. */
export const photoFile = (bytes: Buffer = jpegWithGps(), contentType = 'image/jpeg'): Part => ({ kind: 'file', name: 'file', filename: 'photo.jpg', contentType, bytes });

export async function draftHarness(env: Record<string, string> = {}) {
  const h: Harness = await createHarness({ env: { REGISTRATION_DRAFTS_ENABLED: '1', REGISTRATION_DRAFT_SMS_READY: '1', REGISTRATION_DRAFT_PHOTOS_ENABLED: '1', ...env } });
  const pariwarId = h.freshPariwar();
  const config = h.deps.config as { defaultSignupPariwarId: string | null; registrationDraftsEnabled: boolean; registrationDraftSmsReady: boolean; registrationDraftPhotosEnabled: boolean };
  config.defaultSignupPariwarId = pariwarId;
  const pool = h.td.pool;

  async function call(method: 'GET' | 'POST' | 'PUT', url: string, token: string, body?: unknown, key: string | null = randomUUID()): Promise<Res> {
    const r = await h.app.inject({
      method,
      url,
      headers: { ...ORIGIN, authorization: `Bearer ${token}`, ...(method !== 'GET' && key !== null ? { 'idempotency-key': key } : {}) },
      ...(body === undefined ? {} : { payload: body as Json }),
    });
    let parsed: Json = {};
    try {
      parsed = r.json();
    } catch {
      parsed = {};
    }
    return { status: r.statusCode, body: parsed, raw: r.body, headers: r.headers as Record<string, unknown> };
  }

  async function verifyOtp(mobile: string): Promise<Json> {
    const asked = await h.app.inject({ method: 'POST', url: '/api/v1/member/auth/otp/request', payload: { mobile }, headers: ORIGIN });
    expect(asked.statusCode).toBe(200);
    // The limiter's `__global__` counter is one row for EVERY spec file on the database, capped at 1000 a window. These sign-ins are only
    // setup, and on top of the other files' they pushed a whole-suite run over it: 429 in files that never heard of drafts (2026-12-29, 1010
    // in one window, 75 of them these). Given back at once. ⛔ The per-number counter is left as it is.
    await pool.query(
      `UPDATE otp_rate_buckets SET count = count - 1
        WHERE phone_key = '__global__' AND bucket_epoch = (SELECT max(bucket_epoch) FROM otp_rate_buckets WHERE phone_key = '__global__')`,
    );
    const otp = h.td.stepUpDelivery.last!.code;
    const v = await h.app.inject({ method: 'POST', url: '/api/v1/member/auth/otp/verify', payload: { mobile, otp, deviceId: `d-${randomUUID()}` }, headers: ORIGIN });
    expect(v.statusCode, v.body).toBe(200);
    return v.json();
  }

  async function worker(o: { district?: string; pariwarId?: string } = {}): Promise<Worker> {
    const p = o.pariwarId ?? pariwarId;
    const [id, mobile, name, code] = [randomUUID(), mobileNumber(), `Worker ${personName()}`, String(randomInt(100_000, 1_000_000))];
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                    registered_by_display, current_state, state_event_version, kyc_status, district, audit_id, approved_by_display)
         VALUES ($1, $2, $3, 'enc:v1:m', $4, $5, 'Seed Admin', 'active', 1, 'completed', $6, $7, 'Seed Approver')`,
        [id, p, await encryptFieldWorkerField(name, p, h.deps.encryption), `seed-${id}`, randomUUID(), o.district ?? 'Patna', randomUUID()],
      );
      await c.query("SET LOCAL session_replication_role = 'origin'");
      await c.query('INSERT INTO field_worker_attribution_codes (pariwar_id, field_worker_id, code, allocation_attempts) VALUES ($1, $2, $3, 1)', [p, id, code]);
      const index = await encryption.fieldWorkerLoginIndex(normalizeMobile(mobile) as string, h.deps.encryption);
      await c.query('INSERT INTO field_worker_login_index (field_worker_id, pariwar_id, blind_index) VALUES ($1, $2, $3)', [id, p, index]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    const session = await verifyOtp(mobile);
    expect(session.sessionType).toBe('field_worker_session');
    return { id, name, mobile, code, token: session.accessToken as string };
  }

  /** The person signs in on their own phone for the first time: the real code, then the member row (`signup/create`). */
  async function person(mobile: string): Promise<Person> {
    const v = await verifyOtp(mobile);
    expect(v.sessionType).toBe('signup_continuation');
    const created = await h.app.inject({
      method: 'POST',
      url: '/api/v1/member/auth/signup/create',
      payload: { mobile, deviceId: `d-${randomUUID()}` },
      headers: { ...ORIGIN, authorization: `Bearer ${v.signupContinuationToken as string}` },
    });
    expect(created.statusCode, created.body).toBeLessThan(300);
    const { rows } = await pool.query<{ id: string }>('SELECT member_id AS id FROM members WHERE pariwar_id = $1 ORDER BY created_at DESC LIMIT 1', [pariwarId]);
    return { memberId: rows[0]!.id, token: (created.json() as Json).accessToken as string };
  }

  const start = (w: Worker, o: { mobile?: string; name?: string; key?: string } = {}): Promise<Res> =>
    call('POST', START, w.token, { mobile: o.mobile ?? mobileNumber(), personName: o.name ?? personName() }, o.key);

  async function send(url: string, token: string, parts: readonly Part[], key: string | null): Promise<Res> {
    const { body, ct } = multipart(parts);
    const r = await h.app.inject({ method: 'POST', url, headers: { ...ORIGIN, authorization: `Bearer ${token}`, 'content-type': ct, ...(key === null ? {} : { 'idempotency-key': key }) }, payload: body });
    return { status: r.statusCode, body: r.json(), raw: r.body, headers: r.headers as Record<string, unknown> };
  }
  /** Story 13.9a — the worker photographs into their draft. */
  const photo = (w: Worker, draftId: unknown, kind = 'pan_card', o: { parts?: readonly Part[]; key?: string | null } = {}): Promise<Res> =>
    send(`${START}/${String(draftId)}/photos?kind=${kind}`, w.token, o.parts ?? [photoFile()], o.key === undefined ? randomUUID() : o.key);
  /** The person sends their own. */
  const ownPhoto = (p: Person, kind: string): Promise<Res> => send(`/api/v1/member/kyc/documents?kind=${kind}`, p.token, [photoFile()], randomUUID());

  const photoRows = async (draftId: unknown): Promise<{ photo_id: string; kind: string; stored: boolean; doomed: boolean }[]> =>
    (await pool.query<{ photo_id: string; kind: string; stored: boolean; doomed: boolean }>(
      'SELECT photo_id, kind, stored_at IS NOT NULL AS stored, doomed_at IS NOT NULL AS doomed FROM registration_draft_photos WHERE draft_id = $1 ORDER BY captured_at, photo_id',
      [draftId],
    )).rows;
  const objectOf = (photoId: string): string => `pariwar/${pariwarId}/registration-drafts/${photoId}`;
  const stored = (photoId: string): boolean => h.td.identityDocumentStorage.store.has(objectOf(photoId));

  /** Run with DigiLocker the ONLY way in this Pariwar: a flag version IN FORCE, never the config's default (TR11). */
  async function digilockerOnly<T>(run: () => Promise<T>): Promise<T> {
    await pool.query(
      `INSERT INTO feature_flag_versions (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
       VALUES ('kyc_manual_fallback', $1, $2, '{"clauses":[]}'::jsonb, 'full', false, 'solo-builder', '2027-12-31', now() - interval '1 minute', NULL, 'Story 13.9a test')`,
      [pariwarId, featureFlags.DEFAULT_FLAG_VERSION + 1],
    );
    featureFlags.clearFlagCache();
    try {
      return await run();
    } finally {
      await dropFlags();
    }
  }
  async function dropFlags(): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('DELETE FROM feature_flag_versions WHERE pariwar_id = $1', [pariwarId]);
      await c.query('COMMIT');
    } finally {
      c.release();
      featureFlags.clearFlagCache();
    }
  }

  /** Move a draft past its day 30, as time would (its dates are frozen for everybody). */
  async function expire(draftId: string): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(`UPDATE registration_drafts SET started_at = started_at - interval '31 days', expires_at = expires_at - interval '31 days' WHERE draft_id = $1`, [draftId]);
      await c.query('COMMIT');
    } finally {
      c.release();
    }
  }

  /** The sweep handed the text over: from now on it "went, or may have gone". */
  const textWent = async (draftId: string): Promise<void> => {
    await pool.query(`UPDATE registration_draft_sms_sends SET outcome = 'attempting', claim_token = 't' WHERE draft_id = $1`, [draftId]);
    await pool.query(`UPDATE registration_draft_sms_sends SET outcome = 'accepted', provider_message_id = 'm1' WHERE draft_id = $1`, [draftId]);
  };

  const auditLines = async (like: string): Promise<Json[]> =>
    (await pool.query<Json>('SELECT action, actor_id, actor_role, resource_locator, request_payload_hash FROM audit_log_entries WHERE resource_locator LIKE $1 ORDER BY seq', [like])).rows;

  async function cleanup(): Promise<void> {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      for (const table of [
        'registration_draft_photos', 'member_identity_documents', 'member_identity_document_sets', 'kyc_transactions',
        'registration_draft_refusals', 'registration_draft_sms_sends', 'registration_drafts', 'member_attribution_disowned', 'member_attribution',
        'member_postings', 'member_designations', 'member_nominees', 'member_kyc_profiles', 'consent_records', 'member_identities', 'members', 'workplaces',
      ]) {
        await c.query(`DELETE FROM ${table} WHERE pariwar_id = $1`, [pariwarId]);
      }
      await c.query(`DELETE FROM events_log WHERE pariwar_id = $1`, [pariwarId]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      console.error('[registration-draft harness] cleanup:', (e as Error).message);
    } finally {
      c.release();
    }
    await h.cleanup();
  }

  return { h, pool, pariwarId, config, call, worker, person, start, photo, ownPhoto, photoRows, objectOf, stored, digilockerOnly, expire, textWent, auditLines, cleanup };
}
export type DraftHarness = Awaited<ReturnType<typeof draftHarness>>;
