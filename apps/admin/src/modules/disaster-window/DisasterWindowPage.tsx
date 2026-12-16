// Story 14.1 (AC9, DL10 (i)) — the disaster-window page: propose, confirm (a DIFFERENT account — the button is hidden from the
// proposer; the server refuses anyway), withdraw, end, and the history. Every write is behind `disaster.declare` + a fresh step-up;
// a 403 `auth.step_up_required` is the SIGNAL to elevate, then the SAME act is re-sent (the cycle-freeze page's pattern).
//
// Code review 2026-12-16 (14.1 chunk 3) — what this page now does that the first version did not:
//   · a REFUSED act refetches (the hook), and every control is disabled while the list refetches — a second click can no longer land
//     on a card the server already resolved;
//   · Confirm shows ONLY when the session AND the proposer are known and differ (an unresolved session is ⛔ "not the proposer");
//   · the step-up panel closes on any other error, is cleared when the code verifies, cannot double-send the act, says so when the
//     re-sent act still needs elevation, shows a failed "send code", can be cancelled, and is announced (a labelled group, focus);
//   · a STALE proposal no longer hides the propose form (the server closes it on the next propose — the copy says so);
//   · the start time is read as INDIA time (what every screen shows), ⛔ the browser's zone;
//   · the text limits are checked BEFORE the OTP round trip, in CODE POINTS (the server's unit), from the contract's constants;
//   · each outcome is announced in an always-mounted status line, and focus returns to the heading (the pressed button unmounts).

import type { DisasterWindowResponse } from '@twt/contracts';
import {
  DISASTER_WINDOW_FORM_CAP_MAX,
  DISASTER_WINDOW_FORM_CAP_MIN,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX,
  DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN,
  DISASTER_WINDOW_FORM_LABEL_MAX,
  DISASTER_WINDOW_FORM_LABEL_MIN,
  DISASTER_WINDOW_FORM_REASON_MAX,
  DISASTER_WINDOW_FORM_REASON_MIN,
  DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES,
  DISASTER_WINDOW_FORM_START_LEAD_DAYS,
  DISASTER_WINDOW_HISTORY_MAX,
} from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { useDisasterWindowAct, useDisasterWindows, useRequestStepUp, useSession, useVerifyStepUp } from '../../api/hooks.js';
import { disasterWindowEn as t } from './i18n-en.js';

/** Must match the server's `requireStepUp` context. */
export const DISASTER_WINDOW_STEP_UP_CONTEXT = 'disaster_window_declare';

type Act = Parameters<ReturnType<typeof useDisasterWindowAct>['mutate']>[0];

const STEP_UP_CODE = 'auth.step_up_required';
const isStepUp = (err: unknown): boolean => err instanceof ApiError && err.code === STEP_UP_CODE;

function errorWords(error: unknown): string | undefined {
  if (!error) return undefined;
  if (error instanceof ApiError) return t.errors[error.code] ?? error.message;
  return error instanceof Error ? error.message : undefined;
}

function when(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
}

/** Text length in CODE POINTS — what the server (and Postgres `char_length`) count; ⛔ `String.length` (UTF-16 units). */
export function codePoints(s: string): number {
  return Array.from(s.trim()).length;
}

/**
 * A `datetime-local` value ("2026-12-20T09:30") is a wall-clock time with NO zone. Every screen of this page shows INDIA time, so it
 * is read as India time (+05:30, no DST) — ⛔ `new Date(value)`, which uses the browser's zone. `null` for an unreadable value.
 */
