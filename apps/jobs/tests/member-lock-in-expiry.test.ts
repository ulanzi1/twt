// Story 3.14 (AC8, Task 3.4) — the lock-in expiry cron WRAPPER, DB-free. The domain tick is mocked (its own live-DB spec is
// `packages/domain/tests/integration/member/lock-in-expiry.spec.ts`); here: the pg-boss wiring (queue, worker, cron, the
// STATED expiry and retry — ⛔ pg-boss's defaults), the clock and the bounds reaching the tick, and ONE aggregated alarm per
// kind per tick however many members it names.

import { member } from '@twt/domain';
import { QUEUE_NAMES, type QueueClient } from '@twt/queue';
import type pg from 'pg';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_LOCK_IN_EXPIRY_CRON,
  LOCK_IN_EXPIRY_BUDGET_MS,
  LOCK_IN_EXPIRY_EXPIRE_SECONDS,
  LOCK_IN_EXPIRY_LOCK_TIMEOUT_MS,
  LOCK_IN_EXPIRY_QUERY_TIMEOUT_MS,
  LOCK_IN_EXPIRY_STATEMENT_TIMEOUT_MS,
  LOCK_IN_EXPIRY_TZ,
  registerMemberLockInExpiryCron,
  runMemberLockInExpiryTick,
} from '../src/member-lock-in-expiry.js';

const tick = vi.hoisted(() => ({ fn: vi.fn() }));
vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return { ...actual, member: { ...actual.member, runLockInExpiryTick: tick.fn } };
});

const pool = {} as pg.Pool;

function emptyResult(over: Partial<member.LockInExpiryTickResult> = {}): member.LockInExpiryTickResult {
  return {
    candidates: 0,
    expiredActive: [],
    expiredPendingValid: [],
    skippedNoClock: [],
    skippedRaced: [],
    skippedLockTimeout: [],
    failed: [],
    unprocessed: [],
    resumeAfter: null,
    ...over,
  };
}

function fakeBoss(): QueueClient {
  return {
    createQueue: vi.fn().mockResolvedValue(undefined),
    work: vi.fn().mockResolvedValue('sub'),
    schedule: vi.fn().mockResolvedValue(undefined),
  } as unknown as QueueClient;
}

beforeEach(() => {
  tick.fn.mockReset();
});

