import { Stack } from 'expo-router'

// The `/invite` route GROUP (Story 13.7) — the `(peer-request)` pattern: a plain Stack; the root _layout.tsx sets headerShown:false for the
// group. ⚠ The SHARER's screen is `(settings)/invite-teachers` — ⛔ `invite`: a route group is ⛔ a URL segment, so a second `invite.tsx`
// anywhere would claim this same path.
export default function InviteLayout() {
  return <Stack />
}
