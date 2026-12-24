-- Migration 0241 — the fraud register's BAN record (Story 6.22d, Task 1.1; AC1; DL1 A — author-commit `2026-12-23-622`; the
-- sanction `-238` cl. 2–5, `-240` cl. 2, 3, 5, `-477` Q5 / Q6, `-623` (PQ1–PQ7)).
--
-- ONE register, shared with row `6-22e` (6.22b E9: "One ban table … Design them together or the Trust holds two registers"):
--   (a) `fraud_register_bans` — one row per ban, written in its ORIGIN Pariwar (`pariwar_id`) at the referral. `subject_kind`
--       is `member` only (row `6-22e` widens the CHECK to its filer kind); a member ban names its `member_found_guilty` finding
--       (one ban per finding, UNIQUE) through a composite FK on a constant generated `finding_kind` (0198's shape), and carries
--       the person key `subject_mobile_blind_index` (N1 — one referred-or-standing ban per subject is enforced by the WRITER
--       under the subject advisory lock: it is ⛔ expressible on steps, TR4).
--   (b) `fraud_register_ban_steps` — append-only: `referred`, then `imposed` | `imposition_declined` (at most one of the two —
--       a declined ban is final for its finding, PQ1 B), then `lifted` (only after `imposed`). Each at most ONCE per ban
--       (UNIQUE), the order enforced by an AFTER INSERT trigger. Tier-1 `rationale_ciphertext` (FRAUD_REGISTER_BAN_FIELD_CLASS,
--       AAD = the ORIGIN Pariwar). `created_at DEFAULT clock_timestamp()` (0205's precedent — a column that does not tie).
--   (c) `fraud_register_ban_keys` — written at the imposition: one `member_id` key per membership the ban ENDED (`key_pariwar_id`
--       = that membership's Pariwar — ⛔ a bar key; it LISTS what was ended) and one `mobile_flag` key (`key_pariwar_id` NULL —
--       a flag only, N5: ⛔ a bar by mobile number, `-240` cl. 3 / `-477` Q3 C). Row `6-22e` adds PAN / Aadhaar kinds.
--
-- RLS (two Pariwar columns — the 0192 `questionnaire_version_steps_read` shape):
--   · bans + steps: WRITE in the origin scope only; READ in the origin scope OR in a Pariwar one of the ban's keys names (so a
--     Pariwar whose membership the ban ended sees the ban and its chain — the register page, PQ6 A; the REASONS are withheld
--     there by the reader, ⛔ by RLS).
--   · keys: INSERT in the origin scope (`ban_pariwar_id`); READ by either of its OWN columns — ⛔ a reference to bans (policy
--     recursion: the bans/steps read policies reference the keys).
--   · `mobile_flag` keys (NULL `key_pariwar_id`) are read cross-tenant only on `servicePool` ⇒ `twt_service` gets SELECT on all
--     three (0091's posture: SELECT only).
--
-- Append-only for EVERY role, the owner included (0197's guard shape, naming EVERY frozen column —
-- [[project_append_only_guard_names_erasure_columns]]): UPDATE only of `fraud_register_ban_steps.rationale_ciphertext` (the
-- DPDPA-RTBF scrub — `anonymize.ts`); DELETE only at `pg_trigger_depth() > 1` (the `claims` → bans → steps / keys cascade — test
-- teardown); TRUNCATE refused.
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline: the drizzle snapshot is frozen at 0020). HAND-AUTHORED; no snapshot
-- file; inline RLS (0239 / 0240's convention — ⛔ a `src/policies` file). The TS schema declares the columns and FKs for the
-- reader's sake (the CHECKs, the guards and the order trigger live only here). The roles exist since 0002.

-- ══ (a) fraud_register_bans ═════════════════════════════════════════════════════════════════════════════════════════════
CREATE TABLE "fraud_register_bans" (
	"ban_id" uuid PRIMARY KEY NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"subject_kind" text NOT NULL,
	"subject_member_id" uuid,
	"subject_mobile_blind_index" text NOT NULL,
	"finding_id" uuid,
	"finding_kind" text GENERATED ALWAYS AS ('member_found_guilty') STORED,
	"claim_case_id" uuid,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
ALTER TABLE "fraud_register_bans" ADD CONSTRAINT "fraud_register_bans_ban_pariwar_uq" UNIQUE ("ban_id", "pariwar_id");--> statement-breakpoint
ALTER TABLE "fraud_register_bans" ADD CONSTRAINT "fraud_register_bans_finding_id_uq" UNIQUE ("finding_id");--> statement-breakpoint
ALTER TABLE "fraud_register_bans" ADD CONSTRAINT "fraud_register_bans_claim_case_id_claims_claim_case_id_fk" FOREIGN KEY ("claim_case_id") REFERENCES "public"."claims"("claim_case_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- A member ban points at ITS claim's GUILTY finding (0198's composite-FK shape on a constant generated kind). ON DELETE cascade:
-- the `claims` delete cascades to the findings first or to the bans first — either order leaves no orphan.
ALTER TABLE "fraud_register_bans" ADD CONSTRAINT "fraud_register_bans_finding_claim_kind_fk" FOREIGN KEY ("finding_id", "claim_case_id", "finding_kind") REFERENCES "public"."claim_nominee_findings"("finding_id", "claim_case_id", "kind") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fraud_register_bans" ADD CONSTRAINT "fraud_register_bans_subject_kind_check" CHECK ("subject_kind" IN ('member'));--> statement-breakpoint
-- NULL-safe on every arm (a CHECK passes on NULL — the 0119 / 0122 trap). Row `6-22e` adds its filer arm.
ALTER TABLE "fraud_register_bans" ADD CONSTRAINT "fraud_register_bans_subject_coherence_check" CHECK (
	"subject_kind" = 'member' AND "subject_member_id" IS NOT NULL AND "finding_id" IS NOT NULL AND "claim_case_id" IS NOT NULL
);--> statement-breakpoint
ALTER TABLE "fraud_register_bans" ADD CONSTRAINT "fraud_register_bans_blind_index_check" CHECK (length(btrim("subject_mobile_blind_index")) > 0);--> statement-breakpoint
GRANT SELECT, INSERT ON "fraud_register_bans" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "fraud_register_bans" TO twt_service;--> statement-breakpoint
CREATE INDEX "fraud_register_bans_pariwar_id_idx" ON "fraud_register_bans" USING btree ("pariwar_id");--> statement-breakpoint
CREATE INDEX "fraud_register_bans_subject_blind_index_idx" ON "fraud_register_bans" USING btree ("subject_mobile_blind_index");--> statement-breakpoint
CREATE INDEX "fraud_register_bans_subject_member_idx" ON "fraud_register_bans" USING btree ("pariwar_id", "subject_member_id");--> statement-breakpoint

-- ══ (c) fraud_register_ban_keys (before the bans / steps read policies, which reference it) ══════════════════════════════
CREATE TABLE "fraud_register_ban_keys" (
	"key_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"ban_id" uuid NOT NULL,
	"ban_pariwar_id" uuid NOT NULL,
	"key_kind" text NOT NULL,
	"key_value" text NOT NULL,
	"key_pariwar_id" uuid,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
ALTER TABLE "fraud_register_ban_keys" ADD CONSTRAINT "fraud_register_ban_keys_ban_fk" FOREIGN KEY ("ban_id", "ban_pariwar_id") REFERENCES "public"."fraud_register_bans"("ban_id", "pariwar_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fraud_register_ban_keys" ADD CONSTRAINT "fraud_register_ban_keys_key_kind_check" CHECK ("key_kind" IN ('member_id', 'mobile_flag'));--> statement-breakpoint
-- NULL-safe: a `member_id` key names the membership's Pariwar; a `mobile_flag` key names none (read only on servicePool).
ALTER TABLE "fraud_register_ban_keys" ADD CONSTRAINT "fraud_register_ban_keys_pariwar_coherence_check" CHECK (
	("key_kind" = 'member_id' AND "key_pariwar_id" IS NOT NULL)
	OR ("key_kind" = 'mobile_flag' AND "key_pariwar_id" IS NULL)
);--> statement-breakpoint
ALTER TABLE "fraud_register_ban_keys" ADD CONSTRAINT "fraud_register_ban_keys_value_check" CHECK (length(btrim("key_value")) > 0);--> statement-breakpoint
-- ⭐ Code review round 2 (CR2-P15): the leaf, the register and the intake door match a `member_id` key as EXACT TEXT against a lower-case uuid; a key of any other
-- shape would silently stop the restore guard, the door and the standing flag from binding. The DB says what the matchers assume.
ALTER TABLE "fraud_register_ban_keys" ADD CONSTRAINT "fraud_register_ban_keys_member_id_shape_check" CHECK ("key_kind" <> 'member_id' OR "key_value" ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$');--> statement-breakpoint
ALTER TABLE "fraud_register_ban_keys" ADD CONSTRAINT "fraud_register_ban_keys_one_per_value_uq" UNIQUE ("ban_id", "key_kind", "key_value");--> statement-breakpoint
GRANT SELECT, INSERT ON "fraud_register_ban_keys" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "fraud_register_ban_keys" TO twt_service;--> statement-breakpoint
ALTER TABLE "fraud_register_ban_keys" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fraud_register_ban_keys" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "fraud_register_ban_keys_read" ON "fraud_register_ban_keys" AS PERMISSIVE FOR SELECT TO "twt_app" USING (ban_pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid OR key_pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "fraud_register_ban_keys_origin_insert" ON "fraud_register_ban_keys" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (ban_pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "fraud_register_ban_keys_ban_idx" ON "fraud_register_ban_keys" USING btree ("ban_id");--> statement-breakpoint
-- The leaf's read (AC7 / AC8): the keys naming one member.
CREATE INDEX "fraud_register_ban_keys_value_idx" ON "fraud_register_ban_keys" USING btree ("key_kind", "key_value");--> statement-breakpoint
CREATE INDEX "fraud_register_ban_keys_key_pariwar_idx" ON "fraud_register_ban_keys" USING btree ("key_pariwar_id");--> statement-breakpoint

-- bans: RLS (needs the keys table for its read policy)
ALTER TABLE "fraud_register_bans" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fraud_register_bans" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "fraud_register_bans_read" ON "fraud_register_bans" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid OR "fraud_register_bans"."ban_id" IN (SELECT k."ban_id" FROM "fraud_register_ban_keys" k WHERE k."key_pariwar_id" = nullif(current_setting('app.pariwar_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "fraud_register_bans_origin_insert" ON "fraud_register_bans" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

-- ══ (b) fraud_register_ban_steps ═══════════════════════════════════════════════════════════════════════════════════════
CREATE TABLE "fraud_register_ban_steps" (
	"step_id" uuid PRIMARY KEY NOT NULL,
	"ban_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"step" text NOT NULL,
	"rationale_ciphertext" text NOT NULL,
	"actor_id" text NOT NULL,
	"actor_display" text NOT NULL,
	"acted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL
);--> statement-breakpoint
ALTER TABLE "fraud_register_ban_steps" ADD CONSTRAINT "fraud_register_ban_steps_ban_fk" FOREIGN KEY ("ban_id", "pariwar_id") REFERENCES "public"."fraud_register_bans"("ban_id", "pariwar_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fraud_register_ban_steps" ADD CONSTRAINT "fraud_register_ban_steps_step_check" CHECK ("step" IN ('referred', 'imposed', 'imposition_declined', 'lifted'));--> statement-breakpoint
ALTER TABLE "fraud_register_ban_steps" ADD CONSTRAINT "fraud_register_ban_steps_display_check" CHECK (length(btrim("actor_display")) > 0);--> statement-breakpoint
-- Each step at most once per ban.
ALTER TABLE "fraud_register_ban_steps" ADD CONSTRAINT "fraud_register_ban_steps_one_step_per_ban_uq" UNIQUE ("ban_id", "step");--> statement-breakpoint
GRANT SELECT, INSERT ON "fraud_register_ban_steps" TO twt_app;--> statement-breakpoint
-- The RTBF scrub's column — ⛔ other column.
GRANT UPDATE ("rationale_ciphertext") ON "fraud_register_ban_steps" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "fraud_register_ban_steps" TO twt_service;--> statement-breakpoint
ALTER TABLE "fraud_register_ban_steps" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "fraud_register_ban_steps" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "fraud_register_ban_steps_read" ON "fraud_register_ban_steps" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid OR "fraud_register_ban_steps"."ban_id" IN (SELECT k."ban_id" FROM "fraud_register_ban_keys" k WHERE k."key_pariwar_id" = nullif(current_setting('app.pariwar_id', true), '')::uuid));--> statement-breakpoint
CREATE POLICY "fraud_register_ban_steps_origin_insert" ON "fraud_register_ban_steps" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "fraud_register_ban_steps_origin_update" ON "fraud_register_ban_steps" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE INDEX "fraud_register_ban_steps_ban_idx" ON "fraud_register_ban_steps" USING btree ("ban_id");--> statement-breakpoint
-- A ban is imposed OR declined, never both (a declined ban is final for its finding — PQ1 B).
CREATE UNIQUE INDEX "fraud_register_ban_steps_one_decision_per_ban_uq" ON "fraud_register_ban_steps" USING btree ("ban_id") WHERE step IN ('imposed', 'imposition_declined');--> statement-breakpoint

-- ── The step ORDER, for every role: `imposed` / `imposition_declined` need `referred`; `lifted` needs `imposed`. ─────────
-- AFTER INSERT (⛔ BEFORE: a BEFORE ROW trigger fires ahead of the CHECKs, the UNIQUEs and RLS `WITH CHECK` — 0240's note — so a
-- write refused by RLS or a repeated step would surface as this trigger's 23000 instead of its own 42501 / 23505). Reads the
-- ban's steps, visible to the writer (every step is written in the origin scope); the new row is ⛔ of the kind it looks for.
CREATE FUNCTION fraud_register_ban_steps_check_order()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.step IN ('imposed', 'imposition_declined') THEN
    IF NOT EXISTS (SELECT 1 FROM fraud_register_ban_steps s WHERE s.ban_id = NEW.ban_id AND s.step = 'referred') THEN
      RAISE EXCEPTION 'fraud_register_ban_steps: % needs a referred step first (Story 6.22d AC1)', NEW.step
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  ELSIF NEW.step = 'lifted' THEN
    IF NOT EXISTS (SELECT 1 FROM fraud_register_ban_steps s WHERE s.ban_id = NEW.ban_id AND s.step = 'imposed') THEN
      RAISE EXCEPTION 'fraud_register_ban_steps: lifted needs an imposed step first (Story 6.22d AC1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  RETURN NULL;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER fraud_register_ban_steps_order
  AFTER INSERT ON fraud_register_ban_steps
  FOR EACH ROW EXECUTE FUNCTION fraud_register_ban_steps_check_order();
--> statement-breakpoint

-- ── Append-only (0197's guard shape) ───────────────────────────────────────────────────────────────────────────────────
CREATE FUNCTION fraud_register_bans_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'fraud_register_bans is append-only — a ban is never edited or deleted (Story 6.22d AC1)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER fraud_register_bans_no_update
  BEFORE UPDATE ON fraud_register_bans
  FOR EACH ROW EXECUTE FUNCTION fraud_register_bans_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER fraud_register_bans_no_delete
  BEFORE DELETE ON fraud_register_bans
  FOR EACH ROW EXECUTE FUNCTION fraud_register_bans_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER fraud_register_bans_no_truncate
  BEFORE TRUNCATE ON fraud_register_bans
  EXECUTE FUNCTION fraud_register_bans_reject_mutation();
--> statement-breakpoint

CREATE FUNCTION fraud_register_ban_steps_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.step_id IS DISTINCT FROM OLD.step_id
       OR NEW.ban_id IS DISTINCT FROM OLD.ban_id
       OR NEW.pariwar_id IS DISTINCT FROM OLD.pariwar_id
       OR NEW.step IS DISTINCT FROM OLD.step
       OR NEW.actor_id IS DISTINCT FROM OLD.actor_id
       OR NEW.actor_display IS DISTINCT FROM OLD.actor_display
       OR NEW.acted_at IS DISTINCT FROM OLD.acted_at
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION
        'fraud_register_ban_steps is append-only — only the RTBF scrub may update a step''s reasons (Story 6.22d AC1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'fraud_register_ban_steps is append-only — a ban step is never deleted (Story 6.22d AC1)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER fraud_register_ban_steps_no_update
  BEFORE UPDATE ON fraud_register_ban_steps
  FOR EACH ROW EXECUTE FUNCTION fraud_register_ban_steps_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER fraud_register_ban_steps_no_delete
  BEFORE DELETE ON fraud_register_ban_steps
  FOR EACH ROW EXECUTE FUNCTION fraud_register_ban_steps_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER fraud_register_ban_steps_no_truncate
  BEFORE TRUNCATE ON fraud_register_ban_steps
  EXECUTE FUNCTION fraud_register_ban_steps_reject_mutation();
--> statement-breakpoint

CREATE FUNCTION fraud_register_ban_keys_reject_mutation()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' AND pg_trigger_depth() > 1 THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION
    'fraud_register_ban_keys is append-only — a ban key is never edited or deleted (Story 6.22d AC1)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER fraud_register_ban_keys_no_update
  BEFORE UPDATE ON fraud_register_ban_keys
  FOR EACH ROW EXECUTE FUNCTION fraud_register_ban_keys_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER fraud_register_ban_keys_no_delete
  BEFORE DELETE ON fraud_register_ban_keys
  FOR EACH ROW EXECUTE FUNCTION fraud_register_ban_keys_reject_mutation();
--> statement-breakpoint
CREATE TRIGGER fraud_register_ban_keys_no_truncate
  BEFORE TRUNCATE ON fraud_register_ban_keys
  EXECUTE FUNCTION fraud_register_ban_keys_reject_mutation();
