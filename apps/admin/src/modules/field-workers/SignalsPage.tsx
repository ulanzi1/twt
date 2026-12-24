// "Patterns to check" — Story 13.6 (Task 5.1; AC2, AC3; QE5 A, QE10 A; I3; TR6).
//
// The officers' queue of patterns the hourly sweep noticed in how workers' codes are used. It opens on a `DistrictPicker` (the Appeals
// page's shape — "All districts" for a Pariwar-level reader): the server reads the WORKERS whose CURRENT district is the chosen one, or the
// whole Pariwar; a District Admin who chooses "All districts" (or a district they do not manage) is refused 403 and the page says to
// choose one of theirs (the list gate — TR6; ⛔ client-side role gating). A status filter (not yet looked at — the default —, looked at,
// all), newest first ONLY (I3 — ⛔ a sort by anything else, ⛔ a severity), a page at a time ("Show more"). Each pattern shows its numbers
// and, while open, "Record what you found" (`SignalReviewForm`). The help line is on top. Every page read is audited by the server, so
// the list re-reads only on an officer's act (`gcTime: 0`, ⛔ focus refetch — the hooks).

import { useQueryClient } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useRef, useState } from 'react';

import type { FieldWorkerSignalStatusFilter } from '../../api/client.js';
import { fieldWorkerSignalsRoot, useFieldWorkerSignals } from '../../api/hooks.js';
import { DistrictPicker } from './DistrictPicker.js';
import { FieldWorkerNav } from './FieldWorkerNav.js';
import { fieldWorkerGuidance } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { refreshThenFocusHeadingIfGone, SignalItem } from './SignalItem.js';
import { useSignInRedirect } from './sign-in.js';
import { useShowMore } from './useShowMore.js';

const FILTERS: readonly FieldWorkerSignalStatusFilter[] = ['open', 'reviewed', 'all'];

