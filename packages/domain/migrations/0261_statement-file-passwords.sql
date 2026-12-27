-- Migration 0261 — `statement_file_passwords`, the password a family gave for its bank's locked file (Story 7.19, AC11).
--
-- The rulings: `2026-12-26-663` item 3 (*"asked once, kept ON THE SERVER, used for each later file of the same drive, and deleted when the work is
-- done"*), `2026-12-27-681` DL4 and DL5, `2026-12-27-683` Q2 (the family is told that it is kept, and when it goes).
--
-- ⚠ PERSONAL DATA. Often a name, a date of birth or a mobile number. One Tier-1 ciphertext; ⛔ in an event, an audit line or a log.
-- ONE row per password that opened a file of the drive. It is deleted in the transaction that marks the drive Verified (`alert/settle.ts`), or by a daily
-- job 180 days after it last opened a file.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED WHOLE; no snapshot file. ⛔ Foreign key, as on `bank_statement_entries`.
--
-- Hand-supplements: GRANT SELECT, INSERT, DELETE, and UPDATE of `last_used_at` ONLY; one policy per command; FORCE.
-- `twt_service` (the jobs login's role): SELECT, DELETE, and UPDATE of `last_used_at`. The matcher opens a drive's files and says when, settling and the
-- daily job delete. ⛔ INSERT: a password arrives only with a family's upload. ⚠ That login passes RLS by BYPASSRLS, so there is no policy for it, and
-- every one of its statements names the Pariwar (`reconciliation/statement-passwords.ts`).
-- ⚠ Look at these grants again when Row 26 (`jobs-db-role`) gives the jobs login another posture.

CREATE TABLE "statement_file_passwords" (
	"password_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"pool_id" uuid NOT NULL,
	"password_ciphertext" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON "statement_file_passwords" TO twt_app;--> statement-breakpoint
-- "It opened a file again" is the only thing that ever changes.
GRANT UPDATE ("last_used_at") ON "statement_file_passwords" TO twt_app;--> statement-breakpoint
GRANT SELECT, DELETE ON "statement_file_passwords" TO twt_service;--> statement-breakpoint
GRANT UPDATE ("last_used_at") ON "statement_file_passwords" TO twt_service;--> statement-breakpoint
ALTER TABLE "statement_file_passwords" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "statement_file_passwords" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "statement_file_passwords_tenant_isolation_select" ON "statement_file_passwords" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "statement_file_passwords_tenant_isolation_insert" ON "statement_file_passwords" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "statement_file_passwords_tenant_isolation_update" ON "statement_file_passwords" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "statement_file_passwords_tenant_isolation_delete" ON "statement_file_passwords" AS PERMISSIVE FOR DELETE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- A drive's passwords, and the daily job's question.
CREATE INDEX "statement_file_passwords_pariwar_pool_idx" ON "statement_file_passwords" USING btree ("pariwar_id", "pool_id");--> statement-breakpoint
CREATE INDEX "statement_file_passwords_last_used_at_idx" ON "statement_file_passwords" USING btree ("last_used_at");
