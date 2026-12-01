// Story 12.3 — THE MEMBER'S PARTNER OFFERS through HTTP (Task 5; AC2–AC8; Decision `2026-12-01-538` QE2, QE4–QE13, QE15, QE17).
// Live DB, own-committing: every request runs on its own scoped connection, so the seeds COMMIT — each test mints a FRESH Pariwar.
//   · the seven routes are member-session-gated (401) and never cached (`private, no-store`);
//   · AC2: the shelf's field pick, the strict cursor, the bounded limit; both lists in the forced-pagination gate's JUDGED set;
//   · AC3: every standing stop answers the empty page on both lists and ONE byte-identical 404 on every act; counts nothing; a control;
//   · AC4: the form; the submit's writes (event, consent with the real-`t()` text, handoff with the module pinned, the sealed four, the
//     two audit intents); the derived lead id (⛔ in any body; per member, per offer, per key); replay and the lost-result retry; the last
//     place; details changed; a partner_form offer seals nothing; the language rules; a stored 201 is ⛔ replayed to a member frozen since;
//     the seal runs with ⛔ DB client checked out; a death report landing DURING the seal ⇒ 404, nothing written, both `_rolled_back` lines;
//   · AC5: the partner's page; AC6: the counts; AC7: interests and withdraw;
//   · AC8: the log capture works (a positive control), ⛔ module or member id at `info` on any route here, and a forced 500 logs neither.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { MEMBER_OFFERS_ERROR_CODES as CODES } from '@twt/contracts';
import { encryption, ids, marketplace, withPariwarScope } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { signAccessToken } from '../../src/modules/auth/member/tokens.js';
import { INTEREST_CONSENT_COPY_VERSION, renderInterestConsentText } from '../../src/modules/modules-shelf/handlers.js';
import { deriveLeadId } from '../../src/modules/modules-shelf/lead-id.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from './_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const BASE = '/api/v1/member/offers';
const PARTNER_PAGE = 'https://partner.example/apply?offer=twt-bihar-lic';
type Json = Record<string, unknown>;

const JOINED = ['member.signup_initiated', 'member.kyc_completed', 'member.vyawastha_shulk_paid', 'member.lock_in_expired'];

