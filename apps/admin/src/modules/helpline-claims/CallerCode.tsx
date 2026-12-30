// `<CallerCode>` — send a code to the person's own phone, and check the one the caller reads back (Story 6.41, Task 4.1). Used after a refusal and before filing.
//
// ⭐ It knows ⛔ what the code opens: the parent's `verify` keeps the answer, so nothing told passes through here.
// ⭐ Everything here belongs to ONE claim or check: the parent gives it a `key`, and an answer that comes after that is gone sets the state of nothing.
// ⭐ The buttons stay focusable while a call runs (`aria-disabled`, and the handler refuses): a `disabled` button drops the operator's place in the page.
// ⛔ The full number, ⛔ a raw refusal code.
// ⭐ Story 6.43 — a third purpose, `words`: the code is asked for at the END, to save what the caller said. Its parent gives the sentences that differ (`say`) and says
// whether there is anything to save yet (`ready`): ⛔ a text to a grieving family for an empty box.

import type { HelplineCodeLocale, HelplineCodeSendResponse } from '@twt/contracts';
import { HELPLINE_CODE_NOTHING_TO_TELL, HELPLINE_CODE_NOT_AVAILABLE, HELPLINE_CODE_SEND_FAILED } from '@twt/contracts';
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
  /** Which sentence sends the operator back to what they may read without a code. `words` — the parent's own. */
  readonly purpose: 'refusal' | 'prefile' | 'words';
  readonly intro: string;
  readonly testId: string;
  readonly send: (locale: HelplineCodeLocale) => Promise<HelplineCodeSendResponse>;
  /** `true` — the code was right, and the parent now shows what it opened. */
  readonly verify: (code: string) => Promise<boolean>;
  /** The server says there is nothing (any more) a code would open here. */
  readonly onStale: () => void;
  /** Asked before each press goes out; `false` — the parent has said what is missing. */
  readonly ready?: () => boolean;
  readonly say?: {
    /** No code can be sent: nobody to send it to, or codes are not available. */
    readonly noCode: string;
    readonly wrong: string;
    /** This parent's sentence for a press that failed, or `null` for the ordinary one. */
    readonly failed: (what: 'send' | 'verify', err: unknown) => string | null;
  };
}

export function CallerCode({ purpose, intro, testId, send, verify, onStale, ready, say }: CallerCodeProps): ReactElement {
  const id = useId();
  const [locale, setLocale] = useState<HelplineCodeLocale>('hi');
  const [last4, setLast4] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [note, setNote] = useState<Note | null>(null);
  const [busy, setBusy] = useState<'send' | 'verify' | null>(null);
  // TRUE only right after a send that replaced an earlier code: a resend that FAILS must ⛔ say a new one was sent.
  const [resent, setResent] = useState(false);
  const sentBefore = useRef(false);
  // A ref beside the state: two presses in one tick both read the old state.
  const running = useRef(false);
  // FALSE once this box is gone (another date, claim or member): a late "nothing to tell" must ⛔ make the parent ask again.
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  async function run(what: 'send' | 'verify', act: () => Promise<Note | null>): Promise<void> {
    if (running.current || ready?.() === false) return;
    running.current = true;
    setBusy(what);
    setNote(null);
    try {
      setNote(await act());
    } catch (err) {
      if (err instanceof ApiError && err.code === HELPLINE_CODE_NOTHING_TO_TELL) {
        if (alive.current) onStale();
      } else {
        // The server ends the earlier code before it tries to send the new one: ⛔ leave "Sent to…" and a box for a dead code.
        if (what === 'send' && err instanceof ApiError && (err.code === HELPLINE_CODE_NOT_AVAILABLE || err.code === HELPLINE_CODE_SEND_FAILED)) setLast4(null);
        setNote({ role: 'alert', text: failure(what, err) });
      }
    } finally {
      running.current = false;
      setBusy(null);
    }
  }

  function failure(what: 'send' | 'verify', err: unknown): string {
    if (err instanceof ApiError && err.status === 429) return resolveEn('helpline.code.tooMany');
    const own = what === 'send' && err instanceof ApiError && err.code === HELPLINE_CODE_NOT_AVAILABLE ? say?.noCode : say?.failed(what, err);
    if (own !== undefined && own !== null) return own;
    if (what === 'verify') return resolveEn('helpline.code.checkFailed');
    return resolveEn(err instanceof ApiError && err.code === HELPLINE_CODE_NOT_AVAILABLE ? `helpline.code.notAvailable.${purpose}` : 'helpline.code.sendFailed');
  }

  const onSend = (): Promise<void> =>
    run('send', async () => {
      setResent(false);
      const answer = await send(locale);
      setCode('');
      setLast4(answer.sent ? (answer.mobile_masked ?? '').slice(-4) : null);
      if (answer.sent) {
        setResent(sentBefore.current);
        sentBefore.current = true;
      }
      return answer.sent ? null : { role: 'alert', text: say?.noCode ?? resolveEn(`helpline.code.nobody.${purpose}`) };
    });

  const onVerify = (e: FormEvent): void => {
    e.preventDefault();
    const typed = code.replace(/\s/g, '');
    if (!/^\d{6}$/.test(typed)) {
      setNote({ role: 'alert', text: resolveEn('helpline.code.sixDigits') });
      return;
    }
    void run('verify', async () => ((await verify(typed)) ? null : { role: 'alert', text: say?.wrong ?? resolveEn('helpline.code.wrong') }));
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
      {/* ⭐ ALWAYS in the page: a status region that arrives already filled is often not spoken. Emptied while a send runs, so a new code is spoken too. */}
      <p role="status" className={last4 === null ? 'sr-only' : undefined}>
        {last4 !== null && busy !== 'send' ? (
          <span data-testid={`${testId}-sent`}>
            {resent ? `${resolveEn('helpline.code.sentAgain')} ` : ''}
            {resolveEn('helpline.code.sent', { last4 })}
          </span>
        ) : null}
      </p>
      {last4 !== null ? (
        <>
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
