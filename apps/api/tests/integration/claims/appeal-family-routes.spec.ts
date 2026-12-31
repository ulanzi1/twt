// Story 6.43 — what a family writes and sends with its review, over HTTP (live DB): the app, the helpline, a paper by hand, who may read, darkening, a final no that
// waits, both sides for the next voter, the visit, and what ⛔ leaks (AC2 to AC13, AC16, AC17). Real refusals and reviews through the real writers; the files are
// real files. The table itself, races and each guard's own leg are the domain's (`appeal-family*.spec.ts`).

import { randomUUID } from 'node:crypto';
import { Writable } from 'node:stream';

import { APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT, LAPSE_EXCEPTION_STEP_UP_CONTEXT, type AdminAppealCaseResponse, type AppealFamilyResponse, type MemberClaimStatusResponse } from '@twt/contracts';
import { member as memberDomain, encryption } from '@twt/domain';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { FILE_REFUSED_MESSAGE } from '../../../src/lib/scan-upload.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { deleteClaimPapersAfterErasure } from '../../../src/modules/claims/claim-paper-erasure.js';
import { decryptFindingField } from '../../../src/modules/claims/nominee-finding-crypto.js';
import { encryptKycField } from '../../../src/modules/kyc/kyc-crypto.js';
import { buildServer } from '../../../src/server.js';
import { inScope } from '../_death-report-fixture.js';
import { expectScannedBeforeStored, saidBy, withScan } from '../_safety-scan.js';
import { hasDatabase } from '../_setup.js';
import { lapsedFeeWorld, type LapsedFeeWorld } from './_lapsed-fee-world.js';
import { createNomineeFindingHarness, errCode, type Harness, type Json, type Staff, type World } from './_nominee-finding-world.js';

const WORDS = 'ZZ-WORDS हमें लगता है कि यह भूल थी';
const MEMBER_NAME = 'ZZ-Mahesh Kumar';

