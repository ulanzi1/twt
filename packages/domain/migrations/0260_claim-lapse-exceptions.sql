-- Migration 0260 — `claim_lapse_exceptions`, a TRUSTEE'S decision on a claim refused because the membership had lapsed (Story 6.39c, Task 4.1; DL5, DL8–DL12;
-- AC6, AC11). After 0257 (the check's lapse half) and 0258 / 0259 (the deny reason, each alone).
--
-- The rulings: `2026-12-25-642` Q6 B (the five limits), `2026-12-25-644` F3 A (*"one trustee is enough … The trustee writes the reasons; the app records
-- who decided, when and why, and the other trustees can see it"*), `2026-12-26-656` Q2, Q3; author-commit `2026-12-26-654`.
--
-- ONE row per decision, never changed: `allowed`, `refused`, or `check_again` (the dates look wrong). A decision is about ONE lapse — Pariwar, deceased
-- member and `grace_expired_event_id` (DL5) — so it serves a later claim for the same death. ⛔ Supersession: nobody ruled taking one back (DL14).
--
-- ⚠ PERSONAL DATA. The reasons and the proof note are Tier-1 ciphertext, and the reason CODE (`hospital_stay`) is a fact about a named person's health:
-- all three live HERE only — ⛔ in an event, ⛔ in an audit line, ⛔ in a log (DL11a). They are kept with the claim; they are overwritten only if the member's
-- data is ever erased, which happens only after the death report was closed as false (AC11).
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED WHOLE in 0212's order; no snapshot file.
--
-- ── Hand-supplements ─────────────────────────────────────────────────────────────────────────────────────────────────
--   1. `exception_id` has ⛔ default: the page mints it, and it is the primary key — a repeat of the same request answers with the first result.
--   2. Every CHECK over a nullable column is written so that a NULL cannot pass it (the 0119 / 0122 trap).
--   3. GRANT SELECT, INSERT + a COLUMN-LEVEL UPDATE on the two ciphertexts and `reason_code` ONLY (the erasure). The guard trigger narrows it again:
--      the code may change only from a value to `erased`, and the proof only when there is one. ⛔ DELETE, ⛔ TRUNCATE.
--   4. Two partial UNIQUE indexes: one decision per claim and lapse; one `check_again` per membership check.

CREATE TABLE "claim_lapse_exceptions" (
	"exception_id" uuid PRIMARY KEY NOT NULL,
	"claim_case_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"deceased_member_id" uuid NOT NULL,
	"membership_check_id" uuid NOT NULL,
	"grace_expired_event_id" uuid NOT NULL,
	"decision" text NOT NULL,
	"reason_code" text,
	"exception_reasons_ciphertext" text NOT NULL,
	"exception_proof_ciphertext" text,
	"family_contact" text,
	"not_involved_confirmed" boolean NOT NULL,
	"decided_by_actor_id" text NOT NULL,
	"decided_by_display" text NOT NULL,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_claim_case_id_fk" FOREIGN KEY ("claim_case_id") REFERENCES "public"."claims"("claim_case_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- The live membership check the trustee read — what the gate said when they decided (its row never changes but for the supersession stamp).
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_membership_check_id_fk" FOREIGN KEY ("membership_check_id") REFERENCES "public"."claim_membership_checks"("check_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- ⚠ LOCKSTEP with `LAPSE_EXCEPTION_DECISIONS` / `…_REASON_CODES` / `…_FAMILY_CONTACTS` (schema/claim_lapse_exceptions.ts) and their contracts mirrors.
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_decision_check" CHECK ("decision" IN ('allowed', 'refused', 'check_again'));--> statement-breakpoint
-- The Panel's limit 3: a reason the member could not control. `erased` is written by the erasure only (the writer refuses it).
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_reason_coherence_check" CHECK (
	("decision" = 'allowed' AND "reason_code" IS NOT NULL
		AND "reason_code" IN ('hospital_stay', 'payment_failed', 'warning_not_sent', 'other_beyond_control', 'erased'))
	OR ("decision" <> 'allowed' AND "reason_code" IS NULL)
);--> statement-breakpoint
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_reasons_check" CHECK (length(btrim("exception_reasons_ciphertext")) > 0);--> statement-breakpoint
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_proof_coherence_check" CHECK (
	("decision" = 'allowed' AND "exception_proof_ciphertext" IS NOT NULL AND length(btrim("exception_proof_ciphertext")) > 0)
	OR ("decision" <> 'allowed' AND "exception_proof_ciphertext" IS NULL)
);--> statement-breakpoint
-- The trustee asks the family before any final answer (`-656`): `allowed` needs them ASKED; `check_again` decides nothing yet.
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_family_contact_coherence_check" CHECK (
	("decision" = 'allowed' AND "family_contact" IS NOT NULL AND "family_contact" = 'asked')
	OR ("decision" = 'refused' AND "family_contact" IS NOT NULL AND "family_contact" IN ('asked', 'could_not_reach'))
	OR ("decision" = 'check_again' AND "family_contact" IS NULL)
);--> statement-breakpoint
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_not_involved_check" CHECK ("not_involved_confirmed" = true);--> statement-breakpoint
ALTER TABLE "claim_lapse_exceptions" ADD CONSTRAINT "claim_lapse_exceptions_display_check" CHECK (length(btrim("decided_by_display")) > 0);--> statement-breakpoint
GRANT SELECT, INSERT ON "claim_lapse_exceptions" TO twt_app;--> statement-breakpoint
-- The erasure only (AC11). ⛔ No other column is writable.
GRANT UPDATE ("exception_reasons_ciphertext", "exception_proof_ciphertext", "reason_code") ON "claim_lapse_exceptions" TO twt_app;--> statement-breakpoint
ALTER TABLE "claim_lapse_exceptions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_lapse_exceptions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "claim_lapse_exceptions_tenant_isolation_select" ON "claim_lapse_exceptions" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_lapse_exceptions_tenant_isolation_insert" ON "claim_lapse_exceptions" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_lapse_exceptions_tenant_isolation_update" ON "claim_lapse_exceptions" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "claim_lapse_exceptions_claim_case_id_idx" ON "claim_lapse_exceptions" USING btree ("claim_case_id");--> statement-breakpoint
CREATE INDEX "claim_lapse_exceptions_membership_check_id_idx" ON "claim_lapse_exceptions" USING btree ("membership_check_id");--> statement-breakpoint
-- DL5 — the key every reader asks "is there a decision?" by.
CREATE INDEX "claim_lapse_exceptions_lapse_idx" ON "claim_lapse_exceptions" USING btree ("pariwar_id", "deceased_member_id", "grace_expired_event_id");--> statement-breakpoint
CREATE INDEX "claim_lapse_exceptions_decided_at_idx" ON "claim_lapse_exceptions" USING btree ("pariwar_id", "decided_at");--> statement-breakpoint
CREATE UNIQUE INDEX "claim_lapse_exceptions_one_decision_per_claim_lapse_uq" ON "claim_lapse_exceptions" USING btree ("claim_case_id", "grace_expired_event_id") WHERE decision IN ('allowed', 'refused');--> statement-breakpoint
CREATE UNIQUE INDEX "claim_lapse_exceptions_one_check_again_per_check_uq" ON "claim_lapse_exceptions" USING btree ("membership_check_id") WHERE decision = 'check_again';--> statement-breakpoint

