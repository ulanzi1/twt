-- Migration 0270 — a bank date can answer a LAPSE, not only the joining fee (Story 6.39d, Task 2; DL3, DL4, DL5; AC1–AC4). After 0269. Rulings:
-- `2026-12-26-656` item 12 (*"The same as for the joining fee: the finance officer confirms the bank's date, and the member counts as paid."*) and
-- `2026-12-29-719` (Q1 A, Q2 A, Q3 A); author-commit `2026-12-29-718`.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED; no snapshot file.
--
-- ── Hand-supplements ─────────────────────────────────────────────────────────────────────────────────────────────────
--   1. `claim_fee_bank_dates.payment_kind` — `joining` (every row written before this migration, by the DEFAULT: 6.39a recorded nothing else) or
--      `renewal`. Still ONE live record per claim (0219's partial unique index is unchanged): for one date of death a claim needs only one of the two.
--   2. `claim_fee_bank_dates.grace_expired_event_id` — the lapse a renewal's record answers; set exactly for a renewal. ⛔ FK to `events_log` (the 0257
--      precedent): the writer reads the event under its lock.
--   3. `claim_membership_checks.lapse_date_source` — what the lapse half rests on: `recorded`, or `bank` (the bank's date lifted the lapse or moved its
--      day). NULL = a check from before this story; it needs ⛔ re-check. The CHECK that `bank` names an outcome and a record is written so that a NULL can
--      ⛔ pass it by making the comparison NULL.
--   4. ⭐ 0220's `claim_membership_checks_fee_submitted_coherence_check` is DROPPED and re-added: a member who joined by Submit may now carry a bank record,
--      for the LAPSE half only — so only a check that says what its lapse half rests on (F5). Its first two parts are unchanged.
--   5. BOTH guards REPLACED, or the new columns would be unguarded: `claim_fee_bank_dates_reject_mutation()` from 0219's body plus two lines,
--      `claim_membership_checks_reject_mutation()` from 0257's body plus one. The GRANTs are unchanged: no new column is updatable.

ALTER TABLE "claim_fee_bank_dates" ADD COLUMN "payment_kind" text DEFAULT 'joining' NOT NULL;--> statement-breakpoint
ALTER TABLE "claim_fee_bank_dates" ADD COLUMN "grace_expired_event_id" uuid;--> statement-breakpoint
-- ⚠ LOCKSTEP with `FEE_BANK_DATE_PAYMENT_KINDS` (schema/claim_fee_bank_dates.ts).
ALTER TABLE "claim_fee_bank_dates" ADD CONSTRAINT "claim_fee_bank_dates_payment_kind_check" CHECK ("payment_kind" IN ('joining', 'renewal'));--> statement-breakpoint
ALTER TABLE "claim_fee_bank_dates" ADD CONSTRAINT "claim_fee_bank_dates_renewal_coherence_check" CHECK (("payment_kind" = 'renewal') = ("grace_expired_event_id" IS NOT NULL));--> statement-breakpoint

-- The guard REPLACED: 0219's body, unchanged but for the two new columns.
-- ⚠ A later story that adds a column REPLACES this SAME function starting from THIS body.
CREATE OR REPLACE FUNCTION claim_fee_bank_dates_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.record_id IS DISTINCT FROM OLD.record_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.claim_case_id IS DISTINCT FROM OLD.claim_case_id
       OR NEW.deceased_member_id IS DISTINCT FROM OLD.deceased_member_id
       OR NEW.fee_receipt_id IS DISTINCT FROM OLD.fee_receipt_id
       OR NEW.payment_kind IS DISTINCT FROM OLD.payment_kind
       OR NEW.grace_expired_event_id IS DISTINCT FROM OLD.grace_expired_event_id
       OR NEW.bank_credit_date IS DISTINCT FROM OLD.bank_credit_date
       OR NEW.reason_code IS DISTINCT FROM OLD.reason_code
       OR NEW.decided_by_actor_id IS DISTINCT FROM OLD.decided_by_actor_id
       OR NEW.decided_by_display IS DISTINCT FROM OLD.decided_by_display
       OR NEW.decided_at IS DISTINCT FROM OLD.decided_at THEN
      RAISE EXCEPTION
        'claim_fee_bank_dates is append-only — only the supersession stamp and the RTBF scrub of the note may update a record (Story 6.39a DL1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'claim_fee_bank_dates is append-only — a record is never deleted; a new record supersedes it (Story 6.39a DL1)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint

