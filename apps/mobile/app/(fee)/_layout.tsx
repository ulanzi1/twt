import { Stack } from 'expo-router'

// Story 3.17 (DL6 (a)) — the joining-fee group: ONE screen (joining-fee.tsx), "pay the membership fee at any time",
// OUTSIDE the signup wizard. A plain Stack so the OS-chrome back button returns to the home tab — exactly like
// `(renewal)`. No wizard progress bar. The root _layout.tsx sets headerShown:false for this group so this inner Stack
// owns its own header. ⚠ The file is `joining-fee.tsx`, ⛔ `pay.tsx`: route groups are not part of the URL, and `/pay` is
// already `(contribution)/pay.tsx`.
export default function FeeLayout() {
  return <Stack />
}
