// @vitest-environment jsdom
// Story 13.9a (Task 7; AC1, AC4, AC12, AC13; P1, P7) — the field worker's camera screen, executed in React DOM inside a REAL `<LocaleProvider>` with the REAL
// `t()`, the REAL list read and the REAL `CaptureStep` and Aadhaar check ports (the camera, the file system, the native module, the worker API and the router
// are fakes):
//   · what stops it is known BEFORE the camera opens: loading, failed, gone, stopped, accepted, closed, a phone that cannot check an Aadhaar;
//   · the back camera for all three; words about the person; the preview's own line and picture name; only the blanked Aadhaar is sent;
//   · the list is read again after an upload that was saved, refused or not answered; one key for one photo; "in progress" is not an answer;
//   · each refusal after which no photo can be added leaves for the registration, once, and Back during an upload takes the worker nowhere else;
//   · no file is left behind.
// The Pixel_9 emulator's camera is black, so the Aadhaar check refuses every shot there: a real card on a real phone is roster Row 78 (h).
import '@testing-library/jest-dom/vitest'
import { createElement, forwardRef, useEffect, useImperativeHandle, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { RegistrationDraftLine } from '@twt/contracts'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { settleWith } from './_settle'

const mock = vi.hoisted(() => ({
  registrations: vi.fn(),
  upload: vi.fn(),
  announce: vi.fn(),
  back: vi.fn(),
  replace: vi.fn(),
  dismissTo: vi.fn(),
  params: {} as Record<string, string>,
  permission: { granted: true, canAskAgain: true, status: 'granted' } as { granted: boolean; canAskAgain: boolean; status: string },
  /** The native Aadhaar check; null = this phone has none. */
  native: null as unknown,
  gate: vi.fn(),
  files: new Set<string>(),
  shots: 0,
  limits: { upload: 120_000 },
}))

vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined, getAllKeys: () => [] } }))
vi.mock('../../lib/worker-session-context', () => ({ useWorkerSession: () => ({ workerSession: { fieldWorkerId: 'w-1' } }) }))
vi.mock('../../lib/field-worker-api', () => ({ fieldWorkerApi: { registrations: mock.registrations, uploadRegistrationPhoto: mock.upload } }))
vi.mock('../../lib/with-timeout', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/with-timeout')>()
  return {
    ...real,
    // A member's own limit, SHORT: a photo that takes longer than this must still go through (it has two minutes).
    CALL_TIMEOUT_MS: 30,
    get UPLOAD_TIMEOUT_MS() {
      return mock.limits.upload
    },
  }
})
vi.mock('../../modules/aadhaar-gate', () => ({
  get AadhaarGateModule() {
    return mock.native
  },
}))
vi.mock('../../components/identity-documents/aadhaar-gate', () => ({ runAadhaarGate: mock.gate }))
vi.mock('../../components/identity-documents/capture-files', () => ({
  moveCaptureIntoFlow: (uri: string) => {
    const moved = uri.replace('/Camera/', '/identity-documents/')
    mock.files.delete(uri)
    mock.files.add(moved)
    return moved
  },
  newFlowFileUri: () => 'file:///cache/identity-documents/blanked.jpg',
  deleteCapture: (uri: string | null | undefined) => void (uri && mock.files.delete(uri)),
}))
vi.mock('expo-screen-capture', () => ({ usePreventScreenCapture: vi.fn() }))
vi.mock('expo-camera', () => ({
  CameraView: forwardRef((p: { facing?: string }, ref) => {
    useImperativeHandle(ref, () => ({
      takePictureAsync: async () => {
        mock.shots += 1
        const uri = `file:///cache/Camera/shot-${mock.shots}.jpg`
        mock.files.add(uri)
        return { uri }
      },
    }))
    return createElement('div', { 'data-testid': 'camera', 'data-facing': p.facing })
  }),
  useCameraPermissions: () => [mock.permission, vi.fn(), vi.fn()],
}))
vi.mock('expo-router', () => ({
  useRouter: () => ({ back: mock.back, replace: mock.replace, dismissTo: mock.dismissTo, canGoBack: () => true }),
  useLocalSearchParams: () => mock.params,
  useFocusEffect: (fn: () => void) => useEffect(fn, [fn]),
}))
vi.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }))
vi.mock('react-native', () => ({
  ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', { 'data-scroll': '' }, children),
  Image: (p: { source: { uri: string }; accessibilityLabel?: string; style?: { minHeight?: number } }) => createElement('img', { src: p.source.uri, alt: p.accessibilityLabel, 'data-min': p.style?.minHeight }),
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  Linking: { openSettings: vi.fn() },
  Platform: { OS: 'android' },
  AccessibilityInfo: { announceForAccessibility: mock.announce },
}))
vi.mock('tamagui', () => {
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; disabled?: boolean; accessibilityRole?: string; accessibilityLabel?: string }
  const attrs = (p: P) => ({ 'data-testid': p.testID, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel })
  const c = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: c, XStack: c, Paragraph: c, Text: c, H1: c, H2: c,
    Spinner: (p: P) => createElement('div', { 'data-testid': p.testID ?? 'spinner' }),
    Button: (p: P) => createElement('button', { ...attrs(p), role: undefined, onClick: p.onPress, disabled: p.disabled }, p.children),
  }
})

