// The field worker's HOME — Story 13.3a (Task 5.3; AC4, AC9, AC10, AC12).
//
// "Namaste" (⛔ a name — QE12), the worker's district, their 6-digit code in large Latin digits (its accessible label reads the digits one
// by one), Share (the worker's own words — `lib/field-worker-share.ts`) and Sign out. ⛔ Money, ⛔ anyone else (13-3b), ⛔ visit plans (13-3c).
//
// OFFLINE (AC10): the home query runs with `retry: false` and `gcTime: 0` (TR6 — the shared persister would keep nothing useful and is
// plaintext). While it is in flight the worker's OWN snapshot (if fresh — 24 h) is shown with its "last updated" line, then replaced by
// the answer, which is written back to the snapshot. A load that failed OFFLINE (`TypeError` | `CallTimeoutError`) keeps the snapshot with
// the offline line; Share and Sign out stay available. Any other failure is the ERROR state (a line and "Try again"); a 401 / 403 never is
// — the client wrapper has already routed it (the refusal or the sign-in). The home fetches on mount only.
// ⛔ A list (TR7 — every state is a plain stack). Touch targets are `FIELD_TOUCH_TARGET` (56). Announcements only through `lib/announce.ts`.

import { useEffect, useState } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useQuery } from '@tanstack/react-query'
import { useLocale } from '@twt/i18n/react'
import { Button, H1, H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { announce } from '../../../lib/announce'
import { fieldWorkerApi } from '../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../lib/field-worker-i18n'
import { shareFieldWorkerCode } from '../../../lib/field-worker-share'
import {
  fieldWorkerHomeQueryKey,
  formatUpdatedAt,
  isOfflineFailure,
  readFieldWorkerSnapshot,
  writeFieldWorkerSnapshot,
  type FieldWorkerSnapshot,
} from '../../../lib/field-worker-snapshot'
import { FIELD_TOUCH_TARGET } from '../../../lib/touch-targets'
import { configuredTrustName } from '../../../lib/trust-name'
import { useWorkerSession } from '../../../lib/worker-session-context'

/** "1 2 3 4 5 6" — a screen reader says each digit, never "one hundred and twenty-three thousand…". */
export function codeForReader(code: string): string {
  return code.split('').join(' ')
}

export default function FieldWorkerHomeScreen() {
  const t = useFieldWorkerT()
  const { locale } = useLocale()
  const { workerSession, signOutWorker } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  const [snapshot] = useState<FieldWorkerSnapshot | null>(() => (fieldWorkerId ? readFieldWorkerSnapshot(fieldWorkerId) : null))
  const [signingOut, setSigningOut] = useState(false)
  // The worker group has ⛔ header, so the home clears the status bar itself (device pass: the greeting sat under it).
  const insets = useSafeAreaInsets()

  const home = useQuery({
    queryKey: fieldWorkerHomeQueryKey(fieldWorkerId ?? 'none'),
    queryFn: () => fieldWorkerApi.me(),
    enabled: fieldWorkerId !== null,
    retry: false,
    gcTime: 0,
  })

  useEffect(() => {
    if (home.data && fieldWorkerId) writeFieldWorkerSnapshot(fieldWorkerId, home.data)
  }, [home.data, fieldWorkerId])

  const offline = home.isError && isOfflineFailure(home.error)
  const failed = home.isError && !offline
  useEffect(() => {
    if (offline && snapshot) announce(t('home.offline'))
    // Keyed on the state only — ⛔ `t` (a fresh closure each render: it would re-announce on every render).
  }, [offline, snapshot])

  // The live answer wins; the snapshot covers the load and an offline failure.
  const shown = home.data ?? (home.isPending || offline ? (snapshot?.data ?? null) : null)
  const fromSnapshot = home.data === undefined && shown !== null

  async function onSignOut(): Promise<void> {
    setSigningOut(true)
    try {
      await signOutWorker()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack flex={1} gap="$5" px="$5" pt={insets.top + 24} pb={insets.bottom + 24} bg="$background" testID="field-worker-home">
        <H1 accessibilityRole="header">{t('home.greeting')}</H1>

        {shown !== null ? (
          <YStack gap="$4">
            <YStack gap="$1" accessible accessibilityLabel={`${t('home.district_label')}: ${shown.district}`}>
              <Text color="$colorPress">{t('home.district_label')}</Text>
              <H2 testID="field-worker-district">{shown.district}</H2>
            </YStack>
            <YStack gap="$1" accessible accessibilityLabel={`${t('home.code_label')}: ${codeForReader(shown.code)}`}>
              <Text color="$colorPress">{t('home.code_label')}</Text>
              <Text fontFamily="$body" fontSize={44} lineHeight={52} letterSpacing={4} testID="field-worker-code">
                {shown.code}
              </Text>
            </YStack>
            {fromSnapshot && snapshot !== null ? (
              <Text color="$colorPress" testID="field-worker-last-updated">
                {t('home.last_updated', { time: formatUpdatedAt(new Date(snapshot.writtenAt), locale) })}
              </Text>
            ) : null}
            {offline ? <Paragraph testID="field-worker-offline">{t('home.offline')}</Paragraph> : null}
            <Button
              theme="accent"
              style={{ minHeight: FIELD_TOUCH_TARGET }}
              noTextWrap
              accessibilityRole="button"
              accessibilityLabel={t('home.share')}
              onPress={() => void shareFieldWorkerCode(t, configuredTrustName(), shown.code)}
              testID="field-worker-share"
            >
              <Text>{t('home.share')}</Text>
            </Button>
          </YStack>
        ) : null}

        {shown === null && home.isPending && fieldWorkerId !== null ? <Spinner testID="field-worker-loading" /> : null}

        {shown === null && (failed || offline) ? (
          <YStack gap="$3" testID="field-worker-error">
            <Paragraph>{t('error_generic')}</Paragraph>
            <Button
              style={{ minHeight: FIELD_TOUCH_TARGET }}
              noTextWrap
              accessibilityRole="button"
              onPress={() => void home.refetch()}
              testID="field-worker-retry"
            >
              <Text>{t('retry')}</Text>
            </Button>
          </YStack>
        ) : null}

        <Button
          chromeless
          style={{ minHeight: FIELD_TOUCH_TARGET }}
          noTextWrap
          disabled={signingOut}
          accessibilityRole="button"
          accessibilityState={{ disabled: signingOut }}
          accessibilityLabel={t('home.sign_out')}
          onPress={() => void onSignOut()}
          testID="field-worker-sign-out"
        >
          <Text>{t('home.sign_out')}</Text>
        </Button>
      </YStack>
    </ScrollView>
  )
}
