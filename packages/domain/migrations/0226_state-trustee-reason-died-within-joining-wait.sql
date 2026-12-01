-- Migration 0226 — state_trustee_reason_code ADD VALUE 'died_within_joining_wait' (Story 6.39b, Task 4.2; DL8; AC7).
--
-- The SECOND of the two deny vocabularies (the 0211 twin): after P1 the District Admin can no longer deny — the denial is the
-- final vote's (`voteOnFrozenClaim`). A certificate can be re-reviewed there, so a re-check can find the death within the wait
-- after P1, and a `reversed` claim never passes P1 again. Accepted on the final-vote DENY only, and only while the gate
-- answers `within_joining_wait`; refused by `resolveEscalation`; EXCLUDED from Super Admin closure refusals (as the fee code
-- is — `isSuperAdminRefusalReasonCode`) (author-commit `2026-12-01-535` item 7).
--
-- ⚠ ADD VALUE is its OWN migration file (the 0040 / 0120 / 0211 posture). `IF NOT EXISTS` makes it re-apply-safe.
-- Hand-authored — ⛔ never regenerate.

ALTER TYPE "state_trustee_reason_code" ADD VALUE IF NOT EXISTS 'died_within_joining_wait';
