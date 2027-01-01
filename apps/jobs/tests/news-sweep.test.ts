// The check for a news post that is late, or whose members are not all told — Story 10.31 (AC 1, 12; Task 4). DB-free: the refusal, one failure among
// others, the full batch, the alarm for a late post, the priority, and the pg-boss wiring.
// What it finds: `news-notice-live.test.ts` and `packages/domain/tests/integration/news-blog/news-owed.spec.ts`.

import { readFileSync } from 'node:fs';

import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { owedMock, crossMock } = vi.hoisted(() => ({ owedMock: vi.fn(), crossMock: vi.fn() }));
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    newsBlog: { ...actual.newsBlog, listNewsPostsOwed: owedMock },
    smsDelivery: { ...actual.smsDelivery, canReadAcrossPariwars: crossMock },
  };
});

import { registerNewsSweepCron, runNewsSweep, type NewsSweepDeps } from '../src/scheduler/news-sweep.js';

const NOW = new Date('2027-01-10T10:00:00Z');
const MINUTE = 60_000;
/** A published post with members to tell; with `lateMinutes`, one that should have been published then. */
const owed = (id: string, lateMinutes?: number) => ({
  pariwarId: `p-${id}`,
  postId: id,
  scheduledPublishAt: lateMinutes === undefined ? null : new Date(NOW.getTime() - lateMinutes * MINUTE),
});

function setUp(over: Partial<NewsSweepDeps> = {}) {
  const alarms: string[] = [];
  const send = vi.fn<(queue: string, data: { payload: { postId: string } }, options?: unknown) => Promise<string>>(async (_queue, data) => {
    if (data.payload.postId === 'bad') throw new Error('the queue is away');
    return 'job';
  });
  const deps = { pool: {}, db: {}, now: () => NOW, onAlarm: (m: string) => alarms.push(m), ...over } as unknown as NewsSweepDeps;
  return { alarms, send, deps, run: () => runNewsSweep(deps, { send } as unknown as Pick<QueueClient, 'send'>) };
}

beforeEach(() => {
  vi.clearAllMocks();
  crossMock.mockResolvedValue(true);
  owedMock.mockResolvedValue([]);
});

describe('runNewsSweep', () => {
  it('⭐ a login that cannot read across Pariwars: one alarm, nothing is asked for and nothing queued', async () => {
    crossMock.mockResolvedValue(false);
    owedMock.mockResolvedValue([owed('a')]);
    const s = setUp();
    expect(await s.run()).toEqual({ refused: true, queued: 0, failed: 0 });
    expect(s.alarms).toHaveLength(1);
    expect(s.alarms[0]).toContain('rls_bound_role');
    expect(owedMock).not.toHaveBeenCalled();
    expect(s.send).not.toHaveBeenCalled();
  });

  it('⭐ one job each, in its own Pariwar: one to publish goes FIRST, one to tell of does not; one that cannot be queued does not stop the others', async () => {
    owedMock.mockResolvedValue([owed('late', 1), owed('bad'), owed('told')]);
    const s = setUp();
    expect(await s.run()).toEqual({ refused: false, queued: 2, failed: 1 });
    expect(s.send.mock.calls.map(([queue, data, options]) => [queue, (data as { pariwarId?: string }).pariwarId, data.payload, options])).toEqual([
      [QUEUE_NAMES.NEWS_PUBLISH, 'p-late', { postId: 'late', mode: 'scheduled' }, { priority: 1 }],
      [QUEUE_NAMES.NEWS_PUBLISH, 'p-bad', { postId: 'bad', mode: 'immediate' }, undefined],
      [QUEUE_NAMES.NEWS_PUBLISH, 'p-told', { postId: 'told', mode: 'immediate' }, undefined],
    ]);
    expect(s.alarms).toHaveLength(1);
    expect(s.alarms[0]).toContain('bad');
    expect(owedMock.mock.calls[0]!.slice(1)).toEqual([NOW, 500]);
  });

  it('⭐ a scheduled post more than 5 minutes late: one alarm each, with how late; at 5 minutes none', async () => {
    owedMock.mockResolvedValue([owed('very', 135), owed('just', 6), owed('ok', 5), owed('told')]);
    const s = setUp();
    expect(await s.run()).toMatchObject({ queued: 4 });
    expect(s.alarms).toEqual([expect.stringMatching(/post very .* 135 minutes ago/), expect.stringMatching(/post just .* 6 minutes ago/)]);
  });

  it('a full batch says so; one less does not', async () => {
    owedMock.mockResolvedValue([owed('a'), owed('b')]);
    const full = setUp({ limit: 2 });
    await full.run();
    expect(full.alarms).toHaveLength(1);
    const room = setUp({ limit: 3 });
    await room.run();
    expect(room.alarms).toEqual([]);
  });
});

describe('registerNewsSweepCron', () => {
  it('every 15 minutes, India time; the worker runs the check', async () => {
    const boss = { createQueue: vi.fn(), work: vi.fn(), schedule: vi.fn(), send: vi.fn() } as unknown as QueueClient;
    await registerNewsSweepCron(boss, setUp().deps);
    expect(boss.createQueue).toHaveBeenCalledWith('news.sweep');
    expect(boss.schedule).toHaveBeenCalledWith('news.sweep', '*/15 * * * *', {}, { tz: 'Asia/Kolkata' });
    owedMock.mockResolvedValue([owed('a')]);
    const worker = vi.mocked(boss.work).mock.calls[0]![2] as unknown as (jobs: Job[]) => Promise<unknown>;
    expect(await worker([])).toEqual({ refused: false, queued: 1, failed: 0 });
  });

  it('boot.ts registers it after the worker whose queue it sends to, and checks its cron', () => {
    const boot = readFileSync(new URL('../src/boot.ts', import.meta.url), 'utf-8');
    const [worker, sweep] = [boot.indexOf('await registerNewsPublishWorker(boss'), boot.indexOf('await registerNewsSweepCron(boss')];
    expect(worker).toBeGreaterThan(0);
    expect(sweep).toBeGreaterThan(worker);
    expect(boot).toContain('.test(NEWS_SWEEP_CRON.trim())');
  });
});
