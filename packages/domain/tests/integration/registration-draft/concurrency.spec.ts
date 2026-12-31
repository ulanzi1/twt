// Story 13.9 (TR8) — two connections, real COMMITs. Lock order: the member's joining lock, the worker row, the draft row.
//   (a) a refusal holds the draft and then writes rows whose foreign keys take KEY SHARE on the worker row, while a save holds the worker row
//       and waits for the draft. With the house's `lockFieldWorkerRow` (`FOR UPDATE`) in the save, this is a deadlock (40P01).
//   (b) two workers, one number: the unique index lets one in (the API's number lock makes the loser a refusal, not an error).
//   (c) two refusals: one set of notices.
//   (d) Stop between the sweep's claim and its re-read: the text is skipped, or, re-opened before the re-read, sent once. A re-open and the
//       re-read at the same moment wait for each other, whichever holds the draft first: never a live draft whose text was skipped.
//   (e) two starts by one worker on two numbers, one below the daily cap: only one gets in (the worker row is what they share).
//   (g)–(j) Story 13.9a, the photos: the person using them against "This wasn't me", the hourly purge and Submit; the worker's upload against
//       Continue and against Stop. Whoever removes a draft deletes its row first and dooms its photos second: the other order is a deadlock.
//   (f) two sweeps claim at once: the second takes another row, without waiting for the first (at most one text, AC5).
// Own pool, a fresh Pariwar, cleanup by that Pariwar.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import { type MemberId, pariwarId as toPariwarId, type RegistrationDraftPhotoId } from '../../../src/ids/index.js';
import * as drafts from '../../../src/registration-draft/index.js';
import { DATABASE_URL, hasDatabase } from '../../../src/test-utils/integration-setup.js';
import { backendPid, waitUntilWaitingForLock } from '../_lock-wait.js';
import { caught } from '../field-worker/_fixtures.js';
import { enterAppScope } from '../_helpers.js';
import { activeWorker, newNumber, pendingPhoto, photo, photoState, save, signedInPerson, start, stop, textIs } from './_fixtures.js';

const P = toPariwarId(randomUUID());

