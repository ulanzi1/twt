// The `<StatCardStrip>` GENERIC i18n KEY catalogue — Story 11b.7 (Task 6; AC6, DL6).
//
// ⭐ ONE OWNER PER KEY. This module owns ONLY the four keys every strip needs whatever it counts:
//   · `unavailableValue` — the value shown in a card whose figure cannot be told yet (⛔ never `0`);
//   · `timestamp`        — the "when were these counted" line (`{time}` interpolated by the render layer);
//   · `updating`         — the hint shown while a refetch is in flight (render-layer state);
//   · `error`            — the one line shown when the figures could not be loaded (render-layer state).
// The presenter EMITS the first two in its view-model; the render layer reads the last two from here,
// because only it knows the query state. The heading, every card label and every unavailable NOTE are
// INPUTS the consuming surface supplies from its own key catalogue.
//
// ⚠ These keys are resolved by the consuming app's own copy table. ⛔ None is registered in
// `packages/i18n/locales/*` (no member surface renders a stat strip today), so no locale-parity gate
// applies — the consuming app proves every key resolves to words.

export const STAT_CARD_STRIP_KEYS = {
  unavailableValue: 'stat_card_strip.unavailable_value',
  timestamp: 'stat_card_strip.counted_at',
  updating: 'stat_card_strip.updating',
  error: 'stat_card_strip.load_error',
} as const;
