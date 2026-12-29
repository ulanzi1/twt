-- Migration 0269 — Story 7.21 (Trustee-ratified `2026-12-27-673` Q1 A, Q2 A: "One person enters it, a different person approves it.
-- Until then the old amount stays." — "Two trustees. ... A Pariwar Admin or Super Admin can do neither."; build decisions DL1–DL7,
-- `2026-12-29-707`).
--
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
-- `0075` to `0077` and `0263` are LANDED and FROZEN: every change to the schedule is made HERE.
--
--   (a) `pool_fixed_amount_proposals` — one row per change a trustee ENTERED (`first`, `standard`, `emergency`). It sets nothing. A
--       DIFFERENT trustee approves it, less than 168 hours after it was entered; or it is closed (`withdrawn` by a person; `expired` or
--       `overtaken` by the next one entered, naming nobody). The app role may UPDATE only the approval and the closing columns, once.
--   (b) its guard trigger — the person entering, approving or withdrawing holds a `trustee_panel` grant at THAT Pariwar; at the approval
--       BOTH still do. A `super_admin` or `pariwar_admin` grant does not count. A closing is at the database clock, and one that names
--       nobody is true: `expired` 168 hours after the entry, `overtaken` with another amount in force.
--   (c) `pool_fixed_amount_schedule.proposal_id` — NULL on every row written before this migration. One approval, one amount.
--   (d) its guard trigger — the app role writes an amount only from an APPROVED proposal that matches it, and may only move an end date
--       EARLIER, never into the past (an end in the past would rewrite what past drives were based on).
--   (e) the app role's UPDATE on the schedule is narrowed to `effective_until`.
--
-- ⛔ The 90 days are NOT here: `FIXED_AMOUNT_NOTICE_DAYS` (pool/fixed-amount.ts) is the single source.
--
-- ⭐ DELIBERATE (checklist family 9): both guards bind `current_user = 'twt_app'` only (every request runs as it — `scope-tx.ts`),
-- EXEMPTING the owner: the live-DB fixtures and a migration's repairs, as `0240` does. RE-EXAMINE when a connection is granted writes
-- here under a login that does NOT `SET ROLE twt_app`. The CHECKs and the unique indexes bind every role.
-- `pariwar_disaster_holds_role(actor, pariwar, role)` is 0240's, reused unchanged.

