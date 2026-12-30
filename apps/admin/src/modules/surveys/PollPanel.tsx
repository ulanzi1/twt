// One open poll — Story 7.22. It says where the poll stands, what was refused, and holds the part this reader can use: the form of a draft, the approval, the
// decision, stopping it; then the results.
//
// ⭐ THE FIRST BOX NEVER LEAVES THE PAGE. It says where the poll stands (`role="status"`, so a change is spoken) and what was refused; the words of a refusal stay
// while the poll is read again under them (AC 16). When the part that held the keyboard focus is taken away, or a press was refused, the focus goes there, ⛔ not
// to the page body (`useFocusWhenGone`; also in Safari).

import type { SurveyDetailResponse, SurveyResponse } from '@twt/contracts';
import { type ReactElement, useEffect, useState } from 'react';

import { useActOnSurvey, useSurveyAggregate, useSurveyFreeText } from '../../api/hooks.js';
import { useFocusWhenGone } from '../../hooks/use-focus-when-gone.js';
import { indiaDate } from '../pool-fixed-amount/local-datetime.js';
import { pollErrorWords, pollStateLabel } from './derive.js';
import { DraftForm } from './DraftForm.js';
import { resolveEn as t } from './i18n-en.js';
import { PollApproval } from './PollApproval.js';
import { PollDecision } from './PollDecision.js';
import { PollPreview } from './PollPreview.js';
import { PollStop } from './PollStop.js';
import type { Act } from './shared.js';
import { SurveyResults } from './SurveyResults.js';

const WRITERS_ACTS: readonly string[] = ['send', 'take-back', 'close'];

export interface PollPanelProps {
  readonly pariwarId: string;
  /** `null`: a new poll that is not saved yet. */
  readonly poll: SurveyDetailResponse | null;
  /** It was just created here, and the form that held the focus is gone. */
  readonly justCreated?: boolean;
  readonly onCreated: (row: SurveyResponse) => void;
  readonly onClose: () => void;
}

