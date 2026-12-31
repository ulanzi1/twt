// Reconciliation event vocabulary + Zod payload schemas — Story 9.3 (Tasks 2/3; Decision D6).
//
// The FIRST `reconciliation.*` events. TWO types, appended on the POOL's `events_log` stream
// (stream_id = pool_id — the same stream `pool.opened_for_contributions` lands on, so the engagement
// read mirrors `resolvePoolOpenAt` exactly):
//
//   · `reconciliation.statement-uploaded`            — a raw bank statement landed (a nominee/staff
//       upload). This ONE event serves THREE purposes (one write, no new table — the 9.1 events_log-
//       direct precedent + the "minimize new schema" Project-Structure guidance): (1) the AUDIT
//       PROVENANCE + the persisted METADATA row (object key + bank + parser version + row counts — NOT
//       the entries, Decision D2); (2) the ENGAGEMENT HEARTBEAT the nominee-console `resolveLastEngagedAt`
//       reads to reset the staff-takeover day-N clock (closes the Story 9.1 seam); (3) the seam the
//       Story 9.4 matcher re-reads to find raw blobs to replay.
//   · `reconciliation.manual_transcription_requested` — the "Hum aapke liye padh lenge" fallback: a
//       staff-mediated manual-entry request (24–48h SLA) carrying attribution, shaped for the Story 9.8
//       review queue / Epic-10 helpdesk to consume (a RESERVED SEAM — no queue render in 9.3, the same
//       discipline as 9.1's takeover flag feeding 9.8).
//
// ── Why `reconciliation.*`, NOT `contribution.*` (Decision D6 — LOCKED) ──────────────────────────────
// The canonical `contribution.*` set is fenced by Story 8.10's exactly-THREE-types executable negative
// (`packages/domain/tests/contribution/no-ingest-path.test.ts`). A `contribution.statement-uploaded`
// would be a fourth `contribution.*` type and trip that fence. A NEW `reconciliation.*` namespace is
// the deliberate choice; the 8.10 fence counts `contribution.*` only, so a `reconciliation.*` addition
// leaves it green (verified, not assumed — see the story's Task-2 note).
//
// ── Why these live in @twt/domain (not @twt/contracts) ──────────────────────────────────────────────
// `@twt/events` depends on @twt/domain; the registry (packages/events/src/registry.ts) imports these
// schemas. Putting them in @twt/contracts would reverse the legal import direction. Same rationale as
// contribution/events.ts + pool/events.ts. `occurred_at` / `pariwar_id` / `actor_id` are `events_log`
// COLUMNS and are NOT duplicated in the payloads (the actor id is the attribution "who").

import { z } from 'zod';

import { StatementBankName } from '../bank-statement/schema.js';
import { ContributionMismatchReasonSchema } from '../contribution/events.js';
import { ReconciliationReviewReasonCode } from './review-reason-codes.js';

/** Who performed the upload / raised the fallback — the attribution ROLE (the actor id is the events_log
 *  column). `nominee` = Sunita's Ravi-mode session; `staff` = a District-Admin takeover / fallback operator.
 *  Kept compatible with Story 9.1's staff-takeover attribution shape so a 9.8 consumer can tell a takeover
 *  upload from a fallback request without a schema mismatch. */
export const ReconciliationActorRole = z.enum(['nominee', 'staff']);
export type ReconciliationActorRole = z.output<typeof ReconciliationActorRole>;

/** Why an upload took the human-fallback path (Decision D1 routing). Value-aligned with the contracts
 *  `BankStatementFallbackReason` (contracts cannot import domain — the browser-bundle rule — so the enum
 *  is re-declared there and kept in lockstep by the contracts reconciliation test). */
export const ReconciliationFallbackReason = z.enum(['unsupported_file', 'unknown_bank', 'parse_failed']);
export type ReconciliationFallbackReason = z.output<typeof ReconciliationFallbackReason>;

const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

