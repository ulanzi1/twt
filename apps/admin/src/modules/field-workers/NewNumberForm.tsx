// Story 13.3e (AC10; the Panel's `2026-12-09-571` item 2, widened by `2026-12-09-573` Q3 B; `-572` QE7, QE8) — Find a worker's form that gives
// a worker whose appeal was allowed while their number belonged to a member a NEW mobile number, which brings them back on the same record.
//
// Built like the register page's mobile field: plain inputs (`inputMode="tel"`, no autofill), the server normalises and judges the number
// (422). The number is typed TWICE (QE8 — there is no correction route after a save; a wrong number would open the worker app for its
// holder); the client checks only "empty" and "the two match" (spaces ignored) and sends nothing otherwise. ONE Idempotency-Key per attempt
// (`attemptKey` — the same key while the body is unchanged), an in-flight ref, the client called DIRECTLY (⛔ `useMutation` — TR10: a
// mutation keeps its variables, which would hold the typed number). A refusal about a number the officer has since changed is dropped (the
// `mobileRef` guard, as the register page). A refusal that says the screen is out of date goes to the PANEL (`onStale`) — this form re-reads
// the appeals and the worker, which unmounts it. On success this form refreshes what changed (no hook does on this path) and hands the
// result to the panel, whose own status region says it (the refetch unmounts this form). English only (`-571` Q4 A).
// Review (13.3e code review, chunk c): BOTH inputs are `readOnly` while the save is in flight — there is no correction route after a save, so the number
// that was typed twice and sent is the number that is saved (an edit during the request used to be dropped silently, the sent number saved); the 200 is
// written into the identity cache as the sibling acts do (a slow refetch must not show `terminated` under the success line); an error line is a live
// region mounted EMPTY with a keyed line, so a repeated identical error is heard again, and focus goes to the field the error is about.
import type { FieldWorkerIdentityResponse, FieldWorkerLifecycleResult } from '@twt/contracts';
import { useQueryClient } from '@tanstack/react-query';
import type { FormEvent, ReactElement } from 'react';
import { useEffect, useId, useRef, useState } from 'react';

import * as api from '../../api/client.js';
import {
  attemptKey,
  fieldWorkerEndingAppealsRoot,
  fieldWorkerIdentityKey,
  fieldWorkerListsKey,
  fieldWorkerLogKey,
  type AttemptKey,
} from '../../api/hooks.js';
import { newNumberGuidance, type Guidance, type NewNumberField } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { useSignInRedirect } from './sign-in.js';

/** The number as compared by the "type it again" check: spaces ignored (the server normalises the rest). */
const squash = (s: string): string => s.replace(/\s+/g, '');

