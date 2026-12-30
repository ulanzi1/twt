-- Migration 0273 — what a FAMILY writes and sends with its review (Story 6.43, Task 1; DL2, DL3, DL14; author-commit `2026-12-30-734`,
-- Trustee-ratified `2026-12-28-699` items 3 to 5 and `2026-12-30-737` Q1 to Q5).
--
-- While a review is open a family may write a few words or send a paper, in the app, through the helpline, or by hand to a District Admin. Two tables:
--   · `claim_appeal_statements` — one row per text. ⛔ Edited, ⛔ replaced: more is added beside it.
--   · `claim_appeal_papers`     — one row per file, ⛔ `claim_documents`, which keeps one row per type, replaces on re-upload and requires OCR facts (F9).
--     ONE edit exists: a DARKENING (`-737` Q3) swaps the stored file for a copy with the first 8 digits of an Aadhaar number blacked out. The key, the type
--     and the size move together with a new `darkened_at`; the first file's key waits in `original_key_ciphertext` until that file is really gone.
--
-- ⛔ Who may READ is ⛔ here: `packages/domain/src/claim/appeal-family.ts` (a permission key cannot carry `-699` item 5).
--
-- ⚠ Private words, often about people who are ⛔ members. The text and both storage keys are Tier-1 ciphertext. Erasure runs for a withdrawn or terminated
-- member and ⛔ on a death with a claim, so as built these rows are kept with ⛔ end: roster Row 80 (d), counsel's question.
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED WHOLE; no snapshot file.

