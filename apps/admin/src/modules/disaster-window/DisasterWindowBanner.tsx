// Story 14.1 (AC9, DL10 (ii)) — the CHROME banner: every Pariwar in the signed-in admin's scope with a disaster window in force.
// Mounted ONCE in `RootLayout`. `role="status"` (polite) — a declared window is not an emergency of the UI (the assertive
// `role="alert"` belongs to degraded infrastructure). The query runs ONLY while a session is live: `/login` is also a child of
// `RootLayout`, and an unauthenticated read would just 401. Renders nothing when there is nothing in force.

import type { ReactElement } from 'react';

import { useActiveDisasterWindows } from '../../api/hooks.js';
import { disasterWindowEn as t } from './i18n-en.js';

export function DisasterWindowBanner({ sessionLive }: { sessionLive: boolean }): ReactElement | null {
  const active = useActiveDisasterWindows(sessionLive);
  const items = sessionLive ? (active.data?.items ?? []) : [];
  if (items.length === 0) return null;
  return (
    <div role="status" aria-label={t.banner.label} className="border-b bg-status-warn-bg px-6 py-2 text-sm" data-testid="disaster-window-banner">
      <ul>
        {items.map((w) => (
          <li key={w.window_id}>
            {t.banner.line(
              w.pariwar_id,
              w.monthly_claim_cap,
              new Date(w.ended_at ?? w.expires_at).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' }),
            )}{' '}
            <span className="opacity-70">({w.disaster_label})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
