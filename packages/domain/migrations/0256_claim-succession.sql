-- Migration 0256 — payment on PROOF OF SUCCESSION (Story 6.22c, Task 5; DL6, DL8; author-commit `2026-12-25-648` item 7; Trustee-ratified
-- `2026-09-21-240` cl. 4, `2026-12-25-649` Q4, Q6, `2026-12-26-651` Q1 (b)).
--
-- Where a finding left ⛔ nominee to pay, the helpline records a person who says they succeed the member, with their papers, and a Trustee
-- Panel member agrees or ⛔. Two tables and one column:
--   · `claim_succession_claims`  — one row per person per time they came forward. `recorded` → `authorised` | `declined`; `authorised` →
--     `withdrawn`. An authorisation names the DECLARATION it was given on (`declaration_token`): any later change voids it for good
--     (`voided_at`, stamped by the next writer that meets it), so ⛔ two LIVE ones ever stand on a claim — the partial unique index.
--     While a second person is live, the claim waits until the helpline records that they agree, or that a court's paper decides it
--     (`yields_to_id`, on the OTHER person's row) — `-649` Q4 (c) A.
--   · `claim_succession_proofs`  — append-only, one row per file: a later upload ⛔ replaces an earlier one. ⛔ OCR. ⛔ `claim_documents`, which
--     is UNIQUE per (claim, type), replaces on re-upload and requires OCR facts (G9).
--   · `claim_contacts.claimant_succession_claim_id` — the claimant block IS this authorised person, copied by the server from their record.
--
-- ⛔ An heirs system (`-240`'s option C, ⛔ taken): one person is paid, and nothing here says who a member's heirs are.
--
-- ⚠ Personal data about NON-MEMBERS. Every name, mobile, address, note and storage key is Tier-1 ciphertext. Erasure runs for a withdrawn or
-- terminated member and ⛔ on a death, so as built these rows are kept with ⛔ end: roster Row 80 (d), counsel's question (AC12).
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline). HAND-AUTHORED WHOLE; no snapshot file.

-- ══ claim_succession_claims ═════════════════════════════════════════════════════════════════════════════════════════
CREATE TABLE "claim_succession_claims" (
	"succession_claim_id" uuid PRIMARY KEY NOT NULL,
	"claim_case_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"deceased_member_id" uuid NOT NULL,
	"name_ciphertext" text NOT NULL,
	"mobile_ciphertext" text NOT NULL,
	"address_ciphertext" text NOT NULL,
	"relationship" text NOT NULL,
	"not_a_person_found" boolean NOT NULL,
	"note_ciphertext" text,
	"recorded_by_actor_id" text NOT NULL,
	"recorded_by_display" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" text DEFAULT 'recorded' NOT NULL,
	"yields_to_id" uuid,
	"yield_basis" text,
	"yield_note_ciphertext" text,
	"yielded_by_actor_id" text,
	"yielded_by_display" text,
	"yielded_at" timestamp with time zone,
	"decided_by_actor_id" text,
	"decided_by_display" text,
	"decided_at" timestamp with time zone,
	"decision_note_ciphertext" text,
	"told_missing_ciphertext" text,
	"declaration_token" text,
	"voided_at" timestamp with time zone,
	"withdrawn_by_actor_id" text,
	"withdrawn_by_display" text,
	"withdrawn_at" timestamp with time zone,
	"withdrawal_note_ciphertext" text
);--> statement-breakpoint
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_claim_case_id_fk" FOREIGN KEY ("claim_case_id") REFERENCES "public"."claims"("claim_case_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_id_claim_uq" UNIQUE ("succession_claim_id", "claim_case_id");--> statement-breakpoint
-- A person yields to ANOTHER person of the SAME claim.
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_yields_to_fk" FOREIGN KEY ("yields_to_id", "claim_case_id") REFERENCES "public"."claim_succession_claims"("succession_claim_id", "claim_case_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_status_check" CHECK ("status" IN ('recorded', 'authorised', 'declined', 'withdrawn'));--> statement-breakpoint
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_relationship_check" CHECK ("relationship" IN ('spouse', 'mother', 'father', 'son', 'daughter', 'brother', 'sister', 'uncle', 'aunt', 'cousin', 'niece_nephew', 'grandchild', 'sister_in_law', 'daughter_in_law', 'brother_in_law', 'son_in_law', 'mother_in_law', 'father_in_law', 'grandparent', 'other'));--> statement-breakpoint
-- The helpline's own statement that this is ⛔ a person found to have taken part. ⛔ A computed comparison (N3); ⛔ recordable without it.
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_not_a_person_found_check" CHECK ("not_a_person_found");--> statement-breakpoint
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_display_check" CHECK (length(btrim("recorded_by_display")) > 0);--> statement-breakpoint
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_yield_check" CHECK (
	("yields_to_id" IS NULL AND "yield_basis" IS NULL AND "yield_note_ciphertext" IS NULL AND "yielded_by_actor_id" IS NULL AND "yielded_by_display" IS NULL AND "yielded_at" IS NULL)
	OR ("yields_to_id" IS NOT NULL AND "yields_to_id" <> "succession_claim_id" AND "yield_basis" IS NOT NULL AND "yield_basis" IN ('agrees', 'court_paper')
		AND "yield_note_ciphertext" IS NOT NULL AND "yielded_by_actor_id" IS NOT NULL AND "yielded_by_display" IS NOT NULL AND "yielded_at" IS NOT NULL)
);--> statement-breakpoint
-- What each status carries — NULL-safe on every arm.
ALTER TABLE "claim_succession_claims" ADD CONSTRAINT "claim_succession_claims_status_coherence_check" CHECK (
	("status" = 'recorded' AND "decided_by_actor_id" IS NULL AND "decided_by_display" IS NULL AND "decided_at" IS NULL AND "decision_note_ciphertext" IS NULL
		AND "told_missing_ciphertext" IS NULL AND "declaration_token" IS NULL AND "voided_at" IS NULL
		AND "withdrawn_by_actor_id" IS NULL AND "withdrawn_by_display" IS NULL AND "withdrawn_at" IS NULL AND "withdrawal_note_ciphertext" IS NULL)
	OR ("status" = 'declined' AND "decided_by_actor_id" IS NOT NULL AND "decided_by_display" IS NOT NULL AND "decided_at" IS NOT NULL AND "decision_note_ciphertext" IS NOT NULL
		AND "told_missing_ciphertext" IS NOT NULL AND "declaration_token" IS NULL AND "voided_at" IS NULL
		AND "withdrawn_by_actor_id" IS NULL AND "withdrawn_by_display" IS NULL AND "withdrawn_at" IS NULL AND "withdrawal_note_ciphertext" IS NULL)
	OR ("status" = 'authorised' AND "decided_by_actor_id" IS NOT NULL AND "decided_by_display" IS NOT NULL AND "decided_at" IS NOT NULL AND "decision_note_ciphertext" IS NOT NULL
		AND "told_missing_ciphertext" IS NULL AND "declaration_token" IS NOT NULL
		AND "withdrawn_by_actor_id" IS NULL AND "withdrawn_by_display" IS NULL AND "withdrawn_at" IS NULL AND "withdrawal_note_ciphertext" IS NULL)
	OR ("status" = 'withdrawn' AND "decided_by_actor_id" IS NOT NULL AND "decided_by_display" IS NOT NULL AND "decided_at" IS NOT NULL AND "decision_note_ciphertext" IS NOT NULL
		AND "told_missing_ciphertext" IS NULL AND "declaration_token" IS NOT NULL
		AND "withdrawn_by_actor_id" IS NOT NULL AND "withdrawn_by_display" IS NOT NULL AND "withdrawn_at" IS NOT NULL AND "withdrawal_note_ciphertext" IS NOT NULL)
);--> statement-breakpoint
GRANT SELECT, INSERT ON "claim_succession_claims" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("name_ciphertext", "mobile_ciphertext", "address_ciphertext", "note_ciphertext", "status", "yields_to_id", "yield_basis", "yield_note_ciphertext", "yielded_by_actor_id", "yielded_by_display", "yielded_at", "decided_by_actor_id", "decided_by_display", "decided_at", "decision_note_ciphertext", "told_missing_ciphertext", "declaration_token", "voided_at", "withdrawn_by_actor_id", "withdrawn_by_display", "withdrawn_at", "withdrawal_note_ciphertext") ON "claim_succession_claims" TO twt_app;--> statement-breakpoint
ALTER TABLE "claim_succession_claims" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_succession_claims" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "claim_succession_claims_tenant_isolation_select" ON "claim_succession_claims" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_succession_claims_tenant_isolation_insert" ON "claim_succession_claims" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_succession_claims_tenant_isolation_update" ON "claim_succession_claims" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "claim_succession_claims_claim_case_id_idx" ON "claim_succession_claims" USING btree ("claim_case_id");--> statement-breakpoint
CREATE INDEX "claim_succession_claims_deceased_member_idx" ON "claim_succession_claims" USING btree ("pariwar_id", "deceased_member_id");--> statement-breakpoint
CREATE INDEX "claim_succession_claims_open_idx" ON "claim_succession_claims" USING btree ("pariwar_id", "status") WHERE status IN ('recorded', 'authorised');--> statement-breakpoint
-- ⭐ At most ONE live authorisation per claim (N6).
CREATE UNIQUE INDEX "claim_succession_claims_one_live_authorisation_uq" ON "claim_succession_claims" USING btree ("claim_case_id") WHERE status = 'authorised' AND voided_at IS NULL;--> statement-breakpoint

