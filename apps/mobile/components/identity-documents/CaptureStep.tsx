// Story 3.16 (DL3, DL4, AC 3, AC 4, AC 16) — ONE photo: the in-app camera → (the Aadhaar gate) → the preview of EXACTLY what will
// be sent → Use / Retake → the upload. Screenshots are blocked while this step is mounted (O4: the capture and preview screens).
// I2: the still is moved into the flow's own cache folder at once and deleted after a 2xx upload, on a re-take and when the
// step unmounts; the raw Aadhaar still (which may show the whole number) is deleted the moment the gate has run.

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AppState, Image, Linking, ScrollView } from 'react-native'
import { useT } from '@twt/i18n/react'
import type { IdentityDocumentKind } from '@twt/contracts'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { usePreventScreenCapture } from 'expo-screen-capture'
import { ApiError } from '@twt/api-client'
import { H2, Paragraph, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { onUploadsChanged, uploadIsOut } from '../../lib/unsettled-uploads'
import { ERROR_COLOR } from './colors'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { CALL_TIMEOUT_MS, CallTimeoutError, withTimeout } from '../../lib/with-timeout'
import type { AadhaarGateRefusal, AadhaarGateResult } from './aadhaar-gate'
import { createNativeGatePorts, gateAadhaarStill, type GateImage } from './aadhaar-gate-ports'
import { BigButton } from './BigButton'
import { deleteCapture, moveCaptureIntoFlow, newFlowFileUri } from './capture-files'

/** Which line a refusal shows (DL12a). `full_number_visible` is branch (b)'s — unreachable in branch (a); fail-closed to "read". */
export const GATE_REFUSAL_KEY: Record<AadhaarGateRefusal, string> = {
  unreadable: 'kyc_documents.refused_unreadable',
  full_number_visible: 'kyc_documents.refused_unreadable',
  no_qr: 'kyc_documents.refused_no_qr',
  check_failed: 'kyc_documents.refused_check_failed',
}

/** The camera's still options (F34): ⛔ EXIF returned or embedded, an UPRIGHT still (processing on), the shutter sound on. */
export const PICTURE_OPTIONS = { quality: 0.8, exif: false, skipProcessing: false, shutterSound: true } as const

/**
 * Story 13.9a — the same step in other words: a field worker photographs SOMEONE ELSE's card, so the lines speak about the person, and the preview says what to
 * look for. ⛔ Given by self-signup, whose words and behaviour are the ones below.
 */
export interface CaptureWords {
  /** One of this step's own lines by its key; `undefined` ⇒ the shared line. */
  readonly of: (key: string) => string | undefined
  /** Over the preview, for every kind. */
  readonly previewLine: string
  /** What the preview's picture is, for a screen reader. */
  readonly imageLabel: string
  /** The line for an upload that did not go through; `null` ⇒ nothing to say (the screen is being left). */
  readonly failure: (err: unknown) => string | null
}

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
  /**
   * The typed-in route (O1 — open to everyone), offered on the camera-denied screen and after any refusal (code review D1, option A):
   * the consent screen's approved link, ⛔ a new word. Without it the only way out of a dead end is the system back button.
   */
  readonly onUseTypedRoute?: () => void
  /** The server says the storage consent is no longer current (409 `consent_required`): back to the consent step. */
  readonly onConsentRequired?: () => void
  /** The server says the person is no longer `pending-kyc` (409 `kyc.not_pending`) — they are already past this step. */
  readonly onNotPending?: () => void
  /** Story 3.16a (DL11 (e)) — a re-send's "leave" refusals: any of `codes` from the upload ⇒ `leave()` (⛔ the retry line). */
  readonly leaveOn?: { readonly codes: readonly string[]; readonly leave: (code: string) => void }
  /** Story 13.9a — other words (a field worker's camera). */
  readonly words?: CaptureWords
  /** Story 13.9a — how long the upload may take (default 15 s). Both real flows give `UPLOAD_TIMEOUT_MS`, a member's own since Story 7.23. */
  readonly uploadTimeoutMs?: number
  /** Story 13.9a — a way back out of this photo, on every view of the step, the refused camera's included. */
  readonly goBack?: { readonly label: string; readonly onPress: () => void }
  /** Story 13.9a — which photo this is: while an earlier send of it is unanswered, no new one is taken (`lib/unsettled-uploads.ts`). */
  readonly uploadScope?: string
}

