// Story 11b.5c — the family memorial on the MEMBERS' APP drive screen, through the real HTTP stack (Task 5.3; AC1, AC2, AC3,
// AC10's switch-off answers; `2026-10-31-432` R1 A; build decisions MC1–MC10 of `2026-12-19-617`).
// Every memorial goes in through the REAL Send and the REAL review (`trustee_panel`), the helpline removal and the Trust's
// withdraw-approval through their real routes, the take-down through the real domain writers, the erasure through the real scrub.
// The ONE thing seeded around the Send: a v1–v3 copy version (the Send accepts only the current one) — rewritten through the service
// pool AFTER that version's decision (the `kinship.spec.ts` precedent). ⛔ Never "a v3 leg went through the real Send".
// The viewer is a SECOND member of the same Pariwar. Each leg asserts the PUBLIC read in the same test as its control, and every
// refusal leg starts from a 200 with the memorial.
// Live DB only — skips when DATABASE_URL is unset. Fresh Pariwar per world (⛔ never PARIWAR_A).

import { createHash, randomUUID } from 'node:crypto';

import { MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT } from '@twt/contracts';
import { encryption, ids, member as memberDomain, memorial } from '@twt/domain';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import {
  createReviewHarness,
  handover,
  jpegWithGps,
  memberInject,
  memberToken,
  rows,
  seedMemorialWorld,
  send,
  sendFields,
  type MemorialWorld,
  type Part,
  type ReviewHarness,
  type StaffClient,
} from './_fixture.js';

const V3 = '2026-10-25.v3-pending-hi-review';
/** Every hidden memorial answers these exact bytes (MC1 — a member must ⛔ never tell the cases apart). */
const NULL_BODY = '{"familyMemorial":null,"photoVersion":null}';

const BODY = 'माँ हमेशा मुस्कुराती थीं। रमेश ने उन्हें धोखा दिया।\n\nहम उन्हें रोज़ याद करते हैं।';
const LEFT_OUT = 'रमेश ने उन्हें धोखा दिया।';
const ALT = 'माँ बगीचे में';
const LIST = [
  { relation: 'son', name: 'परीक्षा-पुत्र एक' },
  { relation: 'wife', name: 'परीक्षा-पत्नी', inPhoto: true },
  { relation: 'son', name: 'परीक्षा-पुत्र दो' },
  { relation: 'daughters_daughter', name: 'परीक्षा-नातिन' },
];

const kinshipPart = (value: unknown): Part => ({ kind: 'field', name: 'kinship', value: JSON.stringify(value) });
const photoPart = (bytes: Buffer = jpegWithGps()): Part => ({ kind: 'file', name: 'photo', filename: 'm.jpg', contentType: 'image/jpeg', bytes });

/** Every marker of a JPEG, in order (the public photo spec's walk). */
function jpegMarkers(buf: Buffer): number[] {
  expect(buf[0]).toBe(0xff);
  expect(buf[1]).toBe(0xd8);
  const out = [0xd8];
  let i = 2;
  while (i < buf.length) {
    expect(buf[i], `marker prefix at ${i}`).toBe(0xff);
    const m = buf[i + 1]!;
    out.push(m);
    if (m === 0xd9) break;
    const len = buf.readUInt16BE(i + 2);
    i += 2 + len;
    if (m === 0xda) {
      while (i < buf.length - 1 && !(buf[i] === 0xff && buf[i + 1] !== 0x00 && !(buf[i + 1]! >= 0xd0 && buf[i + 1]! <= 0xd7))) i += 1;
    }
  }
  return out;
}
/** Only SOI, APP0 (JFIF), DQT, SOF0/SOF2, DHT, SOS, EOI — ⛔ never APP1 (EXIF / XMP), APP2 (ICC), APP13 or COM. */
const ALLOWED_MARKERS = new Set([0xd8, 0xe0, 0xdb, 0xc0, 0xc2, 0xc4, 0xda, 0xd9]);

