import { useIsFocused } from '@react-navigation/native'
import { useQueryClient } from '@tanstack/react-query'
import { Stack, useRouter } from 'expo-router'
import { useEffect, useRef } from 'react'

import { clearOffersCache } from '../../components/offer-shelf/offers-cache'
import { useOfferSection } from '../../components/offer-shelf/useOfferSection'
import { useMarketplaceT } from '../../lib/marketplace-i18n'

// The `(offers)` route GROUP (Story 12.3, `2026-12-01-538` QE14, QE15) — a plain Stack, the house pattern (`(peer-request)`). The
// group adds ⛔ URL segment, so its screens sit under a REAL `offer/` segment (`/offer/:moduleId/interest`,
// `/offer/:moduleId/partner-page`) and `/offer-interests` — ⛔ a third root dynamic route (`app-link-route-map.test.ts`, G19b).
// ⚠ The three titles are set HERE, ⛔ by a `<Stack.Screen options>` inside each screen: a screen that re-sent its options while it was
// being popped crashed react-native-screens on Fabric ("ScreenStackFragment added into a non-stack container" — the 2026-12-01 device
// pass, on the interest form's return after "Agree and send").
//
// ⭐ Story 12.4 (`2026-12-02-542` QE3 item 4, QE4) — the group sits BEHIND the same gate as the home shelf (`useOfferSection`), so a
// scheme deep link (`<scheme>://offer-interests`, `…/offer/<id>/interest`) cannot reach an offer screen for a member the Trust shows
// no offers to:
//   · 'present'                                → the Stack (titles unchanged);
//   · never answered yet (loading)             → `null` — no child screen mounts, so no offer query fires;
//   · 'absent' (a definite no)                 → `null` THIS render (the nested Stack and every screen unmount at once — the interest
//     form's held Back cannot hold a screen that is gone), the offers cache cleared, and leave to the EXISTING Home with
//     `router.dismissTo('/(tabs)')` from an effect. ⚠ NEVER `'/'`: it is ⛔ Home (from here it reaches the launch screen, `app/index.tsx`,
//     which only steps back; before that screen it opened `(claim)/index`: 2026-12-02 device pass) — the app's other "go home" calls name `'/(tabs)'` too. ⛔ expo-router's Redirect: it is a `router.replace`, which on the root Stack would swap
//     this group for a SECOND Home;
//   · no answer AFTER an earlier `true` (a blip) → KEEP the open screen and ⛔ clear: an interest whose outcome is unknown must survive
//     (the server still refuses every act of a stopped member);
//   · no answer with no earlier `true`         → `null` and leave to Home (fail-closed).
// ⚠ The leave runs ONLY while this group is the FOCUSED route (`useIsFocused`), and it is re-armed whenever the gate stops saying leave:
// `dismissTo` is a POP_TO and removes every route above `(tabs)`, so a group that leaves while another group (a claim flow opened from
// a notification) is stacked above it would pop THAT screen too. Unfocused AND leaving, the group renders `null` (no offer screen is
// mounted) and the leave waits until the screen above it is gone and this group is on top again; unfocused with a `present` gate it
// keeps rendering its Stack (`keep` does not read `focused`). (Code review 2026-12-02, P2; its re-run, P10.)
export default function OffersLayout() {
  const t = useMarketplaceT()
  const router = useRouter()
  const client = useQueryClient()
  const gate = useOfferSection()
  const focused = useIsFocused()
  const left = useRef(false)
  const keep = gate.state === 'present' || (gate.state === 'no_answer' && gate.lastAnswer === 'present')
  const leave = gate.state === 'absent' || (gate.state === 'no_answer' && gate.status === 'error' && gate.lastAnswer !== 'present')

  useEffect(() => {
    if (!leave) {
      left.current = false
      return
    }
    if (!focused || left.current) return
    left.current = true
    if (gate.state === 'absent') clearOffersCache(client)
    router.dismissTo('/(tabs)')
  }, [leave, focused, gate.state, client, router])

  if (!keep) return null
  return (
    <Stack>
      <Stack.Screen name="offer/[moduleId]/interest" options={{ title: t('interestForm.title') }} />
      <Stack.Screen name="offer/[moduleId]/partner-page" options={{ title: '' }} />
      <Stack.Screen name="offer-interests" options={{ title: t('interests.title') }} />
    </Stack>
  )
}
