// When a news post is due: to be published, and to be told of — Story 10.31 (Task 1.3; `2026-12-31-752` DL2, DL3). PURE.
//
// `listNewsPostsOwed` (read.ts) asks the same two questions in SQL, for the check; the job asks these again before it acts.

import type { NewsAudienceScope, NewsPostRow } from '../schema/news_posts.js';

const MINUTE_MS = 60_000;

/** The queue starts a job by the DATABASE's clock and the job looks at its own: a job is not "too early" for this much. */
export const NEWS_CLOCK_LEEWAY_MS = MINUTE_MS;

/** How long after its publication members are still told of a post (DL3). */
export const NEWS_NOTICE_WINDOW_MS = 7 * 24 * 60 * MINUTE_MS;

/** The audiences that have members to tell. ⛔ `public` is on the website, and `role` and `cohort` reach nobody (F12). */
export const NEWS_NOTICE_AUDIENCE_SCOPES = ['members-all', 'state'] as const satisfies readonly NewsAudienceScope[];

/** Has the time of this scheduled post come? However late it is found (DL2). */
export function isScheduledPostDue(row: Pick<NewsPostRow, 'status' | 'scheduledPublishAt'>, now: Date): boolean {
  return row.status === 'scheduled' && row.scheduledPublishAt !== null && row.scheduledPublishAt.getTime() <= now.getTime() + NEWS_CLOCK_LEEWAY_MS;
}

/**
 * May members be told of this post now? ⚠ A `published_at` that is a moment AHEAD of `now` is no reason to wait: the API writes it by its own clock,
 * and the job that follows at once would leave the post for 15 minutes.
 */
export function isNewsNoticeDue(row: Pick<NewsPostRow, 'status' | 'channels' | 'audienceScope' | 'publishedAt'>, now: Date): boolean {
  return (
    row.status === 'published' &&
    row.publishedAt !== null &&
    row.channels.includes('push') &&
    (NEWS_NOTICE_AUDIENCE_SCOPES as readonly NewsAudienceScope[]).includes(row.audienceScope) &&
    now.getTime() < row.publishedAt.getTime() + NEWS_NOTICE_WINDOW_MS
  );
}

/** The key in `idempotency_keys` that says, once `completed`, that the telling of a post is finished. ⚠ Here, because the check reads it and the job writes it. */
export const NEWS_NOTICE_DONE_KEY_PREFIX = 'news.notice.done:';
export const newsNoticeDoneKey = (postId: string): string => `${NEWS_NOTICE_DONE_KEY_PREFIX}${postId}`;
