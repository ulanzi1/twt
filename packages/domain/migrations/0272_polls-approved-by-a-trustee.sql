-- Migration 0272 — Story 7.22 (Trustee-ratified `2026-12-27-674`: one trustee approves every poll, two trustees decide after it; `-675`: every
-- member who has joined may vote; build decisions DL1–DL10, `2026-12-30-730`).
--
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
-- `0109` is LANDED and FROZEN: every change to the two poll tables is made HERE.
--
--   (a) `surveys` — who wrote a poll, that it waits for a trustee, who sent it back, approved it or stopped it. ⛔ No new `survey_status`: a poll
--       that waits is a `draft` with `submitted_at` set. `published` is an approved poll; `closed` with `published_at` was stopped; `closed`
--       without it was a discarded draft.
--   (b) its guard trigger — one act at a time, by the person who may do it, moving only the columns of that act.
--   (c) `survey_responses.option_ids` — what was ticked, sorted, so that the result is one GROUP BY. NULL on rows from before this story.
--       `attempt_hash` — a fingerprint of the submission key the vote was cast with (M18). NULL on those rows too.
--   (d) `survey_decisions` — what two trustees decided after a poll: one enters it, a DIFFERENT one approves it, any trustee withdraws it.
--   (e) its guard trigger — a decision only after the poll has ended, and only by a trustee of that Pariwar.
--   (f) reads for the service role: the lines on every console page, and the member's data download.
--
-- ⛔ NOT here, because the database cannot say it without reading every vote: that a "choose one" poll is decided with one choice, that the
-- choices belong to the poll, and whether a reason is owed. The domain does (`surveys/decisions.ts`), under the lock on the poll.
--
-- ⭐ DELIBERATE (checklist family 9): both guards bind `current_user = 'twt_app'` only (every request runs as it — `scope-tx.ts`), EXEMPTING the
-- owner: the live-DB fixtures and a migration's repairs, as `0240` and `0269` do. RE-EXAMINE when a connection is granted writes here under a
-- login that does NOT `SET ROLE twt_app`. The CHECKs, the foreign key and the unique indexes bind every role.
-- `pariwar_disaster_holds_role(actor, pariwar, role)` is 0240's, reused unchanged.

-- ── (a) who did what to a poll ───────────────────────────────────────────────────────────────────────────────────────
-- One more each time it is sent: the approval names the number it saw. ⛔ `updated_at` cannot do that (microseconds here, milliseconds in JS).
ALTER TABLE "surveys" ADD COLUMN "submission" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Set while it waits for a trustee, and only then.
ALTER TABLE "surveys" ADD COLUMN "submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "surveys" ADD COLUMN "submitted_by_actor_id" uuid;--> statement-breakpoint
-- The last time a trustee sent it back; cleared when it is sent again.
ALTER TABLE "surveys" ADD COLUMN "returned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "surveys" ADD COLUMN "returned_by_actor_id" uuid;--> statement-breakpoint
ALTER TABLE "surveys" ADD COLUMN "returned_by_display" text;--> statement-breakpoint
ALTER TABLE "surveys" ADD COLUMN "returned_note" text;--> statement-breakpoint
-- The trustee's name; their id is `tone_signoff_reviewed_by`. ⚠ NULL on a poll published before this story: no trustee stands behind it, so
-- members do not see it.
ALTER TABLE "surveys" ADD COLUMN "approved_by_display" text;--> statement-breakpoint
-- Everyone who created the poll or changed its content. It only grows.
ALTER TABLE "surveys" ADD COLUMN "writer_actor_ids" uuid[];--> statement-breakpoint
-- Who stopped it, and why (staff only). NULL for a discarded draft.
ALTER TABLE "surveys" ADD COLUMN "closed_by_actor_id" uuid;--> statement-breakpoint
ALTER TABLE "surveys" ADD COLUMN "closed_by_display" text;--> statement-breakpoint
ALTER TABLE "surveys" ADD COLUMN "closed_note" text;--> statement-breakpoint
UPDATE "surveys" SET "writer_actor_ids" = ARRAY["created_by_actor_id"];--> statement-breakpoint
ALTER TABLE "surveys" ALTER COLUMN "writer_actor_ids" SET NOT NULL;--> statement-breakpoint
-- The foreign key of (d) cannot be created without it.
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_survey_pariwar_uq" UNIQUE ("survey_id", "pariwar_id");--> statement-breakpoint
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_submission_ck" CHECK ("submission" >= 0);--> statement-breakpoint
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_submitted_ck" CHECK (
	("submitted_at" IS NULL AND "submitted_by_actor_id" IS NULL)
	OR ("submitted_at" IS NOT NULL AND "submitted_by_actor_id" IS NOT NULL AND "status" = 'draft' AND "submission" >= 1 AND "returned_at" IS NULL)
);--> statement-breakpoint
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_returned_ck" CHECK (
	("returned_at" IS NULL AND "returned_by_actor_id" IS NULL AND "returned_by_display" IS NULL AND "returned_note" IS NULL)
	OR ("returned_at" IS NOT NULL AND "returned_by_actor_id" IS NOT NULL AND "returned_by_display" IS NOT NULL AND btrim("returned_by_display") <> ''
		AND "returned_note" IS NOT NULL AND "returned_note" = btrim("returned_note") AND char_length("returned_note") BETWEEN 1 AND 500)
);--> statement-breakpoint
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_approved_display_ck" CHECK (
	"approved_by_display" IS NULL
	OR (btrim("approved_by_display") <> '' AND "published_at" IS NOT NULL AND "tone_signoff_reviewed_by" IS NOT NULL AND "tone_signoff_reviewed_by" <> ALL ("writer_actor_ids"))
);--> statement-breakpoint
-- The person who created it is always a writer, so the list is never empty.
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_writers_ck" CHECK ("created_by_actor_id" = ANY ("writer_actor_ids") AND array_position("writer_actor_ids", NULL) IS NULL);--> statement-breakpoint
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_closed_by_ck" CHECK (
	("closed_by_actor_id" IS NULL AND "closed_by_display" IS NULL AND "closed_note" IS NULL)
	OR ("closed_by_actor_id" IS NOT NULL AND "closed_by_display" IS NOT NULL AND btrim("closed_by_display") <> '' AND "closed_note" IS NOT NULL
		AND "closed_note" = btrim("closed_note") AND char_length("closed_note") BETWEEN 1 AND 500
		AND "status" = 'closed' AND "closed_at" IS NOT NULL AND "published_at" IS NOT NULL)
);--> statement-breakpoint

