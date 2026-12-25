// Story 6.22 (DL10 (iv)) — the WORK-LIST: claims whose fraud flag is OPEN (someone says the member is alive), in the viewer's districts (the server checks each row at its own district). ids, states and dates only — ⛔ a
// name, ⛔ a note. Each row opens the verifier console, where the finding is recorded (the console is entered by claim id, so
// without this list a flag would reach no one). ⭐ Story 6.22f — a Pariwar Admin sees the few rows only they can settle (the one District
// Admin raised the doubt). They do ⛔ hold the console's key (`can_open_console: false`), so the investigation opens in the row.
// ⭐ Story 6.22f (H6) — and a claim is opened by the ID the helpline passes on: once the member is found alive the claim leaves this list, yet it
// is where a District Admin lets a new claim through. Without the field the only way there is to type the address.

import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect, useId, useRef, useState } from 'react';

import type { OpenFraudInvestigationsResponse } from '@twt/contracts';

import { ApiError } from '../api/client.js';
import { useOpenFraudInvestigations, useSession } from '../api/hooks.js';
import { FraudInvestigationPanel } from '../modules/claim-verification/FraudInvestigationPanel.js';
import { formatIst } from '../modules/claim-verification/NomineeDeclarationPanel.js';
import { fraudInvestigationEn, verifierConsoleEn } from '../modules/claim-verification/i18n-en.js';
import { fraudInvestigationsPath } from './login-next.js';

const t = fraudInvestigationEn.workList;

export function FraudInvestigationsRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const { pariwarId } = useParams({ from: '/p/$pariwarId/fraud-investigations' });
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login', search: { next: fraudInvestigationsPath(pariwarId) } });
  }, [session.isError, navigate, pariwarId]);
  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  return <FraudInvestigationsView pariwarId={pariwarId} />;
}

