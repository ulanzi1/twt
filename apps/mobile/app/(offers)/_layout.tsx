import { Stack } from 'expo-router'

// The `(offers)` route GROUP (Story 12.3, `2026-12-01-538` QE14, QE15) — a plain Stack, the house pattern (`(peer-request)`). The
// group adds ⛔ URL segment, so its screens sit under a REAL `offer/` segment (`/offer/:moduleId/interest`,
// `/offer/:moduleId/partner-page`) and `/offer-interests` — ⛔ a third root dynamic route (`app-link-route-map.test.ts`, G19b).
export default function OffersLayout() {
  return <Stack />
}
