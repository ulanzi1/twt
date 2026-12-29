// Story 13.3b — the field worker's people page and the counts on the home (Task 2.5; AC2–AC9; I1–I7; QB1–QB6).
// Live DB; skips without DATABASE_URL. Own-committing (the read writes through `withCompensatingAudit` on the service pool): every test
// uses fresh Pariwars and asserts by its own ids, ⛔ counts across a table. Workers are seeded as 13.3a's sign-in spec seeds them (the
// registration route's three writes) and sign in through the real OTP; people are seeded in the shape signup leaves them, with REAL
// Tier-1 names (`encryptKycField` under the test KMS) so the decrypt runs for real. The switch is a Pariwar-scoped
// `field_worker_people_list` version written directly (the `_joining-fee-flag.ts` precedent — the flip API's ladder tests the flip).
// ⚠ The flag cache (5 s per Pariwar): a version is seeded BEFORE the first read of its Pariwar; every test mints fresh Pariwars.
// Story 13.3f (AC4) — each line is the joining checklist (eleven fields since DL8 — `removed`; twelve since Story 3.20 — `designationGiven`); the counts are three. `seedPerson` gains the checklist's records
// (terms, a posting, a nominee, a health form) and an identity act; the photos route is SEEDED per Pariwar (`freshPariwar({ route })`,
// 13.3f review CR2-P1 — a persisted `kyc_manual_fallback` version, ⛔ the config default): OPEN for "new photos needed", a `lock-in`
// canary for the CLOSED word — either proves the route passes the seam in the right polarity.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { encryption, featureFlags, fieldWorker, member as memberDomain, memberAttribution } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { encryptMobile, mobileBlindIndex, normalizeMobile } from '../../src/modules/auth/shared/mobile-index.js';
import { peopleCountsOrNull } from '../../src/modules/field-worker-self/people-counts.js';
import { ADMIN_SESSION_COOKIE } from '../../src/plugins/session/index.js';
import { fileClaim } from './_death-report-fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

type Json = Record<string, unknown>;
type WorkerState = 'pending_kyc' | 'active' | 'suspended' | 'terminated';

function randomMobile(): string {
  let n = String(6 + Math.floor(Math.random() * 4));
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}
const randomCode = (): string => String(100000 + Math.floor(Math.random() * 900000));
const PEOPLE = '/api/v1/field-worker/me/members';
/** Story 13.6a — a line nobody was asked about, and which may not be (not joined, or nameless). */
const noReach = { state: 'none', askedOn: null, mayAsk: false } as const;
const ME = '/api/v1/field-worker/me';

interface PersonSeed {
  readonly code: string;
  readonly name?: string;
  readonly strength?: 'aadhaar_kyc' | 'self_declared' | 'documents_uploaded';
  /** Story 13.3f — the checklist's record steps. */
  readonly tc?: boolean;
  readonly posting?: boolean;
  /** Story 3.20 (`-633` Q5 A) — a designation row with a value. */
  readonly designation?: boolean;
  readonly nominees?: boolean;
  readonly medical?: boolean;
  /** Story 13.3f — a LIVE `not_confirmed` identity act for this reason (decided an hour ago). */
  readonly notConfirmed?: 'documents_unreadable' | 'details_do_not_match';
  /** Days before today (IST) the code was entered. Default 0. */
  readonly enteredDaysAgo?: number;
  /** Submit: the event and days before today. */
  readonly joined?: { type: 'member.vyawastha_shulk_paid' | 'member.joining_submitted'; daysAgo?: number };
  readonly receipt?: boolean;
  readonly contribution?: boolean;
  /** The lifecycle label the member is seeded in (default `pending-fee`). */
  readonly state?: string;
  /** A moderation TERMINATED overlay on the member's own stream — orthogonal to the lifecycle label (10.16–10.23). */
  readonly terminated?: boolean;
}

