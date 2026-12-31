// Branded ID types — Story 1.7 substantive landing (AC-5).
//
// Architecture §Naming patterns line 3700-3708: "branded types for cross-cutting
// domain IDs" so a `MemberId` can never be silently passed where a `ClaimId` is
// expected. "Branding mandatory on first PR for new IDs" (line 3706) is the
// discipline; the *enforcing* ESLint rule (`*Id` string types must be branded)
// is Story 1.16a — it is NOT built here. This file is the discipline's substrate:
// the canonical brand definitions + UUID-validating smart constructors.
//
// The brand is a compile-time-only phantom property (`__brand`). At runtime a
// `PariwarId` IS a plain string — the constructor merely validates UUID shape and
// returns the same value cast to the branded type. There is no runtime wrapper
// object, so branded IDs serialize/compare exactly like strings (safe for JSONB,
// pg uuid columns, Zod transport, and `===`).
//
// UUID validation reuses the single `UUID_REGEX` already defined (and now
// exported) in `../db.js` — the same matcher `setPariwarScope` guards on — so
// there is exactly one UUID-shape authority in @twt/domain (no re-declaration).
// The constructor lowercases before returning so branded IDs are always in the
// same canonical form as Postgres uuid-column output, keeping cache keys and
// invalidation keys consistent regardless of the caller's input casing.

import { UUID_REGEX } from '../db.js';

/**
 * Phantom-branded string. `Brand<'PariwarId'>` and `Brand<'MemberId'>` are
 * mutually non-assignable at the type level despite both being `string` at
 * runtime. The `__brand` property never exists on the value — it is a
 * type-system marker only.
 */
export type Brand<B extends string> = string & { readonly __brand: B };

/** Thrown when a branded-ID smart constructor receives a non-UUID string. */
export class InvalidBrandedIdError extends Error {
  constructor(
    public readonly brand: string,
    public readonly received: string,
  ) {
    super(`[ids] ${brand} must be a UUID; received ${JSON.stringify(received)}`);
    this.name = 'InvalidBrandedIdError';
  }
}

/**
 * Thrown when the `clauseId` smart constructor receives a string that does not
 * match the AC2 `niy.<section>.<clause>[.<subclause>]` slug format. Mirrors
 * `InvalidBrandedIdError` (brand + received for diagnostics) but is a DISTINCT
 * type — a `ClauseId` is the first branded id that is NOT a UUID (Story 2.3), so
 * the "must be a UUID" message would be misleading. The format authority is
 * `CLAUSE_ID_REGEX` below.
 */
export class InvalidClauseIdError extends Error {
  constructor(public readonly received: string) {
    super(
      `[ids] ClauseId must match niy.<section>.<clause>[.<subclause>] ` +
        `(lowercase kebab-with-dots); received ${JSON.stringify(received)}`,
    );
    this.name = 'InvalidClauseIdError';
  }
}

/**
 * Factory that produces a UUID-validating smart constructor for a given brand.
 * The returned function validates with the shared `UUID_REGEX` and throws
 * `InvalidBrandedIdError` on failure — a typed, defense-in-depth guard against an
 * upstream bug handing an attacker-controlled or malformed value into a domain ID
 * (mirrors the `setPariwarScope` posture). The value is returned in LOWER CASE, the
 * form Postgres gives back for `uuid` columns — so anything that must match a stored
 * value byte for byte (the Pariwar id in an encryption context) uses the branded id,
 * never the raw input.
 */
function uuidBrand<B extends string>(brand: B): (value: string) => Brand<B> {
  return (value: string): Brand<B> => {
    if (!UUID_REGEX.test(value)) {
      throw new InvalidBrandedIdError(brand, value);
    }
    return value.toLowerCase() as Brand<B>;
  };
}

// ── Cross-cutting domain IDs (architecture §Naming patterns line 3700-3704) ──
// PariwarId is the one Story 1.7 substantively consumes (Passport PK + tenant
// key); the rest are committed now as the established pattern so downstream
// per-Epic Stories (members 3.x, claims 6.x, pools 7.x, alerts 8.x,
// contributions 9.x) import the brand rather than re-declaring it.

export type PariwarId = Brand<'PariwarId'>;
export type MemberId = Brand<'MemberId'>;
export type ClaimId = Brand<'ClaimId'>;
export type PoolId = Brand<'PoolId'>;
export type AlertId = Brand<'AlertId'>;
export type ContributionId = Brand<'ContributionId'>;
/**
 * The global identity id (Story 1.9, §3.13). Keyed to the human, NOT a Pariwar —
 * a person can admin multiple Pariwars (the `role_grants (user_id, pariwar_id,
 * role)` join carries the tenancy). Branding is mandatory on a new ID's first PR
 * (§Naming L3706); this is that PR for `UserId`.
 */
export type UserId = Brand<'UserId'>;

/** Smart constructor: validates UUID shape, returns a branded `PariwarId`. */
export const pariwarId = uuidBrand('PariwarId');
/** Smart constructor: validates UUID shape, returns a branded `MemberId`. */
export const memberId = uuidBrand('MemberId');
/** Smart constructor: validates UUID shape, returns a branded `ClaimId`. */
export const claimId = uuidBrand('ClaimId');
/** Smart constructor: validates UUID shape, returns a branded `PoolId`. */
export const poolId = uuidBrand('PoolId');
/** Story 7.19 — a kept password of a locked statement file (its row; ⛔ on the wire). */
export type StatementPasswordId = Brand<'StatementPasswordId'>;
export const statementPasswordId = uuidBrand('StatementPasswordId');
/** Story 7.17 — one version of a list made from a stored statement. Made by the client. */
export type StatementTranscriptionId = Brand<'StatementTranscriptionId'>;
export const statementTranscriptionId = uuidBrand('StatementTranscriptionId');
/** Smart constructor: validates UUID shape, returns a branded `AlertId`. */
export const alertId = uuidBrand('AlertId');
/** Smart constructor: validates UUID shape, returns a branded `ContributionId`. */
export const contributionId = uuidBrand('ContributionId');
/** Smart constructor: validates UUID shape, returns a branded `UserId`. */
export const userId = uuidBrand('UserId');

// ── Niyamavali rule-registry IDs (Story 2.3, AC1/AC2/AC7) ────────────────────
// Two NEW branded ids land here per the §Naming "branding mandatory on a new
// ID's first PR" discipline (L3700-3708): `ClauseVersionId` (a UUID row address)
// and `ClauseId` (the FIRST non-UUID branded id in the codebase — a stable,
// trustee-allocated, human-readable slug that survives amendment/version history).

/**
 * Per-row address of a clause version (`clause_versions.clause_version_id`). It
 * IS a UUID, so it reuses the shared `uuidBrand` validator — unlike `ClauseId`.
 */
export type ClauseVersionId = Brand<'ClauseVersionId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClauseVersionId`. */
export const clauseVersionId = uuidBrand('ClauseVersionId');

/**
 * The stable, human-readable clause identifier (AC2). NOT a UUID — it is the
 * `niy.<section>.<clause>[.<subclause>]` slug, allocated by the trustee at
 * clause-create time (AC3), immutable across amendment / deprecation / version
 * increment, and never reused. Because it is not a UUID it has a bespoke
 * format-validating constructor (`clauseId` below), not `uuidBrand`.
 */
export type ClauseId = Brand<'ClauseId'>;

/**
 * AC2 format authority for `ClauseId`: `niy.<section-slug>.<clause-slug>` with an
 * OPTIONAL `.<subclause-slug>`. Each slug segment is lowercase kebab —
 * `[a-z0-9]+` groups joined by single hyphens (no leading/trailing/double
 * hyphen, no uppercase). Examples: `niy.contribution-discipline.r7-a`,
 * `niy.ninety-percent-rule.r8`, `niy.special-death.r9-suicide-murder`.
 *
 * Exported so the transport contract (`@twt/contracts` `ClauseIdSchema`) imports
 * the SAME pattern rather than re-declaring it — one regex authority, no drift
 * (contracts → domain is the legal import direction).
 */
export const CLAUSE_ID_REGEX =
  /^niy\.[a-z0-9]+(?:-[a-z0-9]+)*\.[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)?$/;

/**
 * Smart constructor: validates the AC2 slug format, returns a branded `ClauseId`.
 * Throws `InvalidClauseIdError` (typed, mirrors `InvalidBrandedIdError`) on a
 * malformed slug. The value is returned UNCHANGED — the regex already constrains
 * it to lowercase, so no normalisation is applied (AC2: the slug is lowercase by
 * construction).
 */
export function clauseId(value: string): ClauseId {
  if (!CLAUSE_ID_REGEX.test(value)) {
    throw new InvalidClauseIdError(value);
  }
  return value as ClauseId;
}

// ── Niyamavali draft-store id (Story 2.4, Task 1) ────────────────────────────
// The server-persisted draft row address (`clause_drafts.draft_id`). A UUID row
// address (unlike `ClauseId`), so it reuses the shared `uuidBrand` validator. The
// draft store is the central net-new design of Story 2.4 (ADR-0021): a clause's
// pending content lives here until publish mints the immutable `clause_versions`
// row — the non-author reviewer loads the draft by this id.

/** Per-row address of a Niyamavali clause draft (`clause_drafts.draft_id`). */
export type ClauseDraftId = Brand<'ClauseDraftId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClauseDraftId`. */
export const clauseDraftId = uuidBrand('ClauseDraftId');

