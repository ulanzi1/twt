// The Sahyog totals strip — Story 11b.7 (Task 7; AC3, AC8, AC9; DL5, DL6). Decision `2026-12-19-614`.
//
// The FIRST render of `@twt/ui`'s stat-card-strip presenter: the Pariwar's drives, live drives,
// members with a confirmed contribution and confirmed amount, at the top of the Reconciliation
// review page. Admin only; ⛔ no public or member surface renders these figures.
//
// ── State precedence (AC8; first match wins) ────────────────────────────────────────────────────
//   (1) a 403 / 404 `ApiError` → render NOTHING. Both are denials, ⛔ not load failures, and the host
//       page's queue already says what went wrong.
//   (2) `isError` → the one error line and ⛔ no numbers (⛔ no cached values, even if present).
//   (3) `isPending` → skeleton values (⛔ never a `0`).
//       Paused reads also show a connection hint; retained figures are explicitly earlier totals.
//   (4) data + `isFetching` → the last values, plus the updating hint in the ALWAYS-mounted status
//       region (a region inserted together with its text is usually not announced).
//   (5) data → the values; an `unavailable` figure renders the generic unavailable value + its note.
//
// ⛔ Formatting happens HERE only (the presenter formats nothing): counts via `formatCount`, the
// whole-rupee amount via `₹ ` + `formatCount` — Latin numerals, Indian grouping (UX-DR73) — and the
// instant via `formatIst`. ⛔ No multiplication here: the amount arrives finished from the server.
// ⛔ What the strip must never show is listed by reference: 11b.1 (a)–(e); `-190` cl.7(b)/(c), cl.8.

import { formatCount } from '@twt/i18n';
import {
  STAT_CARD_STRIP_KEYS,
  deriveStatCardStripViewModel,
  type StatCardInput,
  type StatCardValue,
} from '@twt/ui';
import { useId, type ReactElement } from 'react';

import { ApiError } from '../../api/client.js';
import { useSahyogTotals } from '../../api/hooks.js';
import { formatIst } from '../correction-chase/ist.js';
import { resolveEn } from './i18n-en.js';
import { SAHYOG_TOTALS_KEYS } from './keys.js';

type Totals = NonNullable<ReturnType<typeof useSahyogTotals>['data']>;

/** The four cards, in order. ⚠ The labels are known before the data, so the skeleton shows them. */
const CARD_ORDER = [
  { id: 'drives', labelKey: SAHYOG_TOTALS_KEYS.drives },
  { id: 'live-drives', labelKey: SAHYOG_TOTALS_KEYS.liveDrives },
  { id: 'members', labelKey: SAHYOG_TOTALS_KEYS.members },
  { id: 'amount', labelKey: SAHYOG_TOTALS_KEYS.amount },
] as const;

function cardsFrom(data: Totals): StatCardInput[] {
  const unavailable: StatCardValue = {
    kind: 'unavailable',
    noteKey: SAHYOG_TOTALS_KEYS.unavailableNote,
  };
  const c = data.contributions;
  const values: Record<(typeof CARD_ORDER)[number]['id'], StatCardValue> = {
    drives: { kind: 'count', n: data.drives },
    'live-drives': { kind: 'count', n: data.liveDrives },
    members: c.kind === 'counted' ? { kind: 'count', n: c.membersWithConfirmed } : unavailable,
    amount: c.kind === 'counted' ? { kind: 'inr', amount: c.confirmedAmountInr } : unavailable,
  };
  return CARD_ORDER.map((card) => ({ ...card, value: values[card.id] }));
}

function valueText(value: StatCardValue, unavailableValueKey: string): string {
  switch (value.kind) {
    case 'count':
      return formatCount(value.n);
    case 'inr':
      // The presenter guarantees whole, safe-integer rupees. Group them directly: the fractional
      // currency formatter scales by 100, which cannot represent this aggregate's entire range.
      return `₹ ${formatCount(value.amount)}`;
    case 'unavailable':
      return resolveEn(unavailableValueKey);
  }
}