const { ApiError } = await import('@twt/api-client')
const { default: PhotoScreen } = await import('../../app/(field-worker)/field-worker/registrations/photo')
const { trackUpload, workerPhotoScope } = await import('../../lib/unsettled-uploads')

const KINDS = ['pan_card', 'aadhaar_masked', 'selfie'] as const
const ID = '00000000-0000-4000-8000-000000000001'
const REGISTRATION = '/(field-worker)/field-worker/registrations/draft'
const NONE = { details: false, workplace: false, designation: false, nominees: false, pan_card: false, aadhaar_masked: false, selfie: false }
const line = (over: Partial<RegistrationDraftLine> = {}): RegistrationDraftLine => ({
  draftId: ID, state: 'undecided', personName: 'Asha', startedAt: '2026-12-01T20:00:00.000Z', expiresAt: '2026-12-31T20:00:00.000Z', sections: NONE, text: 'sent', ...over,
})
const fw = (key: string, locale: 'hi' | 'en' = 'en') => t(key, undefined, { locale, namespace: 'field_worker_app' })
const common = (key: string, locale: 'hi' | 'en' = 'en') => t(key, undefined, { locale })
const apiError = (status: number, code: string) => new ApiError(status, code, 'server words')
let client: QueryClient
const settle = settleWith(() => client)
const page = (l: RegistrationDraftLine | null, photosOpen = true) => mock.registrations.mockResolvedValue({ items: l === null ? [] : [l], nextCursor: null, photosOpen })
function show(locale: 'hi' | 'en' = 'en') {
  client = new QueryClient()
  return render(createElement(QueryClientProvider, { client }, createElement(LocaleProvider, { initialLocale: locale } as never, createElement(PhotoScreen))))
}
const press = (id: string) => fireEvent.click(screen.getByTestId(id))
const said = (text: string) => mock.announce.mock.calls.filter(([x]) => x === text).length
const camera = () => screen.queryByTestId('camera')
async function preview(kind: (typeof KINDS)[number] = 'pan_card', locale: 'hi' | 'en' = 'en') {
  mock.params = { draftId: ID, kind }
  const view = show(locale)
  await settle()
  press('identity-documents-take')
  await settle()
  return view
}
async function send(): Promise<void> {
  press('identity-documents-use')
  await settle()
}

beforeEach(() => {
  for (const f of [mock.registrations, mock.upload, mock.announce, mock.back, mock.replace, mock.dismissTo, mock.gate]) f.mockReset()
  mock.params = { draftId: ID, kind: 'pan_card' }
  mock.permission = { granted: true, canAskAgain: true, status: 'granted' }
  mock.native = { imageSize: async () => ({ width: 10, height: 10 }) }
  mock.files.clear()
  mock.shots = 0
  mock.limits.upload = 120_000
  mock.gate.mockImplementation(async () => {
    mock.files.add('file:///cache/identity-documents/blanked.jpg')
    return { ok: true, image: { uri: 'file:///cache/identity-documents/blanked.jpg' }, evidence: 'blanked', stats: null }
  })
  mock.upload.mockResolvedValue({})
  page(line())
})
afterEach(cleanup)