-- ── (d) what the trustees decided ────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "survey_decisions" (
	"decision_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"survey_id" uuid NOT NULL,
	-- One or more of the poll's choices, OR something else in one sentence, in both languages.
	"option_ids" uuid[],
	"other_text" text,
	"other_text_hi" text,
	-- Owed exactly when the choice with the most votes is not among them. Every member can read it.
	"reason" text,
	"reason_hi" text,
	"entered_by_actor_id" uuid NOT NULL,
	"entered_by_display" text NOT NULL,
	"entered_at" timestamp with time zone NOT NULL,
	"approved_by_actor_id" uuid,
	"approved_by_display" text,
	"approved_at" timestamp with time zone,
	"withdrawn_by_actor_id" uuid,
	"withdrawn_by_display" text,
	"withdrawn_at" timestamp with time zone,
	CONSTRAINT "survey_decisions_survey_fk" FOREIGN KEY ("survey_id", "pariwar_id") REFERENCES "surveys" ("survey_id", "pariwar_id"),
	-- ⚠ Every part is asked `IS NOT NULL`: a CHECK that comes out as NULL passes.
	CONSTRAINT "survey_decisions_what_ck" CHECK (
		("option_ids" IS NOT NULL AND cardinality("option_ids") >= 1 AND array_position("option_ids", NULL) IS NULL AND "other_text" IS NULL AND "other_text_hi" IS NULL)
		OR ("option_ids" IS NULL
			AND "other_text" IS NOT NULL AND "other_text" = btrim("other_text") AND char_length("other_text") BETWEEN 1 AND 300
			AND "other_text_hi" IS NOT NULL AND "other_text_hi" = btrim("other_text_hi") AND char_length("other_text_hi") BETWEEN 1 AND 300)
	),
	CONSTRAINT "survey_decisions_reason_ck" CHECK (
		("reason" IS NULL AND "reason_hi" IS NULL)
		OR ("reason" IS NOT NULL AND "reason" = btrim("reason") AND char_length("reason") BETWEEN 1 AND 300
			AND "reason_hi" IS NOT NULL AND "reason_hi" = btrim("reason_hi") AND char_length("reason_hi") BETWEEN 1 AND 300)
	),
	CONSTRAINT "survey_decisions_entered_display_ck" CHECK (btrim("entered_by_display") <> ''),
	CONSTRAINT "survey_decisions_approved_group_ck" CHECK (
		("approved_by_actor_id" IS NULL AND "approved_by_display" IS NULL AND "approved_at" IS NULL)
		OR ("approved_by_actor_id" IS NOT NULL AND "approved_by_display" IS NOT NULL AND btrim("approved_by_display") <> '' AND "approved_at" IS NOT NULL AND "approved_at" >= "entered_at")
	),
	CONSTRAINT "survey_decisions_approver_differs_ck" CHECK ("approved_by_actor_id" IS NULL OR "approved_by_actor_id" <> "entered_by_actor_id"),
	CONSTRAINT "survey_decisions_withdrawn_group_ck" CHECK (
		("withdrawn_by_actor_id" IS NULL AND "withdrawn_by_display" IS NULL AND "withdrawn_at" IS NULL)
		OR ("withdrawn_by_actor_id" IS NOT NULL AND "withdrawn_by_display" IS NOT NULL AND btrim("withdrawn_by_display") <> '' AND "withdrawn_at" IS NOT NULL AND "withdrawn_at" >= "entered_at")
	),
	CONSTRAINT "survey_decisions_approved_or_withdrawn_ck" CHECK ("approved_at" IS NULL OR "withdrawn_at" IS NULL)
);
--> statement-breakpoint
-- One decision per poll, waiting or approved. A withdrawn one frees the place.
CREATE UNIQUE INDEX "survey_decisions_one_standing_uq" ON "survey_decisions" ("survey_id") WHERE "withdrawn_at" IS NULL;--> statement-breakpoint
CREATE INDEX "survey_decisions_pariwar_survey_idx" ON "survey_decisions" ("pariwar_id", "survey_id");--> statement-breakpoint
GRANT SELECT, INSERT ON "survey_decisions" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("approved_by_actor_id", "approved_by_display", "approved_at", "withdrawn_by_actor_id", "withdrawn_by_display", "withdrawn_at") ON "survey_decisions" TO twt_app;--> statement-breakpoint
ALTER TABLE "survey_decisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "survey_decisions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "survey_decisions_tenant_isolation_select" ON "survey_decisions" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "survey_decisions_tenant_isolation_write" ON "survey_decisions" AS PERMISSIVE FOR ALL TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

