// Application dependency-injection seam.
//
// `AppDeps` is the single bundle the Fastify factory (`buildServer`) is bound to.
// Production wires it from config + Secret Manager + Cloud KMS; tests wire it with
// fakes (fake KMS, in-memory clock, capturing audit sink) so the whole surface is
// integration-testable via `fastify.inject` without external services. This is the
// §1.1 per-workspace pool-isolation contract made concrete: the pool lives in
// AppDeps, never as a module-global.

import type pg from 'pg';

import type {
  BankStatementStorage,
  ClaimDocumentStorage,
  ContributionNotePdfRenderer,
  HelpdeskAttachmentStorage,
  MemorialPhotoStorage,
  IdentityDocumentStorage,
  PoolSpawnTriggerPayload,
  SelfVerifyScreenshotStorage,
  StatementScanner,
} from '@twt/contracts';
import type { BankIfscLookup } from '@twt/platform-adapters';
import type { Db, encryption, featureFlags, fieldWorker, memberAttribution, waOptIn } from '@twt/domain';
// Value import (Story 8.8, Task 1): the member PII field-class constants relocated to @twt/domain are
// RE-EXPORTED from here so every existing apps/api importer keeps working unchanged.
import { encryption as encryptionRuntime } from '@twt/domain';
import type { JobEnvelope } from '@twt/queue';
import type { HelpdeskReplyNotifier } from '@twt/jobs';

import type { AuthAuditSink } from './audit/audit-sink.js';
import type { WaCodeTransport } from './modules/wa-opt-in/code-delivery.js';
import type { ApiConfig } from './config.js';
import type { StepUpOtpDeliveryPort } from './modules/auth/shared/step-up-delivery.js';
import type { TurnstileVerifier } from './modules/auth/shared/turnstile.js';
import type { WebAuthnProvider } from './modules/auth/shared/webauthn.js';
import type { SmsReportWebhookAuth } from './modules/channel-webhooks/msg91-sms-reports.js';
import type { KycProviderRegistry } from './modules/kyc/index.js';
import type { DeployTrigger } from './modules/pariwar-provisioning/deploy-trigger.js';
import type { NiyamavaliAmendedHook } from './modules/rules/notification-hook.js';
import type { PoolFixedAmountChangedHook } from './modules/pool-fixed-amount/notification-hook.js';
import type { ToneReviewAuditSink } from './modules/tone-review/index.js';

/**
 * The fixed namespace the admin-identity blind index + Tier-1 encryption context
 * key on. Admin identity is GLOBAL, not Pariwar-scoped (Reconciliation R2) — login
 * runs before any `app.pariwar_id` is set — but the encryption substrate's
 * `blindIndex`/`EncryptionContext` require a `pariwarId` namespace. We bind the
 * admin family to the nil-UUID sentinel so admin blind indexes are stable + never
 * collide with a real tenant's. Recorded in ADR-0009.
 */
export const ADMIN_GLOBAL_NAMESPACE = encryptionRuntime.ADMIN_GLOBAL_NAMESPACE;

/** Field-class namespace for the admin email blind index (HMAC input prefix) — relocated to @twt/domain by Story 6.25 (ADR-0040). */
export const ADMIN_EMAIL_FIELD_CLASS = encryptionRuntime.ADMIN_EMAIL_FIELD_CLASS;

/**
 * The fixed namespace the member mobile-number blind index + Tier-1 encryption
 * context key on (Story 3.2, Task 1 + Reconciliation R2). Member login runs BEFORE
 * `app.pariwar_id` is known — the person types a mobile and we don't yet know which
 * Pariwar(s) they belong to — so (mirroring the admin-email pattern) the mobile
 * blind index is computed under this fixed nil-style sentinel, NOT a real tenant.
 * It MUST be distinct from `ADMIN_GLOBAL_NAMESPACE` (…000) so a numeric admin email
 * and a mobile can never collide on the same blind index. Recorded in Completion Notes.
 */
export const MEMBER_IDENTITY_NAMESPACE = encryptionRuntime.MEMBER_IDENTITY_NAMESPACE;

/** Field-class namespace for the member mobile blind index (HMAC input prefix). */
export const MEMBER_MOBILE_FIELD_CLASS = encryptionRuntime.MEMBER_MOBILE_FIELD_CLASS;

/**
 * Field-class namespace for the member KYC-profile Tier-1 envelope (Story 3.3b). Unlike
 * the admin-email / member-mobile families (which key on a fixed global sentinel because
 * their lookup runs pre-scope), the KYC profile is a TENANT table — its encryption context
 * keys on the member's REAL `pariwarId`. Matches the `piiColumn(…, 'member_kyc')` field-class
 * annotation on the `member_kyc_profiles` Tier-1 columns.
 */
export const MEMBER_KYC_FIELD_CLASS = encryptionRuntime.MEMBER_KYC_FIELD_CLASS;

/**
 * Field-class namespace for the member NOMINEE Tier-1 envelope (Story 3.4). Like the KYC
 * profile (and unlike the admin-email / member-mobile families that key on a fixed global
 * sentinel because their lookup runs pre-scope), `member_nominees` is a TENANT table — its
 * encryption context keys on the member's REAL `pariwarId`. Matches the
 * `piiColumn(1, 'member_nominee')` field-class annotation on the name/mobile/address columns.
 */
// ⭐ Story 6.19b (Task 4) — RELOCATED to `@twt/domain` `encryption` (the jobs reminder decrypts nominee mobiles);
// re-exported here so ⛔ no apps/api call site changed. ⛔ Never re-declare the value.
export const MEMBER_NOMINEE_FIELD_CLASS = encryptionRuntime.MEMBER_NOMINEE_FIELD_CLASS;

/**
 * Field-class namespace for the member MEDICAL-disclosure Tier-1 envelope (Story 3.5). Like the
 * KYC profile + nominee families (and unlike the admin-email / member-mobile families that key on
 * a fixed global sentinel because their lookup runs pre-scope), `member_medical_disclosures` is a
 * TENANT table — its encryption context keys on the member's REAL `pariwarId`. Matches the
 * `piiColumn(1, 'member_medical')` field-class annotation on the disclosed-conditions /
 * additional-context columns.
 */
export const MEMBER_MEDICAL_FIELD_CLASS = 'member_medical';

/**
 * Field-class namespace for the member ADDRESS Tier-1 envelope (Story 3.9 Life Events). Like the
 * KYC / nominee / medical families (and unlike the admin-email / member-mobile families that key on
 * a fixed global sentinel because their lookup runs pre-scope), `member_addresses` is a TENANT table
 * — its encryption context keys on the member's REAL `pariwarId`. Matches the
 * `piiColumn(1, 'member_address')` field-class annotation on the address-line column.
 */
export const MEMBER_ADDRESS_FIELD_CLASS = 'member_address';

