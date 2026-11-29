-- Migration 0221 — WAS the visit note written AS the briefing? (Story 6.27e, AC10; author-commit `2026-11-29-530` VB1 (C)
-- with the status conjunct, building Trustee-ratified `2026-11-27-521` C.)
--
-- `-521` C lets the person sent on a ground visit read *"the visit briefing from the person who scheduled the visit"*. The
-- visit's `notes_ciphertext` is ONE column: schedule / reschedule write the briefing, and findings / completion / refusal
-- OVERWRITE it — and `notes_author_actor_id` (0159) records only WHO wrote it last, ⛔ how. A scheduler who also holds the
-- override key can write a findings note on the visitor's still-`scheduled` row, and by author alone that note would read as
-- the briefing. One non-PII boolean records the provenance:
--   · claim_ground_inspections.notes_is_briefing — `true` when schedule, reschedule or the briefing update (VB6) wrote the
--     note; `false` when findings, completion or refusal wrote it, or when there is ⛔ note. Set in the SAME statement as
--     `notes_ciphertext` (the two never drift apart).
-- ⛔ No backfill: every existing row is `false`, so a briefing written before this migration stays withheld from a hidden
-- reader (fail CLOSED — [[feedback_record_unattested_no_backfill]]; test databases only, ⛔ in production). ⛔ No index (read
-- with its row). Table grants and RLS (`0055`) already cover it. Hand-authored — ⛔ never regenerate.

ALTER TABLE "claim_ground_inspections" ADD COLUMN "notes_is_briefing" boolean DEFAULT false NOT NULL;
