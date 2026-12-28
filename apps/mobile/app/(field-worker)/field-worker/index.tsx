// The field worker's HOME — Story 13.3a (Task 5.3; AC4, AC9, AC10, AC12).
//
// "Namaste" (⛔ a name — QE12), the worker's district, their 6-digit code in large Latin digits (its accessible label reads the digits one
// by one), Share (the worker's own words — `lib/field-worker-share.ts`) and Sign out. ⛔ Money.
// Story 13.3c (Task 5.2; AC8; I10): "Your visits" — OUTSIDE the counts block (it shows whether or not the people list is on): the
// worker's next ≤ 3 planned visits from `/me`'s `nextVisits` (or the snapshot's), filtered AT RENDER to `plannedOn >= todayInIst(now)`
// (an offline copy may be a day old), each ONE labelled line (date `DD-MM-YYYY`, kind, people expected — Latin digits); "No visits
// planned" ONLY when the list cannot be hiding a later visit — a list that was cut at three (or derived from one after a write: the
// phone's `nextVisitsPartial` marker) and now filters to nothing says nothing; only the entry when `nextVisits` is `null` (the server
// could not read it — `-567`) or a SAVED copy has none (a 13.3b-era copy — I10); and the entry "Plan and see visits" (the visits screen).
// Story 13.3b (Task 3.1; AC10): while `/me` (or its snapshot) carries `counts`, the THREE COUNTS (four until 13.3f — Latin digits, `formatCount`), the line
// "This is not a payment statement." and "See the people" (the people page); while `counts` is `null` (the people list is off in this
// Pariwar) none of those — and the people page's offline copy is cleared. ⛔ Anyone else's name or details on THIS screen.
//
// OFFLINE (AC10): the home query runs with `retry: false` and `gcTime: 0` (TR6 — the shared persister would keep nothing useful and is
// plaintext). While it is in flight the worker's OWN snapshot (if fresh — 24 h) is shown with its "last updated" line, then replaced by
// the answer, which is written back to the snapshot. A load that failed OFFLINE (`TypeError` | `CallTimeoutError`) keeps the snapshot with
// the offline line AND a "Try again" (a worker who walks back into coverage must not have to kill the app); Share and Sign out stay
// available. Any other failure is the ERROR state (a line and "Try again"); a 401 / 403 never is — the client wrapper has already routed it
// (the refusal or the sign-in). The home fetches on mount, and again on "Try again". EVERY state a worker can reach is ANNOUNCED
// (checklist family 13 (d)): the bare loading spinner (the common "Loading…"), the offline line, the error line, a failed sign-out, and a
// "Try again" pressed with the SAVED code on screen (no spinner shows then — the line and the button unmount, so the retry is announced).
// ⛔ A list (TR7 — every state is a plain stack). Touch targets are `FIELD_TOUCH_TARGET` (56). Announcements only through `lib/announce.ts`.

