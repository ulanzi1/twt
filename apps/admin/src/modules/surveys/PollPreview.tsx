// The poll as members read it, in both languages — Story 7.22 (Task 7.1): what a trustee checks before approving, and what stands there afterwards.

import type { SurveyResponse } from '@twt/contracts';
import type { ReactElement } from 'react';

import { indiaDateTime } from '../pool-fixed-amount/local-datetime.js';
import { resolveEn as t } from './i18n-en.js';

export function PollPreview({ poll }: { readonly poll: SurveyResponse }): ReactElement {
  const side = (lang: 'en' | 'hi'): ReactElement => {
    const pick = (en: string | null | undefined, hi: string | null | undefined): string => (lang === 'en' ? en : hi) ?? '';
    return (
      <div lang={lang} className="flex min-w-0 flex-1 flex-col gap-2 rounded border p-3 text-sm" data-testid={`poll-preview-${lang}`}>
        <p className="font-semibold">{pick(poll.title, poll.title_hi)}</p>
        <p className="whitespace-pre-wrap break-words">{pick(poll.body, poll.body_hi)}</p>
        {poll.questions.map((q) => (
          <div key={q.question_id} className="flex flex-col gap-2">
            <p className="font-semibold">{pick(q.question_text, q.question_text_hi)}</p>
            <ul className="flex flex-col gap-2">
              {(q.options ?? []).map((o) => (
                <li key={o.option_id}>
                  <span className="block font-medium">{pick(o.option_text, o.option_text_hi)}</span>
                  <span className="block opacity-80">{pick(o.meaning, o.meaning_hi)}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  };
  return (
    <div className="flex flex-col gap-2 text-sm">
      {poll.questions.map((q) => (
        <p key={q.question_id}>{t(q.type === 'free_text' ? 'survey.question.type.free_text' : `survey.type.${q.type}`)}</p>
      ))}
      <p>
        {t('survey.field.validFrom')}: {indiaDateTime(poll.valid_from)} · {t('survey.field.validUntil')}: {indiaDateTime(poll.valid_until)}
      </p>
      <div className="flex flex-wrap gap-3">
        {side('en')}
        {side('hi')}
      </div>
    </div>
  );
}
