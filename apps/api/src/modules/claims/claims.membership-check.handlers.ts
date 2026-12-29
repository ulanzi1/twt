// The District Admin's MEMBERSHIP CHECK before any drive — Story 6.39 (Task 3.5; DL2, DL3, DL4, DL8, DL10, DL11;
// AC3, AC4, AC9, AC10).
//
//   · GET  …/admin/claims/:claimCaseId/membership-check — the PREVIEW: the certificate's date of death beside the
//     joining fee's date, the comparison the system made, whether the identity must be judged, the KYC route, the
//     latest posting and the live check — `claim.check_membership`
//   · POST …/admin/claims/:claimCaseId/membership-check — RECORD the check — `claim.check_membership`
//
// `2026-10-31-424` Q1 (a) C: an identity nobody has checked *"is checked first, by staff, from the death documents and
// the details on record, before any drive opens."* `2026-10-31-430` Q1 B: *"staff compare the date of death on the
// certificate with the date the fee was paid, and ⛔ drive opens if the fee was paid after the death."*
//
// ⭐ THE SYSTEM COMPUTES THE COMPARISON (N3). This handler opens the accepted certificate's date (the domain never
// does — the no-comparison fence), reads the joining receipt, and compares the receipt's INDIAN calendar date with it.
// The request carries ⛔ date and ⛔ outcome: a client can neither supply nor override either. The writer re-asserts,
// under the claim-row lock, that the review and the receipt are still the ones compared.
// ⭐ The deceased's name and date of birth are ⛔ opened here — the verifier console's packet already carries them
// (`memberRecord`, audited there). ⛔ A second place that opens them (DL8).
// ⭐ Story 6.39a (DL6) — the BANK DATE: the claim's live bank-date record naming the joining payment (the finance officer's)
// is CONSIDERED, and the fee date is the EARLIER of its date and the recorded one (`chooseFeeDate` — a later bank date never
// counts against a family), fed to the ONE rule. The POST carries the record the staff member saw
// (`expected_fee_bank_date_id`, compared here, then re-asserted by the writer under the lock — `bank_date_changed`); the
// writer also refuses the person who recorded that date (`same_person`).
// ⭐ Story 6.39b (DL2, DL4, DL7) — the JOINING WAIT: from the SAME joining day the fee half compares (N1 — the recorded or bank
// day for a payer, the Submit day for a Submit-joiner) and the member's OWN wait length (`readJoiningWaitLength` — the
// `lock_in_days_at_join` fixed when they joined), the ONE rule (`compareDeathWithJoiningWait`) says whether the death fell
// within the wait. The preview SHOWS the wait's length, last day and outcome; the POST recomputes them and refuses
// `joining_wait_unreadable` when the length cannot be read (fail closed — N4); the writer re-asserts the length under the
// lock. ⛔ A request field (N3); ⛔ a date in an audit line (N8).
// ⭐ Story 6.39c (AC2, DL1) — the LAPSE: had the membership lapsed on the day of death, read from the member's recorded events and receipts
// (`member.readLapseAtDeath`, asked with the accepted date this handler opens). The preview SHOWS the day of the lapse and the days between; the POST works
// it out again and refuses `lapse_unreadable` when the record cannot answer. ⛔ A request field; ⛔ a date in the row, an event, a log or an audit line.
// ⭐ Story 6.39d (DL4, DL5) — the claim's live bank-date record may be a YEARLY fee's instead: `considerBankDate` says which half uses it. The lapse is then
// worked out WITH it, so the record is read before the lapse; the check names it whether or not it changed the answer.
// ⭐ EVERY refusal is audited `_rejected` with its reason code; the success and the read with ids and outcome codes
// ONLY — ⛔ never either date, ⛔ never the note, ⛔ never a name (N7). Mutations audit AFTER the transaction closes.

import { claim as claimDomain, cycleCalendar, ids, member as memberDomain } from '@twt/domain';
import type {
  MembershipCheckPreviewResponse,
  MembershipCheckRequest,
  MembershipCheckWriteResponse,
} from '@twt/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import {
  AdminDisplayNameMissingError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { readDeathDate } from './claim-death-date.js';
