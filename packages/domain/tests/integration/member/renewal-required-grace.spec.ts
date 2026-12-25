// Story 3.17a (Tasks 1, 2, 7; AC1, AC2, AC4, AC4a, AC5, AC6a, AC10) — when a Pariwar's fee is made required, everyone who owes it gets a
// full 90 days; when it is optional again, everyone comes back. Live DB, own-committing seeds, fresh Pariwars, every tick SCOPED
// (`pariwarIds`), assertions on THIS run's members. The members are always found by the REAL scan (the tick), never handed to it.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { intakeAdvisoryLockKey } from '../../../src/claim/icp-lock.js';
import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { addMembershipYears, addUtcDays, getVyawasthaShulkStatus } from '../../../src/member/index.js';
import {
  runRenewalLifecycleTick,
  type FeeRequiredReader,
  type RenewalTickOptions,
  type RenewalTickResult,
} from '../../../src/member/renewal-scheduler.js';
import { seedMembershipYearMember, shiftMemberHistory, type MembershipYearSeedOptions } from '../../../src/test-utils/membership-year-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

const required: FeeRequiredReader = async () => true;
const optional: FeeRequiredReader = async () => false;
const unreadable: FeeRequiredReader = async () => {
  throw new Error('switch unreadable (test)');
};

