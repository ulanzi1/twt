-- Migration 0234 — a field worker's OWN VISIT PLAN (Story 13.3c, Task 1.1; AC1, AC2, AC7; I1, I3; decisions `2026-12-06-554` item 11,
-- `2026-12-08-565` (C1, QC2), `2026-12-08-566` (C7)). Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020
-- snapshot; the migrator skips by the journal `when`). ONE new table, nothing else.
--
-- ⭐ `field_worker_visit_plans` — the PROJECTION of a visit's OWN event stream (`events_log.stream_id = visit_id`, event prefix
-- `field_worker_visit.`; C1 — ⛔ the worker's stream, whose coverage test pins `field_worker.*` to the eight lifecycle events). Written
-- ONLY by `projectVisit*` (field-worker/visit-plan-project.ts), which sets `app.field_worker_visit_writer = 'on'` inside its
-- transaction. The guard trigger (the 0205 shape) refuses:
--   INSERT — an unguarded one; and any but the opening shape: `planned`, version 1, no `met_people`;
--   UPDATE — (a) an unguarded one; (f) any change to a row whose OLD status is not `planned` (`done` / `cancelled` are FINAL); (b) a
--            change to any column but the projected ones (`planned_on`, `kind`, `expected_people`, `status`, `met_people`,
--            `state_event_version`, `updated_at`) — the 0205 jsonb form, so `visit_id`, `pariwar_id`, `field_worker_id`, `district`,
--            `created_at` and any column added later are immutable; (c) a version that does not strictly increase.
-- ⭐ CLOSED FIELDS ONLY (I1; `-554` item 11): a date, one of four kinds, two counts, the worker's district AT PLANNING TIME (copied, ⛔
-- where the visit is), a status. ⛔ A place, a name, free text, GPS — no text column a person could type into (`district` is copied
-- from `field_workers` by the projector). ⛔ An `audit_id` column (the move-request projector writes one; this table does not).
-- Kinds and statuses are TEXT with CHECKs, ⛔ pg enums. ⚠ LOCKSTEP with `FIELD_WORKER_VISIT_KINDS` / `FIELD_WORKER_VISIT_STATUSES`
-- (schema/field_worker_visit_plans.ts) and the contracts enum — the live policy spec pins the CHECKs.
-- ⭐ No reader but the worker (I8): only the worker's own routes read this table.
-- A COMPOSITE FK `(pariwar_id, field_worker_id)` to `field_workers` (a single-column FK check bypasses RLS — 0178), `ON DELETE no
-- action`; no DELETE grant; no-delete / no-truncate triggers — row 13-1e (the 8-year removal, KD1) must replace them. Retention is
-- roster Row 64 (c), open (KD3). PII: ⛔ (ids, a district, a date, a kind, two counts).
-- Statement order: CREATE → CHECKs → GRANT → ENABLE → FORCE → POLICY → indexes → triggers (0205).

