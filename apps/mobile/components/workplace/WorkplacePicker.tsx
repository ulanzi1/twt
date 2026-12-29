// <WorkplacePicker> — WHERE THE MEMBER WORKS, picked from the Pariwar's list (Story 6.36a, Task 5; AC5, AC6; `2026-10-14-330`
// SW4–SW9). Shared by the signup step (`app/(signup)/workplace.tsx`) and Life Events → Workplace's *"I have been
// transferred"* (`app/(life-events)/posting.tsx`).
//
// ── THE FLOW (SW4 — district → type-to-search, ⛔ district → block → school) ────────────────────────────────────────────
//   1. the DISTRICT (the Pariwar's listed spellings);
//   2. the ANSWER — *"At a school"* · *"At an office"* · *"My workplace isn't listed"* · *"I have retired"* (each valid —
//      the step ⛔ never blocks a signup, SW7);
//   3. a school / an office: the SERVER-side search (debounced; a superseded request is cancelled), rows showing the name,
//      the village and the cluster — UDISE names are mostly English upper-case and are shown AS THEY ARE (`-307` §2 item 2);
//      *"isn't listed"*: the name (and optionally the village or block) typed — ⛔ a phone number;
//   4. the DATE — *"When did you start working here?"* (or *"When did you retire?"*), `DD-MM-YYYY`;
//   5. SAVE — ONE posting through `POST …/posting` with an `Idempotency-Key` (a retry of the SAME answer reuses it).
// A Pariwar with ⛔ list yet (`hasList: false`) shows today's free-text district box + *"I have retired"* instead (SW7).
//
// ── ⚠⛔ THE LIST STARTS EMPTY AND FILLS — loading · error · empty render OUTSIDE the FlashList, as a SIBLING ⛔ a
//   `ListEmptyComponent` swapped in place: New-Arch FlashList red-boxes crossing empty → populated IN PLACE
//   (`components/drive-list/MemberDriveList.tsx`'s Trap 3). The error branch is for a FAILED FIRST LOAD only
//   (`isError && !data`): a failed *"Show more"* keeps the loaded rows and reports beside the button
//   (`isFetchNextPageError` — review 2026-10-15 R2-3); the previous query's rows stay, dimmed, while the next
//   `q` loads (`isPlaceholderData` — R2-8).
// ── Story 3.15d (S7, S8; 3.15c-dev Y1): two failure lines are spoken ONCE per time they are SET, on both platforms, keyed on the
//   query's `errorUpdateCount` (+1 per FINAL failure — shown against the real hooks in `workplace-query-error-signal.test.ts`; ⛔
//   `errorUpdatedAt`, a millisecond stamp that ties). As `AnnouncedText` a Retry that failed AGAIN (cached districts: `status` stays
//   `error`; a Show-more retry: the flag stays true) kept the same line mounted with the same words and was sent nothing.
//   · S7 `districts_error` — plain `Text`; its effect sits in THIS component's body, ABOVE the `isPending` early return (a hook
//     after it would change the hook count when the query settles — mobile has ⛔ `react-hooks` lint, `workplace-picker-render.test.ts`
//     holds the leg that takes one mounted picker from `isPending` to loaded) and re-checks `districts.isError`: the count never
//     resets, so a remount after a SUCCESS holds a non-zero count and must stay silent. 3.15d review: TanStack's `error` reducer
//     INVALIDATES the query, so EVERY remount over a cached failure refetches at once (first render: `isError` AND `isFetching`). The
//     line is spoken at that mount (as `AnnouncedText` did — the request carries ⛔ timeout, so it may never settle) and the mount
//     refetch's OWN failure is ⛔ spoken again (no new act by the member); a Retry press, or the refetch settling, ends that skip.
//   · S8 `search_error` beside "Show more" — `<SearchMoreError>`, a child rendered INSIDE the `hasNextPage && isFetchNextPageError`
//     branch: a failed refetch of page 1 moves the same count but shows the OTHER `search_error` line and unmounts this child, so its
//     effect cannot run — ⛔ a re-check in its body, ⛔ an effect in the picker body (it would fire for a line that is not rendered).
//   Counter-only deps (⛔ `t`, ⛔ the words): a language switch must not re-speak a standing line.
// ── STORY 13.9 — TWO MORE CALLERS ────────────────────────────────────────────────────────────────────────────────────
//   · a FIELD WORKER filling in for someone (`port`): the reads, the save, what a failure says and the words are the caller's; ⛔ a fork;
//   · the person's own step opened on what a worker filled in (`initial`): once the districts have answered it opens on the date step, or —
//     when the drafted choice no longer fits the list — on the district list with one line saying why (`openingFor`, `lib/workplace.ts`).
//   Life Events and an ordinary signup pass neither and behave as before.
// ── ⛔ The workplace is ⛔ never shown to anyone else; this screen names ⛔ a death, a claim or the people asked about one.

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ScrollView } from 'react-native'

