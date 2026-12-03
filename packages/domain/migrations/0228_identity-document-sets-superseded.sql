-- Migration 0228 — Story 3.16a (author-commit `2026-12-02-546` DL1; the re-send ruled by `2026-11-29-531` Q1 (b) B): a member
-- whose photos staff could not read may send a NEW set, so a member may now hold MORE THAN ONE submitted set — at most ONE of
-- them CURRENT (the set under check). Closes the W5 shape `0223`'s header names (*"a second submitted set cannot arise today"*).
--
-- Hand-authored — ⛔ never regenerate. ⛔ NEW ENUM VALUE (a superseded set is a column, ⛔ a destruction reason: 55P04 in the
-- one-transaction migrator, and a download-visible value needs its own authority). FOUR things, nothing else:
--
--   (a) `superseded_at` — NULL while the set is current (or still open); stamped once, when a newer set is submitted in the SAME
--       transaction (supersede FIRST: the index below is not deferrable). A CHECK keeps it on submitted sets only. ⚠ The guard
--       is a BEFORE UPDATE trigger, so on an UPDATE it answers before the CHECK; the CHECK is reachable through an INSERT.
--   (b) The one-SUBMITTED index becomes one-CURRENT-submitted (I1). Its name is `…_one_current_per_member_uq` — the story's draft
--       name (`…_one_current_submitted_per_member_uq`, 65 characters) is past Postgres's 63 and would be stored truncated.
--   (c) `GRANT UPDATE (superseded_at)` — the same role and form as `0223`'s `submitted_at` grant.
--   (d) The guard REPLACED ([[project_append_only_guard_names_erasure_columns]] — a new column needs the function, ⛔ just a
--       grant): every rule of `0223` kept, every RAISE message kept BYTE FOR BYTE (the policy-regression spec pins them), plus
--       ONE rule with its own message — `superseded_at` goes NULL → a value once, only on a set submitted before AND after the
--       UPDATE, and never changes again.

ALTER TABLE "member_identity_document_sets" ADD COLUMN "superseded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "member_identity_document_sets" ADD CONSTRAINT "member_identity_document_sets_superseded_needs_submitted_check" CHECK (superseded_at IS NULL OR submitted_at IS NOT NULL);--> statement-breakpoint
DROP INDEX "member_identity_document_sets_one_submitted_per_member_uq";--> statement-breakpoint
CREATE UNIQUE INDEX "member_identity_document_sets_one_current_per_member_uq" ON "member_identity_document_sets" USING btree ("member_id") WHERE submitted_at IS NOT NULL AND superseded_at IS NULL;--> statement-breakpoint
GRANT UPDATE ("superseded_at") ON "member_identity_document_sets" TO twt_app;--> statement-breakpoint
CREATE OR REPLACE FUNCTION member_identity_document_sets_reject_mutation()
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
    IF NEW.superseded_at IS DISTINCT FROM OLD.superseded_at
       AND (OLD.superseded_at IS NOT NULL OR OLD.submitted_at IS NULL OR NEW.submitted_at IS NULL) THEN
      RAISE EXCEPTION
        'member_identity_document_sets supersede is one-way — only a submitted set is superseded, once (Story 3.16a)'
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
