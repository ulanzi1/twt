// Story 3.16 (DL3, DL4, AC 3, AC 4, AC 16) — ONE photo: the in-app camera → (the Aadhaar gate) → the preview of EXACTLY what will
// be sent → Use / Retake → the upload. Screenshots are blocked while this step is mounted (O4: the capture and preview screens).
// I2: the still is moved into the flow's own cache folder at once and deleted after a 2xx upload, on a re-take and when the
// step unmounts; the raw Aadhaar still (which may show the whole number) is deleted the moment the gate has run.

import { useEffect, useRef, useState } from 'react'
import { AppState, Image, Linking } from 'react-native'
import { useT } from '@twt/i18n/react'
import type { IdentityDocumentKind } from '@twt/contracts'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { usePreventScreenCapture } from 'expo-screen-capture'
import { Button, H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { ERROR_COLOR } from './colors'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import type { AadhaarGateRefusal, AadhaarGateResult } from './aadhaar-gate'
import { gateAadhaarStill, type GateImage } from './aadhaar-gate-ports'
import { deleteCapture, moveCaptureIntoFlow } from './capture-files'

/** Which line a refusal shows (DL12a). `full_number_visible` is branch (b)'s — unreachable in branch (a); fail-closed to "read". */
export const GATE_REFUSAL_KEY: Record<AadhaarGateRefusal, string> = {
  unreadable: 'kyc_documents.refused_unreadable',
  full_number_visible: 'kyc_documents.refused_unreadable',
  no_qr: 'kyc_documents.refused_no_qr',
  check_failed: 'kyc_documents.refused_check_failed',
}

/** The camera's still options (F34): ⛔ EXIF returned or embedded, an UPRIGHT still (processing on), the shutter sound on. */
export const PICTURE_OPTIONS = { quality: 0.8, exif: false, skipProcessing: false, shutterSound: true } as const

export interface CaptureStepProps {
  readonly kind: IdentityDocumentKind
  /** The approved guidance line — also the step's heading. */
  readonly guidanceKey: string
  readonly facing: 'back' | 'front'
  /** Run the Aadhaar gate on the still (the Aadhaar only). */
  readonly gated: boolean
  readonly upload: (form: FormData, kind: IdentityDocumentKind, idempotencyKey: string) => Promise<unknown>
  readonly onUploaded: (kind: IdentityDocumentKind) => void
  /** Test seam — the gate (default: the native ports). */
  readonly gate?: (uri: string) => Promise<AadhaarGateResult<GateImage>>
}

type Phase = 'camera' | 'checking' | 'preview' | 'uploading'

export function CaptureStep({ kind, guidanceKey, facing, gated, upload, onUploaded, gate = gateAadhaarStill }: CaptureStepProps) {
  const t = useT()
  usePreventScreenCapture(`identity-documents-${kind}`)
  const [permission, requestPermission, getPermission] = useCameraPermissions()
  const askedForCamera = useRef(false)
  const camera = useRef<CameraView | null>(null)
  const [phase, setPhase] = useState<Phase>('camera')
  const [previewUri, setPreviewUri] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<{ key: string; n: number } | null>(null)
  const files = useRef<Set<string>>(new Set())
  const key = useRef<string>(newIdempotencyKey())
  const busy = useRef(false)

  // The heading is spoken ONCE on arrival (AC 16).
  const heading = t(guidanceKey)
  useEffect(() => {
    announce(heading)
    // deps: once per step ([[project_uset_fresh_closure_memo_trap]])
  }, [])

  // The camera is asked for ONCE per visit to the step (device pass 2026-11-30): Android lets an app ask again after a first
  // "Don't allow", and asking again at once turned the person's second "Don't allow" into "don't ask again". A denial shows the
  // denied line and "Open settings" instead.
  useEffect(() => {
    if (permission !== null && !permission.granted && permission.canAskAgain && !askedForCamera.current) {
      askedForCamera.current = true
      void requestPermission()
    }
  }, [permission, requestPermission])
  // Back from Settings (the app comes to the foreground): read the permission again, so allowing it there moves the step on.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void getPermission()
    })
    return () => sub.remove()
  }, [getPermission])

  // I2 — leaving the step deletes every file it made.
  useEffect(
    () => () => {
      for (const f of files.current) deleteCapture(f)
      files.current.clear()
    },
    [],
  )

  // A refusal is spoken each time it is SET — even with the same words (Trap 14; `announce` makes repeats distinct).
  useEffect(() => {
    if (refusal !== null) announce(t(refusal.key))
    // deps: spoken per set, ⛔ per render
  }, [refusal])

  function forgetFiles(): void {
    for (const f of files.current) deleteCapture(f)
    files.current.clear()
    setPreviewUri(null)
  }

  async function takePhoto(): Promise<void> {
    if (busy.current || camera.current === null) return
    busy.current = true
    try {
      const shot = await camera.current.takePictureAsync(PICTURE_OPTIONS)
      if (!shot?.uri) throw new Error('no photo')
      const raw = moveCaptureIntoFlow(shot.uri)
      files.current.add(raw)
      if (!gated) {
        setPreviewUri(raw)
        setPhase('preview')
        return
      }
      setPhase('checking')
      const result = await gate(raw)
      // The raw still may show the whole number — gone the moment the gate has run, pass or refuse.
      deleteCapture(raw)
      files.current.delete(raw)
      if (result.ok) {
        files.current.add(result.image.uri)
        setPreviewUri(result.image.uri)
        setPhase('preview')
      } else {
        setRefusal((r) => ({ key: GATE_REFUSAL_KEY[result.reason], n: (r?.n ?? 0) + 1 }))
        setPhase('camera')
      }
    } catch {
      forgetFiles()
      setRefusal((r) => ({ key: GATE_REFUSAL_KEY.check_failed, n: (r?.n ?? 0) + 1 }))
      setPhase('camera')
    } finally {
      busy.current = false
    }
  }

  function retake(): void {
    if (busy.current) return
    forgetFiles()
    key.current = newIdempotencyKey()
    setRefusal(null)
    setPhase('camera')
  }

  async function usePhoto(): Promise<void> {
    if (busy.current || previewUri === null) return
    busy.current = true
    setPhase('uploading')
    try {
      const form = new FormData()
      form.append('file', { uri: previewUri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob)
      await upload(form, kind, key.current)
      forgetFiles()
      onUploaded(kind)
    } catch {
      setRefusal((r) => ({ key: 'kyc_documents.upload_failed', n: (r?.n ?? 0) + 1 }))
      setPhase('preview')
    } finally {
      busy.current = false
    }
  }

  const refusalLine =
    refusal !== null ? (
      // ONE speech per refusal (AC 16): the `announce()` above speaks it — ⛔ a live region here as well (on the AVD TalkBack then read
      // it twice: the announcement, then "… Alert" from the live region; [[project_android_live_region_reread_on_rerender]]).
      <Text key={refusal.n} color={ERROR_COLOR} accessibilityRole="alert">
        {t(refusal.key)}
      </Text>
    ) : null

  const header = (
    <H2 accessibilityRole="header" fontSize="$6">
      {heading}
    </H2>
  )

  if (permission !== null && !permission.granted && (!permission.canAskAgain || permission.status === 'denied')) {
    return (
      <YStack flex={1} justify="center" gap="$4" px="$6" bg="$background">
        {header}
        <Text accessibilityRole="alert">{t('kyc_documents.camera_denied')}</Text>
        <BigButton label={t('kyc_documents.camera_open_settings')} onPress={() => void Linking.openSettings()} />
      </YStack>
    )
  }

  if ((phase === 'preview' || phase === 'uploading') && previewUri !== null) {
    return (
      <YStack flex={1} gap="$4" px="$6" py="$4" bg="$background">
        {header}
        {gated ? <Paragraph>{t('kyc_documents.preview_aadhaar_blanked')}</Paragraph> : null}
        <Image source={{ uri: previewUri }} style={{ flex: 1, width: '100%' }} resizeMode="contain" accessibilityIgnoresInvertColors />
        {refusalLine}
        <BigButton
          testID="identity-documents-use"
          label={phase === 'uploading' ? t('kyc_documents.review_busy') : t('kyc_documents.camera_use')}
          busy={phase === 'uploading'}
          onPress={() => void usePhoto()}
          accent
        />
        <BigButton testID="identity-documents-retake" label={t('kyc_documents.camera_retake')} onPress={retake} />
      </YStack>
    )
  }

  return (
    <YStack flex={1} gap="$4" px="$6" py="$4" bg="$background">
      {header}
      <YStack flex={1} overflow="hidden" rounded="$4">
        <CameraView ref={camera} style={{ flex: 1 }} facing={facing} mirror={false} animateShutter />
      </YStack>
      {refusalLine}
      <BigButton
        testID="identity-documents-take"
        label={t('kyc_documents.camera_take')}
        busy={phase === 'checking'}
        onPress={() => void takePhoto()}
        accent
      />
    </YStack>
  )
}

/** A ≥ 48 dp button whose (long Hindi) label wraps — `noTextWrap` + its own `Text` ([[project_tamagui_button_text_one_line]]). */
export function BigButton(props: {
  readonly label: string
  readonly onPress: () => void
  readonly busy?: boolean
  readonly accent?: boolean
  readonly disabled?: boolean
  readonly testID?: string
}) {
  return (
    <Button
      testID={props.testID}
      theme={props.accent === true ? 'accent' : undefined}
      chromeless={props.accent !== true}
      height="auto"
      minH={56}
      py="$3"
      noTextWrap
      disabled={props.disabled === true || props.busy === true}
      accessibilityRole="button"
      accessibilityLabel={props.label}
      accessibilityState={{ disabled: props.disabled === true || props.busy === true, busy: props.busy === true }}
      onPress={props.onPress}
    >
      {props.busy === true ? <Spinner /> : <Text text="center">{props.label}</Text>}
    </Button>
  )
}
