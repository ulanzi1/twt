-- Migration 0224 — `claim_membership_checks` records the JOINING-WAIT half of the membership check (Story 6.39b, Task 1;
-- DL1; AC1). After 0220 (Story 3.17), which is the template. Rulings: `2026-11-28-527` Q1 A (the wait applies to claims —
-- the system compares the date of death with the end of the person's wait, staff record it, no drive opens), Q2 A (covered
-- from the day after the wait — 15 full days after the day of joining); author-commit `2026-12-01-535` items 1, 4, 5.
--
-- A check now stores, beside the fee outcome, whether the death fell within the member's joining wait, the wait's length in
-- days (the member's own `lock_in_days_at_join`, fixed when they joined — `-535` item 5) and the `member.lock_in_entered`
-- event it was read from. ⛔ Dates — the row stores outcomes and the ids they were computed from (6.39 DL1).
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline): the drizzle snapshot is frozen at 0020. HAND-AUTHORED.
--
-- ── Hand-supplements ─────────────────────────────────────────────────────────────────────────────────────────────────
--   1. Three NULLABLE columns. NULL = a check recorded before this story; the gate answers `wait_not_checked` for it (fail
--      CLOSED — DL6). ⛔ DEFAULT: a default that passes would be fail-open (6.39b N4).
--   2. `lock_in_entered_event_id` — ⛔ FK to `events_log` (the `joining_submitted_event_id` precedent, 0220 item 2): the
--      persist re-reads the event under its existing lock instead.
--   3. The outcome CHECK (LOCKSTEP with `MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES` and the contracts mirror) and a positive
--      length CHECK.
--   4. An all-or-nothing coherence CHECK — the three set together or not at all (every existing row: all NULL).
--   5. 6.39b N5 made structural: a fee outcome that blocks the drive (`after_death`, `same_day` — the joining day is on or after
--      the death) can never sit beside `wait_completed` (the wait starts on that same day, so the death is within it).
--   6. ⭐ TR14 — the guard `claim_membership_checks_reject_mutation()` REPLACED, copied WHOLE from **0220's body** with THREE
--      lines added. The GRANT is unchanged — the new columns are not updatable.

ALTER TABLE "claim_membership_checks" ADD COLUMN "joining_wait_outcome" text;--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD COLUMN "joining_wait_days" smallint;--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD COLUMN "lock_in_entered_event_id" uuid;--> statement-breakpoint
-- ⚠ LOCKSTEP with `MEMBERSHIP_CHECK_JOINING_WAIT_OUTCOMES` (schema/claim_membership_checks.ts) and the contracts mirror.
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_joining_wait_outcome_check" CHECK ("joining_wait_outcome" IN ('wait_completed', 'within_wait'));--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_joining_wait_days_check" CHECK ("joining_wait_days" > 0);--> statement-breakpoint
-- All three, or none (none = a check recorded before Story 6.39b).
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_joining_wait_coherence_check" CHECK (
	("joining_wait_outcome" IS NULL) = ("joining_wait_days" IS NULL)
	AND ("joining_wait_outcome" IS NULL) = ("lock_in_entered_event_id" IS NULL)
);--> statement-breakpoint
-- 6.39b N5 — a blocking fee outcome means the joining day is on or after the death: the death is within the wait.
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_joining_wait_fee_check" CHECK (
	NOT ("fee_outcome" IN ('after_death', 'same_day') AND "joining_wait_outcome" = 'wait_completed')
);--> statement-breakpoint

-- ⭐ TR14 — the guard REPLACED: 0220's body, unchanged but for the three joining-wait lines.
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
