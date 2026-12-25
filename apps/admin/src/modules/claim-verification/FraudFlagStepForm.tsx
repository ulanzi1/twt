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

/** A refusal in words — ⛔ never a raw code; `null` ⇔ the failure does ⛔ not say whether the step was written. */
function refusalWords(act: FraudFlagAct, err: unknown): string | null {
  if (!(err instanceof ApiError)) return null;
  const own = t[act].refusal;
  if (Object.prototype.hasOwnProperty.call(own, err.code)) return own[err.code]!;
  if (Object.prototype.hasOwnProperty.call(t.stepRefusal, err.code)) return t.stepRefusal[err.code]!;
  if (err.status === 403) return t.refusalForbidden;
  return null;
}

export function FraudFlagStepForm({
  act,
  pariwarId,
  claimCaseId,
  offered,
  recorded,
  intro,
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
  const id = useId();

  const failed = write.isError && !needsStepUp(write.error);
  const typed = failed ? refusalWords(act, write.error) : null;
  const canCheck = failed && typed === null && sent.current !== null;
  const busy = write.isPending || pending !== null || canCheck;
  useEffect(() => {
    onBusy(busy);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tells the parent when it CHANGES; the callback's identity does not matter
  }, [busy]);

  const send = (body: { step_id: string; note: string }) => {
    sent.current = body;
    write.mutate(body, {
      onSuccess: (r: FraudFlagCloseResponse | FraudFlagReopenResponse) => {
        sent.current = null; // the note is ⛔ kept once it is written, and a later act on this claim is a NEW step
        setNote('');
        onDone(r.replayed ? `${words.done} ${t.stepReplayed}` : words.done);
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
          <p className="text-xs">{t.stepCheckHelp}</p>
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
