// A draft, new or stored: its form, and what its writer can do with it — Story 7.22 (AC 1, 2; S4, S9).
//
// ⚠ What is typed belongs to this component, ⛔ not to the list or to the poll as it was last read: a refusal, a filter, another page of the list or a refresh in
// the background never takes it away. ⚠ "Send for approval" saves first when something was typed since: the trustee must get what is on the writer's screen.

import type { SurveyDetailResponse, SurveyResponse } from '@twt/contracts';
import { type ReactElement, useState } from 'react';

import { useCreateSurvey, useUpdateSurvey } from '../../api/hooks.js';
import { emptyEditor, loadIntoEditor, toDraftBody } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { type Act, AskFirst, PRIMARY, SECONDARY } from './shared.js';
import { SurveyEditor } from './SurveyEditor.js';

export interface DraftFormProps {
  readonly pariwarId: string;
  /** `null` for a new one. */
  readonly poll: SurveyDetailResponse | null;
  /** An act on the poll is on its way. */
  readonly acting: boolean;
  readonly act: Act;
  readonly onSaved: (row: SurveyResponse) => void;
  readonly onClose: () => void;
  /** `null` clears what was said: a new press. A string is this form's own words. */
  readonly onProblem: (problem: string | null | { readonly error: unknown }) => void;
}

export function DraftForm({ pariwarId, poll, acting, act, onSaved, onClose, onProblem }: DraftFormProps): ReactElement {
  const create = useCreateSurvey(pariwarId);
  const update = useUpdateSurvey(pariwarId);
  const [editor, setEditor] = useState(() => (poll === null ? emptyEditor() : loadIntoEditor(poll)));
  /** The form as the server has it: what is typed since is unsaved. */
  const [saved, setSaved] = useState(editor);
  const typed = JSON.stringify(editor) !== JSON.stringify(saved);
  const [readAt, setReadAt] = useState(poll?.updated_at);
  const show = (row: SurveyResponse): void => {
    const stored = loadIntoEditor(row, editor);
    setEditor(stored);
    setSaved(stored);
    setReadAt(row.updated_at);
  };
  // Somebody else changed the draft since it was read, and nothing was typed here: show theirs, or a later save would silently undo it.
  // (State set during render, ⛔ not an effect: no render ever shows the old text as the current one.)
  // ⚠ Only a NEWER one: when the read after a save fails, the page still holds the poll from before it, and that must not come back over what was saved.
  if (poll !== null && poll.updated_at > (readAt ?? '') && !typed) show(poll);
  const busy = create.isPending || update.isPending || acting;

  /** ⚠ `mutate`'s own callbacks, ⛔ not a promise: they are not called once the writer has left this form. */
  const save = (then: (row: SurveyResponse) => void): void => {
    onProblem(null);
    const draft = toDraftBody(editor);
    if (draft.body === undefined) return onProblem(draft.problem);
    const options = {
      onSuccess: (row: SurveyResponse) => {
        show(row); // the SERVER's row: it may have normalised something
        then(row);
      },
      onError: (error: unknown) => onProblem({ error }),
    };
    if (poll === null) create.mutate({ body: draft.body }, options);
    else update.mutate({ surveyId: poll.survey_id, patch: draft.body }, options);
  };
  const send = (): void => {
    if (typed) save(() => act({ act: 'send' }));
    else act({ act: 'send' });
  };

  return (
    <div className="flex flex-col gap-4">
      {poll?.returned && (
        <p role="note" className="rounded border border-status-warn-fg p-3 text-sm" data-testid="survey-returned">
          {t('survey.sendBack.returned', { name: poll.returned.by_display, note: poll.returned.note })}
        </p>
      )}
      <SurveyEditor editor={editor} onChange={setEditor} disabled={busy} stored={poll !== null} />
      <div className="flex flex-wrap gap-3">
        {(poll !== null || editor.type !== null) && (
          <button type="button" className={poll === null ? PRIMARY : SECONDARY} disabled={busy} onClick={() => save(onSaved)} data-testid="survey-save">
            {t(poll === null ? 'survey.action.create' : 'survey.action.save')}
          </button>
        )}
        {poll !== null && (
          <>
            <button type="button" className={PRIMARY} disabled={busy} onClick={send}>
              {t('survey.action.send')}
            </button>
            {/* A discarded draft cannot be opened again, so it asks first; and asks afresh once another person's save has changed it. */}
            <AskFirst
              about={poll.updated_at}
              button={t('survey.action.discard')}
              question={t('survey.action.discardAsk')}
              yes={t('survey.action.discard')}
              busy={busy}
              onYes={() => act({ act: 'close' })}
            />
          </>
        )}
        <button type="button" className={SECONDARY} onClick={onClose} data-testid="survey-cancel">
          {t(poll === null ? 'survey.action.cancel' : 'survey.action.backToList')}
        </button>
      </div>
    </div>
  );
}
