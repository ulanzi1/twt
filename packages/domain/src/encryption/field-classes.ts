// Member PII field-class + namespace constants — RELOCATED here by Story 8.8 (Task 1).
//
// These constants were declared in `apps/api/src/context.ts` and consumed by the apps/api crypto
// helpers. Story 8.8 (the stack's first live `dispatch()` fan-out) runs those same helpers from
// `apps/jobs`, which CANNOT import `apps/api` — `apps/api` already depends on `@twt/jobs`
// (apps/api/package.json), so the reverse edge is a turbo cycle. The encryption CONTEXT a field is
// written under must be byte-identical to the context it is read under, so a by-value duplicate in
// `apps/jobs` would be a silent-drift hazard on Tier-1 PII (contrast `apps/jobs/src/deps.ts`, where a
// by-value parallel was genuinely forced because KMS *construction* reads process env).
//
// `apps/api/src/context.ts` RE-EXPORTS every constant below, so no apps/api call site changed. This
// module is the single authority; do not re-declare these values anywhere.

/**
 * The fixed namespace the admin-identity blind index + Tier-1 encryption context key on. Admin
 * identity is GLOBAL, not Pariwar-scoped (Reconciliation R2) — login runs before any
 * `app.pariwar_id` is set — but the encryption substrate's `blindIndex`/`EncryptionContext` require a
 * `pariwarId` namespace. The admin family binds to the nil-UUID sentinel so admin blind indexes are
 * stable + never collide with a real tenant's. Recorded in ADR-0009.
 */
export const ADMIN_GLOBAL_NAMESPACE = '00000000-0000-0000-0000-000000000000';

/**
 * The fixed namespace the member mobile-number blind index + Tier-1 encryption context key on (Story
 * 3.2, Task 1 + Reconciliation R2). Member login runs BEFORE `app.pariwar_id` is known — the person
 * types a mobile and we don't yet know which Pariwar(s) they belong to — so (mirroring the
 * admin-email pattern) the mobile blind index is computed under this fixed nil-style sentinel, NOT a
 * real tenant. It MUST be distinct from {@link ADMIN_GLOBAL_NAMESPACE} (…000) so a numeric admin
 * email and a mobile can never collide on the same blind index.
 */
export const MEMBER_IDENTITY_NAMESPACE = '00000000-0000-0000-0000-000000000001';

/** Field-class namespace for the member mobile blind index (HMAC input prefix). */
export const MEMBER_MOBILE_FIELD_CLASS = 'member_mobile';

/**
 * Field-class namespace for the member KYC-profile Tier-1 envelope (Story 3.3b). Unlike the
 * admin-email / member-mobile families (which key on a fixed global sentinel because their lookup runs
 * pre-scope), the KYC profile is a TENANT table — its encryption context keys on the member's REAL
 * `pariwarId`. Matches the `piiColumn(…, 'member_kyc')` field-class annotation on the
 * `member_kyc_profiles` Tier-1 columns.
 */
export const MEMBER_KYC_FIELD_CLASS = 'member_kyc';

/**
 * Field-class namespace for the push DEVICE-TOKEN Tier-1 envelope + blind index (Story 5.2). Device
 * tokens are Tier-1 PII (architecture §3.4 L1937). Unlike the admin-email / member-mobile families
 * (fixed global sentinel because their lookup runs pre-scope), `member_device_tokens` is a TENANT
 * table — its encryption context keys on the owning principal's `pariwar_id` (a member's REAL
 * Pariwar; for an ADMIN principal, the {@link ADMIN_GLOBAL_NAMESPACE} nil-UUID sentinel, matching the
 * admin-identity family). The write (registration route) + the read (delivery resolver) MUST bind the
 * SAME (pariwarId, fieldClass) — a mismatched context throws at decrypt time rather than silently
 * succeeding.
 */
export const MEMBER_DEVICE_TOKEN_FIELD_CLASS = 'member_device_token';

