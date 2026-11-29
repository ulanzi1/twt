// Story 3.17 (DL8; AC 5, AC 7) — `readJoiningAct`: HOW the deceased joined, read from the RECORDED stream.
//
//   · a `member.joining_submitted` joining event ⇒ `submitted` (its id + `occurred_at`) — a payment made AFTER it (a
//     receipt, ⛔ event — the confirm from lock-in-or-past) changes nothing (F4 A, I6);
//   · a joining `member.vyawastha_shulk_paid` ⇒ `paid` with 6.39's joining receipt, exactly as `readJoiningFeeReceipt`;
//   · two joining `vyawastha_shulk_paid` (a raw seed) ⇒ the LOWER version, as today (I1);
//   · ⚠ one of EACH type (a raw seed — the joining act is serialised, I3) ⇒ `null`, fail closed, in BOTH orders;
//   · no joining event ⇒ `null`;
//   · ⭐ code review 2026-11-28 (R24) — the fail-closed rule does not depend on the stream's LENGTH: two `joining_submitted`
//     events resolve to the lower version, and a stream with TWENTY events of one type before the first of the other (the old
//     `.limit(16)` hid the mix) is still `null`, in both orders — beside a long single-type stream that still resolves.
// Live DB only; each test in its own rolled-back transaction, read as `twt_app` in the Pariwar's scope.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { readJoiningAct } from '../../../src/claim/membership-check-read.js';
import type { Db } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, enterAppScope, seedEvent, seedMember } from '../_helpers.js';

const uniq = (prefix: string) => `${prefix}-${randomUUID()}`;

async function seedReceipt(tx: Db, memberId: string, opts: { utr: string; paidAt: string }): Promise<string> {
  const [row] = await tx
    .insert(schema.vyawasthaShulkReceipts)
    .values({
      memberId: toMemberId(memberId),
      pariwarId: toPariwarId(PARIWAR_A),
      tr: uniq('TR'),
      utr: opts.utr,
      amountInr: 110,
      paymentMethod: 'upi',
      paidAt: new Date(opts.paidAt),
      validThrough: new Date('2099-01-01T00:00:00Z'),
    })
    .returning({ receiptId: schema.vyawasthaShulkReceipts.receiptId });
  return row!.receiptId as string;
}

async function seedPaid(tx: Db, memberId: string, utr: string, eventVersion: number): Promise<void> {
  await seedEvent(tx, PARIWAR_A, {
    streamId: memberId,
    eventType: 'member.vyawastha_shulk_paid',
    eventVersion,
    payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'vyawastha_shulk_paid', actor: 'member', utr, amount_inr: 110 },
  });
}

