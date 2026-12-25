-- Migration 0250 — the text when a claim is closed because the member was found ALIVE (Story 6.22f, Task 3.1; DL5 A;
-- Trustee-ratified `2026-11-21-478` Q8 (a) A; author-commit `2026-12-25-635`).
--
-- `claim_suspicion_notices` (0151 / 0155) carries it as a FOURTH purpose, `closed_member_alive`: once per claim, EVER (the existing
-- UNIQUE), the same outcomes, the same finished-row trigger, the same grants and RLS. ⛔ New column, ⛔ new table, ⛔ new outcome.
--   · the purpose CHECK gains the value;
--   · BOTH `detail` grammars gain ONE re-check reason, `exhausted:recheck_not_closed_by_fraud_finding` (an in-flight row whose claim is
--     ⛔ closed by its own fraud finding any more). They must stay EXACTLY `SUSPICION_NOTICE_DETAIL_PATTERN` (a spec pins the two equal).
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline): the drizzle snapshot is frozen at 0020. HAND-AUTHORED; no snapshot file.
-- Widening only: every existing row satisfies the three new CHECKs.

ALTER TABLE "claim_suspicion_notices" DROP CONSTRAINT "claim_suspicion_notices_purpose_check";--> statement-breakpoint
ALTER TABLE "claim_suspicion_notices" ADD CONSTRAINT "claim_suspicion_notices_purpose_check" CHECK ("purpose" IN ('suspicion_refusal', 'closed_after_appeal', 'refusal_appeal_notice', 'closed_member_alive'));--> statement-breakpoint
ALTER TABLE "claim_suspicion_notices" DROP CONSTRAINT "claim_suspicion_notices_detail_vocabulary_check";--> statement-breakpoint
ALTER TABLE "claim_suspicion_notices" ADD CONSTRAINT "claim_suspicion_notices_detail_vocabulary_check" CHECK ("detail" IS NULL OR "detail" ~ '^(?!.*[0-9]{7})(exhausted:(attempting_three_days|recheck_(not_standing|not_closed_by_appeal|not_closed_by_fraud_finding|appeal_(time_limit_passed|open|upheld_final)))|no_target:(not_effective|no_contact_record|no_sendable_number|closed_no_determination)|excluded:claimant_discarded_version|name:(none|erased|unresolvable)|decrypt_failed:(kyc|tier1)|hash_failed:tier1|config_unavailable:secret_manager|config:(dlt_template_id_missing|helpline_number_missing|sms_gateway_unconfigured|sms_messaging_unavailable|secret_manager_[A-Za-z0-9_]{1,64})|(invalid_number|carrier_reject|rate_limited|api_unavailable|dlt_template_not_approved|auth|unknown):[A-Za-z0-9_.-]{1,64})$');--> statement-breakpoint
ALTER TABLE "claim_suspicion_notices" DROP CONSTRAINT "claim_suspicion_notices_first_detail_vocabulary_check";--> statement-breakpoint
ALTER TABLE "claim_suspicion_notices" ADD CONSTRAINT "claim_suspicion_notices_first_detail_vocabulary_check" CHECK ("first_detail" IS NULL OR "first_detail" ~ '^(?!.*[0-9]{7})(exhausted:(attempting_three_days|recheck_(not_standing|not_closed_by_appeal|not_closed_by_fraud_finding|appeal_(time_limit_passed|open|upheld_final)))|no_target:(not_effective|no_contact_record|no_sendable_number|closed_no_determination)|excluded:claimant_discarded_version|name:(none|erased|unresolvable)|decrypt_failed:(kyc|tier1)|hash_failed:tier1|config_unavailable:secret_manager|config:(dlt_template_id_missing|helpline_number_missing|sms_gateway_unconfigured|sms_messaging_unavailable|secret_manager_[A-Za-z0-9_]{1,64})|(invalid_number|carrier_reject|rate_limited|api_unavailable|dlt_template_not_approved|auth|unknown):[A-Za-z0-9_.-]{1,64})$');
