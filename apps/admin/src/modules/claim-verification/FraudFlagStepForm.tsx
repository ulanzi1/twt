// Story 6.22f — the two acts that are ⛔ a finding, in ONE form shape: the CLOSE ("the death is real", DL3) and the one-time
// RE-OPEN (DL12). A required note and a step-up of the act's OWN context; the step id is minted on the first send and kept, so a
// retry replays. The form is OFFERED on the server's word (`viewer.can_close_flag` / `can_reopen`); this component stays mounted
// when it is not, because a lost response must keep its "check" action after the refresh took the form away (6.22's R2-3).

import {
  FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT,
  FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT,
  type FraudFlagCloseResponse,
  type FraudFlagReopenResponse,
} from '@twt/contracts';
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useCloseFraudFlag, useReopenFraudFlag } from '../../api/hooks.js';
import { newUuid } from '../../api/new-uuid.js';
import { holdOnce, needsStepUp, StepUpPanel, type PendingWrite } from '../workplaces/StepUpPanel.js';
import { fraudInvestigationEn as t } from './i18n-en.js';

export type FraudFlagAct = 'close' | 'reopen';

const CONTEXT = { close: FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT, reopen: FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT } as const;

/**
 * A refusal in words — ⛔ never a raw code; `null` ⇔ the failure does ⛔ not say whether the step was written. `maybeWritten`: an
 * EARLIER send of this same step ended with its outcome unknown — then a later 4xx says only that THIS request was not written.
 */
function refusalWords(act: FraudFlagAct, err: unknown, maybeWritten: boolean): string | null {
  if (!(err instanceof ApiError)) return null;
  const own = t[act].refusal;
  if (Object.prototype.hasOwnProperty.call(own, err.code)) return own[err.code]!;
  if (Object.prototype.hasOwnProperty.call(t.stepRefusal, err.code)) return t.stepRefusal[err.code]!;
  if (err.status === 403) return t.refusalForbidden;
  // Any other 4xx was answered BEFORE a write (a body the server would not take, a session that ended, a rate limit): it is ⛔ a
  // lost response, so ⛔ "check" and ⛔ lock — the form stays as typed (review round 2, CR2-P7). A 408 says nothing either way.
  // ⛔ After a lost response (review round 3, CR3-P1): the "check" that re-sends the step may itself be answered 429 or 401, and the
  // FIRST send may have been written — the check must stay, or the viewer can never learn which.
  if (!maybeWritten && err.status >= 400 && err.status < 500 && err.status !== 408) return t.stepGeneric;
  return null;
}

