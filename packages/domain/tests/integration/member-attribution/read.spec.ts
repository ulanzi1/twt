// Story 13.3b (Task 1.4; AC1, AC3, AC4, AC5, AC9; I1–I4, I9; QB1, QB3, QB4, QB6) — the people page and the counts, live.
// Per-test ROLLBACK. Rows are seeded as the superuser, then the reads run as `twt_app` under the Pariwar's scope (RLS on).
// ⚠ `today` is read FROM THE DB, never `new Date()` (IST vs UTC — the window is the DB's IST day on the transaction-start clock), and
// every window boundary is found IN SQL (`d + 4 months` is monotone but not invertible at month ends, so the leg seeds the LAST start
// day whose name still shows and the day before it).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it, vi } from 'vitest';

import { FieldWorkerCursorInvalidError } from '../../../src/field-worker/errors.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { isKycIdentityVerified } from '../../../src/kyc/identity-verified.js';
import {
  countAttributedForCode,
  decodeAttributedCursor,
  encodeAttributedCursor,
  IDENTITY_CHECKED_SQL,
  pageAttributedForCode,
  type AttributedLine,
} from '../../../src/member-attribution/index.js';
import { memberStateMachine, type MemberLifecycleState } from '../../../src/member/state.js';
import { MEMBER_KYC_VERIFICATION_STRENGTHS } from '../../../src/schema/member_kyc_profiles.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope } from '../_helpers.js';

type Strength = (typeof MEMBER_KYC_VERIFICATION_STRENGTHS)[number];

interface Person {
  /** Code entry, a `timestamptz` LITERAL or SQL expression result text. Default: now. */
  readonly capturedAt?: string;
  readonly code: string;
  readonly state?: string;
  /** A KYC row (the identity step). */
  readonly kyc?: { strength?: Strength; trusteeVerified?: boolean; name?: string };
  /** The first joining event: its type and `occurred_at` (a `timestamptz` text). */
  readonly joined?: { type: 'member.vyawastha_shulk_paid' | 'member.joining_submitted'; at: string };
  /** Later events on the stream (e.g. a renewal), each `[type, from_state, at]`. */
  readonly later?: ReadonlyArray<readonly [string, string, string]>;
  readonly receipt?: boolean;
  readonly contribution?: 'none' | 'made' | 'reversed';
  /** A moderation TERMINATED overlay on the member's own stream — orthogonal to the lifecycle label (10.16–10.23; `members.state` is untouched). */
  readonly terminated?: boolean;
}

async function seedPerson(client: pg.PoolClient, p: string, o: Person): Promise<{ memberId: string; attributionId: string }> {
  const memberId = randomUUID();
  const attributionId = randomUUID();
  await client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, 1)`, [memberId, p, o.state ?? 'pending-fee']);
  await client.query(
    `INSERT INTO member_attribution (attribution_id, member_id, pariwar_id, attribution_source, captured_at) VALUES ($1, $2, $3, $4, coalesce($5::timestamptz, now()))`,
    [attributionId, memberId, p, o.code, o.capturedAt ?? null],
  );
  if (o.kyc) {
    await client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
         VALUES ($1, $2, $3, 'enc:v1:dob', $4, 'manual', $5)`,
      [memberId, p, o.kyc.name ?? `enc:v1:name-${memberId}`, o.kyc.strength ?? 'self_declared', o.kyc.trusteeVerified ?? false],
    );
  }
  let v = 1;
  await client.query(
    `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.signup_initiated', '{}', $2, $3)`,
    [memberId, v++, p],
  );
  if (o.joined) {
    await client.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
         VALUES ($1, $2, '{"from_state":"pending-fee","to_state":"lock-in"}', $3, $4, $5::timestamptz)`,
      [memberId, o.joined.type, v++, p, o.joined.at],
    );
  }
  for (const [type, from, at] of o.later ?? []) {
    await client.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at) VALUES ($1, $2, $3, $4, $5, $6::timestamptz)`,
      [memberId, type, JSON.stringify({ from_state: from, kind: 'renewal' }), v++, p, at],
    );
  }
  if (o.terminated) {
    await client.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.moderation.terminated', '{}', $2, $3)`,
      [memberId, v++, p],
    );
  }
  if (o.receipt) {
    await client.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
         VALUES ($1, $2, $3, $4, 110, 'upi_intent', now() + interval '1 year')`,
      [memberId, p, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`],
    );
  }
  if (o.contribution !== undefined && o.contribution !== 'none') {
    await client.query(
      `INSERT INTO member_contribution_ledger (confirmed_event_id, pariwar_id, member_id, pool_id, confirmed_at, reversed_at)
         VALUES ($1, $2, $3, $4, now(), $5)`,
      [randomUUID(), p, memberId, randomUUID(), o.contribution === 'reversed' ? new Date() : null],
    );
  }
  return { memberId, attributionId };
}

