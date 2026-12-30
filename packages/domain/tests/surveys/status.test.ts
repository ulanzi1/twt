// surveyPhase + isLegalSurveyAct + deriveSurveyDisplayState — Story 10.15 (AC1, AC2), Story 7.22. Pure, DB-free.
//
// Exhaustive over every (phase, act) pair including the ILLEGAL ones.

import { describe, expect, it } from 'vitest';

import type { SurveyStatus } from '../../src/schema/surveys.js';
import { SURVEY_ACTS, type SurveyAct, type SurveyPhase, deriveSurveyDisplayState, isLegalSurveyAct, isSurveyOpen, surveyPhase } from '../../src/surveys/status.js';

const FROM = new Date('2026-09-01T00:00:00.000Z');
const UNTIL = new Date('2026-09-30T00:00:00.000Z');

function row(status: SurveyStatus, submittedAt: Date | null = null) {
  return { status, submittedAt, validFrom: FROM, validUntil: UNTIL };
}

describe('what can be done to a poll, by where it stands (Story 7.22)', () => {
  it('⭐ the phase: a draft that was sent waits; `published` is approved', () => {
    expect(surveyPhase(row('draft'))).toBe('draft');
    expect(surveyPhase(row('draft', FROM))).toBe('waiting');
    expect(surveyPhase(row('published'))).toBe('approved');
    expect(surveyPhase(row('closed'))).toBe('closed');
  });

  it.each<[SurveyPhase, SurveyAct[]]>([
    ['draft', ['edit', 'discard', 'send']],
    // ⛔ Not `edit` and not `discard`: it is taken back first (AC 2).
    ['waiting', ['take_back', 'approve', 'send_back']],
    // ⛔ Nothing in it changes, its dates neither (DL2 A).
    ['approved', ['stop']],
    // ⛔ The end: there is no reopening.
    ['closed', []],
  ])('%s allows exactly %o', (phase, legal) => {
    expect(SURVEY_ACTS.filter((act) => isLegalSurveyAct(phase, act))).toEqual(SURVEY_ACTS.filter((act) => legal.includes(act)));
  });
});

describe('deriveSurveyDisplayState', () => {
  it('reports draft for an unpublished survey regardless of the clock', () => {
    // The author has not asked anything yet — a draft whose window has already run out is still a
    // draft, not "expired".
    expect(deriveSurveyDisplayState(row('draft'), new Date('2026-10-15T00:00:00.000Z'))).toBe('draft');
    expect(deriveSurveyDisplayState(row('draft'), new Date('2026-08-01T00:00:00.000Z'))).toBe('draft');
  });

  it('⭐ reports waiting for a draft that was sent for approval, regardless of the clock (Story 7.22)', () => {
    for (const at of [new Date('2026-08-01T00:00:00.000Z'), FROM, new Date('2026-10-15T00:00:00.000Z')]) {
      expect(deriveSurveyDisplayState(row('draft', FROM), at)).toBe('waiting');
    }
  });

  it('reports closed for a closed survey regardless of the clock', () => {
    expect(deriveSurveyDisplayState(row('closed'), new Date('2026-09-15T00:00:00.000Z'))).toBe('closed');
  });

  it('reports scheduled before the window opens', () => {
    expect(deriveSurveyDisplayState(row('published'), new Date('2026-08-31T23:59:59.999Z'))).toBe('scheduled');
  });

  it('reports open inside the window', () => {
    expect(deriveSurveyDisplayState(row('published'), new Date('2026-09-15T00:00:00.000Z'))).toBe('open');
  });

  it('reports expired after the window', () => {
    expect(deriveSurveyDisplayState(row('published'), new Date('2026-10-01T00:00:00.000Z'))).toBe('expired');
  });

  // ⭐ THE BOUNDARY PAIR (AC2): valid_from INCLUSIVE, valid_until EXCLUSIVE. Asserted at EXACTLY the
  // two instants, not near them — an off-by-one here silently opens or closes a survey a moment early.
  it('treats valid_from as INCLUSIVE — exactly at valid_from the survey is open', () => {
    expect(deriveSurveyDisplayState(row('published'), FROM)).toBe('open');
    expect(isSurveyOpen(row('published'), FROM)).toBe(true);
  });

  it('treats valid_until as EXCLUSIVE — exactly at valid_until the survey is expired', () => {
    expect(deriveSurveyDisplayState(row('published'), UNTIL)).toBe('expired');
    expect(isSurveyOpen(row('published'), UNTIL)).toBe(false);
  });

  it('one millisecond before valid_until is still open', () => {
    expect(isSurveyOpen(row('published'), new Date(UNTIL.getTime() - 1))).toBe(true);
  });
});
