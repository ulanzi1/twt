// The disaster-framing reads — DB-free unit tests (Story 14.2, Task 6.1's second file; AC4, DL2 A, DL3 A, N3, N4).
//
// `@twt/domain`'s `withPariwarScope` and the two domain reads are MOCKED, so what is under test is exactly the jobs half: ONE
// scope call per read (G10 — a failed read can only change the words, ⛔ roll back a sibling read), the Pariwar and the instant
// passed through unchanged, the predicate (a commit that HELD a family back / a window active now), and a thrown read or a
// missing commit row ⇒ `false` + ONE alarm naming the context (⛔ a throw, ⛔ a retry — N3).
// ⛔ Proven here: the SQL of the two reads — the domain live spec (`packages/domain/tests/integration/disaster-window/`) is.

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { captureLogs } from './_captured-logs.js';

const withPariwarScope = vi.fn();
const getCycleFreezeDisasterHold = vi.fn();
const getActiveDisasterWindow = vi.fn();
const DB = { marker: 'scoped-db' };

vi.mock('@twt/domain', async (importActual) => {
  const actual = await importActual<typeof import('@twt/domain')>();
  return {
    ...actual,
    withPariwarScope,
    claim: { ...actual.claim, getCycleFreezeDisasterHold },
    disasterWindow: { ...actual.disasterWindow, getActiveDisasterWindow },
  };
});

const { resolveCycleOpenFraming, resolveReminderFraming } = await import('../src/scheduler/disaster-framing.js');

const PARIWAR = '11111111-1111-1111-1111-111111111111';
const CYCLE = '55555555-5555-5555-5555-555555555555';
const WINDOW = '99999999-9999-9999-9999-999999999999';
const AT = new Date('2026-12-17T04:00:00.000Z');
const POOL = { marker: 'pool' } as never;

beforeEach(() => {
  vi.clearAllMocks();
  withPariwarScope.mockImplementation((_pool: unknown, _pariwarId: string, fn: (db: unknown) => Promise<unknown>) => fn(DB));
});

describe('resolveCycleOpenFraming — the cycle’s OWN commit row (DL1 A, PQ2 A2)', () => {
  it('a commit that recorded a window AND held at least one family back ⇒ true, ⛔ alarm', async () => {
    getCycleFreezeDisasterHold.mockResolvedValue({ kind: 'window', windowId: WINDOW, heldCount: 2 });
    const onAlarm = vi.fn();
    await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(true);
    expect(onAlarm).not.toHaveBeenCalled();
  });

  it('reads through ONE scope call at the job’s Pariwar, binding the Pariwar and the commit id explicitly', async () => {
    getCycleFreezeDisasterHold.mockResolvedValue({ kind: 'no_window' });
    await resolveCycleOpenFraming({ pool: POOL }, PARIWAR, CYCLE, 'cycle_open:A');
    expect(withPariwarScope).toHaveBeenCalledTimes(1);
    expect(withPariwarScope.mock.calls[0]![0]).toBe(POOL);
    expect(withPariwarScope.mock.calls[0]![1]).toBe(PARIWAR);
    expect(getCycleFreezeDisasterHold).toHaveBeenCalledWith(DB, PARIWAR, CYCLE);
  });

  it('a window that held NO family back ⇒ false (the commit paced ⛔ one — PQ2 A2), ⛔ alarm', async () => {
    getCycleFreezeDisasterHold.mockResolvedValue({ kind: 'window', windowId: WINDOW, heldCount: 0 });
    const onAlarm = vi.fn();
    await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(false);
    expect(onAlarm).not.toHaveBeenCalled();
  });

  it('a no-window commit ⇒ false, ⛔ alarm', async () => {
    getCycleFreezeDisasterHold.mockResolvedValue({ kind: 'no_window' });
    const onAlarm = vi.fn();
    await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(false);
    expect(onAlarm).not.toHaveBeenCalled();
  });

  it('a MISSING commit row ⇒ false + ONE alarm naming the context and the Pariwar (a data defect, ⛔ a throw)', async () => {
    getCycleFreezeDisasterHold.mockResolvedValue({ kind: 'missing' });
    const onAlarm = vi.fn();
    await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(false);
    expect(onAlarm).toHaveBeenCalledTimes(1);
    expect(onAlarm.mock.calls[0]![0]).toContain('cycle_open:A');
    expect(onAlarm.mock.calls[0]![0]).toContain(PARIWAR);
  });

  it('a THROWN read ⇒ false + ONE alarm naming the context and the Pariwar — ⛔ rethrown (N3)', async () => {
    getCycleFreezeDisasterHold.mockRejectedValue(new Error('connection reset'));
    const onAlarm = vi.fn();
    await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(false);
    expect(onAlarm).toHaveBeenCalledTimes(1);
    expect(onAlarm.mock.calls[0]![0]).toContain('cycle_open:A');
    expect(onAlarm.mock.calls[0]![0]).toContain(PARIWAR);
    expect(onAlarm.mock.calls[0]![0]).toContain('connection reset');
  });

  it('a malformed cycle id (the id constructor throws) ⇒ false + alarm, ⛔ a throw', async () => {
    const onAlarm = vi.fn();
    await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, 'not-a-uuid', 'cycle_open:A')).resolves.toBe(false);
    expect(onAlarm).toHaveBeenCalledTimes(1);
  });

  it('a failed scope call (the connection itself) ⇒ false + alarm', async () => {
    withPariwarScope.mockRejectedValueOnce(new Error('pool exhausted'));
    const onAlarm = vi.fn();
    await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(false);
    expect(onAlarm).toHaveBeenCalledTimes(1);
  });
});

