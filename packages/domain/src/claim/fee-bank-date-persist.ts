// The finance officer's BANK-DATE writer — Story 6.39a (Task 3.2; DL3, DL4, DL5; N2, N3, N6; AC3, AC4). Transport-free.
//
// `2026-11-21-473` Q2 B: *"Staff may use the bank's date when the Trust's own bank statement shows the money arrived before
// the death; they record that they did, with a reason, and it is audited."* Built `2026-11-27-510`; the edges ruled
// `2026-11-27-511` (Q1 B, Q2 A, Q3 A, Q4 A).
// This writer RECORDS a fact — WHEN the money arrived — and ⛔ never WHETHER the claim may go ahead (N2): the District
// Admin's next membership check compares the dates (DL6), and until then the gate waits on `bank_date_recorded` (N4).
// It ⛔ never denies, approves or closes a claim (N5).
//
// ── The order (DL5) ──────────────────────────────────────────────────────────────────────────────────────────────
//   (0) the SHAPE — display (`missing_display`); a known reason, a real calendar date, a non-blank note (`invalid_reason`
//       — the contract refuses each first; this is the defence): refused before any read;
//   (1) the claim-row `FOR UPDATE` lock — the ONE lock the membership check and the certificate review take, so a bank
//       date, a check and an approval of one claim are serialized;
//   (2) the WINDOW — the membership check's own (`CLAIM_REVIEW_WINDOW_STATES`): a `denied` claim is refused; an appeal's
//       reversal puts it back (`reversed` — PQ1 B as ruled); corrections stop at `state_trustee_approved` (DL5);
//   (3) HELD, and by WHICH fee (⭐ Story 6.39d DL3) — the live check's fee outcome blocks ⇒ the JOINING fee; else its lapse holds the claim ⇒ a RENEWAL,
//       for that lapse; else a live record exists (so a wrong date can be corrected either way) ⇒ the record's own kind and, for a renewal, ITS lapse (a
//       check that passes names none) — else `not_held`; ⛔ live check ⇒ `not_held` (DL5's only path: the District Admin records the check FIRST);
//   (4) the payments the reference may match, re-read under the lock (DL4): the JOINING payment, which must be the one the live check names — else
//       `stale`; or, for a renewal, every payment entered after the lapse (DL6), so a family's second try with the right number works;
//   (5) the REFERENCE (N3, PQ2 A) — the typed statement reference must BE the joining payment's stored `utr`: both
//       trimmed, digits exactly, letters without regard to case (DL3). ⭐ Compared HERE, in TypeScript, on the `utr` read
//       under the lock — the typed value is ⛔ a query parameter anywhere (TR5: a failed query's message carries its
//       parameters into the 500 log);
//   (5b) ⭐ Story 6.39d (DL9) — the SAME PERSON: whoever ENTERED the matched yearly fee for the family does ⛔ record its bank date — else `same_person`;
//   (6) the BOUNDS (G10) — ⛔ after IST today (`in_future`), ⛔ before the member's IST joining date (`before_joining`);
//   (7) the TOKENS — the live check and the live record are still the ones the finance officer saw — else `stale`;
//   (8) supersede the live record (`re_recorded`), insert the new one, emit `claim.fee_bank_date_recorded` — ONE
//       transaction. A DB error on either write is re-thrown PARAMETER-FREE (ids and the SQLSTATE only — TR5), so ⛔ the
//       bank date or the note ciphertext reaches a log.
//
// ⛔ PII (N6): the note arrives ALREADY ENCRYPTED; ⛔ ciphertext is opened here (the 6.39a fence `it` block); the typed
// reference, the bank date and the note appear in ⛔ refusal message, event or return value.

import { and, eq, isNull, sql } from 'drizzle-orm';
import type pg from 'pg';

