-- Migration 0254 — `claim_nominee_investigation_steps`, the investigation of a NOMINEE (Story 6.22c, Tasks 1–2; DL2, DL3, DL13;
-- author-commit `2026-12-25-648` items 3, 4, 10; Trustee-ratified `2026-12-25-649` Q1–Q3, `2026-12-26-651` Q1 (a)).
--
-- ⛔ Story 6.22's `claim_fraud_investigation_steps` is ⛔ reused (G10): that one asks whether the MEMBER is alive, and its guilty finding freezes
-- the member. One append-only row per STEP:
--   · `raised`                    — the helpline or a District Admin doubts one standing nominee. `investigation_id` IS this step's id;
--   · `found_took_part`           — a DIFFERENT District Admin (or the Super Admin): the nominee took part. Carries the `claim_nominee_findings`
--                                   row it wrote and `told_reason_ciphertext`, the one or two sentences the helpline reads out (`-651`);
--   · `found_not_took_part`       — the same, the other way. ⛔ finding row;
--   · `version_same_person` / `version_different_person` — a District Admin's answer about ANOTHER declaration entry (its own version and root);
--   · `nominee_told`              — the helpline told the person found. The 15 days start;
--   · `nominee_not_reached`       — the THIRD failed call, each on a different day (`failed_call_dates`). The 15 days start;
--   · `review_asked`              — the person asked, once, for a trustee to look again;
--   · `review_upheld` / `review_set_aside` — a Trustee Panel member decided the review.
-- The person a step is about is `nominee_root_version_id` (the raised person's root; for an answer, and for everything that follows a "same
-- person" answer, the other entry's root). So "told", "not reached", the review and the answers are unique per (investigation, ROOT): a
-- person found through "same person" has the same right to a review (`-649` Q1 (b) A).
--
-- The ORDER and the actor exclusions are the domain writers' (`claim/nominee-investigation-persist.ts`); the table enforces the shape.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED WHOLE in 0197's statement order — table, FKs, CHECKs, grants,
-- ENABLE / FORCE RLS, policies (mirroring `src/policies/claim-nominee-investigation-rls.ts`), indexes, triggers. No snapshot file.
--
-- ── Hand-supplements ─────────────────────────────────────────────────────────────────────────────────────────────────
--   1. GRANT SELECT, INSERT + a COLUMN-LEVEL GRANT UPDATE of the two Tier-1 columns to twt_app AT BIRTH — the DPDPA-RTBF scrub writes
--      the house sentinel; ⛔ other column is updatable.
--   2. The append-only guard AT BIRTH, naming EVERY frozen column ([[project_append_only_guard_names_erasure_columns]]).

CREATE TABLE "claim_nominee_investigation_steps" (
	"step_id" uuid PRIMARY KEY NOT NULL,
	"investigation_id" uuid NOT NULL,
	"claim_case_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"deceased_member_id" uuid NOT NULL,
	"nominee_version_id" uuid NOT NULL,
	"nominee_root_version_id" uuid NOT NULL,
	"step" text NOT NULL,
	"finding_id" uuid,
	"finding_kind" text GENERATED ALWAYS AS (CASE "step" WHEN 'found_took_part' THEN 'nominee_disqualified' END) STORED,
	"failed_call_dates" date[],
	"note_ciphertext" text,
	"told_reason_ciphertext" text,
	"actor_id" text NOT NULL,
	"actor_display" text NOT NULL,
	"acted_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_claim_case_id_fk" FOREIGN KEY ("claim_case_id") REFERENCES "public"."claims"("claim_case_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- Every step belongs to a raise: the investigation's id IS its `raised` step's id. NO ACTION, checked at the end of the statement, so the
-- `claims` cascade may remove them together.
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_investigation_id_fk" FOREIGN KEY ("investigation_id") REFERENCES "public"."claim_nominee_investigation_steps"("step_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_nominee_version_id_fk" FOREIGN KEY ("nominee_version_id") REFERENCES "public"."member_nominee_versions"("version_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_nominee_root_version_id_fk" FOREIGN KEY ("nominee_root_version_id") REFERENCES "public"."member_nominee_versions"("version_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- A `found_took_part` step points at ITS OWN claim's finding, of the matching kind (0198's composite; MATCH SIMPLE leaves the others free).
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_finding_claim_kind_fk" FOREIGN KEY ("finding_id", "claim_case_id", "finding_kind") REFERENCES "public"."claim_nominee_findings"("finding_id", "claim_case_id", "kind") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_step_check" CHECK ("step" IN ('raised', 'found_took_part', 'found_not_took_part', 'version_same_person', 'version_different_person', 'nominee_told', 'nominee_not_reached', 'review_asked', 'review_upheld', 'review_set_aside'));--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_display_check" CHECK (length(btrim("actor_display")) > 0);--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_raise_is_the_investigation_check" CHECK (("step" = 'raised') = ("investigation_id" = "step_id"));--> statement-breakpoint
-- The coherence CHECK — NULL-safe on every arm. A note is required wherever a person JUDGES; it is optional where the helpline records a call.
ALTER TABLE "claim_nominee_investigation_steps" ADD CONSTRAINT "claim_nominee_investigation_steps_coherence_check" CHECK (
	("step" = 'found_took_part' AND "finding_id" IS NOT NULL AND "note_ciphertext" IS NOT NULL AND "told_reason_ciphertext" IS NOT NULL AND "failed_call_dates" IS NULL)
	OR ("step" IN ('raised', 'found_not_took_part', 'version_same_person', 'version_different_person', 'review_upheld', 'review_set_aside')
		AND "finding_id" IS NULL AND "note_ciphertext" IS NOT NULL AND "told_reason_ciphertext" IS NULL AND "failed_call_dates" IS NULL)
	OR ("step" IN ('nominee_told', 'review_asked') AND "finding_id" IS NULL AND "told_reason_ciphertext" IS NULL AND "failed_call_dates" IS NULL)
	OR ("step" = 'nominee_not_reached' AND "finding_id" IS NULL AND "told_reason_ciphertext" IS NULL AND "failed_call_dates" IS NOT NULL
		AND cardinality("failed_call_dates") = 3 AND array_position("failed_call_dates", NULL) IS NULL
		AND "failed_call_dates"[1] < "failed_call_dates"[2] AND "failed_call_dates"[2] < "failed_call_dates"[3])
);--> statement-breakpoint
GRANT SELECT, INSERT ON "claim_nominee_investigation_steps" TO twt_app;--> statement-breakpoint
-- The RTBF scrub's columns — ⛔ other column.
GRANT UPDATE ("note_ciphertext", "told_reason_ciphertext") ON "claim_nominee_investigation_steps" TO twt_app;--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_nominee_investigation_steps" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "claim_nominee_investigation_steps_tenant_isolation_select" ON "claim_nominee_investigation_steps" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_nominee_investigation_steps_tenant_isolation_insert" ON "claim_nominee_investigation_steps" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_nominee_investigation_steps_tenant_isolation_update" ON "claim_nominee_investigation_steps" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "claim_nominee_investigation_steps_claim_case_id_idx" ON "claim_nominee_investigation_steps" USING btree ("claim_case_id");--> statement-breakpoint
CREATE INDEX "claim_nominee_investigation_steps_deceased_member_idx" ON "claim_nominee_investigation_steps" USING btree ("pariwar_id", "deceased_member_id");--> statement-breakpoint
CREATE INDEX "claim_nominee_investigation_steps_finding_id_idx" ON "claim_nominee_investigation_steps" USING btree ("finding_id") WHERE finding_id IS NOT NULL;--> statement-breakpoint
-- One finding of either kind per investigation (the `raised` step is unique by the primary key and the raise CHECK).
CREATE UNIQUE INDEX "claim_nominee_investigation_steps_one_finding_uq" ON "claim_nominee_investigation_steps" USING btree ("investigation_id") WHERE step IN ('found_took_part', 'found_not_took_part');--> statement-breakpoint
-- Each other step at most once per (investigation, person)…
CREATE UNIQUE INDEX "claim_nominee_investigation_steps_one_step_per_person_uq" ON "claim_nominee_investigation_steps" USING btree ("investigation_id", "nominee_root_version_id", "step");--> statement-breakpoint
-- …and ONE answer, and ONE review decision, of either kind.
CREATE UNIQUE INDEX "claim_nominee_investigation_steps_one_answer_per_person_uq" ON "claim_nominee_investigation_steps" USING btree ("investigation_id", "nominee_root_version_id") WHERE step IN ('version_same_person', 'version_different_person');--> statement-breakpoint
CREATE UNIQUE INDEX "claim_nominee_investigation_steps_one_review_per_person_uq" ON "claim_nominee_investigation_steps" USING btree ("investigation_id", "nominee_root_version_id") WHERE step IN ('review_upheld', 'review_set_aside');--> statement-breakpoint

-- Append-only, structurally and COLUMN-AWARE (the 0197 idiom).
CREATE FUNCTION claim_nominee_investigation_steps_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.step_id IS DISTINCT FROM OLD.step_id
       OR NEW.investigation_id IS DISTINCT FROM OLD.investigation_id
       OR NEW.claim_case_id IS DISTINCT FROM OLD.claim_case_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.deceased_member_id IS DISTINCT FROM OLD.deceased_member_id
       OR NEW.nominee_version_id IS DISTINCT FROM OLD.nominee_version_id
       OR NEW.nominee_root_version_id IS DISTINCT FROM OLD.nominee_root_version_id
       OR NEW.step IS DISTINCT FROM OLD.step
       OR NEW.finding_id IS DISTINCT FROM OLD.finding_id
       OR NEW.failed_call_dates IS DISTINCT FROM OLD.failed_call_dates
       OR (NEW.note_ciphertext IS NULL) IS DISTINCT FROM (OLD.note_ciphertext IS NULL)
       OR (NEW.told_reason_ciphertext IS NULL) IS DISTINCT FROM (OLD.told_reason_ciphertext IS NULL)
       OR NEW.actor_id IS DISTINCT FROM OLD.actor_id
       OR NEW.actor_display IS DISTINCT FROM OLD.actor_display
       OR NEW.acted_at IS DISTINCT FROM OLD.acted_at THEN
      RAISE EXCEPTION
        'claim_nominee_investigation_steps is append-only — only the RTBF scrub may update a step''s note or reason (Story 6.22c DL2)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'claim_nominee_investigation_steps is append-only — an investigation step is never deleted (Story 6.22c DL2)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER claim_nominee_investigation_steps_no_update
  BEFORE UPDATE ON claim_nominee_investigation_steps
  FOR EACH ROW EXECUTE FUNCTION claim_nominee_investigation_steps_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER claim_nominee_investigation_steps_no_delete
  BEFORE DELETE ON claim_nominee_investigation_steps
  FOR EACH ROW EXECUTE FUNCTION claim_nominee_investigation_steps_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER claim_nominee_investigation_steps_no_truncate
  BEFORE TRUNCATE ON claim_nominee_investigation_steps
  EXECUTE FUNCTION claim_nominee_investigation_steps_reject_mutation();