/**
 * `reconciliation.statement-uploaded` payload. A raw statement landed + was stored; this is the metadata
 * row (Decision D2 — object key + provenance + COUNTS, never the entries) AND the engagement heartbeat.
 * `.strict()`.
 *
 *   · `poolId` / `claimCaseId` — the scope the statement is filed against (poolId is the stream + the
 *       engagement-read key; claimCaseId links the originating claim for attribution).
 *   · `bankCode`      — the bank's NAME as recorded on the claim (Story 7.19, AC7); one of five codes on older events; `unknown` when the
 *       claim holds no account.
 *   · `objectKey`     — the opaque, non-PII blob key in `BankStatementStorage` (9.4 re-reads by this).
 *   · `parsed`        — was the file read, and did it prove its reading? (false ⇒ a real file that was stored for a person to
 *       read; still a genuine "upload". A photo or a scan is refused and leaves no event.)
 *   · `parserVersion` — the reader's version (`table@N`; `bank@N` on older events) that produced the summary (null when `parsed` is false).
 *   · `rowsParsed` / `rowsRejected` — the summary counts (both 0 when `parsed` is false and nothing ran).
 *   · `uploadedByRole` — nominee vs staff-takeover (the 9.1-compatible attribution role).
 *   · `accountRank`   — which of the claim's two accounts the file is from, as the person who added it said (Story 7.18, DL4). ⛔ Never its number.
 *       Absent: the claim has no account, or the event is older.
 *   · `coversFrom` / `coversTo` / `daysPrinted` — the days the file covers, and whether it prints them (Story 7.18, AC1). ⛔ Only on a file that was READ: for
 *       one that waits for staff, its list brings them. ⭐ On the upload, because the matcher does not read a file again once its lines are saved.
 */
export const ReconciliationStatementUploadedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    claimCaseId: z.string().uuid(),
    bankCode: StatementBankName,
    objectKey: z.string().min(1),
    parsed: z.boolean(),
    parserVersion: z.string().min(1).nullable(),
    rowsParsed: z.number().int().nonnegative(),
    rowsRejected: z.number().int().nonnegative(),
    uploadedByRole: ReconciliationActorRole,
    accountRank: z.union([z.literal(1), z.literal(2)]).optional(),
    coversFrom: Day.optional(),
    coversTo: Day.optional(),
    daysPrinted: z.boolean().optional(),
  })
  .strict();
export type ReconciliationStatementUploadedPayload = z.infer<
  typeof ReconciliationStatementUploadedPayloadSchema
>;

/**
 * `reconciliation.manual_transcription_requested` payload (the "padh lenge" fallback task). Carries the
 * 24–48h SLA marker + attribution, shaped for the Story 9.8 review queue / Epic-10 helpdesk (a reserved
 * seam — no live consumer in 9.3). `bankCode`/`objectKey` are nullable: a claim with no account names no bank, an old `unknown_bank` fallback may
 * have no recognized bank, and a pure `requested` fallback (the nominee asks for help without a parseable
 * file) may have no stored blob. `.strict()`.
 */
export const ReconciliationManualTranscriptionRequestedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    claimCaseId: z.string().uuid(),
    bankCode: StatementBankName.nullable(),
    /** The stored raw-statement blob key if a file was uploaded; null for a no-file `requested` fallback. */
    objectKey: z.string().min(1).nullable(),
    reason: ReconciliationFallbackReason,
    /** The staff-transcription SLA in whole hours (the 24–48h AC2 window). */
    slaHours: z.number().int().positive(),
    requestedByRole: ReconciliationActorRole,
  })
  .strict();
export type ReconciliationManualTranscriptionRequestedPayload = z.infer<
  typeof ReconciliationManualTranscriptionRequestedPayloadSchema
>;

