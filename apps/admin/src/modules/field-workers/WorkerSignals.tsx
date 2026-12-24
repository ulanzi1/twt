// A worker's patterns to check, on the worker's page beside the appeals — Story 13.6 (Task 5.1; AC3; I3, I5).
//
// The server decides who reads this (`field_worker.read_signals` at the worker's CURRENT district): a 403 hides nothing it did not
// already refuse — the panel says the line. Every pattern of the worker, newest first, open and looked-at alike, with the help line. An
// open one offers "Record what you found"; the outcome line is said HERE, in a status region mounted with the panel, because the saved
// pattern's form unmounts with the refresh (the 2026-11-17 "never seen" lesson). "Members this worker brought in" is linked only when the
// server says the reader may open it (`opens_member_lines` — I5). ⛔ An act on the worker here: Suspend and End stay in `WorkerActions`,
// unchanged after a review (AC3).

import { useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useRef, useState } from 'react';

import { fieldWorkerSignalsRoot, useFieldWorkerSignalsOf } from '../../api/hooks.js';
import { fieldWorkerGuidance } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { SignalItem } from './SignalItem.js';
import { useSignInRedirect } from './sign-in.js';

export function WorkerSignals({ pariwarId, fieldWorkerId }: { pariwarId: string; fieldWorkerId: string }): ReactElement {
  const qc = useQueryClient();
  const signals = useFieldWorkerSignalsOf(pariwarId, fieldWorkerId);
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<string | null>(null);
  const [stale, setStale] = useState<string | null>(null);
  /** "More patterns shown." — said into a polite region mounted with the panel, EMPTY, after "Show more" has loaded another page. */
  const [moreLine, setMoreLine] = useState<string | null>(null);
  /** After a save or a stale refusal the form is gone: focus goes here (the panel's heading), never to the body. */
  const headingRef = useRef<HTMLHeadingElement>(null);
  // No district picker here: a 403 is the worker's own district (its own sentence, ⛔ the queue's "choose a district").
  const problem = signals.isError ? fieldWorkerGuidance(signals.error, 'signalPanel') : null;
  useSignInRedirect(problem?.signIn === true);
  const items = signals.data?.pages.flatMap((p) => p.items) ?? [];
  const opensMembers = signals.data?.pages[0]?.opens_member_lines === true;
  const showMore = (): void => {
    setMoreLine(null);
    void signals.fetchNextPage().then((r) => {
      if (!r.isError) setMoreLine(t('fw.signals.moreLoaded'));
    });
  };
  const refresh = (): void => {
    void qc.invalidateQueries({ queryKey: fieldWorkerSignalsRoot(pariwarId) });
  };

  return (
    <section className="flex flex-col gap-2" aria-labelledby={`fw-signals-panel-${fieldWorkerId}`} data-testid="fw-worker-signals">
      <h3 ref={headingRef} tabIndex={-1} id={`fw-signals-panel-${fieldWorkerId}`} className="font-semibold outline-none">
        {t('fw.signals.panel.title')}
      </h3>
      <p className="text-sm" data-testid="fw-worker-signals-help">
        {t('fw.signals.help')}
      </p>
      <div role="status" data-testid="fw-worker-signals-outcome">
        {outcome !== null && <p className="text-sm text-status-ok-fg">{outcome}</p>}
      </div>
      <div role="alert" data-testid="fw-worker-signals-stale">
        {stale !== null && <p className="text-sm text-status-fail-fg">{stale}</p>}
      </div>
      <div role="status" data-testid="fw-worker-signals-more-status">
        {moreLine !== null && <p className="sr-only">{moreLine}</p>}
      </div>
      {signals.isPending && <p className="text-sm">{t('fw.loading')}</p>}
      {problem !== null && (
        <div role="alert" className="flex flex-col gap-1 text-sm text-status-fail-fg">
          <p data-testid="fw-worker-signals-error">{problem.text}</p>
          {problem.retryable === true && (
            <button
              type="button"
              className="self-start underline"
              onClick={() => {
                headingRef.current?.focus();
                void signals.refetch();
              }}
              data-testid="fw-worker-signals-retry"
            >
              {t('fw.retry')}
            </button>
          )}
        </div>
      )}
      {signals.isSuccess && items.length === 0 && (
        <p className="text-sm" data-testid="fw-worker-signals-none">
          {t('fw.signals.panel.none')}
        </p>
      )}
      {items.length > 0 && (
        <ul className="flex flex-col gap-2" data-testid="fw-worker-signals-list">
          {items.map((s) => (
            <SignalItem
              key={s.signal_id}
              pariwarId={pariwarId}
              signal={s}
              showWorker={false}
              reviewing={reviewing === s.signal_id}
              onReview={() => {
                setOutcome(null);
                setStale(null);
                setReviewing(s.signal_id);
              }}
              // Called also when the form unmounted mid-save (the worker's page closed): the review IS recorded, so the cache is refreshed;
              // `formOpen` false ⇒ ⛔ move focus, ⛔ close a DIFFERENT pattern's form.
              onSaved={(label, formOpen) => {
                setReviewing((cur) => (cur === s.signal_id ? null : cur));
                setOutcome(t('fw.signals.review.done', { outcome: label }));
                if (formOpen) headingRef.current?.focus();
                refresh();
              }}
              onStale={(line, formOpen) => {
                setReviewing((cur) => (cur === s.signal_id ? null : cur));
                setStale(line);
                if (formOpen) headingRef.current?.focus();
                refresh();
              }}
              onCancel={() => setReviewing(null)}
            />
          ))}
        </ul>
      )}
      {signals.hasNextPage && (
        <button type="button" className="self-start text-sm underline" onClick={showMore} disabled={signals.isFetchingNextPage} data-testid="fw-worker-signals-more">
          {t('fw.signals.more')}
        </button>
      )}
      {opensMembers && (
        <Link
          to="/p/$pariwarId/field-workers/$fieldWorkerId/brought-in"
          params={{ pariwarId, fieldWorkerId }}
          className="self-start text-sm underline"
          data-testid="fw-worker-signals-members"
        >
          {t('fw.signals.members')}
        </Link>
      )}
    </section>
  );
}
