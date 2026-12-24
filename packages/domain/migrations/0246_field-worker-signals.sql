-- Migration 0246 — the PATTERNS TO CHECK about a field worker's code (Story 13.6, Task 2.1; AC1, AC3; I1–I7; decision `2026-12-24-628`
-- QE1 A, QE5 A, QE12 A, QE13 A). Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by
-- the journal `when`). ONE new table, nothing else.
--
-- ⭐ `field_worker_signals` — a pattern the hourly sweep NOTICED (`many_signups`, `few_identity_checked`) and, once an officer has looked,
-- what they FOUND. A pattern is DETECTION ONLY (I3): the numbers that tripped it and the thresholds in force — ⛔ a recommended action, a
-- severity, a score, a rank. It NEVER acts (I1): ⛔ a `field_worker.*` event, ⛔ a write to `field_workers`; and nothing that decides
-- credit, eligibility or attribution reads it (I2 — the source fence). ⛔ A member id, name, mobile or code text (I5): integers and
-- instants only, plus the reviewer's ENCRYPTED note.
-- The row's life (I6): opened `open` (every review column NULL) by the sweep; `open → reviewed` EXACTLY ONCE by an officer (outcome,
-- reviewer, their CURRENT display name, the note as Tier-1 ciphertext); then FROZEN — ⛔ edit, ⛔ re-open, ⛔ delete, ⛔ truncate. The
-- CHECK already admits the ONE later write: row 13-1e's eight-year scrub (`note_ciphertext = NULL`, `note_scrubbed_at = now()` on a
-- reviewed row — KD2). This migration's guard REFUSES it (⛔ writer exists yet); 13.1e REPLACES the guard function to admit it under its
-- own writer variable.
-- One OPEN row per (worker, kind) — the partial UNIQUE is the race backstop; the sweep's candidate SQL already excludes pairs with an
-- open row (I7). The queue reads `(pariwar_id, status, opened_at DESC, signal_id DESC)`.
-- A COMPOSITE FK `(pariwar_id, field_worker_id)` to `field_workers` (a single-column FK check bypasses RLS — 0178; on the BYPASSRLS jobs
-- login it is the cross-Pariwar backstop — I4), `ON DELETE no action`; ⛔ DELETE grant; no-delete / no-truncate triggers.
-- Grants: `twt_app` only (the 0205 / 0234 precedent) — the jobs login's grants are roster Row 76 (c) / Row 26 (TR7).
-- Kinds, statuses, outcomes and contexts are TEXT with CHECKs, ⛔ pg enums. ⚠ LOCKSTEP with the tuples in
-- `schema/field_worker_signals.ts` and the contracts enums — the live policy spec pins the CHECKs.
-- Statement order: CREATE → CHECKs → GRANT → ENABLE → FORCE → POLICY → indexes → triggers (0205, 0234).