describe('before the camera opens', () => {
  it.each([
    ['gone', () => page(null), 'registration.error_gone'],
    ['stopped', () => page(line({ state: 'stopped', personName: null, text: null })), 'registration.error_gone'],
    ['the person’s now', () => page(line({ state: 'accepted', text: null })), 'registration.error_accepted'],
    ['closed to photos', () => page(line(), false), 'registration_photo.closed'],
  ])('a registration that is %s: it says so, and no camera', async (_what, arrange, key) => {
    arrange()
    show()
    await settle()
    expect(screen.getByTestId('field-worker-registration-photo-stop')).toHaveTextContent(fw(key))
    expect(said(fw(key))).toBe(1)
    expect(camera()).toBeNull()
  })

  it('while the list is read, when it fails, and for an address that is not one', async () => {
    mock.registrations.mockImplementation(() => new Promise(() => undefined))
    show()
    await act(() => new Promise((r) => setTimeout(r, 0)))
    expect(screen.getByTestId('field-worker-registration-loading')).toBeInTheDocument()
    expect(camera()).toBeNull()
    cleanup()
    mock.registrations.mockReset().mockRejectedValueOnce(new TypeError('offline')).mockResolvedValue({ items: [line()], nextCursor: null, photosOpen: true })
    show()
    await settle()
    expect(camera()).toBeNull()
    press('field-worker-registration-retry')
    await settle()
    expect(camera()).not.toBeNull()
    cleanup()
    for (const params of [{ draftId: ID, kind: 'passport' }, { draftId: 'x', kind: 'selfie' }] as Record<string, string>[]) {
      mock.params = params
      show()
      await settle()
      expect(camera()).toBeNull()
      expect(screen.getByTestId('field-worker-registration-photo-stop')).toBeInTheDocument()
      cleanup()
    }
  })

  it('a phone that cannot check an Aadhaar: said before the camera, and the other two still work (AC1)', async () => {
    mock.native = null
    for (const kind of KINDS) {
      mock.params = { draftId: ID, kind }
      show()
      await settle()
      if (kind === 'aadhaar_masked') {
        expect(screen.getByTestId('field-worker-registration-photo-stop')).toHaveTextContent(fw('registration_photo.unsupported'))
        expect(camera()).toBeNull()
      } else expect(camera()).not.toBeNull()
      cleanup()
    }
  })
})

describe('the camera (AC1)', () => {
  it.each(KINDS.flatMap((k) => (['hi', 'en'] as const).map((l) => [k, l] as const)))('%s [%s]: the back camera, not in a scroll view, words about the person, and the preview’s own line', async (kind, locale) => {
    mock.params = { draftId: ID, kind }
    show(locale)
    await settle()
    expect(camera()).toHaveAttribute('data-facing', 'back')
    expect(camera()!.closest('[data-scroll]')).toBeNull()
    expect(screen.getByRole('header')).toHaveTextContent(fw(`registration_photo.take_${kind}`, locale))
    expect(said(fw(`registration_photo.take_${kind}`, locale))).toBe(1)
    press('identity-documents-take')
    await settle()
    const line = fw(kind === 'aadhaar_masked' ? 'registration_photo.preview_aadhaar' : 'registration_photo.preview', locale)
    expect(document.body).toHaveTextContent(line)
    expect(said(line)).toBe(1)
    expect(screen.getByRole('img')).toHaveAttribute('alt', fw(`registration_photo.name_${kind}`, locale))
    // In large text the preview scrolls and the picture keeps a height (the emulator pass).
    expect(screen.getByRole('img').closest('[data-scroll]')).not.toBeNull()
    expect(Number(screen.getByRole('img').dataset.min)).toBeGreaterThan(0)
    // None of the lines that speak to the person about their own card.
    for (const own of ['camera_pan', 'camera_aadhaar', 'camera_selfie', 'preview_aadhaar_blanked']) expect(document.body.textContent).not.toContain(common(`kyc_documents.${own}`, locale))
  })

  it('only the blanked Aadhaar leaves the phone; a refused one never does (P7)', async () => {
    const seen: string[] = []
    const append = vi.spyOn(FormData.prototype, 'append').mockImplementation((_name: string, file: unknown) => void seen.push((file as { uri: string }).uri))
    try {
      mock.gate.mockResolvedValueOnce({ ok: false, reason: 'unreadable', stats: null })
      await preview('aadhaar_masked')
      expect(screen.getByRole('alert')).toHaveTextContent(common('kyc_documents.refused_unreadable'))
      expect(screen.queryByTestId('identity-documents-use')).toBeNull()
      press('identity-documents-take')
      await settle()
      await send()
      expect(seen).toEqual(['file:///cache/identity-documents/blanked.jpg'])
      expect(mock.upload).toHaveBeenCalledTimes(1)
    } finally {
      append.mockRestore()
    }
  })

  it('⭐ Story 7.23 — refused by the safety scan: back to the camera with the retake line, and the next photo is a new request', async () => {
    mock.upload.mockRejectedValueOnce(apiError(400, 'kyc_documents.refused'))
    await preview()
    await send()
    expect(screen.getByRole('alert')).toHaveTextContent(common('kyc_documents.refused_check_failed'))
    expect(screen.queryByTestId('identity-documents-use')).toBeNull()
    press('identity-documents-take')
    await settle()
    await send()
    expect(new Set(mock.upload.mock.calls.map((c) => c[3])).size).toBe(2)
  })

  it('one already added says what a new one does; one that is not says nothing', async () => {
    page(line({ sections: { ...NONE, pan_card: true } }))
    show()
    await settle()
    expect(screen.getByTestId('field-worker-registration-photo-already')).toHaveTextContent(fw('registration_photo.already'))
    cleanup()
    mock.params = { draftId: ID, kind: 'selfie' }
    show()
    await settle()
    expect(screen.queryByTestId('field-worker-registration-photo-already')).toBeNull()
  })

  it('a camera that was refused still has the way back', async () => {
    mock.permission = { granted: false, canAskAgain: false, status: 'denied' }
    show()
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(common('kyc_documents.camera_denied'))
    press('field-worker-registration-back')
    expect(mock.back).toHaveBeenCalledTimes(1)
  })
})