// ── T&C version-registry id (Story 2.6, Task 1) ──────────────────────────────
// Per-row address of a Terms & Conditions version (`terms_and_conditions_versions
// .tc_version_id`). A UUID row address (mirror `ClauseVersionId`), so it reuses the
// shared `uuidBrand` validator. This is the AC8 "stable recoverable handle": it is
// immutable, never reused, and is the reference target Story 2.7's consent registry
// + Epic 3's acceptance flow will store. Branding mandatory on a new id's first PR.

/** Per-row address of a T&C version (`terms_and_conditions_versions.tc_version_id`). */
export type TcVersionId = Brand<'TcVersionId'>;
/** Smart constructor: validates UUID shape, returns a branded `TcVersionId`. */
export const tcVersionId = uuidBrand('TcVersionId');

// ── Consent-registry id (Story 2.7, Task 1) ──────────────────────────────────
// Per-row address of a consent record (`consent_records.consent_id`). A UUID row
// address (mirror `TcVersionId`), so it reuses the shared `uuidBrand` validator.
// Each consent transaction (grant) mints a NEW `ConsentId` — grant→revoke→re-grant
// produces distinct rows over time (no unique constraint on (subject, type)), and
// `consentExists(..., validAt?)` resolves the one valid at the queried instant.
// Branding mandatory on a new id's first PR (§Naming L3700-3708).
//
// NOTE: `subject_id` (the member-or-pre-member-applicant id) is deliberately NOT
// branded — it is POLYMORPHIC (no single owning entity; the `members` table does
// not exist until Epic 3) and has no FK. A brand implies a single owning entity,
// which would mis-describe this column. See schema/consent_records.ts header.

/** Per-row address of a consent record (`consent_records.consent_id`). */
export type ConsentId = Brand<'ConsentId'>;
/** Smart constructor: validates UUID shape, returns a branded `ConsentId`. */
export const consentId = uuidBrand('ConsentId');

// ── KYC provider-abstraction ids (Story 3.3a, Task 3) ────────────────────────
// Two NEW branded ids land here per the §Naming "branding mandatory on a new ID's
// first PR" discipline (L3700-3708): `KycTransactionId` (the per-row address of a
// provider KYC transaction — OAuth `state`/PKCE-verifier holder) and `DigiLockerCertId`
// (the per-row address of a cached issuer public certificate). Both are UUID row
// addresses, so both reuse the shared `uuidBrand` validator.
//
// NOTE: `kyc_transactions.member_id` is deliberately NOT branded to a single owner via
// a FK — like consent's `subject_id` it is written for a member-or-pre-member-applicant
// (signup mints the member id as the event-stream id at Story 3.6); it carries the
// `MemberId` brand as a `$type` hint only (no FK to the RLS-forced `members`).

/** Per-row address of a provider KYC transaction (`kyc_transactions.transaction_id`). */
export type KycTransactionId = Brand<'KycTransactionId'>;
/** Smart constructor: validates UUID shape, returns a branded `KycTransactionId`. */
export const kycTransactionId = uuidBrand('KycTransactionId');

/** Per-row address of a cached DigiLocker issuer cert (`digilocker_public_certs.cert_id`). */
export type DigiLockerCertId = Brand<'DigiLockerCertId'>;
/** Smart constructor: validates UUID shape, returns a branded `DigiLockerCertId`. */
export const digilockerCertId = uuidBrand('DigiLockerCertId');

// ── Medical-disclosure id (Story 3.5, Task 1) ────────────────────────────────
// Per-row address of a member medical disclosure (`member_medical_disclosures
// .disclosure_id`). A UUID row address (mirror `ConsentId`), so it reuses the
// shared `uuidBrand` validator. Unlike `member_nominees`' composite (member_id,
// rank) latest-wins PK, the disclosure table is APPEND-ONLY history: every submit
// mints a NEW `MedicalDisclosureId`, and Epic 4 concealment evaluation walks the
// full per-member history. Branding mandatory on a new id's first PR (§Naming
// L3700-3708).

/** Per-row address of a member medical disclosure (`member_medical_disclosures.disclosure_id`). */
export type MedicalDisclosureId = Brand<'MedicalDisclosureId'>;
/** Smart constructor: validates UUID shape, returns a branded `MedicalDisclosureId`. */
export const medicalDisclosureId = uuidBrand('MedicalDisclosureId');

// ── Signup-fee receipt + attribution ids (Story 3.6b, Task 2) ────────────────
// Two NEW branded ids per the §Naming "branding mandatory on a new ID's first PR"
// discipline (L3700-3708): `VyawasthaShulkReceiptId` (the per-row address of an
// indefinitely-retained ₹110 signup-fee receipt, AR-67) and `MemberAttributionId`
// (the per-row address of the Reference Code port-seam capture — D2, no field-worker
// FK). Both are UUID row addresses, so both reuse the shared `uuidBrand` validator.

/** Per-row address of a Vyawastha Shulk receipt (`vyawastha_shulk_receipts.receipt_id`). */
export type VyawasthaShulkReceiptId = Brand<'VyawasthaShulkReceiptId'>;
/** Smart constructor: validates UUID shape, returns a branded `VyawasthaShulkReceiptId`. */
export const vyawasthaShulkReceiptId = uuidBrand('VyawasthaShulkReceiptId');

// ── Data-export id (Story 3.11, Task 1) ──────────────────────────────────────
// NEW branded id per the §Naming "branding mandatory on a new ID's first PR"
// discipline (L3700-3708): `DataExportId` is the per-row address of a member's
// DPDPA data-portability export request (`data_exports.export_id`) — the handle
// the request/status/download API routes key on. A UUID row address, so it reuses
// the shared `uuidBrand` validator.

/** Per-row address of a member data-export request (`data_exports.export_id`). */
export type DataExportId = Brand<'DataExportId'>;
/** Smart constructor: validates UUID shape, returns a branded `DataExportId`. */
export const dataExportId = uuidBrand('DataExportId');

// ── Report-export id (Story 10.7, Task 1) ────────────────────────────────────
// NEW branded id per the §Naming "branding mandatory on a new ID's first PR"
// discipline (L3700-3708): `ReportExportId` is the per-row address of an ADMIN/
// trustee report-export request (`report_exports.report_export_id`) — the handle
// the request/status/download API routes key on. The admin analog of `DataExportId`
// (Story 3.11): a UUID row address, so it reuses the shared `uuidBrand` validator.

/** Per-row address of an admin report-export request (`report_exports.report_export_id`). */
export type ReportExportId = Brand<'ReportExportId'>;
/** Smart constructor: validates UUID shape, returns a branded `ReportExportId`. */
export const reportExportId = uuidBrand('ReportExportId');

/** Per-row address of a member attribution capture (`member_attribution.attribution_id`). */
export type MemberAttributionId = Brand<'MemberAttributionId'>;
/** Smart constructor: validates UUID shape, returns a branded `MemberAttributionId`. */
export const memberAttributionId = uuidBrand('MemberAttributionId');

// ── Life Events history ids (Story 3.9, Task 2/3) ─────────────────────────────
// Two NEW branded ids per the §Naming "branding mandatory on a new ID's first PR"
// discipline (L3700-3708): `AddressId` (per-row address of a member's Tier-1-encrypted
// address history) + `PostingId` (per-row address of a member's posting/transfer history).
// Both tables are APPEND-ONLY (mirror member_medical_disclosures) — every Life Events update
// mints a NEW row so the prior value is preserved (AC1 "prior value preserved"). Both ids are
// UUID row addresses, so both reuse the shared `uuidBrand` validator.

/** Per-row address of a member address-history row (`member_addresses.address_id`). */
export type AddressId = Brand<'AddressId'>;
/** Smart constructor: validates UUID shape, returns a branded `AddressId`. */
export const addressId = uuidBrand('AddressId');

/** Per-row address of a member posting-history row (`member_postings.posting_id`). */
export type PostingId = Brand<'PostingId'>;
/** Smart constructor: validates UUID shape, returns a branded `PostingId`. */
export const postingId = uuidBrand('PostingId');

/** Per-row address of a member designation-history row (`member_designations.designation_id`; Story 3.20, 0248). */
export type MemberDesignationId = Brand<'MemberDesignationId'>;
/** Smart constructor: validates UUID shape, returns a branded `MemberDesignationId`. */
export const memberDesignationId = uuidBrand('MemberDesignationId');

/** Per-row address of a member's invite link (`member_invite_links.invite_link_id`; Story 13.7, 0252) — ⛔ the code in the link. */
export type MemberInviteLinkId = Brand<'MemberInviteLinkId'>;
/** Smart constructor: validates UUID shape, returns a branded `MemberInviteLinkId`. */
export const memberInviteLinkId = uuidBrand('MemberInviteLinkId');

// ── Device-token id (Story 5.2, Task 3) ───────────────────────────────────────
// NEW branded id per the §Naming "branding mandatory on a new ID's first PR" discipline
// (L3700-3708): `DeviceTokenId` is the per-row address of a member/admin push device-token
// registration (`member_device_tokens.token_id`) — the FCM/APNs token itself is Tier-1 PII
// (encrypted), so the row is keyed by this opaque UUID, never by the token. A UUID row address,
// so it reuses the shared `uuidBrand` validator.

