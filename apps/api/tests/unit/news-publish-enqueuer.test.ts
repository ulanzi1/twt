// The news post's real producer — Story 10.31 (AC 1, F14: a publication must not wait behind the telling of other posts).
//
// The HTTP test injects a capturing queue, so only this asks what reaches pg-boss. DB-free.

import { beforeEach, describe, expect, it, vi } from 'vitest';

const boss = vi.hoisted(() => ({ start: vi.fn(async () => undefined), createQueue: vi.fn(async () => undefined), send: vi.fn(async () => 'job') }));
vi.mock('@twt/queue', async (original) => ({ ...(await original<typeof import('@twt/queue')>()), createQueueClient: () => boss, stopQueueClient: vi.fn(async () => undefined) }));

import { createPgBossNewsPublishEnqueuer } from '../../src/modules/news-blog/queue.js';

const ids = { postId: 'n-1', pariwarId: 'p-1', requestId: 'r-1', actorId: 'a-1', traceId: 't-1' };

describe('createPgBossNewsPublishEnqueuer', () => {
  beforeEach(() => boss.send.mockClear());

  it('⭐⭐ a post still to be published: its job starts at its time, and goes first', async () => {
    const at = new Date('2027-03-04T05:06:07.000Z');
    const enqueuer = await createPgBossNewsPublishEnqueuer('postgresql://unused');
    await enqueuer.enqueuePublish({ ...ids, mode: 'scheduled', at });
    expect(boss.send).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ pariwarId: 'p-1', payload: { postId: 'n-1', mode: 'scheduled' } }), expect.objectContaining({ startAfter: at, priority: 1 }));
  });

  it('a post that is published already: no priority', async () => {
    const enqueuer = await createPgBossNewsPublishEnqueuer('postgresql://unused');
    await enqueuer.enqueuePublish({ ...ids, mode: 'immediate' });
    expect(boss.send).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ payload: { postId: 'n-1', mode: 'immediate' } }), { singletonKey: 'n-1:immediate' });
  });
});