CREATE TABLE "field_worker_visit_plans" (
	"visit_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"field_worker_id" uuid NOT NULL,
	"planned_on" date NOT NULL,
	"kind" text NOT NULL,
	"district" text NOT NULL,
	"expected_people" integer NOT NULL,
	"status" text NOT NULL,
	"met_people" integer,
	"state_event_version" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "field_worker_visit_plans_pariwar_visit_uq" UNIQUE("pariwar_id","visit_id")
);--> statement-breakpoint
ALTER TABLE "field_worker_visit_plans" ADD CONSTRAINT "field_worker_visit_plans_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_VISIT_KINDS`.
ALTER TABLE "field_worker_visit_plans" ADD CONSTRAINT "field_worker_visit_plans_kind_check" CHECK ("kind" IN ('school_visit', 'teacher_meetup', 'union_hall', 'other'));--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_VISIT_STATUSES`.
ALTER TABLE "field_worker_visit_plans" ADD CONSTRAINT "field_worker_visit_plans_status_check" CHECK ("status" IN ('planned', 'done', 'cancelled'));--> statement-breakpoint
ALTER TABLE "field_worker_visit_plans" ADD CONSTRAINT "field_worker_visit_plans_expected_people_check" CHECK ("expected_people" BETWEEN 0 AND 999);--> statement-breakpoint
ALTER TABLE "field_worker_visit_plans" ADD CONSTRAINT "field_worker_visit_plans_met_people_check" CHECK ("met_people" IS NULL OR "met_people" BETWEEN 0 AND 999);--> statement-breakpoint
-- The people met are recorded IFF the visit is done.
ALTER TABLE "field_worker_visit_plans" ADD CONSTRAINT "field_worker_visit_plans_met_people_pair" CHECK (("status" = 'done') = ("met_people" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "field_worker_visit_plans" ADD CONSTRAINT "field_worker_visit_plans_district_nonblank" CHECK (length(btrim("district")) > 0);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "field_worker_visit_plans" TO twt_app;--> statement-breakpoint
ALTER TABLE "field_worker_visit_plans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "field_worker_visit_plans" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "field_worker_visit_plans_tenant_isolation_select" ON "field_worker_visit_plans" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_visit_plans_tenant_isolation_insert" ON "field_worker_visit_plans" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_visit_plans_tenant_isolation_update" ON "field_worker_visit_plans" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- Both views and the cap's count (QC2 (c), (d)): `upcoming` = status `planned` by `(planned_on, visit_id)` ASC; `past` = `done` /
-- `cancelled` by `(planned_on, visit_id)` DESC (two status ranges, merged); the cap counts the worker's `planned` range.
CREATE INDEX "field_worker_visit_plans_worker_status_idx" ON "field_worker_visit_plans" USING btree ("pariwar_id", "field_worker_id", "status", "planned_on", "visit_id");--> statement-breakpoint
CREATE FUNCTION field_worker_visit_plans_reject_unguarded_write()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF current_setting('app.field_worker_visit_writer', true) IS DISTINCT FROM 'on' THEN
      RAISE EXCEPTION
        'field_worker_visit_plans direct write rejected — only the visit projector may create a visit (Story 13.3c C1); attempted INSERT of visit %',
        NEW.visit_id
        USING ERRCODE = 'P0001';
    END IF;
    IF NEW.status IS DISTINCT FROM 'planned'
       OR NEW.state_event_version IS DISTINCT FROM 1
       OR NEW.met_people IS NOT NULL THEN
      RAISE EXCEPTION
        'field_worker_visit_plans direct write rejected — an opening INSERT must be planned / version 1 / no people met (Story 13.3c I1); attempted status "%" version % for visit %',
        NEW.status, NEW.state_event_version, NEW.visit_id
        USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  -- (a) WHO.
  IF current_setting('app.field_worker_visit_writer', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION
      'field_worker_visit_plans direct write rejected — only the visit projector may update a visit (Story 13.3c C1); attempted UPDATE of visit %',
      OLD.visit_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (f) A FINAL visit is frozen (QC2 (a)).
  IF OLD.status IS DISTINCT FROM 'planned' THEN
    RAISE EXCEPTION
      'field_worker_visit_plans direct write rejected — a final visit (%) is never updated (Story 13.3c QC2 (a)); attempted UPDATE of visit %',
      OLD.status, OLD.visit_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (b) Everything but the projected columns is IMMUTABLE.
  IF (to_jsonb(NEW) - 'planned_on' - 'kind' - 'expected_people' - 'status' - 'met_people' - 'state_event_version' - 'updated_at')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'planned_on' - 'kind' - 'expected_people' - 'status' - 'met_people' - 'state_event_version' - 'updated_at') THEN
    RAISE EXCEPTION
      'field_worker_visit_plans direct write rejected — a visit''s identity and district are immutable after planning (Story 13.3c QC2 (a)); attempted an identity-column change on visit %',
      OLD.visit_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (c) The replay anchor strictly increases.
  IF NEW.state_event_version <= OLD.state_event_version THEN
    RAISE EXCEPTION
      'field_worker_visit_plans direct write rejected — state_event_version must strictly increase (Story 13.3c C1); attempted % -> % on visit %',
      OLD.state_event_version, NEW.state_event_version, OLD.visit_id
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER field_worker_visit_plans_write_guard
  BEFORE INSERT OR UPDATE ON field_worker_visit_plans
  FOR EACH ROW EXECUTE FUNCTION field_worker_visit_plans_reject_unguarded_write();
--> statement-breakpoint
CREATE FUNCTION field_worker_visit_plans_reject_delete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION
    'field_worker_visit_plans direct write rejected — a visit is never deleted (Story 13.3c; row 13-1e replaces this): % rejected', TG_OP
    USING ERRCODE = 'P0001';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER field_worker_visit_plans_no_delete
  BEFORE DELETE ON field_worker_visit_plans
  FOR EACH ROW EXECUTE FUNCTION field_worker_visit_plans_reject_delete();
--> statement-breakpoint
CREATE TRIGGER field_worker_visit_plans_no_truncate
  BEFORE TRUNCATE ON field_worker_visit_plans
  FOR EACH STATEMENT EXECUTE FUNCTION field_worker_visit_plans_reject_delete();
