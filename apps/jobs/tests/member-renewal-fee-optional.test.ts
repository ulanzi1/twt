// Story 3.17 (DL7; AC 10) — renewal while the joining fee is OPTIONAL (the default). Live DB (:5433), SEEDED streams
// (grace is unreachable in production — row `3-14` makes `active` reachable).
//
//   · fee optional (no version row): an `active` candidate past `valid_through` gets the Day-0 marker but ⛔ `grace_entered`
//     and ⛔ reminder; an `active-in-grace` candidate past +91 days gets ⛔ `grace_expired`;
//   · a switch read ERROR skips that Pariwar's candidates (grace, expiry, reminders) and the next Pariwar's are processed;
//   · the switch is read ONCE per Pariwar per tick (⛔ a per-member read);
//   · a Pariwar where the fee is required does not change a candidate of another Pariwar.
// Every tick runs with the cron wrapper's own reader (`createJoiningFeeRequiredReader`); `resolve` is wrapped only to
// count or to throw for ONE Pariwar. (The wrapper `runMemberRenewalLifecycleTick` itself — its `onError` → alarm wiring and the
// reader it builds — is `member-renewal-cron-wrapper-live.test.ts`'s, R20.)
//
// Code review R5 / R17 / R21 (2026-11-28) — what the first cut could not catch:
//   · R5  the SAVEPOINT recovery: a `resolve` that fails IN SQL (25P02) must not take the candidate's Day-0 marker with it;
//   · R17 a THROWING alarm sink must not break the once-per-Pariwar memo;
//   · R21 a reminder assertion that CAN fail (a real offset + a required-fee control), the expiry skip in a broken Pariwar, the
//         memoised error for a SECOND candidate, and a second tick (the Day-0 marker is once, not once a day).

import { randomUUID } from 'node:crypto';

import { featureFlags, ids, member, withPariwarScope, createDb, type CreatedDb } from '@twt/domain';
import { sql } from 'drizzle-orm';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createJoiningFeeRequiredReader, JOINING_FEE_REQUIRED_FLAG } from '../src/member-renewal-lifecycle.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const DAY_MS = 24 * 60 * 60 * 1000;
type Json = Record<string, unknown>;

function sequenceFor(target: 'active' | 'active-in-grace'): Array<[string, Json]> {
  const seq: Array<[string, Json]> = [
    ['member.signup_initiated', { from_state: null, to_state: 'pending-kyc', trigger: 'signup', actor: 'member' }],
    ['member.kyc_manual_fallback', { from_state: 'pending-kyc', to_state: 'pending-fee', trigger: 'kyc_manual', actor: 'member', reason: 'm' }],
    ['member.joining_submitted', { from_state: 'pending-fee', to_state: 'lock-in', trigger: 'joining_submitted', actor: 'member' }],
    ['member.lock_in_expired', { from_state: 'lock-in', to_state: 'active', trigger: 'expiry', actor: 'system', kyc_verified: true }],
  ];
  if (target === 'active-in-grace') {
    seq.push(['member.grace_entered', { from_state: 'active', to_state: 'active-in-grace', trigger: 'grace', actor: 'system' }]);
  }
  return seq;
}

