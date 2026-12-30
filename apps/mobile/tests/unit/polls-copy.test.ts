// Poll copy selection, the draft, and what a member's view becomes in words — Story 10.15 (Task 9/11; AC6), Story 7.22 (AC 5 to 8, 11, 15). Pure, node-only.
// The screens themselves are mounted in `polls-screens-render.test.ts`.

import { describe, expect, it } from 'vitest'

import { ApiError } from '@twt/api-client'
import { MEMBER_POLL_VIEWS, type MemberSurveyResponse, type SurveyQuestion } from '@twt/contracts'
import { t as realT } from '@twt/i18n'

import {
  badgeKey,
  canSubmit,
  decisionLines,
  formatPollInstant,
  isOpenView,
  isOptionSelected,
  isPollStale,
  newIdempotencyKey,
  pollScreen,
  pollsToVote,
  resultLines,
  selectMeaning,
  selectOptionText,
  selectQuestionText,
  selectSurveyCopy,
  toSubmitPayload,
  toggleOption,
  unansweredQuestionIds,
  voteErrorKey,
  type AnswerDraft,
} from '../../components/polls/copy'

const CHOICE: SurveyQuestion = {
  question_id: 'q1',
  question_text: 'Which day?',
  question_text_hi: 'कौन सा दिन?',
  type: 'single_choice',
  options: [
    { option_id: 'sat', option_text: 'Saturday', option_text_hi: 'शनिवार', meaning: 'Shops are open.', meaning_hi: 'दुकानें खुली रहती हैं।' },
    { option_id: 'sun', option_text: 'Sunday', option_text_hi: 'रविवार' },
  ],
}
const MULTI: SurveyQuestion = { ...CHOICE, question_id: 'q2', type: 'multi_choice' }
describe('selectSurveyCopy — Hindi-first', () => {
  const full = { title: 'EN title', body: 'EN body', title_hi: 'HI title', body_hi: 'HI body' }

  it('prefers Hindi under the default locale', () => {
    expect(selectSurveyCopy(full, 'hi')).toEqual({ title: 'HI title', body: 'HI body' })
  })

  it('prefers English under en', () => {
    expect(selectSurveyCopy(full, 'en')).toEqual({ title: 'EN title', body: 'EN body' })
  })

  // Publishing requires all four fields, so a gap means partial/legacy data — and showing the member
  // the question in the "wrong" language beats showing them a blank line.
  it('falls back to the other language rather than rendering blank', () => {
    expect(selectSurveyCopy({ ...full, title_hi: null }, 'hi').title).toBe('EN title')
    expect(selectSurveyCopy({ ...full, title: '   ' }, 'en').title).toBe('HI title')
  })

  it('yields empty strings when both languages are missing', () => {
    expect(selectSurveyCopy({ title: null, body: null, title_hi: null, body_hi: null }, 'hi')).toEqual({
      title: '',
      body: '',
    })
  })

  it('applies the same rule to question and option text', () => {
    expect(selectQuestionText(CHOICE, 'hi')).toBe('कौन सा दिन?')
    expect(selectQuestionText(CHOICE, 'en')).toBe('Which day?')
    expect(selectOptionText(CHOICE.options![0]!, 'hi')).toBe('शनिवार')
    expect(selectOptionText(CHOICE.options![0]!, 'en')).toBe('Saturday')
    expect(selectMeaning(CHOICE.options![0]!, 'hi')).toBe('दुकानें खुली रहती हैं।')
    expect(selectMeaning(CHOICE.options![1]!, 'hi')).toBe('') // a poll from before Story 7.22
  })
})

describe('toggleOption', () => {
  it('single_choice REPLACES the selection', () => {
    let d: AnswerDraft = {}
    d = toggleOption(d, CHOICE, 'sat')
    expect(isOptionSelected(d, 'q1', 'sat')).toBe(true)
    d = toggleOption(d, CHOICE, 'sun')
    expect(isOptionSelected(d, 'q1', 'sat')).toBe(false)
    expect(isOptionSelected(d, 'q1', 'sun')).toBe(true)
  })

  // A member who tapped by mistake must be able to undo without submitting a choice they did not mean.
  it('single_choice CLEARS when the same option is tapped again', () => {
    let d = toggleOption({}, CHOICE, 'sat')
    d = toggleOption(d, CHOICE, 'sat')
    expect(isOptionSelected(d, 'q1', 'sat')).toBe(false)
  })

  it('multi_choice toggles options in and out independently', () => {
    let d = toggleOption({}, MULTI, 'sat')
    d = toggleOption(d, MULTI, 'sun')
    expect(isOptionSelected(d, 'q2', 'sat')).toBe(true)
    expect(isOptionSelected(d, 'q2', 'sun')).toBe(true)
    d = toggleOption(d, MULTI, 'sat')
    expect(isOptionSelected(d, 'q2', 'sat')).toBe(false)
    expect(isOptionSelected(d, 'q2', 'sun')).toBe(true)
  })

  it('is PURE — it never mutates the draft it was given', () => {
    const d: AnswerDraft = {}
    toggleOption(d, CHOICE, 'sat')
    expect(d).toEqual({})
  })
})

