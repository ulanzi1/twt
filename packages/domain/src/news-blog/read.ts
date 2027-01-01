// News/Blog read-path accessors — Story 10.5 (AC1, AC5, AC7).
//
// Runs DIRECTLY on the caller's scoped tx (the write.ts / drafts.ts contract). Every dynamic
// `.limit()` routes through `clampLimit` (the domain-accessor-invariants CI gate). The explicit
// `pariwarId` predicate (alongside RLS) is defense-in-depth + matches the `(pariwar_id, status)`
// index. `listPublishedPublicPosts` is the UNAUTHENTICATED public-surface read (apps/public).

import { and, desc, eq, inArray, or, sql } from 'drizzle-orm';

import { clampLimit } from '../pagination.js';
import type { Db } from '../db.js';
import type { NewsPostId, PariwarId } from '../ids/index.js';
import { type NewsPostRow, type NewsPostStatus, newsPosts } from '../schema/news_posts.js';
import { NewsPostNotFoundError } from './errors.js';
import { NEWS_NOTICE_AUDIENCE_SCOPES, NEWS_NOTICE_DONE_KEY_PREFIX, NEWS_NOTICE_WINDOW_MS } from './notice.js';

/** Resolve a post by id within the active Pariwar, or null. */
export async function getPost(
  db: Db,
  pariwarId: PariwarId,
  postId: NewsPostId,
): Promise<NewsPostRow | null> {
  const rows = await db
    .select()
    .from(newsPosts)
    .where(and(eq(newsPosts.pariwarId, pariwarId), eq(newsPosts.postId, postId)))
    .limit(1);
  return rows[0] ?? null;
}

/** Resolve a post or throw `NewsPostNotFoundError` (the route maps it → 404). */
export async function getPostOrThrow(
  db: Db,
  pariwarId: PariwarId,
  postId: NewsPostId,
): Promise<NewsPostRow> {
  const post = await getPost(db, pariwarId, postId);
  if (!post) throw new NewsPostNotFoundError(pariwarId, postId);
  return post;
}

export interface ListPostsOptions {
  status?: NewsPostStatus;
  /** Forced-pagination ceiling (Story 1.14). */
  limit?: number;
  offset?: number;
}

/**
 * List the Pariwar's posts, newest-first, optionally filtered by status (AC1). Paginated via
 * `clampLimit` + `offset`. Assert-membership-not-counts in tests (own-committing writers accumulate
 * rows — [[project_live_db_test_gotchas]]).
 */
export async function listPostsForPariwar(
  db: Db,
  pariwarId: PariwarId,
  opts: ListPostsOptions = {},
): Promise<NewsPostRow[]> {
  const predicate =
    opts.status === undefined
      ? eq(newsPosts.pariwarId, pariwarId)
      : and(eq(newsPosts.pariwarId, pariwarId), eq(newsPosts.status, opts.status));
  return db
    .select()
    .from(newsPosts)
    .where(predicate)
    .orderBy(desc(newsPosts.createdAt))
    .limit(clampLimit(opts.limit, { default: 30, cap: 200 }))
    .offset(Math.max(0, opts.offset ?? 0));
}

/**
 * The columns the two UNAUTHENTICATED `apps/public` blog surfaces render — and the
 * ONLY columns their reads select (Story 11a.1, AC3).
 *
 * Both public reads previously issued a bare `db.select()`, returning every column
 * including `author_actor_id`, `reviewer_actor_id`, `tone_signoff_content_hash`,
 * `tone_signoff_reviewed_at`, `channels`, `audience_scope_value` and `status` —
 * while `blog.astro` carried a comment asserting the read "returns only the
 * member-facing fields". It did not. The over-fetch never reached the rendered
 * HTML, but it reached the process, and the comment made the gap invisible.
 *
 * ⛔ Do NOT widen this back to `select()`. Adding a column here is a decision about
 * what an unauthenticated visitor's request is allowed to load, and it must be
 * classified in `public-vs-private-matrix.yaml` before it is selected here.
 *
 * ⚠ Verified before narrowing: these two functions have exactly ONE production
 * consumer each — `apps/public/src/pages/blog.astro` and `blog/[postId].astro`.
 * The admin surfaces use `listPostsForPariwar` and the workflow reads, which are
 * untouched and still select the full row.
 */
export type PublicPostRow = Pick<
  NewsPostRow,
  'postId' | 'title' | 'titleHi' | 'bodyMarkdown' | 'bodyMarkdownHi' | 'publishedAt'
>;

export interface ListPublicPostsOptions {
  limit?: number;
  offset?: number;
}

/**
 * List the Pariwar's PUBLISHED, `public`-audience posts, newest-published-first — the apps/public
 * (Astro, unauthenticated) blog read (AC7). Only `status='published' ∧ audience_scope='public'`
 * rows are ever exposed on the public surface. Bilingual copy is carried on the row; the caller
 * renders both languages.
 */
