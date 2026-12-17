// Story 14.6 (Task 4, Task 5.2; AC2, AC3, AC4, AC5, AC6, AC9) — the FR-100 back-prove against a LIVE database. Seeded members COMMIT
// (`seedMembershipYearMember` runs on a pool), each in a FRESH Pariwar; every target is far in the past (settled — ⛔ the machine clock
// decides nothing: the only "now" is read from the DB, [[project_ist_vs_utc_test_date_window]]).
//
//   · THE CORPUS × TARGET SWEEP against a HAND-COMPUTED oracle (the instants below are literals — ⛔ computed by the code under test);
//     ≥ 3 sequential calls each, byte-identical; the same answer as `getMembershipYear` (a cheap pass-through leg, ⛔ the proof);
//   · 100 concurrent calls over a dedicated pool of 8 connections, byte-identical; a later append changes no settled answer; tied
//     receipts inserted in REVERSE id order still order by id; two lock-ins with a tied `occurred_at` — the lower version is named;
//   · DL9: a row stamped within the target's millisecond is INCLUDED (AC9's one deliberate change), for `getMembershipYear` too;
//   · the RACE leg (DL4′): the hazard is real (control), and the settle line refuses it (fence);
//   · refusals: member_not_found in its three shapes (twt_app AND superuser), the settle boundary, invalid targets;
//   · RTBF (AC6): pins what is BUILT — a tripwire an OQ-17 ruling may change;
//   · AC3 (d): the SQL the function issues touches ONLY the four allowed tables (+ a negative control);
//   · AC3 (a) / (b) and DL8 (i): the schema tripwire (+ a positive control), the receipt column pin, the live grants.

import { randomUUID } from 'node:crypto';

import { drizzle } from 'drizzle-orm/node-postgres';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { canonicalJsonStringify } from '../../../src/canonical-json.js';
import { type Db, createDb, setPariwarScope, withPariwarScope } from '../../../src/db.js';
import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import {
  type BackProveProved,
  type BackProveReason,
  type BackProveResult,
  anonymizeMember,
  deriveBackProof,
  getMembershipYear,
  projectMemberState,
  readMembershipYearInputs,
  wasVyawasthaShulkPaidOn,
} from '../../../src/member/index.js';
import * as schema from '../../../src/schema/index.js';
import { type MembershipYearSeedOptions, seedMembershipYearMember, shiftMemberHistory } from '../../../src/test-utils/membership-year-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

// ── The hand oracle's instants (A = J for every DigiLocker joiner: V defaults to J − 1 day) ─────────────────────────────────────────
const J = '2022-05-15T10:00:00.000Z';
const G1 = '2023-05-15T10:00:00.000Z';
const G2 = '2024-05-15T10:00:00.000Z';
const G3 = '2025-05-15T10:00:00.000Z';
const d = (iso: string): Date => new Date(iso);

type Row = readonly [target: string, reason: BackProveReason, paidThrough: string | null];
interface Case {
  readonly name: string;
  readonly seed: Omit<MembershipYearSeedOptions, 'pariwarId'>;
  /** Raw writes after the seed (superuser; triggers off where it says so). */
  readonly after?: (pool: pg.Pool, memberId: string, pariwarId: string) => Promise<void>;
  readonly rows: readonly Row[];
}

