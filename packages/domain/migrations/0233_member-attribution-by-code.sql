-- Migration 0233 — `member_attribution` read BY CODE (Story 13.3b, Task 1.1; AC1; 13.2 D2; decision `2026-12-06-554`, which moves
-- the index from Story 13.5 to row `13-3b` and amends `-494` DL14 by name).
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
--
-- ⭐ ONE index and nothing else. It serves, in index order with no Sort:
--   · the field worker's people page — `WHERE pariwar_id = $p AND attribution_source = $code ORDER BY captured_at DESC,
--     attribution_id DESC` after a keyset anchor (`packages/domain/src/member-attribution/read.ts`);
--   · the four counts over the same `(pariwar_id, attribution_source)` range;
--   · 13.2's allocator probe (`allocateAttributionCode` — `WHERE pariwar_id = $1 AND attribution_source = $2`), unchanged, which was a
--     `pariwar_id`-prefix range scan with a heap filter (13.2 D2).
-- A plain CREATE INDEX inside the migrator's transaction (nothing is in production). ⛔ A grant, a policy or a column change.

CREATE INDEX "member_attribution_pariwar_source_idx" ON "member_attribution" USING btree ("pariwar_id","attribution_source","captured_at" DESC,"attribution_id" DESC);
