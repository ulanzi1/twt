// Pure poll copy selection + answer-draft logic — Story 10.15 (Task 9; AC6). No React, no Tamagui,
// no network.
//
// Split out of the `.tsx` screens so it is unit-testable in the mobile harness, which is pure-Vitest
// with NO RN component-mount renderer (apps/mobile/vitest.config.ts). Importing a `.tsx` would drag
// Tamagui into a node env. Anything worth testing therefore lives HERE, not in a component.
//
// The survey's OWN copy — its title, body, question text and option labels — is AUTHORED bilingual
// content carried on the row, NOT an i18n catalog key (only the surrounding chrome is). So language
// selection happens here rather than in `packages/i18n`, exactly as it does for banners.

import type { MemberPollView, MemberSurveyListItem, MemberSurveyResponse, SurveyAnswer, SurveyQuestion, SurveyQuestionOption } from '@twt/contracts'

import { ApiError } from '@twt/api-client'

/** The four authored copy fields, as they arrive on the member DTO. */
export interface SurveyCopyFields {
  title: string | null
  body: string | null
  title_hi: string | null
  body_hi: string | null
}

/** Treats an empty/whitespace-only string the same as null — the `missingSurveyCopyFields` convention. */
function orFallback(primary: string | null | undefined, fallback: string | null | undefined): string | null {
  if (primary && primary.trim() !== '') return primary
  return fallback && fallback.trim() !== '' ? fallback : null
}

/**
 * HINDI-FIRST selection (AC6). Under the app's default `hi` locale the Hindi variant wins; under
 * `en` the English one does.
 *
 * Either way it FALLS BACK to the other language rather than rendering a blank. A poll is sent for
 * approval only with all four fields, so a gap can only mean partial or legacy data — and
 * showing a member the question in the "wrong" language is strictly better than showing them a blank
 * line where a question should be. A missing field on BOTH sides yields `''`.
 */
export function selectSurveyCopy(survey: SurveyCopyFields, locale: string): { title: string; body: string } {
  const hiFirst = locale !== 'en'
  const title = (hiFirst ? orFallback(survey.title_hi, survey.title) : orFallback(survey.title, survey.title_hi)) ?? ''
  const body = (hiFirst ? orFallback(survey.body_hi, survey.body) : orFallback(survey.body, survey.body_hi)) ?? ''
  return { title, body }
}

/** Hindi-first selection for one question's text — same rule, same fallback. */
export function selectQuestionText(question: SurveyQuestion, locale: string): string {
  const hiFirst = locale !== 'en'
  return (
    (hiFirst
      ? orFallback(question.question_text_hi, question.question_text)
      : orFallback(question.question_text, question.question_text_hi)) ?? ''
  )
}

/** Hindi-first selection for one option's label — same rule, same fallback. */
export function selectOptionText(
  option: { option_text: string; option_text_hi: string },
  locale: string,
): string {
  const hiFirst = locale !== 'en'
  return (
    (hiFirst
      ? orFallback(option.option_text_hi, option.option_text)
      : orFallback(option.option_text, option.option_text_hi)) ?? ''
  )
}

/** One sentence in the member's language — the same rule, the same fallback. */
const selectPair = (pair: { text: string; text_hi: string }, locale: string): string =>
  selectOptionText({ option_text: pair.text, option_text_hi: pair.text_hi }, locale)

/** What one choice would mean, or `''` (Story 7.22). */
export const selectMeaning = (option: SurveyQuestionOption, locale: string): string =>
  selectOptionText({ option_text: option.meaning ?? '', option_text_hi: option.meaning_hi ?? '' }, locale)

// ── What a member sees (Story 7.22). ⛔ The SERVER says what that is (`view`); here it only becomes words. ──────────────

/** The words beside a poll in the list. `null`: a stopped poll says it all in its title and its line. */
export function badgeKey(view: MemberPollView): string | null {
  switch (view) {
    case 'to_vote':
      return 'open_survey'
    case 'voted':
      return 'answered_badge'
    case 'ended':
      return 'ended_badge'
    case 'decided_voted':
    case 'decided':
      return 'decided_badge'
    case 'stopped':
      return null
  }
}

