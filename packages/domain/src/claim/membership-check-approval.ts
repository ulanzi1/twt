// The MEMBERSHIP CHECK's approval state and its APPROVAL CONJUNCT — Story 6.39 (DL4, DL5; N1, N2, N4, N5, N6).
// Transport-free.
//
// `2026-10-31-424` Q1 (a) C: an identity nobody has checked *"is checked first, by staff, from the death documents
// and the details on record, before any drive opens."* `2026-10-31-430` Q1 B: *"staff compare the date of death on
// the certificate with the date the fee was paid, and ⛔ drive opens if the fee was paid after the death."*
// ⇒ a claim is approvable only with a CURRENT, PASSING membership check; anything else makes the claim WAIT (a
// typed 409), ⛔ never a denial (N5).
//
// ⭐⭐ A LEAF, AND IT MUST STAY ONE (6.21a T8; this story's TR4). `nominee-name-check.ts` imports this module (the
// outer approval helper runs the conjunct), and `nominee-determination-persist.ts` imports `nominee-name-check.ts`
// and evaluates a constant from it at module load. So if THIS module imported the determination writer — or
// anything that does — the graph would close into a runtime init cycle the typecheck cannot see
// ([[project_type_only_import_cycle_trap]]). ⛔ Import ONLY drizzle, `Db`, id types, schema tables, `errors.ts` and
// the leaves `death-certificate-approval.ts` and (⭐ Story 6.39c) `death-report.ts`. The NW1 transitive import scan (`approval-warnings.test.ts`) pins it.
// ⛔ And ⛔ no reading of any ciphertext here (the no-comparison fence, this story's `it` block): this module reads
// ids, outcome codes and three plaintext KYC columns — never a date, a name or a note. The fee-date / death-date
// comparison happens in the API handler; this module reads its recorded OUTCOME (N3).
//
// ⭐ ONE DEFINITION (N1). `resolveMembershipCheckApprovalState` is the only place that says what "passes":
//   · the approval conjunct (`assertMembershipCheckedForApproval`, inside `assertClaimApprovable` — all six sites);
//   · the cycle-freeze commit's skip-and-keep re-check (DL6);
//   · the deny-reason guards (`assertFeePaidAfterDeathShown`, DL9; ⭐ Story 6.39b `assertWithinJoiningWaitShown`, DL8; ⭐ Story 6.39c
//     `assertLapsedBeforeDeathShown` and `assertGeneralReasonHidesNoLapse`, DL6);
//   · the verifier console's packet section (DL10).

