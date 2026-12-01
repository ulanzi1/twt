-- Migration 0227 — what the member's offer shelf needs (Story 12.3, Task 1; Decision `2026-12-01-538` QE3 A, QE18). Hand-authored —
-- ⛔ never regenerate. TWO things, nothing else:
--
--   (1) The data export's grants (QE18; 12.1 C8 (b)). The export (`apps/jobs/src/data-export.ts`) runs on the jobs pool, whose
--       production login inherits ONLY `twt_service` (roster Row 26). `profile.json`'s new `partnerOfferInterests` reads
--       `marketplace_lead_handoffs` (`0215`) and `marketplace_partners` (`0195`), both granted to `twt_app` alone — so without the
--       grants below the export is 42501 in production while CI (the superuser) stays green (TR34). SELECT only: ⛔ INSERT, ⛔ UPDATE,
--       ⛔ DELETE. The precedent is `0217`'s SELECT on the visits. ⚠ Row 54 (g) — the transport sweep's OWN jobs grant (its writes) — is
--       a separate leg and stays OPEN: this grant is the export's read, nothing more.
--   (2) `marketplace_module_shelf_positions` (QE3 A) — the curated order of the shelf, set by the Pariwar's admins (`module.manage`).
--       12.1's C12: mutable presentation data lives in its OWN table (every `marketplace_modules` column is immutable by the whole-row
--       trigger). One row per positioned offer; an offer with ⛔ row follows every positioned one. `position` 1–9999: the shelf's
--       keyset uses 10000 as the sentinel for "no position" (`COALESCE(position, 10000)`), so the CHECK keeps a real position below it.
--       UPSERT only — ⛔ DELETE (⛔ "clear" control in v1). ⛔ `twt_service` grant: only the API touches it.
--
-- Shape as `0217`: ENABLE + FORCE RLS, per-command tenant policies (⛔ FOR ALL), a COMPOSITE FK `(pariwar_id, module_id)` →
-- `marketplace_modules_pariwar_module_unique` (an FK check ignores RLS, so a single column would let a row name another Pariwar's
-- module). Each granted command has its policy: a command with ⛔ policy matches 0 rows SILENTLY under FORCE (`-279` A12).
-- Statement order: GRANTs on existing tables → CREATE → CHECK → FK → GRANT → ENABLE → FORCE → POLICY.

GRANT SELECT ON "marketplace_lead_handoffs" TO twt_service;--> statement-breakpoint
GRANT SELECT ON "marketplace_partners" TO twt_service;--> statement-breakpoint

CREATE TABLE "marketplace_module_shelf_positions" (
	"module_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"set_by_actor_id" uuid NOT NULL,
	"audit_id" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
-- ⚠ LOCKSTEP with `SHELF_POSITION_MIN` / `SHELF_POSITION_MAX` (schema/marketplace_module_shelf_positions.ts) and the shelf's sentinel.
ALTER TABLE "marketplace_module_shelf_positions" ADD CONSTRAINT "marketplace_module_shelf_positions_position_check" CHECK ("position" BETWEEN 1 AND 9999);--> statement-breakpoint
ALTER TABLE "marketplace_module_shelf_positions" ADD CONSTRAINT "marketplace_module_shelf_positions_module_fk" FOREIGN KEY ("pariwar_id", "module_id") REFERENCES "public"."marketplace_modules"("pariwar_id", "module_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
GRANT SELECT ON "marketplace_module_shelf_positions" TO twt_app;--> statement-breakpoint
-- INSERT — exactly what `setModuleShelfPosition` writes; `updated_at` is the DB clock, never the caller's.
GRANT INSERT ("module_id", "pariwar_id", "position", "set_by_actor_id", "audit_id") ON "marketplace_module_shelf_positions" TO twt_app;--> statement-breakpoint
-- UPDATE — the UPSERT's DO UPDATE arm (`updated_at = clock_timestamp()`). ⛔ the keys. ⛔ DELETE.
GRANT UPDATE ("position", "set_by_actor_id", "audit_id", "updated_at") ON "marketplace_module_shelf_positions" TO twt_app;--> statement-breakpoint
ALTER TABLE "marketplace_module_shelf_positions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "marketplace_module_shelf_positions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "marketplace_module_shelf_positions_tenant_isolation_select" ON "marketplace_module_shelf_positions" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "marketplace_module_shelf_positions_tenant_isolation_insert" ON "marketplace_module_shelf_positions" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "marketplace_module_shelf_positions_tenant_isolation_update" ON "marketplace_module_shelf_positions" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);