/** Per-row address of a push device-token registration (`member_device_tokens.token_id`). */
export type DeviceTokenId = Brand<'DeviceTokenId'>;
/** Smart constructor: validates UUID shape, returns a branded `DeviceTokenId`. */
export const deviceTokenId = uuidBrand('DeviceTokenId');

// ── WhatsApp per-category template id (Story 5.3, Task 1) ──────────────────────
// NEW branded id per the §Naming "branding mandatory on a new ID's first PR" discipline
// (L3700-3708): `WaTemplateId` is the per-row address of a per-(pariwar, alert_category) WA
// UTILITY template mapping (`pariwar_wa_templates.template_id`). The row's natural key is
// (pariwar_id, alert_category) — enforced by a UNIQUE — but the row is addressed by this opaque
// UUID (mirrors member_device_tokens keying by token_id). A UUID row address → shared validator.

/** Per-row address of a per-category WA template mapping (`pariwar_wa_templates.template_id`). */
export type WaTemplateId = Brand<'WaTemplateId'>;
/** Smart constructor: validates UUID shape, returns a branded `WaTemplateId`. */
export const waTemplateId = uuidBrand('WaTemplateId');

// ── Member WA opt-in + inbound-webhook-event ids (Story 5.4, Task 3/4) ─────────
// Two NEW branded ids per the §Naming "branding mandatory on a new ID's first PR" discipline
// (L3700-3708): `MemberWaOptInId` is the per-row address of a member WhatsApp opt-in state-machine row
// (`member_wa_opt_in.opt_in_id`); `WaInboundWebhookEventId` is the per-row address of a persisted Meta
// inbound-webhook event on the §3.11 webhook queue (`wa_inbound_webhook_events.event_id`). Both are UUID
// row addresses, so both reuse the shared `uuidBrand` validator.
//
// NOTE: `member_wa_opt_in.member_id` is deliberately NOT FK-branded to a single owner — like consent's
// `subject_id` it is a polymorphic member reference (the members cross-reference lives in Epic 3); it
// carries the `MemberId` brand as a `$type` hint only (no FK to the RLS-forced `members`).

/** Per-row address of a member WA opt-in state-machine row (`member_wa_opt_in.opt_in_id`). */
export type MemberWaOptInId = Brand<'MemberWaOptInId'>;
/** Smart constructor: validates UUID shape, returns a branded `MemberWaOptInId`. */
export const memberWaOptInId = uuidBrand('MemberWaOptInId');

/** Per-row address of a persisted Meta inbound-webhook event (`wa_inbound_webhook_events.event_id`). */
export type WaInboundWebhookEventId = Brand<'WaInboundWebhookEventId'>;
/** Smart constructor: validates UUID shape, returns a branded `WaInboundWebhookEventId`. */
export const waInboundWebhookEventId = uuidBrand('WaInboundWebhookEventId');

// ── Member Telegram opt-in + inbound-webhook-event ids (Story 5.5, Task 2) ─────
// Two NEW branded ids per the §Naming "branding mandatory on a new ID's first PR" discipline
// (L3700-3708), mirroring the WA opt-in ids: `MemberTelegramOptInId` is the per-row address of a member
// Telegram opt-in state-machine row (`member_telegram_opt_in.opt_in_id`); `TelegramInboundWebhookEventId` is
// the per-row address of a persisted Telegram inbound-update event on the §3.11 webhook queue
// (`telegram_inbound_webhook_events.event_id`). Both are UUID row addresses, so both reuse the shared
// `uuidBrand` validator. As with WA, `member_telegram_opt_in.member_id` is NOT FK-branded (polymorphic
// member reference — the MemberId brand is a `$type` hint only, no FK to the RLS-forced `members`).

/** Per-row address of a member Telegram opt-in state-machine row (`member_telegram_opt_in.opt_in_id`). */
export type MemberTelegramOptInId = Brand<'MemberTelegramOptInId'>;
/** Smart constructor: validates UUID shape, returns a branded `MemberTelegramOptInId`. */
export const memberTelegramOptInId = uuidBrand('MemberTelegramOptInId');

/** Per-row address of a persisted Telegram inbound-webhook event (`telegram_inbound_webhook_events.event_id`). */
export type TelegramInboundWebhookEventId = Brand<'TelegramInboundWebhookEventId'>;
/** Smart constructor: validates UUID shape, returns a branded `TelegramInboundWebhookEventId`. */
export const telegramInboundWebhookEventId = uuidBrand('TelegramInboundWebhookEventId');

// ── Intake-attempt id (Story 6.4, Task 2) ─────────────────────────────────────
// NEW branded id per the §Naming "branding mandatory on a new ID's first PR" discipline
// (L3700-3708): `IntakeAttemptId` is the per-row address of an ICP intake attempt
// (`intake_attempts.intake_attempt_id`). This is the TEMPORARY / channel-originating id
// that AC7 forbids downstream flows from ever using as a lookup key — the canonical
// `ClaimId` is the ONLY id that persists past convergence. A UUID row address, so it
// reuses the shared `uuidBrand` validator. The `superseded_by_claim_case_id` column on
// the same table is `$type<ClaimId>()` (reuse the existing ClaimId brand — same canonical id).

/** Per-row address of an ICP intake attempt (`intake_attempts.intake_attempt_id`). */
export type IntakeAttemptId = Brand<'IntakeAttemptId'>;
/** Smart constructor: validates UUID shape, returns a branded `IntakeAttemptId`. */
export const intakeAttemptId = uuidBrand('IntakeAttemptId');

// ── Claim-document id (Story 6.5, Task 2) ─────────────────────────────────────
// NEW branded id per the §Naming "branding mandatory on a new ID's first PR" discipline.
// `ClaimDocumentId` is the per-row address of an uploaded claim document
// (`claim_documents.claim_document_id`) AND the caller-facing upload handle (the GCS object
// key is never exposed to the client — the id is). A UUID row address; reuses `uuidBrand`.

/** Per-row address of a claim document (`claim_documents.claim_document_id`). */
export type ClaimDocumentId = Brand<'ClaimDocumentId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimDocumentId`. */
export const claimDocumentId = uuidBrand('ClaimDocumentId');

// ── Peer-mesh selection + ping-intent ids (Story 6.6, Task 1/3) ───────────────
// Two NEW branded ids per the §Naming "branding mandatory on a new ID's first PR"
// discipline (L3700-3708). `PeerMeshSelectionId` is the per-row address of a
// deterministic peer-mesh selection (`claim_peer_mesh_selections.selection_id`) — the
// audit-replay anchor that the ping intents + the window-expiry fallback key off.
// `PeerMeshPingId` is the per-row address of a delivery-neutral ping intent
// (`claim_peer_mesh_pings.ping_id`), ONE per selected member (Decision D1 — recorded,
// not dispatched). Both are UUID row addresses, so both reuse the shared `uuidBrand`
// validator. `claim_case_id` / `member_id` columns on those tables reuse the existing
// `ClaimId` / `MemberId` brands (same canonical ids — never re-declared).

/** Per-row address of a peer-mesh selection (`claim_peer_mesh_selections.selection_id`). */
export type PeerMeshSelectionId = Brand<'PeerMeshSelectionId'>;
/** Smart constructor: validates UUID shape, returns a branded `PeerMeshSelectionId`. */
export const peerMeshSelectionId = uuidBrand('PeerMeshSelectionId');

/** Per-row address of a peer-mesh ping intent (`claim_peer_mesh_pings.ping_id`). */
export type PeerMeshPingId = Brand<'PeerMeshPingId'>;
/** Smart constructor: validates UUID shape, returns a branded `PeerMeshPingId`. */
export const peerMeshPingId = uuidBrand('PeerMeshPingId');

// Story 6.27a (PM7 (a)) — the neighbours' reply (ONE per ping) and its append-only answer rows; an `answer_id` is 6.27b's
// warning SUBJECT (a changed answer is a NEW row ⇒ a NEW key).
/** Per-row address of a neighbour's reply (`claim_peer_mesh_replies.reply_id`). */
export type PeerMeshReplyId = Brand<'PeerMeshReplyId'>;
export const peerMeshReplyId = uuidBrand('PeerMeshReplyId');
/** Per-row address of one saved answer (`claim_peer_mesh_reply_answers.answer_id`). */
export type PeerMeshAnswerId = Brand<'PeerMeshAnswerId'>;
export const peerMeshAnswerId = uuidBrand('PeerMeshAnswerId');

// ── Ground-inspection assignment + photo ids (Story 6.7, Task 3) ──────────────
// Two NEW branded ids per the §Naming "branding mandatory on a new ID's first PR"
// discipline (L3700-3708). `GroundInspectionId` is the per-row address of a ground-inspection
// ASSIGNMENT (`claim_ground_inspections.ground_inspection_id`) — the addressable unit (a claim
// may hold MANY, D5); every mutating verb (reschedule/findings/complete/refusal/photo) addresses
// it by this id under a row lock, never a read-side "latest row". `GroundInspectionPhotoId` is the
// per-row address of one uploaded inspection photo (`claim_ground_inspection_photos.photo_id`),
// MANY per assignment. Both are UUID row addresses, so both reuse the shared `uuidBrand` validator.
// `claim_case_id` / `pariwar_id` on those tables reuse the existing `ClaimId` / `PariwarId` brands.

