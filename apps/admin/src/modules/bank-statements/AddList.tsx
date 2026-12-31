// Adding a list, on the page of one statement — Story 7.17 (AC3, AC4; `2026-12-27-690`). ⛔ No form to type deposits in: a program made the list; staff paste it or
// choose its file. The system checks it against the bank's own file and answers line by line.
//
//   · What cannot be read is named by its row, and nothing is sent. Lines outside the drive's days are left out and counted.
//   · `disagrees`: the bank's balances prove the dates and amounts, so the only way on is to correct the list. `doubts`: correct it, or send it to a second person.
//   · `not_finished`: the check ran out of time and nothing is known. Check it again, or send it to a second person: then the page asks for the days itself.
//   · A lost answer may have been saved: the same content goes out under the SAME id again, and is never saved twice.
//   ⛔ This page never says that a member entered a number: only that one may be missing near a day.

import { useNavigate } from '@tanstack/react-router';
import type { SendStatementListRequest, SendStatementListResponse, StatementDays } from '@twt/contracts';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useSendStatementList } from '../../api/hooks.js';
import { needsStepUp } from '../workplaces/StepUpPanel.js';
import { listOutcome } from './errors.js';
import { bankStatementsEn, fill } from './i18n-en.js';
import { readList, type DriveDays, type ReadLine } from './list-reader.js';
import type { SectionProps } from './OpenFile.js';
import { dayOnly, rupees } from './words.js';
import { Held, useWrite } from './write-state.js';

const t = bankStatementsEn.handReading.list;
/** How many lines of one kind are named: a list from another file would name thousands. */
const SHOWN = 200;

/** `excel`: an Excel file, by its first bytes, whatever its name. `null`: no text. Excel's "Unicode text" is UTF-16, and says so in its first two bytes. */
async function textOfFile(file: File): Promise<{ readonly text: string } | 'excel' | null> {
  const bytes = await new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(new Error('the file could not be read'));
    reader.readAsArrayBuffer(file);
  });
  const [a, b] = bytes;
  if ((a === 0x50 && b === 0x4b) || (a === 0xd0 && b === 0xcf)) return 'excel';
  const text = new TextDecoder(a === 0xff && b === 0xfe ? 'utf-16le' : a === 0xfe && b === 0xff ? 'utf-16be' : 'utf-8').decode(bytes);
  return text.includes(NUL) ? null : { text };
}
const NUL = String.fromCharCode(0);

type Finding = Extract<SendStatementListResponse, { outcome: 'disagrees' | 'doubts' | 'stops_early' | 'not_finished' }>;

/** ⛔ No last "else": an answer that is not named here would be said in another one's words. */
function whatIsSaid(finding: Finding): string {
  switch (finding.outcome) {
    case 'stops_early':
      return fill(finding.printed ? t.stopsEarlyPrinted : t.stopsEarly, { date: dayOnly(finding.last_line), last: dayOnly(finding.last_day) });
    case 'not_finished':
      return t.notFinished;
    case 'disagrees':
      return t.disagrees;
    case 'doubts':
      return t.doubts;
  }
}

/** The first {@link SHOWN}, and how many more there are. */
function Lines({ items, testId }: { items: readonly string[]; testId: string }): ReactElement {
  return (
    <ul className="list-disc pl-5" data-testid={testId}>
      {items.slice(0, SHOWN).map((text, i) => (
        <li key={i}>{text}</li> // a finding has no id, and the list is replaced as a whole
      ))}
      {items.length > SHOWN ? <li>{fill(t.more, { count: String(items.length - SHOWN) })}</li> : null}
    </ul>
  );
}

