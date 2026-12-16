// Story 14.1 (AC9, DL10 (ii)) — the CHROME banner: every Pariwar in the signed-in admin's scope with a disaster window in force.
// Mounted ONCE in `RootLayout`. `role="status"` (polite) — a declared window is not an emergency of the UI (the assertive
// `role="alert"` belongs to degraded infrastructure). The query runs ONLY while a session is live: `/login` is also a child of
// `RootLayout`, and an unauthenticated read would just 401; there the banner is not rendered AT ALL.
//
// Code review 2026-12-16 (14.1 chunk 3):
//   · the live region is ALWAYS mounted while a session is live (empty when there is nothing to say) — a live region inserted
//     together with its words is usually not announced, and its removal when a window ends was silent;
//   · a FAILED read says so ("could not check") — a 5xx or a network blip must not look like "no window in force";
//   · a cut-off list says so (`truncated`), and a long list is shown as the first rows + "and N more" — ⛔ 500 rows pushing the page off
//     screen;
//   · "until" shows the TIME as well as the date (India time) — two windows ending the same day read differently.

import type { ReactElement } from 'react';

import { useActiveDisasterWindows } from '../../api/hooks.js';
import { disasterWindowEn as t } from './i18n-en.js';

/** Rows shown before "and N more". */
export const DISASTER_BANNER_MAX_ROWS = 20;

export function DisasterWindowBanner({ sessionLive, actorId }: { sessionLive: boolean; actorId: string | undefined }): ReactElement | null {
  const active = useActiveDisasterWindows(sessionLive, actorId);
  if (!sessionLive) return null;
  const items = active.data?.items ?? [];
  const shown = items.slice(0, DISASTER_BANNER_MAX_ROWS);
  const hidden = items.length - shown.length;
  const failed = active.isError;
  const quiet = items.length === 0 && !failed;
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={t.banner.label}
      className={quiet ? undefined : 'border-b bg-status-warn-bg px-6 py-2 text-sm'}
      data-testid="disaster-window-banner"
    >
      {failed && <p data-testid="disaster-window-banner-error">{t.banner.error}</p>}
      {shown.length > 0 && (
        <ul>
          {shown.map((w) => (
            <li key={w.window_id}>
              {t.banner.line(
                w.pariwar_id,
                w.monthly_claim_cap,
                new Date(w.ended_at ?? w.expires_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }),
              )}{' '}
              <span className="opacity-70">({w.disaster_label})</span>
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 && <p data-testid="disaster-window-banner-more">{t.banner.more(hidden)}</p>}
      {active.data?.truncated === true && <p data-testid="disaster-window-banner-truncated">{t.banner.truncated}</p>}
    </div>
  );
}
