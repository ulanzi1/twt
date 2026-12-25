// Story 3.19 — code review round 2 (R3, R6, R7). The renewal-lifecycle cron WRAPPER, DB-free — the mirror of 3.14's
// `member-lock-in-expiry.test.ts`. The domain tick is MOCKED (its live-DB suites are `packages/domain/tests/integration/member/
// renewal-membership-year.spec.ts` and `renewal-tick-controls.spec.ts`; the wrapper's DB legs are `member-renewal-lifecycle.test.ts` and
// `member-renewal-cron-wrapper-live.test.ts`); here: the pg-boss wiring (queue, worker, cron, the STATED expiry and retry — ⛔ pg-boss's
// defaults), the clock, the bounds, the abort signal and the ring position reaching the tick, ONE aggregated alarm per kind per tick however
// many members it names, and a THROWING alarm sink that must not cost the day's reminders (R7).

import { member } from '@twt/domain';
import { QUEUE_NAMES, type QueueClient } from '@twt/queue';
import type pg from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { captureLogs } from './_captured-logs.js';

import {
  DEFAULT_RENEWAL_LIFECYCLE_CRON,
  RENEWAL_LIFECYCLE_BUDGET_MS,
  RENEWAL_LIFECYCLE_EXPIRE_SECONDS,
  RENEWAL_LIFECYCLE_LOCK_TIMEOUT_MS,
  RENEWAL_LIFECYCLE_QUERY_TIMEOUT_MS,
  RENEWAL_LIFECYCLE_STATEMENT_TIMEOUT_MS,
  RENEWAL_LIFECYCLE_TZ,
  registerMemberRenewalLifecycleCron,
  runMemberRenewalLifecycleTick,
} from '../src/member-renewal-lifecycle.js';

const tick = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return { ...actual, member: { ...actual.member, runRenewalLifecycleTick: tick.fn } };
});

const pool = {} as pg.Pool;

function emptyResult(over: Partial<member.RenewalTickResult> = {}): member.RenewalTickResult {
  return {
    scanned: 0,
    candidates: 0,
    validThroughReached: 0,
    graceEntered: 0,
    graceExpired: 0,
    lifted: 0,
    remindersDue: [],
    noAnchor: [],
    neverPaid: [],
    restoredPaid: [],
    graceWithoutEnd: [],
    liftHeld: [],
    switchReadFailed: [],
    skippedRaced: [],
    skippedLockTimeout: [],
    failed: [],
    unprocessed: [],
    deathReported: [],
    removed: [],
    resumeAfter: null,
    ...over,
  };
}

function fakeBoss(): QueueClient & { send: ReturnType<typeof vi.fn> } {
  return {
    createQueue: vi.fn().mockResolvedValue(undefined),
    work: vi.fn().mockResolvedValue('sub'),
    schedule: vi.fn().mockResolvedValue(undefined),
    send: vi.fn().mockResolvedValue('job'),
  } as unknown as QueueClient & { send: ReturnType<typeof vi.fn> };
}

/** The lifecycle worker the registrar handed to `boss.work` (the reminder sink is registered first, the lifecycle second). */
function lifecycleWorker(boss: QueueClient): (jobs: unknown[]) => Promise<Record<string, number>> {
  const call = vi.mocked(boss.work).mock.calls.find((c) => c[0] === QUEUE_NAMES.MEMBER_RENEWAL_LIFECYCLE);
  return call?.[1] as unknown as (jobs: unknown[]) => Promise<Record<string, number>>;
}

const ids = (n: number, prefix = 'm'): string[] => Array.from({ length: n }, (_, i) => `${prefix}-${i}`);

