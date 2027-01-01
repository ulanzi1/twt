// The way to the Privacy Policy — Story 2.9 (Task 5.3; AC 9, 10; `2027-01-01-775` DL4, DL6).
//
// One link in four places: Home under "Terms & Conditions", the sign-in page, the terms step of joining, and the claim's consent page. It
// opens the PUBLIC page in the app's language (⛔ an in-app page — `lib/public-site.ts` says why); until the policy is published that
// page says so. Nothing waits on it, and nothing is recorded.
//
// ⛔ It looks its words up itself and takes only WHICH: on the consent page `t` is `useClaimT()`, which reads the claim file alone.

import { useLocale, useT } from '@twt/i18n/react'
import { Linking } from 'react-native'
import { Button, Text } from 'tamagui'

import { privacyUrl } from '../../lib/public-site'

/** `title`: "Privacy Policy". `link`: "Privacy Policy: how we use your information", where someone is about to agree to something. */
export function PrivacyPolicyLink({ words }: { words: 'title' | 'link' }) {
  const t = useT()
  const { locale } = useLocale()
  const label = words === 'title' ? t('privacy.title') : t('privacy.link')

  async function onOpen(): Promise<void> {
    try {
      await Linking.openURL(privacyUrl(locale))
    } catch {
      // No browser / the OS rejected the link — fail quietly, as `TermsEntry` does.
    }
  }

  return (
    <Button
      chromeless
      // The longer words take two lines on a small phone, more with a large font: the button grows, ⛔ a fixed height that cuts them.
      height="auto"
      minH={44}
      py="$2"
      // On Home it stands in a row of plain buttons and keeps their side padding; in a form it starts where the text starts.
      px={words === 'link' ? '$0' : '$4'}
      noTextWrap
      justify="flex-start"
      // ⛔ `role="link"`: a tamagui `Button` says "button" by itself, and `role` wins over `accessibilityRole` (Story 2.8).
      accessible={true}
      role="link"
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onOpen}
      testID="privacy-policy-link"
    >
      {/* In the middle of a form the longer words are underlined: they must not pass for one more sentence to read. */}
      <Text shrink={1} textDecorationLine={words === 'link' ? 'underline' : 'none'}>
        {label}
      </Text>
    </Button>
  )
}
