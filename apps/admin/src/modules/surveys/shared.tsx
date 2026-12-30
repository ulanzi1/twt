// What the parts of the polls page share — Story 7.22.

import { type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react';

import type { SurveyAct } from '../../api/client.js';
import { resolveEn as t } from './i18n-en.js';

/** Send one act on the open poll. Its words, and where the focus goes, are the panel's (`PollPanel.tsx`). */
export type Act = (act: SurveyAct) => void;

export const PRIMARY = 'rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50';
export const SECONDARY = 'rounded border px-4 py-2 text-sm disabled:opacity-50';

/**
 * A button that asks once more. The first press opens the question and takes the focus there; "Go back" returns it to the button. `extra`: a field that belongs
 * to the question. ⚠ `about` names what is asked about: when that changes, the question is gone (a new text must be read before it is approved).
 */
export function AskFirst(p: {
  readonly about: string;
  readonly button: string;
  readonly question: string;
  readonly yes: string;
  readonly busy: boolean;
  readonly ready?: boolean;
  readonly primary?: boolean;
  readonly onYes: () => void;
  readonly extra?: ReactNode;
}): ReactElement {
  const [askedAbout, setAskedAbout] = useState<string | null>(null);
  const asked = askedAbout === p.about;
  const question = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (asked) question.current?.focus();
  }, [asked]);
  if (!asked) {
    return (
      <button ref={button} type="button" className={p.primary === true ? PRIMARY : SECONDARY} disabled={p.busy} onClick={() => setAskedAbout(p.about)}>
        {p.button}
      </button>
    );
  }
  return (
    <div ref={question} tabIndex={-1} role="group" aria-label={p.question} className="flex w-full flex-col gap-3 rounded border border-status-warn-fg p-3">
      {p.extra}
      <p className="text-sm">{p.question}</p>
      <div className="flex gap-3">
        <button type="button" className={PRIMARY} disabled={p.busy || p.ready === false} onClick={p.onYes}>
          {p.yes}
        </button>
        <button
          type="button"
          className={SECONDARY}
          disabled={p.busy}
          onClick={() => {
            setAskedAbout(null);
            setTimeout(() => button.current?.focus(), 0); // the button is there again only after the next render
          }}
        >
          {t('survey.action.goBack')}
        </button>
      </div>
    </div>
  );
}
