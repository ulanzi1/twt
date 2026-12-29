// Staff enter the payment reference the family gives for a YEARLY fee, while a lapse holds the claim — Story 6.39d (Task 5; `2026-12-29-718` DL7 A, DL9;
// AC5). Transport-free.
//
// Once a claim is filed the app shows no way to enter a fee (`2026-12-23-620`), so a family that files first, or by phone, could not use the Panel's answer
// (`2026-12-26-656` item 12). This stores what the app would have stored: one payment row, dated NOW, and the ordinary `member.vyawastha_shulk_paid` event —
// both or neither. It ⛔ proves anything and ⛔ changes a claim, a check, an appeal or a gate answer: the finance officer, who may not be the same person, must
// still find the reference on the Trust's bank statement (`fee-bank-date-persist.ts`).
//
// ── The order ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────
//   (1) the LOCKS — the member's intake key FIRST (`lockAndReadDeathReport`, as both payment writers and the nightly run take it), then the claim row;
//   (2) WHO, by the claim's state (DL9): in the review window the route's key is enough; while the family's appeal waits for a trustee, the actor must also
//       hold the office, have had no part in the refusal, and the appeal flow must be live; any other state ⇒ `not_held`;
//   (3) the REPLAY — the same request id and reference answers with the first result; with another one it is `id_conflict`, ⛔ "saved";
//   (4) HELD — the live check is the one the page showed, and its LAPSE holds the claim;
//   (5) this member's OWN payments, compared as the finance officer's are (`isSameStatementReference`: an old row may hold small letters, and the table's own
//       rule compares exactly) — entered after the lapse ⇒ saved already; before it ⇒ `already_counted`;
//   (6) the payment and the event, in ONE savepoint released only after the append.
//
// ⛔ PII and TR5: the reference is a parameter of the INSERT only, and every database error is re-thrown without its parameters.

import { and, desc, eq } from 'drizzle-orm';
import type pg from 'pg';

import { type CalendarDateString, istDateOf } from '../cycle-calendar/holiday-resolver.js';
import { bindScopedDb } from '../db.js';
import type { ClaimId, PariwarId, VyawasthaShulkReceiptId } from '../ids/index.js';
import { MemberStreamConcurrencyError } from '../member/errors.js';
import { projectMemberState } from '../member/project.js';
import { getCurrentMemberState } from '../member/read.js';
import type { MemberLifecycleState } from '../member/state.js';
import { clampLimit } from '../pagination.js';
import { insertVyawasthaShulkReceipt, isReceiptPariwarUtrDuplicate, isReceiptTrDuplicate } from '../payment/receipt-write.js';
import { claims } from '../schema/claims.js';
import { vyawasthaShulkReceipts } from '../schema/vyawastha_shulk_receipts.js';
import { lockAndReadDeathReport } from './death-report-lock.js';
import { RenewalReferenceRefusedError, type RenewalReferenceRefusalReason, RenewalReferenceWriteError } from './errors.js';
import { isSameStatementReference, pgFacts } from './fee-bank-date-persist.js';
import { readCheckHoldingAClaim, readPaymentsEnteredAfterLapse } from './fee-bank-date-read.js';
import { lapseCaseViewerStanding } from './lapse-exception-persist.js';
import { readLapseCase } from './lapse-exception-read.js';
import { CLAIM_REVIEW_WINDOW_STATES } from './review-window.js';

/** The states the ordinary renewal accepts (`renewConfirm`): from any other the event would mean something else. */
const RENEWABLE_STATES: readonly MemberLifecycleState[] = ['active', 'active-in-grace', 'lapsed-unpaid'];
/** Tries against a race on the member's stream (a writer that does ⛔ take the intake key). */
const APPEND_TRIES = 3;
/** The payment row's method: staff wrote it down, ⛔ a payment through the app. */
export const ENTERED_BY_STAFF_PAYMENT_METHOD = 'entered_by_staff';

