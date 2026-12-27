-- Migration 0262 — `statement_transcriptions`, the lists of deposits that staff add for a statement the system could not read (Story 7.17, AC11).
--
-- The rulings: `2026-12-27-690` (a program on an office computer makes a list; staff upload it; the system checks it against the bank's file; at most
-- 5,000 lines) and `2026-12-28-692` (TRUSTEE-RATIFIED: the helpline prepares, the finance officer or the Pariwar Admin checks when a check is needed; no
-- second person when every check of the system passes).
--
-- ONE row per VERSION sent. Accepted lines are also saved as ordinary lines (`bank_statement_entries`), which is what the matcher reads. ⛔ A line or a
-- payment number in an event or an audit line: the log is permanent.
-- The row's life: born `submitted` (it waits for a second person) or `accepted` BY THE SYSTEM; `submitted` → `accepted` or `sent_back` EXACTLY ONCE, by a
-- person who is not its sender. Then frozen: ⛔ edit, ⛔ re-open, ⛔ delete, ⛔ truncate. What was sent never changes, from the first moment.
-- ⭐ "No one who sent ANY version of this file" is the writer's rule (`reconciliation/statement-transcription-write.ts`); the CHECK holds it for the same version.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED WHOLE; no snapshot file. ⛔ Foreign key, as on `bank_statement_entries`.
-- Grants: `twt_app` only, UPDATE of the check columns ONLY. The jobs login has none: the matcher reads the saved lines and the events.
-- States, reasons and waits are TEXT with CHECKs. ⚠ LOCKSTEP with the tuples in `schema/statement_transcriptions.ts` and the contracts' enums.
-- Statement order: CREATE → CHECKs → GRANT → ENABLE → FORCE → POLICY → indexes → triggers (0246).

