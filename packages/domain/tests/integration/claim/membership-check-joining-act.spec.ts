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

import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { readJoiningAct, readJoiningWaitLength } from '../../../src/claim/membership-check-read.js';
import type { Db } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedEvent, seedLockInEntered, seedMember } from '../_helpers.js';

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
    // ⭐ Story 6.39b (DL3) — the event's VERSION too (the wait's length is read from the first lock-in event after it).
    expect(act).toEqual({ kind: 'submitted', eventId, eventVersion: 3, occurredAt: new Date('2026-02-10T04:00:00Z') });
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
    // ⭐ Story 6.39b (DL3) — the paid arm names the joining EVENT too: its id and version.
    const [joining] = await tx
      .select({ eventId: schema.eventsLog.eventId })
      .from(schema.eventsLog)
      .where(and(eq(schema.eventsLog.streamId, memberId), eq(schema.eventsLog.eventType, 'member.vyawastha_shulk_paid')));
    expect(act).toMatchObject({ kind: 'paid', eventId: joining!.eventId, eventVersion: 3 });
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
    expect(act?.kind === 'paid' ? act.eventVersion : null).toBe(3); // Story 6.39b — the LOWER event's version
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

    expect(await read(tx, memberId)).toEqual({ kind: 'submitted', eventId: low, eventVersion: 3, occurredAt: new Date('2026-02-10T04:00:00Z') });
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
    expect(await read(tx, onlySubmitted)).toEqual({ kind: 'submitted', eventId: control[0], eventVersion: 3, occurredAt: new Date('2026-01-08T06:00:00Z') });
  });
});

// ── Story 6.39b (DL3, DL4; AC3) — `readJoiningWaitLength`: the member's OWN wait, from the first lock-in event after joining ──
describe.skipIf(!hasDatabase)('Story 6.39b — readJoiningWaitLength (DL3)', { timeout: 20000 }, () => {
  setupLiveDb();
  const length = (tx: Db, memberId: string, after: number) =>
    readJoiningWaitLength(tx, toPariwarId(PARIWAR_A), toMemberId(memberId), after);

  it('⭐ the length on the FIRST member.lock_in_entered after the joining event — and its event id', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await seedSubmitted(tx, memberId, 3, '2026-02-10T04:00:00Z');
    const lockIn = await seedLockInEntered(tx, PARIWAR_A, memberId, { lengthDays: 15 });
    await enterAppScope(client, PARIWAR_A);
    expect(lockIn.eventVersion).toBe(4); // head + 1
    const act = await read(tx, memberId);
    expect(await length(tx, memberId, act!.eventVersion)).toEqual({ lockInEnteredEventId: lockIn.eventId, lengthDays: 15 });
  });

  it('⛔ no lock-in event after the joining event ⇒ null (fail closed) — one BEFORE it does not count', async () => {
    const { tx, client } = getTx();
    const none = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await seedSubmitted(tx, none, 3, '2026-02-10T04:00:00Z');
    const before = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await seedLockInEntered(tx, PARIWAR_A, before, { lengthDays: 15 }); // version 1 — BEFORE the joining event
    await seedSubmitted(tx, before, 5, '2026-02-10T04:00:00Z');
    await enterAppScope(client, PARIWAR_A);
    expect(await length(tx, none, 3)).toBeNull();
    expect(await length(tx, before, 5)).toBeNull();
  });

  it('⛔ a malformed payload ⇒ null — a missing length, a zero, a string (⛔ a text cast)', async () => {
    const { tx, client } = getTx();
    const bad = [
      { from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member', lock_in_policy_version: 'v' },
      { from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member', lock_in_days_at_join: 0, lock_in_policy_version: 'v' },
      { from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member', lock_in_days_at_join: '15', lock_in_policy_version: 'v' },
    ];
    const members: string[] = [];
    for (const payload of bad) {
      const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
      await seedSubmitted(tx, memberId, 3, '2026-02-10T04:00:00Z');
      await seedEvent(tx, PARIWAR_A, { streamId: memberId, eventType: 'member.lock_in_entered', eventVersion: 4, payload });
      members.push(memberId);
    }
    await enterAppScope(client, PARIWAR_A);
    for (const [i, memberId] of members.entries()) expect(await length(tx, memberId, 3), JSON.stringify(bad[i])).toBeNull();
  });

  it("⛔ a lock-in event on ANOTHER Pariwar's row for the same stream id is ignored (the explicit pariwar_id predicate)", async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await seedSubmitted(tx, memberId, 3, '2026-02-10T04:00:00Z');
    // The unique key is (stream_id, event_version) — a DISTINCT version, under the other Pariwar.
    await seedEvent(tx, PARIWAR_B, {
      streamId: memberId,
      eventType: 'member.lock_in_entered',
      eventVersion: 4,
      payload: { from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member', lock_in_days_at_join: 1, lock_in_policy_version: 'v' },
    });
    const own = await seedLockInEntered(tx, PARIWAR_A, memberId, { lengthDays: 15 }); // version 5
    // Read as the table owner (⛔ RLS), so ONLY the explicit predicate keeps PARIWAR_B's row out.
    expect(own.eventVersion).toBe(5);
    expect(await length(tx, memberId, 3)).toEqual({ lockInEnteredEventId: own.eventId, lengthDays: 15 });
    await enterAppScope(client, PARIWAR_A);
    expect(await length(tx, memberId, 3)).toEqual({ lockInEnteredEventId: own.eventId, lengthDays: 15 });
  });

  it('two lock-in events after the joining event ⇒ the FIRST (an event between joining and lock-in is tolerated)', async () => {
    const { tx, client } = getTx();
    const memberId = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await seedSubmitted(tx, memberId, 3, '2026-02-10T04:00:00Z');
    await seedEvent(tx, PARIWAR_A, { streamId: memberId, eventType: 'member.address_updated', eventVersion: 4, payload: {} });
    const first = await seedLockInEntered(tx, PARIWAR_A, memberId, { lengthDays: 15 });
    await seedLockInEntered(tx, PARIWAR_A, memberId, { lengthDays: 30 });
    await enterAppScope(client, PARIWAR_A);
    expect(first.eventVersion).toBe(5);
    expect(await length(tx, memberId, 3)).toEqual({ lockInEnteredEventId: first.eventId, lengthDays: 15 });
  });
});