-- ── (b) one act at a time, by the person who may do it ───────────────────────────────────────────────────────────────
-- Each act names the columns it may move; everything else must be as it was. The instants of the acts are the DATABASE's: between the start of
-- this transaction and now.
CREATE FUNCTION surveys_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  moves text[];
  since timestamptz := date_trunc('milliseconds', now());
BEGIN
  IF current_user <> 'twt_app' THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NEW.status <> 'draft' OR NEW.submission <> 0 OR NEW.submitted_at IS NOT NULL OR NEW.returned_at IS NOT NULL OR NEW.approved_by_display IS NOT NULL
       OR NEW.published_at IS NOT NULL OR NEW.closed_at IS NOT NULL OR NEW.closed_by_actor_id IS NOT NULL
       OR NEW.tone_signoff_content_hash IS NOT NULL OR NEW.tone_signoff_reviewed_at IS NOT NULL OR NEW.tone_signoff_reviewed_by IS NOT NULL
       OR NEW.writer_actor_ids <> ARRAY[NEW.created_by_actor_id] THEN
      RAISE EXCEPTION 'surveys_guard: a poll is born a plain draft (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.status = 'closed' THEN
    RAISE EXCEPTION 'surveys_guard: a stopped or discarded poll never changes again (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
  END IF;

  IF OLD.status = 'published' THEN
    -- STOP. Nothing else can happen to an approved poll.
    IF NEW.status <> 'closed' THEN
      RAISE EXCEPTION 'surveys_guard: an approved poll cannot be changed, only stopped (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.closed_by_actor_id IS NULL OR NOT pariwar_disaster_holds_role(NEW.closed_by_actor_id::text, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'surveys_guard: only a trustee_panel account at this Pariwar approves, sends back or stops a poll (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF EXISTS (SELECT 1 FROM survey_decisions d WHERE d.survey_id = NEW.survey_id AND d.pariwar_id = NEW.pariwar_id AND d.withdrawn_at IS NULL) THEN
      RAISE EXCEPTION 'surveys_guard: a poll with a decision cannot be stopped (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.closed_at IS NULL OR NEW.closed_at < since OR NEW.closed_at > clock_timestamp() THEN
      RAISE EXCEPTION 'surveys_guard: the instant of an act is the database clock (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    moves := ARRAY['status', 'closed_at', 'closed_by_actor_id', 'closed_by_display', 'closed_note', 'updated_at'];

  ELSIF NEW.status = 'published' THEN
    -- APPROVE.
    IF OLD.submitted_at IS NULL THEN
      RAISE EXCEPTION 'surveys_guard: only a poll that waits for a trustee can be approved (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.tone_signoff_reviewed_by IS NULL OR NOT pariwar_disaster_holds_role(NEW.tone_signoff_reviewed_by::text, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'surveys_guard: only a trustee_panel account at this Pariwar approves, sends back or stops a poll (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.tone_signoff_reviewed_by = ANY (OLD.writer_actor_ids) THEN
      RAISE EXCEPTION 'surveys_guard: a trustee who wrote this poll cannot approve it or send it back (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.approved_by_display IS NULL OR NEW.tone_signoff_content_hash IS NULL OR NEW.published_at IS NULL OR NEW.tone_signoff_reviewed_at IS DISTINCT FROM NEW.published_at
       OR NEW.published_at < since OR NEW.published_at > clock_timestamp() THEN
      RAISE EXCEPTION 'surveys_guard: the instant of an act is the database clock (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.valid_until <= NEW.published_at THEN
      RAISE EXCEPTION 'surveys_guard: the end date of this poll has passed (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    -- It opens at the approval, or at its start date if that is later: the start moves only when it has passed, and only to the approval.
    IF NEW.valid_from <> GREATEST(OLD.valid_from, NEW.published_at) THEN
      RAISE EXCEPTION 'surveys_guard: a poll opens at its approval, or at its start date if that is later (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    moves := ARRAY['status', 'published_at', 'tone_signoff_content_hash', 'tone_signoff_reviewed_at', 'tone_signoff_reviewed_by', 'approved_by_display',
                   'valid_from', 'submitted_at', 'submitted_by_actor_id', 'updated_at'];

  ELSIF OLD.submitted_at IS NOT NULL THEN
    -- It waits: TAKE BACK, or SEND BACK with a note. ⛔ Not discard: it is taken back first.
    IF NEW.status <> 'draft' OR NEW.submitted_at IS NOT NULL THEN
      RAISE EXCEPTION 'surveys_guard: a poll that waits for a trustee cannot be changed (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.returned_at IS NOT NULL THEN
      IF NOT pariwar_disaster_holds_role(NEW.returned_by_actor_id::text, NEW.pariwar_id, 'trustee_panel') THEN
        RAISE EXCEPTION 'surveys_guard: only a trustee_panel account at this Pariwar approves, sends back or stops a poll (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
      END IF;
      IF NEW.returned_by_actor_id = ANY (OLD.writer_actor_ids) THEN
        RAISE EXCEPTION 'surveys_guard: a trustee who wrote this poll cannot approve it or send it back (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
      END IF;
      IF NEW.returned_at < since OR NEW.returned_at > clock_timestamp() THEN
        RAISE EXCEPTION 'surveys_guard: the instant of an act is the database clock (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
      END IF;
    END IF;
    moves := ARRAY['submitted_at', 'submitted_by_actor_id', 'returned_at', 'returned_by_actor_id', 'returned_by_display', 'returned_note', 'updated_at'];

  ELSIF NEW.status = 'closed' THEN
    -- DISCARD a draft: nobody is named, and nothing was approved.
    IF NEW.closed_at IS NULL OR NEW.closed_at < since OR NEW.closed_at > clock_timestamp() THEN
      RAISE EXCEPTION 'surveys_guard: the instant of an act is the database clock (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    moves := ARRAY['status', 'closed_at', 'updated_at'];

  ELSIF NEW.submitted_at IS NOT NULL THEN
    -- SEND FOR APPROVAL. ⛔ The words do not move with it: a change of them is an edit, and an edit names its writer.
    IF NEW.submission <> OLD.submission + 1 THEN
      RAISE EXCEPTION 'surveys_guard: each sending of a poll has the next number (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.submitted_at < since OR NEW.submitted_at > clock_timestamp() THEN
      RAISE EXCEPTION 'surveys_guard: the instant of an act is the database clock (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    moves := ARRAY['submission', 'submitted_at', 'submitted_by_actor_id', 'returned_at', 'returned_by_actor_id', 'returned_by_display', 'returned_note', 'updated_at'];

  ELSE
    -- EDIT a draft.
    IF NOT NEW.writer_actor_ids @> OLD.writer_actor_ids THEN
      RAISE EXCEPTION 'surveys_guard: the list of writers of a poll only grows (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    moves := ARRAY['title', 'body', 'title_hi', 'body_hi', 'questions', 'audience_scope', 'audience_scope_value', 'valid_from', 'valid_until', 'response_threshold',
                   'writer_actor_ids', 'updated_at'];
  END IF;

  IF (to_jsonb(NEW) - moves) IS DISTINCT FROM (to_jsonb(OLD) - moves) THEN
    RAISE EXCEPTION 'surveys_guard: this act cannot change that part of a poll (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "surveys_guard" BEFORE INSERT OR UPDATE ON "surveys" FOR EACH ROW EXECUTE FUNCTION surveys_guard();--> statement-breakpoint

