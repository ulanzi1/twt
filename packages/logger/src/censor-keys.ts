// The redaction list — ADR-0050 contract 1.3 (Story 14.7a, DL4 A): "A redaction list covering every Tier-1 and
// Tier-2 field (architecture §2.7) applied by the logger". Source: architecture §2.7 (Tier 1: mobile, email,
// Aadhaar number, DOB, address, nominee bank account, nominee IFSC, medical disclosures; Tier 2: eHRMS ID,
// member name) + every `piiColumn(` / `*_hash` / `*_blind_index` column in `packages/domain/src/schema`
// (the AC7 derivation test, `tests/censor-derivation.test.ts`, fails when a new column's stem is not here or in
// `CENSOR_DERIVATION_EXCEPTIONS`) + credentials.
//
// MATCHING (DL4 A — ⛔ substring): a key is normalised (lower-case, `_` and `-` removed). It is censored when the
// normalised key EQUALS an entry of `CENSOR_KEYS`, or equals an entry of `CENSOR_KEYS` / `CENSOR_STORED_FORM_STEMS`
// followed by one of `STORED_FORM_SUFFIXES`. `text` must never hit `context`; `note` must never hit `noteId`.

/** Keys censored as BARE keys and in their stored forms (`mobile`, `mobileHash`, `mobile_blind_index`, …). */
export const CENSOR_KEYS: readonly string[] = [
  // ── Tier 1 (architecture §2.7) — contact
  'mobile', // tier 1
  'mobilenumber', // tier 1
  'phone', // tier 1
  'phonenumber', // tier 1
  'msisdn', // tier 1
  'recipientnumber', // tier 1 (the number a message is sent to — `recipient_number_hash`)
  'claimantmobile', // tier 1 (`claim_contacts`)
  'subjectmobile', // tier 2 (`fraud_register_bans.subject_mobile_blind_index` — the banned person's mobile blind index; Story 6.22d)
  'proposedmobile', // tier 1 (`nominee_corrections`)
  'familycontact', // tier 1 (`claim_ground_inspections`)
  'email', // tier 1
  'emailaddress', // tier 1
  // ── Tier 1 — identity numbers
  'aadhaar', // tier 1
  'aadhaarnumber', // tier 1
  'aadhaarmaskedid', // tier 3 column (`member_kyc_profiles.aadhaar_masked_id`) — censored explicitly (AC7)
  'certificatenumber', // tier 1 (`claim_documents`)
  'trackingnumber', // tier 1 (`claim_certificate_reminder`)
  'issuingauthority', // tier 1 (`claim_documents`)
  // ── Tier 1 — dates of birth and death
  'dob', // tier 1
  'dateofbirth', // tier 1
  'dateofdeath', // tier 1 (`claim_documents`)
  'deathdate', // tier 1 (`claim_ground_inspections`)
  'deathtime', // tier 1 (`claim_ground_inspections`)
  'accepteddate', // tier 1 (`claim_death_certificate_reviews`)
  'certificatedate', // tier 1 (`nominee_determinations`)
  // ── Tier 1 — address and place
  'address', // tier 1
  'addressline', // tier 1 (`member_addresses`)
  'claimantaddress', // tier 1 (`claim_contacts`)
  'proposedaddress', // tier 1 (`nominee_corrections`)
  'location', // tier 1 (`claim_ground_inspections.location_ciphertext`)
  // ── Tier 1 — nominee bank account
  'bankaccount', // tier 1
  'accountnumber', // tier 1
  'accountholdername', // tier 1
  'ifsc', // tier 1
  'vpa', // tier 1 (UPI address)
  'upiid', // tier 1
  // ── Tier 1 — medical disclosures
  'medical', // tier 1
  'conditioncodes', // tier 1
  'disclosedconditions', // tier 1 (`member_medical_disclosures`)
  'additionalcontext', // tier 1 (`member_medical_disclosures`)
  // ── Tier 1 — free text a member, nominee or reviewer wrote about a person
  'kinship', // tier 1 (the memorial submission's family list)
  'caption', // tier 1 (`claim_ground_inspection_photos`)
  'alttext', // tier 1 (the memorial submission's photo description)
  'photo', // tier 1 (`member_kyc_profiles`)
  'grounds', // tier 1 (`member_moderation_appeals`)
  'rationale', // tier 1 (`claim_appeal_decisions`)
  'reasontext', // tier 1 (`member_withdrawals`)
  'reasonedoutcome', // tier 1 (`member_moderation_appeals`)
  'requestedchange', // tier 1 (`member_data_rights_corrections`)
  'actiontaken', // tier 1 (`member_data_rights_corrections`)
  'notes', // tier 1 (`claim_ground_inspections`)
  'decisionnote', // tier 1 (`member_moderation_actions`)
  'danote', // tier 1 (`nominee_corrections`)
  'panote', // tier 1 (`nominee_corrections`)
  'raisenote', // tier 1 (`nominee_corrections`)
  'requestnote', // tier 1 (`claim_correction_closure`)
  'superadminnote', // tier 1 (`claim_correction_closure`)
  'underreviewnote', // tier 1 (`claim_correction_closure`)
  'internalnote', // tier 1 (`memorial_review_decisions`)
  'pariwardecisionnote', // tier 1 (`claim_correction_closure`)
  'designation', // tier 3 (member_designations) — member-typed free text (Story 3.20; a log key `designation` is censored too)
  'namedifferencenote', // tier 1 (`claim_nominee_bank_accounts`)
  'escalationinadequacy', // tier 1 (`member_moderation_actions`)
  'escalationproportionality', // tier 1 (`member_moderation_actions`)
  'immediateterminationreason', // tier 1 (`member_moderation_actions`)
  'memberfields', // tier 1 (`marketplace_lead_handoffs`)
  'storageobjectkey', // tier 1 (`member_identity_documents` — the object key names the document)
  'objectkey', // tier 1 (`claim_succession_proofs` — Story 6.22c; a paper about a non-member; `claim_appeal_papers` — Story 6.43)
  'originalkey', // tier 1 (`claim_appeal_papers` — the first copy of a darkened paper, still to delete; Story 6.43)
  'familywords', // tier 1 (`claim_appeal_statements` — what a family wrote with its review; Story 6.43)
  'toldreason', // tier 1 (`claim_nominee_investigation_steps` — what the helpline reads out; Story 6.22c)
  'toldmissing', // tier 1 (`claim_succession_claims` — what the helpline reads out; Story 6.22c)
  'yieldnote', // tier 1 (`claim_succession_claims`; Story 6.22c)
  'withdrawalnote', // tier 1 (`claim_succession_claims`; Story 6.22c)
  'exceptionreasons', // tier 1 (`claim_lapse_exceptions` — why a trustee decided as they did; Story 6.39c)
  'exceptionproof', // tier 1 (`claim_lapse_exceptions` — the proof a trustee saw; Story 6.39c)
  'attestation', // tier 1 (`data_export_delivery_grants`)
  // ── Tier 2 (architecture §2.7) — eHRMS ID and member name
  'ehrms', // tier 2
  'ehrmsid', // tier 2
  'name', // tier 2 (member name — Tier-1 ciphertext + Tier-2 blind index)
  'fullname', // tier 2
  'firstname', // tier 2
  'lastname', // tier 2
  'nomineename', // tier 2
  'membername', // tier 2
  'personname', // tier 1 (`registration_drafts` — the name a field worker typed for a person; Story 13.9)
  'claimantname', // tier 1 (`claim_contacts`)
  'deceasedname', // tier 1 (`claim_documents`)
  'proposedname', // tier 1 (`nominee_corrections`)
  // ── Stored forms with no bare stem
  'blindindex', // tier 2 (`field_worker_login_index.blind_index` — the field worker's login number)
  'ciphertext', // tier 1 (any bare ciphertext field)
  // ── Credentials (never PII-tiered, never logged)
  'authorization', // credential
  'proxyauthorization', // credential
  'cookie', // credential
  'setcookie', // credential
  'otp', // credential
  'password', // credential
  'paymentnumber', // a bank's payment number on a line of a list (`statement_transcriptions.lines`, Story 7.17)
  'passcode', // credential
  'pin', // credential
  'token', // credential (`member_device_tokens.token_ciphertext`, `field_worker_refresh_tokens.token_hash`)
  'accesstoken', // credential
  'refreshtoken', // credential
  'idtoken', // credential
  'sessiontoken', // credential
  'devicetoken', // credential
  'pushtoken', // credential
  'secret', // credential
  'clientsecret', // credential
  'apikey', // credential
  'privatekey', // credential
  'xturnstileresponse', // credential (the Turnstile header)
  'turnstiletoken', // credential
  'xtwtedgeauth', // credential (the header that proves a request came through our Cloudflare zone — Story 14.10)
  'edgeauthsecret', // credential (its setting, `EDGE_AUTH_SECRET`)
  'linkcode', // an app link's opaque code (`member_invite_links.link_code`, Story 13.7; also the neighbours' `claim_peer_mesh_pings.link_code`)
  'invitelink', // the whole invite link (it holds the code — Story 13.7)
  'invitername', // tier 2 (the inviting member's own name in the invite-link answer — Story 13.7)
];

