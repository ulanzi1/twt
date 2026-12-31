-- Migration 0002 — events_log Row-Level Security (Story 1.6).
--
-- ⚠ DO NOT REGENERATE THIS FILE with `db:generate`.
-- The drizzle-kit-emitted statements (ENABLE ROW LEVEL SECURITY + the two
-- CREATE POLICY declarations from packages/domain/src/policies/events-log-rls.ts)
-- are wrapped here with hand-supplemented role + grant + force + self-test DDL
-- that drizzle-kit does not emit. Per architecture §1.2 line 717-770 this is the
-- typed-constraint enforcement of Cross-Cutting #1 (multi-tenant isolation).
--
-- Hand-supplements (in apply order):
--   1. Idempotent CREATE ROLE twt_app / twt_service (NOLOGIN groups). These MUST
--      exist before the CREATE POLICY ... TO twt_app statements below.
--   2. ALTER ROLE ... NOBYPASSRLS where somebody had set the attribute (CREATE
--      ROLE defaults to NOBYPASSRLS); this is the authoritative declarative
--      surface that closes Story 1.2 deferred W1 (BYPASSRLS not asserted in
--      Terraform — Cloud SQL's google_sql_user cannot express role-attribute
--      flags, so the migration is the cleaner home). ⚠ Only where it is set:
--      Postgres refuses the statement to a login without BYPASSRLS even when it
--      would change nothing (42501), and a deployment's login has none. Where it
--      IS set, that same refusal stops the run, as it should.
--   3. Membership + table privileges. Whoever runs this gets twt_app, under
--      whatever name (CURRENT_USER: Terraform names the login twt_<env>_app).
--      Since Postgres 16 the login that made a role may give it away but not
--      switch into it, and every request does SET LOCAL ROLE twt_app. ⛔ It
--      is never given the switch into twt_service: a deployment has a login of
--      its own for that (deferred D9-1.6; roster Row 26). ⚠ As the maker of
--      twt_service it keeps the right to give that role away, also to itself
--      (a cost of DL2; deferred 14.13-D1). Only the login of local Docker and
--      CI, twt_dev_app where it is a SUPERUSER (= POSTGRES_USER), which plays
--      every part, gets both. ⛔ By the superuser, not by the name alone:
--      Terraform's environment `dev` names a deployment's login twt_dev_app
--      too, and that one is no superuser. The table grants let a
--      `SET ROLE twt_app` session actually read/write events_log.
--   4. ALTER TABLE events_log FORCE ROW LEVEL SECURITY — applies RLS even to the
--      table owner (a non-superuser owner in production), so no future
--      owner-run migration silently reads cross-tenant rows.
--   5. Migration-time self-test — RAISE EXCEPTION if either group role ever
--      regains BYPASSRLS. A future operator's manual `ALTER ROLE twt_app
--      BYPASSRLS` (an ill-advised "let me debug" moment) fails the next
--      `pnpm db:migrate`. The cheapest RLS-posture regression detector.
--
-- ⚠ EDITED 2026-12-31 (Story 14.13, decision 2026-12-31-764), steps 2 and 3:
-- as first written this file stopped under every login that is no superuser, so
-- no deployment's database could be made. An old migration may be edited only
-- because it had never run past development, and a database that ran the old
-- text does not notice: drizzle compares the date of the last applied
-- migration, not the file's hash. The schema and the memberships of a new
-- development database are the same as before. Step 3 once more the same day,
-- from the story's code review: twt_service only to a superuser twt_dev_app.
--
-- The USING/WITH CHECK expression is `pariwar_id = nullif(current_setting(
-- 'app.pariwar_id', true), '')::uuid`. The `nullif(…, '')` maps an unset session
-- variable (empty string) to NULL so the comparison yields "no match" → 0 rows,
-- rather than a `''::uuid` cast error that would abort the statement (verified at
-- dev-time). A non-empty non-UUID value still fails the cast (defense-in-depth);
-- that path is closed upstream by setPariwarScope's UUID_REGEX guard.
--
-- Idempotency invariant (architecture §1.8 line 1003-1005 + Story 1.2 README §4)
-- preserved: re-running migration 0002 is a no-op — drizzle consults
-- drizzle.__drizzle_migrations to skip applied migrations, and every statement
-- below is independently idempotent (DO-block guards for CREATE ROLE and
-- NOBYPASSRLS; ENABLE / FORCE / GRANT are no-ops when already in the target state).
-- The snapshot at meta/0002_snapshot.json records only the table-shape view
-- (ENABLE RLS + the two policies); the role/grant/force/self-test hand-
-- supplements are invisible to `drizzle-kit check`, matching migration 0001.

-- (1) Idempotent role creation — must precede the CREATE POLICY ... TO twt_app.
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'twt_app') THEN
    CREATE ROLE twt_app NOLOGIN NOBYPASSRLS;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'twt_service') THEN
    CREATE ROLE twt_service NOLOGIN NOBYPASSRLS;
  END IF;
END $$;--> statement-breakpoint
-- (2) Take BYPASSRLS away where it is set. ⛔ Not without the IF: see the header.
DO $$ BEGIN
  IF (SELECT rolbypassrls FROM pg_roles WHERE rolname = 'twt_app') THEN
    ALTER ROLE twt_app NOBYPASSRLS;
  END IF;
  IF (SELECT rolbypassrls FROM pg_roles WHERE rolname = 'twt_service') THEN
    ALTER ROLE twt_service NOBYPASSRLS;
  END IF;
END $$;--> statement-breakpoint
-- (3) Membership + table privileges (idempotent — GRANT is a no-op if present).
GRANT twt_app TO CURRENT_USER;--> statement-breakpoint
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'twt_dev_app') THEN
    GRANT twt_app TO twt_dev_app;
  END IF;
  -- ⛔ Only a superuser of that name: the header, point 3.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'twt_dev_app' AND rolsuper) THEN
    GRANT twt_service TO twt_dev_app;
  END IF;
END $$;--> statement-breakpoint
GRANT SELECT, INSERT ON events_log TO twt_app;--> statement-breakpoint
GRANT SELECT, INSERT ON events_log TO twt_service;--> statement-breakpoint
-- drizzle-kit-emitted: turn RLS on for events_log (inert without policies).
ALTER TABLE "events_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- drizzle-kit-emitted: the two tenant-isolation policies (source of truth:
-- packages/domain/src/policies/events-log-rls.ts).
CREATE POLICY "events_log_tenant_isolation_select" ON "events_log" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "events_log_tenant_isolation_write" ON "events_log" AS PERMISSIVE FOR ALL TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- (4) FORCE applies RLS even to the (non-superuser) table owner.
ALTER TABLE "events_log" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
-- (5) Migration-time self-test: fail loudly if a role regains BYPASSRLS.
DO $$ BEGIN
  IF (SELECT rolbypassrls FROM pg_roles WHERE rolname = 'twt_app') THEN
    RAISE EXCEPTION 'twt_app role has BYPASSRLS — Story 1.2 W1 deferral inverted; revert the role-attribute change';
  END IF;
  IF (SELECT rolbypassrls FROM pg_roles WHERE rolname = 'twt_service') THEN
    RAISE EXCEPTION 'twt_service role has BYPASSRLS — Story 1.2 W1 deferral inverted; revert the role-attribute change';
  END IF;
END $$;
