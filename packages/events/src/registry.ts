// EVENT_TYPE_REGISTRY — Story 1.3 substrate; Story 3.1 lands the member.* family.
//
// Enumerates all event types known to the system per architecture
// §Complete project directory structure line 4418 + FM-PS-10. Substantive
// event-type enumeration is per-Story landed:
//   - Story 3.1   member.*       (signup_initiated, kyc_completed, lock_in_*, …) ← THIS
//   - Story 6.x   claim.*        (filed, verified, approved, settled)
//   - Story 7.x   pool.*         (spawned, frozen, …)
//   - Story 8.x   alert.*        (created, dispatched, …)
//   - Story 9.x   contribution.* (matched, confirmed, …)
//   - Story 1.10  audit.*        (audit-log entries are NOT general events —
//                                 architecture §1.5 puts them in a separate
//                                 audit_log_entries table; Story 1.10 decides
//                                 whether some audit lines additionally
//                                 surface as events_log entries)
//
// Story 1.3 commits the registry SHAPE (a typed map of event-type → schema);
// downstream Stories add entries. The member.* payload Zod schemas live in
// @twt/domain (packages/domain/src/member/events.ts) — @twt/events depends on
// @twt/domain, so importing them here is the legal direction (domain must NOT
// import contracts/events). Each record key equals its `type` string.

import {
  alert,
  claim,
  contribution,
  disasterWindow,
  fieldWorker,
  helpdesk,
  marketplace,
  member,
  pool,
  reconciliation,
} from '@twt/domain';
import type { z } from 'zod';

export interface EventTypeRegistryEntry {
  readonly type: string;
  readonly description: string;
  readonly schema?: z.ZodTypeAny;
}

