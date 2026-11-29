-- Migration 0222 — two pgEnum values for Story 3.16 (uploaded identity documents; author-commit `2026-11-29-532`, DL2 (a), (f)).
--
--   · `member_kyc_verification_strength` + 'documents_uploaded' — an identity the person TYPED (name, date of birth) and
--     backed with photos of their PAN card, their Aadhaar showing only its last four digits, and their face. Authority:
--     `2026-11-25-502` item 2 + `2026-11-25-503` item 3 (row 3-16 classifies its new strength) — ⛔ `-210` cl.2 (the value
--     decides who staff may confirm, and reaches the member's data download).
--   · `consent_type` + 'identity_document_storage' — the person's own tick before the first photo is stored (`-482` item 2;
--     the store's mechanism inside the follow-up note's §0 split, `-503` item 3).
--
-- ⚠⚠ THIS FILE IS ITS OWN MIGRATION BY CONVENTION ONLY — IT DOES NOT ISOLATE ANYTHING. drizzle's migrator applies EVERY
-- pending file in ONE transaction (`0214`'s header; Story 3.16 F35), and a value added by `ADD VALUE` cannot be USED in the
-- transaction that added it (55P04). On every fresh database (CI, a test container) this file and 0223 run TOGETHER ⇒
-- ⛔ SQL anywhere in the run may NAME either value as a literal — no CHECK, partial index, DEFAULT, seed or view over
-- `member_kyc_profiles.verification_strength` or `consent_records.consent_type`. Rows carrying them are written at RUNTIME.
-- A migration-text test pins it (Story 3.16 AC 7 — each value appears exactly once in the whole migration set: here).
--
-- `IF NOT EXISTS` keeps each statement re-apply-safe. ⛔ No down-migration (Postgres cannot DROP an enum value).
-- ⚠ DO NOT REGENERATE with `db:generate` (snapshots stop at 0020). Hand-authored, mirroring 0040 / 0048 / 0058.

ALTER TYPE "member_kyc_verification_strength" ADD VALUE IF NOT EXISTS 'documents_uploaded';--> statement-breakpoint
ALTER TYPE "consent_type" ADD VALUE IF NOT EXISTS 'identity_document_storage';