-- ── (a) the changes entered ──────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "pool_fixed_amount_proposals" (
	"proposal_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"kind" text NOT NULL,
	"fixed_amount" integer NOT NULL,
	-- NULL = as soon as it is allowed.
	"requested_from" timestamp with time zone,
	"reason" text NOT NULL,
	-- The NEWEST version when it was entered, and the version IN FORCE then: a change planned earlier can start by itself, writing no version.
	"base_version" integer,
	"in_force_version" integer,
	"entered_by_actor_id" text NOT NULL,
	"entered_by_display" text NOT NULL,
	"entered_at" timestamp with time zone NOT NULL,
	"approved_by_actor_id" text,
	"approved_by_display" text,
	"approved_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"close_reason" text,
	"closed_by_actor_id" text,
	"closed_by_display" text,
	CONSTRAINT "pool_fixed_amount_proposals_proposal_pariwar_uq" UNIQUE ("proposal_id", "pariwar_id"),
	CONSTRAINT "pool_fixed_amount_proposals_kind_ck" CHECK ("kind" IN ('first', 'standard', 'emergency')),
	-- Keep IN SYNC with pool/fixed-amount.ts MAX_POOL_FIXED_AMOUNT_INR (0077's ceiling).
	CONSTRAINT "pool_fixed_amount_proposals_amount_ck" CHECK ("fixed_amount" BETWEEN 1 AND 10000000),
	CONSTRAINT "pool_fixed_amount_proposals_reason_ck" CHECK ("reason" = btrim("reason") AND char_length("reason") BETWEEN 1 AND 1000),
	-- A FIRST amount is exactly one entered with nothing in force. It starts at the approval, so it has no date.
	CONSTRAINT "pool_fixed_amount_proposals_first_ck" CHECK (("kind" = 'first') = ("in_force_version" IS NULL)),
	CONSTRAINT "pool_fixed_amount_proposals_first_no_date_ck" CHECK ("kind" <> 'first' OR "requested_from" IS NULL),
	CONSTRAINT "pool_fixed_amount_proposals_versions_ck" CHECK (
		("base_version" IS NULL OR "base_version" >= 1)
		AND ("in_force_version" IS NULL OR ("in_force_version" >= 1 AND "base_version" IS NOT NULL AND "base_version" >= "in_force_version"))
	),
	CONSTRAINT "pool_fixed_amount_proposals_entered_display_ck" CHECK (btrim("entered_by_display") <> ''),
	-- Approved: all three or none; by a DIFFERENT account; from `entered_at` until less than 168 hours after it.
	CONSTRAINT "pool_fixed_amount_proposals_approved_group_ck" CHECK (
		("approved_by_actor_id" IS NULL AND "approved_by_display" IS NULL AND "approved_at" IS NULL)
		OR ("approved_by_actor_id" IS NOT NULL AND "approved_by_display" IS NOT NULL AND btrim("approved_by_display") <> '' AND "approved_at" IS NOT NULL)
	),
	CONSTRAINT "pool_fixed_amount_proposals_approver_differs_ck" CHECK ("approved_by_actor_id" IS NULL OR "approved_by_actor_id" <> "entered_by_actor_id"),
	CONSTRAINT "pool_fixed_amount_proposals_approved_in_time_ck" CHECK (
		"approved_at" IS NULL OR ("approved_at" >= "entered_at" AND "approved_at" < "entered_at" + interval '168 hours')
	),
	CONSTRAINT "pool_fixed_amount_proposals_close_reason_ck" CHECK ("close_reason" IN ('withdrawn', 'expired', 'overtaken')),
	CONSTRAINT "pool_fixed_amount_proposals_close_pair_ck" CHECK (("closed_at" IS NULL) = ("close_reason" IS NULL)),
	-- A withdrawal names the person; a change that ran out or was overtaken names nobody.
	CONSTRAINT "pool_fixed_amount_proposals_close_actor_ck" CHECK (
		("close_reason" IS DISTINCT FROM 'withdrawn' OR ("closed_by_actor_id" IS NOT NULL AND "closed_by_display" IS NOT NULL AND btrim("closed_by_display") <> ''))
		AND ("close_reason" IS NOT DISTINCT FROM 'withdrawn' OR ("closed_by_actor_id" IS NULL AND "closed_by_display" IS NULL))
	),
	CONSTRAINT "pool_fixed_amount_proposals_approved_or_closed_ck" CHECK ("approved_at" IS NULL OR "closed_at" IS NULL)
);
--> statement-breakpoint
-- One waiting change per Pariwar (DL5 A). ⚠ A row that is too old or overtaken still counts here until the next entry closes it.
CREATE UNIQUE INDEX "pool_fixed_amount_proposals_one_open_uq" ON "pool_fixed_amount_proposals" ("pariwar_id") WHERE "approved_at" IS NULL AND "closed_at" IS NULL;--> statement-breakpoint
CREATE INDEX "pool_fixed_amount_proposals_pariwar_entered_idx" ON "pool_fixed_amount_proposals" ("pariwar_id", "entered_at");--> statement-breakpoint
GRANT SELECT, INSERT ON "pool_fixed_amount_proposals" TO twt_app;--> statement-breakpoint
-- ⚠ Also what lets the app role lock a row (`FOR UPDATE` needs UPDATE on a column).
GRANT UPDATE ("approved_by_actor_id", "approved_by_display", "approved_at", "closed_at", "close_reason", "closed_by_actor_id", "closed_by_display") ON "pool_fixed_amount_proposals" TO twt_app;--> statement-breakpoint
-- The line on every console page reads across Pariwars on the service connection, as 0263's two tables.
GRANT SELECT ON "pool_fixed_amount_proposals" TO twt_service;--> statement-breakpoint
ALTER TABLE "pool_fixed_amount_proposals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pool_fixed_amount_proposals" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "pool_fixed_amount_proposals_tenant_isolation_select" ON "pool_fixed_amount_proposals" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "pool_fixed_amount_proposals_tenant_isolation_write" ON "pool_fixed_amount_proposals" AS PERMISSIVE FOR ALL TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

-- ── (b) who may act on one ───────────────────────────────────────────────────────────────────────────────────────────
-- The instants are the DATABASE's (AC 5, 6): written by the app role, `entered_at` and `approved_at` lie between this transaction's start
-- and now. A freely stated one would let 168 hours, and the start of an amount, mean anything.
CREATE FUNCTION pool_fixed_amount_proposals_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user <> 'twt_app' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.approved_at IS NOT NULL OR NEW.closed_at IS NOT NULL THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: a change is born waiting - approved and closed are set later (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.entered_at < date_trunc('milliseconds', now()) OR NEW.entered_at > clock_timestamp() THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: entered_at and approved_at are the database clock (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NOT pariwar_disaster_holds_role(NEW.entered_by_actor_id, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: only a trustee_panel account at this Pariwar enters, approves or withdraws a contribution amount (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF OLD.approved_at IS NOT NULL OR OLD.closed_at IS NOT NULL THEN
    RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: an approved or closed change never changes again (Story 7.21)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF NEW.approved_at IS NOT NULL THEN
    IF NEW.approved_at < date_trunc('milliseconds', now()) OR NEW.approved_at > clock_timestamp() THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: entered_at and approved_at are the database clock (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NOT pariwar_disaster_holds_role(NEW.approved_by_actor_id, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: only a trustee_panel account at this Pariwar enters, approves or withdraws a contribution amount (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NOT pariwar_disaster_holds_role(NEW.entered_by_actor_id, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: the person who entered this change is no longer a trustee of this Pariwar (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  IF NEW.closed_at IS NOT NULL THEN
    IF NEW.closed_at < date_trunc('milliseconds', now()) OR NEW.closed_at > clock_timestamp() THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: closed_at is the database clock (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    -- ⚠ A closing that names nobody needs no grant, so it has to be true: else it is a withdrawal by nobody.
    IF NEW.close_reason = 'expired' AND NEW.closed_at < date_trunc('milliseconds', NEW.entered_at) + interval '168 hours' THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: a change is expired only 168 hours after it was entered (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    -- The version in force: `resolveEffectiveFixedAmountRow`'s window and order.
    IF NEW.close_reason = 'overtaken' AND NEW.in_force_version IS NOT DISTINCT FROM (
         SELECT s.version FROM pool_fixed_amount_schedule s
          WHERE s.pariwar_id = NEW.pariwar_id AND s.effective_from <= NEW.closed_at AND (s.effective_until IS NULL OR s.effective_until > NEW.closed_at)
          ORDER BY s.effective_from DESC, s.version DESC LIMIT 1) THEN
      RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: a change is overtaken only when another amount is in force (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  IF NEW.closed_by_actor_id IS NOT NULL AND NOT pariwar_disaster_holds_role(NEW.closed_by_actor_id, NEW.pariwar_id, 'trustee_panel') THEN
    RAISE EXCEPTION 'pool_fixed_amount_proposals_guard: only a trustee_panel account at this Pariwar enters, approves or withdraws a contribution amount (Story 7.21)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pool_fixed_amount_proposals_guard" BEFORE INSERT OR UPDATE ON "pool_fixed_amount_proposals" FOR EACH ROW EXECUTE FUNCTION pool_fixed_amount_proposals_guard();--> statement-breakpoint

-- ── (c) an amount names its approval ─────────────────────────────────────────────────────────────────────────────────
ALTER TABLE "pool_fixed_amount_schedule" ADD COLUMN "proposal_id" uuid;--> statement-breakpoint
ALTER TABLE "pool_fixed_amount_schedule" ADD CONSTRAINT "pool_fixed_amount_schedule_proposal_fk" FOREIGN KEY ("proposal_id", "pariwar_id") REFERENCES "pool_fixed_amount_proposals" ("proposal_id", "pariwar_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pool_fixed_amount_schedule_one_per_proposal_uq" ON "pool_fixed_amount_schedule" ("proposal_id") WHERE "proposal_id" IS NOT NULL;--> statement-breakpoint

-- ── (d) no amount without an approval, no end moved back ──────────────────────────────────────────────────────────────
CREATE FUNCTION pool_fixed_amount_schedule_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  p pool_fixed_amount_proposals%ROWTYPE;
BEGIN
  IF current_user <> 'twt_app' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    SELECT * INTO p FROM pool_fixed_amount_proposals WHERE proposal_id = NEW.proposal_id AND pariwar_id = NEW.pariwar_id;
    IF NOT FOUND
       OR p.approved_at IS NULL
       OR p.fixed_amount <> NEW.fixed_amount
       OR (p.kind = 'emergency') <> (NEW.change_type = 'emergency')
       OR p.entered_by_actor_id <> NEW.created_by_actor THEN
      RAISE EXCEPTION 'pool_fixed_amount_schedule_guard: an amount needs the approval of a second trustee for exactly this amount (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.effective_from < p.approved_at OR NEW.effective_from < p.requested_from THEN
      RAISE EXCEPTION 'pool_fixed_amount_schedule_guard: an amount never starts before its approval, or before the date asked for (Story 7.21)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.effective_until IS DISTINCT FROM OLD.effective_until
     AND (NEW.effective_until IS NULL OR NEW.effective_until > OLD.effective_until OR NEW.effective_until < date_trunc('milliseconds', now())) THEN
    RAISE EXCEPTION 'pool_fixed_amount_schedule_guard: the end of an amount only moves earlier, and never into the past (Story 7.21)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pool_fixed_amount_schedule_guard" BEFORE INSERT OR UPDATE ON "pool_fixed_amount_schedule" FOR EACH ROW EXECUTE FUNCTION pool_fixed_amount_schedule_guard();--> statement-breakpoint

-- ── (e) a stored amount never changes ────────────────────────────────────────────────────────────────────────────────
REVOKE UPDATE ON "pool_fixed_amount_schedule" FROM twt_app;--> statement-breakpoint
GRANT UPDATE ("effective_until") ON "pool_fixed_amount_schedule" TO twt_app;
