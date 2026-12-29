// The field-worker pages link to one another — Story 13.1a (AC11 (d)): the TopBar carries ONE "Field workers" link (the
// finder), so each page carries the others and all are reachable from it. Story 13.1d (AD10) adds "Move requests", whose link carries
// the officer's UNSEEN notices, counted on the notices' FIRST page when the nav mounts (⛔ polling; `RootLayout` unchanged) — "N+" when
// that page is all unseen and more pages exist. A notices read that fails shows the plain link — the count is a convenience; the page
// itself pages through every notice (code review CR44). Story 13.4 adds "Members brought in" — shown to every officer (⛔ permission-gated:
// a District Admin sees their own district's counts; the server is the boundary). Story 13.6 adds "Patterns to check" (QE10 A) — with the
// whole-Pariwar OPEN count beside it when that read answers (a Pariwar-level reader); when it is refused (a District Admin — the count's
// gate is the queue's: a District Admin names a district) or fails, the PLAIN link shows — ⛔ hidden: a District Admin needs the link.
// Story 13.6a adds "People who cannot be reached", for every officer too. Its own open count is asked ONLY once the patterns count has answered, which means a
// Pariwar-level reader: a District Admin's whole-Pariwar count would be refused, and a refusal writes an `authz.denied` line on every page they open.

import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';

import { useFieldWorkerNotices, useFieldWorkerReachChecksCount, useFieldWorkerSignalsCount } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';

export type FieldWorkerPage = 'register' | 'approvals' | 'find' | 'requests' | 'appeals' | 'broughtIn' | 'signals' | 'reachChecks';

export function FieldWorkerNav({ pariwarId, current }: { pariwarId: string; current: FieldWorkerPage }): ReactElement {
  const notices = useFieldWorkerNotices(pariwarId);
  const first = notices.data?.pages[0];
  const unseen = first?.items.filter((n) => n.seen_at === null).length ?? 0;
  const mayBeMore = first !== undefined && first.next_cursor !== null && unseen === first.items.length;
  const signalsCount = useFieldWorkerSignalsCount(pariwarId);
  const openPatterns = signalsCount.isSuccess ? signalsCount.data.open_count : null;
  const reachCount = useFieldWorkerReachChecksCount(pariwarId, signalsCount.isSuccess);
  const openReachChecks = reachCount.isSuccess ? reachCount.data.open_count : null;
  return (
    <nav aria-label={t('fw.nav.label')} className="flex gap-4 text-sm" data-testid="fw-nav">
      {current !== 'register' && (
        <Link to="/p/$pariwarId/field-workers/register" params={{ pariwarId }} className="underline" data-testid="fw-nav-register">
          {t('fw.nav.register')}
        </Link>
      )}
      {current !== 'approvals' && (
        <Link to="/p/$pariwarId/field-workers/approvals" params={{ pariwarId }} className="underline" data-testid="fw-nav-approvals">
          {t('fw.nav.approvals')}
        </Link>
      )}
      {current !== 'find' && (
        <Link to="/p/$pariwarId/field-workers" params={{ pariwarId }} className="underline" data-testid="fw-nav-find">
          {t('fw.nav.find')}
        </Link>
      )}
      {current !== 'requests' && (
        <Link to="/p/$pariwarId/field-workers/requests" params={{ pariwarId }} className="underline" data-testid="fw-nav-requests">
          {unseen > 0 ? t(mayBeMore ? 'fw.nav.requestsUnseenMore' : 'fw.nav.requestsUnseen', { count: unseen }) : t('fw.nav.requests')}
        </Link>
      )}
      {current !== 'broughtIn' && (
        <Link to="/p/$pariwarId/field-workers/brought-in" params={{ pariwarId }} className="underline" data-testid="fw-nav-brought-in">
          {t('fw.nav.broughtIn')}
        </Link>
      )}
      {current !== 'signals' && (
        <Link to="/p/$pariwarId/field-workers/patterns" params={{ pariwarId }} className="underline" data-testid="fw-nav-signals">
          {openPatterns !== null ? t('fw.nav.signalsCount', { count: openPatterns }) : t('fw.nav.signals')}
        </Link>
      )}
      {current !== 'reachChecks' && (
        <Link to="/p/$pariwarId/field-workers/not-reached" params={{ pariwarId }} className="underline" data-testid="fw-nav-reach">
          {openReachChecks !== null ? t('fw.nav.reachCount', { count: openReachChecks }) : t('fw.nav.reach')}
        </Link>
      )}
      {current !== 'appeals' && (
        <Link to="/p/$pariwarId/field-workers/appeals" params={{ pariwarId }} className="underline" data-testid="fw-nav-appeals">
          {t('fw.nav.appeals')}
        </Link>
      )}
    </nav>
  );
}