const CLAIM_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** ⛔ Check here that the claim exists or is the viewer's: the console's own read answers that. */
function OpenClaimById({ pariwarId }: { pariwarId: string }): ReactElement {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const id = useId();
  return (
    <form
      className="mt-4 flex flex-col gap-1 rounded border p-3 text-sm"
      data-testid="fraud-investigations-by-id"
      onSubmit={(e) => {
        e.preventDefault();
        const claimCaseId = value.trim().toLowerCase();
        const ok = CLAIM_ID.test(claimCaseId);
        setInvalid(!ok);
        if (ok) void navigate({ to: '/p/$pariwarId/claims/$claimCaseId/verify', params: { pariwarId, claimCaseId } });
      }}
    >
      <label htmlFor={`${id}-claim`} className="font-medium">
        {t.byId.label}
      </label>
      <p id={`${id}-help`} className="text-xs">
        {t.byId.help}
      </p>
      <div className="flex gap-2">
        <input
          id={`${id}-claim`}
          className="w-96 rounded border px-2 py-1 font-mono text-xs"
          autoComplete="off"
          value={value}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${id}-help ${id}-invalid` : `${id}-help`}
          onChange={(e) => setValue(e.target.value)}
          data-testid="fraud-investigations-by-id-input"
        />
        <button type="submit" className="rounded border px-3 py-1" data-testid="fraud-investigations-by-id-submit">
          {t.byId.submit}
        </button>
      </div>
      {invalid ? (
        <p role="alert" id={`${id}-invalid`} className="text-red-700">
          {t.byId.invalid}
        </p>
      ) : null}
    </form>
  );
}

export function FraudInvestigationsView({ pariwarId }: { pariwarId: string }): ReactElement {
  const navigate = useNavigate();
  const list = useOpenFraudInvestigations(pariwarId);
  const status = list.error instanceof ApiError ? list.error.status : null;
  useEffect(() => {
    if (status === 401) void navigate({ to: '/login', search: { next: fraudInvestigationsPath(pariwarId) } });
  }, [status, navigate, pariwarId]);
  const labels: Record<string, string> = verifierConsoleEn.nomineeDeclaration.refusals.claimStateLabels;
  // A close made in a row takes that row off the list. So the line that says it was done lives HERE and takes the focus, and a row
  // whose close has not answered (a lost response) stays until it has: its "check" action is this viewer's only way to learn.
  // A row whose panel is OPEN stays too (review round 2, CR2-P3): a close refused in words (someone else settled it; a second
  // District Admin arrived) and a half-typed note would otherwise go with the row at the next refresh, with ⛔ a word of why.
  const [done, setDone] = useState<{ readonly words: string } | null>(null);
  const [held, setHeld] = useState<ReadonlyMap<string, { readonly item: OpenFraudInvestigationsResponse['items'][number]; readonly at: number }>>(new Map());
  const doneRef = useRef<HTMLParagraphElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (done !== null) doneRef.current?.focus();
  }, [done]);
  const hold = (item: OpenFraudInvestigationsResponse['items'][number], at: number, busy: boolean) => {
    // A kept row the server no longer lists goes the moment it is let go (its panel hidden) — and the button that holds the focus
    // goes with it. The focus moves to the page's heading first, ⛔ to nowhere (review round 3, CR3-P7; family 13 (d)).
    if (!busy && held.has(item.claim_case_id) && !(list.data?.items ?? []).some((i) => i.claim_case_id === item.claim_case_id)) {
      headingRef.current?.focus();
    }
    setHeld((now) => {
      if (busy === now.has(item.claim_case_id)) return now;
      const next = new Map(now);
      if (busy) next.set(item.claim_case_id, { item, at });
      else next.delete(item.claim_case_id);
      return next;
    });
  };
  // … but a close that was RECORDED lets its row go, though its panel is still open: the done line above is what is left.
  const release = (claimCaseId: string) =>
    setHeld((now) => {
      if (!now.has(claimCaseId)) return now;
      const next = new Map(now);
      next.delete(claimCaseId);
      return next;
    });
  // A held row goes back WHERE IT WAS (⛔ to the end): the viewer is working in it.
  const items = [...(list.data?.items ?? [])];
  for (const h of [...held.values()].sort((a, b) => a.at - b.at)) {
    if (!items.some((i) => i.claim_case_id === h.item.claim_case_id)) items.splice(h.at, 0, h.item);
  }
  // The deaths this viewer confirmed (⛔ one still held above): their only way back to what they recorded.
  const confirmed = (list.data?.confirmed_by_you ?? []).filter((c) => !items.some((i) => i.claim_case_id === c.claim_case_id));
  const stateWords = (state: string) => (state === 'closed' ? fraudInvestigationEn.result.closedPlain : (labels[state] ?? '—'));

  return (
    <main className="mx-auto max-w-4xl p-4">
      <h1 className="text-lg font-semibold" tabIndex={-1} ref={headingRef}>
        {t.heading}
      </h1>
      <p className="mt-1 text-sm text-slate-600">{t.intro}</p>
      {/* ⛔ Beside the "only a District Admin or a Pariwar Admin" line: a refresh answered 403 and the earlier answer is still in hand (CR2-P12). */}
      {list.data?.can_open_by_id === true && status !== 403 ? <OpenClaimById pariwarId={pariwarId} /> : null}
      {/* Heard because it TAKES the focus (the row that held it is gone). */}
      {done !== null ? (
        <p role="status" tabIndex={-1} ref={doneRef} className="mt-2 text-sm" data-testid="fraud-investigations-done">
          {done.words}
        </p>
      ) : null}
      {list.isError && list.data !== undefined && status !== 403 ? (
        <p role="alert" data-testid="fraud-investigations-refresh-error" className="mt-4 text-sm">
          {t.loadError}
        </p>
      ) : null}
      {list.isLoading ? (
        <p role="status" data-testid="fraud-investigations-loading" className="mt-4 text-sm">
          {t.loading}
        </p>
      ) : status === 403 ? (
        <p role="alert" data-testid="fraud-investigations-forbidden" className="mt-4 text-sm">
          {t.forbidden}
        </p>
      ) : list.isError && list.data === undefined ? (
        <p role="alert" data-testid="fraud-investigations-error" className="mt-4 text-sm">
          {t.loadError}
        </p>
      ) : items.length === 0 ? (
        // Announced, like its siblings' empty states (`NomineeRefusalsRoute`; R2-10).
        <p role="status" data-testid="fraud-investigations-empty" className="mt-4 text-sm">
          {t.empty}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3" data-testid="fraud-investigations-list">
          {items.map((item, index) => (
            <li key={item.claim_case_id} className="rounded border p-3 text-sm" data-testid={`fraud-investigations-item-${item.claim_case_id}`}>
              {/* ⛔ The trigger-blind staff label ("another claim … goes ahead", G9) is FALSE for a claim a guilty finding closed. */}
              <p className="font-medium">{item.claim_state === 'closed' ? fraudInvestigationEn.result.closedPlain : (labels[item.claim_state] ?? '—')}</p>
              <p className="text-xs">
                {t.flaggedOn} {formatIst(item.flagged_at)}
                {item.reopened_at !== null ? ` · ${t.reopenedOn} ${formatIst(item.reopened_at)}` : ''} · {t.filedOn} {formatIst(item.claim_filed_at)}
              </p>
              {/* R2-6 — one person may hold both keys: a claim the VIEWER flagged is theirs to see, ⛔ to find. Shown, ⛔ hidden (a
                  lone Super Admin must still see that it exists). */}
              {item.is_flagger ? (
                <p className="mt-1 text-xs" data-testid={`fraud-investigations-you-flagged-${item.claim_case_id}`}>
                  {fraudInvestigationEn.youFlagged}
                </p>
              ) : null}
              {item.can_open_console ? (
                <button
                  type="button"
                  className="mt-2 rounded border px-3 py-1 text-sm"
                  data-testid={`fraud-investigations-open-${item.claim_case_id}`}
                  aria-label={`${t.open}: ${item.claim_state === 'closed' ? fraudInvestigationEn.result.closedPlain : (labels[item.claim_state] ?? '—')}, ${t.filedOn} ${formatIst(item.claim_filed_at)}`}
                  onClick={() => void navigate({ to: '/p/$pariwarId/claims/$claimCaseId/verify', params: { pariwarId, claimCaseId: item.claim_case_id } })}
                >
                  {t.open}
                </button>
              ) : (
                <FraudInvestigationPanel
                  pariwarId={pariwarId}
                  claimCaseId={item.claim_case_id}
                  onStepDone={(words) => {
                    setDone({ words });
                    release(item.claim_case_id);
                  }}
                  onStepBusy={(busy) => hold(item, index, busy)}
                  rowLabel={`${stateWords(item.claim_state)}, ${t.filedOn} ${formatIst(item.claim_filed_at)}, ${t.flaggedOn} ${formatIst(item.flagged_at)}`}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {confirmed.length > 0 && status !== 403 ? (
        <section className="mt-6" aria-labelledby="fraud-investigations-confirmed-heading" data-testid="fraud-investigations-confirmed">
          <h2 id="fraud-investigations-confirmed-heading" className="font-semibold">
            {t.confirmed.heading}
          </h2>
          <ul className="mt-2 flex flex-col gap-3">
            {confirmed.map((item) => (
              <li key={item.claim_case_id} className="rounded border p-3 text-sm" data-testid={`fraud-investigations-confirmed-${item.claim_case_id}`}>
                <p className="font-medium">{stateWords(item.claim_state)}</p>
                <p className="text-xs">
                  {t.flaggedOn} {formatIst(item.flagged_at)} · {t.filedOn} {formatIst(item.claim_filed_at)} · {t.confirmed.on}{' '}
                  {formatIst(item.confirmed_at)}
                  {/* What has happened SINCE their confirmation (`6.22f-CR2-W1`): opening the row shows the steps. */}
                  {item.since === 'reopened' && item.reopened_at !== null ? ` · ${t.reopenedOn} ${formatIst(item.reopened_at)}` : ''}
                  {item.since === 'found' ? ` · ${t.confirmed.foundLater}` : ''}
                </p>
                <FraudInvestigationPanel
                  pariwarId={pariwarId}
                  claimCaseId={item.claim_case_id}
                  rowLabel={`${stateWords(item.claim_state)}, ${t.filedOn} ${formatIst(item.claim_filed_at)}, ${t.confirmed.on} ${formatIst(item.confirmed_at)}`}
                />
              </li>
            ))}
          </ul>
          {/* The list was CUT: say so (the newest are shown). */}
          {list.data?.confirmed_by_you_has_more === true ? (
            <p className="mt-2 text-xs" data-testid="fraud-investigations-confirmed-more">
              {t.confirmed.newest(confirmed.length)}
            </p>
          ) : null}
        </section>
      ) : null}
    </main>
  );
}