describe('the upload (AC2, AC4, AC12)', () => {
  it('saved: said, back to the registration once, the list read again, no file left; two presses send one', async () => {
    await preview('selfie')
    press('identity-documents-use')
    press('identity-documents-use')
    await settle()
    expect(mock.upload.mock.calls).toEqual([[ID, 'selfie', expect.any(FormData), expect.any(String)]])
    expect(said(fw('registration.saving'))).toBe(1)
    expect(said(fw('registration.saved'))).toBe(1)
    expect(mock.back).toHaveBeenCalledTimes(1)
    expect(mock.registrations).toHaveBeenCalledTimes(2)
    expect([...mock.files]).toEqual([])
  })

  it('one that takes longer than a member’s own limit goes through', async () => {
    mock.upload.mockImplementation(() => new Promise((r) => setTimeout(() => r({}), 90)))
    await preview()
    press('identity-documents-use')
    await act(() => new Promise((r) => setTimeout(r, 140)))
    await settle()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it.each(['hi', 'en'] as const)('[%s] ⭐ an earlier send of this photo is still out: no new one is taken until it ends (BigDev 2026-12-31, 1A)', async (locale) => {
    let answer!: () => void
    void trackUpload(workerPhotoScope(ID, 'pan_card'), new Promise<void>((r) => { answer = r }))
    show(locale)
    await settle()
    const take = screen.getByTestId('identity-documents-take')
    const sending = t('kyc_documents.review_busy', undefined, { locale })
    expect(take).toBeDisabled()
    expect(take).toHaveTextContent(sending)
    expect(said(sending)).toBe(1)
    expect(screen.getByTestId('field-worker-registration-back')).toBeEnabled()
    const take_ = t('kyc_documents.camera_take', undefined, { locale })
    expect(said(take_)).toBe(0)
    await act(async () => answer())
    await settle()
    expect(screen.getByTestId('identity-documents-take')).toBeEnabled()
    expect(said(take_)).toBe(1) // free again, and said
  })

  it('not answered in its two minutes: the outcome is unknown, the list is read again, Retake stays locked and the same photo goes out under the same key', async () => {
    mock.limits.upload = 40
    const { withTimeout } = await import('../../lib/with-timeout')
    // As the worker's API wrapper does: its own limit is what ends the call.
    mock.upload.mockImplementationOnce(() => withTimeout(new Promise(() => undefined), 40))
    await preview()
    press('identity-documents-use')
    await act(() => new Promise((r) => setTimeout(r, 90)))
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(fw('registration.error_unknown'))
    expect(mock.registrations).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('identity-documents-retake')).toBeDisabled()
    // The first try is still running on the server: that is no answer about the photo.
    mock.upload.mockRejectedValueOnce(apiError(409, 'field_worker.idempotency_in_progress'))
    await send()
    expect(screen.getByRole('alert')).toHaveTextContent(fw('registration.error_busy'))
    expect(screen.getByTestId('identity-documents-retake')).toBeDisabled()
    expect(screen.getByTestId('field-worker-registration-back')).toBeEnabled()
    await send()
    expect(new Set(mock.upload.mock.calls.map((c) => c[3])).size).toBe(1)
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it.each([
    [409, 'registration_draft.changed_meanwhile', 'registration.error_changed'],
    [429, 'rate_limit.exceeded', 'registration.error_busy'],
    [503, 'something.else', 'registration.error_busy'],
    [503, 'upload.scanner_unavailable', 'registration.error_busy'], // Story 7.23 — ⛔ a retake
    [400, 'something.odd', 'error_generic'],
  ])('%s %s: its own line, ⛔ "check your connection"; Retake is open and the same photo can be sent again', async (status, code, key) => {
    mock.upload.mockRejectedValueOnce(apiError(status, code))
    await preview()
    await send()
    expect(screen.getByRole('alert')).toHaveTextContent(fw(key))
    expect(said(fw(key))).toBe(1)
    expect(document.body.textContent).not.toContain(common('kyc_documents.upload_failed'))
    expect(mock.registrations).toHaveBeenCalledTimes(2)
    expect(screen.getByTestId('identity-documents-retake')).toBeEnabled()
    await send()
    expect(mock.back).toHaveBeenCalledTimes(1)
  })

  it.each(['registration_draft.already_accepted', 'registration_draft.not_found', 'registration_draft.not_available', 'registration_draft.photos_closed'])('%s: to the registration, which says why; no file left', async (code) => {
    mock.upload.mockRejectedValueOnce(apiError(code.endsWith('not_found') || code.endsWith('not_available') ? 404 : 409, code))
    await preview()
    await send()
    expect(mock.dismissTo.mock.calls).toEqual([[{ pathname: REGISTRATION, params: { draftId: ID, ended: code } }]])
    expect(mock.back).not.toHaveBeenCalled()
    expect(mock.registrations).toHaveBeenCalledTimes(2)
    expect([...mock.files]).toEqual([])
  })

  it.each([['saved', () => Promise.resolve({})], ['refused', () => Promise.reject(apiError(409, 'registration_draft.already_accepted'))]])('Back while it is out, and then it is %s: the worker is taken nowhere else, and no file is left (TR9)', async (_what, answer) => {
    let settleUpload!: () => void
    mock.upload.mockImplementationOnce(() => new Promise((resolve, reject) => { settleUpload = () => void answer().then(resolve, reject) }))
    const view = await preview()
    press('identity-documents-use')
    await act(() => new Promise((r) => setTimeout(r, 0)))
    press('field-worker-registration-back')
    view.unmount()
    await act(async () => settleUpload())
    await settle()
    expect(mock.back).toHaveBeenCalledTimes(1)
    expect(mock.dismissTo).not.toHaveBeenCalled()
    expect([...mock.files]).toEqual([])
  })

  it('Retake deletes the photo and the next one goes under a new key', async () => {
    mock.upload.mockRejectedValueOnce(apiError(503, 'x'))
    await preview()
    await send()
    press('identity-documents-retake')
    expect([...mock.files]).toEqual([])
    press('identity-documents-take')
    await settle()
    await send()
    expect(new Set(mock.upload.mock.calls.map((c) => c[3])).size).toBe(2)
  })

  it('the camera stays when the list, read again, says the person has it now: the upload’s own answer decides', async () => {
    mock.upload.mockImplementationOnce(async () => {
      page(line({ state: 'accepted', text: null }))
      throw apiError(503, 'x')
    })
    await preview()
    await send()
    expect(screen.getByTestId('identity-documents-use')).toBeInTheDocument()
  })
})