import { type CalendarDateString, isRealCalendarDate, istDateOf } from '../cycle-calendar/holiday-resolver.js';
import { type Db, bindScopedDb } from '../db.js';
import type { ClaimFeeBankDateId, ClaimId, MemberId, PariwarId, VyawasthaShulkReceiptId } from '../ids/index.js';
import { type FeeBankDatePaymentKind, type FeeBankDateReasonCode, FEE_BANK_DATE_REASON_CODES, claimFeeBankDates } from '../schema/claim_fee_bank_dates.js';
import { claims } from '../schema/claims.js';
import { eventsLog } from '../schema/events_log.js';
import { members } from '../schema/members.js';
import { isSameActorId } from './approver-own-visit.js';
import { FeeBankDateRefusedError, type FeeBankDateRefusalReason } from './errors.js';
import type { ClaimEventActor } from './events.js';
import { type LiveFeeBankDate, getLiveFeeBankDate, readCheckHoldingAClaim, readPaymentsEnteredAfterLapse } from './fee-bank-date-read.js';
import { isInMembershipCheckWindow } from './membership-check-persist.js';
import { readJoiningFeeReceipt } from './membership-check-read.js';
import { projectClaimState } from './project.js';

/** The one-live-record partial unique index (0219) — the backstop behind the claim-row lock. */
export const CLAIM_FEE_BANK_DATE_ONE_LIVE_INDEX = 'claim_fee_bank_dates_one_live_per_claim_uq';

/**
 * ⭐ DL3 — is the reference typed from the statement the SAME reference as the stored one? Both trimmed; letters compared
 * without regard to case (the stored UTR is kept as the member typed it — the 22-character form admits either case, while
 * a statement prints capitals); digits exactly. ⛔ A looser match (PQ2 A). Pure.
 */
export function isSameStatementReference(typed: string, stored: string): boolean {
  const a = typed.trim();
  const b = stored.trim();
  return a.length > 0 && a.toUpperCase() === b.toUpperCase();
}

export interface RecordFeeBankDateInput {
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  /** ⚠ SECRET-ish (TR5): compared in TypeScript with the stored `utr`, then dropped — ⛔ stored, logged or queried. */
  readonly statementReference: string;
  readonly bankCreditDate: CalendarDateString;
  readonly reasonCode: FeeBankDateReasonCode;
  /** The note, Tier-1-encrypted by the handler — REQUIRED. */
  readonly noteCiphertext: string;
  /** The live check the finance officer saw (`null` = none) — re-asserted under the lock. */
  readonly expectedLiveCheckId: string | null;
  /** The live bank-date record the finance officer saw (`null` = none) — re-asserted under the lock. */
  readonly expectedLiveRecordId: string | null;
  readonly actorId: string;
  /** Snapshotted server-side by the caller — ⛔ never email-derived, ⛔ never from the request. */
  readonly actorDisplay: string;
  readonly actor: ClaimEventActor;
  /** The server's clock — IST "today" for the `in_future` bound. */
  readonly now: Date;
  readonly auditId?: string;
}

export interface RecordFeeBankDateResult {
  readonly recordId: ClaimFeeBankDateId;
  readonly feeReceiptId: VyawasthaShulkReceiptId;
  /** ⭐ Story 6.39d — which fee, and the lapse a renewal's record answers. */
  readonly paymentKind: FeeBankDatePaymentKind;
  readonly graceExpiredEventId: string | null;
  readonly reasonCode: FeeBankDateReasonCode;
  readonly supersededRecordId: ClaimFeeBankDateId | null;
  readonly eventVersion: number;
}

/** A DB error's SQLSTATE and constraint (drizzle wraps the driver error; either may be on `.cause`). */
export function pgFacts(err: unknown): { code: string | undefined; constraint: string | undefined } {
  const e = (err ?? {}) as { code?: unknown; constraint?: unknown; cause?: { code?: unknown; constraint?: unknown } | null };
  const code = e.code ?? e.cause?.code;
  const constraint = e.constraint ?? e.cause?.constraint;
  return { code: typeof code === 'string' ? code : undefined, constraint: typeof constraint === 'string' ? constraint : undefined };
}

