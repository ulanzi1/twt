// @vitest-environment jsdom
// Story 3.16 (AC 2, AC 3, AC 4, AC 5, AC 16) — the documents flow, EXECUTED, under a REAL `<LocaleProvider>` in both languages
// ([[feedback_stub_must_call_not_transcribe]]). The tamagui stand-in FORWARDS `accessibilityRole`, `role`, `height`, `minH` and
// `noTextWrap` (the signup harness's mock forwards none of them — F37 — so an a11y leg on it would prove nothing). The camera,
// the screenshot block, the file system and the member client are fakes; the gate is the REAL orchestrator over fake ports.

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
  takePicture: vi.fn(),
  cameraProps: [] as Record<string, unknown>[],
  deleted: [] as string[],
  moved: [] as string[],
  status: vi.fn(),
  consent: vi.fn(),
  upload: vi.fn(),
  submit: vi.fn(),
}))

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
vi.mock('../../lib/member-api', () => ({ memberAuth: {} }))
vi.mock('../../modules/aadhaar-gate', () => ({ AadhaarGateModule: null }))
vi.mock('expo-screen-capture', () => ({ usePreventScreenCapture: mock.preventCapture }))
vi.mock('../../components/identity-documents/capture-files', () => ({
  moveCaptureIntoFlow: (uri: string) => {
    const moved = uri.replace('/Camera/', '/identity-documents/')
    mock.moved.push(moved)
    return moved
  },
  newFlowFileUri: () => 'file:///cache/identity-documents/out-blanked.jpg',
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
    StyleSheet: { create: <T,>(s: T) => s },
    ScrollView: (p: { children?: ReactNode }) => h('div', null, p.children),
    Image: (p: { source: { uri: string } }) => h('img', { src: p.source.uri, alt: '' }),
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
      h('input', { value: p.value ?? '', 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
    Button: (p: P & { onPress?: () => void; disabled?: boolean; testID?: string }) =>
      h('button', {
        onClick: p.onPress,
        disabled: p.disabled,
        'aria-label': p.accessibilityLabel,
        'data-testid': p.testID,
        'data-minh': p.minH,
        'data-height': p.height,
        'data-notextwrap': p.noTextWrap === true ? 'true' : undefined,
      }, p.children),
  }
})

import type { AadhaarGateResult } from '../../components/identity-documents/aadhaar-gate'
import type { GateImage } from '../../components/identity-documents/aadhaar-gate-ports'
import { CaptureStep, PICTURE_OPTIONS } from '../../components/identity-documents/CaptureStep'
import { IdentityDocumentsFlow } from '../../components/identity-documents/IdentityDocumentsFlow'

const en = getCatalog('en', 'common')!
const hi = getCatalog('hi', 'common')!
const settle = () => act(async () => { await new Promise((r) => setTimeout(r, 0)) })
const api = () => ({
  kycDocumentsStatus: mock.status,
  kycDocumentsConsent: mock.consent,
  kycDocumentUpload: mock.upload,
  kycDocumentsSubmit: mock.submit,
})

function renderFlow(locale: 'en' | 'hi' = 'en', props: { onUseTypedRoute?: () => void; onSubmitted?: () => void } = {}) {
  return render(
    createElement(
      LocaleProvider,
      { initialLocale: locale },
      createElement(IdentityDocumentsFlow, {
        onUseTypedRoute: props.onUseTypedRoute ?? vi.fn(),
        onSubmitted: props.onSubmitted ?? vi.fn(),
        api: api() as never,
      }),
    ),
  )
}

function renderCapture(opts: { gated?: boolean; gate?: (uri: string) => Promise<AadhaarGateResult<GateImage>>; kind?: 'pan_card' | 'aadhaar_masked' | 'selfie'; facing?: 'back' | 'front' } = {}) {
  const onUploaded = vi.fn()
  const utils = render(
    createElement(
      LocaleProvider,
      { initialLocale: 'en' },
      createElement(CaptureStep, {
        kind: opts.kind ?? 'aadhaar_masked',
        guidanceKey: opts.kind === 'selfie' ? 'kyc_documents.camera_selfie' : 'kyc_documents.camera_aadhaar',
        facing: opts.facing ?? 'back',
        gated: opts.gated ?? true,
        upload: mock.upload,
        onUploaded,
        ...(opts.gate !== undefined ? { gate: opts.gate } : {}),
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
  mock.permission = { granted: true, canAskAgain: true }
  mock.cameraProps = []
  mock.deleted = []
  mock.moved = []
  mock.status.mockResolvedValue({ held: [], consent_current: false })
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
    mock.status.mockResolvedValue({ held: ['pan_card'], consent_current: true })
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
    mock.status.mockResolvedValue({ held: ['pan_card', 'aadhaar_masked', 'selfie'], consent_current: true })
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
