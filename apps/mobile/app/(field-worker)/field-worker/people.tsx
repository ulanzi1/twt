// The field worker's PEOPLE — Story 13.3b (Task 3.4; AC11, AC12; I2, I11; decisions `2026-12-06-555` item 1, `2026-12-07-556` item 1,
// `2026-12-08-564` Q1 B / Q2 A).
//
// One row per person who entered the worker's code: the NAME when the server sent one (whole — ⛔ `numberOfLines`, ⛔ an ellipsis), the
// day they joined (Latin digits, the locale's month, formatted as a UTC calendar day — `lib/field-worker-people-format.ts`) or the line
// "Has not finished joining", and the three steps as icon + text with the Panel's RULED words (colour is
// supplementary — token colours only). Each ROW is ONE labelled unit for a screen reader (name, join line, steps — BigDev, F-TB1).
// ⛔ A phone, an ID, a document, a status, a reason: the line is exactly what the server sends.
//
// Paging: keyset "Show more" over a ScrollView `.map` (the `nominee-link-requests.tsx` / `known-people.tsx` shape — ⛔ a FlatList, TR7);
// every empty / loading / error / offline / unavailable state is OUTSIDE the list. `useInfiniteQuery` with `retry: false` and `gcTime: 0`
// (TR9 — the shared persister never holds a name; the people snapshot is the ONLY offline copy). ⚠ Each visit re-fetches page 1 (the pages
// go on `router.back()`), and a v5 `refetch()` re-fetches EVERY loaded page — one audit line and up to 25 decrypts each — so a retry from a
// failed FIRST page has no other page to re-fetch, and a failed "Show more" retries only the next page (`fetchNextPage`).
//
// OFFLINE (AC12; I11): only when there are NO live pages and the last fetch failed OFFLINE (`isOfflineFailure`), page 1 is shown from the
// people snapshot with "last updated" and the offline line — names only on the same IST day as the copy, judged at RENDER time against
// the clock read AT render (the reader applies it; a timer at IST midnight and the app's return to the foreground re-render, so an open
// screen drops them even after the phone slept) — and NO "Show more" (the copy holds no cursor). A failed "Show more"
// (`isFetchNextPageError`) KEEPS the live pages and says so beside them, with a retry — announced on EVERY failure; it never swaps in the
// copy. 404 `field_worker.people_unavailable` (the list is off in this Pariwar) on ANY page: a neutral line and the way back, the list
// withdrawn and the copy cleared.
// Every state is ANNOUNCED through `lib/announce.ts` only (loading, error, offline, unavailable, "Show more"'s result), keyed on state —
// ⛔ on `t` (a fresh closure each render, TR8). Touch targets `FIELD_TOUCH_TARGET`; the buttons grow with their text (the D1 recipe).

