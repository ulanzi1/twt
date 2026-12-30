// The launch path, "/". This screen is its ONE owner: it only leaves again.
//
// WHY: a launch that no link opened starts at "/". Eleven route groups have an `index` that answers to it, and expo-router
// took the first by file order, `(claim)`: a signed-in member who reopened the app landed on the claim screen.
//
// ⭐ It STEPS BACK. At launch the root Stack holds `(tabs)` (the root layout's `initialRouteName`) with this screen on it, so one
// step back is Home, and there is one Home. ⛔ expo-router's Redirect or `dismissTo('/(tabs)')`: the first adds a second Home
// at launch, the second throws away every screen above the tabs if "/" reaches a running app.
// ⚠ While the app RUNS, expo-router gives "/" to the current section's own `index` first; this screen then gets it only from a
// section that has none, and stepping back leaves the person where they were.
// ⚠ It waits until both sessions are read, so a signed-out person or a field worker is not shown the member's Home meanwhile.
// ⛔ No decision here about who sees what: the root guard (`app/_layout.tsx`) makes it.
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback } from 'react'

import { useSession } from '../lib/session-context'
import { useWorkerSession } from '../lib/worker-session-context'

export default function LaunchScreen() {
  const router = useRouter()
  const { isLoading } = useSession()
  const { isLoading: workerIsLoading } = useWorkerSession()
  const ready = !isLoading && !workerIsLoading
  useFocusEffect(
    useCallback(() => {
      if (!ready) return
      if (router.canGoBack()) router.back()
      else router.replace('/(tabs)')
    }, [router, ready]),
  )
  return null
}
