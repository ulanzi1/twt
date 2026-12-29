// The District Admin's MEMBERSHIP CHECK writer — Story 6.39 (Task 3.2; DL1, DL2, DL3, DL4, DL8, DL11; AC4, AC9).
// Transport-free.
//
// `2026-10-31-424` Q1 (a) C: an identity nobody has checked *"is checked first, by staff, from the death documents
// and the details on record, before any drive opens."* `2026-10-31-430` Q1 B: *"staff compare the date of death on
// the certificate with the date the fee was paid, and ⛔ drive opens if the fee was paid after the death."*
// The API handler COMPUTES the fee comparison (it opens the certificate's date) and passes the outcome with the
// two ids it was computed from; the staff member JUDGES the identity. This writer VALIDATES and RECORDS; it ⛔ never
// decides, and it ⛔ never turns a failing check into a denial (N5).
//
// ── The order ────────────────────────────────────────────────────────────────────────────────────────────────────
//   (0) the SHAPE — display; `not_confirmed` ⇔ a reason AND a note: refused before any read;
//   (1) the claim-row `FOR UPDATE` lock — the ONE lock, as the certificate review writer takes it, so a review, a
//       check and an approval of one claim are serialized;
//   (2) the WINDOW — `CLAIM_REVIEW_WINDOW_STATES`, the certificate review's own window (DL10);
//   (3) the CERTIFICATE — the claim's current review must be ACCEPTED, and be the one the comparison was computed
//       against (N4): re-asserted HERE, under the lock (the 6.21a D8 pattern);
//   (4) the RECEIPT — the joining receipt must still be the one the comparison was computed against (DL3);
//       ⭐ Story 3.17 (DL8) — re-asserted as the JOINING ACT (`readJoiningAct`, the receipt re-assert's twin): a member who
//       joined by `member.joining_submitted` has ⛔ receipt, so the check names the joining EVENT instead, and both the
//       compared receipt (`null`) and the compared event must still be what the handler used ⇒ else `stale`;
//   (4b) ⭐ Story 6.39b (DL7) — the JOINING WAIT: the member's wait length is re-read (`readJoiningWaitLength`, the first
//       `member.lock_in_entered` after the joining event); ⛔ readable ⇒ `joining_wait_unreadable` (fail closed); a different
//       lock-in event or length than the handler computed with ⇒ `stale` (a DEFENCE — `enterLockIn` writes both events in one
//       transaction, so it is unreachable in production; `stale`'s certificate words are untrue for it, acknowledged). The
//       OUTCOME is the handler's, stored as passed — ⛔ recomputed here (G3: ⛔ date reaches this file);
//   (4c) ⭐ Story 6.39c (Task 2.3) — the LAPSE: the outcome is the handler's (it opens the certificate's date; `member/lapse-at-death.ts` answers). For a
//       lapse, the `member.grace_expired` event it names must be on THIS member's stream ⇒ else `stale`. Nothing else can have moved: for one
//       date of death and one bank record the answer never changes; (3) re-asserts the review the date came from, (5c) the bank record;
//   (5) the IDENTITY — re-read under the lock (DL4): an unchecked identity must be judged, a checked one must not;
//   (5b) the LIVE CHECK — still the one the staff member saw (`expectedLiveCheckId`; `null` = none): ⛔ a re-check
//       supersedes a check its writer never saw ⇒ `check_changed` (code review 2026-11-21); a 23505 on the
//       one-live-row index at (6) maps to the same refusal — defence in depth only: every inserter of a check row
//       takes a KEY SHARE lock on the claim row through the FK, so it serialises with (1) and (5b) answers first;
//   (5c) ⭐ Story 6.39a (DL6, TR7) — the BANK DATE: the claim's live bank-date record naming the joining payment (the one
//       the check CONSIDERS — `considerBankDate`; ⭐ Story 6.39d: or a renewal's, for a payer and a Submit-joiner alike) must still be the one the
//       handler computed against (`computedAgainstFeeBankDateId`; `null` = none) ⇒ else `bank_date_changed`; a lapse half that rests on the bank's date
//       (`dateSource: 'bank'`) needs a renewal's record there ⇒ else `invalid_outcome`;
//   (5d) ⭐ Story 6.39a (DL6, N7) — the SAME PERSON: the actor must ⛔ be the one who recorded that live bank date ⇒ else
//       `same_person` (whatever roles they hold — roles alone do ⛔ separate people);
//   (6) supersede the live check (`re_checked`), insert the new one — with `fee_date_source` and `fee_bank_date_id` from
//       what (4) and (5c) RE-READ (the earlier of the two dates, `chooseFeeDate`), so the outcome and the record it names can
//       ⛔ diverge — and emit `claim.membership_checked` — ONE transaction.
//
// ⛔ PII (N7): the note arrives ALREADY ENCRYPTED; ⛔ date reaches this file at all — only the comparison's outcome
// code. ⛔ No ciphertext is opened here (the no-comparison fence, this story's `it` block).

