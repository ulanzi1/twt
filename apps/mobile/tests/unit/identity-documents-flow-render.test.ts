// @vitest-environment jsdom
// Story 3.16 (AC 2, AC 3, AC 4, AC 5, AC 16) — the documents flow, EXECUTED, under a REAL `<LocaleProvider>` in both languages
// ([[feedback_stub_must_call_not_transcribe]]). The tamagui stand-in FORWARDS `accessibilityRole`, `role`, `height`, `minH` and
// `noTextWrap` (the signup harness's mock forwards none of them — F37 — so an a11y leg on it would prove nothing). The camera,
// the screenshot block, the file system and the member client are fakes; the GATE is a stub here (the `gate` seam) — the real
// orchestrator is tested in `identity-documents-aadhaar-gate.test.ts` and the real native ports, incl. the module-absent fail-closed
// path, in `identity-documents-gate-ports.test.ts` (code review R11: this header used to claim the real orchestrator ran here).

import '@testing-library/jest-dom/vitest'
import { createElement, forwardRef, useImperativeHandle, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { getCatalog } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  announce: vi.fn(),
  openSettings: vi.fn(),
  preventCapture: vi.fn(),
  permission: { granted: true, canAskAgain: true } as { granted: boolean; canAskAgain: boolean; status?: string } | null,
  requestPermission: vi.fn(),
  getPermission: vi.fn(),
  appState: [] as ((s: string) => void)[],
  back: [] as (() => boolean)[],
  moveThrows: false,
  /** The native module the REAL gate talks to (null = absent, the default). */
  native: null as unknown,
  takePicture: vi.fn(),
  cameraProps: [] as Record<string, unknown>[],
  deleted: [] as string[],
  moved: [] as string[],
  status: vi.fn(),
  consent: vi.fn(),
  upload: vi.fn(),
  submit: vi.fn(),
  resend: vi.fn(),
}))

// A SHORT call timeout (the real one is 15 s), and a longer one for a photo (the real one 120 s; Story 7.23): the Submit's and the upload's bounds (code review R36, round 2 C4) are exercised for real — long enough (300 ms) that a slow machine cannot fire it before a leg's first assertions (round 2, C7).
vi.mock('../../lib/with-timeout', async (importOriginal) => ({ ...(await importOriginal<typeof import('../../lib/with-timeout')>()), CALL_TIMEOUT_MS: 300, UPLOAD_TIMEOUT_MS: 600 }))
vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
vi.mock('../../lib/member-api', () => ({ memberAuth: {} }))
vi.mock('../../modules/aadhaar-gate', () => ({
  get AadhaarGateModule() {
    return mock.native
  },
}))
vi.mock('expo-screen-capture', () => ({ usePreventScreenCapture: mock.preventCapture }))
vi.mock('../../components/identity-documents/capture-files', () => ({
  moveCaptureIntoFlow: (uri: string) => {
    if (mock.moveThrows) throw new Error('disk full')
    const moved = uri.replace('/Camera/', '/identity-documents/')
    mock.moved.push(moved)
    return moved
  },
  newFlowFileUri: () => 'file:///cache/identity-documents/out-blanked.jpg',
  // Story 13.9a — a field worker's photos are never on offer in this file (`field-worker-photos-render.test.ts` is theirs): a fetch here is a fault.
  newFetchedFileUri: () => { throw new Error('no photo is fetched here') },
  fetchIntoFlow: () => Promise.reject(new Error('no photo is fetched here')),
  deleteCapture: (uri: string | null | undefined) => {
    if (uri) mock.deleted.push(uri)
  },
}))
vi.mock('expo-camera', async () => {
  const { createElement: h } = await import('react')
  const CameraView = forwardRef((props: Record<string, unknown>, ref) => {
    mock.cameraProps.push(props)
    useImperativeHandle(ref, () => ({ takePictureAsync: mock.takePicture }))
    return h('div', { 'data-testid': 'camera', 'data-facing': props.facing, 'data-mirror': String(props.mirror) })
  })
  return { CameraView, useCameraPermissions: () => [mock.permission, mock.requestPermission, mock.getPermission] }
})
vi.mock('react-native', async () => {
  const { createElement: h } = await import('react')
  return {
    AccessibilityInfo: { announceForAccessibility: mock.announce },
    Platform: { OS: 'android' },
    Linking: { openSettings: mock.openSettings },
    AppState: {
      addEventListener: (_e: string, fn: (s: string) => void) => {
        mock.appState.push(fn)
        return { remove: () => mock.appState.splice(mock.appState.indexOf(fn), 1) }
      },
    },
    BackHandler: {
      addEventListener: (_e: string, fn: () => boolean) => {
        mock.back.push(fn)
        return { remove: () => mock.back.splice(mock.back.indexOf(fn), 1) }
      },
    },
    StyleSheet: { create: <T,>(s: T) => s },
    ScrollView: (p: { children?: ReactNode }) => h('div', null, p.children),
    Image: (p: { source: { uri: string }; accessibilityLabel?: string }) => h('img', { src: p.source.uri, alt: '', 'aria-label': p.accessibilityLabel }),
    Pressable: (p: { children?: ReactNode; onPress?: () => void; accessibilityRole?: string; accessibilityLabel?: string; accessibilityState?: { checked?: boolean }; testID?: string }) =>
      h('button', { onClick: p.onPress, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel, 'aria-checked': p.accessibilityState?.checked, 'data-testid': p.testID }, p.children),
  }
})
vi.mock('tamagui', async () => {
  const { createElement: h } = await import('react')
  type P = Record<string, unknown> & { children?: ReactNode }
  const fwd = (tag: string) => (p: P) =>
    h(tag, {
      role: (p.accessibilityRole as string | undefined) === 'header' ? 'heading' : (p.accessibilityRole as string | undefined) ?? (p.role as string | undefined),
      'aria-level': p.accessibilityRole === 'header' ? 2 : undefined,
      'aria-label': p.accessibilityLabel,
      'aria-live': p.accessibilityLiveRegion,
      'data-height': p.height,
      'data-minh': p.minH,
    }, p.children)
  return {
    YStack: fwd('div'), XStack: fwd('div'), Paragraph: fwd('p'), Text: fwd('span'), H2: fwd('h2'),
    Spinner: () => h('span', { 'data-testid': 'spinner' }),
    Input: (p: P & { value?: string; onChangeText?: (v: string) => void }) =>
      h('input', { value: p.value ?? '', 'aria-label': p.accessibilityLabel, maxLength: p.maxLength as number | undefined, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
    Button: (p: P & { onPress?: () => void; disabled?: boolean; testID?: string }) =>
      h('button', {
        onClick: p.onPress,
        disabled: p.disabled,
        'aria-label': p.accessibilityLabel,
        'data-testid': p.testID,
        'data-minh': p.minH,
        'data-height': p.height,
        'data-notextwrap': p.noTextWrap === true ? 'true' : undefined,
        'data-accessible': p.accessible === true ? 'true' : undefined,
      }, p.children),
  }
})

import { ApiError } from '@twt/api-client'

import type { AadhaarGateResult } from '../../components/identity-documents/aadhaar-gate'
import type { GateImage } from '../../components/identity-documents/aadhaar-gate-ports'
import { CaptureStep, PICTURE_OPTIONS } from '../../components/identity-documents/CaptureStep'
import { IdentityDocumentsFlow, RESEND_LEAVE_CODES, nextStep } from '../../components/identity-documents/IdentityDocumentsFlow'

const en = getCatalog('en', 'common')!
const hi = getCatalog('hi', 'common')!
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })
/** How many times a line was SPOKEN (a repeat carries trailing no-break spaces — `announce-repeat.ts`). */
const spoken = (text: string) => mock.announce.mock.calls.filter((c) => String(c[0]).replace(/\u00a0+$/, '') === text).length
const api = () => ({
  kycDocumentsStatus: mock.status,
  kycDocumentsConsent: mock.consent,
  kycDocumentUpload: mock.upload,
  kycDocumentsSubmit: mock.submit,
  kycDocumentsResend: mock.resend,
})