/**
 * Field-class namespace for the member WITHDRAWAL free-text-reason Tier-1 envelope (Story 3.10). Like
 * the KYC / nominee / medical / address families (and unlike the admin-email / member-mobile families
 * that key on a fixed global sentinel because their lookup runs pre-scope), `member_withdrawals` is a
 * TENANT table — its encryption context keys on the member's REAL `pariwarId`. Matches the
 * `piiColumn(1, 'member_withdrawal')` field-class annotation on the reason_text_ciphertext column.
 */
export const MEMBER_WITHDRAWAL_FIELD_CLASS = 'member_withdrawal';

/**
 * Field-class namespace for the member-MODERATION rationale Tier-1 envelope (Story 10.10). Like the
 * KYC / nominee / medical / address / withdrawal families (and unlike the admin-email / member-mobile
 * families that key on a fixed global sentinel because their lookup runs pre-scope),
 * `member_moderation_actions` is a TENANT table — its encryption context keys on the moderated
 * member's REAL `pariwarId`. Matches the `piiColumn(1, 'member_moderation')` field-class annotation
 * on the rationale_ciphertext column.
 *
 * ⚠ DEDICATED, not shared with `member_withdrawal`: a withdrawal reason is written BY the member
 * about themselves; a moderation rationale is written ABOUT the member by an admin. Distinct field
 * classes keep the two decryptable independently, which is what a future differential-retention or
 * key-rotation policy needs.
 */
export const MEMBER_MODERATION_FIELD_CLASS = 'member_moderation';

/**
 * Field-class namespace for the moderation APPEAL's two Tier-1 envelopes (Story 10.22, Niyamavali
 * §8.8). Matches the `piiColumn(1, 'moderation_appeal')` annotation on both
 * `member_moderation_appeals.grounds_ciphertext` and `…reasoned_outcome_ciphertext`. A TENANT table —
 * the encryption context keys on the member's REAL `pariwarId`.
 *
 * ⚠ DEDICATED, not shared with `member_moderation` above, and the reason is the whole point of §8.8:
 * a moderation rationale is written ABOUT the member by the authority sanctioning them; the appeal's
 * grounds are written BY the member CONTESTING that authority. Sharing a field class would make the
 * member's own defence decryptable under exactly the key that protects the case against them, and
 * would foreclose any future differential-retention or rotation policy that treats them differently.
 *
 * ⚠ ONE class covers both columns even though one is member-authored and the other adjudicator-
 * authored, because they are two halves of ONE governance record and are read together on the single
 * decrypt-on-demand path.
 */
export const MODERATION_APPEAL_FIELD_CLASS = 'moderation_appeal';

/**
 * Field-class namespace for the member DATA-EXPORT artifact Tier-1 envelope (Story 3.11). Like the
 * KYC / nominee / medical / address / withdrawal families (and unlike the admin-email / member-mobile
 * families that key on a fixed global sentinel because their lookup runs pre-scope), `data_exports` is
 * a TENANT table — its encryption context keys on the member's REAL `pariwarId`. Matches the
 * `piiColumn(1, 'data_export')` field-class annotation on the artifact_ciphertext column.
 *
 * NOTE: this value is intentionally duplicated by the parallel constant in `apps/jobs/src/data-export.ts`
 * (the build worker envelope-encrypts the artifact). `apps/jobs` MUST NOT import from here — apps cannot
 * depend on apps. The two declarations are kept in sync BY VALUE.
 */
export const MEMBER_DATA_EXPORT_FIELD_CLASS = 'data_export';

/**
 * Field-class for the reports-&-exports library artifact Tier-1 envelope (Story 10.7). Matches the
 * `piiColumn(1, 'report_export')` schema annotation + the apps/jobs build worker's encrypt field-class
 * (`REPORT_EXPORT_FIELD_CLASS`, duplicated by value — apps cannot depend on apps). The download handler
 * decrypts with this literal.
 */
export const REPORT_EXPORT_FIELD_CLASS = 'report_export';

/**
 * Field-class namespace for the push DEVICE-TOKEN Tier-1 envelope + blind index (Story 5.2). Device tokens
 * are Tier-1 PII (architecture §3.4 L1937). Unlike the admin-email / member-mobile families (fixed global
 * sentinel because their lookup runs pre-scope), `member_device_tokens` is a TENANT table — its encryption
 * context keys on the owning principal's `pariwar_id` (a member's REAL Pariwar; for an ADMIN principal, the
 * `ADMIN_GLOBAL_NAMESPACE` nil-UUID sentinel, matching the admin-identity family). The write (registration
 * route) + the read (delivery resolver) MUST bind the SAME (pariwarId, fieldClass) — a mismatched context
 * throws at decrypt time rather than silently succeeding. Matches the `piiColumn(1, 'member_device_token')`
 * annotation on the `token_ciphertext` column + the `blindIndex('member_device_token', …)` on the token.
 */
export const MEMBER_DEVICE_TOKEN_FIELD_CLASS = encryptionRuntime.MEMBER_DEVICE_TOKEN_FIELD_CLASS;

/**
 * The ground-inspection Tier-1 field class (Story 6.7). The admin route encrypts the assignment's
 * PII — the exact location/site detail (`location_ciphertext`), the family contact
 * (`family_contact_ciphertext`), the free-text findings / mandatory refusal note (`notes_ciphertext`),
 * and each photo's caption (`caption_ciphertext`) — before insert, and the read route decrypts under
 * the SAME (pariwarId, fieldClass). Matches the `piiColumn(1, 'ground_inspection')` column annotation.
 */
export const CLAIM_GROUND_INSPECTION_FIELD_CLASS = 'ground_inspection';

/**
 * The claim-nominee-bank Tier-1 field class (Story 6.8, D6). The member + helpline nominee-bank
 * routes encrypt each account's `account_holder_name`, `account_number`, and `ifsc` before insert,
 * and any read consumer decrypts under the SAME (pariwarId, fieldClass). Matches the
 * `piiColumn(1, 'claim_nominee_bank')` column annotation. `bank_name` / `branch` are Tier-3
 * plaintext (public, IFSC-derived) and are NOT encrypted.
 */
export const CLAIM_NOMINEE_BANK_FIELD_CLASS = 'claim_nominee_bank';

/**
 * The claim CONTACT RECORD Tier-1 field class (Story 6.19a, D5). The member + helpline contact routes encrypt
 * each nominee's postal address and the claimant's name / mobile / address before insert (the writer's
 * `crypto` port), and the helpline operator's audited read-back decrypts under the SAME (pariwarId, fieldClass).
 * Matches the `piiColumn(1, 'claim_contact')` column annotation. The claimant-to-nominee `relationship` is a
 * plain-text label and is NOT encrypted (D16).
 */
// ⭐ Story 6.19b (Task 4) — RELOCATED to `@twt/domain` `encryption`; re-exported here. ⛔ Never re-declare the value.
export const CLAIM_CONTACT_FIELD_CLASS = encryptionRuntime.CLAIM_CONTACT_FIELD_CLASS;

