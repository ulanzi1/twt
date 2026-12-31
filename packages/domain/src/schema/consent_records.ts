// `consent_records` table — Story 2.7 substrate (the consent registry).
//
// The FOURTH and final Epic-2 substrate landing — and, unlike 2.3–2.6, a PURE
// `[PRIMITIVE]`: a granular, revocable consent registry with NO surface layer (no
// apps/api route, no apps/admin/apps/public UI, no member copy). This table owns
// the consent registry SHAPE: every consent transaction is one row, independently
// auditable, revocable, and resolvable to the specific artifact version consented
// to. It mirrors `terms_and_conditions_versions.ts` (pgEnum, branded id, FK-to-audit,
// nullable audit_id, naming discipline) — do NOT invent a new shape.
//
// Consumers (built later, NOT here):
//   · Epic 3 records `tc_acceptance` / `medical_disclosure_ack` / `nominee_share_split`
//     at signup (consumes `recordConsent`).
//   · Epic 6 records `claim_time_dpdpa` at claim time ("Story 2.7's primitive is the
//     only API touched").
//   · Epic 5 / 11b consume `consentExists(...)` as the canonical "did this member have
//     valid X consent at time Y?" gate.
//
// ── subject_id: polymorphic, NO FK, NO brand (the one real shape decision) ────
// `subject_id` is "member OR pre-member applicant id" (epics.md L1554). It is NOT
// FK-able: the `members` table is built in Epic 3 (it does not exist yet), and a
// pre-member applicant id is minted at signup-initiate before any member row
// exists. So `subject_id` is a plain `uuid NOT NULL` with NO FK and NO branded type
// (a brand implies a single owning entity; this column is intentionally
// polymorphic). Referential integrity for the subject is the consumer's concern
// (Epic 3 ties applicant→member). Do NOT add a `members` FK "to be safe" — it would
// not compile (no table) and would wrongly forbid pre-member consents.
//
// ── Revoke is a MUTATE, never a DELETE (compliance invariant) ─────────────────
// Revocation sets `revoked_at` + `revocation_reason` + `revoked_audit_id` on the
// existing row; the row is NEVER deleted (DPDPA "historical proof preserved",
// epics.md L1559). A deleted row would make a pre-revocation `consentExists(...,
// pastTimestamp)` wrongly return false (AC3 requires it return true). Hence the
// migration GRANT is SELECT, INSERT, UPDATE — NOT DELETE.
//
// ── The two variance columns (vs the epic's literal column list) ──────────────
// `revocation_reason` + `revoked_audit_id` are a DELIBERATE variance from epics.md
// L1554 (which names only `audit_id` + `revoked_at`): `revokeConsent(consent_id,
// reason)` takes a reason and the revoke transition needs its OWN audit line, so
// the row carries a durable on-row link for BOTH transitions (grant carries
// `audit_id` + `granted_at`; revoke carries `revoked_audit_id` + `revocation_reason`
// + `revoked_at`). Keeps "every consent transaction is independently auditable"
// literally true on the row. Recorded in ADR-0024.
//
// ── consent_payload: internal-only jsonb (PII note) ───────────────────────────
// Holds operational context (checkbox text shown, locale at consent time, IP,
// user-agent). It is NEVER publicly rendered (the registry is audit/admin-queried)
// and is not a Tier-1 PII column under AR-12, so it is stored clear jsonb. The
// `ConsentPayload` type documents the shape consumers SHOULD populate; the jsonb
// stays permissive.
//
// ── Tenant isolation ─────────────────────────────────────────────────────────
// TENANT-ISOLATED read + write (mirrors clause_versions / terms_and_conditions_
// versions): NOT cross-readable. A member's consents are read under that Pariwar's
// `app.pariwar_id`. RLS in policies/consent-records-rls.ts (ADR-0020 posture).
//
// Naming discipline per architecture L3663-3677: DB columns snake_case, TS fields
// camelCase. Table snake_case-plural (a collection of consent rows).