/**
 * `reconciliation.confirmation-reversed` payload (Story 9.4, Decision D1) — the ONLY un-confirm path. The
 * COMPENSATING event a trustee-attested review-and-reverse (Story 9.8: step-up OTP via 5.9 + reason-code +
 * State-Trustee attestation à la 6.14) emits to explicitly walk back a prior `contribution.confirmed`. It
 * lives in the `reconciliation.*` namespace DELIBERATELY (NOT `contribution.confirmation.reversed`): the
 * `contribution.*` vocabulary is fenced at exactly three by Story 8.10, and a fourth `contribution.*` type
 * would trip it — the 9.3 D6 precedent that opened this namespace exactly to stay off the fence (AC7).
 *
 * Story 9.4 REGISTERS this type + its schema and PROVES the matcher never emits it (the monotonic-
 * confirmation invariant, AC5); Story 9.8 is the PRODUCER. The `reversedConfirmedEventId` links the exact
 * confirmation being reversed; `attestedByActorIds` is the trustee attestation (≥1, NON-PII actor ids);
 * `reasonCode` is a machine token (no free-text PII). Cross-story name contract: Story 9.5's reversal-
 * consumer read + Story 9.6's held-pill MUST key on this exact string. `.strict()`.
 */
export const ReconciliationConfirmationReversedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    memberId: z.string().uuid(),
    /** The alert stream the reversed confirmation rode (verdicts are alert-stream events, Decision D2). */
    alertId: z.string().uuid(),
    /** The `contribution.confirmed` event id this compensating event reverses (the monotonic link). */
    reversedConfirmedEventId: z.string().uuid(),
    /** A machine reason token for the reversal (no free-text PII). */
    reasonCode: z.string().min(1),
    /** The attesting State-Trustee actor id(s) — ≥1, NON-PII controlled-staff attribution (à la 6.14). */
    attestedByActorIds: z.array(z.string().min(1)).min(1),
    reversedAt: z.string().datetime(),
  })
  .strict();
export type ReconciliationConfirmationReversedPayload = z.infer<
  typeof ReconciliationConfirmationReversedPayloadSchema
>;

/**
 * `reconciliation.self-verify-screenshot-uploaded` payload (Story 9.7, Decision D2) — a member uploaded a
 * PhonePe/GPay/Paytm payment screenshot from the `<SelfVerifySurface>` recovery path. Appended on the ALERT
 * stream (Decision D2 — co-located with the `contribution.reconciliation-mismatch` verdict it responds to),
 * NOT the pool stream: a self-verify upload is a member RESPONSE to a per-cycle verdict, so it belongs on
 * the same 1:1-with-the-cycle alert stream the mismatch rode. A NEW `reconciliation.*` type (the 9.3 D6
 * precedent) — a screenshot is NOT a `contribution.*` verdict, so it stays clear of Story 8.10's
 * exactly-three-`contribution.*`-types fence.
 *
 * ── PURE EVIDENCE INTAKE (AC4, load-bearing) ─────────────────────────────────────────────────────────
 * This event RECORDS evidence; it changes NO reconciliation outcome. It never auto-confirms, never
 * remaps a wrong-pool payment, never un-confirms, never re-runs the matcher — the member stays `red`/
 * `mismatch` until the Story 9.4 matcher or the Story 9.8 trustee flow confirms. It is the Story 9.8
 * review-queue INPUT (a reserved seam — no live consumer in 9.7).
 *
 *   · `poolId` / `memberId` / `alertId` — the scope the screenshot is filed against (the same keys the
 *       mismatch verdict carries, so a 9.8 consumer joins them without a schema mismatch).
 *   · `objectKey`     — the opaque, non-PII blob key in `SelfVerifyScreenshotStorage`.
 *   · `mismatchReason`— the machine reason-code of the live mismatch this responds to; NULLABLE — an
 *       explicit FR-32 "Trouble with UTR?" fallback upload on a still-verifying (yellow) pool has no live
 *       mismatch to name.
 *   · `contentType`   — the stored blob's MIME (image/jpeg | image/png | application/pdf per UX §11).
 *   · `uploadedAt`    — the upload instant.
 */
export const ReconciliationSelfVerifyScreenshotUploadedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    memberId: z.string().uuid(),
    alertId: z.string().uuid(),
    objectKey: z.string().min(1),
    /** Nullable — a "Trouble with UTR?" fallback upload may have no live mismatch (see the header). */
    mismatchReason: ContributionMismatchReasonSchema.nullable(),
    contentType: z.string().min(1),
    uploadedAt: z.string().datetime(),
  })
  .strict();
export type ReconciliationSelfVerifyScreenshotUploadedPayload = z.infer<
  typeof ReconciliationSelfVerifyScreenshotUploadedPayloadSchema
