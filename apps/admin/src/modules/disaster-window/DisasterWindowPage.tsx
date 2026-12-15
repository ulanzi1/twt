// Story 14.1 (AC9, DL10 (i)) — the disaster-window page: propose, confirm (a DIFFERENT account — the button is hidden from the
// proposer; the server refuses anyway), withdraw, end, and the history. Every write is behind `disaster.declare` + a fresh step-up;
// a 403 `auth.step_up_required` is the SIGNAL to elevate, then the SAME act is re-sent (the cycle-freeze page's pattern).

import type { DisasterWindowResponse } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { ApiError } from '../../api/client.js';
import { useDisasterWindowAct, useDisasterWindows, useRequestStepUp, useSession, useVerifyStepUp } from '../../api/hooks.js';
import { disasterWindowEn as t } from './i18n-en.js';

/** Must match the server's `requireStepUp` context. */
export const DISASTER_WINDOW_STEP_UP_CONTEXT = 'disaster_window_declare';

type Act = Parameters<ReturnType<typeof useDisasterWindowAct>['mutate']>[0];

function errorWords(error: unknown): string | undefined {
  if (!error) return undefined;
  if (error instanceof ApiError) return t.errors[error.code] ?? error.message;
  return error instanceof Error ? error.message : undefined;
}

function when(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' });
}

