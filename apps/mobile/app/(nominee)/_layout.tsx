import { Stack } from 'expo-router'

// Nominee route GROUP (Story 9.1) — a plain Stack owning the family's statement page (`index`). The bar with its back arrow is the ROOT Stack's, titled in
// `app/_layout.tsx` (Story 7.25, AC2), as `(claim)` has it; this Stack hides its own, or two bars would stand there. ⛔ No `<Stack.Screen options>` for that bar
// here: it would be sent again while the group is being left.
export default function NomineeLayout() {
  return <Stack screenOptions={{ headerShown: false }} />
}
