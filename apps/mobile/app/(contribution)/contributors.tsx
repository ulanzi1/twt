// Live Contributor List route (Story 8.3, Task 4) — renders the member-facing <PoolContributorList> view.
// Reached from the My Pool card's "View contributors" affordance (<ViewContributorsEntry> → router.push).
// The view self-suppresses to a calm placeholder unless the member has a live assigned pool.

import { Stack } from 'expo-router'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { PoolContributorList } from '../../components/contributor-list/PoolContributorList'

// Story 11b.8 (Task 7 emulator pass, 2026-12-19) — `headerShown: false` hands this screen the whole window, and Android 15 draws
// edge-to-edge: the first line sat UNDER the status bar. The content is padded by the top safe-area inset (MemorialHeader's fix).
export default function ContributorsScreen() {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <Stack.Screen options={{ headerShown: false }} />
      <PoolContributorList />
    </View>
  )
}
