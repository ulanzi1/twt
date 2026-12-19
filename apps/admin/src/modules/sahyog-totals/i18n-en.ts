// English console copy for the Sahyog totals strip — Story 11b.7 (Task 7; DL6).
//
// The admin console is ENGLISH-FACING (the drive-target / member-status per-module `i18n-en.ts`
// precedent); admin copy is staff-facing and carries ⛔ no en/hi parity obligation. Numbers are
// formatted by the component with Latin numerals (UX-DR73), ⛔ never here.
//
// ⛔ The copy shows real figures only: ⛔ no comparison figure, ⛔ no ratio, ⛔ no "N of M", ⛔ no
// ranking and ⛔ no projection (11b.1 (a)–(e); `-190` cl.7(b)/(c) and cl.8). The unavailable value
// says the history is not loaded yet — it ⛔ never implies a member did anything wrong.

import { STAT_CARD_STRIP_KEYS } from '@twt/ui';

import { SAHYOG_TOTALS_KEYS } from './keys.js';

const EN: Record<string, string> = {
  // The surface's own keys (the inputs to the presenter).
  [SAHYOG_TOTALS_KEYS.heading]: 'Sahyog totals for this Pariwar',
  [SAHYOG_TOTALS_KEYS.drives]: 'Sahyog drives',
  [SAHYOG_TOTALS_KEYS.liveDrives]: 'Live now',
  [SAHYOG_TOTALS_KEYS.members]: 'Members with a confirmed contribution',
  [SAHYOG_TOTALS_KEYS.amount]: 'Confirmed amount',
  [SAHYOG_TOTALS_KEYS.unavailableNote]:
    'Contribution history has not been loaded for this Pariwar yet.',
  [SAHYOG_TOTALS_KEYS.offline]: 'Waiting for a connection. Totals will load when connected.',
  [SAHYOG_TOTALS_KEYS.offlineWithData]:
    'Connection lost. Showing earlier totals until the connection returns.',
  // The four generic stat-card-strip keys (owned by `@twt/ui`).
  [STAT_CARD_STRIP_KEYS.unavailableValue]: 'Not available yet',
  [STAT_CARD_STRIP_KEYS.timestamp]: 'Counted at {time}',
  [STAT_CARD_STRIP_KEYS.updating]: 'Updating…',
  [STAT_CARD_STRIP_KEYS.error]: 'Totals could not be loaded.',
};

/**
 * Resolve a key to English, filling `{token}` placeholders. A miss returns the raw key (the
 * member-status precedent) — the strip test asserts no key the strip renders can miss.
 */
export function resolveEn(key: string, params?: Record<string, string>): string {
  const hit = EN[key];
  if (hit === undefined) return key;
  if (params === undefined) return hit;
  return hit.replace(/\{(\w+)\}/g, (match, name: string) => params[name] ?? match);
}