export function indiaLocalToIso(value: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(value);
  if (!m) return null;
  const d = new Date(`${m[1]}T${m[2]}:${m[3] ?? '00'}+05:30`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const EMPTY_FORM = { label: '', cap: '', months: '3', startsAt: '', reason: '' };

/** The first problem with the propose form, or null — checked BEFORE the step-up round trip (the server checks again). */
export function proposeProblem(f: typeof EMPTY_FORM, now: number = Date.now()): string | null {
  const label = codePoints(f.label);
  if (label < DISASTER_WINDOW_FORM_LABEL_MIN || label > DISASTER_WINDOW_FORM_LABEL_MAX) return t.problems.label;
  const cap = Number(f.cap);
  if (f.cap.trim() === '' || !Number.isInteger(cap) || cap < DISASTER_WINDOW_FORM_CAP_MIN || cap > DISASTER_WINDOW_FORM_CAP_MAX) return t.problems.cap;
  const months = Number(f.months);
  if (
    f.months.trim() === '' ||
    !Number.isInteger(months) ||
    months < DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN ||
    months > DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX
  ) {
    return t.problems.months;
  }
  if (f.startsAt !== '') {
    const iso = indiaLocalToIso(f.startsAt);
    if (iso === null) return t.problems.startsAt;
    // The server's start window (the contract constants, held equal to the domain's by the API lockstep test): a start left over from
    // a form that sat open past the backdate tolerance would spend an OTP and THEN be refused.
    const at = Date.parse(iso);
    if (at < now - DISASTER_WINDOW_FORM_START_BACKDATE_MINUTES * 60_000) return t.problems.startsPast;
    if (at > now + DISASTER_WINDOW_FORM_START_LEAD_DAYS * 86_400_000) return t.problems.startsFar;
  }
  const reason = codePoints(f.reason);
  if (reason < DISASTER_WINDOW_FORM_REASON_MIN || reason > DISASTER_WINDOW_FORM_REASON_MAX) return t.problems.reason;
  return null;
}

export function DisasterWindowPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const session = useSession();
  const windows = useDisasterWindows(pariwarId);
  const act = useDisasterWindowAct(pariwarId);
  const requestStepUp = useRequestStepUp();
  const verifyStepUp = useVerifyStepUp();
  const [lastAct, setLastAct] = useState<Act | null>(null);
  const [stepUpRequired, setStepUpRequired] = useState(false);
  const [stepUpAgain, setStepUpAgain] = useState(false);
  const [otp, setOtp] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [endReason, setEndReason] = useState('');
  const [notice, setNotice] = useState('');
  const justVerified = useRef(false);
  // Set by Cancel: a verify that resolves AFTER a cancel must not re-send the act (Cancel is also disabled while verifying — belt and braces).
  const cancelled = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stepUpRef = useRef<HTMLDivElement>(null);

  // The panel is announced: when it appears, focus moves into it (a screen-reader user who pressed Propose is told).
  useEffect(() => {
    if (stepUpRequired) stepUpRef.current?.focus();
  }, [stepUpRequired]);

  const busy = act.isPending || windows.isFetching;

  const run = (v: Act): void => {
    cancelled.current = false;
    setLastAct(v);
    setNotice('');
    act.mutate(v, {
      onSuccess: () => {
        justVerified.current = false;
        setStepUpRequired(false);
        setStepUpAgain(false);
        setOtp('');
        requestStepUp.reset();
        setNotice(t.notice[v.kind] ?? '');
        if (v.kind === 'propose') setForm(EMPTY_FORM);
        if (v.kind === 'end') setEndReason('');
        headingRef.current?.focus(); // the pressed button is gone — keep focus on the page, ⛔ on <body>
      },
      onError: (err) => {
        if (isStepUp(err)) {
          // Elevated a moment ago and STILL asked to elevate: say so (the panel would otherwise loop with no words).
          setStepUpAgain(justVerified.current);
          justVerified.current = false;
          setStepUpRequired(true);
        } else {
          justVerified.current = false;
          setStepUpRequired(false); // another refusal: the stale "needs verification" prompt must not sit beside it
          setStepUpAgain(false);
        }
      },
    });
  };

  const verify = (): void => {
    const code = otp.trim();
    // ⛔ `busy` here: a focus-triggered background REFETCH of the list sets `windows.isFetching`, and Enter in the OTP field would be
    // silently ignored. Only an act or a verify already in flight blocks it.
    if (code === '' || lastAct === null || act.isPending || verifyStepUp.isPending) return;
    verifyStepUp.mutate(code, {
      onSuccess: () => {
        if (cancelled.current) return; // cancelled while the code was being checked — send nothing
        // The code is SPENT: clear it and close the panel before the act is re-sent (a second click cannot re-send it).
        setOtp('');
        setStepUpRequired(false);
        requestStepUp.reset();
        justVerified.current = true;
        headingRef.current?.focus(); // the panel's button had focus and is gone
        run(lastAct);
      },
    });
  };

  const cancelStepUp = (): void => {
    if (verifyStepUp.isPending) return;
    cancelled.current = true;
    headingRef.current?.focus();
    setStepUpRequired(false);
    setStepUpAgain(false);
    setOtp('');
    setLastAct(null);
    requestStepUp.reset();
    verifyStepUp.reset();
  };

  if (windows.isLoading) return <p role="status">Loading…</p>;
  // Only a FIRST load that failed replaces the page — a failed REFETCH keeps the data (and the success state, the panel, the error).
  if (windows.isError && windows.data === undefined) {
    const forbidden = windows.error instanceof ApiError && windows.error.status === 403;
    return <p role="alert">{forbidden ? t.noAccess : t.loadError}</p>;
  }
  const items = windows.data?.items ?? [];
  const myId = session.data?.userId?.toLowerCase();
  const pending = items.find((w) => w.status === 'pending');
  const stale = items.find((w) => w.status === 'stale');
  const inForce = items.filter((w) => w.status === 'active' || w.status === 'scheduled');
  const showActError = act.isError && !isStepUp(act.error);

  const proposerOf = (w: DisasterWindowResponse): string | undefined => w.signatures.find((s) => s.role === 'proposer')?.signer_actor_id.toLowerCase();
  const proposerName = (w: DisasterWindowResponse): string => w.signatures.find((s) => s.role === 'proposer')?.signer_display ?? '—';

  const problem = proposeProblem(form);
  const endLen = codePoints(endReason);
  const endOk = endLen >= DISASTER_WINDOW_FORM_REASON_MIN && endLen <= DISASTER_WINDOW_FORM_REASON_MAX;

  const card = (w: DisasterWindowResponse, kind: 'pending' | 'stale'): ReactElement => {
    const proposer = proposerOf(w);
    // Confirm is offered ONLY when we KNOW who is signed in AND who proposed, and they differ — an unresolved session or a card with
    // no proposer signature is ⛔ "somebody else" (the server's same_signer 409 is the backstop, ⛔ the only guard).
    const canConfirm = kind === 'pending' && myId !== undefined && proposer !== undefined && proposer !== myId;
    const isOwn = kind === 'pending' && myId !== undefined && proposer !== undefined && proposer === myId;
    return (
      <section aria-label={t.pending.heading} className="rounded border p-4" data-testid={kind === 'pending' ? 'disaster-window-pending' : 'disaster-window-stale'}>
        <h2 className="text-sm font-semibold">
          {t.pending.heading}: {w.disaster_label}
        </h2>
        <p className="text-sm">
          {t.active.cap} {w.monthly_claim_cap} {t.active.perMonth} · {w.expected_duration_months} month(s) · {t.pending.proposedBy} {proposerName(w)}
        </p>
        {kind === 'stale' ? (
          <p className="text-sm">{t.pending.stale}</p>
        ) : isOwn ? (
          <p className="text-sm" data-testid="disaster-window-own-proposal">
            {t.pending.ownProposal}
          </p>
        ) : canConfirm ? (
          <button
            type="button"
            className="mt-2 rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
            disabled={busy}
            onClick={() => run({ kind: 'confirm', windowId: w.window_id })}
            data-testid="disaster-window-confirm"
          >
            {t.pending.confirm}
          </button>
        ) : (
          <p className="text-sm opacity-70" data-testid="disaster-window-identity-unknown">
            {t.pending.identityUnknown}
          </p>
        )}
        <button
          type="button"
          className="ml-2 mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50"
          disabled={busy}
          onClick={() => run({ kind: 'withdraw', windowId: w.window_id })}
          data-testid="disaster-window-withdraw"
        >
          {t.pending.withdraw}
        </button>
      </section>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
          {t.title}
        </h1>
        <p className="text-sm opacity-70">{t.intro}</p>
        <p className="mt-1 text-xs opacity-60">{t.interim}</p>
      </header>

      {/* Always mounted, so an outcome is ANNOUNCED (a live region inserted together with its words is usually skipped). */}
      <p role="status" aria-live="polite" className="text-sm" data-testid="disaster-window-notice">
        {notice}
      </p>

      {inForce.map((w) => (
        <section key={w.window_id} aria-label={t.active.heading} className="rounded border p-4" data-testid="disaster-window-active">
          <h2 className="text-sm font-semibold">
            {w.status === 'scheduled' ? t.active.headingScheduled : t.active.heading}: {w.disaster_label}
          </h2>
          <p className="text-sm">
            {t.active.cap} {w.monthly_claim_cap} {t.active.perMonth}. {t.active.until} {when(w.expires_at)}.
          </p>
          {w.status === 'scheduled' && (
            <p className="text-sm">
              {t.active.scheduled} {when(w.effective_from)}.
            </p>
          )}
          {w.ended_at !== null ? (
            <p className="text-sm">
              {t.active.endsAtBy[w.end_reason ?? 'ended_early'] ?? t.active.endsAt} {when(w.ended_at)}.
            </p>
          ) : (
            <div className="mt-2 flex items-end gap-2">
              <label className="flex flex-col text-xs">
                <span className="opacity-70">{t.active.endReason}</span>
                <input
                  className="rounded border px-2 py-1 text-sm"
                  value={endReason}
                  onChange={(e) => setEndReason(e.target.value)}
                  data-testid="disaster-window-end-reason"
                />
              </label>
              <button
                type="button"
                className="rounded border px-3 py-1 text-sm disabled:opacity-50"
                disabled={busy || !endOk}
                onClick={() => run({ kind: 'end', windowId: w.window_id, reason: endReason.trim() })}
                data-testid="disaster-window-end"
              >
                {t.active.end}
              </button>
              {endReason.trim() !== '' && !endOk && <span className="text-xs opacity-70">{t.problems.endReason}</span>}
            </div>
          )}
        </section>
      ))}

      {pending && card(pending, 'pending')}
      {!pending && stale && card(stale, 'stale')}

      {!pending && (
        <section aria-label={t.propose.heading} className="rounded border p-4">
          <h2 className="mb-2 text-sm font-semibold">{t.propose.heading}</h2>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (problem !== null || busy) return;
              const startsAt = form.startsAt === '' ? null : indiaLocalToIso(form.startsAt);
              run({
                kind: 'propose',
                body: {
                  disaster_label: form.label.trim(),
                  expected_duration_months: Number(form.months),
                  monthly_claim_cap: Number(form.cap),
                  reason: form.reason.trim(),
                  ...(startsAt ? { effective_from: startsAt } : {}),
                },
              });
            }}
          >
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.label}</span>
              <input className="rounded border px-2 py-1 text-sm" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} data-testid="disaster-window-label" />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.cap}</span>
              <input
                type="number"
                min={DISASTER_WINDOW_FORM_CAP_MIN}
                max={DISASTER_WINDOW_FORM_CAP_MAX}
                className="rounded border px-2 py-1 text-sm"
                value={form.cap}
                onChange={(e) => setForm({ ...form, cap: e.target.value })}
                data-testid="disaster-window-cap"
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.months}</span>
              <input
                type="number"
                min={DISASTER_WINDOW_FORM_DURATION_MONTHS_MIN}
                max={DISASTER_WINDOW_FORM_DURATION_MONTHS_MAX}
                className="rounded border px-2 py-1 text-sm"
                value={form.months}
                onChange={(e) => setForm({ ...form, months: e.target.value })}
                data-testid="disaster-window-months"
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.startsAt}</span>
              <input
                type="datetime-local"
                className="rounded border px-2 py-1 text-sm"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                data-testid="disaster-window-starts-at"
              />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.reason}</span>
              <textarea className="rounded border px-2 py-1 text-sm" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} data-testid="disaster-window-reason" />
            </label>
            {problem !== null && (form.label !== '' || form.cap !== '' || form.reason !== '') && (
              <p className="text-xs opacity-70" data-testid="disaster-window-problem">
                {problem}
              </p>
            )}
            <button type="submit" className="w-fit rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50" disabled={busy || problem !== null} data-testid="disaster-window-propose">
              {t.propose.submit}
            </button>
          </form>
        </section>
      )}

      {stepUpRequired && (
        <div
          ref={stepUpRef}
          tabIndex={-1}
          role="group"
          aria-label={t.stepUp.heading}
          className="flex flex-col gap-2 rounded border border-dashed p-3"
          data-testid="disaster-window-step-up"
        >
          <p className="text-sm">{stepUpAgain ? t.stepUp.again : t.stepUp.prompt}</p>
          <p className="text-xs opacity-70">{t.stepUp.resend}</p>
          <div className="flex gap-2">
            <button type="button" className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50" disabled={requestStepUp.isPending} onClick={() => requestStepUp.mutate(DISASTER_WINDOW_STEP_UP_CONTEXT)}>
              {t.stepUp.send}
            </button>
            <button
              type="button"
              className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50"
              disabled={verifyStepUp.isPending}
              onClick={cancelStepUp}
              data-testid="disaster-window-step-up-cancel"
            >
              {t.stepUp.cancel}
            </button>
          </div>
          {errorWords(requestStepUp.error) && (
            <p role="alert" className="text-xs text-status-fail-fg" data-testid="disaster-window-step-up-send-error">
              {errorWords(requestStepUp.error)}
            </p>
          )}
          {requestStepUp.isSuccess && (
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                verify();
              }}
            >
              <label className="flex flex-col text-xs">
                <span className="opacity-70">{t.stepUp.code}</span>
                <input
                  className="rounded border px-2 py-1 text-sm"
                  value={otp}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  onChange={(e) => setOtp(e.target.value)}
                  data-testid="disaster-window-otp"
                />
              </label>
              <button
                type="submit"
                className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
                disabled={verifyStepUp.isPending || act.isPending || otp.trim() === ''}
                data-testid="disaster-window-verify"
              >
                {t.stepUp.verify}
              </button>
            </form>
          )}
          {errorWords(verifyStepUp.error) && (
            <p role="alert" className="text-xs text-status-fail-fg">
              {errorWords(verifyStepUp.error)}
            </p>
          )}
        </div>
      )}

      {showActError && (
        <p role="alert" className="text-sm text-status-fail-fg" data-testid="disaster-window-error">
          {errorWords(act.error)}
        </p>
      )}

      <section aria-label={t.history.heading} className="rounded border p-4">
        <h2 className="mb-2 text-sm font-semibold">{t.history.heading}</h2>
        {items.length === 0 ? (
          <p className="text-sm opacity-60">{t.history.empty}</p>
        ) : (
          <ul className="flex flex-col gap-1">
            {items.map((w) => (
              <li key={w.window_id} className="text-sm" data-testid="disaster-window-history-row">
                {w.disaster_label} — {t.status[w.status] ?? w.status} · {t.active.cap} {w.monthly_claim_cap}/month ·{' '}
                {w.signatures.map((s) => s.signer_display).join(', ')}
              </li>
            ))}
          </ul>
        )}
        {items.length >= DISASTER_WINDOW_HISTORY_MAX && (
          <p className="mt-2 text-xs opacity-70" data-testid="disaster-window-history-full">
            {t.history.full(DISASTER_WINDOW_HISTORY_MAX)}
          </p>
        )}
      </section>
    </div>
  );
}
