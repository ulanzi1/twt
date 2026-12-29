// One part of a registration a worker fills in for someone — Story 13.9 (Task 7; AC3, AC4).
//
// The three shared forms (`WorkplacePicker`, `DesignationForm`, `NomineeForm`) with the WORKER's session behind them — ⛔ forks — and a small form
// for the name and the date of birth. A part saved before opens EMPTY and says so: a worker's session never gets the contents back (QE3 A); saving
// replaces the whole part. ⛔ Anything typed is kept on the phone. ⛔ A nominee's "is also a member" mark: that needs the person's own session.

import { useEffect, useMemo, useRef, useState } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { isEnglishScriptName, type PostingUpdateRequest, type RegistrationDraftLine } from '@twt/contracts'
import type { RegistrationSectionBodies } from '@twt/api-client'
import { useT } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Input, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { DesignationForm } from '../../../../components/designation/DesignationForm'
import { BackButton, FieldButton, RegistrationFrame } from '../../../../components/field-worker/RegistrationFrame'
import { useRegistrationWrite, useWorkerRegistration } from '../../../../components/field-worker/useWorkerRegistrations'
import { NomineeForm } from '../../../../components/life-events/NomineeForm'
import { WorkplacePicker, type WorkplacePort } from '../../../../components/workplace/WorkplacePicker'
import { announce } from '../../../../lib/announce'
import { useDesignationT } from '../../../../lib/designation-i18n'
import { fieldWorkerApi } from '../../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../../lib/field-worker-i18n'
import { parseDisplayDate, todayInIst } from '../../../../lib/peer-request'
import { REGISTRATION_DRAFT_QUERY_OPTIONS } from '../../../../lib/registration-draft-cache'
import { FIELD_TOUCH_TARGET } from '../../../../lib/touch-targets'
import {
  DATE_OF_BIRTH_FLOOR,
  designationFailureWords,
  parseSectionParams,
  registrationFailure,
  workerNomineeWords,
  workerWorkplaceWords,
  workplaceFailureWords,
} from '../../../../lib/worker-registration'
import { useWorkerSession } from '../../../../lib/worker-session-context'
import { useWorkplaceT } from '../../../../lib/workplace-i18n'

const LIST = '/(field-worker)/field-worker/registrations'

export default function RegistrationSectionScreen() {
  const t = useFieldWorkerT()
  const tCommon = useT()
  const params = parseSectionParams(useLocalSearchParams())
  const { line, gone, reading, readFailed, retry } = useWorkerRegistration(params?.draftId ?? null)
  // The form is mounted ONCE, on the first answer that is NOT being asked for again (a part just saved, a name just corrected: the older answer
  // would put the old name back on the next save), and stays: the list is re-read after every write, and a worker half-way through a form must
  // not lose it because the person pressed Continue meanwhile — the save says so instead.
  const first = useRef<RegistrationDraftLine | null>(null)
  if (first.current === null && line !== null && !reading && !readFailed) first.current = line
  const draft = first.current
  const failed = draft === null && readFailed
  const loading = draft === null && !gone && !failed && params !== null
  const state = draft?.state ?? null
  useEffect(() => {
    if (loading) announce(tCommon('loading'))
    else if (failed) announce(t('error_generic'))
    else if (gone && draft === null) announce(t('registration.error_gone'))
    else if (state === 'stopped') announce(t('registration.error_gone'))
    else if (state === 'accepted') announce(t('registration.error_accepted'))
  }, [loading, failed, gone, state])

  if (params === null || draft === null || draft.state !== 'undecided') {
    return (
      <RegistrationFrame title={params === null ? t('registration.start_title') : t(`registration.${params.section}`)} backTo={LIST} testID="field-worker-registration-section">
        {loading ? <Spinner accessibilityLabel={tCommon('loading')} /> : null}
        {failed ? (
          <YStack gap="$3">
            <Paragraph testID="field-worker-registration-failed">{t('error_generic')}</Paragraph>
            <FieldButton label={t('retry')} onPress={retry} testID="field-worker-registration-retry" />
          </YStack>
        ) : null}
        {params === null || (gone && draft === null) || draft?.state === 'stopped' ? <Paragraph testID="field-worker-registration-gone">{t('registration.error_gone')}</Paragraph> : null}
        {draft?.state === 'accepted' ? <Paragraph testID="field-worker-registration-accepted">{t('registration.error_accepted')}</Paragraph> : null}
      </RegistrationFrame>
    )
  }
  return <Section draft={draft} section={params.section} />
}

