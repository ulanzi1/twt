// The field worker's VISIT FORM — Story 13.3c (Task 6.3; AC8, AC9; TR4, TR8, TR12, TR13, TR24, TR25).
//
// ONE form for the four acts, chosen by the `mode` route param: plan (a typed `DD-MM-YYYY` date — Latin or Devanagari digits, from today
// up to 90 days ahead (`parseFutureDisplayDate`) — the kind as four large choices, the people expected on a number pad, 0–999); change
// (the same, prefilled); mark done (the people met, 0–999); cancel (asks first). An existing visit's data, and the opening screen's
// offline flag, come from ROUTE PARAMS (`parseVisitParams`); missing or malformed ⇒ back to the visits screen by path.
//
// ⭐ THE WRITE (AC9): `useMutation` with the CONSTANT key and `networkMode: 'always'` (I9 — never queued, never persisted), `mutateAsync`
// behind a `flight` ref (one press at a time; TanStack's `mutate` callbacks fire for the latest call only — TR25). ONE Idempotency-Key
// per PAYLOAD (a new payload mints a new key — TR4); a failure is classified by `visitFailure` (AC9's table): an UNKNOWN outcome (a
// timeout or offline-class) KEEPS the key and LOCKS the form (inputs frozen, Back held) — "Try again" resends the SAME payload with the
// SAME key; a busy answer keeps the key without a lock of ITS OWN (and offers to leave without saving, which releases it) — ⭐ except that
// an UNKNOWN outcome stays open across it (`unresolved`: the first attempt may still commit), so then the lock holds, "leave without
// saving" is hidden and the line says BOTH things; a definite refusal releases the key and shows its own line; 403 `not_active` / a dead 401 is 13.3a's path (`workerCall` raised it; the guard leaves the screen).
// ⭐ Back is held by a `beforeRemove` listener on a REF (⛔ `usePreventRemove` — TR8), preventing ONLY back actions (`GO_BACK`, `POP`,
// `POP_TO`, `POP_TO_TOP`) — ⛔ the root guard's `REPLACE` to the refusal or the sign-in — and released at once when the worker session
// ends. The lock ref is cleared BEFORE the form's own post-2xx "go back" (itself a `GO_BACK` — the `interest.tsx` lesson).
// ⭐ After a 2xx: the visits queries are invalidated (the screen under refetches), and the HOME's cached `/me` is UPDATED from the answer
// (`withVisit`) — ⛔ a plain invalidate of `me` (TR24: the hidden home would refetch at once and could announce "offline" over this form).
// Every state is announced through `lib/announce.ts`. Touch targets `FIELD_TOUCH_TARGET` (the date field too); explicit
// `accessibilityState={{ disabled }}` (TR12).
// ⭐ Code review 2026-12-09: the lock holds until a DEFINITE answer (`unresolved` — a busy answer to the retry of an unknown outcome is not
// one); "Try again" resends the KEPT payload, ⛔ a recomputed one (an IST midnight in between would make "today" a past date and disable
// the retry under the lock); a refusal that proves the list underneath is stale refreshes it; mark done and cancel name the visit;
// the two field errors are announced.

import { useEffect, useRef, useState } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useNavigation } from '@react-navigation/native'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { FieldWorkerVisitItem } from '@twt/api-client'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button, H1, Input, Paragraph, Text, XStack, YStack } from 'tamagui'

import { announce } from '../../../lib/announce'
import { fieldWorkerApi } from '../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../lib/field-worker-i18n'
import { fieldWorkerHomeQueryKey } from '../../../lib/field-worker-snapshot'
import { nextVisitsPartial, parseVisitParams, visitFailure, withVisit, type CachedHome, type VisitFailure } from '../../../lib/field-worker-visit-form'
import { FIELD_WORKER_VISIT_MUTATION_OPTIONS, fieldWorkerVisitsPrefix } from '../../../lib/field-worker-visits-cache'
import { VISIT_KINDS } from '../../../lib/field-worker-visits-snapshot'
import { parseFutureDisplayDate } from '../../../lib/future-date'
import { formatCount } from '../../../lib/format-count'
import { newIdempotencyKey } from '../../../lib/idempotency-key'
import { asciiDigits, toDisplayDate, todayInIst } from '../../../lib/peer-request'
import { FIELD_TOUCH_TARGET } from '../../../lib/touch-targets'
import { useWorkerSession } from '../../../lib/worker-session-context'

