// Closing a file's request without a list, on the page of one statement — Story 7.17 (AC9; `2026-12-27-691`, DL9). A reviewer's: one fixed reason, and what it
// means for whoever decides a member's payment, in words. ⛔ Undo.

import { useNavigate } from '@tanstack/react-router';
import { TRANSCRIPTION_CLOSE_REASON_CODES, type CloseTranscriptionRequest, type DriveStatement, type TranscriptionCloseReasonCode } from '@twt/contracts';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useCloseStatementRequest } from '../../api/hooks.js';
import { needsStepUp } from '../workplaces/StepUpPanel.js';
import { closeOutcome, isAlreadyDone } from './errors.js';
import { bankStatementsEn, fill } from './i18n-en.js';
import type { SectionProps } from './OpenFile.js';
import { bankOf, fmt } from './words.js';
import { Held, useWrite } from './write-state.js';

const t = bankStatementsEn.handReading.close;
/** After these two, nobody is warned about the file any more. */
const QUIET: readonly TranscriptionCloseReasonCode[] = ['read_in_another_statement', 'not_a_statement'];

export interface CloseRequestProps extends SectionProps {
  /** The drive's other statements that were read, with deposits. */
  readonly others: readonly DriveStatement[];
  readonly onOutcome: (kind: 'done' | 'refused', text: string) => void;
}

export function CloseRequest({ pariwarId, statementId, others, disabled, onBusyChange, onOutcome }: CloseRequestProps): ReactElement {
  const act = useCloseStatementRequest(pariwarId, statementId);
  const navigate = useNavigate();
  const write = useWrite(onBusyChange);
  const [isOpen, setOpen] = useState(false);
  const [reason, setReason] = useState<TranscriptionCloseReasonCode | null>(null);
  const [other, setOther] = useState('');
  const [prompt, setPrompt] = useState<string | null>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen) firstRef.current?.focus();
    else if (wasOpen.current) openerRef.current?.focus();
    wasOpen.current = isOpen;
  }, [isOpen]);

  const send = (body: CloseTranscriptionRequest): void => {
    write.setSending(true);
    act.mutate(body, {
      onSuccess: () => {
        write.setSending(false);
        onOutcome('done', t.done);
      },
      onError: (err) => {
        write.setSending(false);
        if (needsStepUp(err)) {
          write.setPending({ owner: 'close', target: statementId, id: Date.now(), label: t.submit, retry: () => send(body) });
          return;
        }
        if (err instanceof ApiError && err.status === 401) void navigate({ to: '/login' });
        if (isAlreadyDone(err)) onOutcome('done', t.done);
        else onOutcome('refused', closeOutcome(err).text);
      },
    });
  };
  const submit = (): void => {
    if (reason === null) return setPrompt(t.prompt);
    if (reason === 'read_in_another_statement' && other === '') return setPrompt(t.whichPrompt);
    setPrompt(null);
    send({ reason_code: reason, ...(reason === 'read_in_another_statement' ? { read_statement_event_id: other } : {}) });
  };

  if (!isOpen) {
    return (
      <button ref={openerRef} type="button" className="w-fit text-sm underline disabled:opacity-50" disabled={disabled} onClick={() => setOpen(true)} data-testid="close-request-open">
        {t.open}
      </button>
    );
  }
  return (
    <section aria-labelledby="close-request-heading" className="flex flex-col gap-2 rounded border p-3 text-sm" data-testid="close-request">
      <h2 id="close-request-heading" className="text-base font-semibold">
        {t.heading}
      </h2>
      <fieldset disabled={disabled || write.busy} aria-busy={write.sending || undefined} className="flex flex-col gap-2">
        <fieldset className="flex flex-col gap-1" role="radiogroup" {...(prompt !== null ? { 'aria-invalid': true, 'aria-describedby': 'close-request-prompt' } : {})}>
          <legend>{t.legend}</legend>
          {TRANSCRIPTION_CLOSE_REASON_CODES.map((code, i) => (
            <label key={code} className="flex items-center gap-2">
              <input
                ref={i === 0 ? firstRef : undefined}
                type="radio"
                name="close-request-reason"
                checked={reason === code}
                onChange={() => {
                  setPrompt(null);
                  setReason(code);
                }}
                data-testid={`close-request-${code}`}
              />
              {t.reasons[code]}
            </label>
          ))}
        </fieldset>
        {reason === 'read_in_another_statement' ? (
          others.length === 0 ? (
            <p role="alert">{t.noOther}</p>
          ) : (
            <label className="flex flex-col">
              {t.which}
              <select
                className="w-fit max-w-full rounded border p-1"
                value={other}
                onChange={(e) => {
                  setPrompt(null);
                  setOther(e.target.value);
                }}
                data-testid="close-request-other"
              >
                <option value="">{t.choose}</option>
                {others.map((s) => (
                  <option key={s.statement_event_id} value={s.statement_event_id}>
                    {fill(bankStatementsEn.statement, { bank: bankOf(s.bank_code), date: fmt(s.uploaded_at), who: s.uploaded_by === 'staff' ? bankStatementsEn.byStaff : bankStatementsEn.byFamily })}
                  </option>
                ))}
              </select>
            </label>
          )
        ) : null}
        {reason !== null ? (
          <p id="close-request-consequence" className="font-medium" data-testid="close-request-consequence">
            {QUIET.includes(reason) ? t.quiet : t.warned}
          </p>
        ) : null}
        {prompt !== null ? (
          <p id="close-request-prompt" role="alert">
            {prompt}
          </p>
        ) : null}
        <div className="flex gap-3">
          <button
            ref={write.submitRef}
            type="button"
            className="rounded bg-accent px-3 py-1 font-semibold text-white disabled:opacity-50"
            disabled={reason === 'read_in_another_statement' && others.length === 0}
            {...(reason === null ? {} : { 'aria-describedby': 'close-request-consequence' })}
            onClick={submit}
            data-testid="close-request-submit"
          >
            {t.submit}
          </button>
          <button type="button" className="underline" onClick={() => setOpen(false)}>
            {bankStatementsEn.close}
          </button>
        </div>
      </fieldset>
      <Held write={write} context="statement_request_close" />
    </section>
  );
}
