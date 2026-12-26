// Story 3.17 (R9; code review 2026-11-28) — the membership-check WRITER's re-assert of HOW the deceased joined, through the
// REAL `recordMembershipCheck`, on real rows (Task 5.2; checklist families 2 and 12 (a)).
//
// The handler computes the comparison against ONE joining act and passes the two tokens it used — the joining RECEIPT id
// (a member who joined by the paid event) and the joining EVENT id (a member who joined by `member.joining_submitted`). The
// writer re-reads the act under the claim lock and refuses `stale` when either token is not what it now reads
// ("the joining receipt changed…" / "how the member joined changed…"). The receipt twin was already proved for a paid
// member (`membership-check-approval.spec.ts`); nothing called the writer with a mismatching, missing or CROSS-KIND token:
//   · a PAID member + a `joiningSubmittedEventId` token (the right receipt beside it) ⇒ `stale` — the EVENT line;
//   · a PAID member + a wrong receipt id ⇒ `stale` — the receipt line; a PAID member + a null receipt and an event id ⇒ `stale`;
//   · a SUBMITTED member + a receipt token (the right event id beside it) ⇒ `stale` — the receipt line;
//   · a SUBMITTED member + another event id, or NO event id (the permanent loop R26 closes in the TYPE) ⇒ `stale` — the EVENT line;
//   · the POSITIVE control for each: the right tokens record, and the row stores what the writer re-read;
//   · ⭐ R25 / R47 — a member whose joining act the reader cannot identify (NO joining record; BOTH kinds recorded — a raw seed; or a
//     PAID event whose receipt cannot be matched — an `orphan`: no receipt row, or no UTR on the event) ⇒ `no_fee_receipt` (the code
//     is unchanged), and the refusal's words are true for each: "the member's joining act cannot be identified (no joining record,
//     both kinds recorded, or a paid joining event whose receipt cannot be matched)".
// Each refusal is asserted by WHICH line spoke (the detail text), and that it wrote NOTHING — counted BEFORE any rollback (a
// refusal is a typed JS throw, so the transaction is alive; counted after a rollback the proof could never fail).
//
// ⚠ The mismatched pairs are CAST: `RecordMembershipCheckInput` forbids them at the TYPE level (R26) on purpose — this spec
// proves the RUNTIME guard still refuses what a cast, a raw caller or a future refactor could pass.
// Live DB only; each test in its own rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { MembershipCheckRefusedError, recordMembershipCheck, type RecordMembershipCheckInput } from '../../../src/claim/index.js';
import { claimId as toClaimId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { NOT_LAPSED, driveClaimTo, enterAppScope, joiningWaitFor, seedAcceptedDeathCertificate, seedEvent, seedLockInEntered, seedMember } from '../_helpers.js';

const DA = 'd6d6d6d6-0000-4000-8000-0000003917a1';

type Client = ReturnType<typeof getTx>['client'];

interface World {
  readonly client: Client;
  readonly pid: string;
  readonly cid: string;
  /** Story 6.39b — the deceased (the writer re-reads their joining wait). */
  readonly mid: string;
  /** The joining receipt of a member who PAID (`null` for a Submit-joiner). */
  readonly receiptId: string | null;
  /** The `member.joining_submitted` event of a Submit-joiner (`null` for a payer). */
  readonly eventId: string | null;
  readonly reviewId: string;
}

/**
 * An in-window claim (`verifier_review`, an ACCEPTED certificate) for a deceased who joined by the PAID event (a real receipt
 * + the `pending-fee → lock-in` event naming its UTR) or by `member.joining_submitted` (no receipt). Three raw-seed variants
 * for R25 / R47: `none` (no joining event at all), `both` (one event of EACH kind — the act is serialised, so only a raw write
 * can make it) and `orphan` (the paid event, but no receipt row behind it). The member and the joining act are seeded FIRST, as the superuser; the claim is driven through the projector
 * inside the Pariwar's scope.
 */
async function world(joined: 'paid' | 'submitted' | 'none' | 'both' | 'orphan'): Promise<World> {
  const { client, tx } = getTx();
  const pid = randomUUID();
  const cid = randomUUID();
  const mid = await seedMember(tx, pid, { state: 'lock-in' });
  let receiptId: string | null = null;
  let eventId: string | null = null;
  if (joined === 'paid' || joined === 'both' || joined === 'orphan') {
    const utr = `${Math.floor(1e11 + Math.random() * 9e11)}`;
    // `orphan` = the paid joining EVENT with NO receipt row behind it (a scrubbed / erased receipt, or a data fault).
    const [row] = joined === 'orphan' ? [undefined] : await tx
      .insert(schema.vyawasthaShulkReceipts)
      .values({
        memberId: toMemberId(mid),
        pariwarId: toPariwarId(pid),
        tr: `TR-${randomUUID()}`,
        utr,
        amountInr: 110,
        paymentMethod: 'upi',
        paidAt: new Date('2026-01-09T06:00:00.000Z'),
        validThrough: new Date('2099-01-01T00:00:00.000Z'),
      })
      .returning({ receiptId: schema.vyawasthaShulkReceipts.receiptId });
    receiptId = row ? (row.receiptId as string) : null;
    await seedEvent(tx, pid, {
      streamId: mid,
      eventType: 'member.vyawastha_shulk_paid',
      eventVersion: 3,
      payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'vyawastha_shulk_paid', actor: 'member', utr, amount_inr: 110 },
    });
  }
  if (joined === 'submitted' || joined === 'both') {
    const [row] = await tx
      .insert(schema.eventsLog)
      .values({
        streamId: mid,
        eventType: 'member.joining_submitted',
        eventVersion: joined === 'both' ? 4 : 3,
        payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' },
        actorId: mid,
        pariwarId: pid,
        occurredAt: new Date('2026-01-09T06:00:00.000Z'),
      })
      .returning({ eventId: schema.eventsLog.eventId });
    eventId = row!.eventId;
  }
  // ⭐ Story 6.39b (TR1) — the member's joining wait, after the joining event(s) (version head + 1).
  if (joined !== 'none') await seedLockInEntered(tx, pid, mid, { lengthDays: 15 });
  await enterAppScope(client, pid);
  await driveClaimTo(client, pid, cid, mid, 'verifier_review');
  const reviewId = await seedAcceptedDeathCertificate(client, { pariwarId: pid, claimCaseId: cid });
  return { client, pid, cid, mid, receiptId, eventId, reviewId };
}

