-- Migration 0249 — three more STEPS of a claim's fraud investigation (Story 6.22f, Task 1.1; DL2, DL12; author-commit
-- `2026-12-25-635` items 2, 3 and `2026-12-25-638`; Trustee-ratified `2026-11-21-480` F1 A, `2026-12-25-637` Q4 B, `2026-12-25-639`).
--
--   · `death_confirmed`   — the flag is closed as "the death is real" (the District Admin; the Pariwar Admin in ONE case);
--   · `reopened`          — a doubt so closed is opened again, once, before the claim is approved;
--   · `death_reconfirmed` — the re-opened doubt is closed as "the death is real" a second time.
--
-- ⛔ None of the three is a FINDING (`-238` cl. 4 — two outcomes only): each carries ⛔ `finding_id` and ⛔ `alive_confirmation`, exactly as
-- a flag does, and the coherence CHECK below says so on its own NULL-safe arm. `finding_kind` (0198, GENERATED) is NULL for them, so the
-- composite FK leaves them unconstrained — as it leaves `flagged`.
--
-- ⛔ New index (N3): `…_one_step_per_claim_uq (claim_case_id, step)` already admits each step at most ONCE per claim, and
-- `…_one_finding_per_claim_uq` still admits at most one finding. A finding may FOLLOW a close (`-637` Q4 B), so there is ⛔ "one end per
-- claim" index. The ORDER (⛔ close after a finding, ⛔ re-open without a close) is the domain writers', as in 0197.
-- ⛔ Guard change: the append-only trigger (0197) names COLUMNS, ⛔ step values — re-read at this migration.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline): the drizzle snapshot is frozen at 0020. HAND-AUTHORED; no snapshot file.
-- Widening only: every existing row satisfies both new CHECKs.

ALTER TABLE "claim_fraud_investigation_steps" DROP CONSTRAINT "claim_fraud_investigation_steps_step_check";--> statement-breakpoint
ALTER TABLE "claim_fraud_investigation_steps" ADD CONSTRAINT "claim_fraud_investigation_steps_step_check" CHECK ("step" IN ('flagged', 'found_innocent', 'found_guilty', 'death_confirmed', 'reopened', 'death_reconfirmed'));--> statement-breakpoint
ALTER TABLE "claim_fraud_investigation_steps" DROP CONSTRAINT "claim_fraud_investigation_steps_coherence_check";--> statement-breakpoint
-- The coherence CHECK — NULL-safe on every arm.
ALTER TABLE "claim_fraud_investigation_steps" ADD CONSTRAINT "claim_fraud_investigation_steps_coherence_check" CHECK (
	("step" = 'flagged' AND "finding_id" IS NULL AND "alive_confirmation" IS NULL)
	OR ("step" IN ('found_innocent', 'found_guilty') AND "finding_id" IS NOT NULL AND "alive_confirmation" IS NOT NULL)
	OR ("step" IN ('death_confirmed', 'reopened', 'death_reconfirmed') AND "finding_id" IS NULL AND "alive_confirmation" IS NULL)
);