describe.skipIf(!hasDatabase)('Story 3.17 — renewal while the fee is optional (:5433)', { timeout: 30000 }, () => {
  let pool: pg.Pool;
  let created: CreatedDb;

  beforeAll(() => {
    created = createDb(DATABASE_URL!, { max: 4, ssl: false });
    pool = created.pool;
  });
  afterAll(() => pool.end());

  /** A member at `target` with a (voluntary) payment whose horizon is `validThrough` — the scan is receipt-keyed (F12). */
  async function seed(target: 'active' | 'active-in-grace', validThrough: Date, pariwarId: string = randomUUID()) {
    const memberId = randomUUID();
    await withPariwarScope(pool, pariwarId, async (_tx, client) => {
      for (const [eventType, payload] of sequenceFor(target)) {
        await member.projectMemberState(client, {
          memberId: ids.memberId(memberId), pariwarId: ids.pariwarId(pariwarId), eventType: eventType as never, actorId: memberId, payload,
        });
      }
    });
    await pool.query(
      `INSERT INTO vyawastha_shulk_receipts (member_id, pariwar_id, tr, utr, amount_inr, payment_method, valid_through)
       VALUES ($1, $2, $3, $4, 110, 'upi_intent', $5)`,
      [memberId, pariwarId, `seed-${randomUUID()}`, `${Math.floor(1e11 + Math.random() * 9e11)}`, validThrough.toISOString()],
    );
    return { memberId, pariwarId };
  }

  async function requireFee(pariwarId: string): Promise<void> {
    await pool.query(
      `INSERT INTO feature_flag_versions
         (flag_key, pariwar_id, version, cohort_definition, state, fallback_default, owner, dead_by, effective_from, effective_until, rationale)
       VALUES ($1, $2, 2, '{"clauses":[]}'::jsonb, 'full', false, 'solo-builder', '2027-12-31', '2020-01-01T00:00:00Z', NULL, 'Story 3.17 test: fee required')`,
      [JOINING_FEE_REQUIRED_FLAG, pariwarId],
    );
  }

  async function types(memberId: string): Promise<string[]> {
    const r = await pool.query<{ event_type: string }>(`SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`, [memberId]);
    return r.rows.map((x) => x.event_type);
  }

  /** How many events of `eventType` this member's stream holds — straight SQL on `events_log`. */
  async function countOf(memberId: string, eventType: string): Promise<number> {
    const r = await pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM events_log WHERE stream_id = $1 AND event_type = $2`, [memberId, eventType]);
    return r.rows[0]?.n ?? 0;
  }

  const tick = (at: Date, opts: Parameters<typeof createJoiningFeeRequiredReader>[1] = {}) =>
    member.runRenewalLifecycleTick(pool, at, { isFeeRequired: createJoiningFeeRequiredReader(at, opts) });

  /** `console.error` lines while a leg runs (the domain logs each skipped candidate there) — restored by the caller. */
  function captureConsoleError(): { lines: string[]; restore: () => void } {
    const lines: string[] = [];
    const spy = vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      lines.push(args.map((a) => String(a)).join(' '));
    });
    return { lines, restore: () => spy.mockRestore() };
  }

  /** A `resolve` that throws a PLAIN error for ONE Pariwar (counting its reads) and reads the real switch for any other. */
  function resolveThrowingFor(pariwarId: string, counter: { reads: number }): typeof featureFlags.resolveFlagAudited {
    return (async (...args: Parameters<typeof featureFlags.resolveFlagAudited>) => {
      if (String(args[2]) === pariwarId) {
        counter.reads += 1;
        throw new Error('flag store unreachable (test)');
      }
      return featureFlags.resolveFlagAudited(...args);
    }) as typeof featureFlags.resolveFlagAudited;
  }

  it('AC 10: fee optional (the default) — the Day-0 marker, but ⛔ grace_entered and ⛔ reminder; ⛔ grace_expired after +91 days', async () => {
    const active = await seed('active', new Date(Date.now() - 30 * DAY_MS)); // +30: a reminder day, past +1
    const inGrace = await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS)); // past +91
    const result = await tick(new Date());

    const a = await types(active.memberId);
    expect(a).toContain('member.valid_through_reached');
    expect(a).not.toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === active.memberId)).toHaveLength(0);
    expect(await types(inGrace.memberId)).not.toContain('member.grace_expired');
    expect(result.remindersDue.filter((r) => r.memberId === inGrace.memberId)).toHaveLength(0);

    // R21 — a SECOND tick (the next cron run): the Day-0 marker is emitted ONCE for the cycle, not once a tick. `toContain` above
    // would pass a marker re-emitted on every run; the count cannot. (A real `now`, ⛔ a future one: the tick scans every tenant.)
    expect(await countOf(active.memberId, 'member.valid_through_reached')).toBe(1);
    await tick(new Date());
    expect(await countOf(active.memberId, 'member.valid_through_reached')).toBe(1);
    expect(await types(active.memberId)).not.toContain('member.grace_entered');
    expect(await types(inGrace.memberId)).not.toContain('member.grace_expired');
  });

  // R21 — the in-grace "no reminder" assertion above sits on +92, which is NOT a reminder offset, so it cannot fail. THIS leg
  // seeds every member on a REAL offset (+30 / +60 / +75 / +89), and each has a CONTROL: the SAME seed in a Pariwar where the
  // fee is required DOES remind — so an optional Pariwar's zero is the switch, not an off-cadence day.
  it('R21: fee optional — an in-grace member ON a reminder offset (+30/+60/+75/+89) gets ⛔ reminder; the same seed with the fee required DOES (the control)', async () => {
    const base = Date.now();
    const rows: Array<{ offset: number; optional: { memberId: string }; required: { memberId: string } }> = [];
    for (const offset of member.RENEWAL_REMINDER_OFFSETS) {
      const optional = await seed('active-in-grace', new Date(base - offset * DAY_MS));
      const required = await seed('active-in-grace', new Date(base - offset * DAY_MS));
      await requireFee(required.pariwarId);
      rows.push({ offset, optional, required });
    }
    const result = await tick(new Date());
    for (const { offset, optional, required } of rows) {
      const control = result.remindersDue.filter((r) => r.memberId === required.memberId);
      expect(control, `control: the fee-required seed at +${offset} must remind`).toHaveLength(1);
      expect(control[0]?.reminderOffsetDays).toBe(offset);
      expect(result.remindersDue.filter((r) => r.memberId === optional.memberId), `optional seed at +${offset}`).toHaveLength(0);
    }
  });

  it('AC 10: a switch read ERROR skips that Pariwar’s candidates, and the next Pariwar’s are processed', async () => {
    const broken = await seed('active', new Date(Date.now() - 30 * DAY_MS));
    const fine = await seed('active', new Date(Date.now() - 30 * DAY_MS));
    // R21 — an `active-in-grace` member past +91 in EACH Pariwar: the broken one's expiry is skipped; the fine one's (the
    // control — the fee is required there) IS expired, so "no grace_expired" in the broken Pariwar can fail.
    const brokenInGrace = await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS), broken.pariwarId);
    const fineInGrace = await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS), fine.pariwarId);
    await requireFee(broken.pariwarId); // required — so only the ERROR can explain a skip
    await requireFee(fine.pariwarId);
    const errors: string[] = [];
    const result = await tick(new Date(), {
      resolve: (async (...args: Parameters<typeof featureFlags.resolveFlagAudited>) => {
        if (String(args[2]) === broken.pariwarId) throw new Error('flag store unreachable (test)');
        return featureFlags.resolveFlagAudited(...args);
      }) as typeof featureFlags.resolveFlagAudited,
      onError: (p) => errors.push(p),
    });
    expect(errors).toEqual([broken.pariwarId]);
    expect(await types(broken.memberId)).not.toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === broken.memberId)).toHaveLength(0);
    expect(await types(fine.memberId)).toContain('member.grace_entered');
    expect(result.remindersDue.filter((r) => r.memberId === fine.memberId)).toHaveLength(1);
    // R21 — the expiry skip: the broken Pariwar's member past +91 keeps its grace (and a read error is memoised — one alarm,
    // although the Pariwar has two candidates); the fine Pariwar's, the control, is expired.
    expect(await types(brokenInGrace.memberId)).not.toContain('member.grace_expired');
    expect(await types(fineInGrace.memberId)).toContain('member.grace_expired');
  });

  // R5 — the SAVEPOINT recovery, proven. The legs above throw a plain JS error BEFORE any SQL runs, so Postgres is never put
  // in 25P02 and deleting the SAVEPOINT / ROLLBACK TO / RELEASE lines leaves them green. Here the injected `resolve` RUNS FAILING
  // SQL on the candidate's own tx (`SELECT 1/0`): without the reader's `ROLLBACK TO SAVEPOINT` the tx stays aborted, the domain's
  // `catch … return` lets `withPariwarScope` COMMIT it (which Postgres answers as a ROLLBACK), and the Day-0 marker the tick
  // already counted is LOST.
  it('R5: a switch read that FAILS IN SQL (25P02) — the SAVEPOINT recovers the tx: the Day-0 marker is COMMITTED, the broken Pariwar skipped, the next Pariwar processed', async () => {
    const broken = await seed('active', new Date(Date.now() - 30 * DAY_MS));
    const fine = await seed('active', new Date(Date.now() - 30 * DAY_MS));
    await requireFee(broken.pariwarId); // required — so only the ERROR can explain a skip
    await requireFee(fine.pariwarId);
    const failures: unknown[] = [];
    const result = await tick(new Date(), {
      resolve: (async (...args: Parameters<typeof featureFlags.resolveFlagAudited>) => {
        // (a failure that is NOT a JS throw: a real statement error on the candidate's own scope tx)
        if (String(args[2]) === broken.pariwarId) await args[0].execute(sql`SELECT 1/0`);
        return featureFlags.resolveFlagAudited(...args);
      }) as typeof featureFlags.resolveFlagAudited,
      onError: (_p, err) => failures.push(err),
    });

    // The failure really was a SQL error (the control for "the tx was aborted"), seen once.
    expect(failures).toHaveLength(1);
    const e = failures[0] as { message?: string; cause?: { message?: string } };
    expect(`${e.message ?? ''} ${e.cause?.message ?? ''}`).toMatch(/division by zero/i);
    // The Day-0 marker is COMMITTED (SQL on events_log), the member is still `active`, and nothing else happened.
    expect(await countOf(broken.memberId, 'member.valid_through_reached')).toBe(1);
    expect(await countOf(broken.memberId, 'member.grace_entered')).toBe(0);
    const state = await pool.query<{ state: string }>(`SELECT state FROM members WHERE member_id = $1`, [broken.memberId]);
    expect(state.rows[0]?.state).toBe('active');
    expect(result.remindersDue.filter((r) => r.memberId === broken.memberId)).toHaveLength(0);
    // The next Pariwar in the same tick is processed (the control).
    expect(await countOf(fine.memberId, 'member.valid_through_reached')).toBe(1);
    expect(await countOf(fine.memberId, 'member.grace_entered')).toBe(1);
    expect(result.remindersDue.filter((r) => r.memberId === fine.memberId)).toHaveLength(1);
  });

  // R21 — the MEMOISED error: a broken Pariwar with TWO candidates is read ONCE; the second candidate re-throws the memoised error
  // (its own skip line carries the same message), and the alarm fires once.
  it('R21: a broken Pariwar with TWO candidates — ONE read, ONE alarm; the second candidate re-throws the memoised error; both skipped', async () => {
    const p = randomUUID();
    const first = await seed('active', new Date(Date.now() - 30 * DAY_MS), p);
    const second = await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS), p); // past +91: its expiry is skipped too
    await requireFee(p);
    const counter = { reads: 0 };
    const errors: string[] = [];
    const logged = captureConsoleError();
    try {
      await tick(new Date(), { resolve: resolveThrowingFor(p, counter), onError: (pp) => errors.push(pp) });
    } finally {
      logged.restore();
    }
    expect(counter.reads).toBe(1);
    expect(errors).toEqual([p]);
    const skipLines = logged.lines.filter((l) => l.includes(p) && l.includes('skipped this tick'));
    expect(skipLines, 'one skip line per candidate, each with the SAME (memoised) error').toHaveLength(2);
    for (const l of skipLines) expect(l).toContain('flag store unreachable (test)');
    expect(await types(first.memberId)).not.toContain('member.grace_entered');
    expect(await types(second.memberId)).not.toContain('member.grace_expired');
  });

  // R17 — a THROWING alarm sink. The reader now memoises the ORIGINAL error first, then calls `onError` inside its own
  // try/catch: the sink's failure is logged and masks nothing, and the Pariwar is still read ONCE. (The old order — `onError`
  // before `memo.set` — let the sink's throw escape: the Pariwar was re-read, re-savepointed and re-alarmed per candidate, and
  // the candidates saw the SINK's error, not the flag store's.)
  it('R17: an alarm sink that THROWS — the Pariwar is still read ONCE; later candidates re-throw the memoised ORIGINAL error; the sink failure is logged', async () => {
    const p = randomUUID();
    await seed('active', new Date(Date.now() - 30 * DAY_MS), p);
    await seed('active', new Date(Date.now() - 30 * DAY_MS), p);
    await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS), p);
    await requireFee(p);
    const counter = { reads: 0 };
    let sinkCalls = 0;
    const logged = captureConsoleError();
    try {
      await tick(new Date(), {
        resolve: resolveThrowingFor(p, counter),
        onError: (pp) => {
          if (pp !== p) return;
          sinkCalls += 1;
          throw new Error('alarm sink down (test)');
        },
      });
    } finally {
      logged.restore();
    }
    expect(counter.reads).toBe(1);
    expect(sinkCalls).toBe(1);
    const mine = logged.lines.filter((l) => l.includes(p));
    expect(mine.filter((l) => l.includes('alarm sink threw') && l.includes('alarm sink down (test)'))).toHaveLength(1);
    const skipLines = mine.filter((l) => l.includes('skipped this tick'));
    expect(skipLines, 'every one of the three candidates is skipped with the ORIGINAL error').toHaveLength(3);
    for (const l of skipLines) {
      expect(l).toContain('flag store unreachable (test)');
      expect(l).not.toContain('alarm sink down');
    }
  });

  it('AC 10: the switch is read ONCE per Pariwar per tick', async () => {
    const p = randomUUID();
    await seed('active', new Date(Date.now() - 2 * DAY_MS), p);
    await seed('active', new Date(Date.now() - 2 * DAY_MS), p);
    await seed('active-in-grace', new Date(Date.now() - 92 * DAY_MS), p);
    await requireFee(p);
    let readsForP = 0;
    await tick(new Date(), {
      resolve: (async (...args: Parameters<typeof featureFlags.resolveFlagAudited>) => {
        if (String(args[2]) === p) readsForP += 1;
        return featureFlags.resolveFlagAudited(...args);
      }) as typeof featureFlags.resolveFlagAudited,
    });
    expect(readsForP).toBe(1);
  });

  it('AC 10: a Pariwar where the fee is required does not change a candidate of another Pariwar', async () => {
    const required = await seed('active', new Date(Date.now() - 2 * DAY_MS));
    const optional = await seed('active', new Date(Date.now() - 2 * DAY_MS));
    await requireFee(required.pariwarId);
    await tick(new Date());
    expect(await types(required.memberId)).toContain('member.grace_entered');
    expect(await types(optional.memberId)).not.toContain('member.grace_entered');
    expect(await types(optional.memberId)).toContain('member.valid_through_reached');
  });
});
