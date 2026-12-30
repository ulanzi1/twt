// Member RTBF field-level anonymization core — Story 3.12 (Task 1; AC1, AC2, AC4).
//
// The PURE mutation core behind the DPDPA Right-To-Be-Forgotten soft-delete (FR-96). It is the
// INVERSE of `data-export/assemble.ts` (Story 3.11): assemble READS + DECRYPTS every member-PII
// column; this OVERWRITES every one of those same columns with a fixed anonymized sentinel (or NULLs
// the nullable ones). Same table set, same field-class encryption contexts — kept deliberately in the
// SAME shape so no PII surface is missed (assemble is the authoritative checklist).
//
// ── Soft-delete, NOT row-delete (architecture §2.12) ───────────────────────────────────────────────
// The member row is RETAINED (the caller projects `withdrawn → anonymized`); the event stream is
// RETAINED (the caller APPENDS `member.rtbf_anonymized`, never mutates); contribution / payment /
// consent history is RETAINED. Only PII *fields* are overwritten/nulled here. This is what keeps
// Epic 7 pool-engine audit-reproducibility intact through an RTBF.
//
// ── CRITICAL GUARDRAIL — RETAIN `member_identities.mobile_blind_index` (AC4) ────────────────────────
// The 12-month rejoin lock (Story 3.10 AC3) keys on `mobile_blind_index` (a one-way deterministic
// HMAC, NOT a displayable value — `resolveMembersByMobile` WHERE mi.mobile_blind_index = $1). Clearing
// it would silently break the rejoin lock. So we overwrite ONLY the displayable `mobile_ciphertext`
// and LEAVE `mobile_blind_index` (+ the `member_withdrawals` rejoin columns) untouched.
//
// ── Domain-layer crypto (same shape as assemble.ts) ────────────────────────────────────────────────
// Unlike every other domain WRITE accessor (which takes pre-serialized ciphertext strings), this must
// encrypt one sentinel under FIVE distinct field-class contexts across many tables — passing 5+
// pre-encrypted values in would be unwieldy. So it takes `enc: { kms, kekRef }` and encrypts the
// sentinel INTERNALLY, exactly as assemble.ts calls `decryptTier1` internally. The `FIELD_CLASS_*`
// constants + `MEMBER_IDENTITY_NAMESPACE` are declared module-locally (domain cannot import
// apps/api/src/context.ts — the package boundary), duplicated BY VALUE from assemble.ts / context.ts.
//
// Every write runs under the caller's RLS scope-tx (tenant-isolated). Naming: DB snake_case, TS
// camelCase. NO HTTP / audit / event emission here — the route orchestrates (mirrors assemble.ts).