/**
 * Field-class namespace for the member NOMINEE Tier-1 envelope (Story 3.4) — RELOCATED here by Story 6.19b (Task 4).
 * `member_nominees` / `member_nominee_versions` are TENANT tables — the context keys on the member's REAL
 * `pariwarId`. Matches the `piiColumn(1, 'member_nominee')` annotation. ⭐ Relocated because 6.19b's correction
 * reminders decrypt a nominee version's `mobile_ciphertext` in `apps/jobs`, which cannot import `apps/api` (the
 * 8.8 precedent above); `apps/api/src/context.ts` re-exports it, so ⛔ no apps/api call site changed.
 */
export const MEMBER_NOMINEE_FIELD_CLASS = 'member_nominee';

/**
 * The claim CONTACT RECORD Tier-1 field class (Story 6.19a, D5) — RELOCATED here by Story 6.19b (Task 4), for the
 * same reason: the reminder job decrypts the claimant block's mobile. Keys on the claim's REAL `pariwarId`; matches
 * `piiColumn(1, 'claim_contact')`. `apps/api/src/context.ts` re-exports it.
 */
export const CLAIM_CONTACT_FIELD_CLASS = 'claim_contact';

/**
 * ⭐ NEW (Story 6.19b, AC3; `2026-09-29-271` §1) — the keyed-hash class of the E.164 number a correction SMS went to
 * (`claim_correction_reminders.recipient_number_hash`), bound to the claim's REAL `pariwarId`. It lets 6.19c's
 * "reached" (D22) compare an accept against the person's CURRENT number without ever storing a number.
 * ⛔ DELIBERATELY ⛔ NOT `MEMBER_MOBILE_FIELD_CLASS` under `MEMBER_IDENTITY_NAMESPACE`: that hash IS
 * `member_identities.mobile_blind_index`, the login key — using it here would make every reminder row joinable to a
 * member's identity. A distinct class under a real tenant keeps the two hash spaces disjoint.
 */
export const CLAIM_CONTACT_MOBILE_FIELD_CLASS = 'claim_contact_mobile';

/**
 * ⭐ NEW (Story 6.26a, GI5; `2026-10-06-282`, amended by `-283` A6 / `-284` E2) — the keyed-hash class of a date of
 * death (`YYYY-MM-DD`), bound to the claim's REAL `pariwarId`. It indexes BOTH the inspector's recorded date
 * (`claim_ground_inspections.death_date_index`, 6.26a) and the District Admin's accepted certificate date
 * (`claim_death_certificate_reviews.accepted_date_index`, 6.26b), so Story 6.26b's warning module compares the two
 * dates without a decrypt (6.23a invariant 7). ⚠ ONE class for both tables — a second literal would make every
 * comparison "differs" and warn every claim (6.26a Trap 2). ⛔ Never re-declare it.
 */
export const DEATH_DATE_INDEX_FIELD_CLASS = 'death_date';

/**
 * ⭐ NEW (Story 6.32, `2026-10-28-413` IQ4) — the keyed-hash class of ONE option code of a health answer (the cause, the
 * illness), bound to the claim's REAL `pariwarId`. The hashed value is `${claimCaseId}|${questionKey}|${code}`
 * (`questionnaires.answerCodeIndexInputs`) — the claim case id and the key are IN it, so equal answers on two claims hash
 * DIFFERENTLY (unlike the date index, which is deliberately cross-claim). It indexes BOTH the neighbours' answers
 * (`claim_peer_mesh_reply_answers.value_code_indexes`) and the family's at the inspection
 * (`claim_ground_inspection_answers.value_code_indexes`), so the inspector's discrepancy compares ③ / ④ without a decrypt.
 * ⚠ ONE literal (TR3) — a second would make every overlap empty and prompt EVERY visit with a ③ difference. ⛔ Never
 * re-declare it, and ⛔ no by-value twin (a grep pin, Story 6.32 AC5).
 */
export const ANSWER_CODE_INDEX_FIELD_CLASS = 'answer_code';

