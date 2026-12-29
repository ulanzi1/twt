// Story 6.39c (Task 1; AC1, DL1–DL3) — had the membership LAPSED when the member died? Live DB, per-test ROLLBACK; the events are
// written with explicit `occurred_at`, the receipts with explicit `paid_at`. The day of death is always `D` (an IST calendar day).
//
// The rule (`2026-12-26-656` Q1 (a) A, (b) B, (c) A): whatever happened ON the day of death counts as after the death — a lapse, a
// payment, and the fee being made optional again alike.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { addCalendarDays, istDateOf, istMidnightAt } from '../../../src/cycle-calendar/holiday-resolver.js';
import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { readLapseAtDeath, type LapseAtDeath } from '../../../src/member/lapse-at-death.js';
import { runRenewalLifecycleTick } from '../../../src/member/renewal-scheduler.js';
import { seedMembershipYearMember } from '../../../src/test-utils/membership-year-seed.js';
import { getTx, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, seedEvent, seedMember } from '../_helpers.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

/** The day of death. */
const D = '2026-06-15';
/** `days` before (−) or after (+) D at `time` IST. */
const ist = (days: number, time = '12:00:00.000'): Date => new Date(`${addCalendarDays(D, days)}T${time}+05:30`);

type Ev = readonly [type: string, at: Date, eventId?: string];
/**
 * Joined two years and two days before the death, and paid that day; active soon after. The second anniversary falls on D − 2, so a
 * payment on D − 3 buys a year that is OVER at the death: only "paid since their grace began" can say it restored them (`-647`).
 */
const JOINED = ist(-732);
const joining: readonly Ev[] = [
  ['member.signup_initiated', JOINED],
  ['member.kyc_completed', JOINED],
  ['member.vyawastha_shulk_paid', JOINED],
  ['member.lock_in_entered', JOINED],
  ['member.lock_in_expired', ist(-700)],
];