export function SignalsPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const qc = useQueryClient();
  const [district, setDistrict] = useState<string | null>(null);
  const [status, setStatus] = useState<FieldWorkerSignalStatusFilter>('open');
  const signals = useFieldWorkerSignals(pariwarId, district, status);
  const [reviewing, setReviewing] = useState<string | null>(null);
  /** Said HERE, in regions mounted with the page: the saved pattern leaves the "not yet looked at" list on the refresh. */
  const [outcome, setOutcome] = useState<string | null>(null);
  const [stale, setStale] = useState<string | null>(null);
  /** A failed save that arrived after the form was gone said 401: go to sign-in (the form's own redirect went with it). */
  const [signInNeeded, setSignInNeeded] = useState(false);
  /** The read's retry is in flight: held (`aria-disabled`) and said ("Trying again.") so a repeat failure is heard. */
  const [retrying, setRetrying] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const problem = signals.isError ? fieldWorkerGuidance(signals.error, 'signals') : null;
  useSignInRedirect(problem?.signIn === true || signInNeeded);
  const items = signals.data?.pages.flatMap((p) => p.items) ?? [];
  // "More patterns shown." — into a polite region mounted with the page, EMPTY; only for the list the officer asked about (the district and
  // the filter name it) and only when the page added a pattern. Focus: the button is held, not disabled; on the last page it moves on.
  const more = useShowMore(signals, `${district ?? ''}|${status}`, items.length, headingRef);
  const changeView = (): void => {
    setReviewing(null);
    setOutcome(null);
    setStale(null);
    more.clearMoreLine();
  };
  const refresh = (): void => {
    void qc.invalidateQueries({ queryKey: fieldWorkerSignalsRoot(pariwarId) });
  };

  return (
    <section className="flex max-w-3xl flex-col gap-4 p-4" data-testid="fw-signals-page">
      <h1 ref={headingRef} tabIndex={-1} className="text-xl font-semibold outline-none">
        {t('fw.signals.title')}
      </h1>
      <FieldWorkerNav pariwarId={pariwarId} current="signals" />
      <p className="text-sm font-medium" data-testid="fw-signals-help">
        {t('fw.signals.help')}
      </p>
      <p className="text-sm">{t('fw.signals.intro')}</p>
      <div role="status" data-testid="fw-signals-outcome">
        {outcome !== null && <p className="text-sm text-status-ok-fg">{outcome}</p>}
      </div>
      <div role="alert" data-testid="fw-signals-stale">
        {stale !== null && <p className="text-sm text-status-fail-fg">{stale}</p>}
      </div>
      <div role="status" data-testid="fw-signals-more-status">
        {more.moreLine !== null && <p className="sr-only">{more.moreLine}</p>}
      </div>

      <DistrictPicker
        pariwarId={pariwarId}
        value={district}
        allowAll
        testId="fw-signals-district"
        onChange={(d) => {
          changeView();
          setDistrict(d);
        }}
      />
      <label className="flex items-center gap-2 text-sm">
        {t('fw.signals.filter')}
        <select
          value={status}
          onChange={(e) => {
            changeView();
            setStatus(e.target.value as FieldWorkerSignalStatusFilter);
          }}
          data-testid="fw-signals-filter"
        >
          {FILTERS.map((f) => (
            <option key={f} value={f}>
              {t(`fw.signals.filter.${f}`)}
            </option>
          ))}
        </select>
      </label>

      <div role="status" data-testid="fw-signals-count">
        {signals.isPending && <p className="text-sm">{t('fw.loading')}</p>}
        {signals.isSuccess && signals.data.pages.length <= 1 && (
          <p className="sr-only">{t(items.length === 0 ? 'fw.signals.recordsNone' : items.length === 1 ? 'fw.signals.recordsOne' : 'fw.signals.recordsLoaded', { count: items.length })}</p>
        )}
      </div>
      {problem !== null && (
        // `key`: a repeat failure is a NEW node, so the alert is read again.
        <div role="alert" className="flex flex-col gap-1 text-sm text-status-fail-fg">
          <p key={signals.errorUpdatedAt} data-testid="fw-signals-error">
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
                void signals.refetch().finally(() => setRetrying(false));
              }}
              data-testid="fw-signals-retry"
            >
              {t('fw.retry')}
            </button>
          )}
        </div>
      )}
      <div role="status" data-testid="fw-signals-retry-status">
        {retrying && <p className="sr-only">{t('fw.signals.retrying')}</p>}
      </div>
      {signals.isSuccess && items.length === 0 && (
        <p className="text-sm" data-testid="fw-signals-empty">
          {t('fw.signals.empty')}
        </p>
      )}
      {items.length > 0 && (
        <ul ref={more.listRef} className="flex flex-col gap-2" data-testid="fw-signals-list">
          {items.map((s) => (
            <SignalItem
              key={s.signal_id}
              pariwarId={pariwarId}
              signal={s}
              showWorker
              reviewing={reviewing === s.signal_id}
              onReview={() => {
                setOutcome(null);
                setStale(null);
                setReviewing(s.signal_id);
              }}
              // Called also when the form unmounted mid-save (a district or filter change): the review IS recorded, so the line is said and the
              // list asked again; `formOpen` false ⇒ the officer is already elsewhere — ⛔ move focus, ⛔ close a DIFFERENT pattern's form.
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
              // A failed save that arrived after the form unmounted (a district or filter change): the form cannot show it, so the page says it.
              onFailed={(g) => {
                if (g.signIn === true) setSignInNeeded(true);
                setStale(g.text);
                refresh();
              }}
              // The list is asked again; if the pattern left it, the button focus returned to went too — to the heading, as a save does.
              onCancel={(mayHaveCommitted) => {
                setReviewing(null);
                if (mayHaveCommitted) refreshThenFocusHeadingIfGone(qc, fieldWorkerSignalsRoot(pariwarId), s.signal_id, headingRef);
              }}
            />
          ))}
        </ul>
      )}
      {signals.hasNextPage && (
        <button
          ref={more.buttonRef}
          type="button"
          className="self-start text-sm underline"
          onClick={more.showMore}
          aria-disabled={signals.isFetchingNextPage}
          data-testid="fw-signals-more"
        >
          {t('fw.signals.more')}
        </button>
      )}
    </section>
  );
}
