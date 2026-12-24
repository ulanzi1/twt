-- Migration 0244 — the field-worker ending reasons `conduct` and `fraud_confirmed` (Story 13.6, Task 1.1; AC5; decision
-- `2026-12-24-628` QE7 A — two ENDING reasons, ⛔ `conduct_concern`; the labels approved by the Panel, `2026-12-24-630` Q6 A).
--
-- ⚠ ADD VALUE is its OWN migration file (the 0203 posture): a newly-added enum value cannot be USED in the transaction that added
-- it — and drizzle's migrator applies every pending file in ONE transaction, so 0245 ⛔ names either value as an enum literal (its
-- CHECK compares `state_reason_code::text`). ⛔ `BEFORE` / `AFTER`: the values APPEND after `died`, so `FIELD_WORKER_REASON_CODES`
-- carries them LAST, in this order (the policy-regression spec pins the labels in `enumsortorder`). `IF NOT EXISTS` makes it
-- re-apply-safe.
-- Hand-authored — ⛔ never regenerate.

ALTER TYPE "field_worker_reason_code" ADD VALUE IF NOT EXISTS 'conduct';--> statement-breakpoint
ALTER TYPE "field_worker_reason_code" ADD VALUE IF NOT EXISTS 'fraud_confirmed';