describe.skipIf(!hasDatabase)('Story 6.39c — the lapse, judged on the day of death (AC1)', { timeout: 60000 }, () => {
  setupLiveDb();

  /** Seed a member's stream (versions in the order given) and receipts; returns the id. */
  async function member(events: readonly Ev[], payments: readonly Date[] = [JOINED], pariwarId: string = PARIWAR_A): Promise<string> {
    const memberId = randomUUID();
    await seedMember(getTx().tx, pariwarId, { memberId });
    for (const [i, [eventType, occurredAt, eventId]] of events.entries()) {
      const payload = eventType === 'member.lock_in_expired' ? { kyc_verified: true } : {};
      await seedEvent(getTx().tx, pariwarId, { streamId: memberId, eventType, payload, eventVersion: i + 1, occurredAt });
      if (eventId) {
        await getTx().client.query(`SET LOCAL session_replication_role = 'replica'`);
        await getTx().client.query(`UPDATE events_log SET event_id = $3 WHERE stream_id = $1 AND event_version = $2`, [memberId, i + 1, eventId]);
        await getTx().client.query(`SET LOCAL session_replication_role = 'origin'`);
      }
    }
    await getTx().client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified, identity_verified_at)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false, $3)`,
      [memberId, pariwarId, JOINED],
    );
    for (const paidAt of payments) await pay(memberId, paidAt, pariwarId);
    return memberId;
  }
  async function pay(memberId: string, paidAt: Date, pariwarId: string = PARIWAR_A): Promise<void> {
    await getTx().client.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5, $5::timestamptz + interval '1 year')`,
      [memberId, pariwarId, `t-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, paidAt],
    );
  }
  const read = (memberId: string, deathDate = D, pariwarId: string = PARIWAR_A): Promise<LapseAtDeath> =>
    readLapseAtDeath(getTx().client, toPariwarId(pariwarId), toMemberId(memberId), deathDate);

  const lapsedAt = (at: Date, eventId?: string): Ev => ['member.grace_expired', at, eventId];
  const graceAt = (at: Date): Ev => ['member.grace_entered', at];

  it('lapsed before the death ⇒ lapsed: the event, its IST day, the days between, within 90', async () => {
    const eventId = randomUUID();
    const m = await member([...joining, graceAt(ist(-100)), lapsedAt(ist(-10, '03:00:00.000'), eventId)]);
    expect(await read(m)).toEqual({
      kind: 'lapsed',
      graceExpiredEventId: eventId,
      lapsedOn: addCalendarDays(D, -10),
      daysFromLapseToDeath: 10,
      within90Days: true,
    });
  });

  it('F3 — died in the 90 days and the job lapsed them after the death ⇒ not lapsed', async () => {
    expect(await read(await member([...joining, graceAt(ist(-20)), lapsedAt(ist(70))]))).toEqual({ kind: 'not_lapsed' });
  });

  it('the job ran late: the death came before the recorded lapse ⇒ not lapsed', async () => {
    expect(await read(await member([...joining, graceAt(ist(-120)), lapsedAt(ist(1, '03:00:00.000'))]))).toEqual({ kind: 'not_lapsed' });
  });

  it('Q1 (a) — the lapse at 23:59:59 the day before counts; at 00:00 on the day, and at 03:00, it does not', async () => {
    const before = await read(await member([...joining, graceAt(ist(-100)), lapsedAt(ist(-1, '23:59:59.000'))]));
    expect(before).toMatchObject({ kind: 'lapsed', daysFromLapseToDeath: 1 });
    expect(await read(await member([...joining, graceAt(ist(-100)), lapsedAt(ist(0, '00:00:00.000'))]))).toEqual({ kind: 'not_lapsed' });
    expect(await read(await member([...joining, graceAt(ist(-100)), lapsedAt(ist(0, '03:00:00.000'))]))).toEqual({ kind: 'not_lapsed' });
  });

  it('paid after the lapse, before the day of death ⇒ not lapsed — with its event, and when the event is missing (F4)', async () => {
    const lapse = [...joining, graceAt(ist(-100)), lapsedAt(ist(-10))];
    const withEvent = await member([...lapse, ['member.vyawastha_shulk_paid', ist(-3)]], [JOINED, ist(-3)]);
    expect(await read(withEvent)).toEqual({ kind: 'not_lapsed' });
    const lost = await member(lapse, [JOINED, ist(-3)]);
    expect(await read(lost)).toEqual({ kind: 'not_lapsed' });
    // The event was repaired by the job AFTER the death (`-647`): the same answer.
    const repaired = await member([...lapse, ['member.vyawastha_shulk_paid', ist(1)]], [JOINED, ist(-3)]);
    expect(await read(repaired)).toEqual({ kind: 'not_lapsed' });
  });

  it('Q1 (b) — a payment at 23:59:59 the day before restores; at 00:00 on the day, later that day or after, it does not', async () => {
    const lapse = [...joining, graceAt(ist(-100)), lapsedAt(ist(-10))];
    expect(await read(await member(lapse, [JOINED, ist(-1, '23:59:59.000')]))).toEqual({ kind: 'not_lapsed' });
    for (const at of [ist(0, '00:00:00.000'), ist(0, '09:00:00.000'), ist(2)]) {
      const m = await member([...lapse, ['member.vyawastha_shulk_paid', at]], [JOINED, at]);
      expect(await read(m)).toMatchObject({ kind: 'lapsed', daysFromLapseToDeath: 10 });
    }
  });

  it('paid AHEAD (a year not yet reached at the death) with the events lost ⇒ not lapsed, though no payment is newer than the grace', async () => {
    // Three payments on the joining day: paid through year 3, past D. The grace and the lapse on the stream are wrong; the receipts win.
    const m = await member([...joining, graceAt(ist(-100)), lapsedAt(ist(-10))], [JOINED, JOINED, JOINED]);
    expect(await read(m)).toEqual({ kind: 'not_lapsed' });
  });

  it('Q1 (c) — the fee made optional: only a lift RECORDED before the day of death counts', async () => {
    const lapse = [...joining, graceAt(ist(-100)), lapsedAt(ist(-10))];
    expect(await read(await member([...lapse, ['member.fee_requirement_lifted', ist(-1, '03:00:00.000')]]))).toEqual({ kind: 'not_lapsed' });
    expect(await read(await member([...lapse, ['member.fee_requirement_lifted', ist(0, '03:00:00.000')]]))).toMatchObject({ kind: 'lapsed' });
    expect(await read(await member([...lapse, ['member.fee_requirement_lifted', ist(5)]]))).toMatchObject({ kind: 'lapsed' });
  });

  it('F5 — a restore and a NEW grace written after the death change nothing: the same question gives the same answer', async () => {
    const eventId = randomUUID();
    const lapse = [...joining, graceAt(ist(-100)), lapsedAt(ist(-10), eventId)];
    const plain = await member(lapse);
    const first = await read(plain);
    expect(first).toMatchObject({ kind: 'lapsed', graceExpiredEventId: eventId });
    const n = lapse.length;
    await seedEvent(getTx().tx, PARIWAR_A, { streamId: plain, eventType: 'member.fee_requirement_lifted', eventVersion: n + 1, occurredAt: ist(3) });
    await seedEvent(getTx().tx, PARIWAR_A, { streamId: plain, eventType: 'member.grace_entered', eventVersion: n + 2, occurredAt: ist(4) });
    await seedEvent(getTx().tx, PARIWAR_A, { streamId: plain, eventType: 'member.grace_expired', eventVersion: n + 3, occurredAt: ist(94) });
    expect(await read(plain)).toEqual(first);
    // The same for a member who HAD paid before the death with the event lost: a grace written after the death must not hide the payment.
    const paid = await member([...lapse.slice(0, -1), lapsedAt(ist(-10))], [JOINED, ist(-3)]);
    expect(await read(paid)).toEqual({ kind: 'not_lapsed' });
    await seedEvent(getTx().tx, PARIWAR_A, { streamId: paid, eventType: 'member.vyawastha_shulk_paid', eventVersion: n + 1, occurredAt: ist(1) });
    await seedEvent(getTx().tx, PARIWAR_A, { streamId: paid, eventType: 'member.grace_entered', eventVersion: n + 2, occurredAt: ist(4) });
    expect(await read(paid)).toEqual({ kind: 'not_lapsed' });
  });

  it('lapsed twice ⇒ the later lapse decides', async () => {
    const second = randomUUID();
    const m = await member([
      ...joining,
      graceAt(ist(-300)),
      lapsedAt(ist(-200)),
      ['member.fee_requirement_lifted', ist(-190)],
      graceAt(ist(-110)),
      lapsedAt(ist(-20), second),
    ]);
    expect(await read(m)).toMatchObject({ kind: 'lapsed', graceExpiredEventId: second, daysFromLapseToDeath: 20 });
  });

  it('limit 4 — the 90th day after the lapse is within; the 91st is not', async () => {
    const day90 = await member([...joining, graceAt(ist(-200)), lapsedAt(ist(-90, '03:00:00.000'))]);
    expect(await read(day90)).toMatchObject({ kind: 'lapsed', daysFromLapseToDeath: 90, within90Days: true });
    const day91 = await member([...joining, graceAt(ist(-200)), lapsedAt(ist(-91, '23:59:59.000'))]);
    expect(await read(day91)).toMatchObject({ kind: 'lapsed', daysFromLapseToDeath: 91, within90Days: false });
  });

  it('every state but lapsed, and no event before the day ⇒ not lapsed (the fee and wait halves judge those)', async () => {
    const j = joining;
    const streams: Record<string, readonly Ev[]> = {
      'no event before the day of death': [['member.signup_initiated', ist(0, '08:00:00.000')]],
      'pending-kyc': j.slice(0, 1),
      'pending-fee': j.slice(0, 2),
      'lock-in': j.slice(0, 4),
      active: j,
      'active-in-grace': [...j, graceAt(ist(-20))],
    };
    for (const [name, events] of Object.entries(streams)) {
      expect(await read(await member(events)), name).toEqual({ kind: 'not_lapsed' });
    }
  });

  it('⭐ a member who NEVER paid (joined by Submit) lapses like anyone; `pending-valid` is not a lapse', async () => {
    const submitted: readonly Ev[] = joining.map((e) => (e[0] === 'member.vyawastha_shulk_paid' ? (['member.joining_submitted', e[1]] as const) : e));
    const neverPaid = await member([...submitted, graceAt(ist(-100)), lapsedAt(ist(-10))], []);
    expect(await read(neverPaid)).toMatchObject({ kind: 'lapsed', daysFromLapseToDeath: 10 });
    const pendingValid = await member(joining.slice(0, 4));
    await seedEvent(getTx().tx, PARIWAR_A, { streamId: pendingValid, eventType: 'member.lock_in_expired', payload: { kyc_verified: false }, eventVersion: 5, occurredAt: ist(-700) });
    expect(await read(pendingValid)).toEqual({ kind: 'not_lapsed' });
  });

  it('withdrawn or anonymized at that moment ⇒ unreadable', async () => {
    expect(await read(await member([...joining, ['member.withdrawal_completed', ist(-5)]]))).toEqual({ kind: 'unreadable' });
    expect(await read(await member([...joining, ['member.rtbf_anonymized', ist(-5)]]))).toEqual({ kind: 'unreadable' });
  });

  it("another Pariwar's member reads as an empty past, ⛔ as their lapse", async () => {
    const m = await member([...joining, graceAt(ist(-100)), lapsedAt(ist(-10))], [JOINED], PARIWAR_B);
    expect(await read(m, D, PARIWAR_B)).toMatchObject({ kind: 'lapsed' });
    expect(await read(m, D, PARIWAR_A)).toEqual({ kind: 'not_lapsed' });
  });
});

// Story 6.39d (AC1; `-718` DL2, `-719` Q2 A and Q3 A) — the same question with the ONE payment the finance officer found on the bank statement. The
// member joined on 10 January 2024; every payment entered after the death is in the table too, as the app stores it.
describe.skipIf(!hasDatabase)("Story 6.39d — the bank's date for a yearly fee entered after the death (AC1)", { timeout: 60000 }, () => {
  setupLiveDb();

  const JOIN = '2024-01-10';
  const noon = (day: string): Date => new Date(`${day}T12:00:00+05:30`);
  const night = (day: string): Date => new Date(`${day}T03:00:00+05:30`);

  interface Seed {
    /** The night the grace began and the night the app recorded the lapse. */
    readonly grace: string;
    readonly lapse: string;
    /** Days paid and entered in the app in time. */
    readonly paid?: readonly string[];
    /** Days a payment was ENTERED, after the death. */
    readonly enteredLate?: readonly string[];
    /** Joined by Submit, never paid. */
    readonly free?: boolean;
    readonly unverified?: boolean;
  }
  async function seed(input: Seed): Promise<{ memberId: string; lapseId: string; late: string[] }> {
    const memberId = randomUUID();
    await seedMember(getTx().tx, PARIWAR_A, { memberId });
    const lapseId = randomUUID();
    const stream: (readonly [string, Date])[] = [
      ['member.signup_initiated', noon(JOIN)],
      ['member.kyc_completed', noon(JOIN)],
      [input.free ? 'member.joining_submitted' : 'member.vyawastha_shulk_paid', noon(JOIN)],
      ['member.lock_in_entered', noon(JOIN)],
      ['member.lock_in_expired', noon('2024-02-20')],
      ['member.grace_entered', night(input.grace)],
      ['member.grace_expired', night(input.lapse)],
    ];
    for (const [i, [eventType, occurredAt]] of stream.entries()) {
      const payload = eventType === 'member.lock_in_expired' ? { kyc_verified: true } : {};
      await seedEvent(getTx().tx, PARIWAR_A, { streamId: memberId, eventType, payload, eventVersion: i + 1, occurredAt });
    }
    await getTx().client.query(`SET LOCAL session_replication_role = 'replica'`);
    await getTx().client.query(`UPDATE events_log SET event_id = $2 WHERE stream_id = $1 AND event_version = $3`, [memberId, lapseId, stream.length]);
    await getTx().client.query(`SET LOCAL session_replication_role = 'origin'`);
    await getTx().client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified, identity_verified_at)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', $3, $4, false, $5)`,
      input.unverified ? [memberId, PARIWAR_A, 'self_declared', 'manual', null] : [memberId, PARIWAR_A, 'aadhaar_kyc', 'digilocker', noon(JOIN)],
    );
    const pay = async (day: string): Promise<string> => {
      const { rows } = await getTx().client.query<{ receipt_id: string }>(
        `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
         VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5, $5::timestamptz + interval '1 year') RETURNING receipt_id`,
        [memberId, PARIWAR_A, `t-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, noon(day)],
      );
      return rows[0]!.receipt_id;
    };
    for (const day of input.paid ?? (input.free ? [] : [JOIN])) await pay(day);
    const late: string[] = [];
    for (const day of input.enteredLate ?? []) late.push(await pay(day));
    return { memberId, lapseId, late };
  }
  const ask = (m: { memberId: string }, death: string, bank?: { receiptId: string; bankCreditDate: string } | null): Promise<LapseAtDeath> =>
    readLapseAtDeath(getTx().client, toPariwarId(PARIWAR_A), toMemberId(m.memberId), death, ...(bank === undefined ? [] : [bank]));

  /** Paid the joining year only: the grace began on 11 January 2025 and the lapse was recorded on 12 April 2025. */
  const LAPSED_2025: Seed = { grace: '2025-01-11', lapse: '2025-04-12' };

  it('paid in the grace, after the lapse, or before the year ended; died inside the year it buys ⇒ not lapsed', async () => {
    for (const bankCreditDate of ['2025-02-01', '2025-05-20', '2024-12-20']) {
      const m = await seed({ ...LAPSED_2025, enteredLate: ['2025-09-05'] });
      expect(await ask(m, '2025-09-01')).toMatchObject({ kind: 'lapsed', lapsedOn: '2025-04-12' }); // the control: without the bank's date
      expect(await ask(m, '2025-09-01', { receiptId: m.late[0]!, bankCreditDate }), bankCreditDate).toEqual({
        kind: 'not_lapsed',
        bank: { recordedLapsedOn: '2025-04-12' },
      });
    }
  });

  it("F4 — died in the NEXT grace: covered; died 17 months on: lapsed from 12 April 2026, 80 days, within 90; the key stays the recorded lapse", async () => {
    const m = await seed({ ...LAPSED_2025, enteredLate: ['2026-07-10'] });
    expect(await ask(m, '2026-02-20', { receiptId: m.late[0]!, bankCreditDate: '2025-01-05' })).toMatchObject({ kind: 'not_lapsed' });
    expect(await ask(m, '2026-07-01', { receiptId: m.late[0]!, bankCreditDate: '2025-02-01' })).toEqual({
      kind: 'lapsed',
      graceExpiredEventId: m.lapseId,
      lapsedOn: '2026-04-12',
      daysFromLapseToDeath: 80,
      within90Days: true,
      bank: { recordedLapsedOn: '2025-04-12' },
    });
    // The control: from the recorded lapse it is over 90 days.
    expect(await ask(m, '2026-07-01')).toMatchObject({ kind: 'lapsed', daysFromLapseToDeath: 445, within90Days: false });
  });

  it('the last covered day, and the next; the lapse can move and still be over 90 days', async () => {
    const m = await seed({ ...LAPSED_2025, enteredLate: ['2026-12-01'] });
    const bank = { receiptId: m.late[0]!, bankCreditDate: '2025-02-01' };
    expect(await ask(m, '2026-04-12', bank)).toMatchObject({ kind: 'not_lapsed' });
    expect(await ask(m, '2026-04-13', bank)).toMatchObject({ kind: 'lapsed', lapsedOn: '2026-04-12', daysFromLapseToDeath: 1 });
    expect(await ask(m, '2026-07-11', bank)).toMatchObject({ daysFromLapseToDeath: 90, within90Days: true });
    expect(await ask(m, '2026-07-12', bank)).toMatchObject({ daysFromLapseToDeath: 91, within90Days: false, bank: { recordedLapsedOn: '2025-04-12' } });
  });

  it('joined free, lapsed 31 January 2026, money on 5 January 2026, died 5 May 2026 ⇒ from 12 April 2026, 23 days (⛔ 94, over 90)', async () => {
    // The year is the one from 10 January 2025, which ends five days after the money came.
    const m = await seed({ free: true, grace: '2025-11-02', lapse: '2026-01-31', enteredLate: ['2026-05-08'] });
    expect(await ask(m, '2026-05-05')).toMatchObject({ daysFromLapseToDeath: 94, within90Days: false });
    expect(await ask(m, '2026-05-05', { receiptId: m.late[0]!, bankCreditDate: '2026-01-05' })).toMatchObject({
      kind: 'lapsed',
      lapsedOn: '2026-04-12',
      daysFromLapseToDeath: 23,
      within90Days: true,
    });
  });

  it('money ON the day of death or later ⇒ the recorded lapse and its days, unchanged; the day before counts', async () => {
    const m = await seed({ ...LAPSED_2025, enteredLate: ['2025-09-05'] });
    const plain = await ask(m, '2025-09-01');
    for (const bankCreditDate of ['2025-09-01', '2025-09-02']) {
      expect(await ask(m, '2025-09-01', { receiptId: m.late[0]!, bankCreditDate }), bankCreditDate).toEqual(plain);
    }
    expect(await ask(m, '2025-09-01', { receiptId: m.late[0]!, bankCreditDate: '2025-08-31' })).toMatchObject({ kind: 'not_lapsed' });
  });

  it('money ON the anniversary buys the year beginning that day', async () => {
    const m = await seed({ free: true, grace: '2024-08-01', lapse: '2024-10-30', enteredLate: ['2026-02-25'] });
    expect(await ask(m, '2026-02-20', { receiptId: m.late[0]!, bankCreditDate: '2025-01-10' })).toMatchObject({ kind: 'not_lapsed' });
    expect(await ask(m, '2026-02-20', { receiptId: m.late[0]!, bankCreditDate: '2025-01-09' })).toMatchObject({ kind: 'lapsed', lapsedOn: '2025-04-12' });
  });

  it('a payment whose time ran out before the recorded lapse changes nothing, and carries no `bank`', async () => {
    const m = await seed({ free: true, grace: '2025-11-02', lapse: '2026-01-31', enteredLate: ['2026-03-08'] });
    const plain = await ask(m, '2026-03-01');
    expect(plain).toMatchObject({ kind: 'lapsed', lapsedOn: '2026-01-31' });
    expect(await ask(m, '2026-03-01', { receiptId: m.late[0]!, bankCreditDate: '2024-06-01' })).toEqual(plain);
  });

  it('lapsed for years, then paid before the death ⇒ not lapsed: ⛔ any 90-day limit', async () => {
    const m = await seed({ ...LAPSED_2025, enteredLate: ['2030-06-10'] });
    expect(await ask(m, '2030-06-01', { receiptId: m.late[0]!, bankCreditDate: '2030-05-20' })).toMatchObject({ kind: 'not_lapsed' });
  });

  it('two late payments, only one confirmed ⇒ that one alone is judged (`-719` Q3 A)', async () => {
    const m = await seed({ ...LAPSED_2025, enteredLate: ['2027-03-01', '2027-03-02'] });
    // Two years ahead would reach 10 January 2027 and its three months; one reaches 2026.
    expect(await ask(m, '2027-02-01', { receiptId: m.late[0]!, bankCreditDate: '2025-01-05' })).toMatchObject({ kind: 'lapsed', lapsedOn: '2026-04-12' });
    expect(await ask(m, '2027-02-01', { receiptId: m.late[1]!, bankCreditDate: '2025-01-05' })).toMatchObject({ kind: 'lapsed', lapsedOn: '2026-04-12' });
  });

  it('no membership year yet ⇒ judged by the grace: money on the day the grace began or later ⇒ not lapsed; the day before ⇒ lapsed, unmoved', async () => {
    const m = await seed({ free: true, unverified: true, grace: '2025-11-02', lapse: '2026-01-31', enteredLate: ['2026-03-08'] });
    expect(await ask(m, '2026-03-01', { receiptId: m.late[0]!, bankCreditDate: '2025-11-02' })).toEqual({
      kind: 'not_lapsed',
      bank: { recordedLapsedOn: '2026-01-31' },
    });
    expect(await ask(m, '2026-03-01', { receiptId: m.late[0]!, bankCreditDate: '2025-11-01' })).toEqual(await ask(m, '2026-03-01'));
  });

  it('a member who had not lapsed gives the same answer, whatever the bank record says', async () => {
    const m = await seed({ ...LAPSED_2025, enteredLate: ['2025-05-05'] });
    expect(await ask(m, '2025-04-01', { receiptId: m.late[0]!, bankCreditDate: '2025-02-01' })).toEqual({ kind: 'not_lapsed' });
  });
});

describe.skipIf(!hasDatabase)('Story 6.39c — the lapse as the real nightly job records it', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 3 }).pool;
  });
  afterAll(() => pool.end());

  it('the tick lapses a member today ⇒ a death tomorrow is lapsed (1 day); a death today is not', async () => {
    const pariwarId = randomUUID();
    const now = new Date();
    const back = (days: number): Date => new Date(now.getTime() - days * 86_400_000);
    const s = await seedMembershipYearMember(pool, { pariwarId, state: 'active-in-grace', joinedAt: back(460), payments: [back(460)], graceEndsAt: back(1) });
    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: async () => true, pariwarIds: [pariwarId] });
    expect(r.graceExpired).toBe(1);
    // The day comes from the DATABASE's clock — the event's own `occurred_at` ([[project_ist_vs_utc_test_date_window]]).
    const at = (await pool.query<{ at: Date }>(`SELECT occurred_at AS at FROM events_log WHERE stream_id = $1 AND event_type = 'member.grace_expired'`, [s.memberId])).rows[0]!.at;
    const today = istDateOf(at);
    const ask = (day: string) =>
      withPariwarScope(pool, pariwarId, (_tx, client) => readLapseAtDeath(client, toPariwarId(pariwarId), toMemberId(s.memberId), day));
    expect(istMidnightAt(today).getTime()).toBeLessThanOrEqual(at.getTime());
    expect(await ask(today)).toEqual({ kind: 'not_lapsed' });
    expect(await ask(addCalendarDays(today, 1))).toMatchObject({ kind: 'lapsed', lapsedOn: today, daysFromLapseToDeath: 1, within90Days: true });
  });
});