/**
 * An erasure, as the projector leaves it (the guard needs the writer flag). The new state is what the REAL reducer gives
 * `member.rtbf_anonymized` from `from` — ⛔ a typed literal (code review 2026-12-08: F6's "`anonymized` covers BOTH erasure routes" is then
 * asserted against the reducer, not assumed): `withdrawn` is the member's own request, any other label is where the off-portal route
 * under a TERMINATED overlay starts. ⚠ The reducer is unconditional — both calls are the same transition — and legality
 * (`resolveRtbfLegality`, `anonymizeMember`) is NOT exercised: the routes are asserted at the STATE level, which is all this read keys on.
 * The KYC name → a sentinel.
 */
async function erase(client: pg.PoolClient, memberId: string, from: MemberLifecycleState = 'withdrawn'): Promise<void> {
  const after = memberStateMachine.step(from, { type: 'member.rtbf_anonymized', payload: {} });
  expect(after).toBe('anonymized');
  await client.query(`SET LOCAL app.member_state_writer = 'on'`);
  await client.query(`UPDATE members SET state = $2, state_event_version = state_event_version + 1 WHERE member_id = $1`, [memberId, after]);
  await client.query(`SET LOCAL app.member_state_writer = 'off'`);
  await client.query(`UPDATE member_kyc_profiles SET name_ciphertext = 'enc:v1:sentinel' WHERE member_id = $1`, [memberId]);
}

async function sqlText(client: pg.PoolClient, expr: string): Promise<string> {
  return (await client.query<{ v: string }>(`SELECT (${expr})::text AS v`)).rows[0]!.v;
}

/** The start day (IST) whose name is shown TODAY for the last time, and the day before (gone) — found in SQL. */
async function windowEdges(client: pg.PoolClient): Promise<{ lastShown: string; firstGone: string }> {
  const r = await client.query<{ shown: string; gone: string }>(
    `WITH t AS (SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS today),
          c AS (SELECT d::date AS d FROM t, generate_series(t.today - 200, t.today, interval '1 day') d)
     SELECT (SELECT min(d) FROM c, t WHERE t.today < c.d + make_interval(months => 4))::text AS shown,
            (SELECT max(d) FROM c, t WHERE t.today >= c.d + make_interval(months => 4))::text AS gone`,
  );
  return { lastShown: r.rows[0]!.shown, firstGone: r.rows[0]!.gone };
}

/** Noon IST on a `YYYY-MM-DD` day, as a timestamptz literal. */
const istNoon = (day: string): string => `${day} 12:00:00+05:30`;

async function asApp(client: pg.PoolClient, p: string): Promise<void> {
  await enterAppScope(client, p);
}

