// Story 3.16 (DL5 (1), AC 2, I5) — consent first: what is kept, why, who sees it, for how long (ONLY what is ruled and reachable —
// "while you are a member"), that a full Aadhaar number is never kept, and the alternative (O1: type your details and show an
// original ID to staff — open to EVERYONE, a button on this screen). ONE unticked box; Continue stays disabled until it is ticked
// (`-482` item 2 — the person's own tick). The text is a DRAFT behind Row 61 (a) / (b).

import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet } from 'react-native'
import { useT } from '@twt/i18n/react'
import { H2, Paragraph, Text, XStack, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { ERROR_COLOR } from './colors'
import { BigButton } from './BigButton'

const CONTENT = StyleSheet.create({ c: { flexGrow: 1, justifyContent: 'center' } }).c
const BOX_TICKED = String.fromCharCode(0x2611)
const BOX_EMPTY = String.fromCharCode(0x2610)

export const CONSENT_LINE_KEYS = [
  'kyc_documents.consent_kept',
  'kyc_documents.consent_why',
  'kyc_documents.consent_who',
  'kyc_documents.consent_how_long',
  'kyc_documents.consent_aadhaar',
  'kyc_documents.consent_alternative',
] as const

/**
 * Story 13.9a (AC5) — before the photos a FIELD WORKER took: the same lines without "Only the District Admin … and the Pariwar Admin see them", which would be
 * untrue there. Its own consent version (`IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER`); both lists are pinned to theirs.
 */
export const CONSENT_LINE_KEYS_FIELD_WORKER = [
  'kyc_documents.consent_kept',
  'kyc_documents.consent_why',
  'kyc_documents.consent_how_long',
  'kyc_documents.consent_aadhaar',
  'kyc_documents.consent_alternative',
] as const

export interface ConsentStepProps {
  /** Record the tick (`POST …/documents/consent`). */
  readonly onConsent: () => Promise<void>
  /**
   * The alternative — the typed-in step, open to everyone. Story 3.16a (DL11 (a), (c)): OPTIONAL — a joined member re-sending
   * photos cannot type their details instead, so without it the alternative line and its button are not shown.
   */
  readonly onUseTypedRoute?: () => void
  /** Story 13.9a — the consent before a field worker's photos. */
  readonly forFieldWorkerPhotos?: boolean
}

export function ConsentStep({ onConsent, onUseTypedRoute, forFieldWorkerPhotos = false }: ConsentStepProps) {
  const t = useT()
  const [ticked, setTicked] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(0)
  const inFlight = useRef(false)
  const title = t('kyc_documents.consent_title')
  // Story 3.16a (DL11 (a)) — "you can type your details instead" is false for a joined member re-sending photos: without the
  // typed-in route the line is not shown (nor its button below).
  const shown = (k: (typeof CONSENT_LINE_KEYS)[number]): boolean => onUseTypedRoute !== undefined || k !== 'kyc_documents.consent_alternative'

  useEffect(() => {
    announce(title)
    // deps: once on arrival
  }, [])

  async function onContinue(): Promise<void> {
    if (!ticked || inFlight.current) return
    inFlight.current = true
    setBusy(true)
    try {
      await onConsent()
    } catch {
      setFailed((n) => n + 1)
      announce(t('kyc_documents.upload_failed'))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={CONTENT}>
      <YStack gap="$3" px="$6" py="$6">
        <H2 accessibilityRole="header" fontSize="$7">
          {title}
        </H2>
        {(forFieldWorkerPhotos ? CONSENT_LINE_KEYS_FIELD_WORKER : CONSENT_LINE_KEYS).map((k) => (shown(k) ? <Paragraph key={k}>{t(k)}</Paragraph> : null))}
        <Pressable
          testID="identity-documents-consent-tick"
          accessibilityRole="checkbox"
          accessibilityState={{ checked: ticked }}
          accessibilityLabel={t('kyc_documents.consent_tick')}
          onPress={() => setTicked((v) => !v)}
          style={{ minHeight: 56, justifyContent: 'center' }}
        >
          <XStack gap="$3" items="center">
            <Text fontSize="$6" accessibilityElementsHidden importantForAccessibility="no">
              {ticked ? BOX_TICKED : BOX_EMPTY}
            </Text>
            <Text flex={1}>{t('kyc_documents.consent_tick')}</Text>
          </XStack>
        </Pressable>
        {failed > 0 ? (
          // The device-verified pattern (AC 16, `f38de52f`): `announce()` speaks it, the `alert` role stays, and there is ⛔ an
          // `accessibilityLiveRegion` — the live region was what made TalkBack read the refusal twice, ⛔ the role.
          <Text key={failed} color={ERROR_COLOR} accessibilityRole="alert">
            {t('kyc_documents.upload_failed')}
          </Text>
        ) : null}
        <BigButton
          testID="identity-documents-consent-continue"
          label={t('kyc_documents.consent_continue')}
          onPress={() => void onContinue()}
          busy={busy}
          disabled={!ticked}
          accent
        />
        {onUseTypedRoute !== undefined ? (
          <BigButton
            testID="identity-documents-consent-alternative"
            label={t('kyc_documents.consent_alternative_link')}
            onPress={onUseTypedRoute}
          />
        ) : null}
      </YStack>
    </ScrollView>
  )
}