export interface EnterRenewalReferenceInput {
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  /** Minted by the form; the payment row's idempotency key is made from it. */
  readonly requestId: string;
  /** The SAVED form (`PaymentNumber`). ⚠ ⛔ logged, ⛔ in an error. */
  readonly paymentReference: string;
  readonly expectedLiveCheckId: string;
  /** Whole INR, from the server's configuration. */
  readonly amountInr: number;
  /** Is the Pariwar's appeal flow live? Read by the caller in this transaction. */
  readonly appealFlowLive: boolean;
  readonly actorId: string;
  readonly now: Date;
  /** Tests only: awaited inside the savepoint, between the payment row and its event. */
  readonly beforeAppend?: (attempt: number) => Promise<void>;
}

export interface EnterRenewalReferenceResult {
  readonly receiptId: VyawasthaShulkReceiptId;
  readonly enteredOn: CalendarDateString;
  /** `false` — a replay, or the reference was on record after the lapse already. */
  readonly newEntry: boolean;
  readonly next: 'bank_check' | 'send_back';
}

const lower = (v: string): string => v.toLowerCase();

/**
 * Store the reference. See the header for the order.
 *
 * @throws RenewalReferenceRefusedError (→ `renewal_reference.<reason>`), RenewalReferenceWriteError (→ 500, parameter-free)
 */