/** React Navigation 7's back actions — ONLY these are held (⛔ `REPLACE`, the root guard's way to the refusal or the sign-in). */
const BACK_ACTIONS = new Set(['GO_BACK', 'POP', 'POP_TO', 'POP_TO_TOP'])
const VISITS_PATH = '/(field-worker)/field-worker/visits'

type Payload = { plannedOn: string; kind: FieldWorkerVisitItem['kind']; expectedPeople: number } | { metPeople: number } | Record<string, never>

/** A typed count, 0–999 (Latin or Devanagari digits), or `null`. */
function countOf(text: string): number | null {
  const s = asciiDigits(text.trim())
  return /^\d{1,3}$/.test(s) ? Number(s) : null
}

/** A 422 on MARK DONE is the visit's date not having come yet (the form has no date to fix) — its own line. */
const NOT_YET_KEY = 'visit.error_not_yet'

const OUTCOME_KEY: Record<VisitFailure['line'], string> = {
  unknown: 'visit.unknown',
  busy: 'visit.busy',
  closed: 'visit.error_closed',
  not_found: 'visit.error_not_found',
  invalid: 'visit.error_invalid',
  limit: 'visit.error_limit',
  error: 'error_generic',
  session: 'error_generic',
}

export default function FieldWorkerVisitFormScreen() {
  const t = useFieldWorkerT()
  const router = useRouter()
  const navigation = useNavigation()
  const queryClient = useQueryClient()
  const insets = useSafeAreaInsets()
  const { workerSession } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  const params = parseVisitParams(useLocalSearchParams())
  const mode = params?.mode ?? 'plan'
  const visit = params?.visit ?? null

  const [dateText, setDateText] = useState(visit !== null ? toDisplayDate(visit.plannedOn) : '')
  const [dateTouched, setDateTouched] = useState(false)
  const [kind, setKind] = useState<FieldWorkerVisitItem['kind'] | null>(visit?.kind ?? null)
  const [countText, setCountText] = useState(mode === 'change' && visit !== null ? String(visit.expectedPeople) : '')
  const [countTouched, setCountTouched] = useState(false)
  const [failure, setFailure] = useState<VisitFailure | null>(null)
  // Each failed attempt — the key of the failure announcement (a second identical failure is said again; TR14's helper keeps it distinct).
  const [failures, setFailures] = useState(0)
  const keyRef = useRef<{ body: string; key: string } | null>(null)
  const flight = useRef(false)
  // An UNKNOWN outcome is open until a DEFINITE answer (a 2xx, or a refusal that releases the key). A busy answer to the retry is
  // ⛔ one — the first attempt may still commit — so the lock stays and "Leave without saving" stays hidden.
  const [unresolved, setUnresolved] = useState(false)

  const send = useMutation({
    ...FIELD_WORKER_VISIT_MUTATION_OPTIONS,
    mutationFn: async (v: { payload: Payload; key: string }): Promise<{ visit: FieldWorkerVisitItem }> => {
      if (mode === 'plan') return fieldWorkerApi.planVisit(v.payload as Extract<Payload, { plannedOn: string }>, v.key)
      if (mode === 'change') return fieldWorkerApi.changeVisit(visit!.visitId, v.payload as Extract<Payload, { plannedOn: string }>, v.key)
      if (mode === 'complete') return fieldWorkerApi.completeVisit(visit!.visitId, (v.payload as { metPeople: number }).metPeople, v.key)
      return fieldWorkerApi.cancelVisit(visit!.visitId, v.key)
    },
  })

  // The lock: a write in flight, or an UNKNOWN outcome — and never once the worker session has ended (the guard must be free to leave).
  const locked = workerSession !== null && (send.isPending || unresolved || failure?.lock === true)
  const lockedRef = useRef(locked)
  lockedRef.current = locked
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (e) => {
        if (lockedRef.current && BACK_ACTIONS.has(e.data.action.type)) e.preventDefault()
      }),
    [navigation],
  )

  // Missing or malformed params ⇒ back to the visits screen BY PATH.
  useEffect(() => {
    if (params === null) router.replace(VISITS_PATH)
  }, [params === null])

  const outcomeKey = (f: VisitFailure): string => (f.line === 'invalid' && mode === 'complete' ? NOT_YET_KEY : OUTCOME_KEY[f.line])
  // A busy answer while an unknown outcome is still open (the lock holds Back): the worker is told why, with the same two existing lines.
  const outcomeText = (f: VisitFailure): string => (unresolved && f.line === 'busy' ? `${t('visit.busy')} ${t('visit.unknown')}` : t(outcomeKey(f)))
  useEffect(() => {
    if (failures > 0 && failure !== null && failure.line !== 'session') announce(outcomeText(failure))
    // Keyed on the attempts — ⛔ `t` (a fresh closure each render).
  }, [failures])
  useEffect(() => {
    if (send.isPending) announce(t('visit.saving'))
  }, [send.isPending])

  const todayIst = todayInIst(new Date())
  const plannedOn = mode === 'plan' || mode === 'change' ? parseFutureDisplayDate(dateText, todayIst) : null
  const count = countOf(countText)
  // ⭐ A key kept from an earlier attempt resends the payload IT was minted for (TR4: the SAME payload under the SAME key) — ⛔ the payload
  // recomputed from the fields: after IST midnight a plan dated "today" would parse to `null`, "Try again" would stay disabled and the
  // lock would hold Back until the app was killed.
  const keptBody = keyRef.current !== null && (failure?.keepKey === true || unresolved) ? keyRef.current.body : null
  // ⛔ A field error while a kept payload is being resent: the inputs are frozen and "Try again" sends the kept, valid payload — an error
  // (shown AND announced) about the live field would contradict the only action there is (code review round 2: P12 × P14).
  // Round 3 — nor while the FIRST attempt is in flight: a plan dated "today" at 23:59:5x IST re-parses to `null` once the day turns, and
  // "date invalid" would be shown and said over a write that is already on its way.
  const dateError = keptBody === null && !send.isPending && (mode === 'plan' || mode === 'change') && (dateTouched || dateText.length >= 10) && plannedOn === null
  const countError = keptBody === null && !send.isPending && (mode === 'plan' || mode === 'change' || mode === 'complete') && (countTouched || countText.length >= 3) && count === null
  const payload: Payload | null =
    mode === 'plan' || mode === 'change'
      ? plannedOn !== null && kind !== null && count !== null
        ? { plannedOn, kind, expectedPeople: count }
        : null
      : mode === 'complete'
        ? count !== null
          ? { metPeople: count }
          : null
        : {}
  // A kept key freezes the inputs (TR4: a different payload under it would silently replay the first answer).
  const frozen = locked || (failure?.keepKey === true && keyRef.current !== null)
  const effective: Payload | null = keptBody !== null ? (JSON.parse(keptBody) as Payload) : payload
  // ⛔ `locked` here: under an unknown outcome the form is locked AND "Try again" must work — only a request in flight blocks a send.
  const canSend = effective !== null && !send.isPending && params?.offline !== true && fieldWorkerId !== null

  // The two field errors appear with Send disabled and nothing else said — announced once each time they appear (checklist 13 (d)).
  useEffect(() => {
    if (dateError) announce(t('visit.date_invalid'))
    // Keyed on the state only — ⛔ `t`.
  }, [dateError])
  useEffect(() => {
    if (countError) announce(t('visit.count_invalid'))
    // Keyed on the state only — ⛔ `t`.
  }, [countError])

  if (params === null) return null

  function goBack(): void {
    if (router.canGoBack()) router.back()
    else router.replace(VISITS_PATH)
  }

  async function submit(): Promise<void> {
    if (effective === null || !canSend || flight.current) return
    flight.current = true
    try {
      const body = JSON.stringify(effective)
      if (keyRef.current?.body !== body) keyRef.current = { body, key: newIdempotencyKey() }
      setFailure(null)
      let answer: { visit: FieldWorkerVisitItem }
      try {
        answer = await send.mutateAsync({ payload: effective, key: keyRef.current.key })
      } catch (err) {
        const f = visitFailure(err)
        if (!f.keepKey) keyRef.current = null
        // The outcome stays open across a busy answer (key kept, no lock of its own) and closes on a definite one.
        if (f.lock) setUnresolved(true)
        else if (!f.keepKey) setUnresolved(false)
        // A definite refusal that proves the list underneath is stale (another phone acted; a lost answer — TR5): refresh it, so Back
        // does not show a visit whose every button ends in the same refusal.
        if (fieldWorkerId !== null && (f.line === 'closed' || f.line === 'not_found')) {
          void queryClient.invalidateQueries({ queryKey: fieldWorkerVisitsPrefix(fieldWorkerId) })
        }
        setFailure(f)
        setFailures((n) => n + 1)
        return
      }
      // A 2xx releases the key. ⚠ OUTSIDE the inner `try`: a throw below must ⛔ be reported as an unknown outcome.
      keyRef.current = null
      setUnresolved(false)
      lockedRef.current = false // the form's own "go back" is a GO_BACK — clear the lock BEFORE it (⛔ wait for a render)
      if (fieldWorkerId !== null) {
        void queryClient.invalidateQueries({ queryKey: fieldWorkerVisitsPrefix(fieldWorkerId) })
        // TR24 — the hidden home's `/me` is UPDATED from the answer, ⛔ refetched. The list stays a PREFIX of the true one (`withVisit`).
        queryClient.setQueryData<CachedHome>(fieldWorkerHomeQueryKey(fieldWorkerId), (old) => {
          if (old === undefined) return old
          const derived = withVisit(old.nextVisits ?? [], answer.visit, todayIst, nextVisitsPartial(old))
          return { ...old, nextVisits: derived.items, nextVisitsPartial: derived.partial }
        })
      }
      try {
        announce(t('visit.saved'))
      } catch {
        // A courtesy: the visit IS saved, and the worker must still leave the form.
      }
      goBack()
    } finally {
      flight.current = false
    }
  }

  /** After a busy answer the worker may leave without saving — the kept key is released (AC9). */
  function discard(): void {
    keyRef.current = null
    setFailure(null)
    goBack()
  }

  const title =
    mode === 'plan' ? t('visit.title_plan') : mode === 'change' ? t('visit.title_change') : mode === 'complete' ? t('visit.title_done') : t('visit.title_cancel')
  const sendLabel = failure?.keepKey === true ? t('retry') : mode === 'cancel' ? t('visit.cancel_yes') : t('visit.save')
  const outcomeLine = failure !== null && failure.line !== 'session' ? outcomeText(failure) : null

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <YStack flex={1} gap="$4" px="$5" pt={insets.top + 24} pb={insets.bottom + 24} bg="$background" testID="field-worker-visit-form">
        <Button
          chromeless
          self="flex-start"
          height="auto"
          minH={FIELD_TOUCH_TARGET}
          py="$2"
          noTextWrap
          disabled={locked}
          accessibilityRole="button"
          accessibilityLabel={t('visit.back')}
          accessibilityState={{ disabled: locked }}
          onPress={goBack}
          testID="field-worker-visit-back"
        >
          <Text>{t('visit.back')}</Text>
        </Button>
        <H1 accessibilityRole="header">{title}</H1>

        {(mode === 'complete' || mode === 'cancel') && visit !== null ? (
          // WHICH visit — the act is final (cancel) or asks a number about it (done), and the form is opened from a list of several.
          <YStack
            accessible
            accessibilityRole="text"
            accessibilityLabel={[toDisplayDate(visit.plannedOn), t(`visit.kind_${visit.kind}`), t('visits.expected', { count: formatCount(visit.expectedPeople) })].join(', ')}
            testID="field-worker-visit-which"
          >
            <Text fontSize="$6" fontWeight="600">
              {toDisplayDate(visit.plannedOn)}
            </Text>
            <Text>{t(`visit.kind_${visit.kind}`)}</Text>
            <Text color="$colorPress">{t('visits.expected', { count: formatCount(visit.expectedPeople) })}</Text>
          </YStack>
        ) : null}

        {params.offline ? <Paragraph testID="field-worker-visit-needs-network">{t('visits.needs_network')}</Paragraph> : null}

        {mode === 'plan' || mode === 'change' ? (
          <YStack gap="$2">
            <Text>{t('visit.date_label')}</Text>
            <Input
              value={dateText}
              onChangeText={setDateText}
              onBlur={() => setDateTouched(true)}
              keyboardType="numbers-and-punctuation"
              maxLength={10}
              minH={FIELD_TOUCH_TARGET}
              disabled={frozen}
              accessibilityLabel={t('visit.date_label')}
              accessibilityHint={t('visit.date_hint')}
              testID="field-worker-visit-date"
            />
            <Text color="$colorPress">{t('visit.date_hint')}</Text>
            {dateError ? <Paragraph testID="field-worker-visit-date-error">{t('visit.date_invalid')}</Paragraph> : null}

            <Text>{t('visit.kind_label')}</Text>
            <YStack gap="$2" accessibilityRole="radiogroup">
              {VISIT_KINDS.map((k) => (
                <Button
                  key={k}
                  height="auto"
                  minH={FIELD_TOUCH_TARGET}
                  py="$2"
                  noTextWrap
                  theme={kind === k ? 'accent' : undefined}
                  disabled={frozen}
                  accessibilityRole="radio"
                  accessibilityLabel={t(`visit.kind_${k}`)}
                  accessibilityState={{ checked: kind === k, disabled: frozen }}
                  onPress={() => setKind(k)}
                  testID={`field-worker-visit-kind-${k}`}
                >
                  <Text>{t(`visit.kind_${k}`)}</Text>
                </Button>
              ))}
            </YStack>
          </YStack>
        ) : null}

        {mode === 'plan' || mode === 'change' || mode === 'complete' ? (
          <YStack gap="$2">
            <Text>{mode === 'complete' ? t('visit.met_label') : t('visit.expected_label')}</Text>
            <Input
              value={countText}
              onChangeText={setCountText}
              onBlur={() => setCountTouched(true)}
              keyboardType="number-pad"
              maxLength={3}
              minH={FIELD_TOUCH_TARGET}
              disabled={frozen}
              accessibilityLabel={mode === 'complete' ? t('visit.met_label') : t('visit.expected_label')}
              testID="field-worker-visit-count"
            />
            {countError ? <Paragraph testID="field-worker-visit-count-error">{t('visit.count_invalid')}</Paragraph> : null}
          </YStack>
        ) : null}

        {mode === 'cancel' ? <Paragraph testID="field-worker-visit-cancel-confirm">{t('visit.cancel_confirm')}</Paragraph> : null}

        {outcomeLine !== null ? <Paragraph testID="field-worker-visit-outcome">{outcomeLine}</Paragraph> : null}
        {send.isPending ? <Text color="$colorPress" testID="field-worker-visit-saving">{t('visit.saving')}</Text> : null}

        <XStack gap="$2" flexWrap="wrap">
          <Button
            theme="accent"
            height="auto"
            minH={FIELD_TOUCH_TARGET}
            py="$2"
            noTextWrap
            disabled={!canSend}
            accessibilityRole="button"
            accessibilityLabel={sendLabel}
            accessibilityState={{ disabled: !canSend }}
            onPress={() => void submit()}
            testID="field-worker-visit-send"
          >
            <Text>{sendLabel}</Text>
          </Button>
          {mode === 'cancel' && !locked && failure?.keepKey !== true ? (
            <Button
              height="auto"
              minH={FIELD_TOUCH_TARGET}
              py="$2"
              noTextWrap
              accessibilityRole="button"
              accessibilityLabel={t('visit.cancel_no')}
              onPress={goBack}
              testID="field-worker-visit-cancel-no"
            >
              <Text>{t('visit.cancel_no')}</Text>
            </Button>
          ) : null}
          {failure?.line === 'busy' && !locked ? (
            <Button
              chromeless
              height="auto"
              minH={FIELD_TOUCH_TARGET}
              py="$2"
              noTextWrap
              accessibilityRole="button"
              accessibilityLabel={t('visit.discard')}
              onPress={discard}
              testID="field-worker-visit-discard"
            >
              <Text>{t('visit.discard')}</Text>
            </Button>
          ) : null}
        </XStack>
      </YStack>
    </ScrollView>
  )
}
