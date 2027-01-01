// packages/contracts/src/reconciliation/statement-storage.ts
//
// The Story 9.3 bank-statement UPLOAD-TRANSPORT contracts — the wire DTOs + the two injectable
// ports the `<BankStatementUpload>` transport rides on. Story 9.2 authored the pure parser +
// the `ParseResultSummary`; 9.3 authors the transport shapes here (Decisions D1/D3/D4).
//
// Three concerns live in this file (all browser-safe — `Uint8Array` bytes, no `@twt/domain`
// import; the port stays in contracts, its adapters in platform-adapters — the 6.5 precedent):
//
//   1. The upload wire shapes — the non-file fields the two endpoints accept (the bytes ride the
//      multipart body, NOT a JSON field) + the discriminated upload RESPONSE (parse-success carries
//      the `ParseResultSummary`; the human-fallback path is a first-class response, never an error).
//   2. The `BankStatementStorage` port (Decision D3) — a NEW port mirroring 6.5's `ClaimDocumentStorage`
//      SHAPE, NOT a reuse of that instance (bank statements are not claim-scoped documents; own bucket +
//      key namespace). Private bucket; read via short-lived signed URL only; Tier-1 encrypted at rest.
//   3. The `FileScanner` port — the safety scan of EVERY uploaded file (Story 7.23; until then `StatementScanner`, which let
//      everything pass). It runs BEFORE the store, and before the reader opens a statement.
//
// ── Contracts discipline ──────────────────────────────────────────────────────────────────────────
// MUST NOT import `@twt/domain` at source (the browser-bundle rule — [[project_contracts_domain_bundle_boundary]]).
// NO `.openapi()` — the multipart routes are hand-documented (6.5 precedent).

import { z } from 'zod';

import { ParseResultSummary, StatementBankName } from './parse-result.js';

/**
 * The hard byte cap for an uploaded bank statement (5 MiB): generous for a month or a year of lines in any format, and an abusive upload is
 * refused before anything opens it. Enforced at the multipart-plugin boundary AND exactly.
 */
export const BANK_STATEMENT_MAX_BYTES = 5 * 1024 * 1024;

/**
 * The non-file fields the upload endpoints accept in the querystring (the 6.5 `documentType` precedent; the bytes ride the multipart body).
 *
 *   · `bank_name`     — only when the claim holds accounts at two different banks, and then one of THEIR names (Story 7.19, DL1). ⛔ How the
 *                       file is read never depends on it: the reader goes by the headings.
 *   · `account_rank`  — which of the claim's two accounts it is from, 1 or 2 (Story 7.18, DL4). ⛔ Never its number: an address ends up in logs. It must be
 *                       given when both are at one bank; with two banks `bank_name` still says it.
 *   · `bank_code`     — ⛔ for nobody new: what an app or a page from before Story 7.19 sends instead, always. Taken so that it is not refused; it counts
 *                       only when a bank must be named and it names one of the claim's.
 *   · `claim_case_id` — STAFF path only: the claim whose drive this statement is for. The member path resolves its own.
 *
 * ⛔ A file's password is not here: an address ends up in logs. It is a form field, {@link BANK_STATEMENT_PASSWORD_FIELD}.
 */
export const BankStatementUploadRequest = z
  .object({
    account_rank: z.coerce.number().int().min(1).max(2).optional(),
    bank_name: StatementBankName.optional(),
    bank_code: z.enum(['sbi', 'pnb', 'bob', 'boi', 'cooperative']).optional(),
    claim_case_id: z.string().uuid().optional(),
  })
  .strict();
export type BankStatementUploadRequest = z.output<typeof BankStatementUploadRequest>;

/**
 * The form field that carries the password of a locked file (Story 7.19, AC9) — the family's upload only; staff's is refused. ⚠ Append it
 * BEFORE the file: the server sees only the fields that come before it. 1 to {@link BANK_STATEMENT_PASSWORD_MAX_CHARS} characters, as typed.
 */
export const BANK_STATEMENT_PASSWORD_FIELD = 'password';
export const BANK_STATEMENT_PASSWORD_MAX_CHARS = 128;

/** What the upload answers when it takes nothing and the person can do something about it. Nothing was stored. */
export const BANK_STATEMENT_REFUSALS = {
  /** 422 — a photo, a scan, or a file that is no statement (`2026-12-27-678`). */
  notAStatementFile: 'reconciliation.not_a_statement_file',
  /** 422 — the file is locked and no kept password opens it. */
  passwordNeeded: 'reconciliation.password_needed',
  /** 422 — the password given does not open it either. */
  passwordWrong: 'reconciliation.password_wrong',
  /** 422 — staff: the file is locked. ⛔ Staff never ask for the password (`2026-12-27-681` DL4). */
  fileLocked: 'reconciliation.file_locked',
  /** 400 — the claim's accounts are at different banks: which one is this from? */
  bankRequired: 'reconciliation.bank_required',
  /** 400 — the bank that was named is not, or no longer, on the claim. */
  bankNotOnClaim: 'reconciliation.bank_not_on_claim',
  /** 400 — the claim's two accounts are at one bank: which of them is this from (Story 7.18)? */
  accountRequired: 'reconciliation.account_required',
  /** 400 — the claim has no such account. */
  accountNotOnClaim: 'reconciliation.account_not_on_claim',
} as const;

/**
 * Why an upload took the human-fallback path (a NON-PII machine token the surface maps to dignified copy). Since Story 7.19 only
 * `parse_failed` is raised: a real file that did not prove its reading. The other two are on older events, which must stay readable.
 */
