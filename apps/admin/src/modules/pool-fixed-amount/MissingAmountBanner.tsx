// Story 7.20 (AC 10; `2026-12-28-696` DL3, `-697`) — the line at the top of EVERY console page: each Pariwar with no contribution amount in
// force, for the people who set the amount or approve drives. Mounted ONCE in `RootLayout`, beside the disaster-window line, whose rules it
// follows (`DisasterWindowBanner.tsx`): read only while a session is live; the `role="status"` element is always there, so that a line that
// comes or goes is read aloud; a failed read says so; a long list is cut and says so.

import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';

import { useMissingFixedAmounts } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';

/** Rows shown before "and N more". */
export const MISSING_AMOUNT_MAX_ROWS = 20;

export function MissingAmountBanner({ sessionLive, actorId }: { sessionLive: boolean; actorId: string | undefined }): ReactElement | null {
  const missing = useMissingFixedAmounts(sessionLive, actorId);
  if (!sessionLive) return null;
  // ⚠ The Pariwars this reader can open come first (else in the server's order): the cut at 20 must not hide the one they can act on.
  const items = [...(missing.data?.items ?? [])].sort((a, b) => Number(b.can_open) - Number(a.can_open));
  const hidden = items.length - MISSING_AMOUNT_MAX_ROWS;
  const quiet = items.length === 0 && !missing.isError;
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('fixedAmount.missing.label')}
      className={quiet ? undefined : 'border-b bg-status-warn-bg px-6 py-2 text-sm'}
      data-testid="missing-amount-banner"
    >
      {missing.isError && <p>{t('fixedAmount.missing.error')}</p>}
      {items.length > 0 && (
        <ul>
          {items.slice(0, MISSING_AMOUNT_MAX_ROWS).map((p) => (
            <li key={p.pariwar_id}>
              {t('fixedAmount.missing.line', { name: p.display_name })}{' '}
              {/* ⚠ `can_open` decides what is SHOWN (`-697`); the page's own checks are the boundary. */}
              {p.can_open ? (
                <Link to="/p/$pariwarId/pool-fixed-amount" params={{ pariwarId: p.pariwar_id }} className="underline">
                  {t('fixedAmount.missing.link')}
                </Link>
              ) : (
                t('fixedAmount.missing.noAccess')
              )}
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && <p>{t(missing.data?.truncated === true ? 'fixedAmount.missing.moreAtLeast' : 'fixedAmount.missing.more', { n: hidden })}</p>}
    </div>
  );
}
