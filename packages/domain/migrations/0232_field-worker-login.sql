-- Migration 0232 — a field worker's LOGIN: the login index, the link to their principal, and their refresh tokens (Story 13.3a,
-- Task 1.1; decisions `2026-12-06-554` items 1, 2, 5, 6; `2026-12-07-557` (the index is written at REGISTRATION, every worker, every
-- state); `2026-12-07-558` (one login — the member login; the worker's identity queries live in apps/api `modules/auth`)).
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
-- ⛔ Any `identity_type` literal here (TR23 — 0231 added `'field_worker'` in this same migrator transaction).
--
-- ⭐ `field_worker_login_index` — ONE row per worker id (PK), the keyed hash of the worker's number under the FIXED namespace
--   (`FIELD_WORKER_LOGIN_NAMESPACE`, class `field_worker_login`) so sign-in can find it before any Pariwar is known. ⛔ UNIQUE on the
--   hash: one number may be live in two Pariwars, and within one Pariwar sit on an ended row and a new one (0200's live-unique is per
--   Pariwar). The LOGIN decides by joining `field_workers.current_state = 'active'` at that moment (`-557` item 2). Tenant-isolated
--   (the registration route writes it in its scope transaction); the pre-scope LOOKUP reads it on the BYPASSRLS service login, and the
--   one-off backfill writes on the service login — hence the `twt_service` grants (the 0094 `contribution_projection_coverage`
--   precedent). ⛔ UPDATE, ⛔ DELETE: the number and the Pariwar of a worker never change (the 0200 guard).
-- ⭐ `field_worker_logins` — the LINK worker → principal (`users` row), written once at the first successful sign-in, in the same scope
--   transaction as the `users` row and the `role_grants` self grant, under a per-worker ADVISORY lock (TR28 — ⛔ `FOR UPDATE`: this
--   table, like 0202's, has no UPDATE grant or policy). Tenant-isolated; SELECT + INSERT only.
-- ⭐ `field_worker_refresh_tokens` — the `member_refresh_tokens` posture EXACTLY (0019 / 0020): GLOBAL (the refresh route runs
--   pre-scope — the client posts only the opaque token), `USING (true) WITH CHECK (true)` for `twt_app`, ENABLE + FORCE RLS. Its OWN
--   table (`-554` item 6 — ⛔ `member_refresh_tokens`). SHA-256 hex of an opaque 32-byte token; rotate-on-use; reuse ⇒ revoke the
--   (user, device) chain.
-- KD10: ⛔ a cascade from `field_workers` ever fires (its rows are never deleted — erasure is an UPDATE); Story 13.1e must clear these
--   rows EXPLICITLY. The `users` FKs cascade (a principal removed takes its link and tokens with it).
-- PII: `blind_index` is a Tier-2 keyed hash (`piiColumn(2, 'field_worker_login')`); ⛔ plaintext, ⛔ ciphertext anywhere here.
-- Statement order: CREATE → FKs → GRANT → ENABLE → FORCE → POLICY → indexes (0202).

CREATE TABLE "field_worker_login_index" (
	"field_worker_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"blind_index" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
-- A composite FK (the 0202 shape): the index row names a REAL worker of the SAME Pariwar.
ALTER TABLE "field_worker_login_index" ADD CONSTRAINT "field_worker_login_index_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
GRANT SELECT, INSERT ON "field_worker_login_index" TO twt_app;--> statement-breakpoint
GRANT SELECT, INSERT ON "field_worker_login_index" TO twt_service;--> statement-breakpoint
ALTER TABLE "field_worker_login_index" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "field_worker_login_index" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "field_worker_login_index_tenant_isolation_select" ON "field_worker_login_index" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_login_index_tenant_isolation_insert" ON "field_worker_login_index" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- The sign-in lookup (non-unique — see the header).
CREATE INDEX "field_worker_login_index_blind_index_idx" ON "field_worker_login_index" USING btree ("blind_index");--> statement-breakpoint

CREATE TABLE "field_worker_logins" (
	"field_worker_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "field_worker_logins_user_uq" UNIQUE("user_id")
);--> statement-breakpoint
ALTER TABLE "field_worker_logins" ADD CONSTRAINT "field_worker_logins_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "field_worker_logins" ADD CONSTRAINT "field_worker_logins_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
GRANT SELECT, INSERT ON "field_worker_logins" TO twt_app;--> statement-breakpoint
ALTER TABLE "field_worker_logins" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "field_worker_logins" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "field_worker_logins_tenant_isolation_select" ON "field_worker_logins" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_logins_tenant_isolation_insert" ON "field_worker_logins" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

CREATE TABLE "field_worker_refresh_tokens" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"field_worker_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"device_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"rotated_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "field_worker_refresh_tokens" ADD CONSTRAINT "field_worker_refresh_tokens_user_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "field_worker_refresh_tokens" TO twt_app;--> statement-breakpoint
ALTER TABLE "field_worker_refresh_tokens" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "field_worker_refresh_tokens" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "field_worker_refresh_tokens_global_access" ON "field_worker_refresh_tokens" AS PERMISSIVE FOR ALL TO "twt_app" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE UNIQUE INDEX "field_worker_refresh_tokens_token_hash_uq" ON "field_worker_refresh_tokens" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "field_worker_refresh_tokens_user_device_idx" ON "field_worker_refresh_tokens" USING btree ("user_id","device_id");
