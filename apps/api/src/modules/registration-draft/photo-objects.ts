// The photos of a registration draft, on the API's side of the store — Story 13.9a (AC8, AC9; P5, P6, P8): the object's name, the delete right after a
// draft ends, and the marking when the person's identity went another way. The rows are `registration-draft/photos.ts`'s, in the domain.
//
// ⛔ A key or a link in a log line, an audit line or an answer: ids and an error's class only.

import { ids, registrationDraft as drafts } from '@twt/domain';
import type { FastifyBaseLogger } from 'fastify';

import type { AppDeps } from '../../context.js';
import type { ScopeTx } from '../../types.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';

/**
 * The object's name, minted by the server. ⛔ The draft's or the member's id in it: the path is visible in a signed link (P8). ⚠ It keeps this path when
 * the person uses the photo, so what lies under `registration-drafts/` may be a MEMBER's own photo: ⛔ never delete by the path.
 */
export function registrationDraftPhotoObjectKey(pariwarId: string, photoId: ids.RegistrationDraftPhotoId): string {
  return `pariwar/${pariwarId.toLowerCase()}/registration-drafts/${photoId}`;
}

const errorName = (err: unknown): string => (err instanceof Error ? err.name : typeof err);
/** A store's own code, where it has one that cannot carry a path: a status number, or a short word such as `ECONNRESET`. */
const errorCode = (err: unknown): string => {
  const code = (err as { code?: unknown } | null)?.code;
  return typeof code === 'number' || (typeof code === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(code)) ? ` ${code}` : '';
};

/** Ask the store. ⛔ Its own error passed on: a store names the object in it, and an error nobody catches is logged with its message (P8). */
export async function askPhotoStore<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    throw new Error(`the photo store failed [${errorName(err)}${errorCode(err)}]`);
  }
}

/** Delete one object whose row is NOT held, best effort: the row stays, and the hourly job deletes the object again and then the row. */
export async function deleteUnheldDraftPhotoObject(deps: AppDeps, log: FastifyBaseLogger, photoId: ids.RegistrationDraftPhotoId, objectKey: string): Promise<void> {
  try {
    await deps.identityDocumentStorage.delete(objectKey);
  } catch (err) {
    log.warn({ photoId, errorName: errorName(err) }, 'registration-draft: a photo that was not kept could not be deleted now; the hourly job deletes it');
  }
}

/** How long a Stop or a "This wasn't me" waits for the store before it answers. The phone gives up at 15 seconds, and the act has already happened. */
export const DOOMED_PHOTO_DELETE_WAIT_MS = 5_000;

type DraftOfPhotos = { readonly pariwarId: ids.PariwarId; readonly draftId: ids.RegistrationDraftId };

/**
 * Right after the COMMIT of a Stop or a "This wasn't me": the draft's doomed photos, the object first and then the row. Best effort, never throws: whatever
 * is left is the hourly job's. A photo not yet confirmed stored is skipped, because its upload may still be writing the object (AC10). The caller is held
 * no longer than `DOOMED_PHOTO_DELETE_WAIT_MS`; the deleting goes on by itself after that.
 */
export async function deleteDoomedDraftPhotos(deps: AppDeps, log: FastifyBaseLogger, s: DraftOfPhotos): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const waited = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, DOOMED_PHOTO_DELETE_WAIT_MS);
  });
  try {
    await Promise.race([deleteEachDoomedPhoto(deps, log, s), waited]);
  } finally {
    clearTimeout(timer);
  }
}

async function deleteEachDoomedPhoto(deps: AppDeps, log: FastifyBaseLogger, s: DraftOfPhotos): Promise<void> {
  const inScope = async <T>(run: (tx: ScopeTx) => Promise<T>): Promise<T> => {
    const tx = await openScopeTx(deps, s.pariwarId);
    let ok = false;
    try {
      const out = await run(tx);
      ok = true;
      return out;
    } finally {
      await closeScopeTx(tx, ok);
    }
  };
  try {
    for (const photo of await inScope((tx) => drafts.readDoomedPhotosOfDraft(tx.client, s))) {
      try {
        await deps.identityDocumentStorage.delete(await drafts.openDraftValue(photo.storageObjectKeyCiphertext, s, deps.encryption));
        await inScope((tx) => drafts.deleteDoomedPhotoRow(tx.client, photo));
      } catch (err) {
        log.warn({ photoId: photo.photoId, errorName: errorName(err) }, 'registration-draft: a photo could not be deleted now; the hourly job tries again');
      }
    }
  } catch (err) {
    log.warn({ draftId: s.draftId, errorName: errorName(err) }, 'registration-draft: the photos to delete could not be read; the hourly job deletes them');
  }
}

/**
 * AC8 — the person's identity has just been sent, by whatever way: what a field worker photographed for them is no longer needed, whether or not they pressed
 * Continue. In the caller's transaction, under a SAVEPOINT: a failure is logged and never fails the identity step; day 30 deletes them then.
 * ⚠ The caller took the person's `member_joining` lock before it read their state (`lockMemberJoining`).
 */
export async function doomDraftPhotosAfterIdentity(scopeTx: ScopeTx, log: FastifyBaseLogger, s: { readonly pariwarId: ids.PariwarId; readonly memberId: ids.MemberId }): Promise<void> {
  await scopeTx.client.query('SAVEPOINT draft_photos_after_identity');
  try {
    await drafts.doomDraftPhotosOfMember(scopeTx.client, s);
    await scopeTx.client.query('RELEASE SAVEPOINT draft_photos_after_identity');
  } catch (err) {
    await scopeTx.client.query('ROLLBACK TO SAVEPOINT draft_photos_after_identity');
    log.error({ memberId: s.memberId, errorName: errorName(err) }, 'registration-draft: the photos of a person whose identity was sent were not marked; day 30 deletes them');
  }
}