describe.skipIf(!hasDatabase)('Story 12.3 — the member\'s partner offers (HTTP)', { timeout: 60000 }, () => {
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

  /**
   * An offer made through the REAL commands (`authorModule` → `activateModule` [→ `archiveModule`]), so its event stream is real — the
   * lead command checks the stream head against the row (a raw row would answer 503 `offer_busy`).
   */
  async function offer(
    p: string,
    partnerId: string,
    o: { route?: 'trust_sends' | 'partner_form'; capacity?: number | null; scope?: unknown; state?: 'active' | 'archived' } = {},
  ): Promise<string> {
    const id = randomUUID();
    const route = o.route ?? 'trust_sends';
    const now = Date.now();
    const common = {
      partner_id: partnerId,
      name_en: 'Home loan',
      name_hi: 'गृह ऋण',
      description_en: 'A home-loan offer for members.',
      description_hi: 'सदस्यों के लिए गृह ऋण प्रस्ताव।',
      eligibility_filter: { version: 1, clauses: [] },
      scope_filter: o.scope ?? { version: 1, scope: 'members-all' },
      valid_from: new Date(now - 3_600_000).toISOString(),
      valid_until: new Date(now + 3_600_000).toISOString(),
      branding_bundle: { version: 1, logo_object_key: null, accent_color_hex: null },
    };
    const manifest =
      route === 'partner_form'
        ? { ...common, lead_route: 'partner_form', partner_form_url: PARTNER_PAGE }
        : {
            ...common,
            lead_route: 'trust_sends',
            slot_capacity: o.capacity === undefined ? 5 : o.capacity,
            lead_handoff_url: 'https://leads.partner.example/x',
            lead_handoff_signing_key_secret_name: 'k',
          };
    const base = { pariwarId: ids.pariwarId(p), moduleId: ids.moduleId(id), actor: 'operator' as const, actorId: randomUUID() };
    await withPariwarScope(t.pool, p, async (_db, client) => {
      await marketplace.authorModule(client, { ...base, auditId: randomUUID(), manifest });
      await marketplace.activateModule(client, { ...base, auditId: randomUUID() });
      if (o.state === 'archived') await marketplace.archiveModule(client, { ...base, auditId: randomUUID(), reason: 'trustee_archived' });
    });
    return id;
  }

  /** A joined (`active`) member with a mobile, a KYC name and a posting in Patna; `locale` is `members.preferred_locale`. */
  async function member(p: string, o: { locale?: 'hi' | 'en' | null; name?: string | null } = {}): Promise<string> {
    const enc = t.deps.encryption;
    const id = randomUUID();
    const locale = o.locale === undefined ? null : o.locale;
    await t.pool.query(
      `INSERT INTO members (member_id, pariwar_id, state, state_event_version, preferred_locale, preferred_locale_set_at)
       VALUES ($1, $2, 'active', 1, $3, CASE WHEN $4 THEN now() ELSE NULL END)`,
      [id, p, locale, locale !== null],
    );
    for (const [i, type] of JOINED.entries()) {
      await t.pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id, occurred_at)
         VALUES ($1, $2, $3, $4, NULL, $5, now() - interval '1 day' + ($6::int * interval '1 second'))`,
        [id, type, JSON.stringify(type === 'member.lock_in_expired' ? { kyc_verified: true } : {}), i + 1, p, i + 1],
      );
    }
    await t.pool.query('INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)', [
      id,
      p,
      await encryption.encryptMobile('+919876543210', enc),
      randomUUID(),
    ]);
    // `name: null` — a member with NO name on record (QE25): the KYC row is not written at all.
    if (o.name !== null) {
      await t.pool.query(
        `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source)
         VALUES ($1, $2, $3, 'enc:v1:dob', 'aadhaar_kyc', 'digilocker')`,
        [id, p, await encryption.encryptKycField(o.name ?? 'रीना कुमारी सिंह', p, enc)],
      );
    }
    await t.pool.query(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, 'Patna')`, [id, p]);
    return id;
  }

  /** The account-frozen overlay: a claim naming the member as deceased (the 12.5b visit spec's shape). */
  async function freeze(p: string, m: string): Promise<void> {
    await t.pool.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id, occurred_at)
       VALUES ($1, 'claim.intake_initiated', $2, 1, NULL, $3, now() - interval '1 hour')`,
      [randomUUID(), JSON.stringify({ deceased_member_id: m }), p],
    );
  }

  const token = (memberId: string, pariwarId: string) => signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);

  async function call(
    method: 'GET' | 'POST',
    url: string,
    o: { tok?: string; payload?: Json; key?: string | null } = {},
  ): Promise<{ status: number; body: Json; raw: string; headers: Record<string, unknown> }> {
    const res = await t.app.inject({
      method,
      url,
      payload: method === 'POST' ? (o.payload ?? {}) : undefined,
      headers: {
        ...(o.tok ? { authorization: `Bearer ${o.tok}` } : {}),
        ...(o.key === null || o.key === undefined ? {} : { 'idempotency-key': o.key }),
      },
    });
    let body: Json = {};
    try {
      body = res.json();
    } catch {
      body = {};
    }
    return { status: res.statusCode, body, raw: res.body, headers: res.headers as Record<string, unknown> };
  }

  const code = (r: { body: Json }) => (r.body['error'] as { code?: string } | undefined)?.code;
  /** The error body without its per-request id — what a member's phone can compare. */
  const refusalShape = (r: { body: Json }) => {
    const e = { ...(r.body['error'] as Json) };
    delete e['request_id'];
    return { status: (r as unknown as { status: number }).status, error: e };
  };

  async function world(o: { locale?: 'hi' | 'en' | null; name?: string | null } = {}) {
    const p = randomUUID();
    const partnerId = await partner(p);
    const ts = await offer(p, partnerId);
    const pf = await offer(p, partnerId, { route: 'partner_form' });
    const m = await member(p, o);
    return { p, partnerId, ts, pf, m, tok: token(m, p) };
  }

  async function form(w: { ts: string; tok: string }, moduleId = w.ts) {
    const r = await call('GET', `${BASE}/${moduleId}/interest-form`, { tok: w.tok });
    expect(r.status, r.raw).toBe(200);
    return r.body as { details_digest: string; language_choice_required: boolean; details: Json };
  }

  const leadRows = async (m: string) =>
    (await t.pool.query<{ lead_id: string; module_id: string; status: string; consent_id: string }>(
      'SELECT lead_id, module_id, status, consent_id FROM marketplace_lead_handoffs WHERE member_id = $1 ORDER BY created_at',
      [m],
    )).rows;
  const consentRows = async (m: string) =>
    (await t.pool.query<{ consent_artifact_ref: string; consent_payload: Json; revoked_at: Date | null; revocation_reason: string | null }>(
      `SELECT consent_artifact_ref, consent_payload, revoked_at, revocation_reason FROM consent_records WHERE subject_id = $1 AND consent_type = 'module_lead_handoff'`,
      [m],
    )).rows;
  const auditActions = async (p: string) =>
    (await t.pool.query<{ action: string }>(`SELECT action FROM audit_log_entries WHERE pariwar_id = $1 AND action LIKE 'module.%' ORDER BY seq`, [p])).rows.map(
      (r) => r.action,
    );

  // ── the gate, the cache header ───────────────────────────────────────────────────────────────────────────────────────────────────

  it('every route needs a member session (401); the cache header is pinned on all seven in the next test', async () => {
    const id = randomUUID();
    const routes: ['GET' | 'POST', string][] = [
      ['GET', BASE],
      ['GET', `${BASE}/${id}/interest-form`],
      ['POST', `${BASE}/${id}/interest`],
      ['POST', `${BASE}/${id}/partner-page`],
      ['POST', `${BASE}/counts`],
      ['GET', `${BASE}/interests`],
      ['POST', `${BASE}/interests/${id}/withdraw`],
    ];
    for (const [method, url] of routes) {
      const r = await call(method, url, { payload: url.endsWith('/counts') ? { events: [{ module_id: id, kind: 'card_shown' }] } : url.endsWith('/interest') ? { details_digest: 'a'.repeat(64), agreed: true, locale: 'hi' } : {} });
      expect(r.status, `${method} ${url}`).toBe(401);
    }
  });

  it('QE5 / code review P13: EVERY route answers `private, no-store` — a valid call to each of the seven (the interest form carries the decrypted name and mobile)', async () => {
    const w = await world({ locale: 'hi' });
    const f = await form(w);
    const key = randomUUID();
    const answers: [string, { headers: Record<string, unknown>; status: number }][] = [
      ['GET shelf', await call('GET', BASE, { tok: w.tok })],
      ['GET interest-form', await call('GET', `${BASE}/${w.ts}/interest-form`, { tok: w.tok })],
      ['POST interest', await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } })],
      ['POST partner-page', await call('POST', `${BASE}/${w.pf}/partner-page`, { tok: w.tok })],
      ['POST counts', await call('POST', `${BASE}/counts`, { tok: w.tok, payload: { events: [{ module_id: w.pf, kind: 'card_shown' }] } })],
      ['GET interests', await call('GET', `${BASE}/interests`, { tok: w.tok })],
      ['POST withdraw', await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key: randomUUID() })],
    ];
    for (const [label, r] of answers) {
      expect([label, r.status < 300]).toEqual([label, true]); // a real answer, ⛔ a refusal that skipped the handler
      expect([label, r.headers['cache-control']]).toEqual([label, 'private, no-store']);
    }
  });

  // ── AC2 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC2: the shelf carries exactly the field pick (⛔ URL, places, dates, branding, ids beyond the offer); a tampered cursor → 400; limit 21 → 400', async () => {
    const w = await world();
    const r = await call('GET', BASE, { tok: w.tok });
    expect(r.status, r.raw).toBe(200);
    const items = r.body['items'] as Json[];
    expect(items.map((i) => i['module_id']).sort()).toEqual([w.ts, w.pf].sort());
    for (const i of items) {
      expect(Object.keys(i).sort()).toEqual(
        ['description_en', 'description_hi', 'interest', 'lead_route', 'module_id', 'name_en', 'name_hi', 'partner_name_en', 'partner_name_hi'].sort(),
      );
    }
    expect(r.raw).not.toMatch(/https?:|partner\.example|slot|valid_|branding|logo|accent|partner_id|lead_id/);
    expect(r.body['has_interests']).toBe(false);
    expect(r.body['next_cursor']).toBeNull();
    const bad = await call('GET', `${BASE}?cursor=${encodeURIComponent('eyJwIjoxfQ')}`, { tok: w.tok });
    expect(bad.status).toBe(400);
    expect(code(bad)).toBe(CODES.cursorInvalid);
    expect((await call('GET', `${BASE}?limit=21`, { tok: w.tok })).status).toBe(400);
    expect((await call('GET', `${BASE}/interests?limit=51`, { tok: w.tok })).status).toBe(400);
  });

  it('AC7 / G15b: both member lists are in the forced-pagination gate\'s JUDGED set (a 200 `{ items: [] }`) with a bounded limit', async () => {
    type Param = { name?: string; in?: string; schema?: { maximum?: number } };
    type Op = { parameters?: Param[]; responses?: Record<string, { content?: Record<string, { schema?: { type?: string; properties?: Record<string, { type?: string }> } }> }> };
    const doc = t.app.swagger() as { paths: Record<string, Record<string, Op>> };
    for (const [path, max] of [
      [BASE, 20],
      [`${BASE}/interests`, 50],
    ] as const) {
      const get = doc.paths[path]?.['get'];
      expect(get, path).toBeDefined();
      const schema = get!.responses?.['200']?.content?.['application/json']?.schema;
      expect(schema?.type, path).toBe('object');
      expect(schema?.properties?.['items']?.type, path).toBe('array');
      expect((get!.parameters ?? []).find((p) => p.in === 'query' && p.name === 'limit')?.schema?.maximum, path).toBe(max);
    }
  });

  // ── AC3 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC3: a FROZEN member — both lists empty, every act the ONE 404 (byte-equal to "not found"), counts nothing; a control member is unaffected', async () => {
    const w = await world();
    const control = await member(w.p);
    // The member showed interest first (so the withdraw has a lead to find), then the freeze lands.
    const f = await form(w);
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi', preferred_language: 'hi' } })).status).toBe(201);
    await freeze(w.p, w.m);
    const notFound = refusalShape(await call('GET', `${BASE}/${randomUUID()}/interest-form`, { tok: w.tok }));
    expect(notFound).toEqual({ status: 404, error: { code: CODES.offerNotFound, message: 'This offer is not available' } });
    expect((await call('GET', BASE, { tok: w.tok })).body).toEqual({ items: [], next_cursor: null, has_interests: false });
    expect((await call('GET', `${BASE}/interests`, { tok: w.tok })).body).toEqual({ items: [], next_cursor: null });
    const acts = [
      await call('GET', `${BASE}/${w.ts}/interest-form`, { tok: w.tok }),
      await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } }),
      await call('POST', `${BASE}/${w.pf}/partner-page`, { tok: w.tok }),
      await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key: randomUUID() }),
    ];
    for (const a of acts) expect(refusalShape(a)).toEqual(notFound);
    const counts = await call('POST', `${BASE}/counts`, { tok: w.tok, payload: { events: [{ module_id: w.pf, kind: 'card_shown' }] } });
    expect(counts.status).toBe(204);
    expect((await t.pool.query('SELECT 1 FROM marketplace_partner_form_counts WHERE module_id = $1', [w.pf])).rows).toEqual([]);
    expect((await t.pool.query('SELECT 1 FROM marketplace_partner_form_visits WHERE module_id = $1', [w.pf])).rows).toEqual([]);
    expect((await consentRows(w.m)).every((c) => c.revoked_at === null)).toBe(true);
    // A refused withdraw writes NO audit line (the pre-checks run before the claim and the audit wrapper — code review P13).
    expect(await auditActions(w.p)).not.toContain('module.lead_interest_withdrawn');
    // Control (TR22).
    const ct = token(control, w.p);
    expect(((await call('GET', BASE, { tok: ct })).body['items'] as Json[]).length).toBe(2);
    expect((await call('POST', `${BASE}/${w.pf}/partner-page`, { tok: ct })).status).toBe(200);
  });

  // ── AC4 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC4: the submit writes exactly the seam — the event (member actor), the consent (real-t() text, copy version), the handoff (due, module pinned), the sealed four, both audit intents; ⛔ lead id in any body', async () => {
    const w = await world({ locale: 'en' });
    const f = await form(w);
    expect(f.language_choice_required).toBe(false);
    expect(f.details).toEqual({ full_name: 'रीना कुमारी सिंह', mobile: '+919876543210', district: 'Patna', preferred_language: 'en' });
    const key = randomUUID();
    const r = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: f.details_digest, agreed: true, locale: 'en' } });
    expect(r.status, r.raw).toBe(201);
    const leadId = deriveLeadId(w.p, w.m, w.ts, key);
    const today = ((await t.pool.query(`SELECT to_char(created_at AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS d FROM marketplace_lead_handoffs WHERE lead_id = $1`, [leadId])).rows[0] as { d: string }).d;
    expect(r.body).toEqual({ shown_at: today });
    expect(r.raw).not.toContain(leadId);
    const ev = (await t.pool.query(`SELECT payload, actor_id FROM events_log WHERE stream_id = $1 AND event_type = 'module.lead_submitted'`, [w.ts])).rows;
    expect(ev).toHaveLength(1);
    expect(ev[0]).toMatchObject({ actor_id: w.m, payload: { lead_id: leadId, member_id: w.m, actor: 'member' } });
    const [c] = await consentRows(w.m);
    expect(c!.consent_artifact_ref).toBe(leadId);
    const partnerEn = ((await t.pool.query('SELECT display_name_en FROM marketplace_partners WHERE partner_id = $1', [w.partnerId])).rows[0] as { display_name_en: string }).display_name_en;
    expect(c!.consent_payload).toEqual({
      version: 1,
      checkboxTextShown: renderInterestConsentText('en', partnerEn),
      copyVersion: INTEREST_CONSENT_COPY_VERSION,
      locale: 'en',
      details_digest: f.details_digest,
    });
    expect(String(c!.consent_payload['checkboxTextShown'])).toBe(
      `${partnerEn} will handle these details under its own terms. I agree that the Trust sends these four details to ${partnerEn}, so that ${partnerEn} can contact me about this offer.`,
    );
    expect(INTEREST_CONSENT_COPY_VERSION).toBe('interestForm.consent@2026-12-01-537');
    const leads = await leadRows(w.m);
    expect(leads.map((l) => [l.lead_id, l.module_id, l.status])).toEqual([[leadId, w.ts, 'due']]);
    // granted_at = the handoff's created_at — one now(), compared in SQL.
    expect(
      ((await t.pool.query(
        `SELECT c.granted_at = h.created_at AS same FROM consent_records c JOIN marketplace_lead_handoffs h ON h.consent_id = c.consent_id WHERE h.lead_id = $1`,
        [leadId],
      )).rows[0] as { same: boolean }).same,
    ).toBe(true);
    const ct = ((await t.pool.query('SELECT member_fields_ciphertext AS c FROM marketplace_lead_handoffs WHERE lead_id = $1', [leadId])).rows[0] as { c: string }).c;
    const opened = await marketplace.openLeadMemberFieldsV1(t.deps.encryption, { pariwarId: w.p, leadId, ciphertext: ct });
    expect(opened).toMatchObject({ full_name: 'रीना कुमारी सिंह', mobile: '+919876543210', district: 'Patna', preferred_language: 'en' });
    expect(await auditActions(w.p)).toEqual(['module.lead_submitted', 'module.lead_handoff_recorded']);
  });

  it('AC4: the lead id is the server\'s — replay answers the first 201 with ⛔ second write; a lost result is answered by the domain replay; the same key on a SECOND offer and another member\'s same key are different leads', async () => {
    const w = await world({ locale: 'hi' });
    const second = await offer(w.p, w.partnerId);
    const other = await member(w.p, { locale: 'hi' });
    const f = await form(w);
    const key = randomUUID();
    const body = { details_digest: f.details_digest, agreed: true, locale: 'hi' };
    const first = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: body });
    expect(first.status, first.raw).toBe(201);
    const again = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: body });
    expect([again.status, again.body]).toEqual([201, first.body]);
    expect(await consentRows(w.m)).toHaveLength(1);
    // The result was never recorded (simulated): the domain's replay answers, ⛔ second consent.
    await t.pool.query(`DELETE FROM idempotency_keys WHERE key LIKE $1`, [`member-offers.interest:${w.p}:${w.m}:${w.ts}:${key}`]);
    const lost = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: body });
    expect([lost.status, lost.body]).toEqual([201, first.body]);
    expect(await consentRows(w.m)).toHaveLength(1);
    // The SAME key on a second offer → its own lead and 201.
    const f2 = await form(w, second);
    const onSecond = await call('POST', `${BASE}/${second}/interest`, { tok: w.tok, key, payload: { details_digest: f2.details_digest, agreed: true, locale: 'hi' } });
    expect(onSecond.status, onSecond.raw).toBe(201);
    // Another member, the SAME key, the first offer → their own lead.
    const ot = token(other, w.p);
    const fo = await form({ ts: w.ts, tok: ot });
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: ot, key, payload: { details_digest: fo.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    const mine = (await leadRows(w.m)).map((l) => l.lead_id);
    const theirs = (await leadRows(other)).map((l) => l.lead_id);
    expect(mine).toEqual([deriveLeadId(w.p, w.m, w.ts, key), deriveLeadId(w.p, w.m, second, key)]);
    expect(theirs).toEqual([deriveLeadId(w.p, other, w.ts, key)]);
    expect(new Set([...mine, ...theirs]).size).toBe(3);
  });

  it('AC4: a second interest with a NEW key → 409 interest_already_shown while places remain (the form too); after taking the LAST place the same key still answers 201 and a new key / the form 404', async () => {
    const w = await world({ locale: 'hi' });
    const f = await form(w);
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    const twice = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    expect([twice.status, code(twice)]).toEqual([409, CODES.interestAlreadyShown]);
    const formAgain = await call('GET', `${BASE}/${w.ts}/interest-form`, { tok: w.tok });
    expect([formAgain.status, code(formAgain)]).toEqual([409, CODES.interestAlreadyShown]);
    // The LAST place.
    const one = await offer(w.p, w.partnerId, { capacity: 1 });
    const fl = await form(w, one);
    const key = randomUUID();
    const took = await call('POST', `${BASE}/${one}/interest`, { tok: w.tok, key, payload: { details_digest: fl.details_digest, agreed: true, locale: 'hi' } });
    expect(took.status, took.raw).toBe(201);
    const retry = await call('POST', `${BASE}/${one}/interest`, { tok: w.tok, key, payload: { details_digest: fl.details_digest, agreed: true, locale: 'hi' } });
    expect([retry.status, retry.body]).toEqual([201, took.body]);
    await t.pool.query(`DELETE FROM idempotency_keys WHERE key LIKE $1`, [`member-offers.interest:${w.p}:${w.m}:${one}:${key}`]);
    const retryLost = await call('POST', `${BASE}/${one}/interest`, { tok: w.tok, key, payload: { details_digest: fl.details_digest, agreed: true, locale: 'hi' } });
    expect([retryLost.status, retryLost.body]).toEqual([201, took.body]); // TR29 — ⛔ 404 for a recorded interest
    expect((await call('POST', `${BASE}/${one}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: fl.details_digest, agreed: true, locale: 'hi' } })).status).toBe(404);
    expect((await call('GET', `${BASE}/${one}/interest-form`, { tok: w.tok })).status).toBe(404);
  });

  it('AC4 / QE9: a NULL stored language needs a choice (missing → 400); a choice when one is stored → 400; the chosen one is sealed and NOT written back', async () => {
    const w = await world({ locale: null });
    const f = await form(w);
    expect(f.language_choice_required).toBe(true);
    expect((f.details as Json)['preferred_language']).toBeNull();
    const missing = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    expect(missing.status).toBe(400);
    const key = randomUUID();
    const ok = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: f.details_digest, agreed: true, locale: 'hi', preferred_language: 'en' } });
    expect(ok.status, ok.raw).toBe(201);
    const leadId = deriveLeadId(w.p, w.m, w.ts, key);
    const ct = ((await t.pool.query('SELECT member_fields_ciphertext AS c FROM marketplace_lead_handoffs WHERE lead_id = $1', [leadId])).rows[0] as { c: string }).c;
    expect((await marketplace.openLeadMemberFieldsV1(t.deps.encryption, { pariwarId: w.p, leadId, ciphertext: ct })).preferred_language).toBe('en');
    expect(((await t.pool.query('SELECT preferred_locale FROM members WHERE member_id = $1', [w.m])).rows[0] as { preferred_locale: string | null }).preferred_locale).toBeNull();
    // A stored language: sending one is refused.
    const w2 = await world({ locale: 'hi' });
    const f2 = await form(w2);
    const extra = await call('POST', `${BASE}/${w2.ts}/interest`, { tok: w2.tok, key: randomUUID(), payload: { details_digest: f2.details_digest, agreed: true, locale: 'hi', preferred_language: 'en' } });
    expect(extra.status).toBe(400);
    expect(await leadRows(w2.m)).toEqual([]);
    // Control (TR22): the same member, the same digest, no language → recorded.
    expect((await call('POST', `${BASE}/${w2.ts}/interest`, { tok: w2.tok, key: randomUUID(), payload: { details_digest: f2.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    expect((await leadRows(w2.m)).map((l) => l.module_id)).toEqual([w2.ts]);
  });

  it('AC4: details changed between form and submit → 409 details_changed, nothing written; a partner_form offer → 409 offer_route_mismatch with ⛔ seal (zero KMS wraps)', async () => {
    const w = await world({ locale: 'hi' });
    const f = await form(w);
    await t.pool.query('UPDATE member_kyc_profiles SET name_ciphertext = $2 WHERE member_id = $1', [w.m, await encryption.encryptKycField('रीना सिंह', w.p, t.deps.encryption)]);
    const changed = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    expect([changed.status, code(changed)]).toEqual([409, CODES.detailsChanged]);
    expect(await leadRows(w.m)).toEqual([]);
    expect(await consentRows(w.m)).toEqual([]);
    const kms = t.deps.encryption.kms as { encryptDek: (...a: unknown[]) => Promise<Uint8Array> };
    const real = kms.encryptDek;
    let wraps = 0;
    kms.encryptDek = async (...a: unknown[]) => {
      wraps += 1;
      return real.apply(kms, a);
    };
    try {
      const pf = await call('POST', `${BASE}/${w.pf}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
      expect([pf.status, code(pf)]).toEqual([409, CODES.offerRouteMismatch]);
      const pfForm = await call('GET', `${BASE}/${w.pf}/interest-form`, { tok: w.tok });
      expect([pfForm.status, code(pfForm)]).toEqual([409, CODES.offerRouteMismatch]);
    } finally {
      kms.encryptDek = real;
    }
    expect(wraps).toBe(0);
    expect(await leadRows(w.m)).toEqual([]);
    // Control (TR22): after BOTH refusals the member can still show interest on the trust_sends offer (a fresh digest for the new name).
    const fresh = await form(w);
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: fresh.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    expect((await leadRows(w.m)).map((l) => l.module_id)).toEqual([w.ts]);
  });

  it('AC4 / QE25 (code review P13): a member with NO name on record gets the ONE 404 on the form and the submit of a trust_sends offer, and the shelf omits it; a partner_form offer still works (control)', async () => {
    const w = await world({ locale: 'hi', name: null });
    const shelf = await call('GET', BASE, { tok: w.tok });
    expect((shelf.body['items'] as Json[]).map((i) => i['module_id'])).toEqual([w.pf]);
    const f = await call('GET', `${BASE}/${w.ts}/interest-form`, { tok: w.tok });
    expect([f.status, code(f)]).toEqual([404, CODES.offerNotFound]);
    const s = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: 'a'.repeat(64), agreed: true, locale: 'hi', preferred_language: 'hi' } });
    expect([s.status, code(s)]).toEqual([404, CODES.offerNotFound]);
    expect(await leadRows(w.m)).toEqual([]);
    expect(await consentRows(w.m)).toEqual([]);
    expect((await call('POST', `${BASE}/${w.pf}/partner-page`, { tok: w.tok })).status).toBe(200); // control (TR22)
  });

  it('AC4 (code review P2, P13): a REFUSED attempt releases its claim — the same key retried after details_changed succeeds; a completed answer is KEPT for a day (the stored expiry is pushed past the 300 s claim — what the 409 depended on) and replays; the same for withdraw', async () => {
    const w = await world({ locale: 'hi' });
    const stale = await form(w);
    await t.pool.query('UPDATE member_kyc_profiles SET name_ciphertext = $2 WHERE member_id = $1', [w.m, await encryption.encryptKycField('रीना सिंह', w.p, t.deps.encryption)]);
    const key = randomUUID();
    const refused = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: stale.details_digest, agreed: true, locale: 'hi' } });
    expect([refused.status, code(refused)]).toEqual([409, CODES.detailsChanged]);
    // The control write (TR22) with the SAME key: had the claim not been released this would be 409 `idempotency_in_progress` for 300 s.
    const fresh = await form(w);
    const ok = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: fresh.details_digest, agreed: true, locale: 'hi' } });
    expect(ok.status, ok.raw).toBe(201);
    // The completed answer is kept for a day, ⛔ the claim's 300 s: past 300 s `claim()` would not reclaim a completed row and `getResult`
    // would not return an expired one — a 409 "in progress" for a request that finished (P2).
    const interestKey = `member-offers.interest:${w.p}:${w.m}:${w.ts}:${key}`;
    const kept = async (k: string) =>
      ((await t.pool.query(`SELECT expires_at > now() + interval '23 hours' AS long FROM idempotency_keys WHERE key = $1`, [k])).rows[0] as { long: boolean }).long;
    expect(await kept(interestKey)).toBe(true);
    const replay = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: fresh.details_digest, agreed: true, locale: 'hi' } });
    expect([replay.status, replay.body]).toEqual([201, ok.body]);
    // DIRECT (patch round 2): move the stored expiry back 301 s — what the 300 s claim alone does to a completed row. `claim()` never
    // reclaims a COMPLETED row and `getResult` ignores an expired one, so without the extension this retry is a 409 "in progress".
    await t.pool.query(`UPDATE idempotency_keys SET expires_at = expires_at - interval '301 seconds' WHERE key = $1`, [interestKey]);
    const afterClaimTtl = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: fresh.details_digest, agreed: true, locale: 'hi' } });
    expect([afterClaimTtl.status, afterClaimTtl.body]).toEqual([201, ok.body]);
    const wKey = randomUUID();
    const wd = await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key: wKey });
    expect([wd.status, wd.body]).toEqual([200, { withdrawn: true }]);
    expect(await kept(`member-offers.withdraw:${w.p}:${w.m}:${w.ts}:${wKey}`)).toBe(true);
    const wdAgain = await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key: wKey });
    expect([wdAgain.status, wdAgain.body]).toEqual([200, { withdrawn: true }]);
  });

  it('AC4 / P6 (code review): the consent words are recorded in the language the SCREEN rendered — the body\'s `locale` — ⛔ the server\'s copy of the member\'s language', async () => {
    // (a) the server has NO language for the member (the PUT never landed) while the phone showed English: the record says English.
    const a = await world({ locale: null });
    const fa = await form(a);
    expect(fa.language_choice_required).toBe(true);
    const ra = await call('POST', `${BASE}/${a.ts}/interest`, { tok: a.tok, key: randomUUID(), payload: { details_digest: fa.details_digest, agreed: true, locale: 'en', preferred_language: 'hi' } });
    expect(ra.status, ra.raw).toBe(201);
    const partnerEn = ((await t.pool.query('SELECT display_name_en FROM marketplace_partners WHERE partner_id = $1', [a.partnerId])).rows[0] as { display_name_en: string }).display_name_en;
    const [ca] = await consentRows(a.m);
    expect(ca!.consent_payload).toMatchObject({ locale: 'en', checkboxTextShown: renderInterestConsentText('en', partnerEn) });
    // (b) the server's stored language is English but the screen was Hindi: the record says Hindi, with the Hindi partner name.
    const b = await world({ locale: 'en' });
    const fb = await form(b);
    expect((await call('POST', `${BASE}/${b.ts}/interest`, { tok: b.tok, key: randomUUID(), payload: { details_digest: fb.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    const partnerHi = ((await t.pool.query('SELECT display_name_hi FROM marketplace_partners WHERE partner_id = $1', [b.partnerId])).rows[0] as { display_name_hi: string }).display_name_hi;
    const [cb] = await consentRows(b.m);
    expect(cb!.consent_payload).toMatchObject({ locale: 'hi', checkboxTextShown: renderInterestConsentText('hi', partnerHi) });
    // (c) a body without `locale` is refused — ⛔ a server-side guess.
    const c = await world({ locale: 'hi' });
    const fc = await form(c);
    expect((await call('POST', `${BASE}/${c.ts}/interest`, { tok: c.tok, key: randomUUID(), payload: { details_digest: fc.details_digest, agreed: true } })).status).toBe(400);
    expect(await leadRows(c.m)).toEqual([]);
    // Control (TR22): the same member, the same digest, WITH the locale → recorded.
    expect((await call('POST', `${BASE}/${c.ts}/interest`, { tok: c.tok, key: randomUUID(), payload: { details_digest: fc.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
  });

  it('AC4 / P16 (code review): the digest is BOUND to the member and the offer at BOTH call sites — another offer\'s digest and another member\'s digest (identical details) are 409 details_changed; each one\'s own is recorded', async () => {
    const w = await world({ locale: 'hi' });
    const second = await offer(w.p, w.partnerId);
    const other = await member(w.p, { locale: 'hi' }); // the SAME name and mobile as w.m: only the ids differ
    const ot = token(other, w.p);
    const f = await form(w); // the digest of (w.m, w.ts)
    const key = randomUUID();
    const otherOffer = await call('POST', `${BASE}/${second}/interest`, { tok: w.tok, key, payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    expect([otherOffer.status, code(otherOffer)]).toEqual([409, CODES.detailsChanged]);
    const otherMember = await call('POST', `${BASE}/${w.ts}/interest`, { tok: ot, key, payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    expect([otherMember.status, code(otherMember)]).toEqual([409, CODES.detailsChanged]);
    expect(await leadRows(w.m)).toEqual([]);
    expect(await leadRows(other)).toEqual([]);
    // Control (TR22): each one's OWN digest is recorded, and the three digests are three different values.
    const fSecond = await form(w, second);
    const fOther = await form({ ts: w.ts, tok: ot });
    expect(new Set([f.details_digest, fSecond.details_digest, fOther.details_digest]).size).toBe(3);
    expect((await call('POST', `${BASE}/${second}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: fSecond.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: ot, key: randomUUID(), payload: { details_digest: fOther.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
  });

  it('AC7 / checklist 2 (code review P13): FIVE concurrent withdraws with five keys — every one is 200, the consent is revoked exactly ONCE, no 500 (the OUTCOME under a live race — a mutant that removes the ConsentStateError catch SURVIVES this leg, the race rarely reaches the arm; `withdraw-concurrent-revoke.test.ts` is what pins it)', async () => {
    const w = await world({ locale: 'hi' });
    const f = await form(w);
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    const answers = await Promise.all([1, 2, 3, 4, 5].map(() => call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key: randomUUID() })));
    expect(answers.map((r) => [r.status, r.body])).toEqual(Array.from({ length: 5 }, () => [200, { withdrawn: true }]));
    const consents = await consentRows(w.m);
    expect(consents).toHaveLength(1);
    expect(consents[0]!.revoked_at).not.toBeNull();
    expect(consents[0]!.revocation_reason).toBe('member_withdrew_interest');
  });

  it('AC6 (code review P7): a report that names the same (offer, kind) twice bumps it ONCE', async () => {
    const w = await world();
    const ev = { module_id: w.pf, kind: 'card_shown' };
    expect((await call('POST', `${BASE}/counts`, { tok: w.tok, payload: { events: [ev, ev, ev] } })).status).toBe(204);
    const shown = (await t.pool.query(`SELECT sum(count)::int AS n FROM marketplace_partner_form_counts WHERE module_id = $1 AND kind = 'card_shown'`, [w.pf])).rows[0] as { n: number };
    expect(shown.n).toBe(1); // three copies of one event: ONE bump (AC6 — "exactly one per report")
  });

  it('AC4: two concurrent FIRST requests with one key → one 201 and the other 409 in flight or the same stored 201; ONE lead, ONE consent', async () => {
    const w = await world({ locale: 'hi' });
    const f = await form(w);
    const key = randomUUID();
    const body = { details_digest: f.details_digest, agreed: true, locale: 'hi' };
    const [a, b] = await Promise.all([
      call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: body }),
      call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: body }),
    ]);
    const outcomes = [a, b].map((r) => `${r.status}:${code(r) ?? ''}`).sort();
    expect([['201:', '201:'], ['201:', `409:${CODES.idempotencyInProgress}`]]).toContainEqual(outcomes);
    expect(await leadRows(w.m)).toHaveLength(1);
    expect(await consentRows(w.m)).toHaveLength(1);
  });

  it('AC4: a key recorded BEFORE a freeze, replayed after → the ONE 404, ⛔ the stored 201', async () => {
    const w = await world({ locale: 'hi' });
    const f = await form(w);
    const key = randomUUID();
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    await freeze(w.p, w.m);
    const replay = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key, payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    expect([replay.status, code(replay)]).toEqual([404, CODES.offerNotFound]);
  });

  it('AC4 / TR6 / TR13: the seal runs with ⛔ DB client checked out; a death report landing DURING the seal ⇒ 404, ⛔ event / consent / handoff, both intents and both `_rolled_back` lines', async () => {
    const w = await world({ locale: 'hi' });
    const f = await form(w);
    const kms = t.deps.encryption.kms as { encryptDek: (...a: unknown[]) => Promise<Uint8Array> };
    const real = kms.encryptDek;
    const checkedOutDuringSeal: number[] = [];
    kms.encryptDek = async (...a: unknown[]) => {
      const pool = t.deps.pool as unknown as { totalCount: number; idleCount: number };
      checkedOutDuringSeal.push(pool.totalCount - pool.idleCount);
      // The death report lands between the pre-check (step 2) and the write (step 6).
      // (`claim.intake_initiated` naming the member — the death report the account-frozen overlay reads.)
      await freeze(w.p, w.m);
      return real.apply(kms, a);
    };
    let r: Awaited<ReturnType<typeof call>>;
    try {
      r = await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    } finally {
      kms.encryptDek = real;
    }
    expect(checkedOutDuringSeal).toEqual([0]);
    expect([r.status, code(r)]).toEqual([404, CODES.offerNotFound]);
    expect(await leadRows(w.m)).toEqual([]);
    expect(await consentRows(w.m)).toEqual([]);
    expect((await t.pool.query(`SELECT 1 FROM events_log WHERE stream_id = $1 AND event_type = 'module.lead_submitted'`, [w.ts])).rows).toEqual([]);
    expect([...(await auditActions(w.p))].sort()).toEqual(
      ['module.lead_handoff_recorded', 'module.lead_handoff_recorded_rolled_back', 'module.lead_submitted', 'module.lead_submitted_rolled_back'].sort(),
    );
    // Control: another member of the Pariwar still shows interest.
    const other = await member(w.p, { locale: 'hi' });
    const ot = token(other, w.p);
    const fo = await form({ ts: w.ts, tok: ot });
    expect((await call('POST', `${BASE}/${w.ts}/interest`, { tok: ot, key: randomUUID(), payload: { details_digest: fo.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
  });

  // ── AC5 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC5: the partner\'s page — the stored URL byte for byte, ONE visit and ONE went_to_partner; out of audience → 404 with ⛔ visit or count; a trust_sends offer → 409', async () => {
    const w = await world();
    const r = await call('POST', `${BASE}/${w.pf}/partner-page`, { tok: w.tok });
    expect(r.status, r.raw).toBe(200);
    expect(r.body).toEqual({ url: PARTNER_PAGE });
    expect((await t.pool.query('SELECT member_id FROM marketplace_partner_form_visits WHERE module_id = $1', [w.pf])).rows).toEqual([{ member_id: w.m }]);
    expect(((await t.pool.query(`SELECT sum(count)::int AS n FROM marketplace_partner_form_counts WHERE module_id = $1 AND kind = 'went_to_partner'`, [w.pf])).rows[0] as { n: number }).n).toBe(1);
    const away = await offer(w.p, w.partnerId, { route: 'partner_form', scope: { version: 1, scope: 'district', values: ['Gaya'] } });
    const no = await call('POST', `${BASE}/${away}/partner-page`, { tok: w.tok });
    expect([no.status, code(no)]).toEqual([404, CODES.offerNotFound]);
    expect((await t.pool.query('SELECT 1 FROM marketplace_partner_form_visits WHERE module_id = $1', [away])).rows).toEqual([]);
    expect((await t.pool.query('SELECT 1 FROM marketplace_partner_form_counts WHERE module_id = $1', [away])).rows).toEqual([]);
    const ts = await call('POST', `${BASE}/${w.ts}/partner-page`, { tok: w.tok });
    expect([ts.status, code(ts)]).toEqual([409, CODES.offerRouteMismatch]);
  });

  // ── AC6 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC6: each kind counts exactly one per report; a non-UUID, unknown, trust_sends, ended or out-of-audience id is skipped and the rest still counts; ⛔ member id stored', async () => {
    const w = await world();
    const ended = await offer(w.p, w.partnerId, { route: 'partner_form', state: 'archived' });
    const away = await offer(w.p, w.partnerId, { route: 'partner_form', scope: { version: 1, scope: 'district', values: ['Gaya'] } });
    const r = await call('POST', `${BASE}/counts`, {
      tok: w.tok,
      payload: {
        events: [
          { module_id: w.pf, kind: 'came_back' },
          { module_id: 'not-a-uuid', kind: 'card_shown' },
          { module_id: randomUUID(), kind: 'card_shown' },
          { module_id: w.ts, kind: 'card_shown' },
          { module_id: ended, kind: 'card_shown' },
          { module_id: away, kind: 'card_shown' },
          { module_id: w.pf, kind: 'card_shown' },
          { module_id: w.pf, kind: 'card_opened' },
        ],
      },
    });
    expect(r.status, r.raw).toBe(204);
    const rows = (await t.pool.query<{ module_id: string; kind: string; n: number }>(
      'SELECT module_id, kind, count::int AS n FROM marketplace_partner_form_counts WHERE pariwar_id = $1 ORDER BY kind',
      [w.p],
    )).rows;
    expect(rows).toEqual([
      { module_id: w.pf, kind: 'came_back', n: 1 },
      { module_id: w.pf, kind: 'card_opened', n: 1 },
      { module_id: w.pf, kind: 'card_shown', n: 1 },
    ]);
    const cols = (await t.pool.query(`SELECT column_name FROM information_schema.columns WHERE table_name = 'marketplace_partner_form_counts'`)).rows.map((x) => (x as { column_name: string }).column_name);
    expect(cols).not.toContain('member_id');
  });

  it('AC6 / R2W2: two concurrent batches touching the same two offers in OPPOSITE order both complete (⛔ deadlock) and count everything', async () => {
    const w = await world();
    const pf2 = await offer(w.p, w.partnerId, { route: 'partner_form' });
    const a = { events: [{ module_id: w.pf, kind: 'card_shown' }, { module_id: pf2, kind: 'card_shown' }, { module_id: w.pf, kind: 'card_opened' }, { module_id: pf2, kind: 'card_opened' }] };
    const b = { events: [{ module_id: pf2, kind: 'card_opened' }, { module_id: w.pf, kind: 'card_opened' }, { module_id: pf2, kind: 'card_shown' }, { module_id: w.pf, kind: 'card_shown' }] };
    const results = await Promise.all(Array.from({ length: 4 }, (_, i) => call('POST', `${BASE}/counts`, { tok: w.tok, payload: i % 2 === 0 ? a : b })));
    expect(results.map((x) => x.status)).toEqual([204, 204, 204, 204]);
    const total = ((await t.pool.query(`SELECT sum(count)::int AS n FROM marketplace_partner_form_counts WHERE pariwar_id = $1`, [w.p])).rows[0] as { n: number }).n;
    expect(total).toBe(16);
  });

  // ── AC7 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC7: interests list (dates only); withdraw revokes THIS offer\'s consent only, repeats → 200, no interest → 404; the same withdraw key on a second offer acts on that offer; the card and the list then show withdrawn_at', async () => {
    const w = await world({ locale: 'hi' });
    const second = await offer(w.p, w.partnerId);
    for (const m of [w.ts, second]) {
      const f = await form(w, m);
      expect((await call('POST', `${BASE}/${m}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } })).status).toBe(201);
    }
    const list = await call('GET', `${BASE}/interests`, { tok: w.tok });
    expect(list.status).toBe(200);
    expect((list.body['items'] as Json[]).map((i) => i['module_id']).sort()).toEqual([w.ts, second].sort());
    expect(list.raw).not.toMatch(/lead_id|delivered|pending|status/);
    const key = randomUUID();
    const wd = await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key });
    expect([wd.status, wd.body]).toEqual([200, { withdrawn: true }]);
    const consents = await consentRows(w.m);
    const leads = await leadRows(w.m);
    const byLead = new Map(consents.map((c) => [c.consent_artifact_ref, c]));
    const onTs = leads.find((l) => l.module_id === w.ts)!;
    const onSecond = leads.find((l) => l.module_id === second)!;
    expect(byLead.get(onTs.lead_id)).toMatchObject({ revocation_reason: 'member_withdrew_interest' });
    expect(byLead.get(onTs.lead_id)!.revoked_at).not.toBeNull();
    expect(byLead.get(onSecond.lead_id)!.revoked_at).toBeNull();
    expect((await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key: randomUUID() })).status).toBe(200);
    // The SAME key on the second offer acts on THAT offer (the module is in the store key).
    expect((await call('POST', `${BASE}/interests/${second}/withdraw`, { tok: w.tok, key })).status).toBe(200);
    expect((await consentRows(w.m)).every((c) => c.revoked_at !== null)).toBe(true);
    const none = await call('POST', `${BASE}/interests/${w.pf}/withdraw`, { tok: w.tok, key: randomUUID() });
    expect([none.status, code(none)]).toEqual([404, CODES.offerNotFound]);
    expect((await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok })).status).toBe(400); // ⛔ Idempotency-Key
    const today = ((await t.pool.query(`SELECT to_char(now() AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS d`)).rows[0] as { d: string }).d;
    const after = (await call('GET', `${BASE}/interests`, { tok: w.tok })).body['items'] as Json[];
    expect(after.every((i) => i['withdrawn_at'] === today)).toBe(true);
    const card = ((await call('GET', BASE, { tok: w.tok })).body['items'] as Json[]).find((i) => i['module_id'] === w.ts)!;
    expect(card['interest']).toEqual({ shown_at: today, withdrawn_at: today });
    expect(await auditActions(w.p)).toContain('module.lead_interest_withdrawn');
  });

  // ── AC8 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

  it('AC8: the capture works (a route WITHOUT `logLevel: warn` logs its URL at info); ⛔ line from any offers route carries the module or member id; a forced 500 (an error CARRYING both ids) logs neither', async () => {
    const w = await world({ locale: 'hi' });
    // Positive control — another member route logs its request line at info.
    logLines.length = 0;
    await call('GET', '/api/v1/member/known-people/prompts', { tok: w.tok });
    expect(logLines.some((l) => l.includes('/api/v1/member/known-people/prompts'))).toBe(true);
    logLines.length = 0;
    const f = await form(w);
    await call('GET', BASE, { tok: w.tok });
    await call('POST', `${BASE}/${w.ts}/interest`, { tok: w.tok, key: randomUUID(), payload: { details_digest: f.details_digest, agreed: true, locale: 'hi' } });
    await call('POST', `${BASE}/${w.pf}/partner-page`, { tok: w.tok });
    await call('POST', `${BASE}/counts`, { tok: w.tok, payload: { events: [{ module_id: w.pf, kind: 'card_shown' }] } });
    await call('GET', `${BASE}/interests`, { tok: w.tok });
    await call('POST', `${BASE}/interests/${w.ts}/withdraw`, { tok: w.tok, key: randomUUID() });
    await call('GET', `${BASE}/${randomUUID()}/interest-form`, { tok: w.tok });
    for (const id of [w.ts, w.pf, w.m]) expect(logLines.filter((l) => l.includes(id))).toEqual([]);
    // A forced 500: the key service throws an error whose message carries BOTH ids.
    const other = await member(w.p, { locale: 'hi' });
    const kms = t.deps.encryption.kms as { decryptDek: (...a: unknown[]) => Promise<Uint8Array> };
    const real = kms.decryptDek;
    kms.decryptDek = async () => {
      throw new Error(`kms down for member ${other} on module ${w.ts}`);
    };
    logLines.length = 0;
    let boom: Awaited<ReturnType<typeof call>>;
    try {
      boom = await call('GET', `${BASE}/${w.ts}/interest-form`, { tok: token(other, w.p) });
    } finally {
      kms.decryptDek = real;
    }
    expect([boom.status, code(boom)]).toEqual([500, 'module.offers_internal']);
    expect(boom.raw).not.toContain(other);
    expect(logLines.some((l) => l.includes('[modules-shelf] unexpected error'))).toBe(true); // the line IS written…
    for (const id of [w.ts, other]) expect(logLines.filter((l) => l.includes(id))).toEqual([]); // …with ⛔ id in it
  });
});
