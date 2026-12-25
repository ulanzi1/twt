-- Migration 0251 — the HOLD on a new claim for a member found alive (Story 6.22f, Task 4.1; DL6 A, H3; Trustee-ratified
-- `2026-11-21-477` Q8 (c) B; author-commit `2026-12-25-635`).
--
-- `claim_refile_confirmations` (0133) gains a SECOND key: a row now lets ONE new claim through either because an earlier claim was closed
-- for no response (`closure_id`, `-254`) or because the member was found alive and innocent on an earlier claim (`found_step_id` — the
-- `found_innocent` step). EXACTLY one of the two (the CHECK).
--   · `closure_id` becomes nullable; every existing row carries it, so every existing row satisfies the CHECK.
--   · 0133's one-open-per-claim UNIQUE is REPLACED by two — one open row per claim PER ARM (one claim can carry both keys, and a helpline
--     confirmation must ⛔ stop the District Admin's release).
--   · `GRANT UPDATE (note_ciphertext)`: the member found innocent may later leave and be erased, and the note must then be replaced
--     (0133's *"No RTBF path reaches it"* is ⛔ true any more — `member/anonymize.ts`). The per-command UPDATE policy exists since 0133.
-- The FK cascades with its claim's steps, as `closure_id` does with its closure.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline): the drizzle snapshot is frozen at 0020. HAND-AUTHORED; no snapshot file.

ALTER TABLE "claim_refile_confirmations" ADD COLUMN "found_step_id" uuid;--> statement-breakpoint
ALTER TABLE "claim_refile_confirmations" ADD CONSTRAINT "claim_refile_confirmations_found_step_id_fk" FOREIGN KEY ("found_step_id") REFERENCES "public"."claim_fraud_investigation_steps"("step_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_refile_confirmations" ALTER COLUMN "closure_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "claim_refile_confirmations" ADD CONSTRAINT "claim_refile_confirmations_one_key_check" CHECK (("closure_id" IS NULL) <> ("found_step_id" IS NULL));--> statement-breakpoint
DROP INDEX "claim_refile_confirmations_one_open_per_claim_uq";--> statement-breakpoint
CREATE UNIQUE INDEX "claim_refile_confirmations_one_open_closure_uq" ON "claim_refile_confirmations" USING btree ("closed_claim_case_id") WHERE "consumed_at" IS NULL AND "closure_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "claim_refile_confirmations_one_open_found_uq" ON "claim_refile_confirmations" USING btree ("closed_claim_case_id") WHERE "consumed_at" IS NULL AND "found_step_id" IS NOT NULL;--> statement-breakpoint
GRANT UPDATE ("note_ciphertext") ON "claim_refile_confirmations" TO twt_app;
