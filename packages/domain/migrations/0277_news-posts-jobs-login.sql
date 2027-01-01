-- Migration 0277 — the jobs login may read a news post and publish it (Story 10.31, Task 1.1, F11; decision `2026-12-31-752`).
-- Hand-authored — ⛔ never regenerate.
--
-- 0085 granted `news_posts` to `twt_app` only. The job that publishes a scheduled post, and the check that finds a lost one, run on the jobs login
-- (`twt_service`'s rights). BYPASSRLS waives policies, ⛔ grants; dev and CI connect as a superuser, so a missing one is red only in production.
-- The three columns are what `newsBlog.publish` sets, and nothing else: ⛔ not the words, the audience or who wrote it.

GRANT SELECT ON "news_posts" TO twt_service;--> statement-breakpoint
GRANT UPDATE ("status", "published_at", "updated_at") ON "news_posts" TO twt_service;
