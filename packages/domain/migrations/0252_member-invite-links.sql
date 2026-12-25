-- Migration 0252 — A MEMBER'S INVITE LINK: the one opaque code in the link a member may send to a colleague (Story 13.7, Task 1; AC5 /
-- AC9; Decision `2026-12-25-640` QE1 A / QE3 A / QE9 A). Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020
-- snapshot; the migrator skips by the journal `when`). Number: `0249`–`0251` are held by the unpushed branch `story/6-22f-…` ⇒ `0252`,
-- journal `when` after its last; the later lander renumbers.
--
--   · member_invite_links — ONE row per member (`member_id` UNIQUE), created on first use, the same code ever after. `link_code` is the
--     12-character base62 code of the app-link grammar (`-312` AL2: `<origin>/invite?c=<code>` — ⛔ a name, ⛔ a member id, ⛔ a credential),
--     NULLABLE — NULL ONLY after erasure (QE9 A: `anonymizeMember` NULLs it; that a link existed, and since when, stays). ⛔ A record of
--     inviting: ⛔ a count, ⛔ a recipient, ⛔ when it was used (I2, I3). Story 13.8 resolves the code; ⛔ anything reads it by value here.
--   · THE GUARD (`member_invite_links_guard()`, BEFORE INSERT OR UPDATE — ⛔ DELETE: 0248's reason, the `ON DELETE CASCADE` cleanups):
--     an INSERT without a code is refused; an UPDATE is admitted ONLY as the erasure — code → NULL with every other column unchanged.
--     A new code for an erased member, a changed code, a second erasure: all refused (13.7-C4 — a NEW link needs a new rule).
--
-- SQLSTATE per operation (footgun #81(e)):
--   · an INSERT with a NULL code, or ANY UPDATE but the erasure                → 23000 (the guard — a BEFORE trigger, ahead of the CHECK)
--   · an INSERT whose code is not 12 base62 characters                          → 23514
--   · a second row for a member, or a code another member holds                 → 23505 (`…_member_id_uq` / `…_link_code_uq`)
--   · a DELETE by `twt_app` (⛔ grant), an UPDATE of any column but `link_code` by `twt_app` (column grant),
--     a cross-tenant INSERT (RLS WITH CHECK)                                    → 42501
--
-- Grants: `twt_app` SELECT, INSERT and UPDATE ("link_code") only (the erasure — 0248's column-scoped shape); `twt_service` SELECT (the
-- data export's jobs login — 0248 / 0241; footgun #76(e)); ⛔ DELETE to anyone. RLS ENABLE + FORCE with per-command tenant policies (⛔
-- `FOR ALL`, ⛔ a DELETE leg; the UPDATE leg is load-bearing: the erasure matches 0 rows under FORCE without it, `-279` A12). The member FK
-- is SINGLE-COLUMN (`members` has ⛔ `(pariwar_id, member_id)` UNIQUE — SF14).
-- Statement order: CREATE → FK → CHECK → GRANT → ENABLE → FORCE → POLICY → function → trigger.

CREATE TABLE "member_invite_links" (
	"invite_link_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"member_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"link_code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "member_invite_links_member_id_uq" UNIQUE("member_id"),
	CONSTRAINT "member_invite_links_link_code_uq" UNIQUE("link_code")
);--> statement-breakpoint
-- FK → members.member_id (ON DELETE CASCADE, as 0248).
ALTER TABLE "member_invite_links" ADD CONSTRAINT "member_invite_links_member_id_members_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."members"("member_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- ⚠ LOCKSTEP with `MEMBER_INVITE_LINK_CODE_PATTERN` (schema) and `APP_LINK_CODE_PATTERN` (contracts) — the app-link code, 12 base62.
ALTER TABLE "member_invite_links" ADD CONSTRAINT "member_invite_links_link_code_check" CHECK ("link_code" IS NULL OR "link_code" ~ '^[0-9A-Za-z]{12}$');--> statement-breakpoint
GRANT SELECT, INSERT ON "member_invite_links" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("link_code") ON "member_invite_links" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "member_invite_links" TO twt_service;--> statement-breakpoint
ALTER TABLE "member_invite_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "member_invite_links" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "member_invite_links_tenant_isolation_select" ON "member_invite_links" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "member_invite_links_tenant_isolation_insert" ON "member_invite_links" AS PERMISSIVE FOR INSERT TO "twt_app" WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
-- ⚠ Load-bearing: the erasure UPDATEs; without it the scrub silently updates 0 rows under FORCE (`-279` A12).
CREATE POLICY "member_invite_links_tenant_isolation_update" ON "member_invite_links" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE FUNCTION member_invite_links_guard()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.link_code IS NULL THEN
      RAISE EXCEPTION 'member_invite_links: an invite link is recorded with its code — NULL only by erasure (Story 13.7 AC9)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;

  -- THE ERASURE ARM, alone: a recorded code → NULL with every other column unchanged.
  IF OLD.link_code IS NOT NULL AND NEW.link_code IS NULL
     AND (to_jsonb(NEW) - 'link_code') IS NOT DISTINCT FROM (to_jsonb(OLD) - 'link_code') THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION 'member_invite_links: a link code is never changed or given again — only erasure NULLs it (Story 13.7 AC5, AC9)'
    USING ERRCODE = 'integrity_constraint_violation';
END;
$$;--> statement-breakpoint
CREATE TRIGGER "member_invite_links_guard" BEFORE INSERT OR UPDATE ON "member_invite_links" FOR EACH ROW EXECUTE FUNCTION member_invite_links_guard();
