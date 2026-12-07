-- Migration 0231 — the `identity_type` value `field_worker` (Story 13.3a, Task 1.1; decision `2026-12-06-554` items 1-2: a field
-- worker's principal is a `users` row of a NEW kind, linked to their registration).
--
-- ⚠ ADD VALUE is its OWN migration file (the 0146 / 0203 posture, TR23): a newly-added enum value cannot be USED in the transaction
-- that added it — and drizzle's migrator applies every pending file in ONE transaction, so 0232 ⛔ names `'field_worker'` as an
-- `identity_type` value; rows are written at RUNTIME only (the worker's first sign-in, `identity_type` SET EXPLICITLY — the column
-- DEFAULTs to `'admin'`, TR24). `IF NOT EXISTS` makes it re-apply-safe. Hand-authored — ⛔ never regenerate.

ALTER TYPE "identity_type" ADD VALUE IF NOT EXISTS 'field_worker';
