// One person a field worker says they cannot reach — Story 13.6a (Tasks 5, 6; AC6, AC8, AC11; I1; `2026-12-29-722` Q2 A).
//
// Who, since when, and which worker asked. While the question is open:
//   · "Show mobile number" — ONE button that shows and hides (`RegistrationNotice`'s): each press is an audited showing. The number lives in this
//     component's state only, and goes on Hide, when the tab is hidden, or when the line leaves the screen; an answer that arrives after that is dropped.
//     ⛔ A query: no cache ever holds it.
//   · "Record what happened" — one of THREE closed answers, ⛔ one pre-selected, ⛔ anything typed. Once only. ONE Idempotency-Key per attempt: after a
//     retryable failure the choice is held as it was sent (`aria-disabled`, ⛔ `disabled`: a browser blurs a control that turns disabled).
// Once answered: the answer, who and when. ⛔ Any act on the person or the worker. A line this officer has just saved offers nothing more, even before (or without)
// the list's refresh — a second save would only be told "already answered".

import { FIELD_WORKER_REACH_CHECK_OUTCOMES, type FieldWorkerReachCheck, type FieldWorkerReachCheckOutcome } from '@twt/contracts';
import type { FormEvent, ReactElement } from 'react';
import { useEffect, useId, useRef, useState } from 'react';

import { closeFieldWorkerReachCheck, showReachCheckMobile } from '../../api/client.js';
import { attemptKey, type AttemptKey } from '../../api/hooks.js';
import { formatDay } from './brought-in-derive.js';
import { fieldWorkerGuidance, formatIstDate, stateLabel, type Guidance } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { useSignInRedirect } from './sign-in.js';

const BUTTON = 'rounded border px-2 py-0.5 text-xs';

/** What an answer came to. `formOpen` false ⇒ the form went away mid-save (a district or view change): say it, but ⛔ move focus. */
export type ReachAnswered =
  | { readonly kind: 'saved'; readonly line: string }
  | { readonly kind: 'stale' | 'failed'; readonly guidance: Guidance };

export interface ReachCheckItemProps {
  readonly pariwarId: string;
  readonly check: FieldWorkerReachCheck;
  readonly onAnswered: (outcome: ReachAnswered, formOpen: boolean) => void;
  /** The number was refused because this list is out of date (answered, taken back, moved, no longer listed): say it and ask the list again. */
  readonly onStale: (line: string) => void;
  /** Cancel after a failure that may have been saved: the list is asked again. */
  readonly onMayHaveSaved: () => void;
}

function Mobile({ pariwarId, check: c, person, onStale }: Pick<ReachCheckItemProps, 'pariwarId' | 'check' | 'onStale'> & { person: string }): ReactElement {
  const [shown, setShown] = useState<{ kind: 'idle' | 'loading' } | { kind: 'answer'; mobile: string } | { kind: 'refused'; guidance: Guidance }>({ kind: 'idle' });
  /** Bumped by every press, Hide and hidden tab: only the current one's answer is taken. */
  const press = useRef(0);
  useSignInRedirect(shown.kind === 'refused' && shown.guidance.signIn === true);
  const hide = (): void => {
    press.current += 1;
    setShown({ kind: 'idle' });
  };
  useEffect(() => {
    const onVisibility = (): void => {
      if (document.visibilityState === 'hidden') hide();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      press.current += 1;
    };
  }, []);
  const show = (): void => {
    const mine = ++press.current;
    setShown({ kind: 'loading' });
    showReachCheckMobile(pariwarId, c.field_worker_id, c.check_id).then(
      ({ mobile }) => {
        if (press.current === mine) setShown({ kind: 'answer', mobile });
      },
      (error: unknown) => {
        if (press.current !== mine) return;
        const guidance = fieldWorkerGuidance(error, 'reachCheck');
        setShown({ kind: 'refused', guidance });
        if (guidance.stale === true) onStale(guidance.text);
      },
    );
  };
  const id = `fw-reach-mobile-${c.check_id}`;
  const open = shown.kind === 'answer';
  const loading = shown.kind === 'loading';
  return (
    <div className="flex flex-col gap-1">
      <button type="button" className={`${BUTTON} self-start`} aria-expanded={open} aria-controls={id} aria-disabled={loading} onClick={loading ? undefined : open ? hide : show} data-testid="fw-reach-mobile">
        {t(loading ? 'fw.reach.mobile.loading' : open ? 'fw.reach.mobile.hide' : 'fw.reach.mobile.show')}
        <span className="sr-only"> {t('fw.reach.for', { name: person })}</span>
      </button>
      {/* Mounted empty, so the number is announced when it comes. */}
      <div id={id} role="status" data-testid="fw-reach-mobile-answer">
        {open && <p>{t('fw.reach.mobile.number', { mobile: shown.mobile })}</p>}
        {shown.kind === 'refused' && shown.guidance.stale !== true && <p className="text-status-fail-fg">{shown.guidance.text}</p>}
      </div>
    </div>
  );
}