beforeEach(() => {
  tick.fn.mockReset();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('Story 3.19 — the renewal-lifecycle cron wrapper (AC6, AC8; DL6)', () => {
  it('the cadence is daily at 03:00 IST (unchanged)', () => {
    expect(DEFAULT_RENEWAL_LIFECYCLE_CRON).toBe('0 3 * * *');
    expect(RENEWAL_LIFECYCLE_TZ).toBe('Asia/Kolkata');
  });

  it('the expiry sits above the budget plus one candidate’s tail and inside the day; the pool’s query timeout sits just above the statement timeout and inside the expiry', () => {
    expect(RENEWAL_LIFECYCLE_EXPIRE_SECONDS * 1000).toBeGreaterThan(
      RENEWAL_LIFECYCLE_BUDGET_MS + RENEWAL_LIFECYCLE_LOCK_TIMEOUT_MS + 3 * RENEWAL_LIFECYCLE_STATEMENT_TIMEOUT_MS,
    );
    expect(RENEWAL_LIFECYCLE_EXPIRE_SECONDS).toBeLessThan(24 * 60 * 60);
    expect(RENEWAL_LIFECYCLE_QUERY_TIMEOUT_MS).toBeGreaterThan(RENEWAL_LIFECYCLE_STATEMENT_TIMEOUT_MS);
    expect(RENEWAL_LIFECYCLE_QUERY_TIMEOUT_MS).toBeLessThan(RENEWAL_LIFECYCLE_EXPIRE_SECONDS * 1000);
  });

  it('registers the reminder queue + sink, the lifecycle queue with the STATED expiry, the worker, and the cron with tz + ⛔ retry + the same expiry', async () => {
    const boss = fakeBoss();
    await registerMemberRenewalLifecycleCron(boss, { pool });
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUE_NAMES.RENEWAL_REMINDER);
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUE_NAMES.MEMBER_RENEWAL_LIFECYCLE, { expireInSeconds: RENEWAL_LIFECYCLE_EXPIRE_SECONDS });
    expect(boss.work).toHaveBeenCalledWith(QUEUE_NAMES.RENEWAL_REMINDER, expect.any(Function));
    expect(boss.work).toHaveBeenCalledWith(QUEUE_NAMES.MEMBER_RENEWAL_LIFECYCLE, expect.any(Function));
    expect(boss.schedule).toHaveBeenCalledWith(QUEUE_NAMES.MEMBER_RENEWAL_LIFECYCLE, DEFAULT_RENEWAL_LIFECYCLE_CRON, {}, {
      tz: RENEWAL_LIFECYCLE_TZ,
      retryLimit: 0,
      expireInSeconds: RENEWAL_LIFECYCLE_EXPIRE_SECONDS,
    });
  });

  it('an env-overridden cron reaches `boss.schedule` verbatim (the boot.ts seam)', async () => {
    const boss = fakeBoss();
    await registerMemberRenewalLifecycleCron(boss, { pool }, { cron: '*/5 * * * *', tz: 'UTC' });
    const call = vi.mocked(boss.schedule).mock.calls[0];
    expect(call?.[1]).toBe('*/5 * * * *');
    expect(call?.[3]).toMatchObject({ tz: 'UTC' });
  });

  it('the registered worker runs ONE tick through the domain and returns its counts, every counter included', async () => {
    const boss = fakeBoss();
    // ⭐ Round 3 (R15) — every count NON-ZERO and distinct, so forcing any one of them to 0 (or swapping two) changes the output.
    tick.fn.mockResolvedValue(
      emptyResult({
        scanned: 9,
        candidates: 3,
        validThroughReached: 4,
        graceEntered: 2,
        graceExpired: 1,
        remindersDue: [{ memberId: 'm1', pariwarId: 'p1', reminderOffsetDays: 30, validThrough: new Date('2026-12-01T00:00:00.000Z'), graceRemainingDays: 61 }],
        noAnchor: ['a'],
        neverPaid: ['b', 'c'],
        restoredPaid: ['d', 'e', 'f'],
        // ⭐ Story 3.17a — each distinct from every other count.
        lifted: 7,
        graceWithoutEnd: ids(8, 'w'),
        liftHeld: ids(10, 'h'),
        switchReadFailed: ids(11, 'p').map((pariwarId) => ({ pariwarId, error: 'x' })),
        failed: [{ memberId: 'g', error: 'x' }, { memberId: 'h', error: 'y' }, { memberId: 'i', error: 'z' }, { memberId: 'j', error: 'w' }],
        // ⭐ Story 3.14a (AC4) — a count distinct from every other.
        deathReported: ['k', 'l', 'm', 'n', 'o'],
        // ⭐ Story 3.14b (AC5) — distinct again.
        removed: ['p', 'q', 'r', 's', 't', 'u'],
      }),
    );
    await registerMemberRenewalLifecycleCron(boss, { pool, onAlarm: () => undefined });
    const out = await lifecycleWorker(boss)([{}, {}]);
    expect(tick.fn).toHaveBeenCalledTimes(1);
    expect(out).toEqual({
      jobs: 2,
      scanned: 9,
      candidates: 3,
      validThroughReached: 4,
      graceEntered: 2,
      graceExpired: 1,
      remindersDue: 1,
      noAnchor: 1,
      neverPaid: 2,
      lifted: 7,
      restoredPaid: 3,
      graceWithoutEnd: 8,
      liftHeld: 10,
      switchReadFailed: 11,
      failed: 4,
      deathReported: 5,
      removed: 6,
    });
  });

  // ⭐ Story 3.14a (AC4) — the per-tick info line carries the withheld-reminder count (nothing pinned the info JSON before), and a
  // reported member is a normal population: ⛔ an alarm for it, however many.
  it('the info line carries `deathReported` and `removed` (counts) and raises NO alarm for either', async () => {
    tick.fn.mockResolvedValue(emptyResult({ neverPaid: ['b'], deathReported: ['k', 'l'], removed: ['p', 'q', 'r'], lifted: 5, liftHeld: ids(4, 'h') }));
    const logs = captureLogs();
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    logs.restore();
    const line = logs.at('info').find((l) => l.msg === 'member-renewal-lifecycle');
    expect(line).toBeDefined();
    const payload = line as unknown as Record<string, number>;
    expect(payload['deathReported']).toBe(2);
    // ⭐ Story 3.14b (AC5) — a removed member is a normal population too.
    expect(payload['removed']).toBe(3);
    expect(payload['neverPaid']).toBe(1);
    // ⭐ Story 3.17a (`2026-12-25-643`) — so are members returned to active, and those a death report or a removal keeps where they are.
    expect(payload['lifted']).toBe(5);
    expect(payload['liftHeld']).toBe(4);
    expect(alarms).toEqual([]);
  });

  it('the injected clock, the pool and the bounds reach the domain tick (production passes no pariwarIds, no resume point, no signal)', async () => {
    const at = new Date('2026-12-13T21:30:00.000Z');
    tick.fn.mockResolvedValue(emptyResult());
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, now: () => at, onAlarm: () => undefined });
    expect(tick.fn).toHaveBeenCalledWith(
      pool,
      at,
      expect.objectContaining({
        budgetMs: RENEWAL_LIFECYCLE_BUDGET_MS,
        lockTimeoutMs: RENEWAL_LIFECYCLE_LOCK_TIMEOUT_MS,
        statementTimeoutMs: RENEWAL_LIFECYCLE_STATEMENT_TIMEOUT_MS,
        isFeeRequired: expect.any(Function),
      }),
    );
    const opts = tick.fn.mock.calls[0]?.[2] as Record<string, unknown>;
    for (const key of ['pariwarIds', 'startAfter', 'signal']) expect(opts).not.toHaveProperty(key);
  });

  it("⭐ the job's abort signal reaches the domain tick", async () => {
    const boss = fakeBoss();
    tick.fn.mockResolvedValue(emptyResult());
    await registerMemberRenewalLifecycleCron(boss, { pool, onAlarm: () => undefined });
    const signal = new AbortController().signal;
    await lifecycleWorker(boss)([{ signal }]);
    expect(tick.fn.mock.calls[0]?.[2]).toMatchObject({ signal });
  });

  it('a clean tick, and a tick whose only news is `neverPaid` or `skippedRaced`, raise no alarm', async () => {
    const alarms: string[] = [];
    tick.fn.mockResolvedValueOnce(emptyResult({ candidates: 2, graceEntered: 2 }));
    tick.fn.mockResolvedValueOnce(emptyResult({ neverPaid: ids(500), skippedRaced: ['r1'] }));
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toEqual([]);
  });

  it('⭐ AC6 — active members with no membership year: ONE alarm per tick naming the exact count, a sample of ids, and the rest as “+N more”', async () => {
    tick.fn.mockResolvedValue(emptyResult({ noAnchor: ids(45) }));
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('45 member(s) have no membership year');
    expect(alarms[0]).toContain('m-0');
    expect(alarms[0]).toContain('(+25 more)');
    expect(alarms[0]).not.toContain('m-20,'); // the 21st id is not named
  });

  it('⭐ 3.17a AC2 — members in grace with no known end: ONE alarm, the count exact', async () => {
    tick.fn.mockResolvedValue(emptyResult({ graceWithoutEnd: ids(2, 'w') }));
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('2 member(s) are in grace with no recorded end');
    expect(alarms[0]).toContain('w-0, w-1');
  });

  it('⭐ 3.17a AC4 — a switch read that failed around the reader: one alarm per Pariwar, in the reader’s own words', async () => {
    tick.fn.mockResolvedValue(emptyResult({ switchReadFailed: [{ pariwarId: 'pw-1', error: 'no connection (test)' }] }));
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('joining_fee_required unreadable for Pariwar pw-1');
    expect(alarms[0]).toContain('no connection (test)');
    expect(alarms[0]).toContain('not retried');
  });

  // (3.19 counted them as `paidInGrace` and left them in grace; Story 3.17a restores them — AC6a.)
  it('⭐ AC6a — members restored because they had paid: ONE alarm, the count exact', async () => {
    tick.fn.mockResolvedValue(emptyResult({ restoredPaid: ids(3, 'g') }));
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('3 member(s) had paid but were still in grace or lapsed');
    expect(alarms[0]).toContain('g-0, g-1, g-2');
  });

  it('failed candidates, lock-timed-out candidates and an early stop each raise ONE alarm; raced members raise none', async () => {
    tick.fn.mockResolvedValue(
      emptyResult({
        candidates: 6,
        failed: [
          { memberId: 'f1', error: 'boom' },
          { memberId: 'f2', error: 'bang' },
        ],
        unprocessed: ['u1', 'u2', 'u3'],
        skippedRaced: ['r1'],
        skippedLockTimeout: ['t1'],
      }),
    );
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(3);
    expect(alarms.find((a) => a.includes('2 member(s) failed'))).toContain('f1 (boom), f2 (bang)');
    expect(alarms.find((a) => a.includes('timed out waiting for their lock'))).toContain('t1');
    expect(alarms.find((a) => a.includes('stopped early'))).toContain('3 member(s) left for the next tick');
    expect(alarms.join('\n')).not.toContain('r1');
  });

  it('⭐ R6 — the early-stop alarm does not blame the time budget alone: a cancelled job reaches the same line', async () => {
    tick.fn.mockResolvedValue(emptyResult({ unprocessed: ['u1'] }));
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('time budget ran out');
    expect(alarms[0]).toContain('the job was cancelled');
  });

  it('many lock-timed-out members are ONE aggregated alarm with an exact count', async () => {
    tick.fn.mockResolvedValue(emptyResult({ skippedLockTimeout: ids(30, 't') }));
    const alarms: string[] = [];
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('30 member(s) timed out waiting for their lock');
    expect(alarms[0]).toContain('(+10 more)');
  });

  // The resume point is the wrapper's to keep between ticks (process memory) — 3.14's R1-P2 shape.
  it('⭐ the registered worker carries `resumeAfter` into the NEXT tick as `startAfter`; a full pass (null) starts over', async () => {
    const boss = fakeBoss();
    tick.fn
      .mockResolvedValueOnce(emptyResult({ candidates: 3, unprocessed: ['m-9'], resumeAfter: 'm-5' }))
      .mockResolvedValueOnce(emptyResult({ candidates: 3, resumeAfter: null }))
      .mockResolvedValueOnce(emptyResult());
    await registerMemberRenewalLifecycleCron(boss, { pool, onAlarm: () => undefined });
    const handler = lifecycleWorker(boss);
    await handler([{}]);
    await handler([{}]);
    await handler([{}]);
    const opts = tick.fn.mock.calls.map((call) => call[2] as Record<string, unknown>);
    expect(opts[0]).not.toHaveProperty('startAfter');
    expect(opts[1]).toMatchObject({ startAfter: 'm-5' });
    expect(opts[2]).not.toHaveProperty('startAfter');
  });

  it('⭐ a tick that THROWS leaves the resume point where it was; a scan failure propagates (the next daily tick runs anyway)', async () => {
    const progress = { startAfter: 'm-5' as string | null };
    tick.fn.mockRejectedValueOnce(new Error('scan failed')).mockResolvedValueOnce(emptyResult());
    await expect(runMemberRenewalLifecycleTick(fakeBoss(), { pool, progress, onAlarm: () => undefined })).rejects.toThrow('scan failed');
    expect(progress.startAfter).toBe('m-5');
    await runMemberRenewalLifecycleTick(fakeBoss(), { pool, progress, onAlarm: () => undefined });
    expect(tick.fn.mock.calls[1]?.[2]).toMatchObject({ startAfter: 'm-5' });
    expect(progress.startAfter).toBeNull();
  });

  it('each due reminder is published once with the singleton key {member}-{P date}-{offset} and a nudge carrying P (AC8)', async () => {
    const boss = fakeBoss();
    const validThrough = new Date('2026-12-01T05:30:00.000Z');
    tick.fn.mockResolvedValue(
      emptyResult({
        remindersDue: [
          { memberId: 'm1', pariwarId: 'p1', reminderOffsetDays: 30, validThrough, graceRemainingDays: 61 },
          { memberId: 'm2', pariwarId: 'p1', reminderOffsetDays: 89, validThrough, graceRemainingDays: 2 },
        ],
      }),
    );
    await runMemberRenewalLifecycleTick(boss, { pool, onAlarm: () => undefined });
    expect(boss.send).toHaveBeenCalledTimes(2);
    expect(boss.send).toHaveBeenNthCalledWith(
      1,
      QUEUE_NAMES.RENEWAL_REMINDER,
      { member_id: 'm1', pariwar_id: 'p1', reminder_offset_days: 30, valid_through: validThrough.toISOString(), grace_remaining_days: 61 },
      { singletonKey: 'm1-2026-12-01-30' },
    );
    expect(vi.mocked(boss.send).mock.calls[1]?.[2]).toEqual({ singletonKey: 'm2-2026-12-01-89' });
  });

  // ⭐ R7 — the transitions are committed before the alarms run, and a reminder fires only on its exact IST day and is not retried.
  describe('⭐ R7 — a THROWING alarm sink', () => {
    const reminders: member.RenewalReminder[] = [
      { memberId: 'm1', pariwarId: 'p1', reminderOffsetDays: 30, validThrough: new Date('2026-12-01T00:00:00.000Z'), graceRemainingDays: 61 },
      { memberId: 'm2', pariwarId: 'p1', reminderOffsetDays: 60, validThrough: new Date('2026-12-01T00:00:00.000Z'), graceRemainingDays: 31 },
    ];

    it('does not stop the day’s reminders from being published, and the sink’s failure is logged', async () => {
      const boss = fakeBoss();
      const logged = captureLogs();
      tick.fn.mockResolvedValue(emptyResult({ noAnchor: ['a'], failed: [{ memberId: 'f', error: 'boom' }], remindersDue: reminders }));
      const sink = vi.fn(() => {
        throw new Error('alarm sink down (test)');
      });
      const out = await runMemberRenewalLifecycleTick(boss, { pool, onAlarm: sink });
      expect(sink).toHaveBeenCalledTimes(2); // each alarm still tried, none short-circuits the next
      expect(boss.send).toHaveBeenCalledTimes(2);
      expect(out.remindersDue).toHaveLength(2);
      logged.restore();
      const lines = logged.raw();
      expect(lines.filter((l) => l.includes('alarm sink threw') && l.includes('alarm sink down (test)'))).toHaveLength(2);
    });

    it('a failing PUBLISH still alarms, and the next reminder is still published', async () => {
      const boss = fakeBoss();
      boss.send.mockRejectedValueOnce(Object.assign(new Error('queue down'), { code: 'ECONN' })).mockResolvedValueOnce('job');
      tick.fn.mockResolvedValue(emptyResult({ remindersDue: reminders }));
      const alarms: string[] = [];
      await runMemberRenewalLifecycleTick(boss, { pool, onAlarm: (m) => alarms.push(m) });
      expect(boss.send).toHaveBeenCalledTimes(2);
      expect(alarms).toHaveLength(1);
      expect(alarms[0]).toContain('failed to publish reminder m1-2026-12-01-30');
      expect(alarms[0]).toContain('ECONN');
    });
  });
});