/** Per-row address of a ground-inspection assignment (`claim_ground_inspections.ground_inspection_id`). */
export type GroundInspectionId = Brand<'GroundInspectionId'>;
/** Smart constructor: validates UUID shape, returns a branded `GroundInspectionId`. */
export const groundInspectionId = uuidBrand('GroundInspectionId');

/** Per-row address of a ground-inspection photo (`claim_ground_inspection_photos.photo_id`). */
export type GroundInspectionPhotoId = Brand<'GroundInspectionPhotoId'>;
/** Smart constructor: validates UUID shape, returns a branded `GroundInspectionPhotoId`. */
export const groundInspectionPhotoId = uuidBrand('GroundInspectionPhotoId');

/** Story 6.32 — per-row address of one of the family's answers at the inspection (`claim_ground_inspection_answers.answer_id`). */
export type GroundInspectionAnswerId = Brand<'GroundInspectionAnswerId'>;
/** Smart constructor: validates UUID shape, returns a branded `GroundInspectionAnswerId`. */
export const groundInspectionAnswerId = uuidBrand('GroundInspectionAnswerId');

// ── Verifier-decision id (Story 6.11, Task 1) ─────────────────────────────────
// The per-row address of one verifier adjudication decision
// (`claim_verifier_decisions.decision_id`) — the DECISION-METADATA authority row (AC0). A claim
// may hold MANY decision rows over its life (revisions supersede prior rows, D-E); each row is
// addressed by this id (a revision names its predecessor via `supersedes_decision_id`). A UUID row
// address, so it reuses the shared `uuidBrand` validator; `claim_case_id` / `pariwar_id` reuse the
// existing `ClaimId` / `PariwarId` brands.

/** Per-row address of a verifier decision (`claim_verifier_decisions.decision_id`). */
export type VerifierDecisionId = Brand<'VerifierDecisionId'>;
/** Smart constructor: validates UUID shape, returns a branded `VerifierDecisionId`. */
export const verifierDecisionId = uuidBrand('VerifierDecisionId');

// ── Shepherd-assignment id (Story 6.12, Task 1) ───────────────────────────────
// The per-row address of one shepherd assignment (`claim_shepherd_assignments.assignment_id`) — the
// ASSIGNMENT-METADATA authority row (AC0). A claim may hold MANY assignment rows over its life
// (reassignments supersede prior rows, D-E); each row is addressed by this id (a reassignment names its
// predecessor via `supersedes_assignment_id`, the AC5 back-reference that also rides the event timeline).
// A UUID row address, so it reuses the shared `uuidBrand` validator; `claim_case_id` / `pariwar_id` reuse
// the existing `ClaimId` / `PariwarId` brands.

/** Per-row address of a shepherd assignment (`claim_shepherd_assignments.assignment_id`). */
export type ShepherdAssignmentId = Brand<'ShepherdAssignmentId'>;
/** Smart constructor: validates UUID shape, returns a branded `ShepherdAssignmentId`. */
export const shepherdAssignmentId = uuidBrand('ShepherdAssignmentId');

// ── State-Trustee decision id + cycle-freeze commit id (Story 6.13, Task 2) ────
// `TrusteeDecisionId` is the per-row address of one State-Trustee cycle-freeze decision
// (`claim_state_trustee_decisions.decision_id`) — the DECISION-METADATA authority row (AC0). A claim
// accrues MANY rows across the flow (a frozen vote, then a commit; an escalation resolution; a routing
// exclusion) — one live row per phase (D-F). `CycleFreezeCommitId` is the durable commit record's id
// (`cycle_freeze_commits.commit_id`) — CLIENT-GENERATED (the AC5 idempotency key that lets a client
// safely retry a commit) and the Epic-7 pool-spawn handoff anchor. Both are UUID row addresses, so they
// reuse the shared `uuidBrand` validator; `claim_case_id` / `pariwar_id` reuse `ClaimId` / `PariwarId`.

/** Per-row address of a State-Trustee decision (`claim_state_trustee_decisions.decision_id`). */
export type TrusteeDecisionId = Brand<'TrusteeDecisionId'>;
/** Smart constructor: validates UUID shape, returns a branded `TrusteeDecisionId`. */
export const trusteeDecisionId = uuidBrand('TrusteeDecisionId');

/** The durable cycle-freeze commit record's id (`cycle_freeze_commits.commit_id`); client-generated (AC5). */
export type CycleFreezeCommitId = Brand<'CycleFreezeCommitId'>;
/** Smart constructor: validates UUID shape, returns a branded `CycleFreezeCommitId`. */
export const cycleFreezeCommitId = uuidBrand('CycleFreezeCommitId');

// ── R9 special-case voting ids (Story 6.14, Task 2) ────────────────────────────
// `R9VotingSessionId` is the per-row address of one R9 voting panel session
// (`claim_r9_voting_sessions.session_id`) — the panel + clause-snapshot + outcome anchor (D-D). At most
// one non-superseded session per claim (open OR finalized). `R9VoteId` is the per-row address of one
// individual R9 vote (`claim_r9_votes.vote_id`) — one live vote per panelist per session, revisable (each
// revision supersedes the prior via `supersedes_vote_id`) until finalize. Both are UUID row addresses, so
// they reuse the shared `uuidBrand` validator; `claim_case_id` / `pariwar_id` reuse `ClaimId` / `PariwarId`.

/** Per-row address of an R9 voting session (`claim_r9_voting_sessions.session_id`). */
export type R9VotingSessionId = Brand<'R9VotingSessionId'>;
/** Smart constructor: validates UUID shape, returns a branded `R9VotingSessionId`. */
export const r9VotingSessionId = uuidBrand('R9VotingSessionId');

/** Per-row address of an individual R9 vote (`claim_r9_votes.vote_id`). */
export type R9VoteId = Brand<'R9VoteId'>;
/** Smart constructor: validates UUID shape, returns a branded `R9VoteId`. */
export const r9VoteId = uuidBrand('R9VoteId');

// ── Verifier concealment-linkage assessment id (Story 6.15, Task 1) ────────────
// `ConcealmentAssessmentId` is the per-row address of one verifier concealment-linkage assessment
// (`claim_concealment_assessments.assessment_id`) — the human-supplied `claim.concealed_ima_condition_linked`
// fact (D-D). At most one live (non-superseded) assessment per claim; revisable (each revision supersedes
// the prior via `supersedes_assessment_id`). A UUID row address, so it reuses the shared `uuidBrand`
// validator; `claim_case_id` / `pariwar_id` reuse `ClaimId` / `PariwarId`.

/** Per-row address of a verifier concealment-linkage assessment (`claim_concealment_assessments.assessment_id`). */
export type ConcealmentAssessmentId = Brand<'ConcealmentAssessmentId'>;
/** Smart constructor: validates UUID shape, returns a branded `ConcealmentAssessmentId`. */
export const concealmentAssessmentId = uuidBrand('ConcealmentAssessmentId');

// ── Internal 3-stage appeal ids (Story 6.16, Task 1) ───────────────────────────
// Four NEW branded ids per the §Naming "branding mandatory on a new ID's first PR" discipline (L3700-3708):
// `AppealId` is the per-row address of one claim's SINGLE appeal journey anchor (`claim_appeals.appeal_id`)
// — exactly one per claim, ever (D-F unconditional unique on claim_case_id). `AppealDecisionId` is the
// per-row address of one per-stage single/panel decision-metadata row (`claim_appeal_decisions
// .appeal_decision_id`) — mirrors VerifierDecisionId. `AppealPanelSessionId` / `AppealPanelVoteId` are the
// Stage-2 panel session + per-vote addresses (`claim_appeal_panel_sessions.session_id` /
// `claim_appeal_panel_votes.vote_id`) — mirror R9VotingSessionId / R9VoteId. All UUID row addresses, so all
// reuse the shared `uuidBrand` validator; `claim_case_id` / `pariwar_id` reuse `ClaimId` / `PariwarId`.

/** Per-row address of a claim's single appeal-journey anchor (`claim_appeals.appeal_id`). */
export type AppealId = Brand<'AppealId'>;
/** Smart constructor: validates UUID shape, returns a branded `AppealId`. */
export const appealId = uuidBrand('AppealId');

/** Per-row address of one per-stage appeal decision (`claim_appeal_decisions.appeal_decision_id`). */
export type AppealDecisionId = Brand<'AppealDecisionId'>;
/** Smart constructor: validates UUID shape, returns a branded `AppealDecisionId`. */
export const appealDecisionId = uuidBrand('AppealDecisionId');

/** Per-row address of a Stage-2 appeal panel session (`claim_appeal_panel_sessions.session_id`). */
export type AppealPanelSessionId = Brand<'AppealPanelSessionId'>;
/** Smart constructor: validates UUID shape, returns a branded `AppealPanelSessionId`. */
export const appealPanelSessionId = uuidBrand('AppealPanelSessionId');

/** Per-row address of an individual Stage-2 appeal panel vote (`claim_appeal_panel_votes.vote_id`). */
export type AppealPanelVoteId = Brand<'AppealPanelVoteId'>;
/** Smart constructor: validates UUID shape, returns a branded `AppealPanelVoteId`. */
export const appealPanelVoteId = uuidBrand('AppealPanelVoteId');

