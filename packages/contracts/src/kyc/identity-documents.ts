// packages/contracts/src/kyc/identity-documents.ts
//
// Story 3.16 — the member routes for the uploaded identity photos (`/api/v1/member/kyc/documents…`; DL5, AC 2, AC 6) and the
// shared vocabularies. ⚠ LOCKSTEP with the domain (`schema/member_identity_documents.ts`, `kyc/identity-documents.ts`) — a
// contracts test pins each pair equal ([[project_contracts_domain_bundle_boundary]] — the domain never imports from here).
//
// ⛔ A number, ⛔ OCR text, ⛔ a barcode payload in any request (I3): the upload's ONE form field is the image; its `kind` rides the
// query string. ⛔ An id beyond the kinds, ⛔ bytes, ⛔ a URL in what the member reads back (AC 6 (b)).

import { z } from 'zod';

import { EnglishScriptName } from '../_common/primitives.js';

/** The three photos (DL3). */
export const IDENTITY_DOCUMENT_KINDS = ['pan_card', 'aadhaar_masked', 'selfie'] as const;
export const IdentityDocumentKind = z.enum(IDENTITY_DOCUMENT_KINDS);
export type IdentityDocumentKind = z.output<typeof IdentityDocumentKind>;

/** Why a copy was destroyed (DL2 (g)) — they reach the member's data download (AC 14). */
export const IDENTITY_DOCUMENT_DESTROYED_REASONS = [
  'replaced_before_submit',
  'draft_abandoned',
  'aadhaar_number_visible',
  'member_withdrew',
  'erased',
  'signup_not_finished',
] as const;
export const IdentityDocumentDestroyedReason = z.enum(IDENTITY_DOCUMENT_DESTROYED_REASONS);
export type IdentityDocumentDestroyedReason = z.output<typeof IdentityDocumentDestroyedReason>;

/** The consent text's version (DL5 (1)) — the domain constant's mirror. A new text is a new version. */
export const IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION = 'identity-document-storage-2026-11-29';

/**
 * Story 13.9a — the version a person ticks before they see the photos a FIELD WORKER took: today's text without the line about who sees them, which
 * would be untrue. Uploading and taking a photo again accept either version; seeing and using a worker's photo need this one.
 */
export const IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER = 'identity-document-storage-field-worker-2026-12-30';

/** The house cap — 10 MiB per photo AFTER the metadata is stripped (DL6). */
export const IDENTITY_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

/** `POST /api/v1/member/kyc/documents/consent` — the person's own tick (I5). */
export const KycDocumentsConsentRequest = z
  .object({
    locale: z.enum(['hi', 'en']),
    /** Story 13.9a — the consent before a field worker's photos. 409 `kyc_documents.no_field_worker_photos` when none is offered any more. */
    for: z.literal('field_worker_photos').optional(),
  })
  .strict();
export type KycDocumentsConsentRequest = z.output<typeof KycDocumentsConsentRequest>;
export const KycDocumentsConsentResponse = z.object({ consent_current: z.literal(true) }).strict();
export type KycDocumentsConsentResponse = z.output<typeof KycDocumentsConsentResponse>;

/** `POST /api/v1/member/kyc/documents?kind=…` — the query (validated BEFORE the body is read). */
export const KycDocumentUploadQuery = z.object({ kind: IdentityDocumentKind }).strict();
export type KycDocumentUploadQuery = z.output<typeof KycDocumentUploadQuery>;
export const KycDocumentUploadResponse = z.object({ document_id: z.string().uuid(), kind: IdentityDocumentKind }).strict();
export type KycDocumentUploadResponse = z.output<typeof KycDocumentUploadResponse>;

/**
 * `GET /api/v1/member/kyc/documents` — the kinds held in the open set, and whether a consent that lets the person send photos is there (either
 * version). `from_field_worker` (Story 13.9a): the photos a field worker took that the person may look at and use, and whether THAT consent is
 * there; null when there are none, and always null for a joined member who sends their photos again. ⛔ The worker's name.
 */
export const KycDocumentsStatusResponse = z
  .object({
    held: z.array(IdentityDocumentKind),
    consent_current: z.boolean(),
    from_field_worker: z.object({ kinds: z.array(IdentityDocumentKind).min(1), consent_current: z.boolean() }).strict().nullable(),
  })
  .strict();
export type KycDocumentsStatusResponse = z.output<typeof KycDocumentsStatusResponse>;

/** `GET /api/v1/member/kyc/documents/from-field-worker/:kind` (Story 13.9a) — a link that lives 300 seconds, for one photo a field worker took. */
export const KycFieldWorkerPhotoParams = z.object({ kind: IdentityDocumentKind }).strict();
export type KycFieldWorkerPhotoParams = z.output<typeof KycFieldWorkerPhotoParams>;
export const KycFieldWorkerPhotoLinkResponse = z.object({ url: z.string().min(1), expires_at: z.string().datetime() }).strict();
export type KycFieldWorkerPhotoLinkResponse = z.output<typeof KycFieldWorkerPhotoLinkResponse>;

/** `POST /api/v1/member/kyc/documents/from-field-worker` (Story 13.9a) — "Use": these become the person's own. Answers the photos' status. */
export const KycFieldWorkerPhotosUseRequest = z
  .object({
    kinds: z
      .array(IdentityDocumentKind)
      .min(1)
      .max(IDENTITY_DOCUMENT_KINDS.length)
      .refine((k) => new Set(k).size === k.length, 'each kind once'),
  })
  .strict();
export type KycFieldWorkerPhotosUseRequest = z.output<typeof KycFieldWorkerPhotosUseRequest>;

/** `POST /api/v1/member/kyc/documents/submit` — the typed name and date (the manual route's field schemas). */
export const KycDocumentsSubmitRequest = z
  .object({ name: EnglishScriptName, dob: z.string().trim().min(1).max(40) })
  .strict();
export type KycDocumentsSubmitRequest = z.output<typeof KycDocumentsSubmitRequest>;

/**
 * Story 3.16a (DL4) — `POST /api/v1/member/kyc/documents/resend`: a JOINED member whose photos staff could not read sends the
 * three photos already held in their open set. ⛔ A name or date (they are not asked again — `-546` O2 (A)); ⛔ an
 * Idempotency-Key (a replayed resend is refused `kyc.not_pending` — one set at a time). 200 with the documents status.
 */
export const KycDocumentsResendRequest = z.object({}).strict();
export type KycDocumentsResendRequest = z.output<typeof KycDocumentsResendRequest>;
