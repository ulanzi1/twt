// Story 6.27e (AC2, AC7; Task 1.4) — `visitNoteWithheld`, the ONE visit-note rule of the ground-inspection detail and the
// verifier console. Trustee-ratified `2026-11-27-521` C as built by author-commit `2026-11-29-530` VB1 (C) with the status
// conjunct: a reader whose own visit is pending reads a visit note only when they wrote it (6.27b Y8), or when it is the
// BRIEFING of their own still-scheduled visit (the row's inspector, `notes_is_briefing`, `status = 'scheduled'`). Every
// other case keeps the reason — `own_visit` and `check_failed` alike. Pure: ⛔ DB.

import { describe, expect, it } from 'vitest';

import { type VisitNoteRow, visitNoteWithheld, withheldUnlessAuthor } from '../../src/modules/claims/hidden-reader-notes.js';

// ⭐ Review round 2 (R9) — HEX LETTERS, on purpose: an all-digit id is its own upper-case form, so a `.toUpperCase()` "case
// variant" of it varies nothing and the M4 leg below would pass with `.toLowerCase()` gone from `normalizeActorId`.
const INSPECTOR = 'abcdefab-cdef-4bcd-8ef0-abcdefabcdef';
const SCHEDULER = '88888888-8888-4888-8888-888888888888';
const OTHER = '77777777-7777-4777-8777-777777777777';

const briefing = (over: Partial<VisitNoteRow> = {}): VisitNoteRow => ({
  inspectorActorId: INSPECTOR,
  notesAuthorActorId: SCHEDULER,
  notesIsBriefing: true,
  status: 'scheduled',
  ...over,
});

describe('visitNoteWithheld (Story 6.27e — `-521` C, `-530` VB1 (C) with the status conjunct)', () => {
  it('a reader nothing is hidden from reads every note (reason null ⇒ null)', () => {
    expect(visitNoteWithheld(null, briefing({ notesIsBriefing: false, inspectorActorId: OTHER }), INSPECTOR)).toBeNull();
  });

  it.each(['own_visit', 'check_failed'] as const)('⭐ the inspector reads the briefing of their own scheduled visit (%s — both hide branches allow it)', (reason) => {
    expect(visitNoteWithheld(reason, briefing(), INSPECTOR)).toBeNull();
  });

  it.each(['own_visit', 'check_failed'] as const)('the author branch is kept (6.27b Y8): the reader reads a note they wrote, briefing or not (%s)', (reason) => {
    expect(visitNoteWithheld(reason, briefing({ notesAuthorActorId: INSPECTOR, notesIsBriefing: false, status: 'completed' }), INSPECTOR)).toBeNull();
    expect(visitNoteWithheld(reason, briefing({ notesAuthorActorId: OTHER, inspectorActorId: SCHEDULER, notesIsBriefing: false }), OTHER)).toBeNull();
  });

  // ⭐ Review round 2 (R9) — the AUTHOR side of the same comparison: a stored case / space variant of the reader's own id.
  it('the author branch compares through `isSameActorId` (a stored upper-case, padded variant of the reader\'s id is still their note)', () => {
    expect(
      visitNoteWithheld('own_visit', briefing({ notesAuthorActorId: ` ${INSPECTOR.toUpperCase()} `, notesIsBriefing: false, status: 'completed', inspectorActorId: OTHER }), INSPECTOR),
    ).toBeNull();
    expect(withheldUnlessAuthor('check_failed', INSPECTOR.toUpperCase(), INSPECTOR)).toBeNull();
  });

  it.each(['own_visit', 'check_failed'] as const)('M2 — a reader who is ⛔ the row\'s inspector never reads its briefing (%s)', (reason) => {
    expect(visitNoteWithheld(reason, briefing(), OTHER)).toBe(reason);
  });

  it.each(['own_visit', 'check_failed'] as const)('M1 / M5 — a note ⛔ marked as the briefing stays withheld from the inspector, even when the scheduler wrote it (%s)', (reason) => {
    expect(visitNoteWithheld(reason, briefing({ notesIsBriefing: false }), INSPECTOR)).toBe(reason);
  });

  it.each(['superseded', 'completed', 'photo_refused', 'evidence_unavailable'])('M22 — a briefing on a row that is `%s` stays withheld from its inspector', (status) => {
    expect(visitNoteWithheld('own_visit', briefing({ status }), INSPECTOR)).toBe('own_visit');
    expect(visitNoteWithheld('check_failed', briefing({ status }), INSPECTOR)).toBe('check_failed');
  });

  it('a note-less row / an author-less legacy row reads the reason as before (6.27b Y3 kept — VB2 (A))', () => {
    expect(visitNoteWithheld('own_visit', briefing({ notesAuthorActorId: null, notesIsBriefing: false }), INSPECTOR)).toBe('own_visit');
    // An author-less row marked as a briefing (never written by the writers — they set both together) is the inspector's
    // own briefing by the marker; the author branch does ⛔ throw on the NULL.
    expect(visitNoteWithheld('own_visit', briefing({ notesAuthorActorId: null }), INSPECTOR)).toBeNull();
    expect(visitNoteWithheld('own_visit', briefing({ notesAuthorActorId: null }), OTHER)).toBe('own_visit');
  });

  it('M4 — the inspector compares through `isSameActorId` (a stored case / space variant still matches)', () => {
    expect(visitNoteWithheld('own_visit', briefing({ inspectorActorId: ` ${INSPECTOR.toUpperCase()} ` }), INSPECTOR)).toBeNull();
    expect(visitNoteWithheld('own_visit', briefing(), INSPECTOR.toUpperCase())).toBeNull();
  });

  it('captions keep `withheldUnlessAuthor`: an uploader who is ⛔ the reader stays withheld (Trap 2 — the helper is for notes only)', () => {
    expect(withheldUnlessAuthor('own_visit', SCHEDULER, INSPECTOR)).toBe('own_visit');
  });
});
