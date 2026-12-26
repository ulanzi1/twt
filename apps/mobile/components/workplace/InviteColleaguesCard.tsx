// Home card (b) — *"Invite your colleagues to join"* (Story 6.36c, AC6; `hasWorkplace`; RV5). NEUTRAL: ⛔ a word about
// whether other members are at the workplace (SW16 (2) — ⛔ a disclosure). *"Invite"* opens the invite screen (Story 13.7 —
// until then it opened the share sheet itself), where the member sees their message and picks how to send it; *"Add people
// who know you"* ONLY when the member may name people (`canNamePeople` — `-333` call 1).
// Story 13.7a — shown only to a member who may invite (`lib/home-cards.ts`); both buttons take the house wrapping shape (13.7-CR2-W1), so
// a long Hindi label at a large font size can wrap in a growing button, ⛔ a fixed 56.

import { useRouter } from 'expo-router'
import { Button, Text } from 'tamagui'

import { useKnownPeopleT } from '../../lib/known-people-i18n'
import { useWorkplaceT } from '../../lib/workplace-i18n'
import { HomeReminderCard } from '../home/HomeReminderCard'

export function InviteColleaguesCard({ canNamePeople, onDismiss }: { canNamePeople: boolean; onDismiss: () => void }) {
  const t = useWorkplaceT()
  const kt = useKnownPeopleT()
  const router = useRouter()
  const addPeople = kt('card.add_people')
  return (
    <HomeReminderCard title={t('card.invite_title')} body={t('card.invite_body')} dismissLabel={t('card.dismiss')} onDismiss={onDismiss}>
      <Button
        theme="accent"
        height="auto"
        minH={56}
        py="$2"
        noTextWrap
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel={t('card.invite_action')}
        onPress={() => router.push('/(settings)/invite-teachers')}
      >
        <Text shrink={1} text="center">
          {t('card.invite_action')}
        </Text>
      </Button>
      {canNamePeople ? (
        <Button
          height="auto"
          minH={56}
          py="$2"
          noTextWrap
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel={addPeople}
          onPress={() => router.push('/(life-events)/known-people')}
        >
          <Text shrink={1} text="center">
            {addPeople}
          </Text>
        </Button>
      ) : null}
    </HomeReminderCard>
  )
}
