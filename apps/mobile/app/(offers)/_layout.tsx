import { Stack } from 'expo-router'

import { useMarketplaceT } from '../../lib/marketplace-i18n'

// The `(offers)` route GROUP (Story 12.3, `2026-12-01-538` QE14, QE15) — a plain Stack, the house pattern (`(peer-request)`). The
// group adds ⛔ URL segment, so its screens sit under a REAL `offer/` segment (`/offer/:moduleId/interest`,
// `/offer/:moduleId/partner-page`) and `/offer-interests` — ⛔ a third root dynamic route (`app-link-route-map.test.ts`, G19b).
// ⚠ The three titles are set HERE, ⛔ by a `<Stack.Screen options>` inside each screen: a screen that re-sent its options while it was
// being popped crashed react-native-screens on Fabric ("ScreenStackFragment added into a non-stack container" — the 2026-12-01 device
// pass, on the interest form's return after "Agree and send").
export default function OffersLayout() {
  const t = useMarketplaceT()
  return (
    <Stack>
      <Stack.Screen name="offer/[moduleId]/interest" options={{ title: t('interestForm.title') }} />
      <Stack.Screen name="offer/[moduleId]/partner-page" options={{ title: '' }} />
      <Stack.Screen name="offer-interests" options={{ title: t('interests.title') }} />
    </Stack>
  )
}
