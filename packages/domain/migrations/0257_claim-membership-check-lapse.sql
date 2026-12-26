-- Migration 0257 — `claim_membership_checks` records the LAPSE half of the membership check (Story 6.39c, Task 2.1; DL2; AC2). After 0224 (Story
-- 6.39b), which is the template. Rulings: `2026-12-25-644` F1 A (no lapsed member's family is helped, except by a trustee's exception),
-- `2026-12-25-642` Q6 B limit 4 (*"died within 90 days of the lapse"*), `2026-12-26-656` Q1; author-commit `2026-12-26-654`.
--
-- A check now stores, beside the fee and the wait, whether the membership had lapsed on the day of death, whether that death came within 90 days
-- of the lapse, and the `member.grace_expired` event the lapse was read from. ⛔ Dates: the row stores outcomes and the ids they came from.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED; no snapshot file.
--
-- ── Hand-supplements ─────────────────────────────────────────────────────────────────────────────────────────────────
--   1. Two NULLABLE columns. NULL outcome = a check recorded before this story: the gate answers `lapse_not_checked` (fail CLOSED — DL4).
--      ⛔ DEFAULT: a default that passes would be fail-open.
--   2. `grace_expired_event_id` — ⛔ FK to `events_log` (the `lock_in_entered_event_id` precedent, 0224): the writer re-reads the event under its lock.
--   3. The outcome CHECK (LOCKSTEP with `MEMBERSHIP_CHECK_LAPSE_OUTCOMES` and the contracts mirror).
--   4. The coherence CHECK — an event is named exactly when the outcome is a lapse. `COALESCE(…, false)`: without it a NULL outcome beside an event id
--      would make the comparison NULL, and a CHECK passes on NULL.
--   5. The guard `claim_membership_checks_reject_mutation()` REPLACED, copied WHOLE from **0224's body** with TWO lines added. The GRANT is unchanged.

ALTER TABLE "claim_membership_checks" ADD COLUMN "lapse_outcome" text;--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD COLUMN "grace_expired_event_id" uuid;--> statement-breakpoint
-- ⚠ LOCKSTEP with `MEMBERSHIP_CHECK_LAPSE_OUTCOMES` (schema/claim_membership_checks.ts) and the contracts mirror.
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_lapse_outcome_check" CHECK ("lapse_outcome" IN ('not_lapsed', 'lapsed_within_90_days', 'lapsed_over_90_days'));--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_lapse_coherence_check" CHECK (
	("grace_expired_event_id" IS NOT NULL) = COALESCE("lapse_outcome" IN ('lapsed_within_90_days', 'lapsed_over_90_days'), false)
);--> statement-breakpoint

-- The guard REPLACED: 0224's body, unchanged but for the two lapse lines.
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