/**
 * Stems censored ONLY in their stored forms (`codeHash`, `valueCiphertext`, `textCiphertext`). As BARE keys they
 * collide with ordinary log keys — `code` is the SQLSTATE the `err` serializer keeps (Task 4.4), `body` / `text`
 * / `value` / `note` / `response` / `artifact` are generic. They ARE personal data where Tier 1, so AC7 asserts
 * each is censored in its stored form (`CENSOR_DERIVATION_EXCEPTIONS` kind `stored-form-only`).
 */
export const CENSOR_STORED_FORM_STEMS: readonly string[] = [
  'code', // `member_wa_opt_in_codes.code_hash`
  'value', // `claim_ground_inspection_questionnaire.value_ciphertext`
  'text', // `claim_correction_closure.text_ciphertext`
  'body', // the memorial submission's `body_ciphertext`
  'note', // `note_ciphertext` (13 tables)
  'response', // `claim_correction_closure.response_ciphertext`
  'artifact', // `data_exports.artifact_ciphertext`
  'details', // `registration_drafts.details_ciphertext` (Story 13.9)
  'workplace', // `registration_drafts.workplace_ciphertext` (Story 13.9)
  'nominees', // `registration_drafts.nominees_ciphertext` (Story 13.9)
  'attempt', // `survey_responses.attempt_hash` (Story 7.22: the fingerprint of the key a vote was cast with)
];

