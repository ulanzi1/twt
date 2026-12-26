// The message the member is about to send, and the three ways to send it (Story 13.7, Task 5; AC1, AC3, AC4, AC6, AC11).
//
// The preview IS the text sent: each button sends the `message` of the render it was pressed in. The three buttons are EQUAL — one shape,
// ⛔ a primary. While the link may still arrive (≤ 3 s) a Spinner stands for the preview — NAMED for a screen reader (review round 2,
// CR2-P4: `loading`, the house label) — and the buttons wait.
// ⛔ A count, ⛔ "sent" (the app cannot know — I5), ⛔ a question on leaving (I3). WhatsApp's line is OUR request, ⛔ WhatsApp's rule (TR5).
// Once today's SMS cap is met its words stand where the button was, spoken once; WhatsApp and Other apps stay.
// A button that could not open its app says so in one line, spoken; the next press clears it. A press while something is already opening
// (`busy`) changes nothing on the screen.

import { useState } from 'react'

import { Button, Spinner, Text, YStack } from 'tamagui'

import { inviteMessage, openInviteSms, openInviteWhatsApp, shareInvite, type InviteOpening } from '../../lib/invite-share'
import { recordInviteSmsOpened } from '../../lib/invite-sms-cap'
import { useKnownPeopleT } from '../../lib/known-people-i18n'
import { useSession } from '../../lib/session-context'
import { configuredTrustName } from '../../lib/trust-name'
import { AnnouncedText } from '../peer-request/announce'
import { useInviteLink } from './useInviteLink'
import { useInviteSmsCap } from './useInviteSmsCap'

/** The house shape for a label that must wrap (long Hindi — `ChannelLinkButtons.tsx`). */
function ChannelButton({ label, testID, disabled, onPress }: { label: string; testID: string; disabled: boolean; onPress: () => void }) {
  return (
    <Button
      testID={testID}
      height="auto"
      minH={56}
      py="$2"
      noTextWrap
      accessible={true}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      opacity={disabled ? 0.5 : 1}
      onPress={onPress}
    >
      <Text shrink={1} text="center">
        {label}
      </Text>
    </Button>
  )
}

export function InviteChannels(): React.ReactElement {
  const t = useKnownPeopleT()
  const { session } = useSession()
  const memberId = session?.memberId
  const { invite, waiting } = useInviteLink(true)
  const smsCap = useInviteSmsCap(memberId)
  // `seq` remounts the line, so a second failure is spoken again.
  const [failed, setFailed] = useState<{ seq: number } | null>(null)
  const trustName = configuredTrustName()
  const message = inviteMessage(t, trustName, invite)

  const settle = (opening: InviteOpening) => {
    if (opening.outcome === 'busy') return
    setFailed((was) => (opening.outcome === 'failed' ? { seq: (was?.seq ?? 0) + 1 } : null))
    if (opening.channel === 'sms') smsCap.reread()
  }
  const sms = () => {
    if (smsCap.reread()) return // the cap was met since this button was drawn
    void openInviteSms(message, () => {
      if (memberId !== undefined) recordInviteSmsOpened(memberId, new Date())
    }).then(settle)
  }

  return (
    <YStack gap="$4">
      <YStack gap="$2">
        <Text fontSize="$2" color="$colorPress">
          {t('invite.preview_label')}
        </Text>
        <YStack p="$3" borderWidth={1} borderColor="$borderColor" rounded="$4">
          {waiting ? <Spinner accessible testID="invite-waiting" accessibilityLabel={t('loading')} /> : <AnnouncedText testID="invite-preview" text={message} fontSize="$4" color="$color" />}
        </YStack>
      </YStack>
      <YStack gap="$3">
        <YStack gap="$1">
          <ChannelButton testID="invite-whatsapp" label={t('invite.via_whatsapp')} disabled={waiting} onPress={() => void openInviteWhatsApp(message).then(settle)} />
          <Text fontSize="$2" color="$colorPress">
            {t('invite.whatsapp_hint')}
          </Text>
        </YStack>
        {smsCap.met ? (
          <AnnouncedText testID="invite-sms-enough" text={t('invite.sms_enough')} fontSize="$4" />
        ) : (
          <ChannelButton testID="invite-sms" label={t('invite.via_sms')} disabled={waiting} onPress={sms} />
        )}
        <ChannelButton
          testID="invite-other"
          label={t('invite.via_other')}
          disabled={waiting}
          onPress={() => {
            setFailed(null)
            void shareInvite(t, trustName, invite)
          }}
        />
      </YStack>
      {failed !== null ? <AnnouncedText key={failed.seq} testID="invite-open-failed" kind="error" text={t('invite.open_failed')} /> : null}
    </YStack>
  )
}