import { and, eq, isNull, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb } from '../db.js';
import type {
  ClaimFeeBankDateId,
  ClaimId,
  ClaimMembershipCheckId,
  DeathCertificateReviewId,
  PariwarId,
  VyawasthaShulkReceiptId,
} from '../ids/index.js';
import {
  type MembershipCheckFeeDateSource,
  type MembershipCheckFeeOutcome,
  type MembershipCheckIdentityOutcome,
  type MembershipCheckIdentityReason,
  type MembershipCheckJoiningWaitOutcome,
  type MembershipCheckLapseDateSource,
  type MembershipCheckLapseOutcome,
  MEMBERSHIP_CHECK_FEE_OUTCOMES,
  MEMBERSHIP_CHECK_IDENTITY_OUTCOMES,
  MEMBERSHIP_CHECK_IDENTITY_REASONS,
  MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES,
  MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES,
  MEMBERSHIP_CHECK_LAPSE_OUTCOMES,
  claimMembershipChecks,
} from '../schema/claim_membership_checks.js';
import { claims } from '../schema/claims.js';
import { eventsLog } from '../schema/events_log.js';
import { deathCertificateStatus, readDeathCertificateSnapshot } from './death-certificate-approval.js';
import { MembershipCheckRefusedError } from './errors.js';
import type { ClaimEventActor } from './events.js';
import { isSameActorId } from './approver-own-visit.js';
import { chooseFeeDate, considerBankDate, getLiveFeeBankDate } from './fee-bank-date-read.js';
import {
  MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES,
  isIdentityCheckRequired,
  readDeceasedKycStanding,
} from './membership-check-approval.js';
import { readJoiningAct, readJoiningWaitLength } from './membership-check-read.js';
import { projectClaimState } from './project.js';
import { CLAIM_REVIEW_WINDOW_STATES } from './review-window.js';

/**
 * DL10 — the states in which a membership check may be recorded: the certificate review's own window (the check is
 * computed against an accepted review, so it is only useful where a review can still be made or stand).
 */
export const MEMBERSHIP_CHECK_RECORDABLE_STATES = CLAIM_REVIEW_WINDOW_STATES;

/** Is the claim in the membership check's window? */
export function isInMembershipCheckWindow(claimState: string): boolean {
  return (MEMBERSHIP_CHECK_RECORDABLE_STATES as readonly string[]).includes(claimState);
}

/** The one-live-check partial unique index (0212) — the backstop behind the claim-row lock. */
export const CLAIM_MEMBERSHIP_CHECK_ONE_LIVE_INDEX = 'claim_membership_checks_one_live_per_claim_uq';

/** A 23505 on THAT index (drizzle wraps the driver error; the SQLSTATE and constraint may be on `.cause`). ⛔ Any 23505. */
export function isOneLiveCheckViolation(err: unknown): boolean {
  if (typeof err !== 'object' || err === null) return false;
  const e = err as { code?: unknown; constraint?: unknown; cause?: { code?: unknown; constraint?: unknown } | null };
  const code = e.code ?? e.cause?.code;
  const constraint = e.constraint ?? e.cause?.constraint;
  return code === '23505' && constraint === CLAIM_MEMBERSHIP_CHECK_ONE_LIVE_INDEX;
}

/** ⭐ Story 6.39c — the lapse half as the handler passes it. */
export interface MembershipCheckLapse {
  readonly outcome: MembershipCheckLapseOutcome;
  readonly graceExpiredEventId: string | null;
  /** ⭐ Story 6.39d (DL5) — `bank` exactly when the bank's date lifted the lapse or moved its day. */
  readonly dateSource: MembershipCheckLapseDateSource;
}

