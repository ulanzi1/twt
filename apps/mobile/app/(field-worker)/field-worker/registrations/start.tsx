// Start a registration for someone — Story 13.9 (Task 7; AC1, AC2; QE6).
//
// Two steps in one screen: the number and the name (the SAME name rule the person's identity step uses — a name it would refuse must not get this
// far, TR18); then the number shown back, large, before anything is saved or sent. "Yes, start" is one press, one Idempotency-Key.
// A number that cannot be used gets ONE line whatever the reason (I13) — ⛔ a hint. ⛔ Anything typed here is kept on the phone.

import { useEffect, useRef, useState } from 'react'

import { isEnglishScriptName } from '@twt/contracts'
import { useRouter } from 'expo-router'
import { Input, Paragraph, Text, YStack } from 'tamagui'

import { FieldButton, RegistrationFrame } from '../../../../components/field-worker/RegistrationFrame'
import { useRegistrationWrite } from '../../../../components/field-worker/useWorkerRegistrations'
import { announce } from '../../../../lib/announce'
import { fieldWorkerApi } from '../../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../../lib/field-worker-i18n'
import { normalizeMobileOnPhone } from '../../../../lib/phone-normalize'
import { FIELD_TOUCH_TARGET } from '../../../../lib/touch-targets'
import { mobileForReading, registrationFailure } from '../../../../lib/worker-registration'

export default function StartRegistrationScreen() {
  const t = useFieldWorkerT()
  const router = useRouter()
  const { write, busy } = useRegistrationWrite()
  const [mobileText, setMobileText] = useState('')
  const [name, setName] = useState('')
  const [confirming, setConfirming] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState(0)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  function fail(key: string | null): void {
    setError(key)
    setErrors((n) => n + 1)
  }
  // Keyed on the attempts — ⛔ `t`: the same refusal twice is said twice.
  useEffect(() => {
    if (errors > 0 && error !== null) announce(t(error))
  }, [errors])
  useEffect(() => {
    if (confirming !== null) announce(`${t('registration.confirm_title')} ${mobileForReading(confirming).spoken}`)
  }, [confirming])
  useEffect(() => {
    if (busy) announce(t('registration.starting'))
  }, [busy])

  function next(): void {
    const mobile = normalizeMobileOnPhone(mobileText)
    if (mobile === null) return fail('registration.mobile_invalid')
    if (name.trim() === '') return fail('registration.name_required')
    if (!isEnglishScriptName(name)) return fail('registration.name_english')
    setError(null)
    setConfirming(mobile)
  }

  async function start(mobile: string): Promise<void> {
    setError(null)
    const body = { mobile, personName: name.trim() }
    try {
      const draft = await write('start', body, (key) => fieldWorkerApi.startRegistration(body, key))
      if (draft === undefined || !mounted.current) return
      announce(t(draft.existing ? 'registration.existing' : 'registration.started'))
      // REPLACES this screen: Back from the registration goes to the list, ⛔ to a form that would start it again.
      router.replace({ pathname: '/(field-worker)/field-worker/registrations/draft', params: { draftId: draft.draftId, ...(draft.existing ? { existing: '1' } : {}) } })
    } catch (err) {
      if (mounted.current) fail(registrationFailure(err).key)
    }
  }

  const errorLine = error !== null ? <Paragraph testID="field-worker-registration-error">{t(error)}</Paragraph> : null

  if (confirming !== null) {
    const number = mobileForReading(confirming)
    return (
      <RegistrationFrame title={t('registration.confirm_title')} backTo="/(field-worker)/field-worker/registrations" testID="field-worker-registration-confirm">
        <Text accessible accessibilityLabel={number.spoken} fontFamily="$body" fontSize={36} lineHeight={48} letterSpacing={2} testID="field-worker-registration-number">
          {number.shown}
        </Text>
        <Paragraph>{t('registration.confirm_body', { name: name.trim() })}</Paragraph>
        {errorLine}
        {busy ? <Text color="$colorPress">{t('registration.starting')}</Text> : null}
        <FieldButton accent label={t('registration.confirm_yes')} disabled={busy} onPress={() => void start(confirming)} testID="field-worker-registration-confirm-yes" />
        <FieldButton
          label={t('registration.confirm_no')}
          disabled={busy}
          onPress={() => {
            setError(null)
            setConfirming(null)
          }}
          testID="field-worker-registration-confirm-no"
        />
      </RegistrationFrame>
    )
  }

  return (
    <RegistrationFrame title={t('registration.start_title')} backTo="/(field-worker)/field-worker/registrations" testID="field-worker-registration-start">
      <Paragraph>{t('registration.start_intro')}</Paragraph>
      <YStack gap="$2">
        <Text>{t('registration.mobile_label')}</Text>
        <Input
          value={mobileText}
          onChangeText={(v) => {
            setError(null)
            setMobileText(v)
          }}
          keyboardType="phone-pad"
          maxLength={20}
          minH={FIELD_TOUCH_TARGET}
          accessibilityLabel={t('registration.mobile_label')}
          accessibilityHint={t('registration.mobile_hint')}
          testID="field-worker-registration-mobile"
        />
        <Text color="$colorPress">{t('registration.mobile_hint')}</Text>
      </YStack>
      <YStack gap="$2">
        <Text>{t('registration.name_label')}</Text>
        <Input
          value={name}
          onChangeText={(v) => {
            setError(null)
            setName(v)
          }}
          autoCorrect={false}
          autoCapitalize="words"
          maxLength={200}
          minH={FIELD_TOUCH_TARGET}
          accessibilityLabel={t('registration.name_label')}
          testID="field-worker-registration-name"
        />
      </YStack>
      {errorLine}
      <FieldButton accent label={t('registration.next')} onPress={next} testID="field-worker-registration-next" />
    </RegistrationFrame>
  )
}