/** Failures that retrying the SAME photo can never mend (a type, a size, an unreadable file, one the safety scan refused): a retake, ⛔ "check your connection". */
const PERMANENT_UPLOAD_CODES: ReadonlySet<string> = new Set([
  'kyc_documents.unsupported_type',
  'kyc_documents.too_large',
  'kyc_documents.empty',
  'kyc_documents.unreadable',
  'kyc_documents.field_not_allowed',
  'kyc_documents.refused',
])

/** The server is still working on the SAME upload (its first try, given up on here): it may yet be kept, so its outcome is not known either. */
const STILL_RUNNING_CODES: ReadonlySet<string> = new Set(['kyc_documents.idempotency_in_progress', 'field_worker.idempotency_in_progress'])

/** The picture's least height where the preview scrolls. */
const PREVIEW_MIN_HEIGHT = 240

type Phase = 'camera' | 'checking' | 'preview' | 'uploading'

export function CaptureStep({
  kind,
  guidanceKey,
  facing,
  gated,
  upload,
  onUploaded,
  gate,
  onUseTypedRoute,
  onConsentRequired,
  onNotPending,
  leaveOn,
  words,
  uploadTimeoutMs = CALL_TIMEOUT_MS,
  goBack,
  uploadScope,
}: CaptureStepProps) {
  const shared = useT()
  const t = (key: string): string => words?.of(key) ?? shared(key)
  usePreventScreenCapture(`identity-documents-${kind}`)
  const [permission, requestPermission, getPermission] = useCameraPermissions()
  const askedForCamera = useRef(false)
  const camera = useRef<CameraView | null>(null)
  const [phase, setPhase] = useState<Phase>('camera')
  const [previewUri, setPreviewUri] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<{ key: string; n: number; text?: string } | null>(null)
  // The last upload was ABANDONED at its time limit and may still land (code review round 2, C1/C4): Retake would then send a DIFFERENT
  // photo under a new key and the slow first one could land AFTER it and replace it — so only the SAME photo is retried ("Use", the
  // same key, a replay), until the server has answered once.
  const [unknownOutcome, setUnknownOutcome] = useState(false)
  // An EARLIER send of this photo, from a visit the person or worker left, is still out. ⛔ `busy`/`phase`: those are this visit's own.
  const isOut = (): boolean => uploadScope !== undefined && uploadIsOut(uploadScope)
  const held = useSyncExternalStore(onUploadsChanged, isOut, isOut)
  const files = useRef<Set<string>>(new Set())
  const key = useRef<string>(newIdempotencyKey())
  const busy = useRef(false)
  // Code review R2 — false once the step has unmounted: a still or a gate that finishes AFTER that must delete what it made (the
  // unmount cleanup below has already run, so nothing else ever would) and must not touch state.
  const alive = useRef(true)
  // The preview line is spoken when a photo is TAKEN, ⛔ when a failed upload sends the person back to the same preview (patch review
  // F1: that return fired the effect again, speaking "Check the photo…" straight after the failure line).
  const previewJustTaken = useRef(false)
  // Every path the gate's `blank` port is handed to write is TRACKED from the moment it is minted (code review R2, patch review F2):
  // the gate discards a blanked copy it refuses itself, and if that delete ever fails the step's own cleanup — unmount, retake, a
  // good upload — deletes it again. ⛔ A blanked copy nobody holds a path to.
  const trackOutput = (): string => {
    const uri = newFlowFileUri()
    files.current.add(uri)
    return uri
  }
  const runGate = gate ?? ((uri: string) => gateAadhaarStill(uri, createNativeGatePorts(trackOutput)))

  // The heading is spoken ONCE on arrival (AC 16).
  const heading = t(guidanceKey)
  const previewLine = words?.previewLine ?? (gated ? t('kyc_documents.preview_aadhaar_blanked') : null)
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
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      for (const f of files.current) deleteCapture(f)
      files.current.clear()
    }
  }, [])

  // A refusal is spoken each time it is SET — even with the same words (Trap 14; `announce` makes repeats distinct).
  useEffect(() => {
    if (refusal !== null) announce(refusal.text ?? t(refusal.key))
    // deps: spoken per set, ⛔ per render
  }, [refusal])

  const denied = permission !== null && !permission.granted && (!permission.canAskAgain || permission.status === 'denied')
  // The camera-denied state is REACHABLE (AC 3) and a screen-reader person must hear it (family 13 (d), code review R9): the
  // heading announced on arrival says what to photograph, not that the camera is off. ONE speech — ⛔ also a live region.
  useEffect(() => {
    if (denied) announce(t('kyc_documents.camera_denied'))
    // deps: once per entry into the denied state
  }, [denied])
  // The photo is taken and the screen swaps to its preview: the Take button (which held focus) is gone, so a screen-reader person is
  // told what is on screen now — the Aadhaar's approved "check the photo" line, or the step's own heading for the others.
  useEffect(() => {
    if (phase === 'preview' && previewJustTaken.current) {
      previewJustTaken.current = false
      announce(previewLine ?? heading)
    }
    // deps: once per photo TAKEN — ⛔ a return to the preview after a failed upload
  }, [phase])

  // Said when the camera is on screen and cannot be used yet: the approved "sending…" line, `shared` also for a field worker (`-732`, dated line).
  const wasHeld = useRef(false)
  useEffect(() => {
    if (phase !== 'camera') return
    if (held) announce(shared('kyc_documents.review_busy'))
    else if (wasHeld.current) announce(t('kyc_documents.camera_take')) // free again: a screen-reader user is told
    wasHeld.current = held
    // deps: each time the camera is held or freed — ⛔ `t`
  }, [held, phase === 'camera'])

  /** Delete every file this step made — ⛔ state (the preview stays until the parent swaps the step). */
  function deleteFiles(): void {
    for (const f of files.current) deleteCapture(f)
    files.current.clear()
  }
  function forgetFiles(): void {
    deleteFiles()
    setPreviewUri(null)
  }

  async function takePhoto(): Promise<void> {
    if (busy.current || camera.current === null || isOut()) return
    busy.current = true
    // The camera's own still, until it has been MOVED into the flow's folder — if the move throws it is still this path.
    let shotUri: string | undefined
    try {
      const shot = await camera.current.takePictureAsync(PICTURE_OPTIONS)
      shotUri = shot?.uri
      if (!shotUri) throw new Error('no photo')
      if (!alive.current) {
        deleteCapture(shotUri) // the step went while the camera was working: the unmount cleanup has already run
        return
      }
      const raw = moveCaptureIntoFlow(shotUri)
      shotUri = undefined // moved: `raw` is tracked from here
      files.current.add(raw)
      if (!gated) {
        setRefusal(null) // a refusal from an EARLIER try is not this photo's (code review R32) — ⛔ a retake alert beside an accepted preview
        setPreviewUri(raw)
        previewJustTaken.current = true
        setPhase('preview')
        return
      }
      setPhase('checking')
      const result = await runGate(raw)
      // The raw still may show the whole number — gone the moment the gate has run, pass or refuse. (A refused gate has already
      // deleted its own blanked copy — code review R2.)
      deleteCapture(raw)
      files.current.delete(raw)
      if (!alive.current) {
        // The step went while the gate was running: the unmount cleanup has already run, so everything the gate made — a passed
        // image, and every output path it was handed (tracked) — is deleted here.
        if (result.ok) deleteCapture(result.image.uri)
        deleteFiles()
        return
      }
      if (result.ok) {
        files.current.add(result.image.uri)
        setRefusal(null) // a refusal from an EARLIER try is not this photo's — ⛔ a retake alert beside an accepted preview
        setPreviewUri(result.image.uri)
        previewJustTaken.current = true
        setPhase('preview')
      } else {
        setRefusal((r) => ({ key: GATE_REFUSAL_KEY[result.reason], n: (r?.n ?? 0) + 1 }))
        setPhase('camera')
      }
    } catch {
      // A still the camera wrote but the move never took (a full disk, a folder that would not create) is deleted here.
      if (shotUri !== undefined) deleteCapture(shotUri)
      deleteFiles()
      if (alive.current) {
        setPreviewUri(null)
        setRefusal((r) => ({ key: GATE_REFUSAL_KEY.check_failed, n: (r?.n ?? 0) + 1 }))
        setPhase('camera')
      }
    } finally {
      busy.current = false
    }
  }

  function retake(): void {
    if (busy.current || unknownOutcome) return
    forgetFiles()
    key.current = newIdempotencyKey()
    setRefusal(null)
    setPhase('camera')
  }

  async function usePhoto(): Promise<void> {
    if (busy.current || previewUri === null) return
    busy.current = true
    setPhase('uploading')
    // An upload that is out was SILENT to a screen reader — only its failure after the bound was spoken, while a Submit says "sending…". The
    // same approved line (BigDev, `2026-11-30-534` item 2 (c); story R54), once per press — ⛔ a new word.
    announce(t('kyc_documents.review_busy'))
    try {
      const form = new FormData()
      form.append('file', { uri: previewUri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob)
      // Bounded (code review round 2, C4): the api-client has no timeout, and on a half-open connection an upload would leave every
      // control on this screen dead. A timeout is an UNKNOWN outcome, ⛔ a failure: the same photo is retried under the same key.
      await withTimeout(upload(form, kind, key.current), uploadTimeoutMs)
      // Deleted at once (I2) but the preview is NOT cleared: the parent swaps the step this tick, and a cleared preview would show
      // the live camera with Take enabled for a frame (code review R10).
      deleteFiles()
      onUploaded(kind)
    } catch (e) {
      const code = e instanceof ApiError ? e.code : null
      // "Still in progress" is not an answer about the photo (Story 13.9a): unlocking Retake then let the FIRST photo land after a newer one and replace it.
      setUnknownOutcome(e instanceof CallTimeoutError || (code !== null && STILL_RUNNING_CODES.has(code)))
      if (code !== null && leaveOn !== undefined && leaveOn.codes.includes(code)) {
        deleteFiles()
        leaveOn.leave(code)
      } else if (code === 'kyc_documents.consent_required' && onConsentRequired !== undefined) {
        onConsentRequired()
      } else if (code === 'kyc.not_pending' && onNotPending !== undefined) {
        onNotPending()
      } else if (code !== null && PERMANENT_UPLOAD_CODES.has(code)) {
        // This photo can never be accepted: a NEW key (a replay would answer the same refusal) and back to the camera — ⛔ "check
        // your connection", which a person can do nothing about.
        key.current = newIdempotencyKey()
        forgetFiles()
        setRefusal((r) => ({ key: GATE_REFUSAL_KEY.check_failed, n: (r?.n ?? 0) + 1 }))
        setPhase('camera')
      } else {
        const text = words?.failure(e)
        if (text !== null) setRefusal((r) => ({ key: 'kyc_documents.upload_failed', n: (r?.n ?? 0) + 1, ...(text === undefined ? {} : { text }) }))
        setPhase('preview')
      }
    } finally {
      busy.current = false
    }
  }

  const refusalLine =
    refusal !== null ? (
      // ONE speech per refusal (AC 16): the `announce()` above speaks it — ⛔ a live region here as well (on the AVD TalkBack then read
      // it twice: the announcement, then "… Alert" from the live region; [[project_android_live_region_reread_on_rerender]]).
      <Text key={refusal.n} color={ERROR_COLOR} accessibilityRole="alert">
        {refusal.text ?? t(refusal.key)}
      </Text>
    ) : null
  const back = goBack !== undefined ? <BigButton testID="identity-documents-go-back" label={goBack.label} onPress={goBack.onPress} /> : null

  const header = (
    <H2 accessibilityRole="header" fontSize="$6">
      {heading}
    </H2>
  )

  if (denied) {
    return (
      <YStack flex={1} justify="center" gap="$4" px="$6" bg="$background">
        {header}
        {/* The device-verified pattern: `announce()` above speaks it, the `alert` role stays, ⛔ a live region. */}
        <Text accessibilityRole="alert">{t('kyc_documents.camera_denied')}</Text>
        <BigButton label={t('kyc_documents.camera_open_settings')} onPress={() => void Linking.openSettings()} />
        {onUseTypedRoute !== undefined ? (
          <BigButton testID="identity-documents-capture-alternative" label={t('kyc_documents.consent_alternative_link')} onPress={onUseTypedRoute} />
        ) : null}
        {back}
      </YStack>
    )
  }

  if ((phase === 'preview' || phase === 'uploading') && previewUri !== null) {
    // With a field worker's words, or the way back out, there is more on this view than in self-signup: in large text the picture had no room left and the last
    // button was below the screen. There it scrolls, and the picture keeps a height of its own. ⛔ The camera view: a camera in a scroll view has no height.
    const scrolls = words !== undefined || goBack !== undefined
    const preview = (
      <YStack {...(scrolls ? { grow: 1 } : { flex: 1 })} gap="$4" px="$6" py="$4" bg="$background">
        {header}
        {previewLine !== null ? <Paragraph>{previewLine}</Paragraph> : null}
        <Image
          source={{ uri: previewUri }}
          style={scrolls ? { flexGrow: 1, minHeight: PREVIEW_MIN_HEIGHT, width: '100%' } : { flex: 1, width: '100%' }}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
          // The person must be able to tell what will be sent (family 13): the step's own approved line names the photo.
          accessible
          accessibilityRole="image"
          accessibilityLabel={words?.imageLabel ?? heading}
        />
        {refusalLine}
        {refusal !== null && phase === 'preview' && onUseTypedRoute !== undefined ? (
          // D4 (BigDev, option A; code review R52): an upload the server keeps refusing (the switch went off, a profile now exists, a
          // claim filed for the death) must not be a dead end — the consent screen's approved link, ⛔ a new word, shown ONLY while the
          // failure line is. ⚠ If the fallback switch is what went off, the typed-in route is behind the same switch and refuses too.
          <BigButton testID="identity-documents-capture-alternative" label={t('kyc_documents.consent_alternative_link')} onPress={onUseTypedRoute} />
        ) : null}
        <BigButton
          testID="identity-documents-use"
          label={phase === 'uploading' ? t('kyc_documents.review_busy') : t('kyc_documents.camera_use')}
          busy={phase === 'uploading'}
          onPress={() => void usePhoto()}
          accent
        />
        {/* Retake does nothing while an upload is out (`retake()` returns at once): disabled, so a screen-reader user hears that
            (code review R37), ⛔ an enabled button that is silent. */}
        <BigButton testID="identity-documents-retake" label={t('kyc_documents.camera_retake')} onPress={retake} disabled={phase === 'uploading' || unknownOutcome} />
        {back}
      </YStack>
    )
    return scrolls ? (
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }}>
        {preview}
      </ScrollView>
    ) : (
      preview
    )
  }

  return (
    <YStack flex={1} gap="$4" px="$6" py="$4" bg="$background">
      {header}
      <YStack flex={1} overflow="hidden" rounded="$4">
        <CameraView ref={camera} style={{ flex: 1 }} facing={facing} mirror={false} animateShutter />
      </YStack>
      {refusalLine}
      {(refusal !== null || held) && onUseTypedRoute !== undefined ? (
        // D1 (option A): after a refusal the typed-in route is one tap away — the consent screen's approved link, ⛔ a new word.
        <BigButton testID="identity-documents-capture-alternative" label={t('kyc_documents.consent_alternative_link')} onPress={onUseTypedRoute} />
      ) : null}
      <BigButton
        testID="identity-documents-take"
        label={held ? shared('kyc_documents.review_busy') : t('kyc_documents.camera_take')}
        disabled={held}
        busy={phase === 'checking'}
        onPress={() => void takePhoto()}
        accent
      />
      {back}
    </YStack>
  )
}