/**
 * The verifier-decision Tier-1 field class (Story 6.11, D-G). The adjudication route encrypts the brief
 * verifier rationale free-text (`rationale_ciphertext`) before the domain writer, and the verifier
 * console (the authorized READ) decrypts it under the SAME (pariwarId, fieldClass). Arbitrary verifier
 * free-text is PII-capable (it can reference member facts). Matches the `piiColumn(1, 'verifier_decision')`
 * column annotation on `claim_verifier_decisions`. NEVER in an event payload / audit line / index / filter.
 */
export const CLAIM_VERIFIER_DECISION_FIELD_CLASS = 'verifier_decision';

/**
 * The State-Trustee-decision Tier-1 field class (Story 6.13, D-G). The cycle-freeze routes encrypt the
 * brief trustee rationale free-text (`rationale_ciphertext`) before the domain writer, and the authorized
 * pending-list read decrypts it under the SAME (pariwarId, fieldClass). Arbitrary trustee free-text is
 * PII-capable. Matches the `piiColumn(1, 'state_trustee_decision')` annotation on
 * `claim_state_trustee_decisions`. NEVER in an event payload / audit line / index / filter.
 */
export const CLAIM_STATE_TRUSTEE_DECISION_FIELD_CLASS = 'state_trustee_decision';

/**
 * The R9-vote Tier-1 field class (Story 6.14, AC3/AC10). The R9 voting route encrypts the brief per-vote
 * rationale free-text (`rationale_ciphertext`) before the domain writer, and the authorized panel / votes-by-
 * trustee reads decrypt it under the SAME (pariwarId, fieldClass) — with a decrypt-FAILURE-DISTINCT sentinel
 * (never blank-collapsed, the 6.13 review lesson). Arbitrary trustee free-text is PII-capable. Matches the
 * `piiColumn(1, 'r9_vote')` annotation on `claim_r9_votes`. NEVER in an event payload / audit line / index.
 */
export const CLAIM_R9_VOTE_FIELD_CLASS = 'r9_vote';

/**
 * The concealment-assessment Tier-1 field class (Story 6.15, D-G). The verifier concealment-assessment
 * route encrypts the OPTIONAL note free-text (`note_ciphertext`) before the domain writer, and the
 * authorized read (if any) decrypts it under the SAME (pariwarId, fieldClass). Arbitrary verifier free-text
 * is PII-capable (it can reference member medical/disclosure facts). Matches the
 * `piiColumn(1, 'concealment_assessment')` annotation on `claim_concealment_assessments`. NEVER in an event
 * payload / audit line / index / filter (the tri-state kind + reason ride those surfaces; the note may not).
 */
export const CLAIM_CONCEALMENT_ASSESSMENT_FIELD_CLASS = 'concealment_assessment';

/**
 * Story 6.20 (D4, D7) — the nominee-DETERMINATION and nominee-CORRECTION Tier-1 field classes. The
 * District Admin's certificate date + note (`nominee_determinations`) and the correction's raise / step
 * notes (`nominee_corrections`) are encrypted under these before the domain writer, and decrypted only on
 * the authorized on-demand routes. Match the `piiColumn(1, 'nominee_determination' | 'nominee_correction')`
 * annotations. ⚠ The correction's PROPOSED name / mobile / address are ⛔ NOT under `nominee_correction`:
 * they are copied verbatim into `member_nominee_versions` and `member_nominees` when applied, so they are
 * encrypted under `MEMBER_NOMINEE_FIELD_CLASS` from the start. NEVER in an event / audit line / log.
 */
export const NOMINEE_DETERMINATION_FIELD_CLASS = 'nominee_determination';
export const NOMINEE_CORRECTION_FIELD_CLASS = 'nominee_correction';

/**
 * Story 6.21a (D1, D11) — the death-certificate REVIEW Tier-1 field class. The District Admin's accepted date
 * of death and the required note (`claim_death_certificate_reviews`) are encrypted under this before the
 * review writer, and decrypted only on the authorized, audited on-demand reads (the history; 6.20's
 * timeline and determination handlers). Matches `piiColumn(1, 'death_certificate_review')`. ⛔ NEVER in an
 * event / audit line / log / the console packet (T10). By-value twin in `packages/domain/src/member/anonymize.ts`.
 */
export const DEATH_CERTIFICATE_REVIEW_FIELD_CLASS = 'death_certificate_review';

/**
 * Field-class namespace for the fraud investigation's Tier-1 notes (Story 6.22, DL1 / DL15) — the helpline operator's
 * flag note and the District Admin's finding note (`claim_fraud_investigation_steps.note_ciphertext`). Declared ONCE in
 * `@twt/domain` `encryption` (the erasure scrub binds the same value); re-exported here. ⛔ NEVER in an event, a log line
 * or an audit context.
 */
export const CLAIM_FRAUD_INVESTIGATION_FIELD_CLASS = encryptionRuntime.CLAIM_FRAUD_INVESTIGATION_FIELD_CLASS;

/**
 * Field-class namespace for the membership check's Tier-1 note (Story 6.39, DL1 / DL14) — the District Admin's optional
 * note on the check recorded before any drive (`claim_membership_checks.note_ciphertext`). Declared ONCE in `@twt/domain`
 * `encryption` (the erasure scrub binds the same value); re-exported here. ⛔ NEVER in an event, a log line or an audit
 * context.
 */
export const CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS = encryptionRuntime.CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS;

/**
 * Field-class namespace for a trustee's Tier-1 words on a lapse (Story 6.39c, DL11a) — the written reasons and the note of the proof seen
 * (`claim_lapse_exceptions`). Declared ONCE in `@twt/domain` `encryption` (the erasure scrub binds the same value); re-exported here.
 * ⛔ NEVER in an event, a log line or an audit context.
 */
export const CLAIM_LAPSE_EXCEPTION_FIELD_CLASS = encryptionRuntime.CLAIM_LAPSE_EXCEPTION_FIELD_CLASS;

/**
 * Field-class namespace for the bank-date record's Tier-1 note (Story 6.39a, DL1) — the finance officer's REQUIRED note
 * (which statement, which line, what was seen — `claim_fee_bank_dates.note_ciphertext`). Declared ONCE in `@twt/domain`
 * `encryption` (the erasure scrub binds the same value); re-exported here. ⛔ NEVER in an event, a log line or an audit
 * context.
 */
export const CLAIM_FEE_BANK_DATE_FIELD_CLASS = encryptionRuntime.CLAIM_FEE_BANK_DATE_FIELD_CLASS;

/**
 * Field-class namespace for the identity check's Tier-1 note (Story 3.13, DL1 / DL14) — the staff member's note on checking a
 * typed-in identity in life (`member_identity_validations.note_ciphertext`). Declared ONCE in `@twt/domain` `encryption` (the
 * erasure scrub binds the same value); re-exported here. ⛔ NEVER in an event, a log line or an audit context.
 */