>;

/**
 * `reconciliation.contribution-rejected` payload (Story 9.8, Decision D1) — the trustee REJECT verdict: a
 * reviewer determined an open reconciliation case (a red mismatch / self-verify / manual-transcription
 * case) is invalid and could not be confirmed. Appended on the ALERT stream (Decision D2 — co-located
 * with the `contribution.reconciliation-mismatch` verdict + the `reconciliation.confirmation-reversed`
 * reversal it parallels).
 *
 * ── Why `reconciliation.*`, NOT `contribution.invalid` (Decision D1 — LOAD-BEARING) ──────────────────
 * FR-50 / the epics AC say "reject → `contribution.invalid`". A `contribution.invalid` event type would
 * be a FOURTH `contribution.*` literal and trip Story 8.10's exactly-three-types fence
 * (`packages/domain/tests/contribution/no-ingest-path.test.ts`, revert-sanity proven). `invalid` is the
 * OUTCOME word, not an event type — the event rides the `reconciliation.*` namespace (the 9.3 D6 / 9.7 D2
 * precedent). `history.ts:69-73` already draws this line: FR-50's `invalid` is the human-triage REJECT
 * verdict, distinct from the auto-detected red MISMATCH.
 *
 * ── What this event does (and does NOT) ──────────────────────────────────────────────────────────────
 * It (1) marks the case CLOSED for the open-vs-resolved computation (the Story 9.8 queue read drops a
 * case with a live reject marker), (2) carries the machine `reasonCode` for audit, (3) triggers the
 * best-effort "member notified" push (FR-50). It changes NO derivation arm: the member's pill stays RED
 * (red already conveys mismatch/invalid — there is no separate `invalid` arm in `deriveContributionStatus`
 * and none is needed). It never confirms, never remaps, never un-confirms a prior confirmation.
 *
 *   · `poolId` / `memberId` / `alertId` — the scope the reject verdict is filed against (the same keys the
 *       mismatch verdict + the self-verify upload carry, so the queue read joins them without a mismatch).
 *   · `reasonCode`         — a bounded reject-family machine token (NON-PII; the review reason-code vocab).
 *   · `attestedByActorIds` — the deciding trustee actor id(s) — ≥1, NON-PII controlled-staff attribution.
 *   · `rejectedAt`         — the reject instant.
 */
export const ReconciliationContributionRejectedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    memberId: z.string().uuid(),
    /** The alert stream the rejected case rode (verdicts are alert-stream events, Decision D2). */
    alertId: z.string().uuid(),
    /** A bounded reject-family machine reason token (no free-text PII). */
    reasonCode: ReconciliationReviewReasonCode,
    /** The deciding trustee actor id(s) — ≥1, NON-PII controlled-staff attribution (à la the reversal). */
    attestedByActorIds: z.array(z.string().min(1)).min(1),
    rejectedAt: z.string().datetime(),
  })
  .strict();
export type ReconciliationContributionRejectedPayload = z.infer<
  typeof ReconciliationContributionRejectedPayloadSchema
>;

/**
 * `reconciliation.statement-read` payload (Story 7.12, DL10) — the matcher has FINISHED with one uploaded statement: its file was
 * fetched, its rows are saved, and every verdict of that pool is written. Or, with `empty`, its file was fetched and yielded no rows.
 * On the POOL stream, one per statement (a read with rows may follow an `empty` one).
 *
 * ⭐ WHY AN EVENT. An upload's `parsed: true` says only that the API could read the file, and saved bank rows cannot say it either (a file
 * may have none, and rows are saved before every verdict is written). A drive may be marked checked only once a statement uploaded after its close
 * has been read, so "read" needs its own honest signal. Producer: the matcher worker, at the END of a run (`statement-read-write.ts`).
 *
 * ⛔ No member data. `.strict()`.
 */
export const ReconciliationStatementReadPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    /** The `reconciliation.statement-uploaded` event id of the statement that was read. */
    statementEventId: z.string().uuid(),
    readAt: z.string().datetime(),
    /**
     * The file was read and yielded NO rows (`-652`, second dated line). It is dealt with, so it holds nothing back — and it is ⛔
     * the statement from after the close that DL4 (c) asks for. Absent on every other read.
     */
    empty: z.literal(true).optional(),
  })
  .strict();
