// What the entry forms and the waiting change share on the amount page — Stories 11b.24, 7.20, 7.21.

import { type FocusEvent, type ReactElement, type RefObject, useEffect, useRef, useState } from 'react';

import { ApiError, isOutcomeUnknown } from '../../api/client.js';
import { FIXED_AMOUNT_VERSION_CONFLICT, fixedAmountStalePageCode, noteAttemptOutcome, useRequestStepUp, useVerifyStepUp, type AttemptKey } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';

const STEP_UP_PROMPT = 'This action requires step-up verification.';

/** The step-up action context of both emergency acts (must match the server's requireStepUp arg). */
const EMERGENCY_STEP_UP_CONTEXT = 'pool_fixed_amount_emergency';

export function errorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (error instanceof ApiError) return `${error.code}: ${error.message}`;
  return error instanceof Error ? error.message : 'Something went wrong.';
}

/** The words for a refusal, by its code (`2026-12-29-707` X9). */
const REFUSED: Readonly<Record<string, string>> = {
  [FIXED_AMOUNT_VERSION_CONFLICT]: 'fixedAmount.save.versionConflict',
  'pool.fixed_amount_idempotency_in_progress': 'fixedAmount.save.stillSaving',
  'pool.fixed_amount_not_trustee': 'fixedAmount.refused.notTrustee',
  // The person's role here no longer holds the key: the same thing, said by the route (see `FIXED_AMOUNT_STALE_PAGE_CODES`).
  'authz.forbidden': 'fixedAmount.refused.notTrustee',
  'pool.fixed_amount_same_person': 'fixedAmount.refused.samePerson',
  'pool.fixed_amount_proposal_expired': 'fixedAmount.refused.expired',
  'pool.fixed_amount_proposal_overtaken': 'fixedAmount.refused.overtaken',
  'pool.fixed_amount_proposal_settled': 'fixedAmount.refused.settled',
  'pool.fixed_amount_already_waiting': 'fixedAmount.refused.alreadyWaiting',
  'pool.fixed_amount_first_trustee_left': 'fixedAmount.refused.firstTrusteeLeft',
};

/**
 * A failed SAVE (Story 11b.24, S7). ⛔ Kept apart from `errorMessage`, which also serves the load: only a save can leave the person not
 * knowing whether it happened.
 */
export function saveErrorMessage(error: unknown): string | undefined {
  if (!error) return undefined;
  if (isOutcomeUnknown(error)) return t('fixedAmount.save.noConnection');
  const key = error instanceof ApiError ? REFUSED[error.code] : undefined;
  return key === undefined ? errorMessage(error) : t(key);
}

/** The answer said nothing about whether the act happened: lost, or "still being saved". */
export const isOutcomeOpen = (error: unknown): boolean =>
  isOutcomeUnknown(error) || (error instanceof ApiError && error.code === 'pool.fixed_amount_idempotency_in_progress');

/** A 403 that asks for a code is the signal to elevate, ⛔ not an error to show. */
export const isStepUpSignal = (error: unknown): boolean => error instanceof ApiError && error.code === 'auth.step_up_required';

/** {@link noteAttemptOutcome}: every refusal that means "the page is out of date" settles the attempt, as a version conflict does. */
export const noteOutcome = (ref: { current: AttemptKey | null }, error: unknown): void =>
  noteAttemptOutcome(ref, error, fixedAmountStalePageCode(error) ?? FIXED_AMOUNT_VERSION_CONFLICT);

/**
 * The version one form sends (Story 11b.24, S2): it follows `newest` while the form is not being edited, and stays where it was while
 * it is. So a change that arrives during an edit is refused by the server instead of being replaced by a decision made without it.
 * (State set during render, ⛔ not an effect: no render ever pairs an unedited form with an old version.)
 */
export function useSeenVersion(newest: number | null, editing: boolean): number | null {
  const [seen, setSeen] = useState(newest);
  if (!editing && seen !== newest) setSeen(newest);
  return editing ? seen : newest;
}

/** The higher of two versions; `null` only when there is neither. */
export function newer(a: number | null, b: number | null): number | null {
  if (a === null || b === null) return a ?? b;
  return Math.max(a, b);
}

/**
 * When a part of the page is taken away, or replaced (`shown` names it; `null` when it is not there), and the keyboard focus was in it, the
 * focus goes to `messages`, which is always on the page and says what happened. ⚠ Otherwise it falls to the page body, and somebody using a
 * screen reader is told nothing. A person who has moved on is left where they are.
 *
 * `controls` names what can be DONE in a part that stays: when that changes and the control with the focus is gone, the focus goes to `reason`,
 * the element in that part that says why, or to `messages` when nothing is said there (code review R2).
 */
