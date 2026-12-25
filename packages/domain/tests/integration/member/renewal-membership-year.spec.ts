// Story 3.19 (Task 6.1; AC6, AC7) — the renewal tick on MEMBERS, keyed on the membership year's paid-through date P. Live DB, seeded
// streams (own-committing — the tick commits per candidate), fresh Pariwars, every tick scoped to THIS test's Pariwars (`pariwarIds`),
// assertions on THIS run's members.
//
//   · ⭐ Story 3.17a — the fee required: a never-paid member is GRACED (90 days from the tick) and a member in grace although paid ahead is
//     RESTORED (`restoredPaid`); the fee optional: the never-paid one is counted in `neverPaid` and opens no transaction. `noAnchor` (an
//     `active` member with no verified identity, seeded directly) and a NOT-DUE member open none either way;
//   · fee required: the Day-0 marker at P but grace only from P + 1 d; fee optional: the marker once per P across ticks;
//   · a payment in grace ⇒ `active`, and P moves to G_2 — the anniversary unchanged — so the next tick does nothing;
//   · ⭐ a renewal payment committed AFTER pre-classification and BEFORE the candidate's transaction (`afterPreClassify`) ⇒ ⛔
//     `grace_entered` (AC7 (d): the year is read UNBOUNDED under the key);
//   · two CONCURRENT ticks on one due member ⇒ ONE `grace_entered` (both queue on the intake key; 3.14's `pg_locks` shape).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { intakeAdvisoryLockKey } from '../../../src/claim/icp-lock.js';
import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { addMembershipYears, getMembershipYear, projectMemberState } from '../../../src/member/index.js';
import { runRenewalLifecycleTick, type FeeRequiredReader } from '../../../src/member/renewal-scheduler.js';
import { seedMembershipYearMember } from '../../../src/test-utils/membership-year-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

const required: FeeRequiredReader = async () => true;
const optional: FeeRequiredReader = async () => false;

function yearBefore(d: Date): Date {
  const x = new Date(d);
  x.setUTCFullYear(x.getUTCFullYear() - 1);
  return x;
}