// ── Story 7.2 — pool naming ────────────────────────────────────────────────────────────────────────────
// `PoolNameId` is the per-row address of one curated pool name in a Pariwar's `pool_names` registry
// (`pool_names.pool_name_id`) — mirrors WaTemplateId (the other per-Pariwar curated-list row address). The
// registry's NATURAL key is `(pariwar_id, position_in_ordered_list)` (enforced by a UNIQUE), but the row is
// addressed by this opaque id. `pariwar_id` reuses `PariwarId`. Branding is mandatory on a new ID's first
// PR (§Naming L3706); this is that PR for `PoolNameId`. The `pool_canonical_counters` table needs no brand —
// its PK is `(pariwar_id, period)`, a composite of an existing brand + a plain `YYYY-MM` text period.

/** Per-row address of one curated name in a Pariwar's pool-name registry (`pool_names.pool_name_id`). */
export type PoolNameId = Brand<'PoolNameId'>;
/** Smart constructor: validates UUID shape, returns a branded `PoolNameId`. */
export const poolNameId = uuidBrand('PoolNameId');

// ── Story 9.2 — bank-statement normalized-row id ──────────────────────────────
// NEW branded id per the §Naming "branding mandatory on a new ID's first PR" discipline
// (L3700-3708): `BankStatementEntryId` is the per-row address of a normalized bank-statement
// entry (`BankStatementEntry.entry_id`) — the [P0] canonical row shape every bank parser emits
// and the Story 9.4 UTR matcher replays. It IS a UUID (so it reuses the shared `uuidBrand`
// validator), but UNLIKE most row ids it is NOT DB-defaulted or random: the parser is
// replay-critical (golden-file identity + auditable re-parse), so the id is DERIVED
// DETERMINISTICALLY as a UUIDv5 over the entry's identifying content — see
// `deriveBankStatementEntryId` in ../bank-statement/schema.ts (mirrors the pool-spawn
// deterministic-pool_id pattern). The brand is minted here; the derivation lives with the schema.

/** Per-row address of a normalized bank-statement entry (`BankStatementEntry.entry_id`). */
export type BankStatementEntryId = Brand<'BankStatementEntryId'>;
/** Smart constructor: validates UUID shape, returns a branded `BankStatementEntryId`. */
export const bankStatementEntryId = uuidBrand('BankStatementEntryId');

// ── Story 10.1 — Helpdesk primitive ids (§Naming "branding mandatory on a new ID's first PR") ──
// `HelpdeskTicketId` is the ticket's canonical id AND its events_log stream_id (the FIFTH
// event-derived-state primitive, twin of alert/claim/pool/member). UNLIKE `alert_id`, a ticket
// has NO natural key to derive from (there is no `deriveTicketId`) — it is a plain DB-defaulted
// `gen_random_uuid()`. `HelpdeskRoutingPolicyVersionId` is the per-row address of a routing-policy
// version row (the versioned registry's `clause_version_id` twin).

/** The helpdesk ticket's canonical id == its events_log stream_id. Plain random UUID (no derive). */
export type HelpdeskTicketId = Brand<'HelpdeskTicketId'>;
/** Smart constructor: validates UUID shape, returns a branded `HelpdeskTicketId`. */
export const helpdeskTicketId = uuidBrand('HelpdeskTicketId');

/** Per-row address of a routing-policy version (`helpdesk_routing_policy_versions.id`). */
export type HelpdeskRoutingPolicyVersionId = Brand<'HelpdeskRoutingPolicyVersionId'>;
/** Smart constructor: validates UUID shape, returns a branded `HelpdeskRoutingPolicyVersionId`. */
export const helpdeskRoutingPolicyVersionId = uuidBrand('HelpdeskRoutingPolicyVersionId');

// ── Story 10.8 — Feature-flag version id (§Naming "branding mandatory on a new ID's first PR") ──
// `FeatureFlagVersionId` is the per-row address of a `feature_flag_versions` row — the versioned
// registry's `clause_version_id` / `HelpdeskRoutingPolicyVersionId` twin. UNLIKE the five
// event-derived-state primitives it is NOT any event stream's stream_id (Story 10.8 Decision 3:
// flags are versioned-immutable-rows, not event-derived-state), and there is no `deriveFlagId` —
// it is a plain DB-defaulted `gen_random_uuid()`. Note the REPLAY PIN is not this id but the
// `(pariwar_id, flag_key, version)` triple, since version 1 is owned by a code constant.

/** Per-row address of a feature-flag version (`feature_flag_versions.id`). */
export type FeatureFlagVersionId = Brand<'FeatureFlagVersionId'>;
/** Smart constructor: validates UUID shape, returns a branded `FeatureFlagVersionId`. */
export const featureFlagVersionId = uuidBrand('FeatureFlagVersionId');

// ── Story 10.5 — News/Blog post id (§Naming "branding mandatory on a new ID's first PR") ──
// `NewsPostId` is the per-row address of a `news_posts` row (`news_posts.post_id`). UNLIKE the
// event-derived-state primitives (member/claim/pool/alert/helpdesk_ticket), a News/Blog post is
// mutable content with a plain `status` column — NOT event-sourced (Story 10.5 Decision 1), so
// `post_id` is a plain DB-defaulted `gen_random_uuid()` and is NOT any event stream's stream_id.

/** Per-row address of a News/Blog post (`news_posts.post_id`). Plain random UUID (not a stream id). */
export type NewsPostId = Brand<'NewsPostId'>;
/** Smart constructor: validates UUID shape, returns a branded `NewsPostId`. */
export const newsPostId = uuidBrand('NewsPostId');

// ── Story 10.9 — Banner id (§Naming "branding mandatory on a new ID's first PR") ──
// `BannerId` is the per-row address of a `banners` row (`banners.banner_id`). Like `NewsPostId` and
// UNLIKE the five event-derived-state primitives (member/claim/pool/alert/helpdesk_ticket), a banner
// is MUTABLE authored content with a plain `status` column — NOT event-sourced (Story 10.9 Decision
// 1), so `banner_id` is a plain DB-defaulted `gen_random_uuid()`, has no natural key, and is NOT any
// event stream's stream_id. It IS load-bearing as the FINAL tiebreak of the Decision 3 collision
// comparator (severity → valid_from DESC → banner_id ASC), which is what makes that order TOTAL.

/** Per-row address of a banner (`banners.banner_id`). Plain random UUID (not a stream id). */
export type BannerId = Brand<'BannerId'>;
/** Smart constructor: validates UUID shape, returns a branded `BannerId`. */
export const bannerId = uuidBrand('BannerId');

// ── Story 10.15 — Survey id (§Naming "branding mandatory on a new ID's first PR") ──
// `SurveyId` is the per-row address of a `surveys` row (`surveys.survey_id`). Like `NewsPostId` and
// `BannerId` and UNLIKE the five event-derived-state primitives (member/claim/pool/alert/
// helpdesk_ticket), a survey is MUTABLE authored content with a plain `status` column — NOT
// event-sourced (Story 10.15 LBD-2), so `survey_id` is a plain DB-defaulted `gen_random_uuid()`, has
// no natural key, and is NOT any event stream's stream_id.
//
// ⚠ There is deliberately NO `SurveyResponseId`. A response's identity IS the composite PK
// `(pariwar_id, survey_id, member_id)` (LBD-6, "one response per member, structurally"), and a
// surrogate key would be worse than redundant: it would hand the PII-shielded free-text projection
// (LBD-3) a stable per-respondent ordinal that could be joined back to a member. The absence is the
// invariant, not an omission — see `surveys/read.ts` `listFreeTextAnswers`.

/** Per-row address of a survey (`surveys.survey_id`). Plain random UUID (not a stream id). */
export type SurveyId = Brand<'SurveyId'>;
/** Smart constructor: validates UUID shape, returns a branded `SurveyId`. */
export const surveyId = uuidBrand('SurveyId');

// ── Story 10.10 — Moderation-action id (§Naming "branding mandatory on a new ID's first PR") ──
// `ModerationActionId` is the per-row address of a `member_moderation_actions` row. It addresses an
// APPEND-ONLY DECISION RECORD, not a state object: the member's moderation STATUS is derived by
// folding the `member.moderation.*` events on the member's own stream (Decision 1), and this table
// holds only what a plaintext-JSONB event payload may not carry (the Tier-1 rationale ciphertext,
// the actor display snapshot, the rejoin-lock instant). So — like `NewsPostId`/`BannerId` and unlike
// the five event-derived-state primitives — it is a plain DB-defaulted `gen_random_uuid()` and is
// NOT any event stream's stream_id (that is the `member_id`).

/** Per-row address of a moderation decision record (`member_moderation_actions.moderation_action_id`). */
export type ModerationActionId = Brand<'ModerationActionId'>;
/** Smart constructor: validates UUID shape, returns a branded `ModerationActionId`. */
export const moderationActionId = uuidBrand('ModerationActionId');

// ── Story 10.20 — Moderation-ground id (§Naming "branding mandatory on a new ID's first PR") ──
// `ModerationGroundId` is the per-row address of a `member_moderation_grounds` row — the
// `ModerationActionId` twin, and it inherits that id's posture for exactly the same reasons: it
// addresses an APPEND-ONLY record attached to a decision, not a state object, and it is NOT any
// event stream's stream_id (the `member.moderation.ground-appended` event rides the MEMBER's stream,
// keyed by `member_id`). It is a plain DB-defaulted `gen_random_uuid()`.
// ⚠ It is also the target of `supersedes_ground_id`, a nullable SELF-reference: superseding a
// SUPPORTING ground appends a new row pointing at the one it replaces. The primary ground can never
// be superseded — the partial unique index plus the SELECT/INSERT-only grant make it structurally
// immutable — so a `supersedes_ground_id` never addresses a primary row.

