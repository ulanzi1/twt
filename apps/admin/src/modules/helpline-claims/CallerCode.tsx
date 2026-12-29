// `<CallerCode>` — send a code to the person's own phone, and check the one the caller reads back (Story 6.41, Task 4.1). Used after a refusal and before filing.
//
// ⭐ It knows ⛔ what the code opens: the parent's `verify` keeps the answer, so nothing told passes through here.
// ⭐ Everything here belongs to ONE claim or check: the parent gives it a `key`, and an answer that comes after that is gone sets the state of nothing.
// ⭐ The buttons stay focusable while a call runs (`aria-disabled`, and the handler refuses): a `disabled` button drops the operator's place in the page.
// ⛔ The full number, ⛔ a raw refusal code.

import type { HelplineCodeLocale, HelplineCodeSendResponse } from '@twt/contracts';
import { HELPLINE_CODE_NOTHING_TO_TELL, HELPLINE_CODE_NOT_AVAILABLE } from '@twt/contracts';
import { useEffect, useId, useRef, useState, type FormEvent, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { resolveEn, type SpokenLine } from './i18n-en.js';

/** The lines the operator reads out, in both languages. `focus` — they have just been opened by a correct code: move there. */
export function ReadAloud({ lines, testId, focus = false }: { lines: readonly SpokenLine[]; testId: string; focus?: boolean }): ReactElement | null {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) ref.current?.focus();
  }, [focus]);
  if (lines.length === 0) return null;
  return (
    <div ref={ref} tabIndex={-1} className="flex flex-col gap-2 rounded bg-gray-50 p-2" data-testid={testId}>
      <p className="text-xs text-gray-600">{resolveEn('helpline.code.read')}</p>
      {lines.map((line) => (
        <div key={line.en}>
          <p lang="en">{line.en}</p>
          <p lang="hi">{line.hi}</p>
        </div>
      ))}
    </div>
  );
}

type Note = { readonly role: 'status' | 'alert'; readonly text: string };

export interface CallerCodeProps {
  /** Which sentence sends the operator back to what they may read without a code. */
  readonly purpose: 'refusal' | 'prefile';
  readonly intro: string;
  readonly testId: string;
  readonly send: (locale: HelplineCodeLocale) => Promise<HelplineCodeSendResponse>;
  /** `true` — the code was right, and the parent now shows what it opened. */
  readonly verify: (code: string) => Promise<boolean>;
  /** The server says there is nothing (any more) a code would open here. */
  readonly onStale: () => void;
}

export function CallerCode({ purpose, intro, testId, send, verify, onStale }: CallerCodeProps): ReactElement {
  const id = useId();
  const [locale, setLocale] = useState<HelplineCodeLocale>('hi');
  const [last4, setLast4] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [note, setNote] = useState<Note | null>(null);
  const [busy, setBusy] = useState<'send' | 'verify' | null>(null);
  // A ref beside the state: two presses in one tick both read the old state.
  const running = useRef(false);

  async function run(what: 'send' | 'verify', act: () => Promise<Note | null>): Promise<void> {
    if (running.current) return;
    running.current = true;
    setBusy(what);
    setNote(null);
    try {
      setNote(await act());
    } catch (err) {
      if (err instanceof ApiError && err.code === HELPLINE_CODE_NOTHING_TO_TELL) onStale();
      else setNote({ role: 'alert', text: failure(what, err) });
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  function failure(what: 'send' | 'verify', err: unknown): string {
    if (err instanceof ApiError && err.status === 429) return resolveEn('helpline.code.tooMany');
    if (what === 'verify') return resolveEn('helpline.code.checkFailed');
    return resolveEn(err instanceof ApiError && err.code === HELPLINE_CODE_NOT_AVAILABLE ? `helpline.code.notAvailable.${purpose}` : 'helpline.code.sendFailed');
  }

  const onSend = (): Promise<void> =>
    run('send', async () => {
      const answer = await send(locale);
      setCode('');
      setLast4(answer.sent ? (answer.mobile_masked ?? '').slice(-4) : null);
      return answer.sent ? null : { role: 'alert', text: resolveEn(`helpline.code.nobody.${purpose}`) };
    });

  const onVerify = (e: FormEvent): void => {
    e.preventDefault();
    const typed = code.replace(/\s/g, '');
    if (!/^\d{6}$/.test(typed)) {
      setNote({ role: 'alert', text: resolveEn('helpline.code.sixDigits') });
      return;
    }
    void run('verify', async () => ((await verify(typed)) ? null : { role: 'alert', text: resolveEn('helpline.code.wrong') }));
  };

  return (
    <div className="flex flex-col gap-2" data-testid={testId}>
      <p className="text-xs">{intro}</p>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={`${id}-language`}>{resolveEn('helpline.code.language')}</label>
        <select id={`${id}-language`} className="rounded border px-2 py-1" value={locale} onChange={(e) => setLocale(e.target.value as HelplineCodeLocale)}>
          <option value="hi">{resolveEn('helpline.code.language.hi')}</option>
          <option value="en">{resolveEn('helpline.code.language.en')}</option>
        </select>
        <button type="button" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={busy !== null} onClick={() => void onSend()} data-testid={`${testId}-send`}>
          {resolveEn(busy === 'send' ? 'helpline.code.sending' : last4 === null ? 'helpline.code.send' : 'helpline.code.sendAgain')}
        </button>
      </div>
      {last4 !== null ? (
        <>
          <p role="status" data-testid={`${testId}-sent`}>
            {resolveEn('helpline.code.sent', { last4 })}
          </p>
          <form className="flex flex-wrap items-center gap-2" onSubmit={onVerify} noValidate>
            <label htmlFor={`${id}-code`}>{resolveEn('helpline.code.field')}</label>
            <input
              id={`${id}-code`}
              className="w-28 rounded border px-2 py-1"
              inputMode="numeric"
              autoComplete="off"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              data-testid={`${testId}-field`}
            />
            <button type="submit" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={busy !== null} data-testid={`${testId}-check`}>
              {resolveEn(busy === 'verify' ? 'helpline.code.checking' : 'helpline.code.check')}
            </button>
          </form>
        </>
      ) : null}
      {note !== null ? (
        <p role={note.role} className="text-red-700" data-testid={`${testId}-note`}>
          {note.text}
        </p>
      ) : null}
    </div>
  );
}
