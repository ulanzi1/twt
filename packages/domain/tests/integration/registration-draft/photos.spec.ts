// Story 13.9a — a draft's photos, live, as `twt_app` under the Pariwar's scope (AC3, AC4, AC7–AC11; P3–P5, P9). Per-test ROLLBACK.
// The races are in `concurrency.spec.ts`; the job's statements, under the jobs login's exact privileges, in `jobs.spec.ts`.

import { randomUUID } from 'node:crypto';

import { beforeEach, describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import { type FieldWorkerId, type MemberId, type RegistrationDraftId, registrationDraftPhotoId } from '../../../src/ids/index.js';
import * as drafts from '../../../src/registration-draft/index.js';
import { IDENTITY_DOCUMENT_KINDS } from '../../../src/schema/member_identity_documents.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { caught, expectSqlRejected } from '../field-worker/_fixtures.js';
import { enterAppScope, PARIWAR_A as P } from '../_helpers.js';
import { activeWorker, ageDraft, agePhoto, crypto, newNumber, pendingPhoto, photo, photoState, signedInPerson, start, stop, textIs } from './_fixtures.js';

const NO_PHOTO = { pan_card: false, aadhaar_masked: false, selfie: false };
const nobody = () => Promise.resolve(null);

describe.skipIf(!hasDatabase)('the photos of a registration draft (per-test ROLLBACK)', { timeout: 30_000 }, () => {
  setupLiveDb();
  const c = () => getTx().client;
  let worker: FieldWorkerId;
  beforeEach(async () => {
    worker = await activeWorker(c(), P);
    await enterAppScope(c(), P);
  });

  const own = (draftId: RegistrationDraftId) => ({ pariwarId: P, fieldWorkerId: worker, draftId });
  const flagsInList = async (draftId: string) =>
    (await drafts.pageOwnDrafts(c(), { pariwarId: P, fieldWorkerId: worker })).lines.find((l) => l.draftId === draftId)!.sections;
  async function draftWithPhotos(kinds: readonly (typeof IDENTITY_DOCUMENT_KINDS)[number][] = IDENTITY_DOCUMENT_KINDS) {
    const { draft, number } = await start(c(), P, worker);
    const ids = [];
    for (const k of kinds) ids.push((await photo(c(), own(draft.draftId), k)).photoId);
    return { draftId: draft.draftId, number, ids };
  }
  async function accepted(kinds?: readonly (typeof IDENTITY_DOCUMENT_KINDS)[number][]) {
    const d = await draftWithPhotos(kinds);
    const memberId = await signedInPerson(c(), P, d.number);
    await drafts.acceptRegistrationDraft(c(), { pariwarId: P, memberId });
    return { ...d, memberId };
  }

  it('a photo counts once it is held, for its own draft only (TR1); every read and write answer says the same', async () => {
    const [one, other] = [await start(c(), P, worker), await start(c(), P, worker)];
    const waiting = await pendingPhoto(c(), own(one.draft.draftId), 'selfie');
    expect(await flagsInList(one.draft.draftId)).toMatchObject(NO_PHOTO);
    const { draft } = await photo(c(), own(one.draft.draftId), 'pan_card');
    expect(draft.sections).toEqual({ details: false, workplace: false, designation: false, nominees: false, ...NO_PHOTO, pan_card: true });
    expect(await flagsInList(one.draft.draftId)).toEqual(draft.sections);
    expect(await flagsInList(other.draft.draftId)).toMatchObject(NO_PHOTO);
    expect((await start(c(), P, worker, { number: one.number })).draft.sections).toEqual(draft.sections);
    expect((await start(c(), P, worker, { number: other.number })).draft.sections).toMatchObject(NO_PHOTO);
    // The person's first look, before Continue.
    const memberId = await signedInPerson(c(), P, one.number);
    expect(await drafts.readPersonsDraft(c(), { pariwarId: P, memberId })).toMatchObject({ kind: 'undecided', sections: draft.sections });
    expect(await photoState(c(), waiting.photoId)).toBe('pending');
  });

  it('a second photo of a kind replaces the first; the other kinds stay', async () => {
    const { draftId, ids } = await draftWithPhotos(['pan_card', 'selfie']);
    const again = await photo(c(), own(draftId), 'pan_card');
    expect(await Promise.all([...ids, again.photoId].map((id) => photoState(c(), id)))).toEqual(['doomed', 'held', 'held']);
    expect(again.draft.sections).toMatchObject({ pan_card: true, selfie: true, aadhaar_masked: false });
  });

  it('an upload whose row was doomed, or has gone, is refused, and the photo before it stays (AC3)', async () => {
    const { draftId, ids } = await draftWithPhotos(['pan_card']);
    const late = await pendingPhoto(c(), own(draftId), 'pan_card');
    // Stopped, and re-opened by the same worker, while it was being uploaded.
    await textIs(c(), draftId, 'accepted');
    expect(await stop(c(), own(draftId))).toBe('keep_bare');
    expect(await photoState(c(), ids[0]!)).toBe('doomed');
    expect(await photoState(c(), late.photoId)).toBe('pending, doomed');
    await c().query(`UPDATE registration_drafts SET stopped_at = NULL, person_name_ciphertext = 'x' WHERE draft_id = $1`, [draftId]);
    const kept = await photo(c(), own(draftId), 'pan_card');
    for (const gone of [late, { photoId: registrationDraftPhotoId(randomUUID()), kind: 'pan_card' as const }]) {
      expect(await caught(() => drafts.applyDraftPhoto(c(), own(draftId), gone))).toBeInstanceOf(drafts.RegistrationDraftChangedMeanwhileError);
    }
    expect(await photoState(c(), kept.photoId)).toBe('held');
    // A pending photo of another draft, or of another kind, is not this one.
    const other = await pendingPhoto(c(), own((await start(c(), P, worker)).draft.draftId), 'pan_card');
    expect(await caught(() => drafts.applyDraftPhoto(c(), own(draftId), other))).toBeInstanceOf(drafts.RegistrationDraftChangedMeanwhileError);
    const kind = await pendingPhoto(c(), own(draftId), 'selfie');
    expect(await caught(() => drafts.applyDraftPhoto(c(), own(draftId), { ...kind, kind: 'pan_card' }))).toBeInstanceOf(drafts.RegistrationDraftChangedMeanwhileError);
  });

  it.each(['refused', 'stopped, its text not sent', 'stopped, its text sent', 'replaced', 'submitted', 'erased', 'expired'])(
    'a draft that is %s: its photos, held and pending, are doomed at once; another draft’s are not (P5)',
    async (how) => {
      const { draftId, number, ids } = await draftWithPhotos();
      const pending = await pendingPhoto(c(), own(draftId), 'pan_card');
      const bystander = await draftWithPhotos(['selfie']);
      const person = async (): Promise<{ pariwarId: typeof P; memberId: MemberId }> => ({ pariwarId: P, memberId: await signedInPerson(c(), P, number) });
      if (how === 'refused') expect((await drafts.refuseRegistrationDraft(c(), await person(), nobody)).kind).toBe('deleted');
      if (how === 'stopped, its text not sent') expect(await stop(c(), own(draftId))).toBe('delete');
      if (how === 'stopped, its text sent') {
        await textIs(c(), draftId, 'accepted');
        expect(await stop(c(), own(draftId))).toBe('keep_bare');
      }
      if (how === 'replaced') {
        await ageDraft(c(), draftId, 721);
        expect((await start(c(), P, worker, { number })).plan).toBe('create');
      }
      if (how === 'submitted') await drafts.removeDraftsOfMember(bindScopedDb(c()), await person());
      if (how === 'erased') await drafts.eraseRegistrationDraftsOfMember(bindScopedDb(c()), await person());
      if (how === 'expired') await drafts.removeRegistrationDrafts(bindScopedDb(c()), P, [draftId]);
      expect(await Promise.all(ids.map((id) => photoState(c(), id)))).toEqual(['doomed', 'doomed', 'doomed']);
      expect(await photoState(c(), pending.photoId)).toBe('pending, doomed');
      expect(await photoState(c(), bystander.ids[0]!)).toBe('held');
    },
  );

  it.each(['undecided', 'accepted', 'expired'])('identity sent another way dooms them on a draft that is %s, and nobody else’s (AC8)', async (how) => {
    const d = how === 'accepted' ? await accepted() : await draftWithPhotos();
    const memberId = 'memberId' in d ? (d.memberId as MemberId) : await signedInPerson(c(), P, d.number);
    if (how === 'expired') await ageDraft(c(), d.draftId, 721);
    const bystander = await draftWithPhotos(['selfie']);
    expect(await drafts.doomDraftPhotosOfMember(c(), { pariwarId: P, memberId })).toBe(3);
    expect(await Promise.all(d.ids.map((id) => photoState(c(), id)))).toEqual(['doomed', 'doomed', 'doomed']);
    expect(await photoState(c(), bystander.ids[0]!)).toBe('held');
    expect(await drafts.doomDraftPhotosOfMember(c(), { pariwarId: P, memberId })).toBe(0);
    expect(await drafts.doomDraftPhotosOfMember(c(), { pariwarId: P, memberId: await signedInPerson(c(), P, newNumber()) })).toBe(0);
  });

  it('after Continue the worker’s list says nothing of photos, whatever becomes of them (P9)', async () => {
    const { draftId, memberId } = await accepted();
    const before = await flagsInList(draftId);
    expect(before).toMatchObject(NO_PHOTO);
    const [first] = await drafts.readOfferedDraftPhotos(c(), { pariwarId: P, memberId });
    await drafts.deleteUsedDraftPhoto(c(), { pariwarId: P, photoId: first!.photoId });
    expect(await flagsInList(draftId)).toEqual(before);
  });

  it('offered to the member who accepted the draft, in one order, and to nobody else (P3)', async () => {
    const { draftId, memberId, ids } = await accepted(['selfie', 'pan_card']);
    const mine = await drafts.readOfferedDraftPhotos(c(), { pariwarId: P, memberId });
    expect(mine.map((p) => [p.kind, p.photoId, p.draftId, p.fieldWorkerId, p.byteSize])).toEqual([
      ['pan_card', ids[1], draftId, worker, 1234],
      ['selfie', ids[0], draftId, worker, 1234],
    ]);
    expect(await drafts.openDraftValue(mine[0]!.storageObjectKeyCiphertext, { pariwarId: P, draftId }, crypto)).toContain(`registration-drafts/${ids[1]!}`);
    expect(await drafts.readPersonsDraft(c(), { pariwarId: P, memberId })).toMatchObject({ kind: 'accepted', photos: ['pan_card', 'selfie'] });
    // Someone else; and the person of a draft not yet accepted.
    const undecided = await draftWithPhotos(['selfie']);
    for (const m of [await signedInPerson(c(), P, newNumber()), await signedInPerson(c(), P, undecided.number)]) {
      expect(await drafts.readOfferedDraftPhotos(c(), { pariwarId: P, memberId: m })).toEqual([]);
      expect((await drafts.lockOfferedDraftPhotos(c(), { pariwarId: P, memberId: m }, [...ids, ...undecided.ids])).size).toBe(0);
    }
    expect([...(await drafts.lockOfferedDraftPhotos(c(), { pariwarId: P, memberId }, [...ids, ...undecided.ids]))].sort()).toEqual([...ids].sort());
    await ageDraft(c(), draftId, 721);
    expect(await drafts.readOfferedDraftPhotos(c(), { pariwarId: P, memberId })).toEqual([]);
    expect((await drafts.lockOfferedDraftPhotos(c(), { pariwarId: P, memberId }, ids)).size).toBe(0);
  });

  it('once identity is sent, the person’s draft names no photos', async () => {
    const { number } = await draftWithPhotos();
    const memberId = await signedInPerson(c(), P, number, { identitySent: true });
    await drafts.acceptRegistrationDraft(c(), { pariwarId: P, memberId });
    expect(await drafts.readPersonsDraft(c(), { pariwarId: P, memberId })).toMatchObject({ kind: 'accepted', photos: [] });
  });

  it('a used photo’s row is gone; one that is not held cannot be used (P4)', async () => {
    const { memberId, ids } = await accepted(['pan_card', 'selfie']);
    await drafts.deleteUsedDraftPhoto(c(), { pariwarId: P, photoId: ids[0]! });
    expect(await photoState(c(), ids[0]!)).toBe('gone');
    expect((await drafts.readOfferedDraftPhotos(c(), { pariwarId: P, memberId })).map((p) => p.kind)).toEqual(['selfie']);
    await drafts.doomDraftPhotosOfMember(c(), { pariwarId: P, memberId });
    for (const photoId of ids) expect(await caught(() => drafts.deleteUsedDraftPhoto(c(), { pariwarId: P, photoId }))).toBeInstanceOf(Error);
    expect(await photoState(c(), ids[1]!)).toBe('doomed');
  });

  it('right after a Stop: the doomed photos that were stored, never one whose upload may still be running', async () => {
    const { draftId, ids } = await draftWithPhotos(['pan_card']);
    await pendingPhoto(c(), own(draftId), 'selfie');
    const other = await draftWithPhotos(['pan_card']);
    expect(await drafts.readDoomedPhotosOfDraft(c(), own(draftId))).toEqual([]);
    for (const id of [draftId, other.draftId]) await stop(c(), own(id));
    expect((await drafts.readDoomedPhotosOfDraft(c(), own(draftId))).map((p) => p.photoId)).toEqual(ids);
  });

  it('the database’s own rules: only the two dates move, each once, and a doomed photo is never held; one held photo a kind', async () => {
    const { draftId, ids } = await draftWithPhotos(['pan_card']);
    const pending = await pendingPhoto(c(), own(draftId), 'pan_card');
    const doomed = await pendingPhoto(c(), own(draftId), 'selfie');
    await agePhoto(c(), ids[0]!, 1);
    await c().query('RESET ROLE'); // no grant in the way: the trigger, the index and the CHECKs
    const set = (what: string, id: string, code: string, constraint?: string) => expectSqlRejected(c(), `UPDATE registration_draft_photos SET ${what} WHERE photo_id = $1`, [id], code, constraint);
    for (const what of ['photo_id = gen_random_uuid()', 'pariwar_id = gen_random_uuid()', 'draft_id = gen_random_uuid()', `kind = 'selfie'`, `storage_object_key_ciphertext = 'x'`, 'byte_size = 1', 'captured_at = now()']) {
      await set(what, ids[0]!, '23000');
    }
    await set('stored_at = clock_timestamp()', ids[0]!, '23000');
    await set('stored_at = NULL', ids[0]!, '23000');
    await set('stored_at = clock_timestamp()', pending.photoId, '23505', 'registration_draft_photos_one_held_uq');
    await c().query('UPDATE registration_draft_photos SET doomed_at = clock_timestamp() WHERE photo_id = $1', [doomed.photoId]); // CONTROL
    await set('stored_at = clock_timestamp()', doomed.photoId, '23000');
    await set('doomed_at = NULL', doomed.photoId, '23000');
    const insert = `INSERT INTO registration_draft_photos (photo_id, pariwar_id, draft_id, kind, storage_object_key_ciphertext, byte_size) VALUES (gen_random_uuid(), $1, $2, $3, 'x', $4)`;
    await expectSqlRejected(c(), insert, [P, draftId, 'passport', 1], '23514', 'registration_draft_photos_kind_check');
    await expectSqlRejected(c(), insert, [P, draftId, 'selfie', 0], '23514', 'registration_draft_photos_byte_size_check');
  });
});