-- ══ claim_appeal_statements ═════════════════════════════════════════════════════════════════════════════════════════
CREATE TABLE "claim_appeal_statements" (
	"statement_id" uuid PRIMARY KEY NOT NULL,
	"appeal_id" uuid NOT NULL,
	"claim_case_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"deceased_member_id" uuid NOT NULL,
	"family_words_ciphertext" text NOT NULL,
	"channel" text NOT NULL,
	"recorded_by_actor_id" text NOT NULL,
	"recorded_by_display" text,
	"recorded_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
ALTER TABLE "claim_appeal_statements" ADD CONSTRAINT "claim_appeal_statements_appeal_id_fk" FOREIGN KEY ("appeal_id") REFERENCES "public"."claim_appeals"("appeal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_appeal_statements" ADD CONSTRAINT "claim_appeal_statements_channel_check" CHECK ("channel" IN ('member_app', 'helpline'));--> statement-breakpoint
-- A name exactly where a member of staff wrote it down: the app knows a phone, ⛔ a person (DL4).
ALTER TABLE "claim_appeal_statements" ADD CONSTRAINT "claim_appeal_statements_display_check" CHECK (
	("channel" = 'member_app' AND "recorded_by_display" IS NULL)
	OR ("channel" <> 'member_app' AND "recorded_by_display" IS NOT NULL AND length(btrim("recorded_by_display")) > 0)
);--> statement-breakpoint
GRANT SELECT, INSERT ON "claim_appeal_statements" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("family_words_ciphertext") ON "claim_appeal_statements" TO twt_app;--> statement-breakpoint
ALTER TABLE "claim_appeal_statements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_appeal_statements" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "claim_appeal_statements_tenant_isolation_select" ON "claim_appeal_statements" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_appeal_statements_tenant_isolation_insert" ON "claim_appeal_statements" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_appeal_statements_tenant_isolation_update" ON "claim_appeal_statements" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "claim_appeal_statements_appeal_idx" ON "claim_appeal_statements" USING btree ("appeal_id");--> statement-breakpoint
CREATE INDEX "claim_appeal_statements_deceased_member_idx" ON "claim_appeal_statements" USING btree ("pariwar_id", "deceased_member_id");--> statement-breakpoint
CREATE INDEX "claim_appeal_statements_claim_idx" ON "claim_appeal_statements" USING btree ("pariwar_id", "claim_case_id");--> statement-breakpoint
CREATE FUNCTION claim_appeal_statements_guard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    -- The erasure replaces the text's VALUE; everything else about the row stands.
    IF (to_jsonb(NEW) - 'family_words_ciphertext') IS DISTINCT FROM (to_jsonb(OLD) - 'family_words_ciphertext') THEN
      RAISE EXCEPTION 'claim_appeal_statements: what a family wrote is never edited (Story 6.43 DL2)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'claim_appeal_statements: what a family wrote is never deleted (Story 6.43 DL2)' USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER claim_appeal_statements_guard_update BEFORE UPDATE ON claim_appeal_statements FOR EACH ROW EXECUTE FUNCTION claim_appeal_statements_guard();
--> statement-breakpoint
CREATE TRIGGER claim_appeal_statements_guard_delete BEFORE DELETE ON claim_appeal_statements FOR EACH ROW EXECUTE FUNCTION claim_appeal_statements_guard();
--> statement-breakpoint
CREATE TRIGGER claim_appeal_statements_guard_truncate BEFORE TRUNCATE ON claim_appeal_statements EXECUTE FUNCTION claim_appeal_statements_guard();
--> statement-breakpoint

-- ══ claim_appeal_papers ═════════════════════════════════════════════════════════════════════════════════════════════
CREATE TABLE "claim_appeal_papers" (
	"paper_id" uuid PRIMARY KEY NOT NULL,
	"appeal_id" uuid NOT NULL,
	"claim_case_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"deceased_member_id" uuid NOT NULL,
	"object_key_ciphertext" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"channel" text NOT NULL,
	"uploaded_by_actor_id" text NOT NULL,
	"uploaded_by_display" text,
	"uploaded_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"darkened_at" timestamp with time zone,
	"darkened_by_actor_id" text,
	"darkened_by_display" text,
	"original_key_ciphertext" text,
	"original_deleted_at" timestamp with time zone
);--> statement-breakpoint
ALTER TABLE "claim_appeal_papers" ADD CONSTRAINT "claim_appeal_papers_appeal_id_fk" FOREIGN KEY ("appeal_id") REFERENCES "public"."claim_appeals"("appeal_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_appeal_papers" ADD CONSTRAINT "claim_appeal_papers_content_type_check" CHECK ("content_type" IN ('image/jpeg', 'image/png', 'application/pdf'));--> statement-breakpoint
ALTER TABLE "claim_appeal_papers" ADD CONSTRAINT "claim_appeal_papers_size_check" CHECK ("size_bytes" > 0);--> statement-breakpoint
ALTER TABLE "claim_appeal_papers" ADD CONSTRAINT "claim_appeal_papers_channel_check" CHECK ("channel" IN ('member_app', 'staff'));--> statement-breakpoint
ALTER TABLE "claim_appeal_papers" ADD CONSTRAINT "claim_appeal_papers_display_check" CHECK (
	("channel" = 'member_app' AND "uploaded_by_display" IS NULL)
	OR ("channel" <> 'member_app' AND "uploaded_by_display" IS NOT NULL AND length(btrim("uploaded_by_display")) > 0)
);--> statement-breakpoint
-- Who and when: all or none. A darkened paper's FIRST file either still waits to be deleted (its key is kept) or is gone (its key is not) — never both,
-- never neither, so a full number left behind can always be found.
ALTER TABLE "claim_appeal_papers" ADD CONSTRAINT "claim_appeal_papers_darkening_check" CHECK (
	("darkened_at" IS NULL AND "darkened_by_actor_id" IS NULL AND "darkened_by_display" IS NULL AND "original_key_ciphertext" IS NULL AND "original_deleted_at" IS NULL)
	OR ("darkened_at" IS NOT NULL AND "darkened_by_actor_id" IS NOT NULL AND "darkened_by_display" IS NOT NULL AND length(btrim("darkened_by_display")) > 0
		AND ("original_key_ciphertext" IS NULL) <> ("original_deleted_at" IS NULL))
);--> statement-breakpoint
GRANT SELECT, INSERT ON "claim_appeal_papers" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("object_key_ciphertext", "content_type", "size_bytes", "darkened_at", "darkened_by_actor_id", "darkened_by_display", "original_key_ciphertext", "original_deleted_at") ON "claim_appeal_papers" TO twt_app;--> statement-breakpoint
ALTER TABLE "claim_appeal_papers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_appeal_papers" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "claim_appeal_papers_tenant_isolation_select" ON "claim_appeal_papers" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_appeal_papers_tenant_isolation_insert" ON "claim_appeal_papers" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_appeal_papers_tenant_isolation_update" ON "claim_appeal_papers" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "claim_appeal_papers_appeal_idx" ON "claim_appeal_papers" USING btree ("appeal_id");--> statement-breakpoint
CREATE INDEX "claim_appeal_papers_deceased_member_idx" ON "claim_appeal_papers" USING btree ("pariwar_id", "deceased_member_id");--> statement-breakpoint
CREATE INDEX "claim_appeal_papers_claim_idx" ON "claim_appeal_papers" USING btree ("pariwar_id", "claim_case_id");--> statement-breakpoint
-- The guard. THREE updates pass, each by what it moves:
--   (a) a darkening — a new `darkened_at`, ⛔ an original still waiting, THE REPLACED FILE'S OWN key put aside (⛔ another: it would be lost);
--   (b) the original is gone — its key is cleared and the moment kept, and nothing else moves;
--   (c) the erasure — the VALUE of a storage key is replaced, ⛔ one is cleared or invented, and nothing else moves.
CREATE FUNCTION claim_appeal_papers_guard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
DECLARE
  -- What a paper IS: ⛔ moved by anything.
  movable CONSTANT text[] := ARRAY['object_key_ciphertext', 'content_type', 'size_bytes', 'darkened_at', 'darkened_by_actor_id', 'darkened_by_display',
                                   'original_key_ciphertext', 'original_deleted_at'];
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF (to_jsonb(NEW) - movable) IS DISTINCT FROM (to_jsonb(OLD) - movable) THEN
      RAISE EXCEPTION 'claim_appeal_papers: a paper is never edited (Story 6.43 DL2)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.darkened_at IS DISTINCT FROM OLD.darkened_at THEN
      IF NEW.darkened_at IS NULL OR (OLD.darkened_at IS NOT NULL AND NEW.darkened_at <= OLD.darkened_at)
         OR OLD.original_key_ciphertext IS NOT NULL
         OR NEW.original_key_ciphertext IS DISTINCT FROM OLD.object_key_ciphertext
         OR NEW.object_key_ciphertext IS NOT DISTINCT FROM OLD.object_key_ciphertext THEN
        RAISE EXCEPTION 'claim_appeal_papers: a darkening swaps the file and puts the last one aside, once that is gone (Story 6.43 DL14)' USING ERRCODE = 'integrity_constraint_violation';
      END IF;
      RETURN NEW;
    END IF;
    IF NEW.content_type IS DISTINCT FROM OLD.content_type
       OR NEW.size_bytes IS DISTINCT FROM OLD.size_bytes
       OR NEW.darkened_by_actor_id IS DISTINCT FROM OLD.darkened_by_actor_id
       OR NEW.darkened_by_display IS DISTINCT FROM OLD.darkened_by_display THEN
      RAISE EXCEPTION 'claim_appeal_papers: a paper is changed only by a darkening (Story 6.43 DL14)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF OLD.original_key_ciphertext IS NOT NULL AND NEW.original_key_ciphertext IS NULL
       AND NEW.original_deleted_at IS NOT NULL AND NEW.object_key_ciphertext IS NOT DISTINCT FROM OLD.object_key_ciphertext THEN
      RETURN NEW;
    END IF;
    IF NEW.original_deleted_at IS DISTINCT FROM OLD.original_deleted_at
       OR (NEW.original_key_ciphertext IS NULL) IS DISTINCT FROM (OLD.original_key_ciphertext IS NULL) THEN
      RAISE EXCEPTION 'claim_appeal_papers: the first file is recorded as gone once, and its key goes with it (Story 6.43 DL14)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'claim_appeal_papers: a paper is never deleted (Story 6.43 DL2)' USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER claim_appeal_papers_guard_update BEFORE UPDATE ON claim_appeal_papers FOR EACH ROW EXECUTE FUNCTION claim_appeal_papers_guard();
--> statement-breakpoint
CREATE TRIGGER claim_appeal_papers_guard_delete BEFORE DELETE ON claim_appeal_papers FOR EACH ROW EXECUTE FUNCTION claim_appeal_papers_guard();
--> statement-breakpoint
CREATE TRIGGER claim_appeal_papers_guard_truncate BEFORE TRUNCATE ON claim_appeal_papers EXECUTE FUNCTION claim_appeal_papers_guard();