describe('unansweredQuestionIds / canSubmit', () => {
  it('⭐ a choice that was cleared again is no choice; a vote needs one', () => {
    let d = toggleOption({}, CHOICE, 'sat')
    expect(canSubmit([CHOICE], d)).toBe(true)
    d = toggleOption(d, CHOICE, 'sat')
    expect(unansweredQuestionIds([CHOICE], d)).toEqual(['q1'])
    expect(canSubmit([CHOICE], d)).toBe(false)
    expect(canSubmit([], {})).toBe(false)
  })

  it('names every question that is still open', () => {
    expect(unansweredQuestionIds([CHOICE, MULTI], toggleOption({}, MULTI, 'sun'))).toEqual(['q1'])
  })
})

describe('toSubmitPayload', () => {
  it('sends the ticks, and leaves out a question without any', () => {
    let d = toggleOption({}, MULTI, 'sun')
    d = toggleOption(d, MULTI, 'sat')
    expect(toSubmitPayload([CHOICE, MULTI], d)).toEqual([{ question_id: 'q2', selected_option_ids: ['sun', 'sat'] }])
  })
})

// ── Story 7.22 ──

const HI = (key: string, params?: Record<string, string | number>) => realT(key, params, { locale: 'hi', namespace: 'polls' } as never)

describe('the list (M11, M15)', () => {
  it('⭐ the words beside each poll, and the date only while it is open', () => {
    expect(MEMBER_POLL_VIEWS.map((v) => [v, badgeKey(v), isOpenView(v)])).toEqual([
      ['to_vote', 'open_survey', true],
      ['voted', 'answered_badge', true],
      ['ended', 'ended_badge', false],
      ['decided_voted', 'decided_badge', false],
      ['decided', 'decided_badge', false],
      ['stopped', null, false],
    ])
  })

  it('⭐ the number at the way in: open polls not voted in; ⛔ no number when there are none, however many are in the list', () => {
    expect(pollsToVote([{ view: 'to_vote' }, { view: 'voted' }, { view: 'to_vote' }, { view: 'decided' }])).toBe(2)
    expect(pollsToVote([{ view: 'voted' }, { view: 'decided' }, { view: 'stopped' }])).toBeNull()
    expect(pollsToVote([])).toBeNull()
  })

  it('⭐ the last date to vote is India`s, with the time, in Latin digits', () => {
    // 19:00Z is already the next day in India.
    expect(formatPollInstant('2027-01-11T19:00:00.000Z', 'en')).toMatch(/^12 January 2027.*12:30\s?am$/i)
    const hi = formatPollInstant('2027-01-12T04:30:00.000Z', 'hi')
    expect(hi).toContain('12 जनवरी 2027')
    expect(hi).toContain('10:00')
  })
})

describe('which screen (Tasks 8.1 to 8.3)', () => {
  const error = (status: number, code = 'x') => new ApiError(status, code, 'x')
  const at = (over: Partial<Parameters<typeof pollScreen>[0]> = {}) => pollScreen({ data: undefined, error: null, isFetching: false, voted: false, ...over })

  it('⭐ from what the poll says', () => {
    expect(MEMBER_POLL_VIEWS.map((view) => at({ data: { view } }))).toEqual(['vote', 'result', 'result', 'result', 'result', 'stopped'])
  })

  it('⭐ loading · could not be loaded · ⛔ not there for this member (M17), also over what was loaded before', () => {
    expect(at({ isFetching: true })).toBe('loading')
    expect(at()).toBe('loading') // the session is not there yet, so nothing was asked
    expect(at({ error: error(500) })).toBe('error')
    expect(at({ error: error(404) })).toBe('gone')
    expect(at({ error: error(404), data: { view: 'voted' } })).toBe('gone')
    // A refresh that failed for another reason keeps what is on screen.
    expect(at({ error: error(500), data: { view: 'voted' } })).toBe('result')
  })

  it('⭐⭐ after their vote ⛔ never the form again: the result, or that it could not be loaded (M12)', () => {
    expect(at({ voted: true, data: { view: 'to_vote' }, isFetching: true })).toBe('loading')
    expect(at({ voted: true, data: { view: 'to_vote' }, error: error(500) })).toBe('result_missing')
    expect(at({ voted: true, data: { view: 'to_vote' } })).toBe('result_missing') // no connection: the read is paused
    expect(at({ voted: true, data: { view: 'voted' } })).toBe('result')
  })

  it('⭐ a vote that was not taken (M14); any conflict and a 404 say that the poll on screen is old', () => {
    expect(voteErrorKey(error(409, 'survey.already_responded'))).toBe('already_answered')
    expect(voteErrorKey(error(409, 'survey.invalid_state'))).toBe('closed_now')
    expect(voteErrorKey(error(409, 'survey.other_vote_recorded'))).toBe('not_counted')
    for (const e of [error(409, 'survey.idempotency_in_progress'), error(500), new TypeError('Network request failed')]) expect(voteErrorKey(e)).toBe('submit_error')
    expect([error(409), error(404), error(422), error(500), new TypeError('x')].map(isPollStale)).toEqual([true, true, false, false, false])
  })
})

