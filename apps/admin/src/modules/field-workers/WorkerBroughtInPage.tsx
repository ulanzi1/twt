// One field worker's members — Story 13.4 (Task 6.2; AC9; `-522` F3 A: "for each member a worker brought in" — the member's name,
// Pariwar and district, the day they pressed Submit, whether and when the fee was paid, whether their identity check and first
// contribution are done, the worker's name and code; ⛔ phone, ID number, document, nominee or health answer; every look recorded).
// A member erased after joining keeps the line without the name (`-577` Q2 A): "Name removed at the member's request". The first
// contribution is shown as information only (`-578` Q2 C). The standing is the server's (computed on the database clock — I3).
// The route keys this page by Pariwar AND worker, so the status filter starts at "All" for each worker.

import type { FieldWorkerBroughtInStanding } from '@twt/contracts';
import { FIELD_WORKER_BROUGHT_IN_STANDINGS } from '@twt/contracts';
import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { useFieldWorkerBroughtInMembers } from '../../api/hooks.js';
import { FieldWorkerNav } from './FieldWorkerNav.js';
import { feeLine, formatDay, standingLabel } from './brought-in-derive.js';
import { fieldWorkerGuidance, needsSignIn } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { useSignInRedirect } from './sign-in.js';

type Status = 'all' | FieldWorkerBroughtInStanding;

export function WorkerBroughtInPage({ pariwarId, fieldWorkerId }: { pariwarId: string; fieldWorkerId: string }): ReactElement {
  const [status, setStatus] = useState<Status>('all');
  const q = useFieldWorkerBroughtInMembers(pariwarId, fieldWorkerId, status);
  const first = q.data?.pages[0];
  const lines = q.data?.pages.flatMap((p) => p.items) ?? [];
  useSignInRedirect(q.isError && needsSignIn(q.error));
  const g = q.isError ? fieldWorkerGuidance(q.error, 'broughtInWorker') : null;

  return (
    <section className="flex max-w-6xl flex-col gap-4 p-4" data-testid="fw-brought-in-worker-page">
      <h1 className="text-xl font-semibold">
        {first === undefined ? t('fw.broughtIn.title') : t('fw.broughtIn.worker.title', { name: first.field_worker_name })}
      </h1>
      <FieldWorkerNav pariwarId={pariwarId} current="broughtIn" />
      <Link to="/p/$pariwarId/field-workers/brought-in" params={{ pariwarId }} className="self-start underline text-sm" data-testid="fw-brought-in-back">
        {t('fw.broughtIn.worker.back')}
      </Link>
      {first !== undefined && (
        <div className="flex flex-col gap-1 text-sm" data-testid="fw-brought-in-worker-head">
          <p>{first.field_worker_code === null ? t('fw.broughtIn.worker.noCode') : t('fw.broughtIn.worker.code', { code: first.field_worker_code })}</p>
          <p>{t('fw.broughtIn.worker.pariwar', { name: first.pariwar_name })}</p>
          <p>{t('fw.broughtIn.worker.recorded')}</p>
        </div>
      )}
      <label className="flex flex-col gap-1 text-sm">
        {t('fw.broughtIn.worker.filter')}
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as Status)}
          className="self-start rounded border px-2 py-1"
          data-testid="fw-brought-in-filter"
        >
          <option value="all">{t('fw.broughtIn.worker.filter.all')}</option>
          {FIELD_WORKER_BROUGHT_IN_STANDINGS.map((s) => (
            <option key={s} value={s}>
              {standingLabel(s)}
            </option>
          ))}
        </select>
      </label>
      <p className="text-sm">{t('fw.broughtIn.bothHelp')}</p>
      <div role="status" aria-atomic="true" data-testid="fw-brought-in-worker-status">
        {q.isFetching ? (
          <p>{t('fw.loading')}</p>
        ) : first !== undefined && !q.isError ? (
          lines.length === 0 ? (
            <p data-testid="fw-brought-in-worker-empty">{status === 'all' ? t('fw.broughtIn.worker.empty') : t('fw.broughtIn.worker.emptyFiltered')}</p>
          ) : (
            <p>{t('fw.broughtIn.worker.results', { count: lines.length, state: status === 'all' ? t('fw.broughtIn.worker.filter.all') : standingLabel(status) })}</p>
          )
        ) : null}
      </div>
      {g !== null && first === undefined && (
        <div role="alert" className="flex flex-col gap-2 text-status-fail-fg" data-testid="fw-brought-in-worker-error">
          <p>{g.text}</p>
          {(g.retryable === true || g.reload === true) && (
            <button type="button" className="self-start underline" onClick={() => void q.refetch()}>
              {t('fw.retry')}
            </button>
          )}
        </div>
      )}
      {lines.length > 0 && (
        <div className="overflow-x-auto">
          <table className="text-sm" data-testid="fw-brought-in-lines">
            <thead>
              <tr>
                {(
                  [
                    'fw.broughtIn.line.name',
                    'fw.broughtIn.line.district',
                    'fw.broughtIn.line.joinedOn',
                    'fw.broughtIn.line.fee',
                    'fw.broughtIn.line.identity',
                    'fw.broughtIn.line.firstContribution',
                    'fw.broughtIn.line.standing',
                  ] as const
                ).map((k) => (
                  <th key={k} scope="col" className="px-2 py-1 text-left font-medium">
                    {t(k)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.attribution_id} data-testid="fw-brought-in-line">
                  <th scope="row" className="px-2 py-1 text-left font-normal" data-testid="fw-brought-in-line-name">
                    {l.name ?? t('fw.broughtIn.line.nameRemoved')}
                  </th>
                  <td className="px-2 py-1">{l.district ?? t('fw.broughtIn.line.noDistrict')}</td>
                  <td className="px-2 py-1">{formatDay(l.joined_on)}</td>
                  <td className="px-2 py-1">{feeLine(l)}</td>
                  <td className="px-2 py-1">{l.identity_checked ? t('fw.broughtIn.line.yes') : t('fw.broughtIn.line.notYet')}</td>
                  <td className="px-2 py-1">{l.first_contribution ? t('fw.broughtIn.line.made') : t('fw.broughtIn.line.notYet')}</td>
                  <td className="px-2 py-1" data-testid="fw-brought-in-line-standing">
                    {standingLabel(l.standing)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {lines.length > 0 && <p className="text-sm">{t('fw.broughtIn.line.firstContributionHelp')}</p>}
      {first !== undefined && g !== null && (
        <div role="alert" className="flex flex-col gap-2 text-sm text-status-fail-fg" data-testid="fw-brought-in-worker-more-error">
          <p>{q.isFetchNextPageError && g.retryable === true ? t('fw.list.moreError') : g.text}</p>
          {(g.reload === true || (q.isRefetchError && g.retryable === true)) && (
            <button type="button" disabled={q.isFetching} className="self-start underline" onClick={() => void q.refetch()}>
              {t('fw.retry')}
            </button>
          )}
        </div>
      )}
      {q.hasNextPage && (
        <button
          type="button"
          className="self-start rounded border px-3 py-1 text-sm"
          onClick={() => void q.fetchNextPage()}
          disabled={q.isFetching || (q.isError && !(q.isFetchNextPageError && g?.retryable === true))}
          data-testid="fw-brought-in-worker-more"
        >
          {q.isFetchingNextPage ? t('fw.loading') : t('fw.broughtIn.more')}
        </button>
      )}
    </section>
  );
}
