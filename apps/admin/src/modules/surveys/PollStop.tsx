// Stopping an approved poll because of a mistake — Story 7.22 (AC 8, DL2 A; S10). Until its decision is approved, also after voting has ended. While a decision
// waits the server refuses it, and says to withdraw that first.

import { MAX_SURVEY_NOTE } from '@twt/contracts';
import { type ReactElement, useState } from 'react';

import { resolveEn as t } from './i18n-en.js';
import { type Act, AskFirst } from './shared.js';
import { TextField } from './SurveyEditor.js';

export function PollStop({ busy, act }: { readonly busy: boolean; readonly act: Act }): ReactElement {
  const [note, setNote] = useState('');
  return (
    <div className="mt-4 border-t pt-3">
      <AskFirst
        about="stop"
        button={t('survey.stop.button')}
        question={t('survey.stop.confirm')}
        yes={t('survey.stop.yes')}
        busy={busy}
        ready={note.trim() !== ''}
        onYes={() => act({ act: 'stop', body: { note: note.trim() } })}
        extra={<TextField label={t('survey.stop.field')} value={note} max={MAX_SURVEY_NOTE} long disabled={busy} onChange={setNote} testId="survey-stop-note" />}
      />
    </div>
  );
}