export const BankStatementFallbackReason = z.enum(['unsupported_file', 'unknown_bank', 'parse_failed']);
export type BankStatementFallbackReason = z.output<typeof BankStatementFallbackReason>;

/**
 * The human-fallback acknowledgement (AC2/AC3) — a FIRST-CLASS response, never a 4xx error. The upload
 * SUCCEEDED as a request for help: staff will transcribe the statement within the SLA. Carries the SLA
 * marker the surface renders ("we'll read it for you within 24–48 hours") + optionally the parse summary
 * (so a `parse_failed` fallback can still show "0 of N rows read"). `.strict()`.
 */
export const BankStatementFallbackAck = z
  .object({
    reason: BankStatementFallbackReason,
    /** The staff-transcription SLA in hours (the 24–48h AC2 window; the surface renders the range). */
    slaHours: z.number().int().positive(),
    /** Present when a file WAS parsed but yielded nothing usable — the surface can still explain why. */
    summary: ParseResultSummary.optional(),
  })
  .strict();
export type BankStatementFallbackAck = z.output<typeof BankStatementFallbackAck>;

/**
 * The upload endpoint response (HTTP 200 — the parse is SYNCHRONOUS, ~5s; contrast 6.5's async 202 OCR).
 * A discriminated union on `outcome`:
 *   · `parsed`   — the file was read and proved its reading → the `ParseResultSummary` the surface renders.
 *   · `fallback` — a real file that did not prove its reading → it is stored and a person reads it. NOT an error.
 * A REFUSED upload (too large, empty, virus-flagged, {@link BANK_STATEMENT_REFUSALS}) is a dignified 4xx, never
 * this body. `.strict()` on each arm.
 */
export const BankStatementUploadResponse = z.discriminatedUnion('outcome', [
  z.object({ outcome: z.literal('parsed'), summary: ParseResultSummary }).strict(),
  z.object({ outcome: z.literal('fallback'), fallback: BankStatementFallbackAck }).strict(),
]);
export type BankStatementUploadResponse = z.output<typeof BankStatementUploadResponse>;

/**
 * The reusable bank-statement object-store port (Decision D3 — a NEW port, NOT a `ClaimDocumentStorage`
 * reuse). A PURE TS interface; the concrete Google Cloud Storage adapter (`asia-south1`, own
 * `BANK_STATEMENT_BUCKET`) is injected, tests inject an in-memory fake. Bytes are `Uint8Array`
 * (browser-safe, so this port stays in contracts). The bucket is PRIVATE — read access is a short-lived
 * signed URL ONLY, never a public ACL. Bank statements are Tier-1 PII (ADR-0034) — encrypted at rest.
 */
export interface BankStatementStorage {
  /**
   * Store `bytes` at `key` with the given content type. `key` is an opaque, non-PII object path the
   * CALLER mints, scoped by pariwar/pool (never PII in the key). Idempotent per key — a re-`put` of the
   * same key overwrites the same object.
   */
  put: (key: string, bytes: Uint8Array, opts: { contentType: string }) => Promise<void>; // ⚠ a property, ⛔ a method: see `CheckedOnly` (apps/api lib/scan-upload.ts)
  /**
   * Fetch the stored object bytes at `key`. The Story 9.4 matcher reads the raw statement THIS way to
   * re-parse it deterministically (Decision D2 — 9.3 stores the blob, 9.4 replays it; the bytes are never
   * carried in an event/job payload).
   */
  getBytes(key: string): Promise<Uint8Array>;
  /**
   * Mint a short-lived signed READ URL for `key` (the data-export/6.5 signed-URL precedent). `ttlSeconds`
   * is small — the URL is handed to a member of staff and must expire quickly. NEVER long-lived/public. `as` (Story 7.17): the browser DOWNLOADS
   * the file under this name and type; without it a text or a PDF opens in the browser, under the type it is stored with. ⛔ The uploader's name.
   */
  signedReadUrl(key: string, ttlSeconds: number, as?: { readonly responseType: string; readonly attachmentName: string }): Promise<string>;
  /** Delete the object at `key` (compensation on a failed enqueue / RTBF / hygiene). Optional. */
  delete?(key: string): Promise<void>;
}

/** Why the safety scan refused a file. ⛔ Nothing else: the three stand in an audit line's locator (Story 7.23, AC4). */
export type FileRefusalReason = 'harmful' | 'macros' | 'not_checkable';

/**
 * What the safety scan said of one file (Story 7.23, AC1). Three answers, ⛔ a yes and a no: a file that could not be looked at is ⛔ clean and ⛔ refused.
 *   · `refused`    — harm was found, or macros, or the file is beyond what the scanner looks into. `signature`: the scanner's own name for it, for OUR log.
 *   · `unfinished` — the scanner is there, but did not finish THIS file. `detail`: its answer, or what went wrong, for our log.
 */
export type FileScanVerdict =
  | { readonly outcome: 'clean' }
  | { readonly outcome: 'refused'; readonly reason: FileRefusalReason; readonly signature: string }
  | { readonly outcome: 'unfinished'; readonly detail: string };

/**
 * The safety scan of an uploaded file. ⛔ Ask it only through apps/api `lib/scan-upload.ts`, which writes the audit line and shares one breaker.
 * ⭐ It THROWS only when the scanner itself does not answer (an outage). Whatever happens to one file after that is `unfinished`: else a few slow files would
 * count as an outage and stop everybody's uploads (AC6).
 */
export interface FileScanner {
  scan(bytes: Uint8Array): Promise<FileScanVerdict>;
}