/**
 * ⭐ NEW (Story 11b.4, MA5 / MA15) — the family memorial's Tier-1 field class: the family's words, the photo's alt text
 * (`memorial_submissions`) and the reviewer's internal notes (`memorial_review_decisions`, `memorial_withdrawals`). Keys
 * on the deceased member's REAL `pariwarId`; matches `piiColumn(1, MEMORIAL_FIELD_CLASS)`. Declared ONCE here — the
 * API's `memorial-crypto.ts` and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const MEMORIAL_FIELD_CLASS = 'memorial';

/**
 * ⭐ NEW (Story 6.22, DL1 / DL15) — the fraud investigation's Tier-1 field class: the helpline operator's flag note and
 * the District Admin's finding note (`claim_fraud_investigation_steps.note_ciphertext`). Keys on the claim's REAL
 * `pariwarId`; matches `piiColumn(1, CLAIM_FRAUD_INVESTIGATION_FIELD_CLASS)`. Declared ONCE here — the API's handlers
 * (through `apps/api/src/context.ts`'s re-export) and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const CLAIM_FRAUD_INVESTIGATION_FIELD_CLASS = 'claim_fraud_investigation';

/**
 * ⭐ NEW (Story 6.22c, DL2) — a NOMINEE investigation's Tier-1 field class: every step's note and the reason read out to the person found
 * (`claim_nominee_investigation_steps.note_ciphertext`, `.told_reason_ciphertext`). Keys on the claim's REAL `pariwarId`. Declared ONCE
 * here — the API's handlers and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS = 'claim_nominee_investigation';

/**
 * ⭐ NEW (Story 6.22c, DL8) — the Tier-1 class of a person recorded for a payment on proof of succession: their name, mobile and address, every
 * note and the line read out to them (`claim_succession_claims`), and the storage key of each paper (`claim_succession_proofs`). ⚠ A NON-member's
 * data. Keys on the claim's REAL `pariwarId`. Declared ONCE here. ⛔ Never re-declare it.
 */
export const CLAIM_SUCCESSION_FIELD_CLASS = 'claim_succession';

/**
 * ⭐ NEW (Story 6.43, DL2) — what a FAMILY writes and sends with its review: the text (`claim_appeal_statements`) and the storage keys of each paper, the one
 * that opens and the one still to delete after a darkening (`claim_appeal_papers`). ⚠ Often about people who are ⛔ members. Keys on the claim's REAL
 * `pariwarId`. Declared ONCE here — the API and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const CLAIM_APPEAL_FAMILY_FIELD_CLASS = 'claim_appeal_family';

/**
 * ⭐ NEW (Story 6.22d, DL1) — the fraud register BAN's Tier-1 field class: the reasons written at each ban step (the Pariwar
 * Admin's referral, the trustee's imposition or decline, the Super Admin's lift — `fraud_register_ban_steps.rationale_ciphertext`).
 * Keys on the ban's ORIGIN `pariwarId` (every step is written there); matches `piiColumn(1, FRAUD_REGISTER_BAN_FIELD_CLASS)`.
 * Declared ONCE here — the API's handlers and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const FRAUD_REGISTER_BAN_FIELD_CLASS = 'fraud_register_ban';

/**
 * ⭐ NEW (Story 6.39, DL1 / DL14) — the membership check's Tier-1 field class: the District Admin's optional note
 * (`claim_membership_checks.note_ciphertext`). Keys on the claim's REAL `pariwarId`; matches
 * `piiColumn(1, CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS)`. Declared ONCE here — the API's handlers (through
 * `apps/api/src/context.ts`'s re-export) and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const CLAIM_MEMBERSHIP_CHECK_FIELD_CLASS = 'claim_membership_check';

/**
 * ⭐ NEW (Story 6.39c, DL11 / DL11a) — a trustee's decision on a lapse: their written reasons and the note of the proof seen
 * (`claim_lapse_exceptions.exception_reasons_ciphertext`, `.exception_proof_ciphertext`). Keys on the claim's REAL `pariwarId`; matches
 * `piiColumn(1, CLAIM_LAPSE_EXCEPTION_FIELD_CLASS)`. Declared ONCE here — the API's handlers (through `apps/api/src/context.ts`'s
 * re-export) and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const CLAIM_LAPSE_EXCEPTION_FIELD_CLASS = 'claim_lapse_exception';

/**
 * ⭐ NEW (Story 6.39a, DL1) — the bank-date record's Tier-1 field class: the finance officer's REQUIRED note (which
 * statement, which line, what was seen — `claim_fee_bank_dates.note_ciphertext`). Keys on the claim's REAL `pariwarId`;
 * matches `piiColumn(1, CLAIM_FEE_BANK_DATE_FIELD_CLASS)`. Declared ONCE here — the API's handlers (through
 * `apps/api/src/context.ts`'s re-export) and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const CLAIM_FEE_BANK_DATE_FIELD_CLASS = 'claim_fee_bank_date';

/**
 * ⭐ NEW (Story 3.13, DL1 / DL14) — the identity check's Tier-1 field class: the staff member's note on checking a
 * typed-in identity in life (`member_identity_validations.note_ciphertext`; required when `not_confirmed`). Keys on the
 * member's REAL `pariwarId`; matches `piiColumn(1, MEMBER_IDENTITY_VALIDATION_FIELD_CLASS)`. Declared ONCE here — the
 * API's handlers and `anonymizeMember`'s scrub both bind it. ⛔ Never re-declare it.
 */