/** Suffixes of a stored (encrypted / hashed / indexed) form — normalised (`_blind_index` → `blindindex`). */
export const STORED_FORM_SUFFIXES: readonly string[] = ['ciphertext', 'blindindex', 'hash'];

export type CensorDerivationExceptionKind = 'non-pii' | 'stored-form-only';

export interface CensorDerivationException {
  /** The DB column name exactly as the schema spells it. */
  readonly column: string;
  readonly kind: CensorDerivationExceptionKind;
  readonly reason: string;
}

/**
 * Columns whose STEM the censor deliberately does not catch as a bare key (AC7). `non-pii` — integrity / payload
 * hashes that identify no person. `stored-form-only` — the stem collides with an ordinary log key; AC7 asserts
 * the stored form IS censored.
 */
export const CENSOR_DERIVATION_EXCEPTIONS: readonly CensorDerivationException[] = [
  { column: 'audit_hash', kind: 'non-pii', reason: 'audit-chain integrity hash over a row (audit_log_entries)' },
  { column: 'prev_audit_hash', kind: 'non-pii', reason: 'the previous audit row hash (audit_log_entries)' },
  { column: 'request_payload_hash', kind: 'non-pii', reason: 'idempotency hash over a request payload (audit_log_entries)' },
  { column: 'integrity_hash', kind: 'non-pii', reason: 'pool snapshot integrity hash (pool_snapshots)' },
  { column: 'member_state_hash', kind: 'non-pii', reason: 'validity-cache state fingerprint (member_validity_cache)' },
  { column: 'validity_payload_hash', kind: 'non-pii', reason: 'validity-cache payload fingerprint (member_validity_cache)' },
  { column: 'params_hash', kind: 'non-pii', reason: 'report export parameter fingerprint (report_exports)' },
  { column: 'tone_signoff_content_hash', kind: 'non-pii', reason: 'banner copy fingerprint for tone sign-off (banners)' },
  { column: 'tone_review_content_hash', kind: 'non-pii', reason: 'clause-draft copy fingerprint for tone review (clause_drafts)' },
  { column: 'code_hash', kind: 'stored-form-only', reason: 'bare `code` is the SQLSTATE the err serializer keeps (member_wa_opt_in_codes)' },
  { column: 'value_ciphertext', kind: 'stored-form-only', reason: 'bare `value` is generic (claim_ground_inspection_questionnaire)' },
  { column: 'text_ciphertext', kind: 'stored-form-only', reason: 'bare `text` is generic (claim_correction_closure)' },
  { column: 'body_ciphertext', kind: 'stored-form-only', reason: 'bare `body` is generic (the memorial submission body)' },
  { column: 'note_ciphertext', kind: 'stored-form-only', reason: 'bare `note` is generic; `noteId` must stay readable (13 tables)' },
  { column: 'response_ciphertext', kind: 'stored-form-only', reason: 'bare `response` is generic (claim_correction_closure)' },
  { column: 'artifact_ciphertext', kind: 'stored-form-only', reason: 'bare `artifact` is generic (data_exports)' },
  { column: 'details_ciphertext', kind: 'stored-form-only', reason: 'bare `details` is generic (registration_drafts)' },
  { column: 'workplace_ciphertext', kind: 'stored-form-only', reason: 'bare `workplace` is a Tier-3 word in ordinary log fields (registration_drafts)' },
  { column: 'nominees_ciphertext', kind: 'stored-form-only', reason: 'bare `nominees` is a count in ordinary log fields (registration_drafts)' },
  { column: 'attempt_hash', kind: 'stored-form-only', reason: 'bare `attempt` is a retry counter in ordinary log fields (survey_responses)' },
];
