// The polls page's view-model — Story 10.15 (Task 8/11), Story 7.22 (AC 1, 6, 10, 16; S6, S16, S19 to S21). Pure, render-free.
//
// ⚠ These are NECESSARY BUT NOT SUFFICIENT: `surveys-page.test.tsx` asserts the same sentences at the RENDER (the 10.10 AC9 lesson).

import type { SurveyDecision, SurveyResponse } from '@twt/contracts';
import { SURVEY_DISPLAY_STATES } from '@twt/contracts';
import { describe, expect, it } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { SURVEY_STALE_PAGE_CODES } from '../src/api/hooks.js';
import {
  type EditorState,
  decisionTexts,
  displayStateLabel,
  emptyEditor,
  isReasonAsked,
  loadIntoEditor,
  optionSharePct,
  pollErrorWords,
  pollStateLabel,
  thresholdLabel,
  toDraftBody,
} from '../src/modules/surveys/derive.js';
import { resolveEn } from '../src/modules/surveys/i18n-en.js';

describe('the names of the states (S6, S21)', () => {
  it('the filter', () => {
    expect(SURVEY_DISPLAY_STATES.map(displayStateLabel)).toEqual(['Draft', 'Waiting for a trustee', 'Approved, opens later', 'Open', 'Ended', 'Stopped or discarded']);
  });

  it('⭐ one poll: with its decision, and with which end it came to', () => {
    const waits = { approved_at: null } as SurveyDecision;
    const stands = { approved_at: '2026-12-30T00:00:00.000Z' } as SurveyDecision;
    const at = '2026-12-01T00:00:00.000Z';
    const label = (display_state: SurveyResponse['display_state'], decision: SurveyDecision | null = null, published_at: string | null = at) =>
      pollStateLabel({ display_state, decision, published_at });
    expect([label('expired'), label('expired', waits), label('expired', stands)]).toEqual(['Ended, not decided', 'Ended, not decided', 'Decided']);
    expect([label('closed'), label('closed', null, null)]).toEqual(['Stopped', 'Discarded']);
    expect([label('draft', null, null), label('waiting', null, null), label('scheduled'), label('open')]).toEqual(['Draft', 'Waiting for a trustee', 'Approved, opens later', 'Open']);
  });
});

describe('optionSharePct', () => {
  it('is of the voters, and 0 rather than NaN when nobody voted', () => {
    expect([optionSharePct(3, 4), optionSharePct(4, 4), optionSharePct(1, 3), optionSharePct(0, 0)]).toEqual([75, 100, 33, 0]);
  });
});

// ⭐ LBD-1 — the threshold copy IS the control, not decoration.
describe('thresholdLabel', () => {
  const ALL = [thresholdLabel(4, null, null), thresholdLabel(25, 20, true), thresholdLabel(5, 20, false)];

  it('⭐ S21: the three arms', () => {
    expect(ALL).toEqual([
      '4 votes. No number was hoped for.',
      '25 votes: the 20 hoped for have been reached. This only shows how many took part.',
      '5 of the 20 votes hoped for. This only shows how many took part.',
    ]);
  });

  it('NEVER uses a governance verb or the word quorum, in any of its three arms', () => {
    for (const label of ALL) for (const word of ['quorum', 'passed', 'carried', 'approved', 'ratified', 'decided', 'not met']) expect(label.toLowerCase()).not.toContain(word);
  });
});

describe('is a reason asked for (AC 10)', () => {
  it.each<[string, string[] | null, string[], boolean]>([
    ['nothing picked yet', [], ['a'], false],
    ['the leader', ['a'], ['a'], false],
    ['another', ['b'], ['a'], true],
    ['the leader and another', ['a', 'b'], ['a'], false],
    ['one of a tie', ['b'], ['a', 'b'], false],
    ['something else', null, ['a'], true],
    ['something else, nobody voted', null, [], false],
    ['a choice, nobody voted', ['a'], [], false],
  ])('%s', (_name, picked, leading, asked) => {
    expect(isReasonAsked(picked, leading)).toBe(asked);
  });
});

