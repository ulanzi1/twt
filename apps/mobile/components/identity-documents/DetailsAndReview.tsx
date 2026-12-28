// Story 3.16 (DL5 (5), (6), AC 16) — the person's name and date of birth (the typed-in route's own fields and checks — English
// letters, `lib/kyc-manual-name.ts`), then the review: three ticks (⛔ images from the server; the local previews are gone after
// upload), the typed name and date, and Submit, whose busy state is announced. Both scroll (Story 13.9; 3.15a V5).

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ScrollView } from 'react-native'
import { useT } from '@twt/i18n/react'
import { H2, Input, Paragraph, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { ERROR_COLOR } from './colors'
import { manualNameMessageKey } from '../../lib/kyc-manual-name'
import { BigButton } from './BigButton'

export interface DetailsStepProps {
  readonly name: string
  readonly dob: string
  readonly onChange: (next: { name: string; dob: string }) => void
  readonly onContinue: () => void
  /** Story 13.9 — shown under the title (who filled these in). */
  readonly note?: ReactNode
}

export function DetailsStep({ name, dob, onChange, onContinue, note }: DetailsStepProps) {
  const t = useT()
  const [problem, setProblem] = useState<{ key: string; n: number } | null>(null)
  const title = t('kyc.title')
  useEffect(() => {
    announce(title)
    // deps: once on arrival
  }, [])
  const nameNotEnglish = manualNameMessageKey(name) === 'kyc.manual_name_english'
  // Code review R38: the inline "English letters" alert is an `alert` Text — and a role alone is not spoken (R9, the device pass):
  // it is announced ONCE when it appears (the transition), ⛔ on every keystroke while it stays.
  useEffect(() => {
    if (nameNotEnglish) announce(t('kyc.manual_name_english'))
    // deps: only the transition into the state
  }, [nameNotEnglish])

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
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
    <YStack flex={1} justify="center" gap="$4" px="$6" py="$6" bg="$background">
      <H2 accessibilityRole="header">{title}</H2>
      {note ?? null}
      <Input
        value={name}
        onChangeText={(v) => {
          setProblem(null) // an error about the OLD value is not shown beside the new one (code review R10)
          onChange({ name: v, dob })
        }}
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
        onChangeText={(v) => {
          setProblem(null)
          onChange({ name, dob: v })
        }}
        placeholder={t('kyc.manual_dob')}
        height={48}
        // The server refuses more than 40 characters (a 400 the person could not understand) — stopped at the field.
        maxLength={40}
        accessibilityLabel={t('kyc.manual_dob')}
      />
      {problem !== null && !(problem.key === 'kyc.manual_name_english' && nameNotEnglish) ? (
        // The device-verified pattern (AC 16, `f38de52f`): `announce()` in `next()` speaks it, the `alert` role stays, ⛔ a live region.
        <Text key={problem.n} color={ERROR_COLOR} accessibilityRole="alert">
          {t(problem.key)}
        </Text>
      ) : null}
      <BigButton testID="identity-documents-details-continue" label={t('kyc_documents.consent_continue')} onPress={next} accent />
    </YStack>
    </ScrollView>
  )
}

export interface ReviewStepProps {
  /** The typed name and date — shown in signup; a re-send sends none (`showDetails={false}`). */
  readonly name?: string
  readonly dob?: string
  /** Story 3.16a (DL11 (d)) — `false` in a re-send: ⛔ name and date rows (none is sent). Default `true`. */
  readonly showDetails?: boolean
  /** Story 3.16a (DL11 (d), `-547` Q1 A) — the Submit label's key; default the signup's `kyc.manual_submit`. */
  readonly submitLabelKey?: string
  readonly onSubmit: () => Promise<void>
  /** The typed-in route (D4, BigDev: A; code review R52) — offered ONLY while a failure line shows. */
  readonly onUseTypedRoute?: () => void
}

export const REVIEW_ROW_KEYS = [
  'kyc_documents.review_pan_sent',
  'kyc_documents.review_aadhaar_sent',
  'kyc_documents.review_selfie_sent',
] as const

export function ReviewStep({
  name = '',
  dob = '',
  showDetails = true,
  submitLabelKey = 'kyc.manual_submit',
  onSubmit,
  onUseTypedRoute,
}: ReviewStepProps) {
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
    setFailed(null) // the line of the PREVIOUS try is not this one's (code review round 2, C2)
    announce(t('kyc_documents.review_busy'))
    try {
      await onSubmit()
    } catch {
      // ONE fixed approved line (code review R10): the old code used an error's MESSAGE as a catalog key — an unknown key makes `t()`
      // throw. A consent no longer current and a person already past this step are handled by the flow BEFORE this point. ⚠ What is
      // left still reads "check your connection" even when a retry cannot mend it (a 409 `manual_fallback_disabled` /
      // `digilocker_profile_exists`, a 4xx): there are no approved words for those — a generic "could not be saved" line is owed
      // (BigDev's to approve; recorded in the story's review notes).
      const key = 'kyc_documents.upload_failed'
      setFailed((f) => ({ key, n: (f?.n ?? 0) + 1 }))
      announce(t(key)) // the line had the `alert` role and NO announce(); the device pass found a role alone is not spoken (R9)
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
    <YStack flex={1} justify="center" gap="$4" px="$6" py="$6" bg="$background">
      <H2 accessibilityRole="header">{title}</H2>
      {REVIEW_ROW_KEYS.map((k) => (
        <Paragraph key={k}>{t(k)}</Paragraph>
      ))}
      {/* Each row says WHICH field it is (patch review F3) — the approved field names, ⛔ a new word; the visible text stays the value. */}
      {showDetails ? (
        <>
          <Paragraph accessibilityLabel={`${t('kyc.manual_name')}: ${name}`}>{name}</Paragraph>
          <Paragraph accessibilityLabel={`${t('kyc.manual_dob')}: ${dob}`}>{dob}</Paragraph>
        </>
      ) : null}
      {failed !== null ? (
        <Text key={failed.n} color={ERROR_COLOR} accessibilityRole="alert">
          {t(failed.key)}
        </Text>
      ) : null}
      <BigButton
        testID="identity-documents-submit"
        label={busy ? t('kyc_documents.review_busy') : t(submitLabelKey)}
        busy={busy}
        onPress={() => void submit()}
        accent
      />
      {failed !== null && !busy && onUseTypedRoute !== undefined ? (
        // D4 (option A): a Submit the server keeps refusing is not a dead end — the consent screen's approved link, ⛔ a new word,
        // while the failure line shows. ⚠ If the fallback switch is what went off, the typed-in route refuses too.
        <BigButton testID="identity-documents-review-alternative" label={t('kyc_documents.consent_alternative_link')} onPress={onUseTypedRoute} />
      ) : null}
    </YStack>
    </ScrollView>
  )
}
