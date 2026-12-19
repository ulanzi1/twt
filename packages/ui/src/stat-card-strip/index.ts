// @twt/ui `<StatCardStrip>` shared logic — Story 11b.7 (UX-DR20's aggregate-stats strip).
//
// The framework-agnostic presenter (pure view-model builder): cards in, view-model out. ⛔ No
// react / react-native / astro here — only the pure function, its types and the generic key
// catalogue. Its first render layer is the admin console (Decision `2026-12-19-614`); a public or
// member render needs its own ruling first.

export {
  STAT_CARD_STRIP_MAX_CARDS,
  STAT_CARD_STRIP_MIN_CARDS,
  deriveStatCardStripViewModel,
} from './presenter.js';
export { STAT_CARD_STRIP_KEYS } from './i18n-keys.js';
export type {
  StatCardInput,
  StatCardStripInput,
  StatCardStripViewModel,
  StatCardValue,
  StatCardViewModel,
} from './view-model.js';
