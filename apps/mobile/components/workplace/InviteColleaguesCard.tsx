// Home card (b) — *"Invite your colleagues to join"* (Story 6.36c, AC6; `hasWorkplace`; RV5). NEUTRAL: ⛔ a word about
// whether other members are at the workplace (SW16 (2) — ⛔ a disclosure). *"Invite"* opens the invite screen (Story 13.7 —
// until then it opened the share sheet itself), where the member sees their message and picks how to send it; *"Add people
// who know you"* ONLY when the member may name people (`canNamePeople` — `-333` call 1).

import { useRouter } from 'expo-router'
import { Button } from 'tamagui'

import { useKnownPeopleT } from '../../lib/known-people-i18n'
import { useWorkplaceT } from '../../lib/workplace-i18n'
import { HomeReminderCard } from '../home/HomeReminderCard'

export function InviteColleaguesCard({ canNamePeople, onDismiss }: { canNamePeople: boolean; onDismiss: () => void }) {
  const t = useWorkplaceT()
  const kt = useKnownPeopleT()
  const router = useRouter()
  return (
    <HomeReminderCard title={t('card.invite_title')} body={t('card.invite_body')} dismissLabel={t('card.dismiss')} onDismiss={onDismiss}>
      <Button theme="accent" height={56} accessibilityRole="button" onPress={() => router.push('/(settings)/invite-teachers')}>
        {t('card.invite_action')}
      </Button>
      {canNamePeople ? (
        <Button height={56} accessibilityRole="button" onPress={() => router.push('/(life-events)/known-people')}>
          {kt('card.add_people')}
        </Button>
      ) : null}
    </HomeReminderCard>
  )
}
