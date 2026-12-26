// The settle sweep — Story 7.12 (AC5, Task 3.4). DB-free: isolation, counts, the injected clock, paging, and the pg-boss wiring.
// The conditions themselves: `packages/domain/tests/integration/alert/settle-cycle.spec.ts`. End to end: `pool-lifecycle-live.test.ts`.

import { randomUUID } from 'node:crypto';

import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { settleMock, withPariwarScopeMock } = vi.hoisted(() => ({ settleMock: vi.fn(), withPariwarScopeMock: vi.fn() }));
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return { ...actual, withPariwarScope: withPariwarScopeMock, alert: { ...actual.alert, settleCycleIfReconciled: settleMock } };
});

import {
  DEFAULT_SETTLE_CYCLE_SWEEP_CRON,
  SETTLE_CYCLE_SWEEP_TZ,
  registerSettleCycleWorkers,
  runSettleCycleSweep,
  type SettleCycleDeps,
} from '../src/scheduler/settle-cycle.js';

const NOTHING = { tail_open: 0, no_statement: 0, unread_statement: 0, unresolved_contributions: 0, pool_not_closed: 0 };
const NOW = new Date('2026-08-08T12:00:00Z');

function poolOf(cycles: string[]) {
  const query = vi.fn(async (_sql: string, params: unknown[]) => {
    const start = params[1] === null ? 0 : cycles.indexOf(params[1] as string) + 1;
    return {
      rows: cycles.slice(start, start + (params[2] as number)).map((id) => ({ alert_id: id, cycle_id: id, pariwar_id: `p-${id}`, created_key: 't' })),
    };
  });
  return { query } as unknown as SettleCycleDeps['pool'];
}

beforeEach(() => {
  vi.clearAllMocks();
  withPariwarScopeMock.mockImplementation(async (_p: unknown, _id: unknown, fn: (db: unknown, c: unknown) => unknown) => fn({}, {}));
  settleMock.mockResolvedValue({ poolsSettled: 0, alertSettled: false, waiting: NOTHING });
});

describe('runSettleCycleSweep', () => {
  it('visits EVERY closed cycle in one run, each in its own tenant transaction, at the injected instant', async () => {
    const cycles = Array.from({ length: 5 }, () => randomUUID());
    const result = await runSettleCycleSweep({ pool: poolOf(cycles), pageSize: 2, now: () => NOW });
    expect(result.scanned).toBe(5);
    expect(settleMock.mock.calls.map((c) => c[1])).toEqual(cycles.map((cycleId) => ({ cycleId, now: NOW })));
    expect(withPariwarScopeMock.mock.calls.map((c) => c[1])).toEqual(cycles.map((id) => `p-${id}`));
  });

  it('adds up what settled and what waits, by reason', async () => {
    settleMock
      .mockResolvedValueOnce({ poolsSettled: 2, alertSettled: true, waiting: NOTHING })
      .mockResolvedValueOnce({ poolsSettled: 1, alertSettled: false, waiting: { ...NOTHING, no_statement: 3, tail_open: 1 } })
      .mockResolvedValueOnce({ poolsSettled: 0, alertSettled: false, waiting: { ...NOTHING, no_statement: 1, unresolved_contributions: 2 } });
    expect(await runSettleCycleSweep({ pool: poolOf(['a', 'b', 'c']), now: () => NOW })).toEqual({
      scanned: 3, poolsSettled: 3, cyclesSettled: 1, failed: 0,
      waiting: { tail_open: 1, no_statement: 4, unread_statement: 0, unresolved_contributions: 2, pool_not_closed: 0 },
    });
  });

  it('one cycle failing is alarmed and never costs the next', async () => {
    const onAlarm = vi.fn();
    settleMock.mockRejectedValueOnce(new Error('boom')).mockResolvedValueOnce({ poolsSettled: 1, alertSettled: true, waiting: NOTHING });
    expect(await runSettleCycleSweep({ pool: poolOf(['a', 'b']), now: () => NOW, onAlarm })).toMatchObject({ failed: 1, cyclesSettled: 1 });
    expect(onAlarm).toHaveBeenCalledWith(expect.stringMatching(/failed to settle cycle a .*boom/));
  });
});

describe('registerSettleCycleWorkers', () => {
  it('creates the queue, schedules it hourly at :30 IST (overridable), and the worker runs the sweep', async () => {
    const boss = { createQueue: vi.fn(), work: vi.fn(), schedule: vi.fn() } as unknown as QueueClient;
    await registerSettleCycleWorkers(boss, { pool: poolOf(['a']), now: () => NOW });
    expect(boss.createQueue).toHaveBeenCalledWith(QUEUE_NAMES.SETTLE_CYCLE_SWEEP);
    expect(DEFAULT_SETTLE_CYCLE_SWEEP_CRON).toBe('30 * * * *');
    expect(SETTLE_CYCLE_SWEEP_TZ).toBe('Asia/Kolkata');
    expect(boss.schedule).toHaveBeenCalledWith(QUEUE_NAMES.SETTLE_CYCLE_SWEEP, '30 * * * *', {}, { tz: 'Asia/Kolkata' });
    const worker = vi.mocked(boss.work).mock.calls[0]![1] as unknown as (jobs: Job[]) => Promise<unknown>;
    expect(await worker([])).toMatchObject({ scanned: 1 });
    await registerSettleCycleWorkers(boss, { pool: poolOf([]) }, { sweepCron: '5 * * * *', sweepTz: 'UTC' });
    expect(boss.schedule).toHaveBeenLastCalledWith(QUEUE_NAMES.SETTLE_CYCLE_SWEEP, '5 * * * *', {}, { tz: 'UTC' });
  });
});
