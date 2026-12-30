// Pure view-model derivations for the polls page — Story 10.15 (Task 8; AC1, AC7), Story 7.22.
//
// Everything here is PURE and render-free, so the console's decisions are unit-testable. ⚠ That is NOT sufficient on its own: prose asserted only at the
// view-model reaches nobody (the 10.10 AC9 lesson), so the page carries RENDER tests too.

import type { CreateSurveyRequest, SurveyDecision, SurveyDisplayState, SurveyQuestion, SurveyQuestionOption, SurveyResponse } from '@twt/contracts';
import { MAX_OPTIONS_PER_QUESTION, MIN_OPTIONS_PER_CHOICE_QUESTION } from '@twt/contracts';

import { ApiError, isOutcomeUnknown } from '../../api/client.js';
import { resolveEn as t } from './i18n-en.js';

/** A derived state by itself, for the filter: it knows no decision, and `closed` is a stopped poll or a discarded draft. */
export const displayStateLabel = (state: SurveyDisplayState): string => t(state === 'expired' ? 'survey.state.ended' : `survey.state.${state}`);

/** Where ONE poll stands (S6): with its decision, and with which of the two ends it came to. */
export function pollStateLabel(poll: Pick<SurveyResponse, 'display_state' | 'decision' | 'published_at'>): string {
  if (poll.display_state === 'expired') return t(poll.decision?.approved_at ? 'survey.state.decided' : 'survey.state.endedUndecided');
  if (poll.display_state === 'closed') return t(poll.published_at === null ? 'survey.state.discarded' : 'survey.state.stopped');
  return displayStateLabel(poll.display_state);
}

/**
 * ⭐ The percentage of one option, of the VOTERS (`answered_count`), ⛔ never of anything larger. Returns 0 (not NaN) when nobody voted. ⚠ The server rounds the
 * members' shares the same way (`@twt/domain` `surveys/votes.ts`).
 */
export function optionSharePct(count: number, answeredCount: number): number {
  if (answeredCount <= 0) return 0;
  return Math.round((count / answeredCount) * 100);
}

/**
 * How many voted, beside how many somebody hoped for (S21). ⭐ LBD-1 rendered as copy: a figure about taking part, never a verdict. `null` is reported as "no
 * number was hoped for" rather than "not reached": a target nobody set was never missed.
 */
export function thresholdLabel(votes: number, threshold: number | null, met: boolean | null): string {
  if (threshold === null || met === null) return `${votes} votes. No number was hoped for.`;
  return met
    ? `${votes} votes: the ${threshold} hoped for have been reached. This only shows how many took part.`
    : `${votes} of the ${threshold} votes hoped for. This only shows how many took part.`;
}

/** The words for a refusal, by its code (S13, S15, S16, S20, S21). */
const REFUSED: Readonly<Record<string, string>> = {
  'survey.invalid_state': 'survey.refused.outOfDate',
  'survey.not_found': 'survey.refused.outOfDate',
  'survey.frozen_field': 'survey.hint.frozen',
  'survey.own_poll': 'survey.refused.ownPoll',
  'tone_review.required': 'survey.refused.ownPoll',
  'survey.end_passed': 'survey.refused.endPassed',
  'survey.not_ended': 'survey.refused.notEnded',
  'survey.decision_exists': 'survey.refused.decisionExists',
  'survey.decision_waiting': 'survey.refused.decisionWaiting',
  'survey.decided': 'survey.refused.decided',
  'survey.decision_same_person': 'survey.decision.enteredByYou',
  'survey.first_trustee_left': 'survey.refused.firstTrusteeLeft',
  'survey.reason_required': 'survey.refused.reasonRequired',
  'survey.reason_not_owed': 'survey.refused.reasonNotOwed',
  'survey.window_invalid': 'survey.refused.window',
  'survey.bilingual_required': 'survey.refused.bilingual',
  'survey.questionnaire_invalid': 'survey.refused.questionnaire',
  'survey.not_trustee': 'survey.onlyTrustee',
  // The person's role here no longer holds the key: the route says it before the domain can.
  'authz.forbidden': 'survey.onlyTrustee',
};

/** What a failed press says. `writer`: it was one of the writer's own acts, who sets a new end date instead of sending the poll back. */
export function pollErrorWords(error: unknown, writer = false): string {
  if (isOutcomeUnknown(error)) return t('survey.refused.noConnection');
  const code = (error as ApiError).code;
  if (writer && code === 'survey.end_passed') return t('survey.refused.endPassedWriter');
  if (writer && code === 'authz.forbidden') return t('survey.noAccess');
  const key = REFUSED[code];
  return key === undefined ? (error as ApiError).message : t(key);
}

/** Is a reason owed for what is picked now (AC 10)? For SHOWING the fields only: the server decides again, from the votes as they are. */
export function isReasonAsked(picked: readonly string[] | null, leading: readonly string[]): boolean {
  if (picked !== null && picked.length === 0) return false; // nothing picked yet
  return leading.length > 0 && !(picked ?? []).some((id) => leading.includes(id));
}

/** What was decided, as text in both languages. */
export function decisionTexts(decision: SurveyDecision, questions: readonly SurveyQuestion[]): { en: string; hi: string }[] {
  if (decision.other !== null) return [{ en: decision.other.text, hi: decision.other.text_hi }];
  return (questions[0]?.options ?? []).filter((o) => decision.option_ids?.includes(o.option_id)).map((o) => ({ en: o.option_text, hi: o.option_text_hi }));
}

// ── The editor ───────────────────────────────────────────────────────────────────────────────────────────────────────

