-- Migration 0236 — A NAMED RELATIVE'S OWN NAME REMOVED FROM THE MEMORIAL'S FAMILY LIST, through the helpline (Story 11b.5b,
-- Task 2; Decisions 2026-10-31-428 item 2 PQ2 B (Trustee-ratified), 2026-10-31-431 KL14 (author-commit), 2026-12-10-574 KR1
-- (author-commit), 2026-12-10-575 Q2 A (Trustee-ratified: the shown version only)).
-- Hand-authored — ⛔ never regenerate. Idempotent: `psql -f` twice succeeds (`CREATE TABLE IF NOT EXISTS` with every constraint
-- inline, `DROP POLICY IF EXISTS`, `CREATE INDEX IF NOT EXISTS`; GRANT / ENABLE / FORCE are repeatable).
--
-- ONE new table — `memorial_kinship_removals`: a MARKER per (submission, entry position), ⛔ never a splice of the stored list
-- (Story 11b.5a RD2). The family list is ONE write-once Tier-1 ciphertext on the submission (`memorial_submissions.kinship_ciphertext`,
-- 0194); an entry's position is stable ONLY because nothing rewrites that ciphertext but the erasure scrub (which leaves a sentinel that
-- drops the memorial). Every reader of the version shown applies these markers through the grouping helper's left-out input.
--
-- ⛔ NO FAMILY DATA: ids, an index, timestamps — and the operator's display NAME snapshot (`actor_display`, a staff member's name),
-- kept as governance history exactly as 0187's STAFF display snapshots are (the append-only grants allow no UPDATE, so it is ⛔ never
-- scrubbed). ⛔ No relative's name, ⛔ no relation, ⛔ no Tier-1 column, ⛔ no caller detail — the entry is identified by its position
-- (the name lives only in the submission's list). Hence ⛔ no erasure scrub and ⛔ no entry in the breach runbook's memorial-table
-- list (`docs/runbooks/personal-data-breach-response.md`): a breach of this table exposes positions and staff names, ⛔ never a family's.
--
-- `-575` Q2 A — the removal holds for the version shown ONLY: ⛔ no carried marker, ⛔ no `origin_removal_id` column (a later additive
-- migration adds one only if the Panel ever rules for carrying).
--
-- APPEND-ONLY BY GRANTS (0187's shape — ⛔ no trigger): `GRANT SELECT, INSERT` only; ⛔ no UPDATE, ⛔ no DELETE, ⛔ never `FOR ALL`.
-- ⛔ No undo (KR10 (a)). Statement order: CREATE → GRANT → ENABLE → FORCE → POLICY → index.

CREATE TABLE IF NOT EXISTS "memorial_kinship_removals" (
	"removal_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"pool_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"entry_index" integer NOT NULL,
	"removed_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"actor_id" uuid NOT NULL,
	"actor_display" text NOT NULL,
	-- One removal per entry per version — the idempotent-repeat and concurrent-removal guard.
	CONSTRAINT "memorial_kinship_removals_submission_entry_uq" UNIQUE ("submission_id", "entry_index"),
	CONSTRAINT "memorial_kinship_removals_submission_fk" FOREIGN KEY ("pariwar_id", "submission_id") REFERENCES "public"."memorial_submissions"("pariwar_id", "submission_id") ON DELETE no action ON UPDATE no action,
	-- The version is THIS pool's.
	CONSTRAINT "memorial_kinship_removals_pool_submission_fk" FOREIGN KEY ("pool_id", "submission_id") REFERENCES "public"."memorial_submissions"("pool_id", "submission_id") ON DELETE no action ON UPDATE no action,
	-- 20 = `MEMORIAL_KINSHIP_MAX_ENTRIES` (packages/contracts/src/memorial/text-classes.ts) — a list holds at most 20 entries.
	CONSTRAINT "memorial_kinship_removals_entry_index_check" CHECK (entry_index >= 0 AND entry_index < 20),
	CONSTRAINT "memorial_kinship_removals_actor_display_check" CHECK (length(btrim(actor_display)) > 0)
);--> statement-breakpoint

GRANT SELECT, INSERT ON "memorial_kinship_removals" TO twt_app;--> statement-breakpoint

ALTER TABLE "memorial_kinship_removals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "memorial_kinship_removals" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

DROP POLICY IF EXISTS "memorial_kinship_removals_tenant_isolation_select" ON "memorial_kinship_removals";--> statement-breakpoint
CREATE POLICY "memorial_kinship_removals_tenant_isolation_select" ON "memorial_kinship_removals" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
DROP POLICY IF EXISTS "memorial_kinship_removals_tenant_isolation_insert" ON "memorial_kinship_removals";--> statement-breakpoint
CREATE POLICY "memorial_kinship_removals_tenant_isolation_insert" ON "memorial_kinship_removals" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "memorial_kinship_removals_pool_idx" ON "memorial_kinship_removals" USING btree ("pariwar_id", "pool_id");