describe.skipIf(!hasDatabase)('Story 13.3b — the field worker’s people and counts (live DB)', { timeout: 60_000 }, () => {
  let t: TestApp;
  const pariwars: string[] = [];

  beforeAll(async () => {
    t = await createTestApp();
  });

  afterAll(async () => {
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const users = (await c.query<{ id: string }>('SELECT user_id AS id FROM field_worker_logins WHERE pariwar_id::text = ANY($1)', [pariwars])).rows.map((r) => r.id);
      await c.query('DELETE FROM field_worker_refresh_tokens WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM role_grants WHERE user_id = ANY($1::uuid[])', [users]);
      await c.query('DELETE FROM field_worker_logins WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM users WHERE id = ANY($1::uuid[])', [users]);
      await c.query('DELETE FROM field_worker_login_index WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_worker_attribution_codes WHERE pariwar_id::text = ANY($1)', [pariwars]);
      // Story 13.3c — the workers' visit plans and each visit's own stream go before the workers (replica mode disables the FK).
      await c.query('DELETE FROM events_log WHERE stream_id IN (SELECT visit_id FROM field_worker_visit_plans WHERE pariwar_id::text = ANY($1))', [pariwars]);
      // Story 13.6 (0246) — the patterns go first: replica mode disables their FK, and an orphan would feed a later sweep or queue read.
      await c.query('DELETE FROM field_worker_signals WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_worker_visit_plans WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_worker_reach_checks WHERE pariwar_id::text = ANY($1)', [pariwars]); // Story 13.6a — before the lines it names (F12)
      await c.query('DELETE FROM field_workers WHERE pariwar_id::text = ANY($1)', [pariwars]);
      for (const table of [
        'member_contribution_ledger',
        'vyawastha_shulk_receipts',
        // Story 13.3f — the checklist's rows.
        'member_identity_validations',
        'member_medical_disclosures',
        'member_nominees',
        'member_postings',
        'member_designations', // Story 3.20
        'consent_records',
        'member_kyc_profiles',
        'member_attribution',
        'member_identities',
        'events_log',
        'members',
        'feature_flag_versions',
        'pariwar_passport',
      ]) {
        await c.query(`DELETE FROM ${table} WHERE pariwar_id::text = ANY($1)`, [pariwars]);
      }
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    await teardown(t);
  }, 60_000);

  async function freshPariwar(o: { list?: 'full' | 'off' | 'rolled_back' | 'canary'; route?: 'open' | 'closed' } = {}): Promise<string> {
    const pid = randomUUID();
    pariwars.push(pid);
    await t.pool.query(
      `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
         VALUES ($1, 'People Pariwar', 'People Pariwar', 'People Trust', $2, 'hi')`,
      [pid, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' })],
    );
    if (o.list !== undefined) {
      await t.pool.query(
        `INSERT INTO feature_flag_versions (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
           VALUES ('field_worker_people_list', $1, $2, '{"clauses":[]}'::jsonb, $3, false, 'solo-builder', '2027-12-31', now() - interval '1 minute', NULL, 'Story 13.3b test')`,
        [pid, featureFlags.DEFAULT_FLAG_VERSION + 1, o.list],
      );
    }
    // 13.3f review (CR2-P1) — the photos route, SEEDED, never left to `KYC_MANUAL_FALLBACK_ENABLED`'s default. The flag is named for the
    // CUTOVER (`kyc_manual_fallback` enabled = DigiLocker only = the route CLOSED): `open` is a persisted `off` version (a persisted
    // version, ⛔ the config default, decides); `closed` is a `canary` version whose one clause matches only `lock-in`, so a
    // `pending-valid` person in the same Pariwar stays OPEN — the cohort is read per member state, once per state.
    if (o.route !== undefined) {
      await t.pool.query(
        `INSERT INTO feature_flag_versions (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
           VALUES ('kyc_manual_fallback', $1, $2, $3::jsonb, $4, false, 'solo-builder', '2027-12-31', now() - interval '1 minute', NULL, 'Story 13.3f review test')`,
        [
          pid,
          featureFlags.DEFAULT_FLAG_VERSION + 1,
          JSON.stringify({ clauses: o.route === 'closed' ? [{ dimension: 'member_state', op: 'eq', values: ['lock-in'] }] : [] }),
          o.route === 'closed' ? 'canary' : 'off',
        ],
      );
    }
    return pid;
  }

  async function seedWorker(pid: string, mobile: string, o: { state?: WorkerState; district?: string; code?: string } = {}): Promise<{ id: string; code: string }> {
    const id = randomUUID();
    const code = o.code ?? randomCode();
    const state = o.state ?? 'active';
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                    registered_by_display, current_state, state_event_version, kyc_status, district, audit_id,
                                    state_reason_code, ended_on, approved_by_display)
           VALUES ($1, $2, 'enc:v1:seed-name', 'enc:v1:seed-mobile', $3, $4, 'Seed Admin', $5::field_worker_state, 1, $6, $7, $8, $9, $10,
                   CASE WHEN $5::text = 'pending_kyc' THEN NULL ELSE 'Seed Approver' END)`,
        [
          id,
          pid,
          `seed-${id}`,
          randomUUID(),
          state,
          state === 'pending_kyc' ? 'pending' : 'completed',
          o.district ?? 'Patna',
          randomUUID(),
          state === 'suspended' ? 'under_review' : state === 'terminated' ? 'left_voluntarily' : null,
          state === 'terminated' ? '2026-12-01' : null,
        ],
      );
      await c.query("SET LOCAL session_replication_role = 'origin'");
      await c.query('INSERT INTO field_worker_attribution_codes (pariwar_id, field_worker_id, code, allocation_attempts) VALUES ($1, $2, $3, 1)', [pid, id, code]);
      const hash = await encryption.fieldWorkerLoginIndex(normalizeMobile(mobile) as string, t.deps.encryption);
      await c.query('INSERT INTO field_worker_login_index (field_worker_id, pariwar_id, blind_index) VALUES ($1, $2, $3)', [id, pid, hash]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return { id, code };
  }

  async function setWorkerState(pid: string, id: string, state: WorkerState): Promise<void> {
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `UPDATE field_workers SET current_state = $3, state_event_version = state_event_version + 1, state_reason_code = $4, ended_on = $5
          WHERE pariwar_id = $1 AND field_worker_id = $2`,
        [pid, id, state, state === 'suspended' ? 'under_review' : state === 'terminated' ? 'left_voluntarily' : null, state === 'terminated' ? '2026-12-01' : null],
      );
      await c.query('COMMIT');
    } finally {
      c.release();
    }
  }

  /** A person who entered `code`, in the shape signup leaves them; the name is a REAL Tier-1 envelope. */
  async function seedPerson(pid: string, o: PersonSeed): Promise<{ memberId: string; attributionId: string }> {
    const memberId = randomUUID();
    const attributionId = randomUUID();
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, 1)`, [memberId, pid, o.state ?? 'pending-fee']);
      await c.query(
        `INSERT INTO member_attribution (attribution_id, member_id, pariwar_id, attribution_source, captured_at)
           VALUES ($1, $2, $3, $4, now() - make_interval(days => $5::int))`,
        [attributionId, memberId, pid, o.code, o.enteredDaysAgo ?? 0],
      );
      if (o.name !== undefined) {
        await c.query(
          `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
             VALUES ($1, $2, $3, 'enc:v1:dob', $4, 'manual', false)`,
          [memberId, pid, await encryption.encryptKycField(o.name, pid, t.deps.encryption), o.strength ?? 'self_declared'],
        );
      }
      await c.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.signup_initiated', '{}', 1, $2)`, [memberId, pid]);
      if (o.joined) {
        await c.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
             VALUES ($1, $2, '{"from_state":"pending-fee","to_state":"lock-in"}', 2, $3, now() - make_interval(days => $4::int))`,
          [memberId, o.joined.type, pid, o.joined.daysAgo ?? 0],
        );
      }
      if (o.terminated) {
        await c.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.moderation.terminated', '{}', $3, $2)`, [memberId, pid, o.joined ? 3 : 2]);
      }
      if (o.receipt) {
        await c.query(
          `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
             VALUES ($1, $2, $3, $4, 110, 'upi_intent', now() + interval '1 year')`,
          [memberId, pid, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`],
        );
      }
      if (o.contribution) {
        await c.query(
          `INSERT INTO member_contribution_ledger (confirmed_event_id, pariwar_id, member_id, pool_id, confirmed_at) VALUES ($1, $2, $3, $4, now())`,
          [randomUUID(), pid, memberId, randomUUID()],
        );
      }
      if (o.tc) {
        await c.query(
          `INSERT INTO consent_records (subject_id, pariwar_id, consent_type, granted_via_actor, consent_payload) VALUES ($1, $2, 'tc_acceptance', 'member_self', '{}')`,
          [memberId, pid],
        );
      }
      if (o.posting) await c.query(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, 'Patna')`, [memberId, pid]);
      if (o.designation) await c.query(`INSERT INTO member_designations (member_id, pariwar_id, designation) VALUES ($1, $2, 'सहायक अध्यापक')`, [memberId, pid]);
      if (o.nominees) {
        await c.query(
          `INSERT INTO member_nominees (member_id, pariwar_id, rank, name_ciphertext, relationship, mobile_ciphertext, split_pct)
             VALUES ($1, $2, 1, 'enc:v1:nominee', 'spouse', 'enc:v1:nominee-mobile', 100)`,
          [memberId, pid],
        );
      }
      if (o.medical) {
        const consent = await c.query<{ id: string }>(
          `INSERT INTO consent_records (subject_id, pariwar_id, consent_type, granted_via_actor, consent_payload) VALUES ($1, $2, 'marketing', 'member_self', '{}') RETURNING consent_id AS id`,
          [memberId, pid],
        );
        await c.query(
          `INSERT INTO member_medical_disclosures (member_id, pariwar_id, ima_list_version, disclosed_conditions_ciphertext, condition_count,
                                                   acknowledgment_text_locale, clause_version_id, consent_id)
             VALUES ($1, $2, 'ima-v1', 'enc:v1:conditions', 0, 'en', $3, $4)`,
          [memberId, pid, randomUUID(), consent.rows[0]!.id],
        );
      }
      if (o.notConfirmed) {
        const [evidence, document] = o.notConfirmed === 'documents_unreadable' ? ['uploaded_documents', null] : ['photo_id_in_person', 'pan_card'];
        await c.query(
          `INSERT INTO member_identity_validations (pariwar_id, member_id, outcome, evidence_kind, document_kind, not_confirmed_reason, note_ciphertext,
                                                    kyc_profile_updated_at, decided_by_actor_id, decided_by_display, decided_at)
             VALUES ($1, $2, 'not_confirmed', $3, $4, $5, 'enc:v1:note', now(), 'staff', 'Asha District Admin', now() - interval '1 hour')`,
          [pid, memberId, evidence, document, o.notConfirmed],
        );
      }
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    return { memberId, attributionId };
  }

  /**
   * An erasure as the projector and `anonymize.ts` leave it: the state the REAL reducer gives `member.rtbf_anonymized` from `from`
   * (code review 2026-12-08 — ⛔ a hand-typed `'anonymized'`: F6's "the state covers BOTH erasure routes" is then the reducer's answer,
   * asserted, not assumed), the KYC name a real `[anonymized]` envelope. `from` is `withdrawn` (the member's own request) or any other
   * label under a TERMINATED overlay (the off-portal route).
   */
  async function erase(pid: string, memberId: string, from: string = 'withdrawn'): Promise<void> {
    const after = memberDomain.memberStateMachine.step(from as memberDomain.MemberLifecycleState, { type: 'member.rtbf_anonymized', payload: {} });
    expect(after).toBe('anonymized');
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SET LOCAL app.member_state_writer = 'on'`);
      await c.query(`UPDATE members SET state = $2, state_event_version = state_event_version + 1 WHERE member_id = $1`, [memberId, after]);
      await c.query(`UPDATE member_kyc_profiles SET name_ciphertext = $2 WHERE member_id = $1`, [memberId, await encryption.encryptKycField('[anonymized]', pid, t.deps.encryption)]);
      await c.query('COMMIT');
    } finally {
      c.release();
    }
  }

  async function call(url: string, token?: string, extra: Record<string, string> = {}): Promise<{ status: number; body: Json; headers: Record<string, unknown> }> {
    const res = await t.app.inject({ method: 'GET', url, headers: { origin: 'http://localhost:3001', ...(token ? { authorization: `Bearer ${token}` } : {}), ...extra } });
    let body: Json = {};
    try {
      body = res.json();
    } catch {
      body = {};
    }
    return { status: res.statusCode, body, headers: res.headers as Record<string, unknown> };
  }
  const code = (r: { body: Json }) => (r.body['error'] as { code?: string } | undefined)?.code;

  async function signIn(mobile: string): Promise<string> {
    const r = await t.app.inject({ method: 'POST', url: '/api/v1/member/auth/otp/request', payload: { mobile }, headers: { origin: 'http://localhost:3001' } });
    expect(r.statusCode).toBe(200);
    const v = await t.app.inject({
      method: 'POST',
      url: '/api/v1/member/auth/otp/verify',
      payload: { mobile, otp: t.stepUpDelivery.last!.code, deviceId: `phone-${randomUUID()}` },
      headers: { origin: 'http://localhost:3001' },
    });
    const body = v.json() as Json;
    expect(body.sessionType, JSON.stringify(body)).toBe('field_worker_session');
    return body.accessToken as string;
  }

  const auditRows = async (pid: string, action: string) =>
    (
      await t.pool.query<{ actor_id: string; actor_role: string; resource_locator: string; response_status: number }>(
        'SELECT actor_id, actor_role, resource_locator, response_status FROM audit_log_entries WHERE pariwar_id = $1 AND action = $2 ORDER BY seq',
        [pid, action],
      )
    ).rows;
  const userOf = async (fieldWorkerId: string) =>
    (await t.pool.query<{ user_id: string }>('SELECT user_id FROM field_worker_logins WHERE field_worker_id = $1', [fieldWorkerId])).rows[0]!.user_id;

  // ── AC8 — the switch ─────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC8: OFF (no version, off, rolled_back, canary with an empty cohort) ⇒ /me counts null and /me/members 404 people_unavailable — no read, no decrypt, no people line', async () => {
    for (const list of [undefined, 'off', 'rolled_back', 'canary'] as const) {
      const pid = await freshPariwar(list === undefined ? {} : { list });
      const mobile = randomMobile();
      const w = await seedWorker(pid, mobile);
      await seedPerson(pid, { code: w.code, name: 'Sita Devi' });
      const token = await signIn(mobile);
      const dek = vi.spyOn(t.deps.encryption.kms, 'decryptDek');
      try {
        const me = await call(ME, token);
        expect(me.status).toBe(200);
        expect(me.body).toEqual({ district: 'Patna', code: w.code, counts: null, nextVisits: [], canStartRegistrations: false });
        const r = await call(PEOPLE, token);
        expect(r.status, `${list}`).toBe(404);
        expect(code(r)).toBe('field_worker.people_unavailable');
        expect(dek).not.toHaveBeenCalled();
      } finally {
        dek.mockRestore();
      }
      expect(await auditRows(pid, 'field_worker.self_members_read')).toEqual([]);
    }
  });

  it('AC8 / fail closed: a switch read that THROWS ⇒ /me counts null and /me/members 404, both', async () => {
    const t2 = await createTestApp({
      fieldWorkerPeopleFlagRead: async () => {
        throw new Error('flag store unreachable (test)');
      },
    });
    try {
      const pid = randomUUID();
      pariwars.push(pid);
      await t2.pool.query(
        `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default) VALUES ($1, 'P', 'P', 'P Trust', $2, 'hi')`,
        [pid, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' })],
      );
      await t2.pool.query(
        `INSERT INTO feature_flag_versions (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
           VALUES ('field_worker_people_list', $1, $2, '{"clauses":[]}'::jsonb, 'full', false, 'solo-builder', '2027-12-31', now() - interval '1 minute', NULL, 'test')`,
        [pid, featureFlags.DEFAULT_FLAG_VERSION + 1],
      );
      const mobile = randomMobile();
      const saved = t;
      t = t2;
      try {
        const w = await seedWorker(pid, mobile);
        const token = await signIn(mobile);
        expect((await call(ME, token)).body).toEqual({ district: 'Patna', code: w.code, counts: null, nextVisits: [], canStartRegistrations: false });
        const r = await call(PEOPLE, token);
        expect(r.status).toBe(404);
        expect(code(r)).toBe('field_worker.people_unavailable');
      } finally {
        t = saved;
      }
    } finally {
      await teardown(t2);
    }
  });

  // Code review round 4 (BigDev "1", 2026-12-08) — `governance_boundary.yaml` rule (b): only THIS Pariwar's own version turns the list
  // on. The injected read reports an ENABLED decision from a GLOBAL version (a real global row would turn the list on for every Pariwar
  // in the shared test database, so the source is injected, ⛔ seeded); the Pariwar carries NO version of its own.
  it('AC8 / rule (b): an ENABLED decision from a GLOBAL version ⇒ /me counts null and /me/members 404, no decrypt, no read line', async () => {
    const t2 = await createTestApp({
      fieldWorkerPeopleFlagRead: async (_db, flagKey, _p, _c, _at, _d, options) => {
        const d = { flagKey, flagVersion: featureFlags.DEFAULT_FLAG_VERSION + 1, enabled: true, matchedClauseIndex: null, reason: 'state_full' as const };
        options?.onAccess?.(d, 'global');
        return d;
      },
    });
    const dek = vi.spyOn(t2.deps.encryption.kms, 'decryptDek');
    try {
      const pid = randomUUID();
      pariwars.push(pid);
      await t2.pool.query(
        `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default) VALUES ($1, 'P', 'P', 'P Trust', $2, 'hi')`,
        [pid, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' })],
      );
      const mobile = randomMobile();
      const saved = t;
      t = t2;
      try {
        const w = await seedWorker(pid, mobile);
        // A person with a name ON the code (patch review): with no one seeded, "no decrypt" would hold even if the list were wrongly on.
        await seedPerson(pid, { code: w.code, name: 'Sita Devi' });
        const token = await signIn(mobile);
        expect((await call(ME, token)).body).toEqual({ district: 'Patna', code: w.code, counts: null, nextVisits: [], canStartRegistrations: false });
        const r = await call(PEOPLE, token);
        expect(r.status).toBe(404);
        expect(code(r)).toBe('field_worker.people_unavailable');
        expect(dek).not.toHaveBeenCalled();
        expect(await auditRows(pid, 'field_worker.self_members_read')).toEqual([]);
      } finally {
        t = saved;
      }
    } finally {
      dek.mockRestore();
      await teardown(t2);
    }
  });

  // Code review 2026-12-08 — the counts are an OPTIONAL aggregate on a home whose whole purpose is the worker's own code. The injected
  // read runs a REAL failing statement on the scope transaction's client (22012, division by zero) — the exception that used to propagate
  // as a 500 with no code. Now: 200, the district AND the code, `counts: null`, the emit written, one logged error naming only the class
  // and the SQLSTATE, and the very next home is healthy. (The SAVEPOINT's own rollback is pinned by the unit test's SQL order: nothing
  // in `/me` queries after the counts, so this leg cannot tell it apart.)
  it('GET /me with the counts read FAILING in the database ⇒ 200 with the worker’s district and code, counts null, the emit written, one logged error; the next home is healthy', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    let fail = true;
    const logged: string[] = [];
    const t2 = await createTestApp({
      fieldWorkerPeopleCountsRead: async (client, input) => {
        if (fail) await client.query('SELECT 1 / 0');
        return memberAttribution.countAttributedForCode(client, input);
      },
      logStream: new Writable({ write: (chunk, _enc, done) => { logged.push(String(chunk)); done(); } }),
    });
    const saved = t;
    t = t2;
    try {
      const w = await seedWorker(pid, mobile);
      await seedPerson(pid, { code: w.code, name: 'Sita Devi' });
      const token = await signIn(mobile);
      const emitsBefore = t.auditSink.events.length;
      const me = await call(ME, token);
      expect(me.status, JSON.stringify(me.body)).toBe(200);
      expect(me.body).toEqual({ district: 'Patna', code: w.code, counts: null, nextVisits: [], canStartRegistrations: false });
      expect(t.auditSink.events.slice(emitsBefore).map((e) => e.type)).toEqual(['field_worker.self_home_read']);
      const errors = logged.filter((l) => l.includes('the people counts failed'));
      expect(errors).toHaveLength(1);
      // The line carries the class and the SQLSTATE and the request logger's own bookkeeping — ⛔ the code, ⛔ a name, ⛔ a member id.
      const line = JSON.parse(errors[0]!) as Record<string, unknown>;
      expect(line).toMatchObject({ error: 'error', sqlstate: '22012' });
      // Story 14.7a (AC10 — DL1 / DL2 / DL7 / DL10): the request logger's bookkeeping is now `severity`, `service`,
      // `logClass`, `requestId` (was `reqId`, Fastify's counter — now the `x-request-id` value) and `pariwarId` (the
      // field-worker guard's tenant id, from the request context); `pid` / `hostname` are gone (pino `base`).
      const bookkeeping = ['level', 'severity', 'time', 'service', 'logClass', 'requestId', 'pariwarId', 'msg', 'error', 'sqlstate'];
      expect(Object.keys(line).filter((k) => !bookkeeping.includes(k))).toEqual([]);
      expect(line['requestId']).toBe(me.headers['x-request-id']);
      fail = false;
      expect((await call(ME, token)).body).toEqual({ district: 'Patna', code: w.code, counts: { usedCode: 1, identityChecked: 0, feePaid: 0 }, nextVisits: [], canStartRegistrations: false });
    } finally {
      t = saved;
      await teardown(t2);
    }
  });

  // Code review round 3 (2026-12-09) — TWO guarded reads on ONE scope transaction: the counts, then the next visits (`-567`). The counts-only
  // leg above reaches only "counts fails, visits healthy". A failed read leaves its SAVEPOINT until the transaction ends and the next guard's
  // own SAVEPOINT nests inside it; each read's budget is reverted by its own `ROLLBACK TO`.
  it.each([
    ['the counts HEALTHY and the next visits FAILING', false],
    ['BOTH reads FAILING', true],
  ] as const)('GET /me with %s ⇒ 200 with the worker’s district and code, the healthy part intact, null for each failed part, ONE emit, one logged error per failed read; the next home is healthy', async (_what, countsFail) => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    let failCounts = countsFail;
    let failVisits = true;
    const logged: string[] = [];
    const t2 = await createTestApp({
      fieldWorkerPeopleCountsRead: async (client, input) => {
        if (failCounts) await client.query('SELECT 1 / 0');
        return memberAttribution.countAttributedForCode(client, input);
      },
      fieldWorkerNextVisitsRead: async (client, input) => {
        if (failVisits) await client.query('SELECT 1 / 0');
        return fieldWorker.nextVisitsForHome(client, input);
      },
      logStream: new Writable({ write: (chunk, _enc, done) => { logged.push(String(chunk)); done(); } }),
    });
    const saved = t;
    t = t2;
    try {
      const w = await seedWorker(pid, mobile);
      await seedPerson(pid, { code: w.code, name: 'Sita Devi' });
      const token = await signIn(mobile);
      const COUNTS = { usedCode: 1, identityChecked: 0, feePaid: 0 };
      const emitsBefore = t.auditSink.events.length;
      const me = await call(ME, token);
      expect(me.status, JSON.stringify(me.body)).toBe(200);
      expect(me.body).toEqual({ district: 'Patna', code: w.code, counts: countsFail ? null : COUNTS, nextVisits: null, canStartRegistrations: false });
      expect(t.auditSink.events.slice(emitsBefore).map((e) => e.type)).toEqual(['field_worker.self_home_read']);
      expect(logged.filter((l) => l.includes('the people counts failed'))).toHaveLength(countsFail ? 1 : 0);
      expect(logged.filter((l) => l.includes('the next visits failed'))).toHaveLength(1);
      failCounts = false;
      failVisits = false;
      expect((await call(ME, token)).body).toEqual({ district: 'Patna', code: w.code, counts: COUNTS, nextVisits: [], canStartRegistrations: false });
    } finally {
      t = saved;
      await teardown(t2);
    }
  });

  // Code review 2026-12-08 (round 2) — the helper against a REAL aborted transaction and a REAL timeout. The route-level test above
  // cannot tell the SAVEPOINT's rollback from a plain one (nothing in `/me` queries after the counts), so this is where it is pinned.
  describe('peopleCountsOrNull on a real transaction (helper level)', () => {
    const NO_INPUT = { pariwarId: randomUUID(), code: '123456' } as unknown as Parameters<typeof peopleCountsOrNull>[1];
    const quiet = { error: () => undefined };
    const COUNTS = { usedCode: 1, identityChecked: 0, feePaid: 0 };
    const timeoutOf = async (c: { query: (q: string) => Promise<{ rows: Array<{ v: string }> }> }) =>
      (await c.query(`SELECT current_setting('statement_timeout') AS v`)).rows[0]!.v;

    it('a failed statement leaves the transaction USABLE: `SELECT 1` on the same client works (RED without `ROLLBACK TO` — 25P02)', async () => {
      const c = await t.pool.connect();
      try {
        await c.query('BEGIN');
        const logged: object[] = [];
        const out = await peopleCountsOrNull(c as never, NO_INPUT, { error: (o) => void logged.push(o) }, async (cl) => { await cl.query('SELECT 1 / 0'); return COUNTS; });
        expect(out).toBeNull();
        expect(logged).toEqual([{ error: 'error', sqlstate: '22012' }]);
        expect((await c.query('SELECT 1 AS one')).rows).toEqual([{ one: 1 }]);
        await c.query('COMMIT');
      } finally {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    });

    it('a SLOW read is cancelled at its budget (57014), degrades to null, and the budget does not outlive the call — on the failure path and on the success path', async () => {
      const c = await t.pool.connect();
      try {
        await c.query('BEGIN');
        const before = await timeoutOf(c as never);
        const logged: object[] = [];
        const started = Date.now();
        const out = await peopleCountsOrNull(c as never, NO_INPUT, { error: (o) => void logged.push(o) }, async (cl) => { await cl.query('SELECT pg_sleep(30)'); return COUNTS; }, 150);
        expect(Date.now() - started).toBeLessThan(5_000); // cancelled at ~150 ms, ⛔ 30 s
        expect(out).toBeNull();
        expect(logged).toEqual([{ error: 'error', sqlstate: '57014' }]);
        expect(await timeoutOf(c as never)).toBe(before); // reverted by ROLLBACK TO
        // The success path sees the budget INSIDE the read, and puts it back.
        let inside = '';
        const ok = await peopleCountsOrNull(c as never, NO_INPUT, quiet, async (cl) => { inside = await timeoutOf(cl as never); return COUNTS; }, 2_500);
        expect(ok).toEqual(COUNTS);
        expect(['2500ms', '2.5s']).toContain(inside); // Postgres prints the setting in the unit it prefers
        expect(await timeoutOf(c as never)).toBe(before);
        // A cap ALREADY in force is never loosened: 200 ms stays 200 ms under a 2.5 s budget, and is put back afterwards.
        await c.query(`SET LOCAL statement_timeout = '200ms'`);
        let capped = '';
        await peopleCountsOrNull(c as never, NO_INPUT, quiet, async (cl) => { capped = await timeoutOf(cl as never); return COUNTS; }, 2_500);
        expect(capped).toBe('200ms');
        expect(await timeoutOf(c as never)).toBe('200ms');
        await c.query('COMMIT');
      } finally {
        await c.query('ROLLBACK').catch(() => undefined);
        c.release();
      }
    });
  });

  it('AC8: per Pariwar — ON in Pariwar A does not open Pariwar B', async () => {
    const a = await freshPariwar({ list: 'full' });
    const b = await freshPariwar();
    const ma = randomMobile();
    const mb = randomMobile();
    await seedWorker(a, ma);
    await seedWorker(b, mb);
    expect((await call(PEOPLE, await signIn(ma))).status).toBe(200);
    expect((await call(PEOPLE, await signIn(mb))).status).toBe(404);
  });

  // ── AC2–AC7 — the page, the steps, the windows, erasure, the audit, the counts ───────────────────────────────────────────────

  it('AC2–AC7: the strict page — named / not-joined / out-of-window / erased lines; zero decrypts outside the window; ONE chained line naming the released ids; counts on /me with zero decrypts', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const named = await seedPerson(pid, { code: w.code, name: '  Sita   Devi ', strength: 'aadhaar_kyc', enteredDaysAgo: 3 });
    const joined = await seedPerson(pid, {
      code: w.code,
      name: 'Ram Prasad',
      enteredDaysAgo: 2,
      joined: { type: 'member.vyawastha_shulk_paid', daysAgo: 1 },
      receipt: true,
      contribution: true,
    });
    const optional = await seedPerson(pid, { code: w.code, enteredDaysAgo: 1, joined: { type: 'member.joining_submitted' } });
    const old = await seedPerson(pid, { code: w.code, name: 'Old Name', enteredDaysAgo: 200 });
    const erasedJoined = await seedPerson(pid, { code: w.code, name: 'Gone Joined', enteredDaysAgo: 4, joined: { type: 'member.joining_submitted' } });
    const erasedEarly = await seedPerson(pid, { code: w.code, name: 'Gone Early', enteredDaysAgo: 5 });
    await seedPerson(pid, { code: randomCode(), name: 'Someone Else' });
    await erase(pid, erasedJoined.memberId);
    await erase(pid, erasedEarly.memberId);
    const token = await signIn(mobile);
    const userId = await userOf(w.id);

    const dek = vi.spyOn(t.deps.encryption.kms, 'decryptDek');
    const emitsBefore = t.auditSink.events.length;
    let r: Awaited<ReturnType<typeof call>>;
    try {
      r = await call(PEOPLE, token);
      // I6 — one decrypt per NAMED line (Sita, Ram), zero for the rest (no KYC row, out of window, erased).
      expect(dek).toHaveBeenCalledTimes(2);
    } finally {
      dek.mockRestore();
    }
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    expect(r.body.nextCursor).toBeNull();
    const items = r.body.items as Json[];
    // Newest code entry first; the erased-before-Submit person and the other code's person absent.
    expect(items.map((i) => i.attributionId)).toEqual([optional.attributionId, joined.attributionId, named.attributionId, erasedJoined.attributionId, old.attributionId]);
    const today = (await t.pool.query<{ d: string }>(`SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date::text AS d`)).rows[0]!.d;
    const yesterday = (await t.pool.query<{ d: string }>(`SELECT ((now() - interval '1 day') AT TIME ZONE 'Asia/Kolkata')::date::text AS d`)).rows[0]!.d;
    // 13.3f — the checklist (DL2: after Submit terms / nominees / health ✓ without their rows; ⛔ the first contribution).
    const afterSubmit = { termsAccepted: true, workplaceGiven: false, designationGiven: false, nomineesGiven: true, healthFormFilled: true } as const;
    const nothing = { termsAccepted: false, workplaceGiven: false, designationGiven: false, nomineesGiven: false, healthFormFilled: false } as const;
    expect(items[0]).toEqual({ attributionId: optional.attributionId, name: null, joinedOn: today, ...afterSubmit, identity: 'not_yet', fee: 'not_paid_optional', feeDaysLeft: 30, removed: false, reach: noReach });
    // `joined` sits in `pending-fee` (the seed's default label) with a typed-in KYC ⇒ DL3 step 6 ("will enter the check at Submit").
    expect(items[1]).toEqual({ attributionId: joined.attributionId, name: 'Ram Prasad', joinedOn: yesterday, ...afterSubmit, identity: 'waiting_for_check', fee: 'paid', feeDaysLeft: null, removed: false, reach: { ...noReach, mayAsk: true } });
    // I5 — the stored name whole, display whitespace collapsed.
    expect(items[2]).toEqual({ attributionId: named.attributionId, name: 'Sita Devi', joinedOn: null, ...nothing, identity: 'checked', fee: 'not_paid', feeDaysLeft: null, removed: false, reach: noReach });
    // `-564` Q1 B — erased after joining: listed, no name; 13.3f — Submit, identity, fee only.
    expect(items[3]).toEqual({
      attributionId: erasedJoined.attributionId,
      name: null,
      joinedOn: today,
      termsAccepted: null,
      workplaceGiven: null,
      designationGiven: null,
      nomineesGiven: null,
      healthFormFilled: null,
      identity: 'not_yet',
      fee: 'not_paid_optional',
      feeDaysLeft: 30,
      removed: false,
      reach: noReach,
    });
    expect(items[4]).toMatchObject({ attributionId: old.attributionId, name: null, joinedOn: null });

    // I7 — ONE chained line, the worker's user id, role field_worker, the RELEASED ids in page order; no emit for the same act.
    const lines = await auditRows(pid, 'field_worker.self_members_read');
    expect(lines).toEqual([
      { actor_id: userId, actor_role: 'field_worker', resource_locator: `field_worker/${w.id}/member_attribution/${joined.attributionId},${named.attributionId}`, response_status: 200 },
    ]);
    expect(t.auditSink.events.length).toBe(emitsBefore);

    // AC7 — the counts over every line (5), zero decrypts, ONE self_home_read emit.
    const dek2 = vi.spyOn(t.deps.encryption.kms, 'decryptDek');
    try {
      const me = await call(ME, token);
      expect(me.headers['cache-control']).toBe('no-store');
      expect(me.body).toEqual({ district: 'Patna', code: w.code, counts: { usedCode: 5, identityChecked: 1, feePaid: 1 }, nextVisits: [], canStartRegistrations: false });
      expect(dek2).not.toHaveBeenCalled();
    } finally {
      dek2.mockRestore();
    }
    expect(t.auditSink.events.slice(emitsBefore).map((e) => e.type)).toEqual(['field_worker.self_home_read']);
  });

  // Code review 2026-12-08 (AC5, AC6, I5; checklist family 10) — the legs the first pass lacked. `erase` asks the REAL reducer what
  // `member.rtbf_anonymized` does from the member's label — `withdrawn` (the member's own request) and a non-withdrawn label under a
  // TERMINATED overlay (the off-portal route) — and asserts `anonymized`: the routes are asserted AT THE STATE LEVEL (the reducer is
  // unconditional, so both calls are the same transition; legality — `resolveRtbfLegality`, `anonymizeMember` — is NOT exercised here,
  // and the seeded `member.moderation.terminated` event hides NO line and NO name — since 13.3f DL8 (`-581`) the route reads it to set
  // `removed`, asserted below). A terminated-overlay and a withdrawn member are listed with their stored name; a name that is still the `[anonymized]` sentinel on a
  // member whose state is NOT `anonymized` (an erasure racing the read) is `null` — ⛔ a failure, ⛔ the placeholder on a worker's
  // screen; and a Pariwar in `shielded_name` mode still shows the stored name WHOLE (I5: the people line has no deceased /
  // public-directory presentation, so a death cannot be read from the shape of a name) — including for a member with a STANDING death
  // report (`fileClaim`, the shared 6.38 fixture). The handler reads neither the claims table nor the presentation mode (pinned by
  // source in `field-worker-people-name-whole.test.ts`).
  it('AC5 / AC6 / I5 (review): a joined person erased from either label (the reducer sends both to `anonymized`) is listed and nameless; withdrawn, terminated-overlay and deceased members show the stored name whole in a shielded Pariwar; a sentinel name is null, not a failure', async () => {
    const pid = await freshPariwar({ list: 'full' });
    await t.pool.query(`INSERT INTO pariwar_public_name_presentation (pariwar_id, mode) VALUES ($1, 'shielded_name')`, [pid]);
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const joinedSubmit = { type: 'member.joining_submitted' as const, daysAgo: 1 };
    const racing = await seedPerson(pid, { code: w.code, name: '[anonymized]', enteredDaysAgo: 1 });
    const erasedTerminated = await seedPerson(pid, { code: w.code, name: 'Gone Terminated', state: 'lock-in', terminated: true, joined: joinedSubmit, enteredDaysAgo: 2 });
    const erasedWithdrawn = await seedPerson(pid, { code: w.code, name: 'Gone Withdrawn', state: 'withdrawn', joined: joinedSubmit, enteredDaysAgo: 3 });
    const terminated = await seedPerson(pid, { code: w.code, name: 'Tara  Kumari Devi', state: 'lock-in', terminated: true, joined: joinedSubmit, enteredDaysAgo: 4 });
    const withdrawn = await seedPerson(pid, { code: w.code, name: 'Wid Kumari Devi', state: 'withdrawn', enteredDaysAgo: 5 });
    const deceased = await seedPerson(pid, { code: w.code, name: 'Dev Kumari Devi', state: 'lock-in', joined: joinedSubmit, enteredDaysAgo: 6 });
    await fileClaim(t, pid, deceased.memberId); // a STANDING death report for this member
    await erase(pid, erasedTerminated.memberId, 'lock-in'); // the off-portal route: a terminated member from a non-withdrawn label
    await erase(pid, erasedWithdrawn.memberId, 'withdrawn'); // the member's own route
    const token = await signIn(mobile);

    const dek = vi.spyOn(t.deps.encryption.kms, 'decryptDek');
    let r: Awaited<ReturnType<typeof call>>;
    try {
      r = await call(PEOPLE, token);
      // Decrypted: the sentinel (state not `anonymized` — the SQL cannot know), the terminated, the withdrawn, the deceased. NEVER the two erased.
      expect(dek).toHaveBeenCalledTimes(4);
    } finally {
      dek.mockRestore();
    }
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const items = r.body.items as Json[];
    expect(items.map((i) => i.attributionId)).toEqual([racing.attributionId, erasedTerminated.attributionId, erasedWithdrawn.attributionId, terminated.attributionId, withdrawn.attributionId, deceased.attributionId]);
    expect(items[0]).toMatchObject({ attributionId: racing.attributionId, name: null }); // AC6 — a sentinel decrypt is `null`, not a 500
    expect(items[1]).toMatchObject({ attributionId: erasedTerminated.attributionId, name: null }); // `-564` Q1 B, the terminated route
    expect(items[1]!.joinedOn).not.toBeNull();
    expect(items[2]).toMatchObject({ attributionId: erasedWithdrawn.attributionId, name: null }); // `-564` Q1 B, the withdrawn route
    expect(items[2]!.joinedOn).not.toBeNull();
    // I5 — the stored name whole (whitespace collapsed), ⛔ "Tara K." — in a Pariwar whose presentation mode is `shielded_name`.
    expect(items[3]).toMatchObject({ attributionId: terminated.attributionId, name: 'Tara Kumari Devi', removed: true });
    expect(items[4]).toMatchObject({ attributionId: withdrawn.attributionId, name: 'Wid Kumari Devi' });
    // The deceased member's line: the stored name whole, ⛔ "Dev K." — nothing on the line shows that a death was reported.
    expect(items[5]).toEqual({
      attributionId: deceased.attributionId,
      name: 'Dev Kumari Devi',
      joinedOn: expect.any(String),
      termsAccepted: true,
      workplaceGiven: false,
      designationGiven: false,
      nomineesGiven: true,
      healthFormFilled: true,
      identity: 'waiting_for_check', // 13.3f DL3 — a death report never changes the word (uniform withholding)
      fee: 'not_paid_optional',
      feeDaysLeft: 29,
      removed: false,
      reach: { ...noReach, mayAsk: true }, // Story 13.6a — nor whether they may be asked about (`-580` T3)
    });
    // Counted: every line is a line (6), erased-after-joining included.
    expect((await call(ME, token)).body).toMatchObject({ counts: { usedCode: 6 } });
  });

  // Story 13.3f (AC4) — the checklist over the wire: every record step, the identity words the route can reach with the photos route
  // OPEN (the seam is passed — without it the domain fails CLOSED and "new photos needed" would read "could not confirm"), the countdown.
  it('13.3f AC4: the checklist on the wire — the four record steps before Submit, the identity words, the countdown; the strict line', async () => {
    const pid = await freshPariwar({ list: 'full', route: 'open' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const steps = await seedPerson(pid, { code: w.code, name: 'Asha Kumari', tc: true, posting: true, designation: true, nominees: true, medical: true, enteredDaysAgo: 5 });
    const photos = await seedPerson(pid, { code: w.code, name: 'Bina Devi', strength: 'documents_uploaded', state: 'lock-in', notConfirmed: 'documents_unreadable', joined: { type: 'member.joining_submitted', daysAgo: 10 }, enteredDaysAgo: 4 });
    const couldNot = await seedPerson(pid, { code: w.code, name: 'Chandni Devi', state: 'lock-in', notConfirmed: 'details_do_not_match', joined: { type: 'member.joining_submitted', daysAgo: 2 }, enteredDaysAgo: 3 });
    const token = await signIn(mobile);
    const r = await call(PEOPLE, token);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const byId = new Map((r.body.items as Json[]).map((i) => [i.attributionId as string, i]));
    expect(byId.get(steps.attributionId)).toEqual({
      attributionId: steps.attributionId,
      name: 'Asha Kumari',
      joinedOn: null,
      termsAccepted: true,
      workplaceGiven: true,
      designationGiven: true,
      nomineesGiven: true,
      healthFormFilled: true,
      identity: 'waiting_for_check',
      fee: 'not_paid',
      feeDaysLeft: null,
      removed: false,
      reach: noReach,
    });
    expect(byId.get(photos.attributionId)).toMatchObject({ identity: 'new_photos_needed', fee: 'not_paid_optional', feeDaysLeft: 20 });
    expect(byId.get(couldNot.attributionId)).toMatchObject({ identity: 'could_not_confirm', feeDaysLeft: 28 });
    // ⛔ the reason, ⛔ the first contribution, ⛔ the old identity boolean — anywhere in the body.
    const text = JSON.stringify(r.body);
    for (const banned of ['details_do_not_match', 'documents_unreadable', 'firstContribution', 'identityChecked']) expect(text).not.toContain(banned);
  });

  // Story 13.3f DL8 (`-581` C, DR + KB) — a person the Trust has removed, over the wire: `removed: true` and NO days left; a person who is
  // not removed keeps their countdown; the line carries no reason, no who, no when.
  it('13.3f DL8: a removed person — removed true, no days left, the plain fee wording; a person not removed keeps the countdown; ⛔ any reason', async () => {
    const pid = await freshPariwar({ list: 'full', route: 'open' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const gone = await seedPerson(pid, { code: w.code, name: 'Farha Begum', state: 'lock-in', terminated: true, joined: { type: 'member.joining_submitted', daysAgo: 5 }, enteredDaysAgo: 5 });
    const kept = await seedPerson(pid, { code: w.code, name: 'Gauri Devi', state: 'lock-in', joined: { type: 'member.joining_submitted', daysAgo: 5 }, enteredDaysAgo: 4 });
    const token = await signIn(mobile);
    const r = await call(PEOPLE, token);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const byId = new Map((r.body.items as Json[]).map((i) => [i.attributionId as string, i]));
    expect(byId.get(gone.attributionId)).toMatchObject({ removed: true, feeDaysLeft: null, fee: 'not_paid_optional' });
    expect(byId.get(kept.attributionId)).toMatchObject({ removed: false, feeDaysLeft: 25, fee: 'not_paid_optional' });
    for (const banned of ['terminated', 'moderation', 'removedReason', 'removedOn']) expect(JSON.stringify(r.body)).not.toContain(banned);
  });

  // 13.3f review CR2-P1 — the CLOSED photos route through the REAL seam (`-580` C; BigDev's reading "Same C line, told"). The seam's
  // polarity is inverted (`kyc_manual_fallback` ENABLED = DigiLocker only = closed): a dropped `!`, or a resolver that always says
  // "open", turns `could_not_confirm` into `new_photos_needed` on the lock-in person — and the pending-valid person (the same flag
  // version, a state its clause does not match) must stay `new_photos_needed`, so an always-closed resolver is caught too.
  it('13.3f CR2-P1: the closed photos route through the seam — lock-in ⇒ could_not_confirm, pending-valid (outside the cohort) ⇒ new_photos_needed; ⛔ the reason', async () => {
    const pid = await freshPariwar({ list: 'full', route: 'closed' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const inCohort = await seedPerson(pid, { code: w.code, name: 'Deepa Devi', strength: 'documents_uploaded', state: 'lock-in', notConfirmed: 'documents_unreadable', joined: { type: 'member.joining_submitted', daysAgo: 3 }, enteredDaysAgo: 3 });
    const outside = await seedPerson(pid, { code: w.code, name: 'Esha Devi', strength: 'documents_uploaded', state: 'pending-valid', notConfirmed: 'documents_unreadable', joined: { type: 'member.joining_submitted', daysAgo: 3 }, enteredDaysAgo: 2 });
    const token = await signIn(mobile);
    const r = await call(PEOPLE, token);
    expect(r.status, JSON.stringify(r.body)).toBe(200);
    const byId = new Map((r.body.items as Json[]).map((i) => [i.attributionId as string, i]));
    expect(byId.get(inCohort.attributionId)).toMatchObject({ identity: 'could_not_confirm' });
    expect(byId.get(outside.attributionId)).toMatchObject({ identity: 'new_photos_needed' });
    expect(JSON.stringify(r.body)).not.toContain('documents_unreadable');
  });

  it('AC2 / I7: a full named page (25) — the locator under 1,024; the cursor walks to page 2; a foreign or malformed cursor is the SAME 400; an unknown parameter 400', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const other = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const ids: string[] = [];
    for (let i = 0; i < 27; i += 1) ids.push((await seedPerson(pid, { code: w.code, name: `Person ${i}`, enteredDaysAgo: i })).attributionId);
    const otherMobile = randomMobile();
    const ow = await seedWorker(other, otherMobile);
    await seedPerson(other, { code: ow.code, name: 'Other' });
    await seedPerson(other, { code: ow.code, name: 'Other 2' });
    const token = await signIn(mobile);
    const p1 = await call(PEOPLE, token);
    expect(p1.status).toBe(200);
    expect((p1.body.items as Json[]).map((i) => i.attributionId)).toEqual(ids.slice(0, 25));
    const [line] = await auditRows(pid, 'field_worker.self_members_read');
    expect(line!.resource_locator.length).toBeLessThan(1024);
    expect(line!.resource_locator).toBe(`field_worker/${w.id}/member_attribution/${ids.slice(0, 25).join(',')}`);
    const p2 = await call(`${PEOPLE}?cursor=${encodeURIComponent(p1.body.nextCursor as string)}`, token);
    expect((p2.body.items as Json[]).map((i) => i.attributionId)).toEqual(ids.slice(25));
    expect(p2.body.nextCursor).toBeNull();

    // A cursor from the OTHER worker's page, and a malformed one: one status, one code, one body.
    const otherToken = await signIn(otherMobile);
    // An unknown parameter ⇒ 400; `limit` is bounded 1–25 (forced pagination — the recorded variance from AC2).
    const op = await call(`${PEOPLE}?page=2`, otherToken);
    expect(op.status).toBe(400);
    expect(code(op)).toBe('request.validation');
    expect((await call(`${PEOPLE}?limit=26`, otherToken)).status).toBe(400);
    const small = await call(`${PEOPLE}?limit=1`, otherToken);
    expect(small.status).toBe(200);
    expect(small.body.items as Json[]).toHaveLength(1);
    expect(small.body.nextCursor).not.toBeNull();
    const foreignCursor = Buffer.from(JSON.stringify({ a: (await t.pool.query<{ id: string }>('SELECT attribution_id AS id FROM member_attribution WHERE pariwar_id = $1 LIMIT 1', [other])).rows[0]!.id })).toString('base64url');
    const f = await call(`${PEOPLE}?cursor=${foreignCursor}`, token);
    const m = await call(`${PEOPLE}?cursor=not-a-cursor`, token);
    expect(f.status).toBe(400);
    expect(m.status).toBe(400);
    // The same body but for the per-request id (no oracle: a foreign anchor reads exactly as garbage).
    const sans = (b: Json) => ({ ...(b.error as Json), request_id: undefined });
    expect(sans(f.body)).toEqual(sans(m.body));
    expect(code(f)).toBe('field_worker.cursor_invalid');
    // A refused cursor writes no line (13.1's convention — the refusal is before the wrapper).
    expect(await auditRows(pid, 'field_worker.self_members_read')).toHaveLength(2);
  });

  it('QB5 (A): the key service down ⇒ 503 decrypt_unavailable; a stored name KMS rejects ⇒ 500 identity_unreadable; each writes the _rolled_back line', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    await seedPerson(pid, { code: w.code, name: 'Sita Devi' });
    const token = await signIn(mobile);
    const dek = vi.spyOn(t.deps.encryption.kms, 'decryptDek');
    try {
      dek.mockRejectedValueOnce(Object.assign(new Error('unavailable'), { code: 14 }));
      const a = await call(PEOPLE, token);
      expect(a.status).toBe(503);
      expect(code(a)).toBe('field_worker.decrypt_unavailable');
      dek.mockRejectedValueOnce(Object.assign(new Error('bad envelope'), { code: 3 }));
      const b = await call(PEOPLE, token);
      expect(b.status).toBe(500);
      expect(code(b)).toBe('field_worker.identity_unreadable');
      expect(JSON.stringify(b.body)).not.toContain('Sita');
    } finally {
      dek.mockRestore();
    }
    expect((await auditRows(pid, 'field_worker.self_members_read')).map((l) => l.response_status)).toEqual([200, 200]);
    expect((await auditRows(pid, 'field_worker.self_members_read_rolled_back')).map((l) => l.response_status)).toEqual([500, 500]);
  });

  it('I2: a worker whose door has no code ⇒ an empty page, no member_attribution read, still one line naming no id', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    await seedPerson(pid, { code: w.code, name: 'Sita Devi' });
    const token = await signIn(mobile);
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('DELETE FROM field_worker_attribution_codes WHERE pariwar_id = $1 AND field_worker_id = $2', [pid, w.id]);
      await c.query('COMMIT');
    } finally {
      c.release();
    }
    const r = await call(PEOPLE, token);
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ items: [], nextCursor: null });
    expect((await auditRows(pid, 'field_worker.self_members_read')).map((l) => l.resource_locator)).toEqual([`field_worker/${w.id}`]);
  });

  // ── AC9 — own people only ───────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC9: two workers, two districts, two Pariwars, and a worker taken back (old code ended, new code) — each sees only their own current code', async () => {
    const pa = await freshPariwar({ list: 'full' });
    const pb = await freshPariwar({ list: 'full' });
    const m1 = randomMobile();
    const m2 = randomMobile();
    const m3 = randomMobile();
    const w1 = await seedWorker(pa, m1, { district: 'Patna' });
    const w2 = await seedWorker(pa, m2, { district: 'Gaya' });
    const w3 = await seedWorker(pb, m3);
    // The same number taken back in Pariwar A: an ENDED registration (old code) and a NEW one (new code) — 13.1f.
    const m4 = randomMobile();
    const oldReg = await seedWorker(pa, m4, { state: 'terminated' });
    const newReg = await seedWorker(pa, m4);
    const p1 = await seedPerson(pa, { code: w1.code, name: 'A1' });
    const p2 = await seedPerson(pa, { code: w2.code, name: 'B1' });
    const p3 = await seedPerson(pb, { code: w3.code, name: 'C1' });
    await seedPerson(pa, { code: oldReg.code, name: 'Old reg person' });
    const p5 = await seedPerson(pa, { code: newReg.code, name: 'New reg person' });
    const idsOf = async (m: string) => ((await call(PEOPLE, await signIn(m))).body.items as Json[]).map((i) => i.attributionId);
    expect(await idsOf(m1)).toEqual([p1.attributionId]);
    expect(await idsOf(m2)).toEqual([p2.attributionId]);
    expect(await idsOf(m3)).toEqual([p3.attributionId]);
    expect(await idsOf(m4)).toEqual([p5.attributionId]);
    // A query id is ignored (the id is the guard's; the strict query refuses it outright).
    const q = await call(`${PEOPLE}?fieldWorkerId=${w2.id}`, await signIn(m1));
    expect(q.status).toBe(400);
    expect(code(q)).toBe('request.validation');
  });

  // ── Refusals on the new route (13.3a I4 pattern) ────────────────────────────────────────────────────────────────────────────

  it('refusals: no token / a garbage token / a MEMBER token ⇒ 401; a suspended worker ⇒ 403 field_worker.not_active', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    expect((await call(PEOPLE)).status).toBe(401);
    expect((await call(PEOPLE, 'not-a-jwt')).status).toBe(401);
    // An ADMIN session cookie is no credential here (Task 2.5): the worker routes read the bearer only, so a request carrying the admin
    // session cookie and no bearer is the no-token refusal, and the cookie does not turn a garbage bearer into anything else.
    // (A real admin session is not minted: the guard never reads the cookie, which is the property under test.)
    const adminCookie = { cookie: `${ADMIN_SESSION_COOKIE}=s%3Aforged.signature` };
    expect((await call(PEOPLE, undefined, adminCookie)).status).toBe(401);
    expect((await call(PEOPLE, 'not-a-jwt', adminCookie)).status).toBe(401);
    const token = await signIn(mobile);
    expect((await call(PEOPLE, token)).status).toBe(200);
    // A MEMBER's access token on the worker route ⇒ 401 (`typ` is not `field_worker_access` — 13.3a I4).
    const memberMobile = randomMobile();
    const memberId = randomUUID();
    await t.pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)`, [memberId, pid]);
    await t.pool.query(`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)`, [
      memberId,
      pid,
      await encryptMobile(normalizeMobile(memberMobile) as string, t.deps.encryption),
      await mobileBlindIndex(memberMobile, t.deps.encryption),
    ]);
    await t.app.inject({ method: 'POST', url: '/api/v1/member/auth/otp/request', payload: { mobile: memberMobile }, headers: { origin: 'http://localhost:3001' } });
    const mv = await t.app.inject({
      method: 'POST',
      url: '/api/v1/member/auth/otp/verify',
      payload: { mobile: memberMobile, otp: t.stepUpDelivery.last!.code, deviceId: 'member-phone' },
      headers: { origin: 'http://localhost:3001' },
    });
    const memberToken = (mv.json() as Json).accessToken as string;
    expect(typeof memberToken).toBe('string');
    expect((await call(PEOPLE, memberToken)).status).toBe(401);
    await setWorkerState(pid, w.id, 'suspended');
    const r = await call(PEOPLE, token);
    expect(r.status).toBe(403);
    expect(code(r)).toBe('field_worker.not_active');
  });

  // ── Story 13.6a — "Cannot reach this person" (AC1–AC5; Task 7.1, 7.1a, 7.2) ──────────────────────────────────────────────────────

  const act = async (token: string | undefined, attributionId: string, which: 'ask' | 'withdraw', o: { key?: string | null; body?: string } = {}) => {
    const key = o.key === undefined ? randomUUID() : o.key;
    const res = await t.app.inject({
      method: 'POST',
      url: `${PEOPLE}/${attributionId}/reach-check${which === 'ask' ? '' : '/withdraw'}`,
      payload: o.body ?? '{}',
      headers: {
        origin: 'http://localhost:3001',
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(key === null ? {} : { 'idempotency-key': key }),
      },
    });
    return { status: res.statusCode, body: res.json() as Json, headers: res.headers as Record<string, unknown> };
  };
  /** Every line of either act, its `_rolled_back` twin included. */
  const reachLines = async (pid: string) =>
    (await t.pool.query<{ action: string }>("SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'field_worker.reach_check%' ORDER BY seq", [pid])).rows.map((x) => x.action);
  const checks = async (pid: string) =>
    (await t.pool.query<{ check_id: string; status: string }>('SELECT check_id, status FROM field_worker_reach_checks WHERE pariwar_id = $1 ORDER BY asked_at', [pid])).rows;
  const joinedToday = { type: 'member.joining_submitted', daysAgo: 1 } as const;

  it('13.6a AC1 / AC3 / AC4 — ask ⇒ 201 and one open row, one line naming worker and check ids only; the list says so; the same key replays; take back ⇒ 200', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const who = await seedPerson(pid, { code: w.code, name: 'Sita Distinctive', state: 'lock-in', joined: joinedToday, enteredDaysAgo: 1 });
    const token = await signIn(mobile);
    const today = (await t.pool.query<{ d: string }>(`SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date::text AS d`)).rows[0]!.d;
    const key = randomUUID();
    const asked = await act(token, who.attributionId.toUpperCase(), 'ask', { key });
    expect(asked.status, JSON.stringify(asked.body)).toBe(201);
    expect(asked.headers['cache-control']).toBe('no-store');
    expect(asked.body).toEqual({ attributionId: who.attributionId, reach: { state: 'asked', askedOn: today, mayAsk: false } });
    const again = await act(token, who.attributionId, 'ask', { key }); // the phone's "Try again" after an unknown outcome
    expect([again.status, again.body]).toEqual([201, asked.body]);
    const [row] = await checks(pid);
    expect(await checks(pid)).toEqual([{ check_id: row!.check_id, status: 'open' }]);
    const line = ((await call(PEOPLE, token)).body.items as Json[])[0]!;
    expect(line['reach']).toEqual(asked.body['reach']);
    expect(await auditRows(pid, 'field_worker.reach_check_asked')).toEqual([
      { actor_id: await userOf(w.id), actor_role: 'field_worker', resource_locator: `field_worker/${w.id}/reach_check/${row!.check_id}`, response_status: 200 },
    ]);
    const back = await act(token, who.attributionId, 'withdraw');
    expect([back.status, back.body]).toEqual([200, { attributionId: who.attributionId, reach: { state: 'none', askedOn: null, mayAsk: true } }]);
    expect(await reachLines(pid)).toEqual(['field_worker.reach_check_asked', 'field_worker.reach_check_withdrawn']);
    // I5 — the person is in no audit field of either act: not their name, their line's id, their member id or the code.
    const all = (await t.pool.query<{ j: string }>("SELECT to_jsonb(a)::text AS j FROM audit_log_entries a WHERE pariwar_id = $1 AND action LIKE 'field_worker.reach_check%'", [pid])).rows.map((x) => x.j).join();
    for (const banned of ['Distinctive', who.attributionId, who.memberId, `"${w.code}"`]) expect(all, banned).not.toContain(banned);
  });

  it('13.6a AC2 / AC3 — every refusal after the guard: its status and code, ⛔ row, ⛔ line of this act (`_rolled_back` included); an accepted control at the end', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const other = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const w2 = await seedWorker(pid, randomMobile());
    const person = (o: Partial<PersonSeed> = {}, p = pid) => seedPerson(p, { code: w.code, name: 'Ram', state: 'lock-in', joined: joinedToday, enteredDaysAgo: 1, ...o });
    const theirs = await person({ code: w2.code });
    const foreign = await person({}, other);
    const erasedBefore = await seedPerson(pid, { code: w.code, name: 'Gone' });
    await erase(pid, erasedBefore.memberId);
    const disowned = await person();
    await t.pool.query('INSERT INTO member_attribution_disowned (attribution_id, pariwar_id) VALUES ($1, $2)', [disowned.attributionId, pid]);
    const notJoined = await seedPerson(pid, { code: w.code, name: 'Not Yet' });
    const old = await person({ joined: { type: 'member.joining_submitted', daysAgo: 130 }, enteredDaysAgo: 130 });
    const removed = await person({ terminated: true });
    const erased = await person();
    await erase(pid, erased.memberId);
    const ok = await person();
    const token = await signIn(mobile);
    const bodies = new Set<string>();
    for (const [name, id, which, status, wanted, o] of [
      ['a body with a key in it', ok.attributionId, 'ask', 400, 'request.validation', { body: '{"reason":"moved"}' }],
      ['not a uuid', 'abc', 'ask', 400, 'request.validation', {}],
      ['no key', ok.attributionId, 'ask', 400, 'field_worker.idempotency_key_required', { key: null }],
      ['unknown', randomUUID(), 'ask', 404, 'field_worker.person_not_found', {}],
      ['another worker’s', theirs.attributionId, 'ask', 404, 'field_worker.person_not_found', {}],
      ['another Pariwar’s', foreign.attributionId, 'ask', 404, 'field_worker.person_not_found', {}],
      ['erased before Submit', erasedBefore.attributionId, 'ask', 404, 'field_worker.person_not_found', {}],
      ['disowned the worker', disowned.attributionId, 'ask', 404, 'field_worker.person_not_found', {}],
      ['disowned, taking back', disowned.attributionId, 'withdraw', 404, 'field_worker.person_not_found', {}],
      ['not joined', notJoined.attributionId, 'ask', 409, 'field_worker.reach_check_not_allowed', {}],
      ['the name has gone', old.attributionId, 'ask', 409, 'field_worker.reach_check_not_allowed', {}],
      ['the name has gone, taking back', old.attributionId, 'withdraw', 409, 'field_worker.reach_check_not_allowed', {}],
      ['removed by the Trust', removed.attributionId, 'ask', 409, 'field_worker.reach_check_not_allowed', {}],
      ['erased', erased.attributionId, 'ask', 409, 'field_worker.reach_check_not_allowed', {}],
      ['never asked, taking back', ok.attributionId, 'withdraw', 409, 'field_worker.reach_check_already_closed', {}],
    ] as const) {
      const r = await act(token, id, which, o);
      expect([r.status, code(r)], name).toEqual([status, wanted]);
      if (status === 404) bodies.add(JSON.stringify({ ...(r.body['error'] as Json), request_id: null, requestId: null }));
    }
    expect(bodies.size).toBe(1); // ONE body for everyone who is not theirs — no oracle
    expect(await checks(pid)).toEqual([]);
    expect(await reachLines(pid)).toEqual([]);
    expect((await act(token, ok.attributionId, 'ask')).status).toBe(201);
    const open = await act(token, ok.attributionId, 'ask');
    expect([open.status, code(open)]).toEqual([409, 'field_worker.reach_check_already_open']);
    expect(await reachLines(pid)).toEqual(['field_worker.reach_check_asked']);
  });

  it('13.6a AC2 — the 26th while 25 names show ⇒ 422, ⛔ line; one of the 25 erased ⇒ accepted; no token ⇒ 401; suspended ⇒ 403; the switch off ⇒ 404 before the key is asked for', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const people: { memberId: string; attributionId: string }[] = [];
    for (let i = 0; i < 26; i++) people.push(await seedPerson(pid, { code: w.code, name: `P ${i}`, state: 'lock-in', joined: joinedToday, enteredDaysAgo: 1 }));
    await t.pool.query(`INSERT INTO field_worker_reach_checks (pariwar_id, field_worker_id, attribution_id) SELECT $1, $2, unnest($3::uuid[])`, [pid, w.id, people.slice(0, 25).map((x) => x.attributionId)]);
    const token = await signIn(mobile);
    const full = await act(token, people[25]!.attributionId, 'ask');
    expect([full.status, code(full)]).toEqual([422, 'field_worker.reach_check_limit']);
    expect(await reachLines(pid)).toEqual([]);
    await erase(pid, people[0]!.memberId);
    expect((await act(token, people[25]!.attributionId, 'ask')).status).toBe(201);
    expect((await act(undefined, people[25]!.attributionId, 'withdraw')).status).toBe(401);
    await setWorkerState(pid, w.id, 'suspended');
    const suspended = await act(token, people[25]!.attributionId, 'withdraw');
    expect([suspended.status, code(suspended)]).toEqual([403, 'field_worker.not_active']);

    const offPid = await freshPariwar({ list: 'off' });
    const m2 = randomMobile();
    const w2 = await seedWorker(offPid, m2);
    const theirs = await seedPerson(offPid, { code: w2.code, name: 'P', state: 'lock-in', joined: joinedToday });
    const offToken = await signIn(m2);
    for (const which of ['ask', 'withdraw'] as const) {
      const off = await act(offToken, theirs.attributionId, which, { key: null });
      expect([off.status, code(off)], which).toEqual([404, 'field_worker.people_unavailable']);
    }
    expect(await checks(offPid)).toEqual([]);
  });

  it('13.6a I3 — on the wire a nameless line carries no trace: the window closed over an open check; an erasure that races the read, whose name comes back `null` only after the decrypt', async () => {
    const pid = await freshPariwar({ list: 'full' });
    const mobile = randomMobile();
    const w = await seedWorker(pid, mobile);
    const old = await seedPerson(pid, { code: w.code, name: 'Old', state: 'lock-in', joined: { type: 'member.joining_submitted', daysAgo: 130 }, enteredDaysAgo: 130 });
    // The race, as the read meets it: the state still says joined, the stored name is already the erasure's.
    const racing = await seedPerson(pid, { code: w.code, name: '[anonymized]', state: 'lock-in', joined: joinedToday, enteredDaysAgo: 1 });
    const named = await seedPerson(pid, { code: w.code, name: 'Named', state: 'lock-in', joined: joinedToday, enteredDaysAgo: 1 });
    await t.pool.query(`INSERT INTO field_worker_reach_checks (pariwar_id, field_worker_id, attribution_id) SELECT $1, $2, unnest($3::uuid[])`, [pid, w.id, [old, racing, named].map((x) => x.attributionId)]);
    const byId = new Map(((await call(PEOPLE, await signIn(mobile))).body.items as Json[]).map((i) => [i['attributionId'], i]));
    for (const x of [old, racing]) expect(byId.get(x.attributionId)).toMatchObject({ name: null, reach: noReach });
    expect(byId.get(named.attributionId)).toMatchObject({ name: 'Named', reach: { state: 'asked', mayAsk: false } }); // CONTROL
  });
});