import { FlashList } from '@shopify/flash-list'
import { useQueryClient } from '@tanstack/react-query'
import type { PostingUpdateRequest, WorkplaceSummaryWire } from '@twt/contracts'
import type { TranslateParams } from '@twt/i18n'
import { Button, H2, Input, Paragraph, Spinner, Text, View, XStack, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { memberAuth } from '../../lib/member-api'
import { todayInIst } from '../../lib/peer-request'
import {
  buildDistrictOnlyRequest,
  buildListedRequest,
  EMPTY_ANSWER,
  isPlausibleTypedText,
  openingFor,
  parseStartDate,
  refusalCopyKey,
  type WorkplaceAnswer,
  type WorkplaceAnswerKind,
  type WorkplacePrefill,
} from '../../lib/workplace'
import { useWorkplaceT } from '../../lib/workplace-i18n'
import { lifeEventsDeathReportedKey } from '../../lib/death-report-copy'
import { invalidateKnownPeoplePrompts } from '../known-people/known-people-cache'
import { AnnouncedText, useAnnounceOnChange } from '../peer-request/announce'
import { useWorkplaceDistrictsQuery, useWorkplaceSearchQuery, workplaceKeys, type WorkplaceReads } from './useWorkplaceQueries'

type Phase = 'district' | 'kind' | 'search' | 'typed' | 'date'

export interface WorkplacePickerProps {
  /** The save button's words (signup: *"Continue"*; a transfer: *"Save"*). */
  readonly submitLabel: string
  /** Called once the posting is saved (signup → the next step; a transfer → back to the history). */
  readonly onSaved: () => void
  /** A transfer can be cancelled; the signup step cannot (AC5 — ⛔ skippable). */
  readonly onCancel?: () => void
  /** Story 13.9 — another session reads and saves (a field worker, for the person). Absent ⇒ the member's own. */
  readonly port?: WorkplacePort
  /** Story 13.9 — open on this answer. Read ONCE, when the districts first answer: mount the picker after the draft has loaded. */
  readonly initial?: WorkplacePrefill
  /** Shown above the first heading of every phase but the search (Story 13.9: whose words these are). */
  readonly note?: ReactNode
}

/** Story 13.9 — see `port`. `save` owns its own invalidations; `failure` its words. */
export interface WorkplacePort {
  readonly reads: WorkplaceReads
  readonly words: (key: string, params?: TranslateParams) => string
  readonly save: (body: PostingUpdateRequest, idempotencyKey: string) => Promise<void>
  /** `listMoved` — the list changed under the person: the cached districts and search are dropped.  */
  readonly failure: (err: unknown) => { readonly text: string; readonly listMoved: boolean }
}

/** `value`, settled for `ms` (the search box's debounce). */
function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setSettled(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return settled
}

const ERROR_COLOR = '#C0392B'

export function WorkplacePicker({ submitLabel, onSaved, onCancel, port, initial, note }: WorkplacePickerProps) {
  const own = useWorkplaceT()
  const t: typeof own = port ? (key, params) => port.words(key, params) : own
  const queryClient = useQueryClient()
  const districts = useWorkplaceDistrictsQuery(port?.reads)

  const [phase, setPhase] = useState<Phase>('district')
  const [answer, setAnswer] = useState<WorkplaceAnswer>(EMPTY_ANSWER)
  const [query, setQuery] = useState('')
  const debouncedQuery = useDebounced(query.trim(), 300)
  const [dateTouched, setDateTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // No-list Pariwar (SW7): the free-text box + the retirement toggle.
  const [freeDistrict, setFreeDistrict] = useState('')
  const [freeRetired, setFreeRetired] = useState(false)
  // Story 13.9 — where to open waits for the districts' answer; `noLongerFits` — the drafted choice is not on the list any more.
  const [opened, setOpened] = useState(initial === undefined)
  const [noLongerFits, setNoLongerFits] = useState(false)
  const [openedWith, setOpenedWith] = useState<ReturnType<typeof openingFor> | null>(null)
  // ONE key per ANSWER: a retry of the same answer replays; a changed answer is a new save.
  const keyRef = useRef<{ body: string; key: string } | null>(null)
  // Story 13.9 — what the date now in the field MEANS (a retirement, or a start): it follows each choice, ⛔ the filled-in answer alone.
  const dateIsRetirement = useRef(initial !== undefined && initialRetired(initial))
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const searchKind = answer.kind === 'school' || answer.kind === 'office' ? answer.kind : null
  const search = useWorkplaceSearchQuery(phase === 'search' ? answer.district : null, phase === 'search' ? searchKind : null, debouncedQuery, port?.reads)

  useAnnounceOnChange(phase === 'district' ? null : t(phaseTitleKey(phase, answer.kind), { district: answer.district ?? '' }), { skipInitial: true })

  // S7 — spoken once per FINAL failure of the districts query (counter-only deps). ABOVE every early return below; re-checks `isError`.
  // 3.15d review: a picker that MOUNTS over a cached failure refetches at once (the `error` reducer invalidates; v5's first render is
  // `isError` AND `isFetching`, data kept). The line is spoken at that mount — the read has ⛔ timeout, so a silent mount could stay
  // silent — and `skipMountRefetchFailure` keeps the mount refetch's own failure from saying it a second time. The skip ends when that
  // refetch SETTLES (the second effect, declared AFTER this one so the failing render reads it first) or when the member presses Retry.
  const skipMountRefetchFailure = useRef<boolean | null>(null) // null until the first run
  useEffect(() => {
    const mounting = skipMountRefetchFailure.current === null
    const skip = skipMountRefetchFailure.current === true
    skipMountRefetchFailure.current = mounting && districts.isError && districts.isFetching
    if (districts.isError && !skip) announce(t('districts_error'))
  }, [districts.errorUpdateCount])
  useEffect(() => {
    if (!districts.isFetching) skipMountRefetchFailure.current = false
  }, [districts.isFetching])

  const today = todayInIst(new Date())

  async function save(body: NonNullable<ReturnType<typeof buildListedRequest>>): Promise<void> {
    const serialized = JSON.stringify(body)
    if (keyRef.current?.body !== serialized) keyRef.current = { body: serialized, key: newIdempotencyKey() }
    setBusy(true)
    setError(null)
    try {
      if (port) {
        await port.save(body, keyRef.current.key)
        // Left meanwhile (the phone's Back): ⛔ move them again.
        if (mounted.current) onSaved()
        return
      }
      await memberAuth.lifeEventsUpdatePosting(body, { idempotencyKey: keyRef.current.key })
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: workplaceKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['member', 'life-events'] }),
        // Story 6.36c — the home reminder cards read the latest posting (add your workplace, invite, a new workplace).
        // ⚠ AWAITED (code review round 2 tried firing it and the fix-diff review reverted that): a new posting withdraws
        // an open suggestion, and until the prompts refetch lands the Workplace screen would show that withdrawn
        // suggestion's question — enabled — under "Saved". The read is bounded (`withReadTimeout`).
        invalidateKnownPeoplePrompts(queryClient),
      ])
      onSaved()
    } catch (e) {
      if (port) {
        const f = port.failure(e)
        setError(f.text)
        if (f.listMoved) {
          void queryClient.invalidateQueries({ queryKey: port.reads.districtsKey })
          void queryClient.invalidateQueries({ queryKey: port.reads.searchKey(null, null, '').slice(0, 4) })
        }
        return
      }
      // Story 6.38 (DL19): a claim filed for this member's death refuses the change — the `common` line (⛔ a workplace word).
      const deathKey = lifeEventsDeathReportedKey(e)
      if (deathKey !== null) {
        setError(t(deathKey, undefined, { namespace: 'common' }))
        return
      }
      const key = refusalCopyKey(e)
      setError(t(key))
      // The list moved under the member (a delisting, a rename, the Pariwar's first import): drop the cached districts and
      // search so going back shows what the server now holds.
      if (key === 'refusal.not_found' || key === 'refusal.district_not_found' || key === 'refusal.choice_unavailable') {
        void queryClient.invalidateQueries({ queryKey: workplaceKeys.all })
      }
    } finally {
      setBusy(false)
    }
  }

  const errorLine = error ? <AnnouncedText text={error} kind="error" color={ERROR_COLOR} /> : null

  // ── the district list (loading / error / no list) ────────────────────────────────────────────────────────────────
  // `isPending` (⛔ `isLoading`): the query is DISABLED while the session hydrates, and a disabled v5 query is
  // `isLoading: false` with ⛔ data — `isLoading` would show the error (and Retry an unauthenticated fetch) on a cold start.
  if (districts.isPending) {
    return (
      <YStack flex={1} px="$6" py="$6" bg="$background">
        <AnnouncedText text={t('districts_loading')} />
      </YStack>
    )
  }
  if (districts.isError) {
    return (
      <YStack flex={1} px="$6" py="$6" gap="$4" bg="$background">
        <Text fontSize="$2" color={ERROR_COLOR} accessibilityRole="alert" testID="workplace-districts-error">
          {t('districts_error')}
        </Text>
        <Button
          accessibilityRole="button"
          onPress={() => {
            skipMountRefetchFailure.current = false // a Retry's failure is the member's own news — spoken (S7)
            void districts.refetch()
          }}
        >
          {t('retry')}
        </Button>
      </YStack>
    )
  }

  // Story 13.9 — the first answer of the districts read decides where the filled-in choice opens (React's set-state-during-render form: this
  // render is thrown away and repeated at once, so nothing is painted on the wrong step).
  if (!opened && initial !== undefined) {
    const o = openingFor(initial, districts.data)
    setOpened(true)
    setPhase(o.phase)
    setAnswer(o.answer)
    setFreeDistrict(o.freeDistrict)
    setFreeRetired(o.freeRetired)
    setNoLongerFits(o.noLongerFits)
    setOpenedWith(o)
    return null
  }
  // Story 13.9 (AC9) — "Filled in by" only where what is on the screen IS what was filled in: ⛔ over fields the person emptied, chose again or
  // typed, and ⛔ over a list that opened with nothing chosen. Without `initial` the `note` is the caller's own line (a worker's) and always shows.
  const filledHere = (): boolean => {
    if (initial === undefined || openedWith === null) return true
    const was = openedWith.answer
    if (phase === 'kind') return was.kind !== null && answer.kind === was.kind
    if (phase === 'typed') return was.typedName !== '' && answer.typedName === was.typedName
    if (phase === 'date') return was.dateText !== '' && answer.dateText === was.dateText
    if (!districts.data.hasList) return openedWith.freeDistrict !== '' && freeDistrict === openedWith.freeDistrict
    return was.district !== null && answer.district === was.district
  }
  const mark = filledHere() ? (note ?? null) : null
  const lead = (
    <>
      {mark}
      {noLongerFits ? <AnnouncedText text={t('prefill_no_longer_listed')} testID="workplace-prefill-changed" /> : null}
    </>
  )

  if (!districts.data.hasList) {
    const body = buildDistrictOnlyRequest(freeDistrict, freeRetired)
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <YStack gap="$4" px="$6" py="$6" bg="$background">
          {lead}
          <H2 accessibilityRole="header">{t('step_title')}</H2>
          <Paragraph color="$colorPress">{t('no_list_intro')}</Paragraph>
          <Text>{t('district_label')}</Text>
          <Input
            value={freeDistrict}
            onChangeText={(v) => {
              setError(null)
              setFreeDistrict(v)
            }}
            maxLength={200}
            height={48}
            accessibilityLabel={t('district_label')}
          />
          <Button
            size="$3"
            theme={freeRetired ? 'accent' : undefined}
            chromeless={!freeRetired}
            justify="flex-start"
            accessibilityRole="checkbox"
            accessibilityState={{ checked: freeRetired }}
            accessibilityLabel={t('no_list_retired')}
            onPress={() => setFreeRetired((v) => !v)}
          >
            {(freeRetired ? '☑  ' : '☐  ') + t('no_list_retired')}
          </Button>
          {errorLine}
          <PickerActions
            primaryLabel={submitLabel}
            primaryDisabled={busy || body === null}
            busy={busy}
            onPrimary={() => body && void save(body)}
            cancelLabel={onCancel ? t('cancel') : undefined}
            onCancel={onCancel}
          />
        </YStack>
      </ScrollView>
    )
  }

  const choose = (patch: Partial<WorkplaceAnswer>, next: Phase): void => {
    setError(null)
    setAnswer((a) => ({ ...a, ...patch }))
    setPhase(next)
  }

  // ── 1. the district ────────────────────────────────────────────────────────────────────────────────────────────────
  if (phase === 'district') {
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <YStack gap="$3" px="$6" py="$6" bg="$background">
          {lead}
          <H2 accessibilityRole="header">{t('step_title')}</H2>
          <Paragraph color="$colorPress">{t('step_intro')}</Paragraph>
          <Text fontWeight="500">{t('district_prompt')}</Text>
          {/* ⚠ ⛔ `accessible` on the group — it would hide its radios from VoiceOver (PeerQuestionnaire's note); so ⛔ a
              label either (never announced on a non-accessible container) — the prompt above is the group's name. */}
          <YStack gap="$2" accessibilityRole="radiogroup">
            {districts.data.items.map(({ district }) => (
              <Button
                key={district}
                accessibilityRole="radio"
                accessibilityState={{ checked: answer.district === district }}
                accessibilityLabel={district}
                theme={answer.district === district ? 'accent' : undefined}
                justify="flex-start"
                // Story 13.9 (AC9) — a filled-in date survives another district; an ordinary caller starts over, as before.
                onPress={() => choose({ ...EMPTY_ANSWER, ...(initial ? { dateText: answer.dateText } : {}), district }, 'kind')}
              >
                {district}
              </Button>
            ))}
          </YStack>
          {onCancel ? (
            <Button
              chromeless
              disabled={busy}
              accessibilityRole="button"
              accessibilityState={{ disabled: busy }}
              onPress={() => {
                if (!busy) onCancel()
              }}
            >
              {t('cancel')}
            </Button>
          ) : null}
        </YStack>
      </ScrollView>
    )
  }

  // ── 2. the answer ──────────────────────────────────────────────────────────────────────────────────────────────────
  if (phase === 'kind') {
    const options: { kind: WorkplaceAnswerKind; key: string; next: Phase }[] = [
      { kind: 'school', key: 'kind_school', next: 'search' },
      { kind: 'office', key: 'kind_office', next: 'search' },
      { kind: 'not_listed', key: 'not_listed', next: 'typed' },
      { kind: 'retired', key: 'retired', next: 'date' },
    ]
    // Story 13.9 — a filled-in date is the day they STARTED, or the day they RETIRED: it never crosses from one question to the other.
    const dateStillMeans = (kind: WorkplaceAnswerKind): boolean => initial === undefined || (kind === 'retired') === dateIsRetirement.current
    const prompt = t('kind_prompt', { district: answer.district ?? '' })
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
        <YStack gap="$3" px="$6" py="$6" bg="$background">
          {mark}
          <H2 accessibilityRole="header">{prompt}</H2>
          {/* ⛔ `accessible`, ⛔ a label (see the district group) — the H2 is the group's name. */}
          <YStack gap="$2" accessibilityRole="radiogroup">
            {options.map((o) => (
              <Button
                key={o.kind}
                accessibilityRole="radio"
                accessibilityState={{ checked: answer.kind === o.kind }}
                accessibilityLabel={t(o.key)}
                theme={answer.kind === o.kind ? 'accent' : undefined}
                justify="flex-start"
                height="auto"
                py="$3"
                onPress={() => {
                  setQuery('')
                  const keep = dateStillMeans(o.kind)
                  dateIsRetirement.current = o.kind === 'retired'
                  choose({ kind: o.kind, workplace: null, typedName: '', typedPlace: '', ...(keep ? {} : { dateText: '' }) }, o.next)
                }}
              >
                {t(o.key)}
              </Button>
            ))}
          </YStack>
          <Button chromeless accessibilityRole="button" onPress={() => choose({ kind: null }, 'district')}>
            {t('back')}
          </Button>
        </YStack>
      </ScrollView>
    )
  }

  // ── 3a. the search (a school / an office) ──────────────────────────────────────────────────────────────────────────
  if (phase === 'search') {
    const label = t(answer.kind === 'office' ? 'search_label_office' : 'search_label_school')
    const rows = search.data?.pages.flatMap((p) => p.items) ?? []
    // FlashList v2 prop-typing wrinkle under React 19 + new arch — cast as any (the ratified `MemberDriveList` pattern).
    // ⚠⛔ Do ⛔ not add a sizing prop without checking it exists in the installed major (v2 removed `estimatedItemSize`).
    const FlashListAny = FlashList as any
    return (
      <YStack flex={1} bg="$background">
        <YStack gap="$2" px="$6" pt="$6" pb="$2">
          <H2 accessibilityRole="header">{label}</H2>
          <Input
            value={query}
            onChangeText={setQuery}
            placeholder={t('search_hint')}
            accessibilityLabel={label}
            accessibilityHint={t('search_hint')}
            autoCorrect={false}
            height={48}
            maxLength={100}
          />
        </YStack>
        {/* *"Searching…"* on the VERY FIRST load only (`isLoading` = pending AND fetching — ⛔ data yet), or when the
            previous `q` left NOTHING to keep on screen (a placeholder of zero rows would read *"No match"* for a query
            still loading). With rows to keep, they stay, dimmed, until the next `q` answers (R2-8). */}
        {search.isLoading || (search.isPlaceholderData && rows.length === 0) ? (
          <YStack px="$6" py="$4">
            <AnnouncedText text={t('search_loading')} />
          </YStack>
        ) : search.isError && (!search.data || (!search.isFetchNextPageError && !search.isFetching)) ? (
          // ⛔ data at all, OR a failed REFETCH of page 1 (the rows below are stale — say so; fix-diff review R2-3b). A
          // failed *"Show more"* is reported beside the button instead and keeps the list.
          <YStack px="$6" py="$4" gap="$3">
            <AnnouncedText text={t('search_error')} kind="error" color={ERROR_COLOR} />
            <Button accessibilityRole="button" onPress={() => void search.refetch()}>
              {t('retry')}
            </Button>
          </YStack>
        ) : rows.length === 0 ? (
          <YStack px="$6" py="$4">
            <AnnouncedText text={t('search_empty')} />
          </YStack>
        ) : (
          <View flex={1} opacity={search.isPlaceholderData ? 0.5 : 1}>
            <FlashListAny
              data={rows}
              keyExtractor={(w: WorkplaceSummaryWire) => w.workplaceId}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }: { item: WorkplaceSummaryWire }) => {
                const place = [item.villageName, item.clusterName].filter((p): p is string => Boolean(p)).join(' · ')
                return (
                  <Button
                    mx="$6"
                    my="$1"
                    height="auto"
                    py="$3"
                    justify="flex-start"
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel={place ? `${item.name}, ${place}` : item.name}
                    onPress={() => choose({ workplace: item }, 'date')}
                  >
                    <YStack>
                      <Text fontWeight="500">{item.name}</Text>
                      {place ? (
                        <Text fontSize="$2" color="$colorPress">
                          {place}
                        </Text>
                      ) : null}
                    </YStack>
                  </Button>
                )
              }}
            />
          </View>
        )}
        <XStack gap="$3" px="$6" py="$3">
          {/* A failed *"Show more"* keeps the rows above and reports HERE, in the button's place, with its own Retry
              (R2-3). The button is held while the rows are the previous `q`'s (`hasNextPage` would be THEIRS). */}
          {search.hasNextPage && search.isFetchNextPageError ? (
            <YStack flex={1} gap="$2">
              <SearchMoreError errorCount={search.errorUpdateCount} text={t('search_error')} />
              <Button
                accessibilityRole="button"
                disabled={search.isFetchingNextPage}
                accessibilityState={{ disabled: search.isFetchingNextPage }}
                onPress={() => void search.fetchNextPage()}
              >
                {t('retry')}
              </Button>
            </YStack>
          ) : search.hasNextPage ? (
            <Button
              flex={1}
              accessibilityRole="button"
              disabled={search.isFetchingNextPage || search.isPlaceholderData || search.isError}
              accessibilityState={{ disabled: search.isFetchingNextPage || search.isPlaceholderData || search.isError }}
              onPress={() => void search.fetchNextPage()}
            >
              {search.isFetchingNextPage ? <Spinner /> : t('search_more')}
            </Button>
          ) : null}
          <Button flex={1} chromeless accessibilityRole="button" onPress={() => choose({ kind: null, workplace: null }, 'kind')}>
            {t('back')}
          </Button>
        </XStack>
      </YStack>
    )
  }

  // ── 3b. the typed name (*"isn't listed"*) ──────────────────────────────────────────────────────────────────────────
  if (phase === 'typed') {
    // The server's rule, mirrored so *"Continue"* waits for a name it will take (⛔ a phone number — SW9).
    const placeText = answer.typedPlace.trim()
    const typedOk = isPlausibleTypedText(answer.typedName) && (placeText === '' || isPlausibleTypedText(placeText))
    const showTypedError = !typedOk && (answer.typedName.trim() !== '' || placeText !== '')
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
        <YStack gap="$3" px="$6" py="$6" bg="$background">
          {mark}
          <H2 accessibilityRole="header">{t('not_listed')}</H2>
          <Text>{t('typed_name_label')}</Text>
          <Input
            value={answer.typedName}
            onChangeText={(v) => setAnswer((a) => ({ ...a, typedName: v }))}
            maxLength={120}
            height={48}
            accessibilityLabel={t('typed_name_label')}
            accessibilityHint={t('typed_hint')}
          />
          <Text>{t('typed_place_label')}</Text>
          <Input
            value={answer.typedPlace}
            onChangeText={(v) => setAnswer((a) => ({ ...a, typedPlace: v }))}
            maxLength={120}
            height={48}
            accessibilityLabel={t('typed_place_label')}
            accessibilityHint={t('typed_hint')}
          />
          <Paragraph color="$colorPress" fontSize="$2">
            {t('typed_hint')}
          </Paragraph>
          {showTypedError ? <AnnouncedText text={t('refusal.typed_name_invalid')} kind="error" color={ERROR_COLOR} /> : null}
          <PickerActions
            primaryLabel={t('continue')}
            primaryDisabled={!typedOk}
            busy={false}
            onPrimary={() => setPhase('date')}
            cancelLabel={t('back')}
            onCancel={() => choose({ kind: null }, 'kind')}
          />
        </YStack>
      </ScrollView>
    )
  }

  // ── 4. the date, and save ──────────────────────────────────────────────────────────────────────────────────────────
  const retired = answer.kind === 'retired'
  const dateLabel = t(retired ? 'retired_label' : 'started_label')
  const dateOk = parseStartDate(answer.dateText, today) !== null
  const body = buildListedRequest(answer, today)
  const chosen = retired ? t('retired') : (answer.workplace?.name ?? answer.typedName.trim())
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <YStack gap="$3" px="$6" py="$6" bg="$background">
        {mark}
        <Text color="$colorPress">{t('chosen_label')}</Text>
        <Text fontWeight="600" accessibilityRole="text">
          {chosen}
        </Text>
        <Text color="$colorPress">{answer.district}</Text>
        <H2 accessibilityRole="header">{dateLabel}</H2>
        <Input
          value={answer.dateText}
          onChangeText={(v) => {
            setError(null)
            setAnswer((a) => ({ ...a, dateText: v }))
          }}
          onBlur={() => setDateTouched(true)}
          placeholder={t('date_hint')}
          keyboardType="numbers-and-punctuation"
          height={48}
          accessibilityLabel={dateLabel}
          accessibilityHint={t('date_hint')}
        />
        {/* Shown once the member has left the field, or typed a whole DD-MM-YYYY — ⛔ while they are still typing it. */}
        {(dateTouched || answer.dateText.trim().length >= 10) && answer.dateText.trim() !== '' && !dateOk ? (
          <AnnouncedText text={t('date_invalid')} kind="error" color={ERROR_COLOR} />
        ) : null}
        {errorLine}
        <PickerActions
          primaryLabel={submitLabel}
          primaryDisabled={busy || body === null}
          busy={busy}
          onPrimary={() => body && void save(body)}
          cancelLabel={t('back')}
          onCancel={() => choose({ dateText: answer.dateText }, retired ? 'kind' : answer.kind === 'not_listed' ? 'typed' : 'search')}
        />
      </YStack>
    </ScrollView>
  )
}

