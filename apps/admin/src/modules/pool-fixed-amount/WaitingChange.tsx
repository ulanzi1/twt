// The change of the contribution amount that waits for a second trustee — Story 7.21 (AC 2, 8, 10 to 13, 15 to 17; `2026-12-29-707`).
//
// Everybody who may see the page sees it; only a trustee of the Pariwar has buttons, and the one who entered it cannot approve it. ⛔ The page
// works out nothing: the server says when it would start, until when it waits, what it would cancel, and why this person cannot approve it.
//
// ⚠ Like `ChangeForm`, this stays on the page when the change goes: the messages at the end say what became of it.

import { type ReactElement, useEffect, useRef, useState } from 'react';

import type { PoolFixedAmountLastClosedChange, PoolFixedAmountScheduleEntry, PoolFixedAmountWaitingChange } from '@twt/contracts';

import { attemptKey, fixedAmountStalePageCode, useApproveFixedAmountChange, useWithdrawFixedAmountChange, type AttemptKey } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';
import { indiaDate, indiaDateTime } from './local-datetime.js';
import { isOutcomeOpen, isStepUpSignal, noteOutcome, saveErrorMessage, useFocusWhenGone, useStepUpPrompt } from './shared.js';

/** What this person last did to a change here, once it was answered. `sure`: an answer to a first send, ⛔ not to a retry (it may be old). */
export interface SettledHere {
  readonly proposalId: string;
  readonly amount: number;
  /** The amount an approval set; `null` for a withdrawal. */
  readonly entry: PoolFixedAmountScheduleEntry | null;
  /** It started at the approval, as far as the page could tell when it was pressed. */
  readonly atOnce: boolean;
  readonly sure: boolean;
  /** Which read of the page (`dataUpdatedAt`) was on screen when it was pressed. */
  readonly readBefore: number;
}

export interface WaitingChangeProps {
  readonly pariwarId: string;
  readonly waiting: PoolFixedAmountWaitingChange | null;
  readonly lastClosed: PoolFixedAmountLastClosedChange | null;
  /** The amount in force, or `null` when there is none. */
  readonly amountInForce: number | null;
  readonly versionInForce: number | null;
  /** The newest version on the page as it was last READ, ⛔ not counting this person's own answer. */
  readonly newestRead: number | null;
  readonly canAct: boolean;
  readonly readAt: number;
  readonly settled: SettledHere | null;
  readonly onSettled: (done: SettledHere) => void;
  /** See `ChangeForm`. */
  readonly latest: boolean;
  readonly onAct: () => void;
  /** Somebody else's act took away the change a question was open about, and nothing was done on the page since. */
  readonly takenAway: boolean;
  readonly onTakenAway: () => void;
  /** A new question: the words about the earlier one are old. */
  readonly onTakenAwaySeen: () => void;
}