describe.skipIf(!hasDatabase)('Story 3.17a — the fee made required, and optional again', { timeout: 60000 }, () => {
  let pool: pg.Pool;
  beforeAll(() => {
    pool = createDb(DATABASE_URL!, { ssl: false, max: 6 }).pool;
  });
  afterAll(() => pool.end());

  const daysAgo = (n: number): Date => new Date(Date.now() - n * DAY_MS);
  /** The joining day whose FIRST anniversary is ≈ `p`. */
  const yearBefore = (p: Date): Date => addMembershipYears(p, -1);

  const events = async (memberId: string) =>
    (
      await pool.query<{ event_type: string; payload: Record<string, unknown>; actor_id: string | null }>(
        `SELECT event_type, payload, actor_id FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
        [memberId],
      )
    ).rows;
  const last = async (memberId: string) => (await events(memberId)).at(-1)!;
  const count = async (memberId: string, t: string) => (await events(memberId)).filter((e) => e.event_type === t).length;
  const stateOf = async (memberId: string) =>
    (await pool.query<{ state: string }>(`SELECT state::text AS state FROM members WHERE member_id = $1`, [memberId])).rows[0]!.state;
  /** The recorded end of the member's latest grace, in days from `now`. */
  const graceDays = async (memberId: string, now: Date): Promise<number> => {
    const e = (await events(memberId)).filter((x) => x.event_type === 'member.grace_entered').at(-1)!;
    return (Date.parse(String(e.payload['grace_ends_at'])) - now.getTime()) / DAY_MS;
  };

  const seed = async (o: MembershipYearSeedOptions) => {
    const s = await seedMembershipYearMember(pool, o);
    expect(s.state).toBe(o.state ?? 'active');
    return s.memberId;
  };
  /** Joined free `days` ago, never paid. */
  const free = (pariwarId: string, days: number, over: Partial<MembershipYearSeedOptions> = {}) =>
    seed({ pariwarId, joinedAt: daysAgo(days), payments: [], ...over });
  /** Paid once, on joining day; their year ended `days` ago. */
  const payer = (pariwarId: string, days: number, over: Partial<MembershipYearSeedOptions> = {}) => {
    const joinedAt = yearBefore(daysAgo(days));
    return seed({ pariwarId, joinedAt, payments: [joinedAt], ...over });
  };

  const tick = async (p: string | readonly string[], fee: FeeRequiredReader, now = new Date(), over: Partial<RenewalTickOptions> = {}) => {
    const r = await runRenewalLifecycleTick(pool, now, { isFeeRequired: fee, pariwarIds: typeof p === 'string' ? [p] : p, ...over });
    expect(r.failed, 'no candidate failed').toEqual([]);
    expect(r.skippedLockTimeout).toEqual([]);
    return r;
  };
  const remindersFor = (r: RenewalTickResult, m: string) => r.remindersDue.filter((x) => x.memberId === m);
  const status = (p: string, m: string, at: Date) =>
    withPariwarScope(pool, p, (tx) => getVyawasthaShulkStatus(tx, toPariwarId(p), toMemberId(m), at));

  async function fileClaim(pariwarId: string, memberId: string): Promise<string> {
    const claimCaseId = randomUUID();
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`SET LOCAL app.claim_state_writer = 'on'`);
      await c.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version)
         VALUES ($1, $2, $3, ARRAY['member_app']::claim_intake_channel[], 'intake_pending', 1)`,
        [claimCaseId, pariwarId, memberId],
      );
      await c.query('COMMIT');
    } catch (err) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      c.release();
    }
    return claimCaseId;
  }
  const moderate = async (pariwarId: string, memberId: string, kinds: readonly string[]) => {
    for (const k of kinds) {
      await pool.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
         SELECT $1, $2, $3::jsonb, COALESCE(max(event_version), 0) + 1, NULL, $4 FROM events_log WHERE stream_id = $1`,
        [memberId, `member.moderation.${k}`, JSON.stringify({ reason_code: 'conduct' }), pariwarId],
      );
    }
  };
  /** A stored payment with ⛔ event (the append was lost). */
  const storePaymentOnly = async (pariwarId: string, memberId: string, utr: string) => {
    await pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', now() + interval '1 year')`,
      [memberId, pariwarId, `lost-${randomUUID()}`, utr],
    );
  };

  describe('AC1, AC2 — a full 90 days, found by the real scan every time', () => {
    for (const [who, make] of [
      ['a payer whose year ended 200 days ago', (p: string) => payer(p, 200)],
      ['a free member in their FIRST year', (p: string) => free(p, 40)],
      ['a free member past their first year', (p: string) => free(p, 500)],
    ] as const) {
      it(`${who}: graced with 90 days, still in grace 89 days later, lapsed at 90`, async () => {
        const p = randomUUID();
        const m = await make(p);
        const now = new Date();
        const r1 = await tick(p, required, now);
        expect(r1.graceEntered).toBe(1);
        expect(await stateOf(m)).toBe('active-in-grace');
        expect(await graceDays(m, now)).toBe(90);
        expect(remindersFor(r1, m)).toHaveLength(0);
        // The next night: nothing (before 3.17a a late payer LAPSED here).
        await tick(p, required, addUtcDays(now, 1));
        expect(await stateOf(m)).toBe('active-in-grace');
        await tick(p, required, addUtcDays(now, 89));
        expect(await stateOf(m)).toBe('active-in-grace');
        const r90 = await tick(p, required, addUtcDays(now, 90));
        expect(r90.graceExpired).toBe(1);
        expect(await stateOf(m)).toBe('lapsed-unpaid');
        // Lapsed: found by the scan, no work, no transaction.
        const after = await tick(p, required, addUtcDays(now, 91));
        expect([after.scanned, after.candidates]).toEqual([1, 0]);
      });
    }

    it('a payer on the on-time night keeps P + 91 d', async () => {
      const p = randomUUID();
      const m = await payer(p, 1.5);
      const now = new Date();
      await tick(p, required, now);
      expect(await graceDays(m, now)).toBeCloseTo(89.5, 1);
    });

    it('an OLD event (no recorded end) reads P + 91 d; never paid with an old event ⇒ listed, ⛔ lapsed', async () => {
      const p = randomUUID();
      const ends = await payer(p, 92, { state: 'active-in-grace' });
      const runs = await payer(p, 80, { state: 'active-in-grace' });
      const noEnd = await free(p, 700, { state: 'active-in-grace' });
      const r = await tick(p, required);
      expect(await stateOf(ends)).toBe('lapsed-unpaid');
      expect(await stateOf(runs)).toBe('active-in-grace');
      expect(r.graceWithoutEnd).toEqual([noEnd]);
      expect(await stateOf(noEnd)).toBe('active-in-grace');
    });

    it('the LATER of the recorded end and P + 91 d: a recorded end already past does not lapse a member whose P + 91 d is ahead', async () => {
      const p = randomUUID();
      const m = await payer(p, 50, { state: 'active-in-grace', graceEndsAt: daysAgo(5) });
      await tick(p, required);
      expect(await stateOf(m)).toBe('active-in-grace');
      const late = await payer(p, 200, { state: 'active-in-grace', graceEndsAt: new Date(Date.now() + 5 * DAY_MS) });
      await tick(p, required);
      expect(await stateOf(late)).toBe('active-in-grace');
    });

    it('no anchor and the fee required: ⛔ graced, ⛔ lapsed even in grace past the end — alarmed', async () => {
      const p = randomUUID();
      const active = await free(p, 40, { identityVerifiedAt: null });
      const inGrace = await free(p, 400, { identityVerifiedAt: null, state: 'active-in-grace', graceEndsAt: daysAgo(1) });
      const r = await tick(p, required);
      expect([...r.noAnchor].sort()).toEqual([active, inGrace].sort());
      expect(await stateOf(active)).toBe('active');
      expect(await stateOf(inGrace)).toBe('active-in-grace');
    });

    it('a member still in lock-in is not graced; the first tick after they become active starts their 90 days', async () => {
      const p = randomUUID();
      const m = await free(p, 5, { state: 'lock-in' });
      expect((await tick(p, required)).scanned).toBe(0);
      await withPariwarScope(pool, p, async (_tx, client) => {
        const { projectMemberState } = await import('../../../src/member/index.js');
        await projectMemberState(client, {
          memberId: toMemberId(m),
          pariwarId: toPariwarId(p),
          eventType: 'member.lock_in_expired',
          payload: { from_state: 'lock-in', to_state: 'active', trigger: 'lock_in_expired', actor: 'system', kyc_verified: true },
          actorId: null,
        });
      });
      const now = new Date();
      await tick(p, required, now);
      expect(await graceDays(m, now)).toBe(90);
    });

    it('the status read says what the tick recorded: 90 days for a free member just graced, then 0 once lapsed', async () => {
      const p = randomUUID();
      const m = await free(p, 40);
      const now = new Date();
      await tick(p, required, now);
      // The event is stamped by the DB a moment after `now`.
      const seen = await status(p, m, new Date());
      expect(seen).toMatchObject({ paidThrough: null, everPaid: false, daysUntilGraceEnds: 90, inRenewalGrace: true, graceRemainingDays: 90 });
      await shiftMemberHistory(pool, m, 90); // moves the recorded end too
      await tick(p, required);
      expect(await stateOf(m)).toBe('lapsed-unpaid');
      expect(await status(p, m, new Date())).toMatchObject({ paidThrough: null, daysUntilGraceEnds: 0, inRenewalGrace: false, graceRemainingDays: null });
      // As of a moment BEFORE the grace started, the read does not see its end.
      expect(await status(p, m, daysAgo(95))).toMatchObject({ daysUntilGraceEnds: null, inRenewalGrace: false });
    });
  });

  describe('AC5 — reminders follow the member’s own grace', () => {
    it('a free member: one reminder on each of B + 30 / 60 / 75 / 89 and none on other days, the key B every time; ⛔ Day-0 marker', async () => {
      const p = randomUUID();
      const m = await free(p, 40);
      const now = new Date();
      await tick(p, required, now);
      const end = addUtcDays(now, 90);
      const b = addUtcDays(end, -91);
      const seen: Array<[number, number, string]> = [];
      for (const offset of [29, 30, 31, 60, 75, 76, 89]) {
        const r = await tick(p, required, addUtcDays(b, offset));
        for (const x of remindersFor(r, m)) seen.push([x.reminderOffsetDays, x.graceRemainingDays, x.validThrough.toISOString()]);
      }
      expect(seen).toEqual([
        [30, 61, b.toISOString()],
        [60, 31, b.toISOString()],
        [75, 16, b.toISOString()],
        [89, 2, b.toISOString()],
      ]);
      expect(await count(m, 'member.valid_through_reached')).toBe(0);
    });
  });

  describe('AC4 — the switch, once per Pariwar, before the candidates', () => {
    it('one read per Pariwar with a never-paid, in-grace or lapsed row, on its own scope; one unreadable Pariwar beside a readable one', async () => {
      const bad = randomUUID();
      const good = randomUUID();
      const badFree = await free(bad, 40);
      const badLapsed = await payer(bad, 200, { state: 'lapsed-unpaid' });
      const badLapsedNoP = await free(bad, 700, { state: 'lapsed-unpaid' });
      const badPayer = await payer(bad, 30);
      const goodFree = await free(good, 40);
      const reads: string[] = [];
      const scopes: string[] = [];
      const reader: FeeRequiredReader = async (_tx, client, pariwarId) => {
        reads.push(String(pariwarId));
        const { rows } = await client.query<{ s: string; t: string }>(
          `SELECT current_setting('app.pariwar_id') AS s, current_setting('statement_timeout') AS t`,
        );
        scopes.push(rows[0]!.s);
        expect(rows[0]!.t).toBe('7s');
        if (String(pariwarId) === bad) throw new Error('switch unreadable (test)');
        return true;
      };
      const opened: string[] = [];
      const r = await tick([bad, good], reader, new Date(), {
        statementTimeoutMs: 7_000,
        afterPreClassify: async (id) => void opened.push(id),
      });
      expect([...reads].sort()).toEqual([bad, good].sort());
      expect(scopes).toEqual(reads);
      expect(opened.sort()).toEqual([badPayer, goodFree].sort());
      expect(r.switchReadFailed).toEqual([]); // the reader's own failure is the reader's to alarm
      expect(await stateOf(badFree)).toBe('active');
      expect(await stateOf(badLapsed)).toBe('lapsed-unpaid');
      expect(await stateOf(badLapsedNoP)).toBe('lapsed-unpaid');
      expect(await count(badFree, 'member.grace_entered')).toBe(0);
      expect(await count(badPayer, 'member.valid_through_reached')).toBe(1); // the marker is kept
      expect(await count(badPayer, 'member.grace_entered')).toBe(0);
      expect(await stateOf(goodFree)).toBe('active-in-grace');
    });

    it('a failure AROUND the reader (no connection) counts as unreadable for that Pariwar only, reported once; the tick goes on', async () => {
      const bad = randomUUID();
      const good = randomUUID();
      const badFree = await free(bad, 40);
      const badPayer = await payer(bad, 30);
      const goodFree = await free(good, 40);
      // The scan checks out one connection; the next checkouts are the switch reads. The one that sets `bad`'s scope is refused.
      const faulty = new Proxy(pool, {
        get(target, prop) {
          if (prop !== 'connect') return Reflect.get(target, prop) as unknown;
          return async () => {
            const client = await target.connect();
            const query = client.query.bind(client) as (...a: unknown[]) => Promise<unknown>;
            client.query = ((...a: unknown[]) =>
              typeof a[0] === 'string' && a[0].includes(`app.pariwar_id = '${bad}'`) && armed
                ? ((armed = false), Promise.reject(new Error('scope refused (test)')))
                : query(...a)) as typeof client.query;
            const release = client.release.bind(client);
            client.release = ((e?: Error | boolean) => {
              client.query = query as typeof client.query;
              client.release = release;
              release(e);
            }) as typeof client.release;
            return client;
          };
        },
      });
      let armed = true;
      const asked: string[] = [];
      const r = await runRenewalLifecycleTick(faulty, new Date(), {
        isFeeRequired: async (_t, _c, id) => {
          asked.push(String(id));
          return true;
        },
        pariwarIds: [bad, good],
      });
      expect(r.failed).toEqual([]);
      expect(r.switchReadFailed).toEqual([{ pariwarId: bad, error: expect.stringContaining('scope refused (test)') as string }]);
      expect(asked).toEqual([good]); // ⛔ asked again inside `bad`'s candidate: one answer per Pariwar per tick
      expect(await stateOf(badFree)).toBe('active');
      expect(await count(badPayer, 'member.valid_through_reached')).toBe(1);
      expect(await count(badPayer, 'member.grace_entered')).toBe(0);
      expect(await stateOf(goodFree)).toBe('active-in-grace');
    });

    it('the budget (or the abort) stops the reads: the waiting rows are `unprocessed`, the ring keeps the position it was given', async () => {
      const p = randomUUID();
      const m = await free(p, 40);
      const position = randomUUID();
      let calls = 0;
      const spent = await tick(p, required, new Date(), {
        budgetMs: 5_000,
        elapsedClock: () => (calls++ === 0 ? 0 : 100_000),
        startAfter: position,
      });
      expect([spent.unprocessed, spent.candidates, spent.resumeAfter]).toEqual([[m], 0, position]);
      const aborted = new AbortController();
      aborted.abort();
      const cut = await tick(p, required, new Date(), { signal: aborted.signal, startAfter: position });
      expect([cut.unprocessed, cut.candidates, cut.resumeAfter]).toEqual([[m], 0, position]);
      expect(await stateOf(m)).toBe('active');
    });

    it('a flip DURING a tick takes effect on the next one: the answer read first serves every candidate', async () => {
      const p = randomUUID();
      const members = [await free(p, 40), await free(p, 50)];
      let answer = true;
      const r = await tick(p, async () => answer, new Date(), { afterPreClassify: async () => void (answer = false) });
      expect(r.graceEntered).toBe(2);
      for (const m of members) expect(await stateOf(m)).toBe('active-in-grace');
    });
  });

  describe('races', () => {
    it('a payment committed between pre-classification and the transaction ⇒ ⛔ grace for a free member', async () => {
      const p = randomUUID();
      const m = await free(p, 40);
      await tick(p, required, new Date(), { afterPreClassify: () => storePaymentOnly(p, m, '610000000001') });
      expect(await count(m, 'member.grace_entered')).toBe(0);
      expect(await stateOf(m)).toBe('active');
    });

    it('two concurrent ticks on one free member ⇒ ONE grace_entered', async () => {
      const p = randomUUID();
      const m = await free(p, 40);
      const key = BigInt.asUintN(64, intakeAdvisoryLockKey(toPariwarId(p), toMemberId(m)));
      const holder = await pool.connect();
      try {
        await holder.query('BEGIN');
        await holder.query('SELECT pg_advisory_xact_lock($1)', [BigInt.asIntN(64, key).toString()]);
        const both = Promise.all([tick(p, required, new Date(), { lockTimeoutMs: 20_000 }), tick(p, required, new Date(), { lockTimeoutMs: 20_000 })]);
        for (let i = 0; ; i += 1) {
          const w = await pool.query<{ n: string }>(
            `SELECT count(*) AS n FROM pg_locks WHERE locktype = 'advisory' AND NOT granted AND classid = $1::oid AND objid = $2::oid AND objsubid = 1`,
            [Number(key >> 32n), Number(key & 0xffffffffn)],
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
      expect(await count(m, 'member.grace_entered')).toBe(1);
    });
  });

  describe('AC6a — paid, but the event was lost', () => {
    for (const [fee, reader] of [
      ['required', required],
      ['optional', optional],
      ['unreadable', unreadable],
    ] as const) {
      it(`the switch ${fee}: a lapsed member and one in grace are restored with the stored receipt’s UTR`, async () => {
        const p = randomUUID();
        const lapsed = await free(p, 200, { state: 'lapsed-unpaid' });
        const inGrace = await free(p, 200, { state: 'active-in-grace', graceEndsAt: daysAgo(1) }); // its end has passed: ⛔ lapsed
        await storePaymentOnly(p, lapsed, '620000000001');
        await storePaymentOnly(p, inGrace, '620000000002');
        const r = await tick(p, reader);
        expect([...r.restoredPaid].sort()).toEqual([lapsed, inGrace].sort());
        for (const [m, utr, from] of [
          [lapsed, '620000000001', 'lapsed-unpaid'],
          [inGrace, '620000000002', 'active-in-grace'],
        ] as const) {
          const e = await last(m);
          expect(e.event_type).toBe('member.vyawastha_shulk_paid');
          expect(e.actor_id).toBeNull();
          expect(e.payload).toEqual({
            from_state: from,
            to_state: 'active',
            trigger: 'vyawastha_shulk_paid',
            actor: 'system',
            utr,
            amount_inr: 110,
            kind: 'renewal',
          });
          expect(await stateOf(m)).toBe('active');
        }
        // Once: the next tick has nothing to do for them.
        expect((await tick(p, reader)).restoredPaid).toEqual([]);
      });
    }

    // ⭐ 3.17a code review (`-647` item 1) — "paid through a date not yet reached" cannot see these; "paid since the grace began" does.
    it('the date paid for has PASSED, or there is no anchor: a payment newer than the grace start still restores', async () => {
      const p = randomUUID();
      const lapsed = await free(p, 200, { state: 'lapsed-unpaid' });
      const inGrace = await free(p, 200, { state: 'active-in-grace', graceEndsAt: daysAgo(1) });
      const noAnchor = await free(p, 200, { state: 'lapsed-unpaid', identityVerifiedAt: null });
      // The control: paid once, on joining day — BEFORE this grace began ⇒ ⛔ restored.
      const oldPayment = await payer(p, 200, { state: 'lapsed-unpaid' });
      for (const [i, m] of [lapsed, inGrace, noAnchor].entries()) await storePaymentOnly(p, m, `63000000000${i}`);
      const later = addMembershipYears(new Date(), 3);
      const r = await tick(p, required, later);
      expect([...r.restoredPaid].sort()).toEqual([lapsed, inGrace, noAnchor].sort());
      for (const m of [lapsed, inGrace, noAnchor]) {
        expect(await stateOf(m)).toBe('active');
        expect((await last(m)).event_type).toBe('member.vyawastha_shulk_paid');
      }
      expect(await count(inGrace, 'member.grace_expired')).toBe(0);
      expect(await stateOf(oldPayment)).toBe('lapsed-unpaid');
      expect(await count(oldPayment, 'member.vyawastha_shulk_paid')).toBe(1); // the seed's joining payment only
    });

    it('a payment from an EARLIER grace does not restore in a later one', async () => {
      const p = randomUUID();
      const m = await free(p, 200, { state: 'active-in-grace', graceEndsAt: daysAgo(1) });
      await storePaymentOnly(p, m, '640000000001');
      await tick(p, required);
      expect(await stateOf(m)).toBe('active');
      // Two years on: graced again (the payment's year has passed), then lapsed — the old receipt is older than THIS grace.
      const later = addMembershipYears(new Date(), 2);
      await tick(p, required, later);
      expect(await stateOf(m)).toBe('active-in-grace');
      await tick(p, required, addUtcDays(later, 91));
      expect(await stateOf(m)).toBe('lapsed-unpaid');
      expect((await tick(p, required, addUtcDays(later, 92))).restoredPaid).toEqual([]);
    });
  });

  describe('AC10 — the fee optional again', () => {
    it('each of the five: never paid; paid, past P; no anchor; first-year; lapsed ⇒ active by `fee_requirement_lifted` (system)', async () => {
      const p = randomUUID();
      const cases = {
        neverPaid: await free(p, 700, { state: 'active-in-grace', graceEndsAt: new Date(Date.now() + 20 * DAY_MS) }),
        paidPastP: await payer(p, 60, { state: 'active-in-grace' }),
        noAnchor: await free(p, 700, { state: 'active-in-grace', identityVerifiedAt: null }),
        firstYear: await free(p, 60, { state: 'active-in-grace', graceEndsAt: new Date(Date.now() + 40 * DAY_MS) }),
        lapsed: await payer(p, 200, { state: 'lapsed-unpaid' }),
      };
      const held = await tick(p, unreadable);
      expect(held.lifted).toBe(0); // an unreadable switch changes nobody
      const r = await tick(p, optional);
      expect(r.lifted).toBe(5);
      for (const [name, m] of Object.entries(cases)) {
        const e = await last(m);
        expect(e.event_type, name).toBe('member.fee_requirement_lifted');
        expect(e.actor_id, name).toBeNull();
        expect(e.payload['actor'], name).toBe('system');
        expect(await stateOf(m), name).toBe('active');
      }
    });

    it('reported dead or removed ⇒ held; found alive or restored ⇒ lifted on the next tick; suspended ⇒ lifted', async () => {
      const p = randomUUID();
      const mk = () => free(p, 200, { state: 'lapsed-unpaid' });
      const [dead, removed, suspended] = [await mk(), await mk(), await mk()];
      const claim = await fileClaim(p, dead);
      await moderate(p, removed, ['suspended', 'terminated']);
      await moderate(p, suspended, ['suspended']);
      const r = await tick(p, optional);
      expect([...r.liftHeld].sort()).toEqual([dead, removed].sort());
      expect([await stateOf(dead), await stateOf(removed), await stateOf(suspended)]).toEqual(['lapsed-unpaid', 'lapsed-unpaid', 'active']);
      await pool.query(
        `INSERT INTO claim_nominee_findings (finding_id, claim_case_id, pariwar_id, kind, rank, recorded_by_actor_id, recorded_by_display)
         VALUES ($1, $2, $3, 'member_found_innocent', NULL, 'investigator', 'Investigator')`,
        [randomUUID(), claim, p],
      );
      await moderate(p, removed, ['restored']);
      const r2 = await tick(p, optional);
      expect(r2.liftHeld).toEqual([]);
      expect([await stateOf(dead), await stateOf(removed)]).toEqual(['active', 'active']);
    });

    it('⭐ a removal committed between the guard and the lift’s append ⇒ the append is undone, held', async () => {
      const p = randomUUID();
      const m = await free(p, 200, { state: 'lapsed-unpaid' });
      const r = await tick(p, optional, new Date(), {
        beforeLiftAppend: async (id) => moderate(p, id, ['suspended', 'terminated']),
      });
      expect(r.liftHeld).toEqual([m]);
      expect(r.lifted).toBe(0);
      expect(await stateOf(m)).toBe('lapsed-unpaid');
      expect(await count(m, 'member.fee_requirement_lifted')).toBe(0);
      expect(await count(m, 'member.moderation.terminated')).toBe(1);
    });

    it('required → optional → required: a FRESH 90 days, ⛔ the old end', async () => {
      const p = randomUUID();
      const m = await free(p, 100);
      const t0 = new Date();
      await tick(p, required, t0);
      await shiftMemberHistory(pool, m, 80); // 10 days left
      await tick(p, optional);
      expect(await stateOf(m)).toBe('active');
      const again = new Date();
      await tick(p, required, again);
      expect(await stateOf(m)).toBe('active-in-grace');
      expect(await graceDays(m, again)).toBe(90);
      await tick(p, required, addUtcDays(again, 11)); // the old end has passed
      expect(await stateOf(m)).toBe('active-in-grace');
    });
  });
});
