-- Migration 0223 — Story 3.16 (author-commit `2026-11-29-532`): the uploaded identity-document COPIES, and 3.13's record
-- gaining the staff review of uploads (`2026-11-25-502` item 2, follow-up Q1 E; `2026-11-25-503` item 3).
--
-- ⛔⛔ THIS FILE NEVER NAMES `0222`'s TWO NEW pgEnum VALUES (Story 3.16 Trap 2, F35): the migrator runs 0222 and this file in
-- ONE transaction on every fresh database, and a value added there cannot be used here (55P04). Every CHECK below is on a
-- TEXT column — safe in the same run.
--
-- ── 1. `member_identity_document_sets` — one attempt at sending the three photos ─────────────────────────────────────────
--   · At most ONE OPEN (unsubmitted) set and at most ONE SUBMITTED set per member (two partial-unique indexes). Uploads land in
--     the open set; Submit stamps `submitted_at` (one-way). Only a submit moves the person out of `pending-kyc`, so a second
--     submitted set cannot arise today.
-- ── 2. `member_identity_documents` — one stored photo (a PAN card, a MASKED Aadhaar, a selfie) ───────────────────────────
--   · ⛔ PAN NUMBER, ⛔ AADHAAR DIGITS, ⛔ OCR TEXT, ⛔ BARCODE PAYLOAD — ever (I3). The image lives in object storage; this row
--     holds only its key, Tier-1 (`storage_object_key_ciphertext`, field class `member_identity_document`).
--   · HELD until DESTROYED: a destruction is a row transition (`destroyed_at`, `destroyed_reason`, `destroyed_by_actor_id`) in
--     the deciding transaction; deleting the OBJECT happens after commit, and `object_deleted_at` + the key NULLed record it.
--   · One HELD copy per (set, kind) — a re-take destroys the earlier one (`replaced_before_submit`) in the same transaction.
--   · `destroyed_by_actor_id` is NULL for a system mark (the sweep, an erasure).
--
-- ⚠ DO NOT REGENERATE with `db:generate`. HAND-AUTHORED in 0218's statement order (tables, FKs, CHECKs, grants, ENABLE /
-- FORCE RLS, policies — mirroring `src/policies/member-identity-document-rls.ts` — indexes, triggers), then 3.13's CHECK rebuild.
-- ⛔ NO DELETE: ⛔ grant, ⛔ policy leg. Only an `ON DELETE cascade` from `members` removes a row.