import { useEffect, useState } from 'react'
import { AppState, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CheckCircle, Circle } from '@tamagui/lucide-icons-2'
import { useInfiniteQuery } from '@tanstack/react-query'
import { ApiError, type FieldWorkerPersonLine } from '@twt/api-client'
import { useLocale, useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, H1, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui'

import { announce } from '../../../lib/announce'
import { fieldWorkerApi } from '../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../lib/field-worker-i18n'
import { formatJoinedOn } from '../../../lib/field-worker-people-format'
import {
  clearFieldWorkerPeopleSnapshot,
  fieldWorkerPeopleQueryKey,
  msUntilNextIstMidnight,
  readFieldWorkerPeopleSnapshot,
  writeFieldWorkerPeopleSnapshot,
} from '../../../lib/field-worker-people-snapshot'
import { formatUpdatedAt, isOfflineFailure } from '../../../lib/field-worker-snapshot'
import { FIELD_TOUCH_TARGET } from '../../../lib/touch-targets'
import { useWorkerSession } from '../../../lib/worker-session-context'

const UNAVAILABLE = 'field_worker.people_unavailable'

/** The step words: each a WHOLE ruled string (`-555` item 1), keyed by the step's state. */
function stepsOf(line: FieldWorkerPersonLine): Array<{ key: string; done: boolean; id: string }> {
  return [
    { id: 'identity', done: line.identityChecked, key: line.identityChecked ? 'people.identity_yes' : 'people.identity_not_yet' },
    {
      id: 'fee',
      done: line.fee === 'paid',
      key: line.fee === 'paid' ? 'people.fee_paid' : line.fee === 'not_paid_optional' ? 'people.fee_not_paid_optional' : 'people.fee_not_paid',
    },
    {
      id: 'first-contribution',
      done: line.firstContribution,
      key: line.firstContribution ? 'people.first_contribution_made' : 'people.first_contribution_not_yet',
    },
  ]
}

/**
 * ONE labelled unit per person (BigDev 2026-12-08, F-TB1 of the device pass: "make each row one labelled unit"): a screen reader stops
 * once per row and hears WHOSE line it is with its steps — the name (when sent), the join line, then the three steps in the RULED words,
 * in screen order. The parts inside are not separately focusable (the steps used to be, and a focus walk skipped the name and the join
 * line, so a step was heard without its person). Icons are decorative; the words carry the meaning.
 */
export function personRowLabel(line: FieldWorkerPersonLine, t: ReturnType<typeof useFieldWorkerT>, locale: string): string {
  const joined = line.joinedOn !== null ? t('people.joined_on', { date: formatJoinedOn(line.joinedOn, locale) }) : t('people.not_joined')
  return [...(line.name !== null ? [line.name] : []), joined, ...stepsOf(line).map((s) => t(s.key))].join(', ')
}

function PersonRow({ line, index, t, locale }: { line: FieldWorkerPersonLine; index: number; t: ReturnType<typeof useFieldWorkerT>; locale: string }) {
  return (
    <YStack
      gap="$2"
      py="$3"
      borderBottomWidth={1}
      borderColor="$borderColor"
      accessible
      accessibilityRole="text"
      accessibilityLabel={personRowLabel(line, t, locale)}
      testID={`field-worker-person-${index}`}
    >
      {line.name !== null ? (
        <Text fontSize="$6" fontWeight="600" testID={`field-worker-person-${index}-name`}>
          {line.name}
        </Text>
      ) : null}
      <Text color="$colorPress" testID={`field-worker-person-${index}-joined`}>
        {line.joinedOn !== null ? t('people.joined_on', { date: formatJoinedOn(line.joinedOn, locale) }) : t('people.not_joined')}
      </Text>
      {stepsOf(line).map((s) => {
        const Icon = s.done ? CheckCircle : Circle
        return (
          <XStack key={s.id} gap="$2" items="center" testID={`field-worker-person-${index}-${s.id}`}>
            <Icon size={18} color={s.done ? '$green11' : '$gray11'} />
            <Text shrink={1}>{t(s.key)}</Text>
          </XStack>
        )
      })}
    </YStack>
  )
}

export default function FieldWorkerPeopleScreen() {
  const t = useFieldWorkerT()
  const tCommon = useT()
  const { locale } = useLocale()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { workerSession } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  // The render clock for the offline copy's name rule (I11) is READ AT RENDER (`new Date()`), ⛔ held in state: a value frozen in state
  // goes stale the moment the phone sleeps across IST midnight, and a "Try again" would judge the copy against yesterday. `tick` only
  // asks for a fresh render — at the next IST midnight (re-armed from the REAL clock each time) and when the app returns to the
  // foreground (a timer a sleeping device fired late, or not at all, is not trusted).
  const [tick, setTick] = useState(0)
  const now = new Date()
  const [moreLoaded, setMoreLoaded] = useState(0)
  // Each "Show more" attempt that FAILED, counted where the worker pressed — the key of the failure announcement. ⛔ TanStack's
  // `errorUpdateCount` (cumulative: a later background refetch failing would re-announce a state nobody changed).
  const [moreFailures, setMoreFailures] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => setTick((n) => n + 1), msUntilNextIstMidnight(new Date()))
    return () => clearTimeout(timer)
  }, [tick])
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') setTick((n) => n + 1)
    })
    return () => sub.remove()
  }, [])

  const people = useInfiniteQuery({
    queryKey: fieldWorkerPeopleQueryKey(fieldWorkerId ?? 'none'),
    queryFn: ({ pageParam }) => fieldWorkerApi.people(pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: fieldWorkerId !== null,
    retry: false,
    gcTime: 0,
  })

  const pages = people.data?.pages
  const firstPage = pages?.[0]
  // Page 1 is saved only when it was fetched successfully (a later "Show more" leaves page 1's object as it was).
  useEffect(() => {
    if (firstPage && fieldWorkerId) writeFieldWorkerPeopleSnapshot(fieldWorkerId, firstPage.items)
  }, [firstPage, fieldWorkerId])

  const error = people.error
  // The switch can go OFF while the list is open: a 404 `people_unavailable` on ANY page — page 1, or a later "Show more" — is the
  // neutral line, the copy cleared and the list withdrawn (the ruled reading of "off" is "no names"). The server answers the SAME 404
  // for an unreadable switch (fail closed, QB2), so a blip on a later page withdraws the list too — accepted: the way back and opening
  // the page again is the retry, as it already is for page 1.
  const unavailable = error instanceof ApiError && error.status === 404 && error.code === UNAVAILABLE
  useEffect(() => {
    if (unavailable && fieldWorkerId) clearFieldWorkerPeopleSnapshot(fieldWorkerId)
  }, [unavailable, fieldWorkerId])

  const offline = pages === undefined && people.isError && isOfflineFailure(error)
  const failed = pages === undefined && people.isError && !offline && !unavailable
  const loadingBare = pages === undefined && people.isPending && fieldWorkerId !== null
  // The copy is READ AT RENDER (`now` included), never held in state — an open screen drops the names at IST midnight.
  const snapshot = offline && fieldWorkerId !== null ? readFieldWorkerPeopleSnapshot(fieldWorkerId, now) : null
  const moreFailed = pages !== undefined && people.isFetchNextPageError && !unavailable
  const lines: readonly FieldWorkerPersonLine[] = unavailable ? [] : pages ? pages.flatMap((p) => p.items) : (snapshot?.items ?? [])

  useEffect(() => {
    if (loadingBare) announce(tCommon('loading'))
    // Keyed on the state only — ⛔ `tCommon` (a fresh closure each render).
  }, [loadingBare])
  useEffect(() => {
    if (unavailable) announce(t('people.unavailable'))
    else if (offline && snapshot !== null) announce(t('people.offline'))
    else if (failed || offline) announce(t('error_generic'))
    // Keyed on the state only — ⛔ `t`.
  }, [unavailable, offline, failed, snapshot !== null])
  useEffect(() => {
    if (moreFailures > 0 && moreFailed) announce(t('people.more_offline'))
    // Keyed on the attempts that failed: while a retry is in flight the query keeps its error status (it has data), so `moreFailed` never
    // flips between two failures — without the count a second failed retry would be silent (checklist 13 (d)). ⛔ `t`.
  }, [moreFailures])
  useEffect(() => {
    if (moreLoaded > 0) announce(t('people.more_loaded'))
  }, [moreLoaded])

  function goBack(): void {
    if (router.canGoBack()) router.back()
    else router.replace('/(field-worker)/field-worker')
  }

  function showMore(): void {
    void people.fetchNextPage({ cancelRefetch: false }).then((r) => {
      if (!r.isFetchNextPageError && !r.isError) setMoreLoaded((n) => n + 1)
      else setMoreFailures((n) => n + 1)
    })
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack flex={1} gap="$4" px="$5" pt={insets.top + 24} pb={insets.bottom + 24} bg="$background" testID="field-worker-people">
        <Button
          chromeless
          self="flex-start"
          height="auto"
          minH={FIELD_TOUCH_TARGET}
          py="$2"
          noTextWrap
          accessibilityRole="button"
          accessibilityLabel={t('people.back')}
          onPress={goBack}
          testID="field-worker-people-back"
        >
          <Text>{t('people.back')}</Text>
        </Button>
        <H1 accessibilityRole="header">{t('people.title')}</H1>

        {loadingBare ? <Spinner testID="field-worker-people-loading" accessibilityLabel={tCommon('loading')} /> : null}

        {unavailable ? <Paragraph testID="field-worker-people-unavailable">{t('people.unavailable')}</Paragraph> : null}

        {offline && snapshot !== null ? (
          <YStack gap="$2">
            <Text color="$colorPress" testID="field-worker-people-last-updated">
              {t('people.last_updated', { time: formatUpdatedAt(new Date(snapshot.writtenAt), locale, now) })}
            </Text>
            <Paragraph testID="field-worker-people-offline">{t('people.offline')}</Paragraph>
          </YStack>
        ) : null}

        {(failed || (offline && snapshot === null)) ? (
          <Paragraph testID="field-worker-people-error">{t('error_generic')}</Paragraph>
        ) : null}
        {failed || offline ? (
          <Button
            height="auto"
            minH={FIELD_TOUCH_TARGET}
            py="$2"
            noTextWrap
            accessibilityRole="button"
            onPress={() => void people.refetch()}
            testID="field-worker-people-retry"
          >
            <Text>{t('retry')}</Text>
          </Button>
        ) : null}

        {pages !== undefined && !unavailable && lines.length === 0 ? <Paragraph testID="field-worker-people-empty">{t('people.empty')}</Paragraph> : null}

        {lines.length > 0 ? (
          <YStack testID="field-worker-people-list">
            {lines.map((line, i) => (
              <PersonRow key={line.attributionId} line={line} index={i} t={t} locale={locale} />
            ))}
          </YStack>
        ) : null}

        {moreFailed ? <Paragraph testID="field-worker-people-more-offline">{t('people.more_offline')}</Paragraph> : null}
        {pages !== undefined && !unavailable && people.hasNextPage ? (
          <Button
            height="auto"
            minH={FIELD_TOUCH_TARGET}
            py="$2"
            noTextWrap
            disabled={people.isFetchingNextPage}
            accessibilityRole="button"
            accessibilityState={{ disabled: people.isFetchingNextPage }}
            onPress={showMore}
            testID="field-worker-people-more"
          >
            <Text>{moreFailed ? t('retry') : t('people.more')}</Text>
          </Button>
        ) : null}
        {people.isFetchingNextPage ? <Spinner testID="field-worker-people-more-loading" accessibilityLabel={tCommon('loading')} /> : null}
      </YStack>
    </ScrollView>
  )
}
