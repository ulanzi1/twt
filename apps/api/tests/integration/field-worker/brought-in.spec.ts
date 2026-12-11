// Story 13.4 (Task 4.3; AC1–AC4, AC7, AC8, AC12; I4, I5, I8, I9; RP1–RP4) — "Members brought in", over HTTP. Live DB; skips without
// DATABASE_URL. OWN-COMMITTING (each read writes through `withCompensatingAudit` on the service pool): every test uses fresh Pariwars
// and asserts by its own ids (⛔ table-wide counts). Workers are seeded directly with REAL Tier-1 names (`encryptFieldWorkerField`) and
// a code; members in the shape signup leaves them, with REAL KYC name envelopes (`encryptKycField`), so every decrypt runs for real.
// Written FIRST for the legs 13.3e's review found missing: the denial set per route, the audit rows (intent + `_rolled_back`), the
// decrypt atomicity.

import { randomUUID } from 'node:crypto';

import { encryption } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { encryptFieldWorkerField } from '../../../src/modules/field-worker/field-worker-crypto.js';
import { makeClient } from '../_setup.js';
import { createHarness, errOf, type Client, type Harness, type Json } from './_registration-harness.js';
import { hasDatabase } from '../_setup.js';

const randomCode = (): string => String(100000 + Math.floor(Math.random() * 900000));
function randomMobile(): string {
  let n = String(6 + Math.floor(Math.random() * 4));
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}
const SUMMARY = (p: string, q: Record<string, string> = {}) => {
  const qs = new URLSearchParams(q).toString();
  return `/api/v1/p/${p}/field-workers/brought-in${qs === '' ? '' : `?${qs}`}`;
};
const MEMBERS = (p: string, w: string, q: Record<string, string> = {}) => {
  const qs = new URLSearchParams(q).toString();
  return `/api/v1/p/${p}/field-workers/${w}/brought-in${qs === '' ? '' : `?${qs}`}`;
};
const FLAGS = (p: string) => `/api/v1/p/${p}/field-workers/brought-in/allocation-flags`;

/** Every key at any depth of a JSON value (whole key names — TR14). */
function keysDeep(v: unknown, out = new Set<string>()): Set<string> {
  if (Array.isArray(v)) for (const x of v) keysDeep(x, out);
  else if (v !== null && typeof v === 'object') {
    for (const [k, x] of Object.entries(v)) {
      out.add(k);
      keysDeep(x, out);
    }
  }
  return out;
}

/** AC4 (a) — the snake_case never-list of a member line. */
const NEVER_KEYS = ['phone', 'mobile', 'member_id', 'aadhaar', 'pan', 'utr', 'nominee', 'health', 'document', 'amount', 'amount_inr', 'receipt_id', 'state', 'confirmed_at'];

interface MemberSeed {
  readonly code: string;
  readonly name?: string;
  readonly identity?: boolean;
  /** Days before today the person pressed Submit; absent ⇒ never. */
  readonly joinedDaysAgo?: number;
  /** Days before today the fee was paid; absent ⇒ never. */
  readonly paidDaysAgo?: number;
  readonly contribution?: boolean;
  readonly district?: string;
  /** Sensitive values seeded beside the line (AC4 (b)) — they must appear nowhere. */
  readonly sensitive?: { phoneMarker: string; aadhaarMasked: string; utr: string; nomineeMarker: string };
}

