// "Invite a colleague" — the understated Home entry (Story 13.7, Task 5; AC1; `2026-12-25-640` QE4 A, QE11 A). Chromeless and low-prominence,
// beside the announcement-channels entry: always there, ⛔ a card, ⛔ a badge, ⛔ a reminder (I3).
//
// Shown ONLY when Home's own two reads say so — ⛔ a NEW request: the joining answer is only watched (`enabled: false`), and
// `useFeeCardsGate()` is the fee cards' own reader mounted once more (its re-reads JOIN theirs — the same query, `cancelRefetch: false`):
//   · the member has JOINED (`useJoiningNextStepAnswer` ⇒ `nextStep: null`) — the message speaks as one of us ("here we … help each other"), ⛔ yet true of anyone else;
//   · the member is ⛔ named as deceased by a standing claim (`useFeeCardsGate`, `false` exactly while one stands, and fail-closed) — the phone may be in the family's hands.
// Loading, or failed with ⛔ data ⇒ ⛔ entry.

import { useRouter } from 'expo-router'
import { Button, Text, YStack } from 'tamagui'

import { useKnownPeopleT } from '../../lib/known-people-i18n'
import { useFeeCardsGate } from '../fee/useFeeCardsGate'
import { useJoiningNextStepAnswer } from '../fee/useJoiningNextStepQuery'

export function InviteTeachersEntry(): React.ReactElement | null {
  const t = useKnownPeopleT()
  const router = useRouter()
  const joining = useJoiningNextStepAnswer()
  const { feeCardsShown } = useFeeCardsGate()
  if (joining.data?.nextStep !== null || !feeCardsShown) return null
  return (
    <YStack px="$6" py="$3">
      <Button
        testID="invite-entry"
        chromeless
        height="auto"
        minH={48}
        py="$2"
        justify="flex-start"
        opacity={0.6}
        noTextWrap
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={t('invite.entry')}
        onPress={() => router.push('/(settings)/invite-teachers')}
      >
        <Text shrink={1}>{t('invite.entry')}</Text>
      </Button>
    </YStack>
  )
}
