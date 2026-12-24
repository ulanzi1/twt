-- Migration 0248 — A MEMBER'S DESIGNATION: one detail every member gives at joining, the same in every Pariwar (Story 3.20, Task 1;
-- AC1; Decision `2026-12-24-632` DL1 A / DL5 A, built to `2026-12-24-626` F1 and `2026-12-24-633`). Hand-authored — ⛔ never regenerate
-- (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`). Number: `0247` is held by the unpushed
-- branch `story/13-6-field-worker-anti-fraud-throttling` (`0244`–`0247`) ⇒ `0248`, journal `when` after its last; the later lander renumbers.
--
--   · member_designations — APPEND-ONLY history (each save is a NEW row; the CURRENT value is the newest `created_at`, then
--     `designation_id`). `designation` is Tier 3 plaintext (`piiColumn(3, 'member_designation')`), member-typed free text,
--     NULLABLE — NULL ONLY after erasure (3.12 RTBF, DL5 A: `anonymizeMember` NULLs it, the `workplace_requests` precedent, 0161 /
--     0164). ⛔ A directory attribute (`-133` cl.2 is ⛔ engaged), ⛔ an RBAC scope (`-132` cl.3 / `-133` cl.3 bind unchanged).
--   · THE GUARD (`member_designations_guard()`, BEFORE INSERT OR UPDATE — ⛔ DELETE: a trigger refusing DELETE would also fire on
--     the `ON DELETE CASCADE` from `members` that live-DB test cleanups rely on): an INSERT with a NULL designation is refused; an
--     UPDATE is admitted ONLY as the erasure — a non-NULL designation → NULL with every other column unchanged. Anything else
--     (a rewrite, an un-erase, a second erasure, any other column) is refused.
--   · The CHECKs are a literal ASCII BACKSTOP, WEAKER than the app rule (`packages/domain/src/member/designation.ts` —
--     `isValidDesignationText`, which folds every `\p{Nd}` before `hasSevenDigitRun`): `९८७६५४३` or `98765 43` pass them. The app
--     rule is authoritative (as `workplace.ts`'s doc says of 0161). ⛔ A CHECK requires the text (the erasure writes NULL).
--
-- SQLSTATE per operation (footgun #81(e)):
--   · an INSERT with a NULL designation, or ANY UPDATE but the erasure        → 23000 (the guard — a BEFORE trigger, ahead of the CHECKs)
--   · an INSERT breaching a CHECK (1 or 81 code points, a 7-digit ASCII run)  → 23514
--   · a DELETE by `twt_app` (⛔ grant), an UPDATE of any column but `designation` by `twt_app` (column grant),
--     a cross-tenant INSERT (RLS WITH CHECK)                                    → 42501
--
-- Grants: `twt_app` SELECT, INSERT and UPDATE ("designation") only (the erasure — 0161's column-scoped shape); `twt_service` SELECT
-- (the data export's jobs login — 0227 / 0241; footgun #76(e)); ⛔ DELETE to anyone. RLS ENABLE + FORCE with per-command tenant
-- policies (⛔ `FOR ALL`, ⛔ a DELETE leg — the 0161 / 0164 convention; the UPDATE leg is load-bearing: the erasure matches 0 rows
-- under FORCE without it, `-279` A12). The member FK is SINGLE-COLUMN (`members` has ⛔ `(pariwar_id, member_id)` UNIQUE — SF14).
-- Statement order: CREATE → FK → CHECKs → GRANT → ENABLE → FORCE → POLICY → index → function → trigger.

CREATE TABLE "member_designations" (
	"designation_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"designation" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);--> statement-breakpoint
-- FK → members.member_id (ON DELETE CASCADE, as 0031).
ALTER TABLE "member_designations" ADD CONSTRAINT "member_designations_member_id_members_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("member_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- 2 to 80 CODE POINTS (`char_length` — the app rule counts `[...s].length`).
ALTER TABLE "member_designations" ADD CONSTRAINT "member_designations_length_check" CHECK ("designation" IS NULL OR char_length("designation") BETWEEN 2 AND 80);--> statement-breakpoint
-- ⛔ A run of seven ASCII digits (a phone or an id typed into the box) — the 0161 `typed_name` backstop shape.
ALTER TABLE "member_designations" ADD CONSTRAINT "member_designations_digits_check" CHECK ("designation" IS NULL OR "designation" !~ '[0-9]{7}');--> statement-breakpoint
GRANT SELECT, INSERT ON "member_designations" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("designation") ON "member_designations" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "member_designations" TO twt_service;--> statement-breakpoint
ALTER TABLE "member_designations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "member_designations" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "member_designations_tenant_isolation_select" ON "member_designations" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_designations_tenant_isolation_insert" ON "member_designations" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- ⚠ Load-bearing: the erasure UPDATEs; without it the scrub silently updates 0 rows under FORCE (`-279` A12).
CREATE POLICY "member_designations_tenant_isolation_update" ON "member_designations" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- The current-value read (newest first) and the export / erasure walk of one member.
CREATE INDEX "member_designations_pariwar_member_created_idx" ON "member_designations" USING btree ("pariwar_id", "member_id", "created_at" DESC, "designation_id" DESC);--> statement-breakpoint
CREATE FUNCTION member_designations_guard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.designation IS NULL THEN
      RAISE EXCEPTION 'member_designations: a designation is recorded with its text — NULL only by erasure (Story 3.20 AC1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;

  -- THE ERASURE ARM, alone: a recorded designation → NULL with every other column unchanged.
  IF OLD.designation IS NOT NULL AND NEW.designation IS NULL
     AND (to_jsonb(NEW) - 'designation') IS NOT DISTINCT FROM (to_jsonb(OLD) - 'designation') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'member_designations: a designation is never rewritten — a change is a new row; only erasure NULLs it (Story 3.20 AC1)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "member_designations_guard" BEFORE INSERT OR UPDATE ON "member_designations" FOR EACH ROW EXECUTE FUNCTION member_designations_guard();
