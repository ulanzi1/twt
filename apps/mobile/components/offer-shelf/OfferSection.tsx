// The partner-offers SECTION on the home screen — the shelf behind its gate (Story 12.4, Task 3; Decision `2026-12-02-542` QE3, QE4).
//
// Renders `<OfferShelf />` ONLY while the gate (`useOfferSection`) says 'present'. On anything else it renders `null`: the shelf never
// MOUNTS, so none of its queries exists, no card is counted, there is no heading, no "Show more", no interests link — ⛔ a placeholder,
// ⛔ an "unavailable" line, ⛔ a spacer (I3).
// ⭐ On EVERY definite 'absent' (each new successful `false`, ⛔ only a present → absent transition, which would miss present → no answer
// → absent) the offers cache is cleared — queries AND mutations, the `(offers)` screens' too — and the counted set is reset. ⛔ On
// 'no_answer': a re-read that merely failed must never wipe an interest whose outcome is still unknown (QE4).
// The counted set (`card_shown` once per card per load — 12.3 TR27) lives HERE, ⛔ in `OfferShelf`: this component stays mounted through a
// network blip that unmounts and remounts the shelf, so a card already counted is never counted twice (QE3 item 5). It is reset on a
// definite 'absent' and on an account change.

import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'

import { OfferShelf } from './OfferShelf'
import { clearOffersCache } from './offers-cache'
import { useOfferSection } from './useOfferSection'

export function OfferSection(): React.ReactElement | null {
  const gate = useOfferSection()
  const client = useQueryClient()
  const shown = useRef(new Set<string>())

  useEffect(() => {
    shown.current.clear()
  }, [gate.account])

  useEffect(() => {
    if (gate.state !== 'absent') return
    clearOffersCache(client)
    shown.current.clear()
  }, [gate.state, gate.dataUpdatedAt, client])

  if (gate.state !== 'present') return null
  return <OfferShelf shown={shown.current} gateUpdatedAt={gate.dataUpdatedAt} />
}
