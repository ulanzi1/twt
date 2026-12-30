// What two trustees decide after a poll — Story 7.22 (AC 9, 10; S11 to S14). One enters it, a different one approves it, any of them withdraws one that waits.
//
// ⚠ The page shows the reason fields when no picked choice is in the SERVER's list of leading ones, and sends a reason only then. The server decides again, from
// the votes: a page opened before the end can hold old ones, and a refusal about the reason loads the result again (`SURVEY_STALE_PAGE_CODES`).

import type { SurveyDetailResponse, SurveyDecision } from '@twt/contracts';
import { type ReactElement, useState } from 'react';

import { indiaDate } from '../pool-fixed-amount/local-datetime.js';
import { decisionTexts, isReasonAsked } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { type Act, AskFirst, PRIMARY, SECONDARY } from './shared.js';
import { TextField } from './SurveyEditor.js';

interface Props {
  readonly poll: SurveyDetailResponse;
  /** The choices with the most votes; `undefined` while the result is not there. */
  readonly leading: readonly string[] | undefined;
  readonly busy: boolean;
  readonly act: Act;
}

function Decided({ decision, poll }: { readonly decision: SurveyDecision; readonly poll: SurveyDetailResponse }): ReactElement {
  const both = (x: { en: string; hi: string }): ReactElement => (
    <>
      <span className="block font-semibold">{x.en}</span>
      <span className="block" lang="hi">
        {x.hi}
      </span>
    </>
  );
  return (
    <div className="flex flex-col gap-2 text-sm" data-testid="poll-decision-text">
      <ul className="flex flex-col gap-1">
        {decisionTexts(decision, poll.questions).map((x) => (
          <li key={x.en}>{both(x)}</li>
        ))}
      </ul>
      {decision.reason !== null && (
        <div>
          <p>{t('survey.decision.reasonHeading')}</p>
          {both({ en: decision.reason.text, hi: decision.reason.text_hi })}
        </div>
      )}
    </div>
  );
}

function DecisionForm({ poll, leading, busy, act }: Props): ReactElement {
  const question = poll.questions[0];
  const single = question?.type === 'single_choice';
  const [mode, setMode] = useState<'choices' | 'other' | null>(null);
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [other, setOther] = useState({ text: '', text_hi: '' });
  const [reason, setReason] = useState({ text: '', text_hi: '' });

  const optionIds = mode === 'other' ? null : picked;
  const asked = mode !== null && leading !== undefined && isReasonAsked(optionIds, leading);
  const filled = (s: { text: string; text_hi: string }): boolean => s.text.trim() !== '' && s.text_hi.trim() !== '';
  const ready = leading !== undefined && (mode === 'choices' ? picked.length > 0 : mode === 'other' && filled(other)) && (!asked || filled(reason));
  const pick = (id: string, on: boolean): void => setPicked(single ? [id] : on ? [...picked, id] : picked.filter((x) => x !== id));
  const pair = (value: typeof other, set: (v: typeof other) => void, key: 'other' | 'reason', words: string): ReactElement => (
    <>
      <TextField label={t(words)} value={value.text} long disabled={busy} onChange={(text) => set({ ...value, text })} testId={`poll-decision-${key}`} />
      <TextField label={t(`${words}Hi`)} value={value.text_hi} long lang="hi" disabled={busy} onChange={(text_hi) => set({ ...value, text_hi })} testId={`poll-decision-${key}-hi`} />
    </>
  );
  const radio = (m: 'choices' | 'other'): ReactElement => (
    <label className="flex items-center gap-2">
      <input type="radio" name="decision-mode" checked={mode === m} onChange={() => setMode(m)} />
      <span>{t(`survey.decision.${m}`)}</span>
    </label>
  );
  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>{t('survey.decision.intro')}</p>
      <fieldset disabled={busy} className="flex flex-col gap-2">
        <legend className="sr-only">{t('survey.decision.heading')}</legend>
        {radio('choices')}
        {mode === 'choices' && (
          <fieldset className="flex flex-col gap-2 pl-6">
            <legend className="sr-only">{question?.question_text}</legend>
            {(question?.options ?? []).map((o) => (
              <label key={o.option_id} className="flex items-center gap-2">
                <input type={single ? 'radio' : 'checkbox'} name="decision-choice" checked={picked.includes(o.option_id)} onChange={(e) => pick(o.option_id, e.target.checked)} />
                <span>{o.option_text}</span>
              </label>
            ))}
          </fieldset>
        )}
        {radio('other')}
      </fieldset>
      {mode === 'other' && pair(other, setOther, 'other', 'survey.decision.otherText')}
      {asked && pair(reason, setReason, 'reason', 'survey.decision.reason')}
      <button
        type="button"
        className={`w-fit ${PRIMARY}`}
        disabled={busy || !ready}
        onClick={() => act({ act: 'decisions', body: { option_ids: optionIds === null ? null : [...optionIds], other: optionIds === null ? other : null, reason: asked ? reason : null } })}
      >
        {t('survey.decision.send')}
      </button>
    </div>
  );
}

export function PollDecision(props: Props): ReactElement | null {
  const { poll, busy, act } = props;
  const { decision } = poll;
  if (decision === null && !poll.can_act) return null; // the state above says "Ended, not decided"
  return (
    <section aria-label={t('survey.decision.heading')} className="mt-4 rounded border p-4">
      <h3 className="mb-2 text-sm font-semibold">{t('survey.decision.heading')}</h3>
      {decision === null ? (
        <DecisionForm {...props} />
      ) : (
        <div className="flex flex-col gap-3">
          <Decided decision={decision} poll={poll} />
          <p className="text-sm">
            {decision.approved_at === null
              ? t('survey.decision.waiting', { name: decision.entered_by_display, date: indiaDate(decision.entered_at) })
              : t('survey.decision.done', { name: decision.entered_by_display, other: decision.approved_by_display ?? '', date: indiaDate(decision.approved_at) })}
          </p>
          {decision.approved_at === null && poll.can_act && (
            <>
              {decision.entered_by_you && <p className="text-sm">{t('survey.decision.enteredByYou')}</p>}
              <div className="flex flex-wrap gap-3">
                {!decision.entered_by_you && (
                  <AskFirst
                    about={decision.decision_id}
                    primary
                    button={t('survey.decision.approve')}
                    question={t('survey.decision.confirm')}
                    yes={t('survey.decision.yes')}
                    busy={busy}
                    onYes={() => act({ act: 'approve-decision', decisionId: decision.decision_id })}
                  />
                )}
                <button type="button" className={SECONDARY} disabled={busy} onClick={() => act({ act: 'withdraw-decision', decisionId: decision.decision_id })}>
                  {t('survey.decision.withdraw')}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
