// The field worker's VISITS — Story 13.3c (Task 6.2; AC8, AC9, AC10; `<FieldWorkerVisitPlanner>`, `-554` item 8).
//
// The worker's OWN visit plan, closed fields only: each visit's date (`DD-MM-YYYY`, Latin digits), kind and people expected (and, once
// done, people met). Two views: "Planned" (`view=upcoming` — grouped AT RENDER by the IST day: "Date passed", "Today", "Later") and "Past
// visits" (`view=past` — done or cancelled, newest date first). Each visit's details are ONE labelled unit for a screen reader; its acts
// follow it: Change, Mark done (ONLY when its date is today or earlier, judged at render — `todayInIst(now)`) and Cancel visit. "Plan a
// visit" opens the form (`visit.tsx`) — the form takes an existing visit's data and this screen's offline flag from ROUTE PARAMS (there is
// no single-visit GET, and a `gcTime: 0` query with no observer is gone the moment this screen is covered).
//
// Paging: keyset "Show more" over a ScrollView `.map` (⛔ a FlatList — TR7); every empty / loading / error / offline state OUTSIDE the
// list. `useInfiniteQuery` with `retry: false` and `gcTime: 0` (I9 — the plan never reaches the plaintext persister; its only offline copy
// is `field-worker-visits-snapshot.ts`: page 1 of "Planned").
// OFFLINE (AC9, AC10): when the CURRENT view's last read failed offline-class (`isOfflineFailure`), EVERY write control is disabled and
// the plain line "You need a network to change your visits." shows; with no live pages, "Planned" shows its saved copy with "last
// updated" and the offline line (no "Show more" — the copy holds no cursor). "Try again" from the copy keeps it on screen while it
// retries (the home's `retryingOffline` recipe — a v5 `refetch()` with no data resets to pending).
// The IST day is read AT RENDER: a timer at the next IST midnight and the app's return to the foreground re-render, so an open screen
// moves a visit into "Date passed" and offers "Mark done" on time. Every state is ANNOUNCED through `lib/announce.ts`, keyed on state
// (⛔ on `t` — a fresh closure each render). Touch targets `FIELD_TOUCH_TARGET`; buttons grow with their text (the D1 recipe).