-- The guard: WHO a row is about ⛔ changes, a decision ⛔ edited, and the status moves only forward. The RTBF scrub may replace a Tier-1 value,
-- ⛔ clear or invent one.
CREATE FUNCTION claim_succession_claims_guard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.succession_claim_id IS DISTINCT FROM OLD.succession_claim_id
       OR NEW.claim_case_id IS DISTINCT FROM OLD.claim_case_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.deceased_member_id IS DISTINCT FROM OLD.deceased_member_id
       OR NEW.relationship IS DISTINCT FROM OLD.relationship
       OR NEW.not_a_person_found IS DISTINCT FROM OLD.not_a_person_found
       OR (NEW.note_ciphertext IS NULL) IS DISTINCT FROM (OLD.note_ciphertext IS NULL)
       OR NEW.recorded_by_actor_id IS DISTINCT FROM OLD.recorded_by_actor_id
       OR NEW.recorded_by_display IS DISTINCT FROM OLD.recorded_by_display
       OR NEW.recorded_at IS DISTINCT FROM OLD.recorded_at THEN
      RAISE EXCEPTION 'claim_succession_claims: a recorded person is never edited (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NOT ((OLD.status = 'recorded' AND NEW.status IN ('authorised', 'declined')) OR (OLD.status = 'authorised' AND NEW.status = 'withdrawn')) THEN
      RAISE EXCEPTION 'claim_succession_claims: % cannot become % (Story 6.22c DL8)', OLD.status, NEW.status USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF OLD.status <> 'recorded'
       AND (NEW.decided_by_actor_id IS DISTINCT FROM OLD.decided_by_actor_id
         OR NEW.decided_by_display IS DISTINCT FROM OLD.decided_by_display
         OR NEW.decided_at IS DISTINCT FROM OLD.decided_at
         OR NEW.declaration_token IS DISTINCT FROM OLD.declaration_token) THEN
      RAISE EXCEPTION 'claim_succession_claims: a decision is never edited (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    -- "Gives way" is written, re-pointed or cleared ⛔ only while the person still waits; a scrub replaces its note, ⛔ clears or invents it.
    IF NOT (OLD.status = 'recorded' AND NEW.status = 'recorded')
       AND (NEW.yields_to_id IS DISTINCT FROM OLD.yields_to_id
         OR NEW.yield_basis IS DISTINCT FROM OLD.yield_basis
         OR (NEW.yield_note_ciphertext IS NULL) IS DISTINCT FROM (OLD.yield_note_ciphertext IS NULL)
         OR NEW.yielded_by_actor_id IS DISTINCT FROM OLD.yielded_by_actor_id
         OR NEW.yielded_by_display IS DISTINCT FROM OLD.yielded_by_display
         OR NEW.yielded_at IS DISTINCT FROM OLD.yielded_at) THEN
      RAISE EXCEPTION 'claim_succession_claims: who gave way is never edited after an answer (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    -- A taking-back is written ONCE, by the move from authorised to withdrawn.
    IF NOT (OLD.status = 'authorised' AND NEW.status = 'withdrawn')
       AND (NEW.withdrawn_by_actor_id IS DISTINCT FROM OLD.withdrawn_by_actor_id
         OR NEW.withdrawn_by_display IS DISTINCT FROM OLD.withdrawn_by_display
         OR NEW.withdrawn_at IS DISTINCT FROM OLD.withdrawn_at
         OR (NEW.withdrawal_note_ciphertext IS NULL) IS DISTINCT FROM (OLD.withdrawal_note_ciphertext IS NULL)) THEN
      RAISE EXCEPTION 'claim_succession_claims: a taking-back is never edited (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF OLD.voided_at IS NOT NULL AND NEW.voided_at IS DISTINCT FROM OLD.voided_at THEN
      RAISE EXCEPTION 'claim_succession_claims: a voided authorisation stays void (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'claim_succession_claims: a recorded person is never deleted (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER claim_succession_claims_guard_update BEFORE UPDATE ON claim_succession_claims FOR EACH ROW EXECUTE FUNCTION claim_succession_claims_guard();
--> statement-breakpoint
CREATE TRIGGER claim_succession_claims_guard_delete BEFORE DELETE ON claim_succession_claims FOR EACH ROW EXECUTE FUNCTION claim_succession_claims_guard();
--> statement-breakpoint
CREATE TRIGGER claim_succession_claims_guard_truncate BEFORE TRUNCATE ON claim_succession_claims EXECUTE FUNCTION claim_succession_claims_guard();
--> statement-breakpoint

-- ══ claim_succession_proofs ═════════════════════════════════════════════════════════════════════════════════════════
CREATE TABLE "claim_succession_proofs" (
	"proof_id" uuid PRIMARY KEY NOT NULL,
	"succession_claim_id" uuid NOT NULL,
	"claim_case_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"deceased_member_id" uuid NOT NULL,
	"object_key_ciphertext" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"uploaded_by_actor_id" text NOT NULL,
	"uploaded_by_display" text NOT NULL,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
-- A proof belongs to a person recorded on ITS OWN claim.
ALTER TABLE "claim_succession_proofs" ADD CONSTRAINT "claim_succession_proofs_person_claim_fk" FOREIGN KEY ("succession_claim_id", "claim_case_id") REFERENCES "public"."claim_succession_claims"("succession_claim_id", "claim_case_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claim_succession_proofs" ADD CONSTRAINT "claim_succession_proofs_content_type_check" CHECK ("content_type" IN ('image/jpeg', 'image/png', 'application/pdf'));--> statement-breakpoint
ALTER TABLE "claim_succession_proofs" ADD CONSTRAINT "claim_succession_proofs_size_check" CHECK ("size_bytes" > 0);--> statement-breakpoint
ALTER TABLE "claim_succession_proofs" ADD CONSTRAINT "claim_succession_proofs_display_check" CHECK (length(btrim("uploaded_by_display")) > 0);--> statement-breakpoint
GRANT SELECT, INSERT ON "claim_succession_proofs" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("object_key_ciphertext") ON "claim_succession_proofs" TO twt_app;--> statement-breakpoint
ALTER TABLE "claim_succession_proofs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "claim_succession_proofs" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "claim_succession_proofs_tenant_isolation_select" ON "claim_succession_proofs" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_succession_proofs_tenant_isolation_insert" ON "claim_succession_proofs" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "claim_succession_proofs_tenant_isolation_update" ON "claim_succession_proofs" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "claim_succession_proofs_person_idx" ON "claim_succession_proofs" USING btree ("succession_claim_id");--> statement-breakpoint
CREATE INDEX "claim_succession_proofs_deceased_member_idx" ON "claim_succession_proofs" USING btree ("pariwar_id", "deceased_member_id");--> statement-breakpoint
CREATE FUNCTION claim_succession_proofs_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.proof_id IS DISTINCT FROM OLD.proof_id
       OR NEW.succession_claim_id IS DISTINCT FROM OLD.succession_claim_id
       OR NEW.claim_case_id IS DISTINCT FROM OLD.claim_case_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.deceased_member_id IS DISTINCT FROM OLD.deceased_member_id
       OR NEW.content_type IS DISTINCT FROM OLD.content_type
       OR NEW.size_bytes IS DISTINCT FROM OLD.size_bytes
       OR NEW.uploaded_by_actor_id IS DISTINCT FROM OLD.uploaded_by_actor_id
       OR NEW.uploaded_by_display IS DISTINCT FROM OLD.uploaded_by_display
       OR NEW.uploaded_at IS DISTINCT FROM OLD.uploaded_at THEN
      RAISE EXCEPTION 'claim_succession_proofs is append-only — only the RTBF scrub may replace a storage key (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'claim_succession_proofs is append-only — a paper is never deleted (Story 6.22c DL8)' USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER claim_succession_proofs_no_update BEFORE UPDATE ON claim_succession_proofs FOR EACH ROW EXECUTE FUNCTION claim_succession_proofs_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER claim_succession_proofs_no_delete BEFORE DELETE ON claim_succession_proofs FOR EACH ROW EXECUTE FUNCTION claim_succession_proofs_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER claim_succession_proofs_no_truncate BEFORE TRUNCATE ON claim_succession_proofs EXECUTE FUNCTION claim_succession_proofs_reject_mutation();
--> statement-breakpoint

-- ══ claim_contacts — the claimant IS the authorised person (DL6, G13) ═══════════════════════════════════════════════
-- `claim_contacts` already grants twt_app an unrestricted UPDATE (0125) — ⛔ new GRANT; it has ⛔ guard trigger.
ALTER TABLE "claim_contacts" ADD COLUMN "claimant_succession_claim_id" uuid;--> statement-breakpoint
ALTER TABLE "claim_contacts" ADD CONSTRAINT "claim_contacts_claimant_succession_claim_fk" FOREIGN KEY ("claimant_succession_claim_id", "claim_case_id") REFERENCES "public"."claim_succession_claims"("succession_claim_id", "claim_case_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
-- Set only beside the claimant BLOCK (the W6 CHECK keeps the block and a nominee version apart).
ALTER TABLE "claim_contacts" ADD CONSTRAINT "claim_contacts_claimant_succession_block_check" CHECK ("claimant_succession_claim_id" IS NULL OR "claimant_name_ciphertext" IS NOT NULL);