type Tokens = { readonly feeReceiptId: string | null; readonly joiningSubmittedEventId?: string | null };

/** The writer, called with the given joining tokens. ⚠ Cast — see the header: the TYPE refuses the mismatched pairs. */
const record = async (w: World, tokens: Tokens) =>
  recordMembershipCheck(w.client, {
    joiningWait: await joiningWaitFor(getTx().tx, w.pid, w.mid, 'before_death'), // Story 6.39b
    lapse: NOT_LAPSED, // Story 6.39c
    claimCaseId: toClaimId(w.cid),
    pariwarId: toPariwarId(w.pid),
    computedAgainstReviewId: w.reviewId,
    expectedLiveCheckId: null,
    computedAgainstFeeBankDateId: null,
    feeOutcome: 'before_death',
    identityOutcome: 'confirmed', // the deceased has no KYC row ⇒ the identity is judged
    identityReason: null,
    noteCiphertext: null,
    actorId: DA,
    actorDisplay: 'Anita (District Admin)',
    actor: 'operator',
    ...tokens,
  } as unknown as RecordMembershipCheckInput);

/** `stale`, and THIS line spoke: the receipt twin or the "how the member joined" line (each has its own detail). */
const staleBy = (line: 'receipt' | 'event') => (e: unknown) =>
  e instanceof MembershipCheckRefusedError &&
  e.reason === 'stale' &&
  e.message.includes(line === 'receipt' ? 'the joining receipt changed' : 'how the member joined changed');

const counts = async (w: World) =>
  (
    await w.client.query<{ checks: number; events: number }>(
      `SELECT (SELECT count(*) FROM claim_membership_checks WHERE claim_case_id = $1)::int AS checks,
              (SELECT count(*) FROM events_log WHERE stream_id = $1)::int AS events`,
      [w.cid],
    )
  ).rows[0]!;

/** The writer refuses `stale` by `line`, and wrote NOTHING — counted inside the live transaction, BEFORE any rollback. */
async function refuses(w: World, tokens: Tokens, line: 'receipt' | 'event'): Promise<void> {
  const before = await counts(w);
  await expect(record(w, tokens)).rejects.toSatisfy(staleBy(line));
  expect(await counts(w)).toEqual(before);
}

const liveRow = async (w: World) =>
  (
    await w.client.query<{ fee_receipt_id: string | null; joining_submitted_event_id: string | null; fee_date_source: string }>(
      `SELECT fee_receipt_id, joining_submitted_event_id, fee_date_source FROM claim_membership_checks WHERE claim_case_id = $1 AND superseded_at IS NULL`,
      [w.cid],
    )
  ).rows;