CREATE TABLE "member_identity_document_sets" (
	"set_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"submitted_at" timestamp with time zone
);--> statement-breakpoint
CREATE TABLE "member_identity_documents" (
	"document_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"set_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"storage_object_key_ciphertext" text,
	"byte_size" integer NOT NULL,
	"captured_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"destroyed_at" timestamp with time zone,
	"destroyed_reason" text,
	"destroyed_by_actor_id" text,
	"object_deleted_at" timestamp with time zone
);--> statement-breakpoint
ALTER TABLE "member_identity_document_sets" ADD CONSTRAINT "member_identity_document_sets_member_id_members_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("member_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_identity_documents" ADD CONSTRAINT "member_identity_documents_member_id_members_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("member_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_identity_documents" ADD CONSTRAINT "member_identity_documents_set_id_fk" FOREIGN KEY ("set_id") REFERENCES "public"."member_identity_document_sets"("set_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- ⚠ LOCKSTEP with `IDENTITY_DOCUMENT_KINDS` / `IDENTITY_DOCUMENT_DESTROYED_REASONS` (schema/member_identity_documents.ts) and
-- their `@twt/contracts` mirrors. ⚠ THE NULL TRAP (0119): an `IN` over a NULLABLE column is guarded by `IS NULL OR`.
ALTER TABLE "member_identity_documents" ADD CONSTRAINT "member_identity_documents_kind_check" CHECK ("kind" IN ('pan_card', 'aadhaar_masked', 'selfie'));--> statement-breakpoint
ALTER TABLE "member_identity_documents" ADD CONSTRAINT "member_identity_documents_byte_size_check" CHECK ("byte_size" > 0);--> statement-breakpoint
ALTER TABLE "member_identity_documents" ADD CONSTRAINT "member_identity_documents_destroyed_reason_check" CHECK ("destroyed_reason" IS NULL OR "destroyed_reason" IN ('replaced_before_submit', 'draft_abandoned', 'aadhaar_number_visible', 'member_withdrew', 'erased', 'signup_not_finished'));--> statement-breakpoint
-- HELD: ⛔ destruction stamp, ⛔ object deleted, a key. DESTROYED: when and why (the actor is optional — a system mark has
-- none); then EITHER the object is still to be deleted (the key kept, so the sweep can delete it) OR it is gone (the key NULL).
ALTER TABLE "member_identity_documents" ADD CONSTRAINT "member_identity_documents_coherence_check" CHECK (
	(
		"destroyed_at" IS NULL
		AND "destroyed_reason" IS NULL
		AND "destroyed_by_actor_id" IS NULL
		AND "object_deleted_at" IS NULL
		AND "storage_object_key_ciphertext" IS NOT NULL
	) OR (
		"destroyed_at" IS NOT NULL
		AND "destroyed_reason" IS NOT NULL
		AND (
			("object_deleted_at" IS NULL AND "storage_object_key_ciphertext" IS NOT NULL)
			OR ("object_deleted_at" IS NOT NULL AND "storage_object_key_ciphertext" IS NULL)
		)
	)
);--> statement-breakpoint
GRANT SELECT, INSERT ON "member_identity_document_sets" TO twt_app;--> statement-breakpoint
-- The submit stamp. ⛔ No other column is writable.
GRANT UPDATE ("submitted_at") ON "member_identity_document_sets" TO twt_app;--> statement-breakpoint
GRANT SELECT, INSERT ON "member_identity_documents" TO twt_app;--> statement-breakpoint
-- The destruction (the mark functions) and the object's deletion (`recordIdentityDocumentObjectDeleted`). ⛔ No other column.
GRANT UPDATE ("destroyed_at", "destroyed_reason", "destroyed_by_actor_id", "object_deleted_at", "storage_object_key_ciphertext") ON "member_identity_documents" TO twt_app;--> statement-breakpoint
ALTER TABLE "member_identity_document_sets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "member_identity_document_sets" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "member_identity_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "member_identity_documents" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "member_identity_document_sets_tenant_isolation_select" ON "member_identity_document_sets" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_identity_document_sets_tenant_isolation_insert" ON "member_identity_document_sets" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_identity_document_sets_tenant_isolation_update" ON "member_identity_document_sets" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_identity_documents_tenant_isolation_select" ON "member_identity_documents" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_identity_documents_tenant_isolation_insert" ON "member_identity_documents" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_identity_documents_tenant_isolation_update" ON "member_identity_documents" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "member_identity_document_sets_pariwar_id_idx" ON "member_identity_document_sets" USING btree ("pariwar_id");--> statement-breakpoint
CREATE INDEX "member_identity_document_sets_member_idx" ON "member_identity_document_sets" USING btree ("pariwar_id", "member_id");--> statement-breakpoint
-- At most ONE open and ONE submitted set per member.
CREATE UNIQUE INDEX "member_identity_document_sets_one_open_per_member_uq" ON "member_identity_document_sets" USING btree ("member_id") WHERE submitted_at IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "member_identity_document_sets_one_submitted_per_member_uq" ON "member_identity_document_sets" USING btree ("member_id") WHERE submitted_at IS NOT NULL;--> statement-breakpoint
CREATE INDEX "member_identity_documents_pariwar_id_idx" ON "member_identity_documents" USING btree ("pariwar_id");--> statement-breakpoint
CREATE INDEX "member_identity_documents_member_idx" ON "member_identity_documents" USING btree ("pariwar_id", "member_id");--> statement-breakpoint
CREATE INDEX "member_identity_documents_set_idx" ON "member_identity_documents" USING btree ("set_id");--> statement-breakpoint
-- One HELD copy per (set, kind).
CREATE UNIQUE INDEX "member_identity_documents_one_held_per_set_kind_uq" ON "member_identity_documents" USING btree ("set_id", "kind") WHERE destroyed_at IS NULL;--> statement-breakpoint
-- The sweep's retry list: destroyed, the object not yet deleted.
CREATE INDEX "member_identity_documents_object_pending_idx" ON "member_identity_documents" USING btree ("destroyed_at") WHERE destroyed_at IS NOT NULL AND object_deleted_at IS NULL;--> statement-breakpoint

-- Append-only, COLUMN-AWARE (the 0122 / 0212 / 0218 idiom). The guard names every FROZEN column — all but the granted ones
-- ([[project_append_only_guard_names_erasure_columns]] — ⛔ the reverse): a later scrub column ⇒ REPLACE this function.
--   · UPDATE   — refused unless ONLY the granted columns changed.
--   · DELETE   — refused, EXCEPT an `ON DELETE cascade` (depth > 1).
--   · TRUNCATE — refused.
CREATE FUNCTION member_identity_document_sets_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.set_id IS DISTINCT FROM OLD.set_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.member_id IS DISTINCT FROM OLD.member_id
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION
        'member_identity_document_sets is append-only — only the submit stamp may change (Story 3.16)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF OLD.submitted_at IS NOT NULL AND NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
      RAISE EXCEPTION
        'member_identity_document_sets submit is one-way — a submitted set is never re-stamped or re-opened (Story 3.16)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'member_identity_document_sets is append-only — a set is never deleted (Story 3.16)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER member_identity_document_sets_no_update
  BEFORE UPDATE ON member_identity_document_sets
  FOR EACH ROW EXECUTE FUNCTION member_identity_document_sets_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER member_identity_document_sets_no_delete
  BEFORE DELETE ON member_identity_document_sets
  FOR EACH ROW EXECUTE FUNCTION member_identity_document_sets_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER member_identity_document_sets_no_truncate
  BEFORE TRUNCATE ON member_identity_document_sets
  EXECUTE FUNCTION member_identity_document_sets_reject_mutation();
--> statement-breakpoint
CREATE FUNCTION member_identity_documents_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.document_id IS DISTINCT FROM OLD.document_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.member_id IS DISTINCT FROM OLD.member_id
       OR NEW.set_id IS DISTINCT FROM OLD.set_id
       OR NEW.kind IS DISTINCT FROM OLD.kind
       OR NEW.byte_size IS DISTINCT FROM OLD.byte_size
       OR NEW.captured_at IS DISTINCT FROM OLD.captured_at THEN
      RAISE EXCEPTION
        'member_identity_documents is append-only — only the destruction and the object''s deletion may be recorded (Story 3.16)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    -- ONE-WAY: a destruction is never changed or undone; a recorded deletion is never changed; the key may only be NULLed —
    -- never swapped, and a NULLed key never comes back.
    IF (OLD.destroyed_at IS NOT NULL
          AND (NEW.destroyed_at IS DISTINCT FROM OLD.destroyed_at
               OR NEW.destroyed_reason IS DISTINCT FROM OLD.destroyed_reason
               OR NEW.destroyed_by_actor_id IS DISTINCT FROM OLD.destroyed_by_actor_id))
       OR (OLD.object_deleted_at IS NOT NULL AND NEW.object_deleted_at IS DISTINCT FROM OLD.object_deleted_at)
       OR (OLD.storage_object_key_ciphertext IS NULL AND NEW.storage_object_key_ciphertext IS NOT NULL)
       OR (NEW.storage_object_key_ciphertext IS NOT NULL
           AND NEW.storage_object_key_ciphertext IS DISTINCT FROM OLD.storage_object_key_ciphertext) THEN
      RAISE EXCEPTION
        'member_identity_documents destruction is one-way — a destroyed copy is never revived or re-stamped (Story 3.16)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'member_identity_documents is append-only — a copy is never deleted as a row; it is destroyed (Story 3.16)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER member_identity_documents_no_update
  BEFORE UPDATE ON member_identity_documents
  FOR EACH ROW EXECUTE FUNCTION member_identity_documents_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER member_identity_documents_no_delete
  BEFORE DELETE ON member_identity_documents
  FOR EACH ROW EXECUTE FUNCTION member_identity_documents_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER member_identity_documents_no_truncate
  BEFORE TRUNCATE ON member_identity_documents
  EXECUTE FUNCTION member_identity_documents_reject_mutation();
--> statement-breakpoint

-- ── 3. 3.13's record gains the staff review of uploads (DL2 (d), (e)) ─────────────────────────────────────────────────
-- DROP and ADD by their EXACT names (0218). Rebuilding a CHECK fires none of the guard's triggers. ⚠ LOCKSTEP with
-- `IDENTITY_VALIDATION_EVIDENCE_KINDS` / `…_NOT_CONFIRMED_REASONS` / `identityValidationShapeProblem` and the contracts mirror.
ALTER TABLE "member_identity_validations" DROP CONSTRAINT "member_identity_validations_evidence_kind_check";--> statement-breakpoint
ALTER TABLE "member_identity_validations" ADD CONSTRAINT "member_identity_validations_evidence_kind_check" CHECK ("evidence_kind" IS NULL OR "evidence_kind" IN ('photo_id_in_person', 'photo_id_video_call', 'uploaded_documents'));--> statement-breakpoint
-- Every arm (Story 3.16 DL2 (d)):
--   · `confirmed`, an original ID shown (A)     — evidence AND document; ⛔ reason (unchanged).
--   · `confirmed`, uploaded photos (E)          — `uploaded_documents`, ⛔ document (the route fixes them), ⛔ reason.
--   · `not_confirmed`                            — a reason AND a note (unchanged), then by reason:
--       a mismatch, A evidence                   — document required (unchanged);
--       a mismatch, `uploaded_documents`         — ⛔ document;
--       `documents_unreadable` / `aadhaar_number_visible` — `uploaded_documents` only, ⛔ document;
--       `no_document_shown`                      — A evidence only, ⛔ document (unchanged; refused with uploads);
--       `member_not_reached`                     — neither (unchanged).
-- ⚠ THE NULL TRAP (0119): `"evidence_kind" IN (…)` / `= …` on a NULL is NULL, and a CHECK PASSES on NULL — so every arm that
-- reads `evidence_kind` first requires `IS NOT NULL` (a first draft of this CHECK missed it; the 0218 spec's
-- "confirmed with NO evidence kind" leg caught it).
ALTER TABLE "member_identity_validations" DROP CONSTRAINT "member_identity_validations_outcome_coherence_check";--> statement-breakpoint
ALTER TABLE "member_identity_validations" ADD CONSTRAINT "member_identity_validations_outcome_coherence_check" CHECK (
	(
		"outcome" = 'confirmed'
		AND "evidence_kind" IS NOT NULL
		AND "not_confirmed_reason" IS NULL
		AND (
			("evidence_kind" IN ('photo_id_in_person', 'photo_id_video_call') AND "document_kind" IS NOT NULL)
			OR ("evidence_kind" = 'uploaded_documents' AND "document_kind" IS NULL)
		)
	) OR (
		"outcome" = 'not_confirmed'
		AND "not_confirmed_reason" IS NOT NULL
		AND "note_ciphertext" IS NOT NULL
		AND (
			("not_confirmed_reason" IN ('details_do_not_match', 'photo_does_not_match')
				AND "evidence_kind" IS NOT NULL
				AND (
					("evidence_kind" IN ('photo_id_in_person', 'photo_id_video_call') AND "document_kind" IS NOT NULL)
					OR ("evidence_kind" = 'uploaded_documents' AND "document_kind" IS NULL)
				))
			OR ("not_confirmed_reason" IN ('documents_unreadable', 'aadhaar_number_visible')
				AND "evidence_kind" IS NOT NULL AND "evidence_kind" = 'uploaded_documents' AND "document_kind" IS NULL)
			OR ("not_confirmed_reason" = 'no_document_shown'
				AND "evidence_kind" IS NOT NULL AND "evidence_kind" IN ('photo_id_in_person', 'photo_id_video_call')
				AND "document_kind" IS NULL)
			OR ("not_confirmed_reason" = 'member_not_reached'
				AND "evidence_kind" IS NULL AND "document_kind" IS NULL)
		)
	)
);