export const MEMBER_IDENTITY_VALIDATION_FIELD_CLASS = encryptionRuntime.MEMBER_IDENTITY_VALIDATION_FIELD_CLASS;
// Story 3.16 (DL6) — the identity photo's OBJECT KEY (Tier-1). The domain declares it once; ⛔ re-declare.
export const MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS = encryptionRuntime.MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS;

/**
 * The field worker's Tier-1 field class (Story 13.1, QE4) — the worker's name and mobile (`field_workers.name_ciphertext`,
 * `field_workers.mobile_ciphertext`), and the keyed-hash class of the worker's mobile (`field_workers.mobile_blind_index`),
 * disjoint from the member login hash. Declared ONCE in `@twt/domain` `encryption`; re-exported here. ⛔ NEVER in an event,
 * a log line or an audit context.
 */
export const FIELD_WORKER_FIELD_CLASS = encryptionRuntime.FIELD_WORKER_FIELD_CLASS;
export const FIELD_WORKER_MOBILE_FIELD_CLASS = encryptionRuntime.FIELD_WORKER_MOBILE_FIELD_CLASS;
/** Story 13.3a — the field worker's LOGIN hash class and its fixed namespace (re-exported; declared in @twt/domain). */
export const FIELD_WORKER_LOGIN_FIELD_CLASS = encryptionRuntime.FIELD_WORKER_LOGIN_FIELD_CLASS;
export const FIELD_WORKER_LOGIN_NAMESPACE = encryptionRuntime.FIELD_WORKER_LOGIN_NAMESPACE;

/**
 * Story 6.23a (NW13, NW14) — the APPROVAL-OVER-WARNING record's Tier-1 field class. The late-warning reason's note
 * (`claim_warning_approvals.note_ciphertext`) is encrypted under this before the domain writer. Matches
 * `piiColumn(1, 'claim_warning_approval')`. ⛔ NEVER in an event / audit line / log / the console packet. The note is
 * written ONCE and ⛔ never replaced (NW18) — only erasure overwrites it (`anonymizeMember`, by-value twin there).
 */
export const CLAIM_WARNING_APPROVAL_FIELD_CLASS = 'claim_warning_approval';

/**
 * Story 6.27a (PM7 (a)) — the neighbours' SENSITIVE answers' Tier-1 field class: the date of death, the cause and the
 * illness (`claim_peer_mesh_reply_answers.value_ciphertext`) are encrypted under this in the HANDLER, before the domain
 * writer takes its locks (⛔ no KMS under a lock — Trap 9). Matches `piiColumn(1, 'peer_mesh_answer')`. ⛔ NEVER in an
 * event / audit line / log / `detail`. By-value twins: `schema/claim_peer_mesh_replies.ts`, `member/anonymize.ts`.
 */
export const PEER_MESH_ANSWER_FIELD_CLASS = 'peer_mesh_answer';

/**
 * The appeal Tier-1 field classes (Story 6.16, D-A/AC2/AC3). The appeal routes encrypt the mandatory reviewer
 * rationale (Stage 1/3 decisions + the Stage-2 finalize audit row) under `CLAIM_APPEAL_DECISION_FIELD_CLASS`
 * and each panel vote's rationale under `CLAIM_APPEAL_VOTE_FIELD_CLASS`, before the domain writer; authorized
 * reads decrypt under the SAME (pariwarId, fieldClass) with a decrypt-FAILURE-DISTINCT sentinel. Arbitrary
 * reviewer/trustee free-text is PII-capable. Match the `piiColumn(1, 'appeal_decision')` /
 * `piiColumn(1, 'appeal_vote')` annotations on `claim_appeal_decisions` / `claim_appeal_panel_votes`. NEVER
 * in an event payload / audit line / index (the decision/stage/disposition_category ride those; rationale may not).
 */
export const CLAIM_APPEAL_DECISION_FIELD_CLASS = 'appeal_decision';
export const CLAIM_APPEAL_VOTE_FIELD_CLASS = 'appeal_vote';

/**
 * The claim-document Tier-1 field class (Story 6.5). The OCR-parity job encrypts the extracted
 * death-certificate identity fields (`deceased_name_ciphertext`, `dob_ciphertext`,
 * `date_of_death_ciphertext`, `issuing_authority_ciphertext`, `certificate_number_ciphertext`)
 * before upsert; the Story 6.10 verifier console is the first READ consumer to decrypt them for
 * the authorized verifier's side-by-side parity view, under the SAME (pariwarId, fieldClass).
 * Matches the `piiColumn(1, 'claim_document')` column annotation on `claim_documents`.
 */
export const CLAIM_DOCUMENT_FIELD_CLASS = 'claim_document';

/**
 * The data-export build-job producer seam (Story 3.11). The API is the FIRST request-path queue
 * producer: it enqueues a `DATA_EXPORT_BUILD` job (send-only — the API produces, apps/jobs consumes;
 * NEVER `boss.work()`). Injectable like `auditSink` / `deployTrigger`: production wires a pg-boss-backed
 * enqueuer (deps.ts); tests inject a capturing fake. `close` (optional) drains the send-only client on
 * shutdown.
 */
export interface DataExportEnqueuer {
  enqueueBuild(envelope: JobEnvelope<{ exportId: string }>): Promise<void>;
  close?(): Promise<void>;
}

/**
 * The reports-&-exports library build-job producer seam (Story 10.7) — send-only. The admin analog of
 * `DataExportEnqueuer`: the `POST …/admin/reports` route enqueues a `REPORT_EXPORT_BUILD` job after
 * inserting the `pending` report_exports row (the API produces; apps/jobs consumes; NEVER `boss.work()`).
 * A pg-boss-backed enqueuer in prod/dev; a capturing fake in tests. `close` drains the client on shutdown.
 */
export interface ReportExportEnqueuer {
  enqueueBuild(envelope: JobEnvelope<{ reportExportId: string }>): Promise<void>;
  close?(): Promise<void>;
}

/**
 * The reconciliation UTR-matcher enqueue seam (Story 9.4, Decision D7) — send-only. `enqueueMatch` posts a
 * RECONCILIATION_MATCH job for the given cycle (singletonKey = cycle_id — the worker collapses duplicates and
 * every verdict is idempotent). Best-effort at the call site; a pg-boss-backed enqueuer in prod/dev, absent
 * in tests. `close` drains the send-only client on shutdown.
 */
export interface ReconciliationMatchEnqueuer {
  enqueueMatch(input: {
    readonly cycleId: string;
    readonly pariwarId: string;
    readonly requestId: string;
    readonly actorId: string | null;
    readonly traceId: string;
  }): Promise<void>;
  close?(): Promise<void>;
}

/**
 * The claim-document OCR + parity job producer seam (Story 6.5). The upload endpoint stores
 * the bytes in `claimDocumentStorage` and enqueues a `CLAIM_OCR_PARITY` job here (send-only —
 * the API produces, apps/jobs consumes; NEVER `boss.work()`). Injectable like `dataExportQueue`:
 * production wires a pg-boss-backed enqueuer; tests inject a capturing fake. The payload is the
 * NON-PII job metadata (structurally aligned with apps/jobs `ClaimOcrParityPayload` — apps
 * cannot depend on apps).
 */