const DL_CLASS = 'mt-2 grid grid-cols-2 md:grid-cols-4 md:divide-x divide-rule-hairline';
const CARD_CLASS = 'px-3 py-2';
const LABEL_CLASS = 'text-xs uppercase text-slate-500';
const VALUE_CLASS = 'font-numeric-tabular tabular-nums text-lg';
/** The unavailable phrase is words, ⛔ not a figure — body text, so it does not wrap like a large numeral. */
const UNAVAILABLE_VALUE_CLASS = 'text-sm font-medium';

export function SahyogTotalsStrip({ pariwarId }: { pariwarId: string }): ReactElement | null {
  const totals = useSahyogTotals(pariwarId);
  const headingId = useId();

  // (1) A denial renders nothing.
  if (
    totals.isError &&
    totals.error instanceof ApiError &&
    (totals.error.status === 403 || totals.error.status === 404)
  ) {
    return null;
  }

  let statusText = '';
  if (!totals.isError) {
    if (totals.fetchStatus === 'paused') {
      statusText = resolveEn(
        totals.data === undefined ? SAHYOG_TOTALS_KEYS.offline : SAHYOG_TOTALS_KEYS.offlineWithData,
      );
    } else if (totals.data !== undefined && totals.isFetching) {
      statusText = resolveEn(STAT_CARD_STRIP_KEYS.updating);
    }
  }

  let body: ReactElement;
  if (totals.isError) {
    // (2) The one error line — ⛔ no numbers.
    body = (
      <p role="alert" className="mt-2 text-sm" data-testid="sahyog-totals-error">
        {resolveEn(STAT_CARD_STRIP_KEYS.error)}
      </p>
    );
  } else if (totals.data === undefined) {
    // (3) Pending — skeleton values, ⛔ never a 0.
    body = (
      <dl className={DL_CLASS} aria-busy="true">
        {CARD_ORDER.map((card) => (
          <div key={card.id} className={CARD_CLASS}>
            <dt className={LABEL_CLASS}>{resolveEn(card.labelKey)}</dt>
            <dd className={VALUE_CLASS} data-testid={`sahyog-totals-value-${card.id}`}>
              <span
                aria-hidden="true"
                className="inline-block h-5 w-16 animate-pulse rounded bg-slate-200"
                data-testid="sahyog-totals-skeleton"
              />
            </dd>
          </div>
        ))}
      </dl>
    );
  } else {
    // (4)/(5) Values (the last ones while a refetch is in flight).
    const vm = deriveStatCardStripViewModel({
      headingKey: SAHYOG_TOTALS_KEYS.heading,
      cards: cardsFrom(totals.data),
      asOf: totals.data.asOf,
    });
    body = (
      <>
        <dl className={DL_CLASS}>
          {vm.cards.map((card) => (
            <div key={card.id} className={CARD_CLASS}>
              <dt className={LABEL_CLASS}>{resolveEn(card.labelKey)}</dt>
              <dd
                className={card.value.kind === 'unavailable' ? UNAVAILABLE_VALUE_CLASS : VALUE_CLASS}
                data-testid={`sahyog-totals-value-${card.id}`}
              >
                {valueText(card.value, vm.unavailableValueKey)}
              </dd>
              {card.value.kind === 'unavailable' ? (
                <dd className="text-xs text-slate-500" data-testid={`sahyog-totals-note-${card.id}`}>
                  {resolveEn(card.value.noteKey)}
                </dd>
              ) : null}
            </div>
          ))}
        </dl>
        <p className="mt-1 text-xs text-slate-500" data-testid="sahyog-totals-counted-at">
          {resolveEn(vm.timestampKey, { time: formatIst(vm.asOf) })}
        </p>
      </>
    );
  }

  return (
    <section
      aria-labelledby={headingId}
      className="rounded border border-rule-hairline p-3"
      data-testid="sahyog-totals"
    >
      <h2 id={headingId} className="text-sm font-semibold">
        {resolveEn(SAHYOG_TOTALS_KEYS.heading)}
      </h2>
      {body}
      {/* ALWAYS mounted (the ModuleDetailPage precedent): connection and updating hints. */}
      <p
        role="status"
        aria-live="polite"
        className="text-xs text-slate-500"
        data-testid="sahyog-totals-updating"
      >
        {statusText}
      </p>
    </section>
  );
}
