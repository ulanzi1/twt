// Entering a change of the contribution amount — Story 7.21 (AC 1, 9, 10, 13, 17; `2026-12-29-707`). One component for the three kinds: a
// first amount, a normal change, an emergency change. ⛔ It sets nothing: another trustee approves it (`WaitingChange.tsx`).
//
// ⚠ This component stays on the page when its FORM goes: once a change waits, there is nothing to enter, and a message inside the form would
// go with it. What is said about the save is in the wrapper at the end, which is always there, and which takes the keyboard focus when the
// form is taken away from under it. What the person typed is kept, and is there again if the form comes back.

import { type ReactElement, useEffect, useRef, useState } from 'react';

import { POOL_FIXED_AMOUNT_REASON_MAX_CHARS, type PoolFixedAmountView, type PoolFixedAmountWaitingChange } from '@twt/contracts';

import { isOutcomeUnknown, type FixedAmountChangePayload, type FixedAmountKind } from '../../api/client.js';
import { attemptKey, fixedAmountStalePageCode, sameAttemptBody, useEnterFixedAmountChange, type AttemptKey } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';
import { localDatetimeInDays } from './local-datetime.js';
import { isOutcomeOpen, isStepUpSignal, noteOutcome, saveErrorMessage, useFocusWhenGone, useSeenVersion, useStepUpPrompt } from './shared.js';

/** The words that differ by kind. The English literals are Story 7.5's and stay as they were. */
const KIND: Readonly<Record<FixedAmountKind, { region: string; heading: string; amount: string; reason: string; date: string | null; box: string }>> = {
  first: {
    region: t('fixedAmount.first.heading'),
    heading: t('fixedAmount.first.heading'),
    amount: t('fixedAmount.first.field'),
    reason: t('fixedAmount.enter.reason'),
    date: null,
    box: 'mt-6 rounded border p-4',
  },
  standard: {
    region: 'Standard change',
    heading: 'Schedule a standard change (90-day notice)',
    amount: 'New amount (₹, whole rupees)',
    reason: t('fixedAmount.enter.reason'),
    date: t('fixedAmount.enter.standardDate'),
    box: 'mt-6 rounded border p-4',
  },
  emergency: {
    region: 'Emergency override',
    heading: 'Emergency adjustment override',
    amount: 'New amount (₹, whole rupees)',
    reason: 'Documented reason (policy/operational only — never member-specific)',
    date: t('fixedAmount.enter.emergencyDate'),
    box: 'mt-6 rounded border border-status-warn-fg p-4',
  },
};

/** The start of the change that waits fits the date that was sent: that date, or no date, or one too early, which the server moves. */
function sameStart(sent: FixedAmountChangePayload, waiting: PoolFixedAmountWaitingChange): boolean {
  const asked = 'requested_from' in sent ? sent.requested_from : null; // a first amount has no date
  if (waiting.start_rule === 'on_date') return asked !== null && Date.parse(asked) === Date.parse(waiting.starts_at);
  return asked === null || Date.parse(asked) <= Date.parse(waiting.starts_at);
}

export interface ChangeFormProps {
  readonly pariwarId: string;
  readonly kind: FixedAmountKind;
  /** Whether this kind can be entered now: the reader is a trustee, nothing waits, and an amount is in force (or, for a first one, is not). */
  readonly open: boolean;
  readonly canAct: boolean;
  readonly waiting: PoolFixedAmountWaitingChange | null;
  readonly schedule: PoolFixedAmountView['schedule'];
  /** Which read of the page this is (`dataUpdatedAt`). */
  readonly readAt: number;
  readonly newestVersion: number | null;
  /** The last thing this person did on the page was done HERE. What is said about an earlier act is old. */
  readonly latest: boolean;
  readonly onAct: () => void;
}