export function NewNumberForm({
  pariwarId,
  fieldWorkerId,
  endingVersion,
  name,
  onDone,
  onStale,
  onAttempt,
}: {
  pariwarId: string;
  fieldWorkerId: string;
  /** The worker's `state_event_version` as the panel shows it — the ending the appeal was allowed on. */
  endingVersion: number;
  name: string;
  onDone: (result: FieldWorkerLifecycleResult) => void;
  /** A refusal that says the screen is out of date: this form's refresh removes it, so the panel says it. */
  onStale: (line: string) => void;
  /** A new attempt began — the panel clears a line about the last one. */
  onAttempt?: () => void;
}): ReactElement {
  const qc = useQueryClient();
  const [mobile, setMobile] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<(Guidance & { readonly newNumberField?: NewNumberField }) | null>(null);
  /** Bumped on every line shown, so the keyed line is a NEW node each time (an identical repeat is announced again). */
  const [alertKey, setAlertKey] = useState(0);
  const mobileInput = useRef<HTMLInputElement>(null);
  const againInput = useRef<HTMLInputElement>(null);
  const attempt = useRef<AttemptKey | null>(null);
  const inFlight = useRef(false);
  const mobileRef = useRef('');
  const ids = useId();
  const mobileId = `${ids}-mobile`;
  const againId = `${ids}-again`;
  const errorId = `${ids}-error`;
  useSignInRedirect(problem?.signIn === true);

  const invalid = (f: NewNumberField): boolean => problem?.newNumberField === f;

  // Opening the form puts the cursor in its first field (the button that opened it is gone).
  useEffect(() => {
    mobileInput.current?.focus();
  }, []);

  /** Say a line, and move focus to the field it is about (a line about the screen as a whole moves nothing). */
  const show = (g: Guidance & { readonly newNumberField?: NewNumberField }): void => {
    setAlertKey((k) => k + 1);
    setProblem(g);
    if (g.newNumberField === 'mobile') mobileInput.current?.focus();
    else if (g.newNumberField === 'mobileAgain') againInput.current?.focus();
  };

  const refresh = (all: boolean): void => {
    void qc.invalidateQueries({ queryKey: fieldWorkerIdentityKey(pariwarId, fieldWorkerId) });
    void qc.invalidateQueries({ queryKey: fieldWorkerEndingAppealsRoot(pariwarId) });
    if (all) {
      void qc.invalidateQueries({ queryKey: fieldWorkerListsKey(pariwarId) });
      void qc.invalidateQueries({ queryKey: fieldWorkerLogKey(pariwarId, fieldWorkerId) });
    }
  };

  const submit = (e: FormEvent): void => {
    e.preventDefault();
    if (inFlight.current) return;
    if (mobile.trim() === '') return show({ text: t('fw.register.mobileRequired'), newNumberField: 'mobile' });
    if (squash(mobile) !== squash(again)) return show({ text: t('fw.newNumber.mismatch'), newNumberField: 'mobileAgain' });
    const body = { mobile, expected_ending_version: endingVersion };
    const key = attemptKey(attempt, { worker: fieldWorkerId, ...body });
    inFlight.current = true;
    setBusy(true);
    setProblem(null);
    onAttempt?.();
    api.giveFieldWorkerNewNumber(pariwarId, fieldWorkerId, body, key).then(
      (r) => {
        attempt.current = null;
        inFlight.current = false;
        setBusy(false);
        // The sibling acts' shape: the act's own result moves the identity (state, district, version) before the refetch lands.
        qc.setQueryData(fieldWorkerIdentityKey(pariwarId, fieldWorkerId), (old: FieldWorkerIdentityResponse | undefined) =>
          old === undefined ? old : { ...old, current_state: r.current_state, district: r.district, state_event_version: r.state_event_version },
        );
        refresh(true);
        onDone(r);
      },
      (err: unknown) => {
        inFlight.current = false;
        setBusy(false);
        const g = newNumberGuidance(err);
        if (g.retryable !== true) attempt.current = null;
        // A refusal ABOUT a number the officer has since changed is not shown on the field that now holds another (the register page's rule).
        if (g.newNumberField !== undefined && body.mobile !== mobileRef.current) return;
        if (g.stale === true) {
          refresh(false);
          onStale(g.text);
          return;
        }
        show(g);
      },
    );
  };

  return (
    <form aria-label={t('fw.newNumber.title')} className="flex flex-col gap-2 rounded border p-2" onSubmit={submit} noValidate data-testid="fw-new-number-form">
      <p data-testid="fw-new-number-intro">{t('fw.newNumber.intro', { name })}</p>
      <label htmlFor={mobileId} className="text-sm font-medium">
        {t('fw.newNumber.mobile')}
      </label>
      <input
        id={mobileId}
        ref={mobileInput}
        className="rounded border px-2 py-1"
        value={mobile}
        readOnly={busy}
        inputMode="tel"
        autoComplete="off"
        onChange={(e) => {
          // NOT held while it saves (the register page's posture): an answer about the number sent is dropped if the field now holds another.
          mobileRef.current = e.target.value;
          setMobile(e.target.value);
          setProblem((p) => (p?.newNumberField !== undefined ? null : p));
        }}
        aria-invalid={invalid('mobile') || undefined}
        aria-describedby={invalid('mobile') ? errorId : undefined}
        data-testid="fw-new-number-mobile"
      />
      <label htmlFor={againId} className="text-sm font-medium">
        {t('fw.newNumber.mobileAgain')}
      </label>
      <input
        id={againId}
        ref={againInput}
        className="rounded border px-2 py-1"
        value={again}
        readOnly={busy}
        inputMode="tel"
        autoComplete="off"
        onChange={(e) => {
          setAgain(e.target.value);
          setProblem((p) => (p?.newNumberField === 'mobileAgain' ? null : p));
        }}
        aria-invalid={invalid('mobileAgain') || undefined}
        aria-describedby={invalid('mobileAgain') ? errorId : undefined}
        data-testid="fw-new-number-mobile-again"
      />
      <div role="alert">
        {problem !== null && (
          <p key={alertKey} id={errorId} className="text-status-fail-fg" data-testid="fw-new-number-error">
            {problem.text}
          </p>
        )}
      </div>
      <button
        type="submit"
        className="self-start rounded bg-black px-3 py-1 text-white"
        aria-disabled={busy || undefined}
        data-testid="fw-new-number-save"
      >
        {busy ? t('fw.actions.saving') : t('fw.newNumber.save')}
      </button>
    </form>
  );
}
