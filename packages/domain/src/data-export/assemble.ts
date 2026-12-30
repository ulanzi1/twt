// Member data-export section-assembly core — Story 3.11 (Task 2; AC2, AC4).
//
// The PURE gathering core behind the DPDPA data-portability ZIP (FR-95). Given a member + an in-scope
// (tenant-isolated) Drizzle client, it reads every section of the member's data and returns a
// `Record<string, unknown>` keyed by the seven member-readable filenames + `manifest.json`. The job
// (apps/jobs/data-export.ts) is thin glue: it opens the scope-tx, calls this, contract-validates each
// section, zips + envelope-encrypts the result. This mirrors the "domain owns the DB/decrypt logic, the
// job is thin runtime" split from member/renewal-scheduler.ts ↔ apps/jobs/member-renewal-lifecycle.ts.
//
// ── The member is the legitimate audience (AC4 / architecture §2.7) ─────────────────────────────────
// Tier-1 PII in `profile.json` is DECRYPTED here — the member is exercising their own data-portability
// right. This is the FIRST domain-side use of `decryptTier1` (all prior decrypts were app-side crypto
// helpers). The decrypted plaintext is returned in-memory only; the caller RE-encrypts the whole ZIP
// for at-rest storage. Each field is decrypted with ITS OWN field-class encryption context (mirroring
// the per-family app-side crypto helpers): kyc / nominee / medical / address key on the member's REAL
// pariwarId; the member MOBILE keys on the fixed MEMBER_IDENTITY_NAMESPACE sentinel (login runs
// pre-scope — see apps/api mobile-index.ts), NOT the real pariwarId.
//
// ── Empty placeholders (AC2 / Dev Notes §"Content scope") ───────────────────────────────────────────
// contribution_history (Epic 8 source) + claim_history (Epic 6 source) have NO source system at Epic 3.
// The epic AC lists all seven files, so all seven are emitted; the two unsourced files carry a
// schema-stable empty placeholder ({ records: [], _status, _wired_by }) so the swap-in for real reads
// when Epics 8/6 land is a one-line change. This is honest completeness, not a lie of omission.
//
// Every read runs under the caller's RLS scope (tenant-isolated). Naming: DB snake_case, TS camelCase.
//
// ⭐ Story 13.6a — `field_worker_reach_checks` IS exported (`profile.json` `reachChecks`; `2026-12-29-722` Q4 A, AC12): the day and whether the Trust reached
// the member. ⛔ The field worker, ⛔ the officer, ⛔ that the number was shown.
// ⭐ Story 7.22 — `survey_responses` IS exported (`profile.json` `pollVotes`; `2026-12-30-730` DL10 A, AC14): what the member chose in each poll, and when.
//
// ── ⚠ DELIBERATELY NOT EXPORTED: the Story 10.10 moderation rationale ────────────────────────────
// `member_moderation_actions.decision_note_ciphertext` is Tier-1 member-related PII, and this
// module's own header calls itself "the authoritative checklist" for the PII surface — so its
// absence here is recorded rather than left to read as an oversight.
// ⚠ NAME CORRECTED at Story 10.21 (Finding 6): this note said `rationale_ciphertext`, which migration
// 0099 RENAMED to `decision_note_ciphertext` (Story 10.20). A stale name in the module that calls
// itself the authoritative PII checklist is exactly the kind of drift that makes the checklist
// un-followable. ⚠ Story 10.20 also added THREE further Tier-1 columns to that table —
// `escalation_inadequacy_ciphertext`, `escalation_proportionality_ciphertext` and
// `immediate_termination_reason_ciphertext` — and every one of them inherits the SAME undecided
// disclosure question stated below. The open question now covers four columns, not one.
//
// The ERASURE half IS wired: `member/anonymize.ts` scrubs the rationale on RTBF, and migration 0092
// grants the column-level UPDATE that makes the scrub possible at all (0091 was SELECT+INSERT-only,
// which made the column structurally un-erasable). That was a defect and it is fixed.
//
// The DISCLOSURE half is a genuinely different question and is NOT decided here: the rationale is
// ADMIN-AUTHORED DELIBERATIVE TEXT about the member, written by a trustee under governance
// authority. Exporting it to the data principal would disclose internal moderation reasoning
// verbatim — plausibly owed under DPDPA's access right, plausibly exempt as deliberative material,
// and consequential either way (it changes what a trustee can safely write in that field). The
// member already learns the moderation OUTCOME and its reason-code LABEL through the status panel
// and the notification, so nothing about their standing is hidden from them today.
// → OPEN QUESTION for PM/legal, recorded per [[feedback_record_unattested_no_backfill]]. Whoever
// answers it should also decide whether `actor_display` rides along, since naming the acting
// trustee to a terminated member is its own decision.
// ⭐ CLOSED BY RULING, 2026-08-14 — Decision `2026-08-14-109` clause 3 (Escalation 3 / consent-sheet
// Row 3). The Trustee Panel ruled option (b): **internal deliberative material is WITHHELD.** The
// decision note, Story 10.20's three further Tier-1 moderation columns
// (`escalation_inadequacy_ciphertext`, `escalation_proportionality_ciphertext`,
// `immediate_termination_reason_ciphertext`) and **`actor_display`** are NOT disclosed to the data
// principal under the DPDPA access right. They are admin-authored deliberative material written under
// governance authority, and the exemption is recorded as such.
// ⚠ The member is NOT left uninformed: they continue to learn the moderation OUTCOME and its
// REASON-CODE LABEL through the status panel and the notification. The exemption covers the
// REASONING, not the FACT.
// ⛔ THEREFORE THIS MODULE'S OMISSION IS NOW CORRECT BY RULING, not merely undecided — the absence
// above is the ratified posture and must not be "fixed" by adding the fields.
// ⚠ Recorded `un-attested`: legal counsel is unengaged, so this arrived on Panel attestation alone
// (the `2026-08-06-080` precedent). *Re-trigger:* the first counsel engagement, at which it should be
// re-presented ([[feedback_record_unattested_no_backfill]]).

import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm';