/** The fields of a check that do not depend on HOW the deceased joined. */
interface RecordMembershipCheckCommon {
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  /** The ACCEPTED certificate review the handler computed the comparison against — re-asserted under the lock. */
  readonly computedAgainstReviewId: string;
  /**
   * The LIVE check the staff member saw (the preview's `live_check.check_id`; `null` = they saw none) — re-asserted under
   * the lock, so a re-check never supersedes a check its writer never saw (code review 2026-11-21, family 12 (c)).
   */
  readonly expectedLiveCheckId: string | null;
  /**
   * ⭐ Story 6.39a (DL6) — the live bank-date record the handler CONSIDERED (`considerBankDate`'s `token`), whichever date
   * won; `null` only when ⛔ such record was considered. Re-asserted under the lock (`bank_date_changed`).
   */
  readonly computedAgainstFeeBankDateId: string | null;
  /** The comparison's outcome, computed by the handler (N3). ⛔ Never from the request. */
  readonly feeOutcome: MembershipCheckFeeOutcome;
  /**
   * ⭐ Story 6.39b (DL7) — the joining-wait half, computed by the handler (N3): the outcome, the length it used and the
   * `member.lock_in_entered` event the length was read from — both re-asserted under the lock. ⛔ Never from the request.
   */
  readonly joiningWait: {
    readonly outcome: MembershipCheckJoiningWaitOutcome;
    readonly lengthDays: number;
    readonly lockInEnteredEventId: string;
  };
  /**
   * ⭐ Story 6.39c (DL2) — the lapse half, computed by the handler (N3): the outcome and, for a lapse, the `member.grace_expired` event it was read
   * from (`null` for `not_lapsed`). ⛔ Never from the request.
   */
  readonly lapse: MembershipCheckLapse;
  /** The staff member's judgment — or `not_required` when the identity is already checked. */
  readonly identityOutcome: MembershipCheckIdentityOutcome;
  /** `not_confirmed` only. */
  readonly identityReason: MembershipCheckIdentityReason | null;
  /** The note, Tier-1-encrypted by the handler — required for `not_confirmed`, optional otherwise. */
  readonly noteCiphertext: string | null;
  readonly actorId: string;
  /** Snapshotted server-side by the caller — ⛔ never email-derived, ⛔ never from the request. */
  readonly actorDisplay: string;
  readonly actor: ClaimEventActor;
  readonly auditId?: string;
}

/**
 * ⭐ Code review 2026-11-28 (R26) — HOW the deceased joined, as the handler compared it: a receipt id XOR a joining event id,
 * so "the event id is set iff `feeReceiptId` is `null`" is the compiler's rule and not a comment (a `null` receipt with no
 * event id is a permanent `stale` for a member who joined without paying — staff would loop). Property names are unchanged.
 *   · `feeReceiptId: string` — the joining RECEIPT the handler compared (a member who joined by the paid event),
 *     re-asserted under the lock; no joining event id alongside it.
 *   · `feeReceiptId: null` — a member who joined WITHOUT a payment (`member.joining_submitted`, Story 3.17 DL8):
 *     `joiningSubmittedEventId` names the event compared, and is REQUIRED.
 */
export type RecordMembershipCheckJoining =
  | {
      readonly feeReceiptId: string;
      readonly joiningSubmittedEventId?: null | undefined;
    }
  | {
      readonly feeReceiptId: null;
      readonly joiningSubmittedEventId: string;
    };

export type RecordMembershipCheckInput = RecordMembershipCheckCommon & RecordMembershipCheckJoining;