/** Per-row address of a moderation ground (`member_moderation_grounds.ground_id`). */
export type ModerationGroundId = Brand<'ModerationGroundId'>;
/** Smart constructor: validates UUID shape, returns a branded `ModerationGroundId`. */
export const moderationGroundId = uuidBrand('ModerationGroundId');

// ── Story 10.22 — Moderation-appeal id (§Naming "branding mandatory on a new ID's first PR") ──
// `MemberModerationAppealId` is the per-row address of a `member_moderation_appeals` row — the record
// of an appeal under Niyamavali §8.8 (ratified by Decision `2026-08-15-121`). It is the
// `ModerationActionId` / `ModerationGroundId` twin and inherits their posture for the same reasons: it
// addresses a RECORD, not a state object, and it is NOT any event stream's stream_id — the two
// `member.moderation.appeal-*` events ride the MEMBER's stream, keyed by `member_id`. Plain
// DB-defaulted `gen_random_uuid()`; there is no derive function.
//
// ⛔ NOT Epic 6's `AppealId`, whose doc-comment binds it to `claim_appeals.appeal_id`. The moderation
// appeal is a DISTINCT journey: Part 9 is claim-scoped, Part 8 does not reference it, and §8.8 states
// expressly that it does not incorporate Part 9. Reusing `AppealId` would let a claim appeal id and a
// moderation appeal id be passed to each other's functions with no type error — which is precisely
// the confusion the two-journey separation exists to prevent.

/** Per-row address of a moderation appeal (`member_moderation_appeals.appeal_id`). */
export type MemberModerationAppealId = Brand<'MemberModerationAppealId'>;
/** Smart constructor: validates UUID shape, returns a branded `MemberModerationAppealId`. */
export const memberModerationAppealId = uuidBrand('MemberModerationAppealId');

// ── Story 10.12 — Per-Pariwar custom-field definition id (§Naming "branding mandatory on a new ID's
// first PR") ──
// `PariwarCustomFieldDefinitionId` is the per-row address of a `pariwar_custom_field_definitions`
// row — the `ClauseVersionId` / `HelpdeskRoutingPolicyVersionId` / `FeatureFlagVersionId` twin. Like
// those and unlike the five event-derived-state primitives it is NOT any event stream's stream_id
// (the registry row IS the record; there is no event and no projector), and there is no derive
// function — it is a plain DB-defaulted `gen_random_uuid()`.
//
// ⚠ THE REPLAY PIN IS NOT THIS ID. It is the `(pariwar_id, host_entity, field_key, version)` tuple:
// `field_key` is the stable identity across versions (the 10.8 `flag_key` precedent), so a consumer
// records the tuple, never this uuid. The uuid addresses one ROW; the tuple addresses one MEANING.

/** Per-row address of a per-Pariwar custom-field definition version. */
export type PariwarCustomFieldDefinitionId = Brand<'PariwarCustomFieldDefinitionId'>;
/** Smart constructor: validates UUID shape, returns a branded `PariwarCustomFieldDefinitionId`. */
export const pariwarCustomFieldDefinitionId = uuidBrand('PariwarCustomFieldDefinitionId');

// ── Story 10.23 — Restoration-imposition id (§Naming "branding mandatory on a new ID's first PR") ──
// `RestorationImpositionId` is the per-row address of a `member_restoration_impositions` row — the
// `ModerationActionId` twin, and it inherits that id's posture for the same reason. It addresses an
// APPEND-ONLY RECORD, not a state object: the member's restoration standing is DERIVED by folding
// the `member.restoration_discipline.*` events on the member's own stream (AC1), and this table is
// the indexed read surface for a history the event log already authorises. So — like
// `ModerationActionId`/`NewsPostId`/`BannerId` and UNLIKE the five event-derived-state primitives
// (member/claim/pool/alert/helpdesk_ticket) — it is a plain DB-defaulted `gen_random_uuid()`, has no
// derive function, and is NOT any event stream's stream_id (that is the `member_id`).
//
// ⚠ THE IDEMPOTENCY KEY IS NOT THIS ID. AC2's two legs key on `(member_id, clause_id)` while live
// and on `(member_id, episode_key)` past expiry — this uuid addresses one ROW, those tuples address
// one IMPOSITION and one EPISODE respectively. A consumer records the tuple, never this uuid.

/** Per-row address of a restoration-discipline imposition record. */
export type RestorationImpositionId = Brand<'RestorationImpositionId'>;
/** Smart constructor: validates UUID shape, returns a branded `RestorationImpositionId`. */
export const restorationImpositionId = uuidBrand('RestorationImpositionId');

// ── Story 1.18 — Geo-tree version id (§Naming "branding mandatory on a new ID's first PR") ──
// `GeoTreeVersionId` is the per-row address of a `geo_tree_versions` row — the
// `HelpdeskRoutingPolicyVersionId` / `ClauseVersionId` / `FeatureFlagVersionId` twin. Like them, and
// UNLIKE the five event-derived-state primitives (member/claim/pool/alert/helpdesk_ticket), it is
// NOT any event stream's stream_id and has no derive function: a plain DB-defaulted
// `gen_random_uuid()` addressing one versioned-immutable ROW.
//
// ⚠ THE REPLAY PIN IS `(pariwar_id, version)`, NOT THIS ID — the versioned-registry convention.
// ⛔ AND THE RESOLVER PIN IS NEITHER. `scopeContains` receives no version at all: authorization is
// evaluated against whatever tree is IN FORCE at request time, exactly as it is evaluated against
// whatever grants are in force. A grant revoked a moment ago stops authorizing; an edge removed a
// moment ago stops resolving. Do NOT pin a tree version into an authorization decision expecting
// as-of-then semantics — that is a different (and un-asked-for) model. ⚠ Unlike
// `HelpdeskRoutingPolicyVersionId`, version 1 is NOT owned by a code constant: there is NO code
// default geography (ADR-0038 / Decision 2026-08-12-102), so a Pariwar's own versions start at 1
// and the ABSENCE of a row means "no tree", never "the default tree".

/** Per-row address of a published geo-tree version (`geo_tree_versions.id`). */
export type GeoTreeVersionId = Brand<'GeoTreeVersionId'>;
/** Smart constructor: validates UUID shape, returns a branded `GeoTreeVersionId`. */
export const geoTreeVersionId = uuidBrand('GeoTreeVersionId');

// ── Nominee declaration history ids (Story 6.20, Task 1; D1, D4, D7) ──────────────
// Four NEW branded ids (the §Naming "branding mandatory on a new ID's first PR" discipline). Each
// addresses one ROW — none is an event stream id, so none has a derive function:
//   · `NomineeVersionId`        — one append-only version of ONE rank of a member's nominee
//     declaration (`member_nominee_versions.version_id`). `member_nominees` stays the CURRENT
//     projection; this is the history the as-at-death rule reads (D1, D16).
//   · `NomineeDeterminationId`  — the District Admin's record of which versions STAND for one claim
//     (`nominee_determinations.determination_id`). At most one live per claim (D4, D17).
//   · `NomineeCorrectionId`     — one genuine-mistake correction, DA → PA (`nominee_corrections`, D7).
//   · `ClaimNomineeFindingId`   — a Story `6-22` investigation FINDING this story consumes as input
//     (`claim_nominee_findings.finding_id`): the innocence finding that releases the lock (AC2) and the
//     disqualification finding that re-ranks the survivor (D17(c)). Supplied by the finding's producer.

/** Per-row address of a nominee declaration version (`member_nominee_versions.version_id`). */
export type NomineeVersionId = Brand<'NomineeVersionId'>;
/** Smart constructor: validates UUID shape, returns a branded `NomineeVersionId`. */
export const nomineeVersionId = uuidBrand('NomineeVersionId');

/** Per-row address of a nominee determination (`nominee_determinations.determination_id`). */
export type NomineeDeterminationId = Brand<'NomineeDeterminationId'>;
/** Smart constructor: validates UUID shape, returns a branded `NomineeDeterminationId`. */
export const nomineeDeterminationId = uuidBrand('NomineeDeterminationId');

/** Per-row address of a nominee correction (`nominee_corrections.correction_id`). */
export type NomineeCorrectionId = Brand<'NomineeCorrectionId'>;
/** Smart constructor: validates UUID shape, returns a branded `NomineeCorrectionId`. */
export const nomineeCorrectionId = uuidBrand('NomineeCorrectionId');

/** Per-row address of a claim nominee finding (`claim_nominee_findings.finding_id`). */
export type ClaimNomineeFindingId = Brand<'ClaimNomineeFindingId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimNomineeFindingId`. */
export const claimNomineeFindingId = uuidBrand('ClaimNomineeFindingId');

// ── Death certificate ids (Story 6.21a, Task 1; D1, D2) ──────────────────────────────
// Two NEW branded ids. Each addresses one ROW; neither is an event stream id:
//   · `DeathCertificateUploadId` — one uploaded death certificate
//     (`claim_death_certificate_uploads.upload_id`). Minted by the upload handler; it names the upload's
//     OWN storage object, so a replacement ⛔ never overwrites the certificate it replaces (D2). It is the
//     console's `certificateToken`, a CURRENCY token, ⛔ not a credential: compare lower-cased with `===`
//     (D14 / T6).
//   · `DeathCertificateReviewId` — the District Admin's accept / reject verdict on ONE upload
//     (`claim_death_certificate_reviews.review_id`). At most one live per claim (D1).

