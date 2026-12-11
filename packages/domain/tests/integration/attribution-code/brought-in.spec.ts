// Story 13.4 (Task 2.4; AC1, AC2, AC5, AC6; I1–I3, I6; QE4, QE6, QE13; RP3) — "Members brought in", live. Per-test ROLLBACK; rows are
// seeded as the owner, the reads run as `twt_app` under the Pariwar's scope (RLS on).
// ⚠ "today" is read FROM THE DB (the IST day on the transaction-start clock) and every day D is chosen FROM it; Submit and payment
// instants sit just after / just before IST midnight, so a UTC-day implementation would land on the wrong side
// ([[project_ist_vs_utc_test_date_window]]).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import {
  decodeBroughtInMembersCursor,
  encodeBroughtInMembersCursor,
  pageBroughtInMembers,
  summariseBroughtIn,
  type BroughtInCounts,
  type BroughtInMemberLine,
} from '../../../src/attribution-code/brought-in.js';
import { AttributionPariwarScopeMismatchError } from '../../../src/attribution-code/errors.js';
import { FieldWorkerCursorInvalidError } from '../../../src/field-worker/errors.js';
import { fieldWorkerId as toFieldWorkerId, pariwarId as toPariwarId, type FieldWorkerId } from '../../../src/ids/index.js';
import { JOINING_EVENT_TYPES } from '../../../src/claim/membership-check-read.js';
import { countAttributedForCode, pageAttributedForCode } from '../../../src/member-attribution/index.js';
import { contributionExistsSql, LINE_FILTER_SQL } from '../../../src/member-attribution/read.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, PARIWAR_A, PARIWAR_B } from '../_helpers.js';
import { caught, seedCode, seedFieldWorker } from './_fixtures.js';

const A = toPariwarId(PARIWAR_A);

/** `YYYY-MM-DD` ± n days — pure calendar arithmetic on a DB-given day (no clock, no time zone). */
function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
/** Just after IST midnight on `day` — the PREVIOUS day in UTC. */
const istEarly = (day: string): string => `${day} 00:00:30+05:30`;
/** Just before IST midnight on `day` — still `day` in UTC too (18:29 UTC), so the "late" legs use `istEarly` of the next day. */
const istLate = (day: string): string => `${day} 23:59:30+05:30`;

async function todayIst(client: pg.PoolClient): Promise<string> {
  return (await client.query<{ d: string }>(`SELECT ((now() AT TIME ZONE 'Asia/Kolkata')::date)::text AS d`)).rows[0]!.d;
}

interface Person {
  readonly code: string;
  /** `timestamptz` text; default `clock_timestamp()`. */
  readonly capturedAt?: string;
  /** The first joining event's instant (`timestamptz` text) and type; absent ⇒ never pressed Submit. */
  readonly joinedAt?: string;
  readonly joinedType?: 'member.vyawastha_shulk_paid' | 'member.joining_submitted';
  /** The KYC row: identity checked ⇔ `aadhaar_kyc` (or trustee_verified). */
  readonly identity?: 'checked' | 'not_checked';
  readonly kycName?: string;
  /** Receipts' `paid_at` instants. */
  readonly paidAt?: readonly string[];
  readonly contribution?: 'made' | 'reversed';
  readonly district?: string;
  readonly phone?: string;
}

