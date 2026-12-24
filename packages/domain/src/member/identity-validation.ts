// Staff check a TYPED-IN identity while the member is alive — Story 3.13 (Task 2.2; DL1–DL5, DL9–DL11; N1–N4, N6, N7).
// Transport-free.
//
// PRD FR-2: *"KYC fields are entered manually and the member becomes `pending-valid` until trustee validation."*
// `2026-11-25-502` Q1 A (Trustee-ratified): the member shows an original government photo ID, in person or on a video
// call; staff check the name, date of birth and photo against what was typed in; *"nothing is copied or kept"*.
// This module VALIDATES and RECORDS the staff member's act; it ⛔ decides nothing itself, ⛔ opens no ciphertext (the
// note arrives ALREADY ENCRYPTED; the detail read returns ciphertext as stored — the API decrypts).
//
// ── The writer's order (`recordIdentityValidation`) ─────────────────────────────────────────────────────────────
//   (0) the SHAPE — display; what each outcome carries (0218's coherence CHECK, refused before any read);
//   (1) ⭐ the DEATH LOCK, FIRST (DL5, N3, Trap 3) — `lockAndReadDeathReport` takes the claim INTAKE key for
//       `(pariwarId, memberId)` and reads the ONE predicate. A standing report ⇒ `death_reported`: 6.39 re-reads
//       `trustee_verified` on every call, so a validation mid-claim would silently drop its identity half. The same
//       key serialises two staff acts on one member — ⛔ second advisory lock (the projector's stream-version
//       conflict is the backstop);
//   (2) the member, its lifecycle state (replayed, unbounded — the clock-domain note on `getCurrentMemberState`), its
//       moderation overlay and its KYC standing;
//   (3) ELIGIBILITY (DL4) — one pure function, shared with the reveal (DL6a) and the detail read;
//   (4) supersede the live act (`re_checked`) and insert the new one;
//   (5) `confirmed` ⇒ `markKycTrusteeVerified` (DL2 — the narrow UPDATE, ⛔ the identity columns, N2); ⛔ row matched ⇒
//       `not_eligible` and the caller rolls the whole transaction back;
//   (6) `member.identity_validation_recorded` through `projectMemberState` (DL3 — the ONE projector);
//   (7) `confirmed` from `pending-valid` ONLY ⇒ ALSO `member.kyc_completed` (`pending-valid → active`, the reducer's
//       existing arm, N7). From `lock-in` ⛔ (Trap 2 — its `to_state: 'active'` would be false audit metadata).
//       ⭐ Story 3.14 (AC5 (b), `deferred-work.md` 3.13-R1-W3, `-582` item 8): "from `pending-valid`" is the state
//       REPLAYED after the marker at (6) (`marker.state`), ⛔ the read at (2). Row 3-14's lock-in expiry tick is the
//       first OTHER writer of the member stream; it takes the intake key first too (the DEFENCE — it serialises with
//       (1)), so between (2) and (6) nothing it writes can land. This is the BACKSTOP for a writer that does NOT take
//       the key: if one commits `member.lock_in_expired` between (2) and (6), the member is `pending-valid` at the
//       marker and still gets `kyc_completed` — never stranded in `pending-valid` with `trustee_verified = true`
//       (staff would get `already_verified` and DigiLocker cannot help). ⚠ Known-stale audit metadata in that order:
//       the marker's own `from_state` / `to_state` are built BEFORE its append and keep the (2) state (`lock-in`).
//
// ⛔ PII: ⛔ name, ⛔ note, ⛔ document kind, ⛔ reason in any event (DL3) — the record holds those.

import { and, desc, eq, isNull, sql } from 'drizzle-orm';
import type pg from 'pg';

import { lockAndReadDeathReport } from '../claim/death-report-lock.js';
import { isDeathReportStanding, noStandingDeathReportSql } from '../claim/death-report.js';
import { bindScopedDb, type Db } from '../db.js';
import type { MemberId, MemberIdentityValidationId, PariwarId } from '../ids/index.js';
import {
  isKycIdentityVerified,
  isKycStrengthStaffCheckable,
  KYC_STAFF_CHECKABLE_STRENGTHS,
} from '../kyc/identity-verified.js';
import { holdsEveryKind, readSubmittedIdentityDocumentSet } from '../kyc/identity-documents.js';
import { getMemberKycProfile } from '../kyc/profile-read.js';
import { markKycTrusteeVerified } from '../kyc/profile-write.js';
import { clampLimit } from '../pagination.js';
import {
  IDENTITY_VALIDATION_DOCUMENT_KINDS,
  IDENTITY_VALIDATION_EVIDENCE_KINDS,
  IDENTITY_VALIDATION_IN_PERSON_EVIDENCE_KINDS,
  IDENTITY_VALIDATION_IN_PERSON_REASONS,
  IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS,
  IDENTITY_VALIDATION_OUTCOMES,
  IDENTITY_VALIDATION_REASONS_WITH_DOCUMENT,
  IDENTITY_VALIDATION_UPLOAD_ONLY_REASONS,
  IDENTITY_VALIDATION_UPLOAD_REVIEW_REASONS,
  type IdentityValidationDocumentKind,
  type IdentityValidationEvidenceKind,
  type IdentityValidationNotConfirmedReason,
  type IdentityValidationOutcome,
  memberIdentityValidations,
} from '../schema/member_identity_validations.js';
import {
  MEMBER_KYC_VERIFICATION_STRENGTHS,
  memberKycProfiles,
  type MemberKycProfileRow,
  type MemberKycVerificationStrength,
} from '../schema/member_kyc_profiles.js';
import { memberPostings } from '../schema/member_postings.js';
import { getMemberDesignationLatest } from './designation.js';
import { members } from '../schema/members.js';
import { workplaces } from '../schema/workplaces.js';
import { getCurrentMemberModerationOverlay } from './moderation/overlay.js';
import { MODERATION_ACTION_EVENT_TYPES, MODERATION_EVENT_TYPES, type ModerationStatus } from './moderation/status.js';
import { projectMemberState } from './project.js';
import { getCurrentMemberState, memberExists } from './read.js';
import type { MemberLifecycleState } from './state.js';

// ── Eligibility (DL4) ─────────────────────────────────────────────────────────────────────────────────────────────

/**
 * DL4 — the lifecycle states in which a typed-in identity may be checked: a MEMBER (Niyamavali §2.1 (c) — paid) whose
 * identity still matters for coverage. `lock-in` is where every typed-in paid member sits until row `3-14`;
 * `pending-valid` is reachable once `3-14` exists. Every other state is refused — `pending-kyc` / `pending-fee`
 * (⛔ yet a member), `withdrawn` / `anonymized`, and `active` / `active-in-grace` / `lapsed-unpaid` (unreachable for a
 * typed-in member except by a hand-seeded fixture — fail closed).
 */
export const IDENTITY_VALIDATION_ELIGIBLE_STATES = ['lock-in', 'pending-valid'] as const satisfies readonly MemberLifecycleState[];

/** Why a member is ⛔ eligible — for the LOG only; the wire carries ONE code (`identity_validation.not_eligible`). */
export type IdentityValidationIneligibility =
  | 'no_kyc_record'
  | 'strength_not_checkable'
  | 'already_verified'
  | 'state_not_eligible'
  | 'terminated';

