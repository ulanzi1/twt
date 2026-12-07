import { Stack } from 'expo-router'

// Story 13.3a — the FIELD WORKER's route group (its home, `/field-worker`). Being a group does not protect it: the ROOT guard
// (`app/_layout.tsx` `useRootGuard`) admits only a signed-in worker here and sends everyone else away.
export default function FieldWorkerLayout() {
  return <Stack screenOptions={{ headerShown: false }} />
}
