// Record what an officer found about a pattern — Story 13.6 (Task 5.1; AC3; QE13 A; I3, I6).
//
// THREE choices, ⛔ one pre-selected (I3 — the form never leans): "There is a reason", "Partly explained", "The concern is confirmed"; a
// reason (optional, one value) only with "There is a reason"; a REQUIRED note, 1–500 characters counted as code points (the server's
// rule — it answers 422 past it, so the form says so first). The note is sent once and never kept: TanStack's MutationCache would keep it,
// so the form calls the API ITSELF (the register page's R5 rule). ONE Idempotency-Key per attempt (`attemptKey` — an unchanged body keeps
// its key, an edit mints a new one — so after a RETRYABLE failure the fields are FIXED until the officer cancels: an edited note would mint
// a new key, and a replay of the first, already-committed save would answer a false "Another officer…" 409). After a save the form is gone and the officer's existing acts on the worker (Suspend, End) are
// UNCHANGED — ⛔ a pre-selected reason, ⛔ a prompt (AC3): recording a finding does nothing to the worker (I1).

import { FIELD_WORKER_SIGNAL_CONTEXTS, FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS, FIELD_WORKER_SIGNAL_OUTCOMES, hasVisibleCharacter, type FieldWorkerSignalContext, type FieldWorkerSignalOutcome } from '@twt/contracts';
import type { FormEvent, ReactElement } from 'react';
import { useEffect, useId, useRef, useState } from 'react';

import * as api from '../../api/client.js';
import { attemptKey, type AttemptKey } from '../../api/hooks.js';
import { fieldWorkerGuidance, type Guidance } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { useSignInRedirect } from './sign-in.js';

export interface SignalReviewFormProps {
  pariwarId: string;
  fieldWorkerId: string;
  signalId: string;
  /**
   * Saved: the outcome's label, for the caller's status line (the form itself unmounts with the refresh). Called ALSO when the form has
   * unmounted mid-save (a district or filter change, the worker's page closed): the review is recorded, so the list must be asked again and
   * the line said — `formOpen` is false then, and the caller must not move focus.
   */
  onSaved: (outcomeLabel: string, formOpen: boolean) => void;
  /** A STALE refusal (another officer recorded first; the pattern is gone): the caller refreshes and says the line where it outlives this form. */
  onStale: (line: string, formOpen: boolean) => void;
  /**
   * A NON-stale failure (5xx, 429, 403, network, a content refusal) that arrived AFTER the form unmounted — the form cannot show it, and the
   * first attempt may have been recorded: the caller says the line, goes to sign-in when `guidance.signIn`, and asks the list again.
   */
  onFailed: (guidance: Guidance) => void;
  /**
   * Cancel. `mayHaveCommitted` is true when the officer cancels while the answer is held after a RETRYABLE failure (a timeout, a 5xx): the
   * first attempt may have been recorded, so the caller asks the list again before the form can be opened afresh (a fresh key would meet a
   * 409 the officer cannot explain).
   */
  onCancel: (mayHaveCommitted: boolean) => void;
}

/** The keys that open a `<select>`'s picker or move its value — ignored while the form is held. */
const HELD_SELECT_KEYS: ReadonlySet<string> = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Enter', 'Home', 'End', 'PageUp', 'PageDown']);