export interface IdentityValidationEligibilityFacts {
  readonly state: MemberLifecycleState;
  readonly moderationStatus: ModerationStatus;
  readonly kyc: Pick<MemberKycProfileRow, 'verificationStrength' | 'trusteeVerified'> | null;
}

/**
 * ⭐ DL4 — THE eligibility rule, ONE definition (the writer, the reveal and the detail read all call it). Pure. A
 * `suspended` member CAN be checked (identity is a fact; a suspension ends); `terminated` cannot.
 */
export function identityValidationIneligibility(
  facts: IdentityValidationEligibilityFacts,
): IdentityValidationIneligibility | null {
  if (facts.kyc === null) return 'no_kyc_record';
  if (!isKycStrengthStaffCheckable(facts.kyc.verificationStrength)) return 'strength_not_checkable';
  if (isKycIdentityVerified(facts.kyc)) return 'already_verified';
  if (!(IDENTITY_VALIDATION_ELIGIBLE_STATES as readonly string[]).includes(facts.state)) return 'state_not_eligible';
  if (facts.moderationStatus === 'terminated') return 'terminated';
  return null;
}

// ── Story 3.16a — ONE rule for "may send the photos again" (DL3, I3) ─────────────────────────────────────────────────

/**
 * Why a member may ⛔ send new photos (Story 3.16a DL3). The wire never carries it: the member routes answer 409
 * `kyc.not_pending` (DL4), the notice maps it to `resend` (DL9), the staff queue / detail read `awaiting_review` (DL8).
 */
export type IdentityDocumentResendIneligibility =
  | 'not_joined'
  | 'death_reported'
  | 'not_documents_route'
  | 'already_verified'
  | 'not_awaited'
  | 'other_reason'
  | 'awaiting_review'
  | 'route_closed';

/** The facts DL3 decides on — 3.13's facts (CALLED, ⛔ copied) plus the re-send's own. */
export interface IdentityDocumentResendFacts extends IdentityValidationEligibilityFacts {
  /** The KYC row was written by DigiLocker (`source = 'digilocker'`). */
  readonly digilockerProfile: boolean;
  /** The member's LIVE validation row (`superseded_at IS NULL`), or `null` — never reviewed. */
  readonly live: {
    readonly outcome: IdentityValidationOutcome;
    readonly notConfirmedReason: IdentityValidationNotConfirmedReason | null;
  } | null;
  /**
   * The CURRENT submitted set was submitted strictly AFTER the live row was decided. Compared IN SQL on the two
   * `clock_timestamp()` stamps — ⛔ two JS `Date`s (millisecond truncation ties; [[project_db_clock_ordering_tests_tie]]).
   */
  readonly currentSetSentAfterLiveDecision: boolean;
  /** A death report stands — under the intake lock on a write (the value `lockAndReadDeathReport` read), unlocked on a read. */
  readonly deathReported: boolean;
  /**
   * The fallback seam's answer — `true` when the photos route is CLOSED for the member's cohort (the DigiLocker-only switch,
   * PQ5 A — `2026-12-02-547` item 5). The seam lives in `apps/api` (it needs `AppDeps`), so the API resolves it and passes it in;
   * `undefined` where the caller has none (the staff queue — it reads only `awaiting_review`, which step 6 answers first).
   */
  readonly routeClosed: boolean | undefined;
}

/**
 * ⭐ Story 3.16a DL3 — THE "may send the photos again" rule, ONE definition (I3): the member routes' gate, the notice read, the
 * staff queue's signal and the staff detail all call it. Pure. `null` ⇒ may re-send. In THIS order, the first that applies wins
 * (footgun #75 (a)):
 *   1. `pending-kyc` ⇒ `not_joined` (Story 3.16's own flow);
 *   2. a standing death report ⇒ `death_reported`;
 *   3. a DigiLocker profile, or a strength other than `documents_uploaded` ⇒ `not_documents_route` (BEFORE 3.13's rule);
 *   4. 3.13's `identityValidationIneligibility` (CALLED — ⛔ a copy) non-null ⇒ `already_verified` for its verified reason, else
 *      `not_awaited`;
 *   5. ⛔ live row, or a live row that is not `not_confirmed` ⇒ `not_awaited`; `not_confirmed` for any reason other than
 *      `documents_unreadable` ⇒ `other_reason` (`2026-11-29-531` Q1 (b) B rules the re-send for "could not be read" only);
 *   6. the current set was sent AFTER the live row was decided ⇒ `awaiting_review` (one set at a time);
 *   7. the route closed for the cohort ⇒ `route_closed` (PQ5 A). Step 6 precedes it on purpose: the switch closes what may be
 *      SENT NEXT, ⛔ photos already held;
 *   8. else `null`.
 */
export function identityDocumentResendIneligibility(facts: IdentityDocumentResendFacts): IdentityDocumentResendIneligibility | null {
  if (facts.state === 'pending-kyc') return 'not_joined';
  if (facts.deathReported) return 'death_reported';
  if (facts.digilockerProfile || facts.kyc === null || facts.kyc.verificationStrength !== 'documents_uploaded') {
    return 'not_documents_route';
  }
  const awaited = identityValidationIneligibility(facts);
  if (awaited !== null) return awaited === 'already_verified' ? 'already_verified' : 'not_awaited';
  if (facts.live === null || facts.live.outcome !== 'not_confirmed') return 'not_awaited';
  if (facts.live.notConfirmedReason !== 'documents_unreadable') return 'other_reason';
  if (facts.currentSetSentAfterLiveDecision) return 'awaiting_review';
  if (facts.routeClosed === true) return 'route_closed';
  return null;
}

/**
 * The member's LIVE validation row as DL3 reads it: `outcome` + `not_confirmed_reason` (Story 3.13a N3's allow-list) and ONE
 * boolean — the current set was sent strictly after this row was decided — compared IN SQL (`decided_at` is a predicate, ⛔ a
 * selected value). One indexed statement; `undefined` when the member has no live row (nearly every member).
 */
async function readLiveValidationFact(db: Db, pariwarId: PariwarId, memberId: MemberId) {
  const [live] = await db
    .select({
      outcome: memberIdentityValidations.outcome,
      notConfirmedReason: memberIdentityValidations.notConfirmedReason,
      sentAfter: sql<boolean>`EXISTS (SELECT 1 FROM member_identity_document_sets s
                    WHERE s.pariwar_id = ${pariwarId} AND s.member_id = ${memberId}
                      AND s.submitted_at IS NOT NULL AND s.superseded_at IS NULL
                      AND s.submitted_at > ${memberIdentityValidations.decidedAt})`,
    })
    .from(memberIdentityValidations)
    .where(
      and(
        eq(memberIdentityValidations.pariwarId, pariwarId),
        eq(memberIdentityValidations.memberId, memberId),
        isNull(memberIdentityValidations.supersededAt),
      ),
    )
    .limit(1);
  return live;
}
type LiveValidationFact = NonNullable<Awaited<ReturnType<typeof readLiveValidationFact>>>;

/**
 * Assemble DL3's facts for ONE member (Story 3.16a). The lifecycle state is the UNBOUNDED replay and the moderation overlay is
 * folded as `recordIdentityValidation` reads them for 3.13's rule; the KYC standing is the plaintext columns only (⛔ ciphertext
 * — the notice read's N3); the live row and the "sent after" comparison are ONE statement (the comparison in SQL). ⛔ Lock: a
 * write calls it AFTER the intake lock and passes the death report it read there. Throws on a KYC strength outside the enum.
 */
