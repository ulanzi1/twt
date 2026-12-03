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

/** The house cap — 10 MiB per photo AFTER the metadata is stripped (DL6). */
export const IDENTITY_DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

/** `POST /api/v1/member/kyc/documents/consent` — the person's own tick (I5). */
export const KycDocumentsConsentRequest = z.object({ locale: z.enum(['hi', 'en']) }).strict();
export type KycDocumentsConsentRequest = z.output<typeof KycDocumentsConsentRequest>;
export const KycDocumentsConsentResponse = z.object({ consent_current: z.literal(true) }).strict();
export type KycDocumentsConsentResponse = z.output<typeof KycDocumentsConsentResponse>;

/** `POST /api/v1/member/kyc/documents?kind=…` — the query (validated BEFORE the body is read). */
export const KycDocumentUploadQuery = z.object({ kind: IdentityDocumentKind }).strict();
export type KycDocumentUploadQuery = z.output<typeof KycDocumentUploadQuery>;
export const KycDocumentUploadResponse = z.object({ document_id: z.string().uuid(), kind: IdentityDocumentKind }).strict();
export type KycDocumentUploadResponse = z.output<typeof KycDocumentUploadResponse>;

/** `GET /api/v1/member/kyc/documents` — the kinds held in the open set, and whether the consent is the current version. */
export const KycDocumentsStatusResponse = z
  .object({ held: z.array(IdentityDocumentKind), consent_current: z.boolean() })
  .strict();
export type KycDocumentsStatusResponse = z.output<typeof KycDocumentsStatusResponse>;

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
