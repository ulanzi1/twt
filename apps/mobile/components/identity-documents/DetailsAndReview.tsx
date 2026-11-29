// Story 3.16 (DL5 (5), (6), AC 16) — the person's name and date of birth (the typed-in route's own fields and checks — English
// letters, `lib/kyc-manual-name.ts`), then the review: three ticks (⛔ images from the server; the local previews are gone after
// upload), the typed name and date, and Submit, whose busy state is announced.

import { useEffect, useRef, useState } from 'react'
import { useT } from '@twt/i18n/react'
import { H2, Input, Paragraph, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { ERROR_COLOR } from './colors'
import { manualNameMessageKey } from '../../lib/kyc-manual-name'
import { BigButton } from './CaptureStep'

export interface DetailsStepProps {
  readonly name: string
  readonly dob: string
  readonly onChange: (next: { name: string; dob: string }) => void
  readonly onContinue: () => void
}

export function DetailsStep({ name, dob, onChange, onContinue }: DetailsStepProps) {
  const t = useT()
  const [problem, setProblem] = useState<{ key: string; n: number } | null>(null)
  const title = t('kyc.title')
  useEffect(() => {
    announce(title)
    // deps: once on arrival
  }, [])
  const nameNotEnglish = manualNameMessageKey(name) === 'kyc.manual_name_english'

  function next(): void {
    const nameKey = manualNameMessageKey(name)
    if (nameKey !== null) {
      setProblem((p) => ({ key: nameKey, n: (p?.n ?? 0) + 1 }))
      announce(t(nameKey))
      return
    }
    if (!dob.trim()) {
      setProblem((p) => ({ key: 'kyc.manual_dob_required', n: (p?.n ?? 0) + 1 }))
      announce(t('kyc.manual_dob_required'))
      return
    }
    setProblem(null)
    onContinue()
  }

  return (
    <YStack flex={1} justify="center" gap="$4" px="$6" bg="$background">
      <H2 accessibilityRole="header">{title}</H2>
      <Input
        value={name}
        onChangeText={(v) => onChange({ name: v, dob })}
        placeholder={t('kyc.manual_name')}
        height={48}
        maxLength={200}
        accessibilityLabel={t('kyc.manual_name')}
      />
      {nameNotEnglish ? (
        <Text color={ERROR_COLOR} fontSize="$2" accessibilityRole="alert">
          {t('kyc.manual_name_english')}
        </Text>
      ) : null}
      <Input
        value={dob}
        onChangeText={(v) => onChange({ name, dob: v })}
        placeholder={t('kyc.manual_dob')}
        height={48}
        accessibilityLabel={t('kyc.manual_dob')}
      />
      {problem !== null && !(problem.key === 'kyc.manual_name_english' && nameNotEnglish) ? (
        <Text key={problem.n} color={ERROR_COLOR} accessibilityRole="alert">
          {t(problem.key)}
        </Text>
      ) : null}
      <BigButton testID="identity-documents-details-continue" label={t('kyc_documents.consent_continue')} onPress={next} accent />
    </YStack>
  )
}

export interface ReviewStepProps {
  readonly name: string
  readonly dob: string
  readonly onSubmit: () => Promise<void>
}

export const REVIEW_ROW_KEYS = [
  'kyc_documents.review_pan_sent',
  'kyc_documents.review_aadhaar_sent',
  'kyc_documents.review_selfie_sent',
] as const

export function ReviewStep({ name, dob, onSubmit }: ReviewStepProps) {
  const t = useT()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState<{ key: string; n: number } | null>(null)
  const inFlight = useRef(false)
  const title = t('kyc_documents.review_title')
  useEffect(() => {
    announce(title)
    // deps: once on arrival
  }, [])

  async function submit(): Promise<void> {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    announce(t('kyc_documents.review_busy'))
    try {
      await onSubmit()
    } catch (e) {
      const key = e instanceof Error && e.message.startsWith('kyc') ? e.message : 'kyc_documents.upload_failed'
      setFailed((f) => ({ key, n: (f?.n ?? 0) + 1 }))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <YStack flex={1} justify="center" gap="$4" px="$6" bg="$background">
      <H2 accessibilityRole="header">{title}</H2>
      {REVIEW_ROW_KEYS.map((k) => (
        <Paragraph key={k}>{t(k)}</Paragraph>
      ))}
      <Paragraph>{name}</Paragraph>
      <Paragraph>{dob}</Paragraph>
      {failed !== null ? (
        <Text key={failed.n} color={ERROR_COLOR} accessibilityRole="alert">
          {t(failed.key)}
        </Text>
      ) : null}
      <BigButton
        testID="identity-documents-submit"
        label={busy ? t('kyc_documents.review_busy') : t('kyc.manual_submit')}
        busy={busy}
        onPress={() => void submit()}
        accent
      />
    </YStack>
  )
}
