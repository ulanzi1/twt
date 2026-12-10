// The field-worker pages link to one another — Story 13.1a (AC11 (d)): the TopBar carries ONE "Field workers" link (the
// finder), so each page carries the others and all are reachable from it. Story 13.1d (AD10) adds "Move requests", whose link carries
// the officer's UNSEEN notices, counted on the notices' FIRST page when the nav mounts (⛔ polling; `RootLayout` unchanged) — "N+" when
// that page is all unseen and more pages exist. A notices read that fails shows the plain link — the count is a convenience; the page
// itself pages through every notice (code review CR44). Story 13.4 adds "Members brought in" — shown to every officer (⛔ permission-gated:
// a District Admin sees their own district's counts; the server is the boundary).

import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';

import { useFieldWorkerNotices } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';

export type FieldWorkerPage = 'register' | 'approvals' | 'find' | 'requests' | 'appeals' | 'broughtIn';

export function FieldWorkerNav({ pariwarId, current }: { pariwarId: string; current: FieldWorkerPage }): ReactElement {
  const notices = useFieldWorkerNotices(pariwarId);
  const first = notices.data?.pages[0];
  const unseen = first?.items.filter((n) => n.seen_at === null).length ?? 0;
  const mayBeMore = first !== undefined && first.next_cursor !== null && unseen === first.items.length;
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
      {current !== 'appeals' && (
        <Link to="/p/$pariwarId/field-workers/appeals" params={{ pariwarId }} className="underline" data-testid="fw-nav-appeals">
          {t('fw.nav.appeals')}
        </Link>
      )}
    </nav>
  );
}