function multipart(bytes: Uint8Array, contentType: string): { body: Buffer; ct: string } {
  const boundary = `----twt${randomUUID().replace(/-/g, '')}`;
  const head = Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="ZZ-FILE-NAME.jpg"\r\nContent-Type: ${contentType}\r\n\r\n`);
  return { body: Buffer.concat([head, Buffer.from(bytes), Buffer.from(`\r\n--${boundary}--\r\n`)]), ct: `multipart/form-data; boundary=${boundary}` };
}
/** A one-page PDF whose digits are real text. */
function pdf(text = '1234 5678 9012'): Uint8Array {
  const content = `BT /F1 24 Tf 40 120 Td (${text}) Tj ET`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Count 1 /Kids [4 0 R] >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 400 200] /Contents 5 0 R /Resources << /Font << /F1 3 0 R >> >> >>', `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let out = '%PDF-1.4\n';
  const at = objects.map((o, i) => { const start = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return start; });
  const table = out.length;
  out += `xref\n0 6\n0000000000 65535 f \n${at.map((a) => `${String(a).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`;
  return new Uint8Array(Buffer.from(out, 'latin1'));
}

describe.skipIf(!hasDatabase)('Story 6.43 — what a family sends with its review, over HTTP (live DB)', { timeout: 90_000 }, () => {
  let h: Harness;
  let l: LapsedFeeWorld;
  let jpeg: Uint8Array;
  const log: string[] = [];
  let realDelete: Harness['td']['claimDocumentStorage']['delete'];
  let realPut: Harness['td']['claimDocumentStorage']['put'];

  beforeAll(async () => {
    h = await createNomineeFindingHarness({ logStream: new Writable({ write: (chunk, _e, done) => { log.push(String(chunk)); done(); } }) });
    l = lapsedFeeWorld(h);
    realDelete = h.td.claimDocumentStorage.delete;
    realPut = h.td.claimDocumentStorage.put;
    jpeg = new Uint8Array(
      await sharp({ create: { width: 200, height: 100, channels: 3, background: '#ff8800' } })
        .withExif({ IFD0: { Copyright: 'ZZ-EXIF' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '25/1 35/1 0/1' } })
        .jpeg()
        .toBuffer(),
    );
  });
  /** The code counters are shared by every spec on the database: give back what this file spent (6.41's `giveBack`). */
  const giveBack = () =>
    h.td.pool.query(
      `WITH mine AS (DELETE FROM otp_rate_buckets WHERE phone_key LIKE 'helpline-code%' RETURNING bucket_epoch, count),
            spent AS (SELECT bucket_epoch, sum(count)::int AS n FROM mine GROUP BY bucket_epoch)
       UPDATE otp_rate_buckets g SET count = g.count - spent.n FROM spent WHERE g.phone_key = '__global__' AND g.bucket_epoch = spent.bucket_epoch`,
    );
  afterEach(async () => {
    h.td.claimDocumentStorage.delete = realDelete;
    h.td.claimDocumentStorage.put = realPut;
    await giveBack();
  });
  afterAll(async () => {
    await l.cleanUp();
    await h.close();
  });

  // ── The acts ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const url = (w: World, rest = '') => `${h.claimUrl(w)}/appeal/family${rest}`;
  /** `status` is the family's read (Story 6.44); its ask and what it sends go to `appeal`, `appeal/words` and `appeal/papers`. */
  const asMember = (w: World, method: 'GET' | 'POST', path: string, payload?: Json | Buffer, ct?: string, memberId = w.memberId) =>
    h.app.inject({
      method, url: `/api/v1/member/claims/${w.claimCaseId}/${path}`, ...(payload === undefined ? {} : { payload }),
      headers: { origin: 'http://localhost:3001', ...(ct ? { 'content-type': ct } : {}), authorization: `Bearer ${signAccessToken(h.app, { memberId, pariwarId: w.pariwarId, deviceId: 'test-device' }, 900_000)}` },
    });
  const words = (w: World, text = WORDS, statement_id = randomUUID()) => asMember(w, 'POST', 'appeal/words', { statement_id, text });
  const memberPaper = (w: World, bytes: Uint8Array = jpeg, type = 'image/jpeg', id = randomUUID()) => {
    const { body, ct } = multipart(bytes, type);
    return asMember(w, 'POST', `appeal/papers?paper_id=${id}`, body, ct);
  };
  const staffPaper = (a: Staff, w: World, bytes: Uint8Array = jpeg, type = 'image/jpeg', id = randomUUID()) => {
    const { body, ct } = multipart(bytes, type);
    return a.client.inject({ method: 'POST', url: url(w, `/papers?paper_id=${id}`), payload: body, headers: { 'content-type': ct } });
  };
  const status = async (w: World) => (await asMember(w, 'GET', 'status')).json() as MemberClaimStatusResponse;
  const family = async (a: Staff, w: World) => {
    const res = await h.get(a, url(w));
    expect(res.statusCode, res.body).toBe(200);
    expect(res.headers['cache-control']).toBe('no-store');
    return res.json() as AppealFamilyResponse;
  };
  const caseOf = async (a: Staff, w: World) => (await h.get(a, `${h.claimUrl(w)}/appeal`)).json() as AdminAppealCaseResponse;
  const stage1 = async (a: Staff, w: World, decision: 'reversed' | 'advance') => {
    const res = await h.post(a, `${h.claimUrl(w)}/appeal/stage1`, { decision, rationale: 'ZZ-S1', ...(decision === 'reversed' ? { disposition_category: 'procedural_correction' } : {}) });
    expect(res.statusCode, res.body).toBe(201);
  };
  const saved = async (res: Promise<{ statusCode: number; body: string }>, code = 201) => {
    const r = await res;
    expect(r.statusCode, r.body).toBe(code);
  };
  const stored = () => [...h.td.claimDocumentStorage.store.entries()].filter(([k]) => k.includes('/appeal/'));
  const storedFor = (w: World) => stored().filter(([k]) => k.includes(w.claimCaseId.toLowerCase()));

  /** A claim refused by `da` for an ordinary reason, its review asked for by the helpline, appeals switched on. */
  async function reviewed(opts: { cleared?: boolean; name?: boolean } = {}) {
    const w = await h.world(1);
    if (opts.cleared !== false) await l.clearLegalReview(w);
    if (opts.name) {
      await h.td.pool.query(
        `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified, identity_verified_at)
         VALUES ($1, $2, $3, 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false, now())`,
        [w.memberId, w.pariwarId, await encryptKycField(MEMBER_NAME, w.pariwarId, h.deps.encryption)],
      );
    }
    const [da, da2, pa, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['pariwar_admin']), await h.staff(w, ['helpline_operator'])];
    await saved(l.deny(da, w, 'concealment_flag_uphold'));
    await saved(l.appeal(op, w));
    return { w, da, da2, pa, op };
  }

  it.each(['app', 'staff'] as const)('⭐ Story 7.23 — the safety scan stands between a paper for a review and the store (%s)', async (by) => {
    const { w, da2 } = await reviewed();
    if (by === 'app') await h.td.pool.query(`UPDATE claims SET intake_channels = '{helpline,member_app}' WHERE claim_case_id = $1`, [w.claimCaseId]);
    const id = randomUUID();
    await expectScannedBeforeStored({
      deps: h.deps,
      auditSink: h.td.auditSink,
      store: h.td.claimDocumentStorage,
      send: () => saidBy(by === 'app' ? memberPaper(w, jpeg, 'image/jpeg', id) : staffPaper(da2, w, jpeg, 'image/jpeg', id)),
      traces: async () => (await h.td.pool.query('SELECT 1 FROM claim_appeal_papers WHERE claim_case_id = $1', [w.claimCaseId])).rowCount,
      refused: { status: 415, code: 'appeal.paper_refused', message: FILE_REFUSED_MESSAGE },
      at: `claim:${w.claimCaseId}:upload:appeal_paper`,
      clean: 201,
    });
    // Its own line for a refused paper is written too.
    const own = h.audits(by === 'app' ? 'member_claim.appeal_family_rejected' : 'admin_appeal.family_rejected', w).filter((e) => (e.context as Json).act === 'paper');
    expect(own.map((e) => (e.context as Json).reason)).toEqual([...new Array<string>(3).fill('appeal.paper_refused'), ...new Array<string>(2).fill('upload.scanner_unavailable')]);
  });

  it('⭐ Story 7.23 — the darkened copy is the server’s own: it is not scanned, and it is stored while the scanner is down', async () => {
    const { w, da2 } = await reviewed();
    const id = randomUUID();
    await saved(staffPaper(da2, w, jpeg, 'image/jpeg', id));
    const scan = vi.fn(() => Promise.reject(new Error('down')));
    const res = await withScan(h.deps, scan, () => h.post(da2, url(w, `/papers/${id}/darken`), { boxes: [{ page: 1, x: 0, y: 0, w: 0.5, h: 0.5 }], darkened_at: null }));
    expect(res.statusCode, res.body).toBe(200);
    expect(scan).not.toHaveBeenCalled();
  });

  // ── AC1, AC2, AC12 — the app ────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC1, AC2, AC12 — the app: nothing before a review; then words and papers, each once; the date is the app’s own; ⛔ anything after the end', async () => {
    const w = await h.world(1);
    await l.clearLegalReview(w);
    const [da, da2, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['district_admin']), await h.staff(w, ['helpline_operator'])];
    await saved(l.deny(da, w, 'concealment_flag_uphold'));
    expect((await status(w)).family).toBeNull();
    expect(errCode(await words(w))).toBe('appeal.no_journey');
    await saved(asMember(w, 'POST', 'appeal', {})); // the same route, the same empty body
    expect((await status(w)).family).toEqual({ may_send_words: true, may_send_paper: true, last_sent_at: null });

    const id = randomUUID();
    const first = await words(w, WORDS, id);
    expect(first.statusCode, first.body).toBe(201);
    const again = await words(w, WORDS, id.toUpperCase() as typeof id);
    expect([again.statusCode, again.json()]).toEqual([200, { ...(first.json() as Json), replayed: true }]);
    expect((await status(w)).family!.last_sent_at).toBe((first.json() as Json).saved_at);
    const paperId = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', paperId));
    await saved(memberPaper(w, jpeg, 'image/jpeg', paperId), 200);
    expect(storedFor(w)).toHaveLength(1); // the second press left ⛔ second file

    // Another member's phone, and a claim that is not there: the same 404.
    const other = await h.world(1);
    for (const res of [await asMember(w, 'POST', 'appeal/words', { statement_id: randomUUID(), text: 'x' }, undefined, other.memberId), await asMember({ ...w, claimCaseId: randomUUID() }, 'POST', 'appeal/words', { statement_id: randomUUID(), text: 'x' })]) {
      expect([res.statusCode, errCode(res)]).toEqual([404, 'claim.not_found']);
    }
    for (let i = 1; i < 10; i += 1) await saved(words(w, `ZZ-${i}`));
    expect(errCode(await words(w))).toBe('appeal.family_full');
    expect((await status(w)).family).toMatchObject({ may_send_words: false, may_send_paper: true });
    // The helpline's count is its own; what it writes ⛔ moves the app's date.
    const appDate = (await status(w)).family!.last_sent_at;
    await saved(staffPaper(da2, w));
    expect((await status(w)).family!.last_sent_at).toBe(appDate);
    expect((await h.get(op, url(w))).statusCode).toBe(403);

    await stage1(da2, w, 'reversed');
    expect((await status(w)).family).toBeNull();
    const files = storedFor(w).length;
    for (const res of [await words(w), await memberPaper(w)]) expect([res.statusCode, errCode(res)]).toEqual([409, 'appeal.review_finished']);
    await saved(words(w, WORDS, id), 200); // the lost answer, asked for after the end
    await saved(memberPaper(w, jpeg, 'image/jpeg', paperId), 200);
    expect(storedFor(w)).toHaveLength(files);
  });

  it('AC2 — the app’s limit counts per ACCOUNT, ⛔ per address', async () => {
    const [{ w }, { w: other }] = [await reviewed(), await reviewed()];
    const app = await buildServer({ ...h.deps, config: { ...h.deps.config, writeRateMax: 2 } });
    try {
      const send = (x: World) =>
        app.inject({
          method: 'POST', url: `/api/v1/member/claims/${x.claimCaseId}/appeal/words`, payload: { statement_id: randomUUID(), text: 'x' },
          headers: { origin: 'http://localhost:3001', authorization: `Bearer ${signAccessToken(app, { memberId: x.memberId, pariwarId: x.pariwarId, deviceId: 'test-device' }, 900_000)}` },
        });
      expect([(await send(w)).statusCode, (await send(w)).statusCode, (await send(w)).statusCode]).toEqual([201, 201, 429]);
      expect((await send(other)).statusCode).toBe(201); // the same address, another account
    } finally {
      await app.close();
    }
  });

  it('AC9 — the file is what its bytes say: a PDF renamed .jpg, an empty one, another kind, one too large and a broken photo are refused before anything is stored; ⛔ a place in a stored photo', async () => {
    const { w, da2 } = await reviewed();
    const png = new Uint8Array(await sharp(jpeg).png().toBuffer());
    for (const [why, bytes, type, code, http] of [
      ['a PDF renamed', pdf(), 'image/jpeg', 'appeal.paper_not_readable', 415],
      ['a photo renamed', jpeg, 'application/pdf', 'appeal.paper_not_readable', 415],
      ['a PNG called a JPEG', png, 'image/jpeg', 'appeal.paper_not_readable', 415],
      ['empty', new Uint8Array(), 'application/pdf', 'appeal.paper_not_readable', 415],
      ['another kind', new TextEncoder().encode('hello'), 'text/plain', 'appeal.paper_not_readable', 415],
      ['cut short', jpeg.subarray(0, jpeg.length - 20), 'image/jpeg', 'appeal.paper_not_readable', 415],
      ['too large', new Uint8Array(10 * 1024 * 1024 + 1).fill(0x25), 'application/pdf', 'appeal.paper_too_large', 413],
    ] as const) {
      for (const send of [() => memberPaper(w, bytes, type), () => staffPaper(da2, w, bytes, type)]) {
        const res = await send();
        expect([res.statusCode, errCode(res)], why).toEqual([http, code]);
      }
    }
    expect(storedFor(w)).toEqual([]);
    expect(h.audits('member_claim.appeal_family_rejected', w).map((e) => (e.context as Json).reason)).toEqual([
      'not_what_it_says', 'not_what_it_says', 'not_what_it_says', 'empty', 'unsupported_media_type', 'photo_unreadable', 'too_large',
    ].map((r, i) => (i < 1 ? 'photo_type' : r)));
    expect(h.audits('admin_appeal.family_rejected', w)).toHaveLength(7);

    expect(Buffer.from(jpeg).includes('ZZ-EXIF')).toBe(true);
    await saved(memberPaper(w));
    await saved(staffPaper(da2, w, png, 'image/png'));
    await saved(memberPaper(w, pdf(), 'application/pdf'));
    const files = storedFor(w);
    expect(files.map(([, f]) => f.contentType).sort()).toEqual(['application/pdf', 'image/jpeg', 'image/png']);
    for (const [key, f] of files) {
      expect((await (f.contentType === 'application/pdf' ? Promise.resolve({ exif: undefined }) : sharp(f.bytes).metadata())).exif).toBeUndefined();
      expect(key).not.toContain('ZZ-FILE-NAME');
    }
  });

  it('AC9 — storage that fails before the row leaves ⛔ row; a COMMIT whose answer is lost keeps the file', async () => {
    const { w } = await reviewed();
    const rows = async () => Number((await h.td.pool.query('SELECT count(*) AS n FROM claim_appeal_papers WHERE claim_case_id = $1', [w.claimCaseId])).rows[0].n);
    h.td.claimDocumentStorage.put = () => Promise.reject(new Error('ZZ-STORAGE down'));
    const down = await memberPaper(w);
    expect([down.statusCode, errCode(down)]).toEqual([503, 'appeal.paper_storage_unavailable']);
    expect([await rows(), storedFor(w).length]).toEqual([0, 0]);
    h.td.claimDocumentStorage.put = realPut;

    const connect = h.deps.pool.connect.bind(h.deps.pool);
    let commits = 0;
    (h.deps.pool as { connect: unknown }).connect = async (cb?: Parameters<typeof connect>[0]) => {
      if (cb !== undefined) return connect(cb);
      const client = await connect();
      const query = client.query.bind(client);
      (client as { query: unknown }).query = async (...args: Parameters<typeof query>) => {
        const out = await query(...args);
        // The act's own second COMMIT (the first is the check before the file): it LANDS, and its answer is lost.
        if (args[0] === 'COMMIT' && (commits += 1) === 2) throw new Error('connection lost');
        return out;
      };
      const release = client.release.bind(client);
      client.release = ((e?: boolean | Error) => { delete (client as { query?: unknown }).query; delete (client as { release?: unknown }).release; release(e); }) as typeof client.release;
      return client;
    };
    try {
      expect((await memberPaper(w)).statusCode).toBe(500);
    } finally {
      delete (h.deps.pool as { connect?: unknown }).connect;
    }
    expect([await rows(), storedFor(w).length]).toEqual([1, 1]);
  });

  it('AC2, AC9 — the same press twice at the same moment: both pass the first check and store a file; one row, and only ITS file is left', async () => {
    const { w } = await reviewed();
    const paperId = randomUUID();
    let waiting = 0;
    let bothHere: () => void = () => undefined;
    const both = new Promise<void>((resolve) => { bothHere = resolve; });
    h.td.claimDocumentStorage.put = async (...args: Parameters<Harness['td']['claimDocumentStorage']['put']>) => {
      if ((waiting += 1) === 2) bothHere();
      await both;
      return realPut(...args);
    };
    const codes = (await Promise.all([memberPaper(w, jpeg, 'image/jpeg', paperId), memberPaper(w, jpeg, 'image/jpeg', paperId)])).map((r) => r.statusCode);
    expect(codes.sort()).toEqual([200, 201]);
    expect(storedFor(w)).toHaveLength(1);
    // …and it is the row's own: a reader opens it.
    const { rows } = await h.td.pool.query<{ k: string }>('SELECT object_key_ciphertext AS k FROM claim_appeal_papers WHERE claim_case_id = $1', [w.claimCaseId]);
    expect(rows).toHaveLength(1);
    expect(await decryptFindingField(rows[0]!.k, encryption.CLAIM_APPEAL_FAMILY_FIELD_CLASS, w.pariwarId, h.deps.encryption)).toBe(storedFor(w)[0]![0]);
  });

  // ── AC4 to AC7 — reading ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC4, AC13 — a reader opens the words and each paper by its own link, each recorded; everybody else is told so, and only whether and when', async () => {
    const { w, da2, pa, op } = await reviewed({ name: true });
    const [sa, trustee, verifier, elsewhere] = [await h.staff(w, ['super_admin']), await h.staff(w, ['trustee_panel']), await h.staff(w, ['verifier']), await h.staff(w, ['district_admin'], 'D-elsewhere')];
    expect(await family(da2, w)).toEqual({ access: 'readable', family_sent_at: null, statements: [], papers: [] });
    await saved(words(w));
    const paperId = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', paperId));
    const got = await family(da2, w);
    expect(got).toMatchObject({
      access: 'readable',
      statements: [{ text: { state: 'readable', value: WORDS }, channel: 'member_app', recorded_by_display: null }],
      papers: [{ paper_id: paperId, content_type: 'image/jpeg', channel: 'member_app', uploaded_by_display: null, darkened: null, original_waiting: false }],
    });
    expect(got.family_sent_at).toBe(got.papers[0]!.uploaded_at);
    expect((await family(sa, w)).access).toBe('readable');
    // Hold a key, ⛔ this step: told that something was sent and when, ⛔ more.
    for (const a of [pa, trustee]) expect(await family(a, w)).toEqual({ access: 'not_a_reader', family_sent_at: got.family_sent_at, statements: [], papers: [] });

    const link = await h.get(da2, url(w, `/papers/${paperId}`));
    expect(link.json()).toMatchObject({ content_type: 'image/jpeg', expires_in_seconds: 120, signed_url: expect.stringContaining('ttl=120') });
    expect(link.headers['cache-control']).toBe('no-store');
    const page = await h.get(da2, url(w, `/papers/${paperId}/pages/1`));
    expect(page.json()).toMatchObject({ page: 1, pages: 1, width: 200, height: 100, darkened_at: null, picture: expect.stringMatching(/^data:image\/jpeg;base64,/) });
    expect((await h.get(da2, url(w, `/papers/${paperId}/pages/2`))).statusCode).toBe(404);
    expect((await h.get(da2, url(w, `/papers/${randomUUID()}`))).statusCode).toBe(404);
    const box = { boxes: [{ page: 1, x: 0, y: 0, w: 0.5, h: 0.5 }], darkened_at: null };
    for (const res of [await h.get(pa, url(w, `/papers/${paperId}`)), await h.get(pa, url(w, `/papers/${paperId}/pages/1`)), await h.post(pa, url(w, `/papers/${paperId}/darken`), box)]) {
      expect([res.statusCode, errCode(res)]).toEqual([403, 'appeal.family_not_reader']);
    }
    // ⛔ A key for the page at all: one denial line each, under the review key; ⛔ one for a holder.
    const denials = (a: Staff) => h.td.auditSink.ofType('authz.denied').filter((e) => e.actorId === a.userId);
    for (const a of [op, verifier, elsewhere]) {
      expect((await h.get(a, url(w))).statusCode).toBe(403);
      expect(denials(a).map((e) => (e.context as Json).permissionKey)).toEqual(['claim.appeal_review']);
    }
    for (const a of [da2, pa, trustee, sa]) expect(denials(a)).toEqual([]);
    expect(h.audits('admin_appeal.family_read', w).map((e) => (e.context as Json).access)).toEqual(['readable', 'readable', 'readable', 'not_a_reader', 'not_a_reader']);
    expect(h.audits('admin_appeal.family_paper_read', w).map((e) => e.context)).toEqual([{ claim_case_id: w.claimCaseId, paper_id: paperId }, { claim_case_id: w.claimCaseId, paper_id: paperId, page: 1 }]);
    // A stranger from another Pariwar.
    const stranger = await h.staff({ pariwarId: (await h.world(1)).pariwarId, district: 'X' }, ['pariwar_admin']);
    expect((await h.get(stranger, url(w))).statusCode).toBe(404);
  });

  it('⭐ AC5, AC6 — whoever refused: every answer is the same BYTES with nothing, one text, or ten papers sent; everybody else gets the date', async () => {
    const lists = (w: World) => ['for_you', 'others'].map((part) => `/api/v1/p/${w.pariwarId}/admin/claims/appeal/cases?part=${part}`);
    const bodies = async (a: Staff, w: World, extra: string[] = []) => {
      const out: string[] = [];
      for (const u of [url(w), `${h.claimUrl(w)}/appeal`, ...lists(w), ...extra]) {
        const res = await h.get(a, u);
        out.push(`${res.statusCode} ${res.body.replace(/"elapsed_days":\d+/g, '')}`);
      }
      return out;
    };
    const auditOf = (a: Staff, w: World) => h.audits('admin_appeal.family_read', w).filter((e) => e.actorId === a.userId).map((e) => JSON.stringify(e.context));
    const { w, da, da2, pa } = await reviewed();
    const before = await bodies(da, w);
    expect(before[0]).toContain('"access":"refused_before","family_sent_at":null');
    await saved(words(w));
    expect(await bodies(da, w)).toEqual(before);
    for (let i = 0; i < 10; i += 1) await saved(staffPaper(da2, w));
    expect(await bodies(da, w)).toEqual(before);
    expect(new Set(auditOf(da, w)).size).toBe(1);
    const sentAt = (await family(da2, w)).family_sent_at;
    expect(sentAt).not.toBeNull();
    const row = async (a: Staff, part: number) => ((await h.get(a, lists(w)[part]!)).json() as { items: Json[] }).items.map((i) => i.family_sent_at);
    expect([await row(da2, 0), await row(pa, 1), await row(da, 1)]).toEqual([[sentAt], [sentAt], [null]]);

    // The final voter who refused it, once the review is won: the final-vote card and the R9 case too.
    const fin = await h.world(1);
    await l.clearLegalReview(fin);
    const [dao, dar, voter, other] = [await h.staff(fin, ['district_admin']), await h.staff(fin, ['district_admin']), await h.staff(fin, ['pariwar_admin']), await h.staff(fin, ['pariwar_admin'])];
    await saved(h.approve(dao, fin));
    await saved(l.vote(voter, fin, { action: 'deny', reason_code: 'documents_insufficient', rationale: 'ZZ-FINAL' }));
    await saved(asMember(fin, 'POST', 'appeal', {}));
    const silent = await bodies(voter, fin);
    await saved(words(fin));
    expect(await bodies(voter, fin)).toEqual(silent);
    await stage1(dar, fin, 'reversed');
    const cards = [`/api/v1/p/${fin.pariwarId}/admin/cycle-freeze/pending`, `/api/v1/p/${fin.pariwarId}/admin/r9-voting/${fin.claimCaseId}`];
    const card = async (a: Staff) => {
      const [freeze, r9] = [(await h.get(a, cards[0]!)).json() as { ready_to_freeze: Json[] }, (await h.get(a, cards[1]!)).json() as Json];
      const mine = freeze.ready_to_freeze.find((c) => c.claim_case_id === fin.claimCaseId)!;
      return [mine, r9].map((c) => ({ after_won_appeal: c.after_won_appeal, family_sent_at: c.family_sent_at }));
    };
    const when = (await family(other, fin)).family_sent_at;
    expect(await card(voter)).toEqual([{ after_won_appeal: true, family_sent_at: null }, { after_won_appeal: true, family_sent_at: null }]);
    expect(await card(other)).toEqual([{ after_won_appeal: true, family_sent_at: when }, { after_won_appeal: true, family_sent_at: when }]);
    expect((await family(voter, fin)).access).toBe('refused_before');
    expect((await family(other, fin)).statements).toHaveLength(1);
    // AC7 — after the vote nobody.
    await saved(l.vote(other, fin));
    for (const a of [other, dar]) expect(await family(a, fin)).toEqual({ access: 'not_a_reader', family_sent_at: when, statements: [], papers: [] });
  });

  it('AC4 — switched off: S6 for a reader; the refuser’s sentence stays; a family may still send, and a paper may still be taken in', async () => {
    const { w, da, da2 } = await reviewed({ cleared: false });
    await saved(words(w));
    await saved(staffPaper(da2, w));
    expect(await family(da2, w)).toMatchObject({ access: 'switched_off', statements: [], papers: [], family_sent_at: expect.any(String) });
    expect(await family(da, w)).toEqual({ access: 'refused_before', family_sent_at: null, statements: [], papers: [] });
    expect((await caseOf(da2, w)).viewer).toMatchObject({ may_review: false, may_see_paper_form: true });
  });

  // ── AC3 — the helpline ──────────────────────────────────────────────────────────────────────────────────────────────────────────────
  describe('AC3 — told by phone, after the claimant’s code', () => {
    const code = (op: Staff, w: World) => h.post(op, url(w, '/words/code'), { locale: 'hi' });
    const save = (op: Staff, w: World, c: string, id = randomUUID(), text = WORDS) => h.post(op, url(w, '/words'), { statement_id: id, text, code: c });
    const last = () => h.td.stepUpDelivery.deliveries.at(-1)!.code;
    const wrong = (c: string) => (c === '000000' ? '000001' : '000000');
    const rows = async (w: World) => (await h.td.pool.query('SELECT channel, recorded_by_actor_id AS by FROM claim_appeal_statements WHERE claim_case_id = $1', [w.claimCaseId])).rows;

    it('⭐ a right code saves the words; a wrong, a spent and another purpose’s code save nothing; the same save repeated needs ⛔ new code; the operator never reads them', async () => {
      const { w, op, da2 } = await reviewed();
      const sent = await code(op, w);
      expect([sent.statusCode, sent.json()], sent.body).toEqual([200, { sent: true, mobile_masked: expect.stringMatching(/1111$/) }]);
      const first = last();
      const id = randomUUID();
      expect((await save(op, w, wrong(first), id)).json()).toEqual({ verified: false });
      expect(await rows(w)).toEqual([]);
      const ok = await save(op, w, first, id);
      expect([ok.statusCode, ok.json()]).toEqual([201, { verified: true }]);
      expect(await rows(w)).toEqual([{ channel: 'helpline', by: op.userId }]);
      const again = await save(op, w, wrong(first), id); // the lost answer: ⛔ code is checked, nothing is saved twice
      expect([again.statusCode, again.json()]).toEqual([200, { verified: true }]);
      expect((await save(op, w, first)).json()).toEqual({ verified: false }); // spent
      await giveBack(); // five tries for one claim in fifteen minutes, whatever they are for
      // A code for a REASON saves ⛔ words, and the reverse.
      const reason = `${h.claimUrl(w)}/refusal-reason`;
      expect((await h.post(op, `${reason}/code`, { locale: 'hi' })).statusCode).toBe(200);
      expect((await save(op, w, last())).json()).toEqual({ verified: false });
      await code(op, w);
      expect((await h.post(op, `${reason}/verify`, { code: last() })).json()).toEqual({ verified: false });
      expect(await rows(w)).toHaveLength(1);
      expect(h.audits('helpline_claim.appeal_words_added', w)).toHaveLength(1);
      expect((await h.get(op, url(w))).statusCode).toBe(403);
      expect((await family(da2, w)).statements).toEqual([expect.objectContaining({ channel: 'helpline', recorded_by_display: expect.stringContaining('helpline_operator') })]);
    });

    it('nobody to send a code to ⇒ `sent: false`, and ⛔ a save; ⛔ before a review and ⛔ after it; ⛔ somebody without the key', async () => {
      const { w, op, da2 } = await reviewed();
      await h.td.pool.query('DELETE FROM claim_contact_nominees WHERE claim_case_id = $1', [w.claimCaseId]);
      await h.td.pool.query('DELETE FROM claim_contacts WHERE claim_case_id = $1', [w.claimCaseId]);
      expect((await code(op, w)).json()).toEqual({ sent: false, mobile_masked: null });
      expect((await save(op, w, '123456')).json()).toEqual({ verified: false });
      expect((await code(da2, w)).statusCode).toBe(403);
      await stage1(da2, w, 'reversed');
      for (const res of [await code(op, w), await save(op, w, '123456')]) expect(errCode(res)).toBe('appeal.review_finished');
      expect(await rows(w)).toEqual([]);
      const fresh = await h.world(1);
      expect(errCode(await code(await h.staff(fresh, ['helpline_operator']), fresh))).toBe('appeal.no_journey');
    });

    it('the helpline’s ten are used ⇒ ⛔ a text is sent for words that cannot be saved', async () => {
      const { w, op } = await reviewed();
      await code(op, w);
      expect((await save(op, w, last())).statusCode).toBe(201);
      await h.td.pool.query(
        `INSERT INTO claim_appeal_statements (statement_id, appeal_id, claim_case_id, pariwar_id, deceased_member_id, family_words_ciphertext, channel, recorded_by_actor_id, recorded_by_display)
         SELECT gen_random_uuid(), appeal_id, claim_case_id, pariwar_id, deceased_member_id, family_words_ciphertext, channel, recorded_by_actor_id, recorded_by_display
           FROM claim_appeal_statements, generate_series(1, 9) WHERE claim_case_id = $1`,
        [w.claimCaseId],
      );
      const sent = h.td.stepUpDelivery.deliveries.length;
      expect(errCode(await code(op, w))).toBe('appeal.family_full');
      expect(h.td.stepUpDelivery.deliveries).toHaveLength(sent);
    });

    it('a claimant raised or found to have taken part is nobody: ⛔ a code, and the code sent before saves ⛔ words', async () => {
      const w = await h.world(2);
      const people = { op: await h.staff(w, ['helpline_operator']), da: await h.staff(w, ['district_admin']), trustee: await h.staff(w, ['trustee_panel']) };
      await saved(l.deny(people.da, w, 'concealment_flag_uphold'));
      await saved(l.appeal(people.op, w));
      expect((await code(people.op, w)).json()).toMatchObject({ sent: true });
      const sentCode = last();
      await h.foundAndUpheld({ ...w, claimCaseId: await h.anotherClaim(w) }, people, 1);
      expect((await save(people.op, w, sentCode)).json()).toEqual({ verified: false });
      expect((await code(people.op, w)).json()).toEqual({ sent: false, mobile_masked: null });
      expect(await rows(w)).toEqual([]);
    });

    it('a refusal on suspicion, whose review is asked for ONLY through the helpline, works like any other', async () => {
      const w = await h.world(1);
      const [da, op] = [await h.staff(w, ['district_admin']), await h.staff(w, ['helpline_operator'])];
      await saved(l.deny(da, w, 'concealment_flag_uphold'));
      await h.td.pool.query(`UPDATE claim_verifier_decisions SET reason_code = 'post_death_nominee_change' WHERE claim_case_id = $1 AND superseded_at IS NULL`, [w.claimCaseId]);
      expect(errCode(await asMember(w, 'POST', 'appeal', {}))).toBe('appeal.suspicion_refusal_via_helpline');
      await saved(l.appeal(op, w));
      expect((await code(op, w)).json()).toMatchObject({ sent: true });
      expect((await save(op, w, last())).statusCode).toBe(201);
      expect((await status(w)).family).toMatchObject({ may_send_words: true });
    });
  });

  // ── AC8 — a paper by hand ───────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC8 — who takes it: the names, whether it is you, the member’s name for the review key only, and whether the app can open the claim', async () => {
    const { w, da, da2, pa, op } = await reviewed({ name: true });
    const sa = await h.staff(w, ['super_admin']);
    const ask = async (a: Staff) => (await h.get(a, url(w, '/receivers'))).json() as Json;
    const name = (await h.td.pool.query<{ n: string }>('SELECT display_name AS n FROM users WHERE id = $1', [da2.userId])).rows[0]!.n;
    const names = [{ display: name, office: 'district_admin' }];
    const member_name = { state: 'readable', value: MEMBER_NAME };
    expect(await ask(da2)).toEqual({ names, you: 'can', can_send_in_app: false, member_name });
    expect(await ask(da)).toEqual({ names, you: 'refused', can_send_in_app: false, member_name });
    expect(await ask(sa)).toEqual({ names, you: 'not_on_the_list', can_send_in_app: false, member_name });
    expect(await ask(op)).toEqual({ names, you: 'not_on_the_list', can_send_in_app: false, member_name: null });
    await h.td.pool.query(`UPDATE claims SET intake_channels = '{helpline,member_app}' WHERE claim_case_id = $1`, [w.claimCaseId]);
    expect(await ask(op)).toMatchObject({ can_send_in_app: true });
    // A Pariwar Admin is shown ⛔ form, may ⛔ ask, and opening the appeal writes ⛔ denial line for them.
    const denied = () => h.td.auditSink.ofType('authz.denied').filter((e) => e.actorId === pa.userId).length;
    expect((await caseOf(pa, w)).viewer.may_see_paper_form).toBe(false);
    expect(denied()).toBe(0);
    expect((await h.get(pa, url(w, '/receivers'))).statusCode).toBe(403);

    for (const [a, http, code_] of [[da, 409, 'appeal.paper_receiver_refused'], [sa, 403, 'appeal.not_a_paper_receiver']] as const) {
      const res = await staffPaper(a, w);
      expect([res.statusCode, errCode(res)]).toEqual([http, code_]);
    }
    expect(storedFor(w)).toEqual([]);
    const id = randomUUID();
    await saved(staffPaper(da2, w, jpeg, 'image/jpeg', id));
    await saved(staffPaper(da2, w, jpeg, 'image/jpeg', id), 200);
    expect(h.audits('admin_appeal.family_paper_taken_in', w)).toHaveLength(1);
    expect((await family(da2, w)).papers).toEqual([expect.objectContaining({ channel: 'staff', uploaded_by_display: name })]);

    // The district's ONLY District Admin refused: the Super Admin, by office.
    await h.td.pool.query(`UPDATE users SET status = 'disabled' WHERE id = $1`, [da2.userId]);
    expect(await ask(sa)).toMatchObject({ you: 'can', names: [{ office: 'super_admin' }] });
    await saved(staffPaper(sa, w));
    await stage1(sa, w, 'reversed');
    expect(errCode(await h.get(da, url(w, '/receivers')))).toBe('appeal.review_finished');
    expect((await caseOf(sa, w)).viewer.may_see_paper_form).toBe(false);
  });

  // ── AC10 — darkening ────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('⭐ AC10 — a PDF and a photo darkened: the stored file is black there and has ⛔ text; the original is gone; every reader opens the new one; a second time; two readers at once', async () => {
    const { w, da2 } = await reviewed();
    const sa = await h.staff(w, ['super_admin']);
    const id = randomUUID();
    await saved(memberPaper(w, pdf(), 'application/pdf', id));
    const oldKey = storedFor(w)[0]![0];
    const at = (path: string) => url(w, `/papers/${id}${path}`);
    const box = { page: 1, x: 0.08, y: 0.25, w: 0.3, h: 0.2 };
    const res = await h.post(da2, at('/darken'), { boxes: [box], darkened_at: null });
    expect(res.statusCode, res.body).toBe(200);
    const { paper } = res.json() as { paper: AppealFamilyResponse['papers'][number] };
    expect(paper).toMatchObject({ content_type: 'application/pdf', original_waiting: false, darkened: { by_display: expect.stringContaining('district_admin') } });
    const [now, ...more] = storedFor(w);
    const [newKey, file] = now!;
    expect([more, newKey === oldKey]).toEqual([[], false]);
    expect(Buffer.from(file.bytes).toString('latin1')).not.toMatch(/5678|\/Font|Tj/);
    // An old link dies with its original, and every reader gets the new file.
    await expect(h.td.claimDocumentStorage.getBytes(oldKey)).rejects.toThrow();
    expect(((await h.get(sa, at(''))).json() as { signed_url: string }).signed_url).toContain(encodeURIComponent(newKey));
    expect((await family(sa, w)).papers).toEqual([paper]);
    const picture = (await h.get(sa, at('/pages/1'))).json() as { picture: string; darkened_at: string };
    expect(picture.darkened_at).toBe(paper.darkened!.at);
    const { channels } = await sharp(await sharp(Buffer.from(picture.picture.split(',')[1]!, 'base64')).extract({ left: 160, top: 220, width: 400, height: 120 }).toBuffer()).stats();
    expect(Math.max(...channels.slice(0, 3).map((c) => c.max))).toBeLessThan(12);

    // A box drawn on the first picture, sent after it was replaced.
    expect(errCode(await h.post(sa, at('/darken'), { boxes: [box], darkened_at: null }))).toBe('appeal.paper_changed');
    const both = await Promise.all([da2, sa].map((a) => h.post(a, at('/darken'), { boxes: [{ ...box, y: 0.6 }], darkened_at: paper.darkened!.at })));
    expect(both.map((r) => r.statusCode).sort()).toEqual([200, 409]);
    expect(errCode(both.find((r) => r.statusCode === 409)!)).toBe('appeal.paper_changed');
    expect(storedFor(w)).toHaveLength(1);

    const photo = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', photo));
    expect((await h.post(da2, url(w, `/papers/${photo}/darken`), { boxes: [{ page: 2, x: 0, y: 0, w: 1, h: 1 }], darkened_at: null })).statusCode).toBe(404);
    expect((await h.post(da2, url(w, `/papers/${photo}/darken`), { boxes: [{ page: 1, x: 0, y: 0, w: 0.5, h: 1 }], darkened_at: null })).statusCode).toBe(200);
    expect(storedFor(w)).toHaveLength(2);
    // ⛔ The family is told; ⛔ the paper is taken out; ⛔ the count changes.
    expect((await status(w)).family).toMatchObject({ may_send_paper: true });
    expect((await family(da2, w)).papers).toHaveLength(2);
    expect(h.audits('admin_appeal.family_paper_darkened', w).map((e) => (e.context as Json).first_copy_deleted)).toEqual([true, true, true]);
  });

  it('AC10 — the first copy that could ⛔ be deleted: the paper says so, ⛔ darkened again meanwhile, and the next press deletes it; a swap that is refused leaves ⛔ file behind', async () => {
    const { w, da2 } = await reviewed();
    const id = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', id));
    const first = storedFor(w)[0]![0];
    const darken = (boxes: Json[], darkened_at: string | null) => h.post(da2, url(w, `/papers/${id}/darken`), { boxes, darkened_at });
    const box = { page: 1, x: 0, y: 0, w: 0.5, h: 0.5 };
    h.td.claimDocumentStorage.delete = () => Promise.reject(new Error('ZZ-STORAGE'));
    const { paper } = (await darken([box], null)).json() as { paper: AppealFamilyResponse['papers'][number] };
    expect(paper).toMatchObject({ original_waiting: true, darkened: expect.anything() });
    expect((await family(da2, w)).papers[0]).toMatchObject({ original_waiting: true });
    expect(errCode(await darken([box], paper.darkened!.at))).toBe('appeal.paper_original_waiting');
    expect(((await darken([], null)).json() as { paper: Json }).paper).toMatchObject({ original_waiting: true });
    expect(storedFor(w).map(([k]) => k)).toContain(first);
    h.td.claimDocumentStorage.delete = realDelete;
    expect(((await darken([], null)).json() as { paper: Json }).paper).toMatchObject({ original_waiting: false });
    expect(storedFor(w).map(([k]) => k)).not.toContain(first);
    expect((await darken([box], paper.darkened!.at)).statusCode).toBe(200);
    expect(storedFor(w)).toHaveLength(1);

    // A file the server cannot draw opens as it is, and is ⛔ darkened here.
    const odd = randomUUID();
    await saved(memberPaper(w, new TextEncoder().encode('%PDF-1.4 not really'), 'application/pdf', odd));
    expect((await h.get(da2, url(w, `/papers/${odd}`))).statusCode).toBe(200);
    for (const res of [await h.get(da2, url(w, `/papers/${odd}/pages/1`)), await h.post(da2, url(w, `/papers/${odd}/darken`), { boxes: [box], darkened_at: null })]) {
      expect([res.statusCode, errCode(res)]).toEqual([409, 'appeal.paper_not_drawable']);
    }
    expect(storedFor(w)).toHaveLength(2);
    expect(h.audits('admin_appeal.family_rejected', w).map((e) => [(e.context as Json).act, (e.context as Json).reason]).slice(-2)).toEqual([['open_page', 'not_drawable'], ['darken', 'not_drawable']]);
  });

  it('⛔ one request holds two connections: nothing is checked out while a staff paper or a darkened copy is stored', async () => {
    const { w, da2 } = await reviewed();
    const held: number[] = [];
    h.td.claimDocumentStorage.put = async (...a) => {
      held.push(h.deps.pool.totalCount - h.deps.pool.idleCount);
      return realPut.apply(h.td.claimDocumentStorage, a);
    };
    const id = randomUUID();
    await saved(staffPaper(da2, w, jpeg, 'image/jpeg', id));
    expect((await h.post(da2, url(w, `/papers/${id}/darken`), { boxes: [{ page: 1, x: 0, y: 0, w: 0.5, h: 0.5 }], darkened_at: null })).statusCode).toBe(200);
    expect(held).toEqual([0, 0]);
  });

  it('a phone photo that says it stands on its side is turned before its hidden data goes', async () => {
    const { w, da2 } = await reviewed();
    const sideways = new Uint8Array(await sharp({ create: { width: 200, height: 100, channels: 3, background: '#ff8800' } }).withMetadata({ orientation: 6 }).jpeg().toBuffer());
    await saved(staffPaper(da2, w, sideways));
    const [, file] = storedFor(w)[0]!;
    const meta = await sharp(file.bytes).metadata();
    expect([meta.width, meta.height, meta.orientation, meta.exif]).toEqual([100, 200, undefined, undefined]);
  });

  it('a photo of more pixels than we take says it is TOO LARGE, ⛔ that it could not be opened', async () => {
    const { w, da2 } = await reviewed();
    const huge = Buffer.from(jpeg);
    // The frame header (SOF0): its height and width, two bytes each, after the marker, the length and the precision.
    const sof = huge.indexOf(Buffer.from([0xff, 0xc0]));
    huge.writeUInt16BE(9000, sof + 5);
    huge.writeUInt16BE(9000, sof + 7);
    for (const res of [await memberPaper(w, new Uint8Array(huge)), await staffPaper(da2, w, new Uint8Array(huge))]) expect([res.statusCode, errCode(res)]).toEqual([413, 'appeal.paper_too_large']);
    expect(storedFor(w)).toEqual([]);
  });

  it('a photo with a flaw in it is still turned upright', async () => {
    const { w, da2 } = await reviewed();
    const raw = Buffer.alloc(300 * 200 * 3);
    for (let i = 0; i < raw.length; i += 1) raw[i] = (i * 2654435761) % 251;
    const whole = await sharp(raw, { raw: { width: 300, height: 200, channels: 3 } }).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const scan = whole.indexOf(Buffer.from([0xff, 0xda]));
    const flawed = new Uint8Array(Buffer.concat([whole.subarray(0, scan + Math.floor((whole.length - scan) / 2)), Buffer.from([0xff, 0xd9])]));
    await saved(staffPaper(da2, w, flawed));
    const [, file] = storedFor(w)[0]!;
    const meta = await sharp(file.bytes).metadata();
    expect([meta.width, meta.height, meta.orientation]).toEqual([200, 300, undefined]);
  });

  it('AC10 — a file that is GONE from storage says so on its page and at darkening, ⛔ "try again"', async () => {
    const { w, da2 } = await reviewed();
    const id = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', id));
    h.td.claimDocumentStorage.store.delete(storedFor(w)[0]![0]);
    for (const res of [await h.get(da2, url(w, `/papers/${id}/pages/1`)), await h.post(da2, url(w, `/papers/${id}/darken`), { boxes: [{ page: 1, x: 0, y: 0, w: 0.5, h: 0.5 }], darkened_at: null })]) {
      expect([res.statusCode, errCode(res)]).toEqual([409, 'appeal.paper_unavailable']);
    }
  });

  it('AC11 — an outage of the key service is "try again", ⛔ "can no longer be opened" (which would count as opened); a value the service rejects is unreadable', async () => {
    const { w, da2 } = await reviewed();
    await saved(words(w));
    const id = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', id));
    const kms = h.deps.encryption.kms;
    const real = kms.decryptDek.bind(kms);
    const failWith = (code: number | string | undefined) => {
      kms.decryptDek = (dek, ref, aad) => (Buffer.from(aad).includes('claim_appeal_family') ? Promise.reject(Object.assign(new Error('ZZ-KMS'), code === undefined ? {} : { code })) : real(dek, ref, aad));
    };
    try {
      for (const outage of [14, 'ECONNRESET', undefined]) { // UNAVAILABLE, a network code, and a failure with no code at all
        failWith(outage);
        for (const res of [await h.get(da2, url(w)), await h.get(da2, url(w, `/papers/${id}`))]) expect([res.statusCode, errCode(res)], String(outage)).toEqual([503, 'appeal.family_unavailable']);
      }
      expect(h.audits('admin_appeal.family_rejected', w).filter((e) => (e.context as Json).act === 'open')).toHaveLength(3); // AC13 — the list's refusal has its line
      failWith(3); // this envelope
      expect((await family(da2, w)).statements[0]!.text).toEqual({ state: 'unreadable' });
      expect(errCode(await h.get(da2, url(w, `/papers/${id}`)))).toBe('appeal.paper_unavailable');
    } finally {
      kms.decryptDek = real;
    }
  });

  it('AC13 — a refusal has its line: a paper that is not there, and the code and the names asked for after the review ended', async () => {
    const { w, da2, op } = await reviewed();
    const reasons = () => h.audits('admin_appeal.family_rejected', w).map((e) => [(e.context as Json).act, (e.context as Json).reason]);
    expect((await h.get(da2, url(w, `/papers/${randomUUID()}`))).statusCode).toBe(404);
    await stage1(da2, w, 'reversed');
    expect((await h.post(op, url(w, '/words/code'), { locale: 'hi' })).statusCode).toBe(409);
    expect((await h.get(da2, url(w, '/receivers'))).statusCode).toBe(409);
    expect(reasons()).toEqual([['open_paper', 'appeal.paper_not_found'], ['words_code', 'appeal.review_finished'], ['receivers', 'appeal.review_finished']]);
  });

  it('AC6 — the trustees’ waiting list too: whoever refused gets the same BYTES with something sent', async () => {
    const w = await l.world({ joined: 740, grace: 100, lapse: 10 });
    await l.clearLegalReview(w);
    const { da, op, trustee } = await l.people(w);
    const refuser = await h.staff(w, ['district_admin', 'trustee_panel']);
    await l.recordCheck(da, w);
    await saved(l.deny(refuser, w));
    await saved(l.appeal(op, w));
    const list = async (a: Staff) => (await h.get(a, `/api/v1/p/${w.pariwarId}/admin/claims/lapse-exceptions?list=waiting`)).body;
    const before = await list(refuser);
    expect(before).toContain(w.claimCaseId);
    await saved(words(w));
    expect(await list(refuser)).toBe(before);
    expect((JSON.parse(await list(trustee)) as { waiting: Json[] }).waiting[0]!.family_sent_at).toEqual(expect.any(String));
  });

  // ── AC11 — a final no waits ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC11 — step 3 "the refusal stands" waits, and a yes does ⛔; a request that says nothing had nothing open', async () => {
    const { w, da2, pa } = await reviewed();
    const [pa2, pa3] = [await h.staff(w, ['pariwar_admin']), await h.staff(w, ['pariwar_admin'])];
    await stage1(da2, w, 'advance');
    const s2 = `${h.claimUrl(w)}/appeal/stage2`;
    await saved(h.post(pa, `${s2}/open`, { panel_actor_ids: [pa.userId, pa2.userId] }));
    for (const m of [pa, pa2]) await saved(h.post(m, `${s2}/vote`, { vote: 'deny', rationale: 'x' }));
    await h.stepUp(pa, APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT);
    await saved(h.post(pa, `${s2}/finalize`, { rationale: 'x' }), 200);
    await saved(words(w));
    const paperId = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', paperId));
    const decide = async (over: Json) => {
      await h.stepUp(pa3, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT);
      return h.post(pa3, `${h.claimUrl(w)}/appeal/stage3`, { decision: 'upheld', rationale: 'ZZ-S3', ...over });
    };
    for (const over of [{}, { family_seen: { statements: 1, opened_paper_ids: [] } }]) {
      const res = await decide(over);
      expect([res.statusCode, errCode(res)]).toEqual([409, 'appeal.family_unread']);
    }
    expect(await h.stateOf(w)).toBe('appeal_stage_3');
    expect(h.audits('admin_appeal.rejected', w).map((e) => (e.context as Json).reason)).toEqual(['family_unread', 'family_unread']);
    await saved(decide({ family_seen: { statements: 1, opened_paper_ids: [paperId] } }));
    expect(await h.stateOf(w)).toBe('denied');
    expect((await status(w)).family).toBeNull();
    expect((await family(pa3, w)).access).toBe('not_a_reader');
  });

  // ── AC11, AC16, AC17 on a lapse; DL16 ───────────────────────────────────────────────────────────────────────────────────────────────
  it('AC4, AC11, AC16, AC17 — a lapse: the trustee sees the refusal, the visit and the mark, reads the words, and their "no" waits; the next voter gets the whole answer, ⛔ a District Admin', async () => {
    const w = await l.world({ joined: 740, grace: 100, lapse: 10 });
    await l.clearLegalReview(w);
    const { da, pa, op, trustee } = await l.people(w);
    await l.recordCheck(da, w);
    await saved(l.deny(da, w));
    await saved(l.appeal(op, w));
    await saved(words(w));
    const da2 = await h.staff(w, ['district_admin']);
    await saved(staffPaper(da2, w)); // a District Admin who did ⛔ refuse takes a paper in here too
    expect((await caseOf(da2, w)).viewer.may_see_paper_form).toBe(true);
    const seen = await family(trustee, w);
    expect([seen.access, seen.statements.length, seen.papers.length]).toEqual(['readable', 1, 1]);
    expect((await family(da2, w)).access).toBe('not_a_reader');
    const c = await l.openCase(trustee, w);
    expect(c).toMatchObject({ way: 'appeal', refusal: { kind: 'one_person', office: 'district_admin', note: 'Refused.', note_withheld: null }, inspector_visit: { visited: true, at: expect.any(String) } });
    const waiting = (await h.get(trustee, `/api/v1/p/${w.pariwarId}/admin/claims/lapse-exceptions?list=waiting`)).json() as { waiting: Json[] };
    expect(waiting.waiting).toEqual([expect.objectContaining({ claim_case_id: w.claimCaseId, family_sent_at: seen.family_sent_at })]);

    const body = { exception_id: randomUUID(), membership_check_id: c.membership_check_id, decision: 'refused', reasons: 'ZZ-REASONS', family_contact: 'asked', not_involved_confirmed: true };
    await h.stepUp(trustee, LAPSE_EXCEPTION_STEP_UP_CONTEXT);
    expect(errCode(await h.post(trustee, `${h.claimUrl(w)}/lapse-exception`, body))).toBe('appeal.family_unread');
    expect(h.audits('admin_claim.lapse_exception_rejected', w).map((e) => (e.context as Json).reason)).toEqual(['family_unread']);
    await l.decide(trustee, w, 'allowed'); // a yes, with nothing said about what was open

    const voter = await caseOf(pa, w);
    expect(voter).toMatchObject({
      trustee_decided: true, facts: null, inspector_visit: { visited: true },
      trustee_answer: {
        refusal: { kind: 'one_person', office: 'district_admin', note: 'Refused.' },
        answer: { decision: 'allowed', reason_code: 'hospital_stay', reasons: { state: 'readable', value: 'ZZ-REASONS' }, proof: { state: 'readable', value: 'ZZ-PROOF' }, family_contact: 'asked' },
      },
    });
    expect(await caseOf(da2, w)).toMatchObject({ trustee_decided: true, facts: null, trustee_answer: null, inspector_visit: null });
    // DL21 / `-310` CF2 — a voter whose own ground visit is pending: the family's words, ⛔ a staff note.
    const inspector = await h.staff(w, ['pariwar_admin']);
    await inScope(h.td, w.pariwarId, (s) =>
      s.client.query(
        `INSERT INTO claim_ground_inspections (claim_case_id, pariwar_id, district, inspection_stage, inspection_site_type, inspector_actor_id, scheduled_at, status)
         VALUES ($1, $2, $3, 'initial', 'family_residence', $4, now(), 'scheduled')`,
        [w.claimCaseId, w.pariwarId, w.district, inspector.userId],
      ),
    );
    expect((await family(inspector, w)).statements[0]!.text).toEqual({ state: 'readable', value: WORDS });
    const hidden = (await caseOf(inspector, w)).trustee_answer!;
    expect(hidden).toMatchObject({ refusal: { note: null, note_withheld: 'own_visit' }, answer: { decision: 'allowed', reasons: { state: 'withheld', reason: 'own_visit' }, proof: { state: 'withheld' } } });
    // Once the vote is over, S33 alone.
    await saved(l.vote(pa, w));
    expect(await caseOf(pa, w)).toMatchObject({ trustee_decided: true, trustee_answer: null });
  });

  it('AC16, AC17 — an ordinary review that was won: the refusal it was about, with its note, its steps, and the visit; ⛔ anywhere on a claim that never had one; a read that fails says neither', async () => {
    const { w, da2, pa } = await reviewed();
    await stage1(da2, w, 'reversed');
    const c = await caseOf(pa, w);
    expect(c.facts).toMatchObject({ refusal: { office: 'district_admin', note: 'Refused.' }, decisions: [{ stage: '1', decision: 'reversed', note: 'ZZ-S1' }] });
    expect([c.trustee_answer, c.inspector_visit]).toEqual([null, { visited: true, at: expect.any(String) }]);
    await saved(l.vote(pa, w));
    expect((await caseOf(pa, w)).facts!.refusal).toMatchObject({ note: 'Refused.' });

    // The visit cannot be read: the page says neither, and the rest still opens (the failed statement is a real one, inside the request's own transaction).
    const connect = h.deps.pool.connect.bind(h.deps.pool);
    (h.deps.pool as { connect: unknown }).connect = async (cb?: Parameters<typeof connect>[0]) => {
      if (cb !== undefined) return connect(cb); // `pool.query`'s own way in
      const client = await connect();
      const query = client.query.bind(client) as (...a: unknown[]) => unknown;
      (client as { query: unknown }).query = (...args: unknown[]) => {
        const text = typeof args[0] === 'string' ? args[0] : (args[0] as { text?: string }).text;
        return text?.includes('last_visit_at') ? query('SELECT 1 / 0') : query(...args);
      };
      const release = client.release.bind(client);
      client.release = ((e?: boolean | Error) => { delete (client as { query?: unknown }).query; delete (client as { release?: unknown }).release; release(e); }) as typeof client.release;
      return client;
    };
    try {
      expect(await caseOf(pa, w)).toMatchObject({ inspector_visit: null, facts: { refusal: { note: 'Refused.' } } });
    } finally {
      delete (h.deps.pool as { connect?: unknown }).connect;
    }

    const plain = await h.world(1);
    const other = await h.staff(plain, ['pariwar_admin']);
    expect(await caseOf(other, plain)).toMatchObject({ facts: null, trustee_answer: null, inspector_visit: null });
  });

  // ── AC13, AC15 ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
  it('AC13 — nothing private in any log line, audit line, or event of everything above', () => {
    const audits = JSON.stringify(h.td.auditSink.events.filter((e) => /appeal|caller_code/.test(String(e.type))));
    for (const [where, text] of [['log', log.join('')], ['audit', audits]] as const) {
      expect(text.length, where).toBeGreaterThan(1000);
      for (const secret of ['ZZ-WORDS', 'भूल', 'ZZ-FILE-NAME', 'ZZ-STORAGE', MEMBER_NAME, '/appeal/family/words?', '1234 5678']) expect(text.includes(secret), `${where}: ${secret}`).toBe(false);
      for (const [key] of stored()) expect(text.includes(key.split('/').at(-1)!), `${where}: a storage key`).toBe(false);
    }
  });

  it('AC15 — an erasure: the texts and keys are scrubbed, and every file still held is deleted, a first copy that waited too', async () => {
    const { w, da2 } = await reviewed();
    await saved(words(w));
    const id = randomUUID();
    await saved(memberPaper(w, jpeg, 'image/jpeg', id));
    await saved(memberPaper(w));
    h.td.claimDocumentStorage.delete = () => Promise.reject(new Error('ZZ-STORAGE'));
    await saved(h.post(da2, url(w, `/papers/${id}/darken`), { boxes: [{ page: 1, x: 0, y: 0, w: 0.5, h: 0.5 }], darkened_at: null }), 200);
    h.td.claimDocumentStorage.delete = realDelete;
    expect(storedFor(w)).toHaveLength(3);
    const { appealPaperKeyCiphertexts } = await inScope(h.td, w.pariwarId, (s) => memberDomain.anonymizeMember(s.tx, h.deps.encryption, { memberId: w.memberId as never, pariwarId: w.pariwarId as never }));
    expect(appealPaperKeyCiphertexts).toHaveLength(3);
    await deleteClaimPapersAfterErasure(h.deps, { error: () => undefined } as never, w.pariwarId, encryption.CLAIM_APPEAL_FAMILY_FIELD_CLASS, appealPaperKeyCiphertexts);
    expect(storedFor(w)).toEqual([]);
    const got = await family(da2, w);
    expect(got.statements[0]!.text).toEqual({ state: 'anonymized' });
    expect(errCode(await h.get(da2, url(w, `/papers/${id}`)))).toBe('appeal.paper_unavailable');
  });
});
