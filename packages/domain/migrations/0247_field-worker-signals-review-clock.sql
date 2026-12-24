-- Migration 0247 — Story 13.6 code review (patch "the API role can set any `reviewed_at`"; I6, I7). Hand-authored — ⛔ never regenerate
-- (`db:generate` diffs against the 0020 snapshot; the migrator skips by the journal `when`). ⛔ NEVER edit 0246 (already applied on the
-- story's test database and, in time, everywhere): the guard function is REPLACED here — the 0246 body verbatim plus ONE refusal (d).
-- `reviewed_at` is the I7 floor ("after a reviewed pattern the sweep counts only captures AFTER it"), and nothing tied it to the clock or
-- to `opened_at`: the API role could write a future stamp that mutes a (worker, kind) until then, on a row that is frozen afterwards.
-- The trigger (`field_worker_signals_write_guard`) is unchanged — it calls the function by name, so `CREATE OR REPLACE` takes effect at
-- once. ⚠ Row 13-1e REPLACES this function again to admit the note scrub (KD2): start from THIS body.

CREATE OR REPLACE FUNCTION field_worker_signals_reject_unguarded_write()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- A pattern is born OPEN (the CHECK then holds every review column NULL): a reviewed row is never inserted.
    IF NEW.status IS DISTINCT FROM 'open' THEN
      RAISE EXCEPTION
        'field_worker_signals direct write rejected — a pattern is opened, never inserted reviewed (Story 13.6 I6); attempted status "%" for signal %',
        NEW.status, NEW.signal_id
        USING ERRCODE = 'P0001';
    END IF;
    RETURN NEW;
  END IF;

  -- (a) A REVIEWED pattern is frozen: ⛔ edit, ⛔ re-open, ⛔ the note scrub (row 13-1e REPLACES this function to admit it — KD2).
  IF OLD.status IS DISTINCT FROM 'open' THEN
    RAISE EXCEPTION
      'field_worker_signals direct write rejected — a reviewed pattern is never changed (Story 13.6 I6; the eight-year scrub is row 13-1e''s); attempted UPDATE of signal %',
      OLD.signal_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (b) The ONE update: open → reviewed, with the note's ciphertext (⛔ the scrub stamp).
  IF NEW.status IS DISTINCT FROM 'reviewed' OR NEW.note_scrubbed_at IS NOT NULL THEN
    RAISE EXCEPTION
      'field_worker_signals direct write rejected — an open pattern changes only by its review (Story 13.6 I6); attempted status "%" on signal %',
      NEW.status, OLD.signal_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (c) Everything but the review columns is IMMUTABLE (the 0205 jsonb form — a column added later is immutable by default).
  IF (to_jsonb(NEW) - 'status' - 'reviewed_at' - 'reviewed_by' - 'reviewed_by_display' - 'outcome' - 'context' - 'note_ciphertext' - 'note_scrubbed_at')
     IS DISTINCT FROM
     (to_jsonb(OLD) - 'status' - 'reviewed_at' - 'reviewed_by' - 'reviewed_by_display' - 'outcome' - 'context' - 'note_ciphertext' - 'note_scrubbed_at') THEN
    RAISE EXCEPTION
      'field_worker_signals direct write rejected — a pattern''s numbers, window and worker are immutable (Story 13.6 I3, I6); attempted a non-review change on signal %',
      OLD.signal_id
      USING ERRCODE = 'P0001';
  END IF;
  -- (d) Story 13.6 code review (0247): `reviewed_at` is the I7 FLOOR (the sweep counts only captures after it), so it is the DATABASE's
  -- word, ⛔ the writer's: never before the pattern was opened, never in the future (a future stamp would mute that (worker, kind) until
  -- then, and the row is frozen once reviewed — nothing could correct it). `reviewSignal` writes `now()`, which satisfies both.
  IF NEW.reviewed_at < OLD.opened_at OR NEW.reviewed_at > now() THEN
    RAISE EXCEPTION
      'field_worker_signals direct write rejected — a review is stamped by the database clock, never before the pattern was opened and never in the future (Story 13.6 I7); attempted reviewed_at "%" on signal %',
      NEW.reviewed_at, OLD.signal_id
      USING ERRCODE = 'P0001';
  END IF;
  RETURN NEW;
END;
$$;
