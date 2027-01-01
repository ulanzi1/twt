// Story 3.16 (DL5, DL6, AC 2, AC 5, AC 6) — the member's identity photos when DigiLocker does not work: the storage consent, one
// photo at a time, what is held, and Submit. Every route: the member's session; the SAME fallback seam as the typed-in route
// (`isManualFallbackEnabled` — 409 `kyc.manual_fallback_disabled`), the member `pending-kyc`, ⛔ a DigiLocker profile (the
// manual route's codes). Story 3.16a (DL4): a JOINED member whose photos staff could not read is admitted too (the gate's
// `'resend'` mode, by the one re-send rule) to consent, status, upload and the NEW resend route — never to the signup submit.
//
// ⭐ I9 — the member's INTAKE key FIRST in every write transaction (`claim.lockAndReadDeathReport`, re-entrant), THEN an
// UNBOUNDED state re-read, THEN the gates — so two submits produce exactly one event and a submit cannot pair a PAN from one
// attempt with an Aadhaar from another.
// ⭐ The upload (DL6, F16): metadata stripped (the shared stripper), `put` with the object's own `Cache-Control: private,
// no-store`, THEN one transaction; the new object is deleted ONLY when that transaction CERTAINLY did not commit
// (`!committed && !outcomeUnknown` — memorial review Z1: a COMMIT that threw with a failed read-back may have landed, so the
// object is KEPT). A replaced object is deleted after COMMIT (the sweep retries a failure).
// ⭐ Story 13.9a — the photos a FIELD WORKER took into this person's registration: seen only after the person's own consent of the field-worker version, by the
// member who accepted the draft, and used by pointing the person's own copy at the SAME object while the draft's row goes in the same transaction (one
// object, one owner). Signup only: a re-send never looks at a draft.
// ⛔ I3: the request carries the image and `kind` only; ⛔ a number, OCR text or a barcode payload; the server never reads text
// out of an image. ⛔ The object key on the wire, in a log line or an audit line.

import { createHash, randomUUID } from 'node:crypto';

import {
  IDENTITY_DOCUMENT_URL_TTL_SECONDS,
  type IdentityDocumentKind,
  type KycDocumentsConsentRequest,
  type KycDocumentsConsentResponse,
  type KycDocumentsStatusResponse,
  type KycDocumentsSubmitRequest,
  type KycDocumentUploadQuery,
  type KycDocumentUploadResponse,
  type KycFieldWorkerPhotoLinkResponse,
  type KycFieldWorkerPhotoParams,
  type KycFieldWorkerPhotosUseRequest,
  type KycStatusResponse,
} from '@twt/contracts';
import { audit, canonicalJsonStringify, claim, idempotency, ids, kyc, member as memberDomain, registrationDraft as drafts } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
} from '../../http-errors.js';
import { readAfterAmbiguousCommit } from '../../lib/intake-readback.js';
import { scanUpload, uploadDoor } from '../../lib/scan-upload.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { payloadHash } from '../field-worker/write-support.js';
import { kycStatusBuilder } from '../kyc/kyc.handlers.js';
import { encryptKycField } from '../kyc/kyc-crypto.js';
import { isManualFallbackEnabled } from '../kyc/manual-fallback-seam.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { mapDraftError } from '../registration-draft/errors.js';
import { askPhotoStore, doomDraftPhotosAfterIdentity } from '../registration-draft/photo-objects.js';
import { decryptIdentityDocumentKey, encryptIdentityDocumentKey, identityDocumentObjectKey } from './crypto.js';
import { PHOTO_UPLOAD_CODES, photoRefused, readIdentityPhoto } from './photo-upload.js';

/** How long an upload's idempotency claim is held (the personal-event precedent). */
const UPLOAD_IDEMPOTENCY_TTL_SECONDS = 300;

export const CODES = {
  idempotencyKeyRequired: 'kyc_documents.idempotency_key_required',
  idempotencyInProgress: 'kyc_documents.idempotency_in_progress',
  consentRequired: 'kyc_documents.consent_required',
  ...PHOTO_UPLOAD_CODES,
  incomplete: 'kyc_documents.incomplete',
  deathReported: 'kyc_documents.not_available',
  // Story 13.9a — the photos a field worker took.
  noFieldWorkerPhotos: 'kyc_documents.no_field_worker_photos',
  photoNotFound: 'kyc_documents.not_found',
  auditUnavailable: 'kyc_documents.audit_unavailable',
} as const;

function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
  const memberIdStr = request.requestContext.actorId;
  const pariwarIdStr = request.requestContext.pariwarId;
  if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { memberIdStr, pariwarIdStr };
}

