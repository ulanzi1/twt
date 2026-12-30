// The form of a draft — Story 10.15 (Task 8; AC1, AC3), Story 7.22 (AC 1; S2, S3, S19, S20).
//
// ⭐ "TYPE OF POLL" COMES FIRST, with neither preselected; the rest appears once one is picked (BigDev, 2026-12-30). The type belongs to the poll and can be
// changed while it is a draft, and the choices already typed stay.
//
// ⛔ One question, no written answers, no audience to pick: a poll asks every member who has joined. ⛔ No branching, scoring or "other (please specify)" either
// (LBD-4): a third type is a code change and a review.

import { MAX_DECISION_TEXT, MAX_OPTIONS_PER_QUESTION, MAX_OPTION_MEANING, MAX_OPTION_TEXT, MAX_QUESTION_TEXT, MIN_OPTIONS_PER_CHOICE_QUESTION } from '@twt/contracts';
import type { ReactElement } from 'react';

import { type EditorChoice, type EditorState, type PollType, blankChoice } from './derive.js';
import { resolveEn as t } from './i18n-en.js';

const FIELD = 'w-full rounded border px-2 py-1 text-sm disabled:opacity-60';
const TITLE_MAX = 200;
const BODY_MAX = 2_000;

export function TextField(p: {
  readonly label: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly testId: string;
  readonly max?: number;
  readonly lang?: 'hi';
  readonly long?: boolean;
  readonly disabled?: boolean;
}): ReactElement {
  const common = {
    className: FIELD,
    value: p.value,
    lang: p.lang,
    maxLength: p.max ?? MAX_DECISION_TEXT,
    disabled: p.disabled,
    'data-testid': p.testId,
    onChange: (e: { target: { value: string } }) => p.onChange(e.target.value),
  };
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span>{p.label}</span>
      {p.long === true ? <textarea rows={3} {...common} /> : <input {...common} />}
    </label>
  );
}

export interface SurveyEditorProps {
  readonly editor: EditorState;
  readonly onChange: (next: EditorState) => void;
  readonly disabled: boolean;
  /** A draft the server already has: its fields show even while it has no type. */
  readonly stored: boolean;
}