-- Append-only, structurally and COLUMN-AWARE (the 0212 idiom). An UPDATE may change only the three columns the erasure writes, and those only one way.
CREATE FUNCTION claim_lapse_exceptions_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.exception_id IS DISTINCT FROM OLD.exception_id
       OR NEW.claim_case_id IS DISTINCT FROM OLD.claim_case_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.deceased_member_id IS DISTINCT FROM OLD.deceased_member_id
       OR NEW.membership_check_id IS DISTINCT FROM OLD.membership_check_id
       OR NEW.grace_expired_event_id IS DISTINCT FROM OLD.grace_expired_event_id
       OR NEW.decision IS DISTINCT FROM OLD.decision
       OR NEW.family_contact IS DISTINCT FROM OLD.family_contact
       OR NEW.not_involved_confirmed IS DISTINCT FROM OLD.not_involved_confirmed
       OR NEW.decided_by_actor_id IS DISTINCT FROM OLD.decided_by_actor_id
       OR NEW.decided_by_display IS DISTINCT FROM OLD.decided_by_display
       OR NEW.decided_at IS DISTINCT FROM OLD.decided_at
       OR (NEW.reason_code IS DISTINCT FROM OLD.reason_code
           AND (OLD.reason_code IS NULL OR NEW.reason_code IS DISTINCT FROM 'erased'))
       OR (NEW.exception_proof_ciphertext IS DISTINCT FROM OLD.exception_proof_ciphertext
           AND OLD.exception_proof_ciphertext IS NULL) THEN
      RAISE EXCEPTION
        'claim_lapse_exceptions is append-only — only the erasure of the reasons, the proof note and the reason code may update a decision (Story 6.39c DL5)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'claim_lapse_exceptions is append-only — a trustee''s decision is never deleted (Story 6.39c DL5)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER claim_lapse_exceptions_no_update
  BEFORE UPDATE ON claim_lapse_exceptions
  FOR EACH ROW EXECUTE FUNCTION claim_lapse_exceptions_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER claim_lapse_exceptions_no_delete
  BEFORE DELETE ON claim_lapse_exceptions
  FOR EACH ROW EXECUTE FUNCTION claim_lapse_exceptions_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER claim_lapse_exceptions_no_truncate
  BEFORE TRUNCATE ON claim_lapse_exceptions
  EXECUTE FUNCTION claim_lapse_exceptions_reject_mutation();
