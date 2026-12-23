// Member-facing `<MemberStatusPanel>` (Story 4.7, Task 6; AC2 + AC3). The member's OWN status surface,
// reachable from Home (D6-A). Renders the SAME shared framework-agnostic view-model the admin panel does
// (`@twt/ui` `buildMemberStatusViewModel`, variant 'member') — so the two panels can never drift on
// eligibility — but:
//   · identity / Aadhaar / KYC are NOT re-displayed (AC2a — the presenter sets identitySuppressed) ;
//   · provenance is simplified to "what applies to you" (AC2b) — the section prose, NOT the admin
//     rule-by-rule clause-id audit trace;
//   · every visible string is Hindi-first via @twt/i18n (AC2c, freeze row 10) — the presenter emits KEYS,
//     this screen resolves them with `useT()`.
// Accessibility (AC3): a labelled header, sections as a labelled list with announced statuses, full-prose
// (never error-code) explanations, and an appeal CTA reachable from every failure state.
// Story 3.19a (AC6) — the presenter is told the fee switch (`feeOptionalForStatus`): while the fee is optional ⛔ "Days remaining
// until lapse", and once the paid-for year has ended ⛔ the paid-through line or "Valid through" (Home's "Membership fee" card asks).

import { buildMemberStatusViewModel } from '@twt/ui'
import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { ScrollView } from 'react-native'
import { Button, H2, Paragraph, Text, YStack } from 'tamagui'

import { useVyawasthaShulkStatusQuery } from '../../components/fee/useVyawasthaShulkStatusQuery'
import { feeOptionalForStatus } from '../../components/member-status/fee-optional-for-status'
import { PersonalEventAssertion } from '../../components/member-status/PersonalEventAssertion'
import { useMemberValidityQuery } from '../../components/member-status/useMemberValidityQuery'
import { useSession } from '../../lib/session-context'

export default function MembershipStatusScreen() {
  const t = useT()
  const router = useRouter()
  const { session } = useSession()
  const { data, isLoading, isError } = useMemberValidityQuery()
  const feeStatus = useVyawasthaShulkStatusQuery()

  if (isLoading) {
    return (
      <YStack flex={1} px="$6" py="$6" bg="$background">
        <Text accessibilityRole="text" accessibilityLiveRegion="polite">
          {t('memberStatus.loading')}
        </Text>
      </YStack>
    )
  }
  if (isError || !data) {
    return (
      <YStack flex={1} px="$6" py="$6" bg="$background">
        <Text accessibilityRole="alert" color="$red10">
          {t('memberStatus.error')}
        </Text>
      </YStack>
    )
  }

  const vm = buildMemberStatusViewModel(data.validity, { variant: 'member', feeOptional: feeOptionalForStatus(feeStatus) })
  const sections = vm.sections.filter((s) => s.id !== 'headline' && s.visible)

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack gap="$4" px="$6" py="$6" bg="$background">
        <H2 accessibilityRole="header">{t('memberStatus.title')}</H2>

        {/* Headline standing + validity window. */}
        <YStack gap="$1">
          <Text fontWeight="700" fontSize="$6" accessibilityRole="text">
            {t(vm.headlineKey)}
          </Text>
          {vm.validityWindow.validThrough ? (
            <Text color="$colorPress" fontSize="$2">
              {t('memberStatus.validThrough')}{' '}
              {new Date(vm.validityWindow.validThrough).toLocaleDateString()}
            </Text>
          ) : null}
          {/*
            Story 10.10 (AC9) — the member is owed FULL PROSE, not an error code, and it must sit
            with the headline it explains. Without this the panel said "Under review" / "Membership
            ended" and offered an appeal button while never saying WHY, which is the whole reason
            the moderation flag is member-visible in the first place.
            `{reason}` is REQUIRED: `t()` throws on a missing interpolation param.
          */}
          {vm.moderationNotice ? (
            <Text
              accessibilityRole="text"
              color="$red11"
              fontSize="$3"
              mt="$2"
              testID="member-status-moderation-notice"
            >
              {t(vm.moderationNotice.detailKey, {
                reason: t(vm.moderationNotice.reasonLabelKey),
              })}
            </Text>
          ) : null}
        </YStack>

        {/* Sections (b)–(g) — simplified "what applies to you" (AC2b): prose only, no clause-id trace. */}
        <YStack gap="$3" accessibilityLabel={t('memberStatus.whatApplies')}>
          {sections.map((s) => (
            <YStack
              key={s.id}
              gap="$1"
              p="$3"
              borderWidth={1}
              borderColor="$borderColor"
              rounded="$4"
              accessibilityRole="summary"
            >
              <Text fontWeight="600">{t(s.titleKey)}</Text>
              {s.detailKeys.map((k) => (
                <Text key={k} color="$colorPress" fontSize="$2" accessibilityRole="text">
                  {t(k)}
                </Text>
              ))}
            </YStack>
          ))}
        </YStack>

        {/*
          Story 10.26 (AC7) — the personal-event ASSERTION, on the member's OWN record, which is
          literally "in my record" from the user story. Placed AFTER the sections that state where
          the member stands and BEFORE the appeal CTA: it is not an appeal and must not read as one.
          The affordance discloses the Niyamavali's answer BEFORE the member commits, and it grants
          nothing — see the component header and `docs/legal/niyamavali.md:81`.
        */}
        <PersonalEventAssertion
          pariwarId={session?.pariwarId}
          onOpenHelpdesk={() => router.push('/(helpdesk)')}
        />

        {/*
          Appeal CTA — reachable from every failure state (AC3 + UX).

          ⭐ Story 10.22 gave this button a destination. It rendered with NO `onPress` at all from
          Story 4.7 until now, while the shipped notice copy promised a suspended member they could
          "request a review from your membership status page" in both locales. Niyamavali §8.8
          (Decision `2026-08-15-121`) is what makes that sentence true.

          ⚠ TWO predicates, deliberately. `showAppealCta` covers every failure state INCLUDING the
          two EXPIRED ones — correct for "offer a way to ask someone to look again". But an expired
          member is under no moderation and has no act to appeal, so routing them to the §8.8 form
          would earn a 422 `member_moderation.appeal_not_appealable`: a dead end that reads as a
          broken product. `showModerationAppealCta` is the narrower set that actually has an act.
          ⛔ Do not collapse the two.
        */}
        {vm.showModerationAppealCta ? (
          <Button
            accessibilityRole="button"
            accessibilityLabel={t('moderation.appeal.title')}
            theme="red"
            onPress={() => router.push('/(membership)/appeal')}
          >
            {t('memberStatus.appealCta')}
          </Button>
        ) : vm.showAppealCta ? (
          // An expired member: the same affordance, routed to the helpdesk, which is where a renewal
          // or eligibility question is actually answered. ⛔ NOT the §8.8 appeal form.
          <Button
            accessibilityRole="button"
            accessibilityLabel={t('memberStatus.appealCta')}
            theme="red"
            onPress={() => router.push('/(helpdesk)')}
          >
            {t('memberStatus.appealCta')}
          </Button>
        ) : null}

        <Paragraph color="$colorPress" fontSize="$1">
          {t('memberStatus.intro')}
        </Paragraph>
      </YStack>
    </ScrollView>
  )
}
