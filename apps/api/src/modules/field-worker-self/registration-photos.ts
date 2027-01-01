// A field worker photographs the person's PAN card, masked Aadhaar or face into the registration they started — Story 13.9a (Task 4; AC1–AC4, AC13; P1, P6, P8).
//
//   `POST /api/v1/field-worker/me/registrations/:draftId/photos?kind=`   multipart, ONE field `file`, `Idempotency-Key`
//
// ⭐ THE ORDER OF REFUSALS (AC2). (1) 404, the drafts switch; (2) 403, the guard; (3) 429; (4) 409 `photos_closed`, before the body is read; (5) the key's own
// answers; (6) the body, by the member upload's own rules and codes; (7) the draft's rules, asked before the safety scan (Story 7.23), again before anything is
// stored, and under lock at the end.
// ⭐ NO OBJECT WITHOUT A ROW (AC3, P6). The pending row is COMMITTED, then the object is put, then one transaction holds it. Nothing here deletes an object
// after a COMMIT that may have landed: whatever is not held stays pending, and the hourly job deletes a pending row and its object after an hour. Only a
// REFUSAL of the last transaction, which is certain, deletes the object at once.
// ⛔ A transaction open during the body, the key service or the store. ⛔ A photo, a link, a key or a size in the answer (P1).

import { randomUUID } from 'node:crypto';

import { RegistrationDraftParams, RegistrationDraftPhotoQuery, RegistrationDraftWriteResponse } from '@twt/contracts';
import { ids, registrationDraft as drafts } from '@twt/domain';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { ApiError } from '../../http-errors.js';
import { scanUpload, uploadDoor } from '../../lib/scan-upload.js';
import { createFieldWorkerWriteSupport } from '../field-worker/write-support.js';
import { photoRefused, readIdentityPhoto } from '../kyc-documents/photo-upload.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { mapDraftError } from '../registration-draft/errors.js';
import { askPhotoStore, deleteUnheldDraftPhotoObject, registrationDraftPhotoObjectKey } from '../registration-draft/photo-objects.js';
import { createRegistrationRouteSupport, draftOf, REGISTRATIONS_BASE, registrationPhotosOpen, workerOf, writeAnswer } from './registration-support.js';

/** The draft's own rules, each thrown BEFORE the COMMIT: after one of these the photo is certainly not held. */
const isDraftRefusal = (err: unknown): boolean =>
  err instanceof drafts.RegistrationDraftNotFoundError ||
  err instanceof drafts.RegistrationDraftAlreadyAcceptedError ||
  err instanceof drafts.RegistrationDraftWorkerNotActiveError ||
  err instanceof drafts.RegistrationDraftChangedMeanwhileError;

export function registerFieldWorkerRegistrationPhotoRoutes(app: FastifyInstance, deps: AppDeps): void {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { route, write, audited } = createRegistrationRouteSupport(deps);
  const { tenantWrite } = createFieldWorkerWriteSupport(deps);

  r.post(
    `${REGISTRATIONS_BASE}/:draftId/photos`,
    route(write(), {
      params: RegistrationDraftParams,
      querystring: RegistrationDraftPhotoQuery,
      consumes: ['multipart/form-data'],
      response: { 200: RegistrationDraftWriteResponse },
    }),
    async (request, reply) => {
      const fieldWorkerId = workerOf(request);
      const draftId = draftOf(request);
      const { kind } = request.query as RegistrationDraftPhotoQuery;
      if (!(await registrationPhotosOpen(deps, request))) {
        throw new ApiError(409, 'registration_draft.photos_closed', 'Photos cannot be added just now');
      }
      const out = await tenantWrite(
        request,
        (p, a) => `registration_draft.photo:${p}:${a}:${fieldWorkerId}:${draftId}:${kind}`,
        async (ctx) => {
          const photo = await readIdentityPhoto(request);
          const pariwarId = ids.pariwarId(ctx.pariwarId);
          // Story 7.23 — ⭐ the draft first: a refused scan writes an audit line that names it, so it must be one this worker may save to.
          const asked = await openScopeTx(deps, pariwarId);
          try {
            await drafts.checkDraftSave(asked.client, { pariwarId, fieldWorkerId, draftId });
          } catch (err) {
            return mapDraftError(err);
          } finally {
            await closeScopeTx(asked, false);
          }
          const bytes = await scanUpload(
            deps,
            request,
            photo,
            uploadDoor('draft_identity_photo', { actorId: ctx.actorId, pariwarId: ctx.pariwarId, record: `registration-draft:${draftId}` }, photoRefused),
          );
          const photoId = ids.registrationDraftPhotoId(randomUUID());
          const objectKey = registrationDraftPhotoObjectKey(pariwarId, photoId);
          const storageObjectKeyCiphertext = await drafts.sealDraftValue(objectKey, { pariwarId, draftId }, deps.encryption);
          const pending = await openScopeTx(deps, pariwarId);
          let ok = false;
          try {
            await drafts.checkDraftSave(pending.client, { pariwarId, fieldWorkerId, draftId });
            await drafts.insertPendingDraftPhoto(pending.client, { pariwarId, draftId, photoId, kind, storageObjectKeyCiphertext, byteSize: bytes.length });
            ok = true;
          } catch (err) {
            // ⚠ Mapped HERE too: `tenantWrite` maps what `prepare` throws by the worker surface's own table, which has none of the draft's refusals.
            return mapDraftError(err);
          } finally {
            await closeScopeTx(pending, ok);
          }
          await askPhotoStore(() => deps.identityDocumentStorage.put(objectKey, bytes, { contentType: 'image/jpeg' }));
          return { photoId, objectKey };
        },
        async (ctx, photo): Promise<RegistrationDraftWriteResponse> => {
          try {
            const own = { pariwarId: ids.pariwarId(ctx.pariwarId), fieldWorkerId, draftId };
            await drafts.checkDraftSave(ctx.scopeTx.client, own);
            return writeAnswer(
              await audited(ctx, fieldWorkerId, draftId, `${kind}_saved`, () => drafts.applyDraftPhoto(ctx.scopeTx.client, own, { photoId: photo.photoId, kind })),
            );
          } catch (err) {
            if (isDraftRefusal(err)) {
              await closeScopeTx(ctx.scopeTx, false); // ⛔ a lock held while the store is asked; closing it twice does nothing
              await deleteUnheldDraftPhotoObject(deps, request.log, photo.photoId, photo.objectKey);
            }
            return mapDraftError(err);
          }
        },
      );
      return reply.header('Cache-Control', 'no-store').send(out);
    },
  );
}
