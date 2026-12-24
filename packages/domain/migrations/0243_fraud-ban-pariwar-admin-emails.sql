-- Migration 0243 — THE OTHER PARIWAR IS TOLD: the fraud register ban's Pariwar Admin email outbox (Story 6.22d, AC10; DL10 A —
-- author-commit `2026-12-23-622`; the Panel's `2026-12-24-623` Q6 A: "every Pariwar Admin of another affected Pariwar is emailed and
-- sees who and when, ⛔ why", widening `2026-11-21-480` F5 B; ADR-0052). Hand-authored — ⛔ never regenerate. Idempotent: `psql -f`
-- twice succeeds (`CREATE TABLE IF NOT EXISTS` with every constraint inline, `CREATE OR REPLACE FUNCTION`, `DROP TRIGGER / POLICY IF
-- EXISTS`, `CREATE INDEX IF NOT EXISTS`).
--
-- ⭐ `fraud_ban_pariwar_admin_emails` — 0187's `memorial_takedown_approver_emails` (itself 0152 + 0153 + 0154's shape: the columns, the
-- CHECKs, the finished-row trigger, the column grants, FORCE RLS per command), keyed UNIQUE NULLS NOT DISTINCT
-- `(pariwar_id, ban_id, recipient_user_id)`: ONE row per (told Pariwar, ban, Pariwar Admin), EVER, and ONE `(pariwar, ban, NULL)`
-- `no_target` row when that Pariwar has ⛔ Pariwar Admin who can be emailed (0187's `…_no_target_recipient_check`, copied).
-- `pariwar_id` is the Pariwar being TOLD (⛔ the ban's origin): the row is written while the imposing transaction is scoped to it.
--
-- ⚠ THE ONE DEPARTURE FROM 0187 / 0206 — the state `due`. Both earlier outboxes are WRITTEN BY THEIR SWEEP at the first claim; this one is
-- written by the IMPOSING TRANSACTION (DL10 A: "rows written in the imposing tx"), before any sweep runs. So a row starts `due` (⛔ claimed,
-- ⛔ detail) and the sweep's claim moves it `due → attempting` (or `due → skipped` when the recipient is ⛔ longer eligible — 0206's
-- `skipped`, nothing tried). The finished-row trigger treats `due` like `attempting` (not finished) and lets that one claim move
-- `aging_since` FORWARD to the claim time — so the give-up's 3 IST days run from the first attempt, as 0206's do. ⛔ An INSERT of an
-- `attempting` row: the INSERT grant leaves out `claimed_at` / `claimed_by_job`, so `twt_app` writes only `due` and `no_target` rows.
-- ⭐ Code review round 2 (CR2-P6) made that sentence TRUE for every outcome: the INSERT grant lists `outcome`, so the INSERT POLICY's WITH CHECK admits only
-- `due` / `no_target`; `…_sent_outcome_claimed_check` says an `accepted` / `rejected` / `error` row carries its claim; and the trigger lets a `due` row leave
-- only for `attempting` / `skipped` and keeps its `aging_since` still until that first claim. (Edited IN PLACE: 0243 is on this branch only, not on `main`.)
--
-- ⭐ FK `ban_id` → `fraud_register_bans(ban_id)` ON DELETE CASCADE. The FK check runs as the referenced table's owner with RLS off, so it
-- holds from the told Pariwar's scope; the cascade keeps 0241's `claims` → bans → (steps / keys) teardown whole (this table has ⛔ DELETE
-- guard; the bans' DELETE guard admits a delete at `pg_trigger_depth() > 1`, which a cascade from `claims` is). FK `recipient_user_id` →
-- `users(id)` (0187's). ⛔ A FK on `pariwar_id`: 0187 / 0206 have none either.
-- ⚠ GRANTS: `twt_app` ONLY, as 0152 / 0187 / 0206: the production jobs login is granted ⛔ here — its posture is roster Row 26's and the
-- sweep's identity reads (Q2 / Q5) are Row 24 (b)'s. ⛔ DELETE grant, ⛔ DELETE policy, ⛔ `FOR ALL`.
-- PII: ⛔ (ids, an outcome, a fixed-vocabulary `detail`, a provider message id; ⛔ the member, ⛔ the reasons). ⛔ Pruned.
-- RLS inline (0241's convention — ⛔ a `src/policies` file).
-- Statement order: CREATE → GRANT → ENABLE → FORCE → POLICY → trigger → indexes.

CREATE TABLE IF NOT EXISTS "fraud_ban_pariwar_admin_emails" (
	"notice_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"ban_id" uuid NOT NULL,
	"recipient_user_id" uuid,
	"outcome" text NOT NULL,
	"provider_message_id" text,
	"detail" text,
	"first_detail" text,
	"attempt_count" integer DEFAULT 1 NOT NULL,
	"may_have_sent" boolean DEFAULT false NOT NULL,
	"claimed_at" timestamp with time zone,
	"claimed_by_job" text,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"aging_since" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"parked_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "fraud_ban_pariwar_admin_emails_ban_fk" FOREIGN KEY ("ban_id") REFERENCES "public"."fraud_register_bans"("ban_id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "fraud_ban_pariwar_admin_emails_recipient_user_fk" FOREIGN KEY ("recipient_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action,
	-- ⚠ LOCKSTEP with `FRAUD_BAN_PARIWAR_ADMIN_EMAIL_OUTCOMES` (schema) — a spec pins the two equal.
	CONSTRAINT "fraud_ban_pariwar_admin_emails_outcome_check" CHECK ("outcome" IN ('due', 'attempting', 'accepted', 'rejected', 'skipped', 'no_target', 'error')),
	CONSTRAINT "fraud_ban_pariwar_admin_emails_no_target_recipient_check" CHECK (("recipient_user_id" IS NULL) = ("outcome" = 'no_target')),
	-- A `no_target` row carries `no_pariwar_admin`, and only it does.
	CONSTRAINT "fraud_ban_pariwar_admin_emails_no_target_detail_check" CHECK (("outcome" = 'no_target') = ("detail" IS NOT NULL AND "detail" = 'no_pariwar_admin')),
	-- A `skipped` row carries a `skipped:` detail, and only it does (0206's).
	CONSTRAINT "fraud_ban_pariwar_admin_emails_skipped_detail_check" CHECK (("outcome" = 'skipped') = ("detail" IS NOT NULL AND "detail" LIKE 'skipped:%')),
	-- A `due` row has ⛔ been claimed and holds ⛔ detail (the imposing transaction wrote it; nothing was tried).
	CONSTRAINT "fraud_ban_pariwar_admin_emails_due_unclaimed_check" CHECK ("outcome" <> 'due' OR ("claimed_at" IS NULL AND "claimed_by_job" IS NULL AND "detail" IS NULL AND "first_detail" IS NULL AND NOT "may_have_sent")),
	-- A send outcome (`accepted` / `rejected` / `error`) is only ever reached from a CLAIM (CR2-P6): it still carries who claimed it.
	CONSTRAINT "fraud_ban_pariwar_admin_emails_sent_outcome_claimed_check" CHECK ("outcome" NOT IN ('accepted', 'rejected', 'error') OR "claimed_by_job" IS NOT NULL),
	CONSTRAINT "fraud_ban_pariwar_admin_emails_attempt_count_check" CHECK ("attempt_count" >= 1),
	CONSTRAINT "fraud_ban_pariwar_admin_emails_attempting_claimed_check" CHECK ("outcome" <> 'attempting' OR ("claimed_at" IS NOT NULL AND "claimed_by_job" IS NOT NULL)),
	CONSTRAINT "fraud_ban_pariwar_admin_emails_detail_length_check" CHECK ("detail" IS NULL OR char_length("detail") <= 200),
	CONSTRAINT "fraud_ban_pariwar_admin_emails_first_detail_length_check" CHECK ("first_detail" IS NULL OR char_length("first_detail") <= 200),
	-- ⚠ LOCKSTEP with `FRAUD_BAN_PARIWAR_ADMIN_EMAIL_DETAIL_PATTERN` (schema) — a spec pins the two equal.
	CONSTRAINT "fraud_ban_pariwar_admin_emails_detail_vocabulary_check" CHECK ("detail" IS NULL OR "detail" ~ '^(no_pariwar_admin|skipped:not_eligible|(transient|held):[A-Za-z0-9_.]{1,64}|rejected:[0-9]{1,3}:[A-Za-z0-9_.]{1,64}|error:(no_address|invalid_address)|exhausted:(attempting_three_days|recheck_not_eligible))$'),
	CONSTRAINT "fraud_ban_pariwar_admin_emails_first_detail_vocabulary_check" CHECK ("first_detail" IS NULL OR "first_detail" ~ '^(no_pariwar_admin|skipped:not_eligible|(transient|held):[A-Za-z0-9_.]{1,64}|rejected:[0-9]{1,3}:[A-Za-z0-9_.]{1,64}|error:(no_address|invalid_address)|exhausted:(attempting_three_days|recheck_not_eligible))$'),
	CONSTRAINT "fraud_ban_pariwar_admin_emails_parked_check" CHECK ("outcome" <> 'attempting' OR (("claimed_by_job" = 'sweep:held') = ("parked_at" IS NOT NULL))),
	-- ⚠ NULLS NOT DISTINCT — else the NULL-recipient `no_target` row would not be once-ever (0187's).
	CONSTRAINT "fraud_ban_pariwar_admin_emails_pariwar_ban_recipient_uq" UNIQUE NULLS NOT DISTINCT ("pariwar_id", "ban_id", "recipient_user_id")
);--> statement-breakpoint

-- ── grants — `twt_app` ONLY; the INSERT list is what the imposing transaction writes (`due` / `no_target` rows) ─────────────
GRANT SELECT ON "fraud_ban_pariwar_admin_emails" TO twt_app;--> statement-breakpoint
GRANT INSERT ("pariwar_id", "ban_id", "recipient_user_id", "outcome", "detail") ON "fraud_ban_pariwar_admin_emails" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("outcome", "provider_message_id", "detail", "first_detail", "attempt_count", "may_have_sent", "claimed_at", "claimed_by_job", "aging_since", "parked_at", "updated_at") ON "fraud_ban_pariwar_admin_emails" TO twt_app;--> statement-breakpoint

ALTER TABLE "fraud_ban_pariwar_admin_emails" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fraud_ban_pariwar_admin_emails" FORCE ROW LEVEL SECURITY;--> statement-breakpoint

DROP POLICY IF EXISTS "fraud_ban_pariwar_admin_emails_tenant_isolation_select" ON "fraud_ban_pariwar_admin_emails";--> statement-breakpoint
CREATE POLICY "fraud_ban_pariwar_admin_emails_tenant_isolation_select" ON "fraud_ban_pariwar_admin_emails" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
DROP POLICY IF EXISTS "fraud_ban_pariwar_admin_emails_tenant_isolation_insert" ON "fraud_ban_pariwar_admin_emails";--> statement-breakpoint
-- ⭐ Code review round 2 (CR2-P6; `-624` clause 1: "the `twt_app` INSERT grant admits nothing else"): a row is inserted `due` or `no_target` ONLY — a
-- column grant cannot say that (`outcome` is in the INSERT list), the policy can. Without it a row inserted `accepted` would pass every CHECK and,
-- once per (Pariwar, ban, recipient) for ever, silently suppress that admin's email.
CREATE POLICY "fraud_ban_pariwar_admin_emails_tenant_isolation_insert" ON "fraud_ban_pariwar_admin_emails" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid AND outcome IN ('due', 'no_target'));--> statement-breakpoint
DROP POLICY IF EXISTS "fraud_ban_pariwar_admin_emails_tenant_isolation_update" ON "fraud_ban_pariwar_admin_emails";--> statement-breakpoint
CREATE POLICY "fraud_ban_pariwar_admin_emails_tenant_isolation_update" ON "fraud_ban_pariwar_admin_emails" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

-- The finished-row guard — 0187's / 0206's, but for the table name and `due` (⛔ finished; its claim may move `aging_since` forward).
CREATE OR REPLACE FUNCTION fraud_ban_pariwar_admin_emails_guard_update()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.outcome NOT IN ('due', 'attempting') THEN
    RAISE EXCEPTION
      'fraud_ban_pariwar_admin_emails: a finished row (%) is never updated — once per (Pariwar, ban, recipient), ever (Story 6.22d DL10)', OLD.outcome
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  -- ⭐ CR2-P6 — a `due` row leaves `due` by ONE of two doors only (0187's / 0206's table has no `due`): its first claim (`attempting`) or the cutoff / policy skip
  -- (`skipped`). ⛔ Straight to `accepted` / `rejected` / `error` / `no_target`, which would finish a row nothing tried.
  IF OLD.outcome = 'due' AND NEW.outcome NOT IN ('due', 'attempting', 'skipped') THEN
    RAISE EXCEPTION
      'fraud_ban_pariwar_admin_emails: a due row moves only to attempting or skipped (Story 6.22d DL10)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  -- … and while it stays `due` its `aging_since` is not its to move (the 3-day give-up clock starts at the first claim).
  IF OLD.outcome = 'due' AND NEW.outcome = 'due' AND NEW.aging_since IS DISTINCT FROM OLD.aging_since THEN
    RAISE EXCEPTION
      'fraud_ban_pariwar_admin_emails: a due row''s aging_since does not move until its first claim (Story 6.22d DL10)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD.outcome = 'attempting' AND NEW.outcome = 'due' THEN
    RAISE EXCEPTION
      'fraud_ban_pariwar_admin_emails: a claimed row never goes back to due (Story 6.22d DL10)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD.may_have_sent AND NOT NEW.may_have_sent THEN
    RAISE EXCEPTION
      'fraud_ban_pariwar_admin_emails: may_have_sent is set TRUE, never back (Story 6.22d DL10)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF NEW.aging_since IS DISTINCT FROM OLD.aging_since
     AND ((OLD.claimed_by_job IS DISTINCT FROM 'sweep:held' AND OLD.outcome <> 'due') OR NEW.aging_since < OLD.aging_since) THEN
    RAISE EXCEPTION
      'fraud_ban_pariwar_admin_emails: aging_since moves only forward, and only on the first claim of a due row or the re-claim of a parked row (Story 6.22d DL10)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;--> statement-breakpoint
DROP TRIGGER IF EXISTS fraud_ban_pariwar_admin_emails_guard_update ON fraud_ban_pariwar_admin_emails;--> statement-breakpoint
CREATE TRIGGER fraud_ban_pariwar_admin_emails_guard_update
  BEFORE UPDATE ON fraud_ban_pariwar_admin_emails
  FOR EACH ROW EXECUTE FUNCTION fraud_ban_pariwar_admin_emails_guard_update();--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "fraud_ban_pariwar_admin_emails_ban_idx" ON "fraud_ban_pariwar_admin_emails" USING btree ("ban_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "fraud_ban_pariwar_admin_emails_due_idx" ON "fraud_ban_pariwar_admin_emails" USING btree ("created_at") WHERE "outcome" = 'due';--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "fraud_ban_pariwar_admin_emails_attempting_idx" ON "fraud_ban_pariwar_admin_emails" USING btree ("aging_since", "claimed_at") WHERE "outcome" = 'attempting';