function Section({ draft, section }: { readonly draft: RegistrationDraftLine; readonly section: keyof RegistrationSectionBodies }) {
  const t = useFieldWorkerT()
  const workplaceT = useWorkplaceT()
  const designationT = useDesignationT()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const { workerSession } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  const { write, busy } = useRegistrationWrite()

  /** The forms' own `Idempotency-Key` is not used: the write keeps ONE key per payload itself (`useRegistrationWrite`). */
  async function save<S extends keyof RegistrationSectionBodies>(s: S, body: RegistrationSectionBodies[S]): Promise<void> {
    const answer = await write(s, body, (key) => fieldWorkerApi.saveRegistrationSection(draft.draftId, s, body, key))
    // `undefined`: a second press while the first is out. It has saved NOTHING, so it never answers: the first press's own answer says what happened.
    if (answer === undefined) await new Promise<never>(() => undefined)
  }
  // Every part says it is saving, not only the one with its own line.
  useEffect(() => {
    if (busy) announce(t('registration.saving'))
  }, [busy])
  function saved(): void {
    announce(t('registration.saved'))
    if (router.canGoBack()) router.back()
    else router.replace({ pathname: '/(field-worker)/field-worker/registrations/draft', params: { draftId: draft.draftId } })
  }

  const reads = useMemo<WorkplacePort['reads']>(
    () => ({
      enabled: fieldWorkerId !== null,
      options: REGISTRATION_DRAFT_QUERY_OPTIONS,
      // The district and the kind stay at indexes 4 and 5 (`WorkplaceReads`); the `'field-worker'` prefix is what a sign-out clears.
      districtsKey: ['field-worker', fieldWorkerId, 'registration-places', 'districts'],
      searchKey: (district, kind, q) => ['field-worker', fieldWorkerId, 'registration-places', 'search', district, kind, q],
      districts: () => fieldWorkerApi.registrationDistricts(),
      search: (p, opts) => fieldWorkerApi.registrationWorkplaces(p, opts),
    }),
    [fieldWorkerId],
  )

  const already = draft.sections[section]
  const note = already ? (
    <Paragraph testID="field-worker-registration-replace-note">{t(section === 'details' ? 'registration.replace_note_details' : 'registration.replace_note')}</Paragraph>
  ) : null

  if (section === 'details') return <DetailsForm name={draft.personName ?? ''} note={note} busy={busy} save={(body) => save('details', body)} onSaved={saved} />

  // The shared forms draw their own heading and scrolling; the worker group has no header, so the way back and the safe area are added around them.
  const back = (
    <YStack px="$5" pt={insets.top + 24} bg="$background">
      <BackButton backTo={LIST} disabled={busy} />
    </YStack>
  )
  if (section === 'workplace') {
    return (
      <YStack flex={1} bg="$background" pb={insets.bottom} testID="field-worker-registration-section-workplace">
        {back}
        <YStack flex={1}>
          <WorkplacePicker
            submitLabel={t('registration.save')}
            onSaved={saved}
            note={note}
            port={{
              reads,
              words: workerWorkplaceWords(t, workplaceT),
              save: (body: PostingUpdateRequest) => save('workplace', body),
              failure: (err) => workplaceFailureWords(err, t, workplaceT),
            }}
          />
        </YStack>
      </YStack>
    )
  }
  if (section === 'designation') {
    return (
      <YStack flex={1} bg="$background" pb={insets.bottom} testID="field-worker-registration-section-designation">
        {back}
        <YStack flex={1}>
          <DesignationForm
            submitLabel={t('registration.save')}
            onSaved={saved}
            status={note}
            port={{ save: (designation) => save('designation', { designation }), failure: (err) => designationFailureWords(err, t, designationT) }}
          />
        </YStack>
      </YStack>
    )
  }
  return <Nominees back={back} note={note} busy={busy} bottom={insets.bottom} save={(body) => save('nominees', body)} onSaved={saved} />
}

