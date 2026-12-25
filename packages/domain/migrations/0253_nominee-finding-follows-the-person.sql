-- Migration 0253 — a nominee finding follows the PERSON, ⛔ the rank (Story 6.22c, Task 1.1; DL3; author-commit `2026-12-25-648` item 4;
-- Trustee-ratified `2026-09-21-240` cl. 4, `2026-12-25-649` Q1 (b), Q7).
--
-- `claim_nominee_findings` stored only the RANK of a disqualified nominee, so a redetermination that made an EARLIER nominee stand at that
-- rank dropped an innocent person (G2). Three columns:
--   · `nominee_version_id`      — the declaration version the finding was recorded on;
--   · `nominee_root_version_id` — the ROOT of that version's correction chain: what the effective accessor matches a standing version by;
--   · `beside_root_version_id`  — the root of the OTHER nominee standing when the finding was recorded (NULL when there was none). That
--     person was standing beside the found one, so ⛔ "is this the same person?" question is ever asked about them.
-- Both ids are set iff the kind is `nominee_disqualified`; `rank` stays, as the rank the nominee was DECLARED at then.
--
-- ⛔ The per-rank unique index is DROPPED and ⛔ replaced: after a review sets a finding aside, a second finding on the same person is legal
-- (`-649` Q1 (c) A). The writer refuses, under the claim lock, a finding for a person who already has a live one.
--
-- ⚠ ⛔ Backfill: `nominee_disqualified` has had ⛔ production writer, so ⛔ row of that kind exists outside a test's rolled-back transaction.
-- ⚠ The number is 0253: 0252 is Story 13.7's, on its own branch. DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED; no
-- snapshot file. The table has ⛔ guard trigger (0119), so none is replaced.

ALTER TABLE "claim_nominee_findings" ADD COLUMN "nominee_version_id" uuid;--> statement-breakpoint
ALTER TABLE "claim_nominee_findings" ADD COLUMN "nominee_root_version_id" uuid;--> statement-breakpoint
ALTER TABLE "claim_nominee_findings" ADD COLUMN "beside_root_version_id" uuid;--> statement-breakpoint
ALTER TABLE "claim_nominee_findings" ADD CONSTRAINT "claim_nominee_findings_nominee_version_id_fk" FOREIGN KEY ("nominee_version_id") REFERENCES "public"."member_nominee_versions"("version_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_nominee_findings" ADD CONSTRAINT "claim_nominee_findings_nominee_root_version_id_fk" FOREIGN KEY ("nominee_root_version_id") REFERENCES "public"."member_nominee_versions"("version_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_nominee_findings" ADD CONSTRAINT "claim_nominee_findings_beside_root_version_id_fk" FOREIGN KEY ("beside_root_version_id") REFERENCES "public"."member_nominee_versions"("version_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_nominee_findings" DROP CONSTRAINT "claim_nominee_findings_rank_coherence_check";--> statement-breakpoint
-- NULL-safe on every arm (a CHECK passes on NULL — the 0119 / 0122 trap).
ALTER TABLE "claim_nominee_findings" ADD CONSTRAINT "claim_nominee_findings_rank_coherence_check" CHECK (
	("kind" IN ('member_found_innocent', 'member_found_guilty')
		AND "rank" IS NULL AND "nominee_version_id" IS NULL AND "nominee_root_version_id" IS NULL AND "beside_root_version_id" IS NULL)
	OR ("kind" = 'nominee_disqualified'
		AND "rank" IS NOT NULL AND "rank" IN (1, 2)
		AND "nominee_version_id" IS NOT NULL AND "nominee_root_version_id" IS NOT NULL
		AND ("beside_root_version_id" IS NULL OR "beside_root_version_id" <> "nominee_root_version_id"))
);--> statement-breakpoint
DROP INDEX "claim_nominee_findings_one_disqualification_per_rank_uq";--> statement-breakpoint
CREATE INDEX "claim_nominee_findings_nominee_root_idx" ON "claim_nominee_findings" USING btree ("pariwar_id", "nominee_root_version_id") WHERE kind = 'nominee_disqualified';