export function useFocusWhenGone(
  shown: string | null,
  controls: string | null = null,
): {
  readonly messages: RefObject<HTMLDivElement | null>;
  readonly reason: RefObject<HTMLDivElement | null>;
  readonly track: { readonly tabIndex: -1; readonly onFocus: () => void; readonly onBlur: (e: FocusEvent<HTMLElement>) => void };
} {
  const messages = useRef<HTMLDivElement>(null);
  const reason = useRef<HTMLDivElement>(null);
  const hadFocus = useRef(false);
  const was = useRef({ shown, controls });
  useEffect(() => {
    const before = was.current;
    was.current = { shown, controls };
    const lost = document.activeElement === null || document.activeElement === document.body;
    if (before.shown === null || !hadFocus.current || !lost) return;
    if (before.shown !== shown) messages.current?.focus();
    else if (before.controls !== controls) (reason.current?.textContent ? reason : messages).current?.focus();
  }, [shown, controls]);
  return {
    messages,
    reason,
    track: {
      // ⚠ Safari does not give a clicked button the focus. With this it goes to the part around the button, ⛔ not to the page body, so the part
      // still counts as the place the person is (seen in the browser pass, WebKit).
      tabIndex: -1,
      onFocus: () => {
        hadFocus.current = true;
      },
      onBlur: (e) => {
        // The person has left it (another control, or a click on plain text). ⚠ Not a control that was just disabled for the save: they
        // have not moved.
        if (!(e.target as HTMLInputElement).disabled && !e.currentTarget.contains(e.relatedTarget as Node | null)) hadFocus.current = false;
      },
    },
  };
}

/**
 * The confirming code, for both emergency acts (`2026-12-29-707` DL4 A). `ask(id)` shows the prompt for ONE act; when the code is right,
 * `onVerified(id)` sends again the act that was refused. `prompt(id)` is that act's prompt, or `null`.
 */
export function useStepUpPrompt(onVerified: (id: string) => void): {
  readonly busy: boolean;
  readonly ask: (id: string) => void;
  readonly done: () => void;
  readonly prompt: (id: string, busy: boolean) => ReactElement | null;
} {
  const request = useRequestStepUp();
  const verify = useVerifyStepUp();
  // ⚠ A new object each time it is asked for, so that a second refusal of the same act brings the focus back.
  const [asked, setAsked] = useState<{ readonly id: string } | null>(null);
  const [otp, setOtp] = useState('');
  const box = useRef<HTMLDivElement>(null);
  // The act was refused for want of a code, and nothing else says so: the focus goes to the prompt (code review P4).
  // ⚠ A person who has moved to something else on the page is left there.
  useEffect(() => {
    if (asked === null) return;
    const now = document.activeElement;
    if (now === null || now === document.body || box.current?.parentElement?.contains(now)) box.current?.focus();
  }, [asked]);
  const done = (): void => {
    setAsked(null);
    setOtp('');
    request.reset();
    verify.reset();
  };
  const submit = (id: string): void => {
    const code = otp.trim();
    if (code === '') return;
    verify.mutate(code, {
      onSuccess: () => {
        // ⚠ The button with the focus goes with the prompt: the focus stays in the part that held it, ⛔ not the page body.
        const prompt = box.current;
        if (prompt && (prompt.contains(document.activeElement) || document.activeElement === document.body)) prompt.parentElement?.focus();
        done();
        onVerified(id);
      },
    });
  };
  return {
    busy: verify.isPending,
    ask: (id) => setAsked({ id }),
    done,
    prompt: (id, busy) =>
      asked?.id !== id ? null : (
        <div ref={box} tabIndex={-1} role="group" aria-label={STEP_UP_PROMPT} className="mt-3 flex flex-col gap-2 rounded border border-dashed p-3">
          <p className="text-sm">{STEP_UP_PROMPT}</p>
          <button
            type="button"
            className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50"
            disabled={request.isPending}
            onClick={() => request.mutate(EMERGENCY_STEP_UP_CONTEXT)}
          >
            Send verification code
          </button>
          {errorMessage(request.error) && (
            <p role="alert" className="text-xs text-status-fail-fg">
              {errorMessage(request.error)}
            </p>
          )}
          {request.isSuccess && (
            <div className="flex items-end gap-2">
              <label className="flex flex-col text-xs">
                <span className="opacity-70">Enter code</span>
                <input className="rounded border px-2 py-1 text-sm" value={otp} onChange={(e) => setOtp(e.target.value)} />
              </label>
              <button
                type="button"
                className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
                disabled={busy || verify.isPending || otp.trim() === ''}
                onClick={() => submit(id)}
              >
                {t('fixedAmount.stepUp.verify')}
              </button>
            </div>
          )}
          {errorMessage(verify.error) && (
            <p role="alert" className="text-xs text-status-fail-fg">
              {errorMessage(verify.error)}
            </p>
          )}
        </div>
      ),
  };
}
