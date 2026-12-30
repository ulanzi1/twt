// The poll notice's real producer — Story 7.22 (AC 4: the notice goes out when the poll opens, ⛔ not at the approval).
//
// The HTTP test injects a fake enqueuer, so only this asks whether the instant reaches pg-boss. DB-free.

import { describe, expect, it, vi } from 'vitest';

const boss = vi.hoisted(() => ({ start: vi.fn(async () => undefined), createQueue: vi.fn(async () => undefined), send: vi.fn(async () => 'job') }));
vi.mock('@twt/queue', async (original) => ({ ...(await original<typeof import('@twt/queue')>()), createQueueClient: () => boss, stopQueueClient: vi.fn(async () => undefined) }));

import { createPgBossSurveyPublishEnqueuer } from '../../src/modules/surveys/queue.js';

describe('createPgBossSurveyPublishEnqueuer', () => {
  it('⭐⭐ the job starts at the instant the poll opens', async () => {
    const startAfter = new Date('2027-03-04T05:06:07.000Z');
    const enqueuer = await createPgBossSurveyPublishEnqueuer('postgresql://unused');
    await enqueuer.enqueuePublish({ surveyId: 's-1', pariwarId: 'p-1', requestId: 'r-1', actorId: 'a-1', traceId: 't-1', startAfter });
    expect(boss.send).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ pariwarId: 'p-1', payload: { surveyId: 's-1' } }), expect.objectContaining({ startAfter }));
  });
});
