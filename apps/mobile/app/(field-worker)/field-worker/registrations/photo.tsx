// A field worker photographs one of the person's documents, or their face — Story 13.9a (Task 7; AC1, AC4, AC12, AC13; P1, P7).
//
// The capture step a person uses for themselves, with the words of someone photographing ANOTHER person's card, the BACK camera for all three, and two minutes
// for the upload. In-app camera only; the Aadhaar passes the on-device check first, and only the blanked image is sent. The worker never sees a photo again.
// ⭐ Everything that can stop it is known BEFORE the camera opens: a settled answer of the list, the registration still undecided, photos open, and for the
// Aadhaar a phone that can check it. ⛔ `RegistrationFrame` around the camera: it scrolls, and a camera with `flex: 1` in a scroll view has no height.
// After EVERY upload that ends, however it ends, the list is read again: `CaptureStep` makes the upload itself, so nothing else would.

import { useEffect, useRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useQueryClient } from '@tanstack/react-query'
import type { IdentityDocumentKind, RegistrationDraftLine } from '@twt/contracts'
import { useT } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Paragraph, Spinner, YStack } from 'tamagui'

import { BackButton, FieldButton, RegistrationFrame } from '../../../../components/field-worker/RegistrationFrame'
import { useWorkerRegistration } from '../../../../components/field-worker/useWorkerRegistrations'
import { isAadhaarGateAvailable } from '../../../../components/identity-documents/aadhaar-gate-ports'
import { CaptureStep, type CaptureWords } from '../../../../components/identity-documents/CaptureStep'
import { announce } from '../../../../lib/announce'
import { fieldWorkerApi } from '../../../../lib/field-worker-api'
import { useFieldWorkerT } from '../../../../lib/field-worker-i18n'
import { workerRegistrationsKey } from '../../../../lib/registration-draft-cache'
import { workerPhotoScope } from '../../../../lib/unsettled-uploads'
import { UPLOAD_TIMEOUT_MS } from '../../../../lib/with-timeout'
import { parsePhotoParams, PHOTO_ENDS, photoFailureKey } from '../../../../lib/worker-registration'
import { useWorkerSession } from '../../../../lib/worker-session-context'

const LIST = '/(field-worker)/field-worker/registrations'

export default function RegistrationPhotoScreen() {
  const t = useFieldWorkerT()
  const tCommon = useT()
  const params = parsePhotoParams(useLocalSearchParams())
  const { line, gone, reading, readFailed, retry, photosOpen } = useWorkerRegistration(params?.draftId ?? null)
  // As a section: the camera is mounted ONCE, on the first answer that is not being asked for again, and stays. The list is read again after every upload.
  const first = useRef<{ readonly draft: RegistrationDraftLine; readonly photosOpen: boolean } | null>(null)
  if (first.current === null && line !== null && !reading && !readFailed) first.current = { draft: line, photosOpen }
  const draft = first.current?.draft ?? null
  const failed = draft === null && readFailed
  const loading = draft === null && !gone && !failed && params !== null
  // Why there is no camera, or null. In the order a worker would want to know.
  const stop =
    params === null || (gone && draft === null) || draft?.state === 'stopped'
      ? 'registration.error_gone'
      : draft === null
        ? null
        : draft.state === 'accepted'
          ? 'registration.error_accepted'
          : first.current?.photosOpen !== true
            ? 'registration_photo.closed'
            : params.kind === 'aadhaar_masked' && !isAadhaarGateAvailable()
              ? 'registration_photo.unsupported'
              : null
  useEffect(() => {
    if (loading) announce(tCommon('loading'))
    else if (failed) announce(t('error_generic'))
    else if (stop !== null) announce(t(stop))
    // deps: the states — ⛔ `t`
  }, [loading, failed, stop])

  if (params === null || draft === null || stop !== null) {
    return (
      <RegistrationFrame title={params === null ? t('registrations.title') : t(`registration_photo.name_${params.kind}`)} backTo={LIST} testID="field-worker-registration-photo">
        {loading ? <Spinner accessibilityLabel={tCommon('loading')} testID="field-worker-registration-loading" /> : null}
        {failed ? (
          <YStack gap="$3">
            <Paragraph testID="field-worker-registration-failed">{t('error_generic')}</Paragraph>
            <FieldButton label={t('retry')} onPress={retry} testID="field-worker-registration-retry" />
          </YStack>
        ) : null}
        {stop !== null ? <Paragraph testID="field-worker-registration-photo-stop">{t(stop)}</Paragraph> : null}
      </RegistrationFrame>
    )
  }
  return <Capture draft={draft} kind={params.kind} />
}

function Capture({ draft, kind }: { readonly draft: RegistrationDraftLine; readonly kind: IdentityDocumentKind }) {
  const t = useFieldWorkerT()
  const router = useRouter()
  const insets = useSafeAreaInsets()
  const queryClient = useQueryClient()
  const { workerSession } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  // The worker pressed Back while an upload was out: its answer must not take them one screen further (13.9's review, TR9).
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const gated = kind === 'aadhaar_masked'
  const words: CaptureWords = {
    of: (key) => (key === GUIDANCE ? t(`registration_photo.take_${kind}`) : key === 'kyc_documents.review_busy' ? t('registration.saving') : undefined),
    previewLine: t(gated ? 'registration_photo.preview_aadhaar' : 'registration_photo.preview'),
    imageLabel: t(`registration_photo.name_${kind}`),
    failure: (err) => {
      const key = photoFailureKey(err)
      return key === null ? null : t(key)
    },
  }

  async function upload(form: FormData, _kind: IdentityDocumentKind, key: string): Promise<unknown> {
    try {
      return await fieldWorkerApi.uploadRegistrationPhoto(draft.draftId, kind, form, key)
    } finally {
      if (fieldWorkerId !== null) void queryClient.invalidateQueries({ queryKey: workerRegistrationsKey(fieldWorkerId) })
    }
  }
  const registration = (ended?: string) => ({
    pathname: '/(field-worker)/field-worker/registrations/draft' as const,
    params: { draftId: draft.draftId, ...(ended === undefined ? {} : { ended }) },
  })

  return (
    <YStack flex={1} bg="$background" pt={insets.top + 24} pb={insets.bottom} testID="field-worker-registration-photo-capture">
      <YStack px="$5" gap="$2">
        {/* ⛔ Disabled while an upload is out: a claim left by a server that died lasts a day, and the screen can always be left. */}
        <BackButton backTo={registration()} />
        {draft.sections[kind] ? <Paragraph testID="field-worker-registration-photo-already">{t('registration_photo.already')}</Paragraph> : null}
      </YStack>
      <YStack flex={1}>
        <CaptureStep
          kind={kind}
          guidanceKey={GUIDANCE}
          facing="back"
          gated={gated}
          upload={upload}
          uploadScope={workerPhotoScope(draft.draftId, kind)}
          uploadTimeoutMs={UPLOAD_TIMEOUT_MS}
          words={words}
          onUploaded={() => {
            if (!mounted.current) return
            announce(t('registration.saved'))
            if (router.canGoBack()) router.back()
            else router.replace(registration())
          }}
          // No photo can be added any more: back to the registration, which says why.
          leaveOn={{ codes: PHOTO_ENDS, leave: (code) => (mounted.current ? router.dismissTo(registration(code)) : undefined) }}
        />
      </YStack>
    </YStack>
  )
}

/** The step's heading is asked for by a key; this one is always answered by `words`. */
const GUIDANCE = 'registration_photo.take'