export type ReconciliationStatementReadPayload = z.infer<typeof ReconciliationStatementReadPayloadSchema>;

/** Where the matcher failed on a statement's file: fetching it, parsing it, or saving its rows (Story 7.14, DL3). */
export const STATEMENT_READ_FAILURE_STAGES = ['fetch', 'parse', 'save'] as const;
export const StatementReadFailureStage = z.enum(STATEMENT_READ_FAILURE_STAGES);
export type StatementReadFailureStage = z.output<typeof StatementReadFailureStage>;

/**
 * `reconciliation.statement-read-failed` payload (Story 7.14, AC3) — the matcher TRIED one uploaded statement and could not fetch, parse or
 * save it. On the POOL stream, at most one per statement per Indian calendar day. Until 7.14 a failure was only a log alarm, so nobody
 * could be asked to deal with the file. ⛔ Not written for a file the storage breaker skipped: nobody tried that one.
 *
 * ⛔ No member data, ⛔ the error's own text (it can name an object key). `.strict()`.
 */
export const ReconciliationStatementReadFailedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    /** The `reconciliation.statement-uploaded` event id of the statement that could not be read. */
    statementEventId: z.string().uuid(),
    stage: StatementReadFailureStage,
    /** The worker's own clock. ⭐ The Indian day of THIS decides, ⛔ `occurred_at`. */
    failedAt: z.string().datetime(),
  })
  .strict();
export type ReconciliationStatementReadFailedPayload = z.infer<typeof ReconciliationStatementReadFailedPayloadSchema>;

/**
 * Why a person set a statement aside (Story 7.14, DL4). Fixed reasons and ⛔ free text: the log is permanent, and free text can carry
 * personal data. Mirrored in `@twt/contracts`, pinned by its lockstep test.
 */
export const STATEMENT_SET_ASIDE_REASON_CODES = ['stored_file_missing', 'file_unreadable', 'good_copy_added'] as const;
export const StatementSetAsideReasonCode = z.enum(STATEMENT_SET_ASIDE_REASON_CODES);
export type StatementSetAsideReasonCode = z.output<typeof StatementSetAsideReasonCode>;

/**
 * `reconciliation.statement-set-aside` payload (Story 7.14, AC4) — a person decided that a statement which keeps FAILING no longer holds its
 * drive. On the POOL stream; `actor_id` is the person. ⛔ Undo: a good copy is added again, as a new statement. It never counts as the
 * statement from after the close. `.strict()`.
 */
export const ReconciliationStatementSetAsidePayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    statementEventId: z.string().uuid(),
    reasonCode: StatementSetAsideReasonCode,
    setAsideAt: z.string().datetime(),
  })
  .strict();
export type ReconciliationStatementSetAsidePayload = z.infer<typeof ReconciliationStatementSetAsidePayloadSchema>;

/**
 * `reconciliation.statement-transcribed` payload (Story 7.17, AC6) — a list that staff added for a statement the system could not read has been
 * accepted, and its lines are saved under that statement. On the POOL stream, once per statement. From here on the matcher treats the file as one whose
 * rows are saved; it is READ only when `reconciliation.statement-read` follows. `actor_id`: whoever accepted, or the sender when the system did.
 *
 * ⛔ No line, no payment number, no name. `.strict()`.
 */
export const ReconciliationStatementTranscribedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    /** The ORIGINAL upload's event id. ⛔ A second upload event: its time would be the list's, and an old file would count as the late one. */
    statementEventId: z.string().uuid(),
    transcriptionId: z.string().uuid(),
    /** 0: a checked statement with no deposits in the drive's days. */
    lineCount: z.number().int().nonnegative(),
    coversFrom: Day,
    coversTo: Day,
    /** It holds at least one of the drive's days (`2026-12-28-694`). `false`: it starts after the last day to pay, or ends before the first. */
    coversDrive: z.boolean(),
    /** It holds a day of the drive AND reaches the drive's LAST day (`-691` DL7, `-694`). Only then can it be the statement from after the close. */
    coversClose: z.boolean(),
    /** Did the file print these days, or are they its first and last line (Story 7.18, DL11)? Absent: nobody knows — staff entered them, or a second person accepted an older list. */
    daysPrinted: z.boolean().optional(),
    sentByActorId: z.string().uuid(),
    checkedBy: z.enum(['system', 'person']),
    transcribedAt: z.string().datetime(),
  })
  .strict();