export interface RecordMembershipCheckResult {
  readonly checkId: ClaimMembershipCheckId;
  readonly deathCertificateReviewId: DeathCertificateReviewId;
  /** ⭐ Story 3.17 — `null` iff `feeDateSource === 'submitted'` (the member joined without a payment). */
  readonly feeReceiptId: VyawasthaShulkReceiptId | null;
  /** ⭐ Story 3.17 — the `member.joining_submitted` event compared; set iff `feeDateSource === 'submitted'`. */
  readonly joiningSubmittedEventId: string | null;
  readonly feeOutcome: MembershipCheckFeeOutcome;
  /** ⭐ Story 6.39b — the joining-wait half as stored (ids and codes; ⛔ a date). */
  readonly joiningWaitOutcome: MembershipCheckJoiningWaitOutcome;
  readonly joiningWaitDays: number;
  readonly lockInEnteredEventId: string;
  /** ⭐ Story 6.39c — the lapse half as stored (a code and an id; ⛔ a date). */
  readonly lapseOutcome: MembershipCheckLapseOutcome;
  readonly graceExpiredEventId: string | null;
  /** ⭐ Story 6.39d — what the lapse half rests on. */
  readonly lapseDateSource: MembershipCheckLapseDateSource;
  /** Story 6.39a (DL6) — which fee date the outcome came from, and the bank-date record considered (or `null`). */
  readonly feeDateSource: MembershipCheckFeeDateSource;
  readonly feeBankDateId: ClaimFeeBankDateId | null;
  readonly identityRequired: boolean;
  readonly identityOutcome: MembershipCheckIdentityOutcome;
  readonly identityReason: MembershipCheckIdentityReason | null;
  readonly supersededCheckId: ClaimMembershipCheckId | null;
  readonly eventVersion: number;
}

/** The parts of a check that can be judged before any read (step 0). */
export type MembershipCheckShape = Pick<
  RecordMembershipCheckInput,
  'claimCaseId' | 'actorDisplay' | 'identityOutcome' | 'identityReason' | 'noteCiphertext'
> & {
  /** Absent when the API handler runs this check BEFORE it has computed the comparison; the writer always passes it. */
  readonly feeOutcome?: MembershipCheckFeeOutcome;
  /** ⭐ Story 6.39b — likewise absent before the comparison; the writer always passes it. */
  readonly joiningWait?: RecordMembershipCheckCommon['joiningWait'];
  /** ⭐ Story 6.39c — likewise. */
  readonly lapse?: MembershipCheckLapse;
};

/**
 * Step (0) — the SHAPE, refused before any read: a named District Admin; known outcome codes; `not_confirmed` ⇔ one
 * of the four reasons AND a note. Exported so the API handler runs the SAME check FIRST (before it opens the
 * certificate's date), keeping ONE refusal order on the wire.
 *
 * @throws MembershipCheckRefusedError (`missing_display` | `invalid_outcome`)
 */
export function assertMembershipCheckShape(input: MembershipCheckShape): void {
  const refuse = (reason: ConstructorParameters<typeof MembershipCheckRefusedError>[1], detail: string) =>
    new MembershipCheckRefusedError(input.claimCaseId, reason, detail);
  if (input.actorDisplay.trim() === '') {
    throw refuse('missing_display', 'a check is attributed to a named District Admin or not recorded');
  }
  if (
    (input.feeOutcome !== undefined && !(MEMBERSHIP_CHECK_FEE_OUTCOMES as readonly string[]).includes(input.feeOutcome)) ||
    !(MEMBERSHIP_CHECK_IDENTITY_OUTCOMES as readonly string[]).includes(input.identityOutcome)
  ) {
    throw refuse('invalid_outcome', 'an unknown outcome');
  }
  // ⭐ Story 6.39b — the joining-wait half: a known outcome, a positive whole length, and N5 (a fee outcome that blocks the
  // drive means the joining day is on or after the death — the death is within the wait; the 0224 CHECK is the backstop).
  if (input.joiningWait !== undefined) {
    const w = input.joiningWait;
    if (
      !(MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES as readonly string[]).includes(w.outcome) ||
      !Number.isInteger(w.lengthDays) ||
      w.lengthDays < 1
    ) {
      throw refuse('invalid_outcome', 'an unknown joining-wait outcome, or a wait that is not a positive whole number of days');
    }
    if (
      input.feeOutcome !== undefined &&
      MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES.includes(input.feeOutcome) &&
      w.outcome === 'wait_completed'
    ) {
      throw refuse('invalid_outcome', 'a fee on or after the death with a completed joining wait cannot both be true');
    }
  }
  // ⭐ Story 6.39c — the lapse half: a known outcome, and an event exactly when it is a lapse (0257's CHECK is the backstop).
  if (input.lapse !== undefined) {
    const l = input.lapse;
    if (!(MEMBERSHIP_CHECK_LAPSE_OUTCOMES as readonly string[]).includes(l.outcome)) throw refuse('invalid_outcome', 'an unknown lapse outcome');
    if (!(MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES as readonly string[]).includes(l.dateSource)) throw refuse('invalid_outcome', 'an unknown source of the lapse');
    if ((l.outcome !== 'not_lapsed') !== (l.graceExpiredEventId !== null)) {
      throw refuse('invalid_outcome', 'a lapse names the event it was read from, and nothing else does');
    }
  }
  if (input.identityOutcome === 'not_confirmed') {
    if (
      input.identityReason === null ||
      !(MEMBERSHIP_CHECK_IDENTITY_REASONS as readonly string[]).includes(input.identityReason)
    ) {
      throw refuse('invalid_outcome', 'an identity that is not confirmed needs one of the four reasons');
    }
    // Plaintext non-emptiness is the handler's check — this catches a caller that passed no note at all.
    if (input.noteCiphertext === null || input.noteCiphertext.trim() === '') {
      throw refuse('invalid_outcome', 'an identity that is not confirmed needs a note');
    }
  } else if (input.identityReason !== null) {
    throw refuse('invalid_outcome', 'a reason is recorded only when the identity is not confirmed');
  }
  if (input.noteCiphertext !== null && input.noteCiphertext.trim() === '') {
    throw refuse('invalid_outcome', 'an empty note is not a note');
  }
}