describe('resolveReminderFraming — the window active at the sweep’s instant (DL1 A)', () => {
  it('a window active at `at` ⇒ true, read through ONE scope call with the Pariwar and the instant unchanged', async () => {
    getActiveDisasterWindow.mockResolvedValue({ windowId: WINDOW });
    const onAlarm = vi.fn();
    await expect(resolveReminderFraming({ pool: POOL, onAlarm }, PARIWAR, AT, 'deadline_reminder:A:13')).resolves.toBe(true);
    expect(withPariwarScope).toHaveBeenCalledTimes(1);
    expect(withPariwarScope.mock.calls[0]![1]).toBe(PARIWAR);
    expect(getActiveDisasterWindow).toHaveBeenCalledWith(DB, PARIWAR, AT);
    expect(onAlarm).not.toHaveBeenCalled();
  });

  it('⛔ window active ⇒ false, ⛔ alarm', async () => {
    getActiveDisasterWindow.mockResolvedValue(null);
    const onAlarm = vi.fn();
    await expect(resolveReminderFraming({ pool: POOL, onAlarm }, PARIWAR, AT, 'deadline_reminder:A:13')).resolves.toBe(false);
    expect(onAlarm).not.toHaveBeenCalled();
  });

  it('a THROWN read ⇒ false + ONE alarm naming the context and the Pariwar — ⛔ rethrown (N3)', async () => {
    getActiveDisasterWindow.mockRejectedValue(new Error('statement timeout'));
    const onAlarm = vi.fn();
    await expect(resolveReminderFraming({ pool: POOL, onAlarm }, PARIWAR, AT, 'deadline_reminder:A:13')).resolves.toBe(false);
    expect(onAlarm).toHaveBeenCalledTimes(1);
    expect(onAlarm.mock.calls[0]![0]).toContain('deadline_reminder:A:13');
    expect(onAlarm.mock.calls[0]![0]).toContain(PARIWAR);
    expect(onAlarm.mock.calls[0]![0]).toContain('statement timeout');
  });

  it('without `onAlarm` a failure still resolves false (the default alarm is a `warn` line of the process logger — Story 14.7a)', async () => {
    getActiveDisasterWindow.mockRejectedValue(new Error('x'));
    const logs = captureLogs();
    try {
      await expect(resolveReminderFraming({ pool: POOL }, PARIWAR, AT, 'deadline_reminder:A:13')).resolves.toBe(false);
      expect(logs.at('warn')).toHaveLength(1);
    } finally {
      logs.restore();
    }
  });
});

// Story 14.2 code review (CR1-P7) — "never throws" (N3) holds even when the alarm SINK throws: the resolvers call it inside their
// `catch`, and the parent / the sweep hold no outer guard, so an unguarded sink would skip a fan-out or an alert.
describe('a throwing alarm sink never makes a resolver throw (N3)', () => {
  // The capture is restored in `finally` (code review, round 2): one failed assertion must not leave the process logger replaced.
  // Story 14.7a: the fallback is a `warn` line of the process logger (was `console.warn`); `warn()` lists those lines.
  const withWarnSpy = async (run: (warn: () => string[]) => Promise<void>): Promise<void> => {
    const logs = captureLogs();
    try {
      await run(() => logs.raw().filter((l) => (JSON.parse(l) as { level: number }).level === 40));
    } finally {
      logs.restore();
    }
  };
  const throwingSink = () =>
    vi.fn(() => {
      throw new Error('pager down');
    });

  it('cycle-open: a thrown read + a throwing sink ⇒ false, and the message still reaches console.warn', async () => {
    getCycleFreezeDisasterHold.mockRejectedValue(new Error('connection reset'));
    const onAlarm = throwingSink();
    await withWarnSpy(async (warn) => {
      await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(false);
      expect(onAlarm).toHaveBeenCalledTimes(1);
      expect(warn()).toHaveLength(1);
      expect(warn()[0]).toContain('cycle_open:A');
      expect(warn()[0]).toContain('pager down');
    });
  });

  it('cycle-open: a MISSING commit row + a throwing sink ⇒ false (the sink is called from the `try`; a throw there would land in the `catch`, which alarms again)', async () => {
    getCycleFreezeDisasterHold.mockResolvedValue({ kind: 'missing' });
    const onAlarm = throwingSink();
    await withWarnSpy(async (warn) => {
      await expect(resolveCycleOpenFraming({ pool: POOL, onAlarm }, PARIWAR, CYCLE, 'cycle_open:A')).resolves.toBe(false);
      expect(onAlarm).toHaveBeenCalledTimes(1); // ONE alarm — ⛔ a second from the `catch`
      expect(warn()).toHaveLength(1);
    });
  });

  it('reminder: a thrown read + a throwing sink ⇒ false', async () => {
    getActiveDisasterWindow.mockRejectedValue(new Error('statement timeout'));
    const onAlarm = throwingSink();
    await withWarnSpy(async (warn) => {
      await expect(resolveReminderFraming({ pool: POOL, onAlarm }, PARIWAR, AT, 'deadline_reminder:A:13')).resolves.toBe(false);
      expect(onAlarm).toHaveBeenCalledTimes(1);
      expect(warn()).toHaveLength(1);
    });
  });
});
