// "People who cannot be reached" — Story 13.6a (Task 5; AC6–AC8, AC11; `2026-12-29-721` QE7 A; `2026-12-29-722` Q1 B).
//
// The people a field worker told the Trust they cannot reach. It opens on "All districts": the server reads the lines of the WORKERS whose current district is
// the chosen one, or the whole Pariwar; a District Admin who names none (or one they do not manage) is refused 403 and the page says to choose one of theirs
// (⛔ client-side role gating). Not yet answered (the default) or answered; newest first only; a page at a time. Every page read is audited by the
// server, so the list re-reads only on an officer's act (`gcTime: 0`, ⛔ focus refetch — the hooks). An answer changes nothing else, and the page says so.

import { useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import type { FieldWorkerReachCheckListStatus } from '@twt/contracts';
import { fieldWorkerReachChecksRoot, useFieldWorkerReachChecks } from '../../api/hooks.js';
import { fieldWorkerGuidance } from './derive.js';
import { DistrictPicker } from './DistrictPicker.js';
import { FieldWorkerNav } from './FieldWorkerNav.js';
import { resolveEn as t } from './i18n-en.js';
import { ReachCheckItem } from './ReachCheckItem.js';
import { useSignInRedirect } from './sign-in.js';
import { useShowMore } from './useShowMore.js';

const VIEWS: readonly FieldWorkerReachCheckListStatus[] = ['open', 'checked'];

export function ReachChecksPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const qc = useQueryClient();
  const [district, setDistrict] = useState<string | null>(null);
  const [status, setStatus] = useState<FieldWorkerReachCheckListStatus>('open');
  const checks = useFieldWorkerReachChecks(pariwarId, district, status);
  /** Said HERE, in regions mounted with the page: the answered line leaves the list on the refresh. */
  const [done, setDone] = useState<string | null>(null);
  /** Bumped with each line said: the same words a second time are a NEW node, so they are read again. */
  const [spoken, setSpoken] = useState(0);
  const [stale, setStale] = useState<string | null>(null);
  const [signInNeeded, setSignInNeeded] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const problem = checks.isError ? fieldWorkerGuidance(checks.error, 'reachChecks') : null;
  useSignInRedirect(problem?.signIn === true || signInNeeded);
  const items = checks.data?.pages.flatMap((p) => p.items) ?? [];
  const more = useShowMore(checks, `${district ?? ''}|${status}`, items.length, headingRef, t('fw.reach.moreLoaded'));
  const clear = (): void => {
    setDone(null);
    setStale(null);
    more.clearMoreLine();
  };
  /** A refresh is owed a look at the focus once the list has been DRAWN again (the browser pass: a `.then` on the refetch runs before the line is gone). */
  const lookAtFocus = useRef(false);
  const refresh = (): void => {
    lookAtFocus.current = true;
    void qc.invalidateQueries({ queryKey: fieldWorkerReachChecksRoot(pariwarId) });
  };
  // A line that is gone takes its button's focus with it — to the heading, ⛔ the body.
  useEffect(() => {
    if (!lookAtFocus.current || checks.isFetching) return;
    lookAtFocus.current = false;
    if (document.activeElement === null || document.activeElement === document.body) headingRef.current?.focus();
  }, [checks.isFetching, checks.dataUpdatedAt]);

  return (
    <section className="flex max-w-3xl flex-col gap-4 p-4" data-testid="fw-reach-page">
      <h1 ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
        {t('fw.reach.title')}
      </h1>
      <FieldWorkerNav pariwarId={pariwarId} current="reachChecks" />
      <p className="text-sm">{t('fw.reach.intro')}</p>
      <p className="text-sm font-medium" data-testid="fw-reach-help">
        {t('fw.reach.help')}
      </p>
      <p className="text-sm font-medium" data-testid="fw-reach-died">
        {t('fw.reach.died')}
      </p>
      <div role="status" data-testid="fw-reach-done">
        {done !== null && (
          <p key={spoken} className="text-sm text-status-ok-fg">
            {done}
          </p>
        )}
      </div>
      <div role="alert" data-testid="fw-reach-stale">
        {stale !== null && (
          <p key={spoken} className="text-sm text-status-fail-fg">
            {stale}
          </p>
        )}
      </div>
      <div role="status" data-testid="fw-reach-more-status">
        {more.moreLine !== null && <p className="sr-only">{more.moreLine}</p>}
      </div>

      <DistrictPicker
        pariwarId={pariwarId}
        value={district}
        allowAll
        testId="fw-reach-district"
        onChange={(d) => {
          clear();
          setDistrict(d);
        }}
      />
      <label className="flex items-center gap-2 text-sm">
        {t('fw.reach.view')}
        <select
          value={status}
          onChange={(e) => {
            clear();
            setStatus(e.target.value as FieldWorkerReachCheckListStatus);
          }}
          data-testid="fw-reach-view"
        >
          {VIEWS.map((v) => (
            <option key={v} value={v}>
              {t(`fw.reach.view.${v}`)}
            </option>
          ))}
        </select>
      </label>

      <div role="status" data-testid="fw-reach-count">
        {checks.isPending && <p className="text-sm">{t('fw.loading')}</p>}
        {checks.isSuccess && checks.data.pages.length <= 1 && (
          <p className="sr-only">{t(items.length === 0 ? 'fw.reach.shownNone' : items.length === 1 ? 'fw.reach.shownOne' : 'fw.reach.shown', { count: items.length })}</p>
        )}
      </div>
      {problem !== null && (
        // `key`: a repeat failure is a NEW node, so the alert is read again.
        <div role="alert" className="flex flex-col gap-1 text-sm text-status-fail-fg">
          <p key={checks.errorUpdatedAt} data-testid="fw-reach-error">
            {problem.text}
          </p>
          {problem.retryable === true && (
            <button
              type="button"
              className="self-start underline"
              aria-disabled={retrying}
              onClick={() => {
                if (retrying) return;
                setRetrying(true);
                headingRef.current?.focus();
                void checks.refetch().finally(() => setRetrying(false));
              }}
              data-testid="fw-reach-retry"
            >
              {t('fw.retry')}
            </button>
          )}
        </div>
      )}
      <div role="status">{retrying && <p className="sr-only">{t('fw.reach.retrying')}</p>}</div>
      {checks.isSuccess && items.length === 0 && (
        <p className="text-sm" data-testid="fw-reach-empty">
          {t('fw.reach.empty')}
        </p>
      )}
      {items.length > 0 && (
        <ul ref={more.listRef} className="flex flex-col gap-2" data-testid="fw-reach-list">
          {items.map((c) => (
            <ReachCheckItem
              key={c.check_id}
              pariwarId={pariwarId}
              check={c}
              onAnswered={(a, formOpen) => {
                clear();
                setSpoken((n) => n + 1);
                if (a.kind === 'saved') setDone(a.line);
                else setStale(a.guidance.text);
                if (a.kind === 'failed' && a.guidance.signIn === true) setSignInNeeded(true);
                if (formOpen) headingRef.current?.focus();
                refresh();
              }}
              onStale={(line) => {
                clear();
                setSpoken((n) => n + 1);
                setStale(line);
                headingRef.current?.focus(); // the words are up there, and the line is about to go
                refresh();
              }}
              onMayHaveSaved={refresh}
            />
          ))}
        </ul>
      )}
      {/* Held during ANY read, a refresh included: `fetchNextPage` would CANCEL it and keep the line the refresh was about to drop. */}
      {checks.hasNextPage && (
        <button ref={more.buttonRef} type="button" className="self-start text-sm underline" onClick={checks.isFetching ? undefined : more.showMore} aria-disabled={checks.isFetching} data-testid="fw-reach-more">
          {t('fw.reach.more')}
        </button>
      )}
    </section>
  );
}
