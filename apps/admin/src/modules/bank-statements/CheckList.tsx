// The second person, on the page of one statement — Story 7.17 (AC5; `2026-12-28-692`). They look only when the system is not sure, or cannot prove the file.
//
//   · What is in doubt stands FIRST: the marked lines, or the days. The rest is folded away.
//   · Numbers that may all stand on the wrong payments mark no line: that is said first of all, and the whole list is open (Story 7.28).
//   · A file that proves nothing: they count the deposits in the bank's file before a line is shown. The server holds the lines back until the count is right.
//   · They accept, or send back with a fixed reason. ⛔ They never edit a line.
//   · Whoever sent any list for this file sees its lines, and nothing about what members entered.

import { useNavigate } from '@tanstack/react-router';
import { TRANSCRIPTION_SEND_BACK_REASONS, type TranscriptionLine, type TranscriptionResponse, type TranscriptionSendBackReason } from '@twt/contracts';
import { useEffect, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useDecideStatementList, useStatementList } from '../../api/hooks.js';
import { needsStepUp } from '../workplaces/StepUpPanel.js';
import { checkOutcome, isAlreadyDone } from './errors.js';
import { bankStatementsEn, fill } from './i18n-en.js';
import type { SectionProps } from './OpenFile.js';
import { dayOnly, rupees } from './words.js';
import { Held, useWrite } from './write-state.js';

const t = bankStatementsEn.handReading.check;
const doubtWords = bankStatementsEn.handReading.list.doubt;

type Numbered = TranscriptionLine & { readonly place: number };
/** ⭐ In doubt, or a member's number with another amount: what a person must look at. */
const isMarked = (l: TranscriptionLine): boolean => (l.doubts?.length ?? 0) > 0 || l.amount_differs === true;