export const EVENT_TYPE_REGISTRY = {
  'member.signup_initiated': {
    type: 'member.signup_initiated',
    description: 'Member signup flow initiated; initial state → pending-kyc (FR-1).',
    schema: member.SignupInitiatedPayloadSchema,
  },
  'member.kyc_completed': {
    type: 'member.kyc_completed',
    description:
      'KYC completed (DigiLocker-verified, or trustee-approved manual KYC): pending-kyc → pending-fee, or pending-valid → active (FR-1/FR-2).',
    schema: member.KycCompletedPayloadSchema,
  },
  'member.kyc_manual_fallback': {
    type: 'member.kyc_manual_fallback',
    description: 'KYC manual fallback recorded (unverified): pending-kyc → pending-fee (FR-2).',
    schema: member.KycManualFallbackPayloadSchema,
  },
  'member.nominees_declared': {
    type: 'member.nominees_declared',
    description: 'Nominees declared (Story 3.4) — non-transition marker; state unchanged.',
    schema: member.NomineesDeclaredPayloadSchema,
  },
  'member.medical_disclosed': {
    type: 'member.medical_disclosed',
    description: 'Medical disclosure recorded (Story 3.5) — non-transition marker; state unchanged.',
    schema: member.MedicalDisclosedPayloadSchema,
  },
  'member.vyawastha_shulk_paid': {
    type: 'member.vyawastha_shulk_paid',
    description:
      'Vyawastha Shulk (fee) paid — UPI Intent + UTR confirmed: pending-fee → lock-in, or renewal from grace/lapsed → active with no re-lock-in (FR-1/FR-1A/FR-3).',
    schema: member.VyawasthaShulkPaidPayloadSchema,
  },
  'member.lock_in_entered': {
    type: 'member.lock_in_entered',
    description: 'Lock-in clock-start marker (state already lock-in — by fee payment or, Story 3.17, by member.joining_submitted) — non-transition.',
    schema: member.LockInEnteredPayloadSchema,
  },
  'member.lock_in_expired': {
    type: 'member.lock_in_expired',
    description:
      'Lock-in clock expired (SIE-fired): lock-in → active when kyc_verified, else → pending-valid (FR-2/FR-3).',
    schema: member.LockInExpiredPayloadSchema,
  },
  'member.valid_through_reached': {
    type: 'member.valid_through_reached',
    description: 'valid_through date reached — renewal-reminder anchor; non-transition marker.',
    schema: member.ValidThroughReachedPayloadSchema,
  },
  'member.grace_entered': {
    type: 'member.grace_entered',
    description:
      'The renewal grace starts → active-in-grace (FR-1A). Optional grace_ends_at (Story 3.17a): paid-through + 91 days when graced on time, 90 days from the night it starts for a late grace or a member who never paid.',
    schema: member.GraceEnteredPayloadSchema,
  },
  'member.grace_expired': {
    type: 'member.grace_expired',
    description: 'The grace ended unpaid (the later of its recorded grace_ends_at and paid-through + 91 days — Story 3.17a) → lapsed-unpaid (FR-1A).',
    schema: member.GraceExpiredPayloadSchema,
  },
  'member.withdrawal_requested': {
    type: 'member.withdrawal_requested',
    description: 'Voluntary withdrawal initiated — non-transition marker (state changes on completion).',
    schema: member.WithdrawalRequestedPayloadSchema,
  },
  'member.withdrawal_completed': {
    type: 'member.withdrawal_completed',
    description: 'Voluntary withdrawal completed: active / active-in-grace / lapsed-unpaid → withdrawn (FR-6).',
    schema: member.WithdrawalCompletedPayloadSchema,
  },
  'member.rtbf_anonymized': {
    type: 'member.rtbf_anonymized',
    description: 'RTBF anonymization (Story 3.12): withdrawn → anonymized (terminal, FR-96).',
    schema: member.RtbfAnonymizedPayloadSchema,
  },
  'member.address_updated': {
    type: 'member.address_updated',
    description:
      'Address changed via the Life Events panel (Story 3.9) — non-transition marker; NON-PII presence marker only (address bytes live Tier-1 in member_addresses).',
    schema: member.AddressUpdatedPayloadSchema,
  },
  'member.posting_updated': {
    type: 'member.posting_updated',
    description:
      'Posting / transfer-in-out changed via the Life Events panel (Story 3.9) — non-transition marker; carries non-PII district + optional pariwar_ref + is_retirement (Epic 4 Story 4.5 retirement anchor).',
    schema: member.PostingUpdatedPayloadSchema,
  },
  // ── Story 3.13 — a staff identity check in life (DL3) ──────────────────────────────
  'member.identity_validation_recorded': {
    type: 'member.identity_validation_recorded',
    description:
      'A District Admin or Pariwar Admin recorded an identity check on a typed-in identity while the member is alive (Story 3.13, FR-2) — non-transition marker on the member stream. Carries the record id + the outcome (confirmed | not_confirmed) only; NO name, note, document kind or reason. A confirmed on a pending-valid member is followed in the same transaction by member.kyc_completed (pending-valid → active).',
    schema: member.IdentityValidationRecordedPayloadSchema,
  },
  'member.joining_submitted': {
    type: 'member.joining_submitted',
    description:
      'The member finished joining while the joining fee was optional (Story 3.17, Decisions 2026-11-27-515 Q1 B / 2026-11-28-524): pending-fee → lock-in — by "Continue without paying", or by a payer\'s Confirm. NO payment fields (the receipts table is the truth of payment). Its occurred_at is the day of Submit a claim\'s membership check judges by.',
    schema: member.JoiningSubmittedPayloadSchema,
  },
  // ── Story 6.22d — the fraud register's member ban (DL9 A) ────────────────────────────
  'member.fraud_ban.imposed': {
    type: 'member.fraud_ban.imposed',
    description:
      'A Trust ban was imposed on this person by a Trustee Panel member and ended (or listed, if already ended) this membership (Story 6.22d, Decisions 2026-09-21-238 cl. 2, 2026-11-21-477 Q5 A / Q6 A, 2026-12-24-623) — non-transition marker on every membership the ban keys, in the imposing transaction; the terminations carry their own member.moderation.* events. Carries the ban id only; NO reasons, finding or claim.',
    schema: member.FraudBanImposedPayloadSchema,
  },
  'member.fraud_ban.lifted': {
    type: 'member.fraud_ban.lifted',
    description:
      'The Super Admin lifted the Trust ban (Story 6.22d; -238 cl. 2 "The Super Admin may lift it") — non-transition marker on every membership the ban keys. Restores nothing (a trustee restores, separately) and releases no lock. Carries the ban id only.',
    schema: member.FraudBanLiftedPayloadSchema,
  },
  // ── Story 3.17a — the fee stopped being required ─────────────────────────────────────
  'member.fee_requirement_lifted': {
    type: 'member.fee_requirement_lifted',
    description:
      'The Pariwar stopped requiring the membership fee (Story 3.17a, Decisions 2026-12-25-642 PQ2 A / 2026-12-25-643): active-in-grace or lapsed-unpaid → active, on the next renewal tick. System actor; never for a member reported dead or removed. NO payment fields — nobody paid.',
    schema: member.FeeRequirementLiftedPayloadSchema,
  },
  // ── Story 10.26 — the personal-event ASSERTION ────────────────────────────────────
  // ⚠ `member.*` ON PURPOSE, and this file is one of the four roots Story 8.10's `no-ingest-path`
  // fence source-scans for a fourth `contribution.*` literal. The event supplies a `contribution.*`
  // FACT but is not a `contribution.*` EVENT — the producer maps the boolean anchor onto the dotted
  // fact key in `@twt/validity-service`, which the fence does not scan and must not need to.
  'member.personal_event_asserted': {
    type: 'member.personal_event_asserted',
    description:
      'Member asserts a personal event affected a contribution (Story 10.26, FR-9/R7(G)) — non-transition marker on the member stream. Records only; grants NO exemption and carries no consequence (ratified Niyamavali §3.1). Bounded `kind` enum, NO free text (Tier-1 PII discipline).',
    schema: member.PersonalEventAssertedPayloadSchema,
  },
  // ── Story 10.10 — member.moderation.* (the moderation OVERLAY, not the lifecycle) ──
  // Three-segment dotted names, legal by the cycle.spawn.started precedent below. They live on the
  // MEMBER's own stream (stream_id = member_id) and move a SECOND, orthogonal state machine
  // (moderation/status.ts) — `members.state` is NEVER touched and all three fold through
  // memberStateMachine as IDENTITY (Decision 1). The payload carries the bounded reason CODE only:
  // the mandatory free-text rationale is Tier-1 encrypted in `member_moderation_actions` and MUST
  // NEVER reach this plaintext-JSONB payload (R1).
  'member.moderation.suspended': {
    type: 'member.moderation.suspended',
    description:
      'Member suspended by a member.moderate holder (Story 10.10, FR-56) — moderation OVERLAY none → suspended; lifecycle-identity. Carries the registry reason_code only (no rationale, no name).',
    schema: member.moderation.ModerationSuspendedPayloadSchema,
  },
  'member.moderation.terminated': {
    type: 'member.moderation.terminated',
    description:
      'Member terminated (Story 10.10, FR-56 → FR-6) — moderation OVERLAY suspended → terminated, NEVER from none (Decision 2); lifecycle-identity. The 12-month rejoin lock instant lives on member_moderation_actions, not here.',
    schema: member.moderation.ModerationTerminatedPayloadSchema,
  },
  'member.moderation.restored': {
    type: 'member.moderation.restored',
    description:
      'Member restored (Story 10.10, FR-56) — moderation OVERLAY suspended|terminated → none; lifecycle-identity. Clears the rejoin lock by making the CURRENT overlay status unmoderated.',
    schema: member.moderation.ModerationRestoredPayloadSchema,
  },
  'member.moderation.ground-appended': {
    type: 'member.moderation.ground-appended',
    description:
      'A SUPPORTING ground appended to an existing moderation action (Story 10.20, WS-E) — a later finding ATTACHES to the decision, it never rewrites it. ACTION-LESS: no moderation status moves, so the payload carries NO overlay from/to pair (claiming one would be a false statement about the member\'s standing) and it is deliberately absent from MODERATION_ACTION_EVENT_TYPES. Lifecycle-identity. Carries the bounded registry code + the superseded ground id ONLY — the optional Tier-1 note and the evidence references live on member_moderation_grounds and MUST NEVER reach this plaintext-JSONB payload (R1). `is_primary` is absent because appends are supporting-only by construction: the primary ground is written in the action\'s own transaction and already rides that action\'s own event.',
    schema: member.moderation.ModerationGroundAppendedPayloadSchema,
  },
  'member.moderation.appeal-filed': {
    type: 'member.moderation.appeal-filed',
    description:
      "An appeal FILED against a moderation act (Story 10.22) under Niyamavali §8.8, ratified by Decision `2026-08-15-121`. ACTION-LESS: no moderation status moves on a filing — §8.8 states expressly that \"the filing of an appeal does not suspend the act appealed against\", so a suspended member remains suspended and a terminated member's access does not return. The payload therefore carries NO overlay from/to pair and the type is deliberately absent from MODERATION_ACTION_EVENT_TYPES. Lifecycle-identity. Carries the bounded `filed_via` token (portal | helpline — the two ruled intake surfaces feeding ONE record) plus the appeal and moderation-action ids ONLY. ⛔ The member's GROUNDS OF APPEAL are member-authored free text, live Tier-1 encrypted in member_moderation_appeals.grounds_ciphertext, and MUST NEVER reach this plaintext-JSONB payload (R1).",
    schema: member.moderation.ModerationAppealFiledPayloadSchema,
  },
  'member.moderation.appeal-decided': {
    type: 'member.moderation.appeal-decided',
    description:
      "An appeal DETERMINED (Story 10.22) under Niyamavali §8.8. ⛔ ACTION-LESS EVEN WHEN `allowed`, and this is the load-bearing omission: §8.8 makes an allowed appeal DIRECT that the act be undone, not undo it. The restore is a subsequent, separately-attributed act through the existing moderation write path, carrying its own reason code, its own Decision Note and — from terminated — the Panel-exclusive member.restore_terminated check. An overlay from/to pair here would create a SECOND moderation write path bypassing §8.6's record entirely. Lifecycle-identity. Carries the bounded `outcome` token (upheld | allowed — there is no third `varied` outcome; a lesser sanction is a FRESH moderation act with its own record) plus the appeal and moderation-action ids ONLY. ⛔ The adjudicator's REASONED OUTCOME is free text, lives Tier-1 encrypted in member_moderation_appeals.reasoned_outcome_ciphertext, and MUST NEVER reach this payload; nor may the adjudicator's display-name snapshot, which lives on the record.",
    schema: member.moderation.ModerationAppealDecidedPayloadSchema,
  },
  // ── Story 10.23 — member.restoration_discipline.* (the SECOND governance overlay) ──
  // Lives on the MEMBER's own stream (stream_id = member_id) and moves an independent, event-derived
  // status machine (restoration-discipline/status.ts) — `members.state` is NEVER touched and it folds
  // through memberStateMachine as IDENTITY. ⚠ AUTOMATIC (`actor: 'system'`): unlike the moderation
  // family above, no trustee decides. §3.1 applies, and the CLAUSE ID is the reason — so the payload
  // carries no reason code, no actor and no PII of any kind (D5), and there is no Tier-1 sibling
  // table column anywhere in the instrument.
  // ⚠ There is deliberately NO `…expired` event: expiry is DERIVED at read from `expires_at` (AC4).
  'member.restoration_discipline.imposed': {
    type: 'member.restoration_discipline.imposed',
    description:
      'Restoration lock-in imposed by the §3.1 R7 ladder (Story 10.23, FR-8) — restoration-discipline OVERLAY; lifecycle-identity; AUTOMATIC (actor: system), not a trustee act. Pins BOTH the R7 clause version that supplied lock_in_months and the niy.restoration-discipline.policy version that supplied the counting + concurrency conventions, so a later re-tune never moves an existing member. Expiry is derived from expires_at — there is no expiry event.',
    schema: member.restorationDiscipline.RestorationDisciplineImposedPayloadSchema,
  },
  // ── Story 6.1 — claim.* lifecycle vocabulary (the claim-case state machine) ──
  // Payload schemas live in @twt/domain (packages/domain/src/claim/events.ts). Names
  // are single-dot snake_case — PINNED by the merged Story 3.1 account-frozen overlay
  // (claim.intake_initiated / claim.settled / claim.denied_no_appeal); see that file.
  'claim.intake_initiated': {
    type: 'claim.intake_initiated',
    description:
      'Claim intake initiated → intake_pending (initial); payload carries deceased_member_id (freezes the member account — Story 3.1 overlay seam) + intake_channel (FR-37).',
    schema: claim.ClaimIntakeInitiatedPayloadSchema,
  },
  'claim.intake_converged': {
    type: 'claim.intake_converged',
    description: 'ICP dedup picked the canonical claim → intake_converged (Story 6.4).',
    schema: claim.ClaimIntakeConvergedPayloadSchema,
  },
  'claim.documents_received': {
    type: 'claim.documents_received',
    description: 'Death certificate / documents received → documents_pending (Story 6.5).',
    schema: claim.ClaimDocumentsReceivedPayloadSchema,
  },
  'claim.peer_mesh_pinged': {
    type: 'claim.peer_mesh_pinged',
    description:
      'Peer-mesh verification pinged → verification_in_progress; payload carries the deterministic selection (selected_member_ids + metric_id/version) (Story 6.6).',
    schema: claim.ClaimPeerMeshPingedPayloadSchema,
  },
  'claim.peer_mesh_none_to_ask': {
    type: 'claim.peer_mesh_none_to_ask',
    description:
      'Nobody could be asked about the death (⛔ workplace colleague, ⛔ named person) → verification_in_progress, so the ground inspection carries the claim; payload carries the metric id/version, ⛔ member ids (Story 6.36, SW25).',
    schema: claim.ClaimPeerMeshNoneToAskPayloadSchema,
  },
  'claim.peer_mesh_responded': {
    type: 'claim.peer_mesh_responded',
    description:
      'Peer-mesh response recorded — annotation event; identity transition (state unchanged); carries responder_member_id + response (Story 6.6).',
    schema: claim.ClaimPeerMeshRespondedPayloadSchema,
  },
  'claim.ground_inspection_scheduled': {
    type: 'claim.ground_inspection_scheduled',
    description:
      'Ground inspection ASSIGNMENT scheduled — annotation event; identity (both signals required, state unchanged); carries ground_inspection_id + district + block (Story 6.17 — nullish: the block-level authorization anchor when the assignment carries one, absent on events written before 6.17) + inspector_actor_id + scheduled_at + supersedes_ground_inspection_id (a reschedule back-reference), NO PII (Story 6.7).',
    schema: claim.ClaimGroundInspectionScheduledPayloadSchema,
  },
  'claim.ground_inspection_completed': {
    type: 'claim.ground_inspection_completed',
    description:
      'Ground inspection completed — annotation event (the 22nd claim event); identity transition (state unchanged); carries ground_inspection_id + optional photo_count, NO PII; write-guarded to the inspection window — the claim review window, plus state_trustee_approved while R9-routed — carrying the actual claim state (Story 6.7; Story 6.26 GI3).',
    schema: claim.ClaimGroundInspectionCompletedPayloadSchema,
  },
  'claim.nominee_bank_recorded': {
    type: 'claim.nominee_bank_recorded',
    description:
      'Claim-time nominee bank details recorded — annotation event (the 23rd claim event); identity transition (state unchanged, D2); carries account_ranks_present ([1,2] in v1) + ifsc_validated, NO PII; write-guarded to the pre-adjudication collectable window (Story 6.8).',
    schema: claim.ClaimNomineeBankRecordedPayloadSchema,
  },
  'claim.nominee_name_checked': {
    type: 'claim.nominee_name_checked',
    description:
      "The District Admin recorded the nominee NAME CHECK — annotation event (the 32nd claim event); identity transition (state unchanged, AC3); carries checked_by_actor_display (the acting District Admin's name, SNAPSHOT at the check — staff identity, never resolved at read time) + nominee_declaration_token + per-account {account_rank, account_updated_at, verdict, clerical_reason}, NO MEMBER OR NOMINEE PII (no holder name, no nominee name, no HASH of either, no filer note); write-guarded to verification_in_progress|verifier_review|verifier_approved|reversed|state_trustee_freeze and refused without two live accounts. Ruled by 2026-09-19-226 cl.3/cl.5 — the system NEVER acts on a mismatch, it only records what a named human decided; the AC4 approval gates read this event, nothing else acts on it (Story 6.18).",
    schema: claim.ClaimNomineeNameCheckedPayloadSchema,
  },
  'claim.nominee_determination_recorded': {
    type: 'claim.nominee_determination_recorded',
    description:
      "The District Admin recorded the NOMINEE DETERMINATION — which nominee-declaration versions STAND for this claim against the death-certificate date (2026-09-20-235 Y) — annotation event (the 33rd claim event); identity transition (state unchanged); carries determination_id + supersedes_determination_id + stands_count + discarded_count, NO PII (no certificate date, no nominee name, no hash of either — the Tier-1 date and note live in nominee_determinations). A RECORD, never a verdict: the system never denies on it; the AC5 approval gates read the row (Story 6.20).",
    schema: claim.ClaimNomineeDeterminationRecordedPayloadSchema,
  },
  'claim.nominee_lock_released': {
    type: 'claim.nominee_lock_released',
    description:
      'The nominee-declaration LOCK this claim created was RELEASED on an investigation finding the member INNOCENT (2026-09-21-238 cl.1, the release route) — annotation event (the 34th claim event); identity transition (state unchanged, never a lifecycle state); carries finding_id only, NO PII. Its producer is the fraud-investigation finding of the District Admin (Story 6.22); the release route is from Story 6.20.',
    schema: claim.ClaimNomineeLockReleasedPayloadSchema,
  },
  'claim.fraud_flagged': {
    type: 'claim.fraud_flagged',
    description:
      'The helpline operator FLAGGED this claim for a fraud investigation — it may be about a member who is ALIVE (2026-09-21-238 cl.3, "operator flags") — annotation event (the 38th claim event); identity transition (state unchanged); carries step_id only, NO PII (the note lives encrypted in claim_fraud_investigation_steps). While the flag is open every approval of the claim waits (2026-11-21-477 Q7 A; the gate reads the step rows, not this event) (Story 6.22, 6.22f).',
    schema: claim.ClaimFraudFlaggedPayloadSchema,
  },
  'claim.fraud_flag_closed': {
    type: 'claim.fraud_flag_closed',
    description:
      'The fraud flag on this claim was CLOSED as "the death is real" (2026-11-21-480 F1 A) by a District Admin of the claim\'s district or the Super Admin — or, where the only District Admin of the district raised or re-opened the doubt, a Pariwar Admin (2026-12-25-637 Q2) — annotation event (the 42nd claim event); identity transition (state unchanged). NOT a finding: no one is found innocent or guilty, no lock or freeze changes. Written for the first close and for the second one after a re-open; carries step_id only, NO PII (Story 6.22f).',
    schema: claim.ClaimFraudFlagClosedPayloadSchema,
  },
  'claim.fraud_flag_reopened': {
    type: 'claim.fraud_flag_reopened',
    description:
      'A doubt closed as "the death is real" was OPENED AGAIN, once, before the claim was approved, by a District Admin or the Super Admin who did not close it (2026-12-25-639), so the claim waits again — annotation event (the 43rd claim event); identity transition (state unchanged); carries step_id only, NO PII (Story 6.22f).',
    schema: claim.ClaimFraudFlagReopenedPayloadSchema,
  },
  'claim.member_found_guilty': {
    type: 'claim.member_found_guilty',
    description:
      "The District Admin, having confirmed the member ALIVE, found them GUILTY of taking part in the false report of their own death (2026-09-21-238 cl.4) — annotation event (the 39th claim event); identity transition (state unchanged — a closable claim is closed by a separate claim.closed with trigger fraud_finding_guilty); carries finding_id + deceased_member_id, NO PII. The account-frozen overlay's STICKY freeze: a stream carrying it reads frozen whatever follows it (Story 6.22).",
    schema: claim.ClaimMemberFoundGuiltyPayloadSchema,
  },
  'claim.nominee_disqualified': {
    type: 'claim.nominee_disqualified',
    description:
      'A finding that one NOMINEE took part in a fraud (2026-09-21-240 cl.4; 2026-12-25-649 Q1, Q7), recorded by a District Admin who did not raise the doubt, or the Super Admin — the 44th claim event. From state_trustee_approved it moves the claim back to verifier_approved, to be approved again (DL5); from every other state an identity annotation. Written on the claim the finding was recorded on and on every other claim of the death it moves. NOT a member finding: no lock or freeze changes and no claim is closed. Carries finding_id + nominee_version_id + recorded_on_claim_case_id, NO PII (Story 6.22c).',
    schema: claim.ClaimNomineeDisqualifiedPayloadSchema,
  },
  'claim.nominee_same_person_recorded': {
    type: 'claim.nominee_same_person_recorded',
    description:
      'A District Admin who did not raise the doubt said that another declaration entry names the person already FOUND to have taken part (2026-12-25-649 Q1 (b)), so the finding reaches that entry too — the 45th claim event; the same transition as claim.nominee_disqualified. The system never compares names. Carries step_id + finding_id + nominee_version_id + recorded_on_claim_case_id, NO PII (Story 6.22c).',
    schema: claim.ClaimNomineeSamePersonRecordedPayloadSchema,
  },
  'claim.succession_authorisation_withdrawn': {
    type: 'claim.succession_authorisation_withdrawn',
    description:
      'A Trustee Panel member took back an agreement to pay a person who proved succession, before the cycle commit (2026-12-25-649 Q4 (d) A) — the 46th claim event; the same transition as claim.nominee_disqualified. Carries succession_claim_id + recorded_on_claim_case_id, NO PII (Story 6.22c).',
    schema: claim.ClaimSuccessionAuthorisationWithdrawnPayloadSchema,
  },
  'claim.death_certificate_reviewed': {
    type: 'claim.death_certificate_reviewed',
    description:
      "The District Admin ACCEPTED or REJECTED the claim's current death certificate (2026-09-20-235 Y: only a certificate with a clear date is acceptable; 2026-09-20-236 BB: a rejection asks the family for another without the claim being denied) — annotation event (the 35th claim event); identity transition (state unchanged — a rejection is NEVER a denial); carries review_id + upload_id + verdict + rejection_reason (a code, or null) + supersedes_review_id, NO PII (no date of death, no note — the Tier-1 accepted date and note live in claim_death_certificate_reviews). The approval gates read the review row, not this event (Story 6.21a).",
    schema: claim.ClaimDeathCertificateReviewedPayloadSchema,
  },
  'claim.membership_checked': {
    type: 'claim.membership_checked',
    description:
      "The District Admin RECORDED the claim's membership check before any drive (2026-10-31-424 Q1 (a) C: an identity nobody has checked is checked first, by staff; 2026-10-31-430 Q1 B: staff compare the certificate's date of death with the date the joining fee was paid, and no drive opens if the fee was paid after the death) — annotation event (the 40th claim event); identity transition (state unchanged — a failing check is NEVER a denial, the claim waits); carries check_id + death_certificate_review_id + fee_outcome + identity_required + identity_outcome + identity_reason (a code, or null) + joining_wait_outcome (a code — 'wait_completed' or 'within_wait' — OPTIONAL: absent on events written before Story 6.39b), NO PII (no date of death, no fee date, no joining day, no wait length, no note, no name — the Tier-1 note lives in claim_membership_checks and no date is stored there). The approval gates read the check row, not this event (Story 6.39; the joining-wait half Story 6.39b, 2026-11-28-527).",
    schema: claim.ClaimMembershipCheckedPayloadSchema,
  },
  'claim.fee_bank_date_recorded': {
    type: 'claim.fee_bank_date_recorded',
    description:
      "The Trust's finance officer RECORDED the date the Trust's own bank statement shows a fee arrived, matched to a payment on the member's record by its reference: the joining fee, or (Story 6.39d) a yearly fee entered after the membership had lapsed (2026-11-21-473 Q2 B: staff may use the bank's date when the Trust's own bank statement shows the money arrived before the death; they record that they did, with a reason, and it is audited — built 2026-11-27-510) — annotation event (the 41st claim event); identity transition (state unchanged — it decides nothing; the District Admin's next membership check compares the dates); carries record_id + fee_receipt_id + reason_code + superseded_record_id, NO PII (no bank date, no payment reference, no note, no name — the Tier-1 note lives in claim_fee_bank_dates). The approval gate reads the record row, not this event (Story 6.39a).",
    schema: claim.ClaimFeeBankDateRecordedPayloadSchema,
  },
  'claim.lapse_exception_decided': {
    type: 'claim.lapse_exception_decided',
    description:
      "A TRUSTEE decided about a membership that had lapsed before the death (2026-12-25-644 F3 A: one trustee is enough, to allow an exception or to refuse it; 2026-12-26-656 Q2 A) — annotation event (the 47th claim event); identity transition (state unchanged: the appeal's own review event moves the claim, in the same transaction, and a decision after a spent appeal moves nothing); carries exception_id + membership_check_id + grace_expired_event_id + decision (allowed / refused / check_again), NO PII (no reason code — it can be a fact about a person's health —, no reasons, no proof note, no contact, no date: those live in claim_lapse_exceptions only). The approval gate reads the row, not this event (Story 6.39c).",
    schema: claim.ClaimLapseExceptionDecidedPayloadSchema,
  },
  'claim.dpdpa_consent_recorded': {
    type: 'claim.dpdpa_consent_recorded',
    description:
      'Claim-time DPDPA consent recorded — annotation event (the 24th claim event); identity transition (state unchanged, D6); carries consent_types_granted (the granted subset, always non-empty), NO PII; emitted only when ≥1 grant row was written, write-guarded to the pre-adjudication window (Story 6.9).',
    schema: claim.ClaimDpdpaConsentRecordedPayloadSchema,
  },
  'claim.dpdpa_consent_revoked': {
    type: 'claim.dpdpa_consent_revoked',
    description:
      'Claim-time DPDPA consent revoked — annotation event (the 25th claim event, Story 6.9 code review); identity transition (state unchanged); carries the single consent_type revoked, NO PII, NO revocation reason; allowed at any claim state (AC3).',
    schema: claim.ClaimDpdpaConsentRevokedPayloadSchema,
  },
  'claim.verifier_reviewing': {
    type: 'claim.verifier_reviewing',
    description: 'Verifier console opened review → verifier_review (Story 6.10/6.11).',
    schema: claim.ClaimVerifierReviewingPayloadSchema,
  },
  'claim.verifier_approved': {
    type: 'claim.verifier_approved',
    description: 'Verifier approved → verifier_approved (Story 6.11).',
    schema: claim.ClaimVerifierApprovedPayloadSchema,
  },
  'claim.verifier_denied': {
    type: 'claim.verifier_denied',
    description: 'Verifier denied → denied (Story 6.11).',
    schema: claim.ClaimVerifierDeniedPayloadSchema,
  },
  'claim.verifier_escalated': {
    type: 'claim.verifier_escalated',
    description:
      'Verifier escalated to State Trustee — identity annotation, no lifecycle state (Story 6.11, D-D).',
    schema: claim.ClaimVerifierEscalatedPayloadSchema,
  },
  'claim.verifier_decision_revised': {
    type: 'claim.verifier_decision_revised',
    description:
      'Verifier revised a prior same-outcome decision — identity annotation, not a verdict re-emit (Story 6.11, D-E).',
    schema: claim.ClaimVerifierDecisionRevisedPayloadSchema,
  },
  'claim.shepherd_assigned': {
    type: 'claim.shepherd_assigned',
    description:
      'Human shepherd (District Admin) assigned to the claim — identity annotation, no lifecycle state (the 28th claim event); carries shepherd_actor_id + previous_shepherd_actor_id + assignment_reason + supersedes_assignment_id + district (a reassignment back-reference), NO PII name/phone/WhatsApp; grants no claim.approve (Story 6.12).',
    schema: claim.ClaimShepherdAssignedPayloadSchema,
  },
  'claim.concealment_assessed': {
    type: 'claim.concealment_assessed',
    description:
      'Verifier recorded/revised a concealment-linkage assessment — identity annotation, no lifecycle state (the 30th claim event); flags/routes but NEVER denies (the State Trustee alone decides, Story 6.13/D-B). auditShape only — the tri-state kind + optional Tier-1 note live in claim_concealment_assessments, NEVER in the event (Story 6.15, D-E).',
    schema: claim.ClaimConcealmentAssessedPayloadSchema,
  },
  'claim.state_trustee_frozen': {
    type: 'claim.state_trustee_frozen',
    description: 'Cycle-freeze window opened for this claim → state_trustee_freeze (Story 6.13).',
    schema: claim.ClaimStateTrusteeFrozenPayloadSchema,
  },
  'claim.state_trustee_approved': {
    type: 'claim.state_trustee_approved',
    description:
      'Per-claim trustee vote during open freeze → state_trustee_approved (approved-in-principle, reversible; Story 6.13).',
    schema: claim.ClaimStateTrusteeApprovedPayloadSchema,
  },
  'claim.approved': {
    type: 'claim.approved',
    description:
      'Cycle-freeze bulk-approval commit → approved (the milestone Epic 7 pool-binding + Epic 9 reconciliation key off; Story 6.13).',
    schema: claim.ClaimApprovedPayloadSchema,
  },
  'claim.state_trustee_denied': {
    type: 'claim.state_trustee_denied',
    description: 'State Trustee denied during freeze → denied (Story 6.13).',
    schema: claim.ClaimStateTrusteeDeniedPayloadSchema,
  },
  'claim.r9_outcome': {
    type: 'claim.r9_outcome',
    description:
      'R9 special-case panel outcome finalized → state_trustee_approved (approved) / denied (denied); carries the non-PII tally + rule snapshot only (Story 6.14).',
    schema: claim.ClaimR9OutcomePayloadSchema,
  },
  'claim.appeal_stage1_initiated': {
    type: 'claim.appeal_stage1_initiated',
    description: 'Appeal stage 1 initiated (from denied) → appeal_stage_1 (Story 6.16).',
    schema: claim.ClaimAppealStage1InitiatedPayloadSchema,
  },
  'claim.appeal_stage1_reviewed': {
    type: 'claim.appeal_stage1_reviewed',
    description:
      'Appeal stage 1 reviewed; payload.decision advance → appeal_stage_2, reversed → reversed, upheld → denied (Story 6.16).',
    schema: claim.ClaimAppealStage1ReviewedPayloadSchema,
  },
  'claim.appeal_stage2_initiated': {
    type: 'claim.appeal_stage2_initiated',
    description: 'Appeal stage 2 initiated → appeal_stage_2 (Story 6.16).',
    schema: claim.ClaimAppealStage2InitiatedPayloadSchema,
  },
  'claim.appeal_stage2_reviewed': {
    type: 'claim.appeal_stage2_reviewed',
    description:
      'Appeal stage 2 reviewed (State Trustee panel); payload.decision advance → appeal_stage_3, reversed → reversed, upheld → denied (Story 6.16).',
    schema: claim.ClaimAppealStage2ReviewedPayloadSchema,
  },
  'claim.appeal_stage3_initiated': {
    type: 'claim.appeal_stage3_initiated',
    description: 'Appeal stage 3 initiated → appeal_stage_3 (Story 6.16).',
    schema: claim.ClaimAppealStage3InitiatedPayloadSchema,
  },
  'claim.appeal_stage3_reviewed': {
    type: 'claim.appeal_stage3_reviewed',
    description:
      'Appeal stage 3 reviewed (Trustee discretion, final); payload.decision reversed → reversed, upheld → denied (no advance; Story 6.16).',
    schema: claim.ClaimAppealStage3ReviewedPayloadSchema,
  },
  'claim.reversed': {
    type: 'claim.reversed',
    description:
      'Appeal reversal → the Sahyog Vivran publish hook (Story 6.16, D-A — the 31st claim event). Identity annotation appended in the same tx as an appeal_stageN_reviewed(reversed) transition; designed as the SOLE subscription point for Epic 11b. Carries reversed_at_stage + a NON-PII disposition_category tag; changes no state, does NOT unfreeze the account. 2026-12-26 (Story 6.39c AC13): no public page reads it any more; it stays as a record.',
    schema: claim.ClaimReversedPayloadSchema,
  },
  'claim.settled': {
    type: 'claim.settled',
    description:
      'The claim is finished → settled (terminal); clears the account-frozen overlay. ⚠ NO EMITTER EXISTS: a claim stays `approved` after its drive settles. Not emitted by Story 7.12 on purpose (DL8) — three readers are not ready for it; row 7-15-claim-settled-after-its-drive.',
    schema: claim.ClaimSettledPayloadSchema,
  },
  'claim.denied_no_appeal': {
    type: 'claim.denied_no_appeal',
    description:
      'Appeal window closed/exhausted — claim stays denied (terminal); annotation event that clears the account-frozen overlay (Story 6.16).',
    schema: claim.ClaimDeniedNoAppealPayloadSchema,
  },
  'claim.closed': {
    type: 'claim.closed',
    description:
      'Closed because another claim for the same death was refused on suspicion of a post-death nominee change and its appeal was ALLOWED (Story 6.24a, `2026-10-07-292` RF4 — the 36th claim event; `trigger: suspicion_appeal_allowed`), or because another claim for the same death has its payment committed (Story 6.28 OP4, `2026-10-11-319`; `trigger: death_already_finally_approved`). A TRANSITION from every closable state (all but settled / approved / closed — Story 6.28 OP13 made state_trustee_approved closable) to the terminal `closed`; ⛔ not a denial, ⛔ not appealable, ⛔ never a 6.19c closures row. Story 6.22 (DL13) adds the FRAUD triggers fraud_finding_innocent / fraud_finding_guilty — the investigation of this very claim found the member it names ALIVE: the payload is DISCRIMINATED on trigger (a held trigger requires held_by_claim_case_id; a fraud trigger carries none and carries finding_id). Story 6.22f (`2026-11-21-477` Q8 (a) A): a FRAUD trigger is the key of the filer\'s one text (`claim_suspicion_notices`, purpose closed_member_alive); death_already_finally_approved sends none. Non-PII (held_by_claim_case_id or finding_id + deceased_member_id); clears this stream in the account-frozen overlay — except a stream carrying claim.member_found_guilty, which stays frozen (the sticky freeze).',
    schema: claim.ClaimClosedPayloadSchema,
  },
  // ── Story 7.1 — pool.* lifecycle vocabulary (the pool-object state machine) ──
  // Payload schemas live in @twt/domain (packages/domain/src/pool/events.ts). Names are
  // single-dot snake_case — the merged-registry convention (contrast the epic AC's
  // hyphen/double-dot forms; the `opened_for_contributions` reconciliation is recorded in
  // pool/events.ts "PINNED SEAM" + the Story 7.1 Dev Agent Record).
  'pool.spawned': {
    type: 'pool.spawned',
    description:
      'Pool spawned → spawned (initial; the creation event of the pool stream); payload carries the spawn-snapshot identity (support_category, benefit_mechanism, fixed_amount, pool_index, cycle_id, pool_canonical_identifier) (Story 7.1; emitted by the Story 7.3 spawn saga).',
    schema: pool.PoolSpawnedPayloadSchema,
  },
  'pool.opened_for_contributions': {
    type: 'pool.opened_for_contributions',
    description:
      'Pool opened for contributions → live (the delimiter-reconciled name of the epic AC\'s pool.opened-for-contributions) (Story 7.1). EMITTER: Story 7.12 — alert.mintAndOpenAlert, in the transaction that takes the cycle\'s alert live.',
    schema: pool.PoolOpenedForContributionsPayloadSchema,
  },
  'pool.closed': {
    type: 'pool.closed',
    description:
      'Pool contribution window closed → closed (Story 7.1). EMITTER: Story 7.12 — alert.closeCycleAlert, in the same transaction and at the same instant as alert.closed (the apps/jobs Day-15 sweep).',
    schema: pool.PoolClosedPayloadSchema,
  },
  'pool.settled': {
    type: 'pool.settled',
    description:
      'Every contribution of the pool has been checked against bank records → settled (terminal; the public word is "Verified"). Not a payout: members pay the nominee directly. EMITTER: Story 7.12 — alert.settleCycleIfReconciled, driven by the apps/jobs settle sweep.',
    schema: pool.PoolSettledPayloadSchema,
  },
  // ── Story 7.3 — cycle.* vocabulary (the pool spawn saga's CYCLE-stream events) ──
  // Payload schemas live in @twt/domain (packages/domain/src/pool/cycle-events.ts) — they
  // are appended on the CYCLE stream (stream_id = cycle_id = cycle_freeze_commits.commit_id;
  // there is no `cycles` table). `cycle.frozen` is the single atomic commit-point event the
  // saga emits exactly once (Epic 8 consumes it for the cycle-open trigger);
  // `cycle.spawn.aborted` is a RETRYABLE diagnostic breadcrumb, never a terminal spawn-lock.
  'cycle.spawn.started': {
    type: 'cycle.spawn.started',
    description:
      'The pool-spawn parent job began a fresh plan for this cycle (Story 7.3) — the durable "parent-job-started" audit element AC4 requires; emitted EXACTLY ONCE, in the same tx as the plan, never on the idempotent-replay path.',
    schema: pool.CycleSpawnStartedPayloadSchema,
  },
  'cycle.frozen': {
    type: 'cycle.frozen',
    description:
      'Cycle fully spawned → the atomic commit-point event, emitted EXACTLY ONCE when the last child pool commits (Story 7.3); payload carries pool_count N + pool_ids + pool_canonical_identifiers + the trustee attestation. The event Epic 8 keys the cycle-open trigger off.',
    schema: pool.CycleFrozenPayloadSchema,
  },
  'cycle.spawn.aborted': {
    type: 'cycle.spawn.aborted',
    description:
      'A single pool-spawn attempt failed → a RETRYABLE audit/diagnostic breadcrumb, NOT terminal (Story 7.3); a cycle stream may carry multiple aborted events followed by a successful cycle.frozen. Carries a NON-PII reason string. Never a spawn-lock.',
    schema: pool.CycleSpawnAbortedPayloadSchema,
  },
  // ── Story 8.1 — alert.* vocabulary (the alert lifecycle's own events_log stream) ──
  // Payload schemas live in @twt/domain (packages/domain/src/alert/events.ts) — appended on
  // the ALERT stream (stream_id = alert_id = deriveAlertId(cycle_id); one alert per cycle).
  // These are DOMAIN LIFECYCLE events (the state-machine transitions), NOT the Story 5.1
  // AlertCategory notification payloads (contracts/src/alerts/alert.ts) — Story 8.8 dispatches
  // a notification when it OBSERVES the alert.published lifecycle event (D6). Story 8.1 emitted
  // only frozen/published/live (the cycle-open path); alert.closed's emitter is Story 8.14 and
  // alert.settled's is Story 7.12.
  //
  // ⚠ An owner named here is an ASSERTION NOTHING VERIFIES. `alert.closed` sat in this registry
  // attributed to Story 8.9 for four stories with no emitter anywhere in the repository: 8.1
  // assigned it forward, 8.9's scope table assumed it had already shipped, and five consumers were
  // built on a fact no code could produce. Before trusting an attribution in this file, confirm a
  // producer actually exists (Story 8.14 — recorded there as a process finding).
  'alert.frozen': {
    type: 'alert.frozen',
    description:
      'Cycle-freeze consumed → the alert genesis event (draft → frozen), emitted once when the cycle-open trigger consumes cycle.frozen (Story 8.1); payload copies cycle_id + pariwar_id + pool_count + pool_ids + the trustee attestation from cycle.frozen. First event of the alert stream (stream_id = alert_id).',
    schema: alert.AlertFrozenPayloadSchema,
  },
  'alert.published': {
    type: 'alert.published',
    description:
      'Alert member-visible (frozen → published) (Story 8.1). Carries the AR-18 time_critical signal (true when a cycle_open_sms_bridge degraded-mode declaration is active, AC4). Story 8.8 subscribes to THIS lifecycle event to perform the cycle-open notification fan-out (the FR-23 nudge seam) — it is NOT itself a notification payload.',
    schema: alert.AlertPublishedPayloadSchema,
  },
  'alert.live': {
    type: 'alert.live',
    description:
      'Contribution window open (published → live) (Story 8.1) — the ratified extension of the epic AC (D10); nothing else in Epic 8 fires alert.live, and Story 8.2\'s My Pool card reads a live alert.',
    schema: alert.AlertLivePayloadSchema,
  },
  'alert.closed': {
    type: 'alert.closed',
    description:
      'Contribution window closed (live → closed) at FR-22\'s hard Day-15 boundary. Story 8.1 authored the reducer arm + registered the type; Story 8.14 built the EMITTER (@twt/domain alert.closeCycleAlert, driven by the apps/jobs close-of-cycle sweep — the PRIMARY producer, since a time boundary has nothing to hook post-commit). No more contributions accepted. Carries close_at, the Day-15 instant itself (Story 7.12); occurred_at is when the sweep recorded it. Story 8.9 governs the post-close RECONCILIATION TAIL only; it does not move this boundary.',
    schema: alert.AlertClosedPayloadSchema,
  },
  'alert.settled': {
    type: 'alert.settled',
    description:
      'Every pool of the cycle has been checked → terminal (closed → settled). Story 8.1 authored the reducer arm + registered the type. EMITTER: Story 7.12 — alert.settleCycleIfReconciled (the apps/jobs settle sweep), in the transaction that settles the cycle\'s last pool.',
    schema: alert.AlertSettledPayloadSchema,
  },
  // ── Story 8.4 — contribution.* WRITE vocabulary (the FIRST contribution.* event) ──
  // Payload schema lives in @twt/domain (packages/domain/src/contribution/events.ts) — appended on the
  // ALERT stream (stream_id = alert_id; the alert is 1:1 with the cycle). This is the YELLOW pill: a
  // member's self-attested payment CLAIM, carrying attestation_only:true. It is NOT the Epic-9
  // `contribution.confirmed` (green) flip — green is Epic 9's exclusive producer and is deliberately
  // NOT registered here (the header's "Story 9.x contribution.*" reservation is now the CONFIRMATION
  // side only; 8.4 owns the attestation side).
  'contribution.utr-attested': {
    type: 'contribution.utr-attested',
    description:
      'Member self-attested a UPI payment UTR (the yellow pill) — a member CLAIM only, NOT reconciliation-confirmed (Story 8.4). On the alert stream (stream_id = alert_id); payload carries poolId + memberId + the deterministic tr + the raw utr (Epic 9 primary-matches it) + attestation_only:true (the load-bearing yellow-not-green guard). Idempotent per (member, alert) via the derived tr. NOT the Epic-9 contribution.confirmed flip.',
    schema: contribution.ContributionUtrAttestedPayloadSchema,
  },
  // ── Story 9.3 — reconciliation.* vocabulary (the FIRST two; the bank-statement upload transport) ──
  // Payload schemas live in @twt/domain (packages/domain/src/reconciliation/events.ts) — appended on the
  // POOL stream (stream_id = pool_id, the same stream pool.opened_for_contributions lands on, so the
  // engagement read mirrors resolvePoolOpenAt). A NEW namespace, deliberately NOT contribution.* — a
  // contribution.statement-uploaded would be a fourth contribution.* type and trip Story 8.10's
  // exactly-three-types fence (Decision D6). statement-uploaded is BOTH the audit provenance / metadata
  // row (Decision D2 — object key + counts, never the entries) AND the engagement heartbeat the
  // nominee-console staff-takeover clock resets on.
  'reconciliation.statement-uploaded': {
    type: 'reconciliation.statement-uploaded',
    description:
      'A raw bank statement landed (nominee/staff upload → stored blob) (Story 9.3). Carries poolId + claimCaseId + bankCode + the object key + parsed?/parserVersion + row counts (NOT the entries — Decision D2; the 9.4 matcher re-reads the blob). Serves as the metadata row + audit provenance + the engagement heartbeat (resolveLastEngagedAt resets the staff-takeover day-N clock off its occurred_at).',
    schema: reconciliation.ReconciliationStatementUploadedPayloadSchema,
  },
  'reconciliation.manual_transcription_requested': {
    type: 'reconciliation.manual_transcription_requested',
    description:
      'The "Hum aapke liye padh lenge" fallback (Story 9.3, AC2/AC3): a staff-mediated manual-entry request (24–48h SLA) raised on an unparseable upload or an explicit nominee ask. Carries poolId + claimCaseId + bankCode? + the stored object key? + reason + slaHours + the attribution role — a RESERVED SEAM shaped for the Story 9.8 review queue / Epic-10 helpdesk (no queue render in 9.3, the 9.1 takeover-flag discipline).',
    schema: reconciliation.ReconciliationManualTranscriptionRequestedPayloadSchema,
  },
  // ── Story 9.4 — the reconciliation matcher's verdict + reversal vocabulary ──────────────────────────
  // `contribution.confirmed` (green) + `contribution.reconciliation-mismatch` (red) are the matcher's
  // producers, appended on the ALERT stream (Decision D2). They register their @twt/domain payload schemas
  // HERE directly — the schemas ship STANDALONE (not in CONTRIBUTION_EVENT_PAYLOAD_SCHEMAS), so the Story
  // 8.10 no-ingest fence + 8.4 write-map fence stay green verbatim (AC7). `reconciliation.confirmation-
  // reversed` is the ONLY un-confirm path (Decision D1 — off the contribution.* fence); 9.4 registers it +
  // proves the matcher never emits it, Story 9.8 is the producer.
  'contribution.confirmed': {
    type: 'contribution.confirmed',
    description:
      'The GREEN reconciliation verdict (Story 9.4) — the matcher confirmed a member UTR attestation against an uploaded bank-statement entry. On the ALERT stream (stream_id = alert_id, Decision D2); camelCase payload poolId + memberId (the load-bearing Story 8.3 forward-contract keys) + alertId + utr + confirmedAt + matchProvenance. The sole authority the green pill / contributor list / Yogdaan Bahi green arm read. Monotonic: once fired, only a trustee-attested reconciliation.confirmation-reversed can un-confirm.',
    schema: contribution.ContributionConfirmedPayloadSchema,
  },
  'contribution.reconciliation-mismatch': {
    type: 'contribution.reconciliation-mismatch',
    description:
      'The RED reconciliation verdict (Story 9.4, Decision D5) — a member UTR attestation failed to reconcile (no in-window statement entry / wrong pool / amount mismatch). On the ALERT stream (Decision D2); payload poolId + memberId + alertId + utr + reason-code + the offending bankStatementEntryId (null for no_statement_entry) + detectedAt + matcherRun. Populates the pre-built red passbook arm; Story 9.7/9.8 build the member-facing recovery surface + review queue on top.',
    schema: contribution.ContributionReconciliationMismatchPayloadSchema,
  },
  'reconciliation.confirmation-reversed': {
    type: 'reconciliation.confirmation-reversed',
    description:
      'The compensating REVERSAL event (Story 9.4 registers; Story 9.8 produces) — the ONLY un-confirm path for a prior contribution.confirmed (the monotonic-confirmation invariant, AC5). In the reconciliation.* namespace DELIBERATELY (NOT contribution.*), to stay off the Story 8.10 exactly-three-contribution.*-types fence (Decision D1, the 9.3 D6 precedent). Payload poolId + memberId + alertId + reversedConfirmedEventId + reasonCode + attestedByActorIds (≥1 State-Trustee attestation) + reversedAt. The matcher NEVER emits it (proven structurally in 9.4).',
    schema: reconciliation.ReconciliationConfirmationReversedPayloadSchema,
  },
  // ── Story 9.7 (Decision D2) — the member self-verify screenshot-upload evidence event ────────────────
  // Appended on the ALERT stream (co-located with the mismatch verdict it responds to). A NEW
  // reconciliation.* type (the 9.3 D6 precedent), so Story 8.10's exactly-three-contribution.*-types fence
  // stays green verbatim. PURE EVIDENCE INTAKE (AC4): it records a blob key + the mismatch reference and
  // feeds the Story 9.8 review queue — it NEVER auto-confirms, remaps, un-confirms, or re-runs the matcher.
  'reconciliation.self-verify-screenshot-uploaded': {
    type: 'reconciliation.self-verify-screenshot-uploaded',
    description:
      'A member uploaded a payment screenshot from the Story 9.7 <SelfVerifySurface> recovery path. On the ALERT stream (Decision D2); payload poolId + memberId + alertId + objectKey + mismatchReason (nullable — a "Trouble with UTR?" fallback has no live mismatch) + contentType + uploadedAt. PURE EVIDENCE INTAKE (AC4): the Story 9.8 review-queue input; it changes no reconciliation outcome (no auto-confirm, no remap, no matcher re-run). The member stays red/mismatch until the 9.4 matcher or the 9.8 trustee confirms.',
    schema: reconciliation.ReconciliationSelfVerifyScreenshotUploadedPayloadSchema,
  },
  // ── Story 7.12 — the matcher's "I have finished with this statement" (DL10), on the POOL stream ──────
  'reconciliation.statement-read': {
    type: 'reconciliation.statement-read',
    description:
      'The matcher has finished with one uploaded statement: fetched, its rows saved, every verdict of the pool written (Story 7.12) — or, with `empty`, a file that yielded no rows. On the POOL stream (stream_id = pool_id), one per statement (a read with rows may follow an empty one), no member data. Emitter: the reconciliation matcher worker (apps/jobs) via reconciliation.appendStatementRead. A drive settles only after a statement uploaded at or after its close has one.',
    schema: reconciliation.ReconciliationStatementReadPayloadSchema,
  },
  'reconciliation.statement-read-failed': {
    type: 'reconciliation.statement-read-failed',
    description:
      'The matcher tried one uploaded statement and could not fetch, parse or save it (Story 7.14; 2026-12-26-659). On the POOL stream, at most one per statement per Indian day of `failedAt`; actor null. Two different days make the statement FAILED, which is what lets a person set it aside. Payload poolId + statementEventId + stage + failedAt, NO PII.',
    schema: reconciliation.ReconciliationStatementReadFailedPayloadSchema,
  },
  'reconciliation.statement-set-aside': {
    type: 'reconciliation.statement-set-aside',
    description:
      'A person set aside a statement that keeps failing to be read (Story 7.14; 2026-12-26-652, third dated line). On the POOL stream; actor_id is the person. It no longer holds the drive, is never fetched again, and NEVER counts as the statement from after the close. Payload poolId + statementEventId + reasonCode (one of three) + setAsideAt, NO PII, no free text.',
    schema: reconciliation.ReconciliationStatementSetAsidePayloadSchema,
  },
  // ── Story 7.17 — a statement the system could not read: a list was accepted, or a reviewer closed the request ──
  'reconciliation.statement-transcribed': {
    type: 'reconciliation.statement-transcribed',
    description:
      'A list of deposits that staff added for a statement the system could not read was accepted, by the system or by a second person, and its lines are saved (Story 7.17; 2026-12-27-690, 2026-12-28-692). On the POOL stream, once per statement; actor_id is whoever accepted, or the sender when the system did. It says which days the statement covers and whether it reaches the last day of the drive. The matcher then matches the lines and appends reconciliation.statement-read. Payload counts, days and ids, NO line, NO payment number, NO PII.',
    schema: reconciliation.ReconciliationStatementTranscribedPayloadSchema,
  },
  'reconciliation.transcription-closed': {
    type: 'reconciliation.transcription-closed',
    description:
      'A reviewer closed a request to staff without a list (Story 7.17; 2026-12-27-691 DL9). On the POOL stream; actor_id is the reviewer. The file holds nothing and NEVER counts as the statement from after the close. Payload poolId + statementEventId + reasonCode (one of four) + readStatementEventId (with read_in_another_statement only) + closedAt, NO PII, no free text.',
    schema: reconciliation.ReconciliationTranscriptionClosedPayloadSchema,
  },
  'reconciliation.statement-withdrawn': {
    type: 'reconciliation.statement-withdrawn',
    description:
      'A reviewer withdrew a bank statement that should not have been in the drive (Story 7.16; 2026-12-30-729). On the POOL stream; actor_id is the reviewer. It counts for nothing from then on; its saved lines stay. NO confirmation is taken back by it: one that rested on it goes to a person. Payload poolId + statementEventId + reasonCode (one of three) + withdrawnAt, NO PII, no free text.',
    schema: reconciliation.ReconciliationStatementWithdrawnPayloadSchema,
  },
  // ── Story 9.8 (Decision D1) — the trustee REJECT verdict ─────────────────────────────────────────────
  // The human-triage reject outcome, appended on the ALERT stream (Decision D2). A NEW reconciliation.*
  // type DELIBERATELY (NOT contribution.invalid): a fourth contribution.* type would trip Story 8.10's
  // exactly-three-types fence (the 9.3 D6 / 9.7 D2 precedent). `invalid` is the outcome word, not an event
  // type. Serves as the case-CLOSED marker for the 9.8 open-vs-resolved queue read + the member-notify
  // trigger; changes no derivation arm (the member stays red — red already conveys mismatch/invalid).
  'reconciliation.contribution-rejected': {
    type: 'reconciliation.contribution-rejected',
    description:
      'The trustee REJECT verdict (Story 9.8) — a reviewer determined an open reconciliation case is invalid and could not be confirmed. On the ALERT stream (Decision D2); payload poolId + memberId + alertId + reasonCode (a bounded reject-family machine token) + attestedByActorIds (≥1 trustee attestation) + rejectedAt. The case-closed marker for the review queue + the FR-50 member-notify trigger. Member stays red (no new derivation arm). NOT contribution.invalid — off Story 8.10\'s contribution.* fence (Decision D1).',
    schema: reconciliation.ReconciliationContributionRejectedPayloadSchema,
  },
  // ── Story 10.1 — helpdesk.* vocabulary (the FIFTH event-derived-state primitive's own stream) ──
  // Payload schema lives in @twt/domain (packages/domain/src/helpdesk/events.ts) — appended on the
  // TICKET stream (stream_id = ticket_id; a plain random UUID, no deriveTicketId). This story emits +
  // registers ONLY the genesis `helpdesk.ticket_created` (→ open); the pick-up/awaiting/resolve/close/
  // reopen transition types register with their emitting surface (Story 10.2/10.4 + the auto-close job),
  // exactly the alert.* "author-all-arms, emit-genesis" precedent.
  'helpdesk.ticket_created': {
    type: 'helpdesk.ticket_created',
    description:
      'A helpdesk ticket was created + routed → the ticket genesis event ((none) → open), emitted once by the Story 10.1 create-ticket route (stream_id = ticket_id). Carries the FULL audit-replayable routing snapshot: category/sub_category, the member_scope_context, the routing_policy_version in force at creation, the resolved target_role + target_scope, matched_rule_index, the two SLA due instants, created_via + operator_attribution, the subject (exactly one of member/actor), attachments, and the nullable cross-link refs. ⭐ Story 10.29 ADDED `member_staff_mediation_requested_at` (present-and-nullable): the instant the MEMBER asked for staff-mediated delivery of their data export, recorded at intake — ELEMENT 1 of the ratified three-part gate (`2026-08-14-113` cl.1), which `grantStaffMediatedDelivery` READS instead of accepting a caller-supplied boolean (Decisions `2026-08-15-116` cl.3, `2026-08-15-120` cl.1). ⛔ NOT a new event type — the genesis is unchanged in name and meaning.',
    schema: helpdesk.HelpdeskTicketCreatedPayloadSchema,
  },
  // ── Story 10.4 — the four helpdesk lifecycle TRANSITION types (the responder round-trip) ──
  // Story 10.1 authored the complete 6-state reducer + all transition payload shapes but registered
  // ONLY the genesis. Story 10.4 wires the emitting surfaces (the admin responder console + the member
  // reply-append route) via `projectTicketTransition`, so it registers the four types those surfaces
  // emit. `helpdesk.closed` (the 7-day auto-close sweep) + `helpdesk.reopened` (a member reopen) remain
  // AUTHORED-but-UNREGISTERED — documented seams owned by their future emitting surfaces (the alert.*
  // "author-all-arms, register-with-the-emitter" precedent).
  'helpdesk.picked_up': {
    type: 'helpdesk.picked_up',
    description:
      'A responder picked up a ticket → in_progress (open/reopened → in_progress), emitted by the Story 10.4 admin pick-up route via projectTicketTransition (stream_id = ticket_id). Message-free lifecycle transition (auditShape only).',
    schema: helpdesk.HelpdeskPickedUpPayloadSchema,
  },
  'helpdesk.awaiting_member': {
    type: 'helpdesk.awaiting_member',
    description:
      'A responder replied asking the member for info → awaiting_member (open/in_progress → awaiting_member; the resolution SLA pauses), emitted by the Story 10.4 admin reply route. Carries the staff `message` (the reply round-trip; replayTicketThread surfaces it) — the first message-bearing helpdesk transition.',
    schema: helpdesk.HelpdeskAwaitingMemberPayloadSchema,
  },
  'helpdesk.member_replied': {
    type: 'helpdesk.member_replied',
    description:
      'The member replied from their app → in_progress (awaiting_member → in_progress; the ticket returns to the responder queue), emitted by the Story 10.4 member reply-append route. Carries the member `message`.',
    schema: helpdesk.HelpdeskMemberRepliedPayloadSchema,
  },
  'helpdesk.resolved': {
    type: 'helpdesk.resolved',
    description:
      'A responder resolved a ticket → resolved (in_progress/awaiting_member → resolved), emitted by the Story 10.4 admin resolve route. Carries the staff closing `message` (fires the helpdesk_reply member notification).',
    schema: helpdesk.HelpdeskResolvedPayloadSchema,
  },
  // ── Story 12.1 — module.* vocabulary (the SIXTH event-derived-state primitive's own stream) ──
  // Payload schemas live in @twt/domain (packages/domain/src/marketplace/events.ts) — appended on the
  // MODULE stream (stream_id = module_id; caller-minted, no DB default). Story 12.1 authors the complete
  // reducer and registers ALL five types now, because each one is written by `projectModuleGenesis` /
  // `projectModuleTransition` through a 12.1 command — but ⛔ production caller exists (I6): the wizard,
  // the lead route and the sweep are Stories 12.2 / 12.3 / 12.6. ⚠ An owner named here is an ASSERTION
  // NOTHING VERIFIES until those stories build their emitters.
  'module.authored': {
    type: 'module.authored',
    description:
      '`module.authored` ((none) → draft) on the MODULE stream (stream_id = module_id) (Story 12.1). The genesis: snapshots the WHOLE immutable bilingual manifest (partner, text, filters, window, capacity, lead endpoint + signing-key secret NAME, branding). No production emitter in 12.1 (I6); the emitting surface is 12.2 / 12.3 / 12.6 (unverified until built). Story 12.5b: manifest v2 adds the ROUTE (`lead_route` trust_sends | partner_form, `partner_form_url`); every v1 genesis parses unchanged and reads as trust_sends.',
    schema: marketplace.ModuleAuthoredPayloadSchema,
  },
  'module.scheduled': {
    type: 'module.scheduled',
    description:
      '`module.scheduled` (draft → scheduled) on the MODULE stream (stream_id = module_id) (Story 12.1). Before valid_from. No production emitter in 12.1 (I6); the emitting surface is 12.2 / 12.3 / 12.6 (unverified until built).',
    schema: marketplace.ModuleScheduledPayloadSchema,
  },
  'module.activated': {
    type: 'module.activated',
    description:
      '`module.activated` (draft | scheduled → active) on the MODULE stream (stream_id = module_id) (Story 12.1). Inside [valid_from, valid_until). No production emitter in 12.1 (I6); the emitting surface is 12.2 / 12.3 / 12.6 (unverified until built).',
    schema: marketplace.ModuleActivatedPayloadSchema,
  },
  'module.lead_submitted': {
    type: 'module.lead_submitted',
    description:
      '`module.lead_submitted` (active → active) on the MODULE stream (stream_id = module_id) (Story 12.1). A same-state event that takes one place: lead_id + member_id (lower-case, NO PII) + slots_remaining_after; actor is the member only. No production emitter in 12.1 (I6); the emitting surface is 12.2 / 12.3 / 12.6 (unverified until built).',
    schema: marketplace.ModuleLeadSubmittedPayloadSchema,
  },
  'module.archived': {
    type: 'module.archived',
    description:
      '`module.archived` (draft | scheduled | active → archived) on the MODULE stream (stream_id = module_id) (Story 12.1). Terminal — Story 12.6 QE6 (B) builds no restore (`2026-12-04-552`); carries the archive reason. No production emitter in 12.1 (I6); the emitters since: the admin\'s withdraw (Story 12.2, `trustee_archived`, actor operator) and the 5-minute archive sweep (Story 12.6, `valid_until_reached` / `slot_capacity_exhausted`, actor system).',
    schema: marketplace.ModuleArchivedPayloadSchema,
  },
  // ── Story 13.1 — field_worker.* vocabulary (the SEVENTH event-derived-state primitive's own stream) ──
  // Payload schemas live in @twt/domain (packages/domain/src/field-worker/events.ts) — appended on the FIELD WORKER stream
  // (stream_id = field_worker_id; caller-minted, no DB default). 13.1 authors the complete reducer and registers ALL seven
  // types, each written by `projectFieldWorkerGenesis` / `projectFieldWorkerTransition` through a 13.1 command. Only
  // `field_worker.registered` has a production emitter in 13.1 (the registration route); `field_worker.kyc_completed` and
  // `field_worker.activated` have one in Story 13.1a (the approval route, `POST .../field-workers/:fieldWorkerId/approve`, which
  // writes the two in ONE transaction — built, so these two owners are no longer an assertion); the others' routes are Stories
  // 13.1c / 13.1d — ⚠ an owner named here is an ASSERTION NOTHING VERIFIES until those stories build their emitters.
  'field_worker.registered': {
    type: 'field_worker.registered',
    description:
      '`field_worker.registered` ((none) → pending_kyc) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). The genesis: carries the authorization snapshot (QE18) and the first REPORTING district (QE17). Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1 registration route (POST /api/v1/p/:pariwarId/field-workers).',
    schema: fieldWorker.FieldWorkerRegisteredPayloadSchema,
  },
  'field_worker.kyc_completed': {
    type: 'field_worker.kyc_completed',
    description:
      '`field_worker.kyc_completed` (pending_kyc → pending_kyc) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). A same-state event: the approving officer accepts the identity check done at the interview (QE8; Story 13.1a AD2). Carries the authorization snapshot of the approval (key field_worker.approve — 13.1a AD3). Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1a approval route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/approve), in one transaction with field_worker.activated.',
    schema: fieldWorker.FieldWorkerKycCompletedPayloadSchema,
  },
  'field_worker.activated': {
    type: 'field_worker.activated',
    description:
      '`field_worker.activated` (pending_kyc → active) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). Guarded: identity verification recorded (I5). Activation makes the worker creditable (acceptsNewAttributions). Carries the same authorization snapshot as the kyc_completed before it (Story 13.1a AD3). Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1a approval route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/approve), after field_worker.kyc_completed in the same transaction.',
    schema: fieldWorker.FieldWorkerActivatedPayloadSchema,
  },
  'field_worker.suspended': {
    type: 'field_worker.suspended',
    description:
      '`field_worker.suspended` (active → suspended) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). Carries a neutral suspension reason (QE12) and the verified field_worker.suspend authorization snapshot (Story 13.1c AD3). Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1c suspend route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/suspend).',
    schema: fieldWorker.FieldWorkerSuspendedPayloadSchema,
  },
  'field_worker.reactivated': {
    type: 'field_worker.reactivated',
    description:
      '`field_worker.reactivated` (suspended → active) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). The way back from a suspension; the reason is cleared. Carries the verified field_worker.reactivate authorization snapshot (Story 13.1c AD3). Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1c reactivate route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/reactivate).',
    schema: fieldWorker.FieldWorkerReactivatedPayloadSchema,
  },
  'field_worker.terminated': {
    type: 'field_worker.terminated',
    description:
      '`field_worker.terminated` (pending_kyc | active | suspended → terminated) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). Left only by field_worker.ending_undone (Story 13.1f); carries a termination reason — a neutral one (incl. died, decision 2026-11-07-455) or, from Story 13.6, conduct / fraud_confirmed (decision 2026-12-24-628 QE7 A; the labels ruled 2026-12-24-630 Q6 A), ended_on — the actual last day (QE20), for died the date of death — and the verified field_worker.terminate authorization snapshot (Story 13.1c AD3), and appeal_heard_by — who hears an appeal against this ending, fixed at the act (Story 13.1f AD8; absent on a legacy event, read as trustee_panel). Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1c terminate route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/terminate).',
    schema: fieldWorker.FieldWorkerTerminatedPayloadSchema,
  },
  'field_worker.posted': {
    type: 'field_worker.posted',
    description:
      '`field_worker.posted` (pending_kyc | active | suspended → the same state) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). A move of REPORTING district (QE17): the authorization snapshot (a key of FIELD_WORKER_MOVE_PERMISSION_KEYS — Story 13.1c AD4), both districts and a post reason. Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1c move route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/move, key field_worker.move) and by the Story 13.1d acceptance of a move request (POST /api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId/accept, key field_worker.answer_move_request).',
    schema: fieldWorker.FieldWorkerPostedPayloadSchema,
  },
  'field_worker.ending_undone': {
    type: 'field_worker.ending_undone',
    description:
      '`field_worker.ending_undone` (terminated → the state the ending left: pending_kyc | active | suspended) on the FIELD WORKER stream (stream_id = field_worker_id) (Story 13.1). Story 13.1f (decision 2026-11-16-464 AD2; the Panel\'s 2026-11-07-454 Q1 A): the ONLY event out of terminated — the worker as they were, the same code; the target computed from the stream under the worker lock, the restored suspension reason, the undone ending\'s version, and a cause tied to its key (mistake — field_worker.undo_ending; appeal_allowed — a hear key, with the appeal\'s id; Story 13.3e, decision 2026-12-09-572 QE2 A: appeal_allowed_new_number — field_worker.give_new_number, with the id of the allowed appeal that waited for a new number; that one write also replaces the worker\'s mobile number, which is never in the payload). Human actor only (operator / trustee — QE7); NO PII (I8). Emitted by the Story 13.1f undo route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/undo-ending), by an allowed appeal (POST /api/v1/p/:pariwarId/field-workers/ending-appeals/:appealId/decide), and by the Story 13.3e new-number route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/new-number).',
    schema: fieldWorker.FieldWorkerEndingUndonePayloadSchema,
  },
  // ── Story 13.1d — field_worker_move_request.* vocabulary (a move request between two District Admins, on its OWN stream) ──
  // Payload schemas live in @twt/domain (packages/domain/src/field-worker/move-request-events.ts) — appended on the MOVE REQUEST stream
  // (stream_id = move_request_id; caller-minted), ⛔ the worker's (its projector's head check would refuse the worker's next transition).
  // Written by `projectMoveRequestOpened` / `projectMoveRequestTransition` through a 13.1d command (move-request-commands.ts), or by the
  // supersede inside 13.1c's move / terminate commands.
  'field_worker_move_request.opened': {
    type: 'field_worker_move_request.opened',
    description:
      '`field_worker_move_request.opened` ((none) → pending) on the MOVE REQUEST stream (stream_id = move_request_id) (Story 13.1d). A District Admin of EITHER end asks the other to take on or release a worker: both districts, the opener\'s end, the counterpart, the reason at_worker_request and the verified field_worker.request_move snapshot. NO PII (I6). Emitted by the Story 13.1d open route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/move-requests).',
    schema: fieldWorker.FieldWorkerMoveRequestOpenedPayloadSchema,
  },
  'field_worker_move_request.accepted': {
    type: 'field_worker_move_request.accepted',
    description:
      '`field_worker_move_request.accepted` (pending → accepted) on the MOVE REQUEST stream (stream_id = move_request_id) (Story 13.1d). The counterpart\'s District Admin agrees; the worker was moved FIRST in the same transaction and posted_event_id names that field_worker.posted event. Carries the verified field_worker.answer_move_request snapshot. NO PII (I6). Emitted by the Story 13.1d accept route (POST /api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId/accept).',
    schema: fieldWorker.FieldWorkerMoveRequestAcceptedPayloadSchema,
  },
  'field_worker_move_request.refused': {
    type: 'field_worker_move_request.refused',
    description:
      '`field_worker_move_request.refused` (pending → refused) on the MOVE REQUEST stream (stream_id = move_request_id) (Story 13.1d). The counterpart\'s District Admin refuses with a reason from the fixed list (never free text); the worker stays. Carries the verified field_worker.answer_move_request snapshot. NO PII (I6). Emitted by the Story 13.1d refuse route (POST /api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId/refuse).',
    schema: fieldWorker.FieldWorkerMoveRequestRefusedPayloadSchema,
  },
  'field_worker_move_request.withdrawn': {
    type: 'field_worker_move_request.withdrawn',
    description:
      '`field_worker_move_request.withdrawn` (pending | escalated → withdrawn) on the MOVE REQUEST stream (stream_id = move_request_id) (Story 13.1d). The opener withdraws it. Carries the verified field_worker.request_move snapshot. NO PII (I6). Emitted by the Story 13.1d withdraw route (POST /api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId/withdraw).',
    schema: fieldWorker.FieldWorkerMoveRequestWithdrawnPayloadSchema,
  },
  'field_worker_move_request.escalated': {
    type: 'field_worker_move_request.escalated',
    description:
      '`field_worker_move_request.escalated` (pending → escalated) on the MOVE REQUEST stream (stream_id = move_request_id) (Story 13.1d). SYSTEM actor only (actor_id NULL) — the ONLY automated move-request act, and it never accepts: cause unanswered_7_days (the hourly escalation sweep, apps/jobs field-worker-move-request-escalation) or no_counterpart_officer (the open route, when no other District Admin holds the counterpart district). NO PII (I6).',
    schema: fieldWorker.FieldWorkerMoveRequestEscalatedPayloadSchema,
  },
  'field_worker_move_request.closed': {
    type: 'field_worker_move_request.closed',
    description:
      '`field_worker_move_request.closed` (escalated → closed) on the MOVE REQUEST stream (stream_id = move_request_id) (Story 13.1d). A Pariwar Admin settles an escalated request without a move. Carries the verified field_worker.settle_move_request snapshot. NO PII (I6). Emitted by the Story 13.1d close route (POST /api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId/close).',
    schema: fieldWorker.FieldWorkerMoveRequestClosedPayloadSchema,
  },
  'field_worker_move_request.superseded': {
    type: 'field_worker_move_request.superseded',
    description:
      '`field_worker_move_request.superseded` (pending | escalated → superseded) on the MOVE REQUEST stream (stream_id = move_request_id) (Story 13.1d). A direct move (cause worker_moved, the field_worker.move snapshot) or an ending (cause worker_ended, the field_worker.terminate snapshot) made the request moot, in the same transaction. NO PII (I6). Emitted by the Story 13.1c move and terminate routes (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/move and /terminate).',
    schema: fieldWorker.FieldWorkerMoveRequestSupersededPayloadSchema,
  },
  // ── Story 13.1f — field_worker_ending_appeal.* vocabulary (an appeal against ONE ending, on its OWN stream) ──
  // Payload schemas live in @twt/domain (packages/domain/src/field-worker/ending-appeal-events.ts) — appended on the APPEAL stream
  // (stream_id = appeal_id; caller-minted), ⛔ the worker's. Written by `projectEndingAppealLodged` / `projectEndingAppealTransition`
  // through a 13.1f command, or by the supersede inside the slip's undo.
  'field_worker_ending_appeal.lodged': {
    type: 'field_worker_ending_appeal.lodged',
    description:
      '`field_worker_ending_appeal.lodged` ((none) → open) on the APPEAL stream (stream_id = appeal_id) (Story 13.1f). The HEARER records a worker\'s appeal against one ending (ending_event_version), the hearer fixed at that ending (heard_by), the day and the channel (phone / in_person) — no grounds, no free text; the verified snapshot of the hear key matching heard_by. NO PII (I6). Emitted by the Story 13.1f lodge route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/ending-appeals).',
    schema: fieldWorker.FieldWorkerEndingAppealLodgedPayloadSchema,
  },
  'field_worker_ending_appeal.allowed': {
    type: 'field_worker_ending_appeal.allowed',
    description:
      '`field_worker_ending_appeal.allowed` (open → allowed) on the APPEAL stream (stream_id = appeal_id) (Story 13.1f). The hearer allows it; the worker\'s field_worker.ending_undone (cause appeal_allowed) was written FIRST in the same transaction and undone_event_id names it — OR (Story 13.3e, the Panel\'s 2026-12-09-571 item 2; decision 2026-12-09-572 QE1 A) the worker\'s number now belongs to a member: nothing about the worker changes, undone_event_id is null and restore is awaits_new_number (restore absent on every earlier event = restored). The verified snapshot of the hear key matching heard_by. NO PII (I6). Emitted by the Story 13.1f decide route (POST /api/v1/p/:pariwarId/field-workers/ending-appeals/:appealId/decide, outcome allowed).',
    schema: fieldWorker.FieldWorkerEndingAppealAllowedPayloadSchema,
  },
  'field_worker_ending_appeal.refused': {
    type: 'field_worker_ending_appeal.refused',
    description:
      '`field_worker_ending_appeal.refused` (open → refused) on the APPEAL stream (stream_id = appeal_id) (Story 13.1f). The hearer refuses it; the worker stays ended. The verified snapshot of the hear key matching heard_by. NO PII (I6). Emitted by the Story 13.1f decide route (POST /api/v1/p/:pariwarId/field-workers/ending-appeals/:appealId/decide, outcome refused).',
    schema: fieldWorker.FieldWorkerEndingAppealRefusedPayloadSchema,
  },
  'field_worker_ending_appeal.withdrawn': {
    type: 'field_worker_ending_appeal.withdrawn',
    description:
      '`field_worker_ending_appeal.withdrawn` (open → withdrawn) on the APPEAL stream (stream_id = appeal_id) (Story 13.1f). The worker withdrew it and the hearer records that; it counts for nothing. The verified snapshot of the hear key matching heard_by. NO PII (I6). Emitted by the Story 13.1f withdraw route (POST /api/v1/p/:pariwarId/field-workers/ending-appeals/:appealId/withdraw).',
    schema: fieldWorker.FieldWorkerEndingAppealWithdrawnPayloadSchema,
  },
  'field_worker_ending_appeal.superseded': {
    type: 'field_worker_ending_appeal.superseded',
    description:
      '`field_worker_ending_appeal.superseded` (open → superseded) on the APPEAL stream (stream_id = appeal_id) (Story 13.1f). A slip\'s undo restored the worker, so the open appeal is no longer needed; written in the undo\'s transaction with its verified field_worker.undo_ending snapshot and undone_event_id. NO PII (I6). Emitted by the Story 13.1f undo route (POST /api/v1/p/:pariwarId/field-workers/:fieldWorkerId/undo-ending).',
    schema: fieldWorker.FieldWorkerEndingAppealSupersededPayloadSchema,
  },
  // ── Story 13.3c — field_worker_visit.* vocabulary (a field worker's OWN visit plan, on the visit's OWN stream — C1) ──
  'field_worker_visit.planned': {
    type: 'field_worker_visit.planned',
    description:
      '`field_worker_visit.planned` ((none) → planned) on the VISIT stream (stream_id = visit_id) (Story 13.3c). A field worker plans their OWN visit: the IST date (within the next 90 days), one of four kinds, the people expected (0–999) and their district copied at planning time. Closed fields only — no place, name or free text (I1). NO PII (I6). Read by the worker alone (I8). Emitted by the Story 13.3c plan route (POST /api/v1/field-worker/me/visits).',
    schema: fieldWorker.FieldWorkerVisitPlannedPayloadSchema,
  },
  'field_worker_visit.changed': {
    type: 'field_worker_visit.changed',
    description:
      '`field_worker_visit.changed` (planned → planned) on the VISIT stream (stream_id = visit_id) (Story 13.3c). The worker changes their own visit: the new IST date (within the window), kind and people expected, all three sent. Closed fields only (I1). NO PII (I6). Read by the worker alone (I8). Emitted by the Story 13.3c change route (POST /api/v1/field-worker/me/visits/:visitId/change).',
    schema: fieldWorker.FieldWorkerVisitChangedPayloadSchema,
  },
  'field_worker_visit.completed': {
    type: 'field_worker_visit.completed',
    description:
      '`field_worker_visit.completed` (planned → done) on the VISIT stream (stream_id = visit_id) (Story 13.3c). The worker marks their own visit done, on or after its date, with the people met (0–999). Closed fields only (I1). NO PII (I6). Read by the worker alone (I8). Emitted by the Story 13.3c complete route (POST /api/v1/field-worker/me/visits/:visitId/complete).',
    schema: fieldWorker.FieldWorkerVisitCompletedPayloadSchema,
  },
  'field_worker_visit.cancelled': {
    type: 'field_worker_visit.cancelled',
    description:
      '`field_worker_visit.cancelled` (planned → cancelled) on the VISIT stream (stream_id = visit_id) (Story 13.3c). The worker cancels their own visit. NO PII (I6). Read by the worker alone (I8). Emitted by the Story 13.3c cancel route (POST /api/v1/field-worker/me/visits/:visitId/cancel).',
    schema: fieldWorker.FieldWorkerVisitCancelledPayloadSchema,
  },
  // ── Story 14.1 — disaster.* (the disaster window's own stream, stream_id = window_id; Decision `2026-12-15-594` item 8) ──
  'disaster.declared': {
    type: 'disaster.declared',
    description:
      '`disaster.declared` on the DISASTER WINDOW stream (stream_id = window_id) (Story 14.1). A disaster window became ACTIVE on a recorded decision: a second, DIFFERENT Pariwar Admin account confirmed the proposal (two account ids, ⛔ two people), resting on a live Trustee Panel decision recorded by one trustee account and confirmed by another (Story 14.1a — PQ4 B). Carries the label, effective_from, expires_at, the monthly claim cap, both signers, the windows it superseded and (Story 14.1a, additive) the decision_id. ⛔ Money; the window can only HOLD BACK a committable claim at the cycle-freeze commit. Consumers decide "active?" from getActiveDisasterWindow(at), ⛔ this stream. Emitted by the Story 14.1 confirm route (POST /api/v1/p/:pariwarId/admin/disaster-windows/:windowId/confirm).',
    schema: disasterWindow.DisasterDeclaredPayloadSchema,
  },
  'disaster.ended': {
    type: 'disaster.ended',
    description:
      '`disaster.ended` on the DISASTER WINDOW stream (stream_id = window_id) (Story 14.1). A window\'s end was set or moved earlier: `ended_early` (Story 14.1a: TWO different Pariwar Admin accounts — one proposed the end with a reason, `end_proposed_by`; the other confirmed it, `ended_by`), `superseded` (a successor confirmed; `ended_at` may be in the FUTURE) or `expired` (closed at its expires_at by the next confirm or end confirmation — ARRIVAL ⛔ the instant). The stream\'s last disaster.ended is the one in force. Emitted by the Story 14.1 confirm route (POST …/disaster-windows/:windowId/confirm) and the Story 14.1a end confirmation (POST …/disaster-windows/end-proposals/:proposalId/confirm).',
    schema: disasterWindow.DisasterEndedPayloadSchema,
  },
} as const satisfies Readonly<Record<string, EventTypeRegistryEntry>>;
