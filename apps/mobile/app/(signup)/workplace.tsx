// Signup — WHERE DO YOU WORK? (Story 6.36a, Task 5; AC5; `2026-10-14-330` SW7). A REQUIRED step between `kyc` and
// `nominees` that ⛔ never blocks a signup: every member can answer it (a school · an office · *"My workplace isn't
// listed"* · *"I have retired"*), and a Pariwar with ⛔ imported list shows today's free-text district box. It writes the
// member's FIRST posting row (`POST /member/life-events/posting`), then goes on to `designation` (Story 3.20; before 3.20: `nominees`). ⛔ Skippable: *"Continue"*
// is enabled only by a valid answer. *"Step N of M"* counts it (`lib/wizard-steps.ts`).
//
// ⚠ Typed routes refuse computed hrefs — the next step is the inline literal (`lib/wizard-steps.ts`'s note).

import { useRouter } from 'expo-router'
import { Spinner, YStack } from 'tamagui'

import { FilledInBy } from '../../components/registration-draft/DraftNotices'
import { useStepDraft } from '../../components/registration-draft/useRegistrationDraft'
import { WorkplacePicker } from '../../components/workplace/WorkplacePicker'
import { useWorkplaceT } from '../../lib/workplace-i18n'

export default function SignupWorkplaceScreen() {
  const t = useWorkplaceT()
  const router = useRouter()
  // Story 13.9 (AC9) — what a field worker filled in, if anything: the picker reads it ONCE, so it waits (at most 5 s) for the answer.
  const { ready, draft, formKey } = useStepDraft()
  if (!ready) {
    return (
      <YStack flex={1} justify="center" items="center" bg="$background">
        <Spinner accessibilityLabel={t('districts_loading')} />
      </YStack>
    )
  }
  const filled = draft?.contents.workplace ?? null
  return (
    <WorkplacePicker
      key={formKey}
      submitLabel={t('continue')}
      onSaved={() => router.replace('/(signup)/designation')}
      {...(draft !== null && filled !== null ? { initial: filled, note: <FilledInBy name={draft.workerName} /> } : {})}
    />
  )
}
