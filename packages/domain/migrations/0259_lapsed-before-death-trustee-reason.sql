-- Migration 0259 — state_trustee_reason_code ADD VALUE 'lapsed_before_death' (Story 6.39c, Task 3.3; DL6; AC4).
--
-- `2026-12-25-644` F1 A (Trustee-ratified): no family of a member whose membership had LAPSED when they died is helped, except by a trustee's
-- exception. The membership check's gate holds such a claim (`lapsed_before_death`); staff END it with this dedicated deny reason. This value is the
-- final vote's; `resolveEscalation` and the Super Admin's closure refusal refuse it.
-- Valid for `denied` ONLY, and accepted on the final-vote denial ONLY while the gate answers exactly `lapsed_before_death` (author-commit
-- `2026-12-26-654`, DL6).
--
-- ⚠ ADD VALUE is its OWN migration file (the 0040 / 0120 / 0225 posture): a newly-added enum value cannot be USED in the transaction that added it,
-- and the migrator runs every pending file in ONE transaction — ⛔ SQL in this run may NAME the value. `IF NOT EXISTS` makes it re-apply-safe.
-- Hand-authored — ⛔ never regenerate.

ALTER TYPE "state_trustee_reason_code" ADD VALUE IF NOT EXISTS 'lapsed_before_death';
