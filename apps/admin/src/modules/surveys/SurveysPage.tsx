// The polls page of one Pariwar — Story 10.15 (Task 8), Story 7.22: the list, and the poll that is open (`PollPanel.tsx`).
//
// The writer (`survey.manage`) writes polls and sends them; a trustee approves them and decides after them. ⛔ The page works out neither: the server says
// `can_write` and `can_act`, and asks again at every act. `pariwarId` is a prop (from the route) so the page is testable without a router.
//
// ⚠ The OPEN poll is read by its own id, ⛔ not looked up in the list: the filter and the pages stay usable while it is open, and a poll that is not on the page
// any more must not turn a save into a second poll.

import type { SurveyDisplayState } from '@twt/contracts';
import { SURVEY_DISPLAY_STATES } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { ApiError, SURVEY_LIST_PAGE_SIZE } from '../../api/client.js';
import { useSurvey, useSurveys } from '../../api/hooks.js';
import { displayStateLabel, pollStateLabel } from './derive.js';
import { resolveEn as t } from './i18n-en.js';
import { PollPanel } from './PollPanel.js';

export interface SurveysPageProps {
  readonly pariwarId: string;
}

export function SurveysPage({ pariwarId }: SurveysPageProps): ReactElement {
  const [stateFilter, setStateFilter] = useState<SurveyDisplayState | ''>('');
  const [offset, setOffset] = useState(0);
  const surveys = useSurveys(pariwarId, stateFilter || undefined, offset);
  /** `new`: a poll that is not saved yet. */
  const [open, setOpen] = useState<string | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const opened = useSurvey(pariwarId, open === 'new' ? null : open);

  // S18 — neither key. ⚠ Only before anything was read: a person who loses the role while the page is open keeps the words of the refusal.
  if (surveys.data === undefined && surveys.error instanceof ApiError && surveys.error.status === 403) return <p role="alert">{t('survey.noAccess')}</p>;

  const items = surveys.data?.items ?? [];
  return (
    <div data-testid="surveys-page">
      <h1 className="text-xl font-bold">{t('survey.title')}</h1>
      <p className="mt-1 text-sm">{t('survey.subtitle')}</p>
      {/* ⭐ LBD-1, on the console's own front page. */}
      <p className="mt-1 text-sm" data-testid="surveys-advisory-notice">
        {t('survey.advisoryNotice')}
      </p>
      {surveys.data?.can_act === false && <p className="mt-1 text-sm">{t('survey.onlyTrustee')}</p>}

      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span>{t('survey.filter.all')}</span>
          <select
            className="rounded border px-2 py-1"
            value={stateFilter}
            onChange={(e) => {
              // Safe: the only values this <select> can produce are `''` and the states it renders.
              setStateFilter(e.target.value as SurveyDisplayState | '');
              setOffset(0);
            }}
            data-testid="survey-state-filter"
          >
            <option value="">{t('survey.filter.all')}</option>
            {SURVEY_DISPLAY_STATES.map((s) => (
              <option key={s} value={s}>
                {displayStateLabel(s)}
              </option>
            ))}
          </select>
        </label>
        {surveys.data?.can_write === true && (
          <button type="button" className="rounded border px-3 py-1 text-sm" onClick={() => setOpen('new')} data-testid="survey-new">
            {t('survey.new')}
          </button>
        )}
      </div>

      {surveys.isError && (
        <p role="alert" className="mt-3 text-sm text-status-fail-fg" data-testid="surveys-list-error">
          {t('survey.list.error')}
        </p>
      )}
      {/* ⚠ "No polls yet" is said of the whole list only: a filter or a later page can be empty while there are polls. */}
      {/* ⚠ And only of a list that was READ: a read paused offline is neither loading nor failed. */}
      {surveys.data !== undefined && !surveys.isError && items.length === 0 && (
        <p className="mt-3 text-sm" data-testid="surveys-list-empty">
          {t(stateFilter === '' && offset === 0 ? 'survey.list.empty' : 'survey.list.none')}
        </p>
      )}
      <ul className="mt-3 flex flex-col gap-2" data-testid="surveys-list">
        {items.map((row) => (
          <li key={row.survey_id} className="flex flex-wrap items-center gap-3 text-sm" data-testid={`survey-row-${row.survey_id}`}>
            {/* A draft may have no title yet; its state and its dates still tell it apart. */}
            <button type="button" className="underline" aria-current={open === row.survey_id ? 'true' : undefined} onClick={() => setOpen(row.survey_id)}>
              {row.title ?? row.title_hi ?? row.survey_id}
            </button>
            <span>{pollStateLabel(row)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex gap-3">
        <button type="button" className="text-sm underline disabled:opacity-50" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - SURVEY_LIST_PAGE_SIZE))}>
          {t('survey.page.prev')}
        </button>
        <button type="button" className="text-sm underline disabled:opacity-50" disabled={surveys.data?.next_offset == null} onClick={() => setOffset(surveys.data?.next_offset ?? offset)}>
          {t('survey.page.next')}
        </button>
      </div>

      {open === 'new' && <PollPanel key="new" pariwarId={pariwarId} poll={null} onCreated={(row) => (setCreated(row.survey_id), setOpen(row.survey_id))} onClose={() => setOpen(null)} />}
      {open !== null && open !== 'new' && opened.data !== undefined && (
        <PollPanel key={open} pariwarId={pariwarId} poll={opened.data} justCreated={created === open} onCreated={() => undefined} onClose={() => setOpen(null)} />
      )}
      {/* Also over what was read before: a state and buttons that could not be read again may no longer be true. */}
      {open !== null && open !== 'new' && opened.isError && (
        <p role="alert" className="mt-4 text-sm text-status-fail-fg">
          {t('survey.list.error')}
        </p>
      )}
    </div>
  );
}