describe('Story 3.14 — the lock-in expiry cron wrapper (AC8)', () => {
  it('the cadence is hourly at :10 IST (DL2 A)', () => {
    expect(DEFAULT_LOCK_IN_EXPIRY_CRON).toBe('10 * * * *');
    expect(LOCK_IN_EXPIRY_TZ).toBe('Asia/Kolkata');
  });

  it('the expiry sits above the budget and below the next hour; the timeouts are well inside it', () => {
    expect(LOCK_IN_EXPIRY_EXPIRE_SECONDS * 1000).toBeGreaterThan(LOCK_IN_EXPIRY_BUDGET_MS + LOCK_IN_EXPIRY_LOCK_TIMEOUT_MS + 3 * LOCK_IN_EXPIRY_STATEMENT_TIMEOUT_MS);
    expect(LOCK_IN_EXPIRY_EXPIRE_SECONDS).toBeLessThan(60 * 60);
  });

  it('registers the queue with the stated expiry, the worker, and the cron with tz + ⛔ retry + the same expiry', async () => {
    const boss = fakeBoss();
    await registerMemberLockInExpiryCron(boss, { pool });
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUE_NAMES.MEMBER_LOCK_IN_EXPIRY, {
      expireInSeconds: LOCK_IN_EXPIRY_EXPIRE_SECONDS,
    });
    expect(boss.work).toHaveBeenCalledWith(QUEUE_NAMES.MEMBER_LOCK_IN_EXPIRY, expect.any(Function));
    expect(boss.schedule).toHaveBeenCalledWith(QUEUE_NAMES.MEMBER_LOCK_IN_EXPIRY, DEFAULT_LOCK_IN_EXPIRY_CRON, {}, {
      tz: LOCK_IN_EXPIRY_TZ,
      retryLimit: 0,
      expireInSeconds: LOCK_IN_EXPIRY_EXPIRE_SECONDS,
    });
  });

  it('an env-overridden cron reaches `boss.schedule` verbatim (the boot.ts seam)', async () => {
    const boss = fakeBoss();
    await registerMemberLockInExpiryCron(boss, { pool }, { cron: '*/5 * * * *' });
    expect(vi.mocked(boss.schedule).mock.calls[0]?.[1]).toBe('*/5 * * * *');
  });

  it('the registered worker runs ONE tick through the domain and returns its counts', async () => {
    const boss = fakeBoss();
    tick.fn.mockResolvedValue(emptyResult({ candidates: 3, expiredActive: ['a'], expiredPendingValid: ['b', 'c'] }));
    await registerMemberLockInExpiryCron(boss, { pool, onAlarm: () => undefined });
    const handler = vi.mocked(boss.work).mock.calls[0]?.[1] as unknown as (jobs: unknown[]) => Promise<Record<string, number>>;
    const out = await handler([{}]);
    expect(tick.fn).toHaveBeenCalledTimes(1);
    expect(out).toMatchObject({ jobs: 1, candidates: 3, expiredActive: 1, expiredPendingValid: 2, skippedNoClock: 0, failed: 0 });
  });

  it('the injected clock, the pool and the bounds reach the domain tick (production passes no pariwarIds)', async () => {
    const at = new Date('2026-12-12T04:40:00.000Z');
    tick.fn.mockResolvedValue(emptyResult());
    await runMemberLockInExpiryTick({ pool, now: () => at, onAlarm: () => undefined });
    expect(tick.fn).toHaveBeenCalledWith(pool, at, {
      budgetMs: LOCK_IN_EXPIRY_BUDGET_MS,
      lockTimeoutMs: LOCK_IN_EXPIRY_LOCK_TIMEOUT_MS,
      statementTimeoutMs: LOCK_IN_EXPIRY_STATEMENT_TIMEOUT_MS,
    });
  });

  it('members with no readable lock-in record: ONE alarm per tick naming the count, however many there are', async () => {
    const many = Array.from({ length: 45 }, (_, i) => `m-${i}`);
    tick.fn.mockResolvedValue(emptyResult({ candidates: 45, skippedNoClock: many }));
    const alarms: string[] = [];
    await runMemberLockInExpiryTick({ pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('45 member(s) in lock-in have no readable lock-in start record');
    expect(alarms[0]).toContain('m-0');
    expect(alarms[0]).toContain('(+25 more)');
  });

  it('failed candidates, lock-timed-out candidates and a spent budget each raise ONE alarm; raced members raise none (R2-P5)', async () => {
    tick.fn.mockResolvedValue(
      emptyResult({
        candidates: 6,
        failed: [
          { memberId: 'f1', error: 'boom' },
          { memberId: 'f2', error: 'bang' },
        ],
        unprocessed: ['u1'],
        skippedRaced: ['r1'],
        skippedLockTimeout: ['t1'],
      }),
    );
    const alarms: string[] = [];
    await runMemberLockInExpiryTick({ pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(3);
    expect(alarms.find((a) => a.includes('2 member(s) failed'))).toContain('f1 (boom)');
    expect(alarms.find((a) => a.includes('timed out waiting for their lock'))).toContain('t1');
    expect(alarms.find((a) => a.includes('time budget ran out'))).toContain('1 member(s) left');
    expect(alarms.join('\n')).not.toContain('r1');
  });

  it('⭐ R2-P5 — many lock-timed-out members are ONE aggregated alarm with an exact count', async () => {
    const many = Array.from({ length: 30 }, (_, i) => `t-${i}`);
    tick.fn.mockResolvedValue(emptyResult({ candidates: 30, skippedLockTimeout: many }));
    const alarms: string[] = [];
    await runMemberLockInExpiryTick({ pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('30 member(s) timed out waiting for their lock');
    expect(alarms[0]).toContain('(+10 more)');
  });

  it("⭐ R2-P6 — the job's abort signal reaches the domain tick; the pool's client-side query timeout sits just above the statement timeout", async () => {
    const boss = fakeBoss();
    tick.fn.mockResolvedValue(emptyResult());
    await registerMemberLockInExpiryCron(boss, { pool, onAlarm: () => undefined });
    const handler = vi.mocked(boss.work).mock.calls[0]?.[1] as unknown as (jobs: unknown[]) => Promise<unknown>;
    const signal = new AbortController().signal;
    await handler([{ signal }]);
    expect(tick.fn.mock.calls[0]?.[2]).toMatchObject({ signal });
    expect(LOCK_IN_EXPIRY_QUERY_TIMEOUT_MS).toBeGreaterThan(LOCK_IN_EXPIRY_STATEMENT_TIMEOUT_MS);
    // … and still inside the job's expiry.
    expect(LOCK_IN_EXPIRY_QUERY_TIMEOUT_MS).toBeLessThan(LOCK_IN_EXPIRY_EXPIRE_SECONDS * 1000);
  });

  it('a clean tick raises no alarm', async () => {
    tick.fn.mockResolvedValue(emptyResult({ candidates: 2, expiredActive: ['a', 'b'] }));
    const alarms: string[] = [];
    await runMemberLockInExpiryTick({ pool, onAlarm: (m) => alarms.push(m) });
    expect(alarms).toEqual([]);
  });

  // Code review R1-P2 — the resume point is the wrapper's to keep between ticks (process memory).
  it('⭐ R1-P2 — the registered worker carries `resumeAfter` into the NEXT tick as `startAfter`; a full pass (null) starts over', async () => {
    const boss = fakeBoss();
    tick.fn
      .mockResolvedValueOnce(emptyResult({ candidates: 3, unprocessed: ['m-9'], resumeAfter: 'm-5' }))
      .mockResolvedValueOnce(emptyResult({ candidates: 3, resumeAfter: null }))
      .mockResolvedValueOnce(emptyResult());
    await registerMemberLockInExpiryCron(boss, { pool, onAlarm: () => undefined });
    const handler = vi.mocked(boss.work).mock.calls[0]?.[1] as unknown as (jobs: unknown[]) => Promise<unknown>;
    await handler([{}]);
    await handler([{}]);
    await handler([{}]);
    const opts = tick.fn.mock.calls.map((call) => call[2] as Record<string, unknown>);
    expect(opts[0]).not.toHaveProperty('startAfter');
    expect(opts[1]).toMatchObject({ startAfter: 'm-5' });
    expect(opts[2]).not.toHaveProperty('startAfter');
  });

  it('⭐ R1-P2 — a tick that THROWS leaves the resume point where it was', async () => {
    const progress = { startAfter: 'm-5' as string | null };
    tick.fn.mockRejectedValueOnce(new Error('scan failed')).mockResolvedValueOnce(emptyResult());
    await expect(runMemberLockInExpiryTick({ pool, progress, onAlarm: () => undefined })).rejects.toThrow('scan failed');
    expect(progress.startAfter).toBe('m-5');
    await runMemberLockInExpiryTick({ pool, progress, onAlarm: () => undefined });
    expect(tick.fn.mock.calls[1]?.[2]).toMatchObject({ startAfter: 'm-5' });
    expect(progress.startAfter).toBeNull();
  });

  it('a failing SCAN propagates (the job fails; the next hourly tick runs anyway)', async () => {
    tick.fn.mockRejectedValue(new Error('scan failed'));
    await expect(runMemberLockInExpiryTick({ pool, onAlarm: () => undefined })).rejects.toThrow('scan failed');
  });
});
