// Story 13.9a — the person sees the photos a field worker took and uses them or takes their own (AC5–AC9, AC13; P2–P5). Live DB, own-committing, real
// sign-ins, an in-memory object store; every photo comes through the worker's real route.

import { randomUUID } from 'node:crypto';

import { claim, ids, kyc, registrationDraft as drafts } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { decryptIdentityDocumentKey } from '../../../src/modules/kyc-documents/crypto.js';
import { DOOMED_PHOTO_DELETE_WAIT_MS } from '../../../src/modules/registration-draft/photo-objects.js';
import { failIntakeCommitOnce } from '../_commit-fault.js';
import { hasDatabase } from '../_setup.js';
import { codeOf, draftHarness, type DraftHarness, MINE, mobileNumber, type Person, personName, type Res, START } from './_harness.js';

const KINDS = ['pan_card', 'aadhaar_masked', 'selfie'] as const;
const BASE = '/api/v1/member/kyc/documents';
const FROM = `${BASE}/from-field-worker`;
const said = (r: Res) => [r.status, codeOf(r)];

describe.skipIf(!hasDatabase)('Story 13.9a — the person and the field worker’s photos (live DB)', { timeout: 60_000 }, () => {
  let d: DraftHarness;
  beforeAll(async () => {
    d = await draftHarness();
  }, 60_000);
  afterAll(async () => d.cleanup(), 60_000);

  const store = () => d.h.td.identityDocumentStorage;
  const post = (p: Person, url: string, body: unknown) => d.call('POST', url, p.token, body, null);
  const agree = (p: Person, variant = true) => post(p, `${BASE}/consent`, { locale: 'hi', ...(variant ? { for: 'field_worker_photos' } : {}) });
  const status = async (p: Person) => (await d.call('GET', BASE, p.token)).body;
  const link = (p: Person, kind: string) => d.call('GET', `${FROM}/${kind}`, p.token);
  const use = (p: Person, kinds: readonly string[]) => post(p, FROM, { kinds });
  const refuse = (p: Person) => post(p, `${MINE}/not-me`, {});
  const mine = async (p: Person) => (await d.call('GET', MINE, p.token)).body as { status: string; sections?: Record<string, boolean>; contents?: { photos: string[] } };
  const versions = async (p: Person): Promise<string[]> =>
    (await d.pool.query<{ v: string }>(`SELECT consent_payload ->> 'copyVersion' AS v FROM consent_records WHERE subject_id = $1 AND consent_type = 'identity_document_storage' ORDER BY granted_at`, [p.memberId])).rows.map((r) => r.v);
  const copies = async (p: Person) =>
    (await d.pool.query<{ document_id: string; kind: string; key: string; today: boolean; held: boolean }>(
      `SELECT document_id, kind, storage_object_key_ciphertext AS key, captured_at > now() - interval '5 minutes' AS today, destroyed_at IS NULL AS held
         FROM member_identity_documents WHERE member_id = $1 ORDER BY captured_at, document_id`,
      [p.memberId],
    )).rows;

  /** A draft with photos; the person signed in and, unless told otherwise, past Continue. */
  async function taken(o: { kinds?: readonly string[]; accept?: boolean } = {}) {
    const w = await d.worker();
    const mobile = mobileNumber();
    const draftId = (await d.start(w, { mobile })).body.draftId as string;
    for (const k of o.kinds ?? KINDS) expect((await d.photo(w, draftId, k)).status).toBe(200);
    const photoIds = (await d.photoRows(draftId)).map((r) => r.photo_id);
    const p = await d.person(mobile);
    if (o.accept !== false) expect((await post(p, `${MINE}/accept`, {})).body).toEqual({ result: 'accepted' });
    return { w, mobile, draftId, photoIds, p };
  }

  async function withAuditDown<T>(run: () => Promise<T>): Promise<T> {
    const deps = d.h.deps as { servicePool: unknown };
    const real = deps.servicePool;
    const down = () => Promise.reject(new Error('audit store down'));
    deps.servicePool = { query: down, connect: down };
    try {
      return await run();
    } finally {
      deps.servicePool = real;
    }
  }

  it('the first screen names the photos; after Continue the draft and the status offer them; nothing is offered before', async () => {
    const { p } = await taken({ kinds: ['selfie', 'pan_card'], accept: false });
    expect((await mine(p)).sections).toMatchObject({ pan_card: true, aadhaar_masked: false, selfie: true });
    expect(await status(p)).toEqual({ held: [], consent_current: false, from_field_worker: null });
    expect(said(await agree(p))).toEqual([409, 'kyc_documents.no_field_worker_photos']);
    await post(p, `${MINE}/accept`, {});
    expect((await mine(p)).contents!.photos).toEqual(['pan_card', 'selfie']);
    expect(await status(p)).toEqual({ held: [], consent_current: false, from_field_worker: { kinds: ['pan_card', 'selfie'], consent_current: false } });
  });

  it('⭐ no link and no use without the person’s own consent of the NEW version, whatever they agreed to before (P2)', async () => {
    const { p } = await taken({ kinds: ['pan_card'] });
    const links = store().signedUrlCalls.length;
    for (const agreedBefore of [false, true]) {
      if (agreedBefore) expect((await agree(p, false)).status).toBe(200);
      expect(await status(p)).toMatchObject({ consent_current: agreedBefore, from_field_worker: { consent_current: false } });
      expect(said(await link(p, 'pan_card'))).toEqual([409, 'kyc_documents.consent_required']);
      expect(said(await use(p, ['pan_card']))).toEqual([409, 'kyc_documents.consent_required']);
    }
    expect(store().signedUrlCalls.length).toBe(links);
    expect((await agree(p)).body).toEqual({ consent_current: true });
    expect((await agree(p)).status).toBe(200);
    expect(await versions(p)).toEqual([kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION, kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER]);
    expect((await link(p, 'pan_card')).status).toBe(200);
  });

  it('with the new version alone the person can take their own photo again, and is not asked for the other (AC5)', async () => {
    const { p } = await taken({ kinds: ['pan_card'] });
    expect(said(await d.ownPhoto(p, 'selfie'))).toEqual([409, 'kyc_documents.consent_required']);
    await agree(p);
    expect((await d.ownPhoto(p, 'selfie')).status).toBe(201);
    expect(await status(p)).toMatchObject({ held: ['selfie'], consent_current: true });
    expect((await agree(p, false)).status).toBe(200); // reused
    expect(await versions(p)).toEqual([kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER]);
  });

  it('a link: 300 seconds, one photo, not cached, its audit line written first; with no line, no link (AC6)', async () => {
    const { p, w, draftId, photoIds } = await taken({ kinds: ['pan_card', 'selfie'] });
    await agree(p);
    const before = store().signedUrlCalls.length;
    const down = await withAuditDown(() => link(p, 'selfie'));
    expect(said(down)).toEqual([503, 'kyc_documents.audit_unavailable']);
    expect(store().signedUrlCalls.length).toBe(before);
    const r = await link(p, 'selfie');
    expect([r.status, r.headers['cache-control'], Object.keys(r.body).sort()]).toEqual([200, 'no-store', ['expires_at', 'url']]);
    expect(store().signedUrlCalls.slice(before)).toEqual([{ key: d.objectOf(photoIds[1]!), ttlSeconds: 300 }]);
    expect((await d.auditLines(`member/${p.memberId}/%`)).map((l) => [l.action, l.resource_locator])).toEqual([
      ['member_kyc.field_worker_photo_viewed', `member/${p.memberId}/field_worker/${w.id}/registration_draft/${draftId}/photo/${photoIds[1]!}`],
    ]);
    expect(said(await link(p, 'aadhaar_masked'))).toEqual([404, 'kyc_documents.not_found']);
    // The store's own error names the object: it is not passed on to the log (P8).
    const broken = vi.spyOn(store(), 'signedReadUrl').mockImplementationOnce((key: string) => Promise.reject(new Error(`No such object: bucket/${key}`)));
    expect((await link(p, 'selfie')).status).toBe(500);
    broken.mockRestore();
    expect(d.h.logs()).toContain('the photo store failed [Error]');
    expect(d.h.logs()).not.toContain('registration-drafts/');
  });

  it('the person’s own photo cannot be stored: the store’s error, which names the object, is not in the log (P8)', async () => {
    const { p } = await taken({ kinds: ['pan_card'] });
    await agree(p);
    let path = '';
    const broken = vi.spyOn(store(), 'put').mockImplementationOnce((key: string) => {
      path = key;
      return Promise.reject(new Error(`No such object: bucket/${key}`));
    });
    expect((await d.ownPhoto(p, 'pan_card')).status).toBe(500);
    broken.mockRestore();
    expect(path).not.toBe('');
    expect(d.h.logs()).not.toContain(path);
  });

  it('⭐ Use: the person’s own copies point at the SAME objects, the draft’s rows are gone, and one line names all four (AC7, P4)', async () => {
    const { p, w, draftId, photoIds } = await taken();
    await agree(p);
    const r = await use(p, KINDS);
    expect([r.status, r.body]).toEqual([200, { held: [...KINDS], consent_current: true, from_field_worker: null }]);
    expect(await d.photoRows(draftId)).toEqual([]);
    const own = await copies(p);
    expect(own.map((c) => [c.today, c.held])).toEqual([[true, true], [true, true], [true, true]]);
    const keys = await Promise.all(own.map((c) => decryptIdentityDocumentKey(c.key, d.pariwarId, d.h.deps.encryption)));
    expect(keys.sort()).toEqual(photoIds.map(d.objectOf).sort());
    expect(photoIds.map(d.stored)).toEqual([true, true, true]);
    const [line, ...more] = (await d.auditLines(`member/${p.memberId}/%`)).filter((l) => String(l.action).includes('adopted'));
    expect(more).toEqual([]);
    expect(line).toMatchObject({ action: 'member_kyc.field_worker_photos_adopted', actor_id: p.memberId });
    for (const id of [p.memberId, w.id, draftId, ...own.map((c) => c.document_id)]) expect(line!.resource_locator).toContain(id);
    // Again: nothing changes, nothing is written.
    expect((await use(p, KINDS)).body).toEqual(r.body);
    expect(await copies(p)).toEqual(own);
    expect((await d.auditLines(`member/${p.memberId}/%`)).filter((l) => String(l.action).includes('adopted'))).toHaveLength(1);
    // They are the person's: "This wasn't me" deletes the draft and leaves them (`-709` Q8 A).
    expect((await refuse(p)).body).toEqual({ result: 'deleted' });
    expect(photoIds.map(d.stored)).toEqual([true, true, true]);
    expect((await copies(p)).every((c) => c.held)).toBe(true);
  });

  it('no line, no use: with the audit store down nothing changes (AC7)', async () => {
    const { p, draftId } = await taken({ kinds: ['pan_card'] });
    await agree(p);
    expect((await withAuditDown(() => use(p, ['pan_card']))).status).toBe(500);
    expect([await copies(p), (await d.photoRows(draftId)).map((r) => r.doomed)]).toEqual([[], [false]]);
    expect((await use(p, ['pan_card'])).body).toMatchObject({ held: ['pan_card'] });
  });

  it('a kind the person holds themselves is neither offered nor replaced; the others are used (AC6)', async () => {
    const { p } = await taken();
    await agree(p);
    await d.ownPhoto(p, 'selfie');
    const [theirs] = await copies(p);
    expect(await status(p)).toMatchObject({ held: ['selfie'], from_field_worker: { kinds: ['pan_card', 'aadhaar_masked'], consent_current: true } });
    expect((await mine(p)).contents!.photos).toEqual(['pan_card', 'aadhaar_masked']);
    expect(said(await link(p, 'selfie'))).toEqual([404, 'kyc_documents.not_found']);
    expect((await use(p, KINDS)).body).toMatchObject({ held: [...KINDS], from_field_worker: null });
    expect((await copies(p)).filter((c) => c.kind === 'selfie')).toEqual([theirs]);
  });

  it('nobody else’s: another member, and every way the draft can be gone, offers nothing (P3)', async () => {
    const { p, photoIds } = await taken({ kinds: ['pan_card'] });
    await agree(p);
    const other = await taken({ kinds: ['selfie'] });
    await agree(other.p);
    expect(said(await link(other.p, 'pan_card'))).toEqual([404, 'kyc_documents.not_found']);
    expect((await use(other.p, ['pan_card'])).body).toMatchObject({ held: [] });
    expect((await use(p, ['pan_card', 'pan_card'])).status).toBe(400);
    for (const gone of ['refused', 'expired'] as const) {
      const x = await taken({ kinds: ['pan_card'] });
      await agree(x.p);
      if (gone === 'refused') await refuse(x.p);
      else await d.expire(x.draftId);
      expect(await status(x.p)).toMatchObject({ from_field_worker: null });
      expect(said(await link(x.p, 'pan_card'))).toEqual([404, 'kyc_documents.not_found']);
      expect((await use(x.p, ['pan_card'])).body).toMatchObject({ held: [] });
      expect(said(await agree(x.p))).toEqual([409, 'kyc_documents.no_field_worker_photos']);
      expect(await copies(x.p)).toEqual([]);
    }
    expect(d.stored(photoIds[0]!)).toBe(true);
  });

  it('"This wasn’t me" deletes the stored photos at once (AC9)', async () => {
    const { p, draftId, photoIds } = await taken();
    expect((await refuse(p)).body).toEqual({ result: 'deleted' });
    expect([await d.photoRows(draftId), photoIds.map(d.stored)]).toEqual([[], [false, false, false]]);
  });

  it('either environment switch off: the person still sees and uses them. The Pariwar closed: 409 for everyone (AC13)', async () => {
    const { p } = await taken();
    await agree(p);
    for (const [name, kind] of [['registrationDraftPhotosEnabled', 'pan_card'], ['registrationDraftsEnabled', 'selfie']] as const) {
      d.config[name] = false;
      try {
        expect((await link(p, kind)).status).toBe(200);
        expect((await use(p, [kind])).status).toBe(200);
      } finally {
        d.config[name] = true;
      }
    }
    await d.digilockerOnly(async () => {
      for (const r of [await d.call('GET', BASE, p.token), await link(p, 'aadhaar_masked'), await use(p, ['aadhaar_masked']), await agree(p)]) {
        expect(said(r)).toEqual([409, 'kyc.manual_fallback_disabled']);
      }
    });
    expect((await use(p, ['aadhaar_masked'])).body).toMatchObject({ held: [...KINDS] });
  });

  // ── Identity sent another way (AC8) ────────────────────────────────────────────────────────────────────────────────────────
  const typed = (p: Person) => post(p, '/api/v1/member/kyc/manual', { name: personName(), dob: '1980-02-29' });
  async function digilocker(p: Person): Promise<Res> {
    const state = `state-${randomUUID()}`;
    const { rows } = await d.pool.query<{ id: string }>(
      `INSERT INTO kyc_transactions (member_id, pariwar_id, provider, intent, state, code_verifier, redirect_uri, status, expires_at)
       VALUES ($1, $2, 'fixture', 'signup', $3, 'verifier', 'https://app.twt.local/kyc/callback', 'pending', now() + interval '15 min') RETURNING transaction_id AS id`,
      [p.memberId, d.pariwarId, state],
    );
    expect((await d.call('POST', '/api/v1/kyc/callback', 'none', { state, code: 'auth-code' }, null)).status).toBe(200);
    return post(p, '/api/v1/member/kyc/confirm', { transactionId: rows[0]!.id });
  }
  async function photographed(p: Person): Promise<Res> {
    await agree(p, false);
    for (const k of KINDS) expect((await d.ownPhoto(p, k)).status).toBe(201);
    return post(p, `${BASE}/submit`, { name: personName(), dob: '1980-02-29' });
  }
  const ways = { typed, digilocker, photographed } as const;

  it.each([
    ['typed', true], ['typed', false], ['digilocker', true], ['digilocker', false], ['photographed', true], ['photographed', false],
  ] as const)('identity %s (the draft accepted: %s): every photo left is doomed in that step, and none can be used after it', async (way, accept) => {
    const { p, draftId } = await taken({ accept });
    const r = await ways[way](p);
    expect([r.status, r.body.lifecycleState], r.raw).toEqual([200, 'pending-fee']);
    expect((await d.photoRows(draftId)).map((x) => x.doomed)).toEqual([true, true, true]);
    expect(said(await use(p, KINDS))).toEqual([409, 'kyc.not_pending']);
    expect((await copies(p)).length).toBe(way === 'photographed' ? 3 : 0);
  });

  it.each(['typed', 'digilocker', 'photographed'] as const)('identity %s succeeds although the photos cannot be marked: a savepoint, a line in the log', async (way) => {
    const { p, draftId } = await taken({ kinds: ['pan_card'] });
    // A real database error inside the savepoint: without it the whole step would be aborted.
    const real = drafts.doomDraftPhotosOfMember;
    const spy = vi.spyOn(drafts, 'doomDraftPhotosOfMember').mockImplementationOnce(async (client, s) => {
      await real(client, s);
      await client.query('SELECT 1 / 0');
      return 0;
    });
    try {
      const r = await ways[way](p);
      expect([r.status, r.body.lifecycleState], r.raw).toEqual([200, 'pending-fee']);
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
    expect((await d.photoRows(draftId)).map((x) => x.doomed)).toEqual([false]);
    expect(d.h.logs()).toContain('the photos of a person whose identity was sent were not marked');
  });

  it('the typed identity and Use at the same moment: one after the other, never both halves (TR5)', async () => {
    for (let n = 0; n < 4; n += 1) {
      const { p, draftId } = await taken({ kinds: ['pan_card'] });
      await agree(p);
      const [t, u] = await Promise.all([typed(p), use(p, ['pan_card'])]);
      expect(t.status, t.raw).toBe(200);
      const left = await d.photoRows(draftId);
      const own = await copies(p);
      if (u.status === 200) expect([left, own.length]).toEqual([[], 1]);
      else expect([said(u), left.map((x) => x.doomed), own.length]).toEqual([[409, 'kyc.not_pending'], [true], 0]);
    }
  });

  // ── Code review of 13.9a ───────────────────────────────────────────────────────────────────────────────────────────────────
  it('no session, or a field worker’s, has no link and no Use; another Pariwar sees and touches nothing of it (families 3, 12)', async () => {
    const { p, w, draftId } = await taken({ kinds: ['pan_card'] });
    await agree(p);
    const links = store().signedUrlCalls.length;
    for (const token of ['no token', w.token]) {
      const answers = [await d.call('GET', `${FROM}/pan_card`, token), await d.call('POST', FROM, token, { kinds: ['pan_card'] }, null)];
      for (const r of answers) expect([401, 403], r.raw).toContain(r.status);
    }
    const other = d.h.freshPariwar();
    d.config.defaultSignupPariwarId = other;
    try {
      const theirs = await d.worker({ pariwarId: other });
      const q = await d.person(mobileNumber());
      expect(said(await link(q, 'pan_card'))).toEqual([404, 'kyc_documents.not_found']);
      const used = await use(q, ['pan_card']);
      expect([used.status, used.body.from_field_worker]).toEqual([200, null]);
      expect(said(await agree(q))).toEqual([409, 'kyc_documents.no_field_worker_photos']);
      expect(said(await d.photo(theirs, draftId, 'selfie'))).toEqual([404, 'registration_draft.not_found']);
    } finally {
      d.config.defaultSignupPariwarId = d.pariwarId;
    }
    expect(store().signedUrlCalls.length).toBe(links);
    expect((await d.photoRows(draftId)).map((x) => [x.kind, x.stored, x.doomed])).toEqual([['pan_card', true, false]]);
    expect(await copies(p)).toEqual([]);
  });

  it.each(['undecided', 'stopped'])('a draft that is %s: no link, and nothing to use', async (what) => {
    const { p, w, draftId } = await taken({ kinds: ['pan_card'], accept: false });
    if (what === 'stopped') expect((await d.call('POST', `${START}/${draftId}/stop`, w.token, {})).status).toBe(200);
    expect(said(await link(p, 'pan_card'))).toEqual([404, 'kyc_documents.not_found']);
    const r = await use(p, ['pan_card']);
    expect([r.status, r.body.from_field_worker]).toEqual([200, null]);
    expect(await copies(p)).toEqual([]);
  });

  it('⭐ the field-worker consent waits for the joining lock, which "This wasn’t me" and the typed way hold, and records nothing once the photos have gone (AC5)', async () => {
    const { p } = await taken({ kinds: ['pan_card'] });
    const person = { pariwarId: ids.pariwarId(d.pariwarId), memberId: ids.memberId(p.memberId) };
    const holder = await d.pool.connect();
    let asked: Promise<Res>;
    try {
      await holder.query('BEGIN');
      await drafts.lockMemberJoining(holder, person.memberId);
      await drafts.doomDraftPhotosOfMember(holder, person);
      const mine = (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      let answered = false;
      asked = agree(p).then((r) => {
        answered = true;
        return r;
      });
      // Until the consent is seen WAITING on this connection, however slow the machine: an answer first is the failure.
      for (;;) {
        const { rows } = await d.pool.query('SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [mine]);
        if (rows.length > 0) break;
        expect(answered, 'the consent answered without waiting').toBe(false);
        await new Promise((r) => setTimeout(r, 20));
      }
      await holder.query('COMMIT');
    } finally {
      holder.release();
    }
    expect(said(await asked)).toEqual([409, 'kyc_documents.no_field_worker_photos']);
    expect(await versions(p)).toEqual([]);
  });

  it.each(['This wasn’t me', 'Stop'])('⭐ %s answers although the store never does, well before the phone gives up: the photo is left to the hourly job', async (act) => {
    const { p, w, draftId } = await taken({ kinds: ['pan_card'], accept: act !== 'Stop' });
    const hung = vi.spyOn(store(), 'delete').mockImplementationOnce(() => new Promise<never>(() => undefined));
    try {
      const at = Date.now();
      const r = act === 'Stop' ? await d.call('POST', `${START}/${draftId}/stop`, w.token, {}) : await refuse(p);
      expect(r.status, r.raw).toBe(200);
      expect(Date.now() - at).toBeLessThan(DOOMED_PHOTO_DELETE_WAIT_MS + 5_000); // the phone gives up at 15 s
      expect(hung).toHaveBeenCalledTimes(1);
    } finally {
      hung.mockRestore();
    }
    expect((await d.photoRows(draftId)).map((x) => x.doomed)).toEqual([true]);
  });

  // ── A COMMIT whose answer is lost ──────────────────────────────────────────────────────────────────────────────────────────
  it.each([true, false])('Use, and the COMMIT throws (it landed: %s): answered as it really is, the object is never deleted', async (lands) => {
    const { p, draftId, photoIds } = await taken({ kinds: ['pan_card'] });
    await agree(p);
    const fault = failIntakeCommitOnce(d.h.deps.pool, { lands, intakeKey: claim.intakeAdvisoryLockKey(ids.pariwarId(d.pariwarId), ids.memberId(p.memberId)) });
    let r: Res;
    try {
      r = await use(p, ['pan_card']);
    } finally {
      fault.restore();
    }
    expect(fault.fired()).toBe(true);
    expect(r.status).toBe(lands ? 200 : 500);
    expect((await copies(p)).length).toBe(lands ? 1 : 0);
    expect((await d.photoRows(draftId)).length).toBe(lands ? 0 : 1);
    expect(d.stored(photoIds[0]!)).toBe(true);
    const lines = (await d.auditLines(`member/${p.memberId}/%`)).map((l) => String(l.action)).filter((a) => a.includes('adopted'));
    expect(lines).toHaveLength(lands ? 1 : 2); // the intent, and the line that takes it back
  });
});