function AnswerForm({ pariwarId, check: c, onAnswered, onCancel }: Pick<ReachCheckItemProps, 'pariwarId' | 'check' | 'onAnswered'> & { onCancel: (mayHaveSaved: boolean) => void }): ReactElement {
  const [outcome, setOutcome] = useState<FieldWorkerReachCheckOutcome | null>(null);
  const [problem, setProblem] = useState<Guidance | null>(null);
  const [saving, setSaving] = useState(false);
  const keyRef = useRef<AttemptKey | null>(null);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const group = useId();
  const errorId = useId();
  /** Saving, or a retryable failure awaits its retry: the choice stays exactly what was sent, so the retry reuses the key. */
  const held = saving || problem?.retryable === true;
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
    if (outcome === null) return setProblem({ text: t('fw.reach.answer.choose') });
    const key = attemptKey(keyRef, { outcome });
    inFlight.current = true;
    setSaving(true);
    setProblem(null);
    closeFieldWorkerReachCheck(pariwarId, c.field_worker_id, c.check_id, outcome, key).then(
      () => {
        inFlight.current = false;
        if (mounted.current) setSaving(false);
        onAnswered({ kind: 'saved', line: t('fw.reach.answer.done', { outcome: t(`fw.reach.outcome.${outcome}`) }) }, mounted.current);
      },
      (err: unknown) => {
        inFlight.current = false;
        const guidance = fieldWorkerGuidance(err, 'reachCheck');
        if (guidance.retryable !== true) keyRef.current = null;
        if (mounted.current) setSaving(false);
        if (guidance.stale === true) onAnswered({ kind: 'stale', guidance }, mounted.current);
        else if (mounted.current) setProblem(guidance);
        else onAnswered({ kind: 'failed', guidance }, false);
      },
    );
  };

  return (
    <form className="flex flex-col gap-2 rounded border p-2" onSubmit={submit} noValidate data-testid="fw-reach-form">
      <h3 ref={titleRef} tabIndex={-1} className="font-medium outline-none">
        {t('fw.reach.answer.title')}
      </h3>
      <p>{t('fw.reach.died')}</p>
      <fieldset className="flex flex-col gap-1" aria-describedby={problem !== null ? errorId : undefined}>
        <legend className="sr-only">{t('fw.reach.answer.title')}</legend>
        {FIELD_WORKER_REACH_CHECK_OUTCOMES.map((o) => (
          <label key={o} className="flex items-center gap-2 text-sm">
            <input
              type="radio"
              name={group}
              value={o}
              checked={outcome === o}
              aria-disabled={held ? true : undefined}
              onKeyDown={(e) => {
                if (held && e.key.startsWith('Arrow')) e.preventDefault();
              }}
              onChange={() => {
                if (!held) setOutcome(o);
              }}
              data-testid={`fw-reach-outcome-${o}`}
            />
            {t(`fw.reach.outcome.${o}`)}
          </label>
        ))}
      </fieldset>
      <div role="alert">
        {problem !== null && (
          <p id={errorId} className="text-sm text-status-fail-fg" data-testid="fw-reach-form-error">
            {problem.text}
          </p>
        )}
        {problem?.retryable === true && <p className="text-sm">{t('fw.reach.answer.held')}</p>}
      </div>
      <div className="flex gap-2">
        <button type="submit" aria-disabled={saving} className="rounded border px-2 py-1 text-sm" data-testid="fw-reach-save">
          {t(saving ? 'fw.reach.answer.saving' : 'fw.reach.answer.save')}
        </button>
        <button
          type="button"
          className="text-sm underline"
          aria-disabled={saving}
          onClick={() => {
            if (!saving) onCancel(problem?.retryable === true);
          }}
          data-testid="fw-reach-cancel"
        >
          {t('fw.reach.answer.cancel')}
        </button>
      </div>
    </form>
  );
}

export function ReachCheckItem({ pariwarId, check: c, onAnswered, onStale, onMayHaveSaved }: ReachCheckItemProps): ReactElement {
  const [answering, setAnswering] = useState(false);
  /** Saved from THIS line: no number and no form while the list is re-read, and none if that read fails. */
  const [saved, setSaved] = useState(false);
  const openRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  // Cancel closes the form: focus goes back to the button that opened it, never to the body.
  useEffect(() => {
    if (!answering && refocus.current) {
      refocus.current = false;
      openRef.current?.focus();
    }
  }, [answering]);
  const person = c.person_name ?? t('fw.reach.noName');
  return (
    <li tabIndex={-1} className="flex flex-col gap-1 rounded border p-2 text-sm" data-testid="fw-reach-item" data-check-id={c.check_id}>
      <p className="font-medium" data-testid="fw-reach-person">
        {t('fw.reach.person', { name: person, district: c.person_district ?? t('fw.reach.noDistrict') })}
      </p>
      {c.joined_on !== null && <p>{t('fw.reach.joined', { date: formatDay(c.joined_on) })}</p>}
      <p data-testid="fw-reach-worker">{t('fw.reach.asked', { worker: c.field_worker_name, state: stateLabel(c.field_worker_state), date: formatDay(c.asked_on) })}</p>
      {c.answer !== null && (
        <p data-testid="fw-reach-answer">
          {t('fw.reach.answered', { outcome: t(`fw.reach.outcome.${c.answer.outcome}`), by: c.answer.checked_by_display, date: formatIstDate(c.answer.checked_at) })}
        </p>
      )}
      {c.status === 'open' && !saved && (
        <>
          <Mobile pariwarId={pariwarId} check={c} person={person} onStale={onStale} />
          {answering ? (
            <AnswerForm
              pariwarId={pariwarId}
              check={c}
              onAnswered={(a, formOpen) => {
                onAnswered(a, formOpen);
                if (a.kind === 'saved') setSaved(true);
              }}
              onCancel={(mayHaveSaved) => {
                refocus.current = true;
                setAnswering(false);
                if (mayHaveSaved) onMayHaveSaved();
              }}
            />
          ) : (
            <button ref={openRef} type="button" className="self-start underline" onClick={() => setAnswering(true)} data-testid="fw-reach-open">
              {t('fw.reach.answer.open')}
              <span className="sr-only"> {t('fw.reach.for', { name: person })}</span>
            </button>
          )}
        </>
      )}
    </li>
  );
}