describe.skipIf(!hasDatabase)('Story 3.19 — the renewal tick on the membership year (AC6, AC7)', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 6 }).pool;
  });
  afterAll(() => pool.end());

  const types = async (memberId: string) =>
    (await pool.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [memberId])).rows.map(
      (r) => r.event_type,
    );
  const count = async (memberId: string, t: string) => (await types(memberId)).filter((x) => x === t).length;

  /** An `active` (or other) payer whose year is paid through ≈ `p`: a DigiLocker joiner who paid on joining day, one year before. */
  async function payer(pariwarId: string, p: Date, state: 'active' | 'active-in-grace' = 'active', extraPayments: Date[] = []) {
    const joinedAt = yearBefore(p);
    const s = await seedMembershipYearMember(pool, { pariwarId, state, joinedAt, payments: [joinedAt, ...extraPayments] });
    expect(s.state).toBe(state);
    return { memberId: s.memberId, joinedAt, paidThrough: addMembershipYears(joinedAt, 1) };
  }

  /** A renewal payment, the way `renewConfirm` writes it (receipt + `vyawastha_shulk_paid` kind renewal), committed now. */
  async function renewNow(pariwarId: string, memberId: string, fromState: string): Promise<void> {
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      await client.query(
        `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
         VALUES ($1, $2, $3, $4, 110, 'upi_intent', now() + interval '1 year')`,
        [memberId, pariwarId, `renew-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`],
      );
      await projectMemberState(client, {
        memberId: toMemberId(memberId),
        pariwarId: toPariwarId(pariwarId),
        eventType: 'member.vyawastha_shulk_paid',
        payload: { from_state: fromState, to_state: 'active', trigger: 'vyawastha_shulk_paid', actor: 'member', utr: 'R-UTR-1', amount_inr: 110, kind: 'renewal' },
        actorId: memberId,
      });
    });
  }

  // ⭐ Story 3.17a CHANGED this leg deliberately (AC1, AC4, AC6a): under 3.19 all four were only counted and nothing was written.
  it('AC6 as amended by 3.17a: the fee required — never paid ⇒ graced, paid-in-grace ⇒ restored; no anchor and not-due open no transaction', async () => {
    const p = randomUUID();
    const longAgo = new Date(Date.now() - 400 * DAY_MS);
    const neverPaid = await seedMembershipYearMember(pool, { pariwarId: p, state: 'active', joinedAt: longAgo, payments: [] });
    const noAnchor = await seedMembershipYearMember(pool, { pariwarId: p, state: 'active', joinedAt: longAgo, payments: [longAgo], identityVerifiedAt: null });
    // In grace, but paid AHEAD: the joining payment + a prepayment ⇒ P = G_2, a year away.
    const inGrace = await payer(p, new Date(Date.now() - 10 * DAY_MS), 'active-in-grace', [new Date(Date.now() - 20 * DAY_MS)]);
    // Active and paid ahead (P = G_2) — not due.
    const notDue = await payer(p, new Date(Date.now() - 10 * DAY_MS), 'active', [new Date(Date.now() - 20 * DAY_MS)]);
    for (const m of [neverPaid.state, noAnchor.state]) expect(m).toBe('active');

    const all = [neverPaid.memberId, noAnchor.memberId, inGrace.memberId, notDue.memberId];
    const before = await Promise.all(all.map(types));
    const opened: string[] = [];
    const tick = (isFeeRequired: FeeRequiredReader) =>
      runRenewalLifecycleTick(pool, new Date(), {
        isFeeRequired,
        pariwarIds: [p],
        afterPreClassify: async (id) => {
          opened.push(id);
        },
      });
    // The fee OPTIONAL first: the never-paid member is counted and opens ⛔ transaction. (The paid one in grace is restored either way —
    // `renewal-required-grace.spec.ts` — so it is left out of this half by running the required tick on it below.)
    const quiet = randomUUID();
    const free = await seedMembershipYearMember(pool, { pariwarId: quiet, state: 'active', joinedAt: longAgo, payments: [] });
    const freeBefore = await types(free.memberId);
    const o = await runRenewalLifecycleTick(pool, new Date(), {
      isFeeRequired: optional,
      pariwarIds: [quiet],
      afterPreClassify: async (id) => {
        opened.push(id);
      },
    });
    expect(o.neverPaid).toEqual([free.memberId]);
    expect(o.scanned).toBe(1);
    expect(o.candidates).toBe(0);
    expect(opened).toEqual([]);
    expect(await types(free.memberId)).toEqual(freeBefore);

    const r = await tick(required);
    expect(r.neverPaid).toEqual([]);
    expect(r.noAnchor).toEqual([noAnchor.memberId]);
    expect(r.restoredPaid).toEqual([inGrace.memberId]);
    expect(opened).toEqual([neverPaid.memberId, inGrace.memberId].sort()); // ⛔ a transaction for the other two
    for (const list of [r.neverPaid, r.noAnchor, r.restoredPaid, r.skippedRaced, r.failed.map((f) => f.memberId)]) {
      expect(list).not.toContain(notDue.memberId);
    }
    expect(r.scanned).toBe(4);
    expect(r.candidates).toBe(2);
    const after = await Promise.all(all.map(types));
    expect(after[0]).toEqual([...before[0]!, 'member.grace_entered']);
    expect(after[1]).toEqual(before[1]); // no anchor: nothing written
    expect(after[2]).toEqual([...before[2]!, 'member.vyawastha_shulk_paid']);
    expect(after[3]).toEqual(before[3]); // not due: nothing written
  });

  it('an already-aborted tick starts no candidate and leaves all due members unprocessed without events', async () => {
    const p = randomUUID();
    const members = await Promise.all([
      payer(p, new Date(Date.now() - 2 * DAY_MS)),
      payer(p, new Date(Date.now() - 3 * DAY_MS)),
    ]);
    const before = await Promise.all(members.map((m) => types(m.memberId)));
    const controller = new AbortController();
    controller.abort();
    const opened: string[] = [];
    const r = await runRenewalLifecycleTick(pool, new Date(), {
      isFeeRequired: required,
      pariwarIds: [p],
      signal: controller.signal,
      afterPreClassify: async (id) => { opened.push(id); },
    });
    expect(r.scanned).toBe(2);
    expect(r.candidates).toBe(0);
    expect(opened).toEqual([]);
    expect(r.unprocessed).toEqual(members.map((m) => m.memberId).sort());
    expect(r.resumeAfter).toBeNull();
    expect(r.remindersDue).toEqual([]);
    expect(await Promise.all(members.map((m) => types(m.memberId)))).toEqual(before);
  });

  // ⭐ Code review round 2 (R6) — the round-1 fix returned `resumeAfter: null` for a tick that started nothing, and the jobs wrapper
  // assigns `progress.startAfter = resumeAfter`: the caller's ring was reset to the lowest id by an abort.
  it('⭐ R6: an already-aborted tick that was GIVEN a ring position hands it back — resumeAfter = startAfter, ⛔ null (which resets the caller’s ring)', async () => {
    const p = randomUUID();
    const members = await Promise.all([
      payer(p, new Date(Date.now() - 2 * DAY_MS)),
      payer(p, new Date(Date.now() - 3 * DAY_MS)),
    ]);
    const sortedIds = members.map((m) => m.memberId).sort();
    const controller = new AbortController();
    controller.abort();
    const r = await runRenewalLifecycleTick(pool, new Date(), {
      isFeeRequired: required,
      pariwarIds: [p],
      signal: controller.signal,
      startAfter: sortedIds[0]!,
    });
    expect(r.candidates).toBe(0);
    expect(r.unprocessed).toEqual([sortedIds[1], sortedIds[0]]); // the ring order from `startAfter`
    expect(r.resumeAfter).toBe(sortedIds[0]);
  });

  it('cancellation during a candidate prevents the next candidate from starting', async () => {
    const p = randomUUID();
    const members = await Promise.all([
      payer(p, new Date(Date.now() - 2 * DAY_MS)),
      payer(p, new Date(Date.now() - 3 * DAY_MS)),
    ]);
    const sortedIds = members.map((m) => m.memberId).sort();
    const beforeSecond = await types(sortedIds[1]!);
    const controller = new AbortController();
    const r = await runRenewalLifecycleTick(pool, new Date(), {
      isFeeRequired: async () => { controller.abort(); return true; },
      pariwarIds: [p],
      signal: controller.signal,
    });
    expect(r.candidates).toBe(1);
    expect(r.graceEntered).toBe(1);
    expect(r.unprocessed).toEqual([sortedIds[1]]);
    expect(r.resumeAfter).toBe(sortedIds[0]);
    expect(await types(sortedIds[1]!)).toEqual(beforeSecond);
  });

  it('fee required: at P + 12 h the Day-0 marker but ⛔ grace; at P + 1 d grace (P from the anchor, ⛔ the receipt column)', async () => {
    const p = randomUUID();
    const m = await payer(p, new Date(Date.now() - 12 * 60 * 60 * 1000));
    // The receipt's OWN valid_through is pushed a year out — the tick must not care (DL4).
    await pool.query(`UPDATE vyawastha_shulk_receipts SET valid_through = valid_through + interval '1 year' WHERE member_id = $1`, [m.memberId]);
    await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: required, pariwarIds: [p] });
    expect(await count(m.memberId, 'member.valid_through_reached')).toBe(1);
    expect(await count(m.memberId, 'member.grace_entered')).toBe(0);
    await runRenewalLifecycleTick(pool, new Date(m.paidThrough.getTime() + DAY_MS), { isFeeRequired: required, pariwarIds: [p] });
    expect(await count(m.memberId, 'member.grace_entered')).toBe(1);
    expect(await count(m.memberId, 'member.valid_through_reached')).toBe(1);
  });

  it('fee optional: the marker ONCE per P across ticks; ⛔ grace, ⛔ reminder', async () => {
    const p = randomUUID();
    const m = await payer(p, new Date(Date.now() - 30 * DAY_MS));
    const r1 = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: optional, pariwarIds: [p] });
    const r2 = await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: optional, pariwarIds: [p] });
    expect(await count(m.memberId, 'member.valid_through_reached')).toBe(1);
    expect(await count(m.memberId, 'member.grace_entered')).toBe(0);
    expect([...r1.remindersDue, ...r2.remindersDue].filter((x) => x.memberId === m.memberId)).toHaveLength(0);
  });

  it('a payment in grace ⇒ active, P moves to G_2 (the anniversary unchanged), and the next tick does nothing', async () => {
    const p = randomUUID();
    const m = await payer(p, new Date(Date.now() - 10 * DAY_MS), 'active-in-grace');
    await renewNow(p, m.memberId, 'active-in-grace');
    const year = await withPariwarScope(pool, p, async (tx) => getMembershipYear(tx, toPariwarId(p), toMemberId(m.memberId), null));
    expect(year.anchor).toEqual(m.joinedAt);
    expect(year.paidThrough).toEqual(addMembershipYears(m.joinedAt, 2));
    const before = await types(m.memberId);
    await runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: required, pariwarIds: [p] });
    expect(await types(m.memberId)).toEqual(before);
  });

  it('⭐ AC7 (d): a renewal payment committed after pre-classification, before the candidate’s transaction ⇒ ⛔ grace_entered', async () => {
    const p = randomUUID();
    const m = await payer(p, new Date(Date.now() - 2 * DAY_MS));
    const tickNow = new Date(Date.now() - 60 * 1000); // the payment's paid_at (DB now()) is AFTER the tick's `now`
    const r = await runRenewalLifecycleTick(pool, tickNow, {
      isFeeRequired: required,
      pariwarIds: [p],
      afterPreClassify: async (id) => {
        if (id === m.memberId) await renewNow(p, m.memberId, 'active');
      },
    });
    expect(r.candidates).toBe(1); // it WAS due at pre-classification
    expect(await count(m.memberId, 'member.grace_entered')).toBe(0);
    expect(await count(m.memberId, 'member.valid_through_reached')).toBe(0);
  });

  it('two CONCURRENT ticks on one due member ⇒ ONE grace_entered (both queue on the intake key)', async () => {
    const p = randomUUID();
    const m = await payer(p, new Date(Date.now() - 2 * DAY_MS));
    const key = intakeAdvisoryLockKey(toPariwarId(p), toMemberId(m.memberId));
    const u = BigInt.asUintN(64, key);
    const classid = Number((u >> 32n) & 0xffffffffn);
    const objid = Number(u & 0xffffffffn);
    const holder = await pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT pg_advisory_xact_lock($1)', [key.toString()]);
      const both = Promise.all([
        runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: required, pariwarIds: [p], lockTimeoutMs: 20_000 }),
        runRenewalLifecycleTick(pool, new Date(), { isFeeRequired: required, pariwarIds: [p], lockTimeoutMs: 20_000 }),
      ]);
      for (let i = 0; ; i += 1) {
        const w = await pool.query<{ n: string }>(
          `SELECT count(*) AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND classid = $1::oid AND objid = $2::oid AND objsubid = 1`,
          [classid, objid],
        );
        if (Number(w.rows[0]!.n) === 2) break;
        if (i > 400) throw new Error('both ticks never queued on the intake key');
        await new Promise((r) => setTimeout(r, 25));
      }
      await holder.query('COMMIT');
      await both;
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    expect(await count(m.memberId, 'member.grace_entered')).toBe(1);
    expect(await count(m.memberId, 'member.valid_through_reached')).toBe(1);
  });
});
