-- Migration 0239 — Story 14.1 (FR-98 disaster window; Decision `2026-12-15-594`, author-commit; AC1, TR6, TR8):
-- the per-Pariwar disaster-window declaration and its two-signer record, plus three NULLABLE, insert-only columns on
-- `cycle_freeze_commits` that record what a throttled commit held back.
--
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
-- Inline RLS in the SAME file, the `0050` (degraded-mode) POLICY shape — but ⛔ its DELETE grant (AC1).
--
--   (a) `pariwar_disaster_windows` — one row per proposal. Lifecycle columns (⛔ a state column — "active" is COMPUTED at read
--       time, as degraded mode does): `activated_at` (set by the confirm that lands the SECOND distinct signature), `withdrawn_at`
--       + `withdraw_reason` (a pending proposal withdrawn, or closed as stale), `ended_at` + `end_reason` (an INSTANT read as time —
--       a superseded window may carry a FUTURE `ended_at`, exactly like degraded mode's `revoked_at`). `monthly_claim_cap` 1..500:
--       a cap of 0 would be SUSPENSION, ⛔ throttling (N2); 500 = `MAX_CYCLE_SPAWN_POOLS` (G7).
--       TWO partial UNIQUEs (DL6): at most ONE pending and ONE active (activated, not ended) window per Pariwar. Neither can see
--       expiry (`now()` is not immutable — TR8): an expired-but-open active row is closed by the next confirm / end.
--       ⭐ The app role's UPDATE is COLUMN-LEVEL (review 2026-12-16, 14.1 chunk 1): only the lifecycle columns (activated / withdrawn /
--       ended / end_* / superseded_by) — the SIGNED TERMS (label, effective_from, duration, expires_at, cap, reason, proposed_at,
--       pariwar_id) cannot be rewritten after the signers approved them. A BEFORE INSERT OR UPDATE trigger ties `activated_at` to
--       the two signature rows: a window is born pending (never with `activated_at`), `activated_at` is set only while BOTH a
--       proposer and a confirmer row exist, and the APP role can never move or clear it once set (the owner can — time-travel fixtures) — "two accounts, proven by the database" now covers the activation, not only the
--       signatures table. (The superuser / owner keeps full UPDATE — migrations and the live-DB specs' time-travel fixtures.)
--   (b) `pariwar_disaster_window_signatures` — the proposer and the confirmer. UNIQUE (window_id, signer_actor_id) proves two
--       DIFFERENT ACCOUNTS (⛔ two people — N4); UNIQUE (window_id, role) at most one of each. App role: SELECT, INSERT only — an
--       app-role DELETE or UPDATE could undo "proven by the database". A composite FK (window_id, pariwar_id) keeps a signature in
--       its window's Pariwar.
--   (c) `twt_service` SELECT on both now, so Story 14.2's `apps/jobs` dispatcher and the API's actor-scoped active read
--       (`deps.serviceDb`) can read across Pariwars — GRANT only, ⛔ a `twt_service` policy: the production service login
--       bypasses RLS (the 0208 / 0227 / 0232 precedent), and the read binds the Pariwar set EXPLICITLY in its WHERE.
--       ⭐ DELIBERATE (checklist family 9): the service role reads EVERY Pariwar's windows — that is the point (14.2's dispatcher).
--       Re-examine when 14.2 lands (narrow it to the dispatcher's own role if one exists) and whenever ANY non-global role
--       gains `disaster.declare` (the API's actor-scoped read must then stay scoped — `listActiveDisasterWindows`' `'all'`).
--   (d) `cycle_freeze_commits` gains `disaster_window_id`, `disaster_budget_before`, `held_claim_ids` — NULL on the no-window path
--       (all three or none, CHECKed), and LOCKED after insert by a BEFORE UPDATE guard (TR6, BigDev "Lock them"): every other
--       column — `trigger_delivered` included — stays updatable exactly as today. ⚠ A BEFORE UPDATE trigger answers before any
--       CHECK (23000 from here).
--
-- ⛔ Touches `events_log`, its triggers, or any money table (AC7 / N7).

-- ── (a) pariwar_disaster_windows ─────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "pariwar_disaster_windows" (
	"window_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"disaster_label" text NOT NULL,
	"effective_from" timestamp with time zone NOT NULL,
	"expected_duration_months" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"monthly_claim_cap" integer NOT NULL,
	"reason" text NOT NULL,
	"proposed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"activated_at" timestamp with time zone,
	"withdrawn_at" timestamp with time zone,
	"withdraw_reason" text,
	"withdrawn_by_actor_id" text,
	"ended_at" timestamp with time zone,
	"ended_by_actor_id" text,
	"end_reason" text,
	"end_note" text,
	"superseded_by_window_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pariwar_disaster_windows_window_pariwar_uq" UNIQUE ("window_id", "pariwar_id"),
	CONSTRAINT "pariwar_disaster_windows_monthly_claim_cap_ck" CHECK ("monthly_claim_cap" BETWEEN 1 AND 500),
	CONSTRAINT "pariwar_disaster_windows_duration_ck" CHECK ("expected_duration_months" BETWEEN 1 AND 12),
	CONSTRAINT "pariwar_disaster_windows_label_ck" CHECK ("disaster_label" = btrim("disaster_label") AND char_length("disaster_label") BETWEEN 3 AND 120),
	CONSTRAINT "pariwar_disaster_windows_reason_ck" CHECK ("reason" = btrim("reason") AND char_length("reason") BETWEEN 10 AND 2000),
	CONSTRAINT "pariwar_disaster_windows_expires_after_effective_ck" CHECK ("expires_at" > "effective_from"),
	CONSTRAINT "pariwar_disaster_windows_withdraw_reason_ck" CHECK ("withdraw_reason" IN ('withdrawn', 'proposal_stale')),
	CONSTRAINT "pariwar_disaster_windows_withdraw_pair_ck" CHECK (("withdrawn_at" IS NULL) = ("withdraw_reason" IS NULL)),
	-- A person's withdrawal names the person; the automatic stale close names nobody.
	CONSTRAINT "pariwar_disaster_windows_withdraw_actor_ck" CHECK (("withdraw_reason" IS DISTINCT FROM 'withdrawn' OR "withdrawn_by_actor_id" IS NOT NULL) AND ("withdraw_reason" IS NOT DISTINCT FROM 'withdrawn' OR "withdrawn_by_actor_id" IS NULL)),
	CONSTRAINT "pariwar_disaster_windows_end_reason_ck" CHECK ("end_reason" IN ('ended_early', 'superseded', 'expired')),
	CONSTRAINT "pariwar_disaster_windows_end_pair_ck" CHECK (("ended_at" IS NULL) = ("end_reason" IS NULL)),
	-- A withdrawn proposal was never activated; only an activated window can end.
	CONSTRAINT "pariwar_disaster_windows_withdrawn_not_active_ck" CHECK ("withdrawn_at" IS NULL OR "activated_at" IS NULL),
	CONSTRAINT "pariwar_disaster_windows_ended_was_active_ck" CHECK ("ended_at" IS NULL OR "activated_at" IS NOT NULL),
	-- The successor is named exactly when the end is a supersession; an early end carries its holder and note.
	CONSTRAINT "pariwar_disaster_windows_superseded_by_ck" CHECK (("superseded_by_window_id" IS NOT NULL) = ("end_reason" IS NOT DISTINCT FROM 'superseded')),
	CONSTRAINT "pariwar_disaster_windows_ended_early_ck" CHECK ("end_reason" IS DISTINCT FROM 'ended_early' OR ("ended_by_actor_id" IS NOT NULL AND "end_note" IS NOT NULL)),
	-- Only an early end carries a holder and a note; a supersession or an expiry names nobody.
	CONSTRAINT "pariwar_disaster_windows_end_actor_ck" CHECK ("end_reason" IS NOT DISTINCT FROM 'ended_early' OR ("ended_by_actor_id" IS NULL AND "end_note" IS NULL)),
	-- Lifecycle order: proposed ≤ activated ≤ ended ≤ expires (every writer in the domain keeps it).
	CONSTRAINT "pariwar_disaster_windows_activated_after_proposed_ck" CHECK ("activated_at" IS NULL OR "activated_at" >= "proposed_at"),
	CONSTRAINT "pariwar_disaster_windows_ended_after_activated_ck" CHECK ("ended_at" IS NULL OR "ended_at" >= "activated_at"),
	CONSTRAINT "pariwar_disaster_windows_ended_by_expiry_ck" CHECK ("ended_at" IS NULL OR "ended_at" <= "expires_at"),
	CONSTRAINT "pariwar_disaster_windows_end_note_ck" CHECK ("end_note" IS NULL OR ("end_note" = btrim("end_note") AND char_length("end_note") BETWEEN 10 AND 2000)),
	CONSTRAINT "pariwar_disaster_windows_superseded_by_fk" FOREIGN KEY ("superseded_by_window_id", "pariwar_id") REFERENCES "pariwar_disaster_windows" ("window_id", "pariwar_id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "pariwar_disaster_windows_one_pending_uq" ON "pariwar_disaster_windows" ("pariwar_id") WHERE "activated_at" IS NULL AND "withdrawn_at" IS NULL AND "ended_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "pariwar_disaster_windows_one_active_uq" ON "pariwar_disaster_windows" ("pariwar_id") WHERE "activated_at" IS NOT NULL AND "ended_at" IS NULL;--> statement-breakpoint
CREATE INDEX "pariwar_disaster_windows_pariwar_proposed_idx" ON "pariwar_disaster_windows" ("pariwar_id", "proposed_at");--> statement-breakpoint
GRANT SELECT, INSERT ON "pariwar_disaster_windows" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("activated_at", "withdrawn_at", "withdraw_reason", "withdrawn_by_actor_id", "ended_at", "ended_by_actor_id", "end_reason", "end_note", "superseded_by_window_id") ON "pariwar_disaster_windows" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "pariwar_disaster_windows" TO twt_service;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_windows" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_windows" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "pariwar_disaster_windows_tenant_isolation_select" ON "pariwar_disaster_windows" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "pariwar_disaster_windows_tenant_isolation_write" ON "pariwar_disaster_windows" AS PERMISSIVE FOR ALL TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

CREATE FUNCTION pariwar_disaster_windows_activation_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.activated_at IS NOT NULL THEN
      RAISE EXCEPTION 'pariwar_disaster_windows_activation_guard: a window is born pending — activated_at is set by the confirm (Story 14.1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  -- ⭐ DELIBERATE (checklist family 9): the clauses below bind the APP REQUEST role `twt_app` only — every request runs as it
  -- (`scope-tx.ts` `SET LOCAL ROLE twt_app`, production included) — and EXEMPT the owner / superuser, whose writes are the live-DB
  -- specs' time-travel fixtures and a migration's repairs. RE-EXAMINE when (a) Story 14.2's `apps/jobs` dispatcher (or any other
  -- connection) is granted UPDATE on this table under a login role that does NOT `SET ROLE twt_app` — the literal-role test is
  -- then fail-open for it; or (b) the owner role changes. (A membership test would NOT do: a superuser is a member of every role.)
  --   · once set, the app role can never MOVE or CLEAR `activated_at` (it is the budget's start — DL2);
  --   · once set, it can never CLEAR `ended_at` or `withdrawn_at` — a window is never un-ended or un-withdrawn (the supersede
  --     rewrite MOVES `ended_at` earlier and stays allowed).
  IF current_user = 'twt_app' THEN
    IF OLD.activated_at IS NOT NULL AND NEW.activated_at IS DISTINCT FROM OLD.activated_at THEN
      RAISE EXCEPTION 'pariwar_disaster_windows_activation_guard: activated_at is set once and never moved by the app role (Story 14.1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF (OLD.ended_at IS NOT NULL AND NEW.ended_at IS NULL) OR (OLD.withdrawn_at IS NOT NULL AND NEW.withdrawn_at IS NULL) THEN
      RAISE EXCEPTION 'pariwar_disaster_windows_activation_guard: a window is never un-ended or un-withdrawn by the app role (Story 14.1)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  IF NEW.activated_at IS DISTINCT FROM OLD.activated_at AND NEW.activated_at IS NOT NULL AND OLD.activated_at IS NULL THEN
    IF (SELECT count(DISTINCT s.role) FROM pariwar_disaster_window_signatures s
         WHERE s.window_id = NEW.window_id AND s.pariwar_id = NEW.pariwar_id AND s.role IN ('proposer', 'confirmer')) <> 2 THEN
      RAISE EXCEPTION 'pariwar_disaster_windows_activation_guard: activated_at needs BOTH the proposer and the confirmer signature (Story 14.1 N4)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pariwar_disaster_windows_activation_guard" BEFORE INSERT OR UPDATE ON "pariwar_disaster_windows" FOR EACH ROW EXECUTE FUNCTION pariwar_disaster_windows_activation_guard();--> statement-breakpoint

-- ── (b) pariwar_disaster_window_signatures ───────────────────────────────────────────────────────────────────────────
CREATE TABLE "pariwar_disaster_window_signatures" (
	"signature_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"window_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"signer_actor_id" text NOT NULL,
	"signer_display" text NOT NULL,
	"role" text NOT NULL,
	"signed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pariwar_disaster_window_signatures_role_ck" CHECK ("role" IN ('proposer', 'confirmer')),
	CONSTRAINT "pariwar_disaster_window_signatures_display_ck" CHECK (btrim("signer_display") <> ''),
	CONSTRAINT "pariwar_disaster_window_signatures_one_per_signer_uq" UNIQUE ("window_id", "signer_actor_id"),
	CONSTRAINT "pariwar_disaster_window_signatures_one_per_role_uq" UNIQUE ("window_id", "role"),
	CONSTRAINT "pariwar_disaster_window_signatures_window_fk" FOREIGN KEY ("window_id", "pariwar_id") REFERENCES "pariwar_disaster_windows" ("window_id", "pariwar_id")
);
--> statement-breakpoint
GRANT SELECT, INSERT ON "pariwar_disaster_window_signatures" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "pariwar_disaster_window_signatures" TO twt_service;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_window_signatures" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_window_signatures" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "pariwar_disaster_window_signatures_tenant_isolation_select" ON "pariwar_disaster_window_signatures" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "pariwar_disaster_window_signatures_tenant_isolation_write" ON "pariwar_disaster_window_signatures" AS PERMISSIVE FOR ALL TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

-- ── (d) cycle_freeze_commits — what a throttled commit held back ─────────────────────────────────────────────────────
ALTER TABLE "cycle_freeze_commits" ADD COLUMN "disaster_window_id" uuid;--> statement-breakpoint
-- Composite (window_id, pariwar_id): a commit row can only name a window of ITS OWN Pariwar (MATCH SIMPLE — NULL on the no-window path skips it).
ALTER TABLE "cycle_freeze_commits" ADD CONSTRAINT "cycle_freeze_commits_disaster_window_fk" FOREIGN KEY ("disaster_window_id", "pariwar_id") REFERENCES "pariwar_disaster_windows" ("window_id", "pariwar_id");--> statement-breakpoint
ALTER TABLE "cycle_freeze_commits" ADD COLUMN "disaster_budget_before" integer;--> statement-breakpoint
ALTER TABLE "cycle_freeze_commits" ADD COLUMN "held_claim_ids" uuid[];--> statement-breakpoint
ALTER TABLE "cycle_freeze_commits" ADD CONSTRAINT "cycle_freeze_commits_disaster_all_or_none_ck" CHECK (("disaster_window_id" IS NULL AND "disaster_budget_before" IS NULL AND "held_claim_ids" IS NULL) OR ("disaster_window_id" IS NOT NULL AND "disaster_budget_before" IS NOT NULL AND "held_claim_ids" IS NOT NULL));--> statement-breakpoint
ALTER TABLE "cycle_freeze_commits" ADD CONSTRAINT "cycle_freeze_commits_disaster_budget_nonneg_ck" CHECK ("disaster_budget_before" IS NULL OR "disaster_budget_before" >= 0);--> statement-breakpoint
CREATE FUNCTION cycle_freeze_commits_disaster_columns_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.disaster_window_id IS DISTINCT FROM OLD.disaster_window_id
     OR NEW.disaster_budget_before IS DISTINCT FROM OLD.disaster_budget_before
     OR NEW.held_claim_ids IS DISTINCT FROM OLD.held_claim_ids THEN
    RAISE EXCEPTION
      'cycle_freeze_commits_disaster_columns_immutable: disaster_window_id, disaster_budget_before and held_claim_ids are fixed at insert (Story 14.1 TR6)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "cycle_freeze_commits_disaster_columns_immutable" BEFORE UPDATE ON "cycle_freeze_commits" FOR EACH ROW EXECUTE FUNCTION cycle_freeze_commits_disaster_columns_immutable();
