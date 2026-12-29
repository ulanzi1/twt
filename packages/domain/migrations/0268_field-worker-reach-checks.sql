-- Migration 0268 — "CANNOT REACH THIS PERSON": a field worker's ask, and the officer's answer (Story 13.6a, Task 1.1; AC1, AC3, AC8, AC12;
-- I1, I5, I6; decisions `2026-12-29-721` QE3 A / QE4 A, `2026-12-29-722`). Hand-authored — ⛔ never regenerate (`db:generate` diffs against
-- the 0020 snapshot; the migrator skips by the journal `when`). Number: 0267 is held by the unlanded branch of Story 6.39d ⇒ 0268; the later
-- lander renumbers.
--
-- (1) `member_attribution` gains UNIQUE `(pariwar_id, attribution_id)` — the target of the composite FK below (a single-column FK check
--     bypasses RLS — 0178). `attribution_id` is already the primary key, so the constraint refuses nothing that exists.
-- (2) `field_worker_reach_checks` — ONE row per ask: which worker, which line of theirs, and, once an officer has looked, ONE of three
--     closed answers. ⛔ A member id, name, mobile, code or free text (I5; QE4 A). ⛔ It never acts (I1): no event, no write to any other table.
--     The row's life (I6): born `open`; then EXACTLY ONE of `open → withdrawn` (the worker took it back) or `open → checked` (an officer
--     answered); then FROZEN — ⛔ edit, ⛔ re-open, ⛔ delete, ⛔ truncate. The same person may be asked about again (a NEW row — QE6 A).
--     One OPEN row per line: the partial UNIQUE is the race backstop.
-- ⭐ THE CLOCK (F15) — every stamp is `clock_timestamp()`, ⛔ `now()`: `now()` is when the TRANSACTION began, so a take-back that began first
--     and waited on the worker's lock would be stamped before the ask it takes back. The guard compares with `clock_timestamp()` too (0247
--     compares with `now()`): a stamp is never before the ask, and never in the future — the ask's own stamp included.
-- Both FKs are COMPOSITE, led by `pariwar_id`, `ON DELETE no action`: a test teardown deletes these rows before `member_attribution` (F12).
-- Grants: `twt_app` SELECT, INSERT, UPDATE; `twt_service` SELECT (the member's data download runs on the jobs login — AC12, the 0248
-- precedent; roster Row 26); ⛔ DELETE to anyone.
-- ⚠ LOCKSTEP: the statuses and the outcomes with the tuples in `schema/field_worker_reach_checks.ts` and the contracts enums — the live
-- policy spec pins the CHECKs.
-- Statement order: the parent UNIQUE → CREATE → FKs → CHECKs → GRANT → ENABLE → FORCE → POLICY → indexes → triggers (0246).