describe.skipIf(!hasDatabase)('Story 11b.5c — the memorial on the members’ app drive screen (live DB)', { timeout: 120000 }, () => {
  let h: ReviewHarness;
  let t: TestApp;
  /** A SECOND app over the same database with the memorial switch OFF (AC1 (xi)). */
  let off: TestApp;

  beforeAll(async () => {
    h = await createReviewHarness();
    t = h.t;
    off = await createTestApp({ env: { MEMORIAL_AUTHORSHIP_ENABLED: '0' } });
  });
  afterAll(async () => {
    await teardown(off);
    await h.close();
  });

  // ── helpers ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  async function world(): Promise<MemorialWorld & { driveToken: string; viewer: string }> {
    const w = await seedMemorialWorld(t);
    await handover(t, w);
    const [p] = await rows<{ public_token: string }>(t, `SELECT public_token FROM pools WHERE pool_id = $1`, [w.poolId]);
    // The viewer: ANOTHER member of the same Pariwar (the guard does ⛔ no DB lookup).
    return { ...w, driveToken: p!.public_token, viewer: memberToken(t, randomUUID(), w.pariwarId) };
  }
  type World = Awaited<ReturnType<typeof world>>;

  const MEMORIAL = (token: string) => `/api/v1/member/drive-detail/${encodeURIComponent(token)}/memorial`;
  const PHOTO = (token: string) => `/api/v1/member/drive-detail/${encodeURIComponent(token)}/memorial-photo`;
  const PUBLIC_PAGE = (w: World) => `/api/v1/p/${w.pariwarId}/public-pages/sahyog-vivran/${w.driveToken}`;

  /** The viewer's bearer for `app` — each app signs with its OWN ephemeral keys, so the switch-off app needs its own token. */
  const viewerFor = (w: World, app: TestApp) => (app === t ? w.viewer : memberToken(app, randomUUID(), w.pariwarId));
  const memberRead = (w: World, app: TestApp = t, token = viewerFor(w, app)) => memberInject(app, 'GET', MEMORIAL(w.driveToken), { token });
  /**
   * The photo route fails closed on its version marker (`-617` note 15), so the helper sends `?v=` by default — and the marker it
   * sends must be one the route would ACCEPT if the rule under test did not refuse, else a 404 leg passes on the missing / wrong
   * marker and ⛔ proves nothing (code review round 2, 2026-12-20). In order: (1) the marker the memorial read returns NOW (the
   * owner's viewer, switch-ON app); (2) the LAST one seen for that world (a leg that then hides the memorial — switch off, v3,
   * take-down — still sends a once-valid marker); (3) the marker the route would compute for the world's NEWEST photo-bearing
   * version, from the database (a world whose photo was left out, or whose version is still under review, never had a read return
   * one); (4) a well-formed dummy when the world holds no photo at all (nothing could be served, so the 404 is structural).
   * An explicit `query` (even `''`) is sent as given; `token: null` ⇒ ⛔ no bearer at all.
   */
  const lastMarker = new WeakMap<World, string>();
  async function currentMarker(w: World): Promise<string> {
    const fresh = (await memberRead(w)).body?.photoVersion as string | null | undefined;
    if (typeof fresh === 'string') lastMarker.set(w, fresh);
    let marker = lastMarker.get(w);
    if (marker === undefined) {
      const [row] = await rows<{ submission_id: string; photo_object_key: string }>(
        t,
        `SELECT submission_id, photo_object_key FROM memorial_submissions WHERE pool_id = $1 AND photo_object_key IS NOT NULL ORDER BY created_at DESC LIMIT 1`,
        [w.poolId],
      );
      marker =
        row === undefined ? '0'.repeat(16) : createHash('sha256').update(`${row.submission_id}\n${row.photo_object_key}`).digest('hex').slice(0, 16);
    }
    return `?v=${marker}`;
  }
  const memberPhoto = async (w: World, app: TestApp = t, token: string | null = viewerFor(w, app), driveToken = w.driveToken, query?: string) =>
    app.app.inject({
      method: 'GET',
      url: `${PHOTO(driveToken)}${query ?? (await currentMarker(w))}`,
      headers: token === null ? {} : { authorization: `Bearer ${token}` },
    });
  const publicPhoto = (w: World) => t.app.inject({ method: 'GET', url: `${PUBLIC_PAGE(w)}/memorial-photo` });
  async function publicMemorial(w: World, app: TestApp = t): Promise<unknown> {
    const r = await app.app.inject({ method: 'GET', url: PUBLIC_PAGE(w) });
    expect(r.statusCode, r.body).toBe(200);
    return (r.json() as { drive: { familyMemorial: unknown } }).drive.familyMemorial;
  }
  /** The member read answers 200 with exactly the null bytes. */
  async function expectNull(w: World, app: TestApp = t): Promise<void> {
    const r = await memberRead(w, app);
    expect(r.status, r.raw).toBe(200);
    expect(r.raw).toBe(NULL_BODY);
  }
  /** The member read answers 200 with the memorial — deep-equal to the public page's at the same instant. Returns it. */
  async function expectSameAsPublic(w: World): Promise<Record<string, unknown>> {
    const r = await memberRead(w);
    expect(r.status, r.raw).toBe(200);
    const fm = r.body.familyMemorial as Record<string, unknown> | null;
    expect(fm).not.toBeNull();
    expect(fm).toEqual(await publicMemorial(w));
    // `-617` note 11 — the photo's version marker: present exactly when a photo is shown.
    if (fm!.photo === null) expect(r.body.photoVersion).toBeNull();
    else expect(r.body.photoVersion).toMatch(/^[0-9a-f]{16}$/);
    return fm!;
  }

  async function sendVersion(w: World, parts: readonly Part[] = sendFields()): Promise<string> {
    const r = await send(t, w, parts);
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    return r.body.submissionId as string;
  }
  async function decide(w: World, id: string, payload: object = { action: 'approved' }): Promise<void> {
    const panel = await h.staff(w.pariwarId, 'trustee_panel');
    const r = await panel.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/memorial-reviews/${id}/decision`, payload });
    expect(r.statusCode, r.body).toBe(200);
  }
  const span = (needle: string) => {
    const start = BODY.indexOf(needle);
    expect(start).toBeGreaterThanOrEqual(0);
    return { field: 'body', start, end: start + needle.length, reason: 'attacks_someone_named' };
  };
  /** The body-span omission — a decision that leaves a later Send open (`memorialCanSend` refuses only a clean `approved`). */
  const withOmission = { action: 'approved_with_omissions', omissions: [span(LEFT_OUT)] };
  const rewriteToV3 = (id: string) =>
    rows(t, `UPDATE memorial_submissions SET authorisation_copy_version = $2 WHERE submission_id = $1`, [id, V3]);

  async function withdrawApproval(w: World, id: string): Promise<void> {
    const panel = await h.staff(w.pariwarId, 'trustee_panel');
    const r = await panel.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/memorial-reviews/${id}/withdraw-approval`, payload: { reasonCode: 'against_the_law' } });
    expect(r.statusCode, r.body).toBe(200);
  }
  async function elevate(c: StaffClient, actionContext: string): Promise<void> {
    const req = await c.inject({ method: 'POST', url: '/api/v1/auth/step-up/request', payload: { actionContext } });
    expect(req.statusCode, req.body).toBe(200);
    const ver = await c.inject({ method: 'POST', url: '/api/v1/auth/step-up/verify', payload: { otp: t.adminStepUpDelivery.last?.code as string } });
    expect(ver.statusCode, ver.body).toBe(200);
  }
  async function helplineRemove(w: World, shownSubmissionId: string, index: number): Promise<void> {
    const op = await h.staff(w.pariwarId, 'helpline_operator', 'Helpline Operator');
    await elevate(op, MEMORIAL_TAKEDOWN_KINSHIP_REMOVAL_STEP_UP_CONTEXT);
    const r = await op.inject({
      method: 'POST',
      url: `/api/v1/p/${w.pariwarId}/memorial-takedowns/drives/${w.poolId}/kinship-removals`,
      payload: { shownSubmissionId, index, callerAskedForOwnName: true },
    });
    expect(r.statusCode, r.body).toBe(201);
  }
  /** The helpline's take-down, through the real domain writers (the public spec's helper). */
  async function takeDown(w: World, shownSubmissionId: string): Promise<void> {
    const operator = randomUUID();
    const scopeTx = await openScopeTx(t.deps, w.pariwarId);
    let ok = false;
    try {
      const pariwarId = ids.pariwarId(w.pariwarId);
      const req = await memorial.recordMemorialTakedownRequest(scopeTx.tx, {
        pariwarId,
        poolId: ids.poolId(w.poolId),
        shownSubmissionId,
        firstContactAt: new Date(Date.now() - 3600_000),
        actorId: ids.userId(operator),
        actorDisplay: 'Helpline Operator',
      });
      if (!req.ok) throw new Error(`record: ${req.refusal}`);
      const out = await memorial.decideMemorialTakedown(scopeTx.tx, {
        pariwarId,
        requestId: req.request.requestId,
        outcome: 'taken_down',
        actorId: ids.userId(operator),
        actorDisplay: 'Helpline Operator',
      });
      if (!out.ok) throw new Error(`decide: ${out.refusal}`);
      ok = true;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }
  /** The REAL scrub (`anonymizeMember` + the projector), as `sahyog-vivran-memorial.spec.ts` erases. */
  async function anonymize(w: World): Promise<void> {
    const scopeTx = await openScopeTx(t.deps, w.pariwarId);
    let ok = false;
    try {
      await memberDomain.anonymizeMember(scopeTx.tx, t.deps.encryption, { memberId: ids.memberId(w.memberId), pariwarId: ids.pariwarId(w.pariwarId) });
      await memberDomain.projectMemberState(scopeTx.client, {
        memberId: ids.memberId(w.memberId),
        pariwarId: ids.pariwarId(w.pariwarId),
        eventType: 'member.rtbf_anonymized',
        actorId: w.memberId,
        payload: { from_state: 'pending-fee', to_state: 'anonymized', trigger: 'rtbf_request', actor: 'member' },
      });
      ok = true;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }
  /** The per-Pariwar publication switch, through the GOVERNED write path (a system write). */
  async function setPublicationEnabled(pariwarId: string, enabled: boolean): Promise<void> {
    const scopeTx = await openScopeTx(t.deps, pariwarId);
    let ok = false;
    try {
      await memberDomain.setDirectoryPublicationEnabled(scopeTx.tx, {
        pariwarId: ids.pariwarId(pariwarId),
        enabled,
        changedByActor: null,
        changedByDisplay: null,
        rationale: 'test fixture — the per-Pariwar public-surface kill switch',
        auditId: randomUUID(),
      });
      ok = true;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }
  /** Move a pool to `state` the way the projector does (the guard variable on). */
  async function setPoolState(poolId: string, state: string): Promise<void> {
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.pool_state_writer = 'on'");
      await c.query('UPDATE pools SET current_state = $1, state_event_version = state_event_version + 1 WHERE pool_id = $2', [state, poolId]);
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK');
      throw err;
    } finally {
      c.release();
    }
  }
  const expectEmpty404 = (r: { statusCode: number; rawPayload: Buffer }) => {
    expect(r.statusCode).toBe(404);
    expect(r.rawPayload.length).toBe(0);
  };

  // ── AC1 — the SAME memorial as the public page, v4+ only ───────────────────────────────────────────────────────────────
  describe('AC1 — the member read', () => {
    it('(i) / (ii) / (ix) — a v4 memorial with omissions, a kinship omission and a helpline removal: deep-equal to the public read; none of the three appears; ⛔ `inPhoto`', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ body: BODY, altText: ALT }), photoPart(), kinshipPart(LIST)]);
      await decide(w, id, { ...withOmission, kinshipLeftOut: [{ index: 3, reason: 'identifies_a_child' }] });
      // (i) — before the removal, the whole surviving memorial, the same as the public page's.
      const before = await expectSameAsPublic(w);
      expect(JSON.stringify(before.kinship)).toContain('परीक्षा-पुत्र दो');
      await helplineRemove(w, id, 2);
      const fm = await expectSameAsPublic(w);
      const raw = (await memberRead(w)).raw;
      // (ii) — the Trust's word omission, its list omission and the helpline's removal are all absent.
      expect(raw).not.toContain(LEFT_OUT);
      expect(raw).not.toContain('परीक्षा-नातिन');
      expect(raw).not.toContain('परीक्षा-पुत्र दो');
      expect(fm.words).toEqual(['माँ हमेशा मुस्कुराती थीं।', 'हम उन्हें रोज़ याद करते हैं।']);
      expect(fm.photo).toEqual({ altText: ALT });
      expect((fm.kinship as { relation: string }[]).map((k) => k.relation)).toEqual(['wife', 'son']);
      // (ix) — `inPhoto` never crosses the wire, nor an index or a count.
      expect(raw).not.toContain('inPhoto');
      expect(Object.keys(fm).sort()).toEqual(['kinship', 'photo', 'words']);
    });

    it('(iii) — a version shown sent under v3 ⇒ `null` while the PUBLIC read still returns it', async () => {
      const w = await world();
      const id = await sendVersion(w);
      await decide(w, id);
      await expectSameAsPublic(w);
      await rewriteToV3(id);
      await expectNull(w);
      expect(await publicMemorial(w)).not.toBeNull();
    });

    it('(iv) / (x) — `[A v3, B v4]`: A shown ⇒ `null`; B with the Trust ⇒ still `null`; B approved ⇒ B; the Trust withdraws B ⇒ the public page falls back to A and the app shows nothing', async () => {
      const w = await world();
      const a = await sendVersion(w, sendFields({ body: BODY }));
      await decide(w, a, withOmission);
      await rewriteToV3(a);
      // A (v3) shown: the public page has it, the app does not.
      const publicA = await publicMemorial(w);
      expect(publicA).not.toBeNull();
      await expectNull(w);
      // (iv) — B (v4) sent, still with the Trust: the version SHOWN is A's ⇒ still nothing in the app.
      const b = await sendVersion(w, sendFields({ body: 'पिताजी की याद में।' }));
      expect(await publicMemorial(w)).toEqual(publicA);
      await expectNull(w);
      // (x) — B approved ⇒ B, on both surfaces.
      await decide(w, b);
      expect((await expectSameAsPublic(w)).words).toEqual(['पिताजी की याद में।']);
      // The Trust withdraws B ⇒ the public page FALLS BACK to A (`-575` Q2 A); the app shows nothing (A is v3).
      await withdrawApproval(w, b);
      expect(await publicMemorial(w)).toEqual(publicA);
      await expectNull(w);
    });

    it('(v) — a take-down ⇒ `null` (after a 200 with the memorial)', async () => {
      const w = await world();
      const id = await sendVersion(w);
      await decide(w, id);
      await expectSameAsPublic(w);
      await takeDown(w, id);
      await expectNull(w);
      expect(await publicMemorial(w)).toBeNull();
    });

    it('(vi) — the deceased erased through the REAL scrub ⇒ `null`, and the photo route the empty 404 (each after a control)', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id);
      await expectSameAsPublic(w);
      expect((await memberPhoto(w)).statusCode).toBe(200);
      await anonymize(w);
      await expectNull(w);
      expect(await publicMemorial(w)).toBeNull();
      expect((await memberRead(w)).raw).not.toContain(memberDomain.ANONYMIZED_SENTINEL);
      expectEmpty404(await memberPhoto(w));
    });

    it('(vii) — ⛔ no shown version (the only one is with the Trust) ⇒ `null` — the drive itself is visible (200, ⛔ not a 404)', async () => {
      const w = await world();
      await sendVersion(w);
      expect(await publicMemorial(w)).toBeNull();
      await expectNull(w);
    });

    it('(viii) — a bad kinship envelope ⇒ `null` on both surfaces (one decrypt rule)', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields(), kinshipPart(LIST.slice(0, 1))]);
      await decide(w, id);
      await expectSameAsPublic(w);
      await rows(t, `UPDATE memorial_submissions SET kinship_ciphertext = 'enc:v1:not-an-envelope' WHERE submission_id = $1`, [id]);
      await expectNull(w);
      expect(await publicMemorial(w)).toBeNull();
    });

    it('(xi) — the publication switch off ⇒ the app `null` AND the public page 404 (kept in step); the memorial switch off ⇒ `null` (⛔ not a 404) on both — each after a control', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id);
      // The non-vacuity control: both surfaces show it, the photo too.
      await expectSameAsPublic(w);
      expect((await memberPhoto(w)).statusCode).toBe(200);
      // The memorial switch OFF — a second app over the same database.
      await expectNull(w, off);
      expect(await publicMemorial(w, off)).toBeNull();
      expectEmpty404(await memberPhoto(w, off));
      // …and a bearer-less request is still 401 there (the session guard runs before the switch).
      expect((await memberInject(off, 'GET', MEMORIAL(w.driveToken))).status).toBe(401);
      // The publication switch OFF.
      await setPublicationEnabled(w.pariwarId, false);
      try {
        await expectNull(w);
        expect((await t.app.inject({ method: 'GET', url: PUBLIC_PAGE(w) })).statusCode).toBe(404);
        expectEmpty404(await memberPhoto(w));
      } finally {
        await setPublicationEnabled(w.pariwarId, true);
      }
      await expectSameAsPublic(w);
    });
  });

  // ── AC2 — who can reach it ────────────────────────────────────────────────────────────────────────────────────────────────
  describe('AC2 — who can reach the read', () => {
    it('no bearer ⇒ 401; another Pariwar’s member ⇒ 404; `spawned` ⇒ 404; `%00` and an embedded `%00` ⇒ 404; a token over 100 characters misses the route — after a 200', async () => {
      const w = await world();
      const id = await sendVersion(w);
      await decide(w, id);
      await expectSameAsPublic(w);
      const noBearer = await memberInject(t, 'GET', MEMORIAL(w.driveToken));
      expect(noBearer.status).toBe(401);
      expect(noBearer.body).toMatchObject({ error: { code: 'auth.session_required' } });
      const stranger = memberToken(t, randomUUID(), randomUUID());
      const cross = await memberRead(w, t, stranger);
      expect(cross.status).toBe(404);
      expect(cross.body).toMatchObject({ error: { code: 'memorial.not_found' } });
      for (const bad of ['%00', `${w.driveToken.slice(0, 5)}%00${w.driveToken.slice(5)}`]) {
        const r = await memberInject(t, 'GET', `/api/v1/member/drive-detail/${bad}/memorial`, { token: w.viewer });
        expect(r.status, bad).toBe(404);
        expect(r.body, bad).toMatchObject({ error: { code: 'memorial.not_found' } });
      }
      const unknown = await memberInject(t, 'GET', MEMORIAL('no-such-token-at-all'), { token: w.viewer });
      expect(unknown.status).toBe(404);
      // ⚠ Fastify's default `maxParamLength` is 100: a longer token never matches the route (the router's own 404, as on the drive
      // detail) — the schema's `.max(200)` is never reached. It reveals nothing about which drives exist (the length is the caller's).
      const long = await memberInject(t, 'GET', MEMORIAL('x'.repeat(101)), { token: w.viewer });
      expect(long.status).toBe(404);
      expect(long.body).toMatchObject({ error: { code: 'request.not_found' } });
      await setPoolState(w.poolId, 'spawned');
      const spawned = await memberRead(w);
      expect(spawned.status).toBe(404);
      expect(spawned.body).toMatchObject({ error: { code: 'memorial.not_found' } });
    });
  });

  // ── AC3 — the photo route serves the variant, privately ───────────────────────────────────────────────────────────────────
  describe('AC3 — the photo route', () => {
    it('⭐ a JPEG whose STORED object keeps its ICC profile ⇒ the member route serves the variant: ⛔ ICC, ⛔ EXIF; private cache; nosniff', async () => {
      const jpeg = await sharp({ create: { width: 600, height: 800, channels: 3, background: { r: 10, g: 140, b: 90 } } })
        .jpeg()
        .withIccProfile('p3')
        .toBuffer();
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart(jpeg)]);
      await decide(w, id);
      // Non-vacuity: the STORED object still carries the profile (a handler serving it would fail below).
      const [key] = await rows<{ photo_object_key: string }>(t, `SELECT photo_object_key FROM memorial_submissions WHERE submission_id = $1`, [id]);
      const stored = await t.deps.memorialPhotoStorage.getBytes(key!.photo_object_key);
      expect((await sharp(Buffer.from(stored!)).metadata()).icc).toBeDefined();
      const r = await memberPhoto(w);
      expect(r.statusCode).toBe(200);
      expect(r.headers['content-type']).toBe('image/jpeg');
      expect(r.headers['cache-control']).toBe('private, max-age=300');
      expect(r.headers['x-content-type-options']).toBe('nosniff');
      const meta = await sharp(r.rawPayload).metadata();
      expect(meta.format).toBe('jpeg');
      expect(meta.icc).toBeUndefined();
      expect(meta.exif).toBeUndefined();
      for (const m of jpegMarkers(r.rawPayload)) expect(ALLOWED_MARKERS.has(m), `marker 0x${m.toString(16)}`).toBe(true);
      // The SAME bytes the public photo route serves.
      expect(r.rawPayload.equals((await publicPhoto(w)).rawPayload)).toBe(true);
    });

    it('a v3 shown photo ⇒ the empty 404 while the public photo route ⇒ 200 (after a 200)', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id);
      expect((await memberPhoto(w)).statusCode).toBe(200);
      await rewriteToV3(id);
      expectEmpty404(await memberPhoto(w));
      expect((await publicPhoto(w)).statusCode).toBe(200);
    });

    it('a photo the Trust left out ⇒ the empty 404, while the words still show', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id, { action: 'approved_with_omissions', photoLeftOut: { reason: 'identifies_a_child' } });
      expect((await expectSameAsPublic(w)).photo).toBeNull();
      expectEmpty404(await memberPhoto(w));
    });

    it('no bearer ⇒ 401; `%00` ⇒ the empty 404 (⛔ never a 500); another Pariwar ⇒ the empty 404; an unknown token ⇒ the empty 404 — after a 200', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id);
      expect((await memberPhoto(w)).statusCode).toBe(200);
      expect((await memberPhoto(w, t, null)).statusCode).toBe(401);
      // `-617` note 15 (b): a malformed query is a 400 BEFORE the session guard — with no bearer too (⛔ not 401); a well-formed one with no bearer is the 401 above.
      expect((await memberPhoto(w, t, null, w.driveToken, '?v=not-hex')).statusCode).toBe(400);
      expectEmpty404(await memberPhoto(w, t, w.viewer, '\u0000'));
      expectEmpty404(await t.app.inject({ method: 'GET', url: '/api/v1/member/drive-detail/%00/memorial-photo', headers: { authorization: `Bearer ${w.viewer}` } }));
      expectEmpty404(await memberPhoto(w, t, memberToken(t, randomUUID(), randomUUID())));
      expectEmpty404(await memberPhoto(w, t, w.viewer, 'no-such-token-at-all'));
      expect((await memberPhoto(w, t, w.viewer, 'x'.repeat(101))).statusCode).toBe(404);
    });

    it('MC4 (a-rate) — 10 a minute per member: the 11th is 429; another member is untouched', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id);
      const statuses: number[] = [];
      for (let i = 0; i < 11; i += 1) statuses.push((await memberPhoto(w)).statusCode);
      expect(statuses).toEqual([...new Array<number>(10).fill(200), 429]);
      expect((await memberPhoto(w, t, memberToken(t, randomUUID(), w.pariwarId))).statusCode).toBe(200);
      // ⛔ No limit on the READ (the drive detail's posture): 11 reads from the same member all answer.
      for (let i = 0; i < 11; i += 1) expect((await memberRead(w)).status).toBe(200);
    });
  });

  // ── The verifier legs (validation 2026-12-20) ────────────────────────────────────────────────────────────────────────────
  describe('`-617` note 11 — the photo address carries the shown version', () => {
    it('the marker is stable for one version, changes when a newer version with another photo is approved, and is ⛔ never the id or the key; the route serves only the marker it would compute NOW (note 15) and refuses a malformed one', async () => {
      const w = await world();
      const a = await sendVersion(w, [...sendFields({ body: BODY, altText: ALT }), photoPart()]);
      await decide(w, a, withOmission);
      const first = (await memberRead(w)).body.photoVersion as string;
      expect(first).toMatch(/^[0-9a-f]{16}$/);
      expect((await memberRead(w)).body.photoVersion).toBe(first);
      const [row] = await rows<{ photo_object_key: string }>(t, `SELECT photo_object_key FROM memorial_submissions WHERE submission_id = $1`, [a]);
      expect(row!.photo_object_key).not.toContain(first);
      expect(a.replace(/-/g, '')).not.toContain(first);
      const second = await sendVersion(w, [...sendFields({ body: 'नया।', altText: ALT }), photoPart()]);
      await decide(w, second);
      const next = (await memberRead(w)).body.photoVersion as string;
      expect(next).toMatch(/^[0-9a-f]{16}$/);
      expect(next).not.toBe(first);
      // A Trust withdraw-approval of the newer version falls back to the older one ⇒ its marker comes back.
      await withdrawApproval(w, second);
      expect((await memberRead(w)).body.photoVersion).toBe(first);
      // Note 15 — the route serves the photo only at the marker it would compute now (the shown version's), the empty 404 otherwise.
      expect((await memberPhoto(w, t, w.viewer, w.driveToken, `?v=${first}`)).statusCode).toBe(200);
      expectEmpty404(await memberPhoto(w, t, w.viewer, w.driveToken, '?v=0000000000000000'));
      expectEmpty404(await memberPhoto(w, t, w.viewer, w.driveToken, `?v=${next}`));
      expectEmpty404(await memberPhoto(w, t, w.viewer, w.driveToken, ''));
      // A malformed `v`, or any other parameter, is a 400 (a shape rejection, ⛔ not the 404).
      expect((await memberPhoto(w, t, w.viewer, w.driveToken, '?v=not-hex')).statusCode).toBe(400);
      expect((await memberPhoto(w, t, w.viewer, w.driveToken, '?x=1')).statusCode).toBe(400);
    });

    it('note 15 — the race: a version change between the read and the photo request ⇒ the OLD marker is refused (⛔ the new bytes never sit at the old address); a withdraw-approval brings the old marker back and it serves again', async () => {
      const w = await world();
      const a = await sendVersion(w, [...sendFields({ body: BODY, altText: ALT }), photoPart()]);
      await decide(w, a, withOmission);
      const first = (await memberRead(w)).body.photoVersion as string;
      expect((await memberPhoto(w, t, w.viewer, w.driveToken, `?v=${first}`)).statusCode).toBe(200); // the control
      const b = await sendVersion(w, [...sendFields({ body: 'नया।', altText: ALT }), photoPart()]);
      await decide(w, b);
      // The app's read said `first`; the Trust approved B; the photo request now arrives at the old address.
      expectEmpty404(await memberPhoto(w, t, w.viewer, w.driveToken, `?v=${first}`));
      const next = (await memberRead(w)).body.photoVersion as string;
      expect((await memberPhoto(w, t, w.viewer, w.driveToken, `?v=${next}`)).statusCode).toBe(200);
      await withdrawApproval(w, b);
      expectEmpty404(await memberPhoto(w, t, w.viewer, w.driveToken, `?v=${next}`));
      expect((await memberPhoto(w, t, w.viewer, w.driveToken, `?v=${first}`)).statusCode).toBe(200);
    });

    it('words only ⇒ `photoVersion: null` beside the memorial', async () => {
      const w = await world();
      const id = await sendVersion(w);
      await decide(w, id);
      const r = await memberRead(w);
      expect(r.body.familyMemorial).not.toBeNull();
      expect(r.body.photoVersion).toBeNull();
    });
  });

  describe('API-1 / API-3 — the outage and the remaining read rows', () => {
    it('a KMS OUTAGE ⇒ 500 `internal.error` (⛔ never a quiet `null`) — after a 200 control; the first decrypt is the memorial body', async () => {
      const w = await world();
      const id = await sendVersion(w);
      await decide(w, id);
      await expectSameAsPublic(w);
      const outage = vi.spyOn(t.deps.encryption.kms, 'decryptDek').mockRejectedValueOnce(Object.assign(new Error('14 UNAVAILABLE: kms'), { code: 14 }));
      try {
        const r = await memberRead(w);
        expect(r.status).toBe(500);
        expect(r.body).toMatchObject({ error: { code: 'internal.error' } });
        expect(outage).toHaveBeenCalledTimes(1);
        expect(Buffer.from(outage.mock.calls[0]![2]).toString('utf-8')).toContain(`"fieldClass":"${encryption.MEMORIAL_FIELD_CLASS}"`);
      } finally {
        outage.mockRestore();
      }
      await expectSameAsPublic(w);
    });

    it('nothing left to show (every word left out, ⛔ no photo) ⇒ `null` on both surfaces — defence in depth: the review REFUSES it (`nothing_left`), so the decision is widened through the service pool after a real partial one', async () => {
      const w = await world();
      const id = await sendVersion(w, sendFields({ body: BODY }));
      await decide(w, id, withOmission);
      await expectSameAsPublic(w);
      const paragraphs = BODY.split('\n\n');
      const second = BODY.indexOf(paragraphs[1]!);
      const all = [
        { field: 'body', start: 0, end: paragraphs[0]!.length, reason: 'attacks_someone_named' },
        { field: 'body', start: second, end: second + paragraphs[1]!.length, reason: 'attacks_someone_named' },
      ];
      await rows(t, `UPDATE memorial_review_decisions SET omissions = $2::jsonb WHERE submission_id = $1`, [id, JSON.stringify(all)]);
      expect(await publicMemorial(w)).toBeNull();
      await expectNull(w);
    });

    it('an INVALID bearer ⇒ 401 on both routes (⛔ only a missing one) — after a 200', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id);
      await expectSameAsPublic(w);
      const forged = `${w.viewer.slice(0, -4)}AAAA`;
      const read = await memberRead(w, t, forged);
      expect(read.status).toBe(401);
      expect(read.body).toMatchObject({ error: { code: 'auth.session_required' } });
      expect((await memberPhoto(w, t, forged)).statusCode).toBe(401);
    });
  });

  describe('API-2 — every photo refusal is the empty 404', () => {
    it('take-down, ⛔ no shown version, ⛔ photo sent, `spawned` ⇒ the empty 404 — each after a 200 where one applies', async () => {
      const taken = await world();
      const a = await sendVersion(taken, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(taken, a);
      expect((await memberPhoto(taken)).statusCode).toBe(200);
      await takeDown(taken, a);
      expectEmpty404(await memberPhoto(taken));

      const pending = await world();
      await sendVersion(pending, [...sendFields({ altText: ALT }), photoPart()]);
      expectEmpty404(await memberPhoto(pending));

      const wordsOnly = await world();
      const b = await sendVersion(wordsOnly);
      await decide(wordsOnly, b);
      await expectSameAsPublic(wordsOnly);
      expectEmpty404(await memberPhoto(wordsOnly));

      const spawned = await world();
      const c = await sendVersion(spawned, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(spawned, c);
      expect((await memberPhoto(spawned)).statusCode).toBe(200);
      await setPoolState(spawned.poolId, 'spawned');
      expectEmpty404(await memberPhoto(spawned));
    });

    it('a storage fault, a missing object, an image `sharp` refuses and a failing read ⇒ the empty 404 (⛔ a 500) — after a 200', async () => {
      const w = await world();
      const id = await sendVersion(w, [...sendFields({ altText: ALT }), photoPart()]);
      await decide(w, id);
      expect((await memberPhoto(w)).statusCode).toBe(200);
      const storage = t.deps.memorialPhotoStorage;
      const faults: Array<[string, () => { mockRestore: () => void }]> = [
        ['a storage fault', () => vi.spyOn(storage, 'getBytes').mockRejectedValueOnce(new Error('storage down'))],
        ['a missing object', () => vi.spyOn(storage, 'getBytes').mockResolvedValueOnce(null)],
        ['bytes `sharp` refuses', () => vi.spyOn(storage, 'getBytes').mockResolvedValueOnce(new Uint8Array([1, 2, 3, 4]))],
        ['a failing read', () => vi.spyOn(memorial, 'readMembersAppMemorialPhotoTarget').mockRejectedValueOnce(new Error('db down'))],
      ];
      for (const [name, arm] of faults) {
        const spy = arm();
        try {
          const r = await memberPhoto(w);
          expect(r.statusCode, name).toBe(404);
          expect(r.rawPayload.length, name).toBe(0);
        } finally {
          spy.mockRestore();
        }
      }
      expect((await memberPhoto(w)).statusCode).toBe(200);
    });

    it('the memorial switch off: a bearer-less photo request is still 401 (the session runs first)', async () => {
      const w = await world();
      expect((await memberPhoto(w, off, null)).statusCode).toBe(401);
      // ⚠ ⛔ No 404 assertion here: this world holds no memorial, so its 404 would be the same with the switch ON. The switch's own
      // photo proof is AC1 (xi) — a 200 control, then the empty 404 through `off`.
    });
  });
});