/** `no_fee_receipt`, with the R25 words — true for BOTH ways the reader returns `null` (none; one of each kind). */
const noJoiningAct = (e: unknown) =>
  e instanceof MembershipCheckRefusedError &&
  e.reason === 'no_fee_receipt' &&
  e.message.includes("the member's joining act cannot be identified (no joining record, both kinds recorded, or a paid joining event whose receipt cannot be matched)");

describe.skipIf(!hasDatabase)('Story 3.17 (R9) — recordMembershipCheck re-asserts HOW the member joined, under the lock', { timeout: 30000 }, () => {
  setupLiveDb();

  it('a PAID member: a joining-event token beside the right receipt, a wrong receipt, or a null receipt ⇒ stale (each by its own line); the right receipt records', async () => {
    const w = await world('paid');
    const receiptId = w.receiptId!;
    // The RIGHT receipt, but ALSO an event id — the receipt line passes, so only the "how the member joined" line can refuse.
    await refuses(w, { feeReceiptId: receiptId, joiningSubmittedEventId: randomUUID() }, 'event');
    // A receipt that is not the joining one.
    await refuses(w, { feeReceiptId: randomUUID() }, 'receipt');
    // The Submit-joiner's tokens against a payer: no receipt, an event id.
    await refuses(w, { feeReceiptId: null, joiningSubmittedEventId: randomUUID() }, 'receipt');
    expect(await liveRow(w)).toEqual([]);

    // ⭐ The positive control, in the SAME world: the right token records (the receipt id in any case), and the row stores
    // what the writer re-read — the receipt, ⛔ a joining event.
    const result = await record(w, { feeReceiptId: receiptId.toUpperCase() });
    expect(result).toMatchObject({ feeDateSource: 'recorded', feeReceiptId: receiptId, joiningSubmittedEventId: null });
    expect(await liveRow(w)).toEqual([{ fee_receipt_id: receiptId, joining_submitted_event_id: null, fee_date_source: 'recorded' }]);
  });

  it('a SUBMITTED member: a receipt token beside the right event, another event id, or NO event id ⇒ stale (each by its own line); the right event records', async () => {
    const w = await world('submitted');
    const eventId = w.eventId!;
    // A receipt token, with the RIGHT event id beside it — the receipt line is the one that speaks.
    await refuses(w, { feeReceiptId: randomUUID(), joiningSubmittedEventId: eventId }, 'receipt');
    // A null receipt (the right shape for a Submit-joiner) with ANOTHER event id — only the event line can refuse.
    await refuses(w, { feeReceiptId: null, joiningSubmittedEventId: randomUUID() }, 'event');
    // A null receipt and NO event id — what a caller that forgot the pairing would pass (a permanent `stale`, now a type error).
    await refuses(w, { feeReceiptId: null, joiningSubmittedEventId: null }, 'event');
    await refuses(w, { feeReceiptId: null }, 'event');
    expect(await liveRow(w)).toEqual([]);

    // ⭐ The positive control, in the SAME world: the right event id records — `submitted`, ⛔ receipt, the event named.
    const result = await record(w, { feeReceiptId: null, joiningSubmittedEventId: eventId.toUpperCase() });
    expect(result).toMatchObject({ feeDateSource: 'submitted', feeReceiptId: null, joiningSubmittedEventId: eventId });
    expect(await liveRow(w)).toEqual([{ fee_receipt_id: null, joining_submitted_event_id: eventId, fee_date_source: 'submitted' }]);
  });

  // ONE TEST PER VARIANT: `world()` seeds as the superuser and then sheds to `twt_app` for the rest of the transaction
  // (`enterAppScope`), so a second `world()` in the same test would seed its member under row-level security (42501).
  // `none` = NO joining record; `both` = one event of EACH kind (a raw seed — the act is serialised, only a raw write makes it);
  // `orphan` = a paid joining event whose receipt row is missing (the third cause of a null act).
  it.each(['none', 'both', 'orphan'] as const)(
    '⭐ R25 — joining act `%s` ⇒ `no_fee_receipt` with words that are true for it; nothing written',
    async (joined) => {
      const w = await world(joined);
      const before = await counts(w);
      // Whatever tokens the handler held: the act is unidentifiable, so the writer refuses before it compares a token.
      await expect(record(w, { feeReceiptId: w.receiptId, joiningSubmittedEventId: null }), joined).rejects.toSatisfy(noJoiningAct);
      await expect(record(w, { feeReceiptId: null, joiningSubmittedEventId: w.eventId }), joined).rejects.toSatisfy(noJoiningAct);
      expect(await counts(w), joined).toEqual(before);
    },
  );
});