-- ── (c) what was ticked ──────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE "survey_responses" ADD COLUMN "option_ids" uuid[];--> statement-breakpoint
ALTER TABLE "survey_responses" ADD COLUMN "attempt_hash" text;--> statement-breakpoint
-- Covers the count without reading an answer. It has the two columns of 0109's index, so that one goes.
CREATE INDEX "survey_responses_count_idx" ON "survey_responses" ("pariwar_id", "survey_id") INCLUDE ("option_ids");--> statement-breakpoint
DROP INDEX "survey_responses_pariwar_survey_idx";--> statement-breakpoint

-- ── (e) a decision after the poll, by two trustees ───────────────────────────────────────────────────────────────────
CREATE FUNCTION survey_decisions_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  poll surveys%ROWTYPE;
  since timestamptz := date_trunc('milliseconds', now());
BEGIN
  IF current_user <> 'twt_app' THEN
    RETURN NEW;
  END IF;
  SELECT * INTO poll FROM surveys s WHERE s.survey_id = NEW.survey_id AND s.pariwar_id = NEW.pariwar_id;

  IF TG_OP = 'INSERT' THEN
    IF NEW.approved_at IS NOT NULL OR NEW.withdrawn_at IS NOT NULL THEN
      RAISE EXCEPTION 'survey_decisions_guard: a decision is born waiting - approved and withdrawn are set later (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.entered_at < since OR NEW.entered_at > clock_timestamp() THEN
      RAISE EXCEPTION 'survey_decisions_guard: the instant of an act is the database clock (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NOT pariwar_disaster_holds_role(NEW.entered_by_actor_id::text, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'survey_decisions_guard: only a trustee_panel account at this Pariwar enters, approves or withdraws a decision (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF poll.status IS DISTINCT FROM 'published' THEN
      RAISE EXCEPTION 'survey_decisions_guard: only an approved poll has a decision (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF poll.valid_until > NEW.entered_at THEN
      RAISE EXCEPTION 'survey_decisions_guard: a poll is decided only after it has ended (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;

  IF OLD.approved_at IS NOT NULL OR OLD.withdrawn_at IS NOT NULL THEN
    RAISE EXCEPTION 'survey_decisions_guard: an approved or withdrawn decision never changes again (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF (NEW.approved_at IS NOT NULL AND (NEW.approved_at < since OR NEW.approved_at > clock_timestamp()))
     OR (NEW.withdrawn_at IS NOT NULL AND (NEW.withdrawn_at < since OR NEW.withdrawn_at > clock_timestamp())) THEN
    RAISE EXCEPTION 'survey_decisions_guard: the instant of an act is the database clock (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF (NEW.approved_at IS NOT NULL AND NOT pariwar_disaster_holds_role(NEW.approved_by_actor_id::text, NEW.pariwar_id, 'trustee_panel'))
     OR (NEW.withdrawn_at IS NOT NULL AND NOT pariwar_disaster_holds_role(NEW.withdrawn_by_actor_id::text, NEW.pariwar_id, 'trustee_panel')) THEN
    RAISE EXCEPTION 'survey_decisions_guard: only a trustee_panel account at this Pariwar enters, approves or withdraws a decision (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF NEW.approved_at IS NOT NULL THEN
    IF NOT pariwar_disaster_holds_role(NEW.entered_by_actor_id::text, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'survey_decisions_guard: the person who entered this decision is no longer a trustee of this Pariwar (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF poll.status IS DISTINCT FROM 'published' THEN
      RAISE EXCEPTION 'survey_decisions_guard: only an approved poll has a decision (Story 7.22)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "survey_decisions_guard" BEFORE INSERT OR UPDATE ON "survey_decisions" FOR EACH ROW EXECUTE FUNCTION survey_decisions_guard();--> statement-breakpoint

-- ── (f) the lines on every console page, and the member's data download ──────────────────────────────────────────────
-- Both read on the service connection. 0109 granted it nothing, because its one worker reads as `twt_app`.
GRANT SELECT ON "surveys" TO twt_service;--> statement-breakpoint
GRANT SELECT ON "survey_responses" TO twt_service;--> statement-breakpoint
GRANT SELECT ON "survey_decisions" TO twt_service;
