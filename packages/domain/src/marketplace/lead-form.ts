// The four details a `trust_sends` interest sends — Story 12.3 (Task 3; Decision `2026-12-01-538` QE8, QE9; carrying out `-484` Q3 A:
// *"The four, for every partner. The member sees all four on the form before agreeing."*).
//
// Two steps, never one (TR32 — the known-people step-5 shape): `readStoredLeadFormDetails` reads the CIPHERTEXTS and the plain
// district / language inside a short scoped transaction; the caller COMMITS; then `openLeadFormDetails` decrypts (two Tier-1 decrypts,
// each audited implicitly by the KMS hook — G13) with NO transaction open. `leadDetailsDigest` is what the form carries and the submit
// re-computes: only an equal digest proceeds, so what is sealed is what was shown (I4). ⚠ It is a KEYED HMAC (Decision `2026-12-01-539`
// item 2, superseding QE8's "SHA-256"): the digest lands in `consent_records.consent_payload`, and an unkeyed hash of a name and a
// ten-digit mobile could be confirmed offline by anyone who can read it.
//
// The name is shown and sent WHOLE (⛔ shortened — [[feedback_never_mangle_member_names]]). A NULL `members.preferred_locale` stays
// NULL here: the member CHOOSES on the form (QE9 — ⛔ a default the Trust picks), and the choice is NOT written back.

import type pg from 'pg';

import { canonicalJsonStringify } from '../canonical-json.js';
import { blindIndex } from '../encryption/blind-index.js';
import type { FieldCryptoDeps } from '../encryption/field-classes.js';
import { decryptKycField, decryptMobile } from '../encryption/member-fields.js';
import type { MemberId, ModuleId, PariwarId } from '../ids/index.js';
import type { LeadPreferredLanguage } from './lead-member-fields.js';

/** What the scoped read returns: ciphertexts (opened AFTER the commit) and the two plain values. */
export interface StoredLeadFormDetails {
  readonly nameCiphertext: string;
  readonly mobileCiphertext: string;
  /** The member's newest posting's district, or null (shown as "not recorded"). */
  readonly district: string | null;
  /** `members.preferred_locale`, or null — the member never chose (QE9). */
  readonly preferredLanguage: LeadPreferredLanguage | null;
}

/** The four details as the form shows them and the seal takes them (snake_case — `leadMemberFieldsInputSchema`'s keys). */
export interface LeadFormDetails {
  readonly full_name: string;
  readonly mobile: string;
  readonly district: string | null;
  readonly preferred_language: LeadPreferredLanguage | null;
}

/**
 * QE8 — read the member's stored details on the caller's SCOPED transaction: the KYC name ciphertext, the mobile ciphertext, the newest
 * posting's district (`created_at DESC, posting_id DESC` — the D3 order `getMemberCurrentDistrict` uses) and the stored language. Null
 * when the member has no name on record or no mobile (QE25 hides `trust_sends` offers from them, so a route never gets here for one).
 */
export async function readStoredLeadFormDetails(
  client: Pick<pg.PoolClient, 'query'>,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<StoredLeadFormDetails | null> {
  const { rows } = await client.query<{
    name_ciphertext: string;
    mobile_ciphertext: string;
    preferred_locale: string | null;
    district: string | null;
  }>(
    `SELECT k.name_ciphertext, i.mobile_ciphertext, m.preferred_locale::text AS preferred_locale,
            (SELECT p.district FROM member_postings p
              WHERE p.pariwar_id = m.pariwar_id AND p.member_id = m.member_id
              ORDER BY p.created_at DESC, p.posting_id DESC LIMIT 1) AS district
       FROM members m
       JOIN member_kyc_profiles k ON k.pariwar_id = m.pariwar_id AND k.member_id = m.member_id
       JOIN member_identities i ON i.pariwar_id = m.pariwar_id AND i.member_id = m.member_id
      WHERE m.pariwar_id = $1 AND m.member_id = $2`,
    [input.pariwarId.toLowerCase(), input.memberId.toLowerCase()],
  );
  const r = rows[0];
  if (r === undefined) return null;
  const lang = r.preferred_locale === 'hi' || r.preferred_locale === 'en' ? r.preferred_locale : null;
  return { nameCiphertext: r.name_ciphertext, mobileCiphertext: r.mobile_ciphertext, district: r.district, preferredLanguage: lang };
}

/** QE8 — decrypt the two Tier-1 fields, with NO transaction open (TR32). The values are kept byte for byte. */
export async function openLeadFormDetails(
  stored: StoredLeadFormDetails,
  pariwarId: PariwarId,
  enc: FieldCryptoDeps,
): Promise<LeadFormDetails> {
  const [fullName, mobile] = await Promise.all([
    decryptKycField(stored.nameCiphertext, pariwarId.toLowerCase(), enc),
    decryptMobile(stored.mobileCiphertext, enc),
  ]);
  return { full_name: fullName, mobile, district: stored.district, preferred_language: stored.preferredLanguage };
}

/** The namespace the digest's HMAC input starts with (`blindIndex` prefixes `<field-class>:`); no ":" allowed in it. */
export const LEAD_DETAILS_DIGEST_FIELD_CLASS = 'lead_form_details';

/** What a digest is bound to besides the four details: the Pariwar (KMS context), the member and the offer. */
export interface LeadDigestBinding {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
  readonly moduleId: ModuleId;
}

/**
 * The CANONICAL input of the digest — the four details exactly as stored (the language as stored, null when never chosen) WITH the
 * member id and the offer id bound in, so a digest cannot be carried from one member or one offer to another. Pure and exported: the
 * key-order test calls THIS (the HMAC itself needs a KMS).
 */
export function leadDetailsDigestInput(details: LeadFormDetails, binding: Pick<LeadDigestBinding, 'memberId' | 'moduleId'>): string {
  return canonicalJsonStringify({
    member_id: binding.memberId.toLowerCase(),
    module_id: binding.moduleId.toLowerCase(),
    full_name: details.full_name,
    mobile: details.mobile,
    district: details.district,
    preferred_language: details.preferred_language,
  });
}

/**
 * QE8 (as superseded by `-539`) — the digest the form carries: an HMAC-SHA-256 (hex, 64 characters) through the KMS HMAC key the repo
 * already uses for identifier hashes, over {@link leadDetailsDigestInput}. The submit re-reads, re-opens and re-computes; a different
 * digest means the details changed under the member. One audited KMS call per computation — run it with NO transaction open.
 */
export async function leadDetailsDigest(details: LeadFormDetails, binding: LeadDigestBinding, enc: FieldCryptoDeps): Promise<string> {
  return blindIndex(
    LEAD_DETAILS_DIGEST_FIELD_CLASS,
    leadDetailsDigestInput(details, binding),
    { pariwarId: binding.pariwarId.toLowerCase() },
    enc.kms,
    enc.hmacKeyRef,
  );
}