/**
 * A 23505 on THAT index (drizzle wraps the driver error; the SQLSTATE and constraint may be on `.cause`). ⛔ Any other 23505.
 * Pure — and exported so a test can pin it (code review, second pass, K8: the constant was a hand-typed string nothing checked).
 */
export function isOneLiveFeeBankDateViolation(err: unknown): boolean {
  const f = pgFacts(err);
  return f.code === '23505' && f.constraint === CLAIM_FEE_BANK_DATE_ONE_LIVE_INDEX;
}

/**
 * ⭐ TR5 — a DB error from this writer's statements, stripped of its PARAMETERS (drizzle's message is `Failed query: …
 * params: …`, which would carry the bank date and the note ciphertext into the 500 log). Ids and the SQLSTATE only.
 */
export class FeeBankDateWriteError extends Error {
  public readonly name = 'FeeBankDateWriteError';
  public constructor(
    public readonly claimCaseId: string,
    public readonly step: 'supersede' | 'insert',
    public readonly code: string | undefined,
    public readonly constraint: string | undefined,
  ) {
    super(`[fee-bank-date] claim ${claimCaseId}: the ${step} failed (sqlstate ${code ?? 'unknown'}${constraint ? `, ${constraint}` : ''})`);
  }
}

/** Step (3) — which fee the record is about: what holds the claim now, or, for a correction, what the live record is about. `null` ⇒ `not_held`. */
type BankDateSubject = { readonly kind: 'joining' } | { readonly kind: 'renewal'; readonly graceExpiredEventId: string };
function subjectOf(
  check: { readonly feeBlocks: boolean; readonly lapseHolds: boolean; readonly graceExpiredEventId: string | null },
  liveRecord: Pick<LiveFeeBankDate, 'paymentKind' | 'graceExpiredEventId'> | null,
): BankDateSubject | null {
  if (check.feeBlocks) return { kind: 'joining' };
  if (check.lapseHolds && check.graceExpiredEventId !== null) return { kind: 'renewal', graceExpiredEventId: check.graceExpiredEventId };
  if (liveRecord === null) return null;
  // 0270's CHECK: a renewal's record names its lapse.
  return liveRecord.paymentKind === 'renewal' ? { kind: 'renewal', graceExpiredEventId: liveRecord.graceExpiredEventId! } : { kind: 'joining' };
}

/**
 * ⭐ Story 6.39d (DL9) — did this actor write the member event that carries the payment? The reference is compared in TypeScript, ⛔ in the query (TR5).
 */
async function enteredPayment(db: Db, pariwarId: PariwarId, memberId: MemberId, reference: string, actorId: string): Promise<boolean> {
  const events = await db
    .select({ actorId: eventsLog.actorId, payload: eventsLog.payload })
    .from(eventsLog)
    .where(and(eq(eventsLog.pariwarId, pariwarId), eq(eventsLog.streamId, memberId), eq(eventsLog.eventType, 'member.vyawastha_shulk_paid')));
  return events.some(
    (e) => e.actorId !== null && isSameActorId(e.actorId, actorId) && isSameReferenceText((e.payload as { utr?: unknown } | null)?.utr, reference),
  );
}
const isSameReferenceText = (a: unknown, b: string): boolean => typeof a === 'string' && isSameStatementReference(a, b);

/**
 * Record the finance officer's bank date for the fee that holds a claim: the joining fee, or (⭐ Story 6.39d) a yearly fee entered after the lapse. See the
 * header for the order of every guard.
 *
 * @throws FeeBankDateRefusedError (→ 409; `not_found` → 404; `invalid_reason` → 400), FeeBankDateWriteError (→ 500)
 */
