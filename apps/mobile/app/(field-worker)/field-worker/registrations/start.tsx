// Start a registration for someone — Story 13.9 (Task 7; AC1, AC2) and Story 13.9a (AC15; `2026-12-30-732` QD9).
//
// One form: the mobile number TWICE and the name (the SAME name rule the person's identity step uses — a name it would refuse must not get this far, TR18).
// The first number box shows dots, never the digits, so that the second is typed from the person and not copied from the screen. Two boxes that do not hold the
// same number are BOTH emptied and nothing is sent (P10). ⛔ An "Is this number right?" screen: this replaces it.
// One press, one Idempotency-Key. After a start that failed or was not answered the boxes keep what was typed, so the same press repeats under the same key.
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
import { FIELD_TOUCH_TARGET } from '../../../../lib/touch-targets'
import { numberTypedTwice, registrationFailure } from '../../../../lib/worker-registration'

export default function StartRegistrationScreen() {
  const t = useFieldWorkerT()
  const router = useRouter()
  const { write, busy } = useRegistrationWrite()
  const [hidden, setHidden] = useState('')
  const [shown, setShown] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState(0)
  const firstBox = useRef<{ focus: () => void } | null>(null)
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
    if (busy) announce(t('registration.starting'))
  }, [busy])

  async function start(): Promise<void> {
    // The name first: a mistake in it must never empty the numbers.
    if (name.trim() === '') return fail('registration.name_required')
    if (!isEnglishScriptName(name)) return fail('registration.name_english')
    const typed = numberTypedTwice(hidden, shown)
    if ('error' in typed) {
      setHidden('')
      setShown('')
      firstBox.current?.focus()
      return fail(typed.error)
    }
    setError(null)
    const body = { mobile: typed.mobile, personName: name.trim() }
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

  // About the numbers: ABOVE the boxes. They are empty again and the first has the focus, so the keyboard is open and covers the lower half of the screen.
  const aboutNumbers = error === 'registration.mobile_mismatch' || error === 'registration.mobile_invalid'
  const errorLine = error !== null ? <Paragraph testID="field-worker-registration-error">{t(error)}</Paragraph> : null

  return (
    <RegistrationFrame title={t('registration.start_title')} backTo="/(field-worker)/field-worker/registrations" testID="field-worker-registration-start">
      <Paragraph>{t('registration.start_intro')}</Paragraph>
      {aboutNumbers ? errorLine : null}
      <YStack gap="$2">
        <Text>{t('registration.mobile_label')}</Text>
        <Input
          ref={firstBox as never}
          value={hidden}
          onChangeText={(v) => {
            setError(null)
            setHidden(v)
          }}
          secureTextEntry
          // ⚠ ⛔ `phone-pad`: Android hides the digits of a NUMBER password, not of a phone one.
          keyboardType="number-pad"
          // Or a password manager offers to save someone else's number.
          autoComplete="off"
          importantForAutofill="no"
          maxLength={20}
          minH={FIELD_TOUCH_TARGET}
          disabled={busy}
          accessibilityLabel={t('registration.mobile_label')}
          accessibilityHint={t('registration.mobile_hint')}
          testID="field-worker-registration-mobile"
        />
        <Text color="$colorPress">{t('registration.mobile_hint')}</Text>
      </YStack>
      <YStack gap="$2">
        <Text>{t('registration.mobile_confirm_label')}</Text>
        <Input
          value={shown}
          onChangeText={(v) => {
            setError(null)
            setShown(v)
          }}
          keyboardType="phone-pad"
          autoComplete="off"
          importantForAutofill="no"
          maxLength={20}
          minH={FIELD_TOUCH_TARGET}
          disabled={busy}
          accessibilityLabel={t('registration.mobile_confirm_label')}
          testID="field-worker-registration-mobile-confirm"
        />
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
          disabled={busy}
          accessibilityLabel={t('registration.name_label')}
          testID="field-worker-registration-name"
        />
      </YStack>
      {aboutNumbers ? null : errorLine}
      {busy ? <Text color="$colorPress">{t('registration.starting')}</Text> : null}
      <FieldButton accent label={t('registrations.start')} disabled={busy} onPress={() => void start()} testID="field-worker-registration-start-cta" />
    </RegistrationFrame>
  )
}