export const MEMBER_IDENTITY_VALIDATION_FIELD_CLASS = 'member_identity_validation';

/**
 * ⭐ NEW (Story 3.16, DL6) — the Tier-1 class of an uploaded identity photo's OBJECT KEY
 * (`member_identity_documents.storage_object_key_ciphertext`). The image itself is in its own bucket under the provider's
 * at-rest encryption (O2, `-532`); the key that finds it is Tier-1. Keys on the member's REAL `pariwarId`; matches
 * `piiColumn(1, MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS)`. Declared ONCE here. ⛔ Never re-declare it.
 */
export const MEMBER_IDENTITY_DOCUMENT_FIELD_CLASS = 'member_identity_document';

/**
 * ⭐ NEW (Story 12.5, `2026-11-21-483` QE11 (A)) — the Tier-1 class of a partner LEAD's sealed member fields
 * (`marketplace_lead_handoffs.member_fields_ciphertext`): ONE envelope of the canonical JSON `{ version, nonce, full_name, mobile,
 * district, preferred_language }`, keyed on the lead's REAL `pariwarId` with `rowKey = lead_id`, so a sealed string cannot be opened
 * as another lead's. Sealed by `marketplace.sealLeadMemberFields` (12.3's caller, in `apps/api`) and opened by the lead-handoff sweep
 * in `apps/jobs` — the two apps cannot share a by-value copy (the 8.8 precedent above), hence here. ⛔ Never re-declare it.
 */
export const MODULE_LEAD_FIELDS_FIELD_CLASS = 'module_lead_fields';

/**
 * Envelope-encryption + blind-index key material for the member PII families. Structurally identical
 * to `apps/api`'s `EncryptionDeps` and `apps/jobs`'s `JobsEncryptionDeps` (both are
 * `{ kms, kekRef, hmacKeyRef }` over these same domain types), so BOTH apps pass their own bundle
 * here without an adapter and without a new abstraction.
 */
export interface FieldCryptoDeps {
  readonly kms: import('./kms-provider.js').KmsProvider;
  readonly kekRef: import('./kms-provider.js').KmsKeyRef;
  readonly hmacKeyRef: import('./kms-provider.js').KmsKeyRef;
}

/**
 * ⭐ NEW (Story 13.1, QE4) — the FIELD WORKER's Tier-1 field class: the worker's name and mobile
 * (`field_workers.name_ciphertext`, `field_workers.mobile_ciphertext`). Keys on the worker's REAL `pariwarId`; matches
 * `piiColumn(1, FIELD_WORKER_FIELD_CLASS)`. A field worker is ⛔ a member, so this is ⛔ any member class. Declared ONCE
 * here; `apps/api/src/context.ts` re-exports it. ⛔ Never re-declare it.
 */
export const FIELD_WORKER_FIELD_CLASS = 'field_worker';

