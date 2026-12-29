-- Migration 0266 — the ANSWER NOTICE record and the CRQID kind `an` (Story 6.42, Tasks 2 and 4; AC3, AC11; `2026-12-28-699` Q1 A / Q2 A,
-- `2026-12-29-711` DL9, DL13). Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot).
--
-- ⭐ (1) `claim_answer_notices` — ONE row per (claim, ANSWER), EVER: the text that says there is an answer on a request for support. An answer is one
-- event of the claim's stream, named by its `event_version`. 0151's and 0155's shape in ONE file (the give-up anchor, the hold park, the `detail`
-- grammar, the frozen finished row, the column-narrowed grants), ⛔ their table: that one is once per (claim, purpose).
-- ⭐ THE DEDUP IS THIS TABLE — UNIQUE `(pariwar_id, claim_case_id, answer_event_version)` + the insert under the claim-row lock.
-- ⚠ `recipient_number_hash` is a KEYED HASH. ⛔ No number and ⛔ no name is ever stored here. `twt_app`: SELECT / INSERT / UPDATE. ⛔ No DELETE.
-- ⚠ LOCKSTEP: `ANSWER_NOTICE_OUTCOMES` and `ANSWER_NOTICE_DETAIL_PATTERN` (schema/claim_answer_notices.ts); 'sweep:held' is `ANSWER_NOTICE_PARKED_BY`.
-- ⭐ (2) the CRQID kind `an`, in both lists. ⚠ LOCKSTEP with `SMS_CORRELATION_KINDS` / `SMS_CORRELATION_ID_PATTERN` and `SMS_SEND_KINDS`. Written from
-- 0265's lists (the newest): every existing kind stays.