function Findings({ finding, sent }: { finding: Extract<Finding, { outcome: 'disagrees' | 'doubts' }>; sent: readonly ReadLine[] }): ReactElement {
  const rowOf = (place: number): string => String(sent[place]?.row ?? place + 1);
  if (finding.outcome === 'doubts') {
    // ⭐ What is about the whole list comes first: last, as it is sent, a long list would cut it off.
    const isWhole = (d: (typeof finding.doubts)[number]): boolean => d.code === 'number_other_side';
    const doubts = [...finding.doubts.filter(isWhole), ...finding.doubts.filter((d) => !isWhole(d))];
    return (
      <>
        <Lines
          testId="list-doubts"
          items={doubts.map((d) =>
            d.line === null ? fill(t.doubt[d.code], { date: dayOnly(d.date) }) : fill(t.doubtRow, { row: rowOf(d.line), text: fill(t.doubt[d.code], { date: dayOnly(d.date) }) }),
          )}
        />
        <p>{t.doubtsNext}</p>
      </>
    );
  }
  const missing = finding.missing.map((m) => fill(t.deposit, { date: dayOnly(m.date), amount: rupees(m.amount_paise) }));
  const added = finding.added.map((place) => {
    const line = sent[place];
    return line === undefined ? rowOf(place) : fill(t.row, { row: rowOf(place), date: dayOnly(line.date), amount: rupees(line.amountPaise) });
  });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {([[t.missing, missing, 'list-missing'], [t.added, added, 'list-added']] as const).map(([heading, items, testId]) => (
        <div key={testId}>
          <h3 className="font-medium">{heading}</h3>
          {items.length === 0 ? <p>{t.none}</p> : <Lines items={items} testId={testId} />}
        </div>
      ))}
    </div>
  );
}

export interface AddListProps extends SectionProps {
  readonly days: DriveDays;
  /** Saved, or refused, or the answer lost: the PAGE says so, for this part may go away with the reload that follows any answer. */
  readonly onOutcome: (kind: 'done' | 'refused', text: string) => void;
  /** Something is being sent: what the page said about the last send is over. */
  readonly onSending: () => void;
}

