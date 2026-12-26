// Story 11b.4a — the family memorial's PUBLIC PHOTO route (Task 5.4; AC4, AC5; MP4 / MP5; Traps 2, 9, 19).
// The fixtures are stored THROUGH THE SEND INGEST PATH (handover code + multipart Send — the 11b.4 metadata stripper runs), ⛔
// never seeded around it: a PNG and a JPEG carrying an ICC profile (`-400` item 3 KEPT it at ingest). The output is walked
// marker by marker — ⛔ no EXIF / XMP / IPTC / ICC may survive.
// Every REFUSAL is compared with an unknown token's answer on status, BODY BYTES and headers (Trap 9's exclusions) — and each predicate
// leg is non-vacuous: the Pariwar kill switch, a pool state the page does not show and an image `sharp` refuses each show the photo as a
// 200 first. The storage-fault leg does NOT (its app has a storage instance of its own, so a missing object would 404 too): it is held by
// its exactly-ONE `error` log, which a missing object does not write. The memorial switch off and an erased member are compared the same
// way in `sahyog-vivran-memorial.spec.ts`, beside the setups they need.
// Live DB only — skips when DATABASE_URL is unset.

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { ids, member as memberDomain, pool as poolDomain, schema } from '@twt/domain';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { createReviewHarness, handover, memberInject, rows, seedMemorialWorld, send, sendFields, type MemorialWorld, type ReviewHarness } from '../memorial/_fixture.js';

const PAGE = (w: MemorialWorld, token: string) => `/api/v1/p/${w.pariwarId}/public-pages/sahyog-vivran/${encodeURIComponent(token)}`;
const PHOTO = (w: MemorialWorld, token: string) => `${PAGE(w, token)}/memorial-photo`;
const VOLATILE = /^(date|x-request-id|x-ratelimit-.*|connection|keep-alive)$/i;
const stableHeaders = (h: Record<string, unknown>) => Object.fromEntries(Object.entries(h).filter(([k]) => !VOLATILE.test(k)).sort());

interface Answer {
  readonly statusCode: number;
  readonly rawPayload: Buffer;
  readonly headers: Record<string, unknown>;
}

/** Trap 9 — a refusal IS an unknown token's answer: status, BODY BYTES (empty, and equal) and headers minus the volatile ones. */
function expectUnknownTokenAnswer(r: Answer, unknown: Answer): void {
  expect(unknown.statusCode).toBe(404);
  expect(unknown.rawPayload.length).toBe(0);
  expect(r.statusCode).toBe(404);
  expect(r.rawPayload.equals(unknown.rawPayload)).toBe(true);
  expect(stableHeaders(r.headers)).toEqual(stableHeaders(unknown.headers));
}

/** A `logStream` that keeps every line pino writes, parsed — for the "exactly one `error` log" legs. */
function captureLogs() {
  const lines: Record<string, unknown>[] = [];
  const stream = new Writable({
    write(chunk: Buffer, _enc, done) {
      for (const line of chunk.toString('utf-8').split('\n')) if (line.trim() !== '') lines.push(JSON.parse(line) as Record<string, unknown>);
      done();
    },
  });
  return {
    stream,
    clear: () => void (lines.length = 0),
    errors: () => lines.filter((l) => typeof l['level'] === 'number' && l['level'] >= 50),
  };
}

const smallPng = () => sharp({ create: { width: 40, height: 50, channels: 3, background: { r: 1, g: 2, b: 3 } } }).png().toBuffer();

/** Every marker of a JPEG, in order (SOS skips its entropy-coded data; RSTn / stuffed bytes are part of it). */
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

/** AC4 — only SOI, APP0 (JFIF), DQT, SOF0/SOF2, DHT, SOS, EOI. ⛔ Never APP1 (EXIF / XMP), APP2 (ICC), APP13 (IPTC) or COM. */
const ALLOWED = new Set([0xd8, 0xe0, 0xdb, 0xc0, 0xc2, 0xc4, 0xda, 0xd9]);