CREATE TABLE "claim_answer_notices" (
	"notice_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"claim_case_id" uuid NOT NULL,
	"answer_event_version" bigint NOT NULL,
	"outcome" text NOT NULL,
	"recipient_version_id" uuid,
	"recipient_number_hash" text,
	"provider_message_id" text,
	"detail" text,
	"first_detail" text,
	"attempt_count" integer DEFAULT 1 NOT NULL,
	"claimed_at" timestamp with time zone,
	"claimed_by_job" text,
	"aging_since" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"parked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_claim_case_fk" FOREIGN KEY ("pariwar_id", "claim_case_id") REFERENCES "public"."claims"("pariwar_id", "claim_case_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_recipient_version_id_fk" FOREIGN KEY ("recipient_version_id") REFERENCES "public"."member_nominee_versions"("version_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_answer_event_version_check" CHECK ("answer_event_version" >= 1);--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_outcome_check" CHECK ("outcome" IN ('attempting', 'accepted', 'rejected_invalid_number', 'rejected_unreachable', 'no_target', 'error', 'skipped_superseded', 'recorded'));--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_attempt_count_check" CHECK ("attempt_count" >= 1);--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_attempting_claimed_check" CHECK ("outcome" <> 'attempting' OR ("claimed_at" IS NOT NULL AND "claimed_by_job" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_parked_check" CHECK ("outcome" <> 'attempting' OR (("claimed_by_job" = 'sweep:held') = ("parked_at" IS NOT NULL)));--> statement-breakpoint
-- The length CHECKs are named BEFORE the grammar ones (PG evaluates CHECKs in name order).
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_detail_length_check" CHECK ("detail" IS NULL OR char_length("detail") <= 200);--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_first_detail_length_check" CHECK ("first_detail" IS NULL OR char_length("first_detail") <= 200);--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_detail_vocabulary_check" CHECK ("detail" IS NULL OR "detail" ~ '^(?!.*[0-9]{7})(exhausted:(attempting_three_days|recheck_(claim_closed|approval_withdrawn|not_an_answer|no_contact_record|agreement_not_live|claimant_not_authorised))|skipped:(claim_closed|approval_withdrawn|suspicion_refusal)|no_target:(no_contact_record|agreement_not_live|claimant_not_authorised|no_sendable_number)|name:(none|erased|unresolvable)|decrypt_failed:(kyc|tier1)|hash_failed:tier1|config_unavailable:secret_manager|config:(dlt_template_id_missing|helpline_number_missing|sms_gateway_unconfigured|sms_messaging_unavailable|secret_manager_[A-Za-z0-9_]{1,64})|(invalid_number|carrier_reject|rate_limited|api_unavailable|dlt_template_not_approved|auth|unknown):[A-Za-z0-9_.-]{1,64})$');--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ADD CONSTRAINT "claim_answer_notices_first_detail_vocabulary_check" CHECK ("first_detail" IS NULL OR "first_detail" ~ '^(?!.*[0-9]{7})(exhausted:(attempting_three_days|recheck_(claim_closed|approval_withdrawn|not_an_answer|no_contact_record|agreement_not_live|claimant_not_authorised))|skipped:(claim_closed|approval_withdrawn|suspicion_refusal)|no_target:(no_contact_record|agreement_not_live|claimant_not_authorised|no_sendable_number)|name:(none|erased|unresolvable)|decrypt_failed:(kyc|tier1)|hash_failed:tier1|config_unavailable:secret_manager|config:(dlt_template_id_missing|helpline_number_missing|sms_gateway_unconfigured|sms_messaging_unavailable|secret_manager_[A-Za-z0-9_]{1,64})|(invalid_number|carrier_reject|rate_limited|api_unavailable|dlt_template_not_approved|auth|unknown):[A-Za-z0-9_.-]{1,64})$');--> statement-breakpoint
-- INSERT and UPDATE are column-narrowed to the writers' columns: the notice's IDENTITY and `created_at` are ⛔ never rewritten.
GRANT SELECT ON "claim_answer_notices" TO twt_app;--> statement-breakpoint
GRANT INSERT ("pariwar_id", "claim_case_id", "answer_event_version", "outcome", "detail", "claimed_at", "claimed_by_job") ON "claim_answer_notices" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("outcome", "provider_message_id", "detail", "first_detail", "recipient_version_id", "recipient_number_hash", "attempt_count", "claimed_at", "claimed_by_job", "aging_since", "parked_at", "updated_at") ON "claim_answer_notices" TO twt_app;--> statement-breakpoint
ALTER TABLE "claim_answer_notices" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_answer_notices" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "claim_answer_notices_tenant_isolation_select" ON "claim_answer_notices" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_answer_notices_tenant_isolation_insert" ON "claim_answer_notices" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_answer_notices_tenant_isolation_update" ON "claim_answer_notices" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- ⭐ THE dedup key — ONCE per answer, EVER.
CREATE UNIQUE INDEX "claim_answer_notices_claim_answer_uq" ON "claim_answer_notices" USING btree ("pariwar_id", "claim_case_id", "answer_event_version");--> statement-breakpoint
-- The exhausted-row finaliser's cross-tenant scan.
CREATE INDEX "claim_answer_notices_attempting_idx" ON "claim_answer_notices" USING btree ("aging_since", "claimed_at") WHERE "outcome" = 'attempting';--> statement-breakpoint

CREATE FUNCTION claim_answer_notices_guard_update()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF OLD.outcome <> 'attempting' THEN
    RAISE EXCEPTION
      'claim_answer_notices: a finished row (%) is never updated — once per answer, ever (Story 6.42)', OLD.outcome
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  -- The give-up's anchor moves ONLY forward, and ONLY when a PARKED row is RE-CLAIMED (the same statement clears `parked_at` and ⛔ finishes it).
  IF NEW.aging_since IS DISTINCT FROM OLD.aging_since
     AND (OLD.claimed_by_job IS DISTINCT FROM 'sweep:held'
          OR NEW.aging_since < OLD.aging_since
          OR NEW.outcome IS DISTINCT FROM 'attempting'
          OR NEW.parked_at IS NOT NULL) THEN
    RAISE EXCEPTION
      'claim_answer_notices: aging_since moves only forward, and only on the re-claim of a parked row (Story 6.42)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER claim_answer_notices_guard_update
  BEFORE UPDATE ON claim_answer_notices
  FOR EACH ROW EXECUTE FUNCTION claim_answer_notices_guard_update();--> statement-breakpoint

-- ── (2) the CRQID kind `an` ──────────────────────────────────────────────────────────────────────────────────────────────
ALTER TABLE "sms_delivery_report_inbox" DROP CONSTRAINT "sms_delivery_report_inbox_crqid_check";--> statement-breakpoint
ALTER TABLE "sms_delivery_report_inbox" ADD CONSTRAINT "sms_delivery_report_inbox_crqid_check" CHECK ("crqid" IS NULL OR "crqid" ~ '^(cr|ce|sn|pm|as|fw|rd|an|ot)[0-9a-f]{32}$');--> statement-breakpoint
ALTER TABLE "sms_send_deliveries" DROP CONSTRAINT "sms_send_deliveries_send_kind_check";--> statement-breakpoint
ALTER TABLE "sms_send_deliveries" ADD CONSTRAINT "sms_send_deliveries_send_kind_check" CHECK ("send_kind" IN ('cr', 'ce', 'sn', 'pm', 'as', 'fw', 'rd', 'an'));