const CORPUS: readonly Case[] = [
  {
    name: 'no payment ("Continue without paying")',
    seed: { joinedAt: d(J), payments: [], joining: 'submitted' },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null],
      ['2022-06-14T10:00:00.000Z', 'no_payment_by_target', null],
      ['2023-05-25T10:00:00.000Z', 'no_payment_by_target', null],
    ],
  },
  {
    name: 'paid, identity never confirmed',
    seed: { joinedAt: d(J), payments: [d(J)], identityVerifiedAt: null },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null],
      [J, 'payment_without_anchor', null],
      ['2023-05-25T10:00:00.000Z', 'payment_without_anchor', null],
    ],
  },
  {
    name: 'confirmed, then paid three days after lock-in',
    seed: { joinedAt: d(J), payments: [d('2022-05-18T10:00:00.000Z')], joining: 'submitted' },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null], // CR1 (AC4): before the join
      ['2022-05-16T10:00:00.000Z', 'no_payment_by_target', null],
      ['2022-05-18T09:59:59.999Z', 'no_payment_by_target', null],
      ['2022-05-18T10:00:00.000Z', 'in_paid_year', G1],
      ['2023-05-15T09:59:59.999Z', 'in_paid_year', G1],
      [G1, 'after_paid_year', G1],
      ['2023-06-24T10:00:00.000Z', 'after_paid_year', G1], // a day of what would be grace — ⛔ judged
    ],
  },
  {
    name: 'prepaid twice (three payments in year 1)',
    seed: { joinedAt: d(J), payments: [d(J), d('2022-05-25T10:00:00.000Z'), d('2022-06-04T10:00:00.000Z')] },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null],
      [J, 'in_paid_year', G1],
      ['2022-05-20T10:00:00.000Z', 'in_paid_year', G1],
      ['2022-05-25T10:00:00.000Z', 'in_paid_year', G2],
      ['2022-06-09T10:00:00.000Z', 'in_paid_year', G3],
      ['2024-06-14T10:00:00.000Z', 'in_paid_year', G3],
      ['2025-05-15T09:59:59.999Z', 'in_paid_year', G3],
      [G3, 'after_paid_year', G3],
      ['2025-06-25T10:00:00.000Z', 'after_paid_year', G3], // CR1 (AC4): a day of the grace after the last prepaid year — ⛔ judged
    ],
  },
  {
    name: 'paid in grace (30 days after G1)',
    seed: { joinedAt: d(J), payments: [d(J), d('2023-06-14T10:00:00.000Z')] },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null], // CR1 (AC4): before the join
      ['2023-05-25T10:00:00.000Z', 'after_paid_year', G1],
      ['2023-06-14T09:59:59.999Z', 'after_paid_year', G1],
      ['2023-06-14T10:00:00.000Z', 'in_paid_year', G2],
      ['2024-05-15T09:59:59.999Z', 'in_paid_year', G2],
      [G2, 'after_paid_year', G2],
    ],
  },
  {
    name: 'paid after a lapse (year 2 unpaid; the payment in year 3 pays year 3 — Q3 A)',
    seed: { joinedAt: d(J), payments: [d(J), d('2024-06-14T10:00:00.000Z')] },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null], // CR1 (AC4): before the join
      ['2023-06-24T10:00:00.000Z', 'after_paid_year', G1], // CR1 (AC4): a day of year 1's grace — ⛔ judged
      ['2023-12-01T10:00:00.000Z', 'after_paid_year', G1],
      ['2024-06-14T09:59:59.999Z', 'after_paid_year', G1],
      ['2024-06-14T10:00:00.000Z', 'in_paid_year', G3],
      [G3, 'after_paid_year', G3],
    ],
  },
  {
    name: "a payer's Confirm with the fee OPTIONAL (joining_submitted + a receipt — F1 (ii))",
    seed: { joinedAt: d(J), payments: [d(J)], joining: 'submitted' },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null], // CR1 (AC4): J − 1 ms — the first payment's boundary, before and at
      [J, 'in_paid_year', G1],
      ['2022-06-14T10:00:00.000Z', 'in_paid_year', G1],
      [G1, 'after_paid_year', G1],
      ['2023-06-24T10:00:00.000Z', 'after_paid_year', G1], // CR1 (AC4): a day of the grace — ⛔ judged
    ],
  },
  {
    name: 'two receipts on the SAME instant, inserted in REVERSE id order',
    seed: { joinedAt: d(J), payments: [], joining: 'submitted' },
    after: async (pool, memberId, pariwarId) => {
      // Explicit ids, per member (a re-run on a shared database never collides): the HIGHER id is inserted FIRST.
      for (const prefix of ['ffffffff', '00000000']) {
        await pool.query(
          `INSERT INTO vyawastha_shulk_receipts (receipt_id, member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
           VALUES ($1, $2, $3, $4, lpad(floor(random() * 1e12)::bigint::text, 12, '0'), 110, 'upi_intent', $5, $5::timestamptz + interval '1 year')`,
          [prefix + memberId.slice(8), memberId, pariwarId, `tie-${randomUUID()}`, '2022-05-16T10:00:00.000Z'],
        );
      }
    },
    rows: [
      ['2022-05-16T09:59:59.999Z', 'no_payment_by_target', null],
      ['2022-05-16T10:00:00.000Z', 'in_paid_year', G2],
      [G2, 'after_paid_year', G2],
      ['2024-06-24T10:00:00.000Z', 'after_paid_year', G2], // CR1 (AC4): a day of the grace — ⛔ judged
    ],
  },
  {
    name: 'two member.lock_in_entered rows with a TIED occurred_at',
    seed: { joinedAt: d(J), payments: [d(J)], state: 'lock-in' },
    after: async (pool, memberId, pariwarId) => {
      await withPariwarScope(pool, pariwarId, async (_tx, client) => {
        await projectMemberState(client, {
          memberId: toMemberId(memberId),
          pariwarId: toPariwarId(pariwarId),
          eventType: 'member.lock_in_entered',
          actorId: memberId,
          payload: { from_state: 'lock-in', to_state: 'lock-in', trigger: 'lock_in_entered', actor: 'member', lock_in_days_at_join: 15, lock_in_policy_version: 'seed-v1' },
        });
      });
      await asReplica(pool, `UPDATE events_log SET occurred_at = $2 WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`, [memberId, J]);
    },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null],
      [J, 'in_paid_year', G1],
      ['2022-11-15T10:00:00.000Z', 'in_paid_year', G1], // CR1 (AC4): mid-year
      [G1, 'after_paid_year', G1],
      ['2023-06-24T10:00:00.000Z', 'after_paid_year', G1], // CR1 (AC4): a day of the grace — ⛔ judged
    ],
  },
  {
    name: 'DL9: the lock-in and a receipt stamped WITHIN the target millisecond (+700 µs, +500 µs)',
    seed: { joinedAt: d(J), payments: [], joining: 'submitted' },
    after: async (pool, memberId, pariwarId) => {
      await asReplica(
        pool,
        `UPDATE events_log SET occurred_at = occurred_at + interval '700 microseconds' WHERE stream_id = $1 AND event_type = 'member.lock_in_entered'`,
        [memberId],
      );
      await pool.query(
        `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, paid_at, valid_through)
         VALUES ($1, $2, $3, lpad(floor(random() * 1e12)::bigint::text, 12, '0'), 110, 'upi_intent', $4::timestamptz + interval '500 microseconds', $4::timestamptz + interval '1 year')`,
        [memberId, pariwarId, `us-${randomUUID()}`, J],
      );
    },
    rows: [
      ['2022-05-15T09:59:59.999Z', 'no_payment_by_target', null],
      [J, 'in_paid_year', G1],
      ['2022-05-15T10:00:00.001Z', 'in_paid_year', G1],
    ],
  },
];

