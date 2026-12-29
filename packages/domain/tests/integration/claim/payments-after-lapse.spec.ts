// Story 6.39d (Task 3.1; DL6) — the ONE definition of "the payments a finance officer may match for this lapse": entered after the lapse the check NAMES, on this
// member's own stream. Live DB, per-test ROLLBACK; every moment is explicit. The surfaces that use it (the list, the writer, the preview, the trustee's page, the
// queue line) have their own legs in `apps/api`.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { readPaymentsEnteredAfterLapse } from '../../../src/claim/fee-bank-date-read.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { getTx, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, seedEvent, seedMember } from '../_helpers.js';

const hasDatabase = Boolean(process.env['DATABASE_URL']);
const at = (day: string, time = '12:00:00'): Date => new Date(`${day}T${time}+05:30`);

describe.skipIf(!hasDatabase)('Story 6.39d — payments entered after a lapse (DL6)', { timeout: 20000 }, () => {
  setupLiveDb();

  /** A member with these events; returns each event's id, in order. */
  async function member(events: readonly (readonly [string, Date])[], pariwarId: string = PARIWAR_A) {
    const memberId = randomUUID();
    await seedMember(getTx().tx, pariwarId, { memberId });
    for (const [i, [eventType, occurredAt]] of events.entries()) await seedEvent(getTx().tx, pariwarId, { streamId: memberId, eventType, eventVersion: i + 1, occurredAt });
    const { rows } = await getTx().client.query<{ event_id: string }>('SELECT event_id FROM events_log WHERE stream_id = $1 ORDER BY event_version', [memberId]);
    return { memberId, eventIds: rows.map((r) => r.event_id) };
  }
  async function pay(memberId: string, utr: string, paidAt: Date, pariwarId: string = PARIWAR_A): Promise<void> {
    await getTx().client.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5, $5::timestamptz + interval '1 year')`,
      [memberId, pariwarId, `t-${randomUUID()}`, utr, paidAt],
    );
  }
  const read = async (memberId: string, eventId: string, pariwarId: string = PARIWAR_A) =>
    (await readPaymentsEnteredAfterLapse(getTx().tx, toPariwarId(pariwarId), toMemberId(memberId), eventId)).map((p) => p.utr);

  it('lapsed TWICE ⇒ only what was entered after the lapse asked about, newest first; a payment between the two belongs to the first', async () => {
    const m = await member([
      ['member.grace_expired', at('2025-04-12', '03:00:00')],
      ['member.vyawastha_shulk_paid', at('2025-05-01')],
      ['member.grace_entered', at('2026-01-11', '03:00:00')],
      ['member.grace_expired', at('2026-04-12', '03:00:00')],
    ]);
    await pay(m.memberId, 'JOINING', at('2024-01-10'));
    await pay(m.memberId, 'BETWEEN', at('2025-05-01'));
    await pay(m.memberId, 'AT-THE-LAPSE', at('2026-04-12', '03:00:00')); // the same instant is not after it
    await pay(m.memberId, 'LATE-1', at('2026-06-01'));
    await pay(m.memberId, 'LATE-2', at('2026-06-02'));
    expect(await read(m.memberId, m.eventIds[3]!)).toEqual(['LATE-2', 'LATE-1']);
    expect(await read(m.memberId, m.eventIds[0]!)).toEqual(['LATE-2', 'LATE-1', 'AT-THE-LAPSE', 'BETWEEN']);
  });

  it("the event must be a LAPSE on THIS member's stream, in this Pariwar", async () => {
    const lapse = ['member.grace_expired', at('2026-04-12', '03:00:00')] as const;
    const [m, other] = [await member([['member.grace_entered', at('2026-01-11')], lapse]), await member([lapse])];
    await pay(m.memberId, 'MINE', at('2026-06-01'));
    expect(await read(m.memberId, m.eventIds[1]!)).toEqual(['MINE']); // the control
    expect(await read(m.memberId, m.eventIds[0]!)).toEqual([]); // the grace, ⛔ the lapse
    expect(await read(m.memberId, other.eventIds[0]!)).toEqual([]); // another member's lapse
    expect(await read(other.memberId, other.eventIds[0]!)).toEqual([]); // who has paid nothing
    expect(await read(m.memberId, m.eventIds[1]!, PARIWAR_B)).toEqual([]);
  });
});
