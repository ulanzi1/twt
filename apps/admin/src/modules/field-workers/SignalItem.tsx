// One pattern, as the queue and the worker's panel show it — Story 13.6 (Task 5.1; AC2, AC3; I3, I5).
//
// The numbers and the thresholds in force, in fixed sentences — ⛔ a severity, a ranking or any advice (I3); the worker's CURRENT name,
// district and state; when it was noticed; and, once an officer has looked, what they found, who and when, and their note ("removed" once
// row 13-1e has scrubbed it). An OPEN pattern offers "Record what you found" (the form opens in place, keyed by the pattern). ⛔ A member:
// the drill-down link is the caller's, shown only when the server says the reader may open it (I5).

import type { FieldWorkerSignal } from '@twt/contracts';
import type { QueryClient } from '@tanstack/react-query';
import type { ReactElement, RefObject } from 'react';
import { useEffect, useRef } from 'react';

import { formatIstDate, formatIstDateTime, stateLabel, type Guidance } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { SignalReviewForm } from './SignalReviewForm.js';

export interface SignalItemProps {
  pariwarId: string;
  signal: FieldWorkerSignal;
  /** Show the worker line (the queue) — the worker's own panel leaves it out. */
  showWorker: boolean;
  reviewing: boolean;
  onReview: () => void;
  /** `formOpen` is false when the form unmounted mid-save — say the line and refresh, but do not move focus. */
  onSaved: (outcomeLabel: string, formOpen: boolean) => void;
  onStale: (line: string, formOpen: boolean) => void;
  /** A non-stale failure that arrived after the form unmounted mid-save: say the line, sign in if asked, ask the list again. */
  onFailed: (guidance: Guidance) => void;
  /** `mayHaveCommitted`: the officer cancelled after a retryable failure — the first attempt may have been recorded, so the list is asked again. */
  onCancel: (mayHaveCommitted: boolean) => void;
}

/**
 * Cancel after a retryable failure: the first attempt may have been recorded, so the list is asked again (`root` names every list of the
 * Pariwar's patterns). If the pattern is gone once that read settles (the "not yet looked at" list no longer has it), the button the officer
 * was on unmounted with it — focus goes to the heading, the same rule as a save (⛔ the body). Only when focus was on that pattern or lost: an
 * officer who has moved to another control keeps it.
 */
export function refreshThenFocusHeadingIfGone(qc: QueryClient, root: readonly unknown[], signalId: string, headingRef: RefObject<HTMLElement | null>): void {
  void qc.invalidateQueries({ queryKey: root }).then(() => {
    const listed = qc
      .getQueriesData<{ pages?: ReadonlyArray<{ items: ReadonlyArray<{ signal_id: string }> }> }>({ queryKey: root, type: 'active' })
      .some(([, data]) => data?.pages?.some((p) => p.items.some((i) => i.signal_id === signalId)) === true);
    if (listed) return;
    const active = document.activeElement;
    const onThePattern = active instanceof Element && active.closest('[data-signal-id]')?.getAttribute('data-signal-id') === signalId;
    if (active === null || active === document.body || onThePattern) headingRef.current?.focus();
  });
}

/** The numbers sentence of a pattern (fixed copy — I3). */
export function signalNumbers(s: FieldWorkerSignal): string {
  const window = { from: formatIstDateTime(s.window_from), to: formatIstDateTime(s.window_to) };
  return s.kind === 'few_identity_checked'
    ? t('fw.signals.numbers.few_identity_checked', { observed: s.observed, checked: s.checked ?? 0, ...window })
    : t('fw.signals.numbers.many_signups', { observed: s.observed, ...window });
}

/** The threshold sentence (the values in force when it was noticed). */
export function signalThreshold(s: FieldWorkerSignal): string {
  return s.kind === 'few_identity_checked'
    ? t('fw.signals.threshold.few_identity_checked', { count: s.threshold.count, percent: s.threshold.percent ?? 0 })
    : t('fw.signals.threshold.many_signups', { count: s.threshold.count });
}

export function SignalItem({ pariwarId, signal: s, showWorker, reviewing, onReview, onSaved, onStale, onFailed, onCancel }: SignalItemProps): ReactElement {
  const openRef = useRef<HTMLButtonElement>(null);
  /** Cancel closes the form: focus goes back to the button that opened it, never to the body (family 13 (d)). */
  const refocusOpen = useRef(false);
  useEffect(() => {
    if (!reviewing && refocusOpen.current) {
      refocusOpen.current = false;
      openRef.current?.focus();
    }
  }, [reviewing]);
  return (
    // `tabIndex={-1}`: "Show more" moves focus to the first newly loaded pattern when its own button goes away with the last page.
    <li tabIndex={-1} className="flex flex-col gap-1 rounded border p-2 text-sm" data-testid="fw-signal-item" data-signal-id={s.signal_id}>
      <p className="font-medium" data-testid="fw-signal-kind">
        {t(`fw.signals.kind.${s.kind}`)}
      </p>
      {showWorker && (
        <p data-testid="fw-signal-worker">{t('fw.signals.worker', { name: s.field_worker_name, district: s.district, state: stateLabel(s.field_worker_state) })}</p>
      )}
      <p data-testid="fw-signal-numbers">{signalNumbers(s)}</p>
      <p className="text-xs" data-testid="fw-signal-threshold">
        {signalThreshold(s)}
      </p>
      <p className="text-xs">
        {t('fw.signals.noticed', { date: formatIstDate(s.opened_at) })} · <span data-testid="fw-signal-status">{t(`fw.signals.status.${s.status}`)}</span>
      </p>
      {s.review !== null && (
        <div className="flex flex-col gap-1 border-l-2 pl-2" data-testid="fw-signal-review">
          <p>{t('fw.signals.recorded', { outcome: t(`fw.signals.outcome.${s.review.outcome}`), by: s.review.reviewed_by_display, date: formatIstDate(s.review.reviewed_at) })}</p>
          {s.review.context !== null && <p>{t('fw.signals.recordedContext', { context: t(`fw.signals.context.${s.review.context}`) })}</p>}
          {s.review.note === null ? (
            <p className="italic" data-testid="fw-signal-note-removed">
              {t('fw.signals.noteRemoved')}
            </p>
          ) : (
            <p className="whitespace-pre-wrap" data-testid="fw-signal-note-text">
              {s.review.note}
            </p>
          )}
        </div>
      )}
      {s.status === 'open' && !reviewing && (
        <button ref={openRef} type="button" className="self-start underline" onClick={onReview} data-testid="fw-signal-review-open">
          {t('fw.signals.review.open')}
        </button>
      )}
      {s.status === 'open' && reviewing && (
        <SignalReviewForm
          key={s.signal_id}
          pariwarId={pariwarId}
          fieldWorkerId={s.field_worker_id}
          signalId={s.signal_id}
          onSaved={onSaved}
          onStale={onStale}
          onFailed={onFailed}
          onCancel={(mayHaveCommitted) => {
            refocusOpen.current = true;
            onCancel(mayHaveCommitted);
          }}
        />
      )}
    </li>
  );
}