export interface ClaimOcrParityJobPayload {
  claimDocumentId: string;
  claimCaseId: string;
  deceasedMemberId: string;
  documentType: string;
  storageObjectKey: string;
  contentType: string;
  byteSize: number;
  /** Story 6.21a (D2) — `death_certificate` only: the upload the handler minted; it names the upload's OWN
   *  object. ⚠ Lockstep with `ClaimOcrParityPayload` in `apps/jobs/src/claim-ocr-parity.ts` (declared twice). */
  uploadId?: string;
  /** Story 6.21a (D2) — the HANDLER's clock (ISO-8601); it orders "current" forward-only in the job. */
  uploadedAt?: string;
  /** Story 6.21a (D2) — the upload route: `member_app` | `helpline`. */
  channel?: 'member_app' | 'helpline';
}

export interface ClaimOcrParityEnqueuer {
  enqueue(envelope: JobEnvelope<ClaimOcrParityJobPayload>): Promise<void>;
  close?(): Promise<void>;
}

/**
 * The pool-spawn PARENT job producer seam (Story 7.3, Task 6). Replaces the Story 6.13
 * `consolePoolSpawnTrigger` stub: the cycle-freeze commit handler fires this POST-COMMIT, once,
 * with the committed set, and it durably enqueues the `CYCLE_SPAWN_PARENT` job (send-only — the API
 * produces, apps/jobs consumes the saga; NEVER `boss.work()`). Its `enqueue` is shaped exactly as
 * the injectable `PoolSpawnTrigger` (a function of `PoolSpawnTriggerPayload`) so the handler takes it
 * directly. Best-effort + durable: once enqueued the saga runs/retries independently. Production
 * wires a pg-boss-backed enqueuer; tests inject a capturing fake.
 */
export interface PoolSpawnTriggerEnqueuer {
  enqueue(payload: PoolSpawnTriggerPayload): Promise<void>;
  close?(): Promise<void>;
}

/**
 * The News/Blog publish job producer seam (Story 10.5, Task 5) — send-only. The API produces a
 * `NEWS_PUBLISH` job; the apps/jobs worker consumes it (NEVER `boss.work()` here). The fan-out is
 * deliberately in apps/jobs, NOT inline in apps/api — `fanOutAlertToMembers` resolves MEMBER Tier-1
 * field crypto, but the apps/api request path carries ADMIN-identity keys (the 10.4 crypto-boundary
 * lesson; [[project_helpdesk_responder_surface_104]]). `mode` distinguishes the two triggers:
 *   · `immediate` — apps/api ALREADY transitioned the post to `published`; the worker only fans out
 *     (no-op unless the post is `published`).
 *   · `scheduled` — enqueued DELAYED (`startAfter`); at fire time the worker transitions
 *     `scheduled → published` then fans out (no-op unless the post is still `scheduled` — the
 *     idempotency spine: a re-scheduled/immediate-published/otherwise-changed post is a clean no-op).
 * `singletonKey = post_id` dedups re-enqueues. Best-effort at the call site; a pg-boss-backed enqueuer
 * in prod/dev, an OPTIONAL capturing fake in tests. `close` drains the send-only client on shutdown.
 */
export interface NewsPublishEnqueuer {
  enqueuePublish(input: {
    readonly postId: string;
    readonly pariwarId: string;
    readonly mode: 'immediate' | 'scheduled';
    /** Only for `scheduled` — the pg-boss `startAfter` instant. */
    readonly at?: Date;
    readonly requestId: string;
    readonly actorId: string | null;
    readonly traceId: string;
  }): Promise<void>;
  close?(): Promise<void>;
}

/**
 * Survey publish job producer (Story 10.15, Task 6 / AC8) — SEND-ONLY. The `publish` route enqueues
 * a zero-delay `SURVEY_PUBLISH` job AFTER transitioning the survey to `published`; the apps/jobs
 * worker owns the audience fan-out, because `resolveMemberDeliveryContext` / `fanOutAlert` need
 * MEMBER Tier-1 field crypto and apps/api's request path carries ADMIN-identity keys (the 10.4
 * crypto boundary).
 *
 * ⭐ NO `mode` and no delayed form, UNLIKE `NewsPublishEnqueuer`: a survey has no scheduled-publish
 * TRANSITION. Publishing with a future `valid_from` leaves the row `published` and merely reading as
 * `scheduled` until the clock passes — the window is a pure read-time derivation with no sweep.
 *
 * `singletonKey = survey_id` dedups re-enqueues. Best-effort at the call site: a failed enqueue must
 * NEVER fail or roll back a committed publish (AC8 — the survey is published, the notification is
 * retried). A pg-boss-backed enqueuer in prod/dev, an OPTIONAL capturing fake in tests. `close`
 * drains the send-only client on shutdown.
 */
export interface SurveyPublishEnqueuer {
  enqueuePublish(input: {
    readonly surveyId: string;
    readonly pariwarId: string;
    readonly requestId: string;
    readonly actorId: string | null;
    readonly traceId: string;
  }): Promise<void>;
  close?(): Promise<void>;
}

/**
 * The Story 10.10 moderation-notice producer contract (AC8). Send-only — apps/api produces, apps/jobs
 * consumes; NEVER `boss.work()` here.
 */
export interface ModerationNotifyEnqueuer {
  enqueueModerationNotice(input: {
    readonly moderationActionId: string;
    readonly memberId: string;
    readonly pariwarId: string;
    readonly action: 'suspend' | 'terminate' | 'restore' | 'appeal_upheld' | 'appeal_allowed';
    readonly reasonCode: string;
    readonly requestId: string;
    readonly actorId: string | null;
    readonly traceId: string;
    /**
     * The appeal id (Story 10.22 §8.8) — REQUIRED for `appeal_upheld`/`appeal_allowed`, absent
     * otherwise. The alert-id derivation and the queue's dedup key must key on THIS, never on
     * `moderationActionId`: §8.8 permits re-filing after a determination, so the same action can
     * carry more than one decided appeal, each needing its own distinct notice — keying on the
     * action would collide with the original suspend/terminate notice's `singletonKey` AND with
     * a second appeal's notice on the same action.
     */
    readonly appealId?: string;
  }): Promise<void>;
  close?(): Promise<void>;
}

/** Envelope-encryption + blind-index key material for the admin-identity family. */
export interface EncryptionDeps {
  readonly kms: encryption.KmsProvider;
  readonly kekRef: encryption.KmsKeyRef;
  readonly hmacKeyRef: encryption.KmsKeyRef;
}