import { consideredBankDateView } from './considered-bank-date-view.js';
import { encryptMembershipCheckNote } from './membership-check-crypto.js';

/** DL7 — the District Admin's membership-check key (minted in `2026-11-21-472`). Gates BOTH routes. */
export const MEMBERSHIP_CHECK_KEY = 'claim.check_membership';

type RefusalReason = ConstructorParameters<typeof claimDomain.MembershipCheckRefusedError>[1];

function scopeOf(request: FastifyRequest) {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, pariwarId: ids.pariwarId(scopeTx.pariwarId) };
}

async function resolveDisplay(deps: AppDeps, actorId: string): Promise<string> {
  const display = await getDisplayName(deps.pool, actorId);
  if (display == null || display.trim() === '') throw new AdminDisplayNameMissingError(actorId);
  return display;
}

const locator = (claimCaseId: string) => `claim:${claimCaseId.toLowerCase()}`;

/**
 * The staff words of each route-level refusal (DL10) — plain, for a District Admin. ⛔ Never a date or a name.
 * Exhaustive: a new refusal reason is a compile error here.
 */
const REFUSAL_MESSAGES: Record<RefusalReason, string> = {
  not_found: 'Claim not found',
  window_closed: 'A membership check can no longer be recorded on this claim.',
  certificate_not_accepted: 'Accept the death certificate first — the membership check compares its date of death with the day the member joined.',
  stale: 'The certificate changed since the membership check was opened — open it again.',
  certificate_date_unreadable: 'The date of death on the accepted certificate cannot be read. Review the certificate again.',
  check_changed: 'The membership check on this claim changed since you opened it — open it again.',
  no_fee_receipt: "The record of the member's joining fee cannot be identified, so the membership check cannot be recorded. Please tell the Super Admin.",
  invalid_outcome: 'The identity answer does not fit this claim. Open the membership check again.',
  missing_display: 'Your account has no display name — the check cannot be recorded.',
  // Story 6.39a (DL11 — `2026-11-27-510`, approved word for word).
  bank_date_changed: "The finance officer recorded the bank's date since you opened this check. It has been reloaded — check again.",
  same_person: "You recorded the bank's date on this claim, so another person must record this check.",
  // Story 6.39b (DL10 item 6 — `2026-12-01-535` item 2, approved word for word).
  joining_wait_unreadable: "The member's joining wait could not be read. Please tell the Super Admin.",
  // Story 6.39c (S10 — `2026-12-26-654` item 3, approved word for word).
  lapse_unreadable: "The member's record of fees and lapses could not be read. Please tell the Super Admin.",
};

/** Map a refusal onto HTTP: `membership_check.<reason>` — 404 `not_found`, 400 `invalid_outcome`, else 409. */
function translate(err: unknown): never {
  if (err instanceof claimDomain.MembershipCheckRefusedError) {
    const code = `membership_check.${err.reason}`;
    const message = REFUSAL_MESSAGES[err.reason];
    if (err.reason === 'not_found') throw new NotFoundError(message, code);
    if (err.reason === 'invalid_outcome') throw new BadRequestError(message, code);
    throw new ConflictError(message, code);
  }
  if (err instanceof claimDomain.ClaimStreamConcurrencyError) {
    throw new ConflictError(
      'The claim changed while the membership check was being recorded — please try again',
      'membership_check.concurrent',
    );
  }
  throw err;
}

/** The bounded reason code a refusal is audited with — ⛔ never a message with data in it. In lockstep with `translate`. */
function auditReason(err: unknown): string {
  if (err instanceof claimDomain.MembershipCheckRefusedError) return err.reason;
  if (err instanceof claimDomain.ClaimStreamConcurrencyError) return 'concurrent';
  return err instanceof Error ? err.name : 'unknown';
}

/** Best-effort audit emit: a failed audit write must ⛔ never turn a committed check into a 500, or mask a refusal. */
function emitAuthAuditBestEffort(
  deps: AppDeps,
  request: FastifyRequest,
  type: Parameters<typeof emitAuthAudit>[2],
  fields?: Parameters<typeof emitAuthAudit>[3],
): void {
  try {
    emitAuthAudit(deps, request, type, fields);
  } catch (err) {
    request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'membership-check: audit emit failed');
  }
}

