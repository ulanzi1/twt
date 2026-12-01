// The member's partner offers — the pure helpers the shelf, the card and the screens share (Story 12.3, Task 8).

import type { MemberOfferCountKind } from '@twt/contracts'

/** An IST date `YYYY-MM-DD` shown DD-MM-YYYY (the house form — `PeerRequestList`) — never a locale date formatter. */
export function showDate(iso: string): string {
  return iso.split('-').reverse().join('-')
}

/** The partner's (or offer's) name in the app's language. */
export function inLocale(locale: string, en: string, hi: string): string {
  return locale === 'hi' ? hi : en
}

/** One card-count event (≤ 20 per batch — the server's bound). */
export interface OfferCountEvent {
  readonly module_id: string
  readonly kind: MemberOfferCountKind
}

/** Split events into batches of at most `max` (the route takes 1–20). */
export function countBatches(events: readonly OfferCountEvent[], max = 20): OfferCountEvent[][] {
  const out: OfferCountEvent[][] = []
  for (let i = 0; i < events.length; i += max) out.push(events.slice(i, i + max))
  return out
}

/**
 * QE12 A / TR27 — the `card_shown` events for the cards on screen that were NOT already counted in this shelf load. `seen` is the
 * load's own set (component state, ⛔ MMKV); it is updated in place.
 */
export function newlyShownCards(items: readonly { module_id: string; lead_route: string }[], seen: Set<string>): OfferCountEvent[] {
  const out: OfferCountEvent[] = []
  for (const i of items) {
    if (i.lead_route !== 'partner_form' || seen.has(i.module_id)) continue
    seen.add(i.module_id)
    out.push({ module_id: i.module_id, kind: 'card_shown' })
  }
  return out
}
