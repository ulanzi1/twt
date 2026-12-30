// Story 6.16a (AC1–AC4, AC11, AC12; Task 7) — the appeal page: the appeals waiting for this person, the ones waiting for somebody else, the ONE that is open, and the
// decisions one person has made. Story 6.16 built a page here that no address ever opened. The address and the search parameter are the route's
// (`routes/ClaimAppealsRoute.tsx`); everything below takes them as props.
// The menu link is shown inside a Pariwar to everybody (the session carries national grants only); the server's 403 is the gate, and the page says so in words.
// ⛔ The lists name nobody and give no reason: opening an appeal shows those, and is recorded.

import type { AppealCaseListItem } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { useAppealActing, useAppealCases } from '../../api/hooks.js';
import { AppealAudit } from './AppealAuditLookup.js';
import { FamilySentMark } from '../appeal-family/index.js';
import { AppealCase, StepSince } from './AppealCase.js';
import { appealEn as t } from './i18n-en.js';
import { appealErrorWords, stepWords } from './words.js';

export const CLAIM_NUMBER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface AppealPageProps {
  readonly pariwarId: string;
  /** The open appeal's claim (the address's `?claim=`), or `null`. */
  readonly claimCaseId: string | null;
  readonly onOpenClaim: (claimCaseId: string | null) => void;
}

export function AppealPage({ pariwarId, claimCaseId, onOpenClaim }: AppealPageProps): ReactElement {
  const mine = useAppealCases(pariwarId, 'for_you');
  const others = useAppealCases(pariwarId, 'others');
  // While an act is being sent, ⛔ another case and ⛔ Close: the case that is open is where its outcome is said.
  const acting = useAppealActing(pariwarId);
  const [notice, setNotice] = useState('');
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The control that opened the case (by test id): Close gives focus back to it.
  const returnFocusTo = useRef<string | null>(null);

  const wasOpen = useRef(claimCaseId);
  useEffect(() => {
    if (wasOpen.current !== null && claimCaseId === null) {
      const control = returnFocusTo.current === null ? null : document.querySelector<HTMLElement>(`[data-testid="${returnFocusTo.current}"]`);
      (control ?? headingRef.current)?.focus();
      returnFocusTo.current = null;
    }
    // Another claim, or none (Close, Back): the last outcome was about the one that was open.
    if (wasOpen.current !== claimCaseId) setNotice('');
    wasOpen.current = claimCaseId;
  }, [claimCaseId]);

  const refused = [mine.error, others.error].find((e): e is ApiError => e instanceof ApiError && (e.status === 403 || e.code === 'admin.display_name_missing'));
  if (refused !== undefined && mine.data === undefined && others.data === undefined) {
    return (
      <p role="alert" data-testid="claim-appeals-no-access">
        {refused.status === 403 ? t.noAccess : appealErrorWords(refused)}
      </p>
    );
  }

  const open = (claim: string, testId: string): void => {
    returnFocusTo.current = testId;
    setNotice('');
    onOpenClaim(claim);
  };
  const first = mine.data?.pages[0] ?? others.data?.pages[0];

  return (
    <main className="mx-auto flex max-w-4xl flex-col gap-4 p-4">
      <h1 ref={headingRef} tabIndex={-1} className="text-lg font-semibold">
        {t.heading}
      </h1>
      <p className="text-sm text-slate-600">{t.intro}</p>
      {first !== undefined && !first.appeal_flow_live ? (
        <p className="rounded bg-status-warn-bg p-2 text-sm" data-testid="claim-appeals-not-live">
          {t.notLive}
        </p>
      ) : null}
      {/* Always mounted, so each outcome is announced. */}
      <p role="status" className="text-sm" data-testid="claim-appeals-notice">
        {notice}
      </p>

      {claimCaseId !== null ? (
        <AppealCase
          key={claimCaseId}
          pariwarId={pariwarId}
          claimCaseId={claimCaseId}
          acting={acting}
          onClose={() => onOpenClaim(null)}
          // A new act: the last one's sentence goes, so it never stands beside this one's refusal, and the same sentence twice is said twice.
          onAct={() => setNotice('')}
          onDone={(words) => {
            // The form that was pressed is about to go: the heading takes focus, ⛔ the page body. The row it was opened from may have moved too.
            returnFocusTo.current = null;
            setNotice(words);
            headingRef.current?.focus();
          }}
        />
      ) : null}

      <AppealList part="for_you" query={mine} openClaim={claimCaseId} acting={acting} onOpen={open} />
      <AppealList part="others" query={others} openClaim={claimCaseId} acting={acting} onOpen={open} />
      <OpenByNumber acting={acting} onOpen={open} />
      {first?.may_read_decisions === true ? <AppealAudit pariwarId={pariwarId} /> : null}
    </main>
  );
}