/**
 * The failed "Show more" line of the search (Story 3.15d, S8): plain `Text` (role alert, ⛔ a live region), spoken when it MOUNTS and
 * again whenever the query's `errorUpdateCount` moves while it stays mounted (a Retry that failed again). Counter-only deps — ⛔ `t` /
 * the words. ⛔ A body re-check: the caller renders it only while the Show-more failure is the one showing.
 */
function SearchMoreError({ errorCount, text }: { errorCount: number; text: string }) {
  useEffect(() => {
    announce(text)
  }, [errorCount])
  return (
    <Text fontSize="$2" color={ERROR_COLOR} accessibilityRole="alert" testID="workplace-search-more-error">
      {text}
    </Text>
  )
}

/** Whether the filled-in answer's date is a retirement. */
const initialRetired = (initial: WorkplacePrefill): boolean => initial.request.choice === 'retired'

/** The phase's spoken title (announced on a phase change — ⛔ a navigation event fires). */
function phaseTitleKey(phase: Phase, kind: WorkplaceAnswerKind | null): string {
  switch (phase) {
    case 'kind':
      return 'kind_prompt'
    case 'search':
      return kind === 'office' ? 'search_label_office' : 'search_label_school'
    case 'typed':
      return 'not_listed'
    case 'date':
      return kind === 'retired' ? 'retired_label' : 'started_label'
    default:
      return 'step_title'
  }
}

