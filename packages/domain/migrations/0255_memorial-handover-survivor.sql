-- Migration 0255 — a memorial Send may be the SURVIVOR's (Story 6.22c, Task 4; DL9, AC8; Trustee-ratified `2026-12-25-649` Q3 (c) A).
--
-- `memorial_submissions.handover_recipient` records WHICH rule chose the nominee whose code opened the Send: `latest` (the member's current
-- rank 1) or `at_death` (a `-239` refusal stands). While a finding that a nominee took part in a fraud stands, the code goes to the nominee
-- who is to be paid — `survivor`. Widening only: every existing row satisfies the new CHECK. The guard trigger (0182) names columns, ⛔ values.
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED; no snapshot file.
ALTER TABLE "memorial_submissions" DROP CONSTRAINT "memorial_submissions_handover_recipient_check";--> statement-breakpoint
ALTER TABLE "memorial_submissions" ADD CONSTRAINT "memorial_submissions_handover_recipient_check" CHECK (handover_recipient IN ('latest', 'at_death', 'survivor'));