export function AddList({ pariwarId, statementId, days, disabled, onBusyChange, onOutcome, onSending }: AddListProps): ReactElement {
  const act = useSendStatementList(pariwarId, statementId);
  const navigate = useNavigate();
  const write = useWrite(onBusyChange);
  const [text, setText] = useState('');
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [none, setNone] = useState(false);
  const [entersDays, setEntersDays] = useState(false);
  const [covers, setCovers] = useState({ from: '', to: '' });
  /** ⭐ A new object each time, so that the same words asked twice are focused, and read out, twice. */
  const [prompted, setPrompted] = useState<{ readonly text: string } | null>(null);
  const prompt = prompted?.text ?? null;
  const setPrompt = (words: string | null): void => setPrompted(words === null ? null : { text: words });
  const [answer, setAnswer] = useState<{ readonly finding: Finding; readonly sent: readonly ReadLine[] } | null>(null);
  const answerRef = useRef<HTMLParagraphElement>(null);
  const promptRef = useRef<HTMLParagraphElement>(null);
  /** The id of the content that was last sent: only other content gets another. */
  const lastSent = useRef<{ content: string; id: string } | null>(null);
  /** The list that the page has asked about, because its file stops before the last day: sent again, it says "as it is". */
  const askedShort = useRef<string | null>(null);

  const list = useMemo(() => readList(text, days), [text, days]);
  const { lines, problems } = list;
  const isEmpty = text.trim() === '';
  const total = useMemo(() => lines.reduce((sum, l) => sum + l.amountPaise, 0), [lines]);
  const numbered = useMemo(() => lines.filter((l) => l.paymentNumber !== null).length, [lines]);
  const dates = useMemo(() => lines.map((l) => l.date).sort(), [lines]);
  useEffect(() => {
    if (answer !== null) answerRef.current?.focus();
  }, [answer]);
  useEffect(() => {
    if (prompted !== null) promptRef.current?.focus();
  }, [prompted]);

  /** Anything that changes what would be sent takes the last answer away. */
  const edited = (): void => {
    setAnswer(null);
    setPrompt(null);
  };
  /** The days are not the list. ⭐ After a check that did not finish they are what the second person's button needs: it stays while they are filled in. */
  const isUnfinished = answer?.finding.outcome === 'not_finished';
  const daysEdited = (): void => (isUnfinished ? setPrompt(null) : edited());
  const choose = async (file: File | undefined): Promise<void> => {
    if (file === undefined) return;
    edited();
    setFileNote(null);
    setNone(false); // it was said about other content
    const content = await textOfFile(file).catch(() => null);
    // ⛔ A file that is refused takes the list before it away: that one must not go out as if it were this one.
    if (content === 'excel' || content === null) {
      setText('');
      return setFileNote(content === 'excel' ? t.excel : t.unreadableFile);
    }
    setText(content.text);
  };

  const send = (asTyped: Omit<SendStatementListRequest, 'transcription_id'>, sent: readonly ReadLine[]): void => {
    // ⛔ Not by `second_person`: "send it to a second person" after the question is still the same list.
    const list = JSON.stringify([statementId, asTyped.lines, asTyped.covers, asTyped.no_deposits]);
    const body = askedShort.current === list ? { ...asTyped, confirmed_stops_early: true } : asTyped;
    const content = JSON.stringify(body);
    if (lastSent.current?.content !== content) lastSent.current = { content, id: crypto.randomUUID() };
    write.setSending(true);
    onSending();
    act.mutate(
      { transcription_id: lastSent.current.id, ...body },
      {
        onSuccess: (res) => {
          write.setSending(false);
          if (res.outcome === 'accepted' || res.outcome === 'waiting') setAnswer(null);
          if (res.outcome === 'accepted') onOutcome('done', res.line_count === 0 ? t.acceptedNone : fill(res.line_count === 1 ? t.acceptedOne : t.accepted, { count: String(res.line_count) }));
          else if (res.outcome === 'waiting') onOutcome('done', `${t.waiting} ${bankStatementsEn.handReading.waits[res.waits_for]}`);
          else {
            if (res.outcome === 'stops_early') askedShort.current = list;
            setAnswer({ finding: res, sent });
          }
        },
        onError: (err) => {
          write.setSending(false);
          if (needsStepUp(err)) {
            write.setPending({ owner: 'list', target: statementId, id: Date.now(), label: t.submit, retry: () => send(asTyped, sent) });
            return;
          }
          if (err instanceof ApiError && err.status === 401) void navigate({ to: '/login' });
          if (err instanceof ApiError && err.code === 'reconciliation.list_days_required') {
            setEntersDays(true);
            setPrompt(t.daysNeeded);
            return;
          }
          onOutcome('refused', listOutcome(err).text);
        },
      },
    );
  };
  const submit = (secondPerson: boolean): void => {
    daysEdited(); // what is asked for below takes nothing away either
    if (problems.length > 0 || list.tooMany) return;
    if (lines.length === 0 && !none) return setPrompt(t.nothing);
    let own: StatementDays | null = null;
    if (secondPerson && isUnfinished && !entersDays) {
      // ⛔ Not left to the server: it asks only after one more whole check.
      setEntersDays(true);
      return setPrompt(t.daysNeeded);
    }
    if (entersDays) {
      if (covers.from === '' || covers.to === '' || covers.from > covers.to) return setPrompt(t.daysPrompt);
      own = covers;
    }
    // ⭐ After an unfinished check the second person's button stays until the send has an answer: a failed one (the server busy) must not take it away.
    if (secondPerson && isUnfinished) setPrompt(null);
    else edited();
    send(
      {
        lines: lines.map((l) => ({ date: l.date, amount_paise: l.amountPaise, payment_number: l.paymentNumber })),
        covers: own,
        no_deposits: lines.length === 0,
        second_person: secondPerson,
      },
      lines,
    );
  };

  const between = { from: days.from === null ? '' : dayOnly(days.from), to: days.to === null ? '' : dayOnly(days.to) };
  const known = days.from !== null && days.to !== null;
  return (
    <section aria-labelledby="hand-list-heading" className="flex flex-col gap-2 rounded border p-3" data-testid="hand-list">
      <h2 id="hand-list-heading" className="text-base font-semibold">
        {t.heading}
      </h2>
      <p id="hand-list-what" className="text-sm">
        {known ? fill(t.what, between) : t.whatNoDays}
      </p>
      <fieldset disabled={disabled || write.busy} aria-busy={write.sending || undefined} className="flex flex-col gap-2">
        <label className="flex flex-col text-sm">
          {t.paste}
          <textarea
            className="h-40 w-full rounded border p-1 font-mono text-xs"
            value={text}
            spellCheck={false}
            aria-describedby={`hand-list-what${problems.length > 0 ? ' hand-list-problems' : ''}`}
            {...(problems.length > 0 ? { 'aria-invalid': true as const } : {})}
            onChange={(e) => {
              edited();
              setFileNote(null);
              setNone(false); // it was said about other content
              setText(e.target.value);
            }}
            data-testid="hand-list-text"
          />
        </label>
        <label className="flex flex-col text-sm">
          {t.choose}
          <input
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            onChange={(e) => {
              void choose(e.target.files?.[0]);
              e.target.value = ''; // the same file again, after it was corrected
            }}
            data-testid="hand-list-file"
          />
        </label>
        {fileNote !== null ? <p role="alert" className="text-sm">{fileNote}</p> : null}
        {problems.length > 0 ? (
          <div id="hand-list-problems" role="alert" className="text-sm">
            <p className="font-medium">{t.problems}</p>
            <Lines items={problems.map((p) => fill(t.problem[p.code], { row: String(p.row) }))} testId="hand-list-problem-lines" />
          </div>
        ) : null}
        {list.tooMany ? <p role="alert" className="text-sm">{fill(t.tooMany, { count: String(lines.length) })}</p> : null}
        {list.outside > 0 ? (
          <p role="status" className="text-sm" data-testid="hand-list-outside">
            {fill(list.outside === 1 ? t.outsideOne : t.outside, { count: String(list.outside), ...between })}
          </p>
        ) : null}
        {lines.length > 0 ? (
          <p role="status" className="text-sm font-medium" data-testid="hand-list-preview">
            {fill(lines.length === 1 ? t.previewOne : t.preview, { count: String(lines.length), total: rupees(total), first: dayOnly(dates[0]!), last: dayOnly(dates[dates.length - 1]!) })}
          </p>
        ) : null}
        {lines.length > 0 ? (
          // A third value left empty by the program drops every number without a fault: the person sees how many came through.
          <p role="status" className="text-sm font-medium" data-testid="hand-list-numbers">
            {fill(numbered === 1 ? t.numbersOne : t.numbers, { count: String(numbered) })}
          </p>
        ) : null}
        {lines.length === 0 && problems.length === 0 ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={none}
              onChange={(e) => {
                edited();
                setNone(e.target.checked);
              }}
              data-testid="hand-list-none"
            />
            {t.noDeposits}
          </label>
        ) : null}
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={entersDays}
            onChange={(e) => {
              daysEdited();
              setEntersDays(e.target.checked);
            }}
            data-testid="hand-list-enters-days"
          />
          {t.days}
        </label>
        {entersDays ? (
          <div className="flex flex-wrap gap-3 text-sm">
            {(['from', 'to'] as const).map((end) => (
              <label key={end} className="flex flex-col">
                {t[end]}
                <input
                  type="date"
                  className="rounded border p-1"
                  value={covers[end]}
                  onChange={(e) => {
                    daysEdited();
                    setCovers({ ...covers, [end]: e.target.value });
                  }}
                  data-testid={`hand-list-${end}`}
                />
              </label>
            ))}
          </div>
        ) : null}
        <button
          ref={write.submitRef}
          type="button"
          className="w-fit rounded bg-accent px-3 py-1 text-sm font-semibold text-white disabled:opacity-50"
          disabled={problems.length > 0 || list.tooMany || (isEmpty && !none)}
          onClick={() => submit(false)}
          data-testid="hand-list-submit"
        >
          {t.submit}
        </button>
      </fieldset>
      {write.sending ? <p role="status">{t.checking}</p> : null}
      <Held write={write} context="statement_hand_reading" />
      {prompt !== null ? (
        <p ref={promptRef} tabIndex={-1} role="alert" className="text-sm font-medium" data-testid="hand-list-prompt">
          {prompt}
        </p>
      ) : null}
      {answer !== null ? (
        <div className="flex flex-col gap-2 text-sm" data-testid="hand-list-answer">
          <p ref={answerRef} tabIndex={-1} role="alert" className="font-medium">
            {whatIsSaid(answer.finding)}
          </p>
          {answer.finding.outcome === 'disagrees' || answer.finding.outcome === 'doubts' ? <Findings finding={answer.finding} sent={answer.sent} /> : null}
          {answer.finding.outcome === 'doubts' || isUnfinished ? (
            <button type="button" className="w-fit rounded border px-3 py-1 disabled:opacity-50" disabled={disabled || write.busy} onClick={() => submit(true)} data-testid="hand-list-second-person">
              {t.secondPerson}
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