/** ⭐ Story 6.39c (DL2) — the reader's answer as the check's outcome code; `null` ⇒ the record cannot answer. */
function lapseOutcomeOf(lapse: memberDomain.LapseAtDeath): 'not_lapsed' | 'lapsed_within_90_days' | 'lapsed_over_90_days' | null {
  if (lapse.kind === 'unreadable') return null;
  if (lapse.kind === 'not_lapsed') return 'not_lapsed';
  return lapse.within90Days ? 'lapsed_within_90_days' : 'lapsed_over_90_days';
}

/** ⭐ Story 6.39d — the payment the lapse half reads, as plain data. */
function bankPaymentOf(renewal: claimDomain.LiveFeeBankDate | null): memberDomain.BankDatedPayment | null {
  return renewal === null ? null : { receiptId: renewal.feeReceiptId, bankCreditDate: renewal.bankCreditDate };
}
/** ⭐ Story 6.39d (DL5) — `bank` exactly when the bank's date lifted the lapse or moved its day. */
function lapseDateSourceOf(lapse: memberDomain.LapseAtDeath): 'recorded' | 'bank' {
  return lapse.kind !== 'unreadable' && lapse.bank !== undefined ? 'bank' : 'recorded';
}

export function createMembershipCheckHandlers(deps: AppDeps) {
  const enc = deps.encryption;

  return {
    /**
     * GET — the PREVIEW. Decrypt-after-authorize (the route chain already held `claim.check_membership` at the
     * deceased's district); ONE audit line, ids and outcome codes only.
     */
    async getPreview(request: FastifyRequest): Promise<MembershipCheckPreviewResponse> {
      const { scopeTx, actorId, pariwarId } = scopeOf(request);
      const { claimCaseId } = request.params as { claimCaseId: string };
      const cid = ids.claimId(claimCaseId);
      const p = scopeTx.pariwarId;
      const claimRow = await claimDomain.getClaimCase(scopeTx.tx, pariwarId, cid);
      if (!claimRow) throw new NotFoundError('Claim not found', 'membership_check.not_found');

      const deathDate = await readDeathDate(scopeTx.tx, pariwarId, cid, enc, request.log);
      if (deathDate.state === 'unreadable' || deathDate.state === 'anonymized') {
        emitAuthAuditBestEffort(deps, request, 'admin_claim.membership_check_rejected', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(claimCaseId),
          context: {
            claim_case_id: claimCaseId,
            death_certificate_review_id: deathDate.reviewId,
            reason: 'certificate_date_unreadable',
            date_state: deathDate.state,
            on: 'read',
          },
        });
        throw new ConflictError(REFUSAL_MESSAGES.certificate_date_unreadable, 'membership_check.certificate_date_unreadable');
      }

      // ⭐ Story 3.17 (DL8) — HOW the member joined, from the recorded stream (⛔ the switch): a `paid` joining act keeps
      // 6.39 / 6.39a's path exactly; a `submitted` one is judged by the IST day of Submit, and considers no receipt and no bank date.
      // ⚠ `receipt` below is therefore "the receipt the check JUDGES by", not "a receipt exists" (code review 2026-11-28, R34): a
      // payer who confirmed while the fee was optional HAS a receipt and joined by `member.joining_submitted` — `receipt` is `null`
      // for them and `fee_receipt_found` / `fee_paid_on` say `false` / `null` on the wire: "the receipt is not what this check
      // judges by" (their date is `submitted_on`) — not "no receipt", and not "unrecordable".
      const act = await claimDomain.readJoiningAct(scopeTx.tx, pariwarId, claimRow.deceasedMemberId);
      const receipt = act?.kind === 'paid' ? act.receipt : null;
      const submittedOn = act?.kind === 'submitted' ? claimDomain.feeDateOf(act.occurredAt) : null;
      const kyc = await claimDomain.readDeceasedKycStanding(scopeTx.tx, pariwarId, claimRow.deceasedMemberId);
      const live = await claimDomain.getLiveMembershipCheck(scopeTx.tx, pariwarId, cid);
      const gate = await claimDomain.membershipCheckApprovalState(scopeTx.tx, pariwarId, cid, claimRow.deceasedMemberId);
      // Story 6.39a (DL6) — the bank-date record the check would CONSIDER, and the date it would compare.
      const bank = claimDomain.considerBankDate(await claimDomain.getLiveFeeBankDate(scopeTx.tx, pariwarId, cid), receipt?.receiptId ?? null);
      const chosen = receipt !== null ? claimDomain.chooseFeeDate(receipt.paidAt, bank.joining) : null;
      const comparedDate = chosen !== null ? chosen.feeDate : submittedOn;
      const feeOutcome =
        deathDate.state === 'readable' && comparedDate !== null
          ? claimDomain.compareFeeCalendarDateWithDeathDate(comparedDate, deathDate.date)
          : null;
      const feeDateSource = submittedOn !== null ? 'submitted' : (chosen?.source ?? 'recorded');
      const feeBlocks = feeOutcome !== null && claimDomain.MEMBERSHIP_CHECK_BLOCKING_FEE_OUTCOMES.includes(feeOutcome);

      // ⭐ Story 6.39b (DL7) — the joining wait: read only when the joining act is known (its version pairs the lock-in event);
      // counted from `comparedDate` — the ONE joining day (N1). ⛔ A 409 on the GET for an unreadable length (the POST's).
      const wait = act !== null ? await claimDomain.readJoiningWaitLength(scopeTx.tx, pariwarId, claimRow.deceasedMemberId, act.eventVersion) : null;
      const waitLastDay = wait !== null && comparedDate !== null ? claimDomain.lastDayOfJoiningWait(comparedDate, wait.lengthDays) : null;
      const waitOutcome =
        wait !== null && comparedDate !== null && deathDate.state === 'readable'
          ? claimDomain.compareDeathWithJoiningWait(comparedDate, wait.lengthDays, deathDate.date)
          : null;

      // ⭐ Story 6.39c (AC2) — the lapse, asked only with a readable date of death. ⛔ A 409 on the GET for an unreadable record (the POST's).
      const lapse =
        deathDate.state === 'readable'
          ? await memberDomain.readLapseAtDeath(scopeTx.client, pariwarId, claimRow.deceasedMemberId, deathDate.date, bankPaymentOf(bank.renewal))
          : null;
      const lapseOutcome = lapse === null ? null : lapseOutcomeOf(lapse);
      const lapsed = lapse?.kind === 'lapsed' ? lapse : null;
      const counted =
        lapsed?.within90Days === true
          ? await claimDomain.readCountedLapseDecision(scopeTx.tx, pariwarId, claimRow.deceasedMemberId, lapsed.graceExpiredEventId)
          : null;
      // ⭐ Story 6.39d — was a yearly fee entered after THIS lapse (T6)? The newest one's day.
      const enteredAfterLapse =
        lapsed === null ? [] : await claimDomain.readPaymentsEnteredAfterLapse(scopeTx.tx, pariwarId, claimRow.deceasedMemberId, lapsed.graceExpiredEventId);
      // `2026-12-29-720` — only while no recorded bank date has looked at it.
      const awaitingBankDate =
        lapsed === null ? null : claimDomain.renewalEntryAwaitingBankDate(enteredAfterLapse[0], bank.renewal, lapsed.graceExpiredEventId);
      const lapseDateSource = lapse === null || lapseOutcome === null ? null : lapseDateSourceOf(lapse);
      const exceptionAllowedOn = counted?.decision === 'allowed' ? cycleCalendar.istDateOf(counted.decidedAt) : null;

      // ⭐ Records WHO opened the certificate's date on WHICH claim — ⛔ never the date, ⛔ never the fee's date.
      emitAuthAuditBestEffort(deps, request, 'admin_claim.membership_check_read', {
        actorId,
        pariwarId: p,
        resourceLocator: locator(claimCaseId),
        context: {
          claim_case_id: claimCaseId,
          death_certificate_review_id: deathDate.state === 'readable' ? deathDate.reviewId : null,
          // "The joining receipt is what the check judges by" (R34) — `false` for a Submit-joiner, who may well hold a receipt.
          fee_receipt_found: receipt !== null,
          fee_outcome: feeOutcome,
          // Story 6.39a (DL12; code review 2026-11-27) — which date the outcome came from, and the record considered (codes / ids).
          fee_date_source: feeDateSource,
          // Story 3.17 — the joining event compared for a member who joined without a payment (an id; ⛔ the date).
          joining_submitted_event_id: act?.kind === 'submitted' ? act.eventId : null,
          fee_bank_date_id: bank.token?.recordId ?? null,
          // Story 6.39b (DL7, N8) — the wait's outcome, its length (a clause value, ⛔ personal) and the lock-in event; ⛔ a date.
          joining_wait_outcome: waitOutcome,
          joining_wait_days: wait?.lengthDays ?? null,
          lock_in_entered_event_id: wait?.lockInEnteredEventId ?? null,
          // Story 6.39c (Task 2.4) — the lapse's outcome and its event; ⛔ a date, ⛔ the days.
          lapse_outcome: lapseOutcome,
          grace_expired_event_id: lapsed?.graceExpiredEventId ?? null,
          // Story 6.39d (DL5) — what the lapse half rests on (a code).
          lapse_date_source: lapseDateSource,
          live_check_id: live?.checkId ?? null,
        },
      });

      return {
        claim_case_id: claimCaseId,
        window_open: claimDomain.isInMembershipCheckWindow(claimRow.currentState as string),
        expected_live_review_id: deathDate.state === 'readable' ? deathDate.reviewId : null,
        date_of_death: deathDate.state === 'readable' ? deathDate.date : null,
        fee_paid_on: receipt !== null ? claimDomain.feeDateOf(receipt.paidAt) : null,
        fee_date_source: feeDateSource,
        fee_bank_date: consideredBankDateView(bank.joining),
        submitted_on: submittedOn,
        // ⚠ "The receipt is what the check judges by" — not "the member holds a receipt" (R34; the contract's field doc says so).
        fee_receipt_found: receipt !== null,
        fee_outcome: feeOutcome,
        fee_blocks_approval: feeBlocks,
        joining_wait_found: act === null ? null : wait !== null,
        joining_wait_days: wait?.lengthDays ?? null,
        joining_wait_last_day: waitLastDay,
        joining_wait_outcome: waitOutcome,
        // The gate's order (N5): the wait blocks only what the fee does not already block.
        wait_blocks_approval: waitOutcome === null ? null : waitOutcome === 'within_wait' && !feeBlocks,
        lapse_found: lapse === null ? null : lapse.kind !== 'unreadable',
        lapse_outcome: lapseOutcome,
        lapsed_on: lapsed?.lapsedOn ?? null,
        days_from_lapse_to_death: lapsed?.daysFromLapseToDeath ?? null,
        // The gate's order again: only what neither the fee nor the wait already blocks, and no trustee's exception lets through.
        lapse_blocks_approval: lapseOutcome === null ? null : lapsed !== null && !feeBlocks && waitOutcome !== 'within_wait' && exceptionAllowedOn === null,
        lapse_exception_allowed_on: exceptionAllowedOn,
        lapse_date_source: lapseDateSource,
        renewal_bank_date: consideredBankDateView(bank.renewal),
        renewal_entered_on: awaitingBankDate === null ? null : cycleCalendar.istDateOf(awaitingBankDate.paidAt),
        lapse_recorded_on: lapse !== null && lapse.kind !== 'unreadable' ? (lapse.bank?.recordedLapsedOn ?? null) : null,
        identity_required: claimDomain.isIdentityCheckRequired(kyc),
        kyc_route: claimDomain.membershipCheckKycRoute(kyc),
        // The district the route's permission check resolved — the deceased's latest posting (may be absent).
        latest_posting_district: request.nomineeNameCheckDistrict ?? null,
        // Story 3.20 (`-633` Q3 B) — the deceased's latest designation; ⛔ in the audit line (a Tier 3 text).
        latest_designation: await memberDomain.getMemberDesignationLatest(scopeTx.tx, pariwarId, claimRow.deceasedMemberId),
        live_check: live
          ? {
              check_id: live.checkId,
              fee_outcome: live.feeOutcome,
              joining_wait_outcome: live.joiningWaitOutcome,
              lapse_outcome: live.lapseOutcome,
              identity_required: live.identityRequired,
              identity_outcome: live.identityOutcome,
              identity_reason: live.identityReason,
              has_note: live.hasNote,
              decided_by_display: live.decidedByDisplay,
              decided_at: live.decidedAt.toISOString(),
            }
          : null,
        gate: gate.passed ? { passed: true, reason: null } : { passed: false, reason: gate.reason },
      };
    },

    /**
     * POST — RECORD the check. The order of refusals is ONE order, the writer's: the shape → the claim → the window →
     * the accepted certificate → its currency (the review the staff member saw) → its date → the joining receipt →
     * (under the claim-row lock, in the writer) all of those again, then the identity half.
     */
    async postCheck(request: FastifyRequest, reply: FastifyReply): Promise<MembershipCheckWriteResponse> {
      const { scopeTx: outer, actorId } = scopeOf(request);
      const { claimCaseId } = request.params as { claimCaseId: string };
      const body = request.body as MembershipCheckRequest;
      const p = outer.pariwarId;
      const pariwarId = ids.pariwarId(p);
      const cid = ids.claimId(claimCaseId);
      const refuse = (reason: RefusalReason, detail: string) => new claimDomain.MembershipCheckRefusedError(claimCaseId, reason, detail);

      let result: Awaited<ReturnType<typeof claimDomain.recordMembershipCheck>> | undefined;
      let failure: unknown;
      try {
        const actorDisplay = await resolveDisplay(deps, actorId);
        // An empty (whitespace-only) note is NO note — the contract trims it. A `not_confirmed` check then meets the
        // writer's own `invalid_outcome` rather than recording an empty note as if it were one.
        const notePlain = body.note !== undefined && body.note !== '' ? body.note : null;
        const identityReason = body.identity_reason ?? null;
        // The SHAPE first — before anything is read or opened (the writer's step 0, the same function).
        claimDomain.assertMembershipCheckShape({
          claimCaseId: cid,
          actorDisplay,
          identityOutcome: body.identity_outcome,
          identityReason,
          // Not yet encrypted: the shape check only asks whether a note is present.
          noteCiphertext: notePlain,
        });
        const noteCt = notePlain !== null ? await encryptMembershipCheckNote(notePlain, p, enc) : null;

        const scopeTx = await openScopeTx(deps, p);
        let ok = false;
        try {
          const claimRow = await claimDomain.getClaimCase(scopeTx.tx, pariwarId, cid);
          if (!claimRow) throw refuse('not_found', 'no such claim in this Pariwar');
          if (!claimDomain.isInMembershipCheckWindow(claimRow.currentState as string)) {
            throw refuse('window_closed', `the claim is '${claimRow.currentState as string}'`);
          }
          const deathDate = await readDeathDate(scopeTx.tx, pariwarId, cid, enc, request.log);
          if (deathDate.state === 'none') {
            throw refuse('certificate_not_accepted', 'the claim has no current accepted death certificate');
          }
          // The review the staff member saw must still be the current accepted one (N4) — a currency token,
          // ⛔ a credential: plain `===` on lower-cased ids.
          if (deathDate.reviewId.toLowerCase() !== body.expected_live_review_id.toLowerCase()) {
            throw refuse('stale', 'the death certificate was reviewed again after the check was opened');
          }
          if (deathDate.state !== 'readable') {
            throw refuse('certificate_date_unreadable', `the accepted date is ${deathDate.state}`);
          }
          // ⭐ Story 3.17 (DL8) — the joining ACT (the recorded stream, ⛔ the switch).
          const act = await claimDomain.readJoiningAct(scopeTx.tx, pariwarId, claimRow.deceasedMemberId);
          if (act === null) throw refuse('no_fee_receipt', "the member's joining act cannot be identified (no joining record, both kinds recorded, or a paid joining event whose receipt cannot be matched)");
          const receipt = act.kind === 'paid' ? act.receipt : null;
          // ⭐ Story 6.39b (DL7, N4) — the member's joining wait: ⛔ readable length ⇒ the check cannot be recorded.
          const wait = await claimDomain.readJoiningWaitLength(scopeTx.tx, pariwarId, claimRow.deceasedMemberId, act.eventVersion);
          if (wait === null) throw refuse('joining_wait_unreadable', "the member's joining wait cannot be read (no readable lock-in record after the joining record)");

          // ⭐ Story 6.39a (DL6), 6.39d (DL4) — the bank-date record considered, read BEFORE the lapse, which is worked out with it.
          const bank = claimDomain.considerBankDate(await claimDomain.getLiveFeeBankDate(scopeTx.tx, pariwarId, cid), receipt?.receiptId ?? null);

          // ⭐ Story 6.39c (AC2) — had the membership lapsed on the day of death? ⛔ Readable record ⇒ the check cannot be recorded.
          const lapse = await memberDomain.readLapseAtDeath(scopeTx.client, pariwarId, claimRow.deceasedMemberId, deathDate.date, bankPaymentOf(bank.renewal));
          const lapseOutcome = lapseOutcomeOf(lapse);
          if (lapseOutcome === null) throw refuse('lapse_unreadable', "the member's record cannot say whether the membership had lapsed on the day of death");

          // ⭐ Story 6.39a (DL6) — still the record the staff member saw (a currency token). ⭐ Story 6.39d — asked of a member who joined without a payment
          // too: they may have a yearly fee's.
          const seenBank = body.expected_fee_bank_date_id === null ? null : body.expected_fee_bank_date_id.toLowerCase();
          if ((bank.token === null ? null : (bank.token.recordId as string).toLowerCase()) !== seenBank) {
            throw refuse('bank_date_changed', 'the bank date on this claim changed after the check was opened');
          }

          // ⭐ N3 — the comparison, computed HERE from the stored facts: the EARLIER of the recorded date and the bank's
          // (DL6), by the ONE rule (DL2). ⛔ Nothing from the request.
          // ⭐ Story 3.17 — or the IST day of Submit, for a member who joined without a payment (`-515` Q2 A, `-522` F4 A).
          const feeDate =
            act.kind === 'paid' ? claimDomain.chooseFeeDate(act.receipt.paidAt, bank.joining).feeDate : claimDomain.feeDateOf(act.occurredAt);
          const feeOutcome = claimDomain.compareFeeCalendarDateWithDeathDate(feeDate, deathDate.date);
          // ⭐ Story 6.39b (DL5) — the wait, counted from the SAME day (N1), for the member's own length.
          const waitOutcome = claimDomain.compareDeathWithJoiningWait(feeDate, wait.lengthDays, deathDate.date);

          result = await claimDomain.recordMembershipCheck(scopeTx.client, {
            claimCaseId: cid,
            pariwarId,
            computedAgainstReviewId: deathDate.reviewId,
            // ⭐ Story 3.17 (R26) — a receipt XOR a joining event: the writer's input type pairs them by arm.
            ...(act.kind === 'paid'
              ? { feeReceiptId: act.receipt.receiptId }
              : { feeReceiptId: null, joiningSubmittedEventId: act.eventId }),
            expectedLiveCheckId: body.expected_live_check_id,
            computedAgainstFeeBankDateId: bank.token?.recordId ?? null,
            feeOutcome,
            joiningWait: { outcome: waitOutcome, lengthDays: wait.lengthDays, lockInEnteredEventId: wait.lockInEnteredEventId },
            lapse: {
              outcome: lapseOutcome,
              graceExpiredEventId: lapse.kind === 'lapsed' ? lapse.graceExpiredEventId : null,
              dateSource: lapseDateSourceOf(lapse),
            },
            identityOutcome: body.identity_outcome,
            identityReason,
            noteCiphertext: noteCt,
            actorId,
            actorDisplay,
            actor: 'operator',
          });
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
      } catch (err) {
        failure = err;
      }

      if (failure !== undefined || result === undefined) {
        emitAuthAuditBestEffort(deps, request, 'admin_claim.membership_check_rejected', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(claimCaseId),
          context: {
            claim_case_id: claimCaseId,
            // ⚠ Client-echoed, ⛔ NOT domain-confirmed (nothing was recorded) — ⛔ never
            // `death_certificate_review_id`, the name the success line reserves for the confirmed value.
            expected_live_review_id: body.expected_live_review_id.toLowerCase(),
            // ⚠ Client-echoed too: the live check the staff member SAW (`null` = none) — with the live row's own history,
            // it shows which check a `check_changed` refusal had not seen (code review 2026-11-21, family 8).
            expected_live_check_id: body.expected_live_check_id === null ? null : body.expected_live_check_id.toLowerCase(),
            // ⚠ Client-echoed too (Story 6.39a, code review 2026-11-27): the bank-date record the staff member SAW — it shows which
            // record a `bank_date_changed` refusal had not seen.
            expected_fee_bank_date_id: body.expected_fee_bank_date_id === null ? null : body.expected_fee_bank_date_id.toLowerCase(),
            identity_outcome: body.identity_outcome,
            reason: auditReason(failure),
            on: 'write',
          },
        });
        return translate(failure);
      }
      // The write COMMITTED — audited as recorded BEFORE anything else can fail. ⛔ No date, ⛔ no note.
      emitAuthAuditBestEffort(deps, request, 'admin_claim.membership_checked', {
        actorId,
        pariwarId: p,
        resourceLocator: locator(claimCaseId),
        context: {
          claim_case_id: claimCaseId,
          check_id: result.checkId,
          death_certificate_review_id: result.deathCertificateReviewId,
          // Story 3.17 — `null` for a check that judges by no receipt, i.e. a member who joined by Submit (`fee_date_source:
          // 'submitted'` says so — they may still hold a receipt, which the check ignores; the joining event is on the check row,
          // in the read line and, below, in this line).
          fee_receipt_id: result.feeReceiptId,
          // Story 3.17 (code review R33) — the joining event compared, as the read line carries it: an id (⛔ the date, ⛔ a name).
          // Present ONLY for a member who joined without a payment: a paid joiner's line keeps the shape 6.39 pinned (`toEqual`).
          ...(result.joiningSubmittedEventId !== null ? { joining_submitted_event_id: result.joiningSubmittedEventId } : {}),
          fee_outcome: result.feeOutcome,
          // Story 6.39b (DL7, N8) — the wait's outcome, its length and the lock-in event it was read from; ⛔ a date.
          joining_wait_outcome: result.joiningWaitOutcome,
          joining_wait_days: result.joiningWaitDays,
          lock_in_entered_event_id: result.lockInEnteredEventId,
          // Story 6.39c (Task 2.4) — the lapse's outcome and its event; ⛔ a date.
          lapse_outcome: result.lapseOutcome,
          grace_expired_event_id: result.graceExpiredEventId,
          // Story 6.39d (DL5) — what the lapse half rests on (a code).
          lapse_date_source: result.lapseDateSource,
          // Story 6.39a (DL12) — which date the outcome came from (a code).
          fee_date_source: result.feeDateSource,
          fee_bank_date_id: result.feeBankDateId,
          identity_required: result.identityRequired,
          identity_outcome: result.identityOutcome,
          identity_reason: result.identityReason,
          superseded_check_id: result.supersededCheckId,
        },
      });
      void reply.status(201);
      return {
        claim_case_id: claimCaseId,
        check_id: result.checkId,
        death_certificate_review_id: result.deathCertificateReviewId,
        fee_outcome: result.feeOutcome,
        joining_wait_outcome: result.joiningWaitOutcome,
        lapse_outcome: result.lapseOutcome,
        identity_required: result.identityRequired,
        identity_outcome: result.identityOutcome,
        identity_reason: result.identityReason,
        superseded_check_id: result.supersededCheckId,
        event_version: result.eventVersion,
      };
    },
  };
}
