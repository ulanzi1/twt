// The check for a poll's notice that is not finished — Story 7.29 (AC 8, Task 3). DB-free: the refusal, one failure among others, the full batch,
// and the pg-boss wiring. What it finds: `survey-notice-live.test.ts` and `packages/domain/tests/integration/surveys/poll-notice.spec.ts`.

import { readFileSync } from 'node:fs';

import { QUEUE_NAMES, type Job, type QueueClient } from '@twt/queue';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { owedMock, crossMock } = vi.hoisted(() => ({ owedMock: vi.fn(), crossMock: vi.fn() }));
vi.mock('@twt/domain', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@twt/domain')>();
  return {
    ...actual,
    surveys: { ...actual.surveys, listSurveysOwedNotice: owedMock },
    smsDelivery: { ...actual.smsDelivery, canReadAcrossPariwars: crossMock },
  };
});

import { registerSurveyNoticeSweepCron, runSurveyNoticeSweep, type SurveyNoticeSweepDeps } from '../src/scheduler/survey-notice-sweep.js';

const NOW = new Date('2027-01-10T10:00:00Z');
const owed = (...ids: string[]) => ids.map((id) => ({ pariwarId: `p-${id}`, surveyId: id }));

function setUp(over: Partial<SurveyNoticeSweepDeps> = {}) {
  const alarms: string[] = [];
  const send = vi.fn(async (_queue: string, data: { payload: { surveyId: string } }) => {
    if (data.payload.surveyId === 'bad') throw new Error('the queue is away');
    return 'job';
  });
  const deps = { pool: {}, db: {}, now: () => NOW, onAlarm: (m: string) => alarms.push(m), ...over } as unknown as SurveyNoticeSweepDeps;
  return { alarms, send, deps, run: () => runSurveyNoticeSweep(deps, { send } as unknown as Pick<QueueClient, 'send'>) };
}

beforeEach(() => {
  vi.clearAllMocks();
  crossMock.mockResolvedValue(true);
  owedMock.mockResolvedValue([]);
});

describe('runSurveyNoticeSweep', () => {
  it('⭐ a login that cannot read across Pariwars: one alarm, nothing is asked for and nothing queued', async () => {
    crossMock.mockResolvedValue(false);
    owedMock.mockResolvedValue(owed('a'));
    const s = setUp();
    expect(await s.run()).toEqual({ refused: true, queued: 0, failed: 0 });
    expect(s.alarms).toHaveLength(1);
    expect(s.alarms[0]).toContain('rls_bound_role');
    expect(owedMock).not.toHaveBeenCalled();
    expect(s.send).not.toHaveBeenCalled();
  });

  it('⭐ one job each, in its own Pariwar; one that cannot be queued does not stop the others', async () => {
    owedMock.mockResolvedValue(owed('a', 'bad', 'c'));
    const s = setUp();
    expect(await s.run()).toEqual({ refused: false, queued: 2, failed: 1 });
    expect(s.send.mock.calls.map(([queue, data]) => [queue, (data as { pariwarId?: string }).pariwarId, data.payload])).toEqual([
      [QUEUE_NAMES.SURVEY_PUBLISH, 'p-a', { surveyId: 'a' }],
      [QUEUE_NAMES.SURVEY_PUBLISH, 'p-bad', { surveyId: 'bad' }],
      [QUEUE_NAMES.SURVEY_PUBLISH, 'p-c', { surveyId: 'c' }],
    ]);
    expect(s.alarms).toHaveLength(1);
    expect(s.alarms[0]).toContain('bad');
    expect(owedMock.mock.calls[0]!.slice(1)).toEqual([NOW, 500]);
  });

  it('a full batch says so; one less does not', async () => {
    owedMock.mockResolvedValue(owed('a', 'b'));
    const full = setUp({ limit: 2 });
    await full.run();
    expect(full.alarms).toHaveLength(1);
    const room = setUp({ limit: 3 });
    await room.run();
    expect(room.alarms).toEqual([]);
  });
});

describe('registerSurveyNoticeSweepCron', () => {
  it('every 15 minutes, India time; the worker runs the check', async () => {
    const boss = { createQueue: vi.fn(), work: vi.fn(), schedule: vi.fn(), send: vi.fn() } as unknown as QueueClient;
    await registerSurveyNoticeSweepCron(boss, setUp().deps);
    expect(boss.createQueue).toHaveBeenCalledWith('survey.notice.sweep');
    expect(boss.schedule).toHaveBeenCalledWith('survey.notice.sweep', '*/15 * * * *', {}, { tz: 'Asia/Kolkata' });
    owedMock.mockResolvedValue(owed('a'));
    const worker = vi.mocked(boss.work).mock.calls[0]![2] as unknown as (jobs: Job[]) => Promise<unknown>;
    expect(await worker([])).toEqual({ refused: false, queued: 1, failed: 0 });
  });

  it('boot.ts registers it after the worker whose queue it sends to, and checks its cron', () => {
    const boot = readFileSync(new URL('../src/boot.ts', import.meta.url), 'utf-8');
    const [worker, sweep] = [boot.indexOf('await registerSurveyPublishWorker(boss'), boot.indexOf('await registerSurveyNoticeSweepCron(boss')];
    expect(worker).toBeGreaterThan(0);
    expect(sweep).toBeGreaterThan(worker);
    expect(boot).toContain('.test(SURVEY_NOTICE_SWEEP_CRON.trim())');
  });
});