export function SignalReviewForm({ pariwarId, fieldWorkerId, signalId, onSaved, onStale, onFailed, onCancel }: SignalReviewFormProps): ReactElement {
  const [outcome, setOutcome] = useState<FieldWorkerSignalOutcome | null>(null);
  const [context, setContext] = useState<FieldWorkerSignalContext | null>(null);
  const [note, setNote] = useState('');
  const [problem, setProblem] = useState<Guidance | null>(null);
  const [saving, setSaving] = useState(false);
  const keyRef = useRef<AttemptKey | null>(null);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const groupName = useId();
  const noteId = useId();
  const hintId = useId();
  const errorId = useId();
  /**
   * Saving, or a retryable failure awaits its retry: the body stays EXACTLY what was sent, so the retry reuses the key. The controls are
   * held with `readOnly` / `aria-disabled` and a change is IGNORED — ⛔ `disabled`: a browser blurs a focused control that turns disabled
   * (Enter on a radio submits the form, and focus would fall to the body).
   */
  const locked = saving || problem?.retryable === true;
  useSignInRedirect(problem?.signIn === true);
  useEffect(() => {
    mounted.current = true;
    titleRef.current?.focus();
    return () => {
      mounted.current = false;
    };
  }, []);

  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (inFlight.current) return;
    if (outcome === null) return setProblem({ text: t('fw.signals.review.chooseOutcome') });
    const trimmed = note.trim();
    // No visible character is a blank note — the server's rule (ONE function, `@twt/contracts`), said first.
    if (!hasVisibleCharacter(trimmed)) return setProblem({ text: t('fw.signals.review.noteRequired') });
    if ([...trimmed].length > FIELD_WORKER_SIGNAL_NOTE_MAX_CODE_POINTS) return setProblem({ text: t('fw.signals.review.noteTooLong') });
    const body = { outcome, ...(outcome === 'has_reason' && context !== null ? { context } : {}), note: trimmed };
    const key = attemptKey(keyRef, body);
    inFlight.current = true;
    setSaving(true);
    setProblem(null);
    api.reviewFieldWorkerSignal(pariwarId, fieldWorkerId, signalId, body, key).then(
      () => {
        keyRef.current = null;
        inFlight.current = false;
        if (mounted.current) setSaving(false);
        onSaved(t(`fw.signals.outcome.${outcome}`), mounted.current);
      },
      (err: unknown) => {
        inFlight.current = false;
        const g = fieldWorkerGuidance(err, 'signalReview');
        if (!g.retryable) keyRef.current = null;
        if (mounted.current) setSaving(false);
        if (g.stale === true) return onStale(g.text, mounted.current);
        if (mounted.current) setProblem(g);
        else onFailed(g);
      },
    );
  };

  return (
    <form className="flex flex-col gap-2 rounded border p-2" onSubmit={submit} noValidate data-testid="fw-signal-review-form">
      <h3 ref={titleRef} tabIndex={-1} className="font-medium outline-none">
        {t('fw.signals.review.title')}
      </h3>
      <fieldset className="flex flex-col gap-1" aria-describedby={problem !== null ? errorId : undefined}>
        <legend className="sr-only">{t('fw.signals.review.title')}</legend>
        {FIELD_WORKER_SIGNAL_OUTCOMES.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={groupName}
              value={o}
              checked={outcome === o}
              aria-disabled={locked ? true : undefined}
              onKeyDown={(e) => {
                // A locked group must not walk focus to a sibling with the arrow keys (the checked one would snap back, the focus would not).
                if (locked && e.key.startsWith('Arrow')) e.preventDefault();
              }}
              onChange={() => {
                if (locked) return;
                setOutcome(o);
                if (o !== 'has_reason') setContext(null);
              }}
              data-testid={`fw-signal-outcome-${o}`}
            />
            {t(`fw.signals.outcome.${o}`)}
          </label>
        ))}
      </fieldset>
      {outcome === 'has_reason' && (
        <label className="flex flex-col gap-1 text-sm">
          {t('fw.signals.review.contextLabel')}
          <select
            value={context ?? ''}
            aria-disabled={locked ? true : undefined}
            onKeyDown={(e) => {
              // A held select must neither open its picker nor change with the keyboard (`aria-disabled` does neither); focus stays on it.
              if (locked && HELD_SELECT_KEYS.has(e.key)) e.preventDefault();
            }}
            onChange={(e) => {
              if (!locked) setContext(e.target.value === '' ? null : (e.target.value as FieldWorkerSignalContext));
            }}
            data-testid="fw-signal-context"
          >
            <option value="">{t('fw.signals.review.contextNone')}</option>
            {FIELD_WORKER_SIGNAL_CONTEXTS.map((c) => (
              <option key={c} value={c}>
                {t(`fw.signals.context.${c}`)}
              </option>
            ))}
          </select>
        </label>
      )}
      <label htmlFor={noteId} className="text-sm font-medium">
        {t('fw.signals.review.note')}
      </label>
      <textarea
        id={noteId}
        value={note}
        readOnly={locked}
        onChange={(e) => {
          if (!locked) setNote(e.target.value);
        }}
        rows={3}
        aria-describedby={hintId}
        className="rounded border p-1 text-sm"
        data-testid="fw-signal-note"
      />
      <p id={hintId} className="text-xs">
        {t('fw.signals.review.noteHint')}
      </p>
      <div role="alert">
        {problem !== null && (
          <p id={errorId} className="text-sm text-status-fail-fg" data-testid="fw-signal-review-error">
            {problem.text}
          </p>
        )}
        {problem?.retryable === true && (
          <p className="text-sm" data-testid="fw-signal-review-locked">
            {t('fw.signals.review.locked')}
          </p>
        )}
      </div>
      <div className="flex gap-2">
        <button type="submit" aria-disabled={saving} className="rounded border px-2 py-1 text-sm" data-testid="fw-signal-review-save">
          {saving ? t('fw.signals.review.saving') : t('fw.signals.review.save')}
        </button>
        <button
          type="button"
          className="text-sm underline"
          aria-disabled={saving}
          onClick={() => {
            if (saving) return;
            onCancel(problem?.retryable === true);
          }}
          data-testid="fw-signal-review-cancel"
        >
          {t('fw.signals.review.cancel')}
        </button>
      </div>
    </form>
  );
}