function renderFlow(locale: 'en' | 'hi' = 'en', props: { onUseTypedRoute?: () => void; onSubmitted?: () => void } = {}) {
  // The waits between the status read's retries are ZERO here (the real ones are 400 / 1200 ms).
  return render(
    createElement(
      LocaleProvider,
      { initialLocale: locale },
      createElement(IdentityDocumentsFlow, {
        onUseTypedRoute: props.onUseTypedRoute ?? vi.fn(),
        onSubmitted: props.onSubmitted ?? vi.fn(),
        api: api() as never,
        statusRetryDelaysMs: [0, 0],
      }),
    ),
  )
}

function renderCapture(opts: {
  gated?: boolean
  gate?: (uri: string) => Promise<AadhaarGateResult<GateImage>>
  kind?: 'pan_card' | 'aadhaar_masked' | 'selfie'
  facing?: 'back' | 'front'
  onUseTypedRoute?: () => void
  onConsentRequired?: () => void
  onNotPending?: () => void
  locale?: 'en' | 'hi'
} = {}) {
  const onUploaded = vi.fn()
  const utils = render(
    createElement(
      LocaleProvider,
      { initialLocale: opts.locale ?? 'en' },
      createElement(CaptureStep, {
        kind: opts.kind ?? 'aadhaar_masked',
        guidanceKey: opts.kind === 'selfie' ? 'kyc_documents.camera_selfie' : 'kyc_documents.camera_aadhaar',
        facing: opts.facing ?? 'back',
        gated: opts.gated ?? true,
        upload: mock.upload,
        onUploaded,
        ...(opts.gate !== undefined ? { gate: opts.gate } : {}),
        ...(opts.onUseTypedRoute !== undefined ? { onUseTypedRoute: opts.onUseTypedRoute } : {}),
        ...(opts.onConsentRequired !== undefined ? { onConsentRequired: opts.onConsentRequired } : {}),
        ...(opts.onNotPending !== undefined ? { onNotPending: opts.onNotPending } : {}),
      }),
    ),
  )
  return { ...utils, onUploaded }
}

const passed = (uri: string): AadhaarGateResult<GateImage> => ({
  ok: true,
  image: { uri },
  evidence: 'blanked',
  stats: { maskedGroups: 0, fullNumbersBlanked: 1, longRunsBlanked: 0, barcodesBlanked: 1 },
})
const refused = (reason: 'no_qr' | 'unreadable' | 'check_failed'): AadhaarGateResult<GateImage> => ({ ok: false, reason, stats: null })