export async function readIdentityDocumentResendFacts(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  opts: {
    readonly deathReported: boolean;
    readonly routeClosed: boolean | undefined;
    /** The live row, when the caller has ALREADY read it with {@link readLiveValidationFact} (the notice does, to return early) — read here otherwise. */
    readonly live?: LiveValidationFact;
  },
): Promise<IdentityDocumentResendFacts> {
  const state = await getCurrentMemberState(db, memberId);
  const overlay = await getCurrentMemberModerationOverlay(db, memberId);
  const kycRows = await db.execute<{ verification_strength: string; trustee_verified: boolean; digilocker: boolean }>(sql`
    SELECT k.verification_strength::text AS verification_strength, k.trustee_verified, (k.source = 'digilocker') AS digilocker
      FROM member_kyc_profiles k
     WHERE k.pariwar_id = ${pariwarId} AND k.member_id = ${memberId}`);
  const k = kycRows.rows[0];
  if (k !== undefined && !(MEMBER_KYC_VERIFICATION_STRENGTHS as readonly string[]).includes(k.verification_strength)) {
    throw new Error(`[identity-validation] member ${memberId}: unknown KYC strength ${k.verification_strength}`);
  }
  const live = opts.live ?? (await readLiveValidationFact(db, pariwarId, memberId));
  return {
    state,
    moderationStatus: overlay.status,
    kyc:
      k === undefined
        ? null
        : { verificationStrength: k.verification_strength as MemberKycVerificationStrength, trusteeVerified: k.trustee_verified === true },
    digilockerProfile: k?.digilocker === true,
    live: live === undefined ? null : { outcome: live.outcome, notConfirmedReason: live.notConfirmedReason },
    currentSetSentAfterLiveDecision: live?.sentAfter === true,
    deathReported: opts.deathReported,
    routeClosed: opts.routeClosed,
  };
}

// ── Errors ────────────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * A refused identity check. → `not_found` 404 · `invalid_shape` 400 · `not_eligible` 409
 * `identity_validation.not_eligible` · `death_reported` 409 `identity_validation.death_reported`.
 * `why` carries the DL4 detail for the log ⛔ the wire.
 */
export class IdentityValidationRefusedError extends Error {
  public readonly name = 'IdentityValidationRefusedError';
  public constructor(
    public readonly memberId: string,
    public readonly reason: 'not_found' | 'invalid_shape' | 'not_eligible' | 'death_reported',
    public readonly why: string,
  ) {
    super(`[identity-validation] member ${memberId}: ${reason} — ${why}`);
  }
}

// ── The shape (step 0) ────────────────────────────────────────────────────────────────────────────────────────────

export interface IdentityValidationShape {
  readonly outcome: IdentityValidationOutcome;
  readonly evidenceKind: IdentityValidationEvidenceKind | null;
  readonly documentKind: IdentityValidationDocumentKind | null;
  readonly notConfirmedReason: IdentityValidationNotConfirmedReason | null;
  /** Tier-1 ciphertext — required for `not_confirmed`, optional for `confirmed`. */
  readonly noteCiphertext: string | null;
}

const isOneOf = (list: readonly string[], v: string | null): boolean => v !== null && list.includes(v);

/**
 * Does the shape cohere (0223's `…_outcome_coherence_check`, in TS so the refusal is a typed 400 before any read)? Every arm:
 * `confirmed` — ⛔ reason; route A's evidence WITH a document, or `uploaded_documents` WITHOUT one. `not_confirmed` — a reason
 * + a note, and what was seen follows the reason: a mismatch was judged FROM a document (A evidence + document, or
 * `uploaded_documents` and ⛔ document); `documents_unreadable` / `aadhaar_number_visible` — `uploaded_documents`, ⛔ document;
 * `no_document_shown` — A evidence, ⛔ document; `member_not_reached` — ⛔ meeting, ⛔ document. Returns the first problem, or
 * `null`. ⚠ It does NOT know the ROUTE — `routeShapeProblem` adds which values each route may write (Story 3.16 DL2 (h)).
 */
export function identityValidationShapeProblem(s: IdentityValidationShape): string | null {
  if (!isOneOf(IDENTITY_VALIDATION_OUTCOMES, s.outcome)) return 'an unknown outcome';
  if (s.evidenceKind !== null && !isOneOf(IDENTITY_VALIDATION_EVIDENCE_KINDS, s.evidenceKind)) return 'an unknown evidence kind';
  if (s.documentKind !== null && !isOneOf(IDENTITY_VALIDATION_DOCUMENT_KINDS, s.documentKind)) return 'an unknown document kind';
  if (s.noteCiphertext !== null && s.noteCiphertext.trim() === '') return 'an empty note is not a note';
  const inPerson = isOneOf(IDENTITY_VALIDATION_IN_PERSON_EVIDENCE_KINDS, s.evidenceKind);
  const uploads = s.evidenceKind === 'uploaded_documents';
  if (s.outcome === 'confirmed') {
    if (s.notConfirmedReason !== null) return 'a reason is recorded only when the identity is not confirmed';
    if (inPerson && s.documentKind !== null) return null;
    if (uploads && s.documentKind === null) return null;
    return uploads
      ? 'a confirmation from uploaded photos names no ID kind — the route fixes them'
      : 'a confirmation names how the ID was shown and which ID';
  }
  if (!isOneOf(IDENTITY_VALIDATION_NOT_CONFIRMED_REASONS, s.notConfirmedReason)) {
    return 'an identity that is not confirmed needs one of the reasons';
  }
  if (s.noteCiphertext === null) return 'an identity that is not confirmed needs a note';
  if (isOneOf(IDENTITY_VALIDATION_REASONS_WITH_DOCUMENT, s.notConfirmedReason)) {
    if (inPerson && s.documentKind !== null) return null;
    if (uploads && s.documentKind === null) return null;
    return 'a mismatch was judged from a document — name it (or, from uploaded photos, name no ID kind)';
  }
  if (isOneOf(IDENTITY_VALIDATION_UPLOAD_ONLY_REASONS, s.notConfirmedReason)) {
    return uploads && s.documentKind === null ? null : 'this reason is recorded only from uploaded photos, with no ID kind';
  }
  if (s.notConfirmedReason === 'no_document_shown') {
    return inPerson && s.documentKind === null ? null : '"no ID was shown" names how the member was met, and no ID';
  }
  // member_not_reached
  return s.evidenceKind === null && s.documentKind === null ? null : '"could not reach the member" names no meeting and no ID';
}

/**
 * Which writer called (Story 3.16 DL2 (h)) — REQUIRED, ⛔ default, so no caller writes E's values by forgetting to say so:
 *   · `in_person`          — 3.13's record route (route A): ⛔ `uploaded_documents`, ⛔ either upload-only reason.
 *   · `uploaded_documents` — the staff review of the uploads (DL9 (d)): `uploaded_documents` and only the three reasons staff
 *                            may choose; the member must have strength `documents_uploaded` and a SUBMITTED set holding every
 *                            kind (read under the intake lock — `routeStateProblem`).
 *   · `destroy`            — the destroy act (DL8): `not_confirmed` / `uploaded_documents` / `aadhaar_number_visible` only, and
 *                            only after THIS transaction destroyed the set's Aadhaar copy for that reason.
 */
export type IdentityValidationRoute = 'in_person' | 'uploaded_documents' | 'destroy';