/** Per-row address of an uploaded death certificate (`claim_death_certificate_uploads.upload_id`). */
export type DeathCertificateUploadId = Brand<'DeathCertificateUploadId'>;
/** Smart constructor: validates UUID shape, returns a branded `DeathCertificateUploadId`. */
export const deathCertificateUploadId = uuidBrand('DeathCertificateUploadId');

/** Per-row address of a death-certificate review (`claim_death_certificate_reviews.review_id`). */
export type DeathCertificateReviewId = Brand<'DeathCertificateReviewId'>;
/** Smart constructor: validates UUID shape, returns a branded `DeathCertificateReviewId`. */
export const deathCertificateReviewId = uuidBrand('DeathCertificateReviewId');

/**
 * Per-row address of one fraud-investigation step (`claim_fraud_investigation_steps.step_id` — Story 6.22, DL1): the
 * helpline operator's flag or the District Admin's finding. PRODUCER-SUPPLIED (⛔ default) so a retried request with the
 * same id replays instead of writing twice.
 */
export type ClaimFraudInvestigationStepId = Brand<'ClaimFraudInvestigationStepId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimFraudInvestigationStepId`. */
export const claimFraudInvestigationStepId = uuidBrand('ClaimFraudInvestigationStepId');

/**
 * Per-row address of one step of a NOMINEE's investigation (`claim_nominee_investigation_steps.step_id` — Story 6.22c, DL2): the raise,
 * the finding, an answer about another entry, the calls and the review. Supplied by the writer's caller, so a retry with the same id
 * replays. An investigation's own id IS its `raised` step's id.
 */
export type ClaimNomineeInvestigationStepId = Brand<'ClaimNomineeInvestigationStepId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimNomineeInvestigationStepId`. */
export const claimNomineeInvestigationStepId = uuidBrand('ClaimNomineeInvestigationStepId');

/** One person recorded for a payment on proof of succession (`claim_succession_claims` — Story 6.22c, DL8). Producer-supplied. */
export type ClaimSuccessionClaimId = Brand<'ClaimSuccessionClaimId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimSuccessionClaimId`. */
export const claimSuccessionClaimId = uuidBrand('ClaimSuccessionClaimId');

/** One paper such a person brought (`claim_succession_proofs` — Story 6.22c, DL8). Producer-supplied. */
export type ClaimSuccessionProofId = Brand<'ClaimSuccessionProofId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimSuccessionProofId`. */
export const claimSuccessionProofId = uuidBrand('ClaimSuccessionProofId');

/**
 * Per-row address of one fraud-register BAN (`fraud_register_bans.ban_id` — Story 6.22d, DL1): written at the referral in the
 * ban's ORIGIN Pariwar. PRODUCER-SUPPLIED (⛔ default) so a retried referral with the same id replays.
 */
export type FraudRegisterBanId = Brand<'FraudRegisterBanId'>;
/** Smart constructor: validates UUID shape, returns a branded `FraudRegisterBanId`. */
export const fraudRegisterBanId = uuidBrand('FraudRegisterBanId');

/** Per-row address of one ban step (`fraud_register_ban_steps.step_id` — Story 6.22d): referred, imposed, declined or lifted. */
export type FraudRegisterBanStepId = Brand<'FraudRegisterBanStepId'>;
/** Smart constructor: validates UUID shape, returns a branded `FraudRegisterBanStepId`. */
export const fraudRegisterBanStepId = uuidBrand('FraudRegisterBanStepId');

/**
 * Per-row address of one membership check (`claim_membership_checks.check_id` — Story 6.39, DL1): the District
 * Admin's recorded check, before any drive, that the joining fee was paid BEFORE the date of death (a fee on the day
 * counts as after — `-473` Q1 B) and — when
 * nobody has checked the identity — that the person who died is the member. At most one live per claim.
 */
export type ClaimMembershipCheckId = Brand<'ClaimMembershipCheckId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimMembershipCheckId`. */
export const claimMembershipCheckId = uuidBrand('ClaimMembershipCheckId');

/**
 * Per-row address of one trustee's decision on a lapse (`claim_lapse_exceptions.exception_id` — Story 6.39c, DL8). Producer-supplied: the
 * page mints it when the form opens, so a repeat of the same request answers with the first result.
 */
export type ClaimLapseExceptionId = Brand<'ClaimLapseExceptionId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimLapseExceptionId`. */
export const claimLapseExceptionId = uuidBrand('ClaimLapseExceptionId');

/**
 * Per-row address of one bank-date record (`claim_fee_bank_dates.record_id` — Story 6.39a, DL1): the finance officer's
 * record of the date the Trust's own bank statement shows a claim's joining fee arrived, matched to the joining payment
 * by its reference. At most one live per claim.
 */
export type ClaimFeeBankDateId = Brand<'ClaimFeeBankDateId'>;
/** Smart constructor: validates UUID shape, returns a branded `ClaimFeeBankDateId`. */
export const claimFeeBankDateId = uuidBrand('ClaimFeeBankDateId');

/**
 * Per-row address of one identity check in life (`member_identity_validations.validation_id` — Story 3.13, DL1): a
 * staff member's recorded act — confirmed or not confirmed — on a typed-in identity. At most one live per member.
 */
export type MemberIdentityValidationId = Brand<'MemberIdentityValidationId'>;
/** Smart constructor: validates UUID shape, returns a branded `MemberIdentityValidationId`. */
export const memberIdentityValidationId = uuidBrand('MemberIdentityValidationId');

/**
 * Per-row address of one attempt at sending identity photos (`member_identity_document_sets.set_id` — Story 3.16, 0223): at
 * most one OPEN and one SUBMITTED per member.
 */
export type IdentityDocumentSetId = Brand<'IdentityDocumentSetId'>;
/** Smart constructor: validates UUID shape, returns a branded `IdentityDocumentSetId`. */
export const identityDocumentSetId = uuidBrand('IdentityDocumentSetId');

/** Per-row address of one stored identity photo (`member_identity_documents.document_id` — Story 3.16, 0223). */
export type IdentityDocumentId = Brand<'IdentityDocumentId'>;
/** Smart constructor: validates UUID shape, returns a branded `IdentityDocumentId`. */
export const identityDocumentId = uuidBrand('IdentityDocumentId');

// ── Workplace ids (Story 6.36a, Task 1; `2026-10-14-330` SW2, SW3, SW9) ───────────────────────────
// Three NEW branded ids, each a ROW address (⛔ an event stream id):
//   · `WorkplaceId` — one school or office on a Pariwar's list (`workplaces.workplace_id`); a posting names it.
//   · `WorkplaceRequestId` — one *"my workplace isn't listed"* request (`workplace_requests.request_id`).
//   · `WorkplaceImportBatchId` — one import run or district rename (`workplace_import_batches.batch_id`).

/** Per-row address of a listed school or office (`workplaces.workplace_id`). */
export type WorkplaceId = Brand<'WorkplaceId'>;
/** Smart constructor: validates UUID shape, returns a branded `WorkplaceId`. */
export const workplaceId = uuidBrand('WorkplaceId');

/** Per-row address of a *"my workplace isn't listed"* request (`workplace_requests.request_id`). */
export type WorkplaceRequestId = Brand<'WorkplaceRequestId'>;
/** Smart constructor: validates UUID shape, returns a branded `WorkplaceRequestId`. */
export const workplaceRequestId = uuidBrand('WorkplaceRequestId');

/** Per-row address of a workplace import batch (`workplace_import_batches.batch_id`). */
export type WorkplaceImportBatchId = Brand<'WorkplaceImportBatchId'>;
/** Smart constructor: validates UUID shape, returns a branded `WorkplaceImportBatchId`. */
export const workplaceImportBatchId = uuidBrand('WorkplaceImportBatchId');

// ── People who know me (Story 6.36b, migration 0162) ─────────────────────────────────────────
/** Per-row address of a named-person link (`member_known_people.link_id`). */
export type KnownPersonLinkId = Brand<'KnownPersonLinkId'>;
/** Smart constructor: validates UUID shape, returns a branded `KnownPersonLinkId`. */
export const knownPersonLinkId = uuidBrand('KnownPersonLinkId');

/** Per-row address of a Pariwar Admin's people-who-know-me campaign (`known_people_campaigns.campaign_id`, Story 6.36c). */
export type KnownPeopleCampaignId = Brand<'KnownPeopleCampaignId'>;
/** Smart constructor: validates UUID shape, returns a branded `KnownPeopleCampaignId`. */
export const knownPeopleCampaignId = uuidBrand('KnownPeopleCampaignId');

// ── The nominee member link (Story 6.36e, migration 0181) ────────────────────────────────────
/** Per-row address of a nominee member link (`member_nominee_links.link_id`). */
export type NomineeLinkId = Brand<'NomineeLinkId'>;
/** Smart constructor: validates UUID shape, returns a branded `NomineeLinkId`. */
export const nomineeLinkId = uuidBrand('NomineeLinkId');

