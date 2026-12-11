// "Members brought in" — Story 13.4 (Task 6.2; AC9; RP4, RP5; decisions `2026-12-10-576` QE1 B / QE3 / QE8, `2026-12-10-578` Q1 A).
//
// The page OPENS ON A CHOICE (RP5): "Whole Pariwar", or one district through the shared `DistrictPicker` (its `districts_truncated`
// exact-text field included; ⛔ `allowAll` — its "All districts" also means `null`, which here means "nothing chosen yet"). The choice is
// THREE-way — unchosen / the whole Pariwar / a district — and NOTHING loads until one is made, so a District Admin's visit writes no
// denial. A District Admin who chooses the whole Pariwar or another district gets the server's 403, said as "Choose your own district".
// Then: the Pariwar totals (the whole-Pariwar view only), a row per district, and the workers with "Load more". Totals and district rows
// come from the FIRST page only (later pages carry none). Two shares per row, whole percentages rounded DOWN. Counts only — ⛔ money (no
// rate is ruled). The links to a worker's members and the flags section render ONLY when the server said this officer may open member
// lines (`opens_member_lines` — RP4); the server stays the boundary.
// Every read is an audit line: the hooks never refetch on focus or reconnect, and nothing is kept after the page goes (`gcTime: 0`).

import type { FieldWorkerBroughtInCounts, FieldWorkerBroughtInSummary } from '@twt/contracts';
import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useRef, useState } from 'react';

import { type BroughtInChoice, useFieldWorkerAllocationFlags, useFieldWorkersBroughtIn } from '../../api/hooks.js';
import { DistrictPicker } from './DistrictPicker.js';
import { FieldWorkerNav } from './FieldWorkerNav.js';
import { wholeSharePct } from './brought-in-derive.js';
import { fieldWorkerGuidance, formatIstDateTime, needsSignIn, stateLabel } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { useSignInRedirect } from './sign-in.js';

/** The count columns, in order (the "Names" labels). */
const COLUMNS: ReadonlyArray<readonly [keyof FieldWorkerBroughtInCounts, string]> = [
  ['used_code', 'fw.broughtIn.usedCode'],
  ['joined', 'fw.broughtIn.joined'],
  ['joined_identity_checked', 'fw.broughtIn.identityChecked'],
  ['fee_within_30_days', 'fw.broughtIn.feeWithin'],
  ['joined_first_contribution', 'fw.broughtIn.firstContribution'],
  ['meets_all', 'fw.broughtIn.meetsAll'],
  ['can_still_meet', 'fw.broughtIn.canStillMeet'],
  ['can_no_longer_meet', 'fw.broughtIn.canNoLongerMeet'],
];

function CountHeaders(): ReactElement {
  return (
    <>
      {COLUMNS.map(([k, label]) => (
        <th key={k} scope="col" className="px-2 py-1 text-right font-medium">
          {t(label)}
        </th>
      ))}
      <th scope="col" className="px-2 py-1 text-right font-medium">
        {t('fw.broughtIn.joinedRate')}
      </th>
      <th scope="col" className="px-2 py-1 text-right font-medium">
        {t('fw.broughtIn.meetsAllRate')}
      </th>
    </>
  );
}

function CountCells({ c, testId }: { c: FieldWorkerBroughtInCounts; testId: string }): ReactElement {
  return (
    <>
      {COLUMNS.map(([k]) => (
        <td key={k} className="px-2 py-1 text-right tabular-nums" data-testid={`${testId}-${k}`}>
          {c[k]}
        </td>
      ))}
      <td className="px-2 py-1 text-right tabular-nums" data-testid={`${testId}-joined-share`}>
        {wholeSharePct(c.joined, c.used_code)}
      </td>
      <td className="px-2 py-1 text-right tabular-nums" data-testid={`${testId}-meets-share`}>
        {wholeSharePct(c.meets_all, c.joined)}
      </td>
    </>
  );
}