function OpenByNumber({ acting, onOpen }: { acting: boolean; onOpen: (claim: string, testId: string) => void }): ReactElement {
  const [value, setValue] = useState('');
  const [problem, setProblem] = useState(false);
  return (
    <form
      className="flex flex-col gap-1 text-sm"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (acting) return;
        const claim = value.trim().toLowerCase();
        setProblem(!CLAIM_NUMBER.test(claim));
        if (CLAIM_NUMBER.test(claim)) onOpen(claim, 'claim-appeals-number');
      }}
    >
      <label className="flex flex-col gap-1">
        {t.byNumber.label}
        <input
          className="rounded border p-1 font-mono"
          data-testid="claim-appeals-number"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setProblem(false);
          }}
        />
      </label>
      {problem ? (
        <p role="alert" className="text-status-fail-fg" data-testid="claim-appeals-number-problem">
          {t.byNumber.invalid}
        </p>
      ) : null}
      <button type="submit" className="self-start rounded border px-3 py-1 disabled:opacity-50" data-testid="claim-appeals-number-open" disabled={acting}>
        {t.byNumber.open}
      </button>
    </form>
  );
}

function AppealList({ part, query, openClaim, acting, onOpen }: { part: 'for_you' | 'others'; query: ReturnType<typeof useAppealCases>; openClaim: string | null; acting: boolean; onOpen: (claim: string, testId: string) => void }): ReactElement {
  // A claim whose step ended between two pages comes back on the later one (it moved down the queue): the LATER row is the true one.
  const byClaim = new Map<string, AppealCaseListItem>();
  for (const item of (query.data?.pages ?? []).flatMap((p) => p.items)) {
    byClaim.delete(item.claim_case_id);
    byClaim.set(item.claim_case_id, item);
  }
  const rows = [...byClaim.values()];
  const id = `appeals-${part}`;
  return (
    <section aria-labelledby={`${id}-heading`} data-testid={id}>
      <h2 id={`${id}-heading`} className="text-base font-semibold">
        {t.list[part].heading}
      </h2>
      {query.data === undefined ? (
        query.isError ? (
          <p role="alert" data-testid={`${id}-load-error`}>
            {t.list.loadError}
          </p>
        ) : (
          <p role="status">{t.list.loading}</p>
        )
      ) : rows.length === 0 && !query.hasNextPage ? (
        <p className="text-sm opacity-70" data-testid={`${id}-empty`}>
          {t.list[part].empty}
        </p>
      ) : (
        <ul className="mt-2 flex flex-col gap-2">
          {rows.map((r) => {
            const testId = `${id}-open-${r.claim_case_id}`;
            return (
              <li key={r.claim_case_id} className="rounded border p-3 text-sm" data-testid={`${id}-row-${r.claim_case_id}`}>
                <p className="font-medium">{stepWords(r.next_step, r.panel)}</p>
                <p className="text-xs opacity-70">
                  {t.list.claim}: <code className="font-mono">{r.claim_case_id}</code>
                </p>
                <StepSince at={r.stage_entered_at} late={r.late} slaDays={r.sla_days} testId={`${id}-since-${r.claim_case_id}`} />
                <FamilySentMark at={r.family_sent_at} testId={`${id}-family-sent-${r.claim_case_id}`} />
                <button type="button" className="mt-2 rounded border px-3 py-1 text-sm disabled:opacity-50" data-testid={testId} disabled={acting || openClaim === r.claim_case_id} onClick={() => onOpen(r.claim_case_id, testId)}>
                  {t.list.open}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {query.isRefetchError && !query.isFetchNextPageError ? (
        <p role="alert" className="text-xs text-status-fail-fg" data-testid={`${id}-refresh-error`}>
          {t.list.refreshFailed}{' '}
          <button type="button" className="underline" onClick={() => void query.refetch()}>
            {t.list.retry}
          </button>
        </p>
      ) : null}
      {query.isFetchNextPageError ? (
        <p role="alert" className="text-xs text-status-fail-fg">
          {t.list.moreError}
        </p>
      ) : null}
      {query.hasNextPage ? (
        <button type="button" className="mt-2 text-sm underline" data-testid={`${id}-more`} disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage()}>
          {query.isFetchingNextPage ? t.list.loadingMore : t.list.more}
        </button>
      ) : null}
    </section>
  );
}