beforeEach(() => {
  mock.submit.mockReset() // a rejection set by one test must not leak into the next (code review R44)
  mock.resend.mockReset()
  mock.moveThrows = false
  mock.native = null
  mock.back = []
  mock.permission = { granted: true, canAskAgain: true }
  mock.cameraProps = []
  mock.deleted = []
  mock.moved = []
  mock.status.mockResolvedValue({ held: [], consent_current: false, from_field_worker: null })
  mock.consent.mockResolvedValue({ consent_current: true })
  mock.upload.mockResolvedValue({ document_id: '00000000-0000-4000-8000-000000000001', kind: 'pan_card' })
  mock.takePicture.mockResolvedValue({ uri: 'file:///cache/Camera/shot.jpg', width: 3000, height: 4000 })
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

describe('Story 3.16 — the consent screen (AC 2)', () => {
  it('⭐ the box starts UNTICKED and Continue is disabled until it is ticked; Continue records the consent, then the PAN step opens', async () => {
    renderFlow()
    await settle()
    const box = screen.getByRole('checkbox', { name: en['kyc_documents.consent_tick'] })
    expect(box).toHaveAttribute('aria-checked', 'false')
    const cont = screen.getByTestId('identity-documents-consent-continue')
    expect(cont).toBeDisabled()
    fireEvent.click(cont)
    expect(mock.consent).not.toHaveBeenCalled()
    fireEvent.click(box)
    expect(box).toHaveAttribute('aria-checked', 'true')
    expect(cont).not.toBeDisabled()
    fireEvent.click(cont)
    await settle()
    expect(mock.consent).toHaveBeenCalledWith('en')
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.camera_pan']!)
  })

  it('⭐ the screen names what is kept, why, who sees it, for how long, the Aadhaar rule and the alternative — through the real t()', async () => {
    renderFlow()
    await settle()
    for (const k of ['consent_kept', 'consent_why', 'consent_who', 'consent_how_long', 'consent_aadhaar', 'consent_alternative']) {
      expect(screen.getByText(en[`kyc_documents.${k}`]!)).toBeInTheDocument()
    }
  })

  it('⭐ O1 — the alternative button opens the typed-in step for anyone', async () => {
    const onUseTypedRoute = vi.fn()
    renderFlow('en', { onUseTypedRoute })
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-consent-alternative'))
    expect(onUseTypedRoute).toHaveBeenCalledTimes(1)
    expect(mock.consent).not.toHaveBeenCalled()
  })

  it('the Hindi words resolve (the corrected alternative line included)', async () => {
    renderFlow('hi')
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(hi['kyc_documents.consent_title']!)
    expect(screen.getByRole('button', { name: hi['kyc_documents.consent_alternative_link'] })).toBeInTheDocument()
  })

  it('⭐ RESUME — a current consent and a held PAN skip straight to the Aadhaar step', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card'], consent_current: true, from_field_worker: null })
    renderFlow()
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.camera_aadhaar']!)
  })
})

describe('Story 3.16 — the capture step (AC 3, AC 4, AC 5)', () => {
  it('⭐ AC 5 — the upload carries ONE form field `file` and the kind; the file is deleted after the 2xx; screenshots are blocked', async () => {
    const { onUploaded } = renderCapture({ gated: false, kind: 'pan_card' })
    expect(mock.preventCapture).toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(mock.takePicture).toHaveBeenCalledWith(PICTURE_OPTIONS)
    expect(PICTURE_OPTIONS).toEqual({ quality: 0.8, exif: false, skipProcessing: false, shutterSound: true })
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    const [form, kind, key] = mock.upload.mock.calls[0] as [FormData, string, string]
    expect([...form.keys()]).toEqual(['file'])
    expect(kind).toBe('pan_card')
    expect(typeof key).toBe('string')
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
    expect(onUploaded).toHaveBeenCalledWith('pan_card')
  })

  it('⭐ AC 4 — a gate refusal shows its line as ONE alert, deletes the raw still, and is spoken EACH time it is set', async () => {
    const gate = vi.fn().mockResolvedValue(refused('no_qr'))
    renderCapture({ gate })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.refused_no_qr']!)
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
    expect(mock.upload).not.toHaveBeenCalled()
    const spokenBefore = mock.announce.mock.calls.length
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(mock.announce.mock.calls.length).toBeGreaterThan(spokenBefore) // the same words, spoken again
  })

  it('⭐ AC 4 — a pass shows EXACTLY the blanked image that will be sent; the raw still is deleted at once; Use sends the blanked file', async () => {
    const gate = vi.fn().mockResolvedValue(passed('file:///cache/identity-documents/out-blanked.jpg'))
    renderCapture({ gate })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(gate).toHaveBeenCalledWith('file:///cache/identity-documents/shot.jpg')
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
    expect(screen.getByText(en['kyc_documents.preview_aadhaar_blanked']!)).toBeInTheDocument()
    expect(document.querySelector('img')).toHaveAttribute('src', 'file:///cache/identity-documents/out-blanked.jpg')
    // jsdom's FormData stringifies a React Native file descriptor — read what was APPENDED instead.
    const append = vi.spyOn(FormData.prototype, 'append')
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(append).toHaveBeenCalledTimes(1)
    expect(append.mock.calls[0]![0]).toBe('file')
    expect(append.mock.calls[0]![1]).toEqual({ uri: 'file:///cache/identity-documents/out-blanked.jpg', name: 'photo.jpg', type: 'image/jpeg' })
    append.mockRestore()
  })

  it('⭐ device pass 2026-11-30 (AC 16) — a refusal is SPOKEN ONCE each time it is set: one announcement, ⛔ a live region on its line (TalkBack read it twice: the announcement, then "… Alert")', async () => {
    const gate = vi.fn().mockResolvedValue(refused('unreadable'))
    renderCapture({ gate })
    const before = mock.announce.mock.calls.filter((c) => c[0] === en['kyc_documents.refused_unreadable']).length
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(mock.announce.mock.calls.filter((c) => c[0] === en['kyc_documents.refused_unreadable']).length - before).toBe(1)
    expect(screen.getByRole('alert')).not.toHaveAttribute('aria-live')
  })

  it('every refusal reason has its own approved line', async () => {
    for (const [reason, key] of [
      ['unreadable', 'kyc_documents.refused_unreadable'],
      ['check_failed', 'kyc_documents.refused_check_failed'],
    ] as const) {
      const gate = vi.fn().mockResolvedValue(refused(reason))
      renderCapture({ gate })
      fireEvent.click(screen.getByTestId('identity-documents-take'))
      await settle()
      expect(screen.getByRole('alert')).toHaveTextContent(en[key]!)
      cleanup()
    }
  })

  it('a failed upload shows the upload line and KEEPS the file; a retry uses the SAME Idempotency-Key; Retake deletes and mints a new one', async () => {
    mock.upload.mockRejectedValueOnce(new Error('network'))
    renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.upload_failed']!)
    expect(mock.deleted).toEqual([])
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    const keys = mock.upload.mock.calls.map((c) => c[2])
    expect(keys[0]).toBe(keys[1])
  })

  it('Retake deletes the shown file; leaving the step deletes every file it made (I2)', async () => {
    const { unmount } = renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-retake'))
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    mock.deleted = []
    unmount()
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
  })

  it('⭐ the selfie uses the FRONT camera with mirror={false}', () => {
    renderCapture({ gated: false, kind: 'selfie', facing: 'front' })
    const cam = screen.getByTestId('camera')
    expect(cam).toHaveAttribute('data-facing', 'front')
    expect(cam).toHaveAttribute('data-mirror', 'false')
  })

  it('⭐ device pass 2026-11-30 — the camera is asked for ONCE per visit: a first "Don’t allow" shows the line and "Open settings" — ⛔ an immediate second ask (Android’s "don’t ask again")', () => {
    mock.permission = { granted: false, canAskAgain: true, status: 'undetermined' }
    const { rerender } = renderCapture({ gated: false, kind: 'pan_card' })
    expect(mock.requestPermission).toHaveBeenCalledTimes(1)
    // the person answers "Don’t allow" — Android still lets the app ask again
    mock.permission = { granted: false, canAskAgain: true, status: 'denied' }
    rerender(
      createElement(
        LocaleProvider,
        { initialLocale: 'en' },
        createElement(CaptureStep, { kind: 'pan_card', guidanceKey: 'kyc_documents.camera_aadhaar', facing: 'back', gated: false, upload: mock.upload, onUploaded: vi.fn() }),
      ),
    )
    expect(mock.requestPermission).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.camera_denied']!)
    expect(screen.getByRole('button', { name: en['kyc_documents.camera_open_settings'] })).toBeInTheDocument()
  })

  it('⭐ device pass 2026-11-30 — back from Settings the permission is READ again (⛔ stuck on the denied line after allowing it there)', () => {
    mock.permission = { granted: false, canAskAgain: false, status: 'denied' }
    renderCapture({ gated: false, kind: 'pan_card' })
    expect(mock.getPermission).not.toHaveBeenCalled()
    act(() => {
      for (const fn of [...mock.appState]) fn('active')
    })
    expect(mock.getPermission).toHaveBeenCalledTimes(1)
    act(() => {
      for (const fn of [...mock.appState]) fn('background')
    })
    expect(mock.getPermission).toHaveBeenCalledTimes(1)
  })

  it('⭐ a denied camera shows the line and an "Open settings" button — ⛔ a dead end', () => {
    mock.permission = { granted: false, canAskAgain: false }
    renderCapture({ gated: false, kind: 'pan_card' })
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.camera_denied']!)
    fireEvent.click(screen.getByRole('button', { name: en['kyc_documents.camera_open_settings'] }))
    expect(mock.openSettings).toHaveBeenCalledTimes(1)
  })
})

describe('Story 3.16 — accessibility (AC 16)', () => {
  it('⭐ each step has ONE header, spoken once on arrival; the buttons are ≥ 48 dp and wrap (`noTextWrap` + own Text)', async () => {
    renderFlow()
    await settle()
    expect(screen.getAllByRole('heading')).toHaveLength(1)
    expect(mock.announce.mock.calls.filter((c) => String(c[0]).includes(en['kyc_documents.consent_title']!))).toHaveLength(1)
    for (const id of ['identity-documents-consent-continue', 'identity-documents-consent-alternative']) {
      const b = screen.getByTestId(id)
      expect(Number(b.getAttribute('data-minh'))).toBeGreaterThanOrEqual(48)
      expect(b).toHaveAttribute('data-height', 'auto')
      expect(b).toHaveAttribute('data-notextwrap', 'true')
    }
  })

  it('the capture step’s header is its guidance line; Take / Use / Retake are labelled buttons ≥ 48 dp', async () => {
    renderCapture({ gated: false, kind: 'pan_card' })
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.camera_aadhaar']!)
    const take = screen.getByTestId('identity-documents-take')
    expect(take).toHaveAttribute('aria-label', en['kyc_documents.camera_take'])
    expect(Number(take.getAttribute('data-minh'))).toBeGreaterThanOrEqual(48)
    fireEvent.click(take)
    await settle()
    expect(screen.getByTestId('identity-documents-use')).toHaveAttribute('aria-label', en['kyc_documents.camera_use'])
    expect(screen.getByTestId('identity-documents-retake')).toHaveAttribute('aria-label', en['kyc_documents.camera_retake'])
  })

  it('the review announces its busy state when Submit is pressed', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    let release: () => void = () => undefined
    mock.submit.mockImplementation(() => new Promise<void>((r) => { release = r }))
    renderFlow()
    await settle()
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    fireEvent.change(screen.getByLabelText(en['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.review_title']!)
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(mock.announce.mock.calls.some((c) => String(c[0]).includes(en['kyc_documents.review_busy']!))).toBe(true)
    expect(mock.submit).toHaveBeenCalledWith({ name: 'Asha Devi', dob: '1980-01-18' })
    release()
    await settle()
  })
})

// ── Code review R2 — no copy left behind, whenever the step is left ─────────────────────────────────────────────────────────

describe('Story 3.16 — the capture step deletes what it made on EVERY path (R2, I2)', () => {
  it('⭐ the step unmounts while the GATE is running: the late result is deleted — the raw still AND the blanked copy — and no state is set on a gone step', async () => {
    let release: (r: AadhaarGateResult<GateImage>) => void = () => undefined
    const gate = vi.fn(() => new Promise<AadhaarGateResult<GateImage>>((r) => { release = r }))
    const { unmount } = renderCapture({ gate })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(gate).toHaveBeenCalledTimes(1)
    unmount()
    mock.deleted = []
    await act(async () => {
      release(passed('file:///cache/identity-documents/out-blanked.jpg'))
      await Promise.resolve()
    })
    await settle()
    expect(mock.deleted).toContain('file:///cache/identity-documents/out-blanked.jpg')
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
  })

  it('⭐ the step unmounts while the CAMERA is still taking the picture: the late still is deleted and never moved into the flow', async () => {
    let shot: (v: { uri: string }) => void = () => undefined
    mock.takePicture.mockImplementationOnce(() => new Promise((r) => { shot = r }))
    const { unmount } = renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    unmount()
    await act(async () => {
      shot({ uri: 'file:///cache/Camera/late.jpg' })
      await Promise.resolve()
    })
    expect(mock.deleted).toContain('file:///cache/Camera/late.jpg')
    expect(mock.moved).toEqual([])
  })

  it('⭐ the move into the flow THROWS (a full disk): the camera’s own still is deleted in-session, and the person is told to retake', async () => {
    mock.moveThrows = true
    renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(mock.deleted).toContain('file:///cache/Camera/shot.jpg')
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.refused_check_failed']!)
  })

  it('a clean upload deletes the file and does NOT flash the live camera before the parent swaps the step (R10)', async () => {
    const { onUploaded } = renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(onUploaded).toHaveBeenCalledWith('pan_card')
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
    expect(screen.queryByTestId('camera')).toBeNull() // the preview stays until the parent moves on
  })
})

// ── Code review R10 — errors that dead-end or mislead ───────────────────────────────────────────────────────────────────────

describe('Story 3.16 — what the capture step does with each kind of upload failure (R10)', () => {
  const takeAndUse = async () => {
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
  }

  it('⭐ Story 7.23 — not checked just now (503) is ⛔ a retake: the photo stays, and "Use" sends the SAME one under the SAME key', async () => {
    mock.upload.mockRejectedValueOnce(new ApiError(503, 'upload.scanner_unavailable', 'x'))
    renderCapture({ gated: false, kind: 'pan_card' })
    await takeAndUse()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.upload_failed']!)
    expect(screen.getByTestId('identity-documents-retake')).not.toBeDisabled()
    expect(mock.deleted).not.toContain('file:///cache/identity-documents/shot.jpg')
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    const keys = mock.upload.mock.calls.map((c) => c[2])
    expect(keys).toHaveLength(2)
    expect(keys[0]).toBe(keys[1])
  })

  it.each([
    [415, 'kyc_documents.unsupported_type'],
    [400, 'kyc_documents.refused'], // Story 7.23 — by the safety scan
  ])('⭐ a refusal the SAME photo can never mend (%i %s) goes back to the camera with the retake line and a NEW key — ⛔ "check your connection" beside a retry that will fail again', async (status, code) => {
    mock.upload.mockRejectedValueOnce(new ApiError(status, code, 'x'))
    renderCapture({ gated: false, kind: 'pan_card' })
    await takeAndUse()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.refused_check_failed']!)
    expect(screen.getByTestId('camera')).toBeInTheDocument()
    expect(mock.deleted).toContain('file:///cache/identity-documents/shot.jpg')
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    const keys = mock.upload.mock.calls.map((c) => c[2])
    expect(keys[0]).not.toBe(keys[1]) // the second try is a NEW request, ⛔ a replay of the refused one
  })

  it('⭐ "still in progress" is no answer about the photo: Retake stays locked (Story 13.9a)', async () => {
    mock.upload.mockRejectedValueOnce(new ApiError(409, 'kyc_documents.idempotency_in_progress', 'x'))
    renderCapture({ gated: false, kind: 'pan_card' })
    await takeAndUse()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByTestId('identity-documents-retake')).toBeDisabled()
  })

  it('⭐ `consent_required` hands the person back to the consent step; `kyc.not_pending` says they are already past this one — neither shows a try-again line', async () => {
    mock.upload.mockRejectedValueOnce(new ApiError(409, 'kyc_documents.consent_required', 'x'))
    const consentRequired = vi.fn()
    const { unmount } = renderCapture({ gated: false, kind: 'pan_card', onConsentRequired: consentRequired })
    await takeAndUse()
    expect(consentRequired).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
    unmount()
    mock.upload.mockRejectedValueOnce(new ApiError(409, 'kyc.not_pending', 'x'))
    const notPending = vi.fn()
    renderCapture({ gated: false, kind: 'pan_card', onNotPending: notPending })
    await takeAndUse()
    expect(notPending).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a refusal from an EARLIER try is not shown beside the NEXT photo once it passes (⛔ a retake alert beside an accepted preview)', async () => {
    const gate = vi.fn().mockResolvedValueOnce(refused('no_qr')).mockResolvedValueOnce(passed('file:///cache/identity-documents/out-blanked.jpg'))
    renderCapture({ gate })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.refused_no_qr']!)
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getByTestId('identity-documents-use')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('Story 3.16 — the documents flow’s own failures (R10)', () => {
  const toReview = async (callbacks: { onSubmitted?: () => void } = {}) => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    renderFlow('en', callbacks)
    await settle()
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    fireEvent.change(screen.getByLabelText(en['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
  }

  it('⭐ a status read that FAILS is retried before it is believed — ⛔ starting over at the consent on a dropped connection (and re-photographing what the server holds)', async () => {
    mock.status.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ held: ['pan_card'], consent_current: true, from_field_worker: null })
    renderFlow()
    await settle()
    await settle()
    expect(mock.status).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.camera_aadhaar']!) // PAN held → the Aadhaar step
  })

  it('only after EVERY retry fails does it fall back to the consent', async () => {
    mock.status.mockRejectedValue(new Error('offline'))
    renderFlow()
    await settle()
    await settle()
    await settle()
    expect(mock.status).toHaveBeenCalledTimes(3)
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.consent_title']!)
  })

  it('⭐ a Submit that committed but lost its answer retries into 409 `kyc.not_pending` — that IS success (⛔ a "could not be sent" the person can never get past)', async () => {
    const onSubmitted = vi.fn()
    mock.submit.mockRejectedValue(new ApiError(409, 'kyc.not_pending', 'x'))
    await toReview({ onSubmitted })
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(onSubmitted).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('a consent POST answered 409 `kyc.not_pending` also means the person is past this step', async () => {
    const onSubmitted = vi.fn()
    mock.consent.mockRejectedValue(new ApiError(409, 'kyc.not_pending', 'x'))
    renderFlow('en', { onSubmitted })
    await settle()
    fireEvent.click(screen.getByRole('checkbox', { name: en['kyc_documents.consent_tick'] }))
    fireEvent.click(screen.getByTestId('identity-documents-consent-continue'))
    await settle()
    expect(onSubmitted).toHaveBeenCalledTimes(1)
  })

  it('a Submit refused 409 `consent_required` takes the person back to the consent screen', async () => {
    mock.submit.mockRejectedValue(new ApiError(409, 'kyc_documents.consent_required', 'x'))
    await toReview()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.consent_title']!)
  })

  it('⭐ the system back button on the REVIEW goes back to the details the person typed (kept) — ⛔ out of the whole flow', async () => {
    await toReview()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.review_title']!)
    expect(mock.back).toHaveLength(1)
    let handled = false
    act(() => {
      handled = mock.back[0]!()
    })
    expect(handled).toBe(true)
    await settle()
    expect(screen.getByLabelText(en['kyc.manual_name']!)).toHaveValue('Asha Devi')
    expect(screen.getByLabelText(en['kyc.manual_dob']!)).toHaveValue('1980-01-18')
    expect(mock.back).toHaveLength(0) // the handler is only on the review
  })

  // Story 13.9, code review — what a field worker typed goes with the draft; only what the person typed stays.
  it('the filled-in text goes while the review is open: the person’s edit stays, the emptied field is asked for again', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    const flow = (initialDetails?: { name: string; dob: string; note: ReactNode }) =>
      createElement(LocaleProvider, { initialLocale: 'en' } as never, createElement(IdentityDocumentsFlow, { onUseTypedRoute: vi.fn(), onSubmitted: vi.fn(), api: api() as never, statusRetryDelaysMs: [0, 0], initialDetails }))
    const view = render(flow({ name: 'Sunita Devi', dob: '05-04-1980', note: null }))
    await settle()
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Sunita Kumari' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.review_title']!)
    view.rerender(flow(undefined))
    await settle()
    expect(screen.getByLabelText(en['kyc.manual_name']!)).toHaveValue('Sunita Kumari')
    expect(screen.getByLabelText(en['kyc.manual_dob']!)).toHaveValue('')
    expect(mock.submit).not.toHaveBeenCalled()
  })

  it('a stale details problem is cleared when the person edits the field it was about', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    renderFlow()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-details-continue')) // nothing typed
    await settle()
    expect(screen.getAllByRole('alert').length).toBeGreaterThan(0)
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

// ── Code review D1 (option A) / R26 — a way out of every dead end ───────────────────────────────────────────────────────────

describe('Story 3.16 — the typed-in route is one tap away from the dead ends (D1, R26)', () => {
  it('⭐ the camera-denied screen offers the consent screen’s approved link — ⛔ a new word; without the prop there is none', () => {
    mock.permission = { granted: false, canAskAgain: false }
    const out = vi.fn()
    const { unmount } = renderCapture({ gated: false, kind: 'pan_card', onUseTypedRoute: out })
    fireEvent.click(screen.getByRole('button', { name: en['kyc_documents.consent_alternative_link'] }))
    expect(out).toHaveBeenCalledTimes(1)
    unmount()
    renderCapture({ gated: false, kind: 'pan_card' })
    expect(screen.queryByRole('button', { name: en['kyc_documents.consent_alternative_link'] })).toBeNull()
  })

  it('⭐ after a gate refusal the typed-in route is offered (in BOTH languages); before any refusal it is not', async () => {
    const gate = vi.fn().mockResolvedValue(refused('no_qr'))
    const out = vi.fn()
    renderCapture({ gate, onUseTypedRoute: out })
    expect(screen.queryByTestId('identity-documents-capture-alternative')).toBeNull()
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    const link = screen.getByTestId('identity-documents-capture-alternative')
    expect(link).toHaveAttribute('aria-label', en['kyc_documents.consent_alternative_link'])
    expect(en['kyc_documents.consent_alternative_link']).not.toBe(hi['kyc_documents.consent_alternative_link']) // two real catalogs, ⛔ a transcribed stub
    fireEvent.click(link)
    expect(out).toHaveBeenCalledTimes(1)
  })

  it('⭐ R44 — … and in HINDI: the link after a gate refusal carries the approved Hindi words', async () => {
    renderCapture({ gate: vi.fn().mockResolvedValue(refused('no_qr')), onUseTypedRoute: vi.fn(), locale: 'hi' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getByTestId('identity-documents-capture-alternative')).toHaveAttribute('aria-label', hi['kyc_documents.consent_alternative_link'])
  })

  it('the flow wires its own `onUseTypedRoute` into the capture steps', async () => {
    mock.status.mockResolvedValue({ held: [], consent_current: true, from_field_worker: null })
    mock.permission = { granted: false, canAskAgain: false }
    const out = vi.fn()
    renderFlow('en', { onUseTypedRoute: out })
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-capture-alternative'))
    expect(out).toHaveBeenCalledTimes(1)
  })
})

// ── Code review R9 — announcements and labels ───────────────────────────────────────────────────────────────────────────────

describe('Story 3.16 — announcements and labels (R9, family 13)', () => {
  it('⭐ the camera-denied state is SPOKEN once on arrival (the alert role alone is not spoken) — and carries no live region', () => {
    mock.permission = { granted: false, canAskAgain: false }
    renderCapture({ gated: false, kind: 'pan_card' })
    expect(spoken(en['kyc_documents.camera_denied']!)).toBe(1)
    expect(screen.getByRole('alert')).not.toHaveAttribute('aria-live') // the device-verified pattern: announce + role, ⛔ a live region
  })

  it('⭐ an accepted Aadhaar preview is SPOKEN (the approved "check the photo" line); an ungated preview speaks its own heading again; the picture is labelled', async () => {
    const gate = vi.fn().mockResolvedValue(passed('file:///cache/identity-documents/out-blanked.jpg'))
    const { unmount } = renderCapture({ gate })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(spoken(en['kyc_documents.preview_aadhaar_blanked']!)).toBe(1)
    expect(document.querySelector('img')).toHaveAttribute('aria-label', en['kyc_documents.camera_aadhaar'])
    unmount()
    mock.announce.mockClear()
    renderCapture({ gated: false, kind: 'pan_card' })
    expect(spoken(en['kyc_documents.camera_aadhaar']!)).toBe(1) // arrival
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(spoken(en['kyc_documents.camera_aadhaar']!)).toBe(2) // + the preview
  })

  it('⭐ a failed Submit is SPOKEN once (it had the alert role and no announcement) and keeps its alert role', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    mock.submit.mockRejectedValue(new Error('offline'))
    renderFlow()
    await settle()
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    fireEvent.change(screen.getByLabelText(en['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.upload_failed']!)
    expect(spoken(en['kyc_documents.upload_failed']!)).toBe(1)
  })

  it('⭐ R54 — an upload that is OUT is SPOKEN once with the approved "sending…" line (a Submit already says it): ⛔ silence while it is out, ⛔ the line before the press', async () => {
    mock.upload.mockImplementation(() => new Promise(() => undefined)) // never answers — the upload stays out
    renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(spoken(en['kyc_documents.review_busy']!)).toBe(0) // nothing is out yet
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(spoken(en['kyc_documents.review_busy']!)).toBe(1)
    await settle()
    expect(spoken(en['kyc_documents.review_busy']!)).toBe(1) // ONE speech per press, ⛔ one per render
  })

  it('⭐ EVERY button of the flow — on every step, with or without a testID — is an explicit accessibility element whose label WRAPS (`accessible`, `noTextWrap`, ≥ 48 dp) (code review R44, C10: the old leg looked at Take alone, then only at buttons with a testID)', async () => {
    const check = (where: string): number => {
      // every button, ⛔ filtered by testID (the camera-denied "Open settings" has none); the consent tick is a Pressable checkbox, not a BigButton
      const buttons = screen.getAllByRole('button').filter((b) => b.getAttribute('data-testid') !== 'identity-documents-consent-tick')
      for (const b of buttons) {
        const id = b.getAttribute('data-testid') ?? b.getAttribute('aria-label')
        expect(b, `${where}: ${id}`).toHaveAttribute('data-accessible', 'true')
        expect(b, `${where}: ${id}`).toHaveAttribute('data-notextwrap', 'true')
        expect(Number(b.getAttribute('data-minh')), `${where}: ${id}`).toBeGreaterThanOrEqual(48)
      }
      return buttons.length
    }
    mock.permission = { granted: false, canAskAgain: false }
    renderCapture({ gated: false, kind: 'pan_card', onUseTypedRoute: vi.fn() })
    expect(check('camera denied')).toBe(2) // "Open settings" (no testID) and the typed-in link
    cleanup()
    mock.permission = { granted: true, canAskAgain: true }
    mock.upload.mockRejectedValueOnce(new Error('network'))
    renderCapture({ gated: false, kind: 'pan_card', onUseTypedRoute: vi.fn() })
    expect(check('camera')).toBeGreaterThanOrEqual(1)
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(check('preview')).toBeGreaterThanOrEqual(2)
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(check('preview with a failure')).toBeGreaterThanOrEqual(3) // use, retake and the typed-in link
    cleanup()
    mock.status.mockResolvedValue({ held: [], consent_current: false, from_field_worker: null })
    renderFlow()
    await settle()
    expect(check('consent')).toBeGreaterThanOrEqual(2)
    cleanup()
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    mock.submit.mockRejectedValue(new Error('network'))
    renderFlow('en', { onUseTypedRoute: vi.fn() })
    await settle()
    expect(check('details')).toBeGreaterThanOrEqual(1)
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    fireEvent.change(screen.getByLabelText(en['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(check('review with a failure')).toBeGreaterThanOrEqual(2)
  })
})

describe('Story 3.16 — the same legs in HINDI, and the date field’s limit (R9, R10)', () => {
  it('⭐ (hi) the camera-denied line is spoken once, the preview is spoken, and the typed-in exit carries the approved Hindi words', async () => {
    mock.permission = { granted: false, canAskAgain: false }
    const { unmount } = renderCapture({ gated: false, kind: 'pan_card', locale: 'hi', onUseTypedRoute: vi.fn() })
    expect(spoken(hi['kyc_documents.camera_denied']!)).toBe(1)
    expect(screen.getByRole('alert')).toHaveTextContent(hi['kyc_documents.camera_denied']!)
    expect(screen.getByTestId('identity-documents-capture-alternative')).toHaveAttribute('aria-label', hi['kyc_documents.consent_alternative_link'])
    unmount()
    mock.permission = { granted: true, canAskAgain: true }
    mock.announce.mockClear()
    const gate = vi.fn().mockResolvedValue(passed('file:///cache/identity-documents/out-blanked.jpg'))
    renderCapture({ gate, locale: 'hi' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(spoken(hi['kyc_documents.preview_aadhaar_blanked']!)).toBe(1)
  })

  it('⭐ the date field stops at 40 characters — the server’s limit (⛔ a 400 the person cannot read)', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    renderFlow()
    await settle()
    expect(screen.getByLabelText(en['kyc.manual_dob']!)).toHaveAttribute('maxlength', '40')
  })
})

// ── The client patch review's findings (F1, F2, F3, F5) ──────────────────────────────────────────────────────────────────

describe('Story 3.16 — patch review of the client fixes', () => {
  it('⭐ F1 — a FAILED upload speaks its failure line and ⛔ the preview line again (the return to the preview is not a photo taken)', async () => {
    mock.upload.mockRejectedValueOnce(new Error('network'))
    renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(spoken(en['kyc_documents.camera_aadhaar']!)).toBe(2) // arrival + the preview of the photo just taken
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(spoken(en['kyc_documents.upload_failed']!)).toBe(1)
    expect(spoken(en['kyc_documents.camera_aadhaar']!)).toBe(2) // still 2 — ⛔ "Check the photo…" straight after the failure
    // a NEW photo after a retake IS spoken again
    fireEvent.click(screen.getByTestId('identity-documents-retake'))
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(spoken(en['kyc_documents.camera_aadhaar']!)).toBe(3)
  })

  it('⭐ F2 — a blanked copy the gate REFUSED is deleted by the gate AND, independently, by the step’s own cleanup (every output path the gate was handed is tracked)', async () => {
    const text = (rows: string[]) => ({
      width: 2000,
      height: 1500,
      lines: rows.map((t, i) => ({ text: t, elements: t.split(' ').map((w, k) => ({ text: w, frame: { x: 100 + k * 120, y: 200 + i * 60, width: w.length * 22, height: 40 }, cornerPoints: null })) })),
    })
    mock.native = {
      imageSize: async () => ({ width: 2000, height: 1500 }),
      recognizeText: vi.fn(async (uri: string) => {
        if (uri.endsWith('out-blanked.jpg')) throw new Error('ml kit failed on the second read') // the check of the blanked copy FAILS
        return text(['Sunita Devi', '0063 5263 7977'])
      }),
      detectBarcodes: async () => ({ width: 2000, height: 1500, hits: [{ kind: 'qr', frame: { x: 1500, y: 400, width: 300, height: 300 }, cornerPoints: null }] }),
      blank: async () => ({ uri: 'file:///cache/identity-documents/out-blanked.jpg', width: 2000, height: 1500 }),
    }
    const { unmount } = renderCapture({ gated: true }) // ⛔ the `gate` seam: the REAL orchestrator over the fake native module
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.refused_check_failed']!)
    const blanked = 'file:///cache/identity-documents/out-blanked.jpg'
    expect(mock.deleted.filter((u) => u === blanked)).toHaveLength(1) // the GATE's discard
    mock.deleted = []
    unmount()
    expect(mock.deleted).toContain(blanked) // the STEP's cleanup — a second, independent line (the gate's delete swallows its errors)
  })

  it('⭐ F3 — the review rows say which field they are (the approved field names), ⛔ a bare name and date', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    renderFlow()
    await settle()
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    fireEvent.change(screen.getByLabelText(en['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
    expect(screen.getByLabelText(`${en['kyc.manual_name']}: Asha Devi`)).toHaveTextContent('Asha Devi')
    expect(screen.getByLabelText(`${en['kyc.manual_dob']}: 1980-01-18`)).toHaveTextContent('1980-01-18')
  })

  it('⭐ F5 — Back is swallowed while a Submit is in flight (⛔ a second Submit with a corrected name that the first would beat); it works once the answer is in', async () => {
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null })
    let answer: (e?: unknown) => void = () => undefined
    mock.submit.mockImplementation(() => new Promise<void>((resolve, reject) => { answer = (e) => (e === undefined ? resolve() : reject(e)) }))
    renderFlow()
    await settle()
    fireEvent.change(screen.getByLabelText(en['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    fireEvent.change(screen.getByLabelText(en['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    let handled = false
    act(() => {
      handled = mock.back[0]!()
    })
    expect(handled).toBe(true)
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.review_title']!) // still the review — ⛔ the details
    await act(async () => answer(new Error('offline')))
    await settle()
    act(() => {
      handled = mock.back[0]!()
    })
    await settle()
    expect(screen.getByLabelText(en['kyc.manual_name']!)).toHaveValue('Asha Devi') // now Back goes to the details
  })

  it('⭐ Story 7.23 (F16) — the flow gives a photo the upload limit, ⛔ the 15 s of an ordinary call: a refusal of the safety scan that comes late is still shown', async () => {
    mock.status.mockResolvedValue({ held: [], consent_current: true, from_field_worker: null })
    mock.upload.mockImplementationOnce(() => new Promise((_resolve, reject) => setTimeout(() => reject(new ApiError(400, 'kyc_documents.refused', 'x')), 450)))
    renderFlow()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400)) // past an ordinary call's limit: nothing is given up
    })
    expect(screen.queryByRole('alert')).toBeNull()
    await act(async () => {
      await new Promise((r) => setTimeout(r, 120))
    })
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.refused_check_failed']!)
    expect(screen.getByTestId('camera')).toBeInTheDocument()
  })

  it('a status read answered with a 4xx the server MEANT is not retried — straight to the consent', async () => {
    mock.status.mockRejectedValue(new ApiError(403, 'auth.forbidden', 'x'))
    renderFlow()
    await settle()
    await settle()
    expect(mock.status).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.consent_title']!)
  })
})

// ── Round 2 (code review R32, R36, R37, R38, R44, R52) ─────────────────────────────────────────────────────────────────────

describe('Story 3.16 — round 2 of the review: the capture and review steps', () => {
  const HELD_ALL = { held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null }
  const cat = { en, hi } as const
  /** The flow, held photos and a consent in place, typed details in, standing on the REVIEW step. */
  async function toReview(locale: 'en' | 'hi' = 'en', props: { onUseTypedRoute?: () => void; onSubmitted?: () => void } = {}) {
    mock.status.mockResolvedValue(HELD_ALL)
    renderFlow(locale, props)
    await settle()
    fireEvent.change(screen.getByLabelText(cat[locale]['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
    fireEvent.change(screen.getByLabelText(cat[locale]['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
    fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
    await settle()
  }

  it('⭐ R32 — a refusal that is STANDING after a permanent upload refusal is gone from the next PAN preview (⛔ a retake alert beside an accepted photo)', async () => {
    mock.upload.mockRejectedValueOnce(new ApiError(415, 'kyc_documents.unsupported_type', 'x'))
    renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.refused_check_failed']!) // back at the camera, the line standing
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getByTestId('identity-documents-use')).toBeInTheDocument() // the new photo's preview
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('⭐ R37 — Retake is DISABLED while an upload is out (⛔ an enabled button that answers nothing)', async () => {
    mock.upload.mockImplementation(() => new Promise(() => undefined))
    renderCapture({ gated: false, kind: 'pan_card' })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    expect(screen.getByTestId('identity-documents-retake')).not.toBeDisabled()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(screen.getByTestId('identity-documents-retake')).toBeDisabled()
  })

  it('⭐ R37 — a status read answered `kyc.not_pending` (already past this step) is SUCCESS: `onSubmitted`, ⛔ the consent to tick again', async () => {
    mock.status.mockRejectedValue(new ApiError(409, 'kyc.not_pending', 'x'))
    const onSubmitted = vi.fn()
    renderFlow('en', { onSubmitted })
    await settle()
    await settle()
    expect(onSubmitted).toHaveBeenCalledTimes(1)
    expect(screen.queryByTestId('identity-documents-consent-tick')).toBeNull()
    expect(mock.status).toHaveBeenCalledTimes(1) // a 4xx the server meant is not retried
  })

  it('⭐ R36 / C1 — a Submit that NEVER answers is bounded, and after the limit its outcome is UNKNOWN: Back stays put (⛔ a corrected name that loses to the slow first request), the SAME details are retried, and any server answer frees Back', async () => {
    mock.submit.mockImplementation(() => new Promise(() => undefined))
    await toReview()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    let handled = false
    act(() => {
      handled = mock.back[0]!()
    })
    expect(handled).toBe(true)
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.review_title']!) // still the review while the call is out
    await act(async () => {
      await new Promise((r) => setTimeout(r, 450)) // past the (short) test timeout
    })
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.upload_failed']!)
    act(() => {
      mock.back[0]!()
    })
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.review_title']!) // C1: ⛔ the details — the outcome is unknown
    mock.submit.mockRejectedValueOnce(new ApiError(500, 'internal.error', 'x')) // the retry of the SAME details: the server answers
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    act(() => {
      mock.back[0]!()
    })
    await settle()
    expect(screen.getByLabelText(en['kyc.manual_name']!)).toHaveValue('Asha Devi') // an answer settled it: Back works again
  })

  it('⭐ C2 — the typed-in link under a failed Submit is GONE while the next Submit is out (⛔ a route change mid-Submit), and the stale failure line with it', async () => {
    mock.submit.mockRejectedValueOnce(new Error('network'))
    mock.submit.mockImplementationOnce(() => new Promise(() => undefined))
    await toReview('en', { onUseTypedRoute: vi.fn() })
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(screen.getByTestId('identity-documents-review-alternative')).toBeInTheDocument()
    fireEvent.click(screen.getByTestId('identity-documents-submit')) // the second try, never answered
    await settle()
    expect(screen.queryByTestId('identity-documents-review-alternative')).toBeNull()
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('⭐ C4 — an upload that NEVER answers is bounded: after the limit Use retries the SAME photo, the typed-in link shows, and Retake stays disabled until the server has answered (⛔ a retaken photo the slow first one overwrites)', async () => {
    mock.upload.mockImplementation(() => new Promise(() => undefined))
    renderCapture({ gated: false, kind: 'pan_card', onUseTypedRoute: vi.fn() })
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(screen.getByTestId('identity-documents-retake')).toBeDisabled() // out
    await act(async () => {
      await new Promise((r) => setTimeout(r, 450))
    })
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.upload_failed']!)
    expect(screen.getByTestId('identity-documents-capture-alternative')).toBeInTheDocument()
    expect(screen.getByTestId('identity-documents-use')).not.toBeDisabled()
    expect(screen.getByTestId('identity-documents-retake')).toBeDisabled() // the outcome is UNKNOWN: ⛔ a different photo
    mock.upload.mockRejectedValueOnce(new Error('network')) // the retry (same photo, same key) is answered — an answer settles it
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(screen.getByTestId('identity-documents-retake')).not.toBeDisabled()
    expect(mock.upload.mock.calls[0]![2]).toBe(mock.upload.mock.calls[1]![2]) // the SAME idempotency key
  })

  for (const locale of ['en', 'hi'] as const) {
    it(`⭐ R44 (${locale}) — the Details and the Review steps are each SPOKEN on arrival, once; the Details problems are spoken`, async () => {
      mock.status.mockResolvedValue(HELD_ALL)
      renderFlow(locale)
      await settle()
      expect(spoken(cat[locale]['kyc.title']!)).toBe(1)
      fireEvent.click(screen.getByTestId('identity-documents-details-continue')) // no name
      await settle()
      expect(spoken(cat[locale]['kyc.manual_name_required']!)).toBeGreaterThan(0)
      fireEvent.change(screen.getByLabelText(cat[locale]['kyc.manual_name']!), { target: { value: 'Asha Devi' } })
      fireEvent.click(screen.getByTestId('identity-documents-details-continue')) // no date
      await settle()
      expect(spoken(cat[locale]['kyc.manual_dob_required']!)).toBe(1)
      fireEvent.change(screen.getByLabelText(cat[locale]['kyc.manual_dob']!), { target: { value: '1980-01-18' } })
      fireEvent.click(screen.getByTestId('identity-documents-details-continue'))
      await settle()
      expect(spoken(cat[locale]['kyc_documents.review_title']!)).toBe(1)
    })

    it(`⭐ R38 (${locale}) — the "English letters" alert is spoken ONCE when it appears, ⛔ on every keystroke while it stays`, async () => {
      mock.status.mockResolvedValue(HELD_ALL)
      renderFlow(locale)
      await settle()
      const name = screen.getByLabelText(cat[locale]['kyc.manual_name']!)
      fireEvent.change(name, { target: { value: 'आशा' } })
      await settle()
      expect(spoken(cat[locale]['kyc.manual_name_english']!)).toBe(1)
      fireEvent.change(name, { target: { value: 'आशा देवी' } })
      await settle()
      expect(spoken(cat[locale]['kyc.manual_name_english']!)).toBe(1) // the state did not change: nothing more is said
      fireEvent.change(name, { target: { value: 'Asha' } })
      fireEvent.change(name, { target: { value: 'आशा' } }) // gone, then back: a NEW appearance
      await settle()
      expect(spoken(cat[locale]['kyc.manual_name_english']!)).toBe(2)
    })

    it(`⭐ R52 (${locale}) — after a failed UPLOAD the typed-in route is offered on the preview (the approved words); not before any failure`, async () => {
      mock.upload.mockRejectedValueOnce(new Error('network'))
      const out = vi.fn()
      renderCapture({ gated: false, kind: 'pan_card', onUseTypedRoute: out, locale })
      fireEvent.click(screen.getByTestId('identity-documents-take'))
      await settle()
      expect(screen.queryByTestId('identity-documents-capture-alternative')).toBeNull() // a fresh preview: no failure, no link
      fireEvent.click(screen.getByTestId('identity-documents-use'))
      await settle()
      const link = screen.getByTestId('identity-documents-capture-alternative')
      expect(link).toHaveAttribute('aria-label', cat[locale]['kyc_documents.consent_alternative_link'])
      fireEvent.click(link)
      expect(out).toHaveBeenCalledTimes(1)
    })

    it(`⭐ R52 (${locale}) — after a failed SUBMIT the typed-in route is offered on the review (the approved words); not before`, async () => {
      mock.submit.mockRejectedValue(new Error('network'))
      const out = vi.fn()
      await toReview(locale, { onUseTypedRoute: out })
      expect(screen.queryByTestId('identity-documents-review-alternative')).toBeNull()
      fireEvent.click(screen.getByTestId('identity-documents-submit'))
      await settle()
      const link = screen.getByTestId('identity-documents-review-alternative')
      expect(link).toHaveAttribute('aria-label', cat[locale]['kyc_documents.consent_alternative_link'])
      fireEvent.click(link)
      expect(out).toHaveBeenCalledTimes(1)
    })
  }
})

// ── Story 3.16a (DL11; AC 12) — `mode="resend"`: a joined member sends the photos again ───────────────────────────────────────

function renderResend(locale: 'en' | 'hi' = 'en', props: { onUseTypedRoute?: () => void } = {}) {
  const onLeave = vi.fn()
  const utils = render(
    createElement(
      LocaleProvider,
      { initialLocale: locale },
      createElement(IdentityDocumentsFlow, { mode: 'resend', onLeave, api: api() as never, statusRetryDelaysMs: [0, 0], ...props }),
    ),
  )
  return { ...utils, onLeave }
}
const ALL_HELD = { held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true, from_field_worker: null }

describe('Story 3.16a — the photos flow in `mode="resend"` (DL11)', () => {
  it('⭐ nextStep: the review follows the last capture in a re-send, the details in signup (⛔ details step anywhere in a re-send)', () => {
    expect(nextStep(['pan_card', 'aadhaar_masked', 'selfie'], 'resend')).toBe('review')
    expect(nextStep(['pan_card', 'aadhaar_masked', 'selfie'])).toBe('details')
    expect(nextStep(['pan_card'], 'resend')).toBe('aadhaar_masked')
  })

  for (const locale of ['en', 'hi'] as const) {
    it(`⭐ [${locale}] RESUME with every photo held opens the REVIEW: ⛔ name or date rows, the RULED Submit label, ⛔ the typed-in link`, async () => {
      mock.status.mockResolvedValue(ALL_HELD)
      renderResend(locale)
      await settle()
      const cat = locale === 'en' ? en : hi
      expect(screen.getByRole('heading')).toHaveTextContent(cat['kyc_documents.review_title']!)
      expect(screen.queryByLabelText(new RegExp(`^${cat['kyc.manual_name']!}`))).toBeNull()
      expect(screen.queryByLabelText(new RegExp(`^${cat['kyc.manual_dob']!}`))).toBeNull()
      expect(screen.getByTestId('identity-documents-submit')).toHaveTextContent(cat['kyc_documents.resend_submit']!)
      expect(screen.queryByText(cat['kyc.manual_submit']!)).toBeNull()
      expect(screen.queryByText(cat['kyc_documents.consent_alternative_link']!)).toBeNull()
    })
  }

  it('⭐ the consent screen WITHOUT the typed-in alternative (⛔ its line, ⛔ its button) — every other line as built', async () => {
    renderResend()
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.consent_title']!)
    for (const k of ['consent_kept', 'consent_why', 'consent_who', 'consent_how_long', 'consent_aadhaar']) {
      expect(screen.getByText(en[`kyc_documents.${k}`]!)).toBeInTheDocument()
    }
    expect(screen.queryByText(en['kyc_documents.consent_alternative']!)).toBeNull()
    expect(screen.queryByTestId('identity-documents-consent-alternative')).toBeNull()
  })

  it('⭐ Submit calls the RESEND route (⛔ the signup submit) and LEAVES on success', async () => {
    mock.status.mockResolvedValue(ALL_HELD)
    mock.resend.mockResolvedValue({ held: [], consent_current: true, from_field_worker: null })
    const { onLeave } = renderResend()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(mock.resend).toHaveBeenCalledTimes(1)
    expect(mock.submit).not.toHaveBeenCalled()
    expect(onLeave).toHaveBeenCalledTimes(1)
  })

  it.each(RESEND_LEAVE_CODES)('⭐ a Submit refused `%s` LEAVES for Home — ⛔ the retry line', async (code) => {
    mock.status.mockResolvedValue(ALL_HELD)
    mock.resend.mockRejectedValue(new ApiError(409, code, 'x'))
    const { onLeave } = renderResend()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(onLeave).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('⭐ a Submit TIMEOUT is an unknown outcome: Back stays locked while it is out, then the flow LEAVES (⛔ a retry from here)', async () => {
    mock.status.mockResolvedValue(ALL_HELD)
    mock.resend.mockReturnValue(new Promise(() => undefined))
    const { onLeave } = renderResend()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    act(() => {
      mock.back[0]!()
    })
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.review_title']!) // ⛔ back while out
    await act(async () => {
      await new Promise((r) => setTimeout(r, 400))
    })
    expect(onLeave).toHaveBeenCalledTimes(1)
  })

  it('⭐ an incomplete draft (409 `kyc_documents.incomplete`) goes back to the MISSING photo; any other failure is the review’s retry line', async () => {
    mock.status.mockResolvedValue(ALL_HELD)
    mock.resend.mockRejectedValueOnce(new ApiError(409, 'kyc_documents.incomplete', 'x', { missing: ['selfie'] }))
    const { onLeave } = renderResend()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.camera_selfie']!)
    expect(onLeave).not.toHaveBeenCalled()
    cleanup()
    mock.resend.mockRejectedValueOnce(new ApiError(500, 'internal', 'x'))
    const second = renderResend()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-submit'))
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.upload_failed']!)
    expect(second.onLeave).not.toHaveBeenCalled()
    expect(screen.queryByTestId('identity-documents-review-alternative')).toBeNull() // ⛔ the typed-in link beside the failure
  })

  it('⭐ the system Back on the review returns to the LAST photo (⛔ a details step)', async () => {
    mock.status.mockResolvedValue(ALL_HELD)
    renderResend()
    await settle()
    let handled = false
    act(() => {
      handled = mock.back[0]!()
    })
    expect(handled).toBe(true)
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.camera_selfie']!)
  })

  it('⭐ the status read refused `kyc.not_pending` LEAVES (⛔ `onSubmitted`, ⛔ the consent)', async () => {
    mock.status.mockRejectedValue(new ApiError(409, 'kyc.not_pending', 'x'))
    const { onLeave } = renderResend()
    await settle()
    expect(onLeave).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('heading')).toBeNull()
  })

  it('⭐ a consent refused `kyc.manual_fallback_disabled` LEAVES (⛔ the consent screen’s failure line)', async () => {
    mock.consent.mockRejectedValue(new ApiError(409, 'kyc.manual_fallback_disabled', 'x'))
    const { onLeave } = renderResend()
    await settle()
    fireEvent.click(screen.getByRole('checkbox', { name: en['kyc_documents.consent_tick'] }))
    fireEvent.click(screen.getByTestId('identity-documents-consent-continue'))
    await settle()
    expect(onLeave).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('⭐ an upload refused with a "leave" code LEAVES; a photo-level refusal stays in the flow WITHOUT the typed-in link', async () => {
    mock.status.mockResolvedValue({ held: [], consent_current: true, from_field_worker: null })
    mock.upload.mockRejectedValueOnce(new ApiError(409, 'kyc_documents.not_available', 'x'))
    const { onLeave } = renderResend()
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.camera_pan']!)
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(onLeave).toHaveBeenCalledTimes(1)
    cleanup()
    mock.upload.mockRejectedValueOnce(new ApiError(415, 'kyc_documents.unsupported_type', 'x'))
    const second = renderResend()
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-take'))
    await settle()
    fireEvent.click(screen.getByTestId('identity-documents-use'))
    await settle()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(second.onLeave).not.toHaveBeenCalled()
    expect(screen.queryByTestId('identity-documents-capture-alternative')).toBeNull()
  })

  it('⭐ the camera-denied screen in a re-send shows NO typed-in link', async () => {
    mock.status.mockResolvedValue({ held: [], consent_current: true, from_field_worker: null })
    mock.permission = { granted: false, canAskAgain: false, status: 'denied' }
    renderResend()
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.camera_denied']!) // the denied screen IS showing
    expect(screen.queryByTestId('identity-documents-capture-alternative')).toBeNull()
    expect(screen.queryByText(en['kyc_documents.consent_alternative_link']!)).toBeNull()
  })

  // Story 3.16a code review P8 — the guard is on the FLOW, ⛔ only on the one host that happens not to pass the prop: `send-photos.tsx`
  // never passes `onUseTypedRoute`, so the legs above never reached `&& !resend`. A host that DOES pass it still gets no typed-in route.
  it('⭐ code review P8 — a host that PASSES `onUseTypedRoute` to a re-send still gets ⛔ the typed-in alternative on the consent screen', async () => {
    const out = vi.fn()
    mock.status.mockResolvedValue({ held: [], consent_current: false, from_field_worker: null })
    renderResend('en', { onUseTypedRoute: out })
    await settle()
    expect(screen.getByRole('heading')).toHaveTextContent(en['kyc_documents.consent_title']!) // the consent IS showing
    expect(screen.queryByTestId('identity-documents-consent-alternative')).toBeNull()
    expect(screen.queryByText(en['kyc_documents.consent_alternative_link']!)).toBeNull()
  })

  it('⭐ code review P8 — a host that PASSES `onUseTypedRoute` to a re-send still gets ⛔ the typed-in link on the camera-denied screen', async () => {
    const out = vi.fn()
    mock.status.mockResolvedValue({ held: [], consent_current: true, from_field_worker: null })
    mock.permission = { granted: false, canAskAgain: false, status: 'denied' }
    renderResend('en', { onUseTypedRoute: out })
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(en['kyc_documents.camera_denied']!) // the denied screen IS showing
    expect(screen.queryByTestId('identity-documents-capture-alternative')).toBeNull()
    expect(screen.queryByText(en['kyc_documents.consent_alternative_link']!)).toBeNull()
  })
})