import {
  index,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

import type { ConsentId, PariwarId } from '../ids/index.js';
import { auditLogEntries } from './audit_log_entries.js';

/**
 * The category of consent a row records (AC1). The AC1-listed SEVEN values ONLY:
 *   · `tc_acceptance`           — Epic 3 signup T&C acceptance
 *   · `dpdpa_data_processing`   — DPDPA processing consent
 *   · `dpdpa_data_sharing`      — DPDPA sharing consent
 *   · `marketing`               — marketing opt-in (no versioned artifact → ref null)
 *   · `medical_disclosure_ack`  — Epic 3 medical-disclosure acknowledgement
 *   · `nominee_share_split`     — Epic 3 nominee share-split acknowledgement
 *   · `claim_time_dpdpa`        — Epic 6 claim-time DPDPA consent
 *
 * New consent types (e.g. `whatsapp_opt_in` Epic 5, `module_lead_handoff` Epic 12) are
 * added by the epic that FIRST WRITES them via an additive `ALTER TYPE … ADD VALUE`
 * migration. Do NOT seed types for surfaces that do not exist yet.
 *
 * ⚠ DATED 2026-11-21 (Story 12.5, Decision `2026-11-21-483` QE2 (A)) — a recorded DEPARTURE from the
 * sentence above: `module_lead_handoff` is minted by 12.5, which writes ⛔ row of it (its tests do),
 * so the transport's "revocation … cancels the delivery" leg is typed and tested before its writer
 * (12.3's lead route) exists. It also AMENDS `2026-10-31-427` QE10 ("is 12.3's to add"), by name.
 *
 * NOTE (Story 6.9, D2): `sahyog_vivran_publication` + `in_memoriam_listing` were
 * TENTATIVELY assigned to Epic 11b here originally, but consent is CAPTURED at
 * claim-time (Story 6.9) and only CONSUMED at publication-time (Epic 11b) — the enum
 * value must exist when the FIRST writer records it, so Story 6.9 (Epic 6) owns the
 * additive extension (migration 0058), exactly as Story 5.4 owned `whatsapp_opt_in`
 * even though the "consumers" live elsewhere.
 *
 * ⛔⛔ AMENDED BY STORY 11b.9 (2026-08-29) — THAT "Epic 11b render-consumer" IS ⛔ NEVER
 * GOING TO EXIST, FOR EITHER TYPE. ⛔ Do not go looking for it and ⛔ do not build it.
 * 11b.3 (Sahyog Vivran) and 11b.6 (In Memoriam) are UNBUILT, and Decision
 * `2026-08-28-162` has them built to the NEW basis FROM THE START rather than switched
 * afterwards (story 11b.9 D5). ⚠ 11b.3 in particular rests on the NOMINEE'S OWN Claim
 * Terms — a DIFFERENT data class on a DIFFERENT basis (`-162` cl.1). ⇒ ⛔ there is no
 * `consentExists`-shaped gate on either value anywhere, and ⛔ none may be added.
 * ⚠ The CAPTURE half is retired too: 11b.9 reduced the claim consent screen to
 * `claim_time_dpdpa` alone, so all three publication types are now WRITE-NEVER. ⛔ They
 * are PRESERVED BY RULING, ⛔ not dead code — see each value's comment below.
 *
 * ⚠ LOCKSTEP with the `@twt/contracts` `ConsentTypeSchema` z.enum: the literal list
 * is DUPLICATED there because `@twt/domain` must NOT import `@twt/contracts` (turbo
 * cycle). Drift is prevented by an equality assertion in the contracts test
 * comparing this pgEnum's `.enumValues` to the schema's `.options` (the legal import
 * direction is contracts→domain) — mirror the `tc_legal_review_status` ↔
 * `TcLegalReviewStatusSchema` discipline. `pgEnum` (not a raw CHECK) yields a
 * `CREATE TYPE` in the migration.
 */
export const consentTypeEnum = pgEnum('consent_type', [
  'tc_acceptance',
  'dpdpa_data_processing',
  'dpdpa_data_sharing',
  'marketing',
  'medical_disclosure_ack',
  'nominee_share_split',
  'claim_time_dpdpa',
  // Story 5.4 — member WhatsApp opt-in consent (the Epic-5 additive named in the
  // schema header). Recorded on the PENDING→ACTIVE inbound-webhook match; revoked on
  // member/STOP/Meta-block/admin opt-out. APPENDED at the END — never reorder an
  // existing pgEnum (stored ordinals). Added by an `ALTER TYPE … ADD VALUE` migration
  // in its OWN file (that DDL cannot run in a tx / be used in the same tx it is added).
  'whatsapp_opt_in',
  // Story 5.5 — member Telegram opt-in consent (a separate first-class consent type mirroring
  // whatsapp_opt_in; consent is independent of transport policy — see the Story 5.5 "Consent vs.
  // operational delivery state" invariant). Recorded on the PENDING→ACTIVE `/start` match; revoked on
  // member/`/stop`/block/admin opt-out. APPENDED at the END. Added by its OWN `ALTER TYPE … ADD VALUE`
  // migration (0048).
  'telegram_opt_in',
  // Story 6.9 (D2) — the two claim-time public-transparency consents, captured at claim-time by the
  // 6.9 DPDPA consent step and CONSUMED at publication-time by Epic 11b's render gate (consentExists).
  // 6.9 is the FIRST writer, so it owns the additive extension (migration 0058), superseding the stale
  // "Epic 11b adds them" note that used to sit in the header. APPENDED at the END — never reorder.
  // ⛔⛔ PRESERVED BY RULING, WRITE-NEVER AND READ-NEVER SINCE STORY 11b.9 — `2026-08-28-162` cl.2
  // retired both capture boxes and cl.5 preserves the types, migration 0058 and every existing row.
  // ⛔ Deleting either value requires a SEPARATE decision. ⛔ They will look like dead values; they
  // are not — existing rows stay readable (the GET presence view) and revocable (both revoke routes).
  // ⚠ And the "render gate" above never arrived and never will (see the header amendment).
  'sahyog_vivran_publication',
  'in_memoriam_listing',
  // Story 11b.1 (D4(b); Decision 2026-08-24-159 cl.6) — the per-subject publication consent for the
  // PUBLIC Sahyog Drive index. Subject = the DECEASED MEMBER (pools.claim_id → claims.deceased_member_id),
  // same keying as its two siblings above. Captured at claim-time by the SAME 6.9 DPDPA step (a FOURTH
  // box, unchecked by default) and CONSUMED at render time by 11b.1's gate.
  // ⭐⛔ MINTED PRE-LAUNCH ON PURPOSE, and the reason is the whole of D4(b): consent is recordable only
  // in the five PRE-ADJUDICATION states, and pools spawn one per APPROVED claim ⇒ by the time a pool is
  // listable, the recording window has already shut. Every claim filed before this value existed is
  // PERMANENTLY UNASKABLE and its pool can never carry a name. Pre-launch, that cohort is EMPTY BY
  // CONSTRUCTION; after launch there is NO remedy.
  // ⚠ It gates the NAME, NEVER the ROW — an unconsented pool still renders in full (11b.1 AC2), so the
  // index degrades PER-POOL, never per-page. A missing consent and a REVOKED one are the SAME verdict.
  // APPENDED at the END — never reorder (stored ordinals). Migration 0112, its OWN file (ADD VALUE
  // cannot run in a tx nor be used in the tx that adds it).
  // ⛔⛔ DE-AUTHORISED BY `2026-08-28-160` cl.3-5 AND PRESERVED BY THE SAME CLAUSE — Story 11b.9.
  // The render gate above no longer reads this type: publishing a deceased member's name rests on the
  // MEMBER'S OWN accepted versioned T&C pinning the post-death publication clause, so the family is
  // ⛔ not asked and gets ⛔ no veto (cl.6). Its box was retired from the claim screen too ⇒ this value
  // is WRITE-NEVER and READ-NEVER. ⛔ IT IS STILL NOT DEAD CODE: cl.5 preserves the type, migration
  // 0112 and every existing row explicitly, and deleting any of it needs a SEPARATE decision.
  // ⚠ The "PERMANENTLY UNASKABLE cohort" rationale above is MOOT (nobody is asked again, ever) but is
  // kept deliberately — it is WHY this value exists, and that is how a reader tells preserved-by-ruling
  // from dead code.
  'sahyog_drive_publication',
  // Story 6.19a (D15, committed in `2026-09-28-265`) — the FILER's agreement that the people named on a claim's
  // contact record may be contacted by SMS and by post (`2026-09-27-253` cl.1). Subject = the DECEASED member.
  // ⭐ PER CLAIM: recorded in the same tx as the claim's `claim_contacts` row, which carries its
  // `agreement_consent_id` — and read ONLY through that column, ⛔ never by subject (`-261` C3: a refiled claim
  // for the same death gives it again). ⛔ NOT a `DpdpaConsentType` and ⛔ NOT in `CLAIM_TIME_CONSENT_TYPES`
  // below (a shipped DPDPA surface; recording it emits ⛔ no `claim.dpdpa_consent_recorded`). ⛔ Not revocable in
  // v1 — whether it must be, and whether it may be a condition of approval, is counsel's (M). APPENDED at the
  // END — never reorder. Migration 0124, its OWN file.
  'claim_contact_agreement',
  // Story 12.5 (Decision `2026-11-21-483` QE2 (A)) — the member's agreement that the details they confirmed on a partner
  // offer's form may be passed to that partner. ⭐ PER LEAD: `consent_artifact_ref` = the lead's `lead_id`, and
  // `marketplace_lead_handoffs.consent_id` names the row; read ONLY through those (`consent.listConsentsForArtifact`),
  // ⛔ never by subject — one offer's consent must not keep another offer's lead alive (12.5 G6). Revocable (P1: a revoke
  // before the send cancels it). The WRITER is 12.3's lead route (12.5 K-1); 12.5 writes ⛔ row. APPENDED at the END —
  // never reorder. Migration 0214, its OWN file.
  'module_lead_handoff',
  // Story 3.16 (0222; `-532` DL2 (f); `-482` item 2 — the person's own tick) — storing photos of their PAN card, masked Aadhaar
  // and face for the staff identity check. Recorded with `consentPayload.copyVersion` = the consent text's version
  // (`IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION`); every upload requires an OPEN consent of that version or of
  // the field-worker one (Story 13.9a: `…_VERSION_FIELD_WORKER`, which alone lets a person see and use a field worker's photos). APPENDED at
  // the END — never reorder. Migration 0222, its OWN file (and ⛔ named anywhere else in the migration run — F35).
  'identity_document_storage',
]);

/**
 * ⭐ THE CLAIM-TIME SUBSET, DECLARED ONCE — the four `consent_type` values Story 6.9's capture step
 * collects, in the order the boxes appear.
 *
 * ⚠ ⛔ THIS EXISTS BECAUSE THE SUBSET WAS RE-SPELLED IN FIVE PLACES AND ONE OF THEM WAS MISSED.
 * Story 11b.1 added `sahyog_drive_publication` to the pgEnum above, to `@twt/contracts`'
 * `ConsentTypeSchema`, `DpdpaConsentType` and `DpdpaRevocableConsentType` — and the FIFTH copy, the
 * `claim.dpdpa_consent_recorded` event payload's inline `z.enum([...])`, had no lockstep test and
 * was silently left behind. ⇒ recording the new consent parsed fine at the API boundary and then
 * **500'd at the event append**, and it did so ONLY on the path where a family actually TICKED the
 * box. ⭐ A test that appended the new field as `false` everywhere would have stayed green.
 *
 * ⇒ the event schema now derives from THIS tuple. ⛔ Do not re-spell the list at a call site again.
 * ⚠ It is a deliberate SUBSET of the pgEnum, ⛔ not the whole of it: `marketing`, `tc_acceptance`
 * and the channel opt-ins are not claim-time consents and must never widen this payload.
 *
 * ⛔⛔ AND IT DOES ⛔ NOT SHRINK EITHER — Story 11b.9 CAPTURES only `claim_time_dpdpa` now, but this
 * TUPLE KEEPS ALL FOUR. `claim/events.ts` derives `claim.dpdpa_consent_recorded`'s
 * `consent_types_granted` from it, so dropping a value makes every HISTORICAL event carrying that
 * value UNPARSEABLE — in a system whose `events_log` is the source of truth and whose reducers must
 * stay TOTAL. ⚠ This is the SAME hazard the paragraph above records, arriving from the opposite
 * direction: 11b.1 paid for widening the subset in four places instead of five; ⛔ do not now pay for
 * narrowing it. ⭐ Story 11b.9 removes BOOLEANS FROM A REQUEST, ⛔ not values from a type.
 */
export const CLAIM_TIME_CONSENT_TYPES = [
  'claim_time_dpdpa',
  'sahyog_vivran_publication',
  'in_memoriam_listing',
  'sahyog_drive_publication',
] as const;

/**
 * The PUBLICATION subset — the claim-time consents that are REVOCABLE (Story 6.9 D7).
 *
 * ⛔ `claim_time_dpdpa` is deliberately absent: it authorises PROCESSING, not publication, and is
 * not a takedown target. ⚠ Revocation is open at ANY claim state, including after settlement —
 * 6.9 AC3's whole point is a post-settlement takedown.
 *
 * ⛔⛔ IT DOES ⛔ NOT SHRINK, AND IT SURVIVES STORY 11b.9 FOR **TWO INDEPENDENT** REASONS:
 *   1. `claim/events.ts` derives `claim.dpdpa_consent_revoked`'s `consent_type` from THIS tuple —
 *      narrowing it makes historical revoke events unparseable (see CLAIM_TIME_CONSENT_TYPES).
 *   2. ⭐ Revocation is the ONLY REMAINING DATA-SUBJECT ACTION on the preserved rows. Retiring the
 *      capture boxes stopped NEW grants; it ⛔ did not extinguish the rights attached to grants that
 *      already exist, and `2026-08-28-160` cl.5 preserves those rows precisely so they stay
 *      ACTIONABLE, ⛔ not merely stored. ⛔ Removing this would be a rights regression wearing a
 *      cleanup's clothes (story 11b.9 D7(a)).
 */
export const CLAIM_TIME_PUBLICATION_CONSENT_TYPES = [
  'sahyog_vivran_publication',
  'in_memoriam_listing',
  'sahyog_drive_publication',
] as const;

/**
 * How a consent was granted (AC1): `member_self` (the member acted directly),
 * `staff_assisted` (a staff actor recorded it on the member's behalf), or
 * `inherited` (carried forward from a prior consent context). Also a `pgEnum` →
 * `CREATE TYPE` + DB-level guard, also lockstep-asserted against the contracts
 * `ConsentGrantedViaSchema` z.enum.
 */
export const consentGrantedViaEnum = pgEnum('consent_granted_via', [
  'member_self',
  'staff_assisted',
  'inherited',
]);

/**
 * The documented shape of `consent_payload` — operational context a consumer SHOULD
 * populate at consent time. The jsonb column stays permissive (an open index
 * signature) so a consumer can attach extra context, but the named fields keep
 * population consistent. NEVER place Tier-1 PII here (see schema header) — checkbox
 * text / locale / IP / UA do not warrant Story 1.5 envelope-encryption.
 */
export interface ConsentPayload {
  /** The exact checkbox/consent text shown to the subject at consent time. */
  checkboxTextShown?: string;
  /** The locale the consent UI was rendered in (e.g. 'hi' | 'en'). */
  locale?: string;
  /** The originating IP (operational context, not Tier-1 PII). */
  ip?: string;
  /** The originating user-agent string. */
  userAgent?: string;
  /** The version id of the copy shown (Story 6.37d — e.g. the claim-contact agreement registry's id; the WhatsApp
   *  basis reader reads it, and a row without one is the old wording). */
  copyVersion?: string;
  [k: string]: unknown;
}

export const consentRecords = pgTable(
  'consent_records',
  {
    // Per-row address (UUID). Server-side gen_random_uuid() default. Branded
    // `ConsentId`. A NEW id is minted per grant — multiple rows over time are by
    // design (no unique constraint on (subject_id, consent_type); AC3).
    consentId: uuid('consent_id').defaultRandom().primaryKey().$type<ConsentId>(),

    // The member-or-pre-member-applicant id. POLYMORPHIC: NO FK (the members table
    // is Epic 3 — it does not exist yet), NO brand (a brand implies a single owning
    // entity; this column is intentionally polymorphic). See schema header.
    subjectId: uuid('subject_id').notNull(),

    // Tenant key + RLS predicate column. Branded `PariwarId`.
    pariwarId: uuid('pariwar_id').notNull().$type<PariwarId>(),

    // The consent category (see consentTypeEnum) — the 7 AC1 values.
    consentType: consentTypeEnum('consent_type').notNull(),

    // Reference to the specific artifact version consented to — e.g. a
    // `tc_version_id` or `clause_version_id`. NULLABLE: consents with no versioned
    // artifact (such as `marketing`) carry null. No FK (the ref is polymorphic
    // across artifact tables); resolution is the consumer's concern.
    consentArtifactRef: text('consent_artifact_ref'),

    // DB-authoritative grant time (architecture §1.11). Default now(). The lower
    // bound of the `consentExists` validity window.
    grantedAt: timestamp('granted_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),

    // DB-authoritative revoke time (architecture §1.11). NULL = currently valid.
    // Set by `revokeConsent` (a mutate, never a row-delete). The upper bound of the
    // `consentExists` validity window.
    revokedAt: timestamp('revoked_at', { withTimezone: true, mode: 'date' }),

    // How the consent was granted (see consentGrantedViaEnum).
    grantedViaActor: consentGrantedViaEnum('granted_via_actor').notNull(),

    // Operational context (checkbox text shown, locale, IP, user-agent). Internal-
    // only, never publicly rendered. Permissive jsonb typed via `ConsentPayload`.
    consentPayload: jsonb('consent_payload').$type<ConsentPayload>().notNull(),

    // FK → the Story 1.10 audit line for the GRANT transition. The consumer route
    // (Epic 3/6) writes the audit line FIRST then threads its id in (audit-or-throw);
    // 2.7 has no route, so its accessors merely ACCEPT a caller-supplied id. NULLABLE
    // (the domain tests pass null; a real chained audit line is a consumer concern).
    auditId: uuid('audit_id').references(() => auditLogEntries.auditId),

    // ── Variance columns (vs the epic's literal audit_id + revoked_at) ──────────
    // Recorded on the REVOKE transition so the row is symmetric — both transitions
    // carry a durable on-row audit link. See schema header + ADR-0024.

    // The caller-supplied reason for revocation (`revokeConsent(consent_id, reason)`).
    revocationReason: text('revocation_reason'),

    // FK → the Story 1.10 audit line for the REVOKE transition (its OWN audit line,
    // distinct from the grant `audit_id`). NULLABLE for the same reason as `audit_id`.
    revokedAuditId: uuid('revoked_audit_id').references(() => auditLogEntries.auditId),
  },
  (t) => [
    // The `consentExists` / `listConsents` lookup key (AC1): resolve a subject's
    // consents of a given type within a Pariwar. NOT unique — grant→revoke→re-grant
    // produces multiple rows over time by design (AC3).
    index('consent_records_pariwar_subject_type_idx').on(
      t.pariwarId,
      t.subjectId,
      t.consentType,
    ),
  ],
);

// Inferred row types for the accessor read/write paths (terms_and_conditions
// _versions precedent).
export type ConsentRecordRow = typeof consentRecords.$inferSelect;
export type ConsentRecordInsert = typeof consentRecords.$inferInsert;

/** The consent-category literal union (`tc_acceptance` | … | `claim_time_dpdpa`). */
export type ConsentType = (typeof consentTypeEnum.enumValues)[number];
/** The grant-channel literal union (`member_self` | `staff_assisted` | `inherited`). */
export type ConsentGrantedVia = (typeof consentGrantedViaEnum.enumValues)[number];
