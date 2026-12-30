// `<HelplinePrefileCheck>` — before filing: do our records show something to prepare the family for? (Story 6.41, Task 4.3; AC6 to AC8; `2026-12-28-698` item 3.)
//
// ⭐ The operator asks for the date of death and presses "Check our records". Something needs checking ⇒ the general line, for any caller; after a code to the NOMINEE,
// what it is, then the line that our records may be wrong. Otherwise ONE staff sentence, the same whatever the reason: the page ⛔ says why there is nothing.
// ⭐ It ⛔ blocks filing: "File the claim" is the shell's, and nothing here is part of its gate.
// ⭐ With ⛔ name on record only the general line is read (AC7): the approved lines name the member, and "the member" does ⛔ belong in a Hindi sentence.
// ⭐ The date is kept in this component only. Changing it takes the result, the code and everything told with it; an answer for an earlier date is dropped.

import { HELPLINE_CODE_DATE_IN_FUTURE, type PrefileProblem } from '@twt/contracts';
import { useId, useRef, useState, type FormEvent, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { usePrefileCheck } from '../../api/hooks.js';
import { CallerCode, ReadAloud } from './CallerCode.js';
import { familyLine, resolveEn } from './i18n-en.js';

/** Why the check did not answer. */
function failure(err: unknown): string {
  if (!(err instanceof ApiError)) return 'helpline.code.checkFailed';
  if (err.status === 429) return 'helpline.prefile.tooMany';
  return err.code === HELPLINE_CODE_DATE_IN_FUTURE ? 'helpline.prefile.future' : 'helpline.code.checkFailed';
}

const PROBLEM_LINE: Readonly<Record<PrefileProblem, string>> = {
  joining_fee: 'prefile_helpline.joining_fee',
  joining_wait: 'prefile_helpline.joining_wait',
  lapse: 'prefile_helpline.lapse',
};

/** Today, Indian calendar, as `YYYY-MM-DD`. */
const todayInIndia = (): string => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
/** "15 June 2026": the month in words and the whole year, so a mistyped one is seen. */
const inWords = (day: string): string =>
  new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

interface Checked {
  readonly run: number;
  readonly date: string;
  readonly needsChecking: boolean;
  readonly codeUseful: boolean;
}

export function HelplinePrefileCheck({ pariwarId, memberId, memberName }: { pariwarId: string; memberId: string; memberName: string | null }): ReactElement {
  const id = useId();
  const calls = usePrefileCheck(pariwarId, memberId);
  const [date, setDate] = useState('');
  const [checked, setChecked] = useState<Checked | null>(null);
  const [told, setTold] = useState<PrefileProblem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Which question the page is asking NOW: an answer to an earlier one is ⛔ shown.
  const run = useRef(0);

  function forget(): number {
    run.current += 1;
    setChecked(null);
    setTold(null);
    setError(null);
    setBusy(false);
    return run.current;
  }

  async function check(day: string): Promise<void> {
    const mine = forget();
    if (day > todayInIndia()) {
      setError(resolveEn('helpline.prefile.future'));
      return;
    }
    setBusy(true);
    try {
      const answer = await calls.check(day);
      if (run.current === mine) setChecked({ run: mine, date: day, needsChecking: answer.needs_checking, codeUseful: answer.code_useful });
    } catch (err) {
      if (run.current === mine) setError(resolveEn(failure(err)));
    } finally {
      if (run.current === mine) setBusy(false);
    }
  }

  // A result with a line to read is ⛔ asked again for the same date: asking takes the line away (with any code box, and the code the caller holds), and each
  // ask counts against the member's limit.
  const onScreen = checked !== null && checked.needsChecking;

  const onSubmit = (e: FormEvent): void => {
    e.preventDefault();
    if (date !== '' && !busy && !onScreen) void check(date);
  };

  return (
    <section aria-label={resolveEn('helpline.prefile.heading')} className="flex flex-col gap-2 rounded border p-3 text-sm" data-testid="helpline-prefile">
      <p>{resolveEn('helpline.prefile.intro')}</p>
      <form className="flex flex-wrap items-center gap-2" onSubmit={onSubmit} noValidate>
        <label htmlFor={`${id}-date`}>{resolveEn('helpline.prefile.date')}</label>
        <input
          id={`${id}-date`}
          type="date"
          max={todayInIndia()}
          className="rounded border px-2 py-1"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            forget();
          }}
          data-testid="helpline-prefile-date"
        />
        <button type="submit" className="rounded border px-3 py-1 aria-disabled:opacity-50" aria-disabled={date === '' || busy || onScreen} data-testid="helpline-prefile-check">
          {resolveEn(busy ? 'helpline.code.checking' : 'helpline.prefile.check')}
        </button>
      </form>
      {error !== null ? (
        <p role="alert" className="text-red-700" data-testid="helpline-prefile-error">
          {error}
        </p>
      ) : null}
      {/* ⭐ ALWAYS in the page, so the result is spoken. */}
      <p role="status" className={checked === null ? 'sr-only' : undefined}>
        {checked !== null ? (
          <span data-testid="helpline-prefile-result">
            {resolveEn('helpline.prefile.checked', { date: inWords(checked.date) })}
            {checked.needsChecking ? null : ` ${resolveEn('helpline.prefile.nothing')}`}
          </span>
        ) : null}
      </p>
      {checked !== null ? (
        <>
          {/* The line to read out: move there, as a correct code does. */}
          {checked.needsChecking ? <ReadAloud lines={[familyLine('prefile_helpline.general')]} testId="helpline-prefile-general" focus /> : null}
          {told !== null && memberName !== null ? (
            <ReadAloud lines={[familyLine(PROBLEM_LINE[told], { member: memberName }), familyLine('prefile_helpline.always')]} testId="helpline-prefile-told" focus />
          ) : null}
          {checked.codeUseful && told === null && memberName !== null ? (
            <CallerCode
              key={checked.run}
              purpose="prefile"
              intro={resolveEn('helpline.code.toTellBeforeFiling')}
              testId="helpline-prefile-code"
              send={(locale) => calls.send({ date: checked.date, locale })}
              verify={async (code) => {
                const answer = await calls.verify({ date: checked.date, code });
                if (!answer.verified) return false;
                if (run.current === checked.run) setTold(answer.problem);
                return true;
              }}
              // A request was filed or refused since: ask our records again, so the page says what is true now.
              onStale={() => void check(checked.date)}
            />
          ) : null}
        </>
      ) : null}
    </section>
  );
}