/** The route's own values (pure — step 0). Returns the first problem, or `null`. */
export function routeShapeProblem(route: IdentityValidationRoute, s: IdentityValidationShape): string | null {
  const reason = s.notConfirmedReason;
  if (route === 'in_person') {
    if (s.evidenceKind === 'uploaded_documents') return 'the in-person record route cannot record uploaded photos';
    if (reason !== null && !isOneOf(IDENTITY_VALIDATION_IN_PERSON_REASONS, reason)) return 'this reason is not recorded in person';
    return null;
  }
  if (route === 'uploaded_documents') {
    if (s.evidenceKind !== 'uploaded_documents') return 'the review of uploaded photos records only uploaded photos';
    if (reason !== null && !isOneOf(IDENTITY_VALIDATION_UPLOAD_REVIEW_REASONS, reason)) return 'staff cannot choose this reason here';
    return null;
  }
  if (route === 'destroy') {
    return s.outcome === 'not_confirmed' && s.evidenceKind === 'uploaded_documents' && reason === 'aadhaar_number_visible'
      ? null
      : 'the destroy act records only "the Aadhaar photo showed the whole number"';
  }
  return 'an unknown route';
}

// ── The writer ────────────────────────────────────────────────────────────────────────────────────────────────────

interface RecordIdentityValidationCommon extends IdentityValidationShape {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
  /** The staff member — the events' `actor_id` and the row's `decided_by_actor_id`. */
  readonly actorId: string;
  /** Snapshotted server-side by the caller — ⛔ never email-derived, ⛔ never from the request. */
  readonly actorDisplay: string;
}

/**
 * Which writer called (Story 3.16 DL2 (h)) — REQUIRED, ⛔ default. Story 3.16a DL6 (I4): the review of uploaded photos NAMES the
 * set staff saw (`reviewedSetId`, REQUIRED by type there — an omitted id cannot silently skip the check); a different CURRENT
 * set refuses with the shape refusal the admin reads as "the photos changed". `in_person` and `destroy` carry none.
 */
export type RecordIdentityValidationInput = RecordOtherRouteIdentityValidationInput | RecordUploadReviewIdentityValidationInput;
/** 3.13's in-person record and the destroy act — ⛔ set id. */
export interface RecordOtherRouteIdentityValidationInput extends RecordIdentityValidationCommon {
  readonly route: 'in_person' | 'destroy';
  readonly reviewedSetId?: never;
}
/** The staff review of uploaded photos — the set staff saw, REQUIRED (Story 3.16a DL6). */
export interface RecordUploadReviewIdentityValidationInput extends RecordIdentityValidationCommon {
  readonly route: 'uploaded_documents';
  readonly reviewedSetId: string;
}

export interface RecordIdentityValidationResult {
  readonly validationId: MemberIdentityValidationId;
  readonly outcome: IdentityValidationOutcome;
  readonly supersededValidationId: MemberIdentityValidationId | null;
  /** The member's lifecycle state after the act (`active` only for a `confirmed` from `pending-valid`). */
  readonly state: MemberLifecycleState;
  /** The marker event's stream version. */
  readonly eventVersion: number;
  /** True iff `member.kyc_completed` was also appended. */
  readonly kycCompleted: boolean;
}

/**
 * Record one staff identity check. MUST run inside the caller's Pariwar-scoped transaction (the projector contract);
 * the caller COMMITS or ROLLS BACK. See the header for the order of every guard.
 *
 * @throws IdentityValidationRefusedError
 */
export async function recordIdentityValidation(
  client: pg.PoolClient,
  input: RecordIdentityValidationInput,
): Promise<RecordIdentityValidationResult> {
  const refuse = (reason: IdentityValidationRefusedError['reason'], why: string) =>
    new IdentityValidationRefusedError(input.memberId, reason, why);

  // (0) The shape.
  if (input.actorDisplay.trim() === '') throw refuse('invalid_shape', 'a check is attributed to a named staff member');
  const problem = identityValidationShapeProblem(input) ?? routeShapeProblem(input.route, input);
  if (problem !== null) throw refuse('invalid_shape', problem);

  // (1) ⭐ The death lock — FIRST (⛔ any other lock or read before it).
  if (await lockAndReadDeathReport(client, input.pariwarId, input.memberId)) {
    throw refuse('death_reported', 'a claim is filed for this member’s death — the identity is checked on the claim');
  }

  // (2) + (3) The member and DL4.
  const db = bindScopedDb(client);
  const { state, kyc } = await readEligibility(db, input.pariwarId, input.memberId, refuse);

  // (3a) Story 3.16 DL2 (h) — what the route needs of the member's uploads, read UNDER the intake lock taken at (1).
  const routeProblem = await routeStateProblem(db, input, kyc);
  if (routeProblem !== null) throw refuse('invalid_shape', routeProblem);

  // (4) Supersede the live act, insert the new one. ⭐ Both stamps are `clock_timestamp()` — the moment the statement runs, AFTER
  // the intake lock is held — ⛔ `now()` (the column DEFAULT), which is when this transaction BEGAN: an act that waited on the
  // lock behind another staff member's act would otherwise be stamped BEFORE the act it supersedes, and the export's "oldest
  // first" and the queue's latest time would invert (code review R3-P13). It also ends the one-transaction clock tie.
  const superseded = await db
    .update(memberIdentityValidations)
    .set({ supersededAt: sql`clock_timestamp()`, supersededReason: 're_checked' })
    .where(
      and(
        eq(memberIdentityValidations.pariwarId, input.pariwarId),
        eq(memberIdentityValidations.memberId, input.memberId),
        isNull(memberIdentityValidations.supersededAt),
      ),
    )
    .returning({ validationId: memberIdentityValidations.validationId });
  const [row] = await db
    .insert(memberIdentityValidations)
    .values({
      pariwarId: input.pariwarId,
      memberId: input.memberId,
      outcome: input.outcome,
      evidenceKind: input.evidenceKind,
      documentKind: input.documentKind,
      notConfirmedReason: input.notConfirmedReason,
      noteCiphertext: input.noteCiphertext,
      kycProfileUpdatedAt: kyc.updatedAt,
      decidedAt: sql`clock_timestamp()`,
      decidedByActorId: input.actorId,
      decidedByDisplay: input.actorDisplay.trim(),
    })
    .returning({ validationId: memberIdentityValidations.validationId });
  if (!row) throw new Error('[recordIdentityValidation] insert returned no row — check session scope');

  // (5) DL2 — the flag, in the same transaction.
  if (input.outcome === 'confirmed') {
    const flipped = await markKycTrusteeVerified(db, { pariwarId: input.pariwarId, memberId: input.memberId });
    if (!flipped) throw refuse('not_eligible', 'the KYC row was no longer an unverified, staff-checkable identity');
  }

  // (6) DL3 — the marker (non-transition).
  const marker = await projectMemberState(client, {
    memberId: input.memberId,
    pariwarId: input.pariwarId,
    eventType: 'member.identity_validation_recorded',
    payload: {
      from_state: state,
      to_state: state,
      trigger: 'staff_identity_validation',
      actor: 'trustee',
      validation_id: row.validationId,
      outcome: input.outcome,
    },
    actorId: input.actorId,
  });

  // (7) DL3 — `pending-valid → active`, ONLY from `pending-valid` (Trap 2) — the state REPLAYED after the marker, ⛔ the (2)
  // read (Story 3.14 AC5 (b); the header's (7)).
  let after = marker.state;
  let kycCompleted = false;
  if (input.outcome === 'confirmed' && marker.state === 'pending-valid') {
    const completed = await projectMemberState(client, {
      memberId: input.memberId,
      pariwarId: input.pariwarId,
      eventType: 'member.kyc_completed',
      payload: {
        from_state: 'pending-valid',
        to_state: 'active',
        trigger: 'staff_identity_validation',
        actor: 'trustee',
        kyc_reference: row.validationId,
      },
      actorId: input.actorId,
    });
    after = completed.state;
    kycCompleted = true;
  }

  return {
    validationId: row.validationId,
    outcome: input.outcome,
    supersededValidationId: superseded[0]?.validationId ?? null,
    state: after,
    eventVersion: marker.eventVersion,
    kycCompleted,
  };
}