describe('the words of a refusal (S13, S15, S16, S21)', () => {
  const said = (code: string, writer = false, status = 409) => pollErrorWords(new ApiError(status, code, 'raw server text'), writer);

  it.each([
    ['survey.invalid_state', 'This poll has changed since you opened it. Look at it again.'],
    ['survey.not_found', 'This poll has changed since you opened it. Look at it again.'],
    ['survey.own_poll', 'A trustee who did not write this poll must approve it.'],
    ['tone_review.required', 'A trustee who did not write this poll must approve it.'],
    ['survey.end_passed', 'The end date has passed. Send it back so that the writer can set a new one.'],
    ['survey.not_ended', 'This poll has not ended yet.'],
    ['survey.decision_exists', 'There is already a decision on this poll.'],
    ['survey.decision_waiting', 'A decision is waiting. Withdraw it first.'],
    ['survey.decided', 'This poll has been decided. It can no longer be stopped.'],
    ['survey.decision_same_person', 'Another trustee must approve this. You cannot approve what you entered yourself.'],
    ['survey.first_trustee_left', 'The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again.'],
    ['survey.reason_required', 'Say why, in English and in Hindi: this is not the choice with the most votes.'],
    ['survey.reason_not_owed', 'No reason is needed for this decision. Look at the result again.'],
    ['survey.not_trustee', 'Only a trustee of this Pariwar can approve a poll, stop it, or decide after it.'],
    ['authz.forbidden', 'Only a trustee of this Pariwar can approve a poll, stop it, or decide after it.'],
    ['survey.frozen_field', 'This poll is approved. Nothing in it can be changed, not even its dates.'],
    ['survey.window_invalid', 'The end must be after the start.'],
    ['survey.bilingual_required', 'Fill in the title and the description in English and in Hindi first.'],
    ['survey.questionnaire_invalid', 'The question and every choice need text in English and in Hindi, and every choice a line saying what it would mean. A poll has 2 to 10 choices.'],
  ])('%s', (code, words) => {
    expect(said(code)).toBe(words);
  });

  it('⭐ the writer who sends after the end date sets a new one; one who lost the role is told who can open the page', () => {
    expect(said('survey.end_passed', true)).toBe('The end date has passed. Set a new one before you send it.');
    expect(said('authz.forbidden', true, 403)).toBe('Only the Pariwar Admin and the trustees of this Pariwar can open this page.');
  });

  it('⭐⭐ the refusals that mean the page is out of date (AC 16): ⚠ named here, or removing one from the list would only remove its test case', () => {
    expect([...SURVEY_STALE_PAGE_CODES].sort()).toEqual(
      [
        'authz.forbidden', 'survey.decided', 'survey.decision_exists', 'survey.decision_same_person', 'survey.decision_waiting', 'survey.end_passed', 'survey.first_trustee_left',
        'survey.frozen_field', 'survey.invalid_state', 'survey.not_ended', 'survey.not_found', 'survey.not_trustee', 'survey.own_poll', 'survey.reason_not_owed',
        'survey.reason_required', 'tone_review.required',
      ].sort(),
    );
  });

  it('⭐ every code that reads the page again has words of its own', () => {
    for (const code of SURVEY_STALE_PAGE_CODES) expect(said(code), code).not.toBe('raw server text');
  });

  it('a lost answer says that nobody knows; an unknown refusal keeps the server`s words', () => {
    for (const lost of [new TypeError('Failed to fetch'), new ApiError(503, 'survey.outcome_unknown', 'x')]) expect(pollErrorWords(lost)).toContain('we do not know whether this was saved');
    expect(said('something.else')).toBe('raw server text');
  });
});

