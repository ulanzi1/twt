// One registration a worker started — Story 13.9 (Task 7; AC1, AC3, AC4; QE5, QE6).
//
// The four parts, each filled in or still needed, in any order; a part opens on its own screen. Under them, while photos can be added, the three optional ones
// (Story 13.9a): added or not added, ⛔ "needed", ⛔ the photo itself. And Stop, which asks once. Once the person has
// pressed Continue, nothing here can be opened or stopped: it says so. ⛔ What a part holds, ever (I5).

import { useCallback, useEffect, useRef, useState } from 'react'

import { useT } from '@twt/i18n/react'
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { FieldButton, RegistrationFrame } from '../../../../components/field-worker/RegistrationFrame'
import { useRegistrationWrite, useWorkerRegistration } from '../../../../components/field-worker/useWorkerRegistrations'
import { announce } from '../../../../lib/announce'
import { fieldWorkerApi } from '../../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../../lib/field-worker-i18n'
import { istDay, parseDraftParams, parsePhotoEnd, photoEndKey, photoLine, REGISTRATION_PHOTOS, REGISTRATION_SECTIONS, registrationFailure, textLineKey } from '../../../../lib/worker-registration'

const LIST = '/(field-worker)/field-worker/registrations'

export default function RegistrationScreen() {
  const t = useFieldWorkerT()
  const tCommon = useT()
  const router = useRouter()
  const raw = useLocalSearchParams()
  const params = parseDraftParams(raw)
  // The camera screen closed by itself: why, said here (Story 13.9a, AC4).
  const ended = parsePhotoEnd(raw)
  const { line, gone, failed, reading, readFailed, retry, photosOpen } = useWorkerRegistration(params?.draftId ?? null)
  const { write, busy } = useRegistrationWrite()
  const [stopping, setStopping] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState(0)
  const left = useRef(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  useEffect(() => {
    if (errors > 0 && error !== null) announce(t(error))
  }, [errors])
  useEffect(() => {
    if (stopping) announce(t('registration.stop_confirm'))
  }, [stopping])
  const loading = line === null && !gone && !failed
  // Spoken only while this screen is in front (a part opened over it says its own), and ⛔ again when Stop's answer has just said the same words.
  const accepted = line?.state === 'accepted'
  const saidByStop = error === 'registration.error_accepted' || ended === 'registration_draft.already_accepted'
  useFocusEffect(
    useCallback(() => {
      if (accepted && !saidByStop) announce(t('registration.error_accepted'))
      // deps: the two facts — ⛔ `t`
    }, [accepted, saidByStop]),
  )
  useEffect(() => {
    if (ended !== null) announce(t(photoEndKey(ended)))
    // deps: once per reason — ⛔ `t`
  }, [ended])
  useEffect(() => {
    if (loading) announce(tCommon('loading'))
    else if (failed) announce(t('error_generic'))
    else if (gone && !left.current && ended !== 'registration_draft.not_found') announce(t('registration.error_gone'))
  }, [loading, failed, gone])

  async function stop(draftId: string): Promise<void> {
    setError(null)
    try {
      if ((await write('stop', { draftId }, (key) => fieldWorkerApi.stopRegistration(draftId, key))) === undefined) return
      left.current = true
      announce(t('registration.stopped_done'))
      // The worker pressed Back meanwhile: they have left, ⛔ take them one screen further.
      if (!mounted.current) return
      if (router.canGoBack()) router.back()
      else router.replace(LIST)
    } catch (err) {
      const f = registrationFailure(err)
      setError(f.key)
      setErrors((n) => n + 1)
      if (f.over) setStopping(false)
    }
  }

  const name = line?.personName ?? null
  const textKey = line !== null ? textLineKey(line) : null
  const open = line !== null && line.state === 'undecided'
  // Shown until the list, read again, says it itself or says otherwise.
  const endedLine =
    ended === null || (ended === 'registration_draft.already_accepted' && accepted) || (ended === 'registration_draft.not_found' && gone) || ((ended === 'registration_draft.photos_closed' || ended === 'registration_draft.not_available') && photosOpen && !reading && !readFailed)
      ? null
      : t(photoEndKey(ended))

  return (
    <RegistrationFrame title={name ?? t('registrations.title')} backTo={LIST} testID="field-worker-registration">
      {loading ? <Spinner accessibilityLabel={tCommon('loading')} testID="field-worker-registration-loading" /> : null}
      {failed ? (
        <YStack gap="$3">
          <Paragraph testID="field-worker-registration-failed">{t('error_generic')}</Paragraph>
          <FieldButton label={t('retry')} onPress={retry} testID="field-worker-registration-retry" />
        </YStack>
      ) : null}
      {gone ? <Paragraph testID="field-worker-registration-gone">{t('registration.error_gone')}</Paragraph> : null}

      {line !== null ? (
        <Text color="$colorPress">
          {line.state === 'stopped' ? t('registrations.stopped_kept', { date: istDay(line.expiresAt) }) : t('registrations.deleted_on', { date: istDay(line.expiresAt) })}
        </Text>
      ) : null}
      {line !== null && line.state === 'accepted' ? <Paragraph testID="field-worker-registration-accepted">{t('registration.error_accepted')}</Paragraph> : null}
      {endedLine !== null ? <Paragraph testID="field-worker-registration-photo-ended">{endedLine}</Paragraph> : null}
      {textKey !== null ? <Paragraph testID="field-worker-registration-text">{t(textKey)}</Paragraph> : null}

      {open ? (
        <>
          {params?.existing ? <Paragraph testID="field-worker-registration-existing">{t('registration.existing')}</Paragraph> : null}
          <Paragraph>{t('registration.unsaved_note')}</Paragraph>
          <Paragraph>{t('registration.own_answers')}</Paragraph>
          <YStack gap="$3">
            {REGISTRATION_SECTIONS.map((s) => (
              <FieldButton
                key={s}
                accent={!line.sections[s]}
                label={t(line.sections[s] ? 'registration.filled' : 'registration.missing', { section: t(`registration.${s}`) })}
                disabled={busy}
                onPress={() => router.push({ pathname: '/(field-worker)/field-worker/registrations/section', params: { draftId: line.draftId, section: s } })}
                testID={`field-worker-registration-open-${s}`}
              />
            ))}
          </YStack>
          {photosOpen ? (
            <YStack gap="$3" testID="field-worker-registration-photos">
              <H2 accessibilityRole="header" fontSize="$6" lineHeight="$8">
                {t('registration_photo.heading')}
              </H2>
              <Paragraph>{t('registration_photo.note')}</Paragraph>
              {REGISTRATION_PHOTOS.map((k) => (
                <FieldButton
                  key={k}
                  label={photoLine(t, line, k)}
                  disabled={busy}
                  onPress={() => {
                    // The last reason the camera closed is over with: ⛔ shown again on the way back, and the same one next time is SAID again.
                    router.setParams({ ended: undefined })
                    router.push({ pathname: '/(field-worker)/field-worker/registrations/photo', params: { draftId: line.draftId, kind: k } })
                  }}
                  testID={`field-worker-registration-open-${k}`}
                />
              ))}
            </YStack>
          ) : null}
        </>
      ) : null}
      {error !== null ? <Paragraph testID="field-worker-registration-error">{t(error)}</Paragraph> : null}
      {open && !stopping ? <FieldButton chromeless label={t('registration.stop')} onPress={() => setStopping(true)} testID="field-worker-registration-stop" /> : null}
      {open && stopping ? (
        <YStack gap="$3">
          <Paragraph testID="field-worker-registration-stop-confirm">{t('registration.stop_confirm')}</Paragraph>
          <FieldButton label={t('registration.stop_yes')} disabled={busy} onPress={() => void stop(line.draftId)} testID="field-worker-registration-stop-yes" />
          <FieldButton
            label={t('registration.stop_no')}
            disabled={busy}
            onPress={() => {
              setError(null)
              setStopping(false)
            }}
            testID="field-worker-registration-stop-no"
          />
        </YStack>
      ) : null}
    </RegistrationFrame>
  )
}
