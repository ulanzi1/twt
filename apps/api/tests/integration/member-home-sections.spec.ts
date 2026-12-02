// Story 12.4 — GET /api/v1/member/home-sections through HTTP (Task 2.4; AC2, AC4; Decision `2026-12-02-542` QE1 B, QE10; I5, I8).
// Live DB, own-committing: every request runs on its own scoped connection, so the seeds COMMIT — each test mints a FRESH Pariwar.
//   · AC2: `{ offers: true }` for a member with an offer; `{ offers: false }` — BYTE-EQUAL — for a frozen member, a member whose claim is
//     settled (the freeze lifted, the death report standing) and a member with nothing to show; `private, no-store` on every answer; no
//     session → 401; the per-member `read` ceiling → 429 (another member unaffected). (The login-wall membership leg is in
//     `login-wall.spec.ts`.)
//   · AC4: the capture works (a route WITHOUT `logLevel: warn` logs its URL at info — the positive control); the gate's request logs ⛔
//     member id and ⛔ module id at info; a forced 500 (an error CARRYING both ids) answers the ONE code and logs neither.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { claim, ids, marketplace, withPariwarScope } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { signAccessToken } from '../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const URL_ = '/api/v1/member/home-sections';
const JOINED = ['member.signup_initiated', 'member.kyc_completed', 'member.vyawastha_shulk_paid', 'member.lock_in_expired'];

