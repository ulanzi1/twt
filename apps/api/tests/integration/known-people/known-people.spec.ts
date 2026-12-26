// Story 6.36b — PEOPLE WHO KNOW ME, the member routes (Task 3; AC3–AC8, AC10, AC4's behaviour leg). Live DB, own-committing:
// every request runs on its own scoped connection, so the seeds COMMIT — each test mints a FRESH Pariwar.
//   · AC10: ONE 403 `known_people.not_available` on all seven people-who-know-me routes for a non-`active` caller; ⛔ a
//     token ⇒ 401. ⭐ The EIGHTH route (Story 6.36c's `GET /prompts`, RV2) is the ONE exception — 200 to any member session,
//     every people flag false for a non-caller (asserted beside the seven) — ⭐ code review round 2: WITH the Pariwar's
//     campaign LIVE and the caller's transfer / replace states BUILT (an active control shows all three), so the false
//     flags are the GATE's doing, ⛔ an empty fixture's;
//   · AC3: positions only; the caller, another Pariwar's member, ⛔ matched; the 4th request in a day ⇒ 429; a list
//     over 1,000 ⇒ 400 `request.validation` carrying ⛔ submitted value; one KMS audit line per request;
//   · AC5: 201 a new link / 200 the live one / the replay; ONE 404 `not_a_member`; 422 oneself; 400 ⛔ Idempotency-Key;
//     429 the 11th ask; 409 the re-ask rule and the cap;
//   · AC6 / AC8: the request shows the namer's registered name; accept / decline; 409 a closed request; withdraw;
//   · AC7: the namer's list — the name ONLY once accepted; remove ⇒ it leaves the named member's list;
//   · AC4: a run of planted numbers in a match and an ask — ⛔ their digits in the request / error logs, the console,
//     the audit lines, the KMS line, any row, any error body.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { KNOWN_PEOPLE_ERROR_CODES as CODES } from '@twt/contracts';
import { encryption, kyc as kycDomain, member, notifications, withPariwarScope, ids } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { kmsEventToAuditInput } from '../../../src/audit/audit-log-sink.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const BASE = '/api/v1/member/known-people';
type Json = Record<string, unknown>;

