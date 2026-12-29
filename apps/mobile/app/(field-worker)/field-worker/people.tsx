// The field worker's PEOPLE — Story 13.3b (Task 3.4; AC11, AC12; I2, I11; decisions `2026-12-06-555` item 1, `2026-12-07-556` item 1,
// `2026-12-08-564` Q1 B / Q2 A).
//
// One row per person who entered the worker's code: the NAME when the server sent one (whole — ⛔ `numberOfLines`, ⛔ an ellipsis), then
// Story 13.3f's JOINING CHECKLIST (`-579` Q1 A–Q4 A, `-580` C; `-578` Q2 C removed the first contribution) — seven steps in this order,
// each a ✓ / ○ icon + text with the Panel's RULED words (colour is supplementary — token colours only): terms, identity (one of five
// words, ⛔ the reason), workplace, nominees, health form (whether filled only), the join line as step 6 (the day they joined — Latin
// digits, the locale's month, formatted as a UTC calendar day, `lib/field-worker-people-format.ts` — or "Has not finished joining"; ⛔
// shown twice), and the fee with the days left of the 30 (DL5: "1 day left" its own key; 0 is the ruled template). The erased nameless
// line has no terms / workplace / nominees / health (`null` from the server): identity, Submit, fee. Each ROW is ONE labelled unit for a
// screen reader (name, then every shown step's words in order — BigDev, F-TB1).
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
// ⭐ Story 13.6a (AC5; F6; I3) — under each row, OUTSIDE its one unit, `PersonReach`: "Cannot reach this person", which asks first, and "I have reached them
// now". One press at a time over the whole list (`flight`), and ⛔ while a page is loading: a "Show more" that began before the answer would write its older
// copy of the pages over the updated line. After a 2xx the cached line is UPDATED (⛔ a refetch: an audit line and up to 25 decrypts per loaded page), which
// also re-saves the offline copy with page 1's own stamp. When the server knows better (a 409, a 404) the list is refetched and the words for it are held HERE,
// under that person's line or, when the line is gone, above the list: words inside the row would vanish with its button. ⛔ A button on the offline copy.
// Every state is ANNOUNCED through `lib/announce.ts` only (loading, empty, error, offline, unavailable, "Try again", "Show more"'s result),
// keyed on state — ⛔ on `t` (a fresh closure each render, TR8). "Try again" from the offline copy KEEPS the copy on screen while it
// retries (a v5 `refetch()` with no data puts the query back to `pending` — the home's `retryingOffline` recipe) and says so; the list
// going OFF also writes `counts: null` into the home's cached `/me`, so Back shows no counts for a list that is gone (code review round 4). Touch targets `FIELD_TOUCH_TARGET`; the buttons grow with their text (the D1 recipe).

