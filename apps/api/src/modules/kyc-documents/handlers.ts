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
// ⛔ I3: the request carries the image and `kind` only; ⛔ a number, OCR text or a barcode payload; the server never reads text
// out of an image. ⛔ The object key on the wire, in a log line or an audit line.

import { createHash, randomUUID } from 'node:crypto';

import {
  IDENTITY_DOCUMENT_MAX_BYTES,
  type KycDocumentsConsentRequest,
  type KycDocumentsConsentResponse,
  type KycDocumentsStatusResponse,
  type KycDocumentsSubmitRequest,
  type KycDocumentUploadQuery,
  type KycDocumentUploadResponse,
  type KycStatusResponse,
} from '@twt/contracts';
import { audit, canonicalJsonStringify, claim, idempotency, ids, kyc, member as memberDomain } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import {
  BadRequestError,
  ConflictError,
  PayloadTooLargeError,
  UnauthorizedError,
  UnsupportedMediaTypeError,
} from '../../http-errors.js';
import { readAfterAmbiguousCommit } from '../../lib/intake-readback.js';
import { stripPhotoMetadata } from '../../lib/photo-metadata.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { kycStatusBuilder } from '../kyc/kyc.handlers.js';
import { encryptKycField } from '../kyc/kyc-crypto.js';
import { isManualFallbackEnabled } from '../kyc/manual-fallback-seam.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { decryptIdentityDocumentKey, encryptIdentityDocumentKey, identityDocumentObjectKey } from './crypto.js';

/** The upload's ONE form field (AC 5 — the FormData's fields equal `['file']`). */
export const KYC_DOCUMENT_FILE_FIELD = 'file';

/** Per-request multipart limits: one file, ⛔ text fields; read 64 KiB past the cap so an over-cap file is SEEN as too large. */
const UPLOAD_LIMITS = { files: 1, fields: 0, parts: 1, fileSize: IDENTITY_DOCUMENT_MAX_BYTES + 64 * 1024 } as const;

/** How long an upload's idempotency claim is held (the personal-event precedent). */
const UPLOAD_IDEMPOTENCY_TTL_SECONDS = 300;

export const CODES = {
  idempotencyKeyRequired: 'kyc_documents.idempotency_key_required',
  idempotencyInProgress: 'kyc_documents.idempotency_in_progress',
  consentRequired: 'kyc_documents.consent_required',
  unsupportedType: 'kyc_documents.unsupported_type',
  tooLarge: 'kyc_documents.too_large',
  empty: 'kyc_documents.empty',
  unreadable: 'kyc_documents.unreadable',
  fieldNotAllowed: 'kyc_documents.field_not_allowed',
  incomplete: 'kyc_documents.incomplete',
  deathReported: 'kyc_documents.not_available',
} as const;

function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
  const memberIdStr = request.requestContext.actorId;
  const pariwarIdStr = request.requestContext.pariwarId;
  if (!memberIdStr || !pariwarIdStr) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { memberIdStr, pariwarIdStr };
}