CREATE TABLE "statement_transcriptions" (
	"transcription_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"pool_id" uuid NOT NULL,
	"statement_event_id" uuid NOT NULL,
	"version_no" integer NOT NULL,
	"lines" jsonb NOT NULL,
	"line_count" integer NOT NULL,
	"covers_from" date NOT NULL,
	"covers_to" date NOT NULL,
	"covers_entered" boolean NOT NULL,
	"doubts" jsonb NOT NULL,
	"waits_for" text,
	"content_digest" text NOT NULL,
	"sent_by_actor_id" uuid NOT NULL,
	"sent_by_name" text NOT NULL,
	"sent_at" timestamp with time zone NOT NULL,
	"state" text NOT NULL,
	"checked_by" text,
	"checked_by_actor_id" uuid,
	"checked_by_name" text,
	"checked_at" timestamp with time zone,
	"send_back_reason" text
);--> statement-breakpoint
-- ⚠ LOCKSTEP with `TRANSCRIPTION_WAITS`.
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_waits_for_check" CHECK ("waits_for" IS NULL OR "waits_for" IN ('not_proved', 'numbers', 'days', 'always'));--> statement-breakpoint
-- ⚠ LOCKSTEP with `TRANSCRIPTION_SEND_BACK_REASONS`.
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_send_back_reason_check" CHECK ("send_back_reason" IS NULL OR "send_back_reason" IN ('line_missing', 'line_wrong', 'line_not_in_file', 'days_wrong'));--> statement-breakpoint
-- ⚠ LOCKSTEP with `TRANSCRIPTION_STATES`: any other state has no shape. `submitted`: nothing about a check. `accepted`: by a person, with who and their name; or by the system, with neither. `sent_back`: by a person, with why.
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_check_shape" CHECK (
	("state" = 'submitted' AND "checked_by" IS NULL AND "checked_by_actor_id" IS NULL AND "checked_by_name" IS NULL AND "checked_at" IS NULL AND "send_back_reason" IS NULL)
	OR ("state" = 'accepted' AND "checked_by" IS NOT NULL AND "checked_by" = 'system' AND "checked_by_actor_id" IS NULL AND "checked_by_name" IS NULL AND "checked_at" IS NOT NULL AND "send_back_reason" IS NULL)
	OR ("state" = 'accepted' AND "checked_by" IS NOT NULL AND "checked_by" = 'person' AND "checked_by_actor_id" IS NOT NULL AND "checked_by_name" IS NOT NULL AND "checked_at" IS NOT NULL AND "send_back_reason" IS NULL)
	OR ("state" = 'sent_back' AND "checked_by" IS NOT NULL AND "checked_by" = 'person' AND "checked_by_actor_id" IS NOT NULL AND "checked_by_name" IS NOT NULL AND "checked_at" IS NOT NULL AND "send_back_reason" IS NOT NULL)
);--> statement-breakpoint
-- The system accepts only what waits for nothing, and nothing else waits for nothing.
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_system_waits_for_nothing" CHECK (("waits_for" IS NULL) = ("checked_by" IS NOT DISTINCT FROM 'system'));--> statement-breakpoint
-- A second person is a SECOND person.
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_checker_is_not_sender" CHECK ("checked_by_actor_id" IS NULL OR "checked_by_actor_id" <> "sent_by_actor_id");--> statement-breakpoint
-- Doubts about the numbers, or days that the file does not show by itself, are never the system's to accept; and a file that proves nothing has no days of its own.
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_waits_with_cause" CHECK (
	jsonb_typeof("doubts") = 'array'
	AND ("doubts" = '[]'::jsonb OR ("waits_for" IS NOT NULL AND "waits_for" = 'numbers'))
	AND ("waits_for" IS DISTINCT FROM 'numbers' OR "doubts" <> '[]'::jsonb)
	AND (NOT "covers_entered" OR ("waits_for" IS NOT NULL AND "waits_for" <> 'always'))
	AND ("waits_for" IS NULL OR "waits_for" NOT IN ('not_proved', 'days') OR "covers_entered")
);--> statement-breakpoint
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_line_count_check" CHECK (CASE WHEN jsonb_typeof("lines") = 'array' THEN "line_count" = jsonb_array_length("lines") AND "line_count" <= 5000 ELSE false END);--> statement-breakpoint
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_covers_check" CHECK ("covers_from" <= "covers_to");--> statement-breakpoint
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_version_no_check" CHECK ("version_no" > 0);--> statement-breakpoint
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_names_nonblank" CHECK (length(btrim("sent_by_name")) > 0 AND ("checked_by_name" IS NULL OR length(btrim("checked_by_name")) > 0));--> statement-breakpoint
GRANT SELECT, INSERT ON "statement_transcriptions" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("state", "checked_by", "checked_by_actor_id", "checked_by_name", "checked_at", "send_back_reason") ON "statement_transcriptions" TO twt_app;--> statement-breakpoint
ALTER TABLE "statement_transcriptions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "statement_transcriptions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "statement_transcriptions_tenant_isolation_select" ON "statement_transcriptions" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "statement_transcriptions_tenant_isolation_insert" ON "statement_transcriptions" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "statement_transcriptions_tenant_isolation_update" ON "statement_transcriptions" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- The race backstops: one version waits at a time, and a file is finished once.
CREATE UNIQUE INDEX "statement_transcriptions_one_submitted_uq" ON "statement_transcriptions" USING btree ("statement_event_id") WHERE "state" = 'submitted';--> statement-breakpoint
CREATE UNIQUE INDEX "statement_transcriptions_one_accepted_uq" ON "statement_transcriptions" USING btree ("statement_event_id") WHERE "state" = 'accepted';--> statement-breakpoint
CREATE UNIQUE INDEX "statement_transcriptions_version_uq" ON "statement_transcriptions" USING btree ("statement_event_id", "version_no");--> statement-breakpoint
CREATE INDEX "statement_transcriptions_pariwar_pool_idx" ON "statement_transcriptions" USING btree ("pariwar_id", "pool_id");--> statement-breakpoint
CREATE FUNCTION statement_transcriptions_reject_unguarded_write()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.state = 'submitted' OR (NEW.state = 'accepted' AND NEW.checked_by = 'system') THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION
      'statement_transcriptions direct write rejected — a list is sent first and decided by a person afterwards (Story 7.17 AC11); attempted state "%"',
      NEW.state
      USING ERRCODE = 'P0001';
  END IF;
  IF OLD.state IS DISTINCT FROM 'submitted' THEN
    RAISE EXCEPTION
      'statement_transcriptions direct write rejected — a decided list is never changed (Story 7.17 AC11); attempted UPDATE of %',
      OLD.transcription_id
      USING ERRCODE = 'P0001';
  END IF;
  -- Everything but the check columns is IMMUTABLE (the 0205 jsonb form: a column added later is immutable by default).
  IF (to_jsonb(NEW) - 'state' - 'checked_by' - 'checked_by_actor_id' - 'checked_by_name' - 'checked_at' - 'send_back_reason')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'state' - 'checked_by' - 'checked_by_actor_id' - 'checked_by_name' - 'checked_at' - 'send_back_reason') THEN
    RAISE EXCEPTION
      'statement_transcriptions direct write rejected — what was sent is immutable (Story 7.17 AC11); attempted a change of %',
      OLD.transcription_id
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER statement_transcriptions_write_guard
  BEFORE INSERT OR UPDATE ON statement_transcriptions
  FOR EACH ROW EXECUTE FUNCTION statement_transcriptions_reject_unguarded_write();
--> statement-breakpoint
CREATE FUNCTION statement_transcriptions_reject_delete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'statement_transcriptions direct write rejected — a list is never deleted (Story 7.17 AC11): % rejected', TG_OP
    USING ERRCODE = 'P0001';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER statement_transcriptions_no_delete
  BEFORE DELETE ON statement_transcriptions
  FOR EACH ROW EXECUTE FUNCTION statement_transcriptions_reject_delete();
--> statement-breakpoint
CREATE TRIGGER statement_transcriptions_no_truncate
  BEFORE TRUNCATE ON statement_transcriptions
  FOR EACH STATEMENT EXECUTE FUNCTION statement_transcriptions_reject_delete();