export function PollPanel({ pariwarId, poll, justCreated = false, onCreated, onClose }: PollPanelProps): ReactElement {
  const acting = useActOnSurvey(pariwarId);
  const [refusal, setRefusal] = useState<{ readonly words: string } | null>(null);
  const [freeTextQuestion, setFreeTextQuestion] = useState<string | null>(null);
  /** The decision this reader has just withdrawn: nothing else on the page says that it happened. */
  const [withdrawn, setWithdrawn] = useState<string | null>(null);

  // A poll that was never shown to members has no votes: nothing is read for a draft.
  const counted = poll !== null && poll.published_at !== null ? poll.survey_id : null;
  const aggregate = useSurveyAggregate(pariwarId, counted);
  const freeText = useSurveyFreeText(pariwarId, counted, freeTextQuestion);

  // Which part is on screen: when it changes, whatever had the focus in it is gone.
  const part = poll === null ? 'new' : `${poll.display_state}:${poll.submission}:${poll.decision?.decision_id ?? ''}:${poll.decision?.approved_at ?? ''}:${String(poll.can_act)}`;
  const { messages, track } = useFocusWhenGone(part);
  useEffect(() => {
    // ⚠ A button that was closed for the save has lost the focus in a browser; a person who has moved on is left where they are.
    const now = document.activeElement;
    if (refusal !== null && (now === null || now === document.body)) messages.current?.focus();
  }, [refusal, messages]);

  useEffect(() => {
    if (justCreated && document.activeElement === document.body) messages.current?.focus();
  }, [justCreated, messages]);

  const act: Act = (what) => {
    if (poll === null) return;
    setRefusal(null);
    setWithdrawn(null);
    acting.mutate(
      { surveyId: poll.survey_id, act: what },
      {
        onSuccess: () => {
          if (what.act === 'withdraw-decision') setWithdrawn(what.decisionId);
        },
        onError: (error) => setRefusal({ words: pollErrorWords(error, WRITERS_ACTS.includes(what.act)) }),
      },
    );
  };

  const isDraft = poll === null || poll.display_state === 'draft';
  const waiting = poll?.decision && poll.decision.approved_at === null ? poll.decision : null;
  // A saved poll may have no title yet: it is named by where it stands, ⛔ not as a new one.
  const heading = poll === null ? t('survey.new') : (poll.title ?? poll.title_hi ?? pollStateLabel(poll));
  const ended = poll?.display_state === 'expired';
  const approved = poll?.status === 'published';
  return (
    <section aria-label={heading} className="mt-6 rounded border p-4" data-testid="survey-panel">
      <div ref={messages} tabIndex={-1} data-testid="survey-messages">
        <h2 className="text-lg font-semibold">{heading}</h2>
        <p role="status" className="text-sm" data-testid="survey-state">
          {poll === null ? '' : pollStateLabel(poll)}
          {/* Spoken with the state: entering a decision changes nothing above, and the line that says it waits is outside this live region. */}
          {waiting !== null && <span className="sr-only"> {t('survey.decision.waiting', { name: waiting.entered_by_display, date: indiaDate(waiting.entered_at) })}</span>}
          {/* ⚠ Also while the old decision is still on screen (the read after it can fail), ⛔ not once there is another one, waiting or approved. */}
          {withdrawn !== null && (!poll?.decision || poll.decision.decision_id === withdrawn) && <span className="block">{t('survey.decision.withdrawn')}</span>}
        </p>
        {refusal !== null && (
          <p role="alert" className="mt-2 rounded border-l-4 border-status-fail-border bg-status-fail-bg p-3 text-sm text-status-fail-fg" data-testid="survey-error">
            {refusal.words}
          </p>
        )}
      </div>
      <div className="mt-3" {...track}>
        {isDraft && (poll === null || poll.can_write) ? (
          <DraftForm
            pariwarId={pariwarId}
            poll={poll}
            acting={acting.isPending}
            act={act}
            onSaved={(row) => {
              if (poll === null) onCreated(row);
              // The form is closed while it saves, so the focus is lost with it (or left on the closed button): it goes to where the poll says how it
              // stands. ⚠ A person who has moved out of this panel is left where they are.
              else {
                const now = document.activeElement;
                if (now === null || now === document.body || messages.current?.parentElement?.contains(now)) messages.current?.focus();
              }
            }}
            onClose={onClose}
            onProblem={(p) => setRefusal(p === null ? null : { words: typeof p === 'string' ? p : pollErrorWords(p.error, true) })}
          />
        ) : (
          poll !== null && (
            <>
              <PollPreview poll={poll} />
              {approved && <p className="mt-3 text-sm">{t('survey.hint.frozen')}</p>}
              {poll.status === 'closed' && <p className="mt-3 text-sm">{t('survey.hint.terminal')}</p>}
              {poll.stopped !== null && <p className="mt-1 text-sm">{t('survey.stop.done', { name: poll.stopped.by_display, note: poll.stopped.note })}</p>}
              {poll.display_state === 'waiting' && (
                <div className="mt-4">
                  <PollApproval poll={poll} busy={acting.isPending} act={act} />
                </div>
              )}
              {ended && <PollDecision poll={poll} leading={aggregate.data?.leading_option_ids} busy={acting.isPending} act={act} />}
              {approved && poll.can_act && !poll.decision?.approved_at && <PollStop busy={acting.isPending} act={act} />}
              <button type="button" className="mt-4 text-sm underline" onClick={onClose} data-testid="survey-cancel">
                {t('survey.action.backToList')}
              </button>
            </>
          )
        )}
      </div>
      {counted !== null && (
        <SurveyResults
          questions={poll?.questions ?? []}
          aggregate={aggregate.data}
          isLoading={aggregate.isLoading}
          isError={aggregate.isError}
          freeText={{ questionId: freeTextQuestion, data: freeText.data, isLoading: freeText.isLoading }}
          // ⚠ Read only when it is asked for: the read writes a `survey.responses_viewed` audit line. The writer's (`survey.manage`), ⛔ not a trustee's.
          onToggleFreeText={poll?.can_write ? setFreeTextQuestion : null}
        />
      )}
    </section>
  );
}
