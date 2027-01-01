// When a news post is due — Story 10.31 (AC 1, 2, 5, 8, 9). PURE.

import { describe, expect, it } from 'vitest';

import { NEWS_DISPATCH_MEMBER_STATES, isNewsNoticeDue, isScheduledPostDue, newsNoticeDoneKey } from '../../src/news-blog/index.js';
import { SURVEY_VOTER_STATES } from '../../src/surveys/index.js';

const NOW = new Date('2027-01-10T10:00:00Z');
const DAY = 86_400_000;
const at = (ms: number): Date => new Date(NOW.getTime() + ms);

describe('isScheduledPostDue', () => {
  it.each<[string, number, boolean]>([
    ['long past', -30 * DAY, true],
    ['now', 0, true],
    ['in one minute: the two clocks are not the same', 60_000, true],
    ['a millisecond more', 60_001, false],
  ])('%s', (_why, ms, due) => {
    expect(isScheduledPostDue({ status: 'scheduled', scheduledPublishAt: at(ms) }, NOW)).toBe(due);
  });
  it('⛔ not one in another status, and not one without a time', () => {
    for (const status of ['draft', 'submitted', 'approved', 'published'] as const) expect(isScheduledPostDue({ status, scheduledPublishAt: at(-DAY) }, NOW), status).toBe(false);
    expect(isScheduledPostDue({ status: 'scheduled', scheduledPublishAt: null }, NOW)).toBe(false);
  });
});

describe('isNewsNoticeDue', () => {
  const post = { status: 'published', channels: ['push'], audienceScope: 'members-all', publishedAt: at(-DAY) } as const;
  const due = (over: Partial<Record<keyof typeof post, unknown>> = {}): boolean => isNewsNoticeDue({ ...post, channels: [...post.channels], ...over } as never, NOW);

  it('from the publication until 7 days after it; also when its time is a moment ahead of this clock', () => {
    expect([due(), due({ publishedAt: at(5_000) }), due({ publishedAt: at(-7 * DAY + 1) }), due({ publishedAt: at(-7 * DAY) })]).toEqual([true, true, true, false]);
  });
  it('only with the app notification ticked', () => {
    expect([due({ channels: ['sms', 'push'] }), due({ channels: ['whatsapp', 'sms', 'telegram'] }), due({ channels: [] })]).toEqual([true, false, false]);
  });
  it('only for all members or one state', () => {
    expect(['members-all', 'state', 'public', 'role', 'cohort'].filter((audienceScope) => due({ audienceScope }))).toEqual(['members-all', 'state']);
  });
  it('only once published', () => {
    expect(['draft', 'submitted', 'approved', 'scheduled'].filter((status) => due({ status }))).toEqual([]);
    expect(due({ publishedAt: null })).toBe(false);
  });
});

it('⭐ DL4 — news goes to the SAME list as polls, ⛔ a copy of it', () => {
  expect(NEWS_DISPATCH_MEMBER_STATES).toBe(SURVEY_VOTER_STATES);
});

it('the spelling of the key that says "finished" is fixed: a new one would tell everyone again', () => {
  expect(newsNoticeDoneKey('x')).toBe('news.notice.done:x');
});