import { consentRecords } from '../schema/consent_records.js';
import { isDeathReportStanding } from '../claim/death-report.js';
import type { Db } from '../db.js';
import { decryptTier1, parseEnvelope } from '../encryption/envelope.js';
import type { KmsKeyRef, KmsProvider } from '../encryption/kms-provider.js';
import type { MemberAttributionId, MemberId, PariwarId } from '../ids/index.js';
import { auditLogEntries } from '../schema/audit_log_entries.js';
import { eventsLog } from '../schema/events_log.js';
import { memberAddresses } from '../schema/member_addresses.js';
import { memberAttribution } from '../schema/member_attribution.js';
import { memberIdentities } from '../schema/member_identities.js';
import { memberKycProfiles } from '../schema/member_kyc_profiles.js';
import { memberMedicalDisclosures } from '../schema/member_medical_disclosures.js';
import { memberNominees } from '../schema/member_nominees.js';
import { memberNomineeVersions } from '../schema/member_nominee_versions.js';
import { nomineeDeterminationItems, nomineeDeterminations } from '../schema/nominee_determinations.js';
import { memberDesignations } from '../schema/member_designations.js';
import { fieldWorkerReachChecks } from '../schema/field_worker_reach_checks.js';
import { memberInviteLinks } from '../schema/member_invite_links.js';
import { memberPostings } from '../schema/member_postings.js';
import { workplaceRequests } from '../schema/workplace_requests.js';
import { workplaces } from '../schema/workplaces.js';
// Story 12.5b (QE8) — the partner-form visit record + the offer's names, imported DIRECTLY (⛔ the `marketplace` barrel).
import { marketplaceModules } from '../schema/marketplace_modules.js';
import { marketplacePartnerFormVisits } from '../schema/marketplace_partner_form_visits.js';
import { marketplaceLeadHandoffs } from '../schema/marketplace_lead_handoffs.js';
import { marketplacePartners } from '../schema/marketplace_partners.js';
import { memberIdentityDocuments } from '../schema/member_identity_documents.js';
import { memberIdentityValidations } from '../schema/member_identity_validations.js';
import { resolvePublicNamePresentationMode } from '../kyc/presentation-policy.js';
import { ANONYMIZED_SENTINEL } from '../member/anonymize.js';
import { getKnownPeopleForExport, type KnownPeopleExportRow } from '../member/known-people.js';
import { getNomineeLinksForExport } from '../nominee/member-links.js';
import { resolveMemberFacingDeceasedName } from '../notifications/pool-identity.js';
import { members } from '../schema/members.js';
import { surveyResponses, surveys } from '../schema/surveys.js';
import { vyawasthaShulkReceipts } from '../schema/vyawastha_shulk_receipts.js';

/** The KMS material the decrypt uses. The caller (the job) threads its `{ kms, kekRef }` here. */
export interface ExportEncryption {
  readonly kms: KmsProvider;
  readonly kekRef: KmsKeyRef;
}

export interface AssembleMemberExportParams {
  readonly exportId: string;
  readonly memberId: MemberId;
  readonly pariwarId: PariwarId;
  /** Clock-injected generation instant (no raw Date.now() — §1.12). */
  readonly now: Date;
}

/** The current export schema version — bumped when a section shape changes. */
export const EXPORT_SCHEMA_VERSION = 1;

/** The seven member-readable filenames + the manifest, in a stable order. */
export const EXPORT_FILENAMES = {
  PROFILE: 'profile.json',
  CONSENT: 'consent_records.json',
  PAYMENT: 'payment_receipts.json',
  EVENT_STREAM: 'event_stream.json',
  AUDIT: 'audit_history.json',
  CONTRIBUTION: 'contribution_history.json',
  CLAIM: 'claim_history.json',
  MANIFEST: 'manifest.json',
} as const;

// Field-class literals — mirror the piiColumn(1, '<class>') annotations on the source schemas (same
// package). Kept as local constants so this module has NO cross-app dependency (apps/api/context.ts
// owns the parallel copies for the request path).
const FIELD_CLASS_KYC = 'member_kyc';
const FIELD_CLASS_NOMINEE = 'member_nominee';
const FIELD_CLASS_MEDICAL = 'member_medical';
const FIELD_CLASS_ADDRESS = 'member_address';
const FIELD_CLASS_MOBILE = 'member_mobile';

// The member mobile blind index + Tier-1 envelope key on this fixed sentinel (login runs pre-scope —
// see apps/api context.ts MEMBER_IDENTITY_NAMESPACE), NOT the member's real pariwarId. Duplicated here
// by value because domain cannot import apps/api.
const MEMBER_IDENTITY_NAMESPACE = '00000000-0000-0000-0000-000000000001';

/**
 * The schema-stable empty placeholder for a not-yet-sourced section (AC2). One well-known factory so the
 * shape is identical everywhere and trivially swappable when Epics 8/6 wire real reads.
 */
export function emptySection(wiredBy: string): {
  records: never[];
  _status: 'no_source_system_at_this_epic';
  _wired_by: string;
} {
  return { records: [], _status: 'no_source_system_at_this_epic', _wired_by: wiredBy };
}

/** Decrypt one Tier-1 envelope string with the given field-class context. */
async function decryptField(
  serialized: string,
  pariwarId: string,
  fieldClass: string,
  enc: ExportEncryption,
): Promise<string> {
  const ct = parseEnvelope(serialized);
  const bytes = await decryptTier1(ct, { pariwarId, fieldClass }, enc.kms, enc.kekRef);
  return Buffer.from(bytes).toString('utf-8');
}

/**
 * Assemble the full seven-file export payload + manifest for a member. Every read is tenant-isolated
 * (the caller has opened the scope-tx as `pariwarId`); Tier-1 PII is decrypted (the member is the
 * legitimate audience). Returns a plain object keyed by the export filenames.
 */
/**
 * The two events a staff identity check writes (Story 3.13 DL3) carry the checking staff member's user id as `actor_id`. The
 * member's export names ⛔ staff on them (`2026-11-26-505` item 1, applying DL14 / `-504` item 5: *"a staff name or user id is
 * the staff member's data"*): `member.identity_validation_recorded`, and a `member.kyc_completed` whose `trigger` is
 * `staff_identity_validation` (the same event type from DigiLocker or a fee keeps its actor). Every other event is unchanged.
 */
function isStaffIdentityCheckEvent(eventType: string, payload: unknown): boolean {
  if (eventType === 'member.identity_validation_recorded') return true;
  return (
    eventType === 'member.kyc_completed' &&
    typeof payload === 'object' &&
    payload !== null &&
    (payload as { trigger?: unknown }).trigger === 'staff_identity_validation'
  );
}