export function FraudFlagStepForm({
  act,
  pariwarId,
  claimCaseId,
  offered,
  recorded,
  intro,
  doneWordsFor,
  blockedReason,
  locked,
  onBusy,
  onDone,
}: {
  readonly act: FraudFlagAct;
  readonly pariwarId: string;
  readonly claimCaseId: string;
  readonly offered: boolean;
  /** The steps on screen already show this act (someone's write of it, this one's included). */
  readonly recorded: boolean;
  readonly intro: string;
  /**
   * What is said once it is recorded, by the claim state the WRITE answered with (⛔ the state the page read earlier — it may have
   * changed since; review round 3, CR3-P2). The act's own `done` when the caller gives none.
   */
  readonly doneWordsFor?: (claimState: string) => string;
  /** The act is this viewer's, but something is missing: the button is disabled and this says what. */
  readonly blockedReason: string | null;
  /** Another act on this claim is in flight or held for a step-up. */
  readonly locked: boolean;
  readonly onBusy: (busy: boolean) => void;
  readonly onDone: (words: string) => void;
}): ReactElement | null {
  const words = t[act];
  const close = useCloseFraudFlag(pariwarId, claimCaseId);
  const reopen = useReopenFraudFlag(pariwarId, claimCaseId);
  const write = act === 'close' ? close : reopen;
  const [note, setNote] = useState('');
  const [incomplete, setIncomplete] = useState(false);
  const [pending, setPending] = useState<PendingWrite>(null);
  const sent = useRef<{ step_id: string; note: string } | null>(null);
  // A send of the step in `sent` ended with its outcome unknown. Stays set until that step is known to be recorded.
  const maybeWritten = useRef(false);
  const id = useId();

  const failed = write.isError && !needsStepUp(write.error);
  const typed = failed ? refusalWords(act, write.error, maybeWritten.current) : null;
  if (failed && typed === null) maybeWritten.current = true;
  const canCheck = failed && typed === null && sent.current !== null;
  const busy = write.isPending || pending !== null || canCheck;
  useEffect(() => {
    onBusy(busy);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tells the parent when it CHANGES; the callback's identity does not matter
  }, [busy]);
  // A form that goes away takes its "busy" with it: the parent must ⛔ stay locked on a form that is no longer there (CR2-P6).
  useEffect(
    () => () => onBusy(false),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on unmount only
    [],
  );

  const send = (body: { step_id: string; note: string }) => {
    sent.current = body;
    write.mutate(body, {
      onSuccess: (r: FraudFlagCloseResponse | FraudFlagReopenResponse) => {
        sent.current = null; // the note is ⛔ kept once it is written, and a later act on this claim is a NEW step
        maybeWritten.current = false;
        setNote('');
        const done = doneWordsFor?.(r.claim_state) ?? words.done;
        onDone(r.replayed ? `${done} ${t.stepReplayed}` : done);
      },
      onError: (err: unknown) => {
        if (needsStepUp(err)) setPending(holdOnce<string>({ owner: act, id: Date.now(), label: words.submit, retry: () => send(body) }));
      },
    });
  };
  const submit = () => {
    if (note.trim() === '') {
      setIncomplete(true);
      return;
    }
    setIncomplete(false);
    send({ step_id: sent.current?.step_id ?? newUuid(), note });
  };

  if (!offered && !busy && !failed) return null;
  const testId = `fraud-flag-${act}`;
  return (
    <div className="flex flex-col gap-2" data-testid={testId}>
      {offered ? (
        <fieldset className="flex flex-col gap-2 rounded border p-3" disabled={locked || busy} data-testid={`${testId}-form`}>
          <legend className="font-semibold">{words.legend}</legend>
          <p className="text-xs">{intro}</p>
          <label htmlFor={`${id}-note`} className="font-medium">
            {words.noteLabel}
          </label>
          <textarea
            id={`${id}-note`}
            className="rounded border p-2"
            rows={3}
            maxLength={2000}
            value={note}
            aria-invalid={incomplete && note.trim() === ''}
            aria-describedby={incomplete ? `${id}-incomplete` : undefined}
            onChange={(e) => setNote(e.target.value)}
            data-testid={`${testId}-note`}
          />
          {incomplete ? (
            <p role="alert" id={`${id}-incomplete`} className="text-red-700" data-testid={`${testId}-incomplete`}>
              {words.incomplete}
            </p>
          ) : null}
          {blockedReason !== null ? (
            <p id={`${id}-blocked`} className="text-xs font-medium" data-testid={`${testId}-blocked`}>
              {blockedReason}
            </p>
          ) : null}
          <button
            type="button"
            className="self-start rounded border px-3 py-1 disabled:opacity-50"
            disabled={blockedReason !== null}
            aria-describedby={blockedReason !== null ? `${id}-blocked` : undefined}
            onClick={submit}
            data-testid={`${testId}-submit`}
          >
            {write.isPending ? t.stepSubmitting : words.submit}
          </button>
        </fieldset>
      ) : null}
      {pending !== null ? (
        <StepUpPanel context={CONTEXT[act]} pending={pending} onDone={() => setPending(null)} onCancel={() => setPending(null)} testId={`${testId}-step-up`} />
      ) : null}
      {/* ⛔ "could not be recorded" beside a history that shows the step (6.22 R2-3's rule): the check below still says which write it was. */}
      {failed && (typed !== null || !recorded) ? (
        <p role="alert" className="text-red-700" data-testid={`${testId}-refused`}>
          {typed ?? t.stepGeneric}
        </p>
      ) : null}
      {canCheck ? (
        <div className="flex flex-col gap-1" data-testid={`${testId}-check`}>
          {/* Family 13 (d), CR2-P10: when the refresh shows the step recorded, the "could not be recorded" alert above goes — and a
              screen reader must HEAR something else last. The region is mounted (empty) with the check, so the change is announced. */}
          {recorded ? null : <p className="text-xs">{t.stepCheckHelp}</p>}
          <p role="status" className="text-xs" data-testid={`${testId}-check-said`}>
            {recorded ? t.stepCheckHelp : ''}
          </p>
          <button
            type="button"
            className="self-start rounded border px-3 py-1"
            disabled={write.isPending || pending !== null}
            onClick={() => sent.current !== null && send(sent.current)}
            data-testid={`${testId}-check-button`}
          >
            {t.lostResponse.check}
          </button>
        </div>
      ) : null}
    </div>
  );
}