describe.skipIf(!hasDatabase)('Story 12.4 — GET /api/v1/member/home-sections (HTTP)', { timeout: 60000 }, () => {
  let t: TestApp;
  const logLines: string[] = [];

  beforeAll(async () => {
    const logStream = new Writable({
      write(chunk: Buffer, _enc, done) {
        logLines.push(chunk.toString('utf-8'));
        done();
      },
    });
    t = await createTestApp({ logStream });
  });

  afterAll(async () => {
    await teardown(t);
  });

  // ── seeds (committed) ────────────────────────────────────────────────────────────────────────────────────────────────────────────

  async function partner(p: string): Promise<string> {
    const id = randomUUID();
    await t.pool.query(
      `INSERT INTO marketplace_partners (partner_id, pariwar_id, display_name_en, display_name_hi, created_by_actor_id, audit_id)
       VALUES ($1, $2, $3, 'एचडीएफसी', $4, $5)`,
      [id, p, `HDFC ${randomUUID().slice(0, 8)}`, randomUUID(), randomUUID()],
    );
    return id;
  }

  /** One active `partner_form` offer for the whole Pariwar, through the REAL commands (12.3's API-spec shape). */
  async function offer(p: string, partnerId: string): Promise<string> {
    const id = randomUUID();
    const now = Date.now();
    const manifest = {
      partner_id: partnerId,
      name_en: 'Home loan',
      name_hi: 'गृह ऋण',
      description_en: 'A home-loan offer for members.',
      description_hi: 'सदस्यों के लिए गृह ऋण प्रस्ताव।',
      eligibility_filter: { version: 1, clauses: [] },
      scope_filter: { version: 1, scope: 'members-all' },
      valid_from: new Date(now - 3_600_000).toISOString(),
      valid_until: new Date(now + 3_600_000).toISOString(),
      branding_bundle: { version: 1, logo_object_key: null, accent_color_hex: null },
      lead_route: 'partner_form',
      partner_form_url: 'https://partner.example/apply?offer=twt-bihar-lic',
    };
    const base = { pariwarId: ids.pariwarId(p), moduleId: ids.moduleId(id), actor: 'operator' as const, actorId: randomUUID() };
    await withPariwarScope(t.pool, p, async (_db, client) => {
      await marketplace.authorModule(client, { ...base, auditId: randomUUID(), manifest });
      await marketplace.activateModule(client, { ...base, auditId: randomUUID() });
    });
    return id;
  }

  /** A joined (`active`) member with a KYC row and a posting in Patna. */
  async function member(p: string): Promise<string> {
    const id = randomUUID();
    await t.pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)`, [id, p]);
    for (const [i, type] of JOINED.entries()) {
      await t.pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id, occurred_at)
         VALUES ($1, $2, $3, $4, NULL, $5, now() - interval '1 day' + ($6::int * interval '1 second'))`,
        [id, type, JSON.stringify(type === 'member.lock_in_expired' ? { kyc_verified: true } : {}), i + 1, p, i + 1],
      );
    }
    await t.pool.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'digilocker')`,
      [id, p],
    );
    await t.pool.query(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, 'Patna')`, [id, p]);
    return id;
  }

  /**
   * A claim naming `m` as deceased, through the projector (the `claims` row AND the events — the death report stands), walked to
   * `to`: `'open'` stays frozen; `'settled'` lifts the freeze (`claim.settled`) while the report still stands.
   */
  async function claimOf(p: string, m: string, to: 'open' | 'settled'): Promise<void> {
    const cid = ids.claimId(randomUUID());
    const steps: [string | null, string, string, Record<string, unknown>][] = [
      [null, 'intake_pending', 'claim.intake_initiated', { deceased_member_id: m, intake_channel: 'member_app', claimant_actor_id: null }],
    ];
    if (to === 'settled') {
      steps.push(
        ['intake_pending', 'intake_converged', 'claim.intake_converged', {}],
        ['intake_converged', 'documents_pending', 'claim.documents_received', {}],
        ['documents_pending', 'verification_in_progress', 'claim.peer_mesh_pinged', { selected_member_ids: [randomUUID()], metric_id: 'district_cohort_v1', metric_version: 1 }],
        ['verification_in_progress', 'verifier_review', 'claim.verifier_reviewing', {}],
        ['verifier_review', 'verifier_approved', 'claim.verifier_approved', {}],
        ['verifier_approved', 'state_trustee_freeze', 'claim.state_trustee_frozen', {}],
        ['state_trustee_freeze', 'state_trustee_approved', 'claim.state_trustee_approved', {}],
        ['state_trustee_approved', 'approved', 'claim.approved', {}],
        ['approved', 'settled', 'claim.settled', { deceased_member_id: m }],
      );
    }
    const s = await openScopeTx(t.deps, p);
    let ok = false;
    try {
      for (const [from, toState, eventType, extra] of steps) {
        await claim.projectClaimState(s.client, {
          claimCaseId: cid,
          pariwarId: ids.pariwarId(p),
          deceasedMemberId: ids.memberId(m),
          intakeChannels: ['member_app'],
          claimantActorId: null,
          eventType: eventType as never,
          payload: { from_state: from, to_state: toState, trigger: 'test', actor: 'system', ...extra } as never,
          actorId: null,
        });
      }
      ok = true;
    } finally {
      await closeScopeTx(s, ok);
    }
  }

  const token = (memberId: string, pariwarId: string, app = t) =>
    signAccessToken(app.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);

  async function get(tok?: string, app = t, url = URL_) {
    const res = await app.app.inject({ method: 'GET', url, headers: tok ? { authorization: `Bearer ${tok}` } : {} });
    return { status: res.statusCode, raw: res.body, headers: res.headers as Record<string, unknown> };
  }

  // ── AC2 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC2: no session → 401', async () => {
    expect((await get()).status).toBe(401);
  });

  it('AC2 / QE1 B: true for the control; false — BYTE-EQUAL — for frozen, settled-but-reported and nothing-to-show; private, no-store on every 200 answer', async () => {
    const p = randomUUID();
    await offer(p, await partner(p));
    const control = await member(p);
    const frozen = await member(p);
    const settled = await member(p);
    await claimOf(p, frozen, 'open');
    await claimOf(p, settled, 'settled');
    const q = randomUUID(); // a Pariwar with NO offer
    await partner(q);
    const nothing = await member(q);

    const answers = {
      control: await get(token(control, p)),
      frozen: await get(token(frozen, p)),
      settled: await get(token(settled, p)),
      nothing: await get(token(nothing, q)),
    };
    for (const [label, r] of Object.entries(answers)) {
      expect([label, r.status]).toEqual([label, 200]);
      expect([label, r.headers['cache-control']]).toEqual([label, 'private, no-store']);
    }
    expect(JSON.parse(answers.control.raw)).toEqual({ offers: true });
    expect(answers.frozen.raw).toBe('{"offers":false}');
    expect(answers.settled.raw).toBe(answers.frozen.raw);
    expect(answers.nothing.raw).toBe(answers.frozen.raw);
  });

  it('AC2 / QE10: the per-member `read` ceiling → 429 on the third read at READ_RATE_MAX=2; another member is unaffected', async () => {
    const low = await createTestApp({ env: { READ_RATE_MAX: '2' } });
    try {
      const p = randomUUID();
      await offer(p, await partner(p));
      const a = await member(p);
      const b = await member(p);
      const codes = [];
      for (let i = 0; i < 3; i += 1) codes.push((await get(token(a, p, low), low)).status);
      expect(codes).toEqual([200, 200, 429]);
      expect((await get(token(b, p, low), low)).status).toBe(200); // per MEMBER, ⛔ per IP
    } finally {
      await teardown(low);
    }
  });

  // ── AC4 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC4: the capture works (lock-in-status logs its URL at info); the gate logs ⛔ member or module id; a forced 500 (an error CARRYING both) logs neither', async () => {
    const p = randomUUID();
    const moduleId = await offer(p, await partner(p));
    const m = await member(p);
    const tok = token(m, p);
    // Positive control — a member-home route WITHOUT `logLevel: warn` logs its request line at info.
    logLines.length = 0;
    await get(tok, t, '/api/v1/member/lock-in-status');
    expect(logLines.some((l) => l.includes('/api/v1/member/lock-in-status'))).toBe(true);
    logLines.length = 0;
    expect(JSON.parse((await get(tok)).raw)).toEqual({ offers: true });
    expect(logLines.filter((l) => l.includes(m) || l.includes(moduleId) || l.includes('home-sections'))).toEqual([]);
    // A forced 500: the pool throws an error whose message carries BOTH ids.
    const pool = t.deps.pool as unknown as { connect: (...a: unknown[]) => Promise<unknown> };
    const real = pool.connect;
    pool.connect = async () => {
      throw new Error(`db down for member ${m} on module ${moduleId}`);
    };
    logLines.length = 0;
    let boom: Awaited<ReturnType<typeof get>>;
    try {
      boom = await get(tok);
    } finally {
      pool.connect = real;
    }
    expect(boom.status).toBe(500);
    expect((JSON.parse(boom.raw) as { error: { code: string } }).error.code).toBe('member_home.sections_internal');
    expect(boom.raw).not.toContain(m);
    expect(logLines.some((l) => l.includes('[member-home] unexpected error'))).toBe(true); // the line IS written…
    for (const id of [m, moduleId]) expect(logLines.filter((l) => l.includes(id))).toEqual([]); // …with ⛔ id in it
  });
});
