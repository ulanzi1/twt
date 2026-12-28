-- Migration 0265 — a field worker's REGISTRATION DRAFTS (Story 13.9 Part 1, Task 1; decisions `2026-11-27-516`, `-522`, `2026-12-26-661`,
-- `2026-12-29-709`, `2026-12-29-710`). Hand-authored — ⛔ never regenerate. `0264` belongs to branch 7-21: the journal `when` sits above it.
--
-- FOUR new tables, one widened table, one new SMS kind, one narrow grant:
--   (1) `registration_drafts` — what a worker typed for a person who is NOT a member. One live row per (Pariwar, number) (I7). Contents are
--       Tier-1 ciphertext of the class `registration_draft` with `rowKey = draft_id`. Really DELETED (I10): refused, submitted, erased, purged.
--   (2) `registration_draft_sms_sends` — the OUTBOX of the one text (0202's shape; at most once). ⛔ FK to the draft: a draft's deletion must not
--       fail, and a text's delivery report must still find its row (TR7).
--   (3) `registration_draft_refusals` — what is kept of a "This wasn't me" (I19): the typed name and the number, until the draft's own day 30.
--   (4) `member_attribution_disowned` — ids only: this recorded code was disowned (I20). `member_attribution` itself is never changed (F8).
--   (5) `field_worker_notices` admits ONE new kind, `registration_not_recognised`: one district, no request, the draft's id.
--   (6) the CRQID kind `rd`. ⚠ LOCKSTEP with `SMS_CORRELATION_KINDS` / `SMS_CORRELATION_ID_PATTERN` and `SMS_SEND_KINDS`.
--   (7) `twt_service` may read a worker's NAME: the text names the worker, and 0200 granted `field_workers` to `twt_app` alone (F28).
--
-- ⭐ GRANTS TO `twt_service` ARE PART OF THE FEATURE. BYPASSRLS waives policies, ⛔ grants; dev and CI connect as a superuser, so a missing one is
-- red only in production (F29). A row lock needs UPDATE on SOME column (`partner-form.ts`: 42501 on every production tick) — hence
-- `UPDATE (updated_at)` on the drafts. The jobs' specs run under a role holding exactly these.
-- Statement order: CREATE → CHECKs → FKs → GRANT → ENABLE → FORCE → POLICY → indexes → trigger (0202).

-- ── (1) the drafts ───────────────────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "registration_drafts" (
	"draft_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"field_worker_id" uuid NOT NULL,
	"mobile_ciphertext" text NOT NULL,
	"mobile_blind_index" text NOT NULL,
	"person_name_ciphertext" text,
	"details_ciphertext" text,
	"workplace_ciphertext" text,
	"designation_ciphertext" text,
	"nominees_ciphertext" text,
	"started_at" timestamp with time zone NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"accepted_member_id" uuid,
	"stopped_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "registration_drafts_pariwar_mobile_uq" UNIQUE("pariwar_id","mobile_blind_index")
);--> statement-breakpoint
-- `-516` Q2 A: 30 days from the start, whatever happens since (I8). In HOURS: `interval '30 days'` follows the session's time zone.
ALTER TABLE "registration_drafts" ADD CONSTRAINT "registration_drafts_expires_check" CHECK ("expires_at" = "started_at" + interval '720 hours');--> statement-breakpoint
ALTER TABLE "registration_drafts" ADD CONSTRAINT "registration_drafts_accepted_pair" CHECK (("accepted_at" IS NULL) = ("accepted_member_id" IS NULL));--> statement-breakpoint
-- A stopped row is BARE: no name, no contents, never accepted (QE6).
ALTER TABLE "registration_drafts" ADD CONSTRAINT "registration_drafts_stopped_bare_check" CHECK ("stopped_at" IS NULL OR ("accepted_at" IS NULL AND "person_name_ciphertext" IS NULL AND "details_ciphertext" IS NULL AND "workplace_ciphertext" IS NULL AND "designation_ciphertext" IS NULL AND "nominees_ciphertext" IS NULL));--> statement-breakpoint
ALTER TABLE "registration_drafts" ADD CONSTRAINT "registration_drafts_live_named_check" CHECK ("stopped_at" IS NOT NULL OR "person_name_ciphertext" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "registration_drafts" ADD CONSTRAINT "registration_drafts_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registration_drafts" ADD CONSTRAINT "registration_drafts_accepted_member_fk" FOREIGN KEY ("accepted_member_id") REFERENCES "public"."members"("member_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
GRANT SELECT, INSERT, DELETE ON "registration_drafts" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("person_name_ciphertext", "details_ciphertext", "workplace_ciphertext", "designation_ciphertext", "nominees_ciphertext", "accepted_at", "accepted_member_id", "stopped_at", "updated_at") ON "registration_drafts" TO twt_app;--> statement-breakpoint
-- The jobs login: the purge and the text's re-read (a row lock — see above).
GRANT SELECT, DELETE ON "registration_drafts" TO twt_service;--> statement-breakpoint
GRANT UPDATE ("updated_at") ON "registration_drafts" TO twt_service;--> statement-breakpoint
ALTER TABLE "registration_drafts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "registration_drafts" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "registration_drafts_tenant_isolation_select" ON "registration_drafts" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_drafts_tenant_isolation_insert" ON "registration_drafts" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_drafts_tenant_isolation_update" ON "registration_drafts" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_drafts_tenant_isolation_delete" ON "registration_drafts" AS PERMISSIVE FOR DELETE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- The worker's own list (newest first) and the hourly job.
CREATE INDEX "registration_drafts_worker_idx" ON "registration_drafts" USING btree ("pariwar_id", "field_worker_id", "started_at" DESC, "draft_id" DESC);--> statement-breakpoint
CREATE INDEX "registration_drafts_expires_at_idx" ON "registration_drafts" USING btree ("expires_at");--> statement-breakpoint
CREATE FUNCTION registration_drafts_guard_update()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.draft_id IS DISTINCT FROM OLD.draft_id
     OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
     OR NEW.field_worker_id IS DISTINCT FROM OLD.field_worker_id
     OR NEW.mobile_ciphertext IS DISTINCT FROM OLD.mobile_ciphertext
     OR NEW.mobile_blind_index IS DISTINCT FROM OLD.mobile_blind_index
     OR NEW.started_at IS DISTINCT FROM OLD.started_at
     OR NEW.expires_at IS DISTINCT FROM OLD.expires_at THEN
    RAISE EXCEPTION
      'registration_drafts: the worker, the number and the dates are never changed (Story 13.9, I8)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  -- From Continue on the draft is the person's: nothing but `updated_at` moves (QE5 A). It is deleted, never edited or stopped.
  IF OLD.accepted_at IS NOT NULL
     AND (to_jsonb(NEW) - 'updated_at') IS DISTINCT FROM (to_jsonb(OLD) - 'updated_at') THEN
    RAISE EXCEPTION
      'registration_drafts: an accepted draft is never changed (Story 13.9, QE5)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER registration_drafts_guard_update
  BEFORE UPDATE ON registration_drafts
  FOR EACH ROW EXECUTE FUNCTION registration_drafts_guard_update();--> statement-breakpoint

-- ── (2) the text's outbox — 0202's shape ─────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "registration_draft_sms_sends" (
	"send_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"draft_id" uuid NOT NULL,
	"field_worker_id" uuid NOT NULL,
	"started_audit_id" uuid NOT NULL,
	"outcome" text DEFAULT 'due' NOT NULL,
	"detail" text,
	"provider_message_id" text,
	"claim_token" text,
	"locale" text,
	"attempt_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "registration_draft_sms_sends_draft_uq" UNIQUE("draft_id")
);--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- ⚠ LOCKSTEP with `REGISTRATION_DRAFT_SMS_OUTCOMES`.
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_outcome_check" CHECK ("outcome" IN ('due', 'attempting', 'accepted', 'rejected_invalid_number', 'rejected_unreachable', 'skipped_draft_gone', 'error'));--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_locale_check" CHECK ("locale" IN ('hi', 'en'));--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_attempt_count_check" CHECK ("attempt_count" >= 0);--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_claim_token_check" CHECK ("claim_token" IS NULL OR char_length("claim_token") BETWEEN 1 AND 200);--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_attempting_token_check" CHECK ("outcome" <> 'attempting' OR "claim_token" IS NOT NULL);--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_accepted_provider_id_check" CHECK ("outcome" <> 'accepted' OR "provider_message_id" IS NOT NULL);--> statement-breakpoint
-- The length CHECK is named BEFORE the grammar one (PG evaluates CHECKs in name order).
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_detail_length_check" CHECK ("detail" IS NULL OR char_length("detail") <= 200);--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ADD CONSTRAINT "registration_draft_sms_sends_detail_vocabulary_check" CHECK ("detail" IS NULL OR "detail" ~ '^(?!.*[0-9]{6})(exhausted:(expired|attempts|outcome_unknown(:(api_unavailable|unknown):[A-Za-z0-9_.-]{1,64})?)|config:[A-Za-z0-9_.-]{1,64}|config_unavailable:secret_manager|name_too_long|no_worker|identity_unreadable:(envelope|key_rejected|authentication)|api_unavailable:(kms|audit|db)|(rate_limited|invalid_number|carrier_reject|auth|dlt_template_not_approved|unknown):[A-Za-z0-9_.-]{1,64})$');--> statement-breakpoint
GRANT SELECT ON "registration_draft_sms_sends" TO twt_app;--> statement-breakpoint
GRANT INSERT ("pariwar_id", "draft_id", "field_worker_id", "started_audit_id") ON "registration_draft_sms_sends" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "registration_draft_sms_sends" TO twt_service;--> statement-breakpoint
GRANT UPDATE ("outcome", "detail", "provider_message_id", "claim_token", "locale", "attempt_count", "updated_at") ON "registration_draft_sms_sends" TO twt_service;--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "registration_draft_sms_sends" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "registration_draft_sms_sends_tenant_isolation_select" ON "registration_draft_sms_sends" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_draft_sms_sends_tenant_isolation_insert" ON "registration_draft_sms_sends" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "registration_draft_sms_sends_open_idx" ON "registration_draft_sms_sends" USING btree ("updated_at", "send_id") WHERE "outcome" IN ('due', 'attempting');--> statement-breakpoint
-- The daily cap: drafts started by a worker in 24 hours, counted here so ending a draft does not reset it (QE7).
CREATE INDEX "registration_draft_sms_sends_worker_idx" ON "registration_draft_sms_sends" USING btree ("pariwar_id", "field_worker_id", "created_at");--> statement-breakpoint
CREATE FUNCTION registration_draft_sms_sends_guard_update()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.outcome NOT IN ('due', 'attempting') THEN
    RAISE EXCEPTION
      'registration_draft_sms_sends: a finished row (%) is never updated — at most one text per draft (Story 13.9, I9)', OLD.outcome
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF NEW.send_id IS DISTINCT FROM OLD.send_id
     OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
     OR NEW.draft_id IS DISTINCT FROM OLD.draft_id
     OR NEW.field_worker_id IS DISTINCT FROM OLD.field_worker_id
     OR NEW.started_audit_id IS DISTINCT FROM OLD.started_audit_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION
      'registration_draft_sms_sends: an identity column is never changed (Story 13.9)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD.outcome = 'due' AND NEW.outcome NOT IN ('attempting', 'error') THEN
    RAISE EXCEPTION
      'registration_draft_sms_sends: a due row moves only to attempting or error (Story 13.9)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD.outcome = 'attempting' AND NEW.outcome = 'attempting' THEN
    RAISE EXCEPTION
      'registration_draft_sms_sends: a held row is never re-claimed (Story 13.9)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER registration_draft_sms_sends_guard_update
  BEFORE UPDATE ON registration_draft_sms_sends
  FOR EACH ROW EXECUTE FUNCTION registration_draft_sms_sends_guard_update();--> statement-breakpoint

-- ── (3) what is kept of a refusal ────────────────────────────────────────────────────────────────────────────────────────
-- The two ciphertexts are COPIED from the draft: same class, same `rowKey` (`draft_id`). The PK allows one refusal per draft.
CREATE TABLE "registration_draft_refusals" (
	"draft_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"field_worker_id" uuid NOT NULL,
	"person_name_ciphertext" text,
	"mobile_ciphertext" text NOT NULL,
	"mobile_blind_index" text NOT NULL,
	"delete_after" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
ALTER TABLE "registration_draft_refusals" ADD CONSTRAINT "registration_draft_refusals_worker_fk" FOREIGN KEY ("pariwar_id", "field_worker_id") REFERENCES "public"."field_workers"("pariwar_id", "field_worker_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- ⛔ UPDATE for anyone. DELETE: erasure (`twt_app`) and the hourly job (`twt_service`).
GRANT SELECT, INSERT, DELETE ON "registration_draft_refusals" TO twt_app;--> statement-breakpoint
GRANT SELECT, DELETE ON "registration_draft_refusals" TO twt_service;--> statement-breakpoint
ALTER TABLE "registration_draft_refusals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "registration_draft_refusals" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "registration_draft_refusals_tenant_isolation_select" ON "registration_draft_refusals" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_draft_refusals_tenant_isolation_insert" ON "registration_draft_refusals" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "registration_draft_refusals_tenant_isolation_delete" ON "registration_draft_refusals" AS PERMISSIVE FOR DELETE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "registration_draft_refusals_delete_after_idx" ON "registration_draft_refusals" USING btree ("delete_after");--> statement-breakpoint
CREATE INDEX "registration_draft_refusals_mobile_idx" ON "registration_draft_refusals" USING btree ("pariwar_id", "mobile_blind_index");--> statement-breakpoint

-- ── (4) the disowned mark (I20) ──────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "member_attribution_disowned" (
	"attribution_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"disowned_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
-- CASCADE as `member_attribution` itself has it from `members`.
ALTER TABLE "member_attribution_disowned" ADD CONSTRAINT "member_attribution_disowned_attribution_fk" FOREIGN KEY ("attribution_id") REFERENCES "public"."member_attribution"("attribution_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- INSERT-ONLY. `disowned_at` is the database's clock.
GRANT SELECT ON "member_attribution_disowned" TO twt_app;--> statement-breakpoint
GRANT INSERT ("attribution_id", "pariwar_id") ON "member_attribution_disowned" TO twt_app;--> statement-breakpoint
ALTER TABLE "member_attribution_disowned" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "member_attribution_disowned" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "member_attribution_disowned_tenant_isolation_select" ON "member_attribution_disowned" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_attribution_disowned_tenant_isolation_insert" ON "member_attribution_disowned" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

-- ── (5) the officers' eighth notice ──────────────────────────────────────────────────────────────────────────────────────
-- ⛔ A name or a number on it (I12, I19): the draft's id, by which the officer's one press finds the refusal's record. ⛔ FK: the draft is gone.
-- Its update guard (0205) compares the whole row but `seen_at`, so the new column is frozen with no change to it.
ALTER TABLE "field_worker_notices" ADD COLUMN "draft_id" uuid;--> statement-breakpoint
ALTER TABLE "field_worker_notices" DROP CONSTRAINT "field_worker_notices_kind_check";--> statement-breakpoint
ALTER TABLE "field_worker_notices" ADD CONSTRAINT "field_worker_notices_kind_check" CHECK ("kind" IN ('move_request_opened', 'move_request_accepted', 'move_request_refused', 'move_request_refused_admin', 'move_request_escalated', 'move_request_superseded', 'moved_by_pariwar_admin', 'registration_not_recognised'));--> statement-breakpoint
ALTER TABLE "field_worker_notices" DROP CONSTRAINT "field_worker_notices_request_pair";--> statement-breakpoint
ALTER TABLE "field_worker_notices" ADD CONSTRAINT "field_worker_notices_request_pair" CHECK (CASE WHEN "kind" = 'registration_not_recognised' THEN "move_request_id" IS NULL ELSE "kind" = 'moved_by_pariwar_admin' OR "move_request_id" IS NOT NULL END);--> statement-breakpoint
ALTER TABLE "field_worker_notices" ADD CONSTRAINT "field_worker_notices_draft_pair" CHECK (("kind" = 'registration_not_recognised') = ("draft_id" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "field_worker_notices" DROP CONSTRAINT "field_worker_notices_districts_check";--> statement-breakpoint
ALTER TABLE "field_worker_notices" ADD CONSTRAINT "field_worker_notices_districts_check" CHECK (length(btrim("from_district")) > 0 AND length(btrim("to_district")) > 0 AND ("from_district" = "to_district") = ("kind" = 'registration_not_recognised'));--> statement-breakpoint
GRANT INSERT ("draft_id") ON "field_worker_notices" TO twt_app;--> statement-breakpoint

-- ── (6) the CRQID kind `rd` ──────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE "sms_delivery_report_inbox" DROP CONSTRAINT "sms_delivery_report_inbox_crqid_check";--> statement-breakpoint
ALTER TABLE "sms_delivery_report_inbox" ADD CONSTRAINT "sms_delivery_report_inbox_crqid_check" CHECK ("crqid" IS NULL OR "crqid" ~ '^(cr|ce|sn|pm|as|fw|rd|ot)[0-9a-f]{32}$');--> statement-breakpoint
ALTER TABLE "sms_send_deliveries" DROP CONSTRAINT "sms_send_deliveries_send_kind_check";--> statement-breakpoint
ALTER TABLE "sms_send_deliveries" ADD CONSTRAINT "sms_send_deliveries_send_kind_check" CHECK ("send_kind" IN ('cr', 'ce', 'sn', 'pm', 'as', 'fw', 'rd'));--> statement-breakpoint

-- ── (7) the worker's name, for the text ──────────────────────────────────────────────────────────────────────────────────
-- THREE columns: ⛔ the worker's mobile, ⛔ the state (QE9: the sweep does not look at it).
GRANT SELECT ("pariwar_id", "field_worker_id", "name_ciphertext") ON "field_workers" TO twt_service;
