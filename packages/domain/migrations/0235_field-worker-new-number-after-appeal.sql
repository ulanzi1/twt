-- Migration 0235 — a field worker brought back on a NEW mobile number after an appeal allowed on a member's number (Story 13.3e, Task 1;
-- the Panel's `2026-12-09-571` item 2 (Q2), Trustee-ratified, as widened by `2026-12-09-573` Q3 B; the author's `2026-12-09-572` QE2, QE3).
--
-- ⚠ DO NOT REGENERATE with `db:generate` (the 0021+ discipline): HAND-AUTHORED; it carries ONLY this story's DDL. No snapshot file.
-- ⛔ Edit 0200 / 0201 / 0207 / 0232. The journal `when` sits above 0234's ([[project_sibling_migration_when_order_shared_db]]).
--
-- (1) THE GUARD FUNCTION is REPLACED (`CREATE OR REPLACE` — the trigger keeps pointing at it), COPIED FROM 0207 (the LAST definition —
--     ⛔ 0200's or 0201's older bodies; TR2). ONE rule is added and one widened: (b′), between (t′) and (b), lets the two mobile columns
--     (`mobile_ciphertext`, `mobile_blind_index`) change ONLY on the restoring write of `field_worker.ending_undone` with cause
--     `appeal_allowed_new_number` — the number writer variable (`app.field_worker_number_writer`, set by the projector for that cause
--     ONLY, nested inside the undo writer) and the undo writer both on, OLD `terminated`, NEW not, BOTH columns changed — and refuses
--     every other change of them with a message under the shared prefix `field_workers direct write rejected` (G25 —
--     `isFieldWorkerStateDirectWriteError` matches it); (b) then leaves the two columns to (b′). Every other rule — INSERT, (a), (t′),
--     (b) for every other column, (c), (d′), (e′), (f) — is 0207's, word for word. The name and every other identity column stay
--     immutable (I4). ⚠ The database does NOT check that the new number is free of members or live workers — the API does, under the
--     number-role lock (I8); the live-number index (`field_workers_pariwar_mobile_live_uq`) still backstops a live duplicate.
--     ⭐ SUPERSEDES BY NAME (`-572`): 0207's header instruction "STORY 13.1e (the 8-year scrub) must `CREATE OR REPLACE` THIS body (copy
--     0207 …)" — ⚠ Story 13.1e's scrub migration must copy THIS body (0235's), carry (t′) AND (b′) forward, and treat a worker whose
--     appeal was allowed and who waits for a new number like one with an OPEN appeal (deferred-work 13.3e-KD1).
--
-- (2) `field_worker_login_index` — the sign-in index row of a worker is REPLACED when their number changes (QE3 A; `-557` item 1, "one row
--     per worker", KEPT): `twt_app` may UPDATE `blind_index` ONLY (a COLUMN grant — ⛔ `pariwar_id`, ⛔ `field_worker_id`), in its own
--     Pariwar ONLY (a per-command UPDATE policy, `USING` and `WITH CHECK` the 0232 scope). ⛔ DELETE; ⛔ `twt_service` UPDATE (the backfill
--     only inserts). ⭐ SUPERSEDES BY NAME (`-572`): 0232's header sentence "⛔ UPDATE, ⛔ DELETE: the number and the Pariwar of a worker
--     never change (the 0200 guard)" — the NUMBER now changes on (1)'s one write; the Pariwar still never does, and DELETE stays refused.
--     Drizzle mirror: `packages/domain/src/policies/field-worker-login-rls.ts`.
-- Statement order: guard function → GRANT → POLICY.
CREATE OR REPLACE FUNCTION field_workers_reject_unguarded_state_write()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF current_setting('app.field_worker_state_writer', true) IS DISTINCT FROM 'on' THEN
      RAISE EXCEPTION
        'field_workers direct write rejected — only the event-replay projector may create a field-worker row (Story 13.1 I1); attempted INSERT of field worker %',
        NEW.field_worker_id
        USING ERRCODE = 'P0001';
    END IF;
    -- WHAT, not just WHO: a guarded genesis INSERT must be the one legal genesis shape (I3) — and has no approver (13.1a).
    IF NEW.current_state IS DISTINCT FROM 'pending_kyc'
       OR NEW.kyc_status IS DISTINCT FROM 'pending'
       OR NEW.state_event_version IS DISTINCT FROM 1
       OR NEW.state_reason_code IS NOT NULL
       OR NEW.ended_on IS NOT NULL
       OR NEW.district IS NULL
       OR length(btrim(NEW.district)) = 0
       OR NEW.approved_by_display IS NOT NULL THEN
      RAISE EXCEPTION
        'field_workers direct write rejected — a genesis INSERT must be pending_kyc / kyc pending / version 1 / no reason / no ended_on / a non-blank district / no approver (Story 13.1 I3, 13.1a); attempted state "%" kyc "%" version % reason % for field worker %',
        NEW.current_state, NEW.kyc_status, NEW.state_event_version, NEW.state_reason_code, NEW.field_worker_id
        USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  -- (a) WHO: an unguarded UPDATE of ANY column is refused — including a projected column alone.
  IF current_setting('app.field_worker_state_writer', true) IS DISTINCT FROM 'on' THEN
    RAISE EXCEPTION
      'field_workers direct write rejected — only the event-replay projector may update a field-worker row (Story 13.1 I1); attempted UPDATE of field worker %',
      OLD.field_worker_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (t′) A terminated worker leaves `terminated` ONLY by an undo (Story 13.1f AD4, `-454` Q1 A): the undo writer variable is on, the
  -- row leaves `terminated`, `ended_on` is cleared, and the district and the KYC status are kept. Any other UPDATE of a terminated row
  -- is refused. The TARGET ("as they were") is the command's and the projector's to check, not this rule's.
  IF OLD.current_state = 'terminated'
     AND (current_setting('app.field_worker_undo_writer', true) IS DISTINCT FROM 'on'
          OR NEW.current_state = 'terminated'
          OR NEW.ended_on IS NOT NULL
          OR NEW.district IS DISTINCT FROM OLD.district
          OR NEW.kyc_status IS DISTINCT FROM OLD.kyc_status) THEN
    RAISE EXCEPTION
      'field_workers direct write rejected — a terminated field worker leaves terminated only by an undo (Story 13.1f AD4); attempted UPDATE of field worker %',
      OLD.field_worker_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (b′) Story 13.3e (`2026-12-09-571` item 2, Trustee-ratified; `2026-12-09-572` QE2 / QE3; I4) — the worker's MOBILE NUMBER (its Tier-1
  -- ciphertext AND its per-Pariwar keyed hash) changes ONLY on the restoring write after an appeal allowed on a member's number: the
  -- number writer variable (`app.field_worker_number_writer`, set by the projector for `field_worker.ending_undone` with cause
  -- `appeal_allowed_new_number` ONLY, nested inside the undo writer) AND the undo writer are on, the row leaves `terminated` (rule (t′)
  -- above has already held the rest of that write to an undo's shape), and BOTH columns change. Any other change of either column —
  -- unguarded, on a live row, with one writer only, or one column without the other — is refused here.
  IF NEW.mobile_ciphertext IS DISTINCT FROM OLD.mobile_ciphertext OR NEW.mobile_blind_index IS DISTINCT FROM OLD.mobile_blind_index THEN
    IF current_setting('app.field_worker_number_writer', true) IS DISTINCT FROM 'on'
       OR current_setting('app.field_worker_undo_writer', true) IS DISTINCT FROM 'on'
       OR OLD.current_state IS DISTINCT FROM 'terminated'
       OR NEW.current_state = 'terminated'
       OR NEW.mobile_ciphertext IS NOT DISTINCT FROM OLD.mobile_ciphertext
       OR NEW.mobile_blind_index IS NOT DISTINCT FROM OLD.mobile_blind_index THEN
      RAISE EXCEPTION
        'field_workers direct write rejected — a field worker''s mobile number changes only when a Pariwar Admin gives a new number after an allowed appeal (Story 13.3e); attempted a mobile change on field worker %',
        OLD.field_worker_id
        USING ERRCODE = 'P0001';
    END IF;
  END IF;
  -- (b) The identity is IMMUTABLE (I2): everything except the eight projected columns, the approver (rule (f)) and — Story 13.3e — the
  -- two mobile columns (rule (b′) above owns every change of them) is unchanged, even when guarded. The chained-key form of 0189; a
  -- column added later is covered by default (C8 (c)).
  IF (to_jsonb(NEW) - 'current_state' - 'state_event_version' - 'kyc_status' - 'state_reason_code' - 'district' - 'ended_on' - 'audit_id' - 'updated_at' - 'approved_by_display' - 'mobile_ciphertext' - 'mobile_blind_index')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'current_state' - 'state_event_version' - 'kyc_status' - 'state_reason_code' - 'district' - 'ended_on' - 'audit_id' - 'updated_at' - 'approved_by_display' - 'mobile_ciphertext' - 'mobile_blind_index') THEN
    RAISE EXCEPTION
      'field_workers direct write rejected — a field worker''s identity is immutable after field_worker.registered (Story 13.1 I2, QE15); attempted an identity-column change on field worker %',
      OLD.field_worker_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (c) The replay anchor strictly increases (I3).
  IF NEW.state_event_version <= OLD.state_event_version THEN
    RAISE EXCEPTION
      'field_workers direct write rejected — state_event_version must strictly increase (Story 13.1 I3); attempted % -> % on field worker %',
      OLD.state_event_version, NEW.state_event_version, OLD.field_worker_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (d′) An identity attestation is never withdrawn by a write: kyc_status never goes completed → pending (I3).
  IF OLD.kyc_status = 'completed' AND NEW.kyc_status = 'pending' THEN
    RAISE EXCEPTION
      'field_workers direct write rejected — kyc_status never goes completed -> pending (Story 13.1 I3); attempted on field worker %',
      OLD.field_worker_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (e′) A move of reporting district (`field_worker.posted`) changes the district ONLY (I3, QE17).
  IF NEW.district IS DISTINCT FROM OLD.district
     AND (NEW.current_state IS DISTINCT FROM OLD.current_state
          OR NEW.kyc_status IS DISTINCT FROM OLD.kyc_status
          OR NEW.state_reason_code IS DISTINCT FROM OLD.state_reason_code
          OR NEW.ended_on IS DISTINCT FROM OLD.ended_on) THEN
    RAISE EXCEPTION
      'field_workers direct write rejected — a district change must not coincide with a state, kyc, reason or ended_on change (Story 13.1 I3); attempted on field worker %',
      OLD.field_worker_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (f) The approver (Story 13.1a, decision -447 item 2) is set ONCE: NULL → a value, in the `pending_kyc → active` write only.
  IF NEW.approved_by_display IS DISTINCT FROM OLD.approved_by_display
     AND NOT (OLD.approved_by_display IS NULL
              AND NEW.approved_by_display IS NOT NULL
              AND OLD.current_state = 'pending_kyc'
              AND NEW.current_state = 'active') THEN
    RAISE EXCEPTION
      'field_workers direct write rejected — approved_by_display is set once, by the approval (pending_kyc -> active), and never changed (Story 13.1a); attempted on field worker %',
      OLD.field_worker_id
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
GRANT UPDATE ("blind_index") ON "field_worker_login_index" TO twt_app;--> statement-breakpoint
CREATE POLICY "field_worker_login_index_tenant_isolation_update" ON "field_worker_login_index" AS PERMISSIVE FOR UPDATE TO "twt_app" USING (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid) WITH CHECK (pariwar_id = nullif(current_setting('app.pariwar_id', true), '')::uuid);