export function ChangeForm({ pariwarId, kind, open, canAct, waiting, schedule, readAt, newestVersion, latest, onAct }: ChangeFormProps): ReactElement {
  const words = KIND[kind];
  const enter = useEnterFixedAmountChange(pariwarId);
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  /** ⚠ Empty means "as soon as it is allowed" (`2026-12-29-707` DL1 A): there is no suggested date that could go stale. */
  const [date, setDate] = useState('');
  const editing = amount !== '' || reason !== '' || date !== '';
  const version = useSeenVersion(newestVersion, editing);
  // One `Idempotency-Key` per attempt: the same body keeps its key, an edited one gets a new key.
  const attempt = useRef<AttemptKey | null>(null);
  /** What was sent and got no answer: it may have been entered. */
  const [lost, setLost] = useState<FixedAmountChangePayload | null>(null);
  /** The change entered here. `sure`: the answer was to a FIRST send, so it says what is true now; an answer to a retry may be an old one. */
  const [sent, setSent] = useState<{ id: string; sure: boolean; readBefore: number } | null>(null);

  const amountField = useRef<HTMLInputElement>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const dateField = useRef<HTMLInputElement>(null);

  const stepUp = useStepUpPrompt(() => send());
  // ⚠ BUSY while the save OR the code's verification is in progress: the verification sends the save itself when it succeeds.
  const busy = enter.isPending || stepUp.busy;
  // The form stays until its save is answered, so the page changes over once.
  const show = open || enter.isPending;
  const { messages, track } = useFocusWhenGone(show ? kind : null);

  // After a save the WHOLE form starts again, date included: a date left behind would count as an edit and keep the old version.
  const clear = (): void => {
    attempt.current = null;
    setAmount('');
    setReason('');
    setDate('');
    setLost(null);
    stepUp.done();
  };

  // ⚠ A send that got no answer, and is there: the change that waits is this person's own and holds what they sent. The page shows it, so
  // "we do not know" would be untrue, and "not saved" more so.
  const landed =
    lost !== null &&
    waiting !== null &&
    waiting.approve_block === 'entered_by_you' &&
    waiting.kind === kind &&
    waiting.fixed_amount === lost.fixed_amount &&
    waiting.reason === lost.reason &&
    sameStart(lost, waiting);
  // ⚠ The next AMOUNT is the one they sent. ⛔ That does not say it was theirs: other trustees can decide the same number (code review R1). So
  // nothing is claimed, and what was typed stays with its attempt: pressed again, the server answers for that attempt.
  const mayHaveLanded = lost !== null && schedule.some((e) => e.version === (lost.expected_version ?? 0) + 1 && e.fixed_amount === lost.fixed_amount);
  // ⚠ What was sent is one thing; what is in the fields NOW may have been typed since, and then it is kept (code review P1).
  const asSent =
    lost !== null &&
    Number(amount) === lost.fixed_amount &&
    reason.trim() === lost.reason &&
    (!('requested_from' in lost) || lost.requested_from === (date === '' ? null : new Date(date).toISOString()));
  useEffect(() => {
    if (!landed || enter.isPending) return;
    if (asSent) clear();
    else {
      attempt.current = null; // that attempt is settled
      setLost(null);
      stepUp.done(); // and a code asked for it is not wanted
    }
    enter.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, when the page shows that it landed
  }, [landed, enter.isPending]);

  function send(): void {
    const n = Number(amount);
    if (!Number.isInteger(n) || n <= 0) return amountField.current?.focus();
    const why = reason.trim();
    if (why === '') return reasonField.current?.focus();
    // ⚠ A date typed only in part reads as an EMPTY one, which would mean "as soon as allowed": the browser says what is missing.
    if (dateField.current?.validity.badInput) return void dateField.current.reportValidity();
    const draft = { expected_version: version, fixed_amount: n, reason: why };
    // ⚠ After a save whose outcome is unknown, the same change entered again is the SAME attempt: it goes out with the version, and so the
    // key, it had (`sameAttemptBody`).
    const body = sameAttemptBody<FixedAmountChangePayload>(
      attempt,
      kind === 'first' ? draft : { ...draft, requested_from: date === '' ? null : new Date(date).toISOString() },
      'expected_version',
    );
    const idempotencyKey = attemptKey(attempt, body);
    const sure = attempt.current?.outcomeUnknown !== true;
    // ⚠ Something ELSE goes out now. Its answer is about this send, so the page's earlier change must not speak over it (code review P1).
    if (lost !== null && JSON.stringify(body) !== JSON.stringify(lost)) setLost(null);
    onAct();
    setSent(null);
    enter.mutate(
      { kind, body, idempotencyKey },
      {
        onSuccess: ({ proposal_id }) => {
          setSent({ id: proposal_id, sure, readBefore: readAt });
          clear();
        },
        onError: (err) => {
          if (isOutcomeUnknown(err)) setLost(body);
          noteOutcome(attempt, err);
          if (isStepUpSignal(err)) stepUp.ask(kind);
        },
      },
    );
  }

  // ONE message, the first that applies: a refusal; the form taken away during an edit; "changed while editing"; then the success.
  const error = latest && !enter.isPending && !isStepUpSignal(enter.error) ? enter.error : null;
  const refusal = show || fixedAmountStalePageCode(error) !== null ? saveErrorMessage(error) : undefined;
  // The form went while the person was typing. ⛔ Not when the change that waits is their own: they know.
  const takenAway =
    show || !editing || landed || waiting?.approve_block === 'entered_by_you' || (canAct && waiting === null && mayHaveLanded)
      ? undefined
      : t(!canAct ? 'fixedAmount.refused.notTrustee' : waiting ? 'fixedAmount.refused.alreadyWaiting' : 'fixedAmount.save.versionConflict');
  // A FIRST amount has no form once an amount is in force, so nothing can be sent again. "We do not know" must not go without a word, and
  // the number in force does not say it was this person's (code review D1; `2026-12-29-723`).
  const unsure = latest && kind === 'first' && !show && mayHaveLanded ? t('fixedAmount.first.unsure') : undefined;
  const alert = landed ? undefined : (refusal ?? takenAway ?? unsure);
  const changed = show && !alert && editing && !enter.isPending && !isOutcomeOpen(enter.error) && version !== newestVersion;
  // ⚠ A retry after a lost answer gets the FIRST answer back, though the change may since have been withdrawn or approved. So "Sent" is said
  // only while that change is the one waiting on this page, or before the page was read again.
  const said = latest && sent !== null && (waiting?.proposal_id === sent.id || (sent.sure && readAt === sent.readBefore));

  return (
    <>
      {show && (
        <section aria-label={words.region} className={words.box} {...track}>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide opacity-70">{words.heading}</h2>
          {kind === 'emergency' && (
            <p className="mb-2 text-xs text-status-warn-fg">
              The documented reason MUST be a policy/operational justification — reserve adequacy, inflation, regulatory change, actuarial
              review, or financial sustainability — and MUST NOT contain any member-specific information. This is a permanent, immutable
              attestation record.
            </p>
          )}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-end gap-3">
              <label className="flex flex-col text-xs">
                <span className="opacity-70">{words.amount}</span>
                <input
                  ref={amountField}
                  className="rounded border px-2 py-1 text-sm"
                  inputMode="numeric"
                  value={amount}
                  // ⚠ Closed while the save is in progress: the form is reset when the answer comes, and what was typed meanwhile
                  // would be wiped without a word (code review 2026-12-27). The same on every field.
                  disabled={busy}
                  aria-describedby={kind === 'first' ? `first-amount-hint-${pariwarId}` : undefined}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
              {words.date !== null && (
                <label className="flex flex-col text-xs">
                  <span className="opacity-70">{words.date}</span>
                  <input
                    ref={dateField}
                    type="datetime-local"
                    className="rounded border px-2 py-1 text-sm"
                    // Convenience only: a date that is too early by the time of the approval is moved by the server, ⛔ not refused.
                    min={kind === 'standard' ? localDatetimeInDays(90) : undefined}
                    value={date}
                    disabled={busy}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
              )}
            </div>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{words.reason}</span>
              <textarea
                ref={reasonField}
                className="rounded border px-2 py-1 text-sm"
                rows={2}
                maxLength={POOL_FIXED_AMOUNT_REASON_MAX_CHARS}
                value={reason}
                disabled={busy}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            {kind === 'first' && (
              <p id={`first-amount-hint-${pariwarId}`} className="text-xs opacity-70">
                {t('fixedAmount.first.hint')}
              </p>
            )}
            <button type="button" className="w-fit rounded bg-black px-4 py-2 text-sm text-white disabled:opacity-50" disabled={busy} onClick={send}>
              {t('fixedAmount.enter.button')}
            </button>
          </div>
          {stepUp.prompt(kind, busy)}
        </section>
      )}
      <div ref={messages} tabIndex={-1} data-testid={`amount-messages-${kind}`}>
        {alert && (
          <p role="alert" className="mt-2 text-sm text-status-fail-fg">
            {alert}
          </p>
        )}
        {/* ⚠ The `role="status"` element is ALWAYS on the page and only its text comes and goes: a status element added with its text already
            in it is not reliably spoken by a screen reader (checklist family 13 (d)). */}
        <div role="status">
          {said && <p className="mt-2 text-sm text-status-ok-fg">{t('fixedAmount.enter.sent')}</p>}
          {changed && <p className="mt-2 text-sm text-status-warn-fg">{t('fixedAmount.save.changedWhileEditing')}</p>}
        </div>
      </div>
    </>
  );
}