async function walk(client: pg.PoolClient, p: string, code: string, limit?: number): Promise<AttributedLine[]> {
  const out: AttributedLine[] = [];
  let cursor: string | null = null;
  let pages = 0;
  do {
    const page = await pageAttributedForCode(client, { pariwarId: toPariwarId(p), code, ...(cursor === null ? {} : { cursor }), ...(limit === undefined ? {} : { limit }) });
    out.push(...page.lines);
    cursor = page.nextCursor;
    if (++pages > 100) throw new Error('runaway cursor');
  } while (cursor !== null);
  return out;
}

describe.skipIf(!hasDatabase)('Story 13.3b — pageAttributedForCode / countAttributedForCode (live)', () => {
  setupLiveDb();

  it('I1 / AC9: lines are this code in this Pariwar only, newest code entry first, ties by id; the cursor walks each line once', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const other = randomUUID();
    const code = '482913';
    const tied = '2026-11-01 09:00:00.000001+00';
    const ids: string[] = [];
    for (let i = 0; i < 4; i += 1) ids.push((await seedPerson(client, p, { code, capturedAt: tied })).attributionId);
    for (let i = 0; i < 3; i += 1) ids.push((await seedPerson(client, p, { code, capturedAt: `2026-11-0${2 + i} 09:00:00+00` })).attributionId);
    await seedPerson(client, p, { code: '111222' }); // another code, same Pariwar
    await seedPerson(client, other, { code }); // the same code, another Pariwar
    await asApp(client, p);
    const walked = (await walk(client, p, code, 2)).map((l) => l.attributionId);
    expect(walked).toEqual([...ids.slice(4).reverse(), ...ids.slice(0, 4).sort().reverse()]);
    expect(new Set(walked).size).toBe(7);
    // Default and ceiling 25.
    expect((await pageAttributedForCode(client, { pariwarId: toPariwarId(p), code, limit: 500 })).lines).toHaveLength(7);
    await expect(pageAttributedForCode(client, { pariwarId: toPariwarId(p), code, limit: 1.5 })).rejects.toBeInstanceOf(RangeError);
  });

  it('the scope: a connection scoped to another Pariwar is refused before any read', async () => {
    const { client } = getTx();
    const p = randomUUID();
    await asApp(client, randomUUID());
    await expect(pageAttributedForCode(client, { pariwarId: toPariwarId(p), code: '123456' })).rejects.toThrow(/scoped to/);
    await expect(countAttributedForCode(client, { pariwarId: toPariwarId(p), code: '123456' })).rejects.toThrow(/scoped to/);
  });

  it('AC3 / QB3 / QB6: the three steps from the data — before identity; DigiLocker before Submit; fee-optional Submit; a payer; a reversed contribution; paid but not Submitted; a renewal ignored', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700001';
    const today = await sqlText(client, `(now() AT TIME ZONE 'Asia/Kolkata')::date`);
    const at = (s: string) => `2026-11-${s} 09:00:00+00`;
    const before = await seedPerson(client, p, { code, capturedAt: at('01') });
    const digi = await seedPerson(client, p, { code, capturedAt: at('02'), kyc: { strength: 'aadhaar_kyc' } });
    const optional = await seedPerson(client, p, { code, capturedAt: at('03'), kyc: {}, joined: { type: 'member.joining_submitted', at: istNoon(today) } });
    const payer = await seedPerson(client, p, {
      code,
      capturedAt: at('04'),
      kyc: { strength: 'self_declared', trusteeVerified: true },
      joined: { type: 'member.vyawastha_shulk_paid', at: istNoon(today) },
      receipt: true,
      contribution: 'made',
    });
    const reversed = await seedPerson(client, p, { code, capturedAt: at('05'), kyc: {}, joined: { type: 'member.vyawastha_shulk_paid', at: istNoon(today) }, receipt: true, contribution: 'reversed' });
    const paidNotSubmitted = await seedPerson(client, p, { code, capturedAt: at('06'), kyc: {}, receipt: true });
    const renewed = await seedPerson(client, p, {
      code,
      capturedAt: at('07'),
      kyc: {},
      joined: { type: 'member.vyawastha_shulk_paid', at: '2026-11-10 09:00:00+05:30' },
      later: [['member.vyawastha_shulk_paid', 'active-in-grace', istNoon(today)]],
      receipt: true,
    });
    await asApp(client, p);
    const lines = new Map((await walk(client, p, code)).map((l) => [l.attributionId, l]));
    const pick = (x: { attributionId: string }) => lines.get(x.attributionId as never)!;
    expect(pick(before)).toMatchObject({ nameCiphertext: null, joinedOn: null, identityChecked: false, fee: 'not_paid', firstContribution: false });
    expect(pick(digi)).toMatchObject({ joinedOn: null, identityChecked: true, fee: 'not_paid', firstContribution: false });
    expect(pick(digi).nameCiphertext).toMatch(/^enc:v1:name-/);
    expect(pick(optional)).toMatchObject({ joinedOn: today, identityChecked: false, fee: 'not_paid_optional', firstContribution: false });
    expect(pick(payer)).toMatchObject({ joinedOn: today, identityChecked: true, fee: 'paid', firstContribution: true });
    expect(pick(reversed)).toMatchObject({ fee: 'paid', firstContribution: false });
    // `-564` Q2 A — a receipt and NO joining event: "Fee: paid", no join day.
    expect(pick(paidNotSubmitted)).toMatchObject({ fee: 'paid', joinedOn: null });
    // A renewal `member.vyawastha_shulk_paid` (another from_state) never moves the join day.
    expect(pick(renewed).joinedOn).toBe('2026-11-10');
    // Every line has exactly the six fields (I2) — ⛔ a member id, a timestamp, a state, a strength.
    for (const l of lines.values()) {
      expect(Object.keys(l).sort()).toEqual(['attributionId', 'fee', 'firstContribution', 'identityChecked', 'joinedOn', 'nameCiphertext']);
    }
  });

  it('AC3: the fee-optional Submit stays not_paid_optional whatever the switch says now (the recorded event decides — I4)', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700002';
    const today = await sqlText(client, `(now() AT TIME ZONE 'Asia/Kolkata')::date`);
    const optional = await seedPerson(client, p, { code, joined: { type: 'member.joining_submitted', at: istNoon(today) } });
    // The switch turned ON in this Pariwar after that Submit (a Pariwar-scoped version at `full`).
    await client.query(
      `INSERT INTO feature_flag_versions (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
         VALUES ('joining_fee_required', $1, 2, '{"clauses":[]}'::jsonb, 'full', false, 'solo-builder', '2027-12-31', now() - interval '1 minute', NULL, 'test')`,
      [p],
    );
    await asApp(client, p);
    const [line] = await walk(client, p, code);
    expect(line).toMatchObject({ attributionId: optional.attributionId, fee: 'not_paid_optional' });
  });

  it('AC4 / QB4: after Submit — the name on the last day of the window, gone the next start day; no KYC row ⇒ no name', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700003';
    const { lastShown, firstGone } = await windowEdges(client);
    const shown = await seedPerson(client, p, { code, capturedAt: istNoon(firstGone), kyc: {}, joined: { type: 'member.joining_submitted', at: istNoon(lastShown) } });
    const gone = await seedPerson(client, p, { code, capturedAt: istNoon(firstGone), kyc: {}, joined: { type: 'member.joining_submitted', at: istNoon(firstGone) } });
    const noKyc = await seedPerson(client, p, { code, joined: { type: 'member.joining_submitted', at: istNoon(lastShown) } });
    await asApp(client, p);
    const lines = new Map((await walk(client, p, code)).map((l) => [l.attributionId, l]));
    expect(lines.get(shown.attributionId as never)!.nameCiphertext).toMatch(/^enc:v1:name-/);
    expect(lines.get(shown.attributionId as never)!.joinedOn).toBe(lastShown);
    expect(lines.get(gone.attributionId as never)!.nameCiphertext).toBeNull();
    expect(lines.get(gone.attributionId as never)!.joinedOn).toBe(firstGone);
    expect(lines.get(noKyc.attributionId as never)!.nameCiphertext).toBeNull();
  });

  it('AC4: before Submit — the same edges from the code-entry day; Submit inside the code-entry window moves the line to the Submit window', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700004';
    const { lastShown, firstGone } = await windowEdges(client);
    const today = await sqlText(client, `(now() AT TIME ZONE 'Asia/Kolkata')::date`);
    const shown = await seedPerson(client, p, { code, capturedAt: istNoon(lastShown), kyc: {} });
    const gone = await seedPerson(client, p, { code, capturedAt: istNoon(firstGone), kyc: {} });
    // Code entered long ago (its window closed), Submit today ⇒ the Submit window decides: the name shows.
    const moved = await seedPerson(client, p, { code, capturedAt: istNoon(firstGone), kyc: {}, joined: { type: 'member.joining_submitted', at: istNoon(today) } });
    await asApp(client, p);
    const lines = new Map((await walk(client, p, code)).map((l) => [l.attributionId, l]));
    expect(lines.get(shown.attributionId as never)!.nameCiphertext).not.toBeNull();
    expect(lines.get(gone.attributionId as never)!.nameCiphertext).toBeNull();
    expect(lines.get(moved.attributionId as never)!.nameCiphertext).not.toBeNull();
  });

  it('QB4: the month-end clamp the window relies on — a start on 31 Oct ends ON 28 Feb (the name shows through 27 Feb)', async () => {
    const { client } = getTx();
    const end = await sqlText(client, `date '2026-10-31' + make_interval(months => 4)`);
    expect(end).toBe('2027-02-28 00:00:00');
    const r = await client.query<{ a: boolean; b: boolean }>(
      `SELECT date '2027-02-27' < date '2026-10-31' + make_interval(months => 4) AS a, date '2027-02-28' < date '2026-10-31' + make_interval(months => 4) AS b`,
    );
    expect(r.rows[0]).toEqual({ a: true, b: false });
  });

  it('AC5 / QB1 / `-564` Q1 B: erased before Submit ⇒ in no page and no count; erased after joining ⇒ listed, counted, NO name even in its window; a withdrawn member listed', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700005';
    const today = await sqlText(client, `(now() AT TIME ZONE 'Asia/Kolkata')::date`);
    const erasedEarly = await seedPerson(client, p, { code, kyc: { strength: 'aadhaar_kyc' }, receipt: true });
    const erasedJoined = await seedPerson(client, p, {
      code,
      kyc: { strength: 'aadhaar_kyc' },
      joined: { type: 'member.vyawastha_shulk_paid', at: istNoon(today) },
      receipt: true,
      contribution: 'made',
    });
    const withdrawn = await seedPerson(client, p, { code, state: 'withdrawn', kyc: {}, joined: { type: 'member.joining_submitted', at: istNoon(today) } });
    const kept = await seedPerson(client, p, { code, kyc: {} });
    await erase(client, erasedEarly.memberId);
    await erase(client, erasedJoined.memberId);
    await asApp(client, p);
    const lines = await walk(client, p, code);
    const byId = new Map(lines.map((l) => [l.attributionId, l]));
    expect(byId.has(erasedEarly.attributionId as never)).toBe(false);
    expect(byId.get(erasedJoined.attributionId as never)).toEqual({
      attributionId: erasedJoined.attributionId,
      nameCiphertext: null,
      joinedOn: today,
      identityChecked: true,
      fee: 'paid',
      firstContribution: true,
    });
    expect(byId.get(withdrawn.attributionId as never)!.nameCiphertext).not.toBeNull();
    expect(byId.has(kept.attributionId as never)).toBe(true);
    expect(await countAttributedForCode(client, { pariwarId: toPariwarId(p), code })).toEqual({ usedCode: 3, identityChecked: 1, feePaid: 1, firstContribution: 1 });
  });

  // Code review 2026-12-08 (AC5; checklist family 10) — the first pass's title claimed a terminated-overlay leg it did not have. Here: a
  // joined person erased from `withdrawn` (the member's own request) or from `lock-in` under a TERMINATED overlay (the off-portal route —
  // the lifecycle label is whatever it was) is listed, counted, nameless. ⚠ Asserted at the STATE level: the real reducer maps both to
  // `anonymized` (`erase`), and nothing here runs `anonymizeMember` or the legality predicate. A terminated overlay on its own hides
  // nothing — the seeded `member.moderation.terminated` event is read by nothing in this route, so that leg fails only if someone adds
  // overlay logic to the read (which is the regression it guards).
  it('AC5 (review): a joined person erased from `withdrawn` or from a terminated member’s label (the reducer sends both to `anonymized`) is listed, counted and nameless; a terminated overlay alone hides nothing', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700013';
    const today = await sqlText(client, `(now() AT TIME ZONE 'Asia/Kolkata')::date`);
    const at = istNoon(today);
    const viaWithdrawn = await seedPerson(client, p, { code, state: 'withdrawn', kyc: {}, joined: { type: 'member.joining_submitted', at } });
    const viaTerminated = await seedPerson(client, p, { code, state: 'lock-in', terminated: true, kyc: {}, joined: { type: 'member.vyawastha_shulk_paid', at }, receipt: true });
    const terminatedOnly = await seedPerson(client, p, { code, state: 'lock-in', terminated: true, kyc: {}, joined: { type: 'member.joining_submitted', at } });
    await erase(client, viaWithdrawn.memberId, 'withdrawn');
    await erase(client, viaTerminated.memberId, 'lock-in');
    await asApp(client, p);
    const byId = new Map((await walk(client, p, code)).map((l) => [l.attributionId, l]));
    expect(byId.get(viaWithdrawn.attributionId as never)).toMatchObject({ nameCiphertext: null, joinedOn: today, fee: 'not_paid_optional' });
    expect(byId.get(viaTerminated.attributionId as never)).toMatchObject({ nameCiphertext: null, joinedOn: today, fee: 'paid' });
    expect(byId.get(terminatedOnly.attributionId as never)!.nameCiphertext).not.toBeNull();
    expect(byId.size).toBe(3);
    expect(await countAttributedForCode(client, { pariwarId: toPariwarId(p), code })).toMatchObject({ usedCode: 3, feePaid: 1 });
  });

  it('AC2 / TR1: a cursor anchor that is not this code’s (another code, another Pariwar, unknown) is the SAME error as a malformed one; an anchor erased between pages stays valid', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700006';
    const a = await seedPerson(client, p, { code, capturedAt: '2026-11-03 09:00:00+00' });
    const b = await seedPerson(client, p, { code, capturedAt: '2026-11-02 09:00:00+00' });
    const c = await seedPerson(client, p, { code, capturedAt: '2026-11-01 09:00:00+00' });
    const foreignCode = await seedPerson(client, p, { code: '700007' });
    const foreignPariwar = await seedPerson(client, randomUUID(), { code });
    await asApp(client, p);
    const P = toPariwarId(p);
    for (const anchor of [foreignCode.attributionId, foreignPariwar.attributionId, randomUUID()]) {
      await expect(pageAttributedForCode(client, { pariwarId: P, code, cursor: encodeAttributedCursor(anchor as never) })).rejects.toBeInstanceOf(FieldWorkerCursorInvalidError);
    }
    await expect(pageAttributedForCode(client, { pariwarId: P, code, cursor: 'not a cursor' })).rejects.toBeInstanceOf(FieldWorkerCursorInvalidError);
    const first = await pageAttributedForCode(client, { pariwarId: P, code, limit: 1 });
    expect(first.lines.map((l) => l.attributionId)).toEqual([a.attributionId]);
    // The anchor (a, not Submitted) is erased between pages: it leaves the list, its cursor still walks on.
    await client.query('RESET ROLE');
    await erase(client, a.memberId);
    await asApp(client, p);
    const next = await pageAttributedForCode(client, { pariwarId: P, code, cursor: first.nextCursor! });
    expect(next.lines.map((l) => l.attributionId)).toEqual([b.attributionId, c.attributionId]);
    expect(next.nextCursor).toBeNull();
  });

  it('I9: the counts equal a full walk of the page (lockstep) — before Submit included; no code rows ⇒ zeros', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700008';
    const today = await sqlText(client, `(now() AT TIME ZONE 'Asia/Kolkata')::date`);
    const shapes: Person[] = [
      { code },
      { code, kyc: { strength: 'aadhaar_kyc' } },
      { code, kyc: { strength: 'documents_uploaded', trusteeVerified: true }, joined: { type: 'member.joining_submitted', at: istNoon(today) } },
      { code, kyc: {}, receipt: true },
      { code, kyc: {}, joined: { type: 'member.vyawastha_shulk_paid', at: istNoon(today) }, receipt: true, contribution: 'made' },
      { code, kyc: { strength: 'unverified', trusteeVerified: false }, contribution: 'reversed' },
    ];
    for (let i = 0; i < 30; i += 1) await seedPerson(client, p, shapes[i % shapes.length]!);
    await asApp(client, p);
    const lines = await walk(client, p, code);
    expect(lines).toHaveLength(30);
    expect(await countAttributedForCode(client, { pariwarId: toPariwarId(p), code })).toEqual({
      usedCode: lines.length,
      identityChecked: lines.filter((l) => l.identityChecked).length,
      feePaid: lines.filter((l) => l.fee === 'paid').length,
      firstContribution: lines.filter((l) => l.firstContribution).length,
    });
    expect(await countAttributedForCode(client, { pariwarId: toPariwarId(p), code: '999999' })).toEqual({ usedCode: 0, identityChecked: 0, feePaid: 0, firstContribution: 0 });
  });

  it('I9 / F7 — LOCKSTEP: the counts’ SQL "identity checked" ⇔ isKycIdentityVerified over every strength × trusteeVerified, and no row', async () => {
    const { client } = getTx();
    const cases: Array<{ strength: Strength | null; tv: boolean | null }> = [{ strength: null, tv: null }];
    for (const strength of MEMBER_KYC_VERIFICATION_STRENGTHS) for (const tv of [false, true]) cases.push({ strength, tv });
    for (const c of cases) {
      const r = await client.query<{ v: boolean }>(
        `SELECT ${IDENTITY_CHECKED_SQL} AS v FROM (SELECT $1::member_kyc_verification_strength AS verification_strength, $2::boolean AS trustee_verified, $3::uuid AS member_id) k`,
        [c.strength, c.tv, c.strength === null ? null : randomUUID()],
      );
      const expected = isKycIdentityVerified(c.strength === null ? null : { verificationStrength: c.strength, trusteeVerified: c.tv === true });
      expect({ ...c, v: r.rows[0]!.v }).toEqual({ ...c, v: expected });
    }
  });

  // Code review round 4 — the title used to say "the page and the counts"; only the two PAGE statements are captured and planned (the spy
  // keeps SQL with the keyset ORDER BY). AC1 asks for the page query; the counts' plan is not asserted here (its time is 13.3b-CR-O3).
  it('AC1: the page (page 1 and a cursor page) is served by member_attribution_pariwar_source_idx — Index Cond on both leading columns, no Sort (≥ 600 rows a code, 12,000 in other Pariwars, ANALYZE first)', async () => {
    const { client } = getTx();
    const p = randomUUID();
    const code = '700009';
    // 650 lines for the code and 650 for other codes in the same Pariwar (set-based seeding).
    await client.query(
      `WITH m AS (INSERT INTO members (member_id, pariwar_id, state, state_event_version)
                    SELECT gen_random_uuid(), $1, 'pending-fee', 1 FROM generate_series(1, 1300) RETURNING member_id),
            n AS (SELECT member_id, row_number() OVER () AS i FROM m)
       INSERT INTO member_attribution (member_id, pariwar_id, attribution_source, captured_at)
       SELECT member_id, $1, CASE WHEN i <= 650 THEN $2 ELSE lpad((100000 + i)::text, 6, '0') END, now() - (i || ' minutes')::interval FROM n`,
      [p, code],
    );
    // …and 12,000 more across 40 other Pariwars (a production table holds every Pariwar's people; a fresh one only this test's).
    await client.query(
      `WITH m AS (INSERT INTO members (member_id, pariwar_id, state, state_event_version)
                    SELECT gen_random_uuid(), ('00000000-0000-4000-8000-' || lpad((i % 40)::text, 12, '0'))::uuid, 'active', 1
                      FROM generate_series(1, 12000) i RETURNING member_id, pariwar_id)
       INSERT INTO member_attribution (member_id, pariwar_id, attribution_source, captured_at)
       SELECT member_id, pariwar_id, lpad((100000 + (random() * 899999)::int)::text, 6, '0'), now() - (random() * 1000 || ' hours')::interval FROM m`,
    );
    await client.query('ANALYZE member_attribution');
    await client.query('ANALYZE members');
    await asApp(client, p);
    // Capture the keyset statement AS THE READ RUNS IT (first page, then a cursor page), and plan exactly that text with its params.
    const captured: Array<{ text: string; values: unknown[] }> = [];
    const original = client.query.bind(client) as (text: string, values?: unknown[]) => Promise<pg.QueryResult>;
    const spy = vi.spyOn(client, 'query').mockImplementation(((text: string, values?: unknown[]) => {
      if (typeof text === 'string' && text.includes('ORDER BY ma.captured_at DESC')) captured.push({ text, values: values ?? [] });
      return original(text, values);
    }) as never);
    try {
      const first = await pageAttributedForCode(client, { pariwarId: toPariwarId(p), code });
      expect(first.lines).toHaveLength(25);
      expect(decodeAttributedCursor(first.nextCursor!)).toBe(first.lines[24]!.attributionId);
      const second = await pageAttributedForCode(client, { pariwarId: toPariwarId(p), code, cursor: first.nextCursor! });
      expect(second.lines).toHaveLength(25);
    } finally {
      spy.mockRestore();
    }
    expect(captured).toHaveLength(2);
    expect(captured[1]!.text).toContain('(ma.captured_at, ma.attribution_id) <');
    for (const s of captured) {
      const plan = (await client.query<{ 'QUERY PLAN': string }>(`EXPLAIN ${s.text}`, s.values)).rows.map((r) => r['QUERY PLAN']).join('\n');
      expect(plan, plan).toContain('member_attribution_pariwar_source_idx');
      expect(plan, plan).toMatch(/Index Cond: \(\(pariwar_id = \$1\) AND \(attribution_source = \$2\)|Index Cond: \(\(pariwar_id = '[0-9a-f-]+'::uuid\) AND \(attribution_source = '700009'::text\)/);
      expect(plan, plan).not.toMatch(/\bSort\b/);
    }
    // Its own budget: the seed (13,300 rows), two ANALYZEs and two EXPLAINs ran 0.8 s for the whole file locally but exceeded vitest's
    // 5 s default on a loaded CI runner — `main`'s run 48053106288 (the 13.3b landing, 2026-12-08) failed here on attempt 1 with
    // "Test timed out in 5000ms". The domain package sets no `testTimeout`; the house per-test form is the third argument.
  }, 60_000);
});