export async function listPublishedPublicPosts(
  db: Db,
  pariwarId: PariwarId,
  opts: ListPublicPostsOptions = {},
): Promise<PublicPostRow[]> {
  return db
  .select({
    postId: newsPosts.postId,
    title: newsPosts.title,
    titleHi: newsPosts.titleHi,
    bodyMarkdown: newsPosts.bodyMarkdown,
    bodyMarkdownHi: newsPosts.bodyMarkdownHi,
    publishedAt: newsPosts.publishedAt,
  })
    .from(newsPosts)
    .where(
      and(
        eq(newsPosts.pariwarId, pariwarId),
        eq(newsPosts.status, 'published'),
        eq(newsPosts.audienceScope, 'public'),
      ),
    )
    .orderBy(desc(newsPosts.publishedAt))
    .limit(clampLimit(opts.limit, { default: 30, cap: 200 }))
    .offset(Math.max(0, opts.offset ?? 0));
}

/** Resolve a single PUBLISHED public post by id (the apps/public detail page). */
export async function getPublishedPublicPost(
  db: Db,
  pariwarId: PariwarId,
  postId: NewsPostId,
): Promise<PublicPostRow | null> {
  const rows = await db
  .select({
    postId: newsPosts.postId,
    title: newsPosts.title,
    titleHi: newsPosts.titleHi,
    bodyMarkdown: newsPosts.bodyMarkdown,
    bodyMarkdownHi: newsPosts.bodyMarkdownHi,
    publishedAt: newsPosts.publishedAt,
  })
    .from(newsPosts)
    .where(
      and(
        eq(newsPosts.pariwarId, pariwarId),
        eq(newsPosts.postId, postId),
        eq(newsPosts.status, 'published'),
        eq(newsPosts.audienceScope, 'public'),
      ),
    )
    .limit(1);
  return rows[0] ?? null;
}

/** The most posts one check takes; the next one takes the rest. */
export const NEWS_POSTS_OWED_MAX = 500;

export interface NewsPostOwed {
  readonly pariwarId: PariwarId;
  readonly postId: NewsPostId;
  /** When it should have been published, for a post that still has to be; `null` for one that is published and has members to be told. */
  readonly scheduledPublishAt: Date | null;
}

/**
 * The posts the check must queue again (Story 10.31, AC 1 and 5): first the scheduled ones whose time has come, of EVERY audience, then the published
 * ones whose telling is due and not finished; the oldest at the head of each. `isScheduledPostDue` and `isNewsNoticeDue` in SQL; the job asks
 * them again. ⛔ No leeway for the clock here: a post that is due in a moment has its own job.
 *
 * ⭐ DELIBERATE (checklist family 9): a CROSS-TENANT read on the service connection, where RLS is bypassed. It is a platform-wide clock, no
 * tenant's act, and returns ids and one time only; the job opens each Pariwar's own scope. The caller checks `smsDelivery.canReadAcrossPariwars`
 * first (a login bound by RLS would find nothing and say nothing). RE-EXAMINE when a request-path caller appears, or when it returns more.
 */
export async function listNewsPostsOwed(db: Db, at: Date, limit?: number): Promise<NewsPostOwed[]> {
  const now = sql`${at.toISOString()}::timestamptz`;
  const toldSince = sql`${new Date(at.getTime() - NEWS_NOTICE_WINDOW_MS).toISOString()}::timestamptz`;
  const rows = await db
    .select({ pariwarId: newsPosts.pariwarId, postId: newsPosts.postId, status: newsPosts.status, scheduledPublishAt: newsPosts.scheduledPublishAt })
    .from(newsPosts)
    .where(
      or(
        and(eq(newsPosts.status, 'scheduled'), sql`${newsPosts.scheduledPublishAt} <= ${now}`),
        and(
          eq(newsPosts.status, 'published'),
          sql`'push' = ANY(${newsPosts.channels})`,
          inArray(newsPosts.audienceScope, [...NEWS_NOTICE_AUDIENCE_SCOPES]),
          sql`${newsPosts.publishedAt} > ${toldSince}`,
          // ⚠ The LITERAL outer column: a Column object would lose its table here and could bind to the inner one.
          sql`NOT EXISTS (SELECT 1 FROM idempotency_keys k WHERE k.key = ${NEWS_NOTICE_DONE_KEY_PREFIX}::text || "news_posts"."post_id"::text AND k.status = 'completed')`,
        ),
      ),
    )
    .orderBy(
      sql`(${newsPosts.status} = 'scheduled') DESC`,
      sql`CASE WHEN ${newsPosts.status} = 'scheduled' THEN ${newsPosts.scheduledPublishAt} ELSE ${newsPosts.publishedAt} END`,
      newsPosts.postId,
    )
    .limit(clampLimit(limit, { default: NEWS_POSTS_OWED_MAX, cap: NEWS_POSTS_OWED_MAX }));
  return rows.map((r) => ({ pariwarId: r.pariwarId, postId: r.postId, scheduledPublishAt: r.status === 'scheduled' ? r.scheduledPublishAt : null }));
}