export async function recordFeeBankDate(client: pg.PoolClient, input: RecordFeeBankDateInput): Promise<RecordFeeBankDateResult> {
  const refuse = (reason: FeeBankDateRefusalReason, detail: string) =>
    new FeeBankDateRefusedError(input.claimCaseId, reason, detail);

  // (0) The shape.
  if (input.actorDisplay.trim() === '') {
    throw refuse('missing_display', 'a bank date is attributed to a named finance officer or not recorded');
  }
  if (!(FEE_BANK_DATE_REASON_CODES as readonly string[]).includes(input.reasonCode)) {
    throw refuse('invalid_reason', 'an unknown reason');
  }
  if (!isRealCalendarDate(input.bankCreditDate)) throw refuse('invalid_reason', 'the bank date is not a real calendar date');
  // ⚠ The note arrives ENCRYPTED, so this catches a caller that passed no envelope at all (an empty string) — a blank (or
  // invisible-only) PLAINTEXT note is the contract's refusal (`.trim().min(1)` plus `hasVisibleNoteCharacter`, 400) before the
  // handler encrypts it (code review 2026-11-27; second pass, K6 / L4).
  if (input.noteCiphertext.trim() === '') throw refuse('invalid_reason', 'a bank date needs a note (an empty envelope)');

  const db = bindScopedDb(client);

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
    throw refuse('window_closed', `a bank date cannot be recorded while the claim is '${state}'`);
  }

  // (3) Held on a fee — the live check blocks on the joining fee or on the lapse, or a live record exists (a correction).
  const liveCheck = await readCheckHoldingAClaim(db, input.pariwarId, input.claimCaseId);
  if (!liveCheck) throw refuse('not_held', 'nobody has recorded a membership check on this claim yet');
  const liveRecord = await getLiveFeeBankDate(db, input.pariwarId, input.claimCaseId);
  const subject = subjectOf(liveCheck, liveRecord);
  if (subject === null) throw refuse('not_held', 'the membership check does not hold this claim on a fee');

  // The joining payment, and the one the live check names.
  // ⭐ Story 3.17 (DL10) — a check that judges by the day of SUBMIT (`fee_date_source = 'submitted'` — the member joined by Submit;
  // a payer who confirmed while the fee was optional is one too, and may hold a receipt the check ignores) names ⛔
  // receipt: refused with the EXISTING `no_fee_receipt` (its approved line is about the joining fee — true: there is none
  // to look up), BEFORE the `feeReceiptId` cast below. ⛔ A new reason (DL10's alternative, not taken). ⭐ Story 6.39d: the JOINING fee only — their yearly
  // fee has its own candidates.
  const joiningPayment = async () => {
    if (liveCheck.feeReceiptId === null) {
      throw refuse('no_fee_receipt', 'the check judges by the day of Submit, not by a receipt — there is no joining receipt to name a bank date against');
    }
    const joining = await readJoiningFeeReceipt(db, input.pariwarId, claimRow.deceasedMemberId);
    if (joining === null) throw refuse('no_fee_receipt', "the member's joining payment cannot be identified");
    if ((joining.receiptId as string).toLowerCase() !== (liveCheck.feeReceiptId as string).toLowerCase()) {
      throw refuse('stale', 'the joining payment is not the one the membership check names — reload');
    }
    return joining;
  };

  // (4) The payments the reference may match — re-read under the lock.
  const candidates =
    subject.kind === 'renewal'
      ? await readPaymentsEnteredAfterLapse(db, input.pariwarId, claimRow.deceasedMemberId, subject.graceExpiredEventId)
      : [await joiningPayment()];

  // (5) The reference (N3) — in TypeScript, ⛔ in a query (TR5).
  const receipt = candidates.find((receipt) => isSameStatementReference(input.statementReference, receipt.utr));
  if (receipt === undefined) {
    throw refuse('reference_mismatch', "the statement's reference is not one recorded for the fee that holds this claim");
  }

  // (5b) The same person — whoever wrote the number down for the family does not say when the bank received it.
  if (subject.kind === 'renewal' && (await enteredPayment(db, input.pariwarId, claimRow.deceasedMemberId, receipt.utr, input.actorId))) {
    throw refuse('same_person', 'the actor entered this payment reference — another person records its bank date');
  }

  // (6) The bounds (G10).
  if (input.bankCreditDate > istDateOf(input.now)) throw refuse('in_future', 'the bank date is after today');
  const [member] = await db
    .select({ createdAt: members.createdAt })
    .from(members)
    .where(and(eq(members.pariwarId, input.pariwarId), eq(members.memberId, claimRow.deceasedMemberId)));
  if (!member) throw refuse('no_fee_receipt', "the member's record cannot be read");
  if (input.bankCreditDate < istDateOf(member.createdAt)) {
    throw refuse('before_joining', 'the bank date is before the member joined');
  }

  // (7) The tokens — ids are lower-cased (the contract's uuid is unbranded; stored ids are lower-case).
  const lower = (v: string | null) => (v === null ? null : v.toLowerCase());
  if ((liveCheck.checkId as string).toLowerCase() !== lower(input.expectedLiveCheckId)) {
    throw refuse('stale', 'the membership check changed since the list was opened — reload');
  }
  if (lower(liveRecord?.recordId ?? null) !== lower(input.expectedLiveRecordId)) {
    throw refuse('stale', 'the bank date on this claim changed since the list was opened — reload');
  }

  // (8) Supersede the live record, insert the new one, emit the identity annotation.
  const superseded = await db
    .update(claimFeeBankDates)
    .set({ supersededAt: sql`now()`, supersededReason: 're_recorded' })
    .where(
      and(
        eq(claimFeeBankDates.pariwarId, input.pariwarId),
        eq(claimFeeBankDates.claimCaseId, input.claimCaseId),
        isNull(claimFeeBankDates.supersededAt),
      ),
    )
    .returning({ id: claimFeeBankDates.recordId })
    .catch((err: unknown) => {
      const f = pgFacts(err);
      throw new FeeBankDateWriteError(input.claimCaseId, 'supersede', f.code, f.constraint);
    });
  const supersededRecordId = superseded[0]?.id ?? null;

  // ⛔ A raw 23505 to the caller: the one-live index is the backstop, its violation the same `stale` as (7). Not reachable
  // today (every inserter takes a KEY SHARE on the claim row through the FK, so it serialises with (1)). What IS proved:
  // the predicate (`tests/claim/fee-bank-date-one-live-violation.test.ts`), and that the constant names the index the schema
  // and the migration define; ⛔ the mapping end to end (it cannot be constructed live). Every other DB error is re-thrown
  // parameter-free (TR5).
  const [row] = await db
    .insert(claimFeeBankDates)
    .values({
      pariwarId: input.pariwarId,
      claimCaseId: input.claimCaseId,
      deceasedMemberId: claimRow.deceasedMemberId,
      feeReceiptId: receipt.receiptId,
      paymentKind: subject.kind,
      graceExpiredEventId: subject.kind === 'renewal' ? subject.graceExpiredEventId : null,
      bankCreditDate: input.bankCreditDate,
      reasonCode: input.reasonCode,
      noteCiphertext: input.noteCiphertext,
      decidedByActorId: input.actorId,
      decidedByDisplay: input.actorDisplay,
    })
    .returning({ recordId: claimFeeBankDates.recordId })
    .catch((err: unknown) => {
      const f = pgFacts(err);
      if (isOneLiveFeeBankDateViolation(err)) {
        throw refuse('stale', 'another bank date became live while this one was being recorded — reload');
      }
      throw new FeeBankDateWriteError(input.claimCaseId, 'insert', f.code, f.constraint);
    });
  const recordId = row!.recordId;

  const projected = await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.fee_bank_date_recorded',
    payload: {
      from_state: state,
      to_state: state,
      trigger: 'fee_bank_date',
      actor: input.actor,
      record_id: recordId,
      fee_receipt_id: receipt.receiptId,
      reason_code: input.reasonCode,
      superseded_record_id: supersededRecordId,
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  return {
    recordId,
    feeReceiptId: receipt.receiptId,
    paymentKind: subject.kind,
    graceExpiredEventId: subject.kind === 'renewal' ? subject.graceExpiredEventId : null,
    reasonCode: input.reasonCode,
    supersededRecordId,
    eventVersion: projected.eventVersion,
  };
}