describe('the result and the decision, in words (AC 6, 11)', () => {
  const poll = (over: Partial<MemberSurveyResponse>): Pick<MemberSurveyResponse, 'questions' | 'result' | 'decision'> => ({ questions: [MULTI], result: null, decision: null, ...over })

  it('⭐ every choice in the poll`s own order, also one the answer does not name', () => {
    expect(resultLines(poll({ result: { votes: 3, choices: [{ option_id: 'sun', share_pct: 67 }] } }), 'hi')).toEqual([
      { optionId: 'sat', choice: 'शनिवार', meaning: 'दुकानें खुली रहती हैं।', percent: 0 },
      { optionId: 'sun', choice: 'रविवार', meaning: '', percent: 67 },
    ])
  })

  it('⭐⭐ the heading is the one the server names; choices in the poll`s order, or the sentence; the reason only when it is there', () => {
    const both = { heading: 'plain' as const, option_ids: ['sun', 'sat'], other: null, reason: null }
    expect(decisionLines(poll({ decision: both }), 'hi')).toEqual({ headingKey: 'decision_plain', lines: ['शनिवार', 'रविवार'], reason: null })
    expect(decisionLines(poll({ decision: { ...both, heading: 'most_votes', option_ids: ['sun'] } }), 'en')).toEqual({ headingKey: 'decision_most_votes', lines: ['Sunday'], reason: null })
    const other = { heading: 'plain' as const, option_ids: null, other: { text: 'We wait.', text_hi: 'हम रुकेंगे।' }, reason: { text: 'Why.', text_hi: 'कारण यह है।' } }
    expect(decisionLines(poll({ decision: other }), 'hi')).toEqual({ headingKey: 'decision_plain', lines: ['हम रुकेंगे।'], reason: 'कारण यह है।' })
    expect(decisionLines(poll({}), 'hi')).toBeNull()
  })
})

// The approved words (`2026-12-30-730`, item 8 with its three dated lines). ⛔ No line says who decides: the question is with the Panel.
describe('the member`s words', () => {
  it('⭐ in Hindi, those that carry a promise', () => {
    expect(HI('advisory_notice')).toBe('यह मतसंग्रह आपकी राय जानने के लिए है।')
    expect(HI('one_answer_notice')).toBe('आप एक बार मत दे सकते हैं। उसके बाद उसे बदला नहीं जा सकता। किस सदस्य ने क्या चुना, यह किसी स्क्रीन पर नहीं दिखता।')
    expect(HI('decision_most_votes')).toBe('हमारा निर्णय: सबसे अधिक मत पाने वाला विकल्प')
    expect(HI('decision_plain')).toBe('हमारा निर्णय')
    expect(HI('stopped_line')).toBe('हमें इस मतसंग्रह में एक गलती मिली, इसलिए इसे रोक दिया गया है। इसके मत गिने नहीं जाएँगे।')
    expect(HI('votes_so_far', { count: 12 })).toBe('अब तक मत: 12')
    expect(HI('choice_share', { choice: 'शनिवार', percent: 67 })).toBe('शनिवार: 67%')
  })
})

describe('newIdempotencyKey', () => {
  // ⭐ Distinctness is what makes a SECOND genuine submission conflict; STABILITY across retries (the
  // screen memoises one per mount) is what makes a network retry replay instead of conflicting.
  it('produces a distinct key per call', () => {
    expect(newIdempotencyKey()).not.toBe(newIdempotencyKey())
  })

  it('produces a non-empty string', () => {
    expect(newIdempotencyKey().length).toBeGreaterThan(8)
  })
})
