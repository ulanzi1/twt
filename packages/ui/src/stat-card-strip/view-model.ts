// The `<StatCardStrip>` input + view-model types — Story 11b.7 (Task 6; AC6).
//
// ⭐ GENERIC: cards in, view-model out. The module knows ⛔ nothing about what is being counted.
//
// ⛔⛔ ANTI-WIDENING (pinned by `tests/stat-card-strip/presenter.test.ts`). The input carries finished
// figures only. ⛔ No denominator, roster size, goal figure, ratio, attested / pending / provisional /
// projected operand, and ⛔ no per-unit amount to multiply: a strip that could compute a ratio or a
// projection could show one, and the strip's first consumer is bound against both (11b.1 (a)–(e)).
// A money card receives its FINISHED total.

/** One card's value — a whole count, a whole-rupee amount, or "cannot be told yet". */
export type StatCardValue =
  | { readonly kind: 'count'; readonly n: number }
  | { readonly kind: 'inr'; readonly amount: number }
  | {
      readonly kind: 'unavailable';
      /** The consuming surface's key for WHY the figure is not available (rendered as a note). */
      readonly noteKey: string;
    };

export interface StatCardInput {
  /** Stable id (the render layer's list key). */
  readonly id: string;
  /** The consuming surface's label key. */
  readonly labelKey: string;
  readonly value: StatCardValue;
}

export interface StatCardStripInput {
  /** The consuming surface's heading key. */
  readonly headingKey: string;
  /** 2–6 cards (the UX component spec); the presenter throws outside that range. */
  readonly cards: readonly StatCardInput[];
  /** When the figures were counted — passed through untouched (the render layer formats it). */
  readonly asOf: string;
}

export interface StatCardViewModel {
  readonly id: string;
  readonly labelKey: string;
  readonly value: StatCardValue;
}

export interface StatCardStripViewModel {
  readonly headingKey: string;
  readonly cards: readonly StatCardViewModel[];
  readonly asOf: string;
  /** The generic key for the value of an `unavailable` card. */
  readonly unavailableValueKey: string;
  /** The generic key for the "counted at" line (`{time}` interpolated by the render layer). */
  readonly timestampKey: string;
}
