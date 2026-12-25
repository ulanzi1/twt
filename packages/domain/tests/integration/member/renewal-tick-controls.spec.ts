// Story 3.19 — code review round 2 (R3). The renewal tick's CONTROL paths: what happens around a candidate rather than to it. The round-1
// suite (`renewal-membership-year.spec.ts`) proves the year, the transitions and the cancellation; it never reached the wall-clock
// budget and its first-candidate exemption, the ring resume (`startAfter`), a held lock (`skippedLockTimeout`), a throwing candidate
// (`failed`), a state that moves between the scan and the candidate's transaction (`skippedRaced`), or the three outcomes the
// IN-TRANSACTION re-classification can return (`restore`, `never-paid`, `no-anchor`) — 3.14's tick has all of these legs.
// Live DB, seeded committed streams, a fresh Pariwar per test, every tick scoped to it (`pariwarIds`).
//
// ⚠ NOT covered here, by design: a `MemberStreamConcurrencyError` out of `projectMemberState` (→ `skippedRaced` via the catch — it
// needs two writers interleaving inside one candidate transaction); a failure INSIDE the candidate's transaction (the `failed` leg
// throws from the pre-transaction hook — it proves the classification and the isolation, not a rolled-back transaction).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { intakeAdvisoryLockKey } from '../../../src/claim/icp-lock.js';
import { createDb, withPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { projectMemberState } from '../../../src/member/index.js';
import { runRenewalLifecycleTick, type FeeRequiredReader, type RenewalTickOptions } from '../../../src/member/renewal-scheduler.js';
import { seedMembershipYearMember } from '../../../src/test-utils/membership-year-seed.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;

const required: FeeRequiredReader = async () => true;

function yearBefore(d: Date): Date {
  const x = new Date(d);
  x.setUTCFullYear(x.getUTCFullYear() - 1);
  return x;
}

describe.skipIf(!hasDatabase)('Story 3.19 — the renewal tick’s control paths (code review round 2, R3)', { timeout: 60000 }, () => {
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
  /**
   * ⭐ Round 3 (R21) — a member's stream WITHOUT the Day-0 marker. The domain suite runs its files in parallel forks, and
   * `renewal-fee-switch.spec.ts` ran UNSCOPED ticks over the whole database (⭐ scoped since Story 3.17a, Task 1.0): its fee-optional reader wrote `member.valid_through_reached`
   * for every due `active` member of a foreign Pariwar — including the ones seeded here. A "nothing was written" assertion therefore
   * ignores exactly that one event type and asserts on the ones only THIS test's tick could write (grace, expiry, withdrawal).
   */
  const withoutMarker = (xs: string[]): string[] => xs.filter((x) => x !== 'member.valid_through_reached');

  /** A member whose year is paid through ≈ `daysAgo` days ago (a DigiLocker joiner who paid on joining day, one year before P). */
  async function payer(pariwarId: string, daysAgo: number, state: 'active' | 'active-in-grace' = 'active'): Promise<string> {
    const joinedAt = yearBefore(new Date(Date.now() - daysAgo * DAY_MS));
    const s = await seedMembershipYearMember(pool, { pariwarId, state, joinedAt, payments: [joinedAt] });
    expect(s.state).toBe(state);
    return s.memberId;
  }

  /** `n` due, fee-required members of one fresh Pariwar, returned in the tick's ring order (sorted ids). */
  async function dueMembers(n: number): Promise<{ p: string; ids: string[] }> {
    const p = randomUUID();
    const ids = await Promise.all(Array.from({ length: n }, () => payer(p, 2)));
    return { p, ids: ids.sort() };
  }

  const run = (p: string, now: Date, over: Partial<RenewalTickOptions> = {}) =>
    runRenewalLifecycleTick(pool, now, { isFeeRequired: required, pariwarIds: [p], ...over });

  /** Hold a member's claim-intake advisory key from another connection until `release()`. */
  async function holdIntakeKey(pariwarId: string, memberId: string): Promise<{ release: () => Promise<void> }> {
    const key = intakeAdvisoryLockKey(toPariwarId(pariwarId), toMemberId(memberId));
    const holder = await pool.connect();
    try {
      await holder.query('BEGIN');
      await holder.query('SELECT pg_advisory_xact_lock($1)', [key.toString()]);
    } catch (err) {
      // ⭐ Round 3 (R22) — a throw here must not leave the client checked out (`afterAll(pool.end())` would wait on it forever).
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
      throw err;
    }
    return {
      release: async () => {
        await holder.query('ROLLBACK').catch(() => undefined);
        holder.release();
      },
    };
  }

  /** A write the tick must not have seen at pre-classification: run `sql` as the superuser with triggers off (test-only). */
  async function replicaSql(sql: string, params: unknown[]): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`SET LOCAL session_replication_role = 'replica'`);
      await client.query(sql, params);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  it('⭐ the time budget: the FIRST candidate always starts, the rest are `unprocessed`, and `resumeAfter` is the last one started', async () => {
    const { p, ids } = await dueMembers(3);
    let calls = 0;
    // `elapsedClock`'s first call is the tick's start; every later call says the 5 s budget was spent long ago.
    const elapsedClock = (): number => (calls++ === 0 ? 0 : 100_000);
    const r = await run(p, new Date(), { budgetMs: 5_000, elapsedClock });
    expect(r.scanned).toBe(3);
    expect(r.candidates).toBe(1); // ⛔ 0 (the first-candidate exemption), ⛔ 3 (the budget)
    expect(r.graceEntered).toBe(1);
    expect(r.unprocessed).toEqual([ids[1], ids[2]]);
    expect(r.resumeAfter).toBe(ids[0]);
    expect(await count(ids[0]!, 'member.grace_entered')).toBe(1);
    expect(await count(ids[1]!, 'member.grace_entered')).toBe(0);
    expect(await count(ids[2]!, 'member.grace_entered')).toBe(0); // an unprocessed member is untouched (grace is the write only this tick makes)
    expect(await count(ids[2]!, 'member.grace_expired')).toBe(0);
  });

  it('⭐ the ring: a tick given `startAfter` starts AFTER that id and wraps; a full pass hands back `null`', async () => {
    const { p, ids } = await dueMembers(3);
    const started: string[] = [];
    const r = await run(p, new Date(), { startAfter: ids[1]!, afterPreClassify: async (id) => void started.push(id) });
    expect(started).toEqual([ids[2], ids[0], ids[1]]);
    expect(r.candidates).toBe(3);
    expect(r.unprocessed).toEqual([]);
    expect(r.resumeAfter).toBeNull();
  });

  it('⭐ a member whose intake key is held → `skippedLockTimeout` (others still run); the NEXT tick retries them', async () => {
    const { p, ids } = await dueMembers(3);
    const held = await holdIntakeKey(p, ids[1]!);
    try {
      // ⭐ Round 3 (R21) — 1 s, not 300 ms: `cap()` also makes this the READ ONLY scan's `lock_timeout`, and a parallel spec's TRUNCATE
      // (ACCESS EXCLUSIVE) must not be able to throw the scan out of `run()` instead of producing a `skippedLockTimeout`.
      const r = await run(p, new Date(), { lockTimeoutMs: 1_000 });
      expect(r.skippedLockTimeout).toEqual([ids[1]]);
      expect(r.failed).toEqual([]);
      expect(r.graceEntered).toBe(2);
      expect(await count(ids[1]!, 'member.grace_entered')).toBe(0);
      expect(await count(ids[0]!, 'member.grace_entered')).toBe(1);
      expect(await count(ids[2]!, 'member.grace_entered')).toBe(1);
    } finally {
      await held.release();
    }
    const retry = await run(p, new Date());
    expect(retry.skippedLockTimeout).toEqual([]);
    expect(await count(ids[1]!, 'member.grace_entered')).toBe(1);
  });

  it('⭐ a candidate that throws is `failed` with the error’s own message, and the others still run', async () => {
    const { p, ids } = await dueMembers(3);
    const r = await run(p, new Date(), {
      afterPreClassify: async (id) => {
        if (id === ids[1]) throw new Error('hook boom (test)');
      },
    });
    expect(r.failed).toEqual([{ memberId: ids[1], error: 'hook boom (test)' }]);
    expect(r.skippedLockTimeout).toEqual([]);
    expect(r.skippedRaced).toEqual([]);
    expect(r.graceEntered).toBe(2);
    expect(await count(ids[1]!, 'member.grace_entered')).toBe(0);
  });

  it('⭐ a state that moved between the scan and the candidate’s transaction → `skippedRaced`, nothing written for it', async () => {
    const { p, ids } = await dueMembers(3);
    const before = await types(ids[1]!);
    const r = await run(p, new Date(), {
      afterPreClassify: async (id) => {
        if (id !== ids[1]) return;
        await withPariwarScope(pool, p, async (_tx, client) => {
          await projectMemberState(client, {
            memberId: toMemberId(id),
            pariwarId: toPariwarId(p),
            eventType: 'member.withdrawal_completed',
            payload: { from_state: 'active', to_state: 'withdrawn', trigger: 'withdrawal', actor: 'system' },
            actorId: null,
          });
        });
      },
    });
    expect(r.candidates).toBe(3); // it WAS a candidate at pre-classification
    expect(r.skippedRaced).toEqual([ids[1]]);
    expect(r.graceEntered).toBe(2);
    expect(withoutMarker(await types(ids[1]!))).toEqual(withoutMarker([...before, 'member.withdrawal_completed'])); // ⛔ no grace, ⛔ nothing else from this tick
    expect(await count(ids[1]!, 'member.grace_entered')).toBe(0);
  });

  describe('the in-transaction re-classification (AC7 (e)): a change after pre-classification is classified under the key, not acted on', () => {
    // ⭐ Story 3.17a CHANGED this leg deliberately (AC6a): under 3.19 the member was counted in `paidInGrace` and left in grace.
    it('`restore` — a receipt lands (no state event) for a member in grace: RESTORED to active, ⛔ lapsed', async () => {
      const p = randomUUID();
      // ⭐ Round 3 (R19) — P was 100 days ago ⇒ `due` at pre-classification AND `graceEnd` (P + 91 d) is already PAST: a tick that went on
      // with the pre-classification year (a stale P) would lapse this member, so "⛔ lapsed" below can fail. (At 10 days `graceEnd` was
      // 81 days ahead and the assertion could not fail whatever the code did.)
      const id = await payer(p, 100, 'active-in-grace');
      const r = await run(p, new Date(), {
        afterPreClassify: async () => {
          await withPariwarScope(pool, p, async (_tx, client) => {
            await client.query(
              `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
               VALUES ($1, $2, $3, $4, 110, 'upi_intent', now() + interval '1 year')`,
              [id, p, `joining-route-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`],
            );
          });
        },
      });
      expect(r.candidates).toBe(1);
      expect(r.restoredPaid).toEqual([id]);
      expect(await types(id)).not.toContain('member.grace_expired');
      expect((await types(id)).at(-1)).toBe('member.vyawastha_shulk_paid');
    });

    // ⭐ Story 3.17a — the fee REQUIRED now graces a never-paid member (`renewal-required-grace.spec.ts`), so this leg asks with the fee
    // OPTIONAL: `due` before the transaction (the Day-0 marker), `never-paid` under the key.
    it('`never-paid` — the receipts are gone by the time the transaction reads: counted, nothing written', async () => {
      const { p, ids } = await dueMembers(1);
      const before = await types(ids[0]!);
      const r = await run(p, new Date(), {
        isFeeRequired: async () => false,
        afterPreClassify: async (id) => replicaSql(`DELETE FROM vyawastha_shulk_receipts WHERE member_id = $1`, [id]),
      });
      expect(r.candidates).toBe(1);
      expect(r.neverPaid).toEqual([ids[0]]);
      expect(withoutMarker(await types(ids[0]!))).toEqual(withoutMarker(before));
      expect(await count(ids[0]!, 'member.grace_entered')).toBe(0);
    });

    it('`no-anchor` — the identity profile is gone by the time the transaction reads: counted, nothing written', async () => {
      const { p, ids } = await dueMembers(1);
      const before = await types(ids[0]!);
      const r = await run(p, new Date(), {
        afterPreClassify: async (id) => replicaSql(`DELETE FROM member_kyc_profiles WHERE member_id = $1`, [id]),
      });
      expect(r.candidates).toBe(1);
      expect(r.noAnchor).toEqual([ids[0]]);
      expect(withoutMarker(await types(ids[0]!))).toEqual(withoutMarker(before));
      expect(await count(ids[0]!, 'member.grace_entered')).toBe(0);
    });
  });
});
