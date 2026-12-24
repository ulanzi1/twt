-- Migration 0242 — the moderation reason code `financial-fraud` (Story 6.22d, AC12; the Panel's `-623` Q4 A: Niyamavali §8.5 ground 3,
-- "Financial fraud — obtaining, or attempting to obtain, Trust funds or benefits by deception", tracked in `-099` cl. 1), RESERVED
-- in the domain to the fraud register's ban (`REASON_CODE_REGISTRY['financial-fraud'].reservedTo = 'fraud_ban'`).
--
-- ⚠ IN ITS OWN FILE, and ⛔ named as an enum value by any later SQL in the same migrator run: the migrator applies every pending file
-- in ONE transaction, and a value added by `ALTER TYPE … ADD VALUE` cannot be USED in the transaction that added it (55P04 — the
-- 0150 / 0214 headers). The Drizzle enum (`moderationReasonCodeEnum`) follows `MODERATION_REASON_CODES`; the DB appends the value
-- at the END of the type (after the restore codes) — the order is never compared.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED; no snapshot file.

ALTER TYPE "moderation_reason_code" ADD VALUE IF NOT EXISTS 'financial-fraud';
