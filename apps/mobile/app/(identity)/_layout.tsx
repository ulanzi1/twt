// The (identity) route GROUP — Story 3.16a (DL11): a JOINED member whose identity photos staff could not read sends new ones
// (`send-photos`). Reached ONLY from the Home card's "Send new photos" (DL10 (a)).
//
// ⛔ Header and ⛔ swipe-back: the photos flow's Back lock is the HARDWARE Back only (`BackHandler`), so a visible back arrow or the
// swipe gesture would pop the screen mid-Submit (Trap 14). If a header is ever wanted, guard it with a `beforeRemove` listener on a
// ref — ⛔ `usePreventRemove` ([[project_use_prevent_remove_fabric_pop_crash]]). The screen is NOT named `index` (Trap 9: every group's
// `index` answers to `'/'` too, and from inside its group it is the one that opens).

import { Stack } from 'expo-router'

export default function IdentityLayout(): React.ReactElement {
  return <Stack screenOptions={{ headerShown: false, gestureEnabled: false }} />
}