export type PollType = 'single_choice' | 'multi_choice';
/** One choice as it is typed: every field is there, blank or not. */
export type EditorChoice = Required<SurveyQuestionOption>;

export interface EditorState {
  /** `null` until one is picked: neither is preselected. */
  type: PollType | null;
  title: string;
  body: string;
  titleHi: string;
  bodyHi: string;
  questionId: string;
  question: string;
  questionHi: string;
  choices: EditorChoice[];
  validFrom: string;
  validUntil: string;
  responseThreshold: string;
}

/** A stable client-supplied id. ⛔ Never a positional index — a vote references the option it selected, and an index would re-point on any reorder. */
const newId = (): string => crypto.randomUUID();
export const blankChoice = (): EditorChoice => ({ option_id: newId(), option_text: '', option_text_hi: '', meaning: '', meaning_hi: '' });

export const emptyEditor = (): EditorState => ({
  type: null,
  title: '',
  body: '',
  titleHi: '',
  bodyHi: '',
  questionId: newId(),
  question: '',
  questionHi: '',
  // The MINIMUM number of choices, so the author never stares at a form that is invalid for a reason nobody has explained.
  choices: Array.from({ length: MIN_OPTIONS_PER_CHOICE_QUESTION }, blankChoice),
  validFrom: '',
  validUntil: '',
  responseThreshold: '',
});

/** ISO → the `datetime-local` value shape (`YYYY-MM-DDTHH:mm`). */
function toLocalInput(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** The stored draft in the form. `before`: what was on screen — a blank question is not stored, so its type and its empty rows are kept from there. */
export function loadIntoEditor(row: SurveyResponse, before: EditorState = emptyEditor()): EditorState {
  const q = row.questions[0];
  const asked =
    q === undefined || q.type === 'free_text'
      ? { type: before.type, questionId: before.questionId, question: '', questionHi: '', choices: before.choices }
      : {
          type: q.type,
          questionId: q.question_id,
          question: q.question_text,
          questionHi: q.question_text_hi,
          choices: (q.options ?? []).map((o) => ({ meaning: '', meaning_hi: '', ...o })),
        };
  return {
    ...asked,
    title: row.title ?? '',
    body: row.body ?? '',
    titleHi: row.title_hi ?? '',
    bodyHi: row.body_hi ?? '',
    validFrom: toLocalInput(row.valid_from),
    validUntil: toLocalInput(row.valid_until),
    responseThreshold: row.response_threshold === null ? '' : String(row.response_threshold),
  };
}

/** `datetime-local` → ISO, or null. NEVER constructs `new Date('')` (Invalid Date, which throws on `.toISOString()`). */
function toIsoOrNull(local: string): string | null {
  if (local.trim() === '') return null;
  const d = new Date(local);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const isBlank = (s: string): boolean => s.trim() === '';
const orNull = (s: string): string | null => (isBlank(s) ? null : s.trim());

/**
 * What the form sends, or the words that say why it cannot be sent yet. ⚠ An unfinished draft is fine (AC 1): a blank title or description goes as `null`, and a
 * question nobody has started, a choice nobody has started and a blank line about what a choice would mean are LEFT OUT. But a question or a choice that HAS
 * been started has its text in both languages.
 */
export function toDraftBody(e: EditorState): { readonly body: CreateSurveyRequest; readonly problem?: undefined } | { readonly body?: undefined; readonly problem: string } {
  const validFrom = toIsoOrNull(e.validFrom);
  const validUntil = toIsoOrNull(e.validUntil);
  if (validFrom === null || validUntil === null) return { problem: t('survey.error.windowRequired') };
  const threshold = isBlank(e.responseThreshold) ? null : Number(e.responseThreshold);
  if (threshold !== null && (!Number.isInteger(threshold) || threshold < 1)) return { problem: t('survey.error.thresholdInvalid') };

  const choices = e.choices.filter((c) => ![c.option_text, c.option_text_hi, c.meaning, c.meaning_hi].every(isBlank));
  const started = choices.length > 0 || !isBlank(e.question) || !isBlank(e.questionHi);
  const complete =
    !isBlank(e.question) &&
    !isBlank(e.questionHi) &&
    choices.length >= MIN_OPTIONS_PER_CHOICE_QUESTION &&
    choices.length <= MAX_OPTIONS_PER_QUESTION &&
    choices.every((c) => !isBlank(c.option_text) && !isBlank(c.option_text_hi));
  // ⚠ A stored draft with no question shows its fields with no type picked: the type is then what is missing, ⛔ not the text.
  if (started && e.type === null) return { problem: t('survey.type.missing') };
  if (started && !complete) return { problem: t('survey.refused.questionnaire') };
  const questions: SurveyQuestion[] =
    !started || e.type === null
      ? []
      : [
          {
            question_id: e.questionId,
            question_text: e.question.trim(),
            question_text_hi: e.questionHi.trim(),
            type: e.type,
            options: choices.map((c) => ({
              option_id: c.option_id,
              option_text: c.option_text.trim(),
              option_text_hi: c.option_text_hi.trim(),
              ...(isBlank(c.meaning) ? {} : { meaning: c.meaning.trim() }),
              ...(isBlank(c.meaning_hi) ? {} : { meaning_hi: c.meaning_hi.trim() }),
            })),
          },
        ];
  return {
    body: {
      title: orNull(e.title),
      body: orNull(e.body),
      title_hi: orNull(e.titleHi),
      body_hi: orNull(e.bodyHi),
      questions,
      audience_scope: 'members-all',
      audience_scope_value: null,
      valid_from: validFrom,
      valid_until: validUntil,
      response_threshold: threshold,
    },
  };
}
