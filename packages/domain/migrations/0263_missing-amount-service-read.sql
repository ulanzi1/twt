-- Migration 0263 — Story 7.20 (Decisions `2026-12-26-670` item 4, `2026-12-28-696` DL3): the service role may READ the two tables behind
-- the console line that names each Pariwar with no contribution amount.
--
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
--
-- The read (`listPariwarsWithoutFixedAmount`) runs on `deps.serviceDb`, whose production login inherits `twt_service` ONLY (0007's
-- header); until now both tables were granted to `twt_app` alone. ⚠ A development login inherits `twt_app` too (0002), so no route
-- test can see this grant missing: a test asks `has_table_privilege` instead.
--
-- SELECT only, and a GRANT only — ⛔ a `twt_service` policy: the service login bypasses RLS (the 0239 / 0208 / 0227 / 0232 precedent).
-- ⭐ DELIBERATE (checklist family 9): the service role reads EVERY Pariwar's rows here. The read binds its Pariwar set explicitly, and
-- the API handler passes "all" only to a global holder of `pool.fixed_amount_set` or `cycle.freeze`.

GRANT SELECT ON "pariwar_passport" TO twt_service;--> statement-breakpoint
GRANT SELECT ON "pool_fixed_amount_schedule" TO twt_service;
