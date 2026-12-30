// The (polls) route GROUP — the member survey/poll surface (Story 10.15, Task 9).
//
// A plain Stack (its own headers hidden); the bar with the way back is the root stack's. `index` is the list, `[surveyId]` one poll: the vote, then the result and the decision (Story 7.22). Bilingual via the
// `polls` i18n namespace.
//
// ⚠ DECLARED SUBSTITUTION (Escalation 3): `architecture.md:4234` names
// `apps/mobile/app/p/[pariwarId]/polls/`. This repo's member app uses ROUTE GROUPS — `(helpdesk)`,
// `(claim)`, `(nominee)` — and never a `p/[pariwarId]/` path segment: the pariwarId comes from
// `lib/session-context`, not the URL. Shipping `(polls)` follows the app; the substitution is
// DECLARED here rather than smuggled ([[project_mmkv_asyncstorage_equivalent]] discipline).
// `apps/admin/src/modules/surveys/` and `apps/api/src/modules/surveys/` follow architecture exactly.

import { useT } from '@twt/i18n/react'
import { Stack } from 'expo-router'

export default function PollsLayout(): React.ReactElement {
  const t = useT()
  return (
    <>
      {/* This group's place in the ROOT stack, whose bar otherwise shows the folder's name, "(polls)" (seen on the emulator). */}
      <Stack.Screen options={{ title: t('title', undefined, { namespace: 'polls' }) }} />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  )
}
