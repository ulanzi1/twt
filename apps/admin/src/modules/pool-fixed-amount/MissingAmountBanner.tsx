// The line at the top of EVERY console page, about the contribution amount. Mounted ONCE in `RootLayout`, beside the disaster-window line, whose
// rules it follows (`DisasterWindowBanner.tsx`): read only while a session is live; the `role="status"` element is always there, so that a line
// that comes or goes is read aloud; a failed read says so; a long list is cut and says so.
//   · Story 7.21 (AC 15; `2026-12-29-707` DL3 A) — each change that waits for THIS person's approval. First, and never cut.
//   · Story 7.20 (AC 10; `2026-12-28-696` DL3) — each Pariwar with no amount in force, for the people who set it or approve drives.

import { Link } from '@tanstack/react-router';
import type { ReactElement } from 'react';

import { useMissingFixedAmounts } from '../../api/hooks.js';
import { resolveEn as t } from './i18n-en.js';
import { indiaDate } from './local-datetime.js';

/** Rows shown before "and N more". ⚠ Every change that waits is shown, however many. */
export const MISSING_AMOUNT_MAX_ROWS = 20;

export function MissingAmountBanner({ sessionLive, actorId }: { sessionLive: boolean; actorId: string | undefined }): ReactElement | null {
  const missing = useMissingFixedAmounts(sessionLive, actorId);
  if (!sessionLive) return null;
  const waiting = missing.data?.waiting ?? [];
  // ⚠ The Pariwars whose amount this reader can set come first (else in the server's order): the cut must not hide the one they can act on.
  const items = [...(missing.data?.items ?? [])].sort((a, b) => Number(b.can_set) - Number(a.can_set));
  const shown = items.slice(0, Math.max(0, MISSING_AMOUNT_MAX_ROWS - waiting.length));
  const hidden = items.length - shown.length;
  const quiet = items.length === 0 && waiting.length === 0 && !missing.isError;
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t('fixedAmount.missing.label')}
      className={quiet ? undefined : 'border-b bg-status-warn-bg px-6 py-2 text-sm'}
      data-testid="missing-amount-banner"
    >
      {missing.isError && <p>{t('fixedAmount.missing.error')}</p>}
      {waiting.length + shown.length > 0 && (
        <ul>
          {waiting.map((w) => (
            <li key={w.proposal_id}>
              {t('fixedAmount.missing.waiting', { name: w.display_name, new: w.fixed_amount, date: indiaDate(w.expires_at) })}{' '}
              <Link to="/p/$pariwarId/pool-fixed-amount" params={{ pariwarId: w.pariwar_id }} className="underline">
                {t('fixedAmount.missing.link')}
              </Link>
            </li>
          ))}
          {shown.map((p) => (
            <li key={p.pariwar_id}>
              {t('fixedAmount.missing.line', { name: p.display_name })}{' '}
              {/* ⚠ `can_set` decides what is SHOWN (`-697`, `-707`); the page's own checks are the boundary. */}
              {p.can_set ? (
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