export async function enterRenewalReference(client: pg.PoolClient, input: EnterRenewalReferenceInput): Promise<EnterRenewalReferenceResult> {
  const refuse = (reason: RenewalReferenceRefusalReason, detail: string, enteredOn: string | null = null) =>
    new RenewalReferenceRefusedError(input.claimCaseId, reason, detail, enteredOn);
  const db = bindScopedDb(client);
  const theClaim = and(eq(claims.pariwarId, input.pariwarId), eq(claims.claimCaseId, input.claimCaseId));

  // (1) The locks. A claim's member never changes, so it can be read before the key that names it.
  const [seen] = await db.select({ deceasedMemberId: claims.deceasedMemberId }).from(claims).where(theClaim);
  if (!seen) throw refuse('not_found', 'no such claim in this Pariwar');
  const memberId = seen.deceasedMemberId;
  await lockAndReadDeathReport(client, input.pariwarId, memberId);
  const [claimRow] = await db.select().from(claims).where(theClaim).for('update');
  if (!claimRow) throw refuse('not_found', 'no such claim in this Pariwar');

  // (2) Who may, by the claim's state.
  let next: EnterRenewalReferenceResult['next'];
  if ((CLAIM_REVIEW_WINDOW_STATES as readonly string[]).includes(claimRow.currentState)) {
    next = 'bank_check';
  } else {
    const lapseCase = await readLapseCase(db, input.pariwarId, claimRow);
    if (lapseCase.way !== 'appeal') throw refuse('not_held', `nobody enters a payment reference while the claim is '${claimRow.currentState}'`);
    const standing = await lapseCaseViewerStanding(db, input.pariwarId, lapseCase, input.actorId);
    if (standing !== 'may_decide') throw refuse(standing, 'while the appeal waits, only a trustee with no part in the refusal enters one');
    if (!input.appealFlowLive) throw refuse('appeal_not_live', "the Pariwar's appeal flow is not live yet");
    next = 'send_back';
  }

  // (3) The replay. ⛔ Filtered by member: another claim's request must be seen as a conflict.
  const tr = `claim-renewal-${lower(input.requestId)}`;
  const [earlier] = await db
    .select()
    .from(vyawasthaShulkReceipts)
    .where(and(eq(vyawasthaShulkReceipts.pariwarId, input.pariwarId), eq(vyawasthaShulkReceipts.tr, tr)));
  if (earlier) {
    if (lower(earlier.memberId) !== lower(memberId) || !isSameStatementReference(input.paymentReference, earlier.utr)) {
      throw refuse('id_conflict', 'this request id was used for another claim or another reference');
    }
    return { receiptId: earlier.receiptId as VyawasthaShulkReceiptId, enteredOn: istDateOf(earlier.paidAt), newEntry: false, next };
  }

  // (4) Held on a lapse, by the check the page showed.
  const check = await readCheckHoldingAClaim(db, input.pariwarId, input.claimCaseId);
  if (check === null || check.feeBlocks || !check.lapseHolds || check.graceExpiredEventId === null) {
    throw refuse('not_held', 'the live membership check does not hold this claim on a lapse');
  }
  if (lower(check.checkId) !== lower(input.expectedLiveCheckId)) throw refuse('check_changed', 'the live membership check is not the one the page showed');

  // (5) Is it on this member's record already? Compared in TypeScript.
  const own = (
    await db
      .select({ receiptId: vyawasthaShulkReceipts.receiptId, utr: vyawasthaShulkReceipts.utr, paidAt: vyawasthaShulkReceipts.paidAt })
      .from(vyawasthaShulkReceipts)
      .where(and(eq(vyawasthaShulkReceipts.pariwarId, input.pariwarId), eq(vyawasthaShulkReceipts.memberId, memberId)))
      .orderBy(desc(vyawasthaShulkReceipts.paidAt))
      .limit(clampLimit(undefined, { default: 500, cap: 500 }))
  ).filter((r) => isSameStatementReference(input.paymentReference, r.utr));
  if (own.length > 0) {
    const findable = new Set((await readPaymentsEnteredAfterLapse(db, input.pariwarId, memberId, check.graceExpiredEventId)).map((r) => lower(r.receiptId)));
    const after = own.find((r) => findable.has(lower(r.receiptId)));
    if (after) return { receiptId: after.receiptId as VyawasthaShulkReceiptId, enteredOn: istDateOf(after.paidAt), newEntry: false, next };
    throw refuse('already_counted', 'the reference was entered for this member before the lapse', istDateOf(own[0]!.paidAt));
  }

  // (6) The payment and its event, as the app writes them. ⛔ `paid_at`: the database stamps the moment of entry.
  const validThrough = new Date(input.now);
  validThrough.setFullYear(input.now.getFullYear() + 1);
  for (let attempt = 1; ; attempt += 1) {
    const state = await getCurrentMemberState(db, memberId);
    if (!RENEWABLE_STATES.includes(state)) throw refuse('not_held', "the member's record takes no yearly fee now");
    await client.query('SAVEPOINT renewal_reference_entry');
    try {
      const receipt = await insertVyawasthaShulkReceipt(db, {
        memberId,
        pariwarId: input.pariwarId,
        tr,
        utr: input.paymentReference,
        amountInr: input.amountInr,
        paymentMethod: ENTERED_BY_STAFF_PAYMENT_METHOD,
        validThrough,
      });
      if (input.beforeAppend) await input.beforeAppend(attempt);
      await projectMemberState(client, {
        memberId,
        pariwarId: input.pariwarId,
        eventType: 'member.vyawastha_shulk_paid',
        payload: {
          from_state: state,
          to_state: 'active',
          trigger: 'vyawastha_shulk_paid',
          actor: 'trustee',
          utr: receipt.utr,
          amount_inr: receipt.amountInr,
          kind: 'renewal',
        },
        actorId: input.actorId,
      });
      await client.query('RELEASE SAVEPOINT renewal_reference_entry');
      return { receiptId: receipt.receiptId as VyawasthaShulkReceiptId, enteredOn: istDateOf(receipt.paidAt), newEntry: true, next };
    } catch (err) {
      await client.query('ROLLBACK TO SAVEPOINT renewal_reference_entry');
      await client.query('RELEASE SAVEPOINT renewal_reference_entry');
      if (isReceiptPariwarUtrDuplicate(err)) throw refuse('used_by_another_member', 'the reference is on record for another member');
      // The replay read found no row it may see: the id belongs to another member's request made at the same moment, or to another Pariwar.
      if (isReceiptTrDuplicate(err)) throw refuse('id_conflict', 'this request id was used elsewhere');
      if (err instanceof MemberStreamConcurrencyError) {
        if (attempt < APPEND_TRIES) continue;
        throw refuse('concurrent', "the member's record kept changing");
      }
      const f = pgFacts(err);
      throw new RenewalReferenceWriteError(input.claimCaseId, f.code, f.constraint);
    }
  }
}