/** Read the ONE file part (`file`) — a text field, a second file or another field name is refused; the stream is drained. */
async function readUpload(request: FastifyRequest): Promise<{ bytes: Buffer; truncated: boolean }> {
  if (!request.isMultipart()) throw new BadRequestError('Expected a multipart/form-data body', CODES.fieldNotAllowed);
  let file: { bytes: Buffer; truncated: boolean } | null = null;
  let refused = false;
  try {
    for await (const part of request.parts({ limits: UPLOAD_LIMITS })) {
      if (part.type !== 'file' || part.fieldname !== KYC_DOCUMENT_FILE_FIELD || file !== null) {
        refused = true;
        if (part.type === 'file') part.file.resume();
        continue;
      }
      const bytes = await part.toBuffer();
      file = { bytes, truncated: part.file.truncated };
    }
  } catch (err) {
    const code = (err as { code?: string }).code;
    if (code === 'FST_REQ_FILE_TOO_LARGE') throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);
    if (code === 'FST_FILES_LIMIT' || code === 'FST_FIELDS_LIMIT' || code === 'FST_PARTS_LIMIT') {
      throw new BadRequestError('Send one photo only', CODES.fieldNotAllowed);
    }
    throw err;
  }
  if (refused) throw new BadRequestError('Send one photo only', CODES.fieldNotAllowed);
  if (file === null) throw new BadRequestError('No photo was sent', CODES.empty);
  return file;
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
        await gate(scopeTx, request, pariwarId, memberId, { locked: true });
        // An open consent of the CURRENT version is REUSED: no new row, so no grant to audit (the first grant carries its line).
        if (!(await kyc.hasOpenIdentityDocumentStorageConsent(scopeTx.tx, pariwarId, memberId))) {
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
                .update(canonicalJsonStringify({ version: kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION, locale: body.locale }), 'utf8')
                .digest('hex'),
              traceId,
            },
            mutate: async ({ auditId }) => {
              await kyc.recordIdentityDocumentStorageConsent(scopeTx.tx, { pariwarId, memberId, locale: body.locale, auditId });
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
        await gate(scopeTx, request, pariwarId, memberId, { locked: false });
        return {
          held: await kyc.readHeldKindsInOpenSet(scopeTx.tx, pariwarId, memberId),
          consent_current: await kyc.hasOpenIdentityDocumentStorageConsent(scopeTx.tx, pariwarId, memberId),
        };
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
        const file = await readUpload(request);
        if (file.truncated) throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);
        if (file.bytes.length === 0) throw new BadRequestError('No photo was sent', CODES.empty);
        // JPEG ONLY, by MAGIC BYTES (the camera's output) — decided before the strip, so a PNG is 415, ⛔ "unreadable".
        if (!(file.bytes[0] === 0xff && file.bytes[1] === 0xd8 && file.bytes[2] === 0xff)) {
          throw new UnsupportedMediaTypeError('Only a JPEG photo', CODES.unsupportedType);
        }
        const stripped = stripPhotoMetadata(new Uint8Array(file.bytes));
        if (!stripped.ok) {
          if (stripped.problem === 'photo_type') throw new UnsupportedMediaTypeError('Only a JPEG photo', CODES.unsupportedType);
          if (stripped.problem === 'photo_too_large') throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);
          throw new BadRequestError('The photo could not be read', CODES.unreadable);
        }
        if (stripped.mime !== 'image/jpeg') throw new UnsupportedMediaTypeError('Only a JPEG photo', CODES.unsupportedType);
        if (stripped.bytes.length > IDENTITY_DOCUMENT_MAX_BYTES) throw new PayloadTooLargeError('The photo is too large', CODES.tooLarge);

        // (2) The gates and the consent, BEFORE anything is stored (re-checked under the lock below).
        {
          const pre = await openScopeTx(deps, pariwarIdStr);
          try {
            await gate(pre, request, pariwarId, memberId, { locked: false });
            if (!(await kyc.hasOpenIdentityDocumentStorageConsent(pre.tx, pariwarId, memberId))) {
              throw new ConflictError('Agree to the Trust keeping the photos first', CODES.consentRequired);
            }
          } finally {
            await closeScopeTx(pre, false);
          }
        }

        // (3) Store the object, then ONE transaction under the intake lock.
        const documentId = randomUUID();
        const objectKey = identityDocumentObjectKey(pariwarIdStr, memberIdStr, documentId);
        const keyCiphertext = await encryptIdentityDocumentKey(objectKey, pariwarIdStr, enc);
        await deps.identityDocumentStorage.put(objectKey, stripped.bytes, { contentType: 'image/jpeg' });
        let committed = false;
        let outcomeUnknown = false;
        let replaced: kyc.DestroyedCopy[] = [];
        try {
          const tx = await openScopeTx(deps, pariwarIdStr);
          let ok = false;
          try {
            await lockIntake(tx, pariwarId, memberId);
            await gate(tx, request, pariwarId, memberId, { locked: true });
            if (!(await kyc.hasOpenIdentityDocumentStorageConsent(tx.tx, pariwarId, memberId))) {
              throw new ConflictError('Agree to the Trust keeping the photos first', CODES.consentRequired);
            }
            replaced = (
              await kyc.storeIdentityDocumentCopy(tx.client, {
                pariwarId,
                memberId,
                documentId: ids.identityDocumentId(documentId),
                kind,
                storageObjectKeyCiphertext: keyCiphertext,
                byteSize: stripped.bytes.length,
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

        // (4) COMMITTED — the claim is no longer released; the audit line; the replaced objects; the stored result.
        settled = true;
        emitAuthAudit(deps, request, 'member_kyc.document_uploaded', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          // Code review R34: `context` is only HASHED into the persisted row — the locator is the ONE channel that names WHAT it was about.
          resourceLocator: `member:${memberIdStr.toLowerCase()}:identity-document:${documentId.toLowerCase()}`,
          context: { document_id: documentId, kind, byte_size: stripped.bytes.length, replaced: replaced.length },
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
        status = {
          held: await kyc.readHeldKindsInOpenSet(scopeTx.tx, pariwarId, memberId),
          consent_current: await kyc.hasOpenIdentityDocumentStorageConsent(scopeTx.tx, pariwarId, memberId),
        };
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