describe.skipIf(!hasDatabase)('registration drafts — two connections (own-committing)', { timeout: 30_000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false });
    pool.on('error', (err) => console.error('[registration-draft concurrency pool]', err.message));
  });
  afterAll(async () => {
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      for (const t of ['registration_draft_photos', 'field_worker_notices', 'registration_draft_refusals', 'registration_draft_sms_sends', 'registration_drafts', 'member_identities', 'events_log', 'members', 'role_grants', 'field_workers']) {
        await admin.query(`DELETE FROM ${t} WHERE pariwar_id = $1`, [P]);
      }
      await admin.query('COMMIT');
    } finally {
      admin.release();
      await pool.end();
    }
  });

  async function open(): Promise<pg.PoolClient> {
    const c = await pool.connect();
    await c.query('BEGIN');
    await enterAppScope(c, P);
    return c;
  }
  async function done(c: pg.PoolClient, how: 'COMMIT' | 'ROLLBACK' = 'COMMIT'): Promise<void> {
    await c.query(how);
    c.release();
  }
  async function committed<R>(fn: (c: pg.PoolClient) => Promise<R>): Promise<R> {
    const c = await open();
    try {
      const out = await fn(c);
      await done(c);
      return out;
    } catch (e) {
      await done(c, 'ROLLBACK');
      throw e;
    }
  }
  /** A District Admin of the worker's district, so that a refusal writes its rows. */
  const officer = (district: string) =>
    committed(async (c) => {
      await c.query('RESET ROLE');
      const { rows } = await c.query<{ id: string }>(`INSERT INTO users (id, identity_type, status) VALUES (gen_random_uuid(), 'admin', 'active') RETURNING id`);
      await c.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'district_admin', 'district', $3)`, [rows[0]!.id, P, district]);
    });

  it('(a) a refusal and a save meet: no deadlock; the save finds the draft gone', async () => {
    const district = `D ${randomUUID()}`;
    await officer(district);
    const { worker, draft, me } = await committed(async (c) => {
      const w = await activeWorker(c, P, { district });
      const s = await start(c, P, w);
      return { worker: w, draft: s.draft, me: await signedInPerson(c, P, s.number) };
    });
    // The refusal's connection holds the draft, as `refuseRegistrationDraft` does first.
    const person = await open();
    await person.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1 FOR UPDATE', [draft.draftId]);
    const saver = await open();
    const saving = caught(() => save(saver, { pariwarId: P, fieldWorkerId: worker, draftId: draft.draftId }, 'workplace', 'x'));
    await waitUntilWaitingForLock(pool, await pidOf(saver), 'transactionid');
    const refused = await drafts.refuseRegistrationDraft(person, { pariwarId: P, memberId: me }, () => Promise.resolve(null));
    expect(refused).toMatchObject({ kind: 'deleted', told: 'district_admin' });
    await done(person);
    expect(await saving).toBeInstanceOf(drafts.RegistrationDraftNotFoundError);
    await done(saver, 'ROLLBACK');
  });

  it('(b) two workers race for one number: the database lets one in', async () => {
    const [a, b] = await committed(async (c) => [await activeWorker(c, P), await activeWorker(c, P)] as const);
    const number = newNumber();
    const first = await open();
    await start(first, P, a, { number });
    const second = await open();
    const losing = caught(() => start(second, P, b, { number }));
    await waitUntilWaitingForLock(pool, await pidOf(second), 'transactionid');
    await done(first);
    expect(((await losing) as { code?: string }).code).toBe('23505');
    await done(second, 'ROLLBACK');
  });

  it('(c) two refusals race: one deletes, the other finds nothing, one set of notices', async () => {
    const district = `D ${randomUUID()}`;
    await officer(district);
    const { draft, me } = await committed(async (c) => {
      const s = await start(c, P, await activeWorker(c, P, { district }));
      return { draft: s.draft, me: await signedInPerson(c, P, s.number) };
    });
    const press = () => committed((c) => drafts.refuseRegistrationDraft(c, { pariwarId: P, memberId: me }, () => Promise.resolve(null)));
    const results = await Promise.all([press(), press()]);
    expect(results.map((r) => r.kind).sort()).toEqual(['deleted', 'nothing_to_delete']);
    const n = await pool.query('SELECT 1 FROM field_worker_notices WHERE draft_id = $1', [draft.draftId]);
    expect(n.rowCount).toBe(1);
  });

  it.each([
    ['stopped, and re-opened before the re-read: the text goes, once', true, 'waiting'],
    ['stopped: the text is skipped, and a new start makes a new draft', false, 'gone'],
  ])('(d) between the claim and the re-read — %s', async (_t, reopen, expected) => {
    const { worker, draft, number } = await committed(async (c) => {
      const w = await activeWorker(c, P);
      const s = await start(c, P, w);
      return { worker: w, draft: s.draft, number: s.number };
    });
    const own = { pariwarId: P, fieldWorkerId: worker, draftId: draft.draftId };
    // Claim exactly this row: the claim itself takes the oldest due row of any Pariwar, and other spec files have some.
    const { rows } = await pool.query<{ send_id: string }>(
      `UPDATE registration_draft_sms_sends SET outcome = 'attempting', claim_token = 'race' WHERE draft_id = $1 RETURNING send_id`,
      [draft.draftId],
    );
    expect(await committed((c) => stop(c, own))).toBe('keep_bare');
    if (reopen) expect((await committed((c) => start(c, P, worker, { number }))).plan).toBe('reopen');
    const sweep = await pool.connect();
    await sweep.query('BEGIN');
    const read = await drafts.claimedDraftStillWaiting(sweep, { pariwarId: P, sendId: rows[0]!.send_id, draftId: draft.draftId, fieldWorkerId: worker, claimToken: 'race' });
    await sweep.query('COMMIT');
    sweep.release();
    expect(read.kind).toBe(expected);
    if (!reopen) {
      const again = await committed((c) => start(c, P, worker, { number }));
      expect(again.plan).toBe('create');
      expect(again.draft.draftId).not.toBe(draft.draftId);
    }
  });

  /** A draft whose text a sweep has claimed, then stopped by the worker: the bare row, its outbox row `attempting`. */
  async function claimedThenStopped() {
    const made = await committed(async (c) => {
      const w = await activeWorker(c, P);
      const s = await start(c, P, w);
      return { worker: w, draft: s.draft, number: s.number };
    });
    const { rows } = await pool.query<{ send_id: string }>(
      `UPDATE registration_draft_sms_sends SET outcome = 'attempting', claim_token = 'race' WHERE draft_id = $1 RETURNING send_id`,
      [made.draft.draftId],
    );
    await committed((c) => stop(c, { pariwarId: P, fieldWorkerId: made.worker, draftId: made.draft.draftId }));
    const claim = { pariwarId: P, sendId: rows[0]!.send_id, draftId: made.draft.draftId, fieldWorkerId: made.worker, claimToken: 'race' };
    return { ...made, claim };
  }

  it('(d) a re-open still uncommitted at the re-read: the sweep waits for it, then sends', async () => {
    const { worker, number, claim } = await claimedThenStopped();
    const starter = await open();
    expect((await start(starter, P, worker, { number })).plan).toBe('reopen');
    const sweep = await pool.connect();
    await sweep.query('BEGIN');
    const reading = drafts.claimedDraftStillWaiting(sweep, claim);
    try {
      await waitUntilWaitingForLock(pool, await pidOf(sweep), 'transactionid');
    } finally {
      await done(starter);
      await reading.catch(() => undefined);
      await done(sweep);
    }
    expect((await reading).kind).toBe('waiting');
  });

  it('(d) the re-read holds a stopped draft first: a new start waits for it, then makes a new draft with its own text', async () => {
    const { worker, draft, number, claim } = await claimedThenStopped();
    const sweep = await pool.connect();
    await sweep.query('BEGIN');
    expect((await drafts.claimedDraftStillWaiting(sweep, claim)).kind).toBe('gone');
    const starter = await open();
    const starting = start(starter, P, worker, { number });
    try {
      await waitUntilWaitingForLock(pool, await pidOf(starter), 'transactionid');
    } finally {
      await done(sweep);
      await starting.catch(() => undefined);
      await done(starter);
    }
    const again = await starting;
    expect(again.plan).toBe('create');
    expect(again.draft.draftId).not.toBe(draft.draftId);
  });

  it('(f) a claim still uncommitted: a second sweep takes another row and does not wait', async () => {
    // At least two rows are due. The claim takes the oldest of ANY Pariwar, so both claims are rolled back.
    for (let n = 0; n < 2; n += 1) await committed(async (c) => start(c, P, await activeWorker(c, P)));
    const first = await pool.connect();
    const second = await pool.connect();
    try {
      await first.query('BEGIN');
      await second.query('BEGIN');
      await second.query("SET LOCAL statement_timeout = '3s'");
      const a = await drafts.claimNextRegistrationDraftSms(first, { claimToken: 'first' });
      const b = await drafts.claimNextRegistrationDraftSms(second, { claimToken: 'second' });
      expect(a).not.toBeNull();
      expect(b).not.toBeNull();
      expect(b!.sendId).not.toBe(a!.sendId);
    } finally {
      await first.query('ROLLBACK');
      await second.query('ROLLBACK');
      first.release();
      second.release();
    }
  });

  it('(e) two starts by one worker, one below the daily cap: one gets in', async () => {
    const worker = await committed(async (c) => {
      const w = await activeWorker(c, P);
      for (let n = 1; n < drafts.REGISTRATION_DRAFTS_PER_DAY; n += 1) await start(c, P, w);
      return w;
    });
    const results = await Promise.all([1, 2].map(() => committed((c) => start(c, P, worker)).then((r) => r.plan, (e: unknown) => (e as Error).name)));
    expect(results.sort()).toEqual(['RegistrationDraftLimitReachedError', 'create']);
  });

  /** A draft with one held photo; `accepted`: the person has pressed Continue. */
  const withPhoto = (accepted: boolean) =>
    committed(async (c) => {
      const worker = await activeWorker(c, P);
      const { draft, number } = await start(c, P, worker);
      const own = { pariwarId: P, fieldWorkerId: worker, draftId: draft.draftId };
      const { photoId } = await photo(c, own, 'pan_card');
      const memberId = await signedInPerson(c, P, number);
      if (accepted) await drafts.acceptRegistrationDraft(c, { pariwarId: P, memberId });
      return { own, photoId, memberId };
    });
  /** The person uses a photo, as the API does: the joining lock, the draft, the photo, then its row goes. Returns whether it was still there. */
  async function use(c: pg.PoolClient, memberId: MemberId, photoId: RegistrationDraftPhotoId): Promise<boolean> {
    await drafts.lockMemberJoining(c, memberId);
    const held = await drafts.lockOfferedDraftPhotos(c, { pariwarId: P, memberId }, [photoId]);
    if (!held.has(photoId)) return false;
    await drafts.deleteUsedDraftPhoto(c, { pariwarId: P, photoId });
    return true;
  }
  const removers = {
    'This wasn’t me': (c: pg.PoolClient, m: MemberId) => drafts.refuseRegistrationDraft(c, { pariwarId: P, memberId: m }, () => Promise.resolve(null)),
    'the purge': (c: pg.PoolClient, _m: MemberId, d: { draftId: Parameters<typeof drafts.removeRegistrationDrafts>[2][number] }) =>
      drafts.removeRegistrationDrafts(bindScopedDb(c), P, [d.draftId]),
    Submit: async (c: pg.PoolClient, m: MemberId) => {
      await drafts.lockMemberJoining(c, m);
      return drafts.removeDraftsOfMember(bindScopedDb(c), { pariwarId: P, memberId: m });
    },
    'identity sent another way': async (c: pg.PoolClient, m: MemberId) => {
      await drafts.lockMemberJoining(c, m);
      return drafts.doomDraftPhotosOfMember(c, { pariwarId: P, memberId: m });
    },
  } as const;

  it.each(Object.keys(removers) as (keyof typeof removers)[])('(g) the person holds the draft and uses its photo while %s waits: no deadlock, the photo is theirs', async (who) => {
    const { own, photoId, memberId } = await withPhoto(true);
    const person = await open();
    await drafts.lockMemberJoining(person, memberId);
    await person.query('SELECT 1 FROM registration_drafts WHERE draft_id = $1 FOR UPDATE', [own.draftId]);
    const other = await open();
    const removing = caughtOrDone(() => removers[who](other, memberId, own));
    await waitUntilWaitingForLock(pool, await pidOf(other), who === 'the purge' ? 'transactionid' : 'advisory');
    expect(await use(person, memberId, photoId)).toBe(true);
    await done(person);
    expect(await removing).toBe('done');
    await done(other);
    expect(await photoState(pool, photoId)).toBe('gone');
  });

  it.each(Object.keys(removers) as (keyof typeof removers)[])('(h) %s comes first: the person finds nothing to use, and the photo is doomed', async (who) => {
    const { own, photoId, memberId } = await withPhoto(true);
    const other = await open();
    await removers[who](other, memberId, own);
    const person = await open();
    const using = use(person, memberId, photoId);
    try {
      await waitUntilWaitingForLock(pool, await pidOf(person), who === 'the purge' ? 'transactionid' : 'advisory');
    } finally {
      await done(other);
    }
    expect(await using).toBe(false);
    await done(person);
    expect(await photoState(pool, photoId)).toBe('doomed');
  });

  it('(i) Continue lands while a photo is being saved: the save is refused and the photo never held', async () => {
    const { own, photoId, memberId } = await withPhoto(false);
    const pending = await committed((c) => pendingPhoto(c, own, 'selfie'));
    const person = await open();
    await drafts.acceptRegistrationDraft(person, { pariwarId: P, memberId });
    const saver = await open();
    const saving = caught(async () => {
      await drafts.checkDraftSave(saver, own);
      await drafts.applyDraftPhoto(saver, own, pending);
    });
    await waitUntilWaitingForLock(pool, await pidOf(saver), 'transactionid');
    await done(person);
    expect(await saving).toBeInstanceOf(drafts.RegistrationDraftAlreadyAcceptedError);
    await done(saver, 'ROLLBACK');
    expect([await photoState(pool, photoId), await photoState(pool, pending.photoId)]).toEqual(['held', 'pending']);
  });

  it('(j) a photo is saved while a Stop waits: it was held, and the Stop dooms it', async () => {
    const { own, photoId } = await withPhoto(false);
    await committed((c) => textIs(c, own.draftId, 'accepted'));
    const saver = await open();
    const saved = await photo(saver, own, 'selfie');
    const stopper = await open();
    const stopping = stop(stopper, own);
    await waitUntilWaitingForLock(pool, await pidOf(stopper), 'transactionid');
    await done(saver);
    expect(await stopping).toBe('keep_bare');
    await done(stopper);
    expect([await photoState(pool, photoId), await photoState(pool, saved.photoId)]).toEqual(['doomed', 'doomed']);
  });

  async function caughtOrDone(fn: () => Promise<unknown>): Promise<unknown> {
    try {
      await fn();
      return 'done';
    } catch (e) {
      return e;
    }
  }

  /** The backend of a client that may be busy: read before use would race, so it is remembered at open. */
  const pids = new WeakMap<pg.PoolClient, number>();
  async function pidOf(c: pg.PoolClient): Promise<number> {
    const known = pids.get(c) ?? (c as unknown as { processID?: number }).processID;
    if (known !== undefined && known !== null) return known;
    const pid = await backendPid(c);
    pids.set(c, pid);
    return pid;
  }
});