export function MembersBroughtInPage({ pariwarId }: { pariwarId: string }): ReactElement {
  const [choice, setChoice] = useState<BroughtInChoice>({ kind: 'unchosen' });
  const [pickerEpoch, setPickerEpoch] = useState(0);
  const summary = useFieldWorkersBroughtIn(pariwarId, choice);
  const first: FieldWorkerBroughtInSummary | undefined = summary.data?.pages[0];
  const opens = first?.opens_member_lines === true;
  const flags = useFieldWorkerAllocationFlags(pariwarId, opens);
  const workers = summary.data?.pages.flatMap((p) => p.items) ?? [];
  const headingRef = useRef<HTMLHeadingElement>(null);
  useSignInRedirect((summary.isError && needsSignIn(summary.error)) || (flags.isError && needsSignIn(flags.error)));

  const g = summary.isError ? fieldWorkerGuidance(summary.error, 'broughtIn') : null;
  const hasData = first !== undefined;
  const nothingYet = hasData && workers.length === 0 && (first.pariwar === null || first.pariwar.used_code === 0) && (first.code_not_matched ?? 0) === 0;

  return (
    <section className="flex max-w-6xl flex-col gap-4 p-4" data-testid="fw-brought-in-page">
      <h1 className="text-xl font-semibold">{t('fw.broughtIn.title')}</h1>
      <FieldWorkerNav pariwarId={pariwarId} current="broughtIn" />
      <p className="text-sm">{t('fw.broughtIn.intro')}</p>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">{t('fw.broughtIn.choose')}</legend>
        <button
          type="button"
          aria-pressed={choice.kind === 'pariwar'}
          className="self-start rounded border px-3 py-1 text-sm"
          onClick={() => {
            setChoice({ kind: 'pariwar' });
            // The picker keeps its own typed text and "last committed" text; a choice made outside it must reset both (review S2).
            setPickerEpoch((n) => n + 1);
          }}
          data-testid="fw-brought-in-whole"
        >
          {t('fw.broughtIn.wholePariwar')}
        </button>
        <DistrictPicker
          key={pickerEpoch}
          pariwarId={pariwarId}
          value={choice.kind === 'district' ? choice.district : null}
          onChange={(d) => setChoice(d === null ? { kind: 'unchosen' } : { kind: 'district', district: d })}
          testId="fw-brought-in-district"
        />
      </fieldset>

      <h2 ref={headingRef} tabIndex={-1} className="sr-only">
        {t('fw.broughtIn.workersHeading')}
      </h2>
      <div role="status" aria-atomic="true" data-testid="fw-brought-in-status">
        {choice.kind === 'unchosen' ? (
          <p data-testid="fw-brought-in-choose">{t('fw.broughtIn.chooseFirst')}</p>
        ) : summary.isFetching ? (
          <p>{t('fw.loading')}</p>
        ) : hasData && !summary.isError ? (
          nothingYet ? <p data-testid="fw-brought-in-empty">{t('fw.broughtIn.empty')}</p> : <p>{t('fw.broughtIn.results', { count: workers.length, district: choice.kind === 'district' ? choice.district : t('fw.broughtIn.wholePariwar') })}</p>
        ) : null}
      </div>

      {g !== null && !hasData && (
        <div role="alert" className="flex flex-col gap-2 text-status-fail-fg" data-testid="fw-brought-in-error">
          <p>{g.text}</p>
          {(g.retryable === true || g.reload === true) && (
            <button type="button" className="self-start underline" onClick={() => void summary.refetch()} data-testid="fw-brought-in-retry">
              {t('fw.retry')}
            </button>
          )}
        </div>
      )}

      {hasData && (
        <>
          <p className="text-sm">{t('fw.broughtIn.bothHelp')}</p>
          <p className="text-sm">{t('fw.broughtIn.line.firstContributionHelp')}</p>
          <p className="text-sm">{t('fw.broughtIn.rateHelp')}</p>
          {first.pariwar !== null && (
            <section className="flex flex-col gap-1" data-testid="fw-brought-in-pariwar">
              <h2 className="text-lg font-semibold">{t('fw.broughtIn.pariwarHeading')}</h2>
              <div className="overflow-x-auto">
                <table className="text-sm">
                  <thead>
                    <tr>
                      <CountHeaders />
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <CountCells c={first.pariwar} testId="fw-brought-in-pariwar" />
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="text-sm">{t('fw.broughtIn.panelHelp')}</p>
              {first.code_not_matched !== null && first.code_not_matched > 0 && (
                <p className="text-sm" data-testid="fw-brought-in-unmatched">
                  {t('fw.broughtIn.codeNotMatched', { n: first.code_not_matched })}
                </p>
              )}
            </section>
          )}
          {first.districts !== null && first.districts.length > 0 && (
            <section className="flex flex-col gap-1">
              <h2 className="text-lg font-semibold">{t('fw.broughtIn.districtsHeading')}</h2>
              <div className="overflow-x-auto">
                <table className="text-sm" data-testid="fw-brought-in-districts">
                  <thead>
                    <tr>
                      <th scope="col" className="px-2 py-1 text-left font-medium">
                        {t('fw.broughtIn.col.district')}
                      </th>
                      <CountHeaders />
                    </tr>
                  </thead>
                  <tbody>
                    {first.districts.map((d) => (
                      <tr key={d.district} data-testid="fw-brought-in-district-row">
                        <th scope="row" className="px-2 py-1 text-left font-normal">
                          {d.district}
                        </th>
                        <CountCells c={d} testId={`fw-brought-in-district-${d.district}`} />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {first.pariwar === null && <p className="text-sm">{t('fw.broughtIn.panelHelp')}</p>}
            </section>
          )}
          <section className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold">{t('fw.broughtIn.workersHeading')}</h2>
            {workers.length === 0 ? (
              <p data-testid="fw-brought-in-no-workers">{t('fw.broughtIn.noWorkers')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="text-sm" data-testid="fw-brought-in-workers">
                  <thead>
                    <tr>
                      <th scope="col" className="px-2 py-1 text-left font-medium">
                        {t('fw.broughtIn.col.worker')}
                      </th>
                      <th scope="col" className="px-2 py-1 text-left font-medium">
                        {t('fw.broughtIn.col.district')}
                      </th>
                      <th scope="col" className="px-2 py-1 text-left font-medium">
                        {t('fw.broughtIn.col.state')}
                      </th>
                      <CountHeaders />
                    </tr>
                  </thead>
                  <tbody>
                    {workers.map((w) => (
                      <tr key={w.field_worker_id} data-testid="fw-brought-in-worker-row">
                        <th scope="row" className="px-2 py-1 text-left font-normal">
                          {opens ? (
                            <Link
                              to="/p/$pariwarId/field-workers/$fieldWorkerId/brought-in"
                              params={{ pariwarId, fieldWorkerId: w.field_worker_id }}
                              className="underline"
                              data-testid="fw-brought-in-open"
                            >
                              {w.name}
                              <span className="sr-only"> — {t('fw.broughtIn.open')}</span>
                            </Link>
                          ) : (
                            w.name
                          )}
                        </th>
                        <td className="px-2 py-1">{w.district}</td>
                        <td className="px-2 py-1">{stateLabel(w.state)}</td>
                        <CountCells c={w} testId={`fw-brought-in-worker-${w.field_worker_id}`} />
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {g !== null && (
              <div role="alert" className="flex flex-col gap-2 text-sm text-status-fail-fg" data-testid="fw-brought-in-more-error">
                <p>{summary.isFetchNextPageError && g.retryable === true ? t('fw.list.moreError') : g.text}</p>
                {(g.reload === true || (summary.isRefetchError && g.retryable === true)) && (
                  <button
                    type="button"
                    disabled={summary.isFetching}
                    className="self-start underline"
                    onClick={() => {
                      headingRef.current?.focus();
                      void summary.refetch();
                    }}
                  >
                    {t('fw.retry')}
                  </button>
                )}
              </div>
            )}
            {summary.hasNextPage && (
              <button
                type="button"
                className="self-start rounded border px-3 py-1 text-sm"
                onClick={() => void summary.fetchNextPage()}
                disabled={summary.isFetching || (summary.isError && !(summary.isFetchNextPageError && g?.retryable === true))}
                data-testid="fw-brought-in-more"
              >
                {summary.isFetchingNextPage ? t('fw.loading') : t('fw.broughtIn.more')}
              </button>
            )}
          </section>
        </>
      )}

      {opens && (
        <section className="flex flex-col gap-1" data-testid="fw-brought-in-flags">
          <h2 className="text-lg font-semibold">{t('fw.broughtIn.flagsHeading')}</h2>
          <p className="text-sm">{t('fw.broughtIn.flagsIntro')}</p>
          {flags.isLoading && <p role="status">{t('fw.loading')}</p>}
          {flags.isError && (
            <div role="alert" className="flex flex-col gap-1 text-sm text-status-fail-fg" data-testid="fw-brought-in-flags-error">
              <p>{fieldWorkerGuidance(flags.error, 'broughtIn').noAccess === true ? t('fw.broughtIn.worker.noAccess') : t('fw.broughtIn.flagsError')}</p>
              <button type="button" className="self-start underline" onClick={() => void flags.refetch()}>
                {t('fw.retry')}
              </button>
            </div>
          )}
          {flags.data !== undefined && flags.data.flags.length === 0 && <p data-testid="fw-brought-in-flags-empty">{t('fw.broughtIn.flagsEmpty')}</p>}
          {flags.data !== undefined && flags.data.flags.length > 0 && (
            <ul className="flex flex-col text-sm" data-testid="fw-brought-in-flag-list">
              {flags.data.flags.map((f) => (
                <li key={f.flag_id}>{t('fw.broughtIn.flagLine', { date: formatIstDateTime(f.flagged_at), name: f.actor_display, n: f.attempts })}</li>
              ))}
            </ul>
          )}
          {flags.data?.at_limit === true && <p className="text-sm" data-testid="fw-brought-in-flags-limit">{t('fw.broughtIn.flagsAtLimit')}</p>}
        </section>
      )}
    </section>
  );
}