CREATE TABLE "field_worker_signals" (
	"signal_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"field_worker_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"window_from" timestamp with time zone NOT NULL,
	"window_to" timestamp with time zone NOT NULL,
	"observed" integer NOT NULL,
	"checked" integer,
	"threshold_count" integer NOT NULL,
	"threshold_percent" integer,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"reviewed_at" timestamp with time zone,
	"reviewed_by" uuid,
	"reviewed_by_display" text,
	"outcome" text,
	"context" text,
	"note_ciphertext" text,
	"note_scrubbed_at" timestamp with time zone
);--> statement-breakpoint
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_SIGNAL_KINDS`.
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_kind_check" CHECK ("kind" IN ('many_signups', 'few_identity_checked'));--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_SIGNAL_STATUSES`.
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_status_check" CHECK ("status" IN ('open', 'reviewed'));--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_SIGNAL_OUTCOMES`.
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_outcome_check" CHECK ("outcome" IS NULL OR "outcome" IN ('has_reason', 'partly_explained', 'concern_confirmed'));--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_SIGNAL_CONTEXTS`. A context only with "There is a reason".
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_context_check" CHECK ("context" IS NULL OR ("context" IN ('school_or_campus', 'crowded_area', 'shared_phone', 'other') AND "outcome" = 'has_reason'));--> statement-breakpoint
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_window_check" CHECK ("window_from" < "window_to");--> statement-breakpoint
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_counts_check" CHECK ("observed" >= 0 AND "threshold_count" > 0 AND ("checked" IS NULL OR "checked" BETWEEN 0 AND "observed") AND ("threshold_percent" IS NULL OR "threshold_percent" BETWEEN 1 AND 99));--> statement-breakpoint
-- `checked` and the percent threshold belong to `few_identity_checked` ONLY.
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_kind_columns" CHECK ((("kind" = 'few_identity_checked') = ("checked" IS NOT NULL)) AND (("kind" = 'few_identity_checked') = ("threshold_percent" IS NOT NULL)));--> statement-breakpoint
-- I6 — `open` ⇒ every review column NULL (incl. the scrub stamp); `reviewed` ⇒ the outcome, when, who and their name, and EXACTLY ONE of
-- the note's ciphertext / its scrub stamp (KD2 — the eight-year removal's shape is admitted here; this migration's guard refuses it).
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_review_shape" CHECK (("status" = 'open' AND "reviewed_at" IS NULL AND "reviewed_by" IS NULL AND "reviewed_by_display" IS NULL AND "outcome" IS NULL AND "context" IS NULL AND "note_ciphertext" IS NULL AND "note_scrubbed_at" IS NULL) OR ("status" = 'reviewed' AND "reviewed_at" IS NOT NULL AND "reviewed_by" IS NOT NULL AND "reviewed_by_display" IS NOT NULL AND "outcome" IS NOT NULL AND (("note_ciphertext" IS NULL) <> ("note_scrubbed_at" IS NULL))));--> statement-breakpoint
ALTER TABLE "field_worker_signals" ADD CONSTRAINT "field_worker_signals_reviewed_by_display_nonblank" CHECK ("reviewed_by_display" IS NULL OR length(btrim("reviewed_by_display")) > 0);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "field_worker_signals" TO twt_app;--> statement-breakpoint
ALTER TABLE "field_worker_signals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "field_worker_signals" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "field_worker_signals_tenant_isolation_select" ON "field_worker_signals" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_signals_tenant_isolation_insert" ON "field_worker_signals" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_signals_tenant_isolation_update" ON "field_worker_signals" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- One OPEN pattern per (worker, kind) — the race backstop (I7).
CREATE UNIQUE INDEX "field_worker_signals_one_open_uq" ON "field_worker_signals" USING btree ("pariwar_id", "field_worker_id", "kind") WHERE "status" = 'open';--> statement-breakpoint
-- The queue (I3 — `opened_at DESC, signal_id DESC` only) and the open count.
CREATE INDEX "field_worker_signals_queue_idx" ON "field_worker_signals" USING btree ("pariwar_id", "status", "opened_at" DESC, "signal_id" DESC);--> statement-breakpoint
-- A worker's patterns (the panel) and the sweep's "after the last review" floor per (worker, kind) — I7.
CREATE INDEX "field_worker_signals_worker_idx" ON "field_worker_signals" USING btree ("pariwar_id", "field_worker_id", "kind", "reviewed_at");--> statement-breakpoint
CREATE FUNCTION field_worker_signals_reject_unguarded_write()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- A pattern is born OPEN (the CHECK then holds every review column NULL): a reviewed row is never inserted.
    IF NEW.status IS DISTINCT FROM 'open' THEN
      RAISE EXCEPTION
        'field_worker_signals direct write rejected — a pattern is opened, never inserted reviewed (Story 13.6 I6); attempted status "%" for signal %',
        NEW.status, NEW.signal_id
        USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  -- (a) A REVIEWED pattern is frozen: ⛔ edit, ⛔ re-open, ⛔ the note scrub (row 13-1e REPLACES this function to admit it — KD2).
  IF OLD.status IS DISTINCT FROM 'open' THEN
    RAISE EXCEPTION
      'field_worker_signals direct write rejected — a reviewed pattern is never changed (Story 13.6 I6; the eight-year scrub is row 13-1e''s); attempted UPDATE of signal %',
      OLD.signal_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (b) The ONE update: open → reviewed, with the note's ciphertext (⛔ the scrub stamp).
  IF NEW.status IS DISTINCT FROM 'reviewed' OR NEW.note_scrubbed_at IS NOT NULL THEN
    RAISE EXCEPTION
      'field_worker_signals direct write rejected — an open pattern changes only by its review (Story 13.6 I6); attempted status "%" on signal %',
      NEW.status, OLD.signal_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (c) Everything but the review columns is IMMUTABLE (the 0205 jsonb form — a column added later is immutable by default).
  IF (to_jsonb(NEW) - 'status' - 'reviewed_at' - 'reviewed_by' - 'reviewed_by_display' - 'outcome' - 'context' - 'note_ciphertext' - 'note_scrubbed_at')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'status' - 'reviewed_at' - 'reviewed_by' - 'reviewed_by_display' - 'outcome' - 'context' - 'note_ciphertext' - 'note_scrubbed_at') THEN
    RAISE EXCEPTION
      'field_worker_signals direct write rejected — a pattern''s numbers, window and worker are immutable (Story 13.6 I3, I6); attempted a non-review change on signal %',
      OLD.signal_id
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER field_worker_signals_write_guard
  BEFORE INSERT OR UPDATE ON field_worker_signals
  FOR EACH ROW EXECUTE FUNCTION field_worker_signals_reject_unguarded_write();
--> statement-breakpoint
CREATE FUNCTION field_worker_signals_reject_delete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION
    'field_worker_signals direct write rejected — a pattern is never deleted (Story 13.6 I6; row 13-1e scrubs the note, never the row): % rejected', TG_OP
    USING ERRCODE = 'P0001';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER field_worker_signals_no_delete
  BEFORE DELETE ON field_worker_signals
  FOR EACH ROW EXECUTE FUNCTION field_worker_signals_reject_delete();
--> statement-breakpoint
CREATE TRIGGER field_worker_signals_no_truncate
  BEFORE TRUNCATE ON field_worker_signals
  FOR EACH STATEMENT EXECUTE FUNCTION field_worker_signals_reject_delete();