import { useEffect, useRef, useState } from 'react'
import { AppState, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { CheckCircle, Circle } from '@tamagui/lucide-icons-2'
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError, type FieldWorkerHome, type FieldWorkerPersonLine } from '@twt/api-client'
import { useLocale, useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { Button, H1, Paragraph, Spinner, Text, XStack, YStack } from 'tamagui'

import { PersonReach } from '../../../components/field-worker/PersonReach'
import { announce } from '../../../lib/announce'
import { fieldWorkerApi } from '../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../lib/field-worker-i18n'
import { formatJoinedOn } from '../../../lib/field-worker-people-format'
import { reachFailure, withReach, type CachedPeople, type ReachAct, type ReachOutcome } from '../../../lib/field-worker-reach'
import {
  clearFieldWorkerPeopleSnapshot,
  fieldWorkerPeopleQueryKey,
  msUntilNextIstMidnight,
  readFieldWorkerPeopleSnapshot,
  writeFieldWorkerPeopleSnapshot,
} from '../../../lib/field-worker-people-snapshot'
import { fieldWorkerHomeQueryKey, formatUpdatedAt, isOfflineFailure } from '../../../lib/field-worker-snapshot'
import { todayInIst } from '../../../lib/peer-request'
import { FIELD_TOUCH_TARGET } from '../../../lib/touch-targets'
import { useWorkerSession } from '../../../lib/worker-session-context'

const UNAVAILABLE = 'field_worker.people_unavailable'

/** `-579` Q3 A + `-580` C — one WHOLE ruled string per identity word. */
const IDENTITY_KEYS: Record<FieldWorkerPersonLine['identity'], string> = {
  checked: 'people.identity_yes',
  not_yet: 'people.identity_not_yet',
  waiting_for_check: 'people.identity_waiting_for_check',
  new_photos_needed: 'people.identity_new_photos_needed',
  could_not_confirm: 'people.identity_could_not_confirm',
}

/** `-579` Q4 A + DL4 / DL5 — the fee words: paid; the countdown (its own singular key at 1); past the window, the line's plain words. */
function feeWords(line: FieldWorkerPersonLine, t: ReturnType<typeof useFieldWorkerT>): string {
  if (line.fee === 'paid') return t('people.fee_paid')
  const optional = line.fee === 'not_paid_optional'
  const n = line.feeDaysLeft
  if (n === null) return t(optional ? 'people.fee_not_paid_optional' : 'people.fee_not_paid')
  if (n === 1) return t(optional ? 'people.fee_not_paid_optional_one_day_left' : 'people.fee_not_paid_one_day_left')
  return t(optional ? 'people.fee_not_paid_optional_days_left' : 'people.fee_not_paid_days_left', { n: String(n) })
}

/** A record step (1, 3, 4, 5) — `null` on the erased line, where it is not shown. */
function recordStep(id: string, value: boolean | null, yes: string, notYet: string, t: ReturnType<typeof useFieldWorkerT>) {
  return value === null ? [] : [{ id, done: value, text: t(value ? yes : notYet) }]
}

/**
 * The checklist, in the ruled order 1–7 — plus, since Story 3.20 (`-633` Q5 A), the designation line right after the workplace; each
 * step's text a WHOLE ruled string (or the join line with its date).
 */
export function stepsOf(
  line: FieldWorkerPersonLine,
  t: ReturnType<typeof useFieldWorkerT>,
  locale: string,
): Array<{ id: string; done: boolean; text: string }> {
  return [
    ...recordStep('terms', line.termsAccepted, 'people.terms_yes', 'people.terms_not_yet', t),
    { id: 'identity', done: line.identity === 'checked', text: t(IDENTITY_KEYS[line.identity]) },
    ...recordStep('workplace', line.workplaceGiven, 'people.workplace_yes', 'people.workplace_not_yet', t),
    // Story 3.20 (`2026-12-24-633` Q5 A) — right after the school / office line; given / not yet only.
    ...recordStep('designation', line.designationGiven, 'people.designation_yes', 'people.designation_not_yet', t),
    ...recordStep('nominees', line.nomineesGiven, 'people.nominees_yes', 'people.nominees_not_yet', t),
    ...recordStep('health', line.healthFormFilled, 'people.health_form_yes', 'people.health_form_not_yet', t),
    {
      id: 'joined',
      done: line.joinedOn !== null,
      text: line.joinedOn !== null ? t('people.joined_on', { date: formatJoinedOn(line.joinedOn, locale) }) : t('people.not_joined'),
    },
    { id: 'fee', done: line.fee === 'paid', text: feeWords(line, t) },
  ]
}

/**
 * ONE labelled unit per person (BigDev 2026-12-08, F-TB1 of the device pass: "make each row one labelled unit"): a screen reader stops
 * once per row and hears WHOSE line it is with its steps — the name (when sent), then every SHOWN step's RULED words in screen order (the
 * join line is step 6 since 13.3f). The parts inside are not separately focusable (the steps used to be, and a focus walk skipped the
 * name, so a step was heard without its person). Icons are decorative; the words carry the meaning.
 */
export function personRowLabel(line: FieldWorkerPersonLine, t: ReturnType<typeof useFieldWorkerT>, locale: string): string {
  return [...(line.name !== null ? [line.name] : []), ...stepsOf(line, t, locale).map((s) => s.text), ...(line.removed ? [t('people.removed')] : [])].join(', ')
}

function PersonRow({ line, index, t, locale }: { line: FieldWorkerPersonLine; index: number; t: ReturnType<typeof useFieldWorkerT>; locale: string }) {
  return (
    <YStack
      gap="$2"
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
      {stepsOf(line, t, locale).map((s) => {
        const Icon = s.done ? CheckCircle : Circle
        return (
          <XStack key={s.id} gap="$2" items="center" testID={`field-worker-person-${index}-${s.id}`}>
            <Icon size={18} color={s.done ? '$green11' : '$gray11'} />
            <Text shrink={1}>{s.text}</Text>
          </XStack>
        )
      })}
      {/* 13.3f DL8 (`-581` C) — a person the Trust has removed: one more line, ⛔ an icon (it is not a step), ⛔ the reason. */}
      {line.removed ? (
        <Text shrink={1} testID={`field-worker-person-${index}-removed`}>
          {t('people.removed')}
        </Text>
      ) : null}
    </YStack>
  )
}

export default function FieldWorkerPeopleScreen() {
  const t = useFieldWorkerT()
  const tCommon = useT()
  const { locale } = useLocale()
  const router = useRouter()
  const queryClient = useQueryClient()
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
  // A "Try again" pressed while the offline copy is showing (code review round 4): a v5 `refetch()` on a query with NO data resets it to
  // `pending` (query-core `fetchState`), so without this the copy would vanish behind a bare spinner for the whole retry.
  const [retryingOffline, setRetryingOffline] = useState(false)
  // Story 13.6a — one press at a time (the ref: two taps in one frame), and the person whose press found the list out of date (`n` counts, so a second one is
  // said again). ⛔ In the row: the refetch that follows takes its button away.
  const flight = useRef(false)
  const changes = useRef(0)
  const [acting, setActing] = useState(false)
  const [changed, setChanged] = useState<{ readonly attributionId: string; readonly n: number } | null>(null)
  const scroll = useRef<ScrollView>(null)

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
    // Each page keeps its own arrival stamp: a later page must not reset an earlier page's countdown.
    queryFn: async ({ pageParam }) => {
      const page = await fieldWorkerApi.people(pageParam ?? undefined)
      return { ...page, fetchedAt: new Date().toISOString() }
    },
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
    if (firstPage && fieldWorkerId) writeFieldWorkerPeopleSnapshot(fieldWorkerId, firstPage.items, new Date(firstPage.fetchedAt))
  }, [firstPage, fieldWorkerId])

  const error = people.error
  // The switch can go OFF while the list is open: a 404 `people_unavailable` on ANY page — page 1, or a later "Show more" — is the
  // neutral line, the copy cleared and the list withdrawn (the ruled reading of "off" is "no names"). The server answers the SAME 404
  // for an unreadable switch (fail closed, QB2), so a blip on a later page withdraws the list too — accepted: the way back and opening
  // the page again is the retry, as it already is for page 1.
  const unavailable = error instanceof ApiError && error.status === 404 && error.code === UNAVAILABLE
  useEffect(() => {
    if (unavailable && fieldWorkerId) {
      clearFieldWorkerPeopleSnapshot(fieldWorkerId)
      // The home under this page (still MOUNTED — `router.push`) holds the `/me` that showed the counts and "See the people". Write what
      // this 404 has just proved into its cache — `counts: null`, the server's own reading of "off" — so Back shows neither and the home
      // rewrites its snapshot. ⛔ `invalidateQueries` (patch review, round 4): with the home's observer active it refetches AT ONCE, and a
      // failed refetch would make the hidden home announce "offline" over this page while keeping the old counts. No network, no announce.
      queryClient.setQueryData<FieldWorkerHome>(fieldWorkerHomeQueryKey(fieldWorkerId), (old) => (old === undefined ? old : { ...old, counts: null }))
    }
  }, [unavailable, fieldWorkerId, queryClient])

  const offline = pages === undefined && people.isError && isOfflineFailure(error)
  const failed = pages === undefined && people.isError && !offline && !unavailable
  const retryingFromCopy = retryingOffline && pages === undefined && people.isPending
  // The copy is READ AT RENDER (`now` included), never held in state — an open screen drops the names at IST midnight.
  const snapshot = (offline || retryingFromCopy) && fieldWorkerId !== null ? readFieldWorkerPeopleSnapshot(fieldWorkerId, now) : null
  // The offline line and "Try again" belong to the settled offline state; while a retry runs the copy stays up WITHOUT them.
  const offlineCopy = offline && snapshot !== null
  const retryingWithCopy = retryingFromCopy && snapshot !== null
  const loadingBare = pages === undefined && people.isPending && fieldWorkerId !== null && !retryingWithCopy
  const moreFailed = pages !== undefined && people.isFetchNextPageError && !unavailable
  // CR-P1 — retained live pages age on the same render clock as the copy, even while the next page cannot be reached. Unlike the
  // 24-hour copy, a mounted page can span several IST days. A backwards clock never increases the server's countdown. Keep cached
  // answers and their snapshot stamp intact; the arrival-day residual described beside I11 applies here too.
  const lines: readonly FieldWorkerPersonLine[] = unavailable ? [] : pages ? pages.flatMap((p) => {
    const elapsedDays = Math.max(0, (Date.parse(todayInIst(now)) - Date.parse(todayInIst(new Date(p.fetchedAt)))) / 86_400_000)
    return p.items.map((line) => {
      if (line.feeDaysLeft === null || elapsedDays === 0) return line
      const left = line.feeDaysLeft - elapsedDays
      return { ...line, feeDaysLeft: left < 0 ? null : left }
    })
  }) : (snapshot?.items ?? [])
  // Empty: a live page 1 with nobody on it, or a copy saved when there was nobody (code review round 4 — the copy said "Showing your saved
  // list" over nothing). The LIVE empty list is announced on its own; an empty copy inside the offline announcement (one utterance).
  const liveEmpty = pages !== undefined && !unavailable && lines.length === 0
  const copyEmpty = pages === undefined && snapshot !== null && lines.length === 0

  useEffect(() => {
    if (loadingBare) announce(tCommon('loading'))
    // Keyed on the state only — ⛔ `tCommon` (a fresh closure each render).
  }, [loadingBare])
  useEffect(() => {
    // The copy stays on screen and no spinner shows, so the retry is announced instead (the home's recipe).
    if (retryingWithCopy) announce(tCommon('loading'))
  }, [retryingWithCopy])
  useEffect(() => {
    // AC11 "every empty … state … announced" — checklist 13 (d) (code review round 4: a screen-reader worker heard "Loading", then nothing).
    if (liveEmpty) announce(t('people.empty'))
    // Keyed on the state only — ⛔ `t`.
  }, [liveEmpty])
  useEffect(() => {
    if (unavailable) announce(t('people.unavailable'))
    // An EMPTY copy says so in the SAME announcement (two back-to-back announcements: the second cuts the first off — patch review).
    else if (offline && snapshot !== null) announce(snapshot.items.length === 0 ? `${t('people.offline')} ${t('people.empty')}` : t('people.offline'))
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

  // The person whose line is gone (or lost its name) is not there to stand under: the words go above the list, and the list scrolls to them.
  const changedLineShown = changed !== null && lines.some((l) => l.attributionId === changed.attributionId)
  const changedAbove = changed !== null && !changedLineShown && !unavailable
  useEffect(() => {
    if (changed !== null) announce(t('people.reach_changed'))
    // Keyed on the press that found it — ⛔ `t`.
  }, [changed?.n])
  useEffect(() => {
    if (changedAbove) scroll.current?.scrollTo?.({ y: 0, animated: false })
  }, [changedAbove])

  /** Story 13.6a — one act on one person (`PersonReach` holds its key). `null` ⇒ not sent: another press is in flight, a second tap in the same frame included. */
  function actOnReach(attributionId: string, act: ReachAct, key: string): Promise<ReachOutcome> | null {
    // A read in flight would land over the answer this press writes into the cache.
    if (flight.current || fieldWorkerId === null || reading(fieldWorkerId)) return null
    flight.current = true
    setActing(true)
    setChanged(null)
    return sendReach(fieldWorkerId, attributionId, act, key)
  }

  async function sendReach(workerId: string, attributionId: string, act: ReachAct, key: string): Promise<ReachOutcome> {
    try {
      const answer = await (act === 'ask' ? fieldWorkerApi.askReachCheck(attributionId, key) : fieldWorkerApi.withdrawReachCheck(attributionId, key))
      queryClient.setQueryData<CachedPeople>(fieldWorkerPeopleQueryKey(workerId), (old) => withReach(old, attributionId, answer.reach))
      return { reach: answer.reach }
    } catch (err) {
      const failure = reachFailure(err)
      if (failure.line === 'changed') setChanged({ attributionId, n: (changes.current += 1) })
      if (failure.line === 'changed' || failure.line === 'unavailable') void people.refetch()
      return { failure }
    } finally {
      flight.current = false
      setActing(false)
    }
  }

  function goBack(): void {
    if (router.canGoBack()) router.back()
    else router.replace('/(field-worker)/field-worker')
  }

  function retry(): void {
    if (!offline) {
      void people.refetch()
      return
    }
    setRetryingOffline(true)
    void people.refetch().finally(() => setRetryingOffline(false))
  }

  /** A read of this list is under way — asked of the cache NOW, ⛔ of the last render: two taps can land in one frame. ("Show more" is DISABLED during
   *  any read, the reload after a refusal included: `fetchNextPage` would answer with that reload and say "more" with nothing more.) */
  const reading = (workerId: string) => queryClient.isFetching({ queryKey: fieldWorkerPeopleQueryKey(workerId) }) > 0

  function showMore(): void {
    if (flight.current) return
    setChanged(null)
    void people.fetchNextPage({ cancelRefetch: false }).then((r) => {
      if (!r.isFetchNextPageError && !r.isError) setMoreLoaded((n) => n + 1)
      else setMoreFailures((n) => n + 1)
    })
  }

  return (
    <ScrollView ref={scroll} contentContainerStyle={{ flexGrow: 1 }}>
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

        {offlineCopy ? (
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
            onPress={retry}
            testID="field-worker-people-retry"
          >
            <Text>{t('retry')}</Text>
          </Button>
        ) : null}

        {liveEmpty || copyEmpty ? <Paragraph testID="field-worker-people-empty">{t('people.empty')}</Paragraph> : null}

        {changedAbove ? <Paragraph testID="field-worker-people-reach-changed">{t('people.reach_changed')}</Paragraph> : null}
        {lines.length > 0 ? (
          <YStack testID="field-worker-people-list">
            {lines.map((line, i) => (
              <YStack key={line.attributionId} gap="$2" py="$3" borderBottomWidth={1} borderColor="$borderColor">
                <PersonRow line={line} index={i} t={t} locale={locale} />
                {/* The page's words, under the line they are about — ⛔ in `PersonReach`, which may show nothing once the list has reloaded. */}
                {changed?.attributionId === line.attributionId ? <Paragraph testID="field-worker-people-reach-changed">{t('people.reach_changed')}</Paragraph> : null}
                <PersonReach line={line} index={i} t={t} locale={locale} live={pages !== undefined} busy={acting || people.isFetching} onAct={actOnReach} />
              </YStack>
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
            disabled={people.isFetching || acting}
            accessibilityRole="button"
            accessibilityState={{ disabled: people.isFetching || acting }}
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
