-- Migration 0230 — the module ARCHIVE sweep's indexes + the guard's two added rules (Story 12.6; Decision
-- `2026-12-04-552` QE3, QE8, QE11; 12.1 carried items C2 (d) and RVD4).
--
-- ⚠ HAND-AUTHORED (the 0021+ discipline, 0084's header): ⛔ `db:generate` — the drizzle snapshot is frozen at 0020.
-- ⛔ CONCURRENTLY: the migrator wraps each migration in a transaction (25001, 0096's header); the table is small (TWT
-- has ⛔ production deployment — 0193's header re-check trigger applies unchanged).
--
-- (1) Two PARTIAL indexes for `marketplace.selectDueArchiveModules` (`archive-sweep.ts`) — ONE statement, two arms:
--     • arm 1 `valid_until_reached`: `current_state <> 'archived' AND valid_until <= now()` — a draft, scheduled or
--       active offer past its end (C2 (c); 12.2's activation scan never touches a scheduled offer whose window passed).
--       Served by `marketplace_modules_unarchived_valid_until_idx (valid_until) WHERE current_state <> 'archived'` —
--       C2 (d)'s own wording; it holds only live rows, so the probe stays small as archived offers accumulate.
--     • arm 2 `slot_capacity_exhausted`: `current_state = 'active' AND slots_remaining = 0 AND valid_until > now()`.
--       Served by `marketplace_modules_active_no_places_idx (module_id) WHERE current_state = 'active' AND
--       slots_remaining = 0` — normally EMPTY between ticks.
--     The pending-send `NOT EXISTS` on each arm (QE11 (B)) is served by the EXISTING
--     `marketplace_lead_handoffs_pariwar_module_idx (pariwar_id, module_id)` — ⛔ new index there.
--
-- (2) `CREATE OR REPLACE FUNCTION marketplace_modules_reject_unguarded_state_write()` — 0193's body COPIED (every
--     earlier RAISE byte-identical: tests and MODULE_STATE_DIRECT_WRITE_MESSAGE_PREFIX match on the text), plus two
--     rules after (e) (RVD4, QE8):
--       (f) `OLD.current_state = 'archived'` ⇒ refuse — `archived` is terminal (`-427` QE6; `-552` QE6 (B) ⛔ restore).
--       (g) `slots_remaining` moves only on an `active` → `active` write — a place is taken only on an active module.
--     Same ERRCODE `P0001`, same message prefix. The trigger `marketplace_modules_state_write_guard` is unchanged (it
--     names the function, which is replaced in place). NO production writer is affected: the projector
--     (`marketplace/project.ts`) never writes an archived row (⛔ legal arm out of `archived`) and a lead refuses a
--     non-active module before projecting (`decideLead`). Test seeders that walked places after a state change were
--     re-ordered (story TR14).
CREATE INDEX "marketplace_modules_unarchived_valid_until_idx" ON "marketplace_modules" USING btree ("valid_until") WHERE current_state <> 'archived';--> statement-breakpoint
CREATE INDEX "marketplace_modules_active_no_places_idx" ON "marketplace_modules" USING btree ("module_id") WHERE current_state = 'active' AND slots_remaining = 0;--> statement-breakpoint
CREATE OR REPLACE FUNCTION marketplace_modules_reject_unguarded_state_write()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF current_setting('app.marketplace_module_state_writer', true) IS DISTINCT FROM 'on' THEN
      RAISE EXCEPTION
        'marketplace_modules direct write rejected — only the event-replay projector may create a module row (Story 12.1 I1); attempted INSERT of module %',
        NEW.module_id
        USING ERRCODE = 'P0001';
    END IF;
    -- WHAT, not just WHO: a guarded genesis INSERT must be the one legal genesis shape (I3).
    IF NEW.current_state IS DISTINCT FROM 'draft'
       OR NEW.state_event_version IS DISTINCT FROM 1
       OR NEW.slots_remaining IS DISTINCT FROM NEW.slot_capacity
       OR NEW.archive_reason IS NOT NULL THEN
      RAISE EXCEPTION
        'marketplace_modules direct write rejected — a genesis INSERT must be draft / version 1 / slots_remaining = slot_capacity / no archive_reason (Story 12.1 I3); attempted state "%" version % slots %/% reason % for module %',
        NEW.current_state, NEW.state_event_version, NEW.slots_remaining, NEW.slot_capacity, NEW.archive_reason, NEW.module_id
        USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  -- (a) WHO: an unguarded UPDATE of ANY column is refused — including a projected column alone.
  IF current_setting('app.marketplace_module_state_writer', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION
      'marketplace_modules direct write rejected — only the event-replay projector may update a module row (Story 12.1 I1); attempted UPDATE of module %',
      OLD.module_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (b) The manifest is IMMUTABLE (I2): everything except the six projected columns is unchanged, even
  -- when guarded. The chained-key form of 0189; a column added later is covered by default (C12).
  IF (to_jsonb(NEW) - 'current_state' - 'state_event_version' - 'slots_remaining' - 'archive_reason' - 'audit_id' - 'updated_at')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'current_state' - 'state_event_version' - 'slots_remaining' - 'archive_reason' - 'audit_id' - 'updated_at') THEN
    RAISE EXCEPTION
      'marketplace_modules direct write rejected — the module manifest is immutable after module.authored (Story 12.1 I2, QE11); attempted a content-column change on module %',
      OLD.module_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (c) The replay anchor strictly increases (I3).
  IF NEW.state_event_version <= OLD.state_event_version THEN
    RAISE EXCEPTION
      'marketplace_modules direct write rejected — state_event_version must strictly increase (Story 12.1 I3); attempted % -> % on module %',
      OLD.state_event_version, NEW.state_event_version, OLD.module_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (d) A place is taken one at a time: slots_remaining stays or drops by exactly 1 (I3, I5).
  IF NEW.slots_remaining IS DISTINCT FROM OLD.slots_remaining
     AND NEW.slots_remaining IS DISTINCT FROM OLD.slots_remaining - 1 THEN
    RAISE EXCEPTION
      'marketplace_modules direct write rejected — slots_remaining may only stay or drop by 1 (Story 12.1 I3); attempted % -> % on module %',
      OLD.slots_remaining, NEW.slots_remaining, OLD.module_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (e) A state change never takes a place (only a same-state lead does) (I3).
  IF NEW.current_state IS DISTINCT FROM OLD.current_state
     AND NEW.slots_remaining IS DISTINCT FROM OLD.slots_remaining THEN
    RAISE EXCEPTION
      'marketplace_modules direct write rejected — a state change must not move slots_remaining (Story 12.1 I3); attempted "%" -> "%" with slots % -> % on module %',
      OLD.current_state, NEW.current_state, OLD.slots_remaining, NEW.slots_remaining, OLD.module_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (f) Story 12.6 QE8 (RVD4) — `archived` is TERMINAL, enforced here too: ANY guarded UPDATE of an archived row is
  -- refused, whatever it changes. The state machine (`state.ts`, ⛔ arm out of `archived`) already refuses it; this is
  -- the backstop for a guarded writer bug (`-552` QE6 (B): restore is ⛔ built).
  IF OLD.current_state = 'archived' THEN
    RAISE EXCEPTION
      'marketplace_modules direct write rejected — an archived module is terminal (Story 12.6 QE8); attempted UPDATE of module %',
      OLD.module_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (g) Story 12.6 QE8 (RVD4) — a place is taken only by a lead, and a lead is taken only while the module is `active`
  -- and stays `active`: slots_remaining moves only on an active → active write. (d) still bounds the step to 1, (e)
  -- still refuses a move on a state change; this adds the state gate (12.1 `decideLead` refuses before projecting).
  IF NEW.slots_remaining IS DISTINCT FROM OLD.slots_remaining
     AND NOT (OLD.current_state = 'active' AND NEW.current_state = 'active') THEN
    RAISE EXCEPTION
      'marketplace_modules direct write rejected — a place is taken only on an active module (Story 12.6 QE8); attempted "%" -> "%" with slots % -> % on module %',
      OLD.current_state, NEW.current_state, OLD.slots_remaining, NEW.slots_remaining, OLD.module_id
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
