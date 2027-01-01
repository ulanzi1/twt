// Story 13.9a — a field worker photographs a person's ID documents into the draft (AC2–AC4, AC9, AC10, AC13; P1, P6, P8, P9). Live DB, own-committing, real
// sign-ins, an in-memory object store. The photos are written through the real route: a test that seals its own key passes while production cannot open it.

import { randomUUID } from 'node:crypto';

import { IDENTITY_DOCUMENT_MAX_BYTES } from '@twt/contracts';
import { registrationDraft as drafts } from '@twt/domain';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { expectScannedBeforeStored, saidBy, withScan } from '../_safety-scan.js';
import { hasDatabase } from '../_setup.js';
import { jpegWithGps } from '../memorial/_fixture.js';
import { codeOf, draftHarness, type DraftHarness, MINE, mobileNumber, photoFile, type Res, START, type Worker } from './_harness.js';

const said = (r: Res) => [r.status, codeOf(r)];

describe.skipIf(!hasDatabase)('Story 13.9a — a field worker adds photos (live DB)', { timeout: 60_000 }, () => {
  let d: DraftHarness;
  beforeAll(async () => {
    d = await draftHarness();
  }, 60_000);
  afterAll(async () => d.cleanup(), 60_000);

  const store = () => d.h.td.identityDocumentStorage;
  const started = async (o: { mobile?: string } = {}) => {
    const w = await d.worker();
    return { w, draftId: (await d.start(w, o)).body.draftId as string };
  };
  const list = async (w: Worker) => (await d.call('GET', START, w.token)).body as { items: { draftId: string; state: string; sections: Record<string, boolean> }[]; photosOpen: boolean };
  const flags = async (w: Worker, id: string) => {
    const s = (await list(w)).items.find((i) => i.draftId === id)!.sections;
    return [s.pan_card, s.aadhaar_masked, s.selfie];
  };
  const stop = (w: Worker, id: string) => d.call('POST', `${START}/${id}/stop`, w.token, {});
  const accept = async (mobile: string) => {
    const p = await d.person(mobile);
    expect((await d.call('POST', `${MINE}/accept`, p.token, {}, null)).body).toEqual({ result: 'accepted' });
    return p;
  };

  it('saves one: the answer and the list say it is there; the object is stripped and nothing says where it is (P1, P8)', async () => {
    const { w, draftId } = await started();
    const r = await d.photo(w, draftId, 'aadhaar_masked');
    expect(r.status, r.raw).toBe(200);
    expect(r.headers['cache-control']).toBe('no-store');
    expect(Object.keys(r.body).sort()).toEqual(['draftId', 'existing', 'expiresAt', 'sections', 'startedAt']);
    expect(await flags(w, draftId)).toEqual([false, true, false]);
    const [row] = await d.photoRows(draftId);
    expect(row).toMatchObject({ kind: 'aadhaar_masked', stored: true, doomed: false });
    const key = d.objectOf(row!.photo_id);
    const object = store().store.get(key)!;
    expect([object.contentType, object.cacheControl]).toEqual(['image/jpeg', 'private, no-store']);
    expect(Buffer.from(object.bytes).includes(Buffer.from('GPS-26.8467N'))).toBe(false);
    for (const id of [draftId, w.id]) expect(key).not.toContain(id);
    const lines = await d.auditLines(`field_worker/${w.id}/registration_draft/${draftId}`);
    expect(lines.map((l) => l.action)).toContain('registration_draft.aadhaar_masked_saved');
    // Neither the photo's id nor its path rests in an answer, a log line, an audit line or a stored result.
    for (const secret of [row!.photo_id, 'registration-drafts/']) {
      expect(r.raw + JSON.stringify(await list(w)) + d.h.logs()).not.toContain(secret);
      const { rows } = await d.pool.query(`SELECT 1 FROM idempotency_keys WHERE result::text LIKE $1 UNION ALL SELECT 1 FROM audit_log_entries a WHERE a.pariwar_id = $2 AND a::text LIKE $1`, [`%${secret}%`, d.pariwarId]);
      expect(rows, secret).toEqual([]);
    }
  });

  it('⭐ Story 7.23 — the safety scan stands between a photo in a draft and the store', async () => {
    const { w, draftId } = await started();
    const key = randomUUID();
    await expectScannedBeforeStored({
      deps: d.h.deps,
      auditSink: d.h.td.auditSink,
      store: store(),
      send: () => saidBy(d.photo(w, draftId, 'pan_card', { key })), // the SAME key each time: a refusal gives it back
      traces: () => d.photoRows(draftId), // ⛔ not even the pending row
      refused: { status: 400, code: 'kyc_documents.refused' },
      at: `registration-draft:${draftId}:upload:draft_identity_photo`,
      clean: 200,
    });
  });

  it('⭐ Story 7.23 — the draft is checked before the scan: ⛔ an audit line names a draft the worker may not save to', async () => {
    const { w } = await started();
    const theirs = (await started()).draftId;
    const unknown = randomUUID();
    const scan = vi.fn(async () => ({ outcome: 'refused', reason: 'harmful', signature: 'A.Signature' }) as const);
    await withScan(d.h.deps, scan, async () => {
      for (const id of [theirs, unknown]) expect(said(await d.photo(w, id))).toEqual([404, 'registration_draft.not_found']);
    });
    expect(scan).not.toHaveBeenCalled();
    const lines = JSON.stringify(d.h.td.auditSink.events.filter((event) => event.type.startsWith('upload.')));
    for (const id of [theirs, unknown]) expect(lines).not.toContain(id);
  });

  it('a second photo of a kind replaces the first; the same key again answers the same and stores nothing', async () => {
    const { w, draftId } = await started();
    await d.photo(w, draftId, 'selfie');
    const key = randomUUID();
    const second = await d.photo(w, draftId, 'selfie', { key });
    const again = await d.photo(w, draftId, 'selfie', { key });
    expect([again.status, again.body]).toEqual([200, second.body]);
    expect((await d.photoRows(draftId)).map((r) => [r.stored, r.doomed])).toEqual([[true, true], [true, false]]);
    // The same key for another kind is another request.
    expect((await d.photo(w, draftId, 'pan_card', { key })).status).toBe(200);
    expect(await flags(w, draftId)).toEqual([true, false, true]);
  });

  it('the refusals before the body is read: the switch, the worker’s state, photos closed (AC2, AC13)', async () => {
    const { w, draftId } = await started();
    const junk = (token: string) => d.call('POST', `${START}/${draftId}/photos?kind=pan_card`, token, { not: 'a photo' }, null);
    d.config.registrationDraftsEnabled = false;
    try {
      expect(said(await junk('no token'))).toEqual([404, 'registration_draft.not_available']);
    } finally {
      d.config.registrationDraftsEnabled = true;
    }
    expect((await junk('no token')).status).toBe(401);
    expect((await d.photo(w, draftId, 'passport')).status).toBe(400);
    const suspended = await d.worker();
    const c = await d.pool.connect();
    await c.query('BEGIN');
    await c.query("SET LOCAL session_replication_role = 'replica'");
    await c.query(`UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'under_review' WHERE field_worker_id = $1`, [suspended.id]);
    await c.query('COMMIT');
    c.release();
    d.config.registrationDraftPhotosEnabled = false;
    try {
      expect(said(await junk(suspended.token))).toEqual([403, 'field_worker.not_active']);
      expect(said(await junk(w.token))).toEqual([409, 'registration_draft.photos_closed']);
      expect((await list(w)).photosOpen).toBe(false);
    } finally {
      d.config.registrationDraftPhotosEnabled = true;
    }
    expect((await list(w)).photosOpen).toBe(true);
    // ⭐ The Pariwar's flag is named for the cutover: ON means DigiLocker is the only way, so photos are CLOSED (TR11).
    await d.digilockerOnly(async () => {
      expect((await list(w)).photosOpen).toBe(false);
      expect(said(await junk(w.token))).toEqual([409, 'registration_draft.photos_closed']);
    });
    expect(said(await junk(w.token))).toEqual([400, 'field_worker.idempotency_key_required']);
    expect(await d.photoRows(draftId)).toEqual([]);
  });

  it('the same key while the first upload is still being stored is 409 "in progress", and nothing more is stored (AC2)', async () => {
    const { w, draftId } = await started();
    const real = store().put.bind(store());
    let release!: () => void;
    let reached!: () => void;
    const arrived = new Promise<void>((r) => {
      reached = r;
    });
    const spy = vi.spyOn(store(), 'put').mockImplementationOnce(
      (...a) =>
        new Promise((resolve, reject) => {
          release = () => void real(...a).then(resolve, reject);
          reached();
        }),
    );
    const key = randomUUID();
    const first = d.photo(w, draftId, 'selfie', { key });
    try {
      await arrived;
      expect(said(await d.photo(w, draftId, 'selfie', { key }))).toEqual([409, 'field_worker.idempotency_in_progress']);
    } finally {
      release();
      spy.mockRestore();
    }
    expect((await first).status).toBe(200);
    expect(await d.photoRows(draftId)).toHaveLength(1);
  });

  it('the body, by the member upload’s own codes; then the draft; nothing is stored for any of them (AC2)', async () => {
    const mobile = mobileNumber();
    const { w, draftId } = await started({ mobile });
    const before = store().store.size;
    const huge = Buffer.concat([jpegWithGps().subarray(0, -2), Buffer.alloc(IDENTITY_DOCUMENT_MAX_BYTES + 128 * 1024, 0x11), Buffer.from([0xff, 0xd9])]);
    for (const [parts, answer] of [
      [[photoFile(), { kind: 'field', name: 'number', value: '1234' }], [400, 'kyc_documents.field_not_allowed']],
      [[photoFile(Buffer.alloc(0))], [400, 'kyc_documents.empty']],
      [[photoFile(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]), 'image/png')], [415, 'kyc_documents.unsupported_type']],
      [[photoFile(huge)], [413, 'kyc_documents.too_large']],
      [[photoFile(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff]))], [400, 'kyc_documents.unreadable']],
    ] as const) {
      // Another worker's draft too: the body comes first.
      expect(said(await d.photo(w, draftId, 'pan_card', { parts })), JSON.stringify(answer)).toEqual(answer);
      expect(said(await d.photo(w, randomUUID(), 'pan_card', { parts }))).toEqual(answer);
    }
    const theirs = (await started()).draftId;
    const old = (await d.start(w)).body.draftId as string;
    await d.expire(old);
    const stopped = (await d.start(w)).body.draftId as string;
    await d.textWent(stopped);
    await stop(w, stopped);
    // ⭐ A stopped draft is refused by the check BEFORE the upload: 404, ⛔ 500.
    for (const id of [theirs, old, stopped, randomUUID()]) expect(said(await d.photo(w, id))).toEqual([404, 'registration_draft.not_found']);
    await accept(mobile);
    expect(said(await d.photo(w, draftId))).toEqual([409, 'registration_draft.already_accepted']);
    expect(store().store.size).toBe(before);
    for (const id of [draftId, theirs, old, stopped]) expect(await d.photoRows(id)).toEqual([]);
  });

  /** Do something at the moment the object is being stored: the pending row is committed, nothing holds a lock. */
  async function whileStoring<T>(meanwhile: () => Promise<unknown>, run: () => Promise<T>): Promise<T> {
    const s = store();
    const put = s.put.bind(s);
    const spy = vi.spyOn(s, 'put').mockImplementationOnce(async (key, bytes, opts) => {
      await meanwhile();
      return put(key, bytes, opts);
    });
    try {
      return await run();
    } finally {
      spy.mockRestore();
    }
  }

  it('stopped and opened again during an upload: 409 `changed_meanwhile`; the photo is never held and its object goes (AC3)', async () => {
    const mobile = mobileNumber();
    const { w, draftId } = await started({ mobile });
    await d.textWent(draftId);
    const r = await whileStoring(
      async () => {
        expect((await stop(w, draftId)).status).toBe(200);
        expect((await d.start(w, { mobile })).body.draftId).toBe(draftId);
      },
      () => d.photo(w, draftId),
    );
    expect(said(r)).toEqual([409, 'registration_draft.changed_meanwhile']);
    const [row] = await d.photoRows(draftId);
    expect(row).toMatchObject({ stored: false, doomed: true }); // left for the job, which looks after an hour
    expect(d.stored(row!.photo_id)).toBe(false);
    expect((await d.photo(w, draftId)).status).toBe(200);
  });

  it.each(['accepted', 'stopped for good', 'expired'])('a draft %s during an upload: refused, and the object is not left behind', async (how) => {
    const mobile = mobileNumber();
    const { w, draftId } = await started({ mobile });
    const r = await whileStoring(
      () => (how === 'accepted' ? accept(mobile) : how === 'expired' ? d.expire(draftId) : stop(w, draftId)),
      () => d.photo(w, draftId),
    );
    expect(said(r)).toEqual(how === 'accepted' ? [409, 'registration_draft.already_accepted'] : [404, 'registration_draft.not_found']);
    const [row] = await d.photoRows(draftId);
    expect(row!.stored).toBe(false);
    expect(d.stored(row!.photo_id)).toBe(false);
  });

  it('an object that cannot be stored leaves the pending row, and the same press works again', async () => {
    const { w, draftId } = await started();
    const key = randomUUID();
    store().fail.put = true;
    try {
      expect((await d.photo(w, draftId, 'pan_card', { key })).status).toBe(500);
    } finally {
      store().fail.put = false;
    }
    expect((await d.photoRows(draftId)).map((r) => [r.stored, r.doomed])).toEqual([[false, false]]);
    expect(await flags(w, draftId)).toEqual([false, false, false]);
    expect((await d.photo(w, draftId, 'pan_card', { key })).status).toBe(200);
    expect(await flags(w, draftId)).toEqual([true, false, false]);
  });

  /** The COMMIT of the transaction that holds the photo throws; `lands`: it really happened, and only its answer was lost. */
  async function commitFails<T>(lands: boolean, run: () => Promise<T>): Promise<T> {
    const pool = d.h.deps.pool;
    const connect = pool.connect.bind(pool) as (...a: unknown[]) => Promise<pg.PoolClient> | undefined;
    const patched = new Set<pg.PoolClient>();
    let fired = false;
    const spy = vi.spyOn(pool, 'connect').mockImplementation(((...args: unknown[]) => {
      if (typeof args[0] === 'function') return connect(...args);
      return (async () => {
        const client = (await connect())!;
        if (patched.has(client)) return client;
        patched.add(client);
        const query = client.query.bind(client) as (...a: unknown[]) => Promise<unknown>;
        let holding = false;
        (client as { query: unknown }).query = async (...a: unknown[]) => {
          if (typeof a[0] === 'string' && a[0].includes('SET stored_at')) holding = true;
          if (!fired && holding && a[0] === 'COMMIT') {
            fired = true;
            await query(lands ? 'COMMIT' : 'ROLLBACK');
            throw new Error('Connection terminated unexpectedly');
          }
          return query(...a);
        };
        return client;
      })();
    }) as never);
    try {
      const out = await run();
      expect(fired).toBe(true);
      return out;
    } finally {
      for (const c of patched) delete (c as { query?: unknown }).query;
      spy.mockRestore();
    }
  }

  it.each([true, false])('a COMMIT that throws (it landed: %s) never deletes the object: a row always leads to it (P6)', async (lands) => {
    const { w, draftId } = await started();
    expect((await commitFails(lands, () => d.photo(w, draftId))).status).toBe(500);
    const [row] = await d.photoRows(draftId);
    expect(row).toMatchObject({ stored: lands, doomed: false });
    expect(d.stored(row!.photo_id)).toBe(true);
  });

  it('Stop deletes the stored photos at once, never one still being uploaded; what fails is left to the job (AC9, AC10)', async () => {
    for (const textWent of [false, true]) {
      const { w, draftId } = await started();
      if (textWent) await d.textWent(draftId);
      for (const kind of ['pan_card', 'selfie']) await d.photo(w, draftId, kind);
      const ids = (await d.photoRows(draftId)).map((r) => r.photo_id);
      const r = await stop(w, draftId);
      expect(r.body.sections).toEqual({ details: false, workplace: false, designation: false, nominees: false, pan_card: false, aadhaar_masked: false, selfie: false });
      expect(await d.photoRows(draftId)).toEqual([]);
      expect(ids.map(d.stored)).toEqual([false, false]);
    }
    const { w, draftId } = await started();
    await d.photo(w, draftId, 'pan_card');
    store().fail.delete = true;
    try {
      expect((await stop(w, draftId)).status).toBe(200);
    } finally {
      store().fail.delete = false;
    }
    const [row] = await d.photoRows(draftId);
    expect(row).toMatchObject({ stored: true, doomed: true });
    expect(d.stored(row!.photo_id)).toBe(true);
  });

  it('⭐ no path of a photo in any log line, audit line or kept answer, also when the store’s own error names it (P8)', async () => {
    const paths: string[] = [];
    const refuse = (key: string): Promise<never> => {
      paths.push(key);
      return Promise.reject(new Error(`No such object: bucket/${key}`));
    };
    const { w, draftId } = await started();
    const put = vi.spyOn(store(), 'put').mockImplementation(refuse);
    expect((await d.photo(w, draftId)).status).toBe(500);
    put.mockRestore();
    await d.photo(w, draftId, 'selfie');
    // Refused after it was stored, and cannot be deleted; then Stop, which cannot delete either.
    const del = vi.spyOn(store(), 'delete').mockImplementation(refuse);
    try {
      const mobile = mobileNumber();
      const other = await started({ mobile });
      expect((await whileStoring(() => accept(mobile), () => d.photo(other.w, other.draftId))).status).toBe(409);
      expect((await stop(w, draftId)).status).toBe(200);
    } finally {
      del.mockRestore();
    }
    expect(paths).toHaveLength(3);
    expect(d.h.logs()).toContain('could not be deleted now'); // the lines are there …
    const kept = JSON.stringify((await d.pool.query(`SELECT * FROM audit_log_entries WHERE pariwar_id = $1`, [d.pariwarId])).rows)
      + JSON.stringify((await d.pool.query(`SELECT * FROM idempotency_keys WHERE key LIKE '%' || $1 || '%'`, [d.pariwarId])).rows);
    expect(kept).toContain('selfie_saved');
    expect(d.h.logs() + kept).not.toContain('/registration-drafts/'); // … and say nothing of where
  });

  it('after Continue the worker reads the same whatever the person does with the photos (P9)', async () => {
    const mobile = mobileNumber();
    const { w, draftId } = await started({ mobile });
    for (const kind of ['pan_card', 'selfie']) await d.photo(w, draftId, kind);
    const p = await accept(mobile);
    const before = await list(w);
    expect(before.items[0]).toMatchObject({ state: 'accepted', sections: { pan_card: false, selfie: false } });
    const base = '/api/v1/member/kyc/documents';
    await d.call('POST', `${base}/consent`, p.token, { locale: 'hi', for: 'field_worker_photos' }, null);
    expect((await d.call('POST', `${base}/from-field-worker`, p.token, { kinds: ['pan_card'] }, null)).body).toMatchObject({ held: ['pan_card'] });
    expect(await list(w)).toEqual(before);
  });

  it('the key service down: 5xx, and no row and no object', async () => {
    const { w, draftId } = await started();
    const before = store().store.size;
    const down = vi.spyOn(drafts, 'sealDraftValue').mockRejectedValueOnce(new Error('kms unavailable'));
    try {
      expect((await d.photo(w, draftId)).status).toBe(500);
    } finally {
      down.mockRestore();
    }
    expect([await d.photoRows(draftId), store().store.size]).toEqual([[], before]);
  });
});

// A harness of its own: the others set the write limit far out of reach.
describe.skipIf(!hasDatabase)('Story 13.9a — the upload’s write limit (live DB)', { timeout: 60_000 }, () => {
  let d: DraftHarness;
  beforeAll(async () => {
    d = await draftHarness({ WRITE_RATE_MAX: '3' });
  }, 60_000);
  afterAll(async () => d.cleanup(), 60_000);

  it('past it, 429 and nothing stored (AC2)', async () => {
    const w = await d.worker();
    const draftId = (await d.start(w)).body.draftId as string;
    const junk = () => d.call('POST', `${START}/${draftId}/photos?kind=pan_card`, w.token, { not: 'a photo' }, null);
    for (let n = 0; n < 3; n += 1) expect((await junk()).status).toBe(400);
    const past = await d.photo(w, draftId, 'pan_card'); // a good photo: without the limit it would be stored
    expect([past.status, codeOf(past)]).toEqual([429, 'rate_limit.exceeded']);
    expect(await d.photoRows(draftId)).toEqual([]);
  });
});