function LineTable({ lines, testId, label }: { lines: readonly Numbered[]; testId: string; label: string }): ReactElement {
  return (
    // On a narrow screen it scrolls sideways: the keyboard must be able to reach it.
    <div className="overflow-x-auto" role="region" aria-label={label} tabIndex={0}>
      <table className="w-full text-left text-sm" data-testid={testId}>
        <thead>
          <tr>
            {([t.columns.line, t.columns.date, t.columns.amount, t.columns.number, t.columns.note] as const).map((heading) => (
              <th key={heading} scope="col" className="pr-3 font-medium">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.place} className="border-t align-top">
              <th scope="row" className="pr-3 font-normal">
                {l.place}
              </th>
              <td className="whitespace-nowrap pr-3">{dayOnly(l.date)}</td>
              <td className="whitespace-nowrap pr-3">{rupees(l.amount_paise)}</td>
              <td className="pr-3 font-mono">{l.payment_number ?? t.noNumber}</td>
              <td className="min-w-56">
                {[
                  ...(l.doubts ?? []).map((d) => fill(doubtWords[d], { date: dayOnly(l.date) })),
                  ...(l.matches_a_member === true ? [t.matches] : []),
                  ...(l.amount_differs === true ? [t.differs] : []),
                ].map((note) => (
                  <p key={note}>{note}</p>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** What stands first, and what is folded away. */
function Shown({ list }: { list: TranscriptionResponse }): ReactElement | null {
  const [all, setAll] = useState(false);
  const compareRef = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (list.count === 'agrees') compareRef.current?.focus(); // the count box is gone, and the focus with it
  }, [list.count]);
  if (list.lines === null) return null;
  const lines = list.lines.map((l, i): Numbered => ({ ...l, place: i + 1 }));
  const marked = lines.filter(isMarked);
  const isOtherSide = list.may_check && list.numbers_other_side === true;
  /** The system proved nothing about it, for one reason or the other: every line is compared by hand. */
  const isUnproved = list.waits_for === 'not_proved' || list.waits_for === 'not_finished';
  /** The whole list is open whatever is pressed: no button then. */
  const isAlwaysOpen = isUnproved || !list.may_check || isOtherSide;
  const isOpen = all || isAlwaysOpen;
  return (
    <>
      {isOtherSide ? (
        <p className="font-medium" data-testid="check-other-side">
          {doubtWords.number_other_side}
        </p>
      ) : null}
      {list.may_check && (list.left_out_near?.length ?? 0) > 0 ? (
        <p className="font-medium" data-testid="check-near">
          {fill(t.nearDays, { days: list.left_out_near!.map(dayOnly).join(', ') })}
        </p>
      ) : null}
      {list.may_check && marked.length > 0 ? (
        <>
          <p className="font-medium">{t.marked}</p>
          <LineTable lines={marked} testId="check-marked" label={t.marked} />
        </>
      ) : null}
      {list.may_check && isUnproved && lines.length > 0 ? (
        <p ref={compareRef} tabIndex={-1} className="font-medium" data-testid="check-compare">
          {t.compareAll}
        </p>
      ) : null}
      {!isAlwaysOpen && lines.length > 0 ? (
        <button type="button" className="w-fit underline" aria-expanded={all} onClick={() => setAll(!all)} data-testid="check-all">
          {all ? t.hideRest : fill(lines.length === 1 ? t.showRestOne : t.showRest, { count: String(lines.length) })}
        </button>
      ) : null}
      {lines.length === 0 && list.may_check ? (
        // ⛔ No "compare every line" over a list with none. It takes the focus when the count box goes.
        <p ref={compareRef} tabIndex={-1} className="font-medium" data-testid="check-no-deposits">
          {t.noDepositsSaid}
        </p>
      ) : null}
      {isOpen && lines.length > 0 ? <LineTable lines={lines} testId="check-lines" label={t.heading} /> : null}
    </>
  );
}

export interface CheckListProps extends SectionProps {
  readonly onOutcome: (kind: 'done' | 'refused', text: string) => void;
}

export function CheckList({ pariwarId, statementId, disabled, onBusyChange, onOutcome }: CheckListProps): ReactElement {
  const [counted, setCounted] = useState<number | null>(null);
  const q = useStatementList(pariwarId, statementId, counted, true);
  const act = useDecideStatementList(pariwarId, statementId);
  const navigate = useNavigate();
  const write = useWrite(onBusyChange);
  const [countText, setCountText] = useState('');
  const [countPrompt, setCountPrompt] = useState(false);
  /** How often each button was pressed: what it says is drawn anew at each press, and so read out again. */
  const [presses, setPresses] = useState({ count: 0, sendBack: 0 });
  const [reason, setReason] = useState<TranscriptionSendBackReason | null>(null);
  const [sendsBack, setSendsBack] = useState(false);
  const [prompted, setPrompted] = useState(false);
  const firstReason = useRef<HTMLInputElement>(null);
  const sendBackOpener = useRef<HTMLButtonElement>(null);
  const wasSending = useRef(false);
  useEffect(() => {
    if (sendsBack) firstReason.current?.focus();
    else if (wasSending.current) sendBackOpener.current?.focus(); // the button that closed the form went with it
    wasSending.current = sendsBack;
  }, [sendsBack]);
  /** The last list that was had: a count that could not be asked must not take the box, and the way to send back, with it. */
  const had = useRef<TranscriptionResponse | null>(null);
  if (q.data !== undefined) had.current = q.data;

  if (q.isLoading) return <p role="status">{bankStatementsEn.loading}</p>;
  // ⛔ Not after "no longer waits" or "no such list": what was had is then wrong, not merely old. ⛔ Never while a write is in flight or held:
  // the step-up panel would go with the list, and the page would stay locked.
  const isGone = !write.busy && q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 409);
  const list = isGone ? undefined : (q.data ?? had.current ?? undefined);
  if (list === undefined) {
    return (
      <p role="alert" data-testid="check-error">
        {t.loadError}
      </p>
    );
  }
  const covers = { from: dayOnly(list.covers.from), to: dayOnly(list.covers.to) };
  const days = { from: dayOnly(list.days.from ?? list.covers.from), to: dayOnly(list.days.to ?? list.covers.to) };
  const waits = list.state === 'submitted';
  const ready = list.count === 'not_needed' || list.count === 'agrees';

  const decide = (v: { readonly accept: true; readonly counted: number | null } | { readonly accept: false; readonly reason: TranscriptionSendBackReason }): void => {
    write.setSending(true);
    act.mutate(
      { transcriptionId: list.transcription_id, ...v },
      {
        onSuccess: () => {
          write.setSending(false);
          onOutcome('done', v.accept ? t.accepted : t.sentBack);
        },
        onError: (err) => {
          write.setSending(false);
          if (needsStepUp(err)) {
            write.setPending({ owner: 'check', target: statementId, id: Date.now(), label: v.accept ? t.accept : t.sendBack, retry: () => decide(v) });
            return;
          }
          if (err instanceof ApiError && err.status === 401) void navigate({ to: '/login' });
          if (isAlreadyDone(err)) onOutcome('done', v.accept ? t.accepted : t.sentBack);
          else onOutcome('refused', checkOutcome(err).text);
        },
      },
    );
  };
  const count = (): void => {
    setPresses((p) => ({ ...p, count: p.count + 1 }));
    const isWhole = /^\d{1,6}$/.test(countText.trim());
    setCountPrompt(!isWhole);
    if (!isWhole) return;
    if (Number(countText.trim()) === counted && q.isError) void q.refetch();
    setCounted(Number(countText.trim()));
  };

  // Said only of the number that stands in the box, and only once it has been asked about: a new wrong count is read out again.
  // ⛔ Not after a request that failed: the answer then on the page is about another number.
  const differs = list.count === 'differs' && !q.isPlaceholderData && !q.isError && Number(countText.trim()) === counted;
  return (
    <section aria-labelledby="hand-check-heading" className="flex flex-col gap-2 rounded border p-3 text-sm" data-testid="hand-check">
      <h2 id="hand-check-heading" className="text-base font-semibold">
        {t.heading}
      </h2>
      {q.isError ? (
        <p role="alert" data-testid="check-error">
          {t.loadError}
        </p>
      ) : null}
      <p>{list.may_check && list.waits_for === 'always' ? t.allGood : bankStatementsEn.handReading.waits[list.waits_for]}</p>
      <p className={list.covers_entered ? 'font-medium' : ''} data-testid="check-covers">
        {fill(t.covers, covers)}
        {list.covers_entered ? ` ${t.coversEntered}` : ''}
      </p>
      {list.may_check && (list.count === 'needed' || list.count === 'differs') ? (
        <fieldset disabled={disabled || write.busy} className="flex flex-col gap-2">
          <p>{t.countFirst}</p>
          <label className="flex flex-col gap-1">
            {fill(t.countLabel, days)}
            <input
              className="w-32 rounded border p-1"
              inputMode="numeric"
              value={countText}
              onChange={(e) => setCountText(e.target.value)}
              {...(countPrompt || differs ? { 'aria-invalid': true as const, 'aria-describedby': 'check-count-prompt' } : {})}
              data-testid="check-count"
            />
          </label>
          {countPrompt || differs ? (
            <p key={presses.count} id="check-count-prompt" role="alert" className="font-medium" data-testid="check-count-prompt">
              {countPrompt ? t.countPrompt : t.countDiffers}
            </p>
          ) : null}
          <button type="button" className="w-fit rounded border px-3 py-1" onClick={count} data-testid="check-count-show">
            {t.countShow}
          </button>
        </fieldset>
      ) : null}
      <Shown list={list} />
      {waits && !list.may_check ? <p className="font-medium" data-testid="check-not-you">{t.notYou}</p> : null}
      {waits && list.may_check ? (
        <fieldset disabled={disabled || write.busy} aria-busy={write.sending || undefined} className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-3">
            {ready ? (
              <button
                ref={sendsBack ? undefined : write.submitRef}
                type="button"
                className="rounded bg-accent px-3 py-1 font-semibold text-white"
                onClick={() => decide({ accept: true, counted })}
                data-testid="check-accept"
              >
                {t.accept}
              </button>
            ) : null}
            {!sendsBack ? (
              <button ref={sendBackOpener} type="button" className="underline" onClick={() => setSendsBack(true)} data-testid="check-send-back-open">
                {t.sendBack}
              </button>
            ) : null}
          </div>
          {sendsBack ? (
            <>
              <fieldset className="flex flex-col gap-1" role="radiogroup" {...(prompted ? { 'aria-invalid': true, 'aria-describedby': 'send-back-prompt' } : {})}>
                <legend>{t.sendBackLegend}</legend>
                {TRANSCRIPTION_SEND_BACK_REASONS.map((code, i) => (
                  <label key={code} className="flex items-center gap-2">
                    <input
                      ref={i === 0 ? firstReason : undefined}
                      type="radio"
                      name="send-back-reason"
                      checked={reason === code}
                      onChange={() => {
                        setPrompted(false);
                        setReason(code);
                      }}
                      data-testid={`send-back-${code}`}
                    />
                    {t.reasons[code]}
                  </label>
                ))}
              </fieldset>
              {prompted ? (
                <p key={presses.sendBack} id="send-back-prompt" role="alert" data-testid="send-back-prompt">
                  {t.sendBackPrompt}
                </p>
              ) : null}
              <div className="flex gap-3">
                <button
                  ref={write.submitRef}
                  type="button"
                  className="w-fit rounded border px-3 py-1"
                  onClick={() => {
                    setPresses((p) => ({ ...p, sendBack: p.sendBack + 1 }));
                    if (reason === null) setPrompted(true);
                    else decide({ accept: false, reason });
                  }}
                  data-testid="check-send-back"
                >
                  {t.sendBack}
                </button>
                <button type="button" className="underline" onClick={() => setSendsBack(false)}>
                  {bankStatementsEn.close}
                </button>
              </div>
            </>
          ) : null}
        </fieldset>
      ) : null}
      <Held write={write} context="statement_hand_check" />
    </section>
  );
}
