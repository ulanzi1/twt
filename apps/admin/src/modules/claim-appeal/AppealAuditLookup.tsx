// Appeal decisions by one person — Story 6.16 (AC6); ⭐ Story 6.16a (DL7, DL15): the person is chosen by NAME, from those who have decided a step here, ⛔ by a typed id.
// Rendered only for somebody the server says may read them: asking without the key writes a denial line. A trustee's answer on a lapse is in neither read.
// `AppealAuditLookup` is PURE and prop-driven; `AppealAudit` wires it.

import type { AppealDecisionsByReviewerItem, AppealReviewersResponse, AppealStage } from '@twt/contracts';
import type { ReactElement } from 'react';
import { useState } from 'react';

import { useAppealDecisionsByReviewer, useAppealReviewers } from '../../api/hooks.js';
import { appealEn as t } from './i18n-en.js';
import { day } from './words.js';

export interface AppealAuditLookupProps {
  readonly reviewers: AppealReviewersResponse['reviewers'];
  readonly decisions: readonly AppealDecisionsByReviewerItem[] | null;
  readonly isLoading?: boolean;
  readonly isError?: boolean;
  /** Whose decisions the props above are: the results show only while the two choices still say the same. */
  readonly asked: { readonly who: string; readonly stage?: AppealStage } | null;
  readonly onLookup: (reviewerActorId: string, stage?: AppealStage) => void;
}

export function AppealAuditLookup({ reviewers, decisions, isLoading, isError, asked, onLookup }: AppealAuditLookupProps): ReactElement {
  const [reviewer, setReviewer] = useState('');
  const [stage, setStage] = useState<AppealStage | ''>('');
  if (reviewers.length === 0) return <p className="text-sm opacity-70">{t.audit.nobody}</p>;
  const current = asked !== null && asked.who === reviewer && (asked.stage ?? '') === stage;
  return (
    <>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (reviewer !== '') onLookup(reviewer, stage === '' ? undefined : stage);
        }}
      >
        <label className="flex flex-col gap-1 text-sm">
          <span>{t.audit.reviewerLabel}</span>
          <select data-testid="audit-reviewer" value={reviewer} onChange={(e) => setReviewer(e.target.value)} className="rounded border p-1">
            <option value="">{t.audit.choose}</option>
            {reviewers.map((r) => (
              <option key={r.actor_id} value={r.actor_id}>
                {r.display}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          <span>{t.audit.stageLabel}</span>
          <select data-testid="audit-stage" value={stage} onChange={(e) => setStage(e.target.value as AppealStage | '')} className="rounded border p-1">
            <option value="">{t.audit.allStages}</option>
            {(['1', '2', '3'] as const).map((s) => (
              <option key={s} value={s}>
                {t.case.stepName[s]}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" data-testid="audit-lookup" disabled={reviewer === ''} className="rounded border px-3 py-1 text-sm disabled:opacity-50">
          {t.audit.lookup}
        </button>
      </form>
      {current && isError ? (
        <p role="alert" className="text-sm text-status-fail-fg">
          {t.audit.loadError}
        </p>
      ) : null}
      {current && isLoading ? <p role="status">{t.audit.loading}</p> : null}
      {!current || decisions === null ? null : decisions.length === 0 ? (
        <p className="text-sm opacity-60">{stage === '' ? t.audit.empty : t.audit.emptyStep}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1" data-testid="audit-results">
          {decisions.map((d) => (
            <li key={d.appeal_decision_id} className="text-sm">
              {t.case.stepName[d.stage]}: {t.case.stepDecision[d.stage][d.decision]}
              {d.disposition_category !== null ? ` (${t.form.dispositions[d.disposition_category]})` : ''}, {day(d.decided_at)}. {t.list.claim}:{' '}
              <code className="font-mono text-xs">{d.claim_case_id}</code>
              {d.sla_breached ? (
                <span data-testid="audit-sla-breach" className="ml-2 rounded bg-status-fail-bg px-1.5 text-xs text-status-fail-fg">
                  {t.audit.overdueBadge}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function AppealAudit({ pariwarId }: { pariwarId: string }): ReactElement {
  const reviewers = useAppealReviewers(pariwarId);
  const [asked, setAsked] = useState<{ readonly who: string; readonly stage?: AppealStage } | null>(null);
  const found = useAppealDecisionsByReviewer(pariwarId, asked?.who ?? null, asked?.stage !== undefined ? { stage: asked.stage } : undefined);
  return (
    <section aria-labelledby="appeal-audit-heading" className="flex flex-col gap-2 rounded border p-4" data-testid="appeal-audit">
      <h2 id="appeal-audit-heading" className="text-base font-semibold">
        {t.audit.heading}
      </h2>
      {reviewers.data === undefined ? (
        reviewers.isError ? (
          <p role="alert">{t.audit.namesError}</p>
        ) : (
          <p role="status">{t.audit.loading}</p>
        )
      ) : (
        <AppealAuditLookup
          reviewers={reviewers.data.reviewers}
          decisions={found.data?.decisions ?? null}
          isLoading={asked !== null && found.isLoading}
          isError={found.isError}
          asked={asked}
          // The same choices again changes ⛔ the query's key: read it again, or "Try again" does nothing.
          onLookup={(who, stage) => (asked !== null && asked.who === who && asked.stage === stage ? void found.refetch() : setAsked({ who, ...(stage !== undefined ? { stage } : {}) }))}
        />
      )}
    </section>
  );
}
