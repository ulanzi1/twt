// The first screen of a registration a field worker started — Story 13.9 (Task 8; AC6, AC7, AC8; Trustee-ratified `-709` Q11 A, Q13 A).
//
// Who started it and when, the name they typed, which parts they filled in and which photos they took (⛔ what those hold: nothing more is sent to the phone before Continue), that
// nothing of it is final, what Continue does — and two choices of EQUAL weight. One the worker stopped has its own words and its own pair. Every choice
// is the server's act and ends the question, so the screen does not come back.
// It never strands anyone: nothing left to decide ⇒ on to the next step at once; the read failed ⇒ "Try again" and "Continue joining".
// ⛔ A wizard step: no "Step N of M" (on purpose), and ⛔ a next-step value.

import { useEffect, useRef, useState } from 'react'
import { ScrollView } from 'react-native'

import { useT } from '@twt/i18n/react'
import { useRouter } from 'expo-router'
import { H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { BigButton } from '../../components/identity-documents/BigButton'
import { ERROR_COLOR } from '../../components/identity-documents/colors'
import { AnnouncedText } from '../../components/peer-request/announce'
import { RefuseRegistration } from '../../components/registration-draft/RefuseRegistration'
import { isToDecide, nextJoiningHref, useDraftActs, useRegistrationDraftQuery, type StoppedDraft, type UndecidedDraft } from '../../components/registration-draft/useRegistrationDraft'
import { filledSectionKeys, takenPhotoKeys } from '../../components/registration-draft/words'
import { announce } from '../../lib/announce'
import { istDay } from '../../lib/worker-registration'

export default function StartedForYouScreen() {
  const t = useT()
  const router = useRouter()
  const query = useRegistrationDraftQuery()
  const acts = useDraftActs()
  const [asking, setAsking] = useState<UndecidedDraft | StoppedDraft | null>(null)
  const [failed, setFailed] = useState(0)
  const [leaving, setLeaving] = useState(false)
  const left = useRef(false)

  // Whether there is NOTHING to decide is judged on an answer asked for by THIS screen, ⛔ the layout's older one.
  const settled = query.isFetchedAfterMount && query.fetchStatus === 'idle'
  const draft = isToDecide(query.data) ? query.data : null
  const nothing = settled && !query.isError && draft === null
  const readFailed = settled && query.isError && draft === null

  async function goOn(): Promise<void> {
    if (left.current) return
    left.current = true
    setLeaving(true)
    router.replace(await nextJoiningHref())
  }
  useEffect(() => {
    // `asking`: a refusal writes "none" while its outcome is on screen — the person moves on with its own button.
    if (nothing && asking === null && !acts.busy) void goOn()
  }, [nothing, asking === null, acts.busy])

  const title = draft === null ? null : t(draft.status === 'stopped' ? 'started_for_you.line_open' : 'started_for_you.title', { name: draft.workerName })
  useEffect(() => {
    if (title !== null) announce(title)
  }, [title !== null, draft?.status])
  useEffect(() => {
    if (readFailed) announce(t('started_for_you.read_failed'))
  }, [readFailed])

  useEffect(() => {
    if (acts.busy) announce(t('started_for_you.working'))
  }, [acts.busy])

  async function onContinue(): Promise<void> {
    const { accepted, failed: lost } = await acts.accept()
    if (!acts.mounted.current) return
    if (accepted) await goOn()
    else if (lost) setFailed((n) => n + 1)
    // Neither: the worker stopped it meanwhile — the read that follows shows that screen.
  }
  async function onJoinMyself(): Promise<void> {
    const outcome = await acts.dismiss()
    if (!acts.mounted.current) return
    if (outcome === 'failed') setFailed((n) => n + 1)
    else if (outcome !== 'changed') await goOn()
  }

  const frame = (children: React.ReactNode) => (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack flex={1} justify="center" gap="$4" px="$6" py="$6" bg="$background" testID="registration-draft-first">
        {children}
      </YStack>
    </ScrollView>
  )

  if (asking !== null) return frame(<RefuseRegistration draft={asking} onNo={() => setAsking(null)} onDone={() => void goOn()} />)
  if (readFailed && !leaving) {
    return frame(
      <>
        <Paragraph testID="registration-draft-read-failed">{t('started_for_you.read_failed')}</Paragraph>
        <BigButton solid label={t('started_for_you.retry')} onPress={() => void query.refetch()} testID="registration-draft-retry" />
        <BigButton solid label={t('started_for_you.skip')} onPress={() => void goOn()} testID="registration-draft-skip" />
      </>,
    )
  }
  if (draft === null || leaving) return frame(<Spinner accessibilityLabel={t('started_for_you.loading')} testID="registration-draft-loading" />)

  const name = draft.workerName
  const failure = failed > 0 && !acts.busy ? <AnnouncedText key={failed} kind="error" color={ERROR_COLOR} text={t('started_for_you.act_failed')} /> : null
  const working = acts.busy ? <Text accessibilityRole="text">{t('started_for_you.working')}</Text> : null

  if (draft.status === 'stopped') {
    return frame(
      <>
        <H2 accessibilityRole="header" lineHeight="$10">{title}</H2>
        <Paragraph testID="registration-draft-stopped">{t('started_for_you.stopped_body', { name, date: istDay(draft.startedAt) })}</Paragraph>
        {failure}
        {working}
        <BigButton solid label={t('started_for_you.join_myself')} disabled={acts.busy} onPress={() => void onJoinMyself()} testID="registration-draft-join-myself" />
        <BigButton solid label={t('started_for_you.not_me')} disabled={acts.busy} onPress={() => setAsking(draft)} testID="registration-draft-not-me-cta" />
      </>,
    )
  }
  const sections = filledSectionKeys(draft).map((k) => t(k))
  const photos = takenPhotoKeys(draft).map((k) => t(k))
  return frame(
    <>
      <H2 accessibilityRole="header" lineHeight="$10">{title}</H2>
      <Paragraph>{t('started_for_you.started_on', { date: istDay(draft.startedAt) })}</Paragraph>
      <Paragraph testID="registration-draft-name">{t('started_for_you.name_filled', { personName: draft.personName })}</Paragraph>
      {sections.length > 0 ? <Paragraph testID="registration-draft-sections">{t('started_for_you.sections_filled', { name, sections: sections.join(', ') })}</Paragraph> : null}
      {photos.length > 0 ? <Paragraph testID="registration-draft-photos">{t('started_for_you.photos_taken', { name, photos: photos.join(', ') })}</Paragraph> : null}
      <Paragraph>{t('started_for_you.not_final', { name })}</Paragraph>
      {/* `-709` Q11 A, word for word; not true when another worker's code is already recorded — then nobody is. */}
      {draft.otherCodeRecorded ? null : <Paragraph testID="registration-draft-effect">{t('started_for_you.continue_effect', { name })}</Paragraph>}
      {failure}
      {working}
      <BigButton solid label={t('started_for_you.continue')} disabled={acts.busy} onPress={() => void onContinue()} testID="registration-draft-continue" />
      <BigButton solid label={t('started_for_you.not_me')} disabled={acts.busy} onPress={() => setAsking(draft)} testID="registration-draft-not-me-cta" />
    </>,
  )
}