async function asReplica(pool: pg.Pool, text: string, values: unknown[]): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SET LOCAL session_replication_role = 'replica'`);
    await client.query(text, values);
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/** Run `fn` in ONE transaction with `app.pariwar_id = scope`, as the `twt_app` role or the (superuser) login. Rolled back. */
async function scoped<T>(pool: pg.Pool, scope: string, role: 'twt_app' | 'superuser', fn: (db: Db, client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    if (role === 'twt_app') await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, scope);
    return await fn(drizzle(client, { schema }) as unknown as Db, client);
  } finally {
    await client.query('ROLLBACK').catch(() => undefined);
    client.release();
  }
}

const proved = (r: BackProveResult): BackProveProved => {
  if (r.outcome !== 'proved') throw new Error(`expected proved, got ${r.refusal}`);
  return r;
};

describe.skipIf(!hasDatabase)('Story 14.6 — the FR-100 back-prove, live (AC2, AC4, AC5, AC6, AC9)', { timeout: 120_000 }, () => {
  let pool: pg.Pool;
  let pool8: pg.Pool;
  const seeded = new Map<string, { memberId: string; pariwarId: string }>();

  const ask = (memberId: string, pariwarId: string, target: Date, on: pg.Pool = pool): Promise<BackProveResult> =>
    withPariwarScope(on, pariwarId, (tx) => wasVyawasthaShulkPaidOn(tx, toPariwarId(pariwarId), toMemberId(memberId), target));

  beforeAll(async () => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 6 }).pool;
    pool8 = createDb(DATABASE_URL!, { ssl: false, max: 8 }).pool;
    for (const c of CORPUS) {
      const pariwarId = randomUUID();
      const s = await seedMembershipYearMember(pool, { ...c.seed, pariwarId });
      if (c.after) await c.after(pool, s.memberId, pariwarId);
      seeded.set(c.name, { memberId: s.memberId, pariwarId });
    }
  });
  afterAll(async () => {
    await pool.end();
    await pool8.end();
  });

  it.each(CORPUS.map((c) => [c.name, c] as const))('AC2 / AC4: the hand oracle, ≥ 3 sequential calls byte-identical — %s', async (name, c) => {
    const { memberId, pariwarId } = seeded.get(name)!;
    for (const [target, reason, paidThrough] of c.rows) {
      const texts = new Set<string>();
      for (let i = 0; i < 3; i += 1) texts.add(canonicalJsonStringify(await ask(memberId, pariwarId, d(target))));
      expect(texts.size, target).toBe(1);
      const r = proved(await ask(memberId, pariwarId, d(target)));
      expect([target, r.reason, r.paidThrough], name).toEqual([target, reason, paidThrough]);
      expect(r.inPaidYear).toBe(reason === 'in_paid_year');
      expect(r.targetAt).toBe(target);
      // The cheap pass-through leg: the same reader + fold through `getMembershipYear` (⛔ the proof of correctness — the oracle above is).
      const year = await withPariwarScope(pool, pariwarId, (tx) => getMembershipYear(tx, toPariwarId(pariwarId), toMemberId(memberId), d(target)));
      expect([r.anchor, r.paidThrough, r.everPaid]).toEqual([year.anchor?.toISOString() ?? null, year.paidThrough?.toISOString() ?? null, year.everPaid]);
    }
  });

  it('AC4: tied receipts inserted in REVERSE id order are referenced in id order; both count (P = G2)', async () => {
    const { memberId, pariwarId } = seeded.get(CORPUS[7]!.name)!;
    const ids = (await pool.query<{ receipt_id: string }>(`SELECT receipt_id FROM vyawastha_shulk_receipts WHERE member_id = $1 ORDER BY created_at, ctid`, [memberId])).rows.map((r) => r.receipt_id);
    expect(ids[0]! > ids[1]!).toBe(true); // the HIGHER id was physically inserted first
    const r = proved(await ask(memberId, pariwarId, d('2022-06-01T00:00:00.000Z')));
    expect(r.receiptRefs).toEqual([...ids].sort());
    expect(r.proof.inputs.receipts.map((x) => x.receiptId)).toEqual([...ids].sort());
  });

  it('AC4: two lock-ins with a tied occurred_at — the proof names the LOWER event_version, every time', async () => {
    const { memberId, pariwarId } = seeded.get(CORPUS[8]!.name)!;
    const rows = (
      await pool.query<{ event_id: string; event_version: string; occurred_at: Date }>(
        `SELECT event_id, event_version, occurred_at FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered' ORDER BY event_version`,
        [memberId],
      )
    ).rows;
    expect(rows).toHaveLength(2);
    expect(rows[0]!.occurred_at.getTime()).toBe(rows[1]!.occurred_at.getTime());
    const r = proved(await ask(memberId, pariwarId, d(J)));
    expect(r.proof.inputs.lockInEvent).toEqual({ eventId: rows[0]!.event_id, eventVersion: Number(rows[0]!.event_version), occurredAt: J });
  });

  it('AC9 / DL9: a row stamped within the target millisecond is INCLUDED — by getMembershipYear too (the one deliberate change)', async () => {
    const { memberId, pariwarId } = seeded.get(CORPUS[9]!.name)!;
    const raw = (
      await pool.query<{ l: string; p: string }>(
        `SELECT (SELECT to_char(occurred_at AT TIME ZONE 'UTC', 'HH24:MI:SS.US') FROM events_log WHERE stream_id = $1 AND event_type = 'member.lock_in_entered') AS l,
                (SELECT to_char(paid_at AT TIME ZONE 'UTC', 'HH24:MI:SS.US') FROM vyawastha_shulk_receipts WHERE member_id = $1) AS p`,
        [memberId],
      )
    ).rows[0]!;
    expect(raw).toEqual({ l: '10:00:00.000700', p: '10:00:00.000500' }); // both AFTER J at µs grain, within J's millisecond
    const year = await withPariwarScope(pool, pariwarId, (tx) => getMembershipYear(tx, toPariwarId(pariwarId), toMemberId(memberId), d(J)));
    expect(year).toEqual({ lockInStart: d(J), identityVerifiedAt: d('2022-05-14T10:00:00.000Z'), anchor: d(J), paidThrough: d(G1), everPaid: true });
    const before = await withPariwarScope(pool, pariwarId, (tx) =>
      getMembershipYear(tx, toPariwarId(pariwarId), toMemberId(memberId), d('2022-05-15T09:59:59.999Z')),
    );
    expect([before.lockInStart, before.everPaid]).toEqual([null, false]);
    const r = proved(await ask(memberId, pariwarId, d(J)));
    expect(r.proof.inputs.lockInEvent?.occurredAt).toBe(J); // the proof's instants are on the ms grain
    expect(r.proof.inputs.receipts.map((x) => x.paidAt)).toEqual([J]);
  });

  it('AC4: 100 concurrent calls over a dedicated pool of 8, each in its own scoped transaction ⇒ byte-identical', async () => {
    for (const [i, target] of [[3, '2022-06-09T10:00:00.000Z'], [7, '2022-05-16T10:00:00.000Z'], [8, J]] as const) {
      const { memberId, pariwarId } = seeded.get(CORPUS[i]!.name)!;
      const all = await Promise.all(Array.from({ length: 100 }, () => ask(memberId, pariwarId, d(target), pool8)));
      expect(new Set(all.map((r) => canonicalJsonStringify(r))).size).toBe(1);
      expect(all[0]!.outcome).toBe('proved');
    }
  });

  it('AC4: APPENDING a later payment, a later lock-in and a later profile update changes no settled answer', async () => {
    for (const i of [3, 4]) {
      const c = CORPUS[i]!;
      const { memberId, pariwarId } = seeded.get(c.name)!;
      const before = await Promise.all(c.rows.map(([t]) => ask(memberId, pariwarId, d(t))));
      await pool.query(
        `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
         VALUES ($1, $2, $3, lpad(floor(random() * 1e12)::bigint::text, 12, '0'), 110, 'upi_intent', now() + interval '1 year')`,
        [memberId, pariwarId, `later-${randomUUID()}`],
      );
      await pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
         SELECT $1, 'member.lock_in_entered', '{}'::jsonb, max(event_version) + 1, $1, $2 FROM events_log WHERE stream_id = $1`,
        [memberId, pariwarId],
      );
      await pool.query(`UPDATE member_kyc_profiles SET trustee_verified = true WHERE member_id = $1`, [memberId]);
      const after = await Promise.all(c.rows.map(([t]) => ask(memberId, pariwarId, d(t))));
      expect(after.map((r) => canonicalJsonStringify(r))).toEqual(before.map((r) => canonicalJsonStringify(r)));
    }
  });

  it('⭐ AC4 the RACE (DL4′): (i) CONTROL — an uncommitted receipt stamped before the target changes the answer at commit; (ii) FENCE — the settle line refuses it, before and after', async () => {
    const pariwarId = randomUUID();
    const { memberId } = await seedMembershipYearMember(pool, { pariwarId, joinedAt: d(J), payments: [], joining: 'submitted' });
    const writer = await pool.connect();
    try {
      await writer.query('BEGIN');
      await setPariwarScope(writer, pariwarId);
      const t0 = (
        await writer.query<{ paid_at: Date }>(
          `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
           VALUES ($1, $2, $3, lpad(floor(random() * 1e12)::bigint::text, 12, '0'), 110, 'upi_intent', now() + interval '1 year') RETURNING paid_at`,
          [memberId, pariwarId, `race-${randomUUID()}`],
        )
      ).rows[0]!.paid_at;
      // t0 + 1 ms, and WAIT (on the DB clock) until it is in the past: then only the margin H — ⛔ "the target is in the future" —
      // can refuse it, so the fence leg below kills a margin-removed mutant (H = 0).
      const target = new Date(t0.getTime() + 1);
      for (let i = 0; !(await pool.query<{ past: boolean }>(`SELECT now() > $1::timestamptz AS past`, [target.toISOString()])).rows[0]!.past; i += 1) {
        if (i > 200) throw new Error('the DB clock never passed the target');
        await new Promise((r) => setTimeout(r, 5));
      }
      // (i) the hazard, bypassing ONLY the settle check — the reader + the pure derive (⛔ a seam in the public function).
      const unguarded = () =>
        withPariwarScope(pool, pariwarId, async (tx) =>
          deriveBackProof(await readMembershipYearInputs(tx, toPariwarId(pariwarId), toMemberId(memberId), target), target),
        );
      const fenced = () => ask(memberId, pariwarId, target);
      const beforeCommit = await unguarded();
      expect(await fenced()).toEqual({ outcome: 'refused', refusal: 'target_not_settled' });
      await writer.query('COMMIT');
      const afterCommit = await unguarded();
      expect(beforeCommit.reason).toBe('no_payment_by_target');
      expect(afterCommit.reason).toBe('in_paid_year'); // the SAME (member, target) moved: "before now()" is not history
      expect(afterCommit.proofDigest).not.toBe(beforeCommit.proofDigest);
      // (ii) the fence: still refused after the commit.
      expect(await fenced()).toEqual({ outcome: 'refused', refusal: 'target_not_settled' });
    } finally {
      await writer.query('ROLLBACK').catch(() => undefined);
      writer.release();
    }
  });

  describe('AC5 — refusals (⛔ inPaidYear: false, ⛔ a partial proof)', () => {
    const refused = (r: BackProveResult, why: string) => {
      expect(r).toEqual({ outcome: 'refused', refusal: why });
      expect(Object.keys(r).sort()).toEqual(['outcome', 'refusal']);
    };

    it('member_not_found (1): a never-existing uuid', async () => {
      const p = randomUUID();
      refused(await ask(randomUUID(), p, d(J)), 'member_not_found');
    });

    it('member_not_found (2): a REAL member of another Pariwar, pariwarId argument = this Pariwar — as twt_app AND as superuser', async () => {
      const { memberId, pariwarId: other } = seeded.get(CORPUS[3]!.name)!;
      const mine = randomUUID();
      const call = (db: Db, arg: string) => wasVyawasthaShulkPaidOn(db, toPariwarId(arg), toMemberId(memberId), d(J));
      refused(await scoped(pool, mine, 'twt_app', (db) => call(db, mine)), 'member_not_found');
      // Superuser BYPASSES RLS — with the scope on the member's OWN Pariwar, only the explicit `pariwar_id` predicate refuses.
      refused(await scoped(pool, other, 'superuser', (db) => call(db, mine)), 'member_not_found');
      // Control: the member IS real — the right argument proves.
      expect((await scoped(pool, other, 'superuser', (db) => call(db, other))).outcome).toBe('proved');
      expect((await scoped(pool, other, 'twt_app', (db) => call(db, other))).outcome).toBe('proved');
    });

    it('member_not_found (3): the right pariwarId argument, app.pariwar_id on ANOTHER Pariwar — twt_app refuses (RLS); a superuser would answer (recorded)', async () => {
      const { memberId, pariwarId } = seeded.get(CORPUS[3]!.name)!;
      const elsewhere = randomUUID();
      const call = (db: Db) => wasVyawasthaShulkPaidOn(db, toPariwarId(pariwarId), toMemberId(memberId), d(J));
      refused(await scoped(pool, elsewhere, 'twt_app', call), 'member_not_found');
      expect((await scoped(pool, elsewhere, 'superuser', call)).outcome).toBe('proved'); // RLS bypassed: the recorded limit
    });

    it('target_not_settled: s = date_trunc(ms, now()) − 24 h read in the SAME transaction — s proves, s + 1 ms refuses', async () => {
      const { memberId, pariwarId } = seeded.get(CORPUS[0]!.name)!;
      await withPariwarScope(pool, pariwarId, async (tx, client) => {
        const s = (await client.query<{ s: Date }>(`SELECT date_trunc('milliseconds', now()) - interval '24 hours' AS s`)).rows[0]!.s;
        expect((await wasVyawasthaShulkPaidOn(tx, toPariwarId(pariwarId), toMemberId(memberId), s)).outcome).toBe('proved');
        refused(await wasVyawasthaShulkPaidOn(tx, toPariwarId(pariwarId), toMemberId(memberId), new Date(s.getTime() + 1)), 'target_not_settled');
      });
    });

    it('target_invalid: NaN, ±Infinity, a non-Date (string, number, null)', async () => {
      const { memberId, pariwarId } = seeded.get(CORPUS[3]!.name)!;
      for (const bad of [new Date(Number.NaN), new Date(Number.POSITIVE_INFINITY), new Date(Number.NEGATIVE_INFINITY), J, Date.parse(J), null]) {
        refused(await ask(memberId, pariwarId, bad as unknown as Date), 'target_invalid');
      }
    });

    it('CR1 — a finite Date Postgres cannot read is REFUSED, not thrown: year ≥ 10000 → target_not_settled, year < 0001 → target_invalid, and the caller\'s transaction stays usable', async () => {
      const { memberId, pariwarId } = seeded.get(CORPUS[3]!.name)!;
      await withPariwarScope(pool, pariwarId, async (tx, client) => {
        const ask1 = (at: Date) => wasVyawasthaShulkPaidOn(tx, toPariwarId(pariwarId), toMemberId(memberId), at);
        refused(await ask1(new Date(8.64e15)), 'target_not_settled'); // +275760-09-13
        refused(await ask1(new Date(253402300800000)), 'target_not_settled'); // +010000-01-01
        refused(await ask1(new Date(-8.64e15)), 'target_invalid'); // -271821-04-20
        refused(await ask1(new Date(-62135596800001)), 'target_invalid'); // 0000-12-31T23:59:59.999Z
        // the last readable instants on either side are NOT refused by the range guard (0001-01-01 is answered: a past, unpaid instant)
        expect((await ask1(new Date(-62135596800000))).outcome).toBe('proved');
        // the transaction was never aborted (a thrown `22009` / `22007` / `22008` would leave it failed — the NEXT statement would be 25P02)
        expect((await client.query('SELECT 1 AS ok')).rows[0]!.ok).toBe(1);
        // the ONE reader, called directly, refuses the same instants with a RangeError BEFORE any SQL — and the transaction stays usable too
        for (const at of [new Date(8.64e15), new Date(-8.64e15), new Date(253402300800000), new Date(-62135596800001)]) {
          await expect(readMembershipYearInputs(tx, toPariwarId(pariwarId), toMemberId(memberId), at)).rejects.toBeInstanceOf(RangeError);
        }
        expect((await client.query('SELECT 1 AS ok')).rows[0]!.ok).toBe(1);
      });
    });

    it('CR1 (14.6-CR1-W1) — the reader\'s events read carries an explicit pariwar_id: a BYPASSRLS caller with the WRONG pariwarId gets NO lock-in row (and a real member\'s own Pariwar gets it)', async () => {
      const { memberId, pariwarId } = seeded.get(CORPUS[3]!.name)!;
      const read = (db: Db, p: string) => readMembershipYearInputs(db, toPariwarId(p), toMemberId(memberId), d(J));
      const own = await scoped(pool, pariwarId, 'superuser', (db) => read(db, pariwarId));
      expect(own.lockInRows.length).toBeGreaterThanOrEqual(1);
      const foreign = await scoped(pool, pariwarId, 'superuser', (db) => read(db, randomUUID()));
      expect(foreign.lockInRows).toEqual([]); // ⛔ another Pariwar's member's lock-in, read on a connection RLS does not bind
      expect(foreign.payments).toEqual([]);
      expect(foreign.identityVerifiedAt).toBeNull();
    });
  });

  it('⭐ AC6 — RTBF: pins what is BUILT — a tripwire an OQ-17 ruling may change. Every earlier answer is byte-identical after anonymization; a settled target after it is answered', async () => {
    const pariwarId = randomUUID();
    const { memberId, state } = await seedMembershipYearMember(pool, { pariwarId, joinedAt: d(J), payments: [d(J), d('2023-06-14T10:00:00.000Z')] });
    expect(state).toBe('active');
    const targets = ['2022-06-14T10:00:00.000Z', '2023-05-25T10:00:00.000Z', '2023-06-14T10:00:00.000Z', G3].map(d);
    const before = await Promise.all(targets.map((t) => ask(memberId, pariwarId, t)));
    const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
    const audit = (from: string, to: string, trigger: string) => ({ from_state: from, to_state: to, trigger, actor: 'member' });
    await withPariwarScope(pool, pariwarId, async (tx, client) => {
      const project = (eventType: 'member.withdrawal_completed' | 'member.rtbf_anonymized', payload: Record<string, unknown>) =>
        projectMemberState(client, { memberId: toMemberId(memberId), pariwarId: toPariwarId(pariwarId), eventType, payload, actorId: memberId });
      expect((await project('member.withdrawal_completed', audit('active', 'withdrawn', 'voluntary_withdrawal'))).state).toBe('withdrawn');
      await anonymizeMember(tx, { kms, kekRef: { resourceName: 'fake:14-6-kek' } }, { memberId: toMemberId(memberId), pariwarId: toPariwarId(pariwarId) });
      expect((await project('member.rtbf_anonymized', audit('withdrawn', 'anonymized', 'rtbf_request'))).state).toBe('anonymized');
    });
    const after = await Promise.all(targets.map((t) => ask(memberId, pariwarId, t)));
    expect(after.map((r) => canonicalJsonStringify(r))).toEqual(before.map((r) => canonicalJsonStringify(r)));
    // What the BUILT anonymization leaves: the receipts, V and the members row (state anonymized).
    const kept = (
      await pool.query<{ n: string; v: Date | null; state: string }>(
        `SELECT (SELECT count(*) FROM vyawastha_shulk_receipts WHERE member_id = $1) AS n,
                (SELECT identity_verified_at FROM member_kyc_profiles WHERE member_id = $1) AS v,
                (SELECT state FROM members WHERE member_id = $1) AS state`,
        [memberId],
      )
    ).rows[0]!;
    expect([Number(kept.n), kept.v?.toISOString(), kept.state]).toEqual([2, '2022-05-14T10:00:00.000Z', 'anonymized']);
    // A settled target AFTER the anonymization: shift the whole history back 3 days, ask about 2 days ago (read from the DB).
    await shiftMemberHistory(pool, memberId, 3);
    const twoDaysAgo = (await pool.query<{ t: Date }>(`SELECT date_trunc('milliseconds', now()) - interval '2 days' AS t`)).rows[0]!.t;
    const anonymizedAt = (
      await pool.query<{ t: Date }>(`SELECT occurred_at AS t FROM events_log WHERE stream_id = $1 AND event_type = 'member.rtbf_anonymized'`, [memberId])
    ).rows[0]!.t;
    expect(anonymizedAt.getTime()).toBeLessThan(twoDaysAgo.getTime());
    const late = proved(await ask(memberId, pariwarId, twoDaysAgo));
    expect([late.everPaid, late.receiptRefs.length]).toEqual([true, 2]);
  });

  it('⭐ AC3 (d): the SQL the function issues touches ONLY members, events_log (member.lock_in_entered), member_kyc_profiles, vyawastha_shulk_receipts', async () => {
    const { memberId, pariwarId } = seeded.get(CORPUS[3]!.name)!;
    const captured: Array<{ text: string; values: unknown[] }> = [];
    await withPariwarScope(pool, pariwarId, async (tx, client) => {
      const original = client.query.bind(client) as (...a: unknown[]) => unknown;
      (client as unknown as { query: (...a: unknown[]) => unknown }).query = (...args: unknown[]) => {
        const a = args[0];
        // node-pg: `query(text, values)` or `query(config, values)` (drizzle's form) or `query({ text, values })`.
        const values = (args[1] as unknown[] | undefined) ?? (a && typeof a === 'object' ? (a as { values?: unknown[] }).values : undefined) ?? [];
        if (typeof a === 'string') captured.push({ text: a, values });
        else if (a && typeof a === 'object' && 'text' in a) captured.push({ text: String((a as { text: string }).text), values });
        return original(...args);
      };
      try {
        expect((await wasVyawasthaShulkPaidOn(tx, toPariwarId(pariwarId), toMemberId(memberId), d(G3))).outcome).toBe('proved');
      } finally {
        (client as unknown as { query: unknown }).query = original;
      }
    });
    expect(captured.length).toBe(5); // the settle line, memberExists, and the three reads
    expect(tableViolations(captured.map((c) => c.text))).toEqual([]);
    for (const c of captured) {
      expect(c.text).not.toMatch(/"state"|valid_through|claim_|_overrides|member_withdrawals/i);
      if (/"events_log"/.test(c.text)) expect(c.values).toContain('member.lock_in_entered');
    }
    expect(new Set(captured.flatMap((c) => tablesIn(c.text)))).toEqual(new Set(['members', 'events_log', 'member_kyc_profiles', 'vyawastha_shulk_receipts']));
  });

  it('AC3 (d) — negative control: the same check FAILS on a query naming claim_fee_bank_dates (and on members.state)', () => {
    expect(tableViolations(['select "utr_date" from "claim_fee_bank_dates" where "claim_case_id" = $1'])).toEqual(['claim_fee_bank_dates']);
    expect(tableViolations(['select * from claim_membership_checks join "member_withdrawals" on true'])).toEqual(['claim_membership_checks', 'member_withdrawals']);
  });
});

const ALLOWED_TABLES = new Set(['members', 'events_log', 'member_kyc_profiles', 'vyawastha_shulk_receipts']);
/** The tables a SQL text names after FROM / JOIN / INTO / UPDATE (quoted or not). */
function tablesIn(text: string): string[] {
  return [...text.matchAll(/\b(?:from|join|into|update)\s+"?([a-z_][a-z0-9_]*)"?/gi)].map((m) => m[1]!.toLowerCase());
}
function tableViolations(texts: readonly string[]): string[] {
  return texts.flatMap(tablesIn).filter((t) => !ALLOWED_TABLES.has(t));
}

// ── AC3 (a), (b) and DL8 (i): the schema-level pins ─────────────────────────────────────────────────────────────────────────────────
const ANNOTATION =
  /(vyawastha|shulk|receipt|membership_year|paid_through).*(override|annotation|adjust|correction|waiver)|(override|annotation|waiver).*(vyawastha|shulk|receipt)/i;

describe.skipIf(!hasDatabase)('Story 14.6 — the past is not annotatable: schema pins (AC3 (a), (b); DL8 (i))', () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 2 }).pool;
  });
  afterAll(() => pool.end());

  const annotationNames = async (client: pg.PoolClient | pg.Pool): Promise<string[]> => {
    const rows = (
      await client.query<{ name: string }>(
        `SELECT table_schema || '.' || table_name AS name FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
         UNION ALL
         SELECT table_schema || '.' || table_name || '.' || column_name FROM information_schema.columns WHERE table_schema NOT IN ('pg_catalog', 'information_schema')`,
      )
    ).rows;
    return rows.map((r) => r.name).filter((n) => ANNOTATION.test(n.split('.').slice(1).join('.')));
  };

  it('AC3 (a) TRIPWIRE: no table or column is named like a retroactive annotation of a receipt / the membership year (⛔ a full check — (d) is)', async () => {
    expect(await annotationNames(pool)).toEqual([]);
  });

  it('AC3 (a) positive control: the same scan FINDS a seeded annotation table and column (a pg_temp fixture, rolled back)', async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('CREATE TEMP TABLE vyawastha_receipt_override_probe (x int, paid_through_adjustment int)');
      const found = await annotationNames(client);
      expect(found.some((n) => n.endsWith('.vyawastha_receipt_override_probe'))).toBe(true);
      expect(found.some((n) => n.endsWith('.paid_through_adjustment'))).toBe(true);
    } finally {
      await client.query('ROLLBACK');
      client.release();
    }
  });

  it('AC3 (b): the receipts table has EXACTLY the ten columns of F4 (ii) — ⛔ a flag added to a past receipt', async () => {
    const cols = (
      await pool.query<{ c: string }>(
        `SELECT column_name AS c FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'vyawastha_shulk_receipts' ORDER BY ordinal_position`,
      )
    ).rows.map((r) => r.c);
    expect(cols).toEqual(['receipt_id', 'member_id', 'pariwar_id', 'tr', 'utr', 'amount_inr', 'payment_method', 'paid_at', 'valid_through', 'created_at']);
  });

  it('DL8 (i): twt_app and twt_service can neither UPDATE (any column) nor DELETE nor TRUNCATE receipts or events_log', async () => {
    const rows = (
      await pool.query<{ r: string; t: string; upd: boolean; del: boolean; trn: boolean; colupd: boolean }>(
        `SELECT r, t, has_table_privilege(r, t, 'UPDATE') AS upd, has_table_privilege(r, t, 'DELETE') AS del,
                has_table_privilege(r, t, 'TRUNCATE') AS trn, has_any_column_privilege(r, t, 'UPDATE') AS colupd
           FROM unnest(ARRAY['twt_app', 'twt_service']) r, unnest(ARRAY['vyawastha_shulk_receipts', 'events_log']) t`,
      )
    ).rows;
    expect(rows).toHaveLength(4);
    for (const row of rows) expect([row.r, row.t, row.upd, row.del, row.trn, row.colupd]).toEqual([row.r, row.t, false, false, false, false]);
    // Recorded, ⛔ pinned: the owner / a superuser CAN still UPDATE a receipt — there is no guard trigger on the table (F4 (ii)).
  });
});