export function DisasterWindowPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const session = useSession();
  const windows = useDisasterWindows(pariwarId);
  const act = useDisasterWindowAct(pariwarId);
  const requestStepUp = useRequestStepUp();
  const verifyStepUp = useVerifyStepUp();
  const [lastAct, setLastAct] = useState<Act | null>(null);
  const [stepUpRequired, setStepUpRequired] = useState(false);
  const [otp, setOtp] = useState('');
  const [form, setForm] = useState({ label: '', cap: '', months: '3', startsAt: '', reason: '' });
  const [endReason, setEndReason] = useState('');

  const run = (v: Act): void => {
    setLastAct(v);
    act.mutate(v, {
      onSuccess: () => {
        setStepUpRequired(false);
        setOtp('');
        requestStepUp.reset();
        if (v.kind === 'propose') setForm({ label: '', cap: '', months: '3', startsAt: '', reason: '' });
        if (v.kind === 'end') setEndReason('');
      },
      onError: (err) => {
        if (err instanceof ApiError && err.code === 'auth.step_up_required') setStepUpRequired(true);
      },
    });
  };

  const verify = (): void => {
    const code = otp.trim();
    if (code === '' || lastAct === null) return;
    verifyStepUp.mutate(code, { onSuccess: () => run(lastAct) });
  };

  if (windows.isLoading) return <p role="status">Loading…</p>;
  if (windows.isError) {
    const forbidden = windows.error instanceof ApiError && windows.error.status === 403;
    return <p role="alert">{forbidden ? t.noAccess : t.loadError}</p>;
  }
  const items = windows.data?.items ?? [];
  const myId = session.data?.userId;
  const pending = items.find((w) => w.status === 'pending' || w.status === 'stale');
  const inForce = items.filter((w) => w.status === 'active' || w.status === 'scheduled');
  const showActError = act.isError && !(act.error instanceof ApiError && act.error.code === 'auth.step_up_required');

  const proposer = (w: DisasterWindowResponse) => w.signatures.find((s) => s.role === 'proposer');

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-lg font-semibold">{t.title}</h1>
        <p className="text-sm opacity-70">{t.intro}</p>
        <p className="mt-1 text-xs opacity-60">{t.interim}</p>
      </header>

      {inForce.map((w) => (
        <section key={w.window_id} aria-label={t.active.heading} className="rounded border p-4" data-testid="disaster-window-active">
          <h2 className="text-sm font-semibold">
            {t.active.heading}: {w.disaster_label}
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
              {t.active.endsAt} {when(w.ended_at)}.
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
                disabled={act.isPending || endReason.trim() === ''}
                onClick={() => run({ kind: 'end', windowId: w.window_id, reason: endReason })}
                data-testid="disaster-window-end"
              >
                {t.active.end}
              </button>
            </div>
          )}
        </section>
      ))}

      {pending && (
        <section aria-label={t.pending.heading} className="rounded border p-4" data-testid="disaster-window-pending">
          <h2 className="text-sm font-semibold">
            {t.pending.heading}: {pending.disaster_label}
          </h2>
          <p className="text-sm">
            {t.active.cap} {pending.monthly_claim_cap} {t.active.perMonth} · {pending.expected_duration_months} month(s) ·{' '}
            {t.pending.proposedBy} {proposer(pending)?.signer_display ?? '—'}
          </p>
          {pending.status === 'stale' ? (
            <p className="text-sm">{t.pending.stale}</p>
          ) : proposer(pending)?.signer_actor_id === myId ? (
            <p className="text-sm" data-testid="disaster-window-own-proposal">
              {t.pending.ownProposal}
            </p>
          ) : (
            <button
              type="button"
              className="mt-2 rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50"
              disabled={act.isPending}
              onClick={() => run({ kind: 'confirm', windowId: pending.window_id })}
              data-testid="disaster-window-confirm"
            >
              {t.pending.confirm}
            </button>
          )}
          <button
            type="button"
            className="ml-2 mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50"
            disabled={act.isPending}
            onClick={() => run({ kind: 'withdraw', windowId: pending.window_id })}
            data-testid="disaster-window-withdraw"
          >
            {t.pending.withdraw}
          </button>
        </section>
      )}

      {!pending && (
        <section aria-label={t.propose.heading} className="rounded border p-4">
          <h2 className="mb-2 text-sm font-semibold">{t.propose.heading}</h2>
          <form
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run({
                kind: 'propose',
                body: {
                  disaster_label: form.label,
                  expected_duration_months: Number(form.months),
                  monthly_claim_cap: Number(form.cap),
                  reason: form.reason,
                  ...(form.startsAt ? { effective_from: new Date(form.startsAt).toISOString() } : {}),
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
              <input type="number" min={1} max={500} className="rounded border px-2 py-1 text-sm" value={form.cap} onChange={(e) => setForm({ ...form, cap: e.target.value })} data-testid="disaster-window-cap" />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.months}</span>
              <input type="number" min={1} max={12} className="rounded border px-2 py-1 text-sm" value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })} data-testid="disaster-window-months" />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.startsAt}</span>
              <input type="datetime-local" className="rounded border px-2 py-1 text-sm" value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
            </label>
            <label className="flex flex-col text-xs">
              <span className="opacity-70">{t.propose.reason}</span>
              <textarea className="rounded border px-2 py-1 text-sm" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} data-testid="disaster-window-reason" />
            </label>
            <button type="submit" className="w-fit rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50" disabled={act.isPending} data-testid="disaster-window-propose">
              {t.propose.submit}
            </button>
          </form>
        </section>
      )}

      {stepUpRequired && (
        <div className="flex flex-col gap-2 rounded border border-dashed p-3">
          <p className="text-sm">{t.stepUp.prompt}</p>
          <button type="button" className="w-fit rounded border px-3 py-1 text-sm disabled:opacity-50" disabled={requestStepUp.isPending} onClick={() => requestStepUp.mutate(DISASTER_WINDOW_STEP_UP_CONTEXT)}>
            {t.stepUp.send}
          </button>
          {requestStepUp.isSuccess && (
            <div className="flex items-end gap-2">
              <label className="flex flex-col text-xs">
                <span className="opacity-70">{t.stepUp.code}</span>
                <input className="rounded border px-2 py-1 text-sm" value={otp} onChange={(e) => setOtp(e.target.value)} />
              </label>
              <button type="button" className="rounded bg-black px-3 py-1 text-sm text-white disabled:opacity-50" disabled={verifyStepUp.isPending || otp.trim() === ''} onClick={verify}>
                {t.stepUp.verify}
              </button>
            </div>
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
      </section>
    </div>
  );
}