import { type SQL, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type {
  ClaimFeeBankDateId,
  ClaimId,
  ClaimMembershipCheckId,
  DeathCertificateReviewId,
  MemberId,
  PariwarId,
} from '../ids/index.js';
import type {
  MembershipCheckFeeOutcome,
  MembershipCheckIdentityOutcome,
  MembershipCheckJoiningWaitOutcome,
  MembershipCheckLapseOutcome,
} from '../schema/claim_membership_checks.js';
import { deathCertificateStatus, readDeathCertificateSnapshot } from './death-certificate-approval.js';
import { standingDeathReportOnClaimSql } from './death-report.js';
import {
  FeePaidAfterDeathNotShownError,
  LapseReasonRequiredError,
  LapsedBeforeDeathNotShownError,
  MembershipCheckRequiredError,
  type MembershipCheckWaitReason,
  WithinJoiningWaitNotShownError,
} from './errors.js';

/**
 * How the deceased's identity record stands (DL4) — plaintext columns of `member_kyc_profiles`, ⛔ a name.
 *   · `digilocker`         — `verification_strength = 'aadhaar_kyc'`: checked through DigiLocker;
 *   · `trustee_verified`   — typed in, and since checked by staff in life (Story 3.13's `markKycTrusteeVerified` —
 *                            the only writer of `true`; `isKycIdentityVerified` agrees with this route, a lockstep test);
 *   · `typed_in_unchecked` — typed in at joining (`self_declared`), never checked: the Panel's case;
 *   · `documents_unchecked`— typed in AND photos sent (`documents_uploaded`, Story 3.16 `-532` DL2 (c)), never checked — a
 *                            staff LABEL only: the identity check is still required (⛔ `unverified`, which would be false);
 *   · `unverified`         — the enum's third value, never written in production (fail-closed defence);
 *   · `no_record`          — no KYC row at all (unreachable past the door; fail-closed defence).
 * ⚠ LOCKSTEP with `@twt/contracts`' `MEMBERSHIP_CHECK_KYC_ROUTES`.
 */
export const MEMBERSHIP_CHECK_KYC_ROUTES = [
  'digilocker',
  'trustee_verified',
  'typed_in_unchecked',
  'unverified',
  'no_record',
  'documents_unchecked',
] as const;
export type MembershipCheckKycRoute = (typeof MEMBERSHIP_CHECK_KYC_ROUTES)[number];

/** The two plaintext KYC columns DL4 reads — or `null` when the member has no KYC row. */
export interface DeceasedKycStanding {
  readonly verificationStrength: string;
  readonly trusteeVerified: boolean;
}

/** The KYC route of a standing (see `MEMBERSHIP_CHECK_KYC_ROUTES`). Pure. */
export function membershipCheckKycRoute(kyc: DeceasedKycStanding | null): MembershipCheckKycRoute {
  if (kyc === null) return 'no_record';
  if (kyc.verificationStrength === 'aadhaar_kyc') return 'digilocker';
  if (kyc.trusteeVerified) return 'trustee_verified';
  if (kyc.verificationStrength === 'documents_uploaded') return 'documents_unchecked';
  return kyc.verificationStrength === 'self_declared' ? 'typed_in_unchecked' : 'unverified';
}

/**
 * ⭐ DL4 / N2 — THE identity trigger, ONE definition: the identity half applies iff there is ⛔ KYC record, or the
 * record is ⛔ DigiLocker-verified AND ⛔ trustee-verified. So `self_declared` AND `unverified` both count as
 * unchecked, and a missing row fails CLOSED. Pure.
 */
export function isIdentityCheckRequired(kyc: DeceasedKycStanding | null): boolean {
  const route = membershipCheckKycRoute(kyc);
  return route !== 'digilocker' && route !== 'trustee_verified';
}

/** The LIVE membership check of a claim, as the gate reads it (⛔ the note, ⛔ a date). */
export interface LiveMembershipCheck {
  readonly checkId: ClaimMembershipCheckId;
  readonly deathCertificateReviewId: DeathCertificateReviewId;
  readonly feeOutcome: MembershipCheckFeeOutcome;
  /**
   * Story 6.39a (DL6 / DL7) — the bank-date record the check CONSIDERED (whichever date won), or `null`: the gate's second
   * currency token, compared with the claim's live record.
   */
  readonly feeBankDateId: ClaimFeeBankDateId | null;
  readonly identityRequired: boolean;
  readonly identityOutcome: MembershipCheckIdentityOutcome;
  /**
   * ⭐ Story 6.39b (DL6) — the joining-wait half as recorded: NULL on a check recorded before 6.39b. Typed WIDE on purpose
   * (`string | null`): the gate passes ONLY the two known values it names, so anything else fails closed (N4).
   */
  readonly joiningWaitOutcome: MembershipCheckJoiningWaitOutcome | string | null;
  /** ⭐ Story 6.39c (DL4) — the lapse half as recorded: NULL on a check recorded before 6.39c. Typed WIDE, for the same reason. */
  readonly lapseOutcome: MembershipCheckLapseOutcome | string | null;
}

/** Everything the state function needs, from THREE reads (the check + its live bank-date record; the certificate snapshot; the KYC row). */
export interface MembershipCheckFacts {
  readonly liveCheck: LiveMembershipCheck | null;
  /** The claim's CURRENT review iff it is an ACCEPTED one — else `null`. */
  readonly currentAcceptedReviewId: DeathCertificateReviewId | null;
  /**
   * Story 6.39a (DL7) — the claim's LIVE bank-date record id, or `null`. Read INSIDE the live-check statement (a scalar
   * subquery), so the facts stay THREE counted reads (`VERIFIER_CONSOLE_MAX_READS`). With ⛔ live check the gate answers
   * `not_checked` first, so `null` is right there.
   */
  readonly liveFeeBankDateId: ClaimFeeBankDateId | null;
  /** The deceased's KYC standing TODAY (re-read on every call — N2). */
  readonly kyc: DeceasedKycStanding | null;
  /**
   * ⭐ Story 6.39c (DL4, DL5) — does a trustee's ALLOWED exception stand for the lapse the live check names? Read INSIDE the live-check statement
   * (an `EXISTS`), so the facts stay THREE counted reads. The resolver honours it only for a death within 90 days of the lapse.
   */
  readonly lapseExceptionAllowed: boolean;
}

export type MembershipCheckApprovalState =
  | { readonly passed: true }
  | { readonly passed: false; readonly reason: MembershipCheckWaitReason };

/**
 * ⭐ DL9 — the ONE deny reason a claim whose fee was paid after the death is ended with, on BOTH denial vocabularies
 * (the District Admin's P1 denial and the final vote's — TR14). Deny-only, and accepted only while the live check
 * says so (`assertFeePaidAfterDeathShown`).
 */
export const FEE_PAID_AFTER_DEATH_REASON_CODE = 'fee_paid_after_death' as const;

/**
 * ⭐ Story 6.39b (DL8) — the ONE deny reason a claim whose member died within the joining wait is ended with, on BOTH denial
 * vocabularies (`2026-11-28-527` Q1 A). Deny-only, accepted only while the gate answers `within_joining_wait`
 * (`assertWithinJoiningWaitShown`); refused by `resolveEscalation` and EXCLUDED from Super Admin closure refusals (as the fee
 * code is). ⛔ The family hears "not a member" for it (`-527` Q3 B's rejected cost) — their words are `-527` Q3 A's.
 */
export const DIED_WITHIN_JOINING_WAIT_REASON_CODE = 'died_within_joining_wait' as const;

/**
 * ⭐ Story 6.39c (DL6) — the ONE deny reason a claim whose member's membership had LAPSED before the death is ended with, on BOTH denial
 * vocabularies (`2026-12-25-644` F1 A). Deny-only, accepted only while the gate answers `lapsed_before_death` (`assertLapsedBeforeDeathShown`); refused
 * by `resolveEscalation` and EXCLUDED from Super Admin closure refusals, as its two siblings are. The family's appeal against it goes to ONE trustee.
 */
export const LAPSED_BEFORE_DEATH_REASON_CODE = 'lapsed_before_death' as const;

/**
 * ⭐ Story 6.39c (DL6) — the two GENERAL deny reasons (`standing_not_met` exists in the trustee vocabulary only). While the gate answers
 * `lapsed_before_death` they are refused on the District Admin's denial, the final vote and an escalation's denial: a lapse hidden behind one would send the
 * family to reviewers who can make no exception. ⛔ On the Super Admin's closure refusal, which has no other way out.
 */
export const GENERAL_DENIAL_REASON_CODES = ['other', 'standing_not_met'] as const;

/**
 * ⭐ PQ1 (a) — the fee outcomes that STOP a drive. RULED `2026-11-21-473` Q1 B (DR + KB): *"The same day counts as
 * after — ⛔ drive"* (the Panel's own day-of-death line, as `2026-09-20-235` Y). Built `-474` item 2: a `same_day`
 * check gives the gate's `fee_after_death` answer (⛔ new wait reason), so the `fee_paid_after_death` deny is accepted
 * for it too (DL9's guard reads that answer). Until the ruling it was `['after_death']` (built A).
 */
export const MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES: readonly MembershipCheckFeeOutcome[] = ['after_death', 'same_day'];

/**
 * ⭐ THE ONE DEFINITION of "the membership check passes" (N1). Pure. Precedence (DL5; Story 6.39a DL7; ⭐ Story 6.39b DL6):
 * `not_checked` → `stale` → `bank_date_recorded` → `fee_after_death` → `wait_not_checked` → `within_joining_wait` →
 * ⭐ `lapse_not_checked` → `lapsed_before_death` (Story 6.39c DL4) → `identity_not_confirmed`.
 *   · ⭐ Story 6.39c — `lapse_not_checked`: the live check's `lapse_outcome` is NULL or ANY value but the three known ones (fail closed);
 *     `lapsed_before_death`: the membership had lapsed. A trustee's ALLOWED exception for the SAME lapse passes this half — and only this half — and only
 *     while the death was within 90 days of the lapse (`2026-12-25-642` Q6 B limit 4: a corrected date can end it);
 *   · ⭐ Story 6.39b — `wait_not_checked`: the live check's `joining_wait_outcome` is NULL (recorded before 6.39b) or ANY value
 *     but the two known ones (`undefined` too) — fail closed; `within_joining_wait`: the death fell within the member's joining
 *     wait. Both AFTER `fee_after_death` (N5: a death on or before the joining day is the fee's, though within the wait too —
 *     and the landed fee-deny path keeps working on checks recorded before 6.39b), both BEFORE the identity (a within-wait
 *     claim can be refused without first confirming who died);
 *   · `stale` — the check names a review that is ⛔ the claim's current accepted one (N4: ANY new review, even one
 *     with the same date); OR the check recorded `not_required` while TODAY's KYC record says the identity is
 *     unchecked (N2 — a record the check called "not required" can never mask an unchecked identity);
 *   · `bank_date_recorded` (Story 6.39a, N4) — the check's `fee_bank_date_id` is ⛔ the claim's live bank-date record (null =
 *     none; compared lower-cased): the finance officer recorded a bank date the check did not consider — or corrected it —
 *     so the District Admin checks again. A blocking check then waits on THIS, ⛔ `fee_after_death`, so the deny guard
 *     refuses `fee_paid_after_death` until the re-check (N4) and the cycle-freeze commit skips the claim (unchanged code);
 *   · the identity half binds only while the identity is unchecked TODAY: a `not_confirmed` recorded for a member
 *     whose record has since become DigiLocker-verified no longer holds the claim (the KYC re-read relaxes, G2).
 */
export function resolveMembershipCheckApprovalState(facts: MembershipCheckFacts): MembershipCheckApprovalState {
  const check = facts.liveCheck;
  if (check === null) return { passed: false, reason: 'not_checked' };
  // An id is a currency token, ⛔ a credential: plain `===` on lower-cased ids (6.21a D14 / T6).
  const current = (facts.currentAcceptedReviewId as string | null)?.toLowerCase() ?? null;
  if (current === null || (check.deathCertificateReviewId as string).toLowerCase() !== current) {
    return { passed: false, reason: 'stale' };
  }
  const identityRequiredToday = isIdentityCheckRequired(facts.kyc);
  if (identityRequiredToday && check.identityOutcome === 'not_required') return { passed: false, reason: 'stale' };
  const considered = (check.feeBankDateId as string | null)?.toLowerCase() ?? null;
  const liveRecord = (facts.liveFeeBankDateId as string | null)?.toLowerCase() ?? null;
  if (considered !== liveRecord) return { passed: false, reason: 'bank_date_recorded' };
  if (MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES.includes(check.feeOutcome)) {
    return { passed: false, reason: 'fee_after_death' };
  }
  // ⭐ Story 6.39b (DL6) — the joining wait. ⛔ A default that passes: only `wait_completed` goes on.
  if (check.joiningWaitOutcome === 'within_wait') return { passed: false, reason: 'within_joining_wait' };
  if (check.joiningWaitOutcome !== 'wait_completed') return { passed: false, reason: 'wait_not_checked' };
  // ⭐ Story 6.39c (DL4) — the lapse. ⛔ A default that passes: only `not_lapsed`, or a lapse within 90 days with a trustee's exception, goes on.
  if (check.lapseOutcome === 'lapsed_over_90_days') return { passed: false, reason: 'lapsed_before_death' };
  if (check.lapseOutcome === 'lapsed_within_90_days') {
    if (!facts.lapseExceptionAllowed) return { passed: false, reason: 'lapsed_before_death' };
  } else if (check.lapseOutcome !== 'not_lapsed') {
    return { passed: false, reason: 'lapse_not_checked' };
  }
  if (identityRequiredToday && check.identityOutcome === 'not_confirmed') {
    return { passed: false, reason: 'identity_not_confirmed' };
  }
  return { passed: true };
}

/**
 * Read the deceased's KYC standing: two plaintext columns, RLS-scoped with the explicit `pariwar_id` predicate.
 * `null` when the member has no KYC row.
 */
export async function readDeceasedKycStanding(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
): Promise<DeceasedKycStanding | null> {
  const result = await db.execute<{ verification_strength: string; trustee_verified: boolean }>(sql`
    SELECT k.verification_strength::text AS verification_strength, k.trustee_verified
      FROM member_kyc_profiles k
     WHERE k.pariwar_id = ${pariwarId}::uuid
       AND k.member_id = ${deceasedMemberId}::uuid
  `);
  const row = (result.rows ?? [])[0];
  return row ? { verificationStrength: row.verification_strength, trusteeVerified: row.trustee_verified === true } : null;
}

/**
 * ⭐ Story 6.39c (DL5) — THE ONE KEY for "a trustee has decided about this lapse": Pariwar + deceased member + the lapse event, ⛔ the claim. Returns the
 * `FROM … WHERE …` of the decisions that COUNT, under the alias `led_d`; every "is there a decision?" in the codebase is built from it
 * ({@link lapseDecisionExistsSql} here, `readCountedLapseDecision` in `lapse-exception-read.ts`). ⛔ A second copy. What does ⛔ count:
 *   · `check_again` — it decides nothing;
 *   · a `refused` made on a check that said the death came over 90 days after the lapse: no trustee weighed a reason there, so a corrected
 *     date that brings the death within 90 days is still decided once;
 *   · a decision on a claim whose death report was later closed as false.
 * The arguments are SQL expressions (the caller's columns or bound values). Every column is qualified (the correlated-subquery trap).
 */
export function countedLapseDecisionsSql(key: { readonly pariwarId: SQL; readonly deceasedMemberId: SQL; readonly graceExpiredEventId: SQL }): SQL {
  return sql`FROM claim_lapse_exceptions led_d
      JOIN claim_membership_checks led_c ON led_c.pariwar_id = led_d.pariwar_id AND led_c.check_id = led_d.membership_check_id
     WHERE led_d.pariwar_id = ${key.pariwarId}
       AND led_d.deceased_member_id = ${key.deceasedMemberId}
       AND led_d.grace_expired_event_id = ${key.graceExpiredEventId}
       AND (led_d.decision = 'allowed'
            OR (led_d.decision = 'refused' AND led_c.lapse_outcome IS DISTINCT FROM 'lapsed_over_90_days'))
       AND ${standingDeathReportOnClaimSql(sql`led_d.pariwar_id`, sql`led_d.deceased_member_id`, sql`led_d.claim_case_id`)}`;
}

/** Does a decision that counts exist for this lapse (`allowed` only, or either)? ⛔ A scalar subquery: two claims of one death may both hold a row. */
export function lapseDecisionExistsSql(
  key: { readonly pariwarId: SQL; readonly deceasedMemberId: SQL; readonly graceExpiredEventId: SQL },
  which: 'allowed' | 'any',
): SQL {
  return sql`EXISTS (SELECT 1 ${countedLapseDecisionsSql(key)}${which === 'allowed' ? sql` AND led_d.decision = 'allowed'` : sql``})`;
}

/**
 * Read the gate's facts: the claim's LIVE check, the deceased's KYC standing and the claim's current accepted
 * review. RLS-scoped with the explicit `pariwar_id` predicate on every table. ⛔ No ciphertext.
 */
export async function readMembershipCheckFacts(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<MembershipCheckFacts> {
  const result = await db.execute<{
    check_id: string;
    death_certificate_review_id: string;
    fee_outcome: MembershipCheckFeeOutcome;
    fee_bank_date_id: string | null;
    identity_required: boolean;
    identity_outcome: MembershipCheckIdentityOutcome;
    joining_wait_outcome: string | null;
    lapse_outcome: string | null;
    lapse_exception_allowed: boolean;
    live_fee_bank_date_id: string | null;
  }>(sql`
    -- Story 6.39a (DL7): the claim's live bank-date record rides THIS statement as a scalar subquery (⛔ a fourth read).
    -- The subquery's alias is its own (fbd_b) and every predicate names it: ⛔ an unqualified column that could bind the
    -- outer row (the correlated-subquery trap).
    -- Story 6.39b (DL6): the joining-wait outcome is a column of the SAME row (⛔ a fourth read).
    -- Story 6.39c (DL4): so is the lapse outcome, and the trustee's exception is an EXISTS over the check's own lapse event.
    SELECT mc.check_id, mc.death_certificate_review_id, mc.fee_outcome, mc.fee_bank_date_id, mc.identity_required, mc.identity_outcome,
           mc.joining_wait_outcome, mc.lapse_outcome,
           ${lapseDecisionExistsSql(
             { pariwarId: sql`mc.pariwar_id`, deceasedMemberId: sql`mc.deceased_member_id`, graceExpiredEventId: sql`mc.grace_expired_event_id` },
             'allowed',
           )} AS lapse_exception_allowed,
           (SELECT fbd_b.record_id
              FROM claim_fee_bank_dates fbd_b
             WHERE fbd_b.pariwar_id = ${pariwarId}::uuid
               AND fbd_b.claim_case_id = ${claimCaseId}::uuid
               AND fbd_b.superseded_at IS NULL) AS live_fee_bank_date_id
      FROM claim_membership_checks mc
     WHERE mc.pariwar_id = ${pariwarId}::uuid
       AND mc.claim_case_id = ${claimCaseId}::uuid
       AND mc.superseded_at IS NULL
  `);
  const rows = result.rows ?? [];
  // Invariant (the partial unique index): at most one LIVE check per claim. Never silently pick one of two.
  if (rows.length > 1) {
    throw new Error(`membership-check: expected at most one live check for claim ${claimCaseId}, got ${rows.length}`);
  }
  const row = rows[0];
  const liveCheck: LiveMembershipCheck | null = row
    ? {
        checkId: row.check_id as ClaimMembershipCheckId,
        deathCertificateReviewId: row.death_certificate_review_id as DeathCertificateReviewId,
        feeOutcome: row.fee_outcome,
        feeBankDateId: (row.fee_bank_date_id ?? null) as ClaimFeeBankDateId | null,
        identityRequired: row.identity_required === true,
        identityOutcome: row.identity_outcome,
        joiningWaitOutcome: row.joining_wait_outcome ?? null,
        lapseOutcome: row.lapse_outcome ?? null,
      }
    : null;
  const snapshot = await readDeathCertificateSnapshot(db, pariwarId, claimCaseId);
  const currentAcceptedReviewId =
    deathCertificateStatus(snapshot) === 'accepted' ? snapshot.currentReview!.reviewId : null;
  const liveFeeBankDateId = (row?.live_fee_bank_date_id ?? null) as ClaimFeeBankDateId | null;
  const kyc = await readDeceasedKycStanding(db, pariwarId, deceasedMemberId);
  return { liveCheck, currentAcceptedReviewId, liveFeeBankDateId, kyc, lapseExceptionAllowed: row?.lapse_exception_allowed === true };
}

/**
 * The membership check's approval state for a claim (DL5) — the read + the ONE resolver. Used by the approval
 * conjunct, the cycle-freeze commit's re-check (DL6) and the console's packet section (DL10).
 */
export async function membershipCheckApprovalState(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<MembershipCheckApprovalState> {
  return resolveMembershipCheckApprovalState(await readMembershipCheckFacts(db, pariwarId, claimCaseId, deceasedMemberId));
}

/**
 * ⭐ DL5 — THE APPROVAL CONJUNCT. A claim may be approved only with a CURRENT, PASSING membership check.
 *
 * ⚠ MUST run INSIDE the caller's transaction, AFTER the claim-row lock (the check writer and the certificate
 * review writer both lock the claim row first, so neither can move under an approval).
 * Called ONLY by `assertClaimApprovable` (`nominee-name-check.ts`), in its OUTER body — so the `-251` waived
 * approve reaches it too, BY CONSTRUCTION.
 *
 * @throws MembershipCheckRequiredError (→ 409). ⛔ NOT a denial.
 */
export async function assertMembershipCheckedForApproval(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<void> {
  const state = await membershipCheckApprovalState(db, pariwarId, claimCaseId, deceasedMemberId);
  if (!state.passed) throw new MembershipCheckRequiredError(claimCaseId, state.reason);
}

/**
 * ⭐ DL9 / N6 — the deny reason `fee_paid_after_death` is accepted ONLY while the claim's live, CURRENT membership
 * check says the fee was paid after the death — i.e. while the gate's own answer is `fee_after_death` (a stale
 * check proves nothing: its certificate has been re-reviewed since). A guard on the REASON, ⛔ on the denial.
 *
 * @throws FeePaidAfterDeathNotShownError (→ 409 `<prefix>.fee_paid_after_death_not_shown`)
 */
export async function assertFeePaidAfterDeathShown(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<void> {
  const state = await membershipCheckApprovalState(db, pariwarId, claimCaseId, deceasedMemberId);
  if (state.passed || state.reason !== 'fee_after_death') throw new FeePaidAfterDeathNotShownError(claimCaseId);
}

/**
 * ⭐ Story 6.39b (DL8) — the deny reason `died_within_joining_wait` is accepted ONLY while the gate answers exactly
 * `within_joining_wait` (the twin of `assertFeePaidAfterDeathShown` — same three call sites). A guard on the REASON, ⛔ on the
 * denial.
 *
 * @throws WithinJoiningWaitNotShownError (→ 409 `<prefix>.died_within_joining_wait_not_shown`)
 */
export async function assertWithinJoiningWaitShown(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<void> {
  const state = await membershipCheckApprovalState(db, pariwarId, claimCaseId, deceasedMemberId);
  if (state.passed || state.reason !== 'within_joining_wait') throw new WithinJoiningWaitNotShownError(claimCaseId);
}

/**
 * ⭐ Story 6.39c (DL6) — the deny reason `lapsed_before_death` is accepted ONLY while the gate answers exactly `lapsed_before_death` (the third twin). A
 * guard on the REASON, ⛔ on the denial.
 *
 * @throws LapsedBeforeDeathNotShownError (→ 409 `<prefix>.lapsed_before_death_not_shown`)
 */
export async function assertLapsedBeforeDeathShown(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<void> {
  const state = await membershipCheckApprovalState(db, pariwarId, claimCaseId, deceasedMemberId);
  if (state.passed || state.reason !== 'lapsed_before_death') throw new LapsedBeforeDeathNotShownError(claimCaseId);
}

/**
 * ⭐ Story 6.39c (DL6) — a DENIAL with a general reason (`other`, `standing_not_met`) is refused while the gate answers exactly `lapsed_before_death`. Any other
 * reason, and any other gate answer, passes. Called by the District Admin's denial (first and revised), the final vote and an escalation's denial.
 *
 * @throws LapseReasonRequiredError (→ 409 `<prefix>.lapse_reason_required`)
 */
export async function assertGeneralReasonHidesNoLapse(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
  denial: { readonly outcome: string; readonly reasonCode: string | null },
): Promise<void> {
  if (denial.outcome !== 'denied' || !(GENERAL_DENIAL_REASON_CODES as readonly (string | null)[]).includes(denial.reasonCode)) return;
  const state = await membershipCheckApprovalState(db, pariwarId, claimCaseId, deceasedMemberId);
  if (!state.passed && state.reason === 'lapsed_before_death') throw new LapseReasonRequiredError(claimCaseId);
}