/**
 * Asymmetric keypair the member ACCESS token + signup-continuation JWTs are
 * signed/verified with (Story 3.2, Task 3 — §2.4 algorithm pinning line 1447:
 * asymmetric ES256/RS256 ONLY; `none` + symmetric rejected). The private key is
 * resolved via Secret Manager in prod (mirror the pepper path); dev/test/CI
 * generate an ephemeral ES256 keypair. The public key is derived from the private
 * key, never configured separately. Refresh tokens are NOT JWTs (opaque + hashed,
 * `member_refresh_tokens`) — only the short-lived access + continuation tokens.
 */
export interface MemberJwtKeys {
  readonly algorithm: 'ES256' | 'RS256';
  readonly privateKeyPem: string;
  readonly publicKeyPem: string;
}

export interface AppDeps {
  readonly config: ApiConfig;
  /** Drizzle handle bound to `pool` (§1.1 — per-workspace pool). */
  readonly db: Db;
  /** The node-postgres pool the session store + scope tx check out clients from. */
  readonly pool: pg.Pool;
  /**
   * The BYPASSRLS service-role pool for the audit-log writer (DD-3 / Story 1.10).
   * In production this is a SEPARATE pool bound to the `twt_service`-login
   * connection string (SERVICE_DATABASE_URL, from Secret Manager) so the
   * hash-chain writer can read the global tail across tenants; in dev/CI it
   * reuses `pool` (the superuser login already bypasses RLS). The audit sink +
   * KMS audit hook write through this pool, never the request's app pool.
   */
  readonly servicePool: pg.Pool;
  /**
   * Drizzle handle bound to `servicePool` (BYPASSRLS). Used for the rare PRE-SCOPE
   * cross-tenant domain-accessor read — e.g. Story 3.2's `getMemberStateAt` on a
   * member resolved by mobile BEFORE `app.pariwar_id` is set (the admin-session.handler
   * servicePool posture, R2). In dev/CI it equals `db` (the superuser bypasses RLS).
   */
  readonly serviceDb: Db;
  readonly encryption: EncryptionDeps;
  /** Resolved Argon2id pepper (Secret Manager in prod; env fallback in local dev). */
  readonly pepper: Buffer;
  readonly auditSink: AuthAuditSink;
  /**
   * Dedicated tone-review audit seam (Story 2.2). Records `tone_review.signoff` +
   * `tone_review.publish_blocked` through the Story 1.10 hash-chain writer — a SIBLING
   * of `auditSink`, deliberately NOT the auth-typed `AuthAuditSink` (tone-review is not
   * a security event; the auth taxonomy's SecurityAuditEventType rename is deferred).
   * Production wires the real `writeAuditEntry`-backed sink; tests inject a capturing fake.
   */
  readonly toneReviewAuditSink: ToneReviewAuditSink;
  /**
   * MEMBER step-up / login OTP delivery (Story 5.9). Env-gated: the REAL SMS-DLT adapter in prod
   * (`createSmsDltStepUpDelivery`), the reveal/log stub in dev/CI. Consumed by the two member call sites
   * (login-OTP send + step-up-request) ONLY — split from `adminStepUpDelivery` so wiring the real SMS
   * adapter in prod never routes the ADMIN call site (which has no mobile to resolve) through it.
   */
  readonly stepUpDelivery: StepUpOtpDeliveryPort;
  /**
   * ADMIN step-up OTP delivery (Story 5.9, R4). ALWAYS the reveal/log stub in every environment — admin
   * OTP-over-SMS is DEFERRED pending an admin-mobile substrate (admins carry email only, no mobile column).
   * A SEPARATE key from `stepUpDelivery` so the member env-gate can select the real SMS adapter without ever
   * constructing the admin call site with it.
   */
  readonly adminStepUpDelivery: StepUpOtpDeliveryPort;
  /**
   * Story 5.13 (WC1; AC2, AC8; Decision 2026-10-21-376) — the WhatsApp CODE's transport: the fetch its OWN Meta client cache uses
   * (`createWhatsappAppCache(fetchImpl, { timeoutSignal })`), the per-send abort signal factory and the diagnostic log (class tokens
   * only). Every environment wires the global `fetch` — ⛔ a reveal / log adapter (unlike `stepUpDelivery`; I7): an unprovisioned
   * Pariwar answers 503 + the phrase fallback. Tests inject a RECORDING fetch (the resolution and the request body under test stay
   * the production ones — ⛔ a fake of the delivery).
   */
  readonly waCodeTransport: WaCodeTransport;
  /**
   * Story 5.13 (AC4 — a NAMED test seam) — the PENDING → ACTIVE writer the code-confirmed activation calls. Production:
   * `waOptIn.activateOptIn` (wired in deps.ts); a spec forces its 0-row / failure path (the sweep race cannot be timed).
   */
  readonly waOptInActivate: typeof waOptIn.activateOptIn;
  /**
   * Story 3.17 (a NAMED test seam, OPTIONAL) — the `joining_fee_required` read the `vyawastha-shulk` module's switch seam
   * makes. Absent (production): `featureFlags.resolveFlagAudited`. A spec injects a THROWING read to prove each reader's
   * error behaviour (Submit 503, the payer's Confirm → today's event, `/status` → optional) — a real lookup failure
   * cannot be timed against a live database.
   */
  readonly joiningFeeFlagRead?: typeof featureFlags.resolveFlagAudited;
  /**
   * Story 13.3b (a NAMED test seam, OPTIONAL) — the `field_worker_people_list` read the `field-worker-self` module's switch seam makes.
   * Absent (production): `featureFlags.resolveFlagAudited`. A spec injects a THROWING read to prove both readers fail CLOSED (`/me` →
   * `counts: null`, `/me/members` → 404 `field_worker.people_unavailable`) — a real lookup failure cannot be timed against a live DB.
   */
  readonly fieldWorkerPeopleFlagRead?: typeof featureFlags.resolveFlagAudited;
  /**
   * Story 13.3b code review (a NAMED test seam, OPTIONAL) — the counts read `GET /me` makes (`people-counts.ts`). Absent (production):
   * `memberAttribution.countAttributedForCode`. A spec injects a read that runs a FAILING statement on the scope transaction's client, to
   * prove the HOME still answers with the worker's code (200, `counts: null`, the emit, one logged error) — a real statement timeout or
   * lock wait cannot be timed against a live DB. ⚠ That route-level spec cannot tell the SAVEPOINT's rollback from a plain one (nothing in
   * `/me` queries after the counts); the helper-level live spec in `field-worker-people.spec.ts` is what proves the transaction usable.
   */
  readonly fieldWorkerPeopleCountsRead?: typeof memberAttribution.countAttributedForCode;
  /**
   * Story 13.3c, code review D1 (decision `2026-12-09-567`) — test seam for the home's next visits, the twin of the counts' above: the route
   * reads them through `nextVisitsOrNull` (a SAVEPOINT and a 2 s budget; a DATABASE failure answers `nextVisits: null`, never a 500 that
   * hides the worker's code). A spec injects a read that runs a FAILING statement on the scope transaction's client.
   */
  readonly fieldWorkerNextVisitsRead?: typeof fieldWorker.nextVisitsForHome;
  /**
   * Member access-token + signup-continuation JWT signing keypair (Story 3.2,
   * §2.4). Asymmetric (ES256/RS256). Resolved from Secret Manager in prod; an
   * ephemeral ES256 keypair in dev/test/CI. The `plugins/jwt` plugin registers
   * `@fastify/jwt` from this; the member-session guard verifies access tokens with it.
   */
  readonly memberJwt: MemberJwtKeys;
  readonly turnstile: TurnstileVerifier;
  /** WebAuthn ceremony provider (SimpleWebAuthn in prod; a fake in tests). */
  readonly webauthn: WebAuthnProvider;
  /**
   * Deploy seam (Story 1.15, AC-3) — env-resolved: the in-memory fake in dev/test/CI,
   * the live Dokploy-API client in staging/prod. Same seam pattern as `auditSink` /
   * `turnstile`.
   */
  readonly deployTrigger: DeployTrigger;
  /**
   * Member-notification scaffolding hook (Story 2.4, AC3) — fired on a successful
   * Niyamavali publish. A placeholder seam at 2.4 (console in prod/dev, a capturing
   * fake in tests); Epic 5 wires the real `niyamavali.amended` push fan-out. Same
   * injectable-seam pattern as `deployTrigger` / `toneReviewAuditSink`.
   */
  readonly niyamavaliAmendedHook: NiyamavaliAmendedHook;
  /**
   * Member-notification scaffolding hook (Story 7.5, AC1/AC3d/AC4) — fired on a successful
   * fixed-amount change (standard/emergency). A placeholder seam (console in prod/dev, a capturing
   * fake in tests); Epic 5 wires the real push fan-out. Same injectable-seam pattern as
   * `niyamavaliAmendedHook`. Carries only change coordinates + a queued/immediate cadence flag.
   */
  readonly poolFixedAmountChangedHook: PoolFixedAmountChangedHook;
  /**
   * Helpdesk reply member-notification seam (Story 10.4, AC3) — fired inline POST-COMMIT when a
   * responder replies to a member ticket (awaiting_member / resolved). Builds the `helpdesk_reply`
   * Alert + dispatches it; v1 delivery is a log-only fixture (`consoleHelpdeskReplyNotifier` in
   * prod/dev — the fan-out needs MEMBER field crypto, which the request path lacks; the
   * `createHelpdeskReplyFanOutNotifier` upgrade is the documented forward seam). Tests inject a
   * capturing fake. Best-effort — a throw never fails the committed reply. Same injectable-seam
   * pattern as `poolFixedAmountChangedHook`.
   */
  readonly helpdeskReplyNotifier: HelpdeskReplyNotifier;
  /**
   * KYC provider registry + FR-58C swap seam (Story 3.3a, AC2/AC6). The active provider
   * is DigiLocker when its secret-NAMEs are configured, else the `fixtureKycProvider`
   * (the Turnstile optional-seam pattern — the stack boots with ZERO live-govt config and
   * CI never calls the real DigiLocker API). NO route consumes it in 3.3a (PRIMITIVE);
   * the 3.3b signup route resolves a provider via `getActiveKycProvider(ctx)`.
   */
  readonly kycProviders: KycProviderRegistry;
  /**
   * Data-export build-job producer (Story 3.11) — the FIRST api-side queue producer (send-only). A
   * pg-boss-backed enqueuer in prod/dev; a capturing fake in tests. The request handler enqueues a
   * `DATA_EXPORT_BUILD` job here after inserting the `pending` row.
   */
  readonly dataExportQueue: DataExportEnqueuer;
  /**
   * Reports-&-exports library build-job producer (Story 10.7) — send-only. A pg-boss-backed enqueuer in
   * prod/dev; a capturing fake in tests. The `POST …/admin/reports` handler enqueues a
   * `REPORT_EXPORT_BUILD` job here after inserting the `pending` row.
   */
  readonly reportExportQueue: ReportExportEnqueuer;
  /**
   * Claim-document object store (Story 6.5, Decision D1) — the upload endpoint `put`s the
   * death-cert bytes here and `<DocumentPreview>` mints signed read URLs. The live GCS adapter
   * (`asia-south1`) when `CLAIM_DOCUMENT_BUCKET` is set; an in-memory fake in dev/CI + tests.
   */
  readonly claimDocumentStorage: ClaimDocumentStorage;
  /**
   * Bank-statement object store (Story 9.3, Decision D3) — the reconciliation upload endpoint `put`s the
   * raw statement bytes here; the Story 9.4 matcher re-reads the blob by key (Decision D2). A NEW port
   * instance mirroring `claimDocumentStorage`'s SHAPE, NOT a reuse (own `BANK_STATEMENT_BUCKET` + key
   * namespace). The live GCS adapter (`asia-south1`, Tier-1 encrypted) when the bucket env is set; a
   * shared local-fs fake in dev/CI + tests.
   */
  readonly bankStatementStorage: BankStatementStorage;
  /**
   * Self-verify screenshot object store (Story 9.7, Decision D1) — the member `<SelfVerifySurface>` upload
   * endpoint `put`s the raw screenshot bytes here; the Story 9.8 reviewer reads the blob by key (Decision
   * D2). A NEW port instance mirroring the 6.5/9.3 storage SHAPE, NOT a reuse (own
   * `SELF_VERIFY_SCREENSHOT_BUCKET` + key namespace). The live GCS adapter (`asia-south1`, Tier-1 encrypted)
   * when the bucket env is set; a shared local-fs fake in dev/CI + tests.
   */
  readonly selfVerifyScreenshotStorage: SelfVerifyScreenshotStorage;
  /**
   * Helpdesk-attachment object store (Story 10.2, AC6) — the member ticket-filing route `put`s the
   * uploaded photo/PDF bytes here; the owning member's ticket-detail screen mints signed read URLs.
   * A NEW port instance mirroring the 6.5/9.3 storage SHAPE, NOT a reuse (own
   * `HELPDESK_ATTACHMENT_BUCKET` + key namespace). The live GCS adapter (`asia-south1`) when the
   * bucket env is set; a shared local-fs fake in dev/CI + tests. No `getBytes` (no re-fetch consumer).
   */
  readonly helpdeskAttachmentStorage: HelpdeskAttachmentStorage;
  /**
   * ⭐ Story 11b.4 (MA8) — the family memorial's PHOTO object store: Send `put`s the METADATA-STRIPPED bytes here; the
   * family's own GET and the reviewer's detail mint 5-minute signed URLs (each audited). A NEW port instance (own
   * `MEMORIAL_PHOTO_BUCKET` + key namespace — ⛔ no Terraform bucket). Live GCS when the env is set, else local-fs.
   */
  readonly memorialPhotoStorage: MemorialPhotoStorage;
  /**
   * ⭐ Story 3.16 (DL1 / DL6) — the uploaded identity photos (PAN card, masked Aadhaar, selfie): the member's upload `put`s the
   * METADATA-STRIPPED JPEG here; staff read one photo at a time through a 300 s signed link, each AUDITED before it is minted.
   * Its OWN port and bucket (`IDENTITY_DOCUMENT_BUCKET`). ⚠ Reached ONLY through this field, by the kyc-documents and
   * identity-checks modules and the two erasure callers (the reach fence, AC 13 (c)).
   */
  readonly identityDocumentStorage: IdentityDocumentStorage;
  /**
   * Bank-statement virus-scan seam (Story 9.3, Task 4 / architecture §3.6 "quarantine") — the upload core
   * scans the bytes BEFORE store+parse; an unclean verdict quarantines (dignified reject + audit line).
   * Abstraction-first: a no-op/allow-all fake in v1 (no real ClamAV vendor yet — the 6.5 `OcrProvider`
   * posture). Same injectable-seam pattern as `claimDocumentStorage`.
   */
  readonly statementScanner: StatementScanner;
  /**
   * Reconciliation UTR-matcher job producer (Story 9.4, Decision D7) — the OPTIONAL enqueue-primary latency
   * optimizer. After a bank-statement upload commits, the route enqueues a `RECONCILIATION_MATCH` job for the
   * pool's cycle (a new statement is the only thing that changes match outcomes), so the matcher confirms in
   * near-real-time instead of waiting up to 4h for the recovery-sweep cron. Best-effort: a failed enqueue
   * NEVER fails the upload (the sweep heals a dropped job). Send-only (the API produces; apps/jobs consumes;
   * NEVER `boss.work()`). OPTIONAL — omitted in tests + wherever the pg-boss client is not wired; the cron
   * sweep is the contracted mechanism regardless.
   */
  readonly reconciliationMatchQueue?: ReconciliationMatchEnqueuer;
  /**
   * News/Blog publish job producer (Story 10.5, Task 5) — send-only. The `schedule` route enqueues a
   * DELAYED `NEWS_PUBLISH` job (`startAfter`, `mode:'scheduled'`); the immediate `publish` route
   * enqueues a zero-delay job (`mode:'immediate'`) AFTER transitioning the post to `published`. The
   * worker owns the audience fan-out (the crypto-boundary — see `NewsPublishEnqueuer`). Best-effort;
   * OPTIONAL — omitted in tests + wherever the pg-boss client is not wired.
   */
  readonly newsPublishQueue?: NewsPublishEnqueuer;
  /**
   * Survey publish job producer (Story 10.15, Task 6 / AC8) — send-only. After a publish commits, the
   * route enqueues a `SURVEY_PUBLISH` job and the apps/jobs worker owns the member fan-out. apps/api
   * NEVER fans out itself: it needs MEMBER Tier-1 crypto and apps/api's request path carries
   * ADMIN-identity keys (the 10.4 crypto boundary). Best-effort — a failed enqueue NEVER fails or
   * rolls back the committed publish. OPTIONAL — omitted in tests + wherever pg-boss is not wired, so
   * the API boots without a queue exactly as news does.
   */
  readonly surveyPublishQueue?: SurveyPublishEnqueuer;
  /**
   * Member-moderation notice job producer (Story 10.10, Task 5 / AC8) — send-only. After a
   * suspend/terminate/restore commits, the route enqueues a `MEMBER_MODERATION_NOTIFY` job and the
   * apps/jobs worker owns the member fan-out. apps/api NEVER calls `fanOutAlertToMembers` itself:
   * the fan-out needs MEMBER Tier-1 crypto and apps/api's request path carries ADMIN-identity keys
   * (the 10.4 crypto boundary). Best-effort — a failed enqueue NEVER fails or rolls back the
   * committed moderation action. OPTIONAL — omitted in tests + wherever pg-boss is not wired.
   */
  readonly moderationNotifyQueue?: ModerationNotifyEnqueuer;
  /**
   * Contribution-Note PDF renderer (Story 8.7, D1) — the Yogdaan Pratigya render port. The
   * headless-Chromium adapter in prod/dev (the ONLY engine satisfying both AC2 legs: Devanagari
   * shaping via HarfBuzz AND a tagged-PDF structure tree); a deterministic fake in tests, so every
   * API/template test runs WITHOUT a browser. Same injectable-seam pattern as `claimDocumentStorage`
   * — the engine dependency lives in exactly one adapter file and can move to a jobs-side render
   * service without touching the module, the route, or the template.
   */
  readonly contributionNotePdfRenderer: ContributionNotePdfRenderer;
  /**
   * Claim-document OCR + parity job producer (Story 6.5) — the upload endpoint enqueues a
   * `CLAIM_OCR_PARITY` job here after storing the bytes. A pg-boss-backed enqueuer in prod/dev;
   * a capturing fake in tests.
   */
  readonly claimOcrParityQueue: ClaimOcrParityEnqueuer;
  /**
   * Pool-spawn parent-job producer (Story 7.3) — the real post-commit `PoolSpawnTrigger`. A
   * pg-boss-backed enqueuer in prod/dev; a capturing fake in tests. Injected into
   * `createCycleFreezeHandlers` (replacing the Story 6.13 console stub).
   */
  readonly poolSpawnQueue: PoolSpawnTriggerEnqueuer;
  /**
   * IFSC bank-lookup port (Story 6.8, D4) — the nominee-bank routes format-validate + resolve an
   * IFSC to its public `{ bankName, branch }` (cache-first) before persisting an account. The
   * in-memory stub in dev/CI + tests; a real-vendor adapter is a future seam (no CI boundary gate
   * yet — the 6.5 `OcrProvider` posture). Same injectable-seam pattern as `claimDocumentStorage`.
   */
  readonly bankIfscLookup: BankIfscLookup;
  /**
   * Channel Secret-Manager resolver (Story 5.4) — resolves a per-Pariwar Secret-Manager NAME (a pointer) to
   * its VALUE for the WhatsApp inbound-webhook signature/challenge (the app secret + the verify token). The
   * NAME comes from `pariwar_wa_config`; the resolved value NEVER leaves the handler (AI-4-3(c)). Prod wires
   * `resolveSecretValue`; tests inject a deterministic fake so the webhook signature round-trip is testable
   * without Secret Manager. Same injectable-seam pattern as `deployTrigger` / `turnstile`.
   */
  readonly resolveChannelSecret: (secretName: string) => Promise<string>;
  /**
   * Story 6.37b (DR1; ADR-0042) — MSG91's SMS delivery-report webhook tokens, resolved ONCE at boot
   * (`buildSmsReportWebhookAuth`); `current` null ⇒ the webhook answers 403 to every request. ⛔ Resolved per request.
   */
  readonly smsReportWebhook: SmsReportWebhookAuth;
  /** Injectable clock — tests freeze it to assert TTL / lockout / window expiry. */
  readonly clock: () => Date;
}