export type ReconciliationStatementTranscribedPayload = z.infer<typeof ReconciliationStatementTranscribedPayloadSchema>;

/**
 * Why a reviewer closed a request to staff without a list (Story 7.17, DL9). After the first two, whoever decides a member's payment is ⛔ warned of the
 * file any more; after the last two they still are. Fixed reasons, ⛔ free text. Mirrored in `@twt/contracts`, pinned by its lockstep test.
 */
export const TRANSCRIPTION_CLOSE_REASON_CODES = ['read_in_another_statement', 'not_a_statement', 'cannot_be_read', 'stored_file_missing'] as const;
export const TranscriptionCloseReasonCode = z.enum(TRANSCRIPTION_CLOSE_REASON_CODES);
export type TranscriptionCloseReasonCode = z.output<typeof TranscriptionCloseReasonCode>;

/** `reconciliation.transcription-closed` payload (Story 7.17, AC9). On the POOL stream; `actor_id` is the reviewer. ⛔ Undo. `.strict()`. */
export const ReconciliationTranscriptionClosedPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    statementEventId: z.string().uuid(),
    reasonCode: TranscriptionCloseReasonCode,
    /** With `read_in_another_statement` only: which statement of the same drive it was. */
    readStatementEventId: z.string().uuid().nullable(),
    closedAt: z.string().datetime(),
  })
  .strict()
  .refine((p) => (p.reasonCode === 'read_in_another_statement') === (p.readStatementEventId !== null), {
    message: 'readStatementEventId belongs to read_in_another_statement, and to nothing else',
  });
export type ReconciliationTranscriptionClosedPayload = z.infer<typeof ReconciliationTranscriptionClosedPayloadSchema>;

/**
 * Why a person withdrew a statement (Story 7.16, DL6): another drive's; not from this family's account; read from a list with a wrong line; added under the
 * wrong one of the family's two accounts (Story 7.18, DL5: the same file is then added again). Fixed reasons, ⛔ free text: the log is permanent, and free text can carry names. Mirrored in `@twt/contracts`, pinned by its lockstep test.
 */
export const STATEMENT_WITHDRAW_REASON_CODES = ['other_drive', 'not_family_account', 'list_line_wrong', 'wrong_account'] as const;
export const StatementWithdrawReasonCode = z.enum(STATEMENT_WITHDRAW_REASON_CODES);
export type StatementWithdrawReasonCode = z.output<typeof StatementWithdrawReasonCode>;

/**
 * `reconciliation.statement-withdrawn` payload (Story 7.16, AC2) — a reviewer took back a statement that should not have been in this drive. On the POOL
 * stream; `actor_id` is the person. From here on it counts for nothing and none of its lines is matched, but its saved lines STAY: they say what a
 * confirmation rested on. ⛔ Undo: the file is added again, as a new statement. ⛔ It takes no confirmation back (ADR-0035). ⛔ Setting aside, which is for a
 * file that FAILED. `.strict()`.
 */
export const ReconciliationStatementWithdrawnPayloadSchema = z
  .object({
    poolId: z.string().uuid(),
    statementEventId: z.string().uuid(),
    reasonCode: StatementWithdrawReasonCode,
    withdrawnAt: z.string().datetime(),
  })
  .strict();
export type ReconciliationStatementWithdrawnPayload = z.infer<typeof ReconciliationStatementWithdrawnPayloadSchema>;

// ── The reconciliation-event vocabulary + the type→schema map (single source) ─────────────────────────

export const RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE = 'reconciliation.statement-uploaded' as const;
export const RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE =
  'reconciliation.manual_transcription_requested' as const;