describe('the form (AC 1)', () => {
  const full = (over: Partial<EditorState> = {}): EditorState => {
    const e = emptyEditor();
    return {
      ...e,
      type: 'multi_choice',
      title: ' Drives ', titleHi: 'ड्राइव', body: 'Tell us.', bodyHi: 'बताइए।', question: 'How many?', questionHi: 'कितने?',
      choices: e.choices.map((c, i) => ({ ...c, option_text: `C${i}`, option_text_hi: `च${i}`, meaning: `M${i}`, meaning_hi: `म${i}` })),
      validFrom: '2027-01-05T10:00', validUntil: '2027-01-12T10:00',
      ...over,
    };
  };

  it('⭐ neither type is preselected, and a new form has two blank choices', () => {
    const e = emptyEditor();
    expect(e.type).toBeNull();
    expect(e.choices).toHaveLength(2);
    expect(new Set([e.questionId, ...e.choices.map((c) => c.option_id)]).size).toBe(3);
  });

  it('a finished one, trimmed; always every member who has joined', () => {
    const e = full();
    expect(toDraftBody(e).body).toMatchObject({
      title: 'Drives', audience_scope: 'members-all', audience_scope_value: null, response_threshold: null, valid_from: new Date('2027-01-05T10:00').toISOString(),
      questions: [{ question_id: e.questionId, type: 'multi_choice', options: [{ option_id: e.choices[0]!.option_id, option_text: 'C0', meaning: 'M0', meaning_hi: 'म0' }, {}] }],
    });
  });

  it('⭐⭐ an unfinished draft: blank copy is `null`, a question nobody started and a blank line about what a choice would mean are left out (Task 2.2)', () => {
    const blank = { title: ' ', titleHi: '', body: '', bodyHi: '' };
    const started = full(blank);
    const body = toDraftBody({ ...started, choices: started.choices.map((c, i) => (i === 0 ? { ...c, meaning_hi: ' ' } : { ...c, meaning: '', meaning_hi: '' })) }).body;
    expect(body).toMatchObject({ title: null, title_hi: null, body: null, body_hi: null });
    expect(body?.questions?.[0]?.options?.map((o) => Object.keys(o).sort())).toEqual([['meaning', 'option_id', 'option_text', 'option_text_hi'], ['option_id', 'option_text', 'option_text_hi']]);
    expect(toDraftBody({ ...emptyEditor(), type: 'single_choice', validFrom: started.validFrom, validUntil: started.validUntil }).body?.questions).toEqual([]);
    // A third row that was added and left blank is no choice.
    expect(toDraftBody({ ...started, choices: [...started.choices, ...emptyEditor().choices.slice(0, 1)] }).body?.questions?.[0]?.options).toHaveLength(2);
  });

  it.each<[string, Partial<EditorState>, string]>([
    ['a question in one language', { questionHi: '' }, 'The question and every choice need text'],
    ['choices without a question', { question: '', questionHi: '' }, 'The question and every choice need text'],
    ['a question with no type picked', { type: null }, 'Pick the type of poll first.'],
    ['a choice in one language', { choices: full().choices.map((c) => ({ ...c, option_text_hi: '' })) }, 'The question and every choice need text'],
    ['one choice', { choices: full().choices.slice(0, 1) }, 'The question and every choice need text'],
    ['no end date', { validUntil: '' }, 'Enter both an open-from and an open-until date'],
    ['half a vote hoped for', { responseThreshold: '1.5' }, 'Votes hoped for must be a whole number'],
    ['no votes hoped for', { responseThreshold: '0' }, 'Votes hoped for must be a whole number'],
    ['words for a number', { responseThreshold: 'abc' }, 'Votes hoped for must be a whole number'],
  ])('⭐ %s is not sent: the form says why', (_name, over, words) => {
    const out = toDraftBody(full(over));
    expect(out.body).toBeUndefined();
    expect(out.problem).toContain(words);
  });

  it('⭐ what was stored comes back as it was typed; a question that was not stored keeps its type and rows on screen', () => {
    const e = full();
    const stored = { ...toDraftBody(e).body, valid_from: new Date(e.validFrom).toISOString(), valid_until: new Date(e.validUntil).toISOString() } as unknown as SurveyResponse;
    expect(loadIntoEditor(stored)).toEqual({ ...e, title: 'Drives' });
    const before: EditorState = { ...emptyEditor(), type: 'multi_choice' };
    expect(loadIntoEditor({ ...stored, questions: [] }, before)).toMatchObject({ type: 'multi_choice', questionId: before.questionId, choices: before.choices });
    expect(loadIntoEditor({ ...stored, questions: [] }).type).toBeNull();
  });
});

it('what was decided, as text: the choices in the poll`s order, or the sentence', () => {
  const o = (id: string) => ({ option_id: id, option_text: id.toUpperCase(), option_text_hi: `${id}-hi` });
  const questions = [{ question_id: 'q', question_text: 'Q', question_text_hi: 'Q', type: 'multi_choice' as const, options: [o('a'), o('b'), o('c')] }];
  expect(decisionTexts({ option_ids: ['c', 'a'], other: null } as SurveyDecision, questions)).toEqual([{ en: 'A', hi: 'a-hi' }, { en: 'C', hi: 'c-hi' }]);
  expect(decisionTexts({ option_ids: null, other: { text: 'We wait.', text_hi: 'हम रुकेंगे।' } } as SurveyDecision, questions)).toEqual([{ en: 'We wait.', hi: 'हम रुकेंगे।' }]);
});

it('⭐ LBD-1: the page says that a poll decides nothing, and that two trustees do', () => {
  expect(resolveEn('survey.advisoryNotice')).toBe("A poll asks for members' views. It decides nothing. After it ends two trustees decide, and members see their decision.");
});