/**
 * Story 12.3 (`2026-12-01-538` QE18; 12.1 C8 (b); `2026-12-01-537` Q2 A) — the partner offers the member SHOWED INTEREST in (a
 * `trust_sends` offer: the Trust sends their four details), oldest first: the offer's and the partner's names, the day the interest was
 * shown and the day it was withdrawn (IST, computed in SQL — the same dates the app shows). ⛔ Whether the details were sent, ⛔ any
 * delivery word: `-537` Q2 A — "dates only, app and download" (whether a member must be told who holds their data is counsel's — 12.3
 * KC-6). ⛔ The lead id (the member's consent rows already carry it as `consentArtifactRef` — `consent_records.json`). ⚠ The export runs
 * as `twt_service`: migration 0227 grants it SELECT on the handoffs and the partners (TR34). ⚠ `twt_service` holds NO SELECT on
 * `consent_records` (this read's left join) or on `members`, and roster Row 26 (the jobs login's posture) is OPEN: a spec runs THIS
 * function under a login that is a member of `twt_app` AND `twt_service` (Row 26's option (a)) with each table's SELECT revoked in turn,
 * and a second leg pins that a `twt_service`-ONLY login is refused on `consent_records` (a known gap — `deferred-work.md` 12.3-W6).
 */
export async function readPartnerOfferInterests(
  client: Db,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<
  {
    moduleId: string;
    offerNameEn: string;
    offerNameHi: string;
    partnerNameEn: string;
    partnerNameHi: string;
    interestShownAt: string;
    withdrawnAt: string | null;
  }[]
> {
  const { pariwarId, memberId } = input;
  const rows = await client
    .select({
      moduleId: marketplaceLeadHandoffs.moduleId,
      offerNameEn: marketplaceModules.nameEn,
      offerNameHi: marketplaceModules.nameHi,
      partnerNameEn: marketplacePartners.displayNameEn,
      partnerNameHi: marketplacePartners.displayNameHi,
      interestShownAt: sql<string>`to_char(${marketplaceLeadHandoffs.createdAt} AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')`,
      withdrawnAt: sql<string | null>`to_char(${consentRecords.revokedAt} AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD')`,
    })
    .from(marketplaceLeadHandoffs)
    .innerJoin(
      marketplaceModules,
      and(eq(marketplaceModules.pariwarId, marketplaceLeadHandoffs.pariwarId), eq(marketplaceModules.moduleId, marketplaceLeadHandoffs.moduleId)),
    )
    .innerJoin(
      marketplacePartners,
      and(eq(marketplacePartners.pariwarId, marketplaceModules.pariwarId), eq(marketplacePartners.partnerId, marketplaceModules.partnerId)),
    )
    .leftJoin(
      consentRecords,
      and(eq(consentRecords.pariwarId, marketplaceLeadHandoffs.pariwarId), eq(consentRecords.consentId, marketplaceLeadHandoffs.consentId)),
    )
    .where(and(eq(marketplaceLeadHandoffs.pariwarId, pariwarId), eq(marketplaceLeadHandoffs.memberId, memberId)))
    .orderBy(asc(marketplaceLeadHandoffs.createdAt), asc(marketplaceLeadHandoffs.leadId));
  return rows.map((r) => ({
    moduleId: r.moduleId,
    offerNameEn: r.offerNameEn,
    offerNameHi: r.offerNameHi,
    partnerNameEn: r.partnerNameEn,
    partnerNameHi: r.partnerNameHi,
    interestShownAt: r.interestShownAt,
    withdrawnAt: r.withdrawnAt,
  }));
}

/**
 * Story 3.20 (AC9; `2026-12-24-632` DL6 A) — every designation the member gave, OLDEST first (`asc(createdAt), asc(designationId)` —
 * the postings' order), each with when it was recorded; an erased value is `null` (DL5 A — `anonymizeMember` NULLs the text, the row
 * stays). Its own function so the jobs-login leg runs EXACTLY this read: ⚠ the export runs as `twt_service` — migration 0248 grants it
 * SELECT on `member_designations` (roster Row 26, the jobs login's posture, is OPEN — the leg proves the GRANT, ⛔ production).
 */
export async function readMemberDesignations(
  client: Db,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<{ designation: string | null; recordedAt: string }[]> {
  const rows = await client
    .select({ designation: memberDesignations.designation, createdAt: memberDesignations.createdAt })
    .from(memberDesignations)
    .where(and(eq(memberDesignations.pariwarId, input.pariwarId), eq(memberDesignations.memberId, input.memberId)))
    .orderBy(asc(memberDesignations.createdAt), asc(memberDesignations.designationId));
  return rows.map((r) => ({ designation: r.designation ?? null, recordedAt: r.createdAt.toISOString() }));
}

/**
 * Story 13.7 (AC9; `2026-12-25-640` QE9 A) — the member's invite link: its opaque code and when it was made; `null` when they never made
 * one, `code: null` once erased. Its own function so the jobs-login leg runs EXACTLY this read (0252 grants `twt_service` SELECT; the
 * {@link readMemberDesignations} posture — roster Row 26 is OPEN).
 */
export async function readMemberInviteLink(
  client: Db,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<{ code: string | null; createdAt: string } | null> {
  const rows = await client
    .select({ code: memberInviteLinks.linkCode, createdAt: memberInviteLinks.createdAt })
    .from(memberInviteLinks)
    .where(and(eq(memberInviteLinks.pariwarId, input.pariwarId), eq(memberInviteLinks.memberId, input.memberId)))
    .limit(1);
  const row = rows[0];
  return row === undefined ? null : { code: row.code ?? null, createdAt: row.createdAt.toISOString() };
}

/** Story 13.6a (AC12) — one check about the member, as their download says it. */
export interface MemberReachCheckExport {
  readonly askedOn: string;
  readonly answer: 'reached' | 'not_reached' | 'closed_other' | 'not_yet' | 'taken_back';
  readonly answeredOn: string | null;
}

/**
 * Story 13.6a (AC12; `2026-12-29-722` Q4 A) — every time a field worker told the Trust they could not reach this member, OLDEST first: the day, and whether
 * the Trust reached them. An open one is `not_yet`; one the worker took back is `taken_back` (the Trust still holds it). ⛔ The worker's or the officer's name,
 * id or code, ⛔ that the number was shown — so none of them is SELECTED. By the member's `attribution_id`s, which the caller has already read: ⛔ a join to
 * `member_attribution`, on which `twt_service` holds no SELECT. Its own function so the jobs-login leg runs EXACTLY this read: the export runs as `twt_service`,
 * whose Pariwars RLS does ⛔ separate — the filter names the Pariwar (0271 grants it SELECT; roster Row 26 is OPEN).
 */
export async function readMemberReachChecks(
  client: Db,
  input: { readonly pariwarId: PariwarId; readonly attributionIds: readonly MemberAttributionId[] },
): Promise<MemberReachCheckExport[]> {
  if (input.attributionIds.length === 0) return []; // joined without a field worker's code
  const rows = await client
    .select({
      askedOn: sql<string>`(${fieldWorkerReachChecks.askedAt} AT TIME ZONE 'Asia/Kolkata')::date::text`,
      status: fieldWorkerReachChecks.status,
      outcome: fieldWorkerReachChecks.outcome,
      checkedOn: sql<string | null>`(${fieldWorkerReachChecks.checkedAt} AT TIME ZONE 'Asia/Kolkata')::date::text`,
    })
    .from(fieldWorkerReachChecks)
    .where(and(eq(fieldWorkerReachChecks.pariwarId, input.pariwarId), inArray(fieldWorkerReachChecks.attributionId, [...input.attributionIds])))
    .orderBy(asc(fieldWorkerReachChecks.askedAt), asc(fieldWorkerReachChecks.checkId));
  return rows.map((r) => ({
    askedOn: r.askedOn,
    answer: r.status === 'open' ? 'not_yet' : r.status === 'withdrawn' ? 'taken_back' : r.outcome!,
    answeredOn: r.status === 'checked' ? r.checkedOn : null,
  }));
}

/** One vote of the member in a poll (Story 7.22). */
export interface MemberPollVoteExport {
  readonly votedOn: string;
  readonly stopped: boolean;
  readonly question: { readonly en: string; readonly hi: string } | null;
  readonly choices: readonly { readonly en: string; readonly hi: string }[];
}

/**
 * Story 7.22 (AC14; `2026-12-30-730` DL10 A) — every vote of this member, OLDEST first: the day, the question and what they chose. Of a poll that was STOPPED
 * only the day (as the app: `polls` M10). ⚠ This is the ONE place that joins a member to their choice; ⛔ nobody else's vote, ⛔ the result, ⛔ who decided.
 * Its own function so the jobs-login leg runs EXACTLY this read: the export runs as `twt_service`, whose Pariwars RLS does ⛔ separate — the filter names the
 * Pariwar, in both tables (0272 grants it SELECT on them).
 */
export async function readMemberPollVotes(
  client: Db,
  input: { readonly pariwarId: PariwarId; readonly memberId: MemberId },
): Promise<MemberPollVoteExport[]> {
  const rows = await client
    .select({
      votedOn: sql<string>`(${surveyResponses.submittedAt} AT TIME ZONE 'Asia/Kolkata')::date::text`,
      status: surveys.status,
      questions: surveys.questions,
      answers: surveyResponses.answers,
    })
    .from(surveyResponses)
    .innerJoin(surveys, and(eq(surveys.pariwarId, surveyResponses.pariwarId), eq(surveys.surveyId, surveyResponses.surveyId)))
    .where(and(eq(surveyResponses.pariwarId, input.pariwarId), eq(surveyResponses.memberId, input.memberId)))
    .orderBy(asc(surveyResponses.submittedAt), asc(surveyResponses.surveyId));
  return rows.map((r) => {
    if (r.status === 'closed') return { votedOn: r.votedOn, stopped: true, question: null, choices: [] };
    // One question since Story 7.22. ⚠ Only test databases hold a poll with more, or with a written answer.
    const question = r.questions[0];
    const chosen = r.answers.find((a) => a.question_id === question?.question_id)?.selected_option_ids ?? [];
    return {
      votedOn: r.votedOn,
      stopped: false,
      question: question === undefined ? null : { en: question.question_text, hi: question.question_text_hi },
      choices: (question?.options ?? []).filter((o) => chosen.includes(o.option_id)).map((o) => ({ en: o.option_text, hi: o.option_text_hi })),
    };
  });
}

export async function assembleMemberExport(
  client: Db,
  enc: ExportEncryption,
  params: AssembleMemberExportParams,
): Promise<Record<string, unknown>> {
  return (await assembleMemberExportWithPolicy(client, enc, params)).sections;
}

/** Build output and the exact gate verdict that produced it, for atomic persistence by the worker. */
export async function assembleMemberExportWithPolicy(
  client: Db,
  enc: ExportEncryption,
  params: AssembleMemberExportParams,
): Promise<{ sections: Record<string, unknown>; offerSectionsWithheld: boolean }> {
  const { exportId, memberId, pariwarId, now } = params;

  // ── profile.json ────────────────────────────────────────────────────────────────────────────────
  const [memberRow] = await client
    .select()
    .from(members)
    .where(eq(members.memberId, memberId))
    .limit(1);

  const [identityRow] = await client
    .select()
    .from(memberIdentities)
    .where(eq(memberIdentities.memberId, memberId))
    .limit(1);

  const [kycRow] = await client
    .select()
    .from(memberKycProfiles)
    .where(eq(memberKycProfiles.memberId, memberId))
    .limit(1);

  const [addressRow] = await client
    .select()
    .from(memberAddresses)
    .where(eq(memberAddresses.memberId, memberId))
    .orderBy(desc(memberAddresses.createdAt))
    .limit(1);

  const nomineeRows = await client
    .select()
    .from(memberNominees)
    .where(eq(memberNominees.memberId, memberId))
    .orderBy(asc(memberNominees.rank));

  // Story 6.20 (D11) — the declaration HISTORY, with the marks of every LIVE determination on it.
  const versionRows = await client
    .select()
    .from(memberNomineeVersions)
    .where(eq(memberNomineeVersions.memberId, memberId))
    .orderBy(asc(memberNomineeVersions.rank), asc(memberNomineeVersions.versionNo));
  const liveMarks =
    versionRows.length === 0
      ? []
      : await client
          .select({ versionId: nomineeDeterminationItems.versionId, mark: nomineeDeterminationItems.mark })
          .from(nomineeDeterminationItems)
          .innerJoin(
            nomineeDeterminations,
            eq(nomineeDeterminations.determinationId, nomineeDeterminationItems.determinationId),
          )
          .where(
            and(
              inArray(
                nomineeDeterminationItems.versionId,
                versionRows.map((v) => v.versionId),
              ),
              isNull(nomineeDeterminations.supersededAt),
            ),
          );

  const medicalRows = await client
    .select()
    .from(memberMedicalDisclosures)
    .where(eq(memberMedicalDisclosures.memberId, memberId))
    .orderBy(asc(memberMedicalDisclosures.createdAt));

  // Story 6.36a (AC9) — each posting with the workplace it names (its name and kind — Tier 3, the member's own) and its
  // start date; then every *"isn't listed"* request the member made, with the text THEY typed.
  const postingRows = await client
    .select({
      district: memberPostings.district,
      pariwarRef: memberPostings.pariwarRef,
      isRetirement: memberPostings.isRetirement,
      createdAt: memberPostings.createdAt,
      startedOn: memberPostings.startedOn,
      workplaceRequestId: memberPostings.workplaceRequestId,
      workplaceName: workplaces.name,
      workplaceKind: workplaces.kind,
    })
    .from(memberPostings)
    .leftJoin(workplaces, and(eq(workplaces.pariwarId, memberPostings.pariwarId), eq(workplaces.workplaceId, memberPostings.workplaceId)))
    .where(eq(memberPostings.memberId, memberId))
    .orderBy(asc(memberPostings.createdAt), asc(memberPostings.postingId));

  const workplaceRequestRows = await client
    .select()
    .from(workplaceRequests)
    .where(eq(workplaceRequests.memberId, memberId))
    .orderBy(asc(workplaceRequests.createdAt), asc(workplaceRequests.requestId));

  const attributionRows = await client
    .select()
    .from(memberAttribution)
    .where(eq(memberAttribution.memberId, memberId));

  const mobile =
    identityRow !== undefined
      ? await decryptField(
          identityRow.mobileCiphertext,
          MEMBER_IDENTITY_NAMESPACE,
          FIELD_CLASS_MOBILE,
          enc,
        )
      : null;

  const kyc =
    kycRow !== undefined
      ? {
          name: await decryptField(kycRow.nameCiphertext, pariwarId, FIELD_CLASS_KYC, enc),
          dob: await decryptField(kycRow.dobCiphertext, pariwarId, FIELD_CLASS_KYC, enc),
          aadhaarMaskedId: kycRow.aadhaarMaskedId ?? null,
          verificationStrength: kycRow.verificationStrength,
          source: kycRow.source,
          trusteeVerified: kycRow.trusteeVerified,
          photoPresent: kycRow.photoCiphertext !== null,
        }
      : null;

  const address =
    addressRow !== undefined
      ? {
          addressLine: await decryptField(
            addressRow.addressLineCiphertext,
            pariwarId,
            FIELD_CLASS_ADDRESS,
            enc,
          ),
          locale: addressRow.locale,
          recordedAt: addressRow.createdAt.toISOString(),
        }
      : null;

  const nominees = await Promise.all(
    nomineeRows.map(async (n) => ({
      rank: n.rank,
      name: await decryptField(n.nameCiphertext, pariwarId, FIELD_CLASS_NOMINEE, enc),
      relationship: n.relationship,
      mobile: await decryptField(n.mobileCiphertext, pariwarId, FIELD_CLASS_NOMINEE, enc),
      address:
        n.addressCiphertext !== null
          ? await decryptField(n.addressCiphertext, pariwarId, FIELD_CLASS_NOMINEE, enc)
          : null,
      splitPct: n.splitPct,
    })),
  );

  const nomineeHistory = await Promise.all(
    versionRows.map(async (v) => ({
      rank: v.rank,
      versionNo: v.versionNo,
      kind: v.kind,
      source: v.source,
      name: v.nameCiphertext !== null ? await decryptField(v.nameCiphertext, pariwarId, FIELD_CLASS_NOMINEE, enc) : null,
      relationship: v.relationship,
      mobile: v.mobileCiphertext !== null ? await decryptField(v.mobileCiphertext, pariwarId, FIELD_CLASS_NOMINEE, enc) : null,
      address: v.addressCiphertext !== null ? await decryptField(v.addressCiphertext, pariwarId, FIELD_CLASS_NOMINEE, enc) : null,
      splitPct: v.splitPct,
      recordedAt: v.recordedAt.toISOString(),
      effectiveAt: v.effectiveAt.toISOString(),
      determinationMarks: liveMarks.filter((m) => m.versionId === v.versionId).map((m) => m.mark),
    })),
  );

  const medicalDisclosures = await Promise.all(
    medicalRows.map(async (m) => ({
      imaListVersion: m.imaListVersion,
      disclosedConditions: await decryptField(
        m.disclosedConditionsCiphertext,
        pariwarId,
        FIELD_CLASS_MEDICAL,
        enc,
      ),
      additionalContext:
        m.additionalContextCiphertext !== null
          ? await decryptField(m.additionalContextCiphertext, pariwarId, FIELD_CLASS_MEDICAL, enc)
          : null,
      conditionCount: m.conditionCount,
      acknowledgedAt: m.acknowledgedAt.toISOString(),
    })),
  );

  // Story 6.36b (SW17, AC12) — PEOPLE WHO KNOW ME: the people the member NAMED and the members who named THEM, every link,
  // each with ONLY the name the member already saw, in the member-to-member form the app shows (the Pariwar's presentation
  // mode): a named person's once they had ACCEPTED (an `asked` or declined link showed only the name the member saved on
  // their phone — ⛔ kept by the Trust); a namer's always (the request showed it). ⛔ No member id, ⛔ no number.
  const knownPeopleLinks = await getKnownPeopleForExport(client, { pariwarId, memberId });
  // Story 6.36e (NE10) — read here so the presentation mode is resolved for a member whose ONLY other-member names are marks.
  const nomineeLinkRows = await getNomineeLinksForExport(client, { pariwarId, memberId });
  const presentationMode =
    knownPeopleLinks.named.length + knownPeopleLinks.namedBy.length + nomineeLinkRows.marked.length + nomineeLinkRows.namedBy.length === 0
      ? null
      : await resolvePublicNamePresentationMode(client, pariwarId);
  const readSeenName = async (otherId: string): Promise<string | null> => {
    if (presentationMode === null) return null;
    const [other] = await client.select().from(memberKycProfiles).where(eq(memberKycProfiles.memberId, otherId as MemberId)).limit(1);
    if (other === undefined || other.nameCiphertext === null) return null;
    let stored: string;
    try {
      stored = await decryptField(other.nameCiphertext, pariwarId, FIELD_CLASS_KYC, enc);
    } catch {
      return null; // ⛔ another member's unreadable name never fails THIS member's export
    }
    if (stored === ANONYMIZED_SENTINEL) return null;
    const shown = resolveMemberFacingDeceasedName(presentationMode, stored).trim();
    return shown === '' ? null : shown;
  };
  // ONE read per other member: a mark carried through re-saves, or the same person on several lists, names them once.
  const seenNames = new Map<string, Promise<string | null>>();
  const seenName = (otherId: string): Promise<string | null> => {
    let known = seenNames.get(otherId);
    if (known === undefined) {
      known = readSeenName(otherId);
      seenNames.set(otherId, known);
    }
    return known;
  };
  // ⭐ `2026-10-15-333` call 3 — the export says ⛔ more about the OTHER member than the app showed: (a) a link the other
  // member's erasure ended reads `ended` on BOTH lists (⛔ `erased` — the app's row simply vanishes, SW14 (3)); (b) the
  // members-who-named-me list carries ⛔ `foundBy` (it describes the NAMER's phone).
  // ⭐ `2026-10-15-334` call 1 narrows (a)'s "the rest as built" on the members-who-named-me list: there a REMOVAL, an
  // ERASURE and an OPEN request whose namer a claim names (hidden from the list — `-333` call 1) each simply LEAVE the list
  // in the app, so each reads the SAME — `ended`, ⛔ name, ⛔ end date; the member's own facts (asked, answered) stay. ⛔ A
  // missing name or end date marking an erasure or a reported death. The member's OWN ends and an `accepted` link (kept,
  // withdrawable) are untouched.
  const exportLink = async (l: KnownPeopleExportRow, nameSeen: boolean) => ({
    name: nameSeen ? await seenName(l.otherMemberId) : null,
    state: l.state === 'erased' ? ('ended' as const) : l.state,
    askedAt: l.askedAt.toISOString(),
    respondedAt: l.respondedAt?.toISOString() ?? null,
    endedAt: l.endedAt?.toISOString() ?? null,
  });
  // `2026-10-15-335` call 1: a request the member did ⛔ answer whose namer's claim was FILED while it was still open (before
  // `asked_at` + 30 days) was hidden then (`-333` call 1) — it reads `ended` for good, recorded `lapsed` or ⛔; one that
  // had lapsed before any claim stays `lapsed`, like any lapse. ⛔ Decided by the export's date: a day-30 switch from
  // `ended` to `lapsed` told a reported death apart from a removal across two exports (fix-diff review round 3).
  // ⭐ Story 3.14b (AC6; `-334` / `-335` call 1 applied): the SAME for a request whose namer was REMOVED (moderation status
  // `terminated`) when it stopped being open — the app hides it (`listRequestsNamingMe`), so it reads `ended`, ⛔ name.
  // ⭐ Story 3.14b (code review R1-P1; `-613` dated line 2026-12-20): the same when the READER (this member) was removed when it
  // stopped being open — the app hides every still-open request naming a removed reader, so the export follows that list too
  // (the nominee export already does, `-613` DL9 A). ⛔ A new disclosure rule: `-334` / `-335` call 1 applied to the second side.
  const hiddenWhileOpen = (l: KnownPeopleExportRow) =>
    (l.state === 'asked' || l.state === 'lapsed') &&
    l.respondedAt === null &&
    (l.otherClaimFiledWhileOpen || l.otherRemovedWhileOpen || l.selfRemovedWhileOpen);
  const leftMyListNotByMe = (l: KnownPeopleExportRow) => l.state === 'removed' || l.state === 'erased' || hiddenWhileOpen(l);
  // ⚠ ONE row at a time: each name is a `client.select` on the export's ONE scoped client, and concurrent queries on one
  // pg client are deprecated (pg@9 removes them) — `Promise.all` here issued them together (fix-diff review round 2).
  const named = [];
  for (const l of knownPeopleLinks.named) {
    named.push({ ...(await exportLink(l, l.respondedAt !== null && l.state !== 'declined')), foundBy: l.foundBy });
  }
  const namedBy = [];
  for (const l of knownPeopleLinks.namedBy) {
    namedBy.push(
      leftMyListNotByMe(l)
        ? { name: null, state: 'ended' as const, askedAt: l.askedAt.toISOString(), respondedAt: l.respondedAt?.toISOString() ?? null, endedAt: null }
        : await exportLink(l, true),
    );
  }
  const knownPeople = { named, namedBy };

  // ── ⭐ Story 12.4b (`2026-12-02-544` Q2 B, Trustee-ratified: *"Leave both out while the death report stands."*; built per
  // `2026-12-03-548` QE5) — while the member's death report stands, BOTH offer sections below are EMPTY: the partner forms they
  // opened and the partner offers they showed interest in. ONE read, at BUILD time (the ZIP is assembled here, later than the
  // request), through the claim module's ONE rule — ⛔ a copy of its SQL (N1). When it stands, ⛔ neither offer read runs, so
  // nothing about the offers enters the build. The KEYS stay (`ProfileSection` is strict-parsed by the job — an empty array,
  // ⛔ a missing key). Every other section is unchanged (`2026-12-03-549` Q1 A: the consent record and the activity log stay
  // complete). ⚠ This is a CONTENT rule for two sections, so it lives with the sections — the export handler's "never in
  // `assemble.ts`" comment governs lifecycle REFUSALS (`-548` QE5 records the departure by name).
  const offerSectionsWithheld = await isDeathReportStanding(client, pariwarId, memberId);

  // ── Story 12.5b (`2026-11-22-489` QE8; `-486` R2 C) — the record that the member opened a partner's own page: each opening the
  // Trust still holds (it removes each one 90 days after it was made — W15), with the offer's two names and when. ⛔ Anything the
  // member typed on the partner's page — the Trust never sees it. An export lists them "like any other member record" (`-486`).
  // ⚠ The matching `ProfileSection.partnerOfferVisits` field is in the SAME change (the jobs strict-parse — G19, TR12).
  const partnerOfferVisitRows = offerSectionsWithheld
    ? []
    : await client
        .select({
          moduleId: marketplacePartnerFormVisits.moduleId,
          offerNameEn: marketplaceModules.nameEn,
          offerNameHi: marketplaceModules.nameHi,
          openedAt: marketplacePartnerFormVisits.openedAt,
        })
        .from(marketplacePartnerFormVisits)
        .innerJoin(
          marketplaceModules,
          and(eq(marketplaceModules.pariwarId, marketplacePartnerFormVisits.pariwarId), eq(marketplaceModules.moduleId, marketplacePartnerFormVisits.moduleId)),
        )
        .where(and(eq(marketplacePartnerFormVisits.pariwarId, pariwarId), eq(marketplacePartnerFormVisits.memberId, memberId)))
        .orderBy(asc(marketplacePartnerFormVisits.openedAt), asc(marketplacePartnerFormVisits.visitId));
  const partnerOfferVisits = partnerOfferVisitRows.map((v) => ({
    moduleId: v.moduleId,
    offerNameEn: v.offerNameEn,
    offerNameHi: v.offerNameHi,
    openedAt: v.openedAt.toISOString(),
  }));

  // ── Story 12.3 (`2026-12-01-538` QE18; `2026-12-01-537` Q2 A) — the partner offers the member SHOWED INTEREST in: see
  // {@link readPartnerOfferInterests} (the read lives in its own function so the TR34 leg can run EXACTLY this read on the jobs login's
  // privileges, ⛔ a copy of its SQL). ⚠ The matching `ProfileSection.partnerOfferInterests` field is in the SAME change (TR12).
  const partnerOfferInterests = offerSectionsWithheld ? [] : await readPartnerOfferInterests(client, { pariwarId, memberId });

  // ── Story 3.13 (DL14, amended by `2026-11-26-504` item 5) — the staff IDENTITY CHECKS in life: each act, oldest first.
  // ⛔ The staff NOTE (the Panel was told it "stays with staff"; `deferred-work.md` `3.13-R1-W6` holds the question) and ⛔
  // staff attribution (`decided_by_*` is the staff member's data). The columns are PICKED, ⛔ `select()`: the note's
  // ciphertext never leaves the table here, so a later edit cannot leak it by spreading a row.
  // ⚠ The matching `ProfileSection.identityChecks` field is in the SAME change (the jobs strict-parse — TR12).
  const identityCheckRows = await client
    .select({
      decidedAt: memberIdentityValidations.decidedAt,
      outcome: memberIdentityValidations.outcome,
      evidenceKind: memberIdentityValidations.evidenceKind,
      documentKind: memberIdentityValidations.documentKind,
      notConfirmedReason: memberIdentityValidations.notConfirmedReason,
    })
    .from(memberIdentityValidations)
    .where(and(eq(memberIdentityValidations.pariwarId, pariwarId), eq(memberIdentityValidations.memberId, memberId)))
    .orderBy(asc(memberIdentityValidations.decidedAt), asc(memberIdentityValidations.validationId));
  const identityChecks = identityCheckRows.map((v) => ({
    decidedAt: v.decidedAt.toISOString(),
    outcome: v.outcome,
    evidenceKind: v.evidenceKind ?? null,
    documentKind: v.documentKind ?? null,
    notConfirmedReason: v.notConfirmedReason ?? null,
  }));

  // ── Story 3.16 (AC 14, `-531` Q5 A) — every identity photo the member uploaded: kind, when, held / destroyed and why. The
  // columns are PICKED: ⛔ the object key's ciphertext, ⛔ `destroyed_by_actor_id` (staff data), ⛔ the bytes (never in the DB).
  // ⚠ The matching `ProfileSection.identityDocuments` field is in the SAME change (the jobs strict-parse — TR12).
  const identityDocumentRows = await client
    .select({
      kind: memberIdentityDocuments.kind,
      capturedAt: memberIdentityDocuments.capturedAt,
      destroyedAt: memberIdentityDocuments.destroyedAt,
      destroyedReason: memberIdentityDocuments.destroyedReason,
    })
    .from(memberIdentityDocuments)
    .where(and(eq(memberIdentityDocuments.pariwarId, pariwarId), eq(memberIdentityDocuments.memberId, memberId)))
    .orderBy(asc(memberIdentityDocuments.capturedAt), asc(memberIdentityDocuments.documentId));
  const identityDocuments = identityDocumentRows.map((d) => ({
    kind: d.kind,
    capturedAt: d.capturedAt.toISOString(),
    status: d.destroyedAt === null ? ('held' as const) : ('destroyed' as const),
    destroyedReason: d.destroyedAt === null ? null : (d.destroyedReason ?? null),
  }));

  // ── Story 6.36e (NE10, V25) — the nominee MARKS, each with ONLY the name the member already saw. ⭐ `2026-10-24-399` (extends
  // `-333` call 3(a) and `-334` call 1 to these lists): `getNomineeLinksForExport` has already read an ERASED link as `ended`,
  // marked a name SEEN only where the app showed it (the marked member's once they CONFIRMED; the declarer's only on a `live`
  // mark whose declarer no claim names), and collapsed a mark carried through re-saves to ONE `namedBy` row — so this block
  // only resolves the names it was told the member saw. ⛔ a member id, ⛔ a number. `(rank, versionNo)` joins a mark to
  // `nomineeHistory[]`. ONE row at a time (one scoped client — above).
  const marked = [];
  for (const l of nomineeLinkRows.marked) {
    marked.push({
      rank: l.rank,
      versionNo: l.versionNo,
      state: l.state,
      answer: l.answer,
      askedAt: l.askedAt.toISOString(),
      name: l.nameSeen ? await seenName(l.otherMemberId) : null,
    });
  }
  // `namedBy`: a name rides only on a row the app lists to this member (`nameSeen`); a lapsed member's rows all read `ended`, no
  // name, until they renew (`-399` call 2 — see `shapeNomineeLinkExport`).
  const markedBy = [];
  for (const l of nomineeLinkRows.namedBy) {
    markedBy.push({
      state: l.state,
      answer: l.answer,
      askedAt: l.askedAt.toISOString(),
      name: l.nameSeen ? await seenName(l.otherMemberId) : null,
    });
  }
  const nomineeLinks = { marked, namedBy: markedBy };

  const profile = {
    memberId,
    pariwarId,
    state: memberRow?.state ?? null,
    lockInDaysAtJoin: memberRow?.lockInDaysAtJoin ?? null,
    // Story 6.35 (LS12 (a)) — a choice the Trust keeps about the member is the member's data.
    preferredLanguage: memberRow?.preferredLocale ?? null,
    createdAt: memberRow?.createdAt.toISOString() ?? null,
    identity: mobile !== null ? { mobile } : null,
    kyc,
    address,
    nominees,
    nomineeHistory,
    medicalDisclosures,
    postings: postingRows.map((p) => ({
      district: p.district,
      pariwarRef: p.pariwarRef ?? null,
      isRetirement: p.isRetirement,
      recordedAt: p.createdAt.toISOString(),
      workplace: p.workplaceName !== null && p.workplaceKind !== null ? { name: p.workplaceName, kind: p.workplaceKind } : null,
      notListed: p.workplaceRequestId !== null,
      startedOn: p.startedOn ?? null,
    })),
    // Story 3.20 (AC9; DL6 A) — every designation the member gave and when, oldest first; an erased value is `null`.
    designations: await readMemberDesignations(client, { pariwarId, memberId }),
    // Story 13.7 (AC9; QE9 A) — the code of the member's own invite link and when it was made; ⛔ whom they invited (the Trust does not know).
    inviteLink: await readMemberInviteLink(client, { pariwarId, memberId }),
    // Story 13.6a (AC12; `2026-12-29-722` Q4 A) — when a field worker said they could not reach the member, and whether the Trust did; ⛔ who.
    reachChecks: await readMemberReachChecks(client, { pariwarId, attributionIds: attributionRows.map((r) => r.attributionId) }),
    // Story 7.22 (AC14; `2026-12-30-730` DL10 A) — the member's own votes; a stopped poll without its words.
    pollVotes: await readMemberPollVotes(client, { pariwarId, memberId }),
    workplaceRequests: workplaceRequestRows.map((r) => ({
      district: r.district,
      typedName: r.typedName ?? null,
      typedPlace: r.typedPlace ?? null,
      startedOn: r.startedOn,
      state: r.state,
      recordedAt: r.createdAt.toISOString(),
      resolvedAt: r.resolvedAt?.toISOString() ?? null,
    })),
    attribution: attributionRows.map((a) => ({
      attributionSource: a.attributionSource,
      capturedAt: a.capturedAt.toISOString(),
    })),
    knownPeople,
    nomineeLinks,
    partnerOfferVisits,
    partnerOfferInterests,
    identityChecks,
    identityDocuments,
  };

  // ── consent_records.json ── full history (grants + revocations); no cap — this is a data-export,
  // not a paginated API response. Query directly to bypass listConsents' 200-row ceiling (Story 1.14
  // pagination cap applies to API surfaces, not portability exports — AC2 requires "all" records).
  const consentRows = await client
    .select()
    .from(consentRecords)
    .where(and(eq(consentRecords.pariwarId, pariwarId), eq(consentRecords.subjectId, memberId)))
    .orderBy(desc(consentRecords.grantedAt));
  const consentRecordsSection = {
    records: consentRows.map((c) => ({
      consentId: c.consentId,
      consentType: c.consentType,
      grantedAt: c.grantedAt.toISOString(),
      revokedAt: c.revokedAt?.toISOString() ?? null,
      revocationReason: c.revocationReason ?? null,
      consentArtifactRef: c.consentArtifactRef ?? null,
    })),
  };

  // ── payment_receipts.json ── Vyawastha Shulk receipts (Story 3.6b; contribution payments = Epic 8) ─
  const receiptRows = await client
    .select()
    .from(vyawasthaShulkReceipts)
    .where(eq(vyawasthaShulkReceipts.memberId, memberId))
    .orderBy(asc(vyawasthaShulkReceipts.paidAt));
  const paymentReceiptsSection = {
    records: receiptRows.map((r) => ({
      receiptId: r.receiptId,
      tr: r.tr,
      utr: r.utr,
      amountInr: r.amountInr,
      paymentMethod: r.paymentMethod,
      paidAt: r.paidAt.toISOString(),
      validThrough: r.validThrough.toISOString(),
    })),
  };

  // ── event_stream.json ── the member's full events_log stream, ordered by event_version (canonical) ─
  const eventRows = await listMemberEvents(client, memberId);
  const eventStreamSection = {
    records: eventRows.map((e) => ({
      eventId: e.eventId,
      eventType: e.eventType,
      eventVersion: e.eventVersion,
      occurredAt: e.occurredAt.toISOString(),
      actorId: isStaffIdentityCheckEvent(e.eventType, e.payload) ? null : (e.actorId ?? null),
      payload: e.payload,
    })),
  };

  // ── audit_history.json ── audit lines where this member is the actor (Story 1.10) ──────────────────
  const auditRows = await client
    .select()
    .from(auditLogEntries)
    .where(and(eq(auditLogEntries.actorId, memberId), eq(auditLogEntries.pariwarId, pariwarId)))
    .orderBy(asc(auditLogEntries.seq));
  const auditHistorySection = {
    records: auditRows.map((a) => ({
      auditId: a.auditId,
      action: a.action,
      resourceLocator: a.resourceLocator,
      responseStatus: a.responseStatus,
      recordedAt: a.recordedAt.toISOString(),
      actorRole: a.actorRole ?? null,
    })),
  };

  // ── manifest.json ──────────────────────────────────────────────────────────────────────────────────
  const manifest = {
    exportId,
    memberId,
    pariwarId,
    generatedAt: now.toISOString(),
    schemaVersion: EXPORT_SCHEMA_VERSION,
    files: [
      EXPORT_FILENAMES.PROFILE,
      EXPORT_FILENAMES.CONSENT,
      EXPORT_FILENAMES.PAYMENT,
      EXPORT_FILENAMES.EVENT_STREAM,
      EXPORT_FILENAMES.AUDIT,
      EXPORT_FILENAMES.CONTRIBUTION,
      EXPORT_FILENAMES.CLAIM,
    ],
  };

  const sections = {
    [EXPORT_FILENAMES.PROFILE]: profile,
    [EXPORT_FILENAMES.CONSENT]: consentRecordsSection,
    [EXPORT_FILENAMES.PAYMENT]: paymentReceiptsSection,
    [EXPORT_FILENAMES.EVENT_STREAM]: eventStreamSection,
    [EXPORT_FILENAMES.AUDIT]: auditHistorySection,
    // Schema-stable EMPTY placeholders — real reads wire in when Epics 8/6 land (Dev Notes §Content scope).
    [EXPORT_FILENAMES.CONTRIBUTION]: emptySection('Epic 8'),
    [EXPORT_FILENAMES.CLAIM]: emptySection('Epic 6'),
    [EXPORT_FILENAMES.MANIFEST]: manifest,
  };
  return { sections, offerSectionsWithheld };
}

/**
 * The member's full raw `events_log` history, ordered by `event_version` (the canonical record — the
 * deterministic order, NOT `occurred_at` which can tie; mirrors getMemberStateAt's replay-order
 * discipline). Reads the table directly (domain owns it; cannot import @twt/events — the cycle).
 * Tenant scope is enforced by RLS (the caller set `app.pariwar_id`); the query filters by `stream_id`
 * (= member_id), which is globally unique.
 */
export async function listMemberEvents(
  client: Db,
  memberId: MemberId,
): Promise<(typeof eventsLog.$inferSelect)[]> {
  return client
    .select()
    .from(eventsLog)
    .where(eq(eventsLog.streamId, memberId))
    .orderBy(asc(eventsLog.eventVersion));
}