export function createKycDocumentsHandlers(deps: AppDeps) {
  const enc = deps.encryption;
  const idem = idempotency.createKeyedStore(deps.pool);
  const buildStatus = kycStatusBuilder(deps);

  /**
   * The gates every route shares — run AFTER the intake lock in a write transaction. Returns the state read (unbounded — the
   * replay of the member's whole stream, ⛔ an as-of read) and the MODE (Story 3.16a DL4), in this order:
   *   (1) the fallback seam closed ⇒ 409 `kyc.manual_fallback_disabled` FOR EVERYONE, first, as before;
   *   (2) `pending-kyc` ⇒ the DigiLocker check as before, then `'signup'` (Story 3.16's flow — I5, byte for byte);
   *   (3) else the ONE re-send rule (`identityDocumentResendIneligibility`, DL3 — given `routeClosed: false`, step (1) having
   *       answered the seam) `null` ⇒ `'resend'`;
   *   (4) else the SAME 409 `kyc.not_pending` as before (a `pending-fee` person who already submitted reads it as "done").
   * `locked`: the caller holds the intake lock and `lockIntake` already refused a standing death report; else the report is
   * read unlocked here (status and upload's pre-check — DL3's `death_reported` folds into (4)).
   */
  async function gate(
    scopeTx: ScopeTx,
    request: FastifyRequest,
    pariwarId: ids.PariwarId,
    memberId: ids.MemberId,
    opts: { readonly locked: boolean },
  ): Promise<{ readonly state: string; readonly mode: 'signup' | 'resend' }> {
    const state = await memberDomain.getCurrentMemberState(scopeTx.tx, memberId);
    const enabled = await isManualFallbackEnabled(deps, scopeTx.tx, {
      pariwarId,
      memberState: state,
      onError: (err) => request.log.warn({ err }, 'kyc-documents: manual-fallback flag lookup failed, using config default'),
    });
    if (!enabled) throw new ConflictError('Sending photos is not available', 'kyc.manual_fallback_disabled');
    if (state === 'pending-kyc') {
      const profile = await kyc.getMemberKycProfile(scopeTx.tx, pariwarId, memberId);
      if (profile?.source === 'digilocker') {
        throw new ConflictError('A DigiLocker-verified profile already exists', 'kyc.digilocker_profile_exists');
      }
      return { state, mode: 'signup' };
    }
    const deathReported = opts.locked ? false : await claim.isDeathReportStanding(scopeTx.tx, pariwarId, memberId);
    const facts = await memberDomain.readIdentityDocumentResendFacts(scopeTx.tx, pariwarId, memberId, { deathReported, routeClosed: false });
    if (memberDomain.identityDocumentResendIneligibility(facts) === null) return { state, mode: 'resend' };
    throw new ConflictError('Member is not pending-kyc', 'kyc.not_pending');
  }

  async function lockIntake(scopeTx: ScopeTx, pariwarId: ids.PariwarId, memberId: ids.MemberId): Promise<void> {
    if (await claim.lockAndReadDeathReport(scopeTx.client, pariwarId, memberId)) {
      throw new ConflictError('This is not available', CODES.deathReported);
    }
  }

  /** After COMMIT: delete each replaced object and record it; a failure is left to the sweep (DL7 (i)). */
  async function deleteReplacedObjects(
    request: FastifyRequest,
    pariwarIdStr: string,
    replaced: readonly kyc.DestroyedCopy[],
  ): Promise<void> {
    for (const copy of replaced) {
      try {
        const key = await decryptIdentityDocumentKey(copy.storageObjectKeyCiphertext, pariwarIdStr, enc);
        await deps.identityDocumentStorage.delete(key);
        const tx = await openScopeTx(deps, pariwarIdStr);
        let ok = false;
        try {
          await kyc.recordIdentityDocumentObjectDeleted(tx.tx, ids.pariwarId(pariwarIdStr), copy.documentId);
          ok = true;
        } finally {
          await closeScopeTx(tx, ok);
        }
      } catch (err) {
        request.log.warn(
          { documentId: copy.documentId, err: err instanceof Error ? err.name : 'unknown' },
          'kyc-documents: a replaced photo was not deleted now — the sweep retries it',
        );
      }
    }
  }

  /**
   * Z1 — the COMMIT threw: read the new row back on a fresh transaction, AFTER waiting (bounded) for the member's intake lock the
   * original transaction still holds (code review R30 — memorial's Z1; ⛔ a bare fresh read can say "not landed" for a COMMIT that
   * is about to land, and the compensating `delete` would then remove the object of a row that exists).
   * `true` landed · `false` did not · throws = unknown.
   */
  async function landed(pariwarIdStr: string, memberId: ids.MemberId, documentId: string): Promise<boolean> {
    const pariwarId = ids.pariwarId(pariwarIdStr);
    return readAfterAmbiguousCommit(deps, pariwarIdStr, pariwarId, memberId, async (tx) => {
      const all = await kyc.listIdentityDocumentsOfMember(tx.tx, pariwarId, memberId);
      return all.some((d) => d.documentId === documentId);
    });
  }

  /** Story 13.9a — the worker's photos this person may look at and use: of the draft THEY accepted, of a kind they do not hold themselves. */
  async function offeredPhotos(scopeTx: ScopeTx, pariwarId: ids.PariwarId, memberId: ids.MemberId, held: readonly IdentityDocumentKind[]): Promise<drafts.OfferedDraftPhoto[]> {
    return (await drafts.readOfferedDraftPhotos(scopeTx.client, { pariwarId, memberId })).filter((p) => !held.includes(p.kind));
  }

  const mayUseFieldWorkerPhotos = (scopeTx: ScopeTx, pariwarId: ids.PariwarId, memberId: ids.MemberId): Promise<boolean> =>
    kyc.hasOpenIdentityDocumentStorageConsent(scopeTx.tx, pariwarId, memberId, kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER);

  async function photosStatus(scopeTx: ScopeTx, pariwarId: ids.PariwarId, memberId: ids.MemberId, mode: 'signup' | 'resend'): Promise<KycDocumentsStatusResponse> {
    const held = await kyc.readHeldKindsInOpenSet(scopeTx.tx, pariwarId, memberId);
    const offered = mode === 'signup' ? await offeredPhotos(scopeTx, pariwarId, memberId, held) : [];
    return {
      held,
      consent_current: await kyc.hasOpenIdentityDocumentStorageConsentOfEitherVersion(scopeTx.tx, pariwarId, memberId),
      from_field_worker:
        offered.length === 0 ? null : { kinds: offered.map((p) => p.kind), consent_current: await mayUseFieldWorkerPhotos(scopeTx, pariwarId, memberId) },
    };
  }

  /** Run a read on its own scope transaction, which ends before anything else is asked. */
  async function readInScope<T>(pariwarIdStr: string, run: (tx: ScopeTx) => Promise<T>): Promise<T> {
    const tx = await openScopeTx(deps, pariwarIdStr);
    try {
      return await run(tx);
    } finally {
      await closeScopeTx(tx, false);
    }
  }

  return {
    /** POST /api/v1/member/kyc/documents/consent — the person's own tick (I5); idempotent for the current version. */
    async consent(request: FastifyRequest): Promise<KycDocumentsConsentResponse> {
      const body = request.body as KycDocumentsConsentRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const traceId = request.requestContext.traceId ?? null;
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let closed = false; // the scope transaction was already closed (COMMITTED) inside the audit chain
      try {
        await lockIntake(scopeTx, pariwarId, memberId);
        // Story 13.9a (AC5): BEFORE the state is read. "This wasn't me" and the other ways of sending identity take this lock and not the intake lock, so
        // without it a consent could be recorded for photos that had just gone.
        if (body.for === 'field_worker_photos') await drafts.lockMemberJoining(scopeTx.client, memberId);
        const { mode } = await gate(scopeTx, request, pariwarId, memberId, { locked: true });
        // Story 13.9a (AC5) — the field-worker version is recorded only while such a photo is offered, so that no record claims it for nothing.
        const version = body.for === 'field_worker_photos' ? kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER : kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION;
        if (body.for === 'field_worker_photos') {
          const held = await kyc.readHeldKindsInOpenSet(scopeTx.tx, pariwarId, memberId);
          if (mode !== 'signup' || (await offeredPhotos(scopeTx, pariwarId, memberId, held)).length === 0) {
            throw new ConflictError('There are no photos from a field worker any more', CODES.noFieldWorkerPhotos);
          }
        }
        // An open consent that already says it is REUSED: no new row, so no grant to audit (the first grant carries its line). To send photos either version
        // says it; to see a field worker's photos only its own does.
        const already =
          body.for === 'field_worker_photos'
            ? await kyc.hasOpenIdentityDocumentStorageConsent(scopeTx.tx, pariwarId, memberId, version)
            : await kyc.hasOpenIdentityDocumentStorageConsentOfEitherVersion(scopeTx.tx, pariwarId, memberId);
        if (!already) {
          // Code review R3 (AC 2; ADR-0030): the audit-or-throw chain every other member consent runs — the intent line is written
          // FIRST (servicePool, its own tx, a NON-PII hash over version + locale), its id is threaded into `recordConsent`, and a
          // failure of the write OR of the COMMIT (done INSIDE `mutate`) settles the chain with a `_rolled_back` line. ⛔ A consent
          // row with no `audit_id`; ⛔ an intent line left standing for a consent that never landed.
          // Code review R29 — a COMMIT that throws is AMBIGUOUS (its acknowledgement may be all that was lost): like the memorial
          // handlers' Z1 it is READ BACK — by the intent line's id, after waiting for the intake lock — and a consent that landed
          // RETURNS (⛔ throws: a throw writes `_rolled_back` for a consent that stands); only a certain "did not land" throws; an
          // unreadable outcome is RETURNED and thrown after the chain, so neither line is written for a row that may exist.
          const outcome = await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId: pariwarIdStr,
              actorId: memberIdStr,
              actorRole: null,
              action: 'member_kyc.document_consent_recorded',
              resourceLocator: `member:${memberIdStr}:identity-document-consent`,
              requestPayloadHash: createHash('sha256')
                .update(canonicalJsonStringify({ version, locale: body.locale }), 'utf8')
                .digest('hex'),
              traceId,
            },
            mutate: async ({ auditId }) => {
              await kyc.recordIdentityDocumentStorageConsent(scopeTx.tx, { pariwarId, memberId, locale: body.locale, auditId, version });
              ok = true;
              closed = true; // set BEFORE the COMMIT: if it throws, the `finally` below must not close a second time
              try {
                await closeScopeTx(scopeTx, true);
              } catch (commitErr) {
                let landedNow: boolean;
                try {
                  landedNow = await readAfterAmbiguousCommit(deps, pariwarIdStr, pariwarId, memberId, (tx) =>
                    kyc.identityDocumentConsentLanded(tx.tx, pariwarId, memberId, auditId),
                  );
                } catch (readErr) {
                  request.log.error(
                    { errorName: commitErr instanceof Error ? commitErr.name : typeof commitErr, readBackErrorName: readErr instanceof Error ? readErr.name : typeof readErr },
                    'kyc-documents: consent COMMIT failed and the read-back failed — outcome unknown',
                  );
                  return { kind: 'unknown', err: commitErr } as const; // returned, ⛔ thrown: a throw would write `_rolled_back`
                }
                if (!landedNow) throw commitErr;
                request.log.warn(
                  { errorName: commitErr instanceof Error ? commitErr.name : typeof commitErr },
                  'kyc-documents: consent COMMIT reported a failure but the consent landed (read back by its audit id) — answered as recorded',
                );
              }
              return { kind: 'recorded' } as const;
            },
          });
          if (outcome.kind === 'unknown') throw outcome.err;
        }
        ok = true;
      } finally {
        if (!closed) await closeScopeTx(scopeTx, ok);
      }
      // ⛔ A second `emitAuthAudit` of the same action here (patch review F3): production's sink writes `audit_log_entries` too, so a
      // consent would carry TWO lines — the intent line above IS its audit line. A reuse writes none: nothing was recorded.
      // (The convention is the memorial handlers': the compensating chain for the writes that need an audit-or-throw, `emitAuthAudit`
      // for the rest — the upload's and the submit's lines are best-effort after COMMIT, accepted in round 1's dismissal #7.)
      return { consent_current: true };
    },

    /** GET /api/v1/member/kyc/documents — the kinds held in the open set (the app's resume) and the consent's currency. */
    async status(request: FastifyRequest): Promise<KycDocumentsStatusResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      try {
        const { mode } = await gate(scopeTx, request, pariwarId, memberId, { locked: false });
        return await photosStatus(scopeTx, pariwarId, memberId, mode);
      } finally {
        await closeScopeTx(scopeTx, false);
      }
    },

    /** POST /api/v1/member/kyc/documents?kind=… — ONE photo. 201, or the first response for a replayed Idempotency-Key. */
    async upload(request: FastifyRequest, reply: FastifyReply): Promise<KycDocumentUploadResponse> {
      const { kind } = request.query as KycDocumentUploadQuery;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const raw = request.headers['idempotency-key'];
      const key = (Array.isArray(raw) ? raw[0] : raw)?.trim();
      if (!key) throw new BadRequestError('An Idempotency-Key header is required', CODES.idempotencyKeyRequired);
      const idemKey = `kyc_documents.upload:${pariwarIdStr}:${memberIdStr.toLowerCase()}:${kind}:${key}`;
      const claimed = await idem.claim(idemKey, UPLOAD_IDEMPOTENCY_TTL_SECONDS);
      if (claimed === 'already_claimed') {
        const stored = await idem.getResult(idemKey);
        if (stored !== null) {
          void reply.status(201);
          return stored as KycDocumentUploadResponse;
        }
        throw new ConflictError('A request with this Idempotency-Key is already in progress', CODES.idempotencyInProgress);
      }

      let settled = false;
      try {
        // (1) The body — one JPEG, metadata stripped, within the cap (AC 6 (a)).
        const photo = await readIdentityPhoto(request);

        // (2) The gates and the consent, BEFORE anything is stored (re-checked under the lock below).
        {
          const pre = await openScopeTx(deps, pariwarIdStr);
          try {
            await gate(pre, request, pariwarId, memberId, { locked: false });
            if (!(await kyc.hasOpenIdentityDocumentStorageConsentOfEitherVersion(pre.tx, pariwarId, memberId))) {
              throw new ConflictError('Agree to the Trust keeping the photos first', CODES.consentRequired);
            }
          } finally {
            await closeScopeTx(pre, false);
          }
        }

        // (3) The safety scan (Story 7.23), with no transaction open.
        const bytes = await scanUpload(deps, request, photo, uploadDoor('identity_photo', { actorId: memberIdStr, pariwarId: pariwarIdStr }, photoRefused));

        // (4) Store the object, then ONE transaction under the intake lock.
        const documentId = randomUUID();
        const objectKey = identityDocumentObjectKey(pariwarIdStr, memberIdStr, documentId);
        const keyCiphertext = await encryptIdentityDocumentKey(objectKey, pariwarIdStr, enc);
        await askPhotoStore(() => deps.identityDocumentStorage.put(objectKey, bytes, { contentType: 'image/jpeg' }));
        let committed = false;
        let outcomeUnknown = false;
        let replaced: kyc.DestroyedCopy[] = [];
        try {
          const tx = await openScopeTx(deps, pariwarIdStr);
          let ok = false;
          try {
            await lockIntake(tx, pariwarId, memberId);
            await gate(tx, request, pariwarId, memberId, { locked: true });
            if (!(await kyc.hasOpenIdentityDocumentStorageConsentOfEitherVersion(tx.tx, pariwarId, memberId))) {
              throw new ConflictError('Agree to the Trust keeping the photos first', CODES.consentRequired);
            }
            replaced = (
              await kyc.storeIdentityDocumentCopy(tx.client, {
                pariwarId,
                memberId,
                documentId: ids.identityDocumentId(documentId),
                kind,
                storageObjectKeyCiphertext: keyCiphertext,
                byteSize: bytes.length,
              })
            ).replaced;
            ok = true;
          } finally {
            if (!ok) await closeScopeTx(tx, false);
          }
          try {
            await closeScopeTx(tx, true);
            committed = true;
          } catch (commitErr) {
            // Z1 — a COMMIT that threw is AMBIGUOUS (its acknowledgement may be all that was lost): read the row back.
            try {
              committed = await landed(pariwarIdStr, memberId, documentId);
            } catch {
              outcomeUnknown = true;
              request.log.error({ documentId }, 'kyc-documents: COMMIT failed and the read-back failed — outcome unknown, the photo is kept');
            }
            if (!committed) throw commitErr;
          }
        } catch (err) {
          if (!committed && !outcomeUnknown) {
            await deps.identityDocumentStorage.delete(objectKey).catch(() =>
              request.log.warn({ documentId }, 'kyc-documents: the compensating delete failed — an orphaned object'),
            );
          }
          throw err;
        }

        // (5) COMMITTED — the claim is no longer released; the audit line; the replaced objects; the stored result.
        settled = true;
        emitAuthAudit(deps, request, 'member_kyc.document_uploaded', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          // Code review R34: `context` is only HASHED into the persisted row — the locator is the ONE channel that names WHAT it was about.
          resourceLocator: `member:${memberIdStr.toLowerCase()}:identity-document:${documentId.toLowerCase()}`,
          context: { document_id: documentId, kind, byte_size: bytes.length, replaced: replaced.length },
        });
        await deleteReplacedObjects(request, pariwarIdStr, replaced);
        const response: KycDocumentUploadResponse = { document_id: documentId, kind };
        try {
          await idem.recordResult(idemKey, response);
        } catch (err) {
          request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'kyc-documents: idempotency result not stored');
        }
        void reply.status(201);
        return response;
      } finally {
        if (!settled) await idem.release(idemKey).catch(() => undefined);
      }
    },

    /** POST /api/v1/member/kyc/documents/submit — the typed name and date + every photo held ⇒ `pending-fee` (AC 6 (c)). */
    async submit(request: FastifyRequest): Promise<KycStatusResponse> {
      const body = request.body as KycDocumentsSubmitRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let status: KycStatusResponse;
      try {
        // I9 — the intake key FIRST, then the UNBOUNDED state read (footgun #74 (a)): a second submit waits here and then
        // finds the member in `pending-fee` (409 `kyc.not_pending`) — ⛔ a second event.
        await lockIntake(scopeTx, pariwarId, memberId);
        await drafts.lockMemberJoining(scopeTx.client, memberId); // before the state is read: Continue, "This wasn't me" and using a photo take it too
        const { state, mode } = await gate(scopeTx, request, pariwarId, memberId, { locked: true });
        // Story 3.16a DL4 (I2) — a JOINED member re-sends through `…/resend`: this submit would overwrite the typed identity and
        // project a lifecycle event. The same code a non-`pending-kyc` person always got here.
        if (mode !== 'signup') throw new ConflictError('Member is not pending-kyc', 'kyc.not_pending');
        const submitted = await kyc.submitIdentityDocumentSet(scopeTx.tx, pariwarId, memberId);
        if (!submitted.ok) {
          throw new ConflictError('Send all three photos first', CODES.incomplete, { missing: submitted.missing });
        }
        await kyc.upsertMemberKycProfile(scopeTx.tx, {
          memberId,
          pariwarId,
          nameCiphertext: await encryptKycField(body.name, pariwarIdStr, enc),
          dobCiphertext: await encryptKycField(body.dob, pariwarIdStr, enc),
          photoCiphertext: null,
          aadhaarMaskedId: null,
          verificationStrength: 'documents_uploaded',
          source: 'manual',
          trusteeVerified: false,
          kycTransactionId: null,
        });
        await memberDomain.projectMemberState(scopeTx.client, {
          memberId,
          pariwarId,
          eventType: 'member.kyc_manual_fallback',
          payload: { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'documents_uploaded' },
          actorId: memberIdStr,
        });
        await doomDraftPhotosAfterIdentity(scopeTx, request.log, { pariwarId, memberId });
        status = await buildStatus(scopeTx, pariwarId, memberId, request, state);
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      emitAuthAudit(deps, request, 'member_kyc.documents_submitted', {
        actorId: memberIdStr,
        pariwarId: pariwarIdStr,
        context: { source: 'documents' },
      });
      return status;
    },

    /**
     * Story 13.9a (AC6; P2, P8) — GET /api/v1/member/kyc/documents/from-field-worker/:kind: a 300-second link to ONE photo a field worker took. Not offered
     * (another's draft, used, replaced by the person's own, the draft gone) is one 404. The audit line is WRITTEN before the link exists: no line, no link.
     */
    async fieldWorkerPhotoLink(request: FastifyRequest, reply: FastifyReply): Promise<KycFieldWorkerPhotoLinkResponse> {
      const { kind } = request.params as KycFieldWorkerPhotoParams;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      void reply.header('Cache-Control', 'no-store');
      const photo = await readInScope(pariwarIdStr, async (tx) => {
        const { mode } = await gate(tx, request, pariwarId, memberId, { locked: false });
        const held = await kyc.readHeldKindsInOpenSet(tx.tx, pariwarId, memberId);
        const offered = mode === 'signup' ? (await offeredPhotos(tx, pariwarId, memberId, held)).find((p) => p.kind === kind) : undefined;
        if (offered === undefined) throw new NotFoundError('This photo is not here', CODES.photoNotFound);
        if (!(await mayUseFieldWorkerPhotos(tx, pariwarId, memberId))) throw new ConflictError('Agree to the Trust keeping the photos first', CODES.consentRequired);
        return offered;
      });
      let objectKey: string;
      try {
        objectKey = await drafts.openDraftValue(photo.storageObjectKeyCiphertext, { pariwarId, draftId: photo.draftId }, enc);
      } catch (err) {
        return mapDraftError(err);
      }
      try {
        await audit.writeAuditEntry(deps.servicePool, {
          pariwarId: pariwarIdStr,
          actorId: memberIdStr,
          actorRole: 'member',
          action: 'member_kyc.field_worker_photo_viewed',
          resourceLocator: `member/${memberId}/field_worker/${photo.fieldWorkerId}/registration_draft/${photo.draftId}/photo/${photo.photoId}`,
          requestPayloadHash: payloadHash({ member_id: memberId, draft_id: photo.draftId, photo_id: photo.photoId, kind }),
          traceId: request.requestContext.traceId ?? null,
          responseStatus: 200,
        });
      } catch (err) {
        request.log.error({ errorName: err instanceof Error ? err.name : typeof err }, 'kyc-documents: the audit line of a photo was not written — no link');
        throw new ServiceUnavailableError('This photo could not be shown. Try again shortly.', CODES.auditUnavailable);
      }
      const url = await askPhotoStore(() => deps.identityDocumentStorage.signedReadUrl(objectKey, IDENTITY_DOCUMENT_URL_TTL_SECONDS));
      return { url, expires_at: new Date(deps.clock().getTime() + IDENTITY_DOCUMENT_URL_TTL_SECONDS * 1000).toISOString() };
    },

    /**
     * Story 13.9a (AC7; P3, P4) — POST /api/v1/member/kyc/documents/from-field-worker: "Use". For each of the kinds still offered, the member's own copy is
     * stored pointing at the SAME object and the draft's row is deleted, in ONE transaction under the intake lock. ⭐ Audit-or-throw (⛔ `emitAuthAudit`, which
     * is best effort and drops a locator this long): the line is what ties the photos to the draft and its worker, so no line, no use. A repeat, or a kind
     * no longer there, changes nothing. `captured_at` is the day of use (QD6 A), by its default.
     */
    async useFieldWorkerPhotos(request: FastifyRequest): Promise<KycDocumentsStatusResponse> {
      const { kinds } = request.body as KycFieldWorkerPhotosUseRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const signupOnly = (mode: 'signup' | 'resend'): void => {
        if (mode !== 'signup') throw new ConflictError('Member is not pending-kyc', 'kyc.not_pending');
      };
      const agreed = async (tx: ScopeTx): Promise<void> => {
        if (!(await mayUseFieldWorkerPhotos(tx, pariwarId, memberId))) throw new ConflictError('Agree to the Trust keeping the photos first', CODES.consentRequired);
      };

      // (1) What is asked for and still offered; then, with no transaction open, each key sealed again for the member's class.
      const seen = await readInScope(pariwarIdStr, async (tx) => {
        const { mode } = await gate(tx, request, pariwarId, memberId, { locked: false });
        signupOnly(mode);
        const held = await kyc.readHeldKindsInOpenSet(tx.tx, pariwarId, memberId);
        const wanted = (await offeredPhotos(tx, pariwarId, memberId, held)).filter((p) => kinds.includes(p.kind));
        if (wanted.length > 0) await agreed(tx);
        return { wanted, status: await photosStatus(tx, pariwarId, memberId, mode) };
      });
      if (seen.wanted.length === 0) return seen.status;
      let sealed: { readonly photo: drafts.OfferedDraftPhoto; readonly documentId: ids.IdentityDocumentId; readonly keyCiphertext: string }[];
      try {
        sealed = await Promise.all(
          seen.wanted.map(async (photo) => ({
            photo,
            documentId: ids.identityDocumentId(randomUUID()),
            keyCiphertext: await encryptIdentityDocumentKey(
              await drafts.openDraftValue(photo.storageObjectKeyCiphertext, { pariwarId, draftId: photo.draftId }, enc),
              pariwarIdStr,
              enc,
            ),
          })),
        );
      } catch (err) {
        return mapDraftError(err);
      }

      // (2) ONE transaction. ⚠ The joining lock BEFORE the state is read: "This wasn't me", Submit and the other ways of sending identity take it too.
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let closed = false; // closed (COMMITTED) inside the audit chain
      try {
        await lockIntake(scopeTx, pariwarId, memberId);
        await drafts.lockMemberJoining(scopeTx.client, memberId);
        const { mode } = await gate(scopeTx, request, pariwarId, memberId, { locked: true });
        signupOnly(mode);
        await agreed(scopeTx);
        const held = await kyc.readHeldKindsInOpenSet(scopeTx.tx, pariwarId, memberId);
        const there = await drafts.lockOfferedDraftPhotos(scopeTx.client, { pariwarId, memberId }, sealed.map((x) => x.photo.photoId));
        const using = sealed.filter((x) => there.has(x.photo.photoId) && !held.includes(x.photo.kind));
        const first = using[0];
        if (first === undefined) return await photosStatus(scopeTx, pariwarId, memberId, mode);
        const documentIds = using.map((x) => x.documentId);
        const outcome = await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: {
            pariwarId: pariwarIdStr,
            actorId: memberIdStr,
            actorRole: 'member',
            action: 'member_kyc.field_worker_photos_adopted',
            resourceLocator: `member/${memberId}/field_worker/${first.photo.fieldWorkerId}/registration_draft/${first.photo.draftId}/identity_document/${documentIds.join(',')}`,
            requestPayloadHash: payloadHash({ member_id: memberId, draft_id: first.photo.draftId, kinds: using.map((x) => x.photo.kind), document_ids: documentIds }),
            traceId: request.requestContext.traceId ?? null,
          },
          mutate: async () => {
            for (const x of using) {
              await kyc.storeIdentityDocumentCopy(scopeTx.client, {
                pariwarId,
                memberId,
                documentId: x.documentId,
                kind: x.photo.kind,
                storageObjectKeyCiphertext: x.keyCiphertext,
                byteSize: x.photo.byteSize,
              });
              await drafts.deleteUsedDraftPhoto(scopeTx.client, { pariwarId, photoId: x.photo.photoId });
            }
            const status = await photosStatus(scopeTx, pariwarId, memberId, mode);
            closed = true; // set BEFORE the COMMIT: if it throws, the `finally` below must not close a second time
            try {
              await closeScopeTx(scopeTx, true);
            } catch (commitErr) {
              // The consent's rule (R29): a COMMIT that threw is AMBIGUOUS. One that landed is answered; an unreadable outcome is RETURNED, ⛔ thrown: a throw
              // would write `_rolled_back` for a use that may stand.
              let landedNow: boolean;
              try {
                landedNow = await landed(pariwarIdStr, memberId, first.documentId);
              } catch {
                request.log.error({ documentIds }, 'kyc-documents: using a field worker’s photos: COMMIT failed and the read-back failed — outcome unknown');
                return { kind: 'unknown', err: commitErr } as const;
              }
              if (!landedNow) throw commitErr;
            }
            return { kind: 'used', status } as const;
          },
        });
        if (outcome.kind === 'unknown') throw outcome.err;
        ok = true;
        return outcome.status;
      } finally {
        if (!closed) await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * Story 3.16a (DL4; `2026-11-29-531` Q1 (b) B) — POST /api/v1/member/kyc/documents/resend: a JOINED member whose photos staff
     * could not read sends the three photos held in their open set. The intake key FIRST (I6), then the gate's UNBOUNDED re-read —
     * it must answer `'resend'` (a `pending-kyc` person uses Story 3.16's submit ⇒ 409 `kyc.not_pending`); then, in ONE
     * transaction, the current set SUPERSEDED and the draft stamped (`supersedeAndSubmitIdentityDocumentSet`). ⛔ The KYC profile,
     * ⛔ a lifecycle event (I2): name, date of birth, strength and `trustee_verified` stay as they are. ⛔ Idempotency-Key — a
     * replay finds the new set awaiting review (DL3 step 6) and is refused `kyc.not_pending`. ⛔ Object store written, so ⛔
     * ambiguous-COMMIT read-back. The audit line is best effort after COMMIT (the submit's convention).
     */
    async resend(request: FastifyRequest): Promise<KycDocumentsStatusResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const memberId = ids.memberId(memberIdStr);
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      let status: KycDocumentsStatusResponse;
      try {
        await lockIntake(scopeTx, pariwarId, memberId);
        const { mode } = await gate(scopeTx, request, pariwarId, memberId, { locked: true });
        if (mode !== 'resend') throw new ConflictError('Member is not pending-kyc', 'kyc.not_pending');
        let sent: Awaited<ReturnType<typeof kyc.supersedeAndSubmitIdentityDocumentSet>>;
        try {
          sent = await kyc.supersedeAndSubmitIdentityDocumentSet(scopeTx.tx, pariwarId, memberId);
        } catch (err) {
          // The one-CURRENT index (0228) — unreachable under the intake lock; the belt maps it to the "already sent" code.
          const code = (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code;
          if (code === '23505') throw new ConflictError('Member is not pending-kyc', 'kyc.not_pending');
          throw err;
        }
        if (!sent.ok) {
          if ('missing' in sent) throw new ConflictError('Send all three photos first', CODES.incomplete, { missing: sent.missing });
          throw new ConflictError('Member is not pending-kyc', 'kyc.not_pending');
        }
        status = await photosStatus(scopeTx, pariwarId, memberId, mode);
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
      emitAuthAudit(deps, request, 'member_kyc.documents_resent', {
        actorId: memberIdStr,
        pariwarId: pariwarIdStr,
        context: { source: 'documents' },
      });
      return status;
    },
  };
}