/** Is the last date to vote worth showing? Only while the poll is open. */
export const isOpenView = (view: MemberPollView): boolean => view === 'to_vote' || view === 'voted'

/** The number at the way in: open polls this member has not voted in. `null` when there are none: ⛔ no number then, ⛔ not the total, which only grows. */
export function pollsToVote(polls: readonly { view: MemberPollView }[]): number | null {
  const n = polls.filter((p) => p.view === 'to_vote').length
  return n === 0 ? null : n
}

/**
 * The poll the pop-up asks about, or `null` (Story 7.29, DL6): of the open ones this member has not voted in and was not yet asked about, the one that
 * ends first. ⛔ None at all when the server says that this member is not to be asked.
 */
export function pollToAsk(polls: readonly MemberSurveyListItem[], mayAsk: boolean, asked: ReadonlySet<string>, now: Date): MemberSurveyListItem | null {
  if (!mayAsk) return null
  const ends = (p: MemberSurveyListItem): number => (p.valid_until === null ? Number.NaN : Date.parse(p.valid_until))
  const open = polls.filter((p) => p.view === 'to_vote' && ends(p) > now.getTime() && !asked.has(p.survey_id))
  return open.sort((a, b) => ends(a) - ends(b) || (a.survey_id < b.survey_id ? -1 : 1))[0] ?? null
}

/** An instant as members read it: India's date and time, in Latin digits. ⚠ With the time: a poll that ends at 10:00 has not ended at midnight. */
export function formatPollInstant(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(locale === 'en' ? 'en-IN' : 'hi-IN-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  })
}

/** What the screen of one poll shows. `result_missing`: the vote is in, and what it leads to could not be loaded. */
export type PollScreen = 'loading' | 'error' | 'gone' | 'result_missing' | 'vote' | 'result' | 'stopped'

export function pollScreen(q: { data: { view: MemberPollView } | undefined; error: unknown; isFetching: boolean; voted: boolean }): PollScreen {
  // The poll is not there for this member (any more): said also over what was loaded before.
  if (q.error instanceof ApiError && q.error.status === 404) return 'gone'
  // ⚠ After their vote, a poll that still says "vote" is OLD: ⛔ never the form again.
  if (q.voted && (q.data === undefined || q.data.view === 'to_vote')) return q.isFetching ? 'loading' : 'result_missing'
  if (q.data === undefined) return q.error ? 'error' : 'loading'
  if (q.data.view === 'to_vote') return 'vote'
  return q.data.view === 'stopped' ? 'stopped' : 'result'
}

/**
 * The words after a vote that was not taken (M14). ⚠ Asked only after the poll was loaded again and does NOT say that this member voted: any 409 can follow a
 * vote that WAS saved (AC 15).
 */
export function voteErrorKey(error: unknown): string {
  if (error instanceof ApiError && error.code === 'survey.already_responded') return 'already_answered'
  if (error instanceof ApiError && error.code === 'survey.other_vote_recorded') return 'not_counted'
  if (error instanceof ApiError && error.code === 'survey.invalid_state') return 'closed_now'
  return 'submit_error'
}

/** Does this failure say that the poll on screen is old? Any conflict, and a poll that is gone. */
export const isPollStale = (error: unknown): boolean => error instanceof ApiError && (error.status === 409 || error.status === 404)

/** One choice of the result, for the eye and for a screen reader: ⛔ the bar beside it is decoration. */
export interface ResultLine {
  readonly optionId: string
  readonly choice: string
  readonly meaning: string
  readonly percent: number
}
export function resultLines(poll: Pick<MemberSurveyResponse, 'questions' | 'result'>, locale: string): ResultLine[] {
  const shares = new Map((poll.result?.choices ?? []).map((c) => [c.option_id, c.share_pct]))
  return (poll.questions[0]?.options ?? []).map((o) => ({
    optionId: o.option_id,
    choice: selectOptionText(o, locale),
    meaning: selectMeaning(o, locale),
    percent: shares.get(o.option_id) ?? 0,
  }))
}

/** What the trustees decided, in the member's language: the choices in the poll's own order, or their sentence; with the reason when there is one. */
export function decisionLines(
  poll: Pick<MemberSurveyResponse, 'questions' | 'decision'>,
  locale: string,
): { headingKey: string; lines: string[]; reason: string | null } | null {
  const d = poll.decision
  if (d === null) return null
  return {
    headingKey: d.heading === 'most_votes' ? 'decision_most_votes' : 'decision_plain',
    lines:
      d.other !== null
        ? [selectPair(d.other, locale)]
        : (poll.questions[0]?.options ?? []).filter((o) => d.option_ids?.includes(o.option_id)).map((o) => selectOptionText(o, locale)),
    reason: d.reason === null ? null : selectPair(d.reason, locale),
  }
}

/**
 * The in-progress answer draft, keyed by `question_id`.
 *
 * ⚠ Held in component state only — deliberately NOT persisted to MMKV. A survey answer is a
 * one-shot, final submission (LBD-6); persisting a half-finished draft would invite a member to
 * return to it days later and vote in a poll that has since ended, and would leave their choice
 * on a shared phone.
 */
export interface AnswerDraft {
  [questionId: string]: { selected: string[] }
}

/**
 * Toggle an option in the draft, respecting the question's type.
 *
 * `single_choice` REPLACES the selection (tapping a second option moves the choice); `multi_choice`
 * toggles it in and out. PURE — returns a new draft.
 */
export function toggleOption(draft: AnswerDraft, question: SurveyQuestion, optionId: string): AnswerDraft {
  const current = draft[question.question_id]?.selected ?? []
  if (question.type === 'single_choice') {
    // Tapping the SAME option again clears it — a member who tapped by mistake must be able to undo
    // without submitting a choice they did not mean.
    const next = current[0] === optionId ? [] : [optionId]
    return { ...draft, [question.question_id]: { selected: next } }
  }
  const next = current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId]
  return { ...draft, [question.question_id]: { selected: next } }
}