describe.skipIf(!hasDatabase)('Story 6.36b — people who know me (member routes)', { timeout: 30000 }, () => {
  let t: TestApp;
  const logLines: string[] = [];
  const kmsLines: unknown[] = [];

  beforeAll(async () => {
    const logStream = new Writable({
      write(chunk: Buffer, _enc, done) {
        logLines.push(chunk.toString('utf-8'));
        done();
      },
    });
    t = await createTestApp({ logStream });
    // Capture the batch path's KMS audit line as the sink would WRITE it (the mapping included).
    (t.deps.encryption.kms as { auditHook?: unknown }).auditHook = (op: 'computeHmac', ref: { resourceName: string }, ctx: never) => {
      kmsLines.push(kmsEventToAuditInput(op, ref, ctx));
    };
  });

  afterAll(async () => {
    await teardown(t);
  });

  /** A member of `pariwarId` in `state`, with a real identity row (blind index of `mobile`) and a KYC name, committed. */
  async function seed(pariwarId: string, opts: { state?: string; mobile: string; name: string }): Promise<string> {
    const enc = t.deps.encryption;
    const id = randomUUID();
    const canonical = encryption.normalizeMobile(opts.mobile)!;
    await t.pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, 1)`, [id, pariwarId, opts.state ?? 'active']);
    await t.pool.query(`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)`, [
      id,
      pariwarId,
      await encryption.encryptMobile(canonical, enc),
      await encryption.mobileBlindIndex(canonical, enc),
    ]);
    await t.pool.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source)
       VALUES ($1, $2, $3, $4, 'aadhaar_kyc', 'digilocker')`,
      [id, pariwarId, await encryption.encryptKycField(opts.name, pariwarId, enc), await encryption.encryptKycField('1980-01-01', pariwarId, enc)],
    );
    return id;
  }

  const token = (memberId: string, pariwarId: string) => signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, ACCESS_TTL_MS);

  async function call(
    method: 'GET' | 'POST',
    url: string,
    opts: { tok?: string; payload?: Json; key?: string | null } = {},
  ): Promise<{ status: number; body: Json; raw: string }> {
    const res = await t.app.inject({
      method,
      url,
      payload: opts.payload,
      headers: {
        origin: 'http://localhost:3001',
        ...(opts.tok ? { authorization: `Bearer ${opts.tok}` } : {}),
        ...(opts.key === null ? {} : { 'idempotency-key': opts.key ?? randomUUID() }),
      },
    });
    let body: Json = {};
    try {
      body = res.json();
    } catch {
      body = {};
    }
    return { status: res.statusCode, body, raw: res.body };
  }

  const code = (r: { body: Json }) => (r.body['error'] as { code?: string } | undefined)?.code;

  /**
   * ⭐ Code review round 2 — the THREE gated card states BUILT for `memberId` (committed), so a non-caller's
   * `campaign: null` / `transferReview: false` / `replaceNeeded: false` proves the gate (`knownPeopleCallerSql`), ⛔ an
   * empty fixture: the Pariwar's LIVE campaign (once per Pariwar), a W1 → W2 transfer recorded 5 days ago, and an
   * ACCEPTED link (asked 2 days ago — before the campaign began, so the campaign card still shows) to a withdrawn member.
   */
  const cardPariwars = new Map<string, { w1: string; w2: string }>();
  async function seedCardStates(pariwarId: string, memberId: string): Promise<void> {
    let wps = cardPariwars.get(pariwarId);
    if (!wps) {
      const batchId = randomUUID();
      await t.pool.query(
        `INSERT INTO workplace_import_batches (batch_id, pariwar_id, source_name, source_url, retrieved_on, licence, attribution, state_code)
         VALUES ($1, $2, 'fixture', 'https://example.test', '2026-10-14', 'ODC-BY-1.0', 'fixture', '10')`,
        [batchId, pariwarId],
      );
      await t.pool.query(`INSERT INTO workplace_districts (pariwar_id, district, source_batch_id) VALUES ($1, 'Patna', $2)`, [pariwarId, batchId]);
      wps = { w1: randomUUID(), w2: randomUUID() };
      for (const [i, id] of [wps.w1, wps.w2].entries()) {
        await t.pool.query(
          `INSERT INTO workplaces (workplace_id, pariwar_id, kind, name, district, udise_school_code, block_code, source, import_batch_id)
           VALUES ($1, $2, 'school', $3, 'Patna', $4, '102899', 'import', $5)`,
          [id, pariwarId, `GMS CARD ${i + 1}`, String(10289900201 + i), batchId],
        );
      }
      await t.pool.query(
        `INSERT INTO known_people_campaigns (pariwar_id, started_by_actor_id, starts_on, ends_on)
         VALUES ($1, gen_random_uuid(), (clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date, (clock_timestamp() AT TIME ZONE 'Asia/Kolkata')::date + 6)`,
        [pariwarId],
      );
      cardPariwars.set(pariwarId, wps);
    }
    for (const [workplaceId, agoDays] of [
      [wps.w1, 400],
      [wps.w2, 5],
    ] as const) {
      await t.pool.query(
        `INSERT INTO member_postings (pariwar_id, member_id, district, workplace_id, created_at) VALUES ($1, $2, 'Patna', $3, now() - make_interval(days => $4::int))`,
        [pariwarId, memberId, workplaceId, agoDays],
      );
    }
    const gone = randomUUID();
    await t.pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'withdrawn', 1)`, [gone, pariwarId]);
    await t.pool.query(
      `INSERT INTO member_known_people (pariwar_id, namer_member_id, named_member_id, found_by, state, asked_at, responded_at)
       VALUES ($1, $2, $3, 'typed', 'accepted', now() - interval '2 days', now() - interval '2 days' + interval '1 minute')`,
      [pariwarId, memberId, gone],
    );
  }
  /** What an ELIGIBLE caller with {@link seedCardStates} sees — the positive control. */
  const ALL_THREE = { canNamePeople: true, transferReview: true, replaceNeeded: true, campaign: { campaignId: expect.any(String) } };

  /** The member-to-member form for `name` in `pariwarId` (the REAL producer — ⛔ a transcribed form). */
  async function shown(pariwarId: string, name: string): Promise<string> {
    const mode = await withPariwarScope(t.pool, pariwarId, (db) => kycDomain.resolvePublicNamePresentationMode(db, ids.pariwarId(pariwarId)));
    return notifications.resolveMemberFacingDeceasedName(mode, name);
  }

  let n = 0;
  /** A fresh valid Indian mobile per call (⛔ shared across Pariwars by accident). */
  const nextMobile = () => `9${String(100000000 + (n += 1) + Math.floor(Math.random() * 1e6) * 100).slice(-9)}`;

  it('AC10 — ONE 403 known_people.not_available on EVERY route for a non-active caller; ⛔ a token ⇒ 401', async () => {
    const p = randomUUID();
    // ⭐ Code review round 2 — the positive control: an ACTIVE caller with the same built states sees all three cards.
    const control = await seed(p, { mobile: nextMobile(), name: 'Control Member' });
    await seedCardStates(p, control);
    expect((await call('GET', `${BASE}/prompts`, { tok: token(control, p) })).body).toMatchObject(ALL_THREE);
    for (const state of ['pending-fee', 'lock-in', 'active-in-grace', 'withdrawn']) {
      const me = await seed(p, { state, mobile: nextMobile(), name: 'Asha Devi' });
      await seedCardStates(p, me);
      const tok = token(me, p);
      const link = randomUUID();
      const results = [
        await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: ['+919876500001'] } }),
        await call('POST', BASE, { tok, payload: { mobile: '9876500001', foundBy: 'typed' } }),
        await call('GET', BASE, { tok }),
        await call('POST', `${BASE}/${link}/remove`, { tok }),
        await call('GET', `${BASE}/requests`, { tok }),
        await call('POST', `${BASE}/requests/${link}/answer`, { tok, payload: { answer: 'accept' } }),
        await call('POST', `${BASE}/requests/${link}/withdraw`, { tok }),
      ];
      for (const r of results) {
        expect(r.status, state).toBe(403);
        expect(code(r), state).toBe(CODES.notAvailable);
      }
      // ⭐ Story 6.36c RV2 — the eighth route answers 200, every people flag false.
      const prompts = await call('GET', `${BASE}/prompts`, { tok });
      expect(prompts.status, state).toBe(200);
      expect(prompts.body, state).toMatchObject({ canNamePeople: false, transferReview: false, replaceNeeded: false, campaign: null });
      // Story 13.7a (Q1 A) — a person who has ⛔ finished joining may ⛔ invite; the others are as anyone.
      expect(prompts.body['canInvite'], state).toBe(state !== 'pending-fee');
    }
    expect((await call('GET', `${BASE}/prompts`)).status).toBe(401);
    expect((await call('GET', BASE)).status).toBe(401);
    expect((await call('POST', `${BASE}/contact-matches`, { payload: { numbers: ['1'] } })).status).toBe(401);
  });

  it('AC3 — matching: positions only; ⛔ the caller, ⛔ another Pariwar; 4th request ⇒ 429; ONE KMS audit line per request', async () => {
    const p = randomUUID();
    const other = randomUUID();
    const myMobile = nextMobile();
    const friend = nextMobile();
    const foreign = nextMobile();
    const me = await seed(p, { mobile: myMobile, name: 'Asha Devi' });
    await seed(p, { mobile: friend, name: 'Meena Kumari' });
    await seed(other, { mobile: foreign, name: 'Ravi Kumar' });
    const tok = token(me, p);
    kmsLines.length = 0;
    t.auditSink.events.length = 0;
    const r = await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [`+91${myMobile}`, `0${friend}`, foreign, 'abc', `+91 ${friend}`] } });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ matched: [1, 4] });
    expect(kmsLines).toHaveLength(1);
    expect((kmsLines[0] as { resourceLocator: string }).resourceLocator).toMatch(/\/member_mobile\/contact_match:n=3$/);
    expect((kmsLines[0] as { pariwarId: string }).pariwarId).toBe(p);
    const audit = t.auditSink.ofType('member_known_people.contacts_matched');
    expect(audit).toHaveLength(1);
    expect(audit[0]!.context).toEqual({ submitted: 5, checked: 3, matched: 2 });
    expect(audit[0]!.resourceLocator).toBe(`member:${me}`);
    for (let i = 0; i < 2; i += 1) expect((await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [friend] } })).status).toBe(200);
    const fourth = await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [friend] } });
    expect(fourth.status).toBe(429);
    expect(code(fourth)).toBe(CODES.dailyLimit);
  });

  it('AC3 — a list over 1,000 (or an entry over 32 characters) ⇒ 400 request.validation carrying ⛔ submitted value', async () => {
    const p = randomUUID();
    const me = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const tok = token(me, p);
    const planted = '7012398765';
    for (const numbers of [Array.from({ length: 1001 }, () => `+91${planted}`), [`+91${planted}`.repeat(3)]]) {
      const r = await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers } });
      expect(r.status).toBe(400);
      expect(code(r)).toBe('request.validation');
      expect(r.raw).not.toContain(planted);
    }
  });

  it('AC5 — ask: 201 new · 200 the live one · the replay · ONE 404 · 422 self · 400 ⛔ key · 409 cooldown and cap · 429 the 11th', async () => {
    const p = randomUUID();
    const other = randomUUID();
    const myMobile = nextMobile();
    const me = await seed(p, { mobile: myMobile, name: 'Asha Devi' });
    const tok = token(me, p);
    const b = nextMobile();
    await seed(p, { mobile: b, name: 'Meena Kumari' });
    const key = randomUUID();
    const first = await call('POST', BASE, { tok, key, payload: { mobile: b, foundBy: 'contacts' } });
    expect(first.status).toBe(201);
    const link = first.body['link'] as { linkId: string; label: string; name: string | null };
    expect(link).toMatchObject({ label: 'asked', name: null });
    // the replay (SAME key) returns the original 201; a new key for the same live person ⇒ 200, the same link
    const replay = await call('POST', BASE, { tok, key, payload: { mobile: b, foundBy: 'contacts' } });
    expect(replay.status).toBe(201);
    expect(replay.body).toEqual(first.body);
    const again = await call('POST', BASE, { tok, payload: { mobile: `+91${b}`, foundBy: 'typed' } });
    expect(again.status).toBe(200);
    expect((again.body['link'] as { linkId: string }).linkId).toBe(link.linkId);
    expect((await t.pool.query(`SELECT count(*)::int AS n FROM member_known_people WHERE namer_member_id = $1`, [me])).rows[0].n).toBe(1);
    // ONE 404 for: unknown, pending, withdrawn, erased, reported dead, another Pariwar's, a non-number
    const pending = nextMobile();
    await seed(p, { state: 'pending-kyc', mobile: pending, name: 'X Y' });
    const withdrawn = nextMobile();
    await seed(p, { state: 'withdrawn', mobile: withdrawn, name: 'X Y' });
    const erased = nextMobile();
    await seed(p, { state: 'anonymized', mobile: erased, name: 'X Y' });
    const dead = nextMobile();
    const deadId = await seed(p, { mobile: dead, name: 'X Y' });
    await t.pool.query(
      `BEGIN; SET LOCAL app.claim_state_writer = 'on';
       INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
       VALUES ('${randomUUID()}', '${p}', '${deadId}', ARRAY['member_app']::claim_intake_channel[], 'intake_pending', 1); COMMIT;`,
    );
    const foreign = nextMobile();
    await seed(other, { mobile: foreign, name: 'X Y' });
    for (const mobile of [nextMobile(), pending, withdrawn, erased, dead, foreign, '12345']) {
      const r = await call('POST', BASE, { tok, payload: { mobile, foundBy: 'typed' } });
      expect(r.status, mobile).toBe(404);
      expect(code(r)).toBe(CODES.notAMember);
    }
    const self = await call('POST', BASE, { tok, payload: { mobile: myMobile, foundBy: 'typed' } });
    expect(self.status).toBe(422);
    expect(code(self)).toBe(CODES.self);
    const noKey = await call('POST', BASE, { tok, key: null, payload: { mobile: b, foundBy: 'typed' } });
    expect(noKey.status).toBe(400);
    expect(code(noKey)).toBe(CODES.idempotencyKeyRequired);
    // (each ask above was charged against the 10-a-day counter — start the rest of the test from zero)
    await t.pool.query(`DELETE FROM member_daily_counters WHERE member_id = $1 AND counter = 'known_people_ask'`, [me]);
    // the re-ask rule — a declined link within 60 days
    const c = nextMobile();
    const cId = await seed(p, { mobile: c, name: 'Rekha Singh' });
    await t.pool.query(
      `INSERT INTO member_known_people (pariwar_id, namer_member_id, named_member_id, found_by, state, asked_at, responded_at, ended_at)
       VALUES ($1, $2, $3, 'typed', 'declined', now() - interval '3 days', now() - interval '2 days', now() - interval '2 days')`,
      [p, me, cId],
    );
    const cooldown = await call('POST', BASE, { tok, payload: { mobile: c, foundBy: 'typed' } });
    expect(cooldown.status).toBe(409);
    expect(code(cooldown)).toBe(CODES.cannotAskNow);
    // the cap — two more live links fill it
    for (const m of [nextMobile(), nextMobile()]) {
      await seed(p, { mobile: m, name: 'Sunita Rao' });
      expect((await call('POST', BASE, { tok, payload: { mobile: m, foundBy: 'picker' } })).status).toBe(201);
    }
    const fourth = nextMobile();
    await seed(p, { mobile: fourth, name: 'Kavita Jha' });
    const capped = await call('POST', BASE, { tok, payload: { mobile: fourth, foundBy: 'picker' } });
    expect(capped.status).toBe(409);
    expect(code(capped)).toBe(CODES.limitReached);
    // the counter: 1 (cooldown) + 2 + 1 (capped) = 4 charged; then the 11th ask in the IST day ⇒ 429
    const asks = async () => (await t.pool.query(`SELECT count FROM member_daily_counters WHERE member_id = $1 AND counter = 'known_people_ask'`, [me])).rows[0]?.count;
    expect(await asks()).toBe(4);
    await t.pool.query(`UPDATE member_daily_counters SET count = 10 WHERE member_id = $1 AND counter = 'known_people_ask'`, [me]);
    const eleventh = await call('POST', BASE, { tok, payload: { mobile: fourth, foundBy: 'picker' } });
    expect(eleventh.status).toBe(429);
    expect(code(eleventh)).toBe(CODES.dailyLimit);
    expect(await asks()).toBe(10);
  });

  it('AC6 / AC7 / AC8 — the request carries the namer\'s name; accept; the namer sees the name; withdraw; remove leaves the list', async () => {
    const p = randomUUID();
    const namerMobile = nextMobile();
    const namer = await seed(p, { mobile: namerMobile, name: 'Asha Devi' });
    const namedMobile = nextMobile();
    const named = await seed(p, { mobile: namedMobile, name: 'Meena Kumari' });
    const nt = token(namer, p);
    const dt = token(named, p);
    const asked = await call('POST', BASE, { tok: nt, payload: { mobile: namedMobile, foundBy: 'contacts' } });
    const linkId = (asked.body['link'] as { linkId: string }).linkId;
    // the namer's list: `asked`, ⛔ a name
    const before = await call('GET', BASE, { tok: nt });
    expect(before.body).toEqual({ items: [expect.objectContaining({ linkId, label: 'asked', name: null })], freeSlots: 2 });
    // the named member's request: the namer's registered name, in the member-to-member form
    const reqs = await call('GET', `${BASE}/requests`, { tok: dt });
    expect(reqs.body).toEqual({ items: [expect.objectContaining({ linkId, state: 'asked', name: await shown(p, 'Asha Devi') })], nextCursor: null, hasMore: false });
    const accepted = await call('POST', `${BASE}/requests/${linkId}/answer`, { tok: dt, payload: { answer: 'accept' } });
    expect(accepted.status).toBe(200);
    expect(accepted.body).toEqual({ linkId, state: 'accepted' });
    expect(t.auditSink.ofType('member_known_people.accepted').at(-1)?.resourceLocator).toBe(`member:${namer}`);
    // answered ⇒ closed
    const again = await call('POST', `${BASE}/requests/${linkId}/answer`, { tok: dt, payload: { answer: 'decline' } });
    expect(again.status).toBe(409);
    expect(code(again)).toBe(CODES.requestClosed);
    // the namer now sees the registered name
    const after = await call('GET', BASE, { tok: nt });
    expect((after.body['items'] as Json[])[0]).toMatchObject({ linkId, label: 'accepted', name: await shown(p, 'Meena Kumari') });
    // the accepted request stays in the named member's list (the withdraw entry)
    expect(((await call('GET', `${BASE}/requests`, { tok: dt })).body['items'] as Json[]).map((i) => i['state'])).toEqual(['accepted']);
    // withdraw ⇒ the namer sees not_accepted, ⛔ a name
    expect((await call('POST', `${BASE}/requests/${linkId}/withdraw`, { tok: dt })).body).toEqual({ linkId, state: 'withdrawn' });
    expect((await call('GET', BASE, { tok: nt })).body).toEqual({ items: [expect.objectContaining({ linkId, label: 'not_accepted', name: null })], freeSlots: 3 });
    // remove: a fresh link to someone else, then removed — it leaves THAT member's list; the named member is ⛔ told
    const third = nextMobile();
    const thirdId = await seed(p, { mobile: third, name: 'Kavita Jha' });
    const l2 = ((await call('POST', BASE, { tok: nt, payload: { mobile: third, foundBy: 'typed' } })).body['link'] as { linkId: string }).linkId;
    expect((await call('POST', `${BASE}/${l2}/remove`, { tok: nt })).body).toEqual({ linkId: l2, state: 'removed' });
    expect((await call('GET', `${BASE}/requests`, { tok: token(thirdId, p) })).body).toEqual({ items: [], nextCursor: null, hasMore: false });
    // ⛔ another member's link
    const notMine = await call('POST', `${BASE}/${linkId}/remove`, { tok: dt });
    expect(notMine.status).toBe(404);
    expect(code(notMine)).toBe(CODES.notFound);
  });

  /** Flip a member's lifecycle state as the projector would (the guard admits only its writer flag) — a fixture. */
  async function setState(memberId: string, state: string): Promise<void> {
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SET LOCAL app.member_state_writer = 'on'`);
      await c.query(`UPDATE members SET state = $2 WHERE member_id = $1`, [memberId, state]);
      await c.query('COMMIT');
    } finally {
      c.release();
    }
  }

  /** File a claim naming `memberId` as the deceased (the claim writer's flag), committed — a fixture. */
  async function fileClaim(pariwarId: string, memberId: string): Promise<void> {
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SET LOCAL app.claim_state_writer = 'on'`);
      await c.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
         VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'intake_pending', 1)`,
        [randomUUID(), pariwarId, memberId],
      );
      await c.query('COMMIT');
    } finally {
      c.release();
    }
  }

  it('review round 2, D1 (`2026-10-15-333` call 1) — an ACTIVE member a claim names gets the ONE 403 on all seven routes (the eighth: 200, people flags false)', async () => {
    const p = randomUUID();
    const me = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const other = nextMobile();
    await seed(p, { mobile: other, name: 'Meena Kumari' });
    const tok = token(me, p);
    // a positive control: before the claim, the same caller is served
    expect((await call('GET', BASE, { tok })).status).toBe(200);
    // ⭐ Code review round 2 — …and, with the campaign LIVE and the transfer / replace states built, sees all three cards.
    await seedCardStates(p, me);
    expect((await call('GET', `${BASE}/prompts`, { tok })).body).toMatchObject(ALL_THREE);
    await fileClaim(p, me);
    const link = randomUUID();
    const results = [
      await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [`+91${other}`] } }),
      await call('POST', BASE, { tok, payload: { mobile: other, foundBy: 'typed' } }),
      await call('GET', BASE, { tok }),
      await call('POST', `${BASE}/${link}/remove`, { tok }),
      await call('GET', `${BASE}/requests`, { tok }),
      await call('POST', `${BASE}/requests/${link}/answer`, { tok, payload: { answer: 'accept' } }),
      await call('POST', `${BASE}/requests/${link}/withdraw`, { tok }),
    ];
    for (const r of results) {
      expect(r.status).toBe(403);
      expect(code(r)).toBe(CODES.notAvailable);
    }
    // ⭐ Story 6.36c RV2 — the eighth route answers 200; the people flags are false for a claim-named caller.
    const prompts = await call('GET', `${BASE}/prompts`, { tok });
    expect(prompts.status).toBe(200);
    expect(prompts.body).toMatchObject({ canNamePeople: false, transferReview: false, replaceNeeded: false, campaign: null });
  });

  it('review round 2, D2 (b) + P4 — a re-ask answers the live link with the list\'s label; the stored replay holds ⛔ name', async () => {
    const p = randomUUID();
    const namer = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const namedMobile = nextMobile();
    const named = await seed(p, { mobile: namedMobile, name: 'Meena Kumari' });
    const tok = token(namer, p);
    const linkId = ((await call('POST', BASE, { tok, payload: { mobile: namedMobile, foundBy: 'typed' } })).body['link'] as { linkId: string }).linkId;
    expect((await call('POST', `${BASE}/requests/${linkId}/answer`, { tok: token(named, p), payload: { answer: 'accept' } })).status).toBe(200);
    const meena = await shown(p, 'Meena Kumari');
    // accepted ⇒ 200, the registered name — and the idempotency row stores ⛔ the name; the SAME key's replay resolves it again
    const key = randomUUID();
    const accepted = await call('POST', BASE, { tok, key, payload: { mobile: namedMobile, foundBy: 'typed' } });
    expect(accepted.status).toBe(200);
    expect(accepted.body['link']).toMatchObject({ linkId, label: 'accepted', name: meena });
    const stored = await t.pool.query<{ result: unknown }>(`SELECT result FROM idempotency_keys WHERE key = $1`, [`known_people.ask:${p}:${namer}:${key}`]);
    expect(stored.rows).toHaveLength(1);
    expect(JSON.stringify(stored.rows[0]!.result)).not.toContain(meena); // the SHOWN form (⛔ a raw-name check that initials pass)
    expect(JSON.stringify(stored.rows[0]!.result)).not.toContain('Meena');
    const replay = await call('POST', BASE, { tok, key, payload: { mobile: namedMobile, foundBy: 'typed' } });
    expect(replay.status).toBe(200);
    expect(replay.body).toEqual(accepted.body);
    // late with a renewal ⇒ STILL "accepted" with the name (⛔ a 404 that told the namer — `-333` call 2)
    await setState(named, 'active-in-grace');
    const grace = await call('POST', BASE, { tok, payload: { mobile: namedMobile, foundBy: 'typed' } });
    expect(grace.status).toBe(200);
    expect(grace.body['link']).toMatchObject({ linkId, label: 'accepted', name: meena });
    // withdrawn from the Trust ⇒ "unavailable", ⛔ name — what the list shows
    await setState(named, 'withdrawn');
    const gone = await call('POST', BASE, { tok, payload: { mobile: namedMobile, foundBy: 'typed' } });
    expect(gone.status).toBe(200);
    expect(gone.body['link']).toMatchObject({ linkId, label: 'unavailable', name: null });
    // … and the EARLIER key's replay re-reads the label: ⛔ a stored "accepted" paired with a name the list now withholds
    const lateReplay = await call('POST', BASE, { tok, key, payload: { mobile: namedMobile, foundBy: 'typed' } });
    expect(lateReplay.status).toBe(200);
    expect(lateReplay.body['link']).toMatchObject({ linkId, label: 'unavailable', name: null });
    const listed = ((await call('GET', BASE, { tok })).body['items'] as { linkId: string; label: string; name: string | null }[]).find((i) => i.linkId === linkId);
    expect(listed).toMatchObject({ label: 'unavailable', name: null });
    expect((await t.pool.query(`SELECT count(*)::int AS n FROM member_known_people WHERE namer_member_id = $1`, [namer])).rows[0].n).toBe(1);
  });

  it('review round 2 (fix review) — EVERY delivery answers the label NOW: a 201 "asked" replayed after the person accepted names them; after a removal ⇒ not_accepted', async () => {
    const p = randomUUID();
    const namer = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const namedMobile = nextMobile();
    const named = await seed(p, { mobile: namedMobile, name: 'Meena Kumari' });
    const tok = token(namer, p);
    const key = randomUUID();
    const first = await call('POST', BASE, { tok, key, payload: { mobile: namedMobile, foundBy: 'typed' } });
    expect(first.status).toBe(201);
    const linkId = (first.body['link'] as { linkId: string }).linkId;
    expect(first.body['link']).toMatchObject({ label: 'asked', name: null });
    expect((await call('POST', `${BASE}/requests/${linkId}/answer`, { tok: token(named, p), payload: { answer: 'accept' } })).status).toBe(200);
    const afterAccept = await call('POST', BASE, { tok, key, payload: { mobile: namedMobile, foundBy: 'typed' } }); // the SAME key
    expect(afterAccept.status).toBe(201); // the original status …
    expect(afterAccept.body['link']).toMatchObject({ linkId, label: 'accepted', name: await shown(p, 'Meena Kumari') }); // … the label NOW
    expect((await call('POST', `${BASE}/${linkId}/remove`, { tok })).status).toBe(200);
    const afterRemove = await call('POST', BASE, { tok, key, payload: { mobile: namedMobile, foundBy: 'typed' } });
    expect(afterRemove.body['link']).toMatchObject({ linkId, label: 'not_accepted', name: null }); // ⛔ a stale "accepted"
  });

  it('review round 2, D2 — a member in renewal GRACE is matched and can be asked; a lapsed-unpaid one is ⛔', async () => {
    const p = randomUUID();
    const me = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const grace = nextMobile();
    const unpaid = nextMobile();
    await seed(p, { state: 'active-in-grace', mobile: grace, name: 'Meena Kumari' });
    await seed(p, { state: 'lapsed-unpaid', mobile: unpaid, name: 'Rekha Singh' });
    const tok = token(me, p);
    expect((await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [grace, unpaid] } })).body).toEqual({ matched: [0] });
    expect((await call('POST', BASE, { tok, payload: { mobile: grace, foundBy: 'contacts' } })).status).toBe(201);
    const r = await call('POST', BASE, { tok, payload: { mobile: unpaid, foundBy: 'contacts' } });
    expect(r.status).toBe(404);
    expect(code(r)).toBe(CODES.notAMember);
  });

  it('review R6 — a completed write\'s replay reaches ONLY a caller who is still active; otherwise the ONE 403', async () => {
    const p = randomUUID();
    const namer = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const named = nextMobile();
    await seed(p, { mobile: named, name: 'Meena Kumari' });
    const tok = token(namer, p);
    const linkId = ((await call('POST', BASE, { tok, payload: { mobile: named, foundBy: 'typed' } })).body['link'] as { linkId: string }).linkId;
    const key = randomUUID();
    expect((await call('POST', `${BASE}/${linkId}/remove`, { tok, key })).status).toBe(200);
    expect((await call('POST', `${BASE}/${linkId}/remove`, { tok, key })).body).toEqual({ linkId, state: 'removed' }); // the replay, while active
    await setState(namer, 'active-in-grace');
    const replay = await call('POST', `${BASE}/${linkId}/remove`, { tok, key });
    expect(replay.status).toBe(403);
    expect(code(replay)).toBe(CODES.notAvailable);
    // ⛔ a key at all: still the ONE 403 (the state is checked before the key)
    const noKey = await call('POST', `${BASE}/${linkId}/remove`, { tok, key: null });
    expect(noKey.status).toBe(403);
    expect(code(noKey)).toBe(CODES.notAvailable);
  });

  /** Story 3.14b — legal moderation events (suspend THEN terminate) on the member's own stream, committed. */
  async function moderate(pariwarId: string, memberId: string, eventTypes: readonly string[]): Promise<void> {
    for (const eventType of eventTypes) {
      await t.pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
         SELECT $1, $2, '{"reason_code":"conduct"}'::jsonb, COALESCE(max(event_version), 0) + 1, NULL, $3 FROM events_log WHERE stream_id = $1`,
        [memberId, eventType, pariwarId],
      );
    }
  }

  it('⭐ Story 3.14b (AC6; DL10 A) — a REMOVED member: ask / answer / a known_people match ⇒ the ONE 403 (a replay too); the lists 200, the exits succeed, the prompts 200 with the people flags false; a nominee_link match still served; a SUSPENDED member unchanged', async () => {
    const p = randomUUID();
    const me = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const target = nextMobile();
    const targetId = await seed(p, { mobile: target, name: 'Meena Kumari' });
    const asker = await seed(p, { mobile: nextMobile(), name: 'Kamla Devi' });
    const keeper = await seed(p, { mobile: nextMobile(), name: 'Sunita Rani' });
    const tok = token(me, p);
    await seedCardStates(p, me);
    // The links: an open ask TO me (from `asker`), an ACCEPTED link naming me (from `keeper` — withdrawable), and my own ask.
    const openToMe = randomUUID();
    const acceptedByMe = randomUUID();
    const answeredBefore = randomUUID();
    const asker2 = await seed(p, { mobile: nextMobile(), name: 'Pushpa Devi' });
    await t.pool.query(
      `INSERT INTO member_known_people (link_id, pariwar_id, namer_member_id, named_member_id, found_by, state, asked_at, responded_at)
       VALUES ($1, $3, $4, $5, 'typed', 'asked', now() - interval '1 day', NULL),
              ($2, $3, $6, $5, 'typed', 'accepted', now() - interval '3 days', now() - interval '2 days'),
              ($7, $3, $8, $5, 'typed', 'asked', now() - interval '1 day', NULL)`,
      [openToMe, acceptedByMe, p, asker, me, keeper, answeredBefore, asker2],
    );
    // Before the removal: served (the positive control), and a completed ask whose key is replayed below.
    expect((await call('GET', `${BASE}/prompts`, { tok })).body).toMatchObject({ ...ALL_THREE, canInvite: true });
    const askKey = randomUUID();
    const asked = await call('POST', BASE, { tok, key: askKey, payload: { mobile: target, foundBy: 'typed' } });
    expect(asked.status).toBe(201);
    const myLink = (asked.body['link'] as { linkId: string }).linkId;
    // …and a completed ANSWER (a decline) whose key is replayed below — the answer route's own envelope gate.
    const answerKey = randomUUID();
    expect((await call('POST', `${BASE}/requests/${answeredBefore}/answer`, { tok, key: answerKey, payload: { answer: 'decline' } })).status).toBe(200);

    await moderate(p, me, ['member.moderation.suspended', 'member.moderation.terminated']);
    expect(await withPariwarScope(t.pool, p, (db) => member.moderation.isMemberRemoved(db, ids.pariwarId(p), ids.memberId(me)))).toBe(true);

    const refused = [
      await call('POST', BASE, { tok, key: askKey, payload: { mobile: target, foundBy: 'typed' } }), // the REPLAY (#76 (a))
      await call('POST', `${BASE}/requests/${answeredBefore}/answer`, { tok, key: answerKey, payload: { answer: 'decline' } }), // a REPLAY
      await call('POST', BASE, { tok, payload: { mobile: target, foundBy: 'typed' } }),
      await call('POST', `${BASE}/requests/${openToMe}/answer`, { tok, payload: { answer: 'accept' } }),
      await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [`+91${target}`] } }),
      await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [`+91${target}`], purpose: 'known_people' } }),
    ];
    for (const r of refused) {
      expect(r.status).toBe(403);
      expect(code(r)).toBe(CODES.notAvailable);
    }
    // DL3 A — the nominee find is still served (the same endpoint, `purpose: 'nominee_link'`).
    const nomineeFind = await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [`+91${target}`], purpose: 'nominee_link' } });
    expect(nomineeFind.status).toBe(200);
    expect(nomineeFind.body).toEqual({ matched: [0] });
    // DL10 A — the two lists answer 200; the requests list hides the still-open ask naming me, keeps the accepted one.
    expect((await call('GET', BASE, { tok })).status).toBe(200);
    const requests = await call('GET', `${BASE}/requests`, { tok });
    expect(requests.status).toBe(200);
    expect((requests.body['items'] as { linkId: string }[]).map((i) => i.linkId)).toEqual([acceptedByMe]);
    // …the two exits succeed.
    expect(await call('POST', `${BASE}/${myLink}/remove`, { tok })).toMatchObject({ status: 200, body: { linkId: myLink, state: 'removed' } });
    expect(await call('POST', `${BASE}/requests/${acceptedByMe}/withdraw`, { tok })).toMatchObject({
      status: 200,
      body: { linkId: acceptedByMe, state: 'withdrawn' },
    });
    // The prompts: 200, the people flags false, campaign null.
    const prompts = await call('GET', `${BASE}/prompts`, { tok });
    expect(prompts.status).toBe(200);
    expect(prompts.body).toMatchObject({ canNamePeople: false, transferReview: false, replaceNeeded: false, campaign: null });
    // Story 13.7a (`-650`) — ⛔ invite either, while the workplace flag stays (BD2).
    expect(prompts.body).toMatchObject({ canInvite: false, hasWorkplace: true });

    // A SUSPENDED member: unchanged — asks and is asked, and may invite.
    const suspended = await seed(p, { mobile: nextMobile(), name: 'Rekha Kumari' });
    await moderate(p, suspended, ['member.moderation.suspended']);
    expect((await call('GET', `${BASE}/prompts`, { tok: token(suspended, p) })).body).toMatchObject({ canInvite: true });
    expect((await call('POST', BASE, { tok: token(suspended, p), payload: { mobile: target, foundBy: 'typed' } })).status).toBe(201);
    // Story 13.7a — the Trust takes the removed member back ⇒ they may invite again.
    await moderate(p, me, ['member.moderation.restored']);
    expect((await call('GET', `${BASE}/prompts`, { tok })).body).toMatchObject({ canInvite: true, hasWorkplace: true });
    void targetId;
  });

  it('review R2 — the namer\'s list: every live link listed and counted, whatever `limit` and the ended history', async () => {
    const p = randomUUID();
    const namer = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const friend = await seed(p, { mobile: nextMobile(), name: 'Meena Kumari' });
    const decliner = await seed(p, { mobile: nextMobile(), name: 'Rekha Singh' });
    await t.pool.query(
      `INSERT INTO member_known_people (pariwar_id, namer_member_id, named_member_id, found_by, state, asked_at, responded_at)
       VALUES ($1, $2, $3, 'contacts', 'accepted', now() - interval '20 days', now() - interval '19 days')`,
      [p, namer, friend],
    );
    await t.pool.query(
      `INSERT INTO member_known_people (pariwar_id, namer_member_id, named_member_id, found_by, state, asked_at, responded_at, ended_at)
       SELECT $1, $2, $3, 'typed', 'declined', now() - make_interval(hours => 100 - i), now() - interval '1 hour', now() - interval '1 hour'
         FROM generate_series(1, 50) AS i`,
      [p, namer, decliner],
    );
    const tok = token(namer, p);
    for (const q of ['', '?limit=1']) {
      const r = await call('GET', `${BASE}${q}`, { tok });
      const items = r.body['items'] as { label: string; name: string | null }[];
      expect(items.filter((i) => i.label === 'accepted'), q).toEqual([expect.objectContaining({ label: 'accepted', name: await shown(p, 'Meena Kumari') })]);
      expect(items.filter((i) => i.label === 'not_accepted'), q).toHaveLength(q === '' ? 50 : 1);
      expect(r.body['freeSlots'], q).toBe(2);
    }
  });

  it('review R3 — the requests naming a member page by cursor: 51 accepted links, all reachable; a forged cursor ⇒ 400', async () => {
    const p = randomUUID();
    const me = await seed(p, { mobile: nextMobile(), name: 'Meena Kumari' });
    const namers = (
      await t.pool.query<{ member_id: string }>(
        `INSERT INTO members (member_id, pariwar_id, state, state_event_version)
         SELECT gen_random_uuid(), $1, 'active', 1 FROM generate_series(1, 51) RETURNING member_id`,
        [p],
      )
    ).rows.map((r) => r.member_id);
    await t.pool.query(
      `INSERT INTO member_known_people (pariwar_id, namer_member_id, named_member_id, found_by, state, asked_at, responded_at)
       SELECT $1, n, $2, 'contacts', 'accepted', now() - make_interval(hours => o::int), now() - make_interval(hours => o::int) + interval '1 minute'
         FROM unnest($3::uuid[]) WITH ORDINALITY AS t(n, o)`,
      [p, me, namers],
    );
    const tok = token(me, p);
    const first = await call('GET', `${BASE}/requests`, { tok });
    expect(first.status).toBe(200);
    expect(first.body['items']).toHaveLength(50);
    expect(first.body['hasMore']).toBe(true);
    const cursor = first.body['nextCursor'] as string;
    expect(typeof cursor).toBe('string');
    const second = await call('GET', `${BASE}/requests?cursor=${encodeURIComponent(cursor)}`, { tok });
    expect(second.status).toBe(200); // the server's own cursor passes its own contract
    expect(second.body).toMatchObject({ hasMore: false, nextCursor: null });
    const ids = [...(first.body['items'] as { linkId: string }[]), ...(second.body['items'] as { linkId: string }[])].map((i) => i.linkId);
    const all = (await t.pool.query<{ link_id: string }>(`SELECT link_id FROM member_known_people WHERE named_member_id = $1 ORDER BY asked_at DESC`, [me])).rows;
    expect(ids).toEqual(all.map((r) => r.link_id)); // every one, newest first, ⛔ a duplicate
    // the oldest — absent from the first page — can be withdrawn
    const oldest = all.at(-1)!.link_id;
    expect((await call('POST', `${BASE}/requests/${oldest}/withdraw`, { tok })).body).toEqual({ linkId: oldest, state: 'withdrawn' });
    // a cursor this server did not issue ⇒ 400 (⛔ a 500 from the cast); a non-active caller still gets the ONE 403
    const forged = Buffer.from(JSON.stringify(['open', '2026-02-30T10:00:00.000000Z', randomUUID()]), 'utf8').toString('base64url');
    const bad = await call('GET', `${BASE}/requests?cursor=${forged}`, { tok });
    expect(bad.status).toBe(400);
    expect(code(bad)).toBe(CODES.cursorInvalid);
    await setState(me, 'withdrawn');
    const denied = await call('GET', `${BASE}/requests?cursor=${forged}`, { tok });
    expect(denied.status).toBe(403);
    expect(code(denied)).toBe(CODES.notAvailable);
  });

  it('AC4 — planted numbers in a match and an ask: ⛔ their digits in any log, console line, audit line, KMS line, row or error body', async () => {
    const p = randomUUID();
    const me = await seed(p, { mobile: nextMobile(), name: 'Asha Devi' });
    const tok = token(me, p);
    const memberNumber = nextMobile();
    await seed(p, { mobile: memberNumber, name: 'Meena Kumari' });
    const planted = ['7012345601', '8123456702', '6234567803', '9345678904'];
    const forms = (d: string) => [d, `+91${d}`, `+91 ${d.slice(0, 5)} ${d.slice(5)}`, `0${d}`];
    const consoleSpy = [vi.spyOn(console, 'log'), vi.spyOn(console, 'error'), vi.spyOn(console, 'warn'), vi.spyOn(console, 'info')];
    logLines.length = 0;
    kmsLines.length = 0;
    t.auditSink.events.length = 0;
    const bodies: string[] = [];
    try {
      bodies.push((await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: [...planted.flatMap(forms), memberNumber] } })).raw);
      for (const d of planted) bodies.push((await call('POST', BASE, { tok, payload: { mobile: `+91 ${d}`, foundBy: 'typed' } })).raw); // 404s
      bodies.push((await call('POST', BASE, { tok, payload: { mobile: memberNumber, foundBy: 'contacts' } })).raw); // 201
      bodies.push((await call('POST', `${BASE}/contact-matches`, { tok, payload: { numbers: Array.from({ length: 1001 }, () => planted[0]!) } })).raw); // 400
      bodies.push((await call('POST', BASE, { tok, payload: { mobile: planted[1]!.repeat(4), foundBy: 'typed' } })).raw); // 400
    } finally {
      for (const s of consoleSpy) s.mockRestore();
    }
    const rows = await t.pool.query(
      `SELECT row_to_json(k)::text AS j FROM member_known_people k WHERE pariwar_id = $1
       UNION ALL SELECT row_to_json(c)::text FROM member_daily_counters c WHERE pariwar_id = $1
       UNION ALL SELECT row_to_json(c)::text FROM pariwar_daily_counters c WHERE pariwar_id = $1`,
      [p],
    );
    expect(rows.rows.length).toBeGreaterThan(0); // positive control — the sources were captured
    expect(logLines.length).toBeGreaterThan(0);
    expect(t.auditSink.events.length).toBeGreaterThan(0);
    expect(kmsLines.length).toBeGreaterThan(0);
    const haystacks: [string, string][] = [
      ['request/error logs', logLines.join('\n')],
      ['console', consoleSpy.flatMap((s) => s.mock.calls.map((c) => JSON.stringify(c))).join('\n')],
      ['audit lines', JSON.stringify(t.auditSink.events)],
      ['KMS lines', JSON.stringify(kmsLines)],
      ['rows', rows.rows.map((r: { j: string }) => r.j).join('\n')],
      ['error bodies', bodies.join('\n')],
    ];
    for (const d of [...planted, memberNumber]) {
      for (const [where, text] of haystacks) {
        expect(text.includes(d), `${d} in ${where}`).toBe(false);
        expect(text.includes(`${d.slice(0, 5)} ${d.slice(5)}`), `${d} (spaced) in ${where}`).toBe(false);
      }
    }
  });
});
