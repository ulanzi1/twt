-- Migration 0240 — Story 14.1a (PQ4 B — Decision `2026-12-16-595` item 5, Trustee-ratified: "The Panel decides and records it; two
-- Pariwar Admins then carry it out; ending also takes two"; `-597` Q1 A / Q2 A; the build decisions DL1–DL11, author-commit `-598`).
--
-- Hand-authored — ⛔ never regenerate (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`).
-- `0239` is LANDED and FROZEN: every change to the 14.1 tables is made HERE, ⛔ by editing `0239` (comments included).
-- Inline RLS in the SAME file, `0239`'s POLICY shape; ⛔ DELETE grant anywhere.
--
--   (a) `pariwar_disaster_decisions` — the Trustee Panel's RECORDED decision (DL1 A, DL2 "D-two"): one Trustee Panel account at the
--       Pariwar records it, a DIFFERENT one confirms it; only a CONFIRMED, un-withdrawn, un-revoked decision inside
--       `valid_from … valid_until` is LIVE. APPEND-ONLY: the app role may UPDATE only the lifecycle columns (`confirmed_*`,
--       `withdrawn_*`, `revoked_*`), each set ONCE. Every actor of a decision holds a `trustee_panel` grant at THAT Pariwar
--       (DL2 D-two — a `super_admin` grant alone does not; checked here for the app role, in the domain first).
--   (b) `pariwar_disaster_windows` gains `decision_id` (a SIGNED TERM — ⛔ in the app role's UPDATE grant) + a composite FK into the
--       decision's Pariwar; `activated_at` needs a `decision_id` (CHECK `NOT VALID` — pre-0240 test rows exist and were never
--       production); ONE window per decision (DL10 B — a partial UNIQUE over the windows not withdrawn).
--   (c) `pariwar_disaster_windows_decision_check` — an AFTER INSERT OR UPDATE ROW trigger (⛔ BEFORE: a BEFORE ROW trigger fires ahead
--       of the CHECKs and RLS `WITH CHECK`, which would turn 14.1's named-constraint legs into 23000). At INSERT and on the
--       activation transition only, at `clock_timestamp()`: a LIVE decision of THAT Pariwar whose cap ≥ the window's cap and whose
--       `valid_until` ≥ the window's `expires_at`; at activation, neither signer is the decision's recorder or confirmer (N3).
--       ⭐ It binds EVERY actor, the owner included (DL5 = A, the Panel's `-597` Q2 A: "No exception").
--   (d) `pariwar_disaster_window_signatures_signer_check` — BEFORE INSERT on the signatures: the signer is ⛔ the decision's recorder
--       or confirmer (N3, every actor), and (DL11 A, the app role only, as `0239`'s guard) holds a `pariwar_admin` grant at the
--       window's Pariwar. A window or decision it cannot see is LEFT to RLS and the FK (14.1's signature legs keep their codes).
--   (e) `pariwar_disaster_window_end_proposals` — the two-account END (DL7 A): one Pariwar Admin account proposes (with the reason),
--       a DIFFERENT one confirms; one open proposal per window; set-once lifecycle; both signers hold `pariwar_admin` at the Pariwar.
--   (f) `pariwar_disaster_windows_end_check` — AFTER UPDATE on the windows: an app-role `ended_early` needs a CONFIRMED end proposal
--       of THAT window (the confirm marks the proposal FIRST, then closes the window — the write order is load-bearing).
--   (g) Grants: the new lifecycle columns only; ⛔ `events_log` or any money table.
--   (h) ⭐ RE-EXAMINED 2026-12-16 (Story 14.1a) — `0239`'s header item (c) ("and whenever ANY non-global role gains
--       `disaster.declare`"): this story grants `disaster.declare` to `pariwar_admin`. Finding: `twt_service` SELECT on the windows
--       and signatures stays as `0239` left it (14.2's dispatcher still the reason); the API's actor-scoped active read stays scoped —
--       a Pariwar holder is passed `{ pariwarIds }`, ⛔ `'all'` (`listActiveDisasterWindows`; a live leg and a mutant hold it).
--       `twt_service` SELECT is granted on the two new tables in the same posture (a read across Pariwars for 14.2's dispatcher).
--
-- ⭐ DELIBERATE (checklist family 9): the DL11 / DL2 grant checks and the set-once guards bind `current_user = 'twt_app'` only (every
-- request runs as it — `scope-tx.ts` `SET LOCAL ROLE twt_app`), EXEMPTING the owner — the live-DB specs' fixtures and a migration's
-- repairs. RE-EXAMINE with `0239`'s own trigger: when a connection is granted writes here under a login that does NOT `SET ROLE twt_app`.
-- The recorded-decision precondition (c) and the N3 half of (d) bind EVERY role — DL5 = A.
--
-- ⛔ Touches `events_log`, its triggers, or any money table.

-- ── (a) pariwar_disaster_decisions ───────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "pariwar_disaster_decisions" (
	"decision_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"decision_ref" text NOT NULL,
	"max_monthly_claim_cap" integer NOT NULL,
	"valid_from" timestamp with time zone NOT NULL,
	"valid_until" timestamp with time zone NOT NULL,
	"summary" text NOT NULL,
	"recorded_by_actor_id" text NOT NULL,
	"recorded_by_display" text NOT NULL,
	"recorded_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_by_actor_id" text,
	"confirmed_by_display" text,
	"confirmed_at" timestamp with time zone,
	"withdrawn_at" timestamp with time zone,
	"withdraw_reason" text,
	"withdrawn_by_actor_id" text,
	"withdrawn_by_display" text,
	"revoked_at" timestamp with time zone,
	"revoked_by_actor_id" text,
	"revoked_by_display" text,
	"revoke_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pariwar_disaster_decisions_decision_pariwar_uq" UNIQUE ("decision_id", "pariwar_id"),
	CONSTRAINT "pariwar_disaster_decisions_ref_ck" CHECK ("decision_ref" = btrim("decision_ref") AND char_length("decision_ref") BETWEEN 1 AND 64),
	CONSTRAINT "pariwar_disaster_decisions_cap_ck" CHECK ("max_monthly_claim_cap" BETWEEN 1 AND 500),
	-- The longest declarable window: 30 days' lead (`DISASTER_WINDOW_MAX_LEAD_MS` — 720 hours, exact) THEN 12 calendar months counted
	-- in INDIA time (`expiresAtSql`'s arithmetic, in the window's own order — months do not commute with days).
	CONSTRAINT "pariwar_disaster_decisions_period_ck" CHECK (
		"valid_until" > "valid_from"
		AND "valid_until" <= ((("valid_from" + interval '720 hours') AT TIME ZONE 'Asia/Kolkata') + make_interval(months => 12)) AT TIME ZONE 'Asia/Kolkata'
	),
	CONSTRAINT "pariwar_disaster_decisions_summary_ck" CHECK ("summary" = btrim("summary") AND char_length("summary") BETWEEN 10 AND 2000),
	CONSTRAINT "pariwar_disaster_decisions_recorded_display_ck" CHECK (btrim("recorded_by_display") <> ''),
	-- Confirmed: all three or none; by a DIFFERENT account from the recorder (DL2 D-two); after the recording.
	CONSTRAINT "pariwar_disaster_decisions_confirmed_group_ck" CHECK (
		("confirmed_by_actor_id" IS NULL AND "confirmed_by_display" IS NULL AND "confirmed_at" IS NULL)
		OR ("confirmed_by_actor_id" IS NOT NULL AND "confirmed_by_display" IS NOT NULL AND btrim("confirmed_by_display") <> '' AND "confirmed_at" IS NOT NULL)
	),
	CONSTRAINT "pariwar_disaster_decisions_confirmer_differs_ck" CHECK ("confirmed_by_actor_id" IS NULL OR "confirmed_by_actor_id" <> "recorded_by_actor_id"),
	CONSTRAINT "pariwar_disaster_decisions_confirmed_after_recorded_ck" CHECK ("confirmed_at" IS NULL OR "confirmed_at" >= "recorded_at"),
	CONSTRAINT "pariwar_disaster_decisions_withdraw_reason_ck" CHECK ("withdraw_reason" IN ('withdrawn', 'proposal_stale')),
	CONSTRAINT "pariwar_disaster_decisions_withdraw_pair_ck" CHECK (("withdrawn_at" IS NULL) = ("withdraw_reason" IS NULL)),
	-- A person's withdrawal names the person; the automatic stale close names nobody (`0239`'s `withdraw_actor_ck` shape).
	CONSTRAINT "pariwar_disaster_decisions_withdraw_actor_ck" CHECK (
		("withdraw_reason" IS DISTINCT FROM 'withdrawn' OR ("withdrawn_by_actor_id" IS NOT NULL AND "withdrawn_by_display" IS NOT NULL AND btrim("withdrawn_by_display") <> ''))
		AND ("withdraw_reason" IS NOT DISTINCT FROM 'withdrawn' OR ("withdrawn_by_actor_id" IS NULL AND "withdrawn_by_display" IS NULL))
	),
	-- A pending decision is confirmed OR withdrawn, ⛔ both.
	CONSTRAINT "pariwar_disaster_decisions_confirmed_or_withdrawn_ck" CHECK ("confirmed_at" IS NULL OR "withdrawn_at" IS NULL),
	-- Revoked: all four or none, and only a CONFIRMED decision is revoked (a pending one is withdrawn).
	CONSTRAINT "pariwar_disaster_decisions_revoked_group_ck" CHECK (
		("revoked_at" IS NULL AND "revoked_by_actor_id" IS NULL AND "revoked_by_display" IS NULL AND "revoke_reason" IS NULL)
		OR ("revoked_at" IS NOT NULL AND "revoked_by_actor_id" IS NOT NULL AND "revoked_by_display" IS NOT NULL AND btrim("revoked_by_display") <> '' AND "revoke_reason" IS NOT NULL)
	),
	CONSTRAINT "pariwar_disaster_decisions_revoked_was_confirmed_ck" CHECK ("revoked_at" IS NULL OR ("confirmed_at" IS NOT NULL AND "revoked_at" >= "confirmed_at")),
	CONSTRAINT "pariwar_disaster_decisions_revoke_reason_ck" CHECK ("revoke_reason" IS NULL OR ("revoke_reason" = btrim("revoke_reason") AND char_length("revoke_reason") BETWEEN 10 AND 2000))
);
--> statement-breakpoint
CREATE INDEX "pariwar_disaster_decisions_pariwar_recorded_idx" ON "pariwar_disaster_decisions" ("pariwar_id", "recorded_at");--> statement-breakpoint
-- One Panel decision is recorded once per Pariwar — while it is not WITHDRAWN. A withdrawn (typo) or stale-closed (never confirmed)
-- decision never took effect, so the Panel records the same reference again; a REVOKED decision did, and keeps its reference.
CREATE UNIQUE INDEX "pariwar_disaster_decisions_ref_uq" ON "pariwar_disaster_decisions" ("pariwar_id", "decision_ref") WHERE "withdrawn_at" IS NULL;--> statement-breakpoint
GRANT SELECT, INSERT ON "pariwar_disaster_decisions" TO twt_app;--> statement-breakpoint
-- ⚠ This column grant is ALSO what lets the `FOR SHARE` reads in (c) and (d) run as `twt_app` (row locking needs UPDATE on a
-- column) — dropping it breaks those triggers with 42501.
GRANT UPDATE ("confirmed_by_actor_id", "confirmed_by_display", "confirmed_at", "withdrawn_at", "withdraw_reason", "withdrawn_by_actor_id", "withdrawn_by_display", "revoked_at", "revoked_by_actor_id", "revoked_by_display", "revoke_reason") ON "pariwar_disaster_decisions" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "pariwar_disaster_decisions" TO twt_service;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_decisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_decisions" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "pariwar_disaster_decisions_tenant_isolation_select" ON "pariwar_disaster_decisions" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "pariwar_disaster_decisions_tenant_isolation_write" ON "pariwar_disaster_decisions" AS PERMISSIVE FOR ALL TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

-- Does `actor` hold `role` at `scope_dimension = 'pariwar'` at Pariwar `p`? Read as the CALLER (⛔ SECURITY DEFINER): for the app
-- role, `role_grants`' RLS shows that Pariwar's rows only — the Pariwar the scope tx is bound to, which is the row's own (RLS on the
-- row being written already required it).
CREATE FUNCTION pariwar_disaster_holds_role(actor text, p uuid, wanted text) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM role_grants g
     WHERE g.user_id::text = actor AND g.pariwar_id = p AND g.role = wanted AND g.scope_dimension = 'pariwar'
  )
$$;--> statement-breakpoint

CREATE FUNCTION pariwar_disaster_decisions_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user <> 'twt_app' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.confirmed_at IS NOT NULL OR NEW.withdrawn_at IS NOT NULL OR NEW.revoked_at IS NOT NULL THEN
      RAISE EXCEPTION 'pariwar_disaster_decisions_guard: a decision is born pending — confirmed, withdrawn and revoked are set later (Story 14.1a)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NOT pariwar_disaster_holds_role(NEW.recorded_by_actor_id, NEW.pariwar_id, 'trustee_panel') THEN
      RAISE EXCEPTION 'pariwar_disaster_decisions_guard: the recorder holds no trustee_panel grant at this Pariwar (Story 14.1a DL2)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  -- Set once: never moved, never cleared.
  IF (OLD.confirmed_at IS NOT NULL AND (NEW.confirmed_at IS DISTINCT FROM OLD.confirmed_at OR NEW.confirmed_by_actor_id IS DISTINCT FROM OLD.confirmed_by_actor_id OR NEW.confirmed_by_display IS DISTINCT FROM OLD.confirmed_by_display))
     OR (OLD.withdrawn_at IS NOT NULL AND (NEW.withdrawn_at IS DISTINCT FROM OLD.withdrawn_at OR NEW.withdraw_reason IS DISTINCT FROM OLD.withdraw_reason OR NEW.withdrawn_by_actor_id IS DISTINCT FROM OLD.withdrawn_by_actor_id OR NEW.withdrawn_by_display IS DISTINCT FROM OLD.withdrawn_by_display))
     OR (OLD.revoked_at IS NOT NULL AND (NEW.revoked_at IS DISTINCT FROM OLD.revoked_at OR NEW.revoked_by_actor_id IS DISTINCT FROM OLD.revoked_by_actor_id OR NEW.revoked_by_display IS DISTINCT FROM OLD.revoked_by_display OR NEW.revoke_reason IS DISTINCT FROM OLD.revoke_reason)) THEN
    RAISE EXCEPTION 'pariwar_disaster_decisions_guard: confirmed, withdrawn and revoked are set once and never moved or cleared (Story 14.1a)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF (OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL AND NOT pariwar_disaster_holds_role(NEW.confirmed_by_actor_id, NEW.pariwar_id, 'trustee_panel'))
     OR (OLD.withdrawn_at IS NULL AND NEW.withdrawn_by_actor_id IS NOT NULL AND NOT pariwar_disaster_holds_role(NEW.withdrawn_by_actor_id, NEW.pariwar_id, 'trustee_panel'))
     OR (OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL AND NOT pariwar_disaster_holds_role(NEW.revoked_by_actor_id, NEW.pariwar_id, 'trustee_panel')) THEN
    RAISE EXCEPTION 'pariwar_disaster_decisions_guard: only a trustee_panel account at this Pariwar confirms, withdraws or revokes a decision (Story 14.1a DL2)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pariwar_disaster_decisions_guard" BEFORE INSERT OR UPDATE ON "pariwar_disaster_decisions" FOR EACH ROW EXECUTE FUNCTION pariwar_disaster_decisions_guard();--> statement-breakpoint

-- ── (b) the windows rest on a decision ───────────────────────────────────────────────────────────────────────────────
-- A signed term: the app role's column-level UPDATE grant (`0239`) does not name it, so it is fixed at insert.
ALTER TABLE "pariwar_disaster_windows" ADD COLUMN "decision_id" uuid;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_windows" ADD CONSTRAINT "pariwar_disaster_windows_decision_fk" FOREIGN KEY ("decision_id", "pariwar_id") REFERENCES "pariwar_disaster_decisions" ("decision_id", "pariwar_id");--> statement-breakpoint
-- `NOT VALID`: windows written before 0240 (14.1's test suites — never production) carry no decision; every NEW row is held by (c).
ALTER TABLE "pariwar_disaster_windows" ADD CONSTRAINT "pariwar_disaster_windows_activated_has_decision_ck" CHECK ("activated_at" IS NULL OR "decision_id" IS NOT NULL) NOT VALID;--> statement-breakpoint
-- DL10 B — one decision, one window (a withdrawn or stale proposal frees it; an activated or ended window keeps it).
CREATE UNIQUE INDEX "pariwar_disaster_windows_one_per_decision_uq" ON "pariwar_disaster_windows" ("decision_id") WHERE "withdrawn_at" IS NULL;--> statement-breakpoint

-- ── (c) the recorded-decision precondition — binds EVERY actor (DL5 A) ─────────────────────────────────────────────────
-- AFTER (⛔ BEFORE): CHECKs and RLS `WITH CHECK` answer first; the RI triggers (`RI_ConstraintTrigger_…`) sort ahead of this
-- lower-case name, so a bad FK answers 23503 first. Fires at INSERT and on the activation transition only — an owner time-travel
-- UPDATE of an already-set `activated_at` never fires it.
CREATE FUNCTION pariwar_disaster_windows_decision_check() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  d pariwar_disaster_decisions%ROWTYPE;
  t timestamptz := clock_timestamp();
BEGIN
  IF TG_OP = 'UPDATE' AND NOT (OLD.activated_at IS NULL AND NEW.activated_at IS NOT NULL) THEN
    RETURN NULL;
  END IF;
  SELECT * INTO d FROM pariwar_disaster_decisions
   WHERE decision_id = NEW.decision_id AND pariwar_id = NEW.pariwar_id
   FOR SHARE;
  IF NOT FOUND
     OR d.confirmed_at IS NULL OR d.withdrawn_at IS NOT NULL OR d.revoked_at IS NOT NULL
     OR d.valid_from > t OR d.valid_until < t
     OR d.max_monthly_claim_cap < NEW.monthly_claim_cap
     OR d.valid_until < NEW.expires_at THEN
    RAISE EXCEPTION 'pariwar_disaster_windows_decision_check: a window rests on a live recorded Panel decision of its Pariwar that covers its cap and its whole term (Story 14.1a)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF TG_OP = 'UPDATE' AND EXISTS (
       SELECT 1 FROM pariwar_disaster_window_signatures s
        WHERE s.window_id = NEW.window_id AND s.pariwar_id = NEW.pariwar_id
          AND s.signer_actor_id IN (d.recorded_by_actor_id, d.confirmed_by_actor_id)) THEN
    RAISE EXCEPTION 'pariwar_disaster_windows_decision_check: the account that recorded or confirmed the decision cannot sign a window resting on it (Story 14.1a N3)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pariwar_disaster_windows_decision_check" AFTER INSERT OR UPDATE ON "pariwar_disaster_windows" FOR EACH ROW EXECUTE FUNCTION pariwar_disaster_windows_decision_check();--> statement-breakpoint

-- ── (d) who may sign a window ─────────────────────────────────────────────────────────────────────────────────────────
CREATE FUNCTION pariwar_disaster_window_signatures_signer_check() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE
  w_pariwar uuid;
  w_decision uuid;
  rec text;
  conf text;
BEGIN
  SELECT w.pariwar_id, w.decision_id INTO w_pariwar, w_decision FROM pariwar_disaster_windows w WHERE w.window_id = NEW.window_id;
  IF NOT FOUND THEN
    RETURN NEW; -- left to RLS and the composite FK
  END IF;
  IF w_decision IS NOT NULL THEN
    SELECT d.recorded_by_actor_id, d.confirmed_by_actor_id INTO rec, conf
      FROM pariwar_disaster_decisions d WHERE d.decision_id = w_decision AND d.pariwar_id = w_pariwar
      FOR SHARE;
    IF FOUND AND (NEW.signer_actor_id = rec OR NEW.signer_actor_id IS NOT DISTINCT FROM conf) THEN
      RAISE EXCEPTION 'pariwar_disaster_window_signatures_signer_check: the account that recorded or confirmed the decision cannot sign a window resting on it (Story 14.1a N3)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
  END IF;
  IF current_user = 'twt_app' AND NOT pariwar_disaster_holds_role(NEW.signer_actor_id, w_pariwar, 'pariwar_admin') THEN
    RAISE EXCEPTION 'pariwar_disaster_window_signatures_signer_check: only a pariwar_admin account at this Pariwar signs a disaster window (Story 14.1a DL11)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pariwar_disaster_window_signatures_signer_check" BEFORE INSERT ON "pariwar_disaster_window_signatures" FOR EACH ROW EXECUTE FUNCTION pariwar_disaster_window_signatures_signer_check();--> statement-breakpoint

-- ── (e) the two-account end ───────────────────────────────────────────────────────────────────────────────────────────
CREATE TABLE "pariwar_disaster_window_end_proposals" (
	"proposal_id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"window_id" uuid NOT NULL,
	"pariwar_id" uuid NOT NULL,
	"proposed_by_actor_id" text NOT NULL,
	"proposed_by_display" text NOT NULL,
	"reason" text NOT NULL,
	"proposed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"confirmed_by_actor_id" text,
	"confirmed_by_display" text,
	"confirmed_at" timestamp with time zone,
	"withdrawn_at" timestamp with time zone,
	"withdraw_reason" text,
	"withdrawn_by_actor_id" text,
	"withdrawn_by_display" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pariwar_disaster_window_end_proposals_window_fk" FOREIGN KEY ("window_id", "pariwar_id") REFERENCES "pariwar_disaster_windows" ("window_id", "pariwar_id"),
	CONSTRAINT "pariwar_disaster_window_end_proposals_proposed_display_ck" CHECK (btrim("proposed_by_display") <> ''),
	-- Copied into the window's `end_note` at the confirm, so it satisfies `0239`'s `end_note_ck`.
	CONSTRAINT "pariwar_disaster_window_end_proposals_reason_ck" CHECK ("reason" = btrim("reason") AND char_length("reason") BETWEEN 10 AND 2000),
	CONSTRAINT "pariwar_disaster_window_end_proposals_confirmed_group_ck" CHECK (
		("confirmed_by_actor_id" IS NULL AND "confirmed_by_display" IS NULL AND "confirmed_at" IS NULL)
		OR ("confirmed_by_actor_id" IS NOT NULL AND "confirmed_by_display" IS NOT NULL AND btrim("confirmed_by_display") <> '' AND "confirmed_at" IS NOT NULL)
	),
	-- N4 — ending takes two DIFFERENT accounts, proven here.
	CONSTRAINT "pariwar_disaster_window_end_proposals_confirmer_differs_ck" CHECK ("confirmed_by_actor_id" IS NULL OR "confirmed_by_actor_id" <> "proposed_by_actor_id"),
	CONSTRAINT "pariwar_disaster_window_end_proposals_confirmed_after_ck" CHECK ("confirmed_at" IS NULL OR "confirmed_at" >= "proposed_at"),
	CONSTRAINT "pariwar_disaster_window_end_proposals_withdraw_reason_ck" CHECK ("withdraw_reason" IN ('withdrawn', 'proposal_stale')),
	CONSTRAINT "pariwar_disaster_window_end_proposals_withdraw_pair_ck" CHECK (("withdrawn_at" IS NULL) = ("withdraw_reason" IS NULL)),
	CONSTRAINT "pariwar_disaster_window_end_proposals_withdraw_actor_ck" CHECK (
		("withdraw_reason" IS DISTINCT FROM 'withdrawn' OR ("withdrawn_by_actor_id" IS NOT NULL AND "withdrawn_by_display" IS NOT NULL AND btrim("withdrawn_by_display") <> ''))
		AND ("withdraw_reason" IS NOT DISTINCT FROM 'withdrawn' OR ("withdrawn_by_actor_id" IS NULL AND "withdrawn_by_display" IS NULL))
	),
	CONSTRAINT "pariwar_disaster_window_end_proposals_confirmed_or_withdrawn_ck" CHECK ("confirmed_at" IS NULL OR "withdrawn_at" IS NULL)
);
--> statement-breakpoint
-- One OPEN end proposal per window.
CREATE UNIQUE INDEX "pariwar_disaster_window_end_proposals_one_open_uq" ON "pariwar_disaster_window_end_proposals" ("window_id") WHERE "confirmed_at" IS NULL AND "withdrawn_at" IS NULL;--> statement-breakpoint
CREATE INDEX "pariwar_disaster_window_end_proposals_pariwar_window_idx" ON "pariwar_disaster_window_end_proposals" ("pariwar_id", "window_id");--> statement-breakpoint
GRANT SELECT, INSERT ON "pariwar_disaster_window_end_proposals" TO twt_app;--> statement-breakpoint
GRANT UPDATE ("confirmed_by_actor_id", "confirmed_by_display", "confirmed_at", "withdrawn_at", "withdraw_reason", "withdrawn_by_actor_id", "withdrawn_by_display") ON "pariwar_disaster_window_end_proposals" TO twt_app;--> statement-breakpoint
GRANT SELECT ON "pariwar_disaster_window_end_proposals" TO twt_service;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_window_end_proposals" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "pariwar_disaster_window_end_proposals" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "pariwar_disaster_window_end_proposals_tenant_isolation_select" ON "pariwar_disaster_window_end_proposals" AS PERMISSIVE FOR SELECT TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "pariwar_disaster_window_end_proposals_tenant_isolation_write" ON "pariwar_disaster_window_end_proposals" AS PERMISSIVE FOR ALL TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);--> statement-breakpoint

CREATE FUNCTION pariwar_disaster_window_end_proposals_guard() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user <> 'twt_app' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.confirmed_at IS NOT NULL OR NEW.withdrawn_at IS NOT NULL THEN
      RAISE EXCEPTION 'pariwar_disaster_window_end_proposals_guard: an end proposal is born open — confirmed and withdrawn are set later (Story 14.1a)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    IF NOT pariwar_disaster_holds_role(NEW.proposed_by_actor_id, NEW.pariwar_id, 'pariwar_admin') THEN
      RAISE EXCEPTION 'pariwar_disaster_window_end_proposals_guard: only a pariwar_admin account at this Pariwar proposes or confirms an end (Story 14.1a DL11)'
        USING ERRCODE = 'integrity_constraint_violation';
    END IF;
    RETURN NEW;
  END IF;
  IF (OLD.confirmed_at IS NOT NULL AND (NEW.confirmed_at IS DISTINCT FROM OLD.confirmed_at OR NEW.confirmed_by_actor_id IS DISTINCT FROM OLD.confirmed_by_actor_id OR NEW.confirmed_by_display IS DISTINCT FROM OLD.confirmed_by_display))
     OR (OLD.withdrawn_at IS NOT NULL AND (NEW.withdrawn_at IS DISTINCT FROM OLD.withdrawn_at OR NEW.withdraw_reason IS DISTINCT FROM OLD.withdraw_reason OR NEW.withdrawn_by_actor_id IS DISTINCT FROM OLD.withdrawn_by_actor_id OR NEW.withdrawn_by_display IS DISTINCT FROM OLD.withdrawn_by_display)) THEN
    RAISE EXCEPTION 'pariwar_disaster_window_end_proposals_guard: confirmed and withdrawn are set once and never moved or cleared (Story 14.1a)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  IF OLD.confirmed_at IS NULL AND NEW.confirmed_at IS NOT NULL AND NOT pariwar_disaster_holds_role(NEW.confirmed_by_actor_id, NEW.pariwar_id, 'pariwar_admin') THEN
    RAISE EXCEPTION 'pariwar_disaster_window_end_proposals_guard: only a pariwar_admin account at this Pariwar proposes or confirms an end (Story 14.1a DL11)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NEW;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pariwar_disaster_window_end_proposals_guard" BEFORE INSERT OR UPDATE ON "pariwar_disaster_window_end_proposals" FOR EACH ROW EXECUTE FUNCTION pariwar_disaster_window_end_proposals_guard();--> statement-breakpoint

-- ── (f) an early end needs a CONFIRMED end proposal of that window (the app role) ───────────────────────────────────────
-- On the transition INTO `ended_early` (⛔ a later update of an ended row that keeps its reason — the supersede rewrite MOVES `ended_at`,
-- never `end_reason`; and ⛔ only from a still-open row: an `expired` close re-labelled `ended_early` is the same transition). Binds `twt_app` only, as
-- `0239`'s activation guard does: the owner-run fixtures that age or end windows directly survive; N4 itself is proved by the
-- proposal's own CHECK (`confirmer_differs_ck`).
CREATE FUNCTION pariwar_disaster_windows_end_check() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF current_user = 'twt_app'
     AND NEW.ended_at IS NOT NULL AND NEW.end_reason = 'ended_early' AND OLD.end_reason IS DISTINCT FROM 'ended_early'
     AND NOT EXISTS (
       SELECT 1 FROM pariwar_disaster_window_end_proposals p
        WHERE p.window_id = NEW.window_id AND p.pariwar_id = NEW.pariwar_id AND p.confirmed_at IS NOT NULL) THEN
    RAISE EXCEPTION 'pariwar_disaster_windows_end_check: an early end needs a confirmed end proposal by two different accounts (Story 14.1a N4)'
      USING ERRCODE = 'integrity_constraint_violation';
  END IF;
  RETURN NULL;
END
$$;--> statement-breakpoint
CREATE TRIGGER "pariwar_disaster_windows_end_check" AFTER UPDATE ON "pariwar_disaster_windows" FOR EACH ROW EXECUTE FUNCTION pariwar_disaster_windows_end_check();