/**
 * ⭐ NEW (Story 13.1, QE4) — the keyed-hash class of a field worker's NORMALISED E.164 mobile
 * (`field_workers.mobile_blind_index`, the one-live-worker-per-mobile-per-Pariwar index), bound to the worker's REAL
 * `pariwarId`. ⛔ DELIBERATELY ⛔ NOT `MEMBER_MOBILE_FIELD_CLASS` under `MEMBER_IDENTITY_NAMESPACE`: that hash IS
 * `member_identities.mobile_blind_index`, the member login key — using it here would make every worker row joinable to a
 * member's login. A distinct class under a real tenant keeps the two hash spaces disjoint (the
 * `CLAIM_CONTACT_MOBILE_FIELD_CLASS` precedent). ⛔ Never re-declare it.
 */
export const FIELD_WORKER_MOBILE_FIELD_CLASS = 'field_worker_mobile';

/**
 * ⭐ NEW (Story 13.3a, `2026-12-06-554` item 5 as amended by `2026-12-07-557`) — the keyed-hash class of a field worker's
 * LOGIN index (`field_worker_login_index.blind_index`): the worker's NORMALISED E.164 mobile, found at sign-in BEFORE any
 * Pariwar is known. ⛔ `FIELD_WORKER_MOBILE_FIELD_CLASS` (that one is bound to the worker's REAL Pariwar and cannot be looked
 * up without one) and ⛔ `MEMBER_MOBILE_FIELD_CLASS` (the member login key). Always hashed under
 * {@link FIELD_WORKER_LOGIN_NAMESPACE}. ⛔ Never re-declare it.
 */
export const FIELD_WORKER_LOGIN_FIELD_CLASS = 'field_worker_login';

/**
 * ⭐ NEW (Story 13.3a) — the FIXED namespace the field-worker LOGIN hash is bound to (the member-login pattern: sign-in runs
 * before any Pariwar is known). `…0002` collides with ⛔ namespace constant: `…0000` is {@link ADMIN_GLOBAL_NAMESPACE},
 * `…0001` is {@link MEMBER_IDENTITY_NAMESPACE}; no other NAMESPACE constant uses `…0002` (the same uuid also appears as a plain test
 * fixture id in `packages/contracts/tests/` and `packages/domain/tests/contribution/intent.test.ts` — grep it before adding another
 * namespace). ⚠ Because it is fixed, one number registered in two Pariwars has the SAME login hash in both (cross-Pariwar linkable —
 * the per-Pariwar hash is not); to be restated at roster Row 53 (a) when Story 13.3a lands (its Task 9.1) — until then the record is
 * only the story's own text. A caller can NEVER pass a Pariwar into this hash: the helpers (`field-worker-login.ts`) set it inside.
 */
export const FIELD_WORKER_LOGIN_NAMESPACE = '00000000-0000-0000-0000-000000000002';

/**
 * ⭐ Story 6.22f (H3, AC10) — a re-file confirmation's NOTE (`claim_refile_confirmations.note_ciphertext`). 6.19c declared the value in the
 * API; it moves HERE because the erasure (`member/anonymize.ts`) now replaces the note under the same class. ⛔ Never re-declare it.
 */
export const CLAIM_REFILE_CONFIRMATION_FIELD_CLASS = 'claim_refile_confirmation';

/**
 * ⭐ Story 7.19 (AC11) — the password a family gave for its bank's locked statement file (`statement_file_passwords.password_ciphertext`).
 * Keys on the drive's REAL `pariwarId`; matches `piiColumn(1, STATEMENT_PASSWORD_FIELD_CLASS)`. The API writes it and `apps/jobs` reads it
 * again, both through `reconciliation/statement-passwords.ts`. ⛔ Never re-declare it.
 */
export const STATEMENT_PASSWORD_FIELD_CLASS = 'statement_password';

/**
 * ⭐ Story 13.9 (`2026-12-26-661` QE4 A) — what a field worker typed for a person who is NOT a member (`registration_drafts.*_ciphertext`), and
 * the two values a refusal keeps (`registration_draft_refusals`). Keys on the REAL `pariwarId` AND on the draft (`rowKey = draft_id`), so one
 * draft's ciphertext cannot be read as another's. ⛔ A member class: a draft is never a member's data until the person sends it themselves.
 * Its one writer and reader: `registration-draft/crypto.ts`. ⛔ Never re-declare it.
 */
export const REGISTRATION_DRAFT_FIELD_CLASS = 'registration_draft';
