-- Migration 0220 — `claim_membership_checks` can record a check of a member who JOINED WITHOUT PAYING (Story 3.17, Task 4;
-- DL9; AC 8). After 0219 (Story 6.39a). Rulings: `2026-11-27-515` Q1 B / Q2 A (a member who pressed Submit without paying is a
-- member, judged by the day of Submit like the fee date), `2026-11-27-522` F4 A (while the fee is optional EVERYONE is judged
-- by Submit), `2026-11-28-525` P1 A / P2 A (judged once, by how they joined); author-commit `2026-11-28-524` item 8.
--
-- A member whose joining event is `member.joining_submitted` has NO joining payment, so their check names ⛔ receipt: it
-- stores `fee_receipt_id` NULL, `fee_date_source = 'submitted'` and the joining event's id. The fee half compares the IST day
-- of that event with the date of death by the same rule and the same `fee_outcome` vocabulary — the gate is unchanged.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline): the drizzle snapshot is frozen at 0020. HAND-AUTHORED.
--
-- ── Hand-supplements ─────────────────────────────────────────────────────────────────────────────────────────────────
--   1. `fee_receipt_id` loses NOT NULL — the FK stays (MATCH SIMPLE skips a NULL).
--   2. `joining_submitted_event_id` — ⛔ FK to `events_log`: the stream is append-only and an FK would couple every check
--      insert (and every erasure) to it; the persist re-asserts the event under its existing lock instead (DL9 (2)).
--   3. The source CHECK gains `'submitted'` (LOCKSTEP with `MEMBERSHIP_CHECK_FEE_DATE_SOURCES` and the contracts mirror).
--   4. A coherence CHECK: `submitted` ⇔ ⛔ receipt ⇔ an event id, and ⛔ bank-date record. Every existing row (`recorded` /
--      `bank`, receipt present, the new column NULL) satisfies it; a DEFAULTED `'recorded'` row with no receipt is REFUSED —
--      which closes 6.39a's G14 (a) (TR3: the DEFAULT would be a lie for a submitted check).
--   5. ⭐ TR2 — the guard `claim_membership_checks_reject_mutation()` REPLACED, copied from **0219's body** with ONE line added
--      for `joining_submitted_event_id` (`2026-11-27-510` Consequence 3: "whichever lands second rebuilds the guard from the
--      other's function body"). The GRANT is unchanged — the new column is not updatable.

ALTER TABLE "claim_membership_checks" ALTER COLUMN "fee_receipt_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD COLUMN "joining_submitted_event_id" uuid;--> statement-breakpoint
-- ⚠ LOCKSTEP with `MEMBERSHIP_CHECK_FEE_DATE_SOURCES` (schema/claim_membership_checks.ts) and the contracts mirror.
ALTER TABLE "claim_membership_checks" DROP CONSTRAINT "claim_membership_checks_fee_date_source_check";--> statement-breakpoint
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_fee_date_source_check" CHECK ("fee_date_source" IN ('recorded', 'bank', 'submitted'));--> statement-breakpoint
-- `submitted` ⇔ ⛔ receipt ⇔ the joining event named; a submitted check never considers a bank date (DL10).
ALTER TABLE "claim_membership_checks" ADD CONSTRAINT "claim_membership_checks_fee_submitted_coherence_check" CHECK (
	(("fee_date_source" = 'submitted') = ("fee_receipt_id" IS NULL))
	AND (("fee_date_source" = 'submitted') = ("joining_submitted_event_id" IS NOT NULL))
	AND ("fee_date_source" <> 'submitted' OR "fee_bank_date_id" IS NULL)
);--> statement-breakpoint

-- ⭐ TR2 — the guard REPLACED: 0219's body, unchanged but for the `joining_submitted_event_id` line.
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
