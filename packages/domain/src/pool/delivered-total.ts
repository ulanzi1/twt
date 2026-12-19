// Story 11b.7 (Task 2; DL3, Decision `2026-12-19-614` item 4) — THE ONE DOMAIN SITE that turns a
// pool's confirmed-contribution count into the amount it delivered.
//
// ⭐⭐ EXTRACTED, ⛔ NOT RE-DERIVED. Story 11b.14 hoisted this product inside `public-read.ts`
// (`deliveredTotal`) and wrote there: *"A SECOND `× fixedAmount` ANYWHERE WOULD BE THE DEFECT"*
// (Story 11b.3 D1(c); the canonical producer of the member-facing figure is `@twt/ui`'s
// `pool-progress` presenter, Story 9.12 Decision 3). Story 11b.7's Pariwar totals need the same
// figure per pool, so the product moves HERE and both `public-read.ts` and `sahyog-totals.ts` call
// it — ⛔ a second inline multiplication in either would fork the definition of a money figure.
//
// ⚠ Three OLDER sites multiply the same product with their own clamp / log behaviour
// (`member-drive-list.ts`, `member-drive-detail.ts`, `sahyog-vivran-read.ts`) and are ⛔ not
// migrated here — a migration is not byte-identical (recorded in `deferred-work.md`, "One product,
// three clamp variants").

/**
 * The amount a pool delivered, in whole rupees: `confirmedCount × fixedAmount`, clamped at `0`.
 *
 * ⚠⛔ **CLAMPED AT 0 FOR A NON-POSITIVE `fixed_amount`** (the 2026-09-08 review finding carried over
 * from `public-read.ts`). `pools.fixed_amount` has ⛔ no DB positivity CHECK (migration 0115); a
 * negative value would make the amount negative, which every contract's `.nonnegative()` rejects ⇒
 * a 500 for the whole page. `0` and negatives both resolve to the same silence a zero-assignee
 * pool already gets.
 *
 * Both inputs are integers by schema (`fixed_amount` is `integer NOT NULL`; the count is a SQL
 * `count(*)`), so a non-integer input is ⛔ not specially handled — this is a pure
 * `Math.max(0, n * f)`, byte-identical to the inline expression it replaced.
 */
export function poolDeliveredTotalInr(confirmedCount: number, fixedAmount: number): number {
  return Math.max(0, confirmedCount * fixedAmount);
}
