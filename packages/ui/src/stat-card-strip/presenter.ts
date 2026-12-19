// The `<StatCardStrip>` presenter — Story 11b.7 (Task 6; AC6). UX-DR20's aggregate-stats strip.
//
// STRICTLY PURE — `(input) → view-model` and NOTHING else (the `pool-progress` rule): ⛔ no
// react / react-native / astro import, ⛔ no API call, ⛔ no DB read, ⛔ no i18n lookup (it emits KEYS),
// ⛔ no numeral or currency formatting (raw integers out; the render layer formats with Latin numerals
// at its boundary — UX-DR73). Same input → same output.
//
// ── SURFACE a corrupt figure, never render it (the pool-progress posture) ────────────────────────
// A negative, fractional or non-finite count or amount THROWS. A strip with fewer than 2 or more
// than 6 cards THROWS (the UX component spec's range).

import { STAT_CARD_STRIP_KEYS } from './i18n-keys.js';
import type { StatCardStripInput, StatCardStripViewModel, StatCardValue } from './view-model.js';

export const STAT_CARD_STRIP_MIN_CARDS = 2;
export const STAT_CARD_STRIP_MAX_CARDS = 6;

/** Throw unless `value` is a non-negative safe integer. */
function assertNonNegativeInteger(value: number, field: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(
      `[deriveStatCardStripViewModel] ${field} must be a non-negative finite integer (got ${String(value)})`,
    );
  }
}

function checkedValue(value: StatCardValue, cardId: string): StatCardValue {
  switch (value.kind) {
    case 'count':
      assertNonNegativeInteger(value.n, `card '${cardId}' count`);
      return { kind: 'count', n: value.n };
    case 'inr':
      assertNonNegativeInteger(value.amount, `card '${cardId}' amount`);
      return { kind: 'inr', amount: value.amount };
    case 'unavailable':
      return { kind: 'unavailable', noteKey: value.noteKey };
  }
}

/** Derive the `<StatCardStrip>` view-model. Pure + synchronous + dependency-free. */
export function deriveStatCardStripViewModel(input: StatCardStripInput): StatCardStripViewModel {
  const n = input.cards.length;
  if (n < STAT_CARD_STRIP_MIN_CARDS || n > STAT_CARD_STRIP_MAX_CARDS) {
    throw new Error(
      `[deriveStatCardStripViewModel] a strip holds ${String(STAT_CARD_STRIP_MIN_CARDS)}–` +
        `${String(STAT_CARD_STRIP_MAX_CARDS)} cards (got ${String(n)})`,
    );
  }
  return {
    headingKey: input.headingKey,
    cards: input.cards.map((c) => ({
      id: c.id,
      labelKey: c.labelKey,
      value: checkedValue(c.value, c.id),
    })),
    asOf: input.asOf,
    unavailableValueKey: STAT_CARD_STRIP_KEYS.unavailableValue,
    timestampKey: STAT_CARD_STRIP_KEYS.timestamp,
  };
}
