// The bank's file, on the page of one statement — Story 7.17 (AC2; `2026-12-27-691`, dated line). Staff download it, and see its password when it is locked.
//
//   · A press opens it, never the page itself: each opening is one line in the audit, with the person's name.
//   · ⛔ The answer is kept in this component and nowhere else. Leaving the page, or the end of the link, takes the password with it.

import { useNavigate } from '@tanstack/react-router';
import { STATEMENT_FILE_LINK_SECONDS, type OpenStatementResponse } from '@twt/contracts';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useOpenStatement } from '../../api/hooks.js';
import { needsStepUp } from '../workplaces/StepUpPanel.js';
import { openOutcome } from './errors.js';
import { bankStatementsEn, fill } from './i18n-en.js';
import { Held, useWrite } from './write-state.js';

const t = bankStatementsEn.handReading.file;

export interface SectionProps {
  readonly pariwarId: string;
  readonly statementId: string;
  /** Another part of the page is busy. */
  readonly disabled: boolean;
  readonly onBusyChange: (busy: boolean) => void;
}

export function OpenFile({ pariwarId, statementId, disabled, onBusyChange }: SectionProps): ReactElement {
  const act = useOpenStatement(pariwarId, statementId);
  const navigate = useNavigate();
  const write = useWrite(onBusyChange);
  const [opened, setOpened] = useState<OpenStatementResponse | null>(null);
  const [ended, setEnded] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);

  const endedRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (ended) endedRef.current?.focus(); // the link had the focus, and it is gone
  }, [ended]);

  // The link's own length, counted from the answer: with it the password goes too. ⛔ Never `expires_at` against this PC's clock: a PC five
  // minutes fast would end every link at once, and a slow one would keep the password on the screen.
  useEffect(() => {
    if (opened === null) return undefined;
    linkRef.current?.focus();
    const timer = setTimeout(() => {
      setOpened(null);
      setEnded(true);
    }, STATEMENT_FILE_LINK_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [opened]);

  const open = (): void => {
    write.setSending(true);
    setRefused(null);
    act.mutate(undefined, {
      onSuccess: (res) => {
        write.setSending(false);
        setShown(false);
        setCopied(null);
        setEnded(false);
        setOpened(res);
        act.reset(); // ⛔ a second copy of the password
      },
      onError: (err) => {
        write.setSending(false);
        if (needsStepUp(err)) {
          write.setPending({ owner: 'open', target: statementId, id: Date.now(), label: t.open, retry: open });
          return;
        }
        if (err instanceof ApiError && err.status === 401) void navigate({ to: '/login' });
        setRefused(openOutcome(err).text);
      },
    });
  };
  const copy = (password: string): void => {
    // ⛔ A browser without a clipboard throws before there is anything to wait for.
    void (async () => navigator.clipboard.writeText(password))().then(
      () => setCopied('yes'),
      () => setCopied('no'),
    );
  };

  return (
    <section aria-labelledby="hand-file-heading" className="flex flex-col gap-2 rounded border p-3" data-testid="hand-file">
      <h2 id="hand-file-heading" className="text-base font-semibold">
        {t.heading}
      </h2>
      <p id="hand-file-care" className="text-sm font-medium" data-testid="hand-file-care">
        {t.care}
      </p>
      <p className="text-sm text-slate-600">{t.recorded}</p>
      <button
        ref={write.submitRef}
        type="button"
        className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50"
        disabled={disabled || write.busy}
        aria-describedby="hand-file-care"
        onClick={open}
        data-testid="hand-file-open"
      >
        {opened === null && !ended ? t.open : t.again}
      </button>
      {write.sending ? <p role="status">{t.opening}</p> : null}
      <Held write={write} context="statement_file_open" />
      {refused !== null ? (
        <p role="alert" className="text-sm" data-testid="hand-file-refused">
          {refused}
        </p>
      ) : null}
      {ended ? (
        <p ref={endedRef} tabIndex={-1} role="status" className="text-sm" data-testid="hand-file-ended">
          {t.ended}
        </p>
      ) : null}
      {opened !== null ? (
        <div className="flex flex-col gap-2 text-sm" data-testid="hand-file-opened">
          <p>
            <a ref={linkRef} href={opened.url} download={opened.file_name} rel="noreferrer" className="break-all font-medium underline" data-testid="hand-file-download">
              {fill(t.download, { name: opened.file_name })}
            </a>
          </p>
          <p>{fill(t.until, { time: new Date(opened.expires_at).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', timeStyle: 'short' }) })}</p>
          {!opened.locked ? <p>{t.notLocked}</p> : null}
          {opened.locked && opened.password === null ? (
            <p role="alert" className="font-medium" data-testid="hand-file-no-password">
              {opened.password_unavailable ? t.passwordUnavailable : t.noPassword}
            </p>
          ) : null}
          {opened.password !== null ? (
            <div className="flex flex-col gap-1">
              <p>{t.locked}</p>
              {shown ? (
                <p className="break-all font-mono text-base" data-testid="hand-file-password">
                  {opened.password}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-3">
                <button type="button" className="underline" aria-expanded={shown} onClick={() => setShown(!shown)} data-testid="hand-file-show">
                  {shown ? t.hide : t.show}
                </button>
                <button type="button" className="underline" onClick={() => copy(opened.password!)} data-testid="hand-file-copy">
                  {t.copy}
                </button>
              </div>
              {copied !== null ? <p role="status">{copied === 'yes' ? t.copied : t.notCopied}</p> : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