async function seedSubmitted(tx: Db, memberId: string, eventVersion: number, occurredAt: string): Promise<string> {
  const [row] = await tx
    .insert(schema.eventsLog)
    .values({
      streamId: memberId,
      eventType: 'member.joining_submitted',
      eventVersion,
      payload: { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' },
      actorId: memberId,
      pariwarId: PARIWAR_A,
      occurredAt: new Date(occurredAt),
    })
    .returning({ eventId: schema.eventsLog.eventId });
  return row!.eventId;
}

const read = (tx: Db, memberId: string) => readJoiningAct(tx, toPariwarId(PARIWAR_A), toMemberId(memberId));

describe.skipIf(!hasDatabase)('Story 3.17 — readJoiningAct (DL8)', { timeout: 20000 }, () => {
  setupLiveDb();

  it('⭐ a joining_submitted event ⇒ submitted, its id and occurred_at — a payment after it changes nothing', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const eventId = await seedSubmitted(tx, memberId, 3, '2026-02-10T04:00:00Z');
    // A voluntary payment AFTER Submit (the confirm from lock-in stores a receipt and emits ⛔ event).
    await seedReceipt(tx, memberId, { utr: uniq('UTR-LATER'), paidAt: '2026-03-01T06:00:00Z' });
    await enterAppScope(client, PARIWAR_A);

    const act = await read(tx, memberId);
    expect(act).toEqual({ kind: 'submitted', eventId, occurredAt: new Date('2026-02-10T04:00:00Z') });
  });

  it('a joining vyawastha_shulk_paid ⇒ paid, with 6.39’s joining receipt', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const utr = uniq('UTR-JOIN');
    const receiptId = await seedReceipt(tx, memberId, { utr, paidAt: '2026-01-09T06:00:00Z' });
    await seedPaid(tx, memberId, utr, 3);
    await enterAppScope(client, PARIWAR_A);

    const act = await read(tx, memberId);
    expect(act?.kind).toBe('paid');
    expect(act?.kind === 'paid' ? act.receipt.receiptId : null).toBe(receiptId);
  });

  it('two joining vyawastha_shulk_paid events (a raw seed) resolve to the LOWER version, as today (I1)', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const utrLow = uniq('UTR-LOW');
    const utrHigh = uniq('UTR-HIGH');
    const low = await seedReceipt(tx, memberId, { utr: utrLow, paidAt: '2026-01-09T06:00:00Z' });
    await seedReceipt(tx, memberId, { utr: utrHigh, paidAt: '2026-01-02T06:00:00Z' });
    await seedPaid(tx, memberId, utrHigh, 5);
    await seedPaid(tx, memberId, utrLow, 3);
    await enterAppScope(client, PARIWAR_A);

    const act = await read(tx, memberId);
    expect(act?.kind === 'paid' ? act.receipt.receiptId : null).toBe(low);
  });

  it('⛔ one joining event of EACH type (a raw seed) ⇒ null — fail closed, in both orders', async () => {
    const { tx, client } = getTx();
    const a = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const b = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const utrA = uniq('UTR-A');
    const utrB = uniq('UTR-B');
    await seedReceipt(tx, a, { utr: utrA, paidAt: '2026-01-09T06:00:00Z' });
    await seedReceipt(tx, b, { utr: utrB, paidAt: '2026-01-09T06:00:00Z' });
    await seedSubmitted(tx, a, 3, '2026-01-08T06:00:00Z'); // submitted FIRST
    await seedPaid(tx, a, utrA, 4);
    await seedPaid(tx, b, utrB, 3); // paid FIRST
    await seedSubmitted(tx, b, 4, '2026-01-10T06:00:00Z');
    await enterAppScope(client, PARIWAR_A);

    expect(await read(tx, a)).toBeNull();
    expect(await read(tx, b)).toBeNull();
  });

  it('no joining event ⇒ null (a renewal payment is never a joining act)', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const utr = uniq('UTR-RENEW');
    await seedReceipt(tx, memberId, { utr, paidAt: '2027-01-09T06:00:00Z' });
    await seedEvent(tx, PARIWAR_A, {
      streamId: memberId,
      eventType: 'member.vyawastha_shulk_paid',
      eventVersion: 4,
      payload: { from_state: 'active-in-grace', to_state: 'active', trigger: 'vyawastha_shulk_paid', actor: 'member', utr, amount_inr: 110, kind: 'renewal' },
    });
    await enterAppScope(client, PARIWAR_A);
    expect(await read(tx, memberId)).toBeNull();
  });

  it('⭐ R24 — two joining_submitted events (a raw seed) resolve to the LOWER version — its id and its occurred_at', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    // The HIGHER version is inserted first, with the LATER instant — so neither insertion order nor time picks the answer.
    await seedSubmitted(tx, memberId, 5, '2026-03-10T04:00:00Z');
    const low = await seedSubmitted(tx, memberId, 3, '2026-02-10T04:00:00Z');
    await enterAppScope(client, PARIWAR_A);

    expect(await read(tx, memberId)).toEqual({ kind: 'submitted', eventId: low, occurredAt: new Date('2026-02-10T04:00:00Z') });
  });

  it('⭐ R24 — one of EACH type fails closed however many events of ONE type come first (twenty, then the other kind), in both orders', async () => {
    const { tx, client } = getTx();
    const submittedFirst = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const paidFirst = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const onlySubmitted = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    const submittedIds: string[] = [];
    for (let v = 3; v < 23; v++) submittedIds.push(await seedSubmitted(tx, submittedFirst, v, '2026-01-08T06:00:00Z'));
    await seedPaid(tx, submittedFirst, uniq('UTR-LATE'), 23); // the first `paid` sits PAST the sixteenth joining event
    for (let v = 3; v < 23; v++) await seedPaid(tx, paidFirst, uniq('UTR-MANY'), v);
    await seedSubmitted(tx, paidFirst, 23, '2026-01-10T06:00:00Z'); // the first `submitted` sits PAST the sixteenth joining event
    // The control: the same twenty `submitted` events with NOTHING of the other kind still resolve — to the LOWEST version.
    const control: string[] = [];
    for (let v = 3; v < 23; v++) control.push(await seedSubmitted(tx, onlySubmitted, v, '2026-01-08T06:00:00Z'));
    await enterAppScope(client, PARIWAR_A);

    expect(await read(tx, submittedFirst)).toBeNull();
    expect(await read(tx, paidFirst)).toBeNull();
    expect(submittedIds).toHaveLength(20);
    expect(await read(tx, onlySubmitted)).toEqual({ kind: 'submitted', eventId: control[0], occurredAt: new Date('2026-01-08T06:00:00Z') });
  });
});