ALTER TABLE "claim_membership_checks" ADD COLUMN "lapse_date_source" text;--> statement-breakpoint
-- ⚠ LOCKSTEP with `MEMBERSHIP_CHECK_LAPSE_DATE_SOURCES` (schema/claim_membership_checks.ts) and the contracts mirror.
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_lapse_date_source_check" CHECK ("lapse_date_source" IN ('recorded', 'bank'));--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_lapse_bank_coherence_check" CHECK (
	NOT COALESCE("lapse_date_source" = 'bank', false)
	OR ("lapse_outcome" IS NOT NULL AND "fee_bank_date_id" IS NOT NULL)
);--> statement-breakpoint
ALTER TABLE "claim_membership_checks" DROP CONSTRAINT "claim_membership_checks_fee_submitted_coherence_check";--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_fee_submitted_coherence_check" CHECK (
	(("fee_date_source" = 'submitted') = ("fee_receipt_id" IS NULL))
	AND (("fee_date_source" = 'submitted') = ("joining_submitted_event_id" IS NOT NULL))
	AND ("fee_date_source" <> 'submitted' OR "fee_bank_date_id" IS NULL OR "lapse_date_source" IS NOT NULL)
);--> statement-breakpoint

-- The guard REPLACED: 0257's body, unchanged but for the `lapse_date_source` line.
-- ⚠ A later story that adds a column REPLACES this SAME function starting from THIS body.
CREATE OR REPLACE FUNCTION claim_membership_checks_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.check_id IS DISTINCT FROM OLD.check_id
       OR NEW.claim_case_id IS DISTINCT FROM OLD.claim_case_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.deceased_member_id IS DISTINCT FROM OLD.deceased_member_id
       OR NEW.death_certificate_review_id IS DISTINCT FROM OLD.death_certificate_review_id
       OR NEW.fee_receipt_id IS DISTINCT FROM OLD.fee_receipt_id
       OR NEW.fee_outcome IS DISTINCT FROM OLD.fee_outcome
       OR NEW.fee_date_source IS DISTINCT FROM OLD.fee_date_source
       OR NEW.fee_bank_date_id IS DISTINCT FROM OLD.fee_bank_date_id
       OR NEW.joining_submitted_event_id IS DISTINCT FROM OLD.joining_submitted_event_id
       OR NEW.joining_wait_outcome IS DISTINCT FROM OLD.joining_wait_outcome
       OR NEW.joining_wait_days IS DISTINCT FROM OLD.joining_wait_days
       OR NEW.lock_in_entered_event_id IS DISTINCT FROM OLD.lock_in_entered_event_id
       OR NEW.lapse_outcome IS DISTINCT FROM OLD.lapse_outcome
       OR NEW.grace_expired_event_id IS DISTINCT FROM OLD.grace_expired_event_id
       OR NEW.lapse_date_source IS DISTINCT FROM OLD.lapse_date_source
       OR NEW.identity_required IS DISTINCT FROM OLD.identity_required
       OR NEW.identity_outcome IS DISTINCT FROM OLD.identity_outcome
       OR NEW.identity_reason IS DISTINCT FROM OLD.identity_reason
       OR NEW.decided_by_actor_id IS DISTINCT FROM OLD.decided_by_actor_id
       OR NEW.decided_by_display IS DISTINCT FROM OLD.decided_by_display
       OR NEW.decided_at IS DISTINCT FROM OLD.decided_at THEN
      RAISE EXCEPTION
        'claim_membership_checks is append-only — only the supersession stamp and the RTBF scrub of the note may update a check (Story 6.39 DL1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'claim_membership_checks is append-only — a check is never deleted; a re-check supersedes it (Story 6.39 DL1)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