export function WaitingChange(props: WaitingChangeProps): ReactElement {
  const { pariwarId, waiting, lastClosed, amountInForce, versionInForce, newestRead, canAct, readAt, settled, onSettled, latest, onAct } = props;
  const approve = useApproveFixedAmountChange(pariwarId);
  const withdraw = useWithdrawFixedAmountChange(pariwarId);
  const [act, setAct] = useState<'approve' | 'withdraw'>('approve');
  const approveAttempt = useRef<AttemptKey | null>(null);
  const withdrawAttempt = useRef<AttemptKey | null>(null);
  /** The change the second press is about. ⚠ Its ID: when another change takes its place, the question is gone. */
  const [askedFor, setAskedFor] = useState<string | null>(null);

  const id = waiting?.proposal_id ?? null;
  const onScreen = useRef(waiting);
  useEffect(() => {
    onScreen.current = waiting;
  });
  const question = useRef<HTMLDivElement>(null);
  const approveButton = useRef<HTMLButtonElement>(null);
  const canApprove = waiting !== null && canAct && waiting.approve_block === null;
  const asked = canApprove && askedFor === id;
  /** How many times somebody else's act has taken away the change a question (or the code for it) was about. */
  const [taken, setTaken] = useState(0);
  // ⚠ While their approval of it is on its way, nobody knows yet what took it: judged when the answer is here.
  const inFlight = approve.isPending && approve.variables?.proposalId === askedFor;
  // ⛔ A question that went away does not come back by itself (set during render: see `useSeenVersion`).
  if (askedFor !== null && !asked && !inFlight) {
    // ⚠ Their own approval also takes the change away: done, or refused with words of its own. ⚠ One that got no answer may be what took
    // it, when nothing waits now: then the page's own state speaks.
    const own =
      approve.variables?.proposalId === askedFor &&
      (approve.isSuccess || fixedAmountStalePageCode(approve.error) !== null || (waiting === null && isOutcomeOpen(approve.error)));
    if (askedFor !== id && !own) setTaken(taken + 1);
    setAskedFor(null);
  }
  /** This person had the buttons on this page. ⛔ Somebody who only looks is not told that they lost something. */
  const [couldAct, setCouldAct] = useState(canAct);
  if (canAct && !couldAct) setCouldAct(true);
  const { messages, reason, track } = useFocusWhenGone(id, canApprove ? 'approve' : canAct ? 'withdraw' : 'none');
  useEffect(() => {
    if (asked) question.current?.focus();
  }, [asked]);

  // ⚠ The code can take a minute: send the approval again only if the change it was asked for is still the one on screen.
  const stepUp = useStepUpPrompt((forId) => {
    if (onScreen.current?.proposal_id === forId) sendApproval(onScreen.current);
  });
  const busy = approve.isPending || withdraw.isPending || stepUp.busy;

  useEffect(() => {
    if (taken > 0) props.onTakenAway();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once for each time
  }, [taken]);

  // ⚠ Opening the question sends nothing, so it takes back nothing that was said.
  const firstPress = (w: PoolFixedAmountWaitingChange): void => {
    props.onTakenAwaySeen();
    stepUp.done();
    setAskedFor(w.proposal_id);
  };
  const goBack = (): void => {
    stepUp.done();
    setAskedFor(null);
    // The button is on the page again only after the next render.
    setTimeout(() => approveButton.current?.focus(), 0);
  };

  function sendApproval(w: PoolFixedAmountWaitingChange): void {
    const idempotencyKey = attemptKey(approveAttempt, { approve: w.proposal_id });
    const sure = approveAttempt.current?.outcomeUnknown !== true;
    onAct();
    setAct('approve');
    approve.mutate(
      { proposalId: w.proposal_id, emergency: w.kind === 'emergency', idempotencyKey },
      {
        onSuccess: ({ entry }) => {
          approveAttempt.current = null;
          setAskedFor(null);
          stepUp.done();
          onSettled({ proposalId: w.proposal_id, amount: entry.fixed_amount, entry, atOnce: w.start_rule === 'at_approval', sure, readBefore: readAt });
        },
        onError: (err) => {
          noteOutcome(approveAttempt, err);
          if (isStepUpSignal(err)) stepUp.ask(w.proposal_id);
        },
      },
    );
  }

  function sendWithdrawal(w: PoolFixedAmountWaitingChange): void {
    const idempotencyKey = attemptKey(withdrawAttempt, { withdraw: w.proposal_id });
    const sure = withdrawAttempt.current?.outcomeUnknown !== true;
    onAct();
    setAct('withdraw');
    setAskedFor(null);
    withdraw.mutate(
      { proposalId: w.proposal_id, idempotencyKey },
      {
        onSuccess: ({ fixed_amount }) => {
          withdrawAttempt.current = null;
          onSettled({ proposalId: w.proposal_id, amount: fixed_amount, entry: null, atOnce: false, sure, readBefore: readAt });
        },
        onError: (err) => noteOutcome(withdrawAttempt, err),
      },
    );
  }

  // ── What is said ──
  const last = act === 'approve' ? approve : withdraw;
  const error = latest && !busy && !isStepUpSignal(last.error) ? last.error : null;
  // ⚠ A refusal stays after the change has gone from the page. "We do not know" does not: the page then shows what became of it.
  const refusal = fixedAmountStalePageCode(error) !== null || last.variables?.proposalId === id ? saveErrorMessage(error) : undefined;
  const alert = refusal ?? (props.takenAway ? t('fixedAmount.refused.settled') : undefined);

  // Why this person cannot approve it, or can no longer do anything with it (then said once: a refusal has the same words).
  const blocked = !canAct
    ? couldAct && alert === undefined
      ? 'fixedAmount.refused.notTrustee'
      : null
    : waiting?.approve_block === 'entered_by_you'
      ? 'fixedAmount.waiting.enteredByYou'
      : // Said once: the refusal of a press has the same words.
        waiting?.approve_block === 'first_trustee_left' && alert !== t('fixedAmount.refused.firstTrusteeLeft')
        ? 'fixedAmount.refused.firstTrusteeLeft'
        : null;

  const unread = settled !== null && settled.sure && readAt === settled.readBefore;
  // ⚠ "Approved" is said only while that amount is the newest one: a retry can get an old answer back (Story 7.21, AC 13).
  const approved = latest && settled?.entry != null && (unread || newestRead === settled.entry.version) ? settled.entry : null;
  const inForceNow = approved !== null && (versionInForce === approved.version || (unread && settled?.atOnce === true));
  const withdrawn = latest && settled !== null && settled.entry === null && (unread || (lastClosed?.proposal_id === settled.proposalId && lastClosed.outcome === 'withdrawn'));
  // Said once: the person who has just withdrawn it is not told again by whom.
  const closed = withdrawn && lastClosed?.proposal_id === settled?.proposalId ? null : lastClosed;

  return (
    <>
      {waiting !== null && (
        <section aria-label={t('fixedAmount.waiting.heading')} className="mt-6 rounded border border-status-warn-fg p-4" {...track}>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">{t('fixedAmount.waiting.heading')}</h2>
          <div className="flex flex-col gap-1 text-sm">
            <p>{amountInForce === null ? t('fixedAmount.waiting.nowNone') : t('fixedAmount.waiting.now', { old: amountInForce })}</p>
            <p className="font-semibold">{t('fixedAmount.waiting.new', { new: waiting.fixed_amount })}</p>
            <p>{t(`fixedAmount.waiting.start.${waiting.start_rule}`, { date: indiaDate(waiting.starts_at) })}</p>
            {waiting.cancels.map((c) => (
              <p key={c.effective_from} className="text-status-warn-fg">
                {t('fixedAmount.waiting.cancels', { amount: c.fixed_amount, date: indiaDate(c.effective_from) })}
              </p>
            ))}
            <p className="whitespace-pre-wrap break-words">{t('fixedAmount.waiting.reason', { reason: waiting.reason })}</p>
            <p className="text-xs opacity-70">
              {t('fixedAmount.waiting.entered', { name: waiting.entered_by_display, date: indiaDate(waiting.entered_at), until: indiaDateTime(waiting.expires_at) })}
            </p>
          </div>
          {/* ⚠ Always in the box, and only its text comes and goes, so that a change of it is spoken (see `ChangeForm`). */}
          <div ref={reason} tabIndex={-1} role="status">
            {blocked !== null && <p className="mt-3 text-sm">{t(blocked)}</p>}
          </div>
          {canAct && (
            <div className="mt-3 flex flex-col gap-3">
              {asked && (
                <div
                  ref={question}
                  tabIndex={-1}
                  role="group"
                  aria-label={t('fixedAmount.approve.confirm', { new: waiting.fixed_amount })}
                  className="rounded border border-status-warn-fg p-3"
                >
                  <p className="text-sm">{t('fixedAmount.approve.confirm', { new: waiting.fixed_amount })}</p>
                  <div className="mt-2 flex gap-3">
                    <button type="button" className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50" disabled={busy} onClick={() => sendApproval(waiting)}>
                      {t('fixedAmount.approve.yes', { new: waiting.fixed_amount })}
                    </button>
                    <button type="button" className="rounded border px-4 py-2 text-sm disabled:opacity-50" disabled={busy} onClick={goBack}>
                      {t('fixedAmount.approve.back')}
                    </button>
                  </div>
                  {stepUp.prompt(waiting.proposal_id, busy)}
                </div>
              )}
              <div className="flex flex-wrap gap-3">
                {canApprove && !asked && (
                  <button
                    ref={approveButton}
                    type="button"
                    className="rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50"
                    disabled={busy}
                    onClick={() => firstPress(waiting)}
                  >
                    {t('fixedAmount.approve.button', { new: waiting.fixed_amount })}
                  </button>
                )}
                <button type="button" className="rounded border px-4 py-2 text-sm disabled:opacity-50" disabled={busy} onClick={() => sendWithdrawal(waiting)}>
                  {t('fixedAmount.withdraw.button')}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
      <div ref={messages} tabIndex={-1} data-testid="amount-messages-waiting">
        {alert && (
          <p role="alert" className="mt-2 text-sm text-status-fail-fg">
            {alert}
          </p>
        )}
        <div role="status">
          {approved !== null && (
            <p className="mt-2 text-sm text-status-ok-fg">
              {inForceNow
                ? t('fixedAmount.approve.atOnce', { new: approved.fixed_amount })
                : t('fixedAmount.approve.starts', { new: approved.fixed_amount, date: indiaDate(approved.effective_from) })}
            </p>
          )}
          {withdrawn && settled !== null && <p className="mt-2 text-sm text-status-ok-fg">{t('fixedAmount.withdraw.done', { new: settled.amount })}</p>}
          {waiting === null && closed !== null && (
            <p className="mt-2 text-sm opacity-70">
              {t(`fixedAmount.closed.${closed.outcome}`, { new: closed.fixed_amount, name: closed.entered_by_display, by: closed.withdrawn_by_display ?? '' })}
            </p>
          )}
        </div>
      </div>
    </>
  );
}
