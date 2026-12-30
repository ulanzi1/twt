// The lines at the top of EVERY console page about polls — Story 7.22 (AC 13; `2026-12-30-730` DL4 A; S17): a poll that waits for a trustee's approval, one that
// has ended, another trustee's decision. Mounted ONCE in `RootLayout`, beside the other two, whose rules it follows (`DisasterWindowBanner.tsx`,
// `MissingAmountBanner.tsx`): read only while a session is live; the `role="status"` element is always there, so that a line that comes or goes is read aloud; a
// failed read says so. One line per Pariwar and kind, and only for the trustees who can act on it: the server's list.

import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';

import { useSurveysWaiting } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';

export function PollsWaitingBanner({ sessionLive, actorId }: { sessionLive: boolean; actorId: string | undefined }): ReactElement | null {
  const waiting = useSurveysWaiting(sessionLive, actorId);
  if (!sessionLive) return null;
  // ⚠ After a failed refresh the old lines may no longer be true (AC 13): only the failure is said.
  const items = waiting.isError ? [] : (waiting.data?.items ?? []);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('survey.line.label')}
      className={items.length === 0 && !waiting.isError ? undefined : 'border-b bg-status-warn-bg px-6 py-2 text-sm'}
      data-testid="polls-waiting-banner"
    >
      {waiting.isError && <p>{t('survey.line.error')}</p>}
      {items.length > 0 && (
        <ul>
          {items.map((w) => (
            <li key={`${w.pariwar_id}:${w.kind}`}>
              {t(`survey.line.${w.kind}`, { name: w.display_name })}{' '}
              <Link to="/p/$pariwarId/surveys" params={{ pariwarId: w.pariwar_id }} className="underline">
                {t('survey.line.link')}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