/**
 * Which questions are not yet answered? Drives the disabled state of the submit button and the
 * per-question "please answer this" hint.
 *
 * ⚠ Mirrors the server's `validateAnswers` rule that a submission covers the WHOLE questionnaire —
 * there is no `required` flag in the v1 vocabulary, so every question must be answered. Catching it
 * here means the member sees which question they missed instead of a 422 after a round trip. ⛔ The
 * server check is still the authority; this is an affordance, not a substitute.
 */
export function unansweredQuestionIds(questions: readonly SurveyQuestion[], draft: AnswerDraft): string[] {
  return questions.filter((q) => (draft[q.question_id]?.selected.length ?? 0) === 0).map((q) => q.question_id)
}

/** Is the draft complete enough to submit? */
export function canSubmit(questions: readonly SurveyQuestion[], draft: AnswerDraft): boolean {
  return questions.length > 0 && unansweredQuestionIds(questions, draft).length === 0
}

/** Project the draft into the wire `answers` array, in the order of the questions. An unanswered question is left out rather than sent empty. */
export function toSubmitPayload(questions: readonly SurveyQuestion[], draft: AnswerDraft): SurveyAnswer[] {
  return questions.flatMap((q) => {
    const selected = draft[q.question_id]?.selected ?? []
    return selected.length === 0 ? [] : [{ question_id: q.question_id, selected_option_ids: selected }]
  })
}

/** Is this option currently chosen? Drives the radio/checkbox rendering. */
export function isOptionSelected(draft: AnswerDraft, questionId: string, optionId: string): boolean {
  return draft[questionId]?.selected.includes(optionId) ?? false
}

/**
 * A fresh `Idempotency-Key` for one submission ATTEMPT.
 *
 * ⚠ Generated ONCE per screen mount and reused across retries — that is the whole point. A key
 * regenerated per tap would turn a network-retry into a second submission the server 409s, while a
 * stable key replays the original 201, and lets the server say when the ticks are no longer the ones it took (M18). ⛔ Do not move this call into the
 * submit handler.
 */
export function newIdempotencyKey(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}