/**
 * Step (3a) — Story 3.16 DL2 (h). `uploaded_documents`: the member's strength is `documents_uploaded` and their SUBMITTED set
 * holds one copy of EVERY kind. `destroy`: the submitted set's Aadhaar copy was destroyed as `aadhaar_number_visible` by THIS
 * transaction (`destroyed_at >= now()` — `now()` is when this transaction began; a copy destroyed by an earlier transaction
 * is older; the destroy act's reach rule (DL8a) already refused a copy that is no longer held) AND by THIS actor
 * (`destroyed_by_actor_id`, code review R18 — a later transaction by someone else that committed first would otherwise satisfy
 * the timestamp alone; the intake lock serialises the two today, so this is the belt to that braces). `in_person`: nothing.
 * Story 3.16a: `uploaded_documents` also needs the CURRENT set to be the one staff reviewed (DL6); `destroy` needs the destroyed
 * copy to be of the CURRENT set (`s.superseded_at IS NULL` — PQ3 A, `2026-12-02-547` item 3: an EARLIER set's Aadhaar deleted
 * while a check is awaited writes no record; the destroy handler records only for a current-set copy, this is its belt).
 */
async function routeStateProblem(
  db: Db,
  input: RecordIdentityValidationInput,
  kyc: MemberKycProfileRow,
): Promise<string | null> {
  if (input.route === 'in_person') return null;
  if (input.route === 'uploaded_documents') {
    if (kyc.verificationStrength !== 'documents_uploaded') return 'this member did not send photos';
    const set = await readSubmittedIdentityDocumentSet(db, input.pariwarId, input.memberId);
    if (set === null || !holdsEveryKind(set)) return 'the photos to review are not all held';
    // Story 3.16a DL6 (I4) — the decision lands only on the photos staff saw: a re-send made the reviewed set an EARLIER one.
    return set.setId.toLowerCase() === input.reviewedSetId.toLowerCase() ? null : 'the photos to review changed';
  }
  const result = await db.execute<{ ok: boolean }>(sql`
    SELECT EXISTS (
      SELECT 1
        FROM member_identity_documents d
        JOIN member_identity_document_sets s ON s.set_id = d.set_id
       WHERE d.pariwar_id = ${input.pariwarId}
         AND d.member_id = ${input.memberId}
         AND s.submitted_at IS NOT NULL
         AND s.superseded_at IS NULL
         AND d.kind = 'aadhaar_masked'
         AND d.destroyed_reason = 'aadhaar_number_visible'
         AND d.destroyed_by_actor_id = ${input.actorId}
         AND d.destroyed_at >= now()
    ) AS ok`);
  return result.rows[0]?.ok === true ? null : 'the destroy act records only after it destroyed the Aadhaar photo';
}

/** Steps (2) + (3): read the member's standing and apply DL4, or refuse. Runs AFTER the death lock. */
async function readEligibility(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  refuse: (reason: IdentityValidationRefusedError['reason'], why: string) => IdentityValidationRefusedError,
): Promise<{ state: MemberLifecycleState; kyc: MemberKycProfileRow }> {
  if (!(await memberExists(db, pariwarId, memberId))) throw refuse('not_found', 'no such member in this Pariwar');
  const state = await getCurrentMemberState(db, memberId);
  const overlay = await getCurrentMemberModerationOverlay(db, memberId);
  const kyc = await getMemberKycProfile(db, pariwarId, memberId);
  const why = identityValidationIneligibility({ state, moderationStatus: overlay.status, kyc });
  if (why !== null || kyc === null) throw refuse('not_eligible', why ?? 'no_kyc_record');
  return { state, kyc };
}

/**
 * ⭐ DL6a — "for this purpose" is STRUCTURAL: the number reveal is allowed only while the member is awaiting a check.
 * The death lock FIRST (as the writer), then DL4. Returns nothing; refuses with the writer's own codes. MUST run inside
 * the caller's Pariwar-scoped transaction (the lock is transaction-scoped).
 *
 * @throws IdentityValidationRefusedError (`not_found` | `death_reported` | `not_eligible`)
 */