describe.skipIf(!hasDatabase)('Story 11b.4a — the memorial photo route (live DB)', () => {
  let h: ReviewHarness;
  let t: TestApp;
  beforeAll(async () => {
    h = await createReviewHarness();
    t = h.t;
  });
  afterAll(async () => {
    await h.close();
  });

  async function tokenOf(w: MemorialWorld): Promise<string> {
    const [r] = await rows<{ public_token: string }>(t, `SELECT public_token FROM pools WHERE pool_id = $1`, [w.poolId]);
    return r!.public_token;
  }

  const unknownToken = (w: MemorialWorld) => t.app.inject({ method: 'GET', url: PHOTO(w, 'no-such-token-at-all') });

  /** The per-Pariwar publication kill switch, through the GOVERNED write path (`sahyog-vivran.spec.ts`'s helper). */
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

  /** Move a pool to `state` the way the projector does (the guard variable on) — a state a Send can never reach (`spawned`). */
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

  /** A world whose memorial (with `photo`) went in through the REAL Send and was approved (`photoLeftOut` optional). */
  async function approvedWith(photo: { bytes: Buffer; contentType: string; filename: string }, photoLeftOut = false) {
    const w = await seedMemorialWorld(t);
    await handover(t, w);
    const r = await send(t, w, [...sendFields({ body: 'माँ', altText: 'माँ की तस्वीर' }), { kind: 'file', name: 'photo', ...photo }]);
    expect(r.status, JSON.stringify(r.body)).toBe(201);
    const id = r.body.submissionId as string;
    const panel = await h.staff(w.pariwarId, 'trustee_panel');
    const payload = photoLeftOut ? { action: 'approved_with_omissions', photoLeftOut: { reason: 'identifies_a_child' } } : { action: 'approved' };
    const d = await panel.inject({ method: 'POST', url: `/api/v1/p/${w.pariwarId}/memorial-reviews/${id}/decision`, payload });
    expect(d.statusCode, d.body).toBe(200);
    const [key] = await rows<{ photo_object_key: string }>(t, `SELECT photo_object_key FROM memorial_submissions WHERE submission_id = $1`, [id]);
    return { w, token: await tokenOf(w), id, objectKey: key!.photo_object_key };
  }

  it('⭐ AC4 — a PNG stored through the ingest: `200 image/jpeg`, longest edge ≤ 1200, fitted inside 960 × 1200 (the stored dimensions SCALED), ⛔ no metadata segment; the cache posture, nosniff, ⛔ no Set-Cookie', async () => {
    const png = await sharp({ create: { width: 2000, height: 1500, channels: 3, background: { r: 200, g: 120, b: 40 } } })
      .png()
      .withMetadata({ exif: { IFD0: { ImageDescription: 'secret-exif-description' } } })
      .toBuffer();
    const { w, token } = await approvedWith({ bytes: png, contentType: 'image/png', filename: 'm.png' });
    const r = await t.app.inject({ method: 'GET', url: PHOTO(w, token) });
    expect(r.statusCode).toBe(200);
    expect(r.headers['content-type']).toBe('image/jpeg');
    expect(r.headers['cache-control']).toBe('public, max-age=60, s-maxage=300');
    expect(r.headers['x-content-type-options']).toBe('nosniff');
    expect(r.headers['set-cookie']).toBeUndefined();
    const out = r.rawPayload;
    const meta = await sharp(out).metadata();
    expect(meta.format).toBe('jpeg');
    expect([meta.width, meta.height]).toEqual([960, 720]);
    expect(Math.max(meta.width!, meta.height!)).toBeLessThanOrEqual(1200);
    expect(meta.exif).toBeUndefined();
    expect(meta.icc).toBeUndefined();
    const markers = jpegMarkers(out);
    for (const m of markers) expect(ALLOWED.has(m), `marker 0x${m.toString(16)}`).toBe(true);
    expect(out.includes(Buffer.from('secret-exif-description'))).toBe(false);
  });

  it('⭐ AC4 — a JPEG whose ICC profile the INGEST KEPT (`-400` item 3) loses it on the public variant; ⛔ not enlarged; ⛔ not rotated', async () => {
    const jpeg = await sharp({ create: { width: 600, height: 800, channels: 3, background: { r: 10, g: 140, b: 90 } } })
      .jpeg()
      .withIccProfile('p3')
      .toBuffer();
    const { w, token, objectKey } = await approvedWith({ bytes: jpeg, contentType: 'image/jpeg', filename: 'm.jpg' });
    // Non-vacuity: the STORED object still carries the profile (else stripping it proves nothing).
    const stored = await t.deps.memorialPhotoStorage.getBytes(objectKey);
    expect((await sharp(Buffer.from(stored!)).metadata()).icc).toBeDefined();
    const r = await t.app.inject({ method: 'GET', url: PHOTO(w, token) });
    expect(r.statusCode).toBe(200);
    const meta = await sharp(r.rawPayload).metadata();
    expect(meta.icc).toBeUndefined();
    // 600 × 800 already fits ⇒ ⛔ no enlargement, ⛔ no rotation: the stored dimensions exactly.
    expect([meta.width, meta.height]).toEqual([600, 800]);
    for (const m of jpegMarkers(r.rawPayload)) expect(ALLOWED.has(m), `marker 0x${m.toString(16)}`).toBe(true);
  });

  it('⭐ Trap 9 — every refusal is the SAME empty 404 as an unknown token: a photo the Trust left out, a missing object, an unknown token', async () => {
    const png = await sharp({ create: { width: 40, height: 50, channels: 3, background: { r: 1, g: 2, b: 3 } } }).png().toBuffer();
    const unknown = await (async () => {
      const w = await seedMemorialWorld(t);
      return t.app.inject({ method: 'GET', url: PHOTO(w, 'no-such-token-at-all') });
    })();
    expect(unknown.statusCode).toBe(404);
    expect(unknown.body).toBe('');

    const leftOut = await approvedWith({ bytes: png, contentType: 'image/png', filename: 'a.png' }, true);
    const r1 = await t.app.inject({ method: 'GET', url: PHOTO(leftOut.w, leftOut.token) });
    // The page itself still carries the words, ⛔ not the photo.
    const page = (await t.app.inject({ method: 'GET', url: PAGE(leftOut.w, leftOut.token) })).json() as { drive: { familyMemorial: { photo: unknown } } };
    expect(page.drive.familyMemorial.photo).toBeNull();

    const missing = await approvedWith({ bytes: png, contentType: 'image/png', filename: 'b.png' });
    await t.deps.memorialPhotoStorage.delete(missing.objectKey);
    const r2 = await t.app.inject({ method: 'GET', url: PHOTO(missing.w, missing.token) });

    for (const r of [r1, r2]) {
      expect(r.statusCode).toBe(404);
      expect(r.body).toBe(unknown.body);
      expect(stableHeaders(r.headers)).toEqual(stableHeaders(unknown.headers));
    }
  });

  it('a query string is a 400 (⛔ no cache-buster — one would mint shared-cache keys)', async () => {
    const png = await sharp({ create: { width: 40, height: 50, channels: 3, background: { r: 1, g: 2, b: 3 } } }).png().toBuffer();
    const { w, token } = await approvedWith({ bytes: png, contentType: 'image/png', filename: 'q.png' });
    expect((await t.app.inject({ method: 'GET', url: `${PHOTO(w, token)}?v=2` })).statusCode).toBe(400);
  });

  // ⚠ Trap 19: an audit line takes a GLOBAL advisory lock, so this anonymous route writes ⛔ NONE — whatever its action name.
  // ⛔ Not seen here: a write not awaited before the response, and a decrypt's KMS line (the test app wires no KMS audit hook).
  it('⭐ Trap 19 — the photo route adds ⛔ no line to this Pariwar’s audit log or the auth sink, even on a drive whose claim won an appeal', async () => {
    const png = await sharp({ create: { width: 40, height: 50, channels: 3, background: { r: 1, g: 2, b: 3 } } }).png().toBuffer();
    const { w, token } = await approvedWith({ bytes: png, contentType: 'image/png', filename: 'r.png' });
    await rows(
      t,
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
       VALUES ($1, 'claim.reversed', $2::jsonb, 7, $3, now() - interval '5 days')`,
      [w.claimCaseId, JSON.stringify({ reversed_at_stage: 2, disposition_category: 'procedural_correction' }), w.pariwarId],
    );
    const written = async () => [
      Number((await rows<{ n: string }>(t, 'SELECT count(*)::text AS n FROM audit_log_entries WHERE pariwar_id = $1', [w.pariwarId]))[0]!.n),
      (t.deps.auditSink as unknown as { events: readonly unknown[] }).events.length,
    ];
    // The control: the fixture's own acts wrote lines, so a count of them can move.
    expect((await written())[0]).toBeGreaterThan(0);
    const before = await written();
    expect((await t.app.inject({ method: 'GET', url: PHOTO(w, token) })).statusCode).toBe(200);
    expect(await written()).toEqual(before);
  });

  it('⭐ `-160` cl.4(e) — the Pariwar PUBLICATION KILL SWITCH off ⇒ the photo is the SAME empty 404 as an unknown token (and it was a 200 a moment before)', async () => {
    const { w, token } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 'k.png' });
    const unknown = await unknownToken(w);
    expect((await t.app.inject({ method: 'GET', url: PHOTO(w, token) })).statusCode).toBe(200);
    await setPublicationEnabled(w.pariwarId, false);
    expectUnknownTokenAnswer(await t.app.inject({ method: 'GET', url: PHOTO(w, token) }), unknown);
  });

  /** A FINDING (both outcomes need an alive confirmation) on `claimCaseId` — what a District Admin records (`-626` F2 A). */
  async function recordFinding(claimCaseId: string, pariwarId: string, outcome: 'innocent' | 'guilty'): Promise<void> {
    const [claim] = await rows<{ deceased_member_id: string }>(t, `SELECT deceased_member_id FROM claims WHERE claim_case_id = $1`, [claimCaseId]);
    const findingId = randomUUID();
    const c = await t.pool.connect();
    try {
      await c.query(
        `INSERT INTO claim_nominee_findings (finding_id, claim_case_id, pariwar_id, kind, rank, recorded_by_actor_id, recorded_by_display)
         VALUES ($1, $2, $3, $4, NULL, $5, 'Test District Admin')`,
        [findingId, claimCaseId, pariwarId, schema.MEMBER_FINDING_KIND_BY_OUTCOME[outcome], randomUUID()],
      );
      await c.query(
        `INSERT INTO claim_fraud_investigation_steps (step_id, claim_case_id, pariwar_id, deceased_member_id, step, finding_id,
           alive_confirmation, note_ciphertext, actor_id, actor_display)
         VALUES ($1, $2, $3, $4, $5, $6, 'in_person', 'enc:v1:note', $7, 'Test District Admin')`,
        [randomUUID(), claimCaseId, pariwarId, claim!.deceased_member_id, outcome === 'innocent' ? 'found_innocent' : 'found_guilty', findingId, randomUUID()],
      );
    } finally {
      c.release();
    }
  }

  it('⭐ Story 11b.6 AC16 (`-626` F2 A) — a FINDING on the drive\'s claim ⇒ the photo AND the page answer EXACTLY as an unknown token (both were 200 a moment before); the members\' app memorial is ⛔ not public and stays', async () => {
    const { w, token } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 'f.png' });
    const unknownPhoto = await unknownToken(w);
    const unknownPage = await t.app.inject({ method: 'GET', url: PAGE(w, 'no-such-token-at-all') });
    expect((await t.app.inject({ method: 'GET', url: PHOTO(w, token) })).statusCode).toBe(200);
    expect((await t.app.inject({ method: 'GET', url: PAGE(w, token) })).statusCode).toBe(200);
    const memberRead = `/api/v1/member/drive-detail/${encodeURIComponent(token)}/memorial`;
    const before = await memberInject(t, 'GET', memberRead, { token: w.token });
    await recordFinding(w.claimCaseId, w.pariwarId, 'innocent');
    expectUnknownTokenAnswer(await t.app.inject({ method: 'GET', url: PHOTO(w, token) }), unknownPhoto);
    const page = await t.app.inject({ method: 'GET', url: PAGE(w, token) });
    expect(page.statusCode).toBe(404);
    expect(page.rawPayload.equals(unknownPage.rawPayload)).toBe(true);
    expect(stableHeaders(page.headers)).toEqual(stableHeaders(unknownPage.headers));
    // ⛔ F2 is about the PUBLIC page — the members' app read is untouched by this story (same answer as before).
    const after = await memberInject(t, 'GET', memberRead, { token: w.token });
    expect(after.status).toBe(before.status);
    expect(after.body).toEqual(before.body);
  });

  // ⭐ Code review round 1, CR1-P4: the leg above exercised ONE cell of AC16's matrix (innocent, the drive's own claim).
  // The guilty / other-claim / flag-alone legs lived only in the domain suite, which calls `readPublicSahyogVivran` —
  // ⛔ never the photo read. AC16 requires the matrix for BOTH reads; these legs drive the PHOTO ROUTE and the PAGE.

  /** A `flagged` step alone on `claimCaseId` (⛔ no finding, ⛔ no alive confirmation — the coherence check). */
  async function recordFlag(claimCaseId: string, pariwarId: string): Promise<void> {
    const [claim] = await rows<{ deceased_member_id: string }>(t, `SELECT deceased_member_id FROM claims WHERE claim_case_id = $1`, [claimCaseId]);
    const c = await t.pool.connect();
    try {
      await c.query(
        `INSERT INTO claim_fraud_investigation_steps (step_id, claim_case_id, pariwar_id, deceased_member_id, step, finding_id,
           alive_confirmation, note_ciphertext, actor_id, actor_display)
         VALUES ($1, $2, $3, $4, 'flagged', NULL, NULL, 'enc:v1:note', $5, 'Test District Admin')`,
        [randomUUID(), claimCaseId, pariwarId, claim!.deceased_member_id, randomUUID()],
      );
    } finally {
      c.release();
    }
  }

  /** ANOTHER claim naming the same member in the same Pariwar (⛔ no pool) — the claim writer's guard variable on. */
  async function seedOtherClaim(w: MemorialWorld): Promise<string> {
    const claimCaseId = randomUUID();
    const c = await t.pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL app.claim_state_writer = 'on'");
      await c.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
         VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'approved', 1)`,
        [claimCaseId, w.pariwarId, w.memberId],
      );
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK');
      throw err;
    } finally {
      c.release();
    }
    return claimCaseId;
  }

  const photoOf = (w: MemorialWorld, token: string) => t.app.inject({ method: 'GET', url: PHOTO(w, token) });
  const pageOf = (w: MemorialWorld, token: string) => t.app.inject({ method: 'GET', url: PAGE(w, token) });

  it('⭐ AC16 (CR1-P4) — a GUILTY finding on the drive\'s claim ⇒ the photo AND the page answer EXACTLY as an unknown token (both 200 a moment before); the members\' app memorial stays', async () => {
    const { w, token } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 'g.png' });
    const unknownPhoto = await unknownToken(w);
    const unknownPage = await pageOf(w, 'no-such-token-at-all');
    expect((await photoOf(w, token)).statusCode).toBe(200);
    expect((await pageOf(w, token)).statusCode).toBe(200);
    const memberRead = `/api/v1/member/drive-detail/${encodeURIComponent(token)}/memorial`;
    const before = await memberInject(t, 'GET', memberRead, { token: w.token });
    await recordFinding(w.claimCaseId, w.pariwarId, 'guilty');
    expectUnknownTokenAnswer(await photoOf(w, token), unknownPhoto);
    const page = await pageOf(w, token);
    expect(page.statusCode).toBe(404);
    expect(page.rawPayload.equals(unknownPage.rawPayload)).toBe(true);
    expect(stableHeaders(page.headers)).toEqual(stableHeaders(unknownPage.headers));
    const after = await memberInject(t, 'GET', memberRead, { token: w.token });
    expect(after.status).toBe(before.status);
    expect(after.body).toEqual(before.body);
  });

  it('⭐ AC16 (CR1-P4) — findings on ANOTHER claim of the member (innocent AND guilty) ⇒ the photo and the page are STILL served (the conjunct is the drive\'s OWN claim)', async () => {
    const { w, token } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 'o.png' });
    const photoBefore = await photoOf(w, token);
    expect(photoBefore.statusCode).toBe(200);
    const pageBefore = await pageOf(w, token);
    expect(pageBefore.statusCode).toBe(200);
    await recordFinding(await seedOtherClaim(w), w.pariwarId, 'innocent');
    await recordFinding(await seedOtherClaim(w), w.pariwarId, 'guilty');
    const photoAfter = await photoOf(w, token);
    expect(photoAfter.statusCode).toBe(200);
    expect(photoAfter.rawPayload.equals(photoBefore.rawPayload)).toBe(true);
    const pageAfter = await pageOf(w, token);
    expect(pageAfter.statusCode).toBe(200);
    expect(pageAfter.json()).toEqual(pageBefore.json());
    // Control: the SAME helper on the drive's OWN claim does hide it (⇒ the other-claim rows were real findings).
    await recordFinding(w.claimCaseId, w.pariwarId, 'innocent');
    expectUnknownTokenAnswer(await photoOf(w, token), await unknownToken(w));
  });

  it('⭐ AC16 (CR1-P4) — a FLAG alone on the drive\'s claim (⛔ no finding) ⇒ the photo and the page are STILL served', async () => {
    const { w, token } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 'fl.png' });
    const photoBefore = await photoOf(w, token);
    expect(photoBefore.statusCode).toBe(200);
    expect((await pageOf(w, token)).statusCode).toBe(200);
    await recordFlag(w.claimCaseId, w.pariwarId);
    const [flag] = await rows<{ n: string }>(t, `SELECT count(*)::text AS n FROM claim_fraud_investigation_steps WHERE claim_case_id = $1 AND step = 'flagged'`, [w.claimCaseId]);
    expect(flag!.n).toBe('1');
    const photoAfter = await photoOf(w, token);
    expect(photoAfter.statusCode).toBe(200);
    expect(photoAfter.rawPayload.equals(photoBefore.rawPayload)).toBe(true);
    expect((await pageOf(w, token)).statusCode).toBe(200);
  });

  it('⭐ MP2 — only a drive in a state the PAGE shows serves its photo (`SAHYOG_VIVRAN_VISIBLE_POOL_STATES`); a `spawned` pool is the SAME empty 404', async () => {
    const { w, token } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 'p.png' });
    const unknown = await unknownToken(w);
    expect(poolDomain.SAHYOG_VIVRAN_VISIBLE_POOL_STATES).not.toContain('spawned');
    for (const state of poolDomain.SAHYOG_VIVRAN_VISIBLE_POOL_STATES) {
      await setPoolState(w.poolId, state);
      expect((await t.app.inject({ method: 'GET', url: PHOTO(w, token) })).statusCode, state).toBe(200);
    }
    await setPoolState(w.poolId, 'spawned');
    expectUnknownTokenAnswer(await t.app.inject({ method: 'GET', url: PHOTO(w, token) }), unknown);
  });

  it('⭐ AC4 — a STORAGE FAULT ⇒ the SAME empty 404 and exactly ONE `error` log (⛔ the object key is never logged)', async () => {
    const { w, token, objectKey } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 's.png' });
    const unknown = await unknownToken(w);
    const logs = captureLogs();
    const faulty = await createTestApp({ logStream: logs.stream });
    try {
      vi.spyOn(faulty.deps.memorialPhotoStorage, 'getBytes').mockRejectedValueOnce(new Error('storage unavailable'));
      expectUnknownTokenAnswer(await faulty.app.inject({ method: 'GET', url: PHOTO(w, token) }), unknown);
      const errors = logs.errors();
      expect(errors).toHaveLength(1);
      expect(String(errors[0]!['msg'])).toContain('memorial photo read failed');
      expect(JSON.stringify(errors[0])).not.toContain(objectKey);
    } finally {
      await teardown(faulty);
    }
  });

  it('⭐ AC4 — an image `sharp` REFUSES (corrupt bytes) ⇒ the SAME empty 404 and exactly ONE `error` log — and the same object, intact, was a 200', async () => {
    const { w, token, objectKey } = await approvedWith({ bytes: await smallPng(), contentType: 'image/png', filename: 'c.png' });
    const unknown = await unknownToken(w);
    const good = await t.deps.memorialPhotoStorage.getBytes(objectKey);
    const logs = captureLogs();
    const refusing = await createTestApp({ logStream: logs.stream });
    try {
      // Non-vacuity: this app serves the object while it is intact…
      await refusing.deps.memorialPhotoStorage.put(objectKey, good!, { contentType: 'image/png' });
      expect((await refusing.app.inject({ method: 'GET', url: PHOTO(w, token) })).statusCode).toBe(200);
      logs.clear();
      // …and the only change is the bytes.
      await refusing.deps.memorialPhotoStorage.put(objectKey, Buffer.from('this is not an image'), { contentType: 'image/png' });
      expectUnknownTokenAnswer(await refusing.app.inject({ method: 'GET', url: PHOTO(w, token) }), unknown);
      const errors = logs.errors();
      expect(errors).toHaveLength(1);
      expect(String(errors[0]!['msg'])).toContain('memorial photo re-encode failed');
    } finally {
      await teardown(refusing);
    }
  });

  it('⭐ R13 — a PNG with an ALPHA channel (stored through the ingest) is served with its transparent region WHITE, ⛔ black', async () => {
    const rgba = await sharp({ create: { width: 40, height: 40, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).png().toBuffer();
    expect((await sharp(rgba).metadata()).hasAlpha).toBe(true);
    const { w, token } = await approvedWith({ bytes: rgba, contentType: 'image/png', filename: 'a.png' });
    const r = await t.app.inject({ method: 'GET', url: PHOTO(w, token) });
    expect(r.statusCode).toBe(200);
    const { data } = await sharp(r.rawPayload).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(Math.min(...data.subarray(0, 3))).toBeGreaterThanOrEqual(250);
  });
});