async function seedPerson(client: pg.PoolClient, p: string, o: Person): Promise<{ memberId: string; attributionId: string }> {
  const memberId = randomUUID();
  const attributionId = randomUUID();
  await client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'pending-fee', 1)`, [memberId, p]);
  await client.query(
    `INSERT INTO member_attribution (attribution_id, member_id, pariwar_id, attribution_source, captured_at)
       VALUES ($1, $2, $3, $4, coalesce($5::timestamptz, clock_timestamp()))`,
    [attributionId, memberId, p, o.code, o.capturedAt ?? null],
  );
  if (o.identity !== undefined) {
    await client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
         VALUES ($1, $2, $3, 'enc:v1:dob', $4, 'manual', false)`,
      [memberId, p, o.kycName ?? `enc:v1:name-${memberId}`, o.identity === 'checked' ? 'aadhaar_kyc' : 'self_declared'],
    );
  }
  await client.query(
    `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.signup_initiated', '{}', 1, $2)`,
    [memberId, p],
  );
  if (o.joinedAt !== undefined) {
    await client.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
         VALUES ($1, $2, '{"from_state":"pending-fee","to_state":"lock-in"}', 2, $3, $4::timestamptz)`,
      [memberId, o.joinedType ?? 'member.vyawastha_shulk_paid', p, o.joinedAt],
    );
  }
  for (const at of o.paidAt ?? []) {
    await client.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through, paid_at)
         VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5::timestamptz + interval '1 year', $5::timestamptz)`,
      [memberId, p, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, at],
    );
  }
  if (o.contribution !== undefined) {
    await client.query(
      `INSERT INTO member_contribution_ledger (confirmed_event_id, pariwar_id, member_id, pool_id, confirmed_at, reversed_at)
         VALUES ($1, $2, $3, $4, now(), $5)`,
      [randomUUID(), p, memberId, randomUUID(), o.contribution === 'reversed' ? new Date() : null],
    );
  }
  if (o.district !== undefined) {
    await client.query(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)`, [memberId, p, o.district]);
  }
  return { memberId, attributionId };
}

/** An erasure as the projector leaves it (13.3b's `read.spec.ts` helper): `anonymized`, the KYC name → a sentinel. */
async function erase(client: pg.PoolClient, memberId: string): Promise<void> {
  await client.query(`SET LOCAL app.member_state_writer = 'on'`);
  await client.query(`UPDATE members SET state = 'anonymized', state_event_version = state_event_version + 1 WHERE member_id = $1`, [memberId]);
  await client.query(`SET LOCAL app.member_state_writer = 'off'`);
  await client.query(`UPDATE member_kyc_profiles SET name_ciphertext = 'enc:v1:sentinel' WHERE member_id = $1`, [memberId]);
}

/** A worker holding `code` since a year ago (every capture in these legs is after it). */
async function worker(client: pg.PoolClient, p: string, code: string, district = 'Patna'): Promise<FieldWorkerId> {
  const w = await seedFieldWorker(client, p, { district });
  await seedCode(client, p, code, { fieldWorkerId: w, allocatedAt: `${new Date(Date.now() - 365 * 86_400_000).toISOString()}` });
  return w;
}

// Story 13.3f (Task 0.4 (d)) — the worker's home lost `firstContribution` (`-578` Q2 C); the three it still returns stay pinned field by
// field, and the officers' first-contribution counts are re-pinned to a DIRECT count over the same lines with 13.3b's own fragment.
const pick13_3b = (c: BroughtInCounts) => ({
  usedCode: c.usedCode,
  identityChecked: c.identityChecked,
  feePaid: c.feePaid,
});

/** The first-contribution count over a code's lines (13.3b's line filter), straight from `contributionExistsSql` — `joinedOnly` keeps the joined lines. */
async function directFirstContribution(client: pg.PoolClient, code: string, joinedOnly = false): Promise<number> {
  const joined = joinedOnly
    ? `AND EXISTS (SELECT 1 FROM events_log e WHERE e.pariwar_id = l.pariwar_id AND e.stream_id = l.member_id
         AND e.event_type = ANY($3::text[]) AND e.payload->>'from_state' = 'pending-fee')`
    : '';
  const r = await client.query<{ n: number }>(
    `WITH lines AS (SELECT ma.pariwar_id, ma.member_id FROM member_attribution ma
                     WHERE ma.pariwar_id = $1 AND ma.attribution_source = $2 AND ${LINE_FILTER_SQL})
     SELECT count(*) FILTER (WHERE ${contributionExistsSql('l', '$1')} ${joined})::int AS n FROM lines l`,
    [PARIWAR_A, code, [...JOINING_EVENT_TYPES]],
  );
  return r.rows[0]!.n;
}

async function allLines(client: pg.PoolClient, w: FieldWorkerId, status: 'all' | 'meets_all' | 'can_still_meet' | 'can_no_longer_meet' = 'all') {
  const out: BroughtInMemberLine[] = [];
  let cursor: string | undefined;
  for (;;) {
    const page = await pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: w, status, cursor, limit: 2 });
    out.push(...page!.lines);
    if (page!.nextCursor === null) return out;
    cursor = page!.nextCursor;
  }
}

describe.skipIf(!hasDatabase)('Story 13.4 — summariseBroughtIn / pageBroughtInMembers (live)', () => {
  setupLiveDb();

  it('AC6 / I6 — LOCKSTEP: the 13.3b family equals countAttributedForCode field by field (a line in every step)', async () => {
    const { client } = getTx();
    const today = await todayIst(client);
    const w = await worker(client, PARIWAR_A, '481516');
    const D = addDays(today, -10);
    await seedPerson(client, PARIWAR_A, { code: '481516' }); // used the code only
    await seedPerson(client, PARIWAR_A, { code: '481516', identity: 'checked' }); // identity before Submit
    await seedPerson(client, PARIWAR_A, { code: '481516', paidAt: [istLate(addDays(D, -3))] }); // paid, never pressed Submit
    await seedPerson(client, PARIWAR_A, { code: '481516', joinedAt: istEarly(D), identity: 'checked', paidAt: [istEarly(D)], contribution: 'made' });
    await seedPerson(client, PARIWAR_A, { code: '481516', joinedAt: istEarly(D), joinedType: 'member.joining_submitted', contribution: 'reversed' });
    const gone = await seedPerson(client, PARIWAR_A, { code: '481516', identity: 'checked' }); // erased BEFORE Submit ⇒ no line
    await erase(client, gone.memberId);
    const kept = await seedPerson(client, PARIWAR_A, { code: '481516', joinedAt: istEarly(D), identity: 'checked', paidAt: [istEarly(D)] });
    await erase(client, kept.memberId); // erased AFTER joining ⇒ kept, nameless
    await enterAppScope(client, PARIWAR_A);

    const s = await summariseBroughtIn(client, { pariwarId: A });
    const row = s.workers.find((r) => r.fieldWorkerId === w)!;
    const home = await countAttributedForCode(client, { pariwarId: A, code: '481516' });
    expect(pick13_3b(row.counts)).toEqual(home);
    expect(home).toEqual({ usedCode: 6, identityChecked: 3, feePaid: 3 }); // CONTROL: every step is non-zero
    expect(row.counts.firstContribution).toBe(await directFirstContribution(client, '481516'));
    expect(row.counts.firstContribution).toBe(1); // CONTROL
    expect(row.counts.joined).toBe(3);
  });

  it('AC6 / I6 — LOCKSTEP over a fixture where every line has joined: the joined family equals the 13.3b family', async () => {
    const { client } = getTx();
    const today = await todayIst(client);
    const w = await worker(client, PARIWAR_A, '481517');
    const D = addDays(today, -5);
    await seedPerson(client, PARIWAR_A, { code: '481517', joinedAt: istEarly(D), identity: 'checked', paidAt: [istEarly(D)], contribution: 'made' });
    await seedPerson(client, PARIWAR_A, { code: '481517', joinedAt: istEarly(D), identity: 'not_checked', contribution: 'made' });
    await seedPerson(client, PARIWAR_A, { code: '481517', joinedAt: istEarly(D), identity: 'checked' });
    await enterAppScope(client, PARIWAR_A);
    const c = (await summariseBroughtIn(client, { pariwarId: A })).workers.find((r) => r.fieldWorkerId === w)!.counts;
    const home = await countAttributedForCode(client, { pariwarId: A, code: '481517' });
    expect(c.joined).toBe(home.usedCode);
    expect(c.joinedIdentityChecked).toBe(home.identityChecked);
    expect(c.joinedFirstContribution).toBe(await directFirstContribution(client, '481517', true));
    expect(home).toMatchObject({ usedCode: 3, identityChecked: 2 });
    expect(c.joinedFirstContribution).toBe(2); // CONTROL
  });

  it('AC6 / I2 — a capture BEFORE allocation is code_not_matched (⛔ the later holder\'s, ⛔ any total); a capture at EXACTLY allocated_at is the holder\'s', async () => {
    const { client } = getTx();
    const w = await seedFieldWorker(client, PARIWAR_A, { district: 'Gaya' });
    const alloc = '2026-06-01 10:00:00.123456+05:30';
    await seedCode(client, PARIWAR_A, '481518', { fieldWorkerId: w, allocatedAt: alloc });
    await seedPerson(client, PARIWAR_A, { code: '481518', capturedAt: '2026-06-01 10:00:00.123455+05:30' }); // 1 µs before
    await seedPerson(client, PARIWAR_A, { code: '481518', capturedAt: alloc }); // the same microsecond
    await seedPerson(client, PARIWAR_A, { code: '000917' }); // a code never allocated (pre-3.15 row)
    await enterAppScope(client, PARIWAR_A);
    const s = await summariseBroughtIn(client, { pariwarId: A });
    expect(s.workers.find((r) => r.fieldWorkerId === w)!.counts.usedCode).toBe(1);
    expect(s.codeNotMatched).toBe(2);
    expect(s.pariwar!.usedCode).toBe(1);
    expect(s.districts!.find((d) => d.district === 'Gaya')!.counts.usedCode).toBe(1);
    // The worker's own home matches by code text — it counts both (recorded, TOLD — I2).
    expect((await countAttributedForCode(client, { pariwarId: A, code: '481518' })).usedCode).toBe(2);
  });

  it('AC5 — the two conditions on the DB clock (-578 Q1 A): every boundary, each line\'s standing and the bucket counts', async () => {
    const { client } = getTx();
    const today = await todayIst(client);
    const w = await worker(client, PARIWAR_A, '481519');
    const D40 = addDays(today, -40);
    const D10 = addDays(today, -10);
    const seeded: Record<string, string> = {};
    const put = async (key: string, o: Omit<Person, 'code'>): Promise<{ memberId: string }> => {
      const r = await seedPerson(client, PARIWAR_A, { code: '481519', ...o });
      seeded[key] = r.attributionId;
      return r;
    };
    // fee on D+30 (just before IST midnight) ⇒ within; with identity ⇒ meets_all — ⛔ any contribution.
    await put('feeD30', { joinedAt: istEarly(D40), identity: 'checked', paidAt: [istLate(addDays(D40, 30))] });
    // fee on D+31 (just after IST midnight — still D+30 in UTC) ⇒ can_no_longer_meet, fee_paid with its day.
    await put('feeD31', { joinedAt: istEarly(D40), identity: 'checked', paidAt: [istEarly(addDays(D40, 31))] });
    // fee before Submit ⇒ within; fee MORE than 30 days before Submit ⇒ within (QE4 / -515 R1).
    await put('feeBefore', { joinedAt: istEarly(D10), identity: 'checked', paidAt: [istLate(addDays(D10, -1))] });
    await put('feeLongBefore', { joinedAt: istEarly(D10), identity: 'checked', paidAt: [istLate(addDays(D10, -45))] });
    // no fee, today = D+30 exactly ⇒ can_still_meet; today = D+31 exactly ⇒ can_no_longer_meet.
    await put('noFeeD30', { joinedAt: istEarly(addDays(today, -30)), joinedType: 'member.joining_submitted', identity: 'checked' });
    await put('noFeeD31', { joinedAt: istLate(addDays(today, -31)), joinedType: 'member.joining_submitted', identity: 'checked' });
    // exactly ONE condition missing ⇒ ⛔ meets_all (identity missing; fee missing while the window is open).
    await put('noIdentity', { joinedAt: istEarly(D10), identity: 'not_checked', paidAt: [istEarly(D10)] });
    await put('noFeeYet', { joinedAt: istEarly(D10), joinedType: 'member.joining_submitted', identity: 'checked' });
    // ⛔ time limit on identity: fee within, identity NOT yet confirmed, today > D+30 ⇒ can_still_meet (confirmed below ⇒ meets_all).
    const late = await put('identityLate', { joinedAt: istEarly(D40), identity: 'not_checked', paidAt: [istEarly(addDays(D40, 2))] });
    // a confirmed contribution never rescues a late fee.
    await put('lateFeeContrib', { joinedAt: istEarly(D40), identity: 'checked', paidAt: [istEarly(addDays(D40, 31))], contribution: 'made' });
    // the first-contribution STEP: a reversed only contribution ⇒ ⛔ done, and it moves no line between buckets.
    await put('reversedOnly', { joinedAt: istEarly(D10), identity: 'checked', paidAt: [istEarly(D10)], contribution: 'reversed' });
    // a renewal-only payer (QE4 cost): joined with no fee, paid only on D+35 ⇒ fee_paid, too late.
    await put('renewalOnly', { joinedAt: istEarly(D40), joinedType: 'member.joining_submitted', identity: 'checked', paidAt: [istEarly(addDays(D40, 35))] });
    // erased after joining ⇒ exactly one bucket, nameless.
    const erased = await put('erased', { joinedAt: istEarly(D10), identity: 'checked', paidAt: [istEarly(D10)], district: 'Patna' });
    await erase(client, erased.memberId);
    await enterAppScope(client, PARIWAR_A);

    const lines = await allLines(client, w);
    const by = (k: string): BroughtInMemberLine => lines.find((l) => l.attributionId === seeded[k])!;
    expect(lines).toHaveLength(Object.keys(seeded).length);
    expect(by('feeD30')).toMatchObject({ standing: 'meets_all', feeWithin30Days: true, firstContribution: false, feePaidOn: addDays(D40, 30) });
    expect(by('feeD31')).toMatchObject({ standing: 'can_no_longer_meet', feePaid: true, feeWithin30Days: false, feePaidOn: addDays(D40, 31) });
    expect(by('feeBefore')).toMatchObject({ standing: 'meets_all', feeWithin30Days: true, joinedOn: D10 });
    expect(by('feeLongBefore')).toMatchObject({ standing: 'meets_all', feeWithin30Days: true, feePaidOn: addDays(D10, -45) });
    expect(by('noFeeD30')).toMatchObject({ standing: 'can_still_meet', feePaid: false, feePaidOn: null });
    expect(by('noFeeD31')).toMatchObject({ standing: 'can_no_longer_meet', feePaid: false });
    expect(by('noIdentity')).toMatchObject({ standing: 'can_still_meet', identityChecked: false, feeWithin30Days: true });
    expect(by('noFeeYet')).toMatchObject({ standing: 'can_still_meet', identityChecked: true, feeWithin30Days: false });
    expect(by('identityLate')).toMatchObject({ standing: 'can_still_meet', feeWithin30Days: true, identityChecked: false });
    expect(by('lateFeeContrib')).toMatchObject({ standing: 'can_no_longer_meet', firstContribution: true });
    expect(by('reversedOnly')).toMatchObject({ standing: 'meets_all', firstContribution: false });
    expect(by('renewalOnly')).toMatchObject({ standing: 'can_no_longer_meet', feePaid: true, feePaidOn: addDays(D40, 35) });
    expect(by('erased')).toMatchObject({ standing: 'meets_all', nameCiphertext: null, district: 'Patna' });

    const c = (await summariseBroughtIn(client, { pariwarId: A })).workers.find((r) => r.fieldWorkerId === w)!.counts;
    expect(c.joined).toBe(13);
    expect(c.meetsAll + c.canStillMeet + c.canNoLongerMeet).toBe(c.joined); // the three PARTITION the joined
    expect(c).toMatchObject({ meetsAll: 5, canStillMeet: 4, canNoLongerMeet: 4, feeWithin30Days: 7 });
    // The status filter reads the SAME standing.
    for (const st of ['meets_all', 'can_still_meet', 'can_no_longer_meet'] as const) {
      expect((await allLines(client, w, st)).map((l) => l.attributionId).sort()).toEqual(lines.filter((l) => l.standing === st).map((l) => l.attributionId).sort());
    }

    // The SAME member, identity confirmed after D+30 ⇒ meets_all (⛔ deadline on the identity check — `-578` "not covered").
    await client.query('RESET ROLE');
    await client.query(`UPDATE member_kyc_profiles SET verification_strength = 'aadhaar_kyc' WHERE member_id = $1`, [late.memberId]);
    await enterAppScope(client, PARIWAR_A);
    expect((await allLines(client, w)).find((l) => l.attributionId === seeded['identityLate'])!.standing).toBe('meets_all');
  });

  it('AC2 / QE6 — joined members only, newest Submit first; a cursor for another status / worker or malformed ⇒ FieldWorkerCursorInvalidError; unknown worker ⇒ null; the head carries the code and the Pariwar name', async () => {
    const { client } = getTx();
    const today = await todayIst(client);
    const w = await worker(client, PARIWAR_A, '481520');
    const other = await worker(client, PARIWAR_A, '481521');
    await seedPerson(client, PARIWAR_A, { code: '481520' }); // not joined ⇒ no line
    for (const n of [1, 2, 3]) await seedPerson(client, PARIWAR_A, { code: '481520', joinedAt: istEarly(addDays(today, -n)), identity: 'checked' });
    await enterAppScope(client, PARIWAR_A);

    const p1 = (await pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: w, limit: 2 }))!;
    expect(p1.lines.map((l) => l.joinedOn)).toEqual([addDays(today, -1), addDays(today, -2)]);
    expect(p1.fieldWorkerCode).toBe('481520');
    const passport = await client.query<{ n: string }>(`SELECT display_name_en AS n FROM pariwar_passport WHERE pariwar_id = $1`, [PARIWAR_A]);
    expect(p1.pariwarName).toBe(passport.rows[0]?.n ?? PARIWAR_A);
    const p2 = (await pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: w, limit: 2, cursor: p1.nextCursor! }))!;
    expect(p2.lines.map((l) => l.joinedOn)).toEqual([addDays(today, -3)]);
    expect(p2.nextCursor).toBeNull();

    expect(await caught(() => pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: w, status: 'meets_all', cursor: p1.nextCursor! }))).toBeInstanceOf(FieldWorkerCursorInvalidError);
    expect(await caught(() => pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: other, cursor: p1.nextCursor! }))).toBeInstanceOf(FieldWorkerCursorInvalidError);
    expect(await caught(() => pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: w, cursor: 'not-a-cursor' }))).toBeInstanceOf(FieldWorkerCursorInvalidError);
    const bad = encodeBroughtInMembersCursor({ joinedOn: '2026-02-30', attributionId: randomUUID(), status: 'all', fieldWorkerId: w });
    expect(await caught(() => pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: w, cursor: bad }))).toBeInstanceOf(FieldWorkerCursorInvalidError);
    expect(await pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: toFieldWorkerId(randomUUID()) })).toBeNull();
    // A worker with no code (never allocated): the head says so.
    await client.query('RESET ROLE');
    const bare = await seedFieldWorker(client, PARIWAR_A);
    await enterAppScope(client, PARIWAR_A);
    expect((await pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: bare }))!.fieldWorkerCode).toBeNull();
  });

  it('the cursor codec round-trips and is strict', () => {
    const c = { joinedOn: '2026-12-01', attributionId: randomUUID(), status: 'can_still_meet' as const, fieldWorkerId: randomUUID() };
    expect(decodeBroughtInMembersCursor(encodeBroughtInMembersCursor(c))).toEqual(c);
    const raw = (o: unknown): string => Buffer.from(JSON.stringify(o), 'utf8').toString('base64url');
    expect(() => decodeBroughtInMembersCursor(raw({ a: c.attributionId, d: c.joinedOn, s: c.status, w: c.fieldWorkerId }))).toThrow(FieldWorkerCursorInvalidError);
    expect(() => decodeBroughtInMembersCursor(raw({ d: c.joinedOn, a: c.attributionId, s: 'paid', w: c.fieldWorkerId }))).toThrow(FieldWorkerCursorInvalidError);
    expect(() => decodeBroughtInMembersCursor(raw({ d: c.joinedOn, a: c.attributionId.toUpperCase(), s: c.status, w: c.fieldWorkerId }))).toThrow(FieldWorkerCursorInvalidError);
  });

  it('AC1 / RP3 — whole view: districts sum to the Pariwar; district view: ⛔ Pariwar totals / code_not_matched, X\'s row and workers only; a cursor page: all three null', async () => {
    const { client } = getTx();
    const today = await todayIst(client);
    const D = addDays(today, -3);
    const patna = [await worker(client, PARIWAR_A, '481530', 'Patna'), await worker(client, PARIWAR_A, '481531', 'Patna')];
    const gaya = await worker(client, PARIWAR_A, '481532', 'Gaya');
    const idle = await seedFieldWorker(client, PARIWAR_A, { district: 'Nalanda' }); // zero lines, no code
    for (const code of ['481530', '481530', '481531', '481532']) {
      await seedPerson(client, PARIWAR_A, { code, joinedAt: istEarly(D), identity: 'checked', paidAt: [istEarly(D)] });
    }
    await seedPerson(client, PARIWAR_A, { code: '000918' }); // unmatched
    await enterAppScope(client, PARIWAR_A);

    const whole = await summariseBroughtIn(client, { pariwarId: A });
    const sum = (k: keyof BroughtInCounts): number => whole.districts!.reduce((n, d) => n + d.counts[k], 0);
    for (const k of Object.keys(whole.pariwar!) as (keyof BroughtInCounts)[]) expect(sum(k), k).toBe(whole.pariwar![k]);
    expect(whole.pariwar!.meetsAll).toBe(4);
    expect(whole.codeNotMatched).toBe(1);
    expect(whole.workers.find((r) => r.fieldWorkerId === idle)!.counts.usedCode).toBe(0);
    expect(whole.districts!.map((d) => d.district)).toEqual(['Gaya', 'Nalanda', 'Patna']);

    const x = await summariseBroughtIn(client, { pariwarId: A, district: 'Patna' });
    expect(x.pariwar).toBeNull();
    expect(x.codeNotMatched).toBeNull();
    expect(x.districts).toEqual([{ district: 'Patna', counts: whole.districts!.find((d) => d.district === 'Patna')!.counts }]);
    expect(x.workers.map((r) => r.fieldWorkerId).sort()).toEqual([...patna].sort());
    expect(x.workers.map((r) => r.fieldWorkerId)).not.toContain(gaya);
    // byte-equal, ⛔ trimmed; a NUL ⇒ empty and ⛔ statement (the tx stays usable).
    expect((await summariseBroughtIn(client, { pariwarId: A, district: 'patna' })).workers).toEqual([]);
    expect(await summariseBroughtIn(client, { pariwarId: A, district: `Pat${String.fromCharCode(0)}na` })).toEqual({ pariwar: null, districts: [], codeNotMatched: null, workers: [], nextCursor: null });
    // An empty district still answers its own zero row.
    expect((await summariseBroughtIn(client, { pariwarId: A, district: 'Araria' })).districts).toEqual([
      { district: 'Araria', counts: expect.objectContaining({ usedCode: 0, joined: 0, meetsAll: 0 }) },
    ]);

    const p1 = await summariseBroughtIn(client, { pariwarId: A, limit: 2 });
    expect(p1.workers).toHaveLength(2);
    const p2 = await summariseBroughtIn(client, { pariwarId: A, limit: 2, cursor: p1.nextCursor! });
    expect(p2).toMatchObject({ pariwar: null, districts: null, codeNotMatched: null });
    expect(p2.workers).toHaveLength(2);
    expect(p2.nextCursor).toBeNull();
    expect(await caught(() => summariseBroughtIn(client, { pariwarId: A, cursor: 'x' }))).toBeInstanceOf(FieldWorkerCursorInvalidError);
  });

  it('QE13 — a worker who came back as a NEW record is two rows, each with its own code and counts (⛔ merged)', async () => {
    const { client } = getTx();
    const today = await todayIst(client);
    const before = await worker(client, PARIWAR_A, '481540');
    const again = toFieldWorkerId(randomUUID());
    await client.query("SET LOCAL app.field_worker_state_writer = 'on'");
    await client.query(
      `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                  registered_by_display, current_state, state_event_version, kyc_status, district, audit_id, previous_field_worker_id)
         VALUES ($1, $2, 'enc:v1:seed-name', 'enc:v1:seed-mobile', $3, $4, 'Seed Admin', 'pending_kyc', 1, 'pending', 'Patna', $5, $6)`,
      [again, PARIWAR_A, `seed-${randomUUID()}`, randomUUID(), randomUUID(), before],
    );
    await client.query("SET LOCAL app.field_worker_state_writer = 'off'");
    await seedCode(client, PARIWAR_A, '481541', { fieldWorkerId: again, allocatedAt: new Date(Date.now() - 86_400_000).toISOString() });
    await seedPerson(client, PARIWAR_A, { code: '481540', joinedAt: istEarly(addDays(today, -2)) });
    await seedPerson(client, PARIWAR_A, { code: '481541', joinedAt: istEarly(addDays(today, -1)) });
    await seedPerson(client, PARIWAR_A, { code: '481541' });
    await enterAppScope(client, PARIWAR_A);
    const s = await summariseBroughtIn(client, { pariwarId: A });
    expect(s.workers.find((r) => r.fieldWorkerId === before)!.counts).toMatchObject({ usedCode: 1, joined: 1 });
    expect(s.workers.find((r) => r.fieldWorkerId === again)!.counts).toMatchObject({ usedCode: 2, joined: 1 });
  });

  it('scope: a connection scoped to another Pariwar ⇒ AttributionPariwarScopeMismatchError (⛔ a statement)', async () => {
    const { client } = getTx();
    await enterAppScope(client, PARIWAR_B);
    expect(await caught(() => summariseBroughtIn(client, { pariwarId: A }))).toBeInstanceOf(AttributionPariwarScopeMismatchError);
    expect(await caught(() => pageBroughtInMembers(client, { pariwarId: A, fieldWorkerId: toFieldWorkerId(randomUUID()) }))).toBeInstanceOf(
      AttributionPariwarScopeMismatchError,
    );
    expect(await caught(() => summariseBroughtIn(client, { pariwarId: toPariwarId(PARIWAR_B), limit: 1.5 }))).toBeInstanceOf(RangeError);
  });

  // Story 13.3f (Task 0.4 (c)) — ONE 30-day window: for a joined line with no receipt, 13.4's standing is not `can_no_longer_meet` exactly
  // while the worker's own line still shows days left — for a person who is NOT removed: `-581` ends the countdown on the worker's line
  // only (a removed person has `feeDaysLeft: null` while the officers' standing is unchanged — deliberate; no removed fixture here). The code is allocated BEFORE every capture (13.4 I2), else the line drops into
  // `codeNotMatched` and the leg proves nothing.
  it('13.3f Task 0.4 (c) — LOCKSTEP: standing <> can_no_longer_meet ⇔ feeDaysLeft !== null, at D+29 / D+30 / D+31 (no receipt)', async () => {
    const { client } = getTx();
    const today = await todayIst(client);
    const w = await worker(client, PARIWAR_A, '481530');
    const people = [
      await seedPerson(client, PARIWAR_A, { code: '481530', joinedAt: istEarly(addDays(today, -29)), joinedType: 'member.joining_submitted', identity: 'checked' }),
      await seedPerson(client, PARIWAR_A, { code: '481530', joinedAt: istEarly(addDays(today, -30)), joinedType: 'member.joining_submitted', identity: 'checked' }),
      await seedPerson(client, PARIWAR_A, { code: '481530', joinedAt: istLate(addDays(today, -31)), joinedType: 'member.joining_submitted', identity: 'not_checked' }),
    ];
    await enterAppScope(client, PARIWAR_A);
    const officers = new Map((await allLines(client, w)).map((l) => [l.attributionId as string, l]));
    const worker13_3f = new Map((await pageAttributedForCode(client, { pariwarId: A, code: '481530' })).lines.map((l) => [l.attributionId as string, l]));
    const pairs = people.map((p) => ({
      standing: officers.get(p.attributionId)!.standing,
      daysLeft: worker13_3f.get(p.attributionId)!.feeDaysLeft,
    }));
    for (const x of pairs) expect(x.standing !== 'can_no_longer_meet').toBe(x.daysLeft !== null);
    // CONTROL — both sides of the edge are present.
    expect(pairs.map((x) => x.daysLeft)).toEqual([1, 0, null]);
    expect(pairs.map((x) => x.standing)).toEqual(['can_still_meet', 'can_still_meet', 'can_no_longer_meet']);
  });
});
