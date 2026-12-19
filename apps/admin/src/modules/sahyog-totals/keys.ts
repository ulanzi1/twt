// The Sahyog totals strip's SURFACE key catalogue — Story 11b.7 (Task 7; DL6).
//
// ⭐ ONE OWNER PER KEY. This constant owns the heading, the four card labels and the unavailable
// note — the inputs this admin surface supplies to `@twt/ui`'s stat-card-strip presenter. The four
// GENERIC keys (unavailable value, counted-at line, updating hint, error line) are owned by
// `@twt/ui`'s `STAT_CARD_STRIP_KEYS`. `./i18n-en.ts` resolves BOTH sets; the strip test proves every
// key has words. Connection hints belong to this surface because its query owns that state.

export const SAHYOG_TOTALS_KEYS = {
  heading: 'sahyogTotals.heading',
  drives: 'sahyogTotals.card.drives',
  liveDrives: 'sahyogTotals.card.liveDrives',
  members: 'sahyogTotals.card.members',
  amount: 'sahyogTotals.card.amount',
  unavailableNote: 'sahyogTotals.unavailableNote',
  offline: 'sahyogTotals.offline',
  offlineWithData: 'sahyogTotals.offlineWithData',
} as const;