export function SurveyEditor({ editor: e, onChange, disabled, stored }: SurveyEditorProps): ReactElement {
  const set = (patch: Partial<EditorState>): void => onChange({ ...e, ...patch });
  const setChoice = (i: number, patch: Partial<EditorChoice>): void => set({ choices: e.choices.map((c, x) => (x === i ? { ...c, ...patch } : c)) });
  const date = (key: 'validFrom' | 'validUntil', testId: string): ReactElement => (
    <label className="flex flex-col gap-1 text-sm">
      <span>{t(`survey.field.${key}`)}</span>
      <input type="datetime-local" className={FIELD} value={e[key]} disabled={disabled} onChange={(ev) => set({ [key]: ev.target.value })} data-testid={testId} />
    </label>
  );
  return (
    <div data-testid="survey-editor" className="flex flex-col gap-4">
      <fieldset disabled={disabled} className="flex flex-col gap-1 text-sm">
        <legend className="font-semibold">{t('survey.type.heading')}</legend>
        {(['single_choice', 'multi_choice'] satisfies PollType[]).map((type) => (
          <label key={type} className="flex items-center gap-2">
            <input type="radio" name="poll-type" checked={e.type === type} onChange={() => set({ type })} data-testid={`survey-type-${type}`} />
            <span>{t(`survey.type.${type}`)}</span>
          </label>
        ))}
      </fieldset>
      {/* ⚠ Only a NEW poll waits for its type. A saved draft keeps the type on its question, so one saved without a question has none: its fields show. */}
      {(stored || e.type !== null) && (
        <>
          <p className="text-sm">{t('survey.hint.never')}</p>
          <TextField label={t('survey.field.title')} value={e.title} max={TITLE_MAX} disabled={disabled} onChange={(title) => set({ title })} testId="survey-field-title" />
          <TextField label={t('survey.field.titleHi')} value={e.titleHi} max={TITLE_MAX} lang="hi" disabled={disabled} onChange={(titleHi) => set({ titleHi })} testId="survey-field-title-hi" />
          <TextField label={t('survey.field.body')} value={e.body} max={BODY_MAX} long disabled={disabled} onChange={(body) => set({ body })} testId="survey-field-body" />
          <TextField label={t('survey.field.bodyHi')} value={e.bodyHi} max={BODY_MAX} long lang="hi" disabled={disabled} onChange={(bodyHi) => set({ bodyHi })} testId="survey-field-body-hi" />

          <section aria-label={t('survey.questions.heading')} className="flex flex-col gap-3 rounded border p-3">
            <h3 className="text-sm font-semibold">{t('survey.questions.heading')}</h3>
            <TextField label={t('survey.question.text')} value={e.question} max={MAX_QUESTION_TEXT} disabled={disabled} onChange={(question) => set({ question })} testId="survey-question-text" />
            <TextField label={t('survey.question.textHi')} value={e.questionHi} max={MAX_QUESTION_TEXT} lang="hi" disabled={disabled} onChange={(questionHi) => set({ questionHi })} testId="survey-question-text-hi" />
            <p className="text-sm">{t('survey.hint.four')}</p>
            {e.choices.map((c, i) => (
              <div key={c.option_id} role="group" aria-label={`${i + 1}`} className="flex flex-col gap-2 border-t pt-2" data-testid={`survey-choice-${i}`}>
                <TextField label={t('survey.option.text')} value={c.option_text} max={MAX_OPTION_TEXT} disabled={disabled} onChange={(option_text) => setChoice(i, { option_text })} testId={`survey-choice-${i}-text`} />
                <TextField label={t('survey.option.textHi')} value={c.option_text_hi} max={MAX_OPTION_TEXT} lang="hi" disabled={disabled} onChange={(option_text_hi) => setChoice(i, { option_text_hi })} testId={`survey-choice-${i}-text-hi`} />
                <TextField label={t('survey.option.meaning')} value={c.meaning} max={MAX_OPTION_MEANING} disabled={disabled} onChange={(meaning) => setChoice(i, { meaning })} testId={`survey-choice-${i}-meaning`} />
                <TextField label={t('survey.option.meaningHi')} value={c.meaning_hi} max={MAX_OPTION_MEANING} lang="hi" disabled={disabled} onChange={(meaning_hi) => setChoice(i, { meaning_hi })} testId={`survey-choice-${i}-meaning-hi`} />
                <button
                  type="button"
                  className="w-fit text-sm underline disabled:opacity-50"
                  // Fewer than two is no choice: closed at the floor, instead of a refusal at Save.
                  disabled={disabled || e.choices.length <= MIN_OPTIONS_PER_CHOICE_QUESTION}
                  onClick={() => set({ choices: e.choices.filter((_, x) => x !== i) })}
                >
                  {t('survey.option.remove')}
                </button>
              </div>
            ))}
            {e.choices.length < MAX_OPTIONS_PER_QUESTION && (
              <button type="button" className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50" disabled={disabled} onClick={() => set({ choices: [...e.choices, blankChoice()] })} data-testid="survey-add-choice">
                {t('survey.option.add')}
              </button>
            )}
          </section>
          <p className="text-sm">{t('survey.hint.bilingual')}</p>

          {date('validFrom', 'survey-field-valid-from')}
          {date('validUntil', 'survey-field-valid-until')}
          {/* ⚠ FR-58's "quorum threshold", RENAMED and DECLAWED (LBD-1): the hint stands between a reader and a pass mark. */}
          <label className="flex flex-col gap-1 text-sm">
            <span>{t('survey.field.responseThreshold')}</span>
            <input type="number" min={1} className={FIELD} value={e.responseThreshold} disabled={disabled} onChange={(ev) => set({ responseThreshold: ev.target.value })} data-testid="survey-field-response-threshold" />
          </label>
          <p data-testid="survey-threshold-hint" className="text-sm">
            {t('survey.hint.responseThreshold')}
          </p>
          <p className="text-sm">{t('survey.hint.author')}</p>
          <p className="text-sm">{t('survey.hint.oneResponse')}</p>
        </>
      )}
    </div>
  );
}
