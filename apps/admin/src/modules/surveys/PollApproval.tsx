// A poll that waits for a trustee — Story 7.22 (AC 2, 3; S4, S5, S7 to S9). The writer can take it back; a trustee who did not write it approves it or sends it
// back. What is approved is the poll on screen: the act names its `submission`, and the server refuses another one.

import type { SurveyDetailResponse } from '@twt/contracts';
import { MAX_SURVEY_NOTE } from '@twt/contracts';
import { type ReactElement, useState } from 'react';

import { indiaDateTime } from '../pool-fixed-amount/local-datetime.js';
import { resolveEn as t } from './i18n-en.js';
import { type Act, AskFirst, SECONDARY } from './shared.js';
import { TextField } from './SurveyEditor.js';

export function PollApproval({ poll, busy, act }: { readonly poll: SurveyDetailResponse; readonly busy: boolean; readonly act: Act }): ReactElement {
  const [note, setNote] = useState('');
  const { submission } = poll;
  const until = indiaDateTime(poll.valid_until);
  const opensNow = Date.parse(poll.valid_from) <= Date.now();
  const ended = Date.parse(poll.valid_until) <= Date.now();
  const mayAnswer = poll.can_act && !poll.written_by_you;
  return (
    <div className="flex flex-col gap-3">
      {poll.can_write && (
        <>
          <p className="text-sm">{t('survey.waiting')}</p>
          <button type="button" className={`w-fit ${SECONDARY}`} disabled={busy} onClick={() => act({ act: 'take-back' })}>
            {t('survey.action.takeBack')}
          </button>
        </>
      )}
      {poll.can_act && poll.written_by_you && <p className="text-sm">{t('survey.refused.ownPoll')}</p>}
      {mayAnswer && (
        <>
          {/* The server refuses an approval now, so it is not offered; sending it back still is. */}
          {ended ? (
            <p className="text-sm">{t('survey.refused.endPassed')}</p>
          ) : (
            <>
              <p className="text-sm">{t('survey.approve.check')}</p>
              <div className="flex flex-wrap gap-3">
                <AskFirst
                  about={`${submission}`}
                  primary
                  button={t('survey.approve.button')}
                  question={opensNow ? t('survey.approve.confirmNow', { until }) : t('survey.approve.confirm', { from: indiaDateTime(poll.valid_from), until })}
                  yes={t('survey.approve.yes')}
                  busy={busy}
                  onYes={() => act({ act: 'approve', body: { submission } })}
                />
              </div>
            </>
          )}
          <div className="flex flex-col gap-2 border-t pt-3">
            <TextField label={t('survey.sendBack.field')} value={note} max={MAX_SURVEY_NOTE} long disabled={busy} onChange={setNote} testId="survey-send-back-note" />
            <button type="button" className={`w-fit ${SECONDARY}`} disabled={busy || note.trim() === ''} onClick={() => act({ act: 'send-back', body: { submission, note: note.trim() } })}>
              {t('survey.sendBack.button')}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
