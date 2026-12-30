// Story 3.16a (DL11; `2026-11-29-531` Q1 (b) B) — send the identity photos again, from Home's card ("Send new photos"). The SAME
// photos flow as signup in `mode="resend"`: consent (reused when current), PAN → Aadhaar (the gate) → selfie → review → "Send these
// photos" (`…/kyc/documents/resend`). ⛔ Name or date (`-546` O2 (A)), ⛔ the typed-in route.
//
// Every way out — sent, refused, or a Submit whose answer was lost — goes back to Home with `dismissTo('/(tabs)')`: Home's card
// re-reads on focus and tells the truth ("we have your new photos" or the offer again). ⛔ `'/'` — the launch screen (`app/index.tsx`), ⛔ Home
// ([[project_expo_router_slash_resolves_to_claim_index]]); ⛔ a "sent" screen of its own (none is ruled — `-547` Q2 B is the card).

import { useRouter } from 'expo-router'

import { IdentityDocumentsFlow } from '../../components/identity-documents/IdentityDocumentsFlow'

/** Where every way out of the re-send goes (a source test forbids `'/'` in this group). */
export const SEND_PHOTOS_LEAVE_HREF = '/(tabs)' as const

export default function SendPhotosScreen(): React.ReactElement {
  const router = useRouter()
  return <IdentityDocumentsFlow mode="resend" onLeave={() => router.dismissTo(SEND_PHOTOS_LEAVE_HREF)} />
}
