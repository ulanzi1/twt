-- Migration 0225 — verifier_reason_code ADD VALUE 'died_within_joining_wait' (Story 6.39b, Task 4.2; DL8; AC7).
--
-- `2026-11-28-527` Q1 A (Trustee-ratified): a death within the member's joining wait opens ⛔ drive — *"the system compares the
-- date of death with the end of the person's wait, staff record it, and no drive opens"*. The membership check's gate makes
-- such a claim WAIT for good (`within_joining_wait`); staff END it with this dedicated deny reason. This value is the P1
-- (District Admin) denial's. Valid for `denied` ONLY (REASON_CODE_OUTCOME_COMPAT + its contracts mirror), and accepted by the
-- writers ONLY while the gate answers `within_joining_wait` (author-commit `2026-12-01-535` item 7).
--
-- ⚠ ADD VALUE is its OWN migration file (the 0040 / 0120 / 0210 posture): a newly-added enum value cannot be USED in the
-- transaction that added it, and the migrator runs every pending file in ONE transaction — ⛔ SQL in this run may NAME the
-- value (TR7). `IF NOT EXISTS` makes it re-apply-safe. Hand-authored — ⛔ never regenerate.

ALTER TYPE "verifier_reason_code" ADD VALUE IF NOT EXISTS 'died_within_joining_wait';