/** A save's error line; each set is a new attempt, so the same refusal twice is said twice. */
function useSaveError(): { readonly error: string | null; readonly clear: () => void; readonly run: (act: () => Promise<void>, onSaved: () => void) => Promise<void>; readonly say: (key: string) => void } {
  const t = useFieldWorkerT()
  const [state, setState] = useState<{ key: string | null; n: number }>({ key: null, n: 0 })
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const say = (key: string | null): void => setState((s) => ({ key, n: s.n + 1 }))
  return {
    error: state.key === null ? null : t(state.key),
    clear: () => setState((s) => (s.key === null ? s : { key: null, n: s.n })),
    say,
    run: async (act, onSaved) => {
      setState((s) => ({ key: null, n: s.n }))
      try {
        await act()
        if (mounted.current) onSaved()
      } catch (err) {
        if (mounted.current) say(registrationFailure(err).key)
      }
    },
  }
}

function DetailsForm({
  name: savedName,
  note,
  busy,
  save,
  onSaved,
}: {
  readonly name: string
  readonly note: React.ReactNode
  readonly busy: boolean
  readonly save: (body: RegistrationSectionBodies['details']) => Promise<void>
  readonly onSaved: () => void
}) {
  const t = useFieldWorkerT()
  const [name, setName] = useState(savedName)
  const [dateText, setDateText] = useState('')
  const { error, clear, run, say } = useSaveError()
  const [asked, setAsked] = useState(0)
  useEffect(() => {
    if (error !== null) announce(error)
    // Keyed on the presses and on the line appearing — ⛔ `t`.
  }, [asked, error !== null])

  function submit(): void {
    setAsked((n) => n + 1)
    if (name.trim() === '') return say('registration.name_required')
    if (!isEnglishScriptName(name)) return say('registration.name_english')
    const dateOfBirth = parseDisplayDate(dateText, todayInIst(new Date()))
    if (dateOfBirth === null || dateOfBirth < DATE_OF_BIRTH_FLOOR) return say('registration.dob_invalid')
    void run(() => save({ personName: name.trim(), dateOfBirth }), onSaved)
  }

  return (
    <RegistrationFrame title={t('registration.details')} backTo={LIST} testID="field-worker-registration-section-details">
      {note}
      <YStack gap="$2">
        <Text>{t('registration.name_label')}</Text>
        <Input
          value={name}
          onChangeText={(v) => {
            clear()
            setName(v)
          }}
          autoCorrect={false}
          autoCapitalize="words"
          maxLength={200}
          minH={FIELD_TOUCH_TARGET}
          disabled={busy}
          accessibilityLabel={t('registration.name_label')}
          testID="field-worker-registration-name"
        />
      </YStack>
      <YStack gap="$2">
        <Text>{t('registration.dob_label')}</Text>
        <Input
          value={dateText}
          onChangeText={(v) => {
            clear()
            setDateText(v)
          }}
          keyboardType="numbers-and-punctuation"
          maxLength={10}
          minH={FIELD_TOUCH_TARGET}
          disabled={busy}
          accessibilityLabel={t('registration.dob_label')}
          testID="field-worker-registration-dob"
        />
      </YStack>
      {error !== null ? <Paragraph testID="field-worker-registration-error">{error}</Paragraph> : null}
      {busy ? <Text color="$colorPress">{t('registration.saving')}</Text> : null}
      <FieldButton accent label={t('registration.save')} disabled={busy} onPress={submit} testID="field-worker-registration-save" />
    </RegistrationFrame>
  )
}

function Nominees({
  back,
  note,
  busy,
  bottom,
  save,
  onSaved,
}: {
  readonly back: React.ReactNode
  readonly note: React.ReactNode
  readonly busy: boolean
  readonly bottom: number
  readonly save: (body: RegistrationSectionBodies['nominees']) => Promise<void>
  readonly onSaved: () => void
}) {
  const t = useFieldWorkerT()
  const { error, clear, run } = useSaveError()
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <YStack flex={1} bg="$background" pb={bottom + 24} testID="field-worker-registration-section-nominees">
        {back}
        <NomineeForm
          title={t('registration_nominees.title')}
          intro={t('registration_nominees.intro')}
          submitLabel={t('registration.save')}
          words={workerNomineeWords(t)}
          spokenErrors
          note={note}
          busy={busy}
          error={error}
          onEdit={clear}
          // `memberLink` is ⛔ sent: without `link` the form never carries one.
          onSubmit={(nominees) => void run(() => save({ nominees: nominees.map(({ name, relationship, mobile, address }) => ({ name, relationship, mobile, ...(address ? { address } : {}) })) }), onSaved)}
        />
      </YStack>
    </ScrollView>
  )
}
