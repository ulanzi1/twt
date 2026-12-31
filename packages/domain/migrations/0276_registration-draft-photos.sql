-- Migration 0276 — the photos a field worker takes for a REGISTRATION DRAFT (Story 13.9a, Task 1; decisions `2026-11-27-516`, `2026-12-26-661`
-- QE1 A, `2026-12-29-709`, `2026-12-30-732`). Hand-authored — ⛔ never regenerate. `0275` belongs to branch 7-18: the journal `when` sits above it.
--
-- One row per photo, and one object in the identity photos' bucket. Three states: PENDING (`stored_at` NULL: the object is not confirmed), HELD
-- (`stored_at`, not doomed) and DOOMED (`doomed_at`: the object goes, then the row).
--   · The row is committed BEFORE the object is put, so no object exists without a row that leads the hourly job to it (P6).
--   · ⛔ FK to the draft: a draft is really deleted, and its doomed photos must outlive it until their objects are gone.
--   · When the person uses a photo the row is DELETED in the transaction that stores their own copy: one object, one owner (P4).
--   · ⛔ A link, a size or a key in any answer to a worker (P1). The key is Tier-1 of the class `registration_draft`, `rowKey = draft_id`.
--
-- ⭐ `twt_service` HOLDS `UPDATE (doomed_at)`: the hourly purge removes expired drafts through the one remover, which dooms their photos. BYPASSRLS
-- waives policies, ⛔ grants; dev and CI connect as a superuser, so a missing one is red only in production (0265's F29). `jobs.spec.ts` runs it.
-- Statement order: CREATE → CHECKs → GRANT → ENABLE → FORCE → POLICY → indexes → trigger (0202).

CREATE TABLE "registration_draft_photos" (
	"photo_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"draft_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"storage_object_key_ciphertext" text NOT NULL,
	"byte_size" integer NOT NULL,
	"captured_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"stored_at" timestamp with time zone,
	"doomed_at" timestamp with time zone
);--> statement-breakpoint
-- ⚠ LOCKSTEP with `IDENTITY_DOCUMENT_KINDS` (0223's `member_identity_documents_kind_check` has the same three).
ALTER TABLE "registration_draft_photos" ADD CONSTRAINT "registration_draft_photos_kind_check" CHECK ("kind" IN ('pan_card', 'aadhaar_masked', 'selfie'));--> statement-breakpoint
ALTER TABLE "registration_draft_photos" ADD CONSTRAINT "registration_draft_photos_byte_size_check" CHECK ("byte_size" > 0);--> statement-breakpoint
-- The three dates are the database's clock: none can be given on insert.
GRANT SELECT, DELETE ON "registration_draft_photos" TO twt_app;--> statement-breakpoint
GRANT INSERT ("photo_id", "pariwar_id", "draft_id", "kind", "storage_object_key_ciphertext", "byte_size") ON "registration_draft_photos" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("stored_at", "doomed_at") ON "registration_draft_photos" TO twt_app;--> statement-breakpoint
GRANT SELECT, DELETE ON "registration_draft_photos" TO twt_service;--> statement-breakpoint
GRANT UPDATE ("doomed_at") ON "registration_draft_photos" TO twt_service;--> statement-breakpoint
ALTER TABLE "registration_draft_photos" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "registration_draft_photos" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "registration_draft_photos_tenant_isolation_select" ON "registration_draft_photos" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_draft_photos_tenant_isolation_insert" ON "registration_draft_photos" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_draft_photos_tenant_isolation_update" ON "registration_draft_photos" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_draft_photos_tenant_isolation_delete" ON "registration_draft_photos" AS PERMISSIVE FOR DELETE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- At most one HELD photo of a kind; it also answers the flags and the person's list.
CREATE UNIQUE INDEX "registration_draft_photos_one_held_uq" ON "registration_draft_photos" USING btree ("draft_id", "kind") WHERE "stored_at" IS NOT NULL AND "doomed_at" IS NULL;--> statement-breakpoint
-- Dooming a draft's photos, held and pending.
CREATE INDEX "registration_draft_photos_draft_idx" ON "registration_draft_photos" USING btree ("pariwar_id", "draft_id");--> statement-breakpoint
-- The hourly job's two selects.
CREATE INDEX "registration_draft_photos_doomed_idx" ON "registration_draft_photos" USING btree ("doomed_at", "photo_id") WHERE "stored_at" IS NOT NULL AND "doomed_at" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "registration_draft_photos_never_stored_idx" ON "registration_draft_photos" USING btree ("captured_at", "photo_id") WHERE "stored_at" IS NULL;--> statement-breakpoint
CREATE FUNCTION registration_draft_photos_guard_update()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF (to_jsonb(NEW) - 'stored_at' - 'doomed_at') IS DISTINCT FROM (to_jsonb(OLD) - 'stored_at' - 'doomed_at') THEN
    RAISE EXCEPTION
      'registration_draft_photos: only stored_at and doomed_at are ever set (Story 13.9a)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  -- Each once. A doomed photo never becomes held: its draft ended, or was stopped, while it was being uploaded (AC3).
  IF NEW.stored_at IS DISTINCT FROM OLD.stored_at AND (OLD.stored_at IS NOT NULL OR OLD.doomed_at IS NOT NULL) THEN
    RAISE EXCEPTION
      'registration_draft_photos: stored_at is set once, and never on a doomed photo (Story 13.9a, AC3)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF NEW.doomed_at IS DISTINCT FROM OLD.doomed_at AND OLD.doomed_at IS NOT NULL THEN
    RAISE EXCEPTION
      'registration_draft_photos: doomed_at is set once (Story 13.9a)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER registration_draft_photos_guard_update
  BEFORE UPDATE ON registration_draft_photos
  FOR EACH ROW EXECUTE FUNCTION registration_draft_photos_guard_update();