describe.skipIf(!hasDatabase)('Story 13.4 — "Members brought in" over HTTP (live DB)', { timeout: 120_000 }, () => {
  let h: Harness;
  const pariwars: string[] = [];

  beforeAll(async () => {
    h = await createHarness();
  });

  afterAll(async () => {
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('DELETE FROM events_log WHERE pariwar_id::text = ANY($1) AND stream_id IN (SELECT member_id FROM members WHERE pariwar_id::text = ANY($1))', [pariwars]);
      for (const table of [
        'member_contribution_ledger',
        'vyawastha_shulk_receipts',
        'member_kyc_profiles',
        'member_attribution',
        'member_identities',
        'member_postings',
        'member_nominees',
        'members',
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
    await h.cleanup();
  }, 120_000);

  async function freshPariwar(o: { passport?: string } = {}): Promise<string> {
    const p = h.freshPariwar();
    pariwars.push(p);
    if (o.passport !== undefined) {
      await h.td.pool.query(
        `INSERT INTO pariwar_passport (pariwar_id, display_name_en, display_name_hi, legal_name, branding_bundle, locale_default)
           VALUES ($1, $2, $2, 'Brought-in Trust', $3, 'hi')`,
        [p, o.passport, JSON.stringify({ logo_url: 'https://x/l.png', primary_color: '#0A3D62', secondary_color: '#FFFFFF' })],
      );
    }
    return p;
  }

  async function tx<T>(fn: (c: import('pg').PoolClient) => Promise<T>): Promise<T> {
    const c = await h.td.pool.connect();
    try {
      await c.query('BEGIN');
      const out = await fn(c);
      await c.query('COMMIT');
      return out;
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  }

  /** A worker with a REAL name envelope and a code allocated now (every later capture is the holder's). */
  async function seedWorker(p: string, name: string, o: { district?: string; code?: string; state?: 'active' | 'terminated' } = {}): Promise<{ id: string; code: string }> {
    const id = randomUUID();
    const code = o.code ?? randomCode();
    const state = o.state ?? 'active';
    const nameCt = await encryptFieldWorkerField(name, p, h.deps.encryption);
    await tx(async (c) => {
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(
        `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                    registered_by_display, current_state, state_event_version, kyc_status, district, audit_id,
                                    state_reason_code, ended_on, approved_by_display)
           VALUES ($1, $2, $3, 'enc:v1:seed-mobile', $4, $5, 'Seed Admin', $6::field_worker_state, 1, 'completed', $7, $8, $9, $10, 'Seed Approver')`,
        [id, p, nameCt, `seed-${id}`, randomUUID(), state, o.district ?? 'Patna', randomUUID(), state === 'terminated' ? 'left_voluntarily' : null, state === 'terminated' ? '2026-12-01' : null],
      );
      await c.query("SET LOCAL session_replication_role = 'origin'");
      await c.query('INSERT INTO field_worker_attribution_codes (pariwar_id, field_worker_id, code, allocation_attempts) VALUES ($1, $2, $3, 1)', [p, id, code]);
    });
    return { id, code };
  }

  async function seedMember(p: string, o: MemberSeed): Promise<{ memberId: string; attributionId: string }> {
    const memberId = randomUUID();
    const attributionId = randomUUID();
    const kycName = o.name === undefined ? null : await encryption.encryptKycField(o.name, p, h.deps.encryption);
    await tx(async (c) => {
      await c.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'pending-fee', 1)`, [memberId, p]);
      await c.query(
        `INSERT INTO member_attribution (attribution_id, member_id, pariwar_id, attribution_source, captured_at) VALUES ($1, $2, $3, $4, clock_timestamp())`,
        [attributionId, memberId, p, o.code],
      );
      if (kycName !== null) {
        await c.query(
          `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, aadhaar_masked_id, verification_strength, source, trustee_verified)
             VALUES ($1, $2, $3, 'enc:v1:dob', $4, $5, 'manual', false)`,
          [memberId, p, kycName, o.sensitive?.aadhaarMasked ?? null, o.identity === true ? 'aadhaar_kyc' : 'self_declared'],
        );
      }
      await c.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.signup_initiated', '{}', 1, $2)`, [memberId, p]);
      if (o.joinedDaysAgo !== undefined) {
        await c.query(
          `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
             VALUES ($1, 'member.vyawastha_shulk_paid', '{"from_state":"pending-fee","to_state":"lock-in"}', 2, $2, now() - make_interval(days => $3::int))`,
          [memberId, p, o.joinedDaysAgo],
        );
      }
      if (o.paidDaysAgo !== undefined) {
        await c.query(
          `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through, paid_at)
             VALUES ($1, $2, $3, $4, 110, 'upi_intent', now() + interval '1 year', now() - make_interval(days => $5::int))`,
          [memberId, p, `seed-${randomUUID()}`, o.sensitive?.utr ?? `${Math.floor(1e11 + Math.random() * 9e11)}`, o.paidDaysAgo],
        );
      }
      if (o.contribution === true) {
        await c.query(`INSERT INTO member_contribution_ledger (confirmed_event_id, pariwar_id, member_id, pool_id, confirmed_at) VALUES ($1, $2, $3, $4, now())`, [
          randomUUID(),
          p,
          memberId,
          randomUUID(),
        ]);
      }
      if (o.district !== undefined) {
        await c.query(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)`, [memberId, p, o.district]);
      }
      if (o.sensitive !== undefined) {
        await c.query(`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)`, [
          memberId,
          p,
          `enc:v1:${o.sensitive.phoneMarker}`,
          `bi-${randomUUID()}`,
        ]);
        await c.query(
          `INSERT INTO member_nominees (member_id, pariwar_id, rank, name_ciphertext, relationship, mobile_ciphertext, split_pct) VALUES ($1, $2, 1, $3, 'spouse', 'enc:v1:nm', 100)`,
          [memberId, p, `enc:v1:${o.sensitive.nomineeMarker}`],
        );
      }
    });
    return { memberId, attributionId };
  }

  async function eraseMember(memberId: string): Promise<void> {
    await tx(async (c) => {
      await c.query(`SET LOCAL app.member_state_writer = 'on'`);
      await c.query(`UPDATE members SET state = 'anonymized', state_event_version = state_event_version + 1 WHERE member_id = $1`, [memberId]);
      await c.query(`SET LOCAL app.member_state_writer = 'off'`);
      // The erasure's sentinel, as a REAL envelope (the decrypt runs and yields `[anonymized]`).
      const p = (await c.query<{ p: string }>('SELECT pariwar_id::text AS p FROM members WHERE member_id = $1', [memberId])).rows[0]!.p;
      await c.query(`UPDATE member_kyc_profiles SET name_ciphertext = $2 WHERE member_id = $1`, [memberId, await encryption.encryptKycField('[anonymized]', p, h.deps.encryption)]);
    });
  }

  const get = (c: Client, url: string) => c.inject({ method: 'GET', url });
  const body = (r: { body: string }): Json => JSON.parse(r.body) as Json;
  async function auditRows(p: string, actionPrefix: string): Promise<Array<{ action: string; actor_id: string; actor_role: string; resource_locator: string }>> {
    return (
      await h.td.pool.query<{ action: string; actor_id: string; actor_role: string; resource_locator: string }>(
        `SELECT action, actor_id::text, actor_role, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE $2 ORDER BY seq`,
        [p, `${actionPrefix}%`],
      )
    ).rows;
  }

  interface World {
    p: string;
    pa: { client: Client; userId: string };
    da: { client: Client; userId: string };
    sa: { client: Client; userId: string };
    patna: { id: string; code: string };
    gaya: { id: string; code: string };
  }
  async function world(o: { passport?: string } = {}): Promise<World> {
    const p = await freshPariwar(o);
    const patna = await seedWorker(p, 'Kamla Devi', { district: 'Patna' });
    const gaya = await seedWorker(p, 'Gopal Prasad Gaya', { district: 'Gaya' });
    return {
      p,
      pa: await h.actor(p, 'pariwar_admin', 'pariwar', p, 'Meera Pariwar-Admin'),
      da: await h.actor(p, 'district_admin', 'district', 'Patna', 'Asha District-Admin'),
      sa: await h.actor(p, 'super_admin', 'global', null, 'Sam Super-Admin'),
      patna,
      gaya,
    };
  }

  // ── AC3 — readers, per route ────────────────────────────────────────────────────────────────────────────────────────────────

  describe('AC3 — who may read (QE1 B, RP1–RP2)', () => {
    it('counts: Pariwar Admin and Super Admin in both views; District Admin ONLY with its own district (opens_member_lines false, ⛔ authz.denied); drill-down + flags: ⛔ District Admin', async () => {
      const w = await world();
      for (const [who, c] of [
        ['pariwar_admin', w.pa.client],
        ['super_admin', w.sa.client],
      ] as const) {
        for (const q of [{}, { district: 'Patna' }, { district: 'Gaya' }] as Array<Record<string, string>>) {
          const r = await get(c, SUMMARY(w.p, q));
          expect(r.statusCode, `${who} ${JSON.stringify(q)}: ${r.body}`).toBe(200);
          expect(body(r)['opens_member_lines'], who).toBe(true);
        }
        expect((await get(c, MEMBERS(w.p, w.patna.id))).statusCode, who).toBe(200);
        expect((await get(c, FLAGS(w.p))).statusCode, who).toBe(200);
      }
      const deniedBefore = h.td.auditSink.ofType('authz.denied').filter((e) => e.actorId === w.da.userId).length;
      const own = await get(w.da.client, SUMMARY(w.p, { district: 'Patna' }));
      expect(own.statusCode, own.body).toBe(200);
      expect(body(own)['opens_member_lines']).toBe(false);
      expect(h.td.auditSink.ofType('authz.denied').filter((e) => e.actorId === w.da.userId)).toHaveLength(deniedBefore);
      expect((await h.td.pool.query(`SELECT 1 FROM audit_log_entries WHERE pariwar_id = $1 AND action = 'authz.denied'`, [w.p])).rowCount).toBe(0);
      for (const url of [SUMMARY(w.p), SUMMARY(w.p, { district: 'Gaya' }), MEMBERS(w.p, w.patna.id), FLAGS(w.p)]) {
        const r = await get(w.da.client, url);
        expect(r.statusCode, `${url}: ${r.body}`).toBe(403);
        expect(errOf(r).code).toBe('authz.forbidden');
      }
      // AC1 — the district is matched VERBATIM: a case or whitespace variant of the District Admin's own district ⇒ 403.
      for (const d of ['patna', 'Patna ', ' Patna']) expect((await get(w.da.client, SUMMARY(w.p, { district: d }))).statusCode, JSON.stringify(d)).toBe(403);
    });

    it('the denial set on EVERY route: each other role WITH a grant here ⇒ 403 authz.forbidden; no session ⇒ 401; no grant here ⇒ 404 pariwar.not_found — each with ⛔ read audit line', async () => {
      const w = await world();
      const others: Array<[string, string, string | null]> = [
        ['block_admin', 'block', 'BlockX'],
        ['finance_officer', 'pariwar', w.p],
        ['it_cell', 'pariwar', w.p],
        ['media_comms', 'pariwar', w.p],
        ['verifier', 'pariwar', w.p],
        ['state_trustee', 'state', 'Bihar'],
        ['trustee_panel', 'pariwar', w.p],
        ['auditor', 'pariwar', w.p],
        ['helpline_operator', 'pariwar', w.p],
      ];
      const urls = [SUMMARY(w.p), SUMMARY(w.p, { district: 'Patna' }), MEMBERS(w.p, w.patna.id), FLAGS(w.p)];
      for (const [role, dim, value] of others) {
        const a = await h.actor(w.p, role, dim, value);
        for (const url of urls) {
          const r = await get(a.client, url);
          expect(r.statusCode, `${role} ${url}: ${r.body}`).toBe(403);
          expect(errOf(r).code, role).toBe('authz.forbidden');
        }
      }
      for (const url of urls) {
        const anon = await get(makeClient(h.app), url);
        expect(anon.statusCode, url).toBe(401);
        expect(errOf(anon).code).toBe('auth.session_required');
        const stranger = await h.actor(await freshPariwar(), 'pariwar_admin', 'pariwar', randomUUID());
        const nf = await get(stranger.client, url);
        expect(nf.statusCode, url).toBe(404);
        expect(errOf(nf).code).toBe('pariwar.not_found');
      }
      expect(await auditRows(w.p, 'field_worker.brought_in_')).toEqual([]);
    });

    it('a field-worker app token (a Bearer, ⛔ an admin session) ⇒ 401 auth.session_required on every route', async () => {
      const w = await world();
      await h.listDistrict(w.p, 'Patna');
      const m = randomMobile();
      const id = await h.registered(w.pa.client, w.p, { name: 'Token Worker', mobile: m, district: 'Patna' });
      expect((await h.approve(w.pa.client, w.p, id)).statusCode).toBe(200);
      const req = await h.app.inject({ method: 'POST', url: '/api/v1/member/auth/otp/request', payload: { mobile: m }, headers: { origin: 'http://localhost:3001' } });
      expect(req.statusCode, req.body).toBe(200);
      const v = await h.app.inject({
        method: 'POST',
        url: '/api/v1/member/auth/otp/verify',
        payload: { mobile: m, otp: h.td.stepUpDelivery.last!.code, deviceId: 'brought-in-phone' },
        headers: { origin: 'http://localhost:3001' },
      });
      const vb = body(v);
      expect(vb['sessionType']).toBe('field_worker_session');
      for (const url of [SUMMARY(w.p), MEMBERS(w.p, w.patna.id), FLAGS(w.p)]) {
        const r = await h.app.inject({ method: 'GET', url, headers: { origin: 'http://localhost:3001', authorization: `Bearer ${String(vb['accessToken'])}` } });
        expect(r.statusCode, `${url}: ${r.body}`).toBe(401);
        expect(errOf(r).code).toBe('auth.session_required');
      }
    });

    it('I8 — an unknown worker id, or another Pariwar\'s REAL worker id ⇒ 404 field_worker.not_found, ⛔ audit line, ⛔ KMS call', async () => {
      const w = await world();
      const other = await world();
      const kms = vi.spyOn(h.deps.encryption.kms, 'decryptDek');
      try {
        for (const id of [randomUUID(), other.patna.id]) {
          const r = await get(w.pa.client, MEMBERS(w.p, id));
          expect(r.statusCode, r.body).toBe(404);
          expect(errOf(r).code).toBe('field_worker.not_found');
        }
        expect(kms).not.toHaveBeenCalled();
      } finally {
        kms.mockRestore();
      }
      expect(await auditRows(w.p, 'field_worker.brought_in_')).toEqual([]);
    });
  });

  // ── AC1 / AC4 — the field set ───────────────────────────────────────────────────────────────────────────────────────────────

  describe('AC1 / AC4 — what each read carries', () => {
    it('summary, whole view: Pariwar totals, district rows, code_not_matched, decrypted worker names — ⛔ a code key or value; one audit line naming the page\'s workers', async () => {
      const w = await world();
      await seedMember(w.p, { code: w.patna.code, name: 'Sita Kumari', identity: true, joinedDaysAgo: 3, paidDaysAgo: 3 });
      await seedMember(w.p, { code: w.gaya.code, name: 'Ram Lal', joinedDaysAgo: 40 });
      await seedMember(w.p, { code: '000919' });
      const r = await get(w.pa.client, SUMMARY(w.p));
      expect(r.statusCode, r.body).toBe(200);
      const b = body(r);
      expect(b['pariwar']).toMatchObject({ used_code: 2, joined: 2, meets_all: 1, can_no_longer_meet: 1, can_still_meet: 0 });
      expect(b['code_not_matched']).toBe(1);
      expect((b['districts'] as Json[]).map((d) => d['district'])).toEqual(['Gaya', 'Patna']);
      const items = b['items'] as Json[];
      expect(items.map((i) => i['name']).sort()).toEqual(['Gopal Prasad Gaya', 'Kamla Devi']);
      expect(Object.keys(items[0]!).sort()).toEqual(
        ['field_worker_id', 'name', 'district', 'state', 'used_code', 'joined', 'joined_identity_checked', 'fee_within_30_days', 'joined_first_contribution', 'meets_all', 'can_still_meet', 'can_no_longer_meet'].sort(),
      );
      const keys = keysDeep(b);
      expect(keys.has('code')).toBe(false);
      expect(keys.has('field_worker_code')).toBe(false);
      for (const code of [w.patna.code, w.gaya.code]) expect(r.body).not.toContain(code);
      expect(r.headers['cache-control']).toBe('no-store');
      const rows = await auditRows(w.p, 'field_worker.brought_in_summary_read');
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({ actor_id: w.pa.userId, actor_role: 'pariwar_admin' });
      expect(rows[0]!.resource_locator).toBe(`field_workers/${items.map((i) => i['field_worker_id']).join(',')}`);
    });

    it('summary, DISTRICT view by a District Admin (RP3): ⛔ Pariwar totals / code_not_matched, its row and workers only; the other district\'s worker names appear nowhere', async () => {
      const w = await world();
      await seedMember(w.p, { code: w.patna.code, joinedDaysAgo: 1 });
      await seedMember(w.p, { code: w.gaya.code, joinedDaysAgo: 1 });
      await seedMember(w.p, { code: '000920' });
      const r = await get(w.da.client, SUMMARY(w.p, { district: 'Patna' }));
      expect(r.statusCode, r.body).toBe(200);
      const b = body(r);
      expect(b['pariwar']).toBeNull();
      expect(b['code_not_matched']).toBeNull();
      expect((b['districts'] as Json[]).map((d) => d['district'])).toEqual(['Patna']);
      expect((b['items'] as Json[]).map((i) => i['district'])).toEqual(['Patna']);
      expect(r.body).not.toContain('Gopal Prasad Gaya');
      expect(r.body).not.toContain('Gaya');
    });

    it('drill-down: F3 A\'s fields only — ⛔ any never-list key at any depth and ⛔ any seeded sensitive value; the worker\'s name + code + the Pariwar\'s name once; a nameless erased line; one audit line naming the page\'s attribution ids', async () => {
      const w = await world({ passport: 'Bihar Shiksha Pariwar' });
      const sensitive = { phoneMarker: `PHONE${randomUUID().slice(0, 8)}`, aadhaarMasked: 'XXXX-XXXX-4821', utr: '518273645091', nomineeMarker: `NOMINEE${randomUUID().slice(0, 8)}` };
      const full = await seedMember(w.p, { code: w.patna.code, name: 'Sita  Kumari ', identity: true, joinedDaysAgo: 5, paidDaysAgo: 6, contribution: true, district: 'Nalanda', sensitive });
      const erased = await seedMember(w.p, { code: w.patna.code, name: 'Gone Person', identity: true, joinedDaysAgo: 2, paidDaysAgo: 2, district: 'Patna' });
      await eraseMember(erased.memberId);
      await seedMember(w.p, { code: w.patna.code, name: 'Not Yet Joined' }); // used the code, never pressed Submit ⇒ no line
      const r = await get(w.pa.client, MEMBERS(w.p, w.patna.id));
      expect(r.statusCode, r.body).toBe(200);
      const b = body(r);
      expect(Object.keys(b).sort()).toEqual(['field_worker_code', 'field_worker_name', 'items', 'next_cursor', 'pariwar_name']);
      expect(b).toMatchObject({ field_worker_name: 'Kamla Devi', field_worker_code: w.patna.code, pariwar_name: 'Bihar Shiksha Pariwar' });
      const items = b['items'] as Json[];
      expect(items.map((i) => i['attribution_id'])).toEqual([erased.attributionId, full.attributionId]);
      const line = items[1]!;
      expect(line).toMatchObject({ name: 'Sita Kumari', district: 'Nalanda', fee_paid: true, fee_within_30_days: true, identity_checked: true, first_contribution: true, standing: 'meets_all' });
      expect(items[0]).toMatchObject({ name: null, district: 'Patna', standing: 'meets_all' });
      for (const l of items) {
        const keys = keysDeep(l);
        for (const k of NEVER_KEYS) expect(keys.has(k), k).toBe(false);
      }
      for (const v of Object.values(sensitive)) expect(r.body).not.toContain(v);
      expect(r.body).not.toContain('Not Yet Joined');
      expect(r.body).not.toContain('Gone Person');
      expect(r.body).not.toContain(full.memberId);
      const rows = await auditRows(w.p, 'field_worker.brought_in_members_read');
      expect(rows).toHaveLength(1);
      expect(rows[0]!.resource_locator).toBe(`field_worker/${w.patna.id}/member_attribution/${erased.attributionId},${full.attributionId}`);
    });

    it('S4 / F22 — a FULL page (25 workers; 25 lines) is read and audited: 200, ONE intent line, its locator exactly the page\'s ids and within 1,024 characters', async () => {
      const w = await world();
      for (let i = 0; i < 23; i++) await seedWorker(w.p, `Full Page Worker ${i}`, { district: 'Patna' });
      for (let i = 0; i < 25; i++) await seedMember(w.p, { code: w.patna.code, name: `Full Page Member ${i}`, joinedDaysAgo: 1 });

      const summary = await get(w.pa.client, SUMMARY(w.p, { limit: '25' }));
      expect(summary.statusCode, summary.body).toBe(200);
      const workers = body(summary)['items'] as Json[];
      expect(workers).toHaveLength(25);
      const summaryRows = await auditRows(w.p, 'field_worker.brought_in_summary_read');
      expect(summaryRows.map((r) => r.action)).toEqual(['field_worker.brought_in_summary_read']);
      expect(summaryRows[0]!.resource_locator).toBe(`field_workers/${workers.map((i) => i['field_worker_id']).join(',')}`);
      expect(summaryRows[0]!.resource_locator.length).toBeLessThanOrEqual(1024);

      const members = await get(w.pa.client, MEMBERS(w.p, w.patna.id, { limit: '25' }));
      expect(members.statusCode, members.body).toBe(200);
      const lines = body(members)['items'] as Json[];
      expect(lines).toHaveLength(25);
      const memberRows = await auditRows(w.p, 'field_worker.brought_in_members_read');
      expect(memberRows.map((r) => r.action)).toEqual(['field_worker.brought_in_members_read']);
      expect(memberRows[0]!.resource_locator).toBe(`field_worker/${w.patna.id}/member_attribution/${lines.map((l) => l['attribution_id']).join(',')}`);
      expect(memberRows[0]!.resource_locator.length).toBeLessThanOrEqual(1024);
    });

    it('drill-down of a TERMINATED worker still shows its code (`-577` Q4 A); status filter; a cursor from another status or worker ⇒ 400 field_worker.cursor_invalid', async () => {
      const w = await world();
      const ended = await seedWorker(w.p, 'Ended Worker', { state: 'terminated' });
      // identity checked needs a KYC row — so each has a name.
      for (const d of [1, 2, 3]) await seedMember(w.p, { code: ended.code, name: `Member ${d}`, joinedDaysAgo: d, paidDaysAgo: d, identity: true });
      await seedMember(w.p, { code: ended.code, joinedDaysAgo: 50 });
      const p1 = await get(w.pa.client, MEMBERS(w.p, ended.id, { status: 'meets_all', limit: '2' }));
      expect(p1.statusCode, p1.body).toBe(200);
      expect(body(p1)['field_worker_code']).toBe(ended.code);
      expect((body(p1)['items'] as Json[]).map((i) => i['standing'])).toEqual(['meets_all', 'meets_all']);
      const cursor = String(body(p1)['next_cursor']);
      const p2 = await get(w.pa.client, MEMBERS(w.p, ended.id, { status: 'meets_all', cursor }));
      expect(p2.statusCode, p2.body).toBe(200);
      expect((body(p2)['items'] as Json[]).map((i) => i['standing'])).toEqual(['meets_all']);
      for (const url of [MEMBERS(w.p, ended.id, { status: 'all', cursor }), MEMBERS(w.p, w.patna.id, { status: 'meets_all', cursor }), MEMBERS(w.p, ended.id, { cursor: 'nope' })]) {
        const r = await get(w.pa.client, url);
        expect(r.statusCode, r.body).toBe(400);
        expect(errOf(r).code).toBe('field_worker.cursor_invalid');
      }
      const late = await get(w.pa.client, MEMBERS(w.p, ended.id, { status: 'can_no_longer_meet' }));
      expect((body(late)['items'] as Json[]).map((i) => i['standing'])).toEqual(['can_no_longer_meet']);
    });

    it('AC1 — `district=` (empty) or a NUL ⇒ 400 request.validation before the gate; a bad summary cursor ⇒ 400 field_worker.cursor_invalid; a later page has all three totals null', async () => {
      const w = await world();
      for (const url of [`/api/v1/p/${w.p}/field-workers/brought-in?district=`, `/api/v1/p/${w.p}/field-workers/brought-in?district=Pat%00na`]) {
        for (const c of [w.da.client, w.pa.client]) {
          const r = await get(c, url);
          expect(r.statusCode, r.body).toBe(400);
          expect(errOf(r).code).toBe('request.validation');
        }
      }
      const bad = await get(w.pa.client, SUMMARY(w.p, { cursor: 'x' }));
      expect(bad.statusCode).toBe(400);
      expect(errOf(bad).code).toBe('field_worker.cursor_invalid');
      const p1 = body(await get(w.pa.client, SUMMARY(w.p, { limit: '1' })));
      const p2 = await get(w.pa.client, SUMMARY(w.p, { limit: '1', cursor: String(p1['next_cursor']) }));
      expect(body(p2)).toMatchObject({ pariwar: null, districts: null, code_not_matched: null, next_cursor: null });
      expect((await get(w.pa.client, SUMMARY(w.p, { limit: '26' }))).statusCode).toBe(400);
    });
  });

  // ── AC7 — the flags ────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC7 — 200 flags ⇒ 200 returned, at_limit true, actor_display only (⛔ actor_id / pariwar_id), ONE audit line with the fixed locator', async () => {
    const w = await world();
    await h.td.pool.query(
      `INSERT INTO attribution_code_allocation_flags (pariwar_id, attempts, actor_id, actor_display, flagged_at)
         SELECT $1, 8, $2, 'Meera Pariwar-Admin', now() - make_interval(secs => g) FROM generate_series(1, 200) g`,
      [w.p, w.pa.userId],
    );
    const r = await get(w.pa.client, FLAGS(w.p));
    expect(r.statusCode, r.body).toBe(200);
    const b = body(r);
    expect(b['at_limit']).toBe(true);
    expect(b['flags'] as Json[]).toHaveLength(200);
    expect(Object.keys((b['flags'] as Json[])[0]!).sort()).toEqual(['actor_display', 'attempts', 'flag_id', 'flagged_at']);
    expect(r.body).not.toContain(w.pa.userId);
    const rows = await auditRows(w.p, 'field_worker.brought_in_flags_read');
    expect(rows).toHaveLength(1);
    expect(rows[0]!.resource_locator).toBe('field_workers/allocation-flags');
    const small = await world();
    expect(body(await get(small.pa.client, FLAGS(small.p)))).toEqual({ flags: [], at_limit: false });
  });

  // ── AC8 — decrypt failures ─────────────────────────────────────────────────────────────────────────────────────────────────

  describe('AC8 — a decrypt failure fails the WHOLE response, after the intent line, with its `_rolled_back` twin', () => {
    it('summary: the key service down for a WORKER name ⇒ 503 decrypt_unavailable, ⛔ a partial body; a tampered worker name ⇒ 500 identity_unreadable', async () => {
      const w = await world();
      const spy = vi.spyOn(h.deps.encryption.kms, 'decryptDek').mockRejectedValue(new Error('kms unavailable'));
      try {
        const r = await get(w.pa.client, SUMMARY(w.p));
        expect(r.statusCode, r.body).toBe(503);
        expect(errOf(r).code).toBe('field_worker.decrypt_unavailable');
        expect(r.body).not.toMatch(/Kamla|Gopal/);
      } finally {
        spy.mockRestore();
      }
      expect((await auditRows(w.p, 'field_worker.brought_in_summary_read')).map((x) => x.action)).toEqual([
        'field_worker.brought_in_summary_read',
        'field_worker.brought_in_summary_read_rolled_back',
      ]);
      // The tamper goes through the one path that is allowed to bypass the row guards (⛔ a try-then-retry that would swallow a real failure).
      await tx(async (c) => {
        await c.query("SET LOCAL session_replication_role = 'replica'");
        const tampered = await c.query(`UPDATE field_workers SET name_ciphertext = 'enc:v1:fixture-name' WHERE field_worker_id = $1`, [w.gaya.id]);
        expect(tampered.rowCount).toBe(1);
      });
      const bad = await get(w.pa.client, SUMMARY(w.p));
      expect(bad.statusCode, bad.body).toBe(500);
      expect(errOf(bad).code).toBe('field_worker.identity_unreadable');
      expect(bad.body).not.toContain('Kamla');
    });

    it('drill-down: the key service down for a MEMBER name ⇒ 503; a tampered member name ⇒ 500 with the member message; both write `_rolled_back`', async () => {
      const w = await world();
      const m = await seedMember(w.p, { code: w.patna.code, name: 'Sita Kumari', joinedDaysAgo: 1 });
      const kms = h.deps.encryption.kms;
      const real = kms.decryptDek.bind(kms);
      let n = 0;
      const spy = vi.spyOn(kms, 'decryptDek').mockImplementation(async (...args: Parameters<typeof kms.decryptDek>) => {
        n += 1;
        if (n === 2) throw new Error('kms unavailable'); // the 1st is the worker's name, the 2nd the member's
        return real(...args);
      });
      try {
        const r = await get(w.pa.client, MEMBERS(w.p, w.patna.id));
        expect(r.statusCode, r.body).toBe(503);
        expect(errOf(r).code).toBe('field_worker.decrypt_unavailable');
        expect(r.body).not.toMatch(/Kamla|Sita/);
      } finally {
        spy.mockRestore();
      }
      await h.td.pool.query(`UPDATE member_kyc_profiles SET name_ciphertext = 'enc:v1:fixture-name' WHERE member_id = $1`, [m.memberId]);
      const bad = await get(w.pa.client, MEMBERS(w.p, w.patna.id));
      expect(bad.statusCode, bad.body).toBe(500);
      expect(errOf(bad)).toMatchObject({ code: 'field_worker.identity_unreadable' });
      expect(errOf(bad).message).toMatch(/member/);
      expect(errOf(bad).message).not.toMatch(/approve/i);
      expect((await auditRows(w.p, 'field_worker.brought_in_members_read')).map((x) => x.action)).toEqual([
        'field_worker.brought_in_members_read',
        'field_worker.brought_in_members_read_rolled_back',
        'field_worker.brought_in_members_read',
        'field_worker.brought_in_members_read_rolled_back',
      ]);
    });
  });

  // ── I9 / AC7 — no write; route order ───────────────────────────────────────────────────────────────────────────────────────

  it('I9 — ⛔ domain row written by any read (only audit lines); the static segments beat `/:fieldWorkerId` (AC7)', async () => {
    const w = await world();
    await seedMember(w.p, { code: w.patna.code, name: 'Sita Kumari', joinedDaysAgo: 1 });
    const counts = async () =>
      (
        await h.td.pool.query<{ t: string }>(
          `SELECT json_build_array(
             (SELECT count(*) FROM members WHERE pariwar_id = $1), (SELECT count(*) FROM member_attribution WHERE pariwar_id = $1),
             (SELECT count(*) FROM field_workers WHERE pariwar_id = $1), (SELECT count(*) FROM events_log WHERE pariwar_id = $1),
             (SELECT count(*) FROM field_worker_attribution_codes WHERE pariwar_id = $1),
             (SELECT count(*) FROM attribution_code_allocation_flags WHERE pariwar_id = $1))::text AS t`,
          [w.p],
        )
      ).rows[0]!.t;
    const before = await counts();
    const s = await get(w.pa.client, SUMMARY(w.p));
    const f = await get(w.pa.client, FLAGS(w.p));
    const m = await get(w.pa.client, MEMBERS(w.p, w.patna.id));
    expect([s.statusCode, f.statusCode, m.statusCode]).toEqual([200, 200, 200]);
    expect(Object.keys(body(s))).toContain('opens_member_lines');
    expect(Object.keys(body(f))).toEqual(['flags', 'at_limit']);
    expect(Object.keys(body(m))).toContain('field_worker_name');
    expect(await counts()).toBe(before);
  });
});
