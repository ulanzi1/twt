// Story 6.22c (N8, AC9) — the WORK-LIST: what waits for the viewer's own offices about a nominee and a fraud, or about paying a person who proves
// succession. The server shows each kind under its own key at its own scope. ids, states and dates only — ⛔ a name, ⛔ a note.
// A District Admin's rows open the console, where they act; the helpline's and a trustee's open in the row: neither holds the console's key.

import { useNavigate, useParams } from '@tanstack/react-router';
import type { NomineeWorkItem } from '@twt/contracts';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type ReactElement } from 'react';

import { ApiError } from '../api/client.js';
import { nomineeWorkKey, useNomineeWork, useSession } from '../api/hooks.js';
import { formatIst } from '../modules/claim-verification/NomineeDeclarationPanel.js';
import { verifierConsoleEn } from '../modules/claim-verification/i18n-en.js';
import { NomineeFindingPanel } from '../modules/nominee-finding/NomineeFindingPanel.js';
import { nomineeFindingEn as t } from '../modules/nominee-finding/i18n-en.js';

export function NomineeWorkRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const { pariwarId } = useParams({ from: '/p/$pariwarId/nominee-work' });
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);
  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  return <NomineeWorkView pariwarId={pariwarId} />;
}

const AUDIENCE: Record<NomineeWorkItem['kind'], 'console' | 'helpline' | 'trustee'> = {
  decide: 'console',
  identify: 'console',
  tell: 'helpline',
  find_successor: 'helpline',
  review: 'trustee',
  authorise: 'trustee',
  authorised: 'trustee',
};

export function NomineeWorkView({ pariwarId }: { readonly pariwarId: string }): ReactElement {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const list = useNomineeWork(pariwarId);
  // A row whose panel is open STAYS until it is closed: an act takes its row off the list, and the line that says what happened with it.
  const [open, setOpen] = useState<ReadonlyMap<string, NomineeWorkItem>>(new Map());
  const keyOf = (i: NomineeWorkItem) => `${i.kind}:${i.claim_case_id}`;
  const labels: Record<string, string> = verifierConsoleEn.nomineeDeclaration.refusals.claimStateLabels;
  const listed = list.data?.items ?? [];
  const items = [...listed, ...[...open.values()].filter((o) => !listed.some((i) => keyOf(i) === keyOf(o)))];
  const toggle = (item: NomineeWorkItem, isOpen: boolean) => {
    setOpen((now) => {
      const next = new Map(now);
      if (isOpen) next.set(keyOf(item), item);
      else next.delete(keyOf(item));
      return next;
    });
    if (!isOpen) void qc.invalidateQueries({ queryKey: nomineeWorkKey(pariwarId) });
  };
  return (
    <main className="mx-auto max-w-4xl p-4">
      <h1 className="text-lg font-semibold">{t.nav}</h1>
      <p className="mt-1 text-sm">{t.work.intro}</p>
      {list.isLoading ? (
        <p role="status" className="mt-4 text-sm">
          {t.loading}
        </p>
      ) : list.isError && list.data === undefined ? (
        <p role="alert" className="mt-4 text-sm" data-testid="nominee-work-error">
          {list.error instanceof ApiError && list.error.status === 403 ? t.forbidden : t.loadError}
        </p>
      ) : (
        <>
          {list.isError ? (
            <p role="alert" className="mt-4 text-sm">
              {t.refreshError}
            </p>
          ) : null}
          {items.length === 0 ? (
            <p role="status" className="mt-4 text-sm" data-testid="nominee-work-empty">
              {t.work.empty}
            </p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3" data-testid="nominee-work-list">
              {items.map((item) => {
                const audience = AUDIENCE[item.kind];
                const label = `${t.work.claim} ${item.claim_case_id.slice(0, 8).toUpperCase()}, ${labels[item.claim_state] ?? '—'}, ${t.work.since} ${formatIst(item.since)}`;
                return (
                  <li key={keyOf(item)} className="rounded border p-3 text-sm" data-testid={`nominee-work-${item.kind}-${item.claim_case_id}`}>
                    <p className="font-medium">{t.work.kinds[item.kind]}</p>
                    <p className="text-xs">{label}</p>
                    {/* ⛔ "You had a part" to somebody who is only ⛔ a panel member. */}
                    {item.not_panel ? <p className="mt-1 text-xs">{t.succession.refusal.not_trustee}</p> : item.not_yours ? <p className="mt-1 text-xs">{t.work.notYours}</p> : null}
                    {audience === 'console' ? (
                      <button
                        type="button"
                        className="mt-2 rounded border px-3 py-1"
                        aria-label={`${t.work.openConsole}: ${label}`}
                        onClick={() => void navigate({ to: '/p/$pariwarId/claims/$claimCaseId/verify', params: { pariwarId, claimCaseId: item.claim_case_id } })}
                      >
                        {t.work.openConsole}
                      </button>
                    ) : (
                      <NomineeFindingPanel pariwarId={pariwarId} claimCaseId={item.claim_case_id} audience={audience} rowLabel={label} onToggle={(isOpen) => toggle(item, isOpen)} />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {list.data?.truncated === true ? <p className="mt-2 text-xs">{t.work.truncated}</p> : null}
        </>
      )}
    </main>
  );
}
