-- Migration 0274 — Story 7.27 (`2026-12-30-743` item 3): a list whose check ran out of time may wait for a second person with that reason, `not_finished`.
--
-- Hand-authored — ⛔ never regenerate (the migrator skips by the journal `when`). `0262` is landed and frozen: its two rules about `waits_for` are put here
-- again, each with the new value. Nothing else changes, and no row can break them: every value allowed before is allowed still.
--
--   waits_for_check   — the list of reasons.
--   waits_with_cause  — like `not_proved` and `days`, it needs days that staff entered: a check that did not finish found none.

-- ⚠ LOCKSTEP with `TRANSCRIPTION_WAITS`.
ALTER TABLE "statement_transcriptions" DROP CONSTRAINT "statement_transcriptions_waits_for_check";--> statement-breakpoint
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_waits_for_check" CHECK ("waits_for" IS NULL OR "waits_for" IN ('not_proved', 'not_finished', 'numbers', 'days', 'always'));--> statement-breakpoint
ALTER TABLE "statement_transcriptions" DROP CONSTRAINT "statement_transcriptions_waits_with_cause";--> statement-breakpoint
ALTER TABLE "statement_transcriptions" ADD CONSTRAINT "statement_transcriptions_waits_with_cause" CHECK (
	jsonb_typeof("doubts") = 'array'
	AND ("doubts" = '[]'::jsonb OR ("waits_for" IS NOT NULL AND "waits_for" = 'numbers'))
	AND ("waits_for" IS DISTINCT FROM 'numbers' OR "doubts" <> '[]'::jsonb)
	AND (NOT "covers_entered" OR ("waits_for" IS NOT NULL AND "waits_for" <> 'always'))
	AND ("waits_for" IS NULL OR "waits_for" NOT IN ('not_proved', 'not_finished', 'days') OR "covers_entered")
);