import { useEffect, useRef, useState } from 'react'
import { AppState, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useInfiniteQuery } from '@tanstack/react-query'
import type { FieldWorkerVisitItem, FieldWorkerVisitView } from '@twt/api-client'
import { useLocale, useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, H1, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui'

import { announce } from '../../../lib/announce'
import { fieldWorkerApi } from '../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../lib/field-worker-i18n'
import { msUntilNextIstMidnight } from '../../../lib/field-worker-people-snapshot'
import { formatUpdatedAt, isOfflineFailure } from '../../../lib/field-worker-snapshot'
import { fieldWorkerVisitsQueryKey } from '../../../lib/field-worker-visits-cache'
import { readFieldWorkerVisitsSnapshot, writeFieldWorkerVisitsSnapshot } from '../../../lib/field-worker-visits-snapshot'
import { formatCount } from '../../../lib/format-count'
import { toDisplayDate, todayInIst } from '../../../lib/peer-request'
import { FIELD_TOUCH_TARGET } from '../../../lib/touch-targets'
import { useWorkerSession } from '../../../lib/worker-session-context'

type T = ReturnType<typeof useFieldWorkerT>

/** ONE label per visit (date, kind, people; status and people met once it is past) — a screen reader stops once per visit. */
export function visitRowLabel(v: FieldWorkerVisitItem, t: T): string {
  const parts = [toDisplayDate(v.plannedOn), t(`visit.kind_${v.kind}`), t('visits.expected', { count: formatCount(v.expectedPeople) })]
  if (v.status === 'done') parts.push(t('visits.status_done'), t('visits.met', { count: formatCount(v.metPeople ?? 0) }))
  if (v.status === 'cancelled') parts.push(t('visits.status_cancelled'))
  return parts.join(', ')
}

/** The form's route params for an existing visit (strings — expo-router params). */
function visitParams(v: FieldWorkerVisitItem): Record<string, string> {
  return { visitId: v.visitId, plannedOn: v.plannedOn, kind: v.kind, expectedPeople: String(v.expectedPeople) }
}

export default function FieldWorkerVisitsScreen() {
  const t = useFieldWorkerT()
  const tCommon = useT()
  const { locale } = useLocale()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { workerSession } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  const [view, setView] = useState<FieldWorkerVisitView>('upcoming')
  // The IST day is READ AT RENDER (⛔ held in state); `tick` only asks for a fresh render at the next IST midnight and on a foreground return.
  const [tick, setTick] = useState(0)
  const now = new Date()
  const todayIst = todayInIst(now)
  const [moreLoaded, setMoreLoaded] = useState(0)
  const [moreFailures, setMoreFailures] = useState(0)
  const [retryingOffline, setRetryingOffline] = useState(false)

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

  const visits = useInfiniteQuery({
    queryKey: fieldWorkerVisitsQueryKey(fieldWorkerId ?? 'none', view),
    queryFn: ({ pageParam }) => fieldWorkerApi.visits(view, pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: fieldWorkerId !== null,
    retry: false,
    gcTime: 0,
  })

  const pages = visits.data?.pages
  const firstPage = pages?.[0]
  // Page 1 of "Planned" is saved only when it was fetched successfully (C6).
  useEffect(() => {
    if (view === 'upcoming' && firstPage && fieldWorkerId) writeFieldWorkerVisitsSnapshot(fieldWorkerId, firstPage.items)
  }, [view, firstPage, fieldWorkerId])

  const error = visits.error
  // AC9 — the CURRENT view's last read failed offline-class: no write control works, and the screen says why.
  const needsNetwork = visits.isError && isOfflineFailure(error)
  const offline = pages === undefined && needsNetwork
  const failed = pages === undefined && visits.isError && !offline
  const retryingFromCopy = retryingOffline && pages === undefined && visits.isPending
  const snapshot = view === 'upcoming' && (offline || retryingFromCopy) && fieldWorkerId !== null ? readFieldWorkerVisitsSnapshot(fieldWorkerId, now.getTime()) : null
  const offlineCopy = offline && snapshot !== null
  const retryingWithCopy = retryingFromCopy && snapshot !== null
  const loadingBare = pages === undefined && visits.isPending && fieldWorkerId !== null && !retryingWithCopy
  // ⭐ Code review round 3 — WHICH error is "Show more"'s. TanStack keeps `status: 'error'` (with the pages) while the next fetch runs and
  // resets its `fetchMeta` on every new fetch, so `isFetchNextPageError` follows the CURRENT fetch's direction, ⛔ the error's origin:
  // after a failed "Show more" a plain refetch STARTING (the one every 2xx write begins) read as a LIST failure (a phantom error line,
  // "something went wrong" said), and with a stale LIST error showing a "Show more" in flight read as "could not load more". So the
  // "Show more" error is remembered by its own stamp — taken only once that fetch has SETTLED (`isFetchingNextPage` false). Idempotent: a
  // monotonic stamp written during render. (A view switch drops the old query — `gcTime: 0` — so a stamp never meets another query's error.)
  const moreErrorStamp = useRef(0)
  if (visits.isFetchNextPageError && !visits.isFetchingNextPage) moreErrorStamp.current = visits.errorUpdatedAt
  const moreFailed = pages !== undefined && visits.isError && visits.errorUpdatedAt === moreErrorStamp.current
  const items: readonly FieldWorkerVisitItem[] = pages ? pages.flatMap((p) => p.items) : (snapshot?.items ?? [])
  const liveEmpty = pages !== undefined && items.length === 0
  const copyEmpty = pages === undefined && snapshot !== null && items.length === 0
  const emptyLine = view === 'upcoming' ? t('visits.empty_upcoming') : t('visits.empty_past')

  useEffect(() => {
    if (loadingBare) announce(tCommon('loading'))
  }, [loadingBare])
  useEffect(() => {
    if (retryingWithCopy) announce(tCommon('loading'))
  }, [retryingWithCopy])
  useEffect(() => {
    if (liveEmpty) announce(emptyLine)
    // Keyed on the state and the view only — ⛔ `t`.
  }, [liveEmpty, view])
  useEffect(() => {
    if (offline && snapshot !== null) announce(snapshot.items.length === 0 ? `${t('visits.offline')} ${t('visits.empty_upcoming')}` : t('visits.offline'))
    else if (failed || offline) announce(t('error_generic'))
    // Keyed on the state only — ⛔ `t`.
  }, [offline, failed, snapshot !== null, view])
  // Code review 2026-12-09 (rounds 1 and 2) — the LIST on screen and a background refetch failing (the one every 2xx write starts; a failed
  // "Show more" is its own state, `moreFailed`, and says its reason inside its own message). TanStack keeps the old pages and the error
  // status while it retries, so:
  //   · offline-class ⇒ `needsNetwork` (the write controls are off, the line is shown); anything else ⇒ `staleGeneric` (the list may be OUT
  //     OF DATE — the visit just saved may be missing — the writes stay on); both show "Try again";
  //   · each is SAID when it appears AND on every new failure (keyed on the error's own stamp, ⛔ the boolean: a second failed "Try again"
  //     must not be silent), and "Try again" shows its progress — a spinner, "Loading…" said on the press, the button OFF while it runs
  //     (each tap would otherwise cancel and restart the request).
  // ⛔ while a "Show more" is in flight: nothing LIST-level is said then (its own failure, if it fails, is `moreFailed`).
  const listFailed = pages !== undefined && visits.isError && !moreFailed && !visits.isFetchingNextPage
  const staleGeneric = listFailed && !needsNetwork
  const listErrorStamp = listFailed ? visits.errorUpdatedAt : 0
  const retryingList = listFailed && visits.isFetching
  useEffect(() => {
    if (listErrorStamp > 0) announce(needsNetwork ? t('visits.needs_network') : t('error_generic'))
    // Keyed on the error's stamp — ⛔ `t`, ⛔ the boolean.
  }, [listErrorStamp])
  useEffect(() => {
    if (retryingList) announce(tCommon('loading'))
    // Keyed on the state only — ⛔ `tCommon`.
  }, [retryingList])
  useEffect(() => {
    // A failed "Show more" keeps the live list; the reason the write controls went off is said with it.
    if (moreFailures > 0 && moreFailed) announce(`${t('visits.more_failed')}${needsNetwork ? ` ${t('visits.needs_network')}` : ''}`)
  }, [moreFailures])
  useEffect(() => {
    if (moreLoaded > 0) announce(t('visits.more_loaded'))
  }, [moreLoaded])

  function goBack(): void {
    if (router.canGoBack()) router.back()
    else router.replace('/(field-worker)/field-worker')
  }

  function retry(): void {
    if (!offline) {
      void visits.refetch()
      return
    }
    setRetryingOffline(true)
    void visits.refetch().finally(() => setRetryingOffline(false))
  }

  function showMore(): void {
    void visits.fetchNextPage({ cancelRefetch: false }).then((r) => {
      if (!r.isFetchNextPageError && !r.isError) setMoreLoaded((n) => n + 1)
      else setMoreFailures((n) => n + 1)
    })
  }

  function openForm(mode: 'plan' | 'change' | 'complete' | 'cancel', v?: FieldWorkerVisitItem): void {
    router.push({
      pathname: '/(field-worker)/field-worker/visit',
      params: { mode, offline: needsNetwork ? '1' : '0', ...(v === undefined ? {} : visitParams(v)) },
    })
  }

  // "Planned", grouped by the IST day at render; "Past visits", one list.
  const groups: Array<{ id: string; title: string | null; items: FieldWorkerVisitItem[] }> =
    view === 'upcoming'
      ? [
          { id: 'date-passed', title: t('visits.section_date_passed'), items: items.filter((v) => v.plannedOn < todayIst) },
          { id: 'today', title: t('visits.section_today'), items: items.filter((v) => v.plannedOn === todayIst) },
          { id: 'later', title: t('visits.section_later'), items: items.filter((v) => v.plannedOn > todayIst) },
        ].filter((g) => g.items.length > 0)
      : items.length > 0
        ? [{ id: 'past', title: null, items: [...items] }]
        : []

  const actButton = (label: string, testID: string, onPress: () => void) => (
    <Button
      height="auto"
      minH={FIELD_TOUCH_TARGET}
      py="$2"
      noTextWrap
      disabled={needsNetwork}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: needsNetwork }}
      onPress={onPress}
      testID={testID}
    >
      <Text>{label}</Text>
    </Button>
  )

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack flex={1} gap="$4" px="$5" pt={insets.top + 24} pb={insets.bottom + 24} bg="$background" testID="field-worker-visits">
        <Button
          chromeless
          self="flex-start"
          height="auto"
          minH={FIELD_TOUCH_TARGET}
          py="$2"
          noTextWrap
          accessibilityRole="button"
          accessibilityLabel={t('visits.back')}
          onPress={goBack}
          testID="field-worker-visits-back"
        >
          <Text>{t('visits.back')}</Text>
        </Button>
        <H1 accessibilityRole="header">{t('visits.title')}</H1>

        <XStack gap="$2" flexWrap="wrap">
          {(['upcoming', 'past'] as const).map((v) => (
            <Button
              key={v}
              height="auto"
              minH={FIELD_TOUCH_TARGET}
              py="$2"
              noTextWrap
              theme={view === v ? 'accent' : undefined}
              accessibilityRole="tab"
              accessibilityState={{ selected: view === v }}
              accessibilityLabel={v === 'upcoming' ? t('visits.upcoming') : t('visits.past')}
              onPress={() => setView(v)}
              testID={`field-worker-visits-view-${v}`}
            >
              <Text>{v === 'upcoming' ? t('visits.upcoming') : t('visits.past')}</Text>
            </Button>
          ))}
        </XStack>

        {actButton(t('visits.plan'), 'field-worker-visits-plan', () => openForm('plan'))}
        {needsNetwork ? <Paragraph testID="field-worker-visits-needs-network">{t('visits.needs_network')}</Paragraph> : null}

        {loadingBare ? <Spinner testID="field-worker-visits-loading" accessibilityLabel={tCommon('loading')} /> : null}

        {offlineCopy ? (
          <YStack gap="$2">
            <Text color="$colorPress" testID="field-worker-visits-last-updated">
              {t('visits.last_updated', { time: formatUpdatedAt(new Date(snapshot.writtenAt), locale, now) })}
            </Text>
            <Paragraph testID="field-worker-visits-offline">{t('visits.offline')}</Paragraph>
          </YStack>
        ) : null}

        {failed || (offline && snapshot === null) || staleGeneric ? <Paragraph testID="field-worker-visits-error">{t('error_generic')}</Paragraph> : null}
        {(failed || needsNetwork || staleGeneric) && !moreFailed ? (
          // ⛔ beside a failed "Show more": that button is already "Try again" (one control, one meaning).
          <Button
            height="auto"
            minH={FIELD_TOUCH_TARGET}
            py="$2"
            noTextWrap
            disabled={retryingList}
            accessibilityRole="button"
            accessibilityState={{ disabled: retryingList }}
            onPress={retry}
            testID="field-worker-visits-retry"
          >
            <Text>{t('retry')}</Text>
          </Button>
        ) : null}
        {retryingList ? <Spinner testID="field-worker-visits-retrying" accessibilityLabel={tCommon('loading')} /> : null}

        {liveEmpty || copyEmpty ? <Paragraph testID="field-worker-visits-empty">{emptyLine}</Paragraph> : null}

        {groups.map((g) => (
          <YStack key={g.id} gap="$2" testID={`field-worker-visits-group-${g.id}`}>
            {g.title !== null ? (
              <Text fontSize="$6" fontWeight="700" accessibilityRole="header">
                {g.title}
              </Text>
            ) : null}
            {g.items.map((v) => (
              <YStack key={v.visitId} gap="$2" py="$3" borderBottomWidth={1} borderColor="$borderColor" testID={`field-worker-visit-${v.visitId}`}>
                <YStack accessible accessibilityRole="text" accessibilityLabel={visitRowLabel(v, t)} testID={`field-worker-visit-${v.visitId}-details`}>
                  <Text fontSize="$6" fontWeight="600">
                    {toDisplayDate(v.plannedOn)}
                  </Text>
                  <Text>{t(`visit.kind_${v.kind}`)}</Text>
                  <Text color="$colorPress">{t('visits.expected', { count: formatCount(v.expectedPeople) })}</Text>
                  {v.status === 'done' ? (
                    <Text color="$colorPress">
                      {t('visits.status_done')} · {t('visits.met', { count: formatCount(v.metPeople ?? 0) })}
                    </Text>
                  ) : null}
                  {v.status === 'cancelled' ? <Text color="$colorPress">{t('visits.status_cancelled')}</Text> : null}
                </YStack>
                {v.status === 'planned' ? (
                  <XStack gap="$2" flexWrap="wrap">
                    {actButton(t('visits.change'), `field-worker-visit-${v.visitId}-change`, () => openForm('change', v))}
                    {v.plannedOn <= todayIst
                      ? actButton(t('visits.mark_done'), `field-worker-visit-${v.visitId}-done`, () => openForm('complete', v))
                      : null}
                    {actButton(t('visits.cancel'), `field-worker-visit-${v.visitId}-cancel`, () => openForm('cancel', v))}
                  </XStack>
                ) : null}
              </YStack>
            ))}
          </YStack>
        ))}

        {moreFailed ? <Paragraph testID="field-worker-visits-more-failed">{t('visits.more_failed')}</Paragraph> : null}
        {pages !== undefined && visits.hasNextPage ? (
          <Button
            height="auto"
            minH={FIELD_TOUCH_TARGET}
            py="$2"
            noTextWrap
            disabled={visits.isFetchingNextPage}
            accessibilityRole="button"
            accessibilityState={{ disabled: visits.isFetchingNextPage }}
            onPress={showMore}
            testID="field-worker-visits-more"
          >
            <Text>{moreFailed ? t('retry') : t('visits.more')}</Text>
          </Button>
        ) : null}
        {visits.isFetchingNextPage ? <Spinner testID="field-worker-visits-more-loading" accessibilityLabel={tCommon('loading')} /> : null}
      </YStack>
    </ScrollView>
  )
}
