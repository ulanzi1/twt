-- Migration 0275 — Story 7.18 (AC1; `2026-12-31-745` DL11): a list keeps whether the bank's file PRINTED the days, so that the family and staff can be told
-- that a file does not print them. A second person accepts a list later, without the file being checked again, so it is kept on the version.
--
-- Hand-authored — ⛔ never regenerate (the migrator skips by the journal `when`). Nullable: `null` is "nobody knows" (staff entered the days, or the list is
-- from before). `0262`'s write guard keeps every column but the check columns as sent, a new one too, and `twt_app` may INSERT it by its table grant.
ALTER TABLE "statement_transcriptions" ADD COLUMN "days_printed" boolean;