ALTER TABLE "member_attribution" ADD CONSTRAINT "member_attribution_pariwar_attribution_uq" UNIQUE ("pariwar_id", "attribution_id");--> statement-breakpoint
CREATE TABLE "field_worker_reach_checks" (
	"check_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"field_worker_id" uuid NOT NULL,
	"attribution_id" uuid NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"asked_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"withdrawn_at" timestamp with time zone,
	"checked_at" timestamp with time zone,
	"checked_by" uuid,
	"checked_by_display" text,
	"outcome" text
);--> statement-breakpoint
ALTER TABLE "field_worker_reach_checks" ADD CONSTRAINT "field_worker_reach_checks_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "field_worker_reach_checks" ADD CONSTRAINT "field_worker_reach_checks_attribution_fk" FOREIGN KEY ("pariwar_id", "attribution_id") REFERENCES "public"."member_attribution"("pariwar_id", "attribution_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_REACH_CHECK_STATUSES`.
ALTER TABLE "field_worker_reach_checks" ADD CONSTRAINT "field_worker_reach_checks_status_check" CHECK ("status" IN ('open', 'withdrawn', 'checked'));--> statement-breakpoint
-- ⚠ LOCKSTEP with `FIELD_WORKER_REACH_CHECK_OUTCOMES`.
ALTER TABLE "field_worker_reach_checks" ADD CONSTRAINT "field_worker_reach_checks_outcome_check" CHECK ("outcome" IS NULL OR "outcome" IN ('reached', 'not_reached', 'closed_other'));--> statement-breakpoint
-- I6 — the columns each status carries, and nothing else.
ALTER TABLE "field_worker_reach_checks" ADD CONSTRAINT "field_worker_reach_checks_status_shape" CHECK (("status" = 'open' AND "withdrawn_at" IS NULL AND "checked_at" IS NULL AND "checked_by" IS NULL AND "checked_by_display" IS NULL AND "outcome" IS NULL) OR ("status" = 'withdrawn' AND "withdrawn_at" IS NOT NULL AND "checked_at" IS NULL AND "checked_by" IS NULL AND "checked_by_display" IS NULL AND "outcome" IS NULL) OR ("status" = 'checked' AND "withdrawn_at" IS NULL AND "checked_at" IS NOT NULL AND "checked_by" IS NOT NULL AND "checked_by_display" IS NOT NULL AND "outcome" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "field_worker_reach_checks" ADD CONSTRAINT "field_worker_reach_checks_checked_by_display_nonblank" CHECK ("checked_by_display" IS NULL OR length(btrim("checked_by_display")) > 0);--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "field_worker_reach_checks" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "field_worker_reach_checks" TO twt_service;--> statement-breakpoint
ALTER TABLE "field_worker_reach_checks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "field_worker_reach_checks" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "field_worker_reach_checks_tenant_isolation_select" ON "field_worker_reach_checks" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_reach_checks_tenant_isolation_insert" ON "field_worker_reach_checks" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "field_worker_reach_checks_tenant_isolation_update" ON "field_worker_reach_checks" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- One OPEN check per line — the race backstop.
CREATE UNIQUE INDEX "field_worker_reach_checks_one_open_uq" ON "field_worker_reach_checks" USING btree ("pariwar_id", "attribution_id") WHERE "status" = 'open';--> statement-breakpoint
-- The officers' list and its open count.
CREATE INDEX "field_worker_reach_checks_queue_idx" ON "field_worker_reach_checks" USING btree ("pariwar_id", "status", "asked_at" DESC, "check_id" DESC);--> statement-breakpoint
-- A line's latest check (the worker's page) and every check about one person (the data download).
CREATE INDEX "field_worker_reach_checks_attribution_idx" ON "field_worker_reach_checks" USING btree ("pariwar_id", "attribution_id", "asked_at" DESC);--> statement-breakpoint
CREATE FUNCTION field_worker_reach_checks_reject_unguarded_write()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- A check is born OPEN (the CHECK then holds every other column NULL).
    IF NEW.status IS DISTINCT FROM 'open' THEN
      RAISE EXCEPTION
        'field_worker_reach_checks direct write rejected — a check is asked, never inserted answered or taken back (Story 13.6a I6); attempted status "%" for check %',
        NEW.status, NEW.check_id
        USING ERRCODE = 'P0001';
    END IF;
    -- An ask stamped in the future could be neither taken back nor answered until then (rule (d) below).
    IF NEW.asked_at > clock_timestamp() THEN
      RAISE EXCEPTION
        'field_worker_reach_checks direct write rejected — a check is stamped by the database clock, never in the future (Story 13.6a I6); attempted asked_at "%" on check %',
        NEW.asked_at, NEW.check_id
        USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  -- (a) A check that was answered or taken back is FROZEN: ⛔ edit, ⛔ re-open.
  IF OLD.status IS DISTINCT FROM 'open' THEN
    RAISE EXCEPTION
      'field_worker_reach_checks direct write rejected — a check that was answered or taken back is never changed (Story 13.6a I6); attempted UPDATE of check %',
      OLD.check_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (b) The two moves: open → withdrawn, open → checked (the CHECK holds each one's columns).
  IF NEW.status IS NULL OR NEW.status NOT IN ('withdrawn', 'checked') THEN
    RAISE EXCEPTION
      'field_worker_reach_checks direct write rejected — an open check changes only by being taken back or answered (Story 13.6a I6); attempted status "%" on check %',
      NEW.status, OLD.check_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (c) Everything else is IMMUTABLE (the 0205 jsonb form — a column added later is immutable by default).
  IF (to_jsonb(NEW) - 'status' - 'withdrawn_at' - 'checked_at' - 'checked_by' - 'checked_by_display' - 'outcome')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'status' - 'withdrawn_at' - 'checked_at' - 'checked_by' - 'checked_by_display' - 'outcome') THEN
    RAISE EXCEPTION
      'field_worker_reach_checks direct write rejected — a check''s worker, line and day are immutable (Story 13.6a I6); attempted another change on check %',
      OLD.check_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (d) The clock rule (0247's, on `clock_timestamp()` — F15): never before the ask, never in the future.
  IF COALESCE(NEW.withdrawn_at, NEW.checked_at) < OLD.asked_at OR COALESCE(NEW.withdrawn_at, NEW.checked_at) > clock_timestamp() THEN
    RAISE EXCEPTION
      'field_worker_reach_checks direct write rejected — an answer or a take-back is stamped by the database clock, never before the ask and never in the future (Story 13.6a I6); attempted "%" on check %',
      COALESCE(NEW.withdrawn_at, NEW.checked_at), OLD.check_id
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER field_worker_reach_checks_write_guard
  BEFORE INSERT OR UPDATE ON field_worker_reach_checks
  FOR EACH ROW EXECUTE FUNCTION field_worker_reach_checks_reject_unguarded_write();
--> statement-breakpoint
CREATE FUNCTION field_worker_reach_checks_reject_delete()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION
    'field_worker_reach_checks direct write rejected — a check is never deleted (Story 13.6a I6): % rejected', TG_OP
    USING ERRCODE = 'P0001';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER field_worker_reach_checks_no_delete
  BEFORE DELETE ON field_worker_reach_checks
  FOR EACH ROW EXECUTE FUNCTION field_worker_reach_checks_reject_delete();
--> statement-breakpoint
CREATE TRIGGER field_worker_reach_checks_no_truncate
  BEFORE TRUNCATE ON field_worker_reach_checks
  FOR EACH STATEMENT EXECUTE FUNCTION field_worker_reach_checks_reject_delete();