import { type AnyColumn, and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import { encryptTier1, serializeEnvelope } from '../encryption/envelope.js';
import type { KmsKeyRef, KmsProvider } from '../encryption/kms-provider.js';
import type { MemberId, PariwarId } from '../ids/index.js';
import { DATA_EXPORT_DELIVERY_OTP_INTENT } from '../data-export/delivery.js';
import { dataExportDeliveryGrants } from '../schema/data_export_delivery_grants.js';
import { memberAuthOtps } from '../schema/member_auth_otps.js';
import { dataExports } from '../schema/data_exports.js';
// Story 12.5 (QE16) — the lead-handoff table, imported DIRECTLY (⛔ the `marketplace` barrel — a member ↔ marketplace init cycle).
import { marketplaceLeadHandoffs } from '../schema/marketplace_lead_handoffs.js';
// Story 12.5b (QE8) — the partner-form visit record, imported DIRECTLY too (the same cycle).
import { marketplacePartnerFormVisits } from '../schema/marketplace_partner_form_visits.js';
import { memberDataRightsCorrections } from '../schema/member_data_rights_corrections.js';
import { memberModerationAppeals } from '../schema/member_moderation_appeals.js';
import { memberAddresses } from '../schema/member_addresses.js';
import { memberIdentities } from '../schema/member_identities.js';
import { memberKycProfiles } from '../schema/member_kyc_profiles.js';
import { memberMedicalDisclosures } from '../schema/member_medical_disclosures.js';
import { memberModerationActions } from '../schema/member_moderation_actions.js';
import { memberModerationGrounds } from '../schema/member_moderation_grounds.js';
import { memberNominees } from '../schema/member_nominees.js';
import { memberNomineeVersions } from '../schema/member_nominee_versions.js';
import { nomineeCorrections } from '../schema/nominee_corrections.js';
import { nomineeDeterminations } from '../schema/nominee_determinations.js';
import { claimDeathCertificateReviews } from '../schema/claim_death_certificate_reviews.js';
import { claimRefileConfirmations } from '../schema/claim_correction_closure.js';
import { claimFraudInvestigationSteps } from '../schema/claim_fraud_investigation_steps.js';
import { claimNomineeInvestigationSteps } from '../schema/claim_nominee_investigation_steps.js';
import { claimAppealPapers, claimAppealStatements } from '../schema/claim_appeal_family.js';
import { claimSuccessionClaims, claimSuccessionProofs } from '../schema/claim_succession.js';
import { fraudRegisterBanSteps } from '../schema/fraud_register_bans.js';
import { claimFeeBankDates } from '../schema/claim_fee_bank_dates.js';
import { claimMembershipChecks } from '../schema/claim_membership_checks.js';
import { LAPSE_EXCEPTION_ERASED_REASON_CODE, claimLapseExceptions } from '../schema/claim_lapse_exceptions.js';
import { memberIdentityValidations } from '../schema/member_identity_validations.js';
import { claimWarningApprovals } from '../schema/claim_warning_approvals.js';
import { claimGroundInspections } from '../schema/claim_ground_inspections.js';
import { claimGroundInspectionDiscrepancyNotes } from '../schema/claim_ground_inspection_discrepancies.js';
import { claimGroundInspectionAnswers } from '../schema/claim_ground_inspection_questionnaire.js';
import { claimPeerMeshReplyAnswers } from '../schema/claim_peer_mesh_replies.js';
import { claims } from '../schema/claims.js';
import { memberWithdrawals } from '../schema/member_withdrawals.js';
import { workplaceRequests } from '../schema/workplace_requests.js';
import { memberDesignations } from '../schema/member_designations.js';
import { memberInviteLinks } from '../schema/member_invite_links.js';
import { memorialReviewDecisions } from '../schema/memorial_review_decisions.js';
import { memorialSubmissions } from '../schema/memorial_submissions.js';
import { memorialWithdrawals } from '../schema/memorial_withdrawals.js';
import {
  CLAIM_FRAUD_INVESTIGATION_FIELD_CLASS,
  CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS,
  CLAIM_APPEAL_FAMILY_FIELD_CLASS,
  CLAIM_SUCCESSION_FIELD_CLASS,
  CLAIM_REFILE_CONFIRMATION_FIELD_CLASS,
  FRAUD_REGISTER_BAN_FIELD_CLASS,
  CLAIM_LAPSE_EXCEPTION_FIELD_CLASS,
  CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS,
  CLAIM_FEE_BANK_DATE_FIELD_CLASS,
  MEMBER_IDENTITY_VALIDATION_FIELD_CLASS,
  MEMORIAL_FIELD_CLASS,
} from '../encryption/field-classes.js';
import { eraseKnownPeopleLinks } from './known-people.js';
// Story 6.36e — the nominee marks' erasure arm, imported DIRECTLY (⛔ the `nominee/` barrel — `member/` ↔ `nominee/` init order).
import { eraseNomineeLinks } from '../nominee/member-links.js';
// Story 13.9 (AC14) — a field worker's draft for this person, imported DIRECTLY (⛔ the `registration-draft/` barrel, which reads `member/`).
import { eraseRegistrationDraftsOfMember } from '../registration-draft/erase.js';
import { type DestroyedCopy, markIdentityDocumentsForMemberExit } from '../kyc/identity-documents.js';

/** The KMS material the sentinel-encrypt uses. The caller (the RTBF handler) threads its `{ kms, kekRef }`
 *  here — the SAME `ExportEncryption` shape assemble.ts uses for the inverse decrypt. */
export interface AnonymizeEncryption {
  readonly kms: KmsProvider;
  readonly kekRef: KmsKeyRef;
}

/**
 * ⭐ Story 11b.4 (MA15) — what the CALLER must still do after COMMIT: delete the family memorial's photo objects (storage
 * is ⛔ transactional, so a delete inside the tx would outlive a rollback). Best-effort, logged by the caller.
 */
export interface AnonymizeMemberResult {
  readonly memorialPhotoKeys: string[];
  /**
   * Story 3.16 (DL7 (c)) — the identity photos marked `erased` here; both erasure callers delete their OBJECTS after COMMIT and
   * record each deletion (`recordIdentityDocumentObjectDeleted`). Tier-1 key ciphertext, as stored.
   */
  readonly identityDocuments: readonly DestroyedCopy[];
  /**
   * Story 6.22c (AC12) — the papers brought to prove succession to this member: their storage keys AS STORED (Tier-1 ciphertext), read before the
   * scrub. Both erasure callers delete the OBJECTS after COMMIT, best-effort and logged.
   */
  readonly successionProofKeyCiphertexts: readonly string[];
  /**
   * Story 6.43 (AC15) — the papers a family sent with a review: every storage key still held, AS STORED — the file that opens, and a darkened paper's first
   * file where it still waits to be deleted. Read before the scrub; both erasure callers delete the OBJECTS after COMMIT, best-effort and logged.
   */
  readonly appealPaperKeyCiphertexts: readonly string[];
}

export interface AnonymizeMemberParams {
  readonly memberId: MemberId;
  readonly pariwarId: PariwarId;
}

/**
 * The fixed non-PII marker every NOT-NULL Tier-1 PII column is overwritten with. A stable, bounded
 * sentinel — never member data, so it is safe past the PII-scrape CI gate. Nullable columns are set to
 * NULL instead (there is no round-trip requirement once the member is anonymized).
 */
export const ANONYMIZED_SENTINEL = '[anonymized]';

// Field-class literals — mirror the `piiColumn(1, '<class>')` annotations on the source schemas (same
// package) + the parallel constants in assemble.ts / apps/api context.ts. Kept module-local so this
// module has NO cross-app dependency.
const FIELD_CLASS_KYC = 'member_kyc';
const FIELD_CLASS_NOMINEE = 'member_nominee';
const FIELD_CLASS_MEDICAL = 'member_medical';
// Story 6.20 — the determination + correction Tier-1 classes (mirrors apps/api context.ts by value).
const FIELD_CLASS_NOMINEE_DETERMINATION = 'nominee_determination';
const FIELD_CLASS_NOMINEE_CORRECTION = 'nominee_correction';
// Story 6.21a (D11) — the death-certificate REVIEW Tier-1 class (by-value twin of apps/api context.ts's
// `DEATH_CERTIFICATE_REVIEW_FIELD_CLASS`; matches `piiColumn(1, 'death_certificate_review')`).
const FIELD_CLASS_DEATH_CERTIFICATE_REVIEW = 'death_certificate_review';
// Story 6.23a (NW13, Trap 14) — the approval-over-warning record's Tier-1 class (by-value twin of apps/api context.ts's
// `CLAIM_WARNING_APPROVAL_FIELD_CLASS`; matches `piiColumn(1, 'claim_warning_approval')`).
const FIELD_CLASS_CLAIM_WARNING_APPROVAL = 'claim_warning_approval';
// Story 6.26a (GI13) — the ground-inspection Tier-1 class (by-value twin of apps/api context.ts's
// `CLAIM_GROUND_INSPECTION_FIELD_CLASS`; matches `piiColumn(1, 'ground_inspection')`).
const FIELD_CLASS_GROUND_INSPECTION = 'ground_inspection';
// ⭐ Story 6.27a (PM7 (a), PM17) — the neighbours' SENSITIVE answers (the date, the cause, the illness); by-value twin of
// `apps/api/src/context.ts` `PEER_MESH_ANSWER_FIELD_CLASS` / `schema/claim_peer_mesh_replies.ts` (`piiColumn(1, 'peer_mesh_answer')`).
const FIELD_CLASS_PEER_MESH_ANSWER = 'peer_mesh_answer';
const FIELD_CLASS_ADDRESS = 'member_address';
const FIELD_CLASS_MOBILE = 'member_mobile';
// Story 10.10 — mirrors `piiColumn(1, 'member_moderation')` on member_moderation_actions.
const FIELD_CLASS_MODERATION = 'member_moderation';
// Story 10.21 AC-R1 / AC-R2 — the two Tier-1 field classes introduced by the delivery + correction
// surfaces (migration 0104). ⚠ They are here because a Tier-1 column that is NOT in this file survives
// an erasure — the exact defect that let the 10.10 moderation rationale outlive an RTBF request.
const FIELD_CLASS_DATA_RIGHTS_ATTESTATION = 'data_rights_attestation';
const FIELD_CLASS_DATA_RIGHTS_CORRECTION = 'data_rights_correction';
// Story 10.22 (AC9) — the moderation APPEAL's two Tier-1 columns (migration 0107). Niyamavali §8.8.
// ⚠ Same reason as the two above: a Tier-1 column that is NOT in this file SURVIVES an erasure.
const FIELD_CLASS_MODERATION_APPEAL = 'moderation_appeal';

// The member mobile Tier-1 envelope keys on this fixed sentinel namespace (login runs pre-scope — see
// apps/api context.ts MEMBER_IDENTITY_NAMESPACE + assemble.ts), NOT the member's real pariwarId.
// Duplicated here by value because domain cannot import apps/api.
const MEMBER_IDENTITY_NAMESPACE = '00000000-0000-0000-0000-000000000001';

/**
 * Encrypt the anonymized sentinel under one field-class context → a serialized `enc:v1:…` envelope.
 * A FRESH DEK/IV per call (encryptTier1 is non-deterministic), so each sentinel ciphertext differs at
 * rest even for the same plaintext — the exact inverse of assemble.ts's `decryptField`.
 */
async function encSentinel(
  pariwarId: string,
  fieldClass: string,
  enc: AnonymizeEncryption,
): Promise<string> {
  const ct = await encryptTier1(
    Buffer.from(ANONYMIZED_SENTINEL, 'utf-8'),
    { pariwarId, fieldClass },
    enc.kms,
    enc.kekRef,
  );
  return serializeEnvelope(ct);
}

/**
 * Field-level anonymize EVERY member-PII column for a `withdrawn` member (RTBF soft-delete). Overwrites
 * each NOT-NULL Tier-1 ciphertext with the anonymized sentinel and NULLs each nullable PII column,
 * across `member_identities` / `member_kyc_profiles` / `member_addresses` / `member_nominees` /
 * `member_medical_disclosures` / `member_withdrawals` / `member_moderation_actions`. RETAINS
 * `mobile_blind_index` (AC4 rejoin key),
 * the `member_withdrawals` rejoin columns + `reason_code` (non-PII), and every non-PII / history row
 * (`member_postings.district`, `member_attribution`, payments, consents, events).
 * ⭐ Story 3.20 (`2026-12-24-632` DL5 A) — ERASES every `member_designations.designation` (member-typed free text → NULL; the rows
 * — that a designation was given, and when — are RETAINED).
 * ⭐ Story 13.6a — `field_worker_reach_checks` needs ⛔ scrub: ids, days and one closed answer, ⛔ a name (I5). It outlives an erasure with
 * `member_attribution`; what the member was told of it is the download's (`2026-12-29-722` Q4 A — `data-export/assemble.ts`).
 * ⭐ Story 13.7 (`2026-12-25-640` QE9 A) — ERASES the member's `member_invite_links.link_code` (the link goes dead; the row — that a
 * link existed, and since when — is RETAINED, so ⛔ a new code is ever made for them).
 *
 * Runs under the caller's RLS scope-tx (tenant-isolated). Does NOT touch `members.state` or the event
 * stream — the caller projects `member.rtbf_anonymized` (`withdrawn → anonymized`) in the SAME tx.
 *
 * ⚠ Story 6.38 (`2026-10-30-423` Q1 (a) / (b)) — the DECEASED-keyed scrubs below (the family memorial, MA15; the 6.21a
 * death-certificate reviews; the 6.23a warning approvals; the `deceasedClaimIds.length > 0` block) are now reachable only
 * for a member whose every claim was released by an innocence finding, or for a row older than Story 6.38: once a claim is
 * filed for the member's death the shared legality refuses the erasure. They stay — defence in depth — ⛔ dead code.
 */
export async function anonymizeMember(
  client: Db,
  enc: AnonymizeEncryption,
  params: AnonymizeMemberParams,
): Promise<AnonymizeMemberResult> {
  const { memberId, pariwarId } = params;

  // ── ⭐ Story 11b.4 (MA15, Trap 10) — the FAMILY MEMORIAL about the member, keyed on `deceased_member_id` (= the member —
  // the Ravi-mode session member is the deceased), UNCONDITIONALLY (⛔ inside the has-claims branch below: the row carries
  // its own deceased key). Every version's words, alt text and family list → sentinel; the reviewer's internal notes on those
  // versions (decisions + Trust withdrawals) → sentinel. Only the five Tier-1 columns 0182 / 0194 grant UPDATE on (body, alt
  // text, the family list, and the two internal notes); every other column (the acts, reasons, offsets, the authorisation
  // record, the left-out entries' indexes) is governance history, kept. ⚠ Read the submission ids FIRST, then
  // `= ANY(...)` — ⛔ never a correlated subquery through the builder ([[project_epic6_drizzle_correlated_subquery_bug]]).
  // The photo keys are RETURNED: the caller deletes the objects after COMMIT, best-effort (logged, anonymous convention).
  // Story 11b.5b (AC8) — `memorial_kinship_removals` (0236) is ⛔ not scrubbed: it holds ⛔ no family data (ids, a list POSITION,
  // a timestamp — ⛔ no relative's name, ⛔ no relation) and the operator's display NAME snapshot, a staff name kept as governance
  // history like 0187's (append-only: no UPDATE grant, ⛔ never scrubbed); its markers are governance history like the
  // left-out entries' indexes above; the name they point at lives only in the list this scrub replaces. The legality is the one
  // stated on the list's line below (6.38 / `-423` — ⛔ never "erased with the record" unqualified).
  const memorialRows = await client
    .select({ submissionId: memorialSubmissions.submissionId, photoObjectKey: memorialSubmissions.photoObjectKey })
    .from(memorialSubmissions)
    .where(eq(memorialSubmissions.deceasedMemberId, memberId));
  const memorialPhotoKeys = memorialRows.flatMap((r) => (r.photoObjectKey === null ? [] : [r.photoObjectKey]));
  if (memorialRows.length > 0) {
    const memorialIds = memorialRows.map((r) => r.submissionId);
    const memorialSentinel = await encSentinel(pariwarId, MEMORIAL_FIELD_CLASS, enc);
    await client
      .update(memorialSubmissions)
      .set({
        bodyCiphertext: memorialSentinel,
        altTextCiphertext: sql`CASE WHEN ${memorialSubmissions.altTextCiphertext} IS NULL THEN NULL ELSE ${memorialSentinel} END`,
        // Story 11b.5a (KL13, migration 0194) — the family list: NULL stays NULL (⛔ no list), else the sentinel. ⚠ Legality, as
        // built (6.38, `rtbf-legality.ts`): once a claim is filed for the member's death the shared legality refuses the erasure
        // (`death_reported`), and a memorial exists only after a death claim — so this line runs only for a member whose every
        // claim was released by an innocence finding (`-423` Q1 (b)) or for a row older than Story 6.38. ⛔ Never read it as
        // "the list is erased with the record" unqualified.
        kinshipCiphertext: sql`CASE WHEN ${memorialSubmissions.kinshipCiphertext} IS NULL THEN NULL ELSE ${memorialSentinel} END`,
      })
      .where(inArray(memorialSubmissions.submissionId, memorialIds));
    await client
      .update(memorialReviewDecisions)
      .set({ internalNoteCiphertext: memorialSentinel })
      .where(
        and(
          inArray(memorialReviewDecisions.submissionId, memorialIds),
          isNotNull(memorialReviewDecisions.internalNoteCiphertext),
        ),
      );
    await client
      .update(memorialWithdrawals)
      .set({ internalNoteCiphertext: memorialSentinel })
      .where(
        and(inArray(memorialWithdrawals.submissionId, memorialIds), isNotNull(memorialWithdrawals.internalNoteCiphertext)),
      );
  }

  // ── member_identities ── overwrite the displayable mobile; RETAIN mobile_blind_index (AC4). ────────
  await client
    .update(memberIdentities)
    .set({ mobileCiphertext: await encSentinel(MEMBER_IDENTITY_NAMESPACE, FIELD_CLASS_MOBILE, enc) })
    .where(eq(memberIdentities.memberId, memberId));

  // ── member_kyc_profiles ── name/dob → sentinel (NOT NULL); photo/aadhaar_masked_id → NULL. ─────────
  await client
    .update(memberKycProfiles)
    .set({
      nameCiphertext: await encSentinel(pariwarId, FIELD_CLASS_KYC, enc),
      dobCiphertext: await encSentinel(pariwarId, FIELD_CLASS_KYC, enc),
      photoCiphertext: null,
      aadhaarMaskedId: null,
    })
    .where(eq(memberKycProfiles.memberId, memberId));

  // ── member_addresses ── ALL history rows: address_line → sentinel (NOT NULL). ──────────────────────
  await client
    .update(memberAddresses)
    .set({ addressLineCiphertext: await encSentinel(pariwarId, FIELD_CLASS_ADDRESS, enc) })
    .where(eq(memberAddresses.memberId, memberId));

  // ── member_nominees ── ALL rows: name/mobile → sentinel (NOT NULL); address → NULL. ────────────────
  await client
    .update(memberNominees)
    .set({
      nameCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE, enc),
      mobileCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE, enc),
      addressCiphertext: null,
    })
    .where(eq(memberNominees.memberId, memberId));

  // ── ⭐ Story 6.20 (D11, AC9, invariant 7) — the nominee declaration HISTORY. A history that keeps PII
  // must be erasable: EVERY new PII-bearing table is scrubbed HERE, in the SAME transaction — ⛔ not the
  // versions alone. Each carries a column-level UPDATE grant at birth (migration 0119) for exactly this.
  // ⚠ These tables FK `members` ON DELETE cascade, and an RTBF is a SOFT delete, so the cascade never
  // fires — the inert-cascade class `deferred-work.md` records (Escalation 6). 6.20 does ⛔ not adopt
  // that repo-wide audit; it discharges its OWN share by these three statements.
  //
  // member_nominee_versions — every DECLARED version: name/mobile → sentinel, address → NULL. ⚠ A
  // `vacated` tombstone holds ⛔ nothing, and the kind-coherence CHECK forbids a name on one, so it is
  // excluded by the predicate rather than written.
  await client
    .update(memberNomineeVersions)
    .set({
      nameCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE, enc),
      mobileCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE, enc),
      addressCiphertext: null,
    })
    .where(and(eq(memberNomineeVersions.memberId, memberId), eq(memberNomineeVersions.kind, 'declared')));

  // nominee_determinations — keyed on the DECEASED member: the Tier-1 certificate date + note → sentinel
  // (both NOT NULL). The marks, the attribution and the supersession chain are governance history, kept.
  await client
    .update(nomineeDeterminations)
    .set({
      certificateDateCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE_DETERMINATION, enc),
      noteCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE_DETERMINATION, enc),
    })
    .where(eq(nomineeDeterminations.deceasedMemberId, memberId));

  // nominee_corrections — the proposed nominee (name/mobile → sentinel, address → NULL) and every note.
  // ⚠ A step note is NULL until its step is decided, and the step-coherence CHECK requires it to STAY
  // null on an undecided step — so each is replaced only where present.
  const correctionSentinel = await encSentinel(pariwarId, FIELD_CLASS_NOMINEE_CORRECTION, enc);
  await client
    .update(nomineeCorrections)
    .set({
      proposedNameCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE, enc),
      proposedMobileCiphertext: await encSentinel(pariwarId, FIELD_CLASS_NOMINEE, enc),
      proposedAddressCiphertext: null,
      raiseNoteCiphertext: correctionSentinel,
      daNoteCiphertext: sql`CASE WHEN ${nomineeCorrections.daNoteCiphertext} IS NULL THEN NULL ELSE ${correctionSentinel} END`,
      paNoteCiphertext: sql`CASE WHEN ${nomineeCorrections.paNoteCiphertext} IS NULL THEN NULL ELSE ${correctionSentinel} END`,
    })
    .where(eq(nomineeCorrections.memberId, memberId));

  // ── ⭐ Story 6.21a (D11) — the District Admin's death-certificate REVIEWS, keyed on the DECEASED member:
  // the accepted date of death and the note → sentinel. ⚠ A REJECTED review's date is NULL, and the
  // verdict-coherence CHECK requires it to STAY null — so it is replaced only where present. The verdict,
  // the reason code, the attribution and the supersession chain are governance history, kept. The
  // column-level UPDATE grant exists for exactly this (migration 0122).
  // ⛔⛔ THE CERTIFICATES THEMSELVES ARE ⛔ NOT ERASED HERE — BY RULING, ⛔ not by omission. `2026-09-25-243`
  // (option C, Trustee-ratified): *"death certificates are not valid identity documents"*, so every
  // certificate (its object in storage, its `claim_death_certificate_uploads` row and its OCR reading on
  // `claim_documents`) is kept for as long as claim records are kept. Applying that to an ERASURE request is
  // our reading (⛔ unratified), and COUNSEL's confirmation of the legal basis is owed BEFORE GO-LIVE
  // (`-243` consequence 2; go-live coupling (3′)). ⛔ Do not "fix" the absence without superseding `-243`.
  const reviewSentinel = await encSentinel(pariwarId, FIELD_CLASS_DEATH_CERTIFICATE_REVIEW, enc);
  await client
    .update(claimDeathCertificateReviews)
    .set({
      acceptedDateCiphertext: sql`CASE WHEN ${claimDeathCertificateReviews.acceptedDateCiphertext} IS NULL THEN NULL ELSE ${reviewSentinel} END`,
      noteCiphertext: reviewSentinel,
      // ⭐ Story 6.26b (GI13 [b]) — the accepted date's keyed index goes with its ciphertext (NULL — an index of a
      // sentinel would be a fabricated date). The 0149 column grant exists for exactly this; ⛔ no new statement.
      acceptedDateIndex: null,
    })
    .where(eq(claimDeathCertificateReviews.deceasedMemberId, memberId));

  // ── ⭐ Story 6.22 (DL15) — the fraud investigation's STEPS, keyed on the REPORTED member (the 6.21a pattern): the
  // helpline operator's flag note and the District Admin's finding note → sentinel (the column is NOT NULL — ⛔ a NULL).
  // The step, the proof of life, the attribution and the finding link are governance history, kept. The column-level
  // UPDATE grant + the per-command UPDATE policy exist for exactly this (0197). Reachable only for an INNOCENT member who
  // is `withdrawn` or `terminated` (a guilty member stays erasure-locked — the leaf, Q1). ⚠ `-240` cl. 1: a note may describe
  // the FILER — notes about a member found innocent are deleted after counsel's period, the finding kept (`2026-11-21-480`
  // F8 A, Trustee-ratified); that deletion is row `6-22e`'s build (moved from `6-22b` — 6.22b DL0), ⛔ this function's.
  const fraudSentinel = await encSentinel(pariwarId, CLAIM_FRAUD_INVESTIGATION_FIELD_CLASS, enc);
  await client
    .update(claimFraudInvestigationSteps)
    .set({ noteCiphertext: fraudSentinel })
    .where(eq(claimFraudInvestigationSteps.deceasedMemberId, memberId));

  // ── ⭐ Story 6.22c (AC12) — a NOMINEE's investigation, keyed on the DECEASED member: every step's note and the reason read out to the person
  // found → sentinel, only WHERE PRESENT (a call may carry ⛔ note; 0254's guard refuses to invent one). The steps, who acted and when are
  // kept. ⚠ Reachable for a withdrawn or terminated member only: erasure ⛔ ever runs on a death (roster Row 80 (d)).
  const nomineeSentinel = await encSentinel(pariwarId, CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS, enc);
  await client
    .update(claimNomineeInvestigationSteps)
    .set({
      noteCiphertext: sql`CASE WHEN ${claimNomineeInvestigationSteps.noteCiphertext} IS NULL THEN NULL ELSE ${nomineeSentinel} END`,
      toldReasonCiphertext: sql`CASE WHEN ${claimNomineeInvestigationSteps.toldReasonCiphertext} IS NULL THEN NULL ELSE ${nomineeSentinel} END`,
    })
    .where(eq(claimNomineeInvestigationSteps.deceasedMemberId, memberId));

  // ── ⭐ Story 6.22c (AC12) — the people who came forward to be paid on proof of succession, and their papers, by the same key: name, mobile,
  // address and every note → sentinel, only where present; the papers' storage keys → sentinel, after they are read for the caller to delete the
  // objects. The record that a person was recorded, by whom, and what was decided is governance history, kept.
  const successionSentinel = await encSentinel(pariwarId, CLAIM_SUCCESSION_FIELD_CLASS, enc);
  const scrubbed = (column: AnyColumn) => sql`CASE WHEN ${column} IS NULL THEN NULL ELSE ${successionSentinel} END`;
  await client
    .update(claimSuccessionClaims)
    .set({
      nameCiphertext: successionSentinel,
      mobileCiphertext: successionSentinel,
      addressCiphertext: successionSentinel,
      noteCiphertext: scrubbed(claimSuccessionClaims.noteCiphertext),
      yieldNoteCiphertext: scrubbed(claimSuccessionClaims.yieldNoteCiphertext),
      decisionNoteCiphertext: scrubbed(claimSuccessionClaims.decisionNoteCiphertext),
      toldMissingCiphertext: scrubbed(claimSuccessionClaims.toldMissingCiphertext),
      withdrawalNoteCiphertext: scrubbed(claimSuccessionClaims.withdrawalNoteCiphertext),
    })
    .where(eq(claimSuccessionClaims.deceasedMemberId, memberId));
  const successionProofs = await client
    .select({ key: claimSuccessionProofs.objectKeyCiphertext })
    .from(claimSuccessionProofs)
    .where(eq(claimSuccessionProofs.deceasedMemberId, memberId));
  await client
    .update(claimSuccessionProofs)
    .set({ objectKeyCiphertext: successionSentinel })
    .where(eq(claimSuccessionProofs.deceasedMemberId, memberId));

  // ── ⭐ Story 6.43 (AC15) — what a family wrote and sent with a review, by the same key: every text → sentinel; the papers' storage keys → sentinel, after they
  // are read for the caller to delete the objects (a darkened paper's first file too, while it still waits). That something was sent, when, and who took it in is
  // the record, kept. 0273's column grants and guards exist for exactly this.
  const familySentinel = await encSentinel(pariwarId, CLAIM_APPEAL_FAMILY_FIELD_CLASS, enc);
  await client
    .update(claimAppealStatements)
    .set({ familyWordsCiphertext: familySentinel })
    .where(eq(claimAppealStatements.deceasedMemberId, memberId));
  const appealPapers = await client
    .select({ key: claimAppealPapers.objectKeyCiphertext, originalKey: claimAppealPapers.originalKeyCiphertext })
    .from(claimAppealPapers)
    .where(eq(claimAppealPapers.deceasedMemberId, memberId));
  await client
    .update(claimAppealPapers)
    .set({
      objectKeyCiphertext: familySentinel,
      originalKeyCiphertext: sql`CASE WHEN ${claimAppealPapers.originalKeyCiphertext} IS NULL THEN NULL ELSE ${familySentinel} END`,
    })
    .where(eq(claimAppealPapers.deceasedMemberId, memberId));

  // ── ⭐ Story 6.39c (AC11) — a trustee's decision about a lapsed membership, by the same key: the reasons → sentinel, the proof note → sentinel WHERE PRESENT,
  // and the reason CODE → `erased` WHERE PRESENT (`hospital_stay` says something about a named person's health; ⛔ another real reason, which would be a false
  // record). The decision, its date and who made it are the record, kept. 0260's column grant and guard exist for exactly this.
  const lapseSentinel = await encSentinel(pariwarId, CLAIM_LAPSE_EXCEPTION_FIELD_CLASS, enc);
  await client
    .update(claimLapseExceptions)
    .set({
      exceptionReasonsCiphertext: lapseSentinel,
      exceptionProofCiphertext: sql`CASE WHEN ${claimLapseExceptions.exceptionProofCiphertext} IS NULL THEN NULL ELSE ${lapseSentinel} END`,
      reasonCode: sql`CASE WHEN ${claimLapseExceptions.reasonCode} IS NULL THEN NULL ELSE ${LAPSE_EXCEPTION_ERASED_REASON_CODE} END`,
    })
    .where(eq(claimLapseExceptions.deceasedMemberId, memberId));

  // ── ⭐ Story 6.22f (H3, AC10) — the RE-FILE CONFIRMATIONS' notes, keyed on the REPORTED member: the District Admin's note on letting one
  // new claim through after the member was found alive, and any helpline note on the same death → sentinel (the column is NOT NULL). The
  // confirmation, its key, the attribution and the claim that used it are the record, kept. The column-level UPDATE grant exists for
  // exactly this (0251); the per-command UPDATE policy since 0133. Reachable for the member the finding released.
  await client
    .update(claimRefileConfirmations)
    .set({ noteCiphertext: await encSentinel(pariwarId, CLAIM_REFILE_CONFIRMATION_FIELD_CLASS, enc) })
    .where(eq(claimRefileConfirmations.deceasedMemberId, memberId));

  // ── ⭐ Story 6.22d (AC1, DL1) — the fraud register BAN's step reasons, keyed on the ban's ORIGIN SUBJECT (the member found
  // guilty in THIS Pariwar): the referral, imposition, decline and lift reasons → sentinel (the column is NOT NULL — ⛔ a NULL).
  // The ban, its steps, its keys and the attribution are governance history, kept. The column-level UPDATE grant + the
  // origin-only UPDATE policy exist for exactly this (0241). ⚠ Unreachable while PQ5 A's lock stands (a guilty member stays
  // erasure-locked for ever — `-623` Q5 A; the 6.22 scrub above: "reachable only for an INNOCENT member"). A membership the ban
  // ENDED in another Pariwar is ⛔ the subject here (`subject_member_id` is the origin's), so its erasure leaves the ban
  // untouched — the ban is the PERSON's (`6.22d-D2`, for the retention review).
  await client
    .update(fraudRegisterBanSteps)
    .set({ rationaleCiphertext: await encSentinel(pariwarId, FRAUD_REGISTER_BAN_FIELD_CLASS, enc) })
    .where(
      sql`${fraudRegisterBanSteps.banId} IN (SELECT b.ban_id FROM fraud_register_bans b WHERE b.subject_member_id = ${memberId})`,
    );

  // ── ⭐ Story 6.39 (DL14) — the staff MEMBERSHIP CHECK's note, keyed on the DECEASED member (the 6.21a pattern): the
  // District Admin's note on the check recorded before any drive → sentinel. ⚠ The note is OPTIONAL (required only for
  // an identity that was ⛔ confirmed), so it is replaced only WHERE PRESENT (the `isNotNull` row filter — the 6.23a
  // shape): a sentinel on a note-less check would invent a note nobody wrote. The check itself — the fee outcome, the
  // identity outcome and reason, the review and receipt it names, the attribution and the supersession — is governance
  // history, kept. The column-level UPDATE grant + the per-command UPDATE policy exist for exactly this (0212, at birth;
  // the guard trigger leaves `note_ciphertext` out of its frozen list). Reachable for real: an INNOCENCE finding lifts
  // the erasure refusal (6.22's release), so a check recorded before the flag is scrubbed here.
  await client
    .update(claimMembershipChecks)
    .set({ noteCiphertext: await encSentinel(pariwarId, CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS, enc) })
    .where(and(eq(claimMembershipChecks.deceasedMemberId, memberId), isNotNull(claimMembershipChecks.noteCiphertext)));

  // ── ⭐ Story 6.39a (DL1 / AC11) — the finance officer's BANK-DATE record's note, keyed on the DECEASED member (the 6.39
  // shape): which statement, which line and what was seen → sentinel. The note is REQUIRED (NOT NULL + a non-blank
  // CHECK), so every row carries one and ⛔ row filter is needed — the sentinel is non-blank ciphertext, so 0219's CHECK
  // still holds. The record itself — the bank date (payment metadata, as the payment's own `paid_at`, retained — FR-1),
  // the reason, the payment it names, the attribution and the supersession — is governance history, kept. The column-level
  // UPDATE grant + the per-command UPDATE policy exist for exactly this (0219, at birth; the guard leaves `note_ciphertext`
  // out of its frozen list). Run whatever the member's claims (⛔ inside the has-claims block — the 6.39 shape).
  await client
    .update(claimFeeBankDates)
    .set({ noteCiphertext: await encSentinel(pariwarId, CLAIM_FEE_BANK_DATE_FIELD_CLASS, enc) })
    .where(eq(claimFeeBankDates.deceasedMemberId, memberId));

  // ── ⭐ Story 3.13 (DL14) — the staff IDENTITY CHECK in life, keyed on the member: the staff note (Tier-1) → sentinel,
  // where present (a `confirmed` may carry none). The sentinel is ciphertext, so 0218's "`not_confirmed` ⇒ a note" CHECK
  // still holds. The outcome, the evidence / document kind, the reason and the attribution are the record — kept. 0218
  // grants the column UPDATE and the per-command UPDATE policy AT BIRTH, and its guard leaves `note_ciphertext` out of the
  // frozen list — ⛔ a later guard REPLACE ([[project_append_only_guard_names_erasure_columns]] binds an existing table).
  await client
    .update(memberIdentityValidations)
    .set({ noteCiphertext: await encSentinel(pariwarId, MEMBER_IDENTITY_VALIDATION_FIELD_CLASS, enc) })
    .where(
      and(
        eq(memberIdentityValidations.pariwarId, pariwarId),
        eq(memberIdentityValidations.memberId, memberId),
        isNotNull(memberIdentityValidations.noteCiphertext),
      ),
    );

  // ── ⭐ Story 6.23a (NW13, Trap 14) — the APPROVAL-OVER-WARNING record, keyed on the DECEASED member (the
  // `nominee_determinations` shape — ⛔ never a subquery inside this UPDATE): a late-warning reason's Tier-1 note →
  // sentinel. ⚠ Only a `district_admin_late_reason` row carries a note, and 0143's step ⇔ note CHECK requires every
  // other row's to STAY null — so it is replaced only where present. The keys, the reason chosen and the attribution
  // are governance history, kept. The column-level UPDATE grant + the per-command UPDATE policy exist for exactly
  // this (`-279` A12 — without the policy the scrub matches 0 rows under FORCE). ⚠ Recorded, ⛔ not fixed here:
  // `claim_verifier_decisions.rationale_ciphertext` (the at-approval note) is ⛔ not in this file (deferred-work).
  await client
    .update(claimWarningApprovals)
    .set({ noteCiphertext: await encSentinel(pariwarId, FIELD_CLASS_CLAIM_WARNING_APPROVAL, enc) })
    .where(and(eq(claimWarningApprovals.deceasedMemberId, memberId), isNotNull(claimWarningApprovals.noteCiphertext)));

  // ── ⭐ Story 6.26a (GI13) — the inspector's record of the date and time of death, on the DECEASED member's claims:
  // both Tier-1 ciphertexts → sentinel, and the date's blind index → NULL (a keyed hash of a date of death is a
  // correlatable token and must ⛔ not outlive the erasure). ⚠ `claim_ground_inspections` has ⛔ no
  // `deceased_member_id` ⇒ read the deceased's claim ids FIRST, then `= ANY(...)` — ⛔ never a correlated subquery
  // through the builder ([[project_epic6_drizzle_correlated_subquery_bug]]). ⚠⚠ ONLY rows whose date ciphertext is
  // present (a `WHERE`, ⛔ not merely a `CASE`): Postgres re-checks 0147's NOT VALID completed-row CHECK on EVERY row an
  // UPDATE rewrites, and a pre-6.26 completed row (⛔ no FQ11 record, ⛔ never backfilled) FAILS it — touching one would
  // abort the erasure with 23514. The time is optional ⇒ replaced only where present. The verdict, the compared upload
  // and the date's source are non-PII and kept. ⚠ FOUND, ⛔ not fixed here: 6.7's own Tier-1 inspection columns
  // (location, family contact, notes, photo captions) are ⛔ not in this file — whose data they are is open
  // (`deferred-work.md`).
  const deceasedClaimIds = (
    await client.select({ claimCaseId: claims.claimCaseId }).from(claims).where(eq(claims.deceasedMemberId, memberId))
  ).map((r) => r.claimCaseId);
  if (deceasedClaimIds.length > 0) {
    const inspectionSentinel = await encSentinel(pariwarId, FIELD_CLASS_GROUND_INSPECTION, enc);
    await client
      .update(claimGroundInspections)
      .set({
        deathDateCiphertext: inspectionSentinel,
        deathTimeCiphertext: sql`CASE WHEN ${claimGroundInspections.deathTimeCiphertext} IS NULL THEN NULL ELSE ${inspectionSentinel} END`,
        deathDateIndex: null,
      })
      .where(
        and(
          inArray(claimGroundInspections.claimCaseId, deceasedClaimIds),
          isNotNull(claimGroundInspections.deathDateCiphertext),
        ),
      );

    // ── ⭐ Story 6.27a (PM17, GI13's shape) — the NEIGHBOURS' answers about the DECEASED member's death, on their claims:
    // EVERY answer row — live AND superseded, submitted or not, the claim open or closed — whose value is a Tier-1
    // ciphertext (the date, the cause, the illness) → sentinel, and the date's three keyed window indexes → NULL (a keyed
    // hash of a date of death must ⛔ not outlive the erasure). ⚠ ONLY rows with a ciphertext (a `WHERE`): a non-sensitive
    // row keeps its plaintext CODES, and 0156's exactly-one-value CHECK holds. 0156's answers trigger ADMITS this through
    // its 0143-form erasure arm (⚠ RECORDED: it cannot tell this scrub from another writer of those two columns). The
    // replies table holds ⛔ PII (ids only). ⚠ On erasure of a RESPONDER: whose data an answer is stays OPEN (deferred-work).
    // ⭐ Story 6.32 (AC9, IQ4) — the cause's / illness's keyed CODE indexes → NULL in the SAME statement (0189 replaced the
    // trigger so its erasure arm admits the third column — TR14).
    await client
      .update(claimPeerMeshReplyAnswers)
      .set({
        valueCiphertext: await encSentinel(pariwarId, FIELD_CLASS_PEER_MESH_ANSWER, enc),
        deathDateWindowIndexes: null,
        valueCodeIndexes: null,
      })
      .where(
        and(
          inArray(claimPeerMeshReplyAnswers.claimCaseId, deceasedClaimIds),
          isNotNull(claimPeerMeshReplyAnswers.valueCiphertext),
        ),
      );

    // ── ⭐ Story 6.27d (PM17 d's half, GI13's shape) — the inspector's re-ask notes about the DECEASED member's death, on
    // their claims: the family's re-told account (Tier-1, `ground_inspection` — the SAME field class as the block's
    // `inspectionSentinel`) → sentinel. 0160's notes trigger ADMITS this through its 0143-form erasure arm (⚠ RECORDED: it
    // cannot tell this scrub from another writer of the ciphertext). The SHOWINGS hold ⛔ PII (keys and a time) ⇒ untouched.
    await client
      .update(claimGroundInspectionDiscrepancyNotes)
      .set({ noteCiphertext: inspectionSentinel })
      .where(
        and(
          inArray(claimGroundInspectionDiscrepancyNotes.claimCaseId, deceasedClaimIds),
          isNotNull(claimGroundInspectionDiscrepancyNotes.noteCiphertext),
        ),
      );

    // ── ⭐ Story 6.32 (AC9, GI13's shape) — the FAMILY's answers at the inspection about the DECEASED member's death, on their
    // claims: EVERY answer row — live AND superseded — whose value is a Tier-1 ciphertext (the cause, the illness; the SAME
    // `ground_inspection` field class as `inspectionSentinel`) → sentinel, and the keyed code indexes → NULL (a keyed hash of
    // a cause of death must ⛔ not outlive the erasure). ⚠ ONLY rows with a ciphertext (a `WHERE`): the head's-letter row keeps
    // its plaintext codes (`collected` / `not_collected` — ⛔ PII), and 0189's exactly-one-value CHECK holds. 0189's answers
    // trigger ADMITS this through its 0143-form erasure arm. The header holds ⛔ PII (ids, a version, a time) ⇒ untouched.
    await client
      .update(claimGroundInspectionAnswers)
      .set({ valueCiphertext: inspectionSentinel, valueCodeIndexes: null })
      .where(
        and(
          inArray(claimGroundInspectionAnswers.claimCaseId, deceasedClaimIds),
          isNotNull(claimGroundInspectionAnswers.valueCiphertext),
        ),
      );
  }

  // Story 6.24b (RF11, 0151) — `claim_suspicion_notices` holds ⛔ no plaintext (ids + a KEYED number hash) ⇒ nothing to scrub.
  // Story 6.42 (0266) — `claim_answer_notices`: the same (ids, an event version, a KEYED number hash, a fixed-vocabulary `detail`) ⇒ nothing to scrub.
  // Story 6.25 (`-299` RE5, 0152) — `claim_suspicion_staff_emails` holds ⛔ member PII (a STAFF `user_id`, a fixed-vocabulary
  // `detail`; ⛔ address, ⛔ name) ⇒ nothing to scrub.
  // Story 6.27c (BF32, 0156 / 0166) — `claim_peer_mesh_pings`' delivery record holds ⛔ plaintext (ids, a KEYED number hash, a
  // fixed-vocabulary `detail`, the link code — ⛔ a name, ⛔ a number) ⇒ nothing to scrub.
  // Story 6.31 (WR15, 0171) — `claim_peer_mesh_wa_reminders` holds ⛔ plaintext (ids, a KEYED number hash, the wamid, the template
  // NAME, a fixed-vocabulary `detail` — ⛔ a name, ⛔ a number, ⛔ the link code or the link) ⇒ nothing to scrub.
  // Story 5.11b (FS6, 0184) — `alert_sms_sends` holds ⛔ plaintext (ids, the message key, the locale, the gateway request id, a
  // fixed-vocabulary `detail` — ⛔ a name, ⛔ a number, ⛔ a hash) ⇒ nothing to scrub.

  // ── member_medical_disclosures ── ALL rows: conditions → sentinel (NOT NULL); context → NULL. ──────
  await client
    .update(memberMedicalDisclosures)
    .set({
      disclosedConditionsCiphertext: await encSentinel(pariwarId, FIELD_CLASS_MEDICAL, enc),
      additionalContextCiphertext: null,
    })
    .where(eq(memberMedicalDisclosures.memberId, memberId));

  // ── member_withdrawals ── free-text reason → NULL; reason_code + rejoin columns RETAINED (AC4). ────
  await client
    .update(memberWithdrawals)
    .set({ reasonTextCiphertext: null })
    .where(eq(memberWithdrawals.memberId, memberId));

  // ── ⭐ Story 6.36a (AC9) — workplace_requests: the member's TYPED workplace name / place → NULL in EVERY state, and an
  // OPEN request (`pending` / `suggested`) → `closed`, in ONE statement per row (0161's guard admits exactly that — its
  // erasure arm: the typed text → NULL alone, or together with an open request's move to `closed` that sets
  // `resolved_at`). ⛔ The ROW is retained (the district, the start date, the state — the record that a request was made),
  // and so are the member's postings (non-PII Tier 3, as `member_postings.district` always was). ⚠ The WHERE skips a final
  // row whose text is already gone: the guard refuses an UPDATE that changes nothing (⛔ a no-op write is a state "move").
  await client
    .update(workplaceRequests)
    .set({
      typedName: null,
      typedPlace: null,
      state: sql`CASE WHEN ${workplaceRequests.state} IN ('pending', 'suggested') THEN 'closed' ELSE ${workplaceRequests.state} END`,
      resolvedAt: sql`CASE WHEN ${workplaceRequests.state} IN ('pending', 'suggested') THEN now() ELSE ${workplaceRequests.resolvedAt} END`,
    })
    .where(
      and(
        eq(workplaceRequests.pariwarId, pariwarId),
        eq(workplaceRequests.memberId, memberId),
        sql`(${workplaceRequests.typedName} IS NOT NULL OR ${workplaceRequests.typedPlace} IS NOT NULL OR ${workplaceRequests.state} IN ('pending', 'suggested'))`,
      ),
    );

  // ── ⭐ Story 3.20 (AC9; `2026-12-24-632` DL5 A) — member_designations: the member's TYPED designation → NULL, in ONE statement
  // (0248's guard admits exactly that — its erasure arm: the text non-NULL → NULL, every other column unchanged). ⛔ The ROWS are
  // retained (when each was recorded). ⚠ The WHERE skips a row already erased: the guard refuses any other UPDATE, so a re-run on
  // already-NULL rows would abort the whole erasure. ⚠ A DEPARTURE from `architecture.md` §2.12's "Tier 3 fields retained" — a
  // designation is ⛔ a contribution record (DL5's dated §2.12 line, at landing).
  await client
    .update(memberDesignations)
    .set({ designation: null })
    .where(
      and(
        eq(memberDesignations.pariwarId, pariwarId),
        eq(memberDesignations.memberId, memberId),
        sql`${memberDesignations.designation} IS NOT NULL`,
      ),
    );

  // ── ⭐ Story 13.7 (AC9; `2026-12-25-640` QE9 A) — member_invite_links: the opaque code in the member's own invite link → NULL, in ONE
  // statement (0252's guard admits exactly that). The link they sent goes dead. ⛔ The ROW is retained: `findOrCreateInviteLink` reads a
  // NULL code as "erased" and ⛔ ever makes a second one. ⚠ The WHERE skips a row already erased (the guard refuses a second erasure,
  // which would abort a re-run).
  await client
    .update(memberInviteLinks)
    .set({ linkCode: null })
    .where(
      and(
        eq(memberInviteLinks.pariwarId, pariwarId),
        eq(memberInviteLinks.memberId, memberId),
        sql`${memberInviteLinks.linkCode} IS NOT NULL`,
      ),
    );

  // ── member_moderation_actions (Story 10.10, review follow-up) ────────────────────────────────────
  // The moderation RATIONALE is admin-authored free text NAMING WHAT THE MEMBER ALLEGEDLY DID — the
  // most sensitive free text on the member's record, and Tier-1 by declaration
  // (`piiColumn(1, 'member_moderation')`). It shipped absent from this set, so it survived RTBF
  // outright: an RTBF is a SOFT delete (the `members` row is retained), so the table's
  // `ON DELETE cascade` FK never fires and nothing else could remove it.
  //
  // The SENTINEL, not NULL: the column is NOT NULL and the append-only posture forbids deleting the
  // row. Governance history — that an action was taken, on what ground, by whom, when — is retained
  // deliberately: FR-6's rejoin lock and the audit trail both depend on the row existing, and
  // `action` / `reason_code` are bounded non-PII vocabulary. Only the free text goes.
  //
  // ⚠ This UPDATE is why migration 0092 exists. `0091` granted `twt_app` SELECT + INSERT only, so
  // before it this scrub could not have been written at all — the column was structurally
  // un-erasable, which is a stronger failure than merely being forgotten.
  // ── ⭐ Story 10.20 — EVERY new Tier-1 column, BY NAME (AC11) ─────────────────────────────────────
  // Premise #4, and the reason this block exists at all: a Postgres COLUMN-LEVEL `GRANT UPDATE` does
  // NOT extend to columns added later. `0092` granted UPDATE on ONE named column, so every Tier-1
  // column migration 0099 adds started life structurally UN-ERASABLE — the identical defect 0092's
  // own header describes, reintroduced. 0099 grants each of them by name, and this scrub is the
  // other half of that pair. ⛔ Shipping one without the other is silent: the scrub compiles, runs,
  // and raises a permission error only against a real database.
  //
  // ⚠ The RENAME needed no re-grant (privileges follow the attribute), which is why
  // `decisionNoteCiphertext` above works unchanged. The NEW columns are the opposite case.
  //
  // ⛔ `evidence_refs` is deliberately NOT scrubbed, and a reviewer will ask why. They are BOUNDED
  // REFERENCES to records that live elsewhere — a complaint number, a ticket id — not prose about
  // the member, and that is true STRUCTURALLY rather than by convention: three CHECK constraints
  // make a sentence unrepresentable in the column (`evidence-refs.ts`). If that shape enforcement is
  // ever weakened, this exemption must be revisited in the SAME change.
  // ⛔ `r7a_restorations_used_snapshot` and `dwell_policy_version` are likewise not scrubbed: a
  // bounded integer and a clause-version id are non-PII, and both are governance facts the record
  // depends on to stay readable.
  const moderationSentinel = await encSentinel(pariwarId, FIELD_CLASS_MODERATION, enc);
  await client
    .update(memberModerationActions)
    .set({
      decisionNoteCiphertext: moderationSentinel,
      // ⚠ CASE-guarded, NOT unconditional, on these two: `escalation_iff_terminate` requires BOTH
      // columns NULL on any non-`terminate` row. A flat sentinel write here satisfies `terminate`
      // rows but violates the CHECK (23514) the instant a member's history includes a suspend or
      // restore row, aborting the whole scrub. The CASE still reaches every row in this ONE
      // statement (no read-first, no missed row) — it just keeps each row's action-gated NULL-ness
      // instead of collapsing it.
      escalationInadequacyCiphertext: sql`CASE WHEN ${memberModerationActions.action} = 'terminate' THEN ${moderationSentinel} ELSE NULL END`,
      escalationProportionalityCiphertext: sql`CASE WHEN ${memberModerationActions.action} = 'terminate' THEN ${moderationSentinel} ELSE NULL END`,
      // No CHECK ties this one to `action`, so an unconditional sentinel is safe here.
      immediateTerminationReasonCiphertext: moderationSentinel,
    })
    .where(eq(memberModerationActions.memberId, memberId));

  // The grounds table's optional Tier-1 note (Story 10.20, WS-E).
  // ⭐ THIS ONE-LINER IS WHY `member_id` IS DENORMALIZED ONTO THAT TABLE. Every scrub in this file
  // is `.where(eq(<table>.memberId, memberId))` — an erasure request carries a member id and
  // nothing else. Reachable only through `moderation_action_id`, this would have needed a correlated
  // subquery inside an UPDATE or a two-step read-then-write, in the one code path where a miss
  // leaves PII behind an erasure request. ⛔ A scrub here that reaches through the action id is the
  // signal that the column was dropped from the migration.
  // ⚠ NULL, not the sentinel: unlike the action's Decision Note this column is NULLABLE (a ground
  // need not carry a note), so there is no NOT NULL constraint forcing a placeholder — and writing a
  // sentinel where the honest answer is "there was never a note" would fabricate a record.
  await client
    .update(memberModerationGrounds)
    .set({ noteCiphertext: null })
    .where(eq(memberModerationGrounds.memberId, memberId));

  // ── data_exports (Story 10.21, AC11) — the member's assembled DOSSIER ──────────────────────────────
  //
  // ⛔ THE DOCUMENTED RTBF MECHANISM FOR THIS TABLE HAS NEVER FIRED. `migrations/0033_data-exports.sql`
  // and `schema/data_exports.ts` both state that RTBF removal happens via `ON DELETE CASCADE` on the
  // member FK. Story 3.12 shipped RTBF as a **SOFT delete** — this very file performs ZERO `delete()`
  // calls and the `members` row is retained — so the cascade never fires and the stated protection has
  // been inert since 3.11 landed. 3.11 was written against an assumption 3.12 then contradicted, and
  // nothing detected it because no story until 10.21 built an export for a member it also erases.
  // Both stale comments are corrected in place; this block is the real mechanism.
  //
  // ⚠ WHAT WAS ACTUALLY PROTECTING THE ARTIFACT WAS A TTL, NOT AN ERASURE. `DATA_EXPORT_VACUUM` zeroes
  // `artifact_ciphertext` only for `consumed`/`expired` rows, hourly, against a 24h window — so a
  // `ready`, unconsumed export survived an erasure for up to ~25 hours, in full and decryptable.
  // ⛔ A TTL is not an erasure. This runs in the SAME transaction as the scrub above.
  //
  // `artifact_ciphertext` is `piiColumn(1, 'data_export')` — the member's WHOLE assembled dossier as a
  // single Tier-1 envelope ciphertext. It is NULLed, not sentinel-ed: unlike the NOT NULL columns above
  // it is nullable, and the vacuum already NULLs it, so this matches the shipped posture.
  //
  // ⛔ THE METADATA ROW IS RETAINED, never deleted — the same posture as the vacuum ("drop the PII
  // payload, keep the metadata row for audit"). The erasure stays a soft delete.
  await client
    .update(dataExports)
    .set({ artifactCiphertext: null })
    .where(eq(dataExports.memberId, memberId));

  // ⭐ THE `pending` FLIP IS THE LOAD-BEARING HALF, AND IT IS NOT HYGIENE — IT IS THE GUARD.
  // A `pending` row holds no ciphertext yet, so "zero the ciphertext" reads as a no-op on it. But the
  // `DATA_EXPORT_BUILD` worker writes `status: 'ready'` AND the freshly-assembled ciphertext under
  // `WHERE status = 'pending'`. Flipping `pending` → `expired` is what stops an in-flight build from
  // RESURRECTING the dossier after this erasure commits. ⛔ Do not "optimise" this away as redundant
  // with the zeroing above; they defend different moments.
  //
  // ⛔ `consumed` IS DELIBERATELY EXCLUDED FROM THE STATUS FLIP — ⭐ RULED, and this behaviour is the
  // ratified one (Decision `2026-08-14-109` clause 6, answering Escalation 9: *"a `consumed` export
  // RETAINS its status … the record that a member actually downloaded their export is a
  // fulfilment/audit fact the Trust keeps; DPDPA erasure does not reach it"*). ⚠ The exclusion was
  // written while the question was open and turned out to be already-correct; ⛔ its basis is now a
  // RULING, not a pending escalation. Overwriting a `consumed` row's status destroys the record that the
  // member ACTUALLY DOWNLOADED their export — a completed statutory-access fulfilment, and a fact the
  // retention clause above promises to keep. The ZEROING applies to `consumed` (uncontroversial; the
  // vacuum already does exactly that) and is handled by the unconditional update above; only the STATUS
  // change was contested and is now settled. ⛔ Do NOT add 'consumed' to this list: doing so would
  // contradict `2026-08-14-109` clause 6 and would require SUPERSEDING it first
  // ([[feedback_supersede_never_reinterpret]]) — it is a retention question owed to the Trustee Panel,
  // not a coding preference.
  // ── data_export_delivery_grants (Story 10.21, AC-R1) — the staff ATTESTATION ────────────────────
  //
  // ⭐ THE HIGHEST-RISK ITEM OF AC-R1, AND IT IS HANDLED IN THE SAME CHANGE THAT CREATED THE COLUMN.
  // `attestation_ciphertext` is `piiColumn(1, 'data_rights_attestation')` — staff-authored deliberative
  // text ABOUT the member. A new Tier-1 column landing in a table absent from this file is EXACTLY how
  // the Story 10.10 moderation rationale came to survive an erasure request, and exactly the class
  // Finding 9 / AC11 exist to close. ⛔ A justification column added as a SAFETY CONTROL that then
  // outlived the member's erasure would be a PII-retention defect created by the control itself.
  //
  // ⚠ SENTINEL, not NULL: the column is nullable only because `member_direct` grants carry no
  // attestation. Where one EXISTS the row must keep saying "an attestation was recorded here" after the
  // scrub, because the fact that a staff actor obtained the export is an audit fact the Trust keeps —
  // it is the CONTENT that is erased, not the record of the act.
  await client
    .update(dataExportDeliveryGrants)
    .set({
      attestationCiphertext: sql`CASE WHEN ${dataExportDeliveryGrants.attestationCiphertext} IS NULL THEN NULL ELSE ${await encSentinel(pariwarId, FIELD_CLASS_DATA_RIGHTS_ATTESTATION, enc)} END`,
    })
    .where(eq(dataExportDeliveryGrants.memberId, memberId));

  // ⭐ REVOKE LIVE GRANTS AND THEIR OTPS — code-review addition (round 2, 2026-08-15).
  //
  // ⛔ SCRUBBING THE ATTESTATION IS NOT REVOKING THE GRANT. Before this, an erasure left any `pending`
  // grant `pending`, with a live OTP in the member's hands, for up to its full TTL. That was safe only
  // BY ACCIDENT: `redeemDelivery` happens to 404 on `!exportRow?.artifactCiphertext`, which the block
  // above has just NULLed. An incidental guard is not a designed one — any later change that serves a
  // partial artifact, or repopulates that column, silently converts this into POST-ERASURE DISCLOSURE
  // of the very dossier AC11 exists to destroy.
  //
  // ⚠ It also had two live consequences even today: the stale `pending` row kept occupying
  // `one_pending_per_export`, and (before `2026-08-15-117` cl.3 scoped the predicate) an erased member's
  // orphaned OTP kept satisfying the fallback gate's element 2 forever.
  //
  // ⛔ SAME TRANSACTION as the zeroing above — a revocation that can land separately is not a guarantee.
  await client
    .update(dataExportDeliveryGrants)
    .set({ status: 'expired' })
    .where(
      and(
        eq(dataExportDeliveryGrants.memberId, memberId),
        eq(dataExportDeliveryGrants.status, 'pending'),
      ),
    );

  // The delivery OTP itself. ⚠ `member_auth_otps` is the GLOBAL, non-RLS auth table (the login/step-up
  // carve-out), so this write is deliberately not tenant-scoped — it is keyed by `member_id` + the
  // delivery pool. ⛔ ONLY the `data_export_delivery` pool: burning the member's `login` or `step_up`
  // OTPs here would be an authentication side-effect this function has no business having.
  await client
    .update(memberAuthOtps)
    .set({ consumedAt: sql`now()` })
    .where(
      and(
        eq(memberAuthOtps.memberId, memberId),
        eq(memberAuthOtps.intent, DATA_EXPORT_DELIVERY_OTP_INTENT),
        isNull(memberAuthOtps.consumedAt),
      ),
    );

  // ── member_data_rights_corrections (Story 10.21, AC-R2) — both Tier-1 columns ───────────────────
  // The member's requested change and the staff action taken. Both NOT NULL, so both take the sentinel.
  // ⛔ The ROW is retained: that a correction was requested and handled is audit history; only its
  // content is erased. Same posture as the moderation tables above.
  await client
    .update(memberDataRightsCorrections)
    .set({
      requestedChangeCiphertext: await encSentinel(pariwarId, FIELD_CLASS_DATA_RIGHTS_CORRECTION, enc),
      actionTakenCiphertext: await encSentinel(pariwarId, FIELD_CLASS_DATA_RIGHTS_CORRECTION, enc),
    })
    .where(eq(memberDataRightsCorrections.memberId, memberId));

  // ── member_moderation_appeals (Story 10.22, AC9) — both Tier-1 columns ─────────────────────────
  // The member's own grounds of appeal, and the adjudicator's reasoned outcome.
  // ⛔ THE ROW IS RETAINED, and the distinction matters: **the record of a governance act survives
  // RTBF; its member-authored CONTENT does not.** That an appeal was filed under §8.8, against which
  // act, through which intake surface, and how it was determined, is the Trust's audit history of its
  // own conduct — erasing the row would erase the Trust's record of how it treated a member, not the
  // member's personal data. Same posture as the moderation tables above.
  // ⚠ `reasoned_outcome_ciphertext` is NULLABLE (an open appeal has none). Scrubbing it
  // unconditionally would write a sentinel into an OPEN appeal and trip migration 0107's
  // `member_moderation_appeals_decision_coherence_check`, which requires every decision field to be
  // NULL while `status = 'open'`. It is therefore scrubbed only where it is already non-null.
  await client
    .update(memberModerationAppeals)
    .set({
      groundsCiphertext: await encSentinel(pariwarId, FIELD_CLASS_MODERATION_APPEAL, enc),
    })
    .where(eq(memberModerationAppeals.memberId, memberId));

  await client
    .update(memberModerationAppeals)
    .set({
      reasonedOutcomeCiphertext: await encSentinel(pariwarId, FIELD_CLASS_MODERATION_APPEAL, enc),
    })
    .where(
      and(
        eq(memberModerationAppeals.memberId, memberId),
        isNotNull(memberModerationAppeals.reasonedOutcomeCiphertext),
      ),
    );

  // ── member_known_people (Story 6.36b, SW17, AC12) ── ⛔ PII (ids, states, dates), but every LIVE link where the member is
  // namer OR named ENDS (`erased`; a stale ask recorded `lapsed`) — ⛔ deleted: 6.36 must ⛔ never ask an erased person,
  // and the namer's row vanishes (6.36a SW14 (3)). ONE statement.
  await eraseKnownPeopleLinks(client, { pariwarId, memberId });

  // ── member_nominee_links (Story 6.36e, NE10, AC8) ── ⛔ PII (ids, answers, dates), but every LIVE mark where the member is
  // the DECLARER or the NOMINEE becomes `erased` — ⛔ deleted (the history is kept, the ids opaque). An already-ended mark
  // keeps its write-once end (V21); an answered one keeps its answer (V1). ONE statement.
  await eraseNomineeLinks(client, { pariwarId, memberId });

  // ── marketplace_lead_handoffs (Story 12.5, `2026-11-21-483` QE16; W11) ── the member's sealed lead fields (Tier-1: whole name, mobile,
  // district, language) → NULL on EVERY one of their handoff rows that still holds them, in every status; a `due` row ALSO becomes
  // `cancelled` (`cancelled:member_erased`) — two CASEs on `status`, ONE statement. An `attempting` row keeps its status: if its request
  // already went, the settle records the true outcome; if it lapses, P2 cancels it at the next attempt.
  // ⚠ The `WHERE` is load-bearing (TR19): erasure is legal only for a withdrawn or terminated member, whose rows P3 has usually
  // cancelled already with the fields gone — an unfiltered update would touch only `updated_at` on those final rows, and the 0215 guard
  // refuses that, aborting the whole erasure. What it leaves on the row (ids, status, times) is the member↔offer link the retained
  // `module.lead_submitted` event already holds — kept "permanently, without their details" (`-484` Q5 A, Trustee-ratified).
  // The column-level UPDATE grant + the per-command UPDATE policy exist AT BIRTH (0215) for exactly this.
  await client
    .update(marketplaceLeadHandoffs)
    .set({
      memberFieldsCiphertext: null,
      status: sql`CASE WHEN ${marketplaceLeadHandoffs.status} = 'due' THEN 'cancelled' ELSE ${marketplaceLeadHandoffs.status} END`,
      outcomeDetail: sql`CASE WHEN ${marketplaceLeadHandoffs.status} = 'due' THEN 'cancelled:member_erased' ELSE ${marketplaceLeadHandoffs.outcomeDetail} END`,
      // A FINAL row keeps `updated_at` — the time it became final, the only failure time it has and what the failed-rows list sorts on
      // (code review 2026-11-22, patch 10); a `due` row (cancelled here) and an `attempting` one take the clock.
      updatedAt: sql`CASE WHEN ${marketplaceLeadHandoffs.status} IN ('delivered', 'failed_delivery', 'cancelled') THEN ${marketplaceLeadHandoffs.updatedAt} ELSE clock_timestamp() END`,
    })
    .where(
      and(
        eq(marketplaceLeadHandoffs.pariwarId, pariwarId),
        eq(marketplaceLeadHandoffs.memberId, memberId),
        sql`(${marketplaceLeadHandoffs.memberFieldsCiphertext} IS NOT NULL OR ${marketplaceLeadHandoffs.status} = 'due')`,
      ),
    );

  // ── marketplace_partner_form_visits (Story 12.5b, `2026-11-22-489` QE8; `-486` R2 C) ── the record that the member opened a
  // `partner_form` offer's page (kept 90 days, W15). ⭐ The FIRST `.delete(` in this file, DELIBERATELY: the row holds nothing but the
  // member↔offer link and nothing references it, so a scrub would leave exactly the fact to be erased; erasure reaches it "like any
  // other member record" (`-486`). ONE statement keyed on `(pariwar_id, member_id)`. ⚠ Under FORCE RLS a DELETE with ⛔ matching policy
  // matches 0 rows SILENTLY — 0217 grants `twt_app` DELETE and creates the FOR DELETE tenant policy AT BIRTH for exactly this (the
  // live erasure spec proves the rowCount, the mock below cannot).
  await client
    .delete(marketplacePartnerFormVisits)
    .where(and(eq(marketplacePartnerFormVisits.pariwarId, pariwarId), eq(marketplacePartnerFormVisits.memberId, memberId)));

  // ── registration_drafts, registration_draft_refusals (Story 13.9, AC14) ── what a field worker typed for this person, and the typed name and
  // number kept after a "This wasn't me" → DELETED, as nothing else refers to them. Found by the retained blind index, whatever the draft's state.
  await eraseRegistrationDraftsOfMember(client, { pariwarId, memberId });

  await client
    .update(dataExports)
    .set({ status: 'expired' })
    .where(
      sql`${dataExports.memberId} = ${memberId} AND ${inArray(dataExports.status, ['pending', 'ready'])}`,
    );

  // ⭐ Story 3.16 (DL7 (c), I7) — every HELD identity photo marked `erased`. ⚠ This mark RELIES on the two callers' locks and
  // death-report refusal (`acquireErasureLocks` + `resolveRtbfLegality`): `anonymizeMember` takes a drizzle `Db` and cannot take
  // them itself, and the erasure fence keeps it callable only from those two callers. The objects are deleted after COMMIT.
  const identityDocuments = await markIdentityDocumentsForMemberExit(client, pariwarId, memberId, 'erased');

  return {
    memorialPhotoKeys,
    identityDocuments,
    successionProofKeyCiphertexts: successionProofs.map((p) => p.key),
    appealPaperKeyCiphertexts: appealPapers.flatMap((p) => (p.originalKey === null ? [p.key] : [p.key, p.originalKey])),
  };
}
