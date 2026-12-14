-- Migration 0238 — Story 14.5 (FR-100 `benefit_mechanism` final closure; D2 = A, BigDev 2026-12-12): the database refuses a
-- `reserve` rule while v1 holds. Ratified ADR-0015 (Decision `2026-06-21-059`), Context: *"v1 ships only `pool`-tagged rules"*.
-- Before this migration that held only for the SQL files the CI gate scans (`scripts/benefit-mechanism/`); a runtime writer — the
-- admin draft form's "Reserve (trust-paid)" option → tone review → publish — stored `reserve` into `clause_versions`.
--
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
--
--   (a) THREE named CHECKs — `<table>_benefit_mechanism_v1_ck` — `benefit_mechanism = 'pool'` on every column the enum types:
--       `clause_versions` (0014), `clause_drafts` (0015), `pools` (0071). Every row any migration, seed or fixture writes is `pool`
--       (Story 14.5 F1 / F3), so the CHECKs validate on an existing database. The ENUM is ⛔ touched: it keeps `reserve`, so a v2
--       trust-paid rule is ADDED, never re-tagged (architecture §1.13 Hook 1; PRD FR-100).
--       Declared in SQL only, ⛔ in the drizzle schema — the ALTER precedent (0224, 0228): the drizzle `check()` form is used only
--       for a CHECK on a table its own migration creates (0217, 0234, 0236).
--   (b) D3 = A — `clause_versions_reject_immutable_update()` REPLACED ([[project_append_only_guard_names_erasure_columns]]: a new
--       guarded column needs the function, ⛔ a second trigger). Its ONLY prior definition is 0015. Every rule of 0015 kept, plus
--       `benefit_mechanism`: a stored version's mechanism can no longer be UPDATEd (twt_app holds UPDATE on the table). The message
--       keeps 0015's three names and adds the fourth; the 0015 spec matches `/immutable/`. ⚠ A BEFORE UPDATE trigger answers
--       before a CHECK (0228's precedent): `UPDATE clause_versions SET benefit_mechanism = 'reserve'` gives 23000 from here, ⛔
--       the 23514 of (a) — (a) on this table is reached by INSERT.
--       ⚠ A v1-ERA GUARD: the v2 / Durghatana Sahayata design may keep or lift it — ⛔ a ratified permanence (Story 14.5 D3). Its
--       domain twin is `BenefitMechanismImmutableError` (an amendment may not change a clause's mechanism).
--
-- ⚠ THE v2 FLIP must DROP these three CHECKs in its own migration, in the same change that sets `v1_only: false` in
-- `benefit-mechanism.yaml` and widens the domain's `V1_PERMITTED_BENEFIT_MECHANISMS` (the lockstep pin goes red until it does).
-- ADR-0015's Migration path says the flip alone admits `reserve` — under this migration it no longer does; that sentence and
-- the flip's owner (ADR-0015 §6 names Story 14.5, which has nothing to switch on) are put to the Trustee Panel by
-- `trustee-panel-routing-note-2026-12-12-14-5-trust-paid-rules-switch.md` (unanswered at this commit).
--
-- (c) PREFLIGHT (first statement): a `DO` block counts non-`pool` rows in the three tables and raises one error naming them,
--     so an environment holding a pre-0238 `reserve` row fails with a pointer, ⛔ a bare 23514 on the first ADD CONSTRAINT.
--
-- Pools: `pools_state_write_guard` (BEFORE INSERT OR UPDATE, 0071) answers first unless `app.pool_state_writer = 'on'`; with it on,
-- a `reserve` row meets the CHECK (23514).

DO $$
DECLARE
  offenders text := '';
  n bigint;
BEGIN
  -- Preflight (14.5-CR2-P3): fail LOUD, naming the table and the count, before the first ADD CONSTRAINT. Before this
  -- migration the admin form and the API could store `reserve`; an environment other than the one the story read
  -- (a restored dump, a staging copy) may hold one. ⛔ NOT `NOT VALID` — that would leave the guarantee unproven.
  -- At this point 0015's trigger does not yet guard `benefit_mechanism`, so a stray row can still be re-tagged by UPDATE;
  -- once this migration has run it cannot (the replaced trigger below).
  -- ⚠ Counts the rows VISIBLE to the migrating role. `clause_versions` / `clause_drafts` are FORCE ROW LEVEL SECURITY, so a role
  -- that neither is a superuser nor bypasses RLS may see fewer — then the ADD CONSTRAINT below remains the backstop (a 23514,
  -- as before this preflight). ⛔ Not run against a database holding a `reserve` row at authoring.
  SELECT count(*) INTO n FROM clause_versions WHERE benefit_mechanism <> 'pool';
  IF n > 0 THEN offenders := offenders || format(' clause_versions=%s', n); END IF;
  SELECT count(*) INTO n FROM clause_drafts WHERE benefit_mechanism <> 'pool';
  IF n > 0 THEN offenders := offenders || format(' clause_drafts=%s', n); END IF;
  SELECT count(*) INTO n FROM pools WHERE benefit_mechanism <> 'pool';
  IF n > 0 THEN offenders := offenders || format(' pools=%s', n); END IF;
  IF offenders <> '' THEN
    RAISE EXCEPTION '0238: non-pool benefit_mechanism rows exist (%) — v1 holds only pool rules (ADR-0015); remove or re-tag them before migrating', trim(offenders);
  END IF;
END
$$;--> statement-breakpoint
ALTER TABLE "clause_versions" ADD CONSTRAINT "clause_versions_benefit_mechanism_v1_ck" CHECK (benefit_mechanism = 'pool');--> statement-breakpoint
ALTER TABLE "clause_drafts" ADD CONSTRAINT "clause_drafts_benefit_mechanism_v1_ck" CHECK (benefit_mechanism = 'pool');--> statement-breakpoint
ALTER TABLE "pools" ADD CONSTRAINT "pools_benefit_mechanism_v1_ck" CHECK (benefit_mechanism = 'pool');--> statement-breakpoint
CREATE OR REPLACE FUNCTION clause_versions_reject_immutable_update()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.payload IS DISTINCT FROM OLD.payload
     OR NEW.clause_id IS DISTINCT FROM OLD.clause_id
     OR NEW.version IS DISTINCT FROM OLD.version
     OR NEW.benefit_mechanism IS DISTINCT FROM OLD.benefit_mechanism THEN
    RAISE EXCEPTION
      'clause_versions.payload / clause_id / version / benefit_mechanism are immutable — amendments INSERT a new version (Story 2.4 AC7; benefit_mechanism Story 14.5)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;