/** Story 9.4 (Decision D1) — the compensating reversal event type (the ONLY un-confirm path; 9.8 produces it). */
export const RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE =
  'reconciliation.confirmation-reversed' as const;
/** Story 9.7 (Decision D2) — the member self-verify screenshot-upload evidence event (9.8 review-queue input). */
export const RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE =
  'reconciliation.self-verify-screenshot-uploaded' as const;
/** Story 9.8 (Decision D1) — the trustee REJECT verdict (NOT `contribution.invalid`; the case-closed marker). */
export const RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE =
  'reconciliation.contribution-rejected' as const;
/** Story 7.12 (DL10) — the matcher has finished with a statement (the settled test's "has been read"). */
export const RECONCILIATION_STATEMENT_READ_EVENT_TYPE = 'reconciliation.statement-read' as const;
/** Story 7.14 (AC3) — the matcher tried a statement and could not read it. */
export const RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE = 'reconciliation.statement-read-failed' as const;
/** Story 7.14 (AC4) — a person set aside a statement that keeps failing. */
export const RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE = 'reconciliation.statement-set-aside' as const;

/** Story 7.17 (AC6) — a list that staff added for a statement was accepted. */
export const RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE = 'reconciliation.statement-transcribed' as const;
/** Story 7.17 (AC9) — a reviewer closed a request to staff without a list. */
export const RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE = 'reconciliation.transcription-closed' as const;
/** Story 7.16 (AC2) — a reviewer withdrew a statement. */
export const RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE = 'reconciliation.statement-withdrawn' as const;

export const RECONCILIATION_EVENT_TYPES = [
  RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE,
  RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE,
  RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE,
  RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE,
  RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_EVENT_TYPE,
  RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE,
  RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE,
  RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE,
  RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE,
] as const;

/** The dotted `reconciliation.*` event-type literal union (Story 9.3 lands the first two). */
export type ReconciliationEventType = (typeof RECONCILIATION_EVENT_TYPES)[number];

/**
 * type → payload-schema map. The ONE place the reconciliation events bind to their schemas;
 * `EVENT_TYPE_REGISTRY` (packages/events) + the API upload handler consume it. The `satisfies` keeps it
 * exhaustive — adding a `ReconciliationEventType` without a schema is a compile error.
 */
export const RECONCILIATION_EVENT_PAYLOAD_SCHEMAS = {
  [RECONCILIATION_STATEMENT_UPLOADED_EVENT_TYPE]: ReconciliationStatementUploadedPayloadSchema,
  [RECONCILIATION_MANUAL_TRANSCRIPTION_REQUESTED_EVENT_TYPE]:
    ReconciliationManualTranscriptionRequestedPayloadSchema,
  [RECONCILIATION_CONFIRMATION_REVERSED_EVENT_TYPE]: ReconciliationConfirmationReversedPayloadSchema,
  [RECONCILIATION_SELF_VERIFY_SCREENSHOT_UPLOADED_EVENT_TYPE]:
    ReconciliationSelfVerifyScreenshotUploadedPayloadSchema,
  [RECONCILIATION_CONTRIBUTION_REJECTED_EVENT_TYPE]: ReconciliationContributionRejectedPayloadSchema,
  [RECONCILIATION_STATEMENT_READ_EVENT_TYPE]: ReconciliationStatementReadPayloadSchema,
  [RECONCILIATION_STATEMENT_READ_FAILED_EVENT_TYPE]: ReconciliationStatementReadFailedPayloadSchema,
  [RECONCILIATION_STATEMENT_SET_ASIDE_EVENT_TYPE]: ReconciliationStatementSetAsidePayloadSchema,
  [RECONCILIATION_STATEMENT_TRANSCRIBED_EVENT_TYPE]: ReconciliationStatementTranscribedPayloadSchema,
  [RECONCILIATION_TRANSCRIPTION_CLOSED_EVENT_TYPE]: ReconciliationTranscriptionClosedPayloadSchema,
  [RECONCILIATION_STATEMENT_WITHDRAWN_EVENT_TYPE]: ReconciliationStatementWithdrawnPayloadSchema,
} as const satisfies Record<ReconciliationEventType, z.ZodTypeAny>;