// ── Story 12.1 — Module Marketplace primitive ids (§Naming "branding mandatory on a new ID's first PR") ──
// `ModuleId` is a partner module's canonical id AND its events_log stream_id (the SIXTH event-derived-state
// primitive). Like `HelpdeskTicketId` it has no natural key, and unlike it there is ⛔ DB default: the CALLER
// mints it and passes it to `marketplace.authorModule` (QE15), so the intent audit line can name it first.
// `PartnerId` addresses the partner a module belongs to — a `marketplace_partners` row of the SAME Pariwar, enforced by
// the composite `marketplace_modules_partner_fk` (Story 12.2, `2026-11-01-433` QE3).
// `ModuleLeadId` is the caller-minted idempotency key of ONE `module.lead_submitted` (QE8). The shared
// validator lower-cases, which is what makes the two text-keyed `events_log` lead indexes (0193) case-safe.

/** A partner module's canonical id == its events_log stream_id. Caller-minted (no DB default). */
export type ModuleId = Brand<'ModuleId'>;
/** Smart constructor: validates UUID shape, returns a branded `ModuleId`. */
export const moduleId = uuidBrand('ModuleId');

/** The partner a module is offered by (`marketplace_modules.partner_id` → `marketplace_partners` via `marketplace_modules_partner_fk`). */
export type PartnerId = Brand<'PartnerId'>;
/** Smart constructor: validates UUID shape, returns a branded `PartnerId`. */
export const partnerId = uuidBrand('PartnerId');

/** The caller-minted idempotency key of one `module.lead_submitted` event (its payload `lead_id`). */
export type ModuleLeadId = Brand<'ModuleLeadId'>;
/** Smart constructor: validates UUID shape, returns a branded `ModuleLeadId`. */
export const moduleLeadId = uuidBrand('ModuleLeadId');

// ── Story 13.2 — the field-worker attribution-code registry ids (§Naming "branding mandatory on a new ID's first PR") ──
// `FieldWorkerId` names the holder of a code. Story 13.1 owns the `field_workers` table and added the composite FK
// (AT2 — the codes table carries the id; `field_workers` carries ⛔ code column) in migration 0200; it is also the
// `field_workers` primary key and the worker's `events_log` stream id. `AttributionCodeId` is the per-row address of one permanent code
// (`field_worker_attribution_codes.attribution_code_id`); `AttributionCodeFlagId` addresses one allocation-exhaustion flag
// (`attribution_code_allocation_flags.flag_id`). All three are UUIDs, so all reuse the shared `uuidBrand` validator.

/** A field worker — Story 13.1's `field_workers` row (and the holder of an attribution code — the 0200 composite FK). */
export type FieldWorkerId = Brand<'FieldWorkerId'>;
/** Smart constructor: validates UUID shape, returns a branded `FieldWorkerId`. */
export const fieldWorkerId = uuidBrand('FieldWorkerId');

// ── Story 13.1d — a field worker's move request and an officer's notice ──
// A move request is its OWN event stream (`events_log.stream_id = move_request_id`, caller-minted — AD2) and the primary key of
// `field_worker_move_requests`; a notice is one row of `field_worker_notices` (one per notice and recipient — AD9).

/** A move request between two District Admins — `field_worker_move_requests.move_request_id` and its stream id. */
export type FieldWorkerMoveRequestId = Brand<'FieldWorkerMoveRequestId'>;
/** Smart constructor: validates UUID shape, returns a branded `FieldWorkerMoveRequestId`. */
export const fieldWorkerMoveRequestId = uuidBrand('FieldWorkerMoveRequestId');

/** One officer's notice — `field_worker_notices.notice_id`. */
export type FieldWorkerNoticeId = Brand<'FieldWorkerNoticeId'>;
/** Smart constructor: validates UUID shape, returns a branded `FieldWorkerNoticeId`. */
export const fieldWorkerNoticeId = uuidBrand('FieldWorkerNoticeId');

// ── Story 13.1f — an appeal against a field worker's ending ──
// An appeal is its OWN event stream (`events_log.stream_id = appeal_id`, caller-minted — AD7) and the primary key of
// `field_worker_ending_appeals`.

/** An appeal against one ending — `field_worker_ending_appeals.appeal_id` and its stream id. */
export type FieldWorkerEndingAppealId = Brand<'FieldWorkerEndingAppealId'>;
/** Smart constructor: validates UUID shape, returns a branded `FieldWorkerEndingAppealId`. */
export const fieldWorkerEndingAppealId = uuidBrand('FieldWorkerEndingAppealId');

// ── Story 13.3c — a field worker's OWN visit plan ──
// A visit is its OWN event stream (`events_log.stream_id = visit_id`, server-minted in the plan route — C1) and the primary key of
// `field_worker_visit_plans`. Branding is mandatory on a new ID's first PR; this is that PR for `FieldWorkerVisitId`.

/** One planned visit of one field worker — `field_worker_visit_plans.visit_id` and its stream id. */
export type FieldWorkerVisitId = Brand<'FieldWorkerVisitId'>;
/** Smart constructor: validates UUID shape, returns a branded, lower-cased `FieldWorkerVisitId`. */
export const fieldWorkerVisitId = uuidBrand('FieldWorkerVisitId');

/** Per-row address of a permanent attribution code (`field_worker_attribution_codes.attribution_code_id`). */
export type AttributionCodeId = Brand<'AttributionCodeId'>;
/** Smart constructor: validates UUID shape, returns a branded `AttributionCodeId`. */
export const attributionCodeId = uuidBrand('AttributionCodeId');

/** Per-row address of an allocation-exhaustion flag (`attribution_code_allocation_flags.flag_id`). */
export type AttributionCodeFlagId = Brand<'AttributionCodeFlagId'>;
/** Smart constructor: validates UUID shape, returns a branded `AttributionCodeFlagId`. */
export const attributionCodeFlagId = uuidBrand('AttributionCodeFlagId');

// Story 14.1 (0239, Decision -594) — a disaster window's row address (`pariwar_disaster_windows.window_id`), server-generated.
/** Per-row address of a disaster-window declaration (`pariwar_disaster_windows.window_id`). */
export type DisasterWindowId = Brand<'DisasterWindowId'>;
/** Smart constructor: validates UUID shape, returns a branded `DisasterWindowId`. */
export const disasterWindowId = uuidBrand('DisasterWindowId');
// Story 14.1a (0240, Decision -598) — the Trustee Panel's recorded decision a window rests on, and a two-account end proposal.
/** Per-row address of a recorded Panel decision (`pariwar_disaster_decisions.decision_id`). */
export type DisasterDecisionId = Brand<'DisasterDecisionId'>;
/** Smart constructor: validates UUID shape, returns a branded `DisasterDecisionId`. */
export const disasterDecisionId = uuidBrand('DisasterDecisionId');
/** Per-row address of an end proposal (`pariwar_disaster_window_end_proposals.proposal_id`). */
export type DisasterEndProposalId = Brand<'DisasterEndProposalId'>;
/** Smart constructor: validates UUID shape, returns a branded `DisasterEndProposalId`. */
export const disasterEndProposalId = uuidBrand('DisasterEndProposalId');

// ── Story 13.9 — a registration a field worker started for a person ──
/** One draft — `registration_drafts.draft_id`, its text's and its refusal's `draft_id`, and the `rowKey` its contents are encrypted under. */
export type RegistrationDraftId = Brand<'RegistrationDraftId'>;
/** Smart constructor: validates UUID shape, returns a branded, lower-cased `RegistrationDraftId`. */
export const registrationDraftId = uuidBrand('RegistrationDraftId');

/** One photo a field worker took for a draft (`registration_draft_photos.photo_id`; Story 13.9a). It names the object, so it is minted first. */
export type RegistrationDraftPhotoId = Brand<'RegistrationDraftPhotoId'>;
/** Smart constructor: validates UUID shape, returns a branded, lower-cased `RegistrationDraftPhotoId`. */
export const registrationDraftPhotoId = uuidBrand('RegistrationDraftPhotoId');

// ── Story 7.21 (migration 0269, Decision `2026-12-27-673`) ──
/** One change to the contribution amount that a trustee ENTERED (`pool_fixed_amount_proposals.proposal_id`). */
export type FixedAmountProposalId = Brand<'FixedAmountProposalId'>;
/** Smart constructor: validates UUID shape, returns a branded `FixedAmountProposalId` in lower case. */
export const fixedAmountProposalId = uuidBrand('FixedAmountProposalId');

// ── Story 7.22 (migration 0272, Decision `2026-12-27-674`) ──
/** One decision of the trustees after a poll (`survey_decisions.decision_id`). */
export type SurveyDecisionId = Brand<'SurveyDecisionId'>;
/** Smart constructor: validates UUID shape, returns a branded `SurveyDecisionId` in lower case. */
export const surveyDecisionId = uuidBrand('SurveyDecisionId');

// ── Story 6.43 (migration 0273) — what a family writes and sends with its review ──
/** One text (`claim_appeal_statements.statement_id`). Minted by the page or the phone. */
export type ClaimAppealStatementId = Brand<'ClaimAppealStatementId'>;
/** Smart constructor: validates UUID shape, returns a branded, lower-cased `ClaimAppealStatementId`. */
export const claimAppealStatementId = uuidBrand('ClaimAppealStatementId');
/** One paper (`claim_appeal_papers.paper_id`). Minted by the page or the phone. */
export type ClaimAppealPaperId = Brand<'ClaimAppealPaperId'>;
/** Smart constructor: validates UUID shape, returns a branded, lower-cased `ClaimAppealPaperId`. */
export const claimAppealPaperId = uuidBrand('ClaimAppealPaperId');
