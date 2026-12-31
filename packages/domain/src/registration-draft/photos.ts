// Story 13.9a — the photos a field worker takes for a draft: the PAN card, the masked Aadhaar, the person's face. THE only writer of
// `registration_draft_photos` (a source fence, `tests/registration-draft/fences.test.ts`). Every function runs on the caller's transaction.
//
// PENDING: the row is committed, the object not confirmed stored. HELD: stored, at most one per draft and kind. DOOMED: the object goes, then the row.
// Every way a draft ends or empties dooms its photos in that same transaction (P5): the remover, a stop that keeps the bare row, identity sent
// another way. Only the person's own use takes one out of here undoomed: `deleteUsedDraftPhoto`, in the transaction that stores their copy (P4).
//
// ⭐ LOCK ORDER, one for all: the member's intake lock → their `member_joining` lock → the WORKER row (the worker's acts only) → the DRAFT row → its
// PHOTO rows. ⛔ The intake lock while holding `member_joining`. So whoever removes a draft deletes the draft row FIRST and dooms second: the other
// order deadlocks with a person who holds the draft and then takes its photos. `concurrency.spec.ts` runs the pairs.
//
// On the worker's and the person's side a photo of an expired draft is gone, before the hourly job has run. Dooming and the job do ⛔ ask that.
// ⛔ A key is opened or sealed here: ciphertext in, ciphertext out (KD12).

import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import type pg from 'pg';

import type { Db } from '../db.js';
import type { FieldWorkerId, MemberId, PariwarId, RegistrationDraftId, RegistrationDraftPhotoId } from '../ids/index.js';
import { IDENTITY_DOCUMENT_KINDS, type IdentityDocumentKind } from '../schema/member_identity_documents.js';
import { registrationDraftPhotos } from '../schema/registration_drafts.js';
import { RegistrationDraftChangedMeanwhileError } from './errors.js';

/** A photo never confirmed stored is left alone this long: its upload may still be writing the object (AC10). */
export const DRAFT_PHOTO_UPLOAD_GRACE_MINUTES = 60;
/** A photo still here this long after it became due is reported. */
export const DRAFT_PHOTO_STUCK_HOURS = 24;

const HELD = (p: string): string => `${p}.stored_at IS NOT NULL AND ${p}.doomed_at IS NULL`;

export type DraftPhotoFlagsRaw = Readonly<Record<`has_${IdentityDocumentKind}`, boolean>>;

/**
 * Whether each photo is held, for a row of `registration_drafts` known as `draft` in the statement: true while the draft is UNDECIDED only, so
 * nothing the person does after Continue changes a worker's answer (P9). ⚠ The outer column is QUALIFIED: a bare `draft_id` binds to the photo
 * table's own, and every draft then shows every photo (TR1).
 */
export function draftPhotoFlagColumns(draft: string): string {
  return IDENTITY_DOCUMENT_KINDS.map(
    (kind) =>
      `(${draft}.accepted_at IS NULL AND ${draft}.stopped_at IS NULL AND EXISTS (SELECT 1 FROM registration_draft_photos p
          WHERE p.pariwar_id = ${draft}.pariwar_id AND p.draft_id = ${draft}.draft_id AND p.kind = '${kind}' AND ${HELD('p')})) AS has_${kind}`,
  ).join(', ');
}

/** The kinds held for the draft `draft`, whatever its state, as a SQL array in the one order (`IDENTITY_DOCUMENT_KINDS`). */
export function heldDraftPhotoKindsSql(draft: string): string {
  return `ARRAY(SELECT p.kind FROM registration_draft_photos p
                 WHERE p.pariwar_id = ${draft}.pariwar_id AND p.draft_id = ${draft}.draft_id AND ${HELD('p')}
                 ORDER BY ${KIND_ORDER('p')})`;
}
const KIND_ORDER = (p: string): string => `array_position(ARRAY[${IDENTITY_DOCUMENT_KINDS.map((k) => `'${k}'`).join(', ')}], ${p}.kind)`;

// ── The worker's upload (AC2, AC3) ───────────────────────────────────────────────────────────────────────────────────────────

export interface PendingDraftPhoto {
  readonly pariwarId: PariwarId;
  readonly draftId: RegistrationDraftId;
  readonly photoId: RegistrationDraftPhotoId;
  readonly kind: IdentityDocumentKind;
  readonly storageObjectKeyCiphertext: string;
  readonly byteSize: number;
}