import { useEffect, useMemo, useState } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useQuery } from '@tanstack/react-query'
import { useLocale, useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, H1, H2, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui'

import { announce } from '../../../lib/announce'
import { fieldWorkerApi } from '../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../lib/field-worker-i18n'
import { clearFieldWorkerPeopleSnapshot, purgeStaleFieldWorkerPeopleSnapshots } from '../../../lib/field-worker-people-snapshot'
import { purgeStaleFieldWorkerVisitsSnapshots } from '../../../lib/field-worker-visits-snapshot'
import { shareFieldWorkerCode } from '../../../lib/field-worker-share'
import { nextVisitsPartial } from '../../../lib/field-worker-visit-form'
import {
  fieldWorkerHomeQueryKey,
  formatUpdatedAt,
  isOfflineFailure,
  readFieldWorkerSnapshot,
  writeFieldWorkerSnapshot,
  type FieldWorkerSnapshot,
} from '../../../lib/field-worker-snapshot'
import { formatCount } from '../../../lib/format-count'
import { toDisplayDate, todayInIst } from '../../../lib/peer-request'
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
  const tCommon = useT()
  const router = useRouter()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  // Story 13.3c (AC11; 13.3b-F-R4-1) — the saved copy is read WHENEVER the worker id becomes known (⛔ once, in a `useState` initialiser: a
  // home mounted before the id was known never read it again). `useMemo`, ⛔ a plain read at render: a fresh object each render would
  // re-fire the announce effect below on every render.
  const snapshot = useMemo<FieldWorkerSnapshot | null>(() => (fieldWorkerId ? readFieldWorkerSnapshot(fieldWorkerId) : null), [fieldWorkerId])
  const hasSnapshot = snapshot !== null
  const [signingOut, setSigningOut] = useState(false)
  const [signOutFailed, setSignOutFailed] = useState(false)
  // A "Try again" pressed while the saved code is showing (the offline state): the offline line and the button unmount at once and no
  // spinner shows (a snapshot is on screen), so a screen-reader user would hear nothing — the retry is announced instead.
  const [retryingOffline, setRetryingOffline] = useState(false)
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
    // 13.3b (I11) — the list is off in this Pariwar: the people page's offline copy goes too.
    if (home.data && (home.data.counts ?? null) === null && fieldWorkerId) clearFieldWorkerPeopleSnapshot(fieldWorkerId)
  }, [home.data, fieldWorkerId])

  // Code review 2026-12-08 — one of THREE sweep points for the people copy's 24 hours (the guarantee is the session provider's, at every
  // launch whose session read succeeds and every foreground return — a phone with no session never mounts this screen): a copy that is
  // stale, or whose worker id this phone has forgotten, is purged on every home open.
  useEffect(() => {
    purgeStaleFieldWorkerPeopleSnapshots(fieldWorkerId)
    purgeStaleFieldWorkerVisitsSnapshots(fieldWorkerId) // 13.3c (AC10) — the visits copy's own sweep, beside the people copy's
  }, [fieldWorkerId])

  const offline = home.isError && isOfflineFailure(home.error)
  const failed = home.isError && !offline

  // The live answer wins; the snapshot covers the load and an offline failure.
  const shown = home.data ?? (home.isPending || offline ? (snapshot?.data ?? null) : null)
  const fromSnapshot = home.data === undefined && shown !== null
  // 13.3b — the counts, or `null` (the list is off; a 13.3a-shaped snapshot reads as `null` too). Three since 13.3f (`-578` Q2 C).
  const counts = shown?.counts ?? null
  const loadingBare = shown === null && home.isPending && fieldWorkerId !== null
  // 13.3c — the next visits, filtered at render by the IST day (an offline copy may be a day old); `undefined` ⇒ a saved copy without
  // them (I10): the entry only.
  const todayIst = todayInIst(new Date())
  const nextVisits = shown?.nextVisits?.filter((v) => v.plannedOn >= todayIst)
  // Code review 2026-12-09 — a list that was cut at three (or derived from one after a write) and now filters to NOTHING is ⛔ "none": a
  // later visit may exist (the app kept alive past IST midnight; an offline copy up to a day old). The entry alone then, as for no list.
  const visitsUnknown = nextVisits !== undefined && nextVisits.length === 0 && nextVisitsPartial(shown)

  useEffect(() => {
    // Offline with a saved code ⇒ the offline line; a failed load, or offline with nothing saved ⇒ the error line (both are on screen).
    if (offline && hasSnapshot) announce(t('home.offline'))
    else if (failed || offline) announce(t('error_generic'))
    // Keyed on the state only — ⛔ `t` (a fresh closure each render: it would re-announce on every render). 13.3c — on the snapshot's
    // PRESENCE, ⛔ its object (the `people.tsx` shape).
  }, [offline, failed, hasSnapshot])
  useEffect(() => {
    if (loadingBare) announce(tCommon('loading'))
    // Keyed on the state only — ⛔ `tCommon` (the same fresh closure).
  }, [loadingBare])
  useEffect(() => {
    if (retryingOffline) announce(tCommon('loading'))
    // Keyed on the boolean only — ⛔ `tCommon` (the same fresh closure).
  }, [retryingOffline])

  function onRetryOffline(): void {
    setRetryingOffline(true)
    void home.refetch().finally(() => setRetryingOffline(false))
  }

  async function onSignOut(): Promise<void> {
    setSigningOut(true)
    setSignOutFailed(false)
    try {
      await signOutWorker()
    } catch {
      // The phone could not clear its own session (a SecureStore failure): say so and keep the button usable — ⛔ a silent no-op.
      setSignOutFailed(true)
      announce(t('error_generic'))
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
              {/* 44 / 52 is no token in the type scale: `$10` is 36 / 44 (smaller than the hero the device pass attested at font 2.0 and
                  360 dp) and `$11` is 48 / 56 (wider, not attested). AC9 asks for tokens; the numbers stay until a device pass re-attests one. */}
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
            {offline ? (
              <Button
                style={{ minHeight: FIELD_TOUCH_TARGET }}
                noTextWrap
                accessibilityRole="button"
                onPress={onRetryOffline}
                testID="field-worker-retry"
              >
                <Text>{t('retry')}</Text>
              </Button>
            ) : null}
            {counts !== null ? (
              <YStack gap="$2" testID="field-worker-counts">
                {(
                  [
                    ['home.counts_used_code', counts.usedCode, 'used-code'],
                    ['home.counts_identity_checked', counts.identityChecked, 'identity-checked'],
                    ['home.counts_fee_paid', counts.feePaid, 'fee-paid'],
                  ] as const
                ).map(([key, n, id]) => (
                  <XStack
                    key={id}
                    gap="$3"
                    items="center"
                    accessible
                    accessibilityLabel={`${t(key)}: ${formatCount(n)}`}
                    testID={`field-worker-count-${id}`}
                  >
                    <Text fontSize="$7" fontWeight="700" minW={48}>
                      {formatCount(n)}
                    </Text>
                    <Text shrink={1}>{t(key)}</Text>
                  </XStack>
                ))}
                <Paragraph color="$colorPress" testID="field-worker-counts-note">
                  {t('home.not_a_payment_statement')}
                </Paragraph>
                <Button
                  height="auto"
                  minH={FIELD_TOUCH_TARGET}
                  py="$2"
                  noTextWrap
                  accessibilityRole="button"
                  accessibilityLabel={t('home.people')}
                  onPress={() => router.push('/(field-worker)/field-worker/people')}
                  testID="field-worker-see-people"
                >
                  <Text>{t('home.people')}</Text>
                </Button>
              </YStack>
            ) : null}
            <YStack gap="$2" testID="field-worker-visits">
              <Text fontSize="$6" fontWeight="700" accessibilityRole="header">
                {t('home.visits_title')}
              </Text>
              {nextVisits === undefined || visitsUnknown ? null : nextVisits.length === 0 ? (
                <Paragraph testID="field-worker-visits-none">{t('home.visits_none')}</Paragraph>
              ) : (
                nextVisits.map((v) => {
                  const line = t('home.visit_line', {
                    date: toDisplayDate(v.plannedOn),
                    kind: t(`visit.kind_${v.kind}`),
                    count: formatCount(v.expectedPeople),
                  })
                  return (
                    <YStack key={v.visitId} accessible accessibilityLabel={line} testID={`field-worker-next-visit-${v.visitId}`}>
                      <Text>{line}</Text>
                    </YStack>
                  )
                })
              )}
              <Button
                height="auto"
                minH={FIELD_TOUCH_TARGET}
                py="$2"
                noTextWrap
                accessibilityRole="button"
                accessibilityLabel={t('home.visits_open')}
                onPress={() => router.push('/(field-worker)/field-worker/visits')}
                testID="field-worker-open-visits"
              >
                <Text>{t('home.visits_open')}</Text>
              </Button>
            </YStack>
            {/* Story 13.9 (QE12 A, QE13 A) — from the LIVE answer only, ⛔ the saved copy: offline, nothing behind it works. */}
            {home.data?.canStartRegistrations === true ? (
              <Button
                height="auto"
                minH={FIELD_TOUCH_TARGET}
                py="$2"
                noTextWrap
                accessibilityRole="button"
                accessibilityLabel={t('home.registrations')}
                onPress={() => router.push('/(field-worker)/field-worker/registrations')}
                testID="field-worker-open-registrations"
              >
                <Text>{t('home.registrations')}</Text>
              </Button>
            ) : null}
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

        {loadingBare ? <Spinner testID="field-worker-loading" accessibilityLabel={tCommon('loading')} /> : null}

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
        {signOutFailed ? <Paragraph testID="field-worker-sign-out-failed">{t('error_generic')}</Paragraph> : null}
      </YStack>
    </ScrollView>
  )
}