/**
 * Record the District Admin's membership check of a claim. See the header for the order of every guard.
 *
 * @throws MembershipCheckRefusedError (→ 409; `not_found` → 404; `invalid_outcome` → 400)
 */
export async function recordMembershipCheck(
  client: pg.PoolClient,
  input: RecordMembershipCheckInput,
): Promise<RecordMembershipCheckResult> {
  const refuse = (reason: ConstructorParameters<typeof MembershipCheckRefusedError>[1], detail: string) =>
    new MembershipCheckRefusedError(input.claimCaseId, reason, detail);

  // (0) The shape.
  assertMembershipCheckShape(input);

  const db = bindScopedDb(client);
  // Ids are lower-cased: the contract's `z.string().uuid()` is unbranded, and stored ids are lower-case.
  const computedAgainst = input.computedAgainstReviewId.toLowerCase();
  const comparedReceipt = input.feeReceiptId === null ? null : input.feeReceiptId.toLowerCase();
  const comparedJoiningEvent =
    input.joiningSubmittedEventId === undefined || input.joiningSubmittedEventId === null
      ? null
      : input.joiningSubmittedEventId.toLowerCase();

  // (1) The claim-row lock.
  const [claimRow] = await db
    .select()
    .from(claims)
    .where(and(eq(claims.pariwarId, input.pariwarId), eq(claims.claimCaseId, input.claimCaseId)))
    .for('update');
  if (!claimRow) throw refuse('not_found', 'no such claim in this Pariwar');
  const state = claimRow.currentState as string;

  // (2) The window.
  if (!isInMembershipCheckWindow(state)) {
    throw refuse('window_closed', `a membership check cannot be recorded while the claim is '${state}'`);
  }

  // (3) The certificate — accepted, and still the one the comparison was computed against (N4).
  const snapshot = await readDeathCertificateSnapshot(db, input.pariwarId, input.claimCaseId);
  if (deathCertificateStatus(snapshot) !== 'accepted') {
    throw refuse('certificate_not_accepted', 'the claim has no current accepted death certificate to compare against');
  }
  const currentReviewId = snapshot.currentReview!.reviewId;
  if ((currentReviewId as string).toLowerCase() !== computedAgainst) {
    throw refuse('stale', 'the death certificate was reviewed again after the check was opened — open it again');
  }

  // (4) The joining act — still the one the comparison used (DL3; Story 3.17 DL8).
  const act = await readJoiningAct(db, input.pariwarId, claimRow.deceasedMemberId);
  if (act === null) {
    throw refuse('no_fee_receipt', "the member's joining act cannot be identified (no joining record, both kinds recorded, or a paid joining event whose receipt cannot be matched)");
  }
  const receipt = act.kind === 'paid' ? act.receipt : null;
  const joiningEventId = act.kind === 'submitted' ? act.eventId : null;
  if ((receipt === null ? null : (receipt.receiptId as string).toLowerCase()) !== comparedReceipt) {
    throw refuse('stale', 'the joining receipt changed after the check was opened — open it again');
  }
  if ((joiningEventId === null ? null : joiningEventId.toLowerCase()) !== comparedJoiningEvent) {
    throw refuse('stale', 'how the member joined changed after the check was opened — open it again');
  }

  // (4b) ⭐ Story 6.39b (DL7) — the joining wait's length, re-read under the lock.
  const wait = await readJoiningWaitLength(db, input.pariwarId, claimRow.deceasedMemberId, act.eventVersion);
  if (wait === null) {
    throw refuse('joining_wait_unreadable', "the member's joining wait cannot be read (no readable lock-in record after the joining record)");
  }
  if (
    wait.lockInEnteredEventId.toLowerCase() !== input.joiningWait.lockInEnteredEventId.toLowerCase() ||
    wait.lengthDays !== input.joiningWait.lengthDays
  ) {
    throw refuse('stale', "the member's joining wait changed after the check was opened — open it again");
  }

  // (4c) ⭐ Story 6.39c — the lapse names a real `member.grace_expired` of THIS member.
  const lapseEventId = input.lapse.graceExpiredEventId?.toLowerCase() ?? null;
  if (lapseEventId !== null) {
    const [lapseEvent] = await db
      .select({ eventId: eventsLog.eventId })
      .from(eventsLog)
      .where(
        and(
          eq(eventsLog.pariwarId, input.pariwarId),
          eq(eventsLog.streamId, claimRow.deceasedMemberId),
          eq(eventsLog.eventId, lapseEventId),
          eq(eventsLog.eventType, 'member.grace_expired'),
        ),
      );
    if (!lapseEvent) throw refuse('stale', "the lapse the check was computed from is not on the member's record — open it again");
  }

  // (5) The identity half — re-read under the lock (DL4): judged iff nobody has checked it.
  const identityRequired = isIdentityCheckRequired(
    await readDeceasedKycStanding(db, input.pariwarId, claimRow.deceasedMemberId),
  );
  if (identityRequired && input.identityOutcome === 'not_required') {
    throw refuse('invalid_outcome', 'nobody has checked this identity — it must be confirmed or not confirmed');
  }
  if (!identityRequired && input.identityOutcome !== 'not_required') {
    throw refuse('invalid_outcome', 'this identity is already checked — there is nothing to judge');
  }

  // (5b) The live check — still the one the staff member saw (⛔ a lost update: a second writer superseding a hold unseen).
  const [liveNow] = await db
    .select({ id: claimMembershipChecks.checkId })
    .from(claimMembershipChecks)
    .where(
      and(
        eq(claimMembershipChecks.pariwarId, input.pariwarId),
        eq(claimMembershipChecks.claimCaseId, input.claimCaseId),
        isNull(claimMembershipChecks.supersededAt),
      ),
    );
  const liveNowId = liveNow ? (liveNow.id as string).toLowerCase() : null;
  if (liveNowId !== (input.expectedLiveCheckId === null ? null : input.expectedLiveCheckId.toLowerCase())) {
    throw refuse('check_changed', 'the live membership check is not the one this check was opened against — open it again');
  }

  // (5c) The bank date — still the record the handler computed against (DL6, TR7). Story 3.17: a member who joined without a payment has no joining
  // payment a bank date could name (DL10); ⭐ Story 6.39d: they may have a renewal's.
  const bank = considerBankDate(await getLiveFeeBankDate(db, input.pariwarId, input.claimCaseId), receipt?.receiptId ?? null);
  const considered = bank.token;
  const consideredId = considered ? (considered.recordId as string).toLowerCase() : null;
  const computedAgainstBank =
    input.computedAgainstFeeBankDateId === null ? null : input.computedAgainstFeeBankDateId.toLowerCase();
  if (consideredId !== computedAgainstBank) {
    throw refuse('bank_date_changed', 'the bank date on this claim is not the one this check was computed against — open it again');
  }
  if (input.lapse.dateSource === 'bank' && bank.renewal === null) {
    throw refuse('invalid_outcome', "a lapse half that rests on the bank's date needs the record of that date");
  }
  // (5d) The same person (N7) — the one who typed the bank date never records the check that considers it.
  if (considered !== null && isSameActorId(considered.decidedByActorId, input.actorId)) {
    throw refuse('same_person', 'the actor recorded the bank date this check considers — another person records the check');
  }
  const feeDateSource: MembershipCheckFeeDateSource =
    receipt === null ? 'submitted' : chooseFeeDate(receipt.paidAt, bank.joining).source;
  const feeBankDateId = considered?.recordId ?? null;

  // (6) Supersede the live check, insert the new one, emit the identity annotation.
  const superseded = await db
    .update(claimMembershipChecks)
    .set({ supersededAt: sql`now()`, supersededReason: 're_checked' })
    .where(
      and(
        eq(claimMembershipChecks.pariwarId, input.pariwarId),
        eq(claimMembershipChecks.claimCaseId, input.claimCaseId),
        isNull(claimMembershipChecks.supersededAt),
      ),
    )
    .returning({ id: claimMembershipChecks.checkId });
  const supersededCheckId = superseded[0]?.id ?? null;

  const identityReason = input.identityOutcome === 'not_confirmed' ? input.identityReason : null;
  // ⛔ A raw 23505 to the caller: the one-live-row index is the backstop, and its violation is the same typed refusal as
  // (5b) (code review 2026-11-21). Not reachable today — the FK to `claims` makes every inserter serialise on the claim
  // row — so it is proved by its predicate test only (round 2 tried to construct it live, and could not).
  const [row] = await db
    .insert(claimMembershipChecks)
    .values({
      claimCaseId: input.claimCaseId,
      pariwarId: input.pariwarId,
      deceasedMemberId: claimRow.deceasedMemberId,
      deathCertificateReviewId: currentReviewId,
      feeReceiptId: receipt === null ? null : receipt.receiptId,
      feeOutcome: input.feeOutcome,
      feeDateSource,
      feeBankDateId,
      joiningSubmittedEventId: joiningEventId,
      joiningWaitOutcome: input.joiningWait.outcome,
      joiningWaitDays: wait.lengthDays,
      lockInEnteredEventId: wait.lockInEnteredEventId,
      lapseOutcome: input.lapse.outcome,
      graceExpiredEventId: lapseEventId,
      lapseDateSource: input.lapse.dateSource,
      identityRequired,
      identityOutcome: input.identityOutcome,
      identityReason,
      noteCiphertext: input.noteCiphertext,
      decidedByActorId: input.actorId,
      decidedByDisplay: input.actorDisplay,
    })
    .returning({ checkId: claimMembershipChecks.checkId })
    .catch((err: unknown) => {
      if (isOneLiveCheckViolation(err)) {
        throw refuse('check_changed', 'another membership check became live while this one was being recorded — open it again');
      }
      throw err;
    });
  const checkId = row!.checkId;

  const projected = await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.membership_checked',
    payload: {
      from_state: state,
      to_state: state,
      trigger: 'membership_check',
      actor: input.actor,
      check_id: checkId,
      death_certificate_review_id: currentReviewId,
      fee_outcome: input.feeOutcome,
      identity_required: identityRequired,
      identity_outcome: input.identityOutcome,
      identity_reason: identityReason,
      // ⭐ Story 6.39b (DL12) — the wait half's outcome code (⛔ the length, ⛔ a date).
      joining_wait_outcome: input.joiningWait.outcome,
      // ⭐ Story 6.39c (Task 2.4) — the lapse half's outcome code (⛔ the event id, ⛔ a date).
      lapse_outcome: input.lapse.outcome,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  return {
    checkId,
    deathCertificateReviewId: currentReviewId,
    feeReceiptId: receipt === null ? null : receipt.receiptId,
    joiningSubmittedEventId: joiningEventId,
    feeOutcome: input.feeOutcome,
    joiningWaitOutcome: input.joiningWait.outcome,
    joiningWaitDays: wait.lengthDays,
    lockInEnteredEventId: wait.lockInEnteredEventId,
    lapseOutcome: input.lapse.outcome,
    graceExpiredEventId: lapseEventId,
    lapseDateSource: input.lapse.dateSource,
    feeDateSource,
    feeBankDateId,
    identityRequired,
    identityOutcome: input.identityOutcome,
    identityReason,
    supersededCheckId,
    eventVersion: projected.eventVersion,
  };
}
