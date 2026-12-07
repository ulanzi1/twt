// The member's "Sign out" entry on Home — Story 13.3a (Task 5.4; AC12; author-commit `2026-12-07-561` (2)).
//
// An understated row in the house style of the other settings entries (chromeless, low prominence), directly ABOVE the withdrawal entry
// (which stays last). It ASKS FIRST with the approved line (BigDev, 2026-12-07): *"Sign out? Anything you have not sent on this phone will
// be lost."* — the member's existing `signOut()` clears unsent drafts, caches and the link target and calls the server logout. Yes ⇒ busy
// ⇒ `await signOut()` (on a throw: stay, say so, ⛔ navigate) ⇒ the ROOT guard shows the login. No ⇒ the question closes. The confirm is
// an inline question, ⛔ a native alert. ⛔ A role choice, ⛔ a phone flag (`2026-12-07-560`).
//
// ⭐ NO timeout of its own here (code review round 2, decision B2, BigDev 2026-12-07). A first patch wrapped `signOut()` in `withTimeout`,
// but `signOut()` clears the drafts and the caches BEFORE it awaits the server logout, so a logout slower than the bound showed "failed"
// while the member stayed signed in with their drafts already gone — and the abandoned `signOut()` could still finish later. The bound
// lives INSIDE `signOut()` (`session-context.tsx`) around the server logout alone, so the local clear always happens and this entry only
// ever sees a throw from the local clear itself.

import { useState } from 'react'

import { useT } from '@twt/i18n/react'
import { Button, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { useSession } from '../../lib/session-context'

export function SignOutEntry() {
  const t = useT()
  const { signOut } = useSession()
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  function ask(): void {
    setFailed(false)
    setAsking(true)
    announce(t('settings.sign_out.confirm'))
  }

  async function confirm(): Promise<void> {
    setBusy(true)
    setFailed(false)
    try {
      await signOut()
    } catch {
      setFailed(true)
      announce(t('lifeEvents.error_generic'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <YStack px="$6" py="$3" gap="$3">
      <Button
        chromeless
        height={40}
        justify="flex-start"
        opacity={0.6}
        disabled={asking}
        accessibilityRole="button"
        accessibilityState={{ disabled: asking, expanded: asking }}
        accessibilityLabel={t('settings.sign_out.entry')}
        onPress={ask}
        testID="sign-out-entry"
      >
        {t('settings.sign_out.entry')}
      </Button>
      {asking ? (
        <YStack gap="$3" testID="sign-out-confirm">
          <Paragraph>{t('settings.sign_out.confirm')}</Paragraph>
          <XStack gap="$3" flexWrap="wrap">
            <Button
              theme="accent"
              noTextWrap
              disabled={busy}
              accessibilityRole="button"
              accessibilityLabel={t('settings.sign_out.yes')}
              accessibilityState={{ disabled: busy }}
              onPress={() => void confirm()}
              testID="sign-out-yes"
            >
              {busy ? <Spinner /> : <Text>{t('settings.sign_out.yes')}</Text>}
            </Button>
            <Button
              chromeless
              noTextWrap
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              onPress={() => setAsking(false)}
              testID="sign-out-no"
            >
              <Text>{t('settings.sign_out.no')}</Text>
            </Button>
          </XStack>
          {failed ? <Paragraph testID="sign-out-failed">{t('lifeEvents.error_generic')}</Paragraph> : null}
        </YStack>
      ) : null}
    </YStack>
  )
}