export async function assertIdentityCheckAwaited(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<void> {
  const refuse = (reason: IdentityValidationRefusedError['reason'], why: string) =>
    new IdentityValidationRefusedError(memberId, reason, why);
  if (await lockAndReadDeathReport(client, pariwarId, memberId)) {
    throw refuse('death_reported', 'a claim is filed for this member’s death');
  }
  await readEligibility(bindScopedDb(client), pariwarId, memberId, refuse);
}

// ── Reads ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** One row of the queue (DL11) — ⛔ name, ⛔ mobile, ⛔ Tier-1 field at all. */
export interface IdentityCheckQueueEntry {
  readonly memberId: MemberId;
  readonly signedUpAt: Date;
  readonly state: MemberLifecycleState;
  /** The member's CURRENT posting district (newest posting as of `at`), or `null` when unposted. */
  readonly district: string | null;
  readonly latestOutcome: IdentityValidationOutcome | null;
  readonly latestDecidedAt: Date | null;
  readonly attemptCount: number;
  /** Story 3.16 (DL9 (e)) — the member's SUBMITTED set still HOLDS a photo (⛔ the strength, which outlives deleted copies). */
  readonly documentsHeld: boolean;
  /**
   * Story 3.16a DL8 — the member sent NEW photos after staff found the last ones unreadable, and staff have not looked yet:
   * `identityDocumentResendIneligibility` (DL3, CALLED) answers `awaiting_review` over the page's own facts.
   */
  readonly newPhotos: boolean;
}

export interface ListIdentityCheckQueueOptions {
  /** The injected app clock — the posting district is resolved as of it (`getMemberCurrentDistrict`'s discipline). */
  readonly at: Date;
  /** `null` = every district AND the unposted (a pariwar-ceiling caller); a string = that district only. */
  readonly district: string | null;
  readonly limit?: number;
  readonly offset?: number;
}

/** DL11's page bounds. */
export const IDENTITY_CHECK_QUEUE_LIMIT = { default: 50, cap: 200 } as const;
/** The deepest page the queue reads — the contract's own ceiling (`IdentityCheckQueueQuery.offset`), held here too; a contracts test pins the two equal (R4-P10). */
export const IDENTITY_CHECK_QUEUE_MAX_OFFSET = 1_000_000;

interface QueueSqlRow extends Record<string, unknown> {
  member_id: string;
  state: string;
  created_at: string | Date;
  district: string | null;
  latest_outcome: string | null;
  latest_decided_at: string | Date | null;
  attempt_count: string | number;
  documents_held: boolean;
  latest_reason: string | null;
  verification_strength: string;
  digilocker: boolean;
  suspended: boolean;
  sent_after: boolean;
}

const toDate = (v: string | Date): Date => (v instanceof Date ? v : new Date(v));
const sqlList = (values: readonly string[]) => sql.join(values.map((v) => sql`${v}`), sql`, `);

/** One page of the queue, and whether another follows it (`2026-11-26-504` item 3). */
export interface IdentityCheckQueuePage {
  readonly entries: IdentityCheckQueueEntry[];
  /** `true` when at least one more member waits after this page — a member staff could not reach cannot hide those behind them. */
  readonly hasMore: boolean;
}

/**
 * ⭐ DL11 — FR-2's trustee-action queue: every DL4-eligible member, `pending-valid` first, then signup date ascending,
 * tie-broken by `member_id`. The DL4 predicates are the SAME definitions the writer uses (the state list, the derived
 * checkable strengths, `trustee_verified = false`; `terminated` = the member's LATEST `member.moderation.*` action event
 * by `event_version` — the stream the writer's overlay folds, ⛔ a second source; the write path refuses an illegal
 * moderation action, so the latest action event IS the folded status). ⭐ `2026-11-26-504` item 3: a member with a standing
 * DEATH REPORT is ⛔ listed — the claim module's ONE predicate (`noStandingDeathReportSql`), so the list and the writer's
 * death lock (DL5) cannot disagree. The district filter is pushed into SQL so a page is a true page; the API ALSO applies
 * the per-row scope predicate (DL6). ⛔ Ciphertext is selected. ONE row more than the page is read to learn `hasMore`; it is
 * ⛔ returned.
 */
export async function listIdentityCheckQueuePage(
  db: Db,
  pariwarId: PariwarId,
  opts: ListIdentityCheckQueueOptions,
): Promise<IdentityCheckQueuePage> {
  // Clamped BEFORE interpolation (the forced-pagination invariant applies to a raw-SQL LIMIT too).
  // ⚠ A non-finite value (`NaN`, `Infinity`) from an in-process caller would pass `Math.min` / `Math.trunc` straight into SQL
  // (code review R3-P15): it falls back to the default / the first page.
  const limit = Math.trunc(clampLimit(Number.isFinite(opts.limit) ? opts.limit : undefined, IDENTITY_CHECK_QUEUE_LIMIT));
  const probe = limit + 1;
  const rawOffset = opts.offset;
  const offset = typeof rawOffset === 'number' && Number.isFinite(rawOffset) ? Math.max(0, Math.trunc(rawOffset)) : 0;
  // Past the ceiling there is no page to read (code review R4-P10): an EMPTY page, ⛔ the page AT the ceiling answered as if it
  // were the one asked for. ⛔ SQL runs.
  if (offset > IDENTITY_CHECK_QUEUE_MAX_OFFSET) return { entries: [], hasMore: false };
  const districtFilter = opts.district === null ? sql`` : sql`AND p.district = ${opts.district}`;
  const result = await db.execute<QueueSqlRow>(sql`
    SELECT m.member_id, m.state::text AS state, m.created_at, p.district,
           v.outcome AS latest_outcome, v.decided_at AS latest_decided_at,
           (SELECT count(*) FROM member_identity_validations c
             WHERE c.pariwar_id = m.pariwar_id AND c.member_id = m.member_id) AS attempt_count,
           EXISTS (SELECT 1 FROM member_identity_document_sets ds
                     JOIN member_identity_documents dd ON dd.pariwar_id = ds.pariwar_id AND dd.set_id = ds.set_id
                    WHERE ds.pariwar_id = m.pariwar_id AND ds.member_id = m.member_id
                      AND ds.submitted_at IS NOT NULL AND dd.destroyed_at IS NULL) AS documents_held,
           -- Story 3.16a DL8 — DL3's facts for the "new photos" signal, read in THIS one query (never a read per row). "Sent after"
           -- compares the two clock_timestamp() stamps IN SQL. A listed row is never terminated and has no death report (the WHERE).
           v.not_confirmed_reason AS latest_reason,
           k.verification_strength::text AS verification_strength,
           (k.source = 'digilocker') AS digilocker,
           COALESCE((
             SELECT e.event_type FROM events_log e
              WHERE e.pariwar_id = m.pariwar_id AND e.stream_id = m.member_id
                AND e.event_type IN (${sqlList(MODERATION_EVENT_TYPES)})
              ORDER BY e.event_version DESC
              LIMIT 1), 'none') = ${MODERATION_ACTION_EVENT_TYPES.suspend} AS suspended,
           (v.validation_id IS NOT NULL AND EXISTS (
              SELECT 1 FROM member_identity_document_sets cs
               WHERE cs.pariwar_id = m.pariwar_id AND cs.member_id = m.member_id
                 AND cs.submitted_at IS NOT NULL AND cs.superseded_at IS NULL
                 AND cs.submitted_at > v.decided_at)) AS sent_after
      FROM members m
      JOIN member_kyc_profiles k ON k.pariwar_id = m.pariwar_id AND k.member_id = m.member_id
      LEFT JOIN LATERAL (
        SELECT mp.district FROM member_postings mp
         WHERE mp.pariwar_id = m.pariwar_id AND mp.member_id = m.member_id AND mp.created_at <= ${opts.at}
         ORDER BY mp.created_at DESC, mp.posting_id DESC
         LIMIT 1
      ) p ON true
      LEFT JOIN member_identity_validations v
        ON v.pariwar_id = m.pariwar_id AND v.member_id = m.member_id AND v.superseded_at IS NULL
     WHERE m.pariwar_id = ${pariwarId}
       AND m.state::text IN (${sqlList(IDENTITY_VALIDATION_ELIGIBLE_STATES)})
       AND k.verification_strength::text IN (${sqlList(KYC_STAFF_CHECKABLE_STRENGTHS)})
       AND k.trustee_verified = false
       AND COALESCE((
             SELECT e.event_type FROM events_log e
              WHERE e.pariwar_id = m.pariwar_id AND e.stream_id = m.member_id
                AND e.event_type IN (${sqlList(MODERATION_EVENT_TYPES)})
              ORDER BY e.event_version DESC
              LIMIT 1), 'none') <> ${MODERATION_ACTION_EVENT_TYPES.terminate}
       AND ${noStandingDeathReportSql(sql`m.pariwar_id`, sql`m.member_id`)}
       ${districtFilter}
     ORDER BY (m.state = 'pending-valid') DESC, m.created_at ASC, m.member_id ASC
     LIMIT ${probe} OFFSET ${offset}
  `);
  const rows = result.rows.map((r) => ({
    memberId: r.member_id as MemberId,
    signedUpAt: toDate(r.created_at),
    state: r.state as MemberLifecycleState,
    district: r.district,
    latestOutcome: (r.latest_outcome as IdentityValidationOutcome | null) ?? null,
    latestDecidedAt: r.latest_decided_at === null ? null : toDate(r.latest_decided_at),
    attemptCount: Number(r.attempt_count),
    documentsHeld: r.documents_held === true,
    newPhotos:
      identityDocumentResendIneligibility({
        state: r.state as MemberLifecycleState,
        moderationStatus: r.suspended === true ? 'suspended' : 'none',
        kyc: { verificationStrength: r.verification_strength as MemberKycVerificationStrength, trusteeVerified: false },
        digilockerProfile: r.digilocker === true,
        live:
          r.latest_outcome === null
            ? null
            : {
                outcome: r.latest_outcome as IdentityValidationOutcome,
                notConfirmedReason: (r.latest_reason as IdentityValidationNotConfirmedReason | null) ?? null,
              },
        currentSetSentAfterLiveDecision: r.sent_after === true,
        deathReported: false,
        routeClosed: undefined,
      }) === 'awaiting_review',
  }));
  return { entries: rows.slice(0, limit), hasMore: rows.length > limit };
}

/** The page's entries alone — {@link listIdentityCheckQueuePage} without the `hasMore` signal. */
export async function listIdentityCheckQueue(
  db: Db,
  pariwarId: PariwarId,
  opts: ListIdentityCheckQueueOptions,
): Promise<IdentityCheckQueueEntry[]> {
  return (await listIdentityCheckQueuePage(db, pariwarId, opts)).entries;
}

/** One act in a member's history, as the detail shows it (DL8) — ⛔ the note except on the LIVE row. */
export interface IdentityValidationHistoryEntry {
  readonly validationId: MemberIdentityValidationId;
  readonly outcome: IdentityValidationOutcome;
  readonly evidenceKind: IdentityValidationEvidenceKind | null;
  readonly documentKind: IdentityValidationDocumentKind | null;
  readonly notConfirmedReason: IdentityValidationNotConfirmedReason | null;
  readonly decidedByDisplay: string;
  readonly decidedAt: Date;
  readonly live: boolean;
}

/** The detail (DL8) — ciphertext AS STORED (the API decrypts, one audited view). */
export interface IdentityCheckDetail {
  readonly memberId: MemberId;
  readonly state: MemberLifecycleState;
  readonly signedUpAt: Date;
  readonly moderationStatus: ModerationStatus;
  readonly kyc: Pick<
    MemberKycProfileRow,
    'nameCiphertext' | 'dobCiphertext' | 'photoCiphertext' | 'verificationStrength' | 'source' | 'trusteeVerified' | 'updatedAt'
  > | null;
  readonly posting: { readonly district: string; readonly workplaceName: string | null } | null;
  /** Story 3.20 (`-633` Q3 B) — the CURRENT designation (`getMemberDesignationLatest`); `null` when none, or erased. */
  readonly designation: string | null;
  /** Newest first: the live act, then superseded ones. */
  readonly history: readonly IdentityValidationHistoryEntry[];
  /** The LIVE act's note ciphertext (only it is ever decrypted). */
  readonly liveNoteCiphertext: string | null;
  /** DL5 — read WITHOUT the lock (a read never takes it); the form is hidden when true. */
  readonly deathReported: boolean;
  /** DL4 (`null` = eligible). */
  readonly ineligibility: IdentityValidationIneligibility | null;
  /** Story 3.16a DL8 — new photos wait for staff: DL3 (`identityDocumentResendIneligibility`, CALLED) says `awaiting_review`. */
  readonly newPhotos: boolean;
}

/** The DL8 detail of one member, or `null` when there is no such member in this Pariwar. Tenant-scoped. */
export async function readIdentityCheckDetail(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  at: Date,
): Promise<IdentityCheckDetail | null> {
  const [member] = await db
    .select({ createdAt: members.createdAt })
    .from(members)
    .where(and(eq(members.pariwarId, pariwarId), eq(members.memberId, memberId)))
    .limit(1);
  if (!member) return null;
  const state = await getCurrentMemberState(db, memberId);
  const overlay = await getCurrentMemberModerationOverlay(db, memberId);
  const kyc = await getMemberKycProfile(db, pariwarId, memberId);
  const [posting] = await db
    .select({ district: memberPostings.district, workplaceName: workplaces.name })
    .from(memberPostings)
    .leftJoin(workplaces, eq(workplaces.workplaceId, memberPostings.workplaceId))
    .where(
      and(
        eq(memberPostings.pariwarId, pariwarId),
        eq(memberPostings.memberId, memberId),
        sql`${memberPostings.createdAt} <= ${at}`,
      ),
    )
    .orderBy(desc(memberPostings.createdAt), desc(memberPostings.postingId))
    .limit(1);
  const rows = await db
    .select()
    .from(memberIdentityValidations)
    .where(and(eq(memberIdentityValidations.pariwarId, pariwarId), eq(memberIdentityValidations.memberId, memberId)))
    // The LIVE row first; then superseded by when they were superseded. ⛔ `decided_at` alone (one txn ⇒ equal now()).
    .orderBy(
      sql`(${memberIdentityValidations.supersededAt} IS NULL) DESC`,
      desc(memberIdentityValidations.supersededAt),
      desc(memberIdentityValidations.decidedAt),
      desc(memberIdentityValidations.validationId),
    );
  const live = rows.find((r) => r.supersededAt === null) ?? null;
  const deathReported = await isDeathReportStanding(db, pariwarId, memberId);
  // Story 3.16a DL8 — "sent after" compared IN SQL on the two clock_timestamp() stamps (⛔ the JS Dates above).
  const sentAfter =
    live === null
      ? false
      : (
          await db.execute<{ ok: boolean }>(sql`
            SELECT EXISTS (SELECT 1 FROM member_identity_document_sets s
                            WHERE s.pariwar_id = ${pariwarId} AND s.member_id = ${memberId}
                              AND s.submitted_at IS NOT NULL AND s.superseded_at IS NULL
                              AND s.submitted_at > (SELECT v.decided_at FROM member_identity_validations v
                                                     WHERE v.pariwar_id = ${pariwarId} AND v.validation_id = ${live.validationId})) AS ok`)
        ).rows[0]?.ok === true;
  const newPhotos =
    identityDocumentResendIneligibility({
      state,
      moderationStatus: overlay.status,
      kyc,
      digilockerProfile: kyc?.source === 'digilocker',
      live: live === null ? null : { outcome: live.outcome, notConfirmedReason: live.notConfirmedReason },
      currentSetSentAfterLiveDecision: sentAfter,
      deathReported,
      routeClosed: undefined,
    }) === 'awaiting_review';
  return {
    memberId,
    state,
    signedUpAt: member.createdAt,
    moderationStatus: overlay.status,
    kyc:
      kyc === null
        ? null
        : {
            nameCiphertext: kyc.nameCiphertext,
            dobCiphertext: kyc.dobCiphertext,
            photoCiphertext: kyc.photoCiphertext,
            verificationStrength: kyc.verificationStrength,
            source: kyc.source,
            trusteeVerified: kyc.trusteeVerified,
            updatedAt: kyc.updatedAt,
          },
    posting: posting ? { district: posting.district, workplaceName: posting.workplaceName ?? null } : null,
    designation: await getMemberDesignationLatest(db, pariwarId, memberId),
    history: rows.map((r) => ({
      validationId: r.validationId,
      outcome: r.outcome,
      evidenceKind: r.evidenceKind,
      documentKind: r.documentKind,
      notConfirmedReason: r.notConfirmedReason,
      decidedByDisplay: r.decidedByDisplay,
      decidedAt: r.decidedAt,
      live: r.supersededAt === null,
    })),
    liveNoteCiphertext: live?.noteCiphertext ?? null,
    deathReported,
    ineligibility: identityValidationIneligibility({ state, moderationStatus: overlay.status, kyc }),
    newPhotos,
  };
}

// ── The member's own notice (Story 3.13a — DL4; N1–N4) ─────────────────────────────────────────────────────────────

/**
 * What the member's app is told (`2026-11-25-502` item 4, Q2 C): the closed reason (N3 — ⛔ note, ⛔ recorder, ⛔ date), and —
 * Story 3.16a DL9 — whether new photos may be sent (`available`, DL3 `null`), have been sent and wait for staff (`sent`, DL3
 * `awaiting_review`), or neither (`null` — every other DL3 reason, incl. the route closed for the cohort).
 */
export type MemberIdentityCheckNoticeResend = 'available' | 'sent' | null;
export interface MemberIdentityCheckNotice {
  readonly reason: IdentityValidationNotConfirmedReason;
  readonly resend: MemberIdentityCheckNoticeResend;
}

/**
 * ⭐ Story 3.14 (`2026-12-12-584` Q2 (b) A, Trustee-ratified) — is this member WAITING for the Trust's staff to confirm a
 * typed-in identity AFTER their joining lock-in ended? `true` ⇔ the member is `pending-valid` (the only way out is a staff
 * check — DigiLocker cannot be used after joining), staff MAY still check them (DL4's `identityValidationIneligibility` —
 * ⛔ verified, ⛔ terminated, a staff-checkable strength), and ⛔ death report stands. The app then shows the ruled card
 * (*"Your family can receive your colleagues' support once your identity is confirmed"*). The CALLER asks only when
 * `readMemberIdentityCheckNotice` answered `null` — a member staff could ⛔ confirm sees THAT card only (`-584` item 2 (b)).
 * Cheap first: the projector-maintained `members.state` (one indexed row) — nearly every member is not `pending-valid` and
 * costs that ONE statement; then the unbounded replay, the overlay and the KYC standing (plaintext columns only, ⛔ the
 * identity ciphertext — the notice read's own discipline), and the death predicate. N4 — ⛔ lock, ⛔ write. MUST run inside
 * the member's Pariwar-scoped transaction. Transport-free.
 *
 * ⚠ NARROWER than the STATUS LINE on purpose (code review R2-D1, BigDev: "a"): this is the home CARD's rule. The line "Waiting for
 * identity confirmation" follows `memberState === 'pending-valid'` alone (`@twt/validity-service`
 * `IDENTITY_CONFIRMATION_PENDING_FLAG`, pinned "STATE-WIDE"), so a member who sees the "We could not confirm your identity yet"
 * card — or a terminated one — can still read the line. Do not align the two without asking: it changes what a person is told.
 */
export async function readMemberIdentityConfirmationWaiting(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean> {
  const cached = await db
    .select({ state: members.state })
    .from(members)
    .where(and(eq(members.pariwarId, pariwarId), eq(members.memberId, memberId)))
    .limit(1);
  if (cached[0]?.state !== 'pending-valid') return false;
  const state = await getCurrentMemberState(db, memberId);
  if (state !== 'pending-valid') return false;
  const kycRows = await db
    .select({ verificationStrength: memberKycProfiles.verificationStrength, trusteeVerified: memberKycProfiles.trusteeVerified })
    .from(memberKycProfiles)
    .where(and(eq(memberKycProfiles.pariwarId, pariwarId), eq(memberKycProfiles.memberId, memberId)))
    .limit(1);
  const overlay = await getCurrentMemberModerationOverlay(db, memberId);
  if (identityValidationIneligibility({ state, moderationStatus: overlay.status, kyc: kycRows[0] ?? null }) !== null) return false;
  return !(await isDeathReportStanding(db, pariwarId, memberId));
}

/**
 * ⭐ Story 3.13a DL4 — the notice a member's app shows when staff could ⛔ confirm their typed-in identity, or `null`.
 *
 * `{ reason }` ONLY when ALL hold (DL2):
 *   · the member's LIVE act (`superseded_at IS NULL` — the partial-unique index is the authority, ⛔ "latest by
 *     `decided_at`", N2) is `not_confirmed`;
 *   · 3.13's OWN eligibility rule says they still await a check (`identityValidationIneligibility` — N1, ⛔ a copy);
 *   · ⛔ death report stands (`isDeathReportStanding` CALLED — ⛔ its SQL copied).
 *
 * N3 — the live-row select names `outcome` + `not_confirmed_reason` ONLY (⛔ note ciphertext, ⛔ `decided_by_*`, ⛔
 * evidence / document kind, ⛔ `validation_id`) — Story 3.16a adds ONE boolean beside them, "the current set was sent after
 * this row was decided" (compared IN SQL on `decided_at` and the current set's `submitted_at`; neither leaves the database);
 * the KYC standing is plaintext columns only (strength, verified, whether DigiLocker wrote it), ⛔ `getMemberKycProfile` (its
 * select loads the identity ciphertext). The live row is `readLiveValidationFact` (read FIRST — a member with none, or a
 * `confirmed` one, costs that ONE statement and returns: code review P1); the rest is `readIdentityDocumentResendFacts`.
 * Story 3.16a DL9 — `resend` is DL3's answer (`identityDocumentResendIneligibility`, CALLED); the fallback seam is resolved
 * by the caller (`resolveRouteClosed` — the API holds it; omitted ⇒ treated as closed) and asked ONLY when DL3's steps 1–6 have not already answered, so
 * a read costs at most one lookup.
 * N4 — ⛔ lock, ⛔ write. The `member_id` predicate is load-bearing: 0218's RLS is Pariwar-wide (⛔ member-self policy).
 * MUST run inside the member's Pariwar-scoped transaction. Transport-free.
 *
 * @throws Error when a live `not_confirmed` row carries ⛔ reason (0218's coherence CHECK forbids it — fail loud, ⛔ guess),
 *   or the KYC strength is outside the enum.
 */
export async function readMemberIdentityCheckNotice(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  opts: { readonly resolveRouteClosed?: (state: MemberLifecycleState) => Promise<boolean> } = {},
): Promise<MemberIdentityCheckNotice | null> {
  // ⭐ Code review P1 — the LIVE ROW FIRST, then return: it is ONE indexed statement and nearly every member has none, while the facts
  // below replay the member's event stream twice and read three more tables. This route answers every Home focus and foreground.
  const live = await readLiveValidationFact(db, pariwarId, memberId);
  if (live === undefined || live.outcome !== 'not_confirmed') return null;
  if (live.notConfirmedReason === null) {
    throw new Error(`[identity-validation] member ${memberId}: a live not_confirmed act carries no reason`);
  }
  const facts = await readIdentityDocumentResendFacts(db, pariwarId, memberId, {
    deathReported: await isDeathReportStanding(db, pariwarId, memberId),
    routeClosed: undefined,
    live,
  });
  if (identityValidationIneligibility(facts) !== null) return null;
  if (facts.deathReported) return null;
  // DL3 first WITHOUT the seam — only a member DL3 would otherwise admit needs it (steps 1–6 answer everyone else).
  let why = identityDocumentResendIneligibility(facts);
  // ⚠ No resolver ⇒ treated as CLOSED (fail closed — ⛔ an offer the seam was never asked about); the API always passes one.
  if (why === null) {
    const routeClosed = opts.resolveRouteClosed === undefined ? true : await opts.resolveRouteClosed(facts.state);
    why = identityDocumentResendIneligibility({ ...facts, routeClosed });
  }
  return { reason: live.notConfirmedReason, resend: why === null ? 'available' : why === 'awaiting_review' ? 'sent' : null };
}