/** The row that must be COMMITTED before the object is put (P6). The caller holds the draft and has checked it (`checkDraftSave`). */
export async function insertPendingDraftPhoto(client: pg.PoolClient, i: PendingDraftPhoto): Promise<void> {
  await client.query(
    `INSERT INTO registration_draft_photos (photo_id, pariwar_id, draft_id, kind, storage_object_key_ciphertext, byte_size)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [i.photoId, i.pariwarId, i.draftId, i.kind, i.storageObjectKeyCiphertext, i.byteSize],
  );
}

/**
 * The object is stored: this photo becomes the draft's one of its kind, and the one before it is doomed. The caller holds the draft and has checked
 * it again.
 * @throws RegistrationDraftChangedMeanwhileError — the row is gone or doomed: the draft was stopped and re-opened during the upload.
 */
export async function holdDraftPhoto(client: pg.PoolClient, i: Pick<PendingDraftPhoto, 'pariwarId' | 'draftId' | 'photoId' | 'kind'>): Promise<void> {
  const mine = await client.query(
    `SELECT 1 FROM registration_draft_photos
      WHERE pariwar_id = $1 AND draft_id = $2 AND photo_id = $3 AND kind = $4 AND stored_at IS NULL AND doomed_at IS NULL
      FOR UPDATE`,
    [i.pariwarId, i.draftId, i.photoId, i.kind],
  );
  if (mine.rowCount !== 1) throw new RegistrationDraftChangedMeanwhileError();
  await client.query(
    `UPDATE registration_draft_photos p SET doomed_at = clock_timestamp() WHERE p.pariwar_id = $1 AND p.draft_id = $2 AND p.kind = $3 AND ${HELD('p')}`,
    [i.pariwarId, i.draftId, i.kind],
  );
  await client.query(`UPDATE registration_draft_photos SET stored_at = clock_timestamp() WHERE pariwar_id = $1 AND photo_id = $2`, [i.pariwarId, i.photoId]);
}

// ── Dooming (AC8, AC9; P5) ───────────────────────────────────────────────────────────────────────────────────────────────────

/** Every photo of these drafts, held and pending. The caller deleted or locked the drafts first. A drizzle `Db`, as the remover has. */
export async function doomPhotosOfDrafts(db: Db, pariwarId: PariwarId, draftIds: readonly RegistrationDraftId[]): Promise<void> {
  if (draftIds.length === 0) return;
  await db
    .update(registrationDraftPhotos)
    .set({ doomedAt: sql`clock_timestamp()` })
    .where(
      and(
        eq(registrationDraftPhotos.pariwarId, pariwarId),
        inArray(registrationDraftPhotos.draftId, [...draftIds]),
        isNull(registrationDraftPhotos.doomedAt),
      ),
    );
}

/** The person this draft is for, by their session. */
export interface DraftPhotoPerson {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
}

/**
 * AC8 — the person's identity went another way: every photo of any draft on their number, decided or not, expired or not. The drafts are locked
 * first (the header). Returns how many were doomed. ⚠ The caller holds the person's `member_joining` lock.
 */
export async function doomDraftPhotosOfMember(client: pg.PoolClient, s: DraftPhotoPerson): Promise<number> {
  const drafts = await client.query<{ draft_id: RegistrationDraftId }>(
    `SELECT d.draft_id FROM registration_drafts d
      WHERE d.pariwar_id = $1
        AND (d.accepted_member_id = $2
             OR d.mobile_blind_index IN (SELECT i.mobile_blind_index FROM member_identities i WHERE i.pariwar_id = $1 AND i.member_id = $2))
      ORDER BY d.draft_id
      FOR UPDATE OF d`,
    [s.pariwarId, s.memberId],
  );
  const doomed = await client.query(
    `UPDATE registration_draft_photos SET doomed_at = clock_timestamp() WHERE pariwar_id = $1 AND draft_id = ANY($2::uuid[]) AND doomed_at IS NULL`,
    [s.pariwarId, drafts.rows.map((r) => r.draft_id)],
  );
  return doomed.rowCount ?? 0;
}

// ── The person's side (AC5–AC7) ──────────────────────────────────────────────────────────────────────────────────────────────

export interface OfferedDraftPhoto {
  readonly draftId: RegistrationDraftId;
  readonly fieldWorkerId: FieldWorkerId;
  readonly photoId: RegistrationDraftPhotoId;
  readonly kind: IdentityDocumentKind;
  /** Opened with `openDraftValue`, under the draft's id. */
  readonly storageObjectKeyCiphertext: string;
  readonly byteSize: number;
}

/**
 * The held photos of the draft THIS member accepted (P3), in the one order. ⚠ Neither the member's state nor what they already hold is looked at:
 * the caller's gate does the first and it takes the held kinds out itself. ⛔ A lock.
 */
export async function readOfferedDraftPhotos(client: pg.PoolClient, s: DraftPhotoPerson): Promise<OfferedDraftPhoto[]> {
  const { rows } = await client.query<{
    draft_id: RegistrationDraftId;
    field_worker_id: FieldWorkerId;
    photo_id: RegistrationDraftPhotoId;
    kind: IdentityDocumentKind;
    storage_object_key_ciphertext: string;
    byte_size: number;
  }>(
    `SELECT d.draft_id, d.field_worker_id, p.photo_id, p.kind, p.storage_object_key_ciphertext, p.byte_size
       FROM registration_drafts d
       JOIN registration_draft_photos p ON p.pariwar_id = d.pariwar_id AND p.draft_id = d.draft_id AND ${HELD('p')}
      WHERE d.pariwar_id = $1 AND d.accepted_member_id = $2 AND d.expires_at > clock_timestamp()
      ORDER BY ${KIND_ORDER('p')}`,
    [s.pariwarId, s.memberId],
  );
  return rows.map((r) => ({
    draftId: r.draft_id,
    fieldWorkerId: r.field_worker_id,
    photoId: r.photo_id,
    kind: r.kind,
    storageObjectKeyCiphertext: r.storage_object_key_ciphertext,
    byteSize: r.byte_size,
  }));
}

/** Lock the draft this member accepted, then the ones of `photoIds` that are still held. The caller holds intake, then `member_joining`. */
export async function lockOfferedDraftPhotos(
  client: pg.PoolClient,
  s: DraftPhotoPerson,
  photoIds: readonly RegistrationDraftPhotoId[],
): Promise<ReadonlySet<RegistrationDraftPhotoId>> {
  const draft = await client.query<{ draft_id: RegistrationDraftId }>(
    `SELECT draft_id FROM registration_drafts WHERE pariwar_id = $1 AND accepted_member_id = $2 AND expires_at > clock_timestamp() FOR UPDATE`,
    [s.pariwarId, s.memberId],
  );
  const photos = await client.query<{ photo_id: RegistrationDraftPhotoId }>(
    `SELECT p.photo_id FROM registration_draft_photos p
      WHERE p.pariwar_id = $1 AND p.draft_id = ANY($2::uuid[]) AND p.photo_id = ANY($3::uuid[]) AND ${HELD('p')}
      ORDER BY p.photo_id
      FOR UPDATE`,
    [s.pariwarId, draft.rows.map((r) => r.draft_id), [...photoIds]],
  );
  return new Set(photos.rows.map((r) => r.photo_id));
}

/** The person's own copy now points at the object: the draft's row goes in the same transaction, so no clean-up can reach the object (P4). */
export async function deleteUsedDraftPhoto(client: pg.PoolClient, i: { readonly pariwarId: PariwarId; readonly photoId: RegistrationDraftPhotoId }): Promise<void> {
  const gone = await client.query(`DELETE FROM registration_draft_photos p WHERE p.pariwar_id = $1 AND p.photo_id = $2 AND ${HELD('p')}`, [i.pariwarId, i.photoId]);
  if (gone.rowCount !== 1) throw new Error('registration-draft: the used photo was not held any more — it must be locked first');
}

// ── Deletion (AC9, AC10) ─────────────────────────────────────────────────────────────────────────────────────────────────────

export interface DraftPhotoToDelete {
  readonly pariwarId: PariwarId;
  readonly draftId: RegistrationDraftId;
  readonly photoId: RegistrationDraftPhotoId;
  readonly storageObjectKeyCiphertext: string;
}

interface ToDeleteRaw {
  pariwar_id: PariwarId;
  draft_id: RegistrationDraftId;
  photo_id: RegistrationDraftPhotoId;
  storage_object_key_ciphertext: string;
}
const toDelete = (r: ToDeleteRaw): DraftPhotoToDelete => ({
  pariwarId: r.pariwar_id,
  draftId: r.draft_id,
  photoId: r.photo_id,
  storageObjectKeyCiphertext: r.storage_object_key_ciphertext,
});

/** Right after a Stop or a "This wasn't me": the draft's doomed photos that were stored. ⛔ One never confirmed stored: its upload may still be running. */
export async function readDoomedPhotosOfDraft(
  client: pg.PoolClient,
  s: { readonly pariwarId: PariwarId; readonly draftId: RegistrationDraftId },
): Promise<DraftPhotoToDelete[]> {
  const { rows } = await client.query<ToDeleteRaw>(
    `SELECT pariwar_id, draft_id, photo_id, storage_object_key_ciphertext FROM registration_draft_photos
      WHERE pariwar_id = $1 AND draft_id = $2 AND stored_at IS NOT NULL AND doomed_at IS NOT NULL`,
    [s.pariwarId, s.draftId],
  );
  return rows.map(toDelete);
}

/**
 * The hourly job: every photo that was stored and is doomed, and every one never confirmed stored after its hour; the longest due first, without the
 * ones already tried in this run. `stuck`: due for over a day.
 * DELIBERATE (checklist family 9): it reads every Pariwar's rows, on the job's own BYPASSRLS login, each with its `pariwar_id`, which the delete
 * names. The caller proves the login can see them first. Re-examine if it ever returns a photo that is not to be deleted.
 */
export async function draftPhotosToDelete(
  q: Pick<pg.Pool, 'query'>,
  i: { readonly limit: number; readonly tried: readonly RegistrationDraftPhotoId[] },
): Promise<ReadonlyArray<DraftPhotoToDelete & { readonly neverStored: boolean; readonly stuck: boolean }>> {
  const { rows } = await q.query<ToDeleteRaw & { never_stored: boolean; stuck: boolean }>(
    `SELECT u.*, u.due_at <= clock_timestamp() - interval '${String(DRAFT_PHOTO_STUCK_HOURS)} hours' AS stuck
       FROM (SELECT pariwar_id, draft_id, photo_id, storage_object_key_ciphertext, false AS never_stored, doomed_at AS due_at
               FROM registration_draft_photos WHERE stored_at IS NOT NULL AND doomed_at IS NOT NULL
             UNION ALL
             SELECT pariwar_id, draft_id, photo_id, storage_object_key_ciphertext, true, captured_at + interval '${String(DRAFT_PHOTO_UPLOAD_GRACE_MINUTES)} minutes'
               FROM registration_draft_photos
              WHERE stored_at IS NULL AND captured_at <= clock_timestamp() - interval '${String(DRAFT_PHOTO_UPLOAD_GRACE_MINUTES)} minutes') u
      WHERE NOT (u.photo_id = ANY($2::uuid[]))
      ORDER BY u.due_at, u.photo_id
      LIMIT $1`,
    [i.limit, [...i.tried]],
  );
  return rows.map((r) => ({ ...toDelete(r), neverStored: r.never_stored, stuck: r.stuck }));
}

/**
 * Before the object of a photo never confirmed stored is deleted: doomed, so that an upload that comes back after its hour is refused instead of
 * holding a photo whose object has gone. False: it was stored meanwhile, or it is no longer there — leave it alone.
 */
export async function doomNeverStoredPhoto(client: pg.PoolClient, i: { readonly pariwarId: PariwarId; readonly photoId: RegistrationDraftPhotoId }): Promise<boolean> {
  const r = await client.query(
    `UPDATE registration_draft_photos SET doomed_at = coalesce(doomed_at, clock_timestamp()) WHERE pariwar_id = $1 AND photo_id = $2 AND stored_at IS NULL`,
    [i.pariwarId, i.photoId],
  );
  return r.rowCount === 1;
}

/** The object is gone: so does the row. ⛔ One that is not doomed. */
export async function deleteDoomedPhotoRow(client: pg.PoolClient, i: { readonly pariwarId: PariwarId; readonly photoId: RegistrationDraftPhotoId }): Promise<boolean> {
  const r = await client.query(`DELETE FROM registration_draft_photos WHERE pariwar_id = $1 AND photo_id = $2 AND doomed_at IS NOT NULL`, [i.pariwarId, i.photoId]);
  return r.rowCount === 1;
}
