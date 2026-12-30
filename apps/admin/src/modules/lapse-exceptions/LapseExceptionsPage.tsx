// Story 6.39c (AC10; Task 5.3) — the trustees' page: the cases waiting for a decision, the cases decided, and the ONE that is open.
// The navigation link is shown inside a Pariwar to everybody (the session carries national grants only); the server's 403 is the gate, and the page says so in words.
// ⛔ The lists name nobody and give no reason: opening a case shows those, and is recorded.

import type { LapseExceptionListResponse } from '@twt/contracts';
import { useNavigate, useParams } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { useLapseCases, useSession } from '../../api/hooks.js';
import { appealFamilyEn } from '../appeal-family/i18n-en.js';
import { day } from '../appeal-family/words.js';
import { LapseCase } from './LapseCase.js';
import { lapseExceptionsEn as t } from './i18n-en.js';
import { when } from './when.js';

export function LapseExceptionsRoute(): ReactElement {
  const session = useSession();
  const navigate = useNavigate();
  const { pariwarId } = useParams({ strict: false }) as { pariwarId?: string };
  useEffect(() => {
    if (session.isError) void navigate({ to: '/login' });
  }, [session.isError, navigate]);
  if (session.isLoading) return <p role="status">Checking your session…</p>;
  if (session.isError) return <p role="status">Redirecting to sign in…</p>;
  if (!pariwarId) return <p role="alert">{t.missingPariwar}</p>;
  return <LapseExceptionsPage key={pariwarId} pariwarId={pariwarId} />;
}

export function LapseExceptionsPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const waiting = useLapseCases(pariwarId, 'waiting');
  const decided = useLapseCases(pariwarId, 'decided');
  const [openClaim, setOpenClaim] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The button that opened the case (by test id): Close gives focus back to it.
  const returnFocusTo = useRef<string | null>(null);

  useEffect(() => {
    if (openClaim !== null || returnFocusTo.current === null) return;
    const button = document.querySelector<HTMLElement>(`[data-testid="${returnFocusTo.current}"]`);
    (button ?? headingRef.current)?.focus();
    returnFocusTo.current = null;
  }, [openClaim]);

  if ([waiting.error, decided.error].some((e) => e instanceof ApiError && e.status === 403)) {
    return (
      <p role="alert" data-testid="lapse-exceptions-no-access">
        {t.noAccess}
      </p>
    );
  }

  const open = (claimCaseId: string, testId: string): void => {
    returnFocusTo.current = testId;
    setNotice('');
    setOpenClaim(claimCaseId);
  };

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
      <h1 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
        {t.heading}
      </h1>
      <p className="text-sm text-slate-600">{t.intro}</p>
      {/* Always mounted, so each outcome is announced. */}
      <p role="status" className="text-sm" data-testid="lapse-exceptions-notice">
        {notice}
      </p>

      {openClaim !== null ? (
        <LapseCase
          key={openClaim}
          pariwarId={pariwarId}
          claimCaseId={openClaim}
          onClose={() => {
            // After a decision there is no button to go back to: the heading takes focus, ⛔ the page body.
            if (returnFocusTo.current === null) headingRef.current?.focus();
            setOpenClaim(null);
          }}
          onDecided={(words) => {
            returnFocusTo.current = null;
            setNotice(words);
            headingRef.current?.focus();
          }}
        />
      ) : null}

      <CaseList
        id="waiting"
        heading={t.waiting.heading}
        empty={t.waiting.empty}
        query={waiting}
        rows={(waiting.data?.pages ?? []).flatMap((p: LapseExceptionListResponse) => p.waiting ?? []).map((w) => ({
          key: w.claim_case_id,
          claimCaseId: w.claim_case_id,
          title: t.waiting.way[w.way],
          lines: [t.waiting.outcome[w.lapse_outcome], t.waiting.since(when(w.waiting_since)), ...(w.family_sent_at === null ? [] : [appealFamilyEn.sentOn(day(w.family_sent_at))])],
          action: t.waiting.open,
        }))}
        openClaim={openClaim}
        onOpen={open}
      />
      <CaseList
        id="decided"
        heading={t.decided.heading}
        empty={t.decided.empty}
        query={decided}
        rows={(decided.data?.pages ?? []).flatMap((p: LapseExceptionListResponse) => p.decided ?? []).map((d) => ({
          key: d.exception_id,
          claimCaseId: d.claim_case_id,
          title: t.decision[d.decision],
          lines: [t.decided.by(d.decided_by_display, when(d.decided_at))],
          action: t.decided.open,
        }))}
        openClaim={openClaim}
        onOpen={open}
      />
    </main>
  );
}

interface CaseRow {
  readonly key: string;
  readonly claimCaseId: string;
  readonly title: string;
  readonly lines: readonly string[];
  readonly action: string;
}

function CaseList({
  id,
  heading,
  empty,
  query,
  rows,
  openClaim,
  onOpen,
}: {
  id: 'waiting' | 'decided';
  heading: string;
  empty: string;
  query: ReturnType<typeof useLapseCases>;
  rows: readonly CaseRow[];
  openClaim: string | null;
  onOpen: (claimCaseId: string, testId: string) => void;
}): ReactElement {
  return (
    <section aria-labelledby={`lapse-${id}-heading`} data-testid={`lapse-${id}`}>
      <h2 id={`lapse-${id}-heading`} className="text-base font-semibold">
        {heading}
      </h2>
      {query.data === undefined ? (
        query.isError ? (
          <p role="alert" data-testid={`lapse-${id}-load-error`}>
            {t.loadError}
          </p>
        ) : (
          <p role="status">{t.loading}</p>
        )
      ) : rows.length === 0 && !query.hasNextPage ? (
        <p className="text-sm opacity-70" data-testid={`lapse-${id}-empty`}>
          {empty}
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {rows.map((r) => {
            const testId = `lapse-${id}-open-${r.key}`;
            return (
              <li key={r.key} className="rounded border p-3 text-sm">
                <p className="font-medium">{r.title}</p>
                <p className="text-xs opacity-70">
                  {t.claim}: <code className="font-mono">{r.claimCaseId}</code>
                </p>
                {r.lines.map((line) => (
                  <p key={line} className="text-xs">
                    {line}
                  </p>
                ))}
                <button
                  type="button"
                  className="mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50"
                  data-testid={testId}
                  disabled={openClaim === r.claimCaseId}
                  onClick={() => onOpen(r.claimCaseId, testId)}
                >
                  {r.action}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {query.isRefetchError && !query.isFetchNextPageError ? (
        <p role="alert" className="text-xs text-status-fail-fg" data-testid={`lapse-${id}-refresh-error`}>
          {t.listRefreshFailed}{' '}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            {t.listRetry}
          </button>
        </p>
      ) : null}
      {query.isFetchNextPageError ? (
        <p role="alert" className="text-xs text-status-fail-fg">
          {t.moreError}
        </p>
      ) : null}
      {query.hasNextPage ? (
        <button type="button" className="mt-2 text-sm underline" data-testid={`lapse-${id}-more`} disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {query.isFetchingNextPage ? t.loadingMore : t.more}
        </button>
      ) : null}
    </section>
  );
}