/**
 * The step's primary + its *"Back"* / *"Cancel"*. ⚠ BOTH are gated on `busy` (review 2026-10-15): with Back live during
 * a save, a member on a slow link could tap Save, tap Back, pick another answer and Save again — two keys, two rows; and
 * the first save's `onSaved` / 422 would land on a phase that ⛔ shows it.
 */
function PickerActions({
  primaryLabel,
  primaryDisabled,
  busy,
  onPrimary,
  cancelLabel,
  onCancel,
}: {
  primaryLabel: string
  primaryDisabled: boolean
  busy: boolean
  onPrimary: () => void
  cancelLabel?: string | undefined
  onCancel?: (() => void) | undefined
}) {
  return (
    <YStack gap="$2" pt="$2">
      <Button
        theme="accent"
        height={56}
        disabled={primaryDisabled}
        accessibilityRole="button"
        accessibilityLabel={primaryLabel}
        accessibilityState={{ disabled: primaryDisabled }}
        onPress={onPrimary}
      >
        {busy ? <Spinner /> : primaryLabel}
      </Button>
      {cancelLabel && onCancel ? (
        <Button
          chromeless
          disabled={busy}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          onPress={() => {
            if (!busy) onCancel()
          }}
        >
          {cancelLabel}
        </Button>
      ) : null}
    </YStack>
  )
}
