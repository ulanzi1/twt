// @vitest-environment jsdom
// Story 13.9a (Task 8; AC5–AC7, AC9, AC12; P2) — the PERSON sees the photos a field worker took, uses them or takes their own: the REAL flow, consent step, photo
// list and capture step under a REAL `<LocaleProvider>` in both languages (tamagui / react-native / the camera / the file system faked, the API a small server
// that answers as the real one does). What the server may answer is proved in `apps/api/tests/integration/registration-draft/photos-person.spec.ts`.
//   · the step rule: the variant consent, the photos, then what is still missing; an ordinary consent for a person with no such photos;
//   · no picture before the consent; "Use" only when every one is DRAWN; a slow, a dropped, a late and an abandoned fetch leave no file;
//   · Retake can always be left; no Aadhaar one without the on-device check;
//   · a status that cannot be read; the draft gone here, or under "This wasn't me"; a use that was not answered; a re-send looks at none of it.
import '@testing-library/jest-dom/vitest'
import { createElement, forwardRef, useImperativeHandle, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { IdentityDocumentKind, KycDocumentsStatusResponse } from '@twt/contracts'
import { t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  announce: vi.fn(),
  back: [] as (() => boolean)[],
  native: {} as unknown,
  permission: { granted: true, canAskAgain: true, status: 'granted' } as { granted: boolean; canAskAgain: boolean; status: string },
  files: new Set<string>(),
  made: 0,
  /** What each fetch does; the file is there from its start, as on the phone. */
  fetch: vi.fn(),
  limits: { call: 60, upload: 120_000 },
  secure: vi.fn(),
}))

vi.mock('../../lib/announce', () => ({ announce: mock.announce }))
vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
vi.mock('../../lib/member-api', () => ({ memberAuth: {} }))
vi.mock('../../lib/with-timeout', async (importOriginal) => {
  const real = await importOriginal<typeof import('../../lib/with-timeout')>()
  return {
    ...real,
    get CALL_TIMEOUT_MS() {
      return mock.limits.call
    },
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
vi.mock('expo-screen-capture', () => ({ usePreventScreenCapture: mock.secure }))
vi.mock('../../components/identity-documents/capture-files', () => {
  const mint = (what: string) => `file:///cache/identity-documents/${what}-${(mock.made += 1)}.jpg`
  return {
    moveCaptureIntoFlow: () => {
      const uri = mint('own')
      mock.files.add(uri)
      return uri
    },
    newFlowFileUri: () => mint('blanked'),
    newFetchedFileUri: () => mint('fetched'),
    fetchIntoFlow: async (url: string, uri: string) => {
      if (mock.files.has(uri)) throw new Error('exists')
      mock.files.add(uri)
      await mock.fetch(url)
      mock.files.add(uri) // whatever deleted it meanwhile, a fetch that goes on writes it again
    },
    deleteCapture: (uri: string | null | undefined) => void (uri && mock.files.delete(uri)),
  }
})
vi.mock('expo-camera', () => ({
  CameraView: forwardRef((p: { facing?: string }, ref) => {
    useImperativeHandle(ref, () => ({ takePictureAsync: async () => ({ uri: 'file:///cache/Camera/s.jpg' }) }))
    return createElement('div', { 'data-testid': 'camera', 'data-facing': p.facing })
  }),
  useCameraPermissions: () => [mock.permission, vi.fn(), vi.fn()],
}))
vi.mock('react-native', () => ({
  AccessibilityInfo: { announceForAccessibility: mock.announce },
  Platform: { OS: 'android' },
  Linking: { openSettings: vi.fn() },
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  BackHandler: {
    addEventListener: (_e: string, fn: () => boolean) => {
      mock.back.push(fn)
      return { remove: () => void mock.back.splice(mock.back.indexOf(fn), 1) }
    },
  },
  StyleSheet: { create: <T,>(s: T) => s },
  ScrollView: (p: { children?: ReactNode }) => createElement('div', { 'data-scroll': '' }, p.children),
  Image: (p: { source: { uri: string }; style?: { height?: number; flex?: number }; accessibilityLabel?: string; accessibilityRole?: string; onLoad?: () => void; onError?: () => void }) =>
    createElement('img', { src: p.source.uri, alt: p.accessibilityLabel, 'data-height': p.style?.height, onLoad: p.onLoad, onError: p.onError }),
  Pressable: (p: { children?: ReactNode; onPress?: () => void; testID?: string }) => createElement('button', { onClick: p.onPress, 'data-testid': p.testID }, p.children),
}))
vi.mock('tamagui', () => {
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; disabled?: boolean; accessibilityRole?: string; accessibilityLabel?: string; value?: string }
  const attrs = (p: P) => ({ 'data-testid': p.testID, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel })
  const c = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: c, XStack: c, Paragraph: c, Text: c, H2: c,
    Spinner: (p: P) => createElement('div', { 'data-testid': p.testID ?? 'spinner' }),
    Input: (p: P) => createElement('input', { 'aria-label': p.accessibilityLabel, value: p.value ?? '', readOnly: true }),
    Button: (p: P) => createElement('button', { ...attrs(p), role: undefined, onClick: p.onPress, disabled: p.disabled }, p.children),
  }
})

const { ApiError } = await import('@twt/api-client')
const { IdentityDocumentsFlow } = await import('../../components/identity-documents/IdentityDocumentsFlow')
const { memberPhotoScope, trackUpload, uploadIsOut } = await import('../../lib/unsettled-uploads')

const KINDS: readonly IdentityDocumentKind[] = ['pan_card', 'aadhaar_masked', 'selfie']
const w = (key: string, locale: 'hi' | 'en' = 'en') => t(key, undefined, { locale })
const d = (key: string, locale: 'hi' | 'en' = 'en') => w(`kyc_documents.${key}`, locale)
const photoName = (k: string, locale: 'hi' | 'en' = 'en') => w(`started_for_you.photo_${k}`, locale)
const refusal = (status: number, code: string) => new ApiError(status, code, 'server words')
/** A call limit a test can wait out. */
const SHORT = 60
const said = (text: string) => mock.announce.mock.calls.filter(([x]) => String(x).includes(text)).length

/** The server, as far as this flow can tell. */
function server(o: { taken?: IdentityDocumentKind[]; held?: IdentityDocumentKind[]; agreed?: boolean; agreedWorker?: boolean } = {}) {
  const s = { taken: o.taken ?? [...KINDS], held: o.held ?? [], agreed: o.agreed ?? false, agreedWorker: o.agreedWorker ?? false }
  const status = (): KycDocumentsStatusResponse => {
    const kinds = s.taken.filter((k) => !s.held.includes(k))
    return { held: KINDS.filter((k) => s.held.includes(k)), consent_current: s.agreed || s.agreedWorker, from_field_worker: kinds.length === 0 ? null : { kinds, consent_current: s.agreedWorker } }
  }
  return {
    s,
    kycDocumentsStatus: vi.fn(async () => status()),
    kycDocumentsConsent: vi.fn(async (_locale: string, forWhat?: string) => {
      if (forWhat === 'field_worker_photos') {
        if (status().from_field_worker === null) throw refusal(409, 'kyc_documents.no_field_worker_photos')
        s.agreedWorker = true
      } else s.agreed = true
      return { consent_current: true as const }
    }),
    kycFieldWorkerPhotoLink: vi.fn(async (kind: IdentityDocumentKind) => {
      const now = status().from_field_worker
      if (now === null || !now.kinds.includes(kind)) throw refusal(404, 'kyc_documents.not_found')
      if (!now.consent_current) throw refusal(409, 'kyc_documents.consent_required')
      return { url: `https://store.test/${kind}`, expires_at: '2026-12-31T10:00:00.000Z' }
    }),
    kycUseFieldWorkerPhotos: vi.fn(async (kinds: readonly IdentityDocumentKind[]) => {
      const now = status().from_field_worker
      for (const k of kinds) if (now?.kinds.includes(k)) s.held.push(k)
      return status()
    }),
    kycDocumentUpload: vi.fn(async (_form: FormData, kind: IdentityDocumentKind) => {
      if (!s.held.includes(kind)) s.held.push(kind)
      return { document_id: 'x', kind }
    }),
    kycDocumentsSubmit: vi.fn(),
    kycDocumentsResend: vi.fn(),
  }
}
type Server = ReturnType<typeof server>

const turn = (ms = 0) => act(() => new Promise<void>((r) => setTimeout(r, ms)))
const settle = async () => {
  for (let n = 0; n < 8; n += 1) await turn()
}
interface Props { mayHaveDraftPhotos?: boolean; draftGone?: boolean; inFront?: boolean; mode?: 'signup' | 'resend' }
function flow(api: Server, locale: 'hi' | 'en' = 'en') {
  const onUseTypedRoute = vi.fn()
  const onSubmitted = vi.fn()
  const node = (p: Props) =>
    createElement(LocaleProvider, { initialLocale: locale } as never, createElement(IdentityDocumentsFlow, { onUseTypedRoute, onSubmitted, api: api as never, statusRetryDelaysMs: [0, 0], mayHaveDraftPhotos: true, ...p }))
  const view = render(node({}))
  return { ...view, onUseTypedRoute, onSubmitted, props: (p: Props) => view.rerender(node(p)) }
}
const press = (id: string) => fireEvent.click(screen.getByTestId(id))
const pictures = () => screen.queryAllByRole('img') as HTMLImageElement[]
const drawAll = () => pictures().forEach((p) => fireEvent.load(p))
const useButton = () => screen.getByTestId('field-worker-photos-use')
async function agree(): Promise<void> {
  press('identity-documents-consent-tick')
  press('identity-documents-consent-continue')
  await settle()
}
async function open(api: Server, locale: 'hi' | 'en' = 'en') {
  const f = flow(api, locale)
  await settle()
  return f
}

beforeEach(() => {
  mock.announce.mockReset()
  mock.secure.mockReset()
  mock.fetch.mockReset().mockResolvedValue(undefined)
  mock.files.clear()
  mock.back.length = 0
  mock.native = {}
  mock.permission = { granted: true, canAskAgain: true, status: 'granted' }
  // LONG by default: a send or a read a test holds back and then answers must not be given up on first, on any machine (red twice on CI with 60 ms,
  // 2026-12-31 and 2027-01-01). A test that waits for a time limit sets `SHORT` itself.
  mock.limits = { call: 10_000, upload: 120_000 }
})
afterEach(cleanup)

describe('the consent before a field worker’s photos (AC5, P2)', () => {
  it.each(['hi', 'en'] as const)('[%s] every line but the one about who sees them; nothing is fetched until the person agrees', async (locale) => {
    const api = server()
    await open(api, locale)
    for (const k of ['consent_kept', 'consent_why', 'consent_how_long', 'consent_aadhaar', 'consent_alternative']) expect(document.body).toHaveTextContent(d(k, locale))
    expect(document.body.textContent).not.toContain(d('consent_who', locale))
    expect(screen.getByTestId('identity-documents-consent-continue')).toBeDisabled()
    expect(pictures()).toEqual([])
    expect(api.kycFieldWorkerPhotoLink).not.toHaveBeenCalled()
    await agree()
    expect(api.kycDocumentsConsent.mock.calls).toEqual([[locale, 'field_worker_photos']])
    expect(pictures().map((p) => p.alt)).toEqual(KINDS.map((k) => photoName(k, locale)))
  })

  it('a person who agreed to the ordinary one is still asked; one who agreed to this one is not', async () => {
    await open(server({ agreed: true }))
    expect(screen.getByTestId('identity-documents-consent-tick')).toBeInTheDocument()
    cleanup()
    await open(server({ agreedWorker: true }))
    expect(screen.queryByTestId('identity-documents-consent-tick')).toBeNull()
    expect(screen.getByTestId('field-worker-photos')).toBeInTheDocument()
  })

  it('gone while the person was reading: nothing recorded, the line says so, and the ordinary consent with ALL its lines follows', async () => {
    const api = server()
    await open(api)
    api.s.taken = []
    await agree()
    expect(api.s).toMatchObject({ agreed: false, agreedWorker: false })
    expect(screen.getByTestId('identity-documents-gone')).toHaveTextContent(d('worker_photos_gone'))
    expect(said(d('worker_photos_gone'))).toBe(1)
    expect(document.body).toHaveTextContent(d('consent_who'))
    expect(screen.getByTestId('identity-documents-consent-continue')).toBeDisabled()
    await agree()
    expect(screen.queryByTestId('identity-documents-gone')).toBeNull()
    expect(screen.getByTestId('camera')).toBeInTheDocument()
  })

  it('no field worker’s photos: the ordinary consent and the camera, as before', async () => {
    const api = server({ taken: [] })
    await open(api)
    expect(document.body).toHaveTextContent(d('consent_who'))
    await agree()
    expect(api.kycDocumentsConsent.mock.calls).toEqual([['en']])
    expect(screen.getByTestId('camera')).toBeInTheDocument()
  })

  it('the way to typing one’s details stays on the consent and on the photos', async () => {
    const { onUseTypedRoute } = await open(server())
    press('identity-documents-consent-alternative')
    await agree()
    press('field-worker-photos-alternative')
    expect(onUseTypedRoute).toHaveBeenCalledTimes(2)
  })
})

describe('the photos (AC6, AC12)', () => {
  it.each([[['selfie']], [['pan_card', 'selfie']], [KINDS]] as [IdentityDocumentKind[]][])('%s: each named, with a height of its own and its own Retake; Use only when every one is drawn; then what is missing', async (taken) => {
    const api = server({ taken: [...taken], agreedWorker: true })
    await open(api)
    expect(pictures().map((p) => p.alt)).toEqual(taken.map((k) => photoName(k)))
    for (const p of pictures()) {
      expect(Number(p.dataset.height)).toBeGreaterThan(0)
      expect(p.src.startsWith('file:///cache/identity-documents/')).toBe(true) // ⛔ the link: Android would cache the picture
    }
    for (const k of taken) expect(screen.getByTestId(`field-worker-photo-${k}-retake`)).toHaveTextContent(d(`worker_photos_retake_${k}`))
    for (const p of pictures()) {
      expect(useButton()).toBeDisabled()
      fireEvent.load(p)
    }
    expect(useButton()).toBeEnabled()
    press('field-worker-photos-use')
    press('field-worker-photos-use')
    await settle()
    expect(api.kycUseFieldWorkerPhotos.mock.calls).toEqual([[taken]])
    expect(said(d('worker_photos_saving'))).toBe(1)
    expect([...mock.files]).toEqual([])
    const missing = KINDS.find((k) => !taken.includes(k))
    if (missing === undefined) expect(screen.queryByTestId('camera')).toBeNull()
    else expect(screen.getByRole('header')).toHaveTextContent(d(missing === 'pan_card' ? 'camera_pan' : 'camera_aadhaar'))
    expect(document.body.textContent).not.toContain(d('worker_photos_gone'))
  })

  it('screenshots are blocked, and the arrival is one announcement', async () => {
    await open(server({ agreedWorker: true }))
    expect(mock.secure).toHaveBeenCalledWith('field-worker-photos')
    expect(mock.announce.mock.calls).toEqual([[`${d('worker_photos_title')}. ${d('worker_photos_intro')} ${w('loading')}`]])
  })

  it('a photo that takes longer than the app’s usual limit arrives; its link has only the usual limit', async () => {
    mock.limits.call = SHORT
    mock.fetch.mockImplementation(() => new Promise((r) => setTimeout(r, 150)))
    await open(server({ taken: ['pan_card'], agreedWorker: true }))
    expect(screen.getByTestId('field-worker-photo-pan_card-loading')).toBeInTheDocument()
    await turn(200)
    expect(pictures()).toHaveLength(1)
    cleanup()
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    api.kycFieldWorkerPhotoLink.mockImplementationOnce(() => new Promise(() => undefined))
    await open(api)
    await turn(90)
    expect(screen.getByTestId('field-worker-photo-pan_card-again')).toBeInTheDocument()
  })

  it('one that is dropped, or does not draw: said with its name, "Try again" takes a new link and a new path, and no file is left', async () => {
    mock.fetch.mockRejectedValueOnce(new Error('dropped'))
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: true })
    await open(api)
    expect(said(`${photoName('pan_card')}. ${d('worker_photos_not_shown')}`)).toBe(1)
    expect(mock.files.size).toBe(1)
    drawAll()
    expect(useButton()).toBeDisabled()
    press('field-worker-photo-pan_card-again')
    await settle()
    const before = pictures()[0]!.src
    fireEvent.error(pictures()[0]!)
    expect(mock.files.has(before)).toBe(false)
    press('field-worker-photo-pan_card-again')
    await settle()
    expect(pictures()[0]!.src).not.toBe(before)
    expect(api.kycFieldWorkerPhotoLink.mock.calls.filter(([k]) => k === 'pan_card')).toHaveLength(3)
    drawAll()
    expect(useButton()).toBeEnabled()
    expect(mock.files.size).toBe(2)
  })

  it('a fetch we stopped waiting for, and one that ends after the person has gone, delete what they wrote', async () => {
    let finish!: () => void
    const slow = () => new Promise<void>((r) => { finish = r })
    mock.limits.upload = 40
    mock.fetch.mockImplementationOnce(slow)
    const view = await open(server({ taken: ['pan_card'], agreedWorker: true }))
    await turn(70)
    expect(screen.getByTestId('field-worker-photo-pan_card-again')).toBeInTheDocument()
    await act(async () => finish())
    await settle()
    expect([...mock.files]).toEqual([])
    expect(pictures()).toEqual([])
    mock.limits.upload = 120_000
    mock.fetch.mockImplementationOnce(slow)
    press('field-worker-photo-pan_card-again')
    await settle()
    view.unmount()
    await act(async () => finish())
    await settle()
    expect([...mock.files]).toEqual([])
  })

  it('leaving with the pictures on screen deletes them all', async () => {
    const view = await open(server({ agreedWorker: true }))
    expect(mock.files.size).toBe(3)
    view.unmount()
    expect([...mock.files]).toEqual([])
  })
})

describe('Use, when it is not simply answered (AC7)', () => {
  async function ready(api: Server) {
    const f = await open(api)
    drawAll()
    return f
  }

  it('no answer, but the server has them: on we go, ⛔ "could not be saved"', async () => {
    mock.limits.call = SHORT
    const api = server({ agreedWorker: true })
    api.kycUseFieldWorkerPhotos.mockImplementationOnce(async (kinds) => {
      api.s.held.push(...kinds)
      return new Promise(() => undefined)
    })
    await ready(api)
    press('field-worker-photos-use')
    await turn(90)
    await settle()
    expect(said(d('worker_photos_not_saved'))).toBe(0)
    expect(screen.queryByTestId('field-worker-photos')).toBeNull()
  })

  it('refused or unanswered, and the server does not have them: said, and the same press works again', async () => {
    mock.limits.call = SHORT
    const api = server({ agreedWorker: true })
    api.kycUseFieldWorkerPhotos.mockRejectedValueOnce(refusal(500, 'x')).mockImplementationOnce(() => new Promise(() => undefined))
    await ready(api)
    press('field-worker-photos-use')
    await settle()
    expect(screen.getByTestId('field-worker-photos-not-saved')).toHaveTextContent(d('worker_photos_not_saved'))
    press('field-worker-photos-use')
    await turn(90)
    await settle()
    expect(said(d('worker_photos_not_saved'))).toBe(2)
    press('field-worker-photos-use')
    await settle()
    expect(screen.queryByTestId('field-worker-photos')).toBeNull()
  })

  it('not answered and the status cannot be read either: "Try again", ⛔ a claim either way', async () => {
    const api = server({ agreedWorker: true })
    await ready(api)
    api.kycUseFieldWorkerPhotos.mockRejectedValueOnce(new TypeError('offline'))
    api.kycDocumentsStatus.mockRejectedValue(new TypeError('offline'))
    press('field-worker-photos-use')
    await settle()
    expect(said(d('worker_photos_not_saved'))).toBe(0)
    expect(screen.getByTestId('identity-documents-status-failed')).toBeInTheDocument()
  })

  it('the person is past this step already: the flow is over', async () => {
    const api = server({ agreedWorker: true })
    api.kycUseFieldWorkerPhotos.mockRejectedValueOnce(refusal(409, 'kyc.not_pending'))
    const { onSubmitted } = await ready(api)
    press('field-worker-photos-use')
    await settle()
    expect(onSubmitted).toHaveBeenCalledTimes(1)
  })
})

describe('Retake (AC6)', () => {
  async function retaking(api: Server, kind: IdentityDocumentKind = 'selfie') {
    const f = await open(api)
    press(`field-worker-photo-${kind}-retake`)
    await settle()
    return f
  }

  it('the person’s own camera and words; the new photo is theirs, and the list comes back while any is left', async () => {
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: true })
    await retaking(api)
    expect(screen.getByTestId('camera')).toHaveAttribute('data-facing', 'front')
    expect(screen.getByRole('header')).toHaveTextContent(d('camera_selfie'))
    expect([...mock.files]).toEqual([])
    press('identity-documents-take')
    await settle()
    press('identity-documents-use')
    await settle()
    expect(said(d('review_selfie_sent'))).toBe(1)
    expect(pictures().map((p) => p.alt)).toEqual([photoName('pan_card')])
    drawAll()
    press('field-worker-photos-use')
    await settle()
    expect(api.kycUseFieldWorkerPhotos.mock.calls).toEqual([[['pan_card']]])
    expect(screen.getByRole('header')).toHaveTextContent(d('camera_aadhaar'))
  })

  it('the last one taken again: on to what is missing, ⛔ "no longer here"', async () => {
    await retaking(server({ taken: ['pan_card'], agreedWorker: true }), 'pan_card')
    press('identity-documents-take')
    await settle()
    press('identity-documents-use')
    await settle()
    expect(screen.getByRole('header')).toHaveTextContent(d('camera_aadhaar'))
    expect(screen.queryByTestId('identity-documents-gone')).toBeNull()
  })

  it.each(['the button', 'the phone’s Back'])('left by %s, from the camera, the preview and a refused camera: back to the photos', async (how) => {
    const leave = () => {
      if (how === 'the button') press('identity-documents-go-back')
      else act(() => void expect(mock.back.at(-1)!()).toBe(true))
    }
    const api = server({ taken: ['selfie'], agreedWorker: true })
    await retaking(api)
    expect(screen.getByTestId('identity-documents-go-back')).toHaveTextContent(d('worker_photos_retake_leave'))
    expect(screen.getByTestId('camera').closest('[data-scroll]')).toBeNull()
    leave()
    await settle()
    expect(screen.getByTestId('field-worker-photos')).toBeInTheDocument()
    expect(mock.back).toEqual([])
    press('field-worker-photo-selfie-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    expect(screen.getByRole('img').closest('[data-scroll]')).not.toBeNull()
    leave()
    await settle()
    expect(mock.files.size).toBe(1) // the worker's, fetched again; the person's own is deleted
    mock.permission = { granted: false, canAskAgain: false, status: 'denied' }
    press('field-worker-photo-selfie-retake')
    await settle()
    expect(screen.getByRole('alert')).toHaveTextContent(d('camera_denied'))
    leave()
    await settle()
    expect(screen.getByTestId('field-worker-photos')).toBeInTheDocument()
    expect(api.kycDocumentUpload).not.toHaveBeenCalled()
  })

  it('left while the new photo was still being sent, and it lands: the list drops that kind', async () => {
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: true })
    let land!: () => void
    api.kycDocumentUpload.mockImplementationOnce((_f, kind) => new Promise((r) => { land = () => r({ document_id: 'x', kind }) }))
    await retaking(api)
    press('identity-documents-take')
    await settle()
    press('identity-documents-use')
    await turn()
    press('identity-documents-go-back')
    await settle()
    await act(async () => land())
    await settle()
    expect(pictures().map((p) => p.alt)).toEqual([photoName('pan_card')])
  })

  it('an ordinary capture has no such way back', async () => {
    await open(server({ taken: [], agreed: true }))
    expect(screen.queryByTestId('identity-documents-go-back')).toBeNull()
  })

  it('a phone that cannot check an Aadhaar: no Retake for it and a line that says so; the worker’s can be used', async () => {
    mock.native = null
    const api = server({ agreedWorker: true })
    await open(api)
    expect(screen.queryByTestId('field-worker-photo-aadhaar_masked-retake')).toBeNull()
    expect(screen.getByTestId('field-worker-photo-no-aadhaar')).toHaveTextContent(d('worker_photos_no_aadhaar'))
    expect(screen.getByTestId('field-worker-photo-pan_card-retake')).toBeInTheDocument()
    drawAll()
    press('field-worker-photos-use')
    await settle()
    expect(api.s.held).toEqual([...KINDS])
  })
})

describe('a status that cannot be read (AC5)', () => {
  it('photos may be waiting: "Try again" and the typed way, ⛔ the ordinary consent, whose sentence would be untrue', async () => {
    const api = server()
    for (let n = 0; n < 3; n += 1) api.kycDocumentsStatus.mockRejectedValueOnce(new TypeError('offline'))
    await open(api)
    expect(document.body).toHaveTextContent(d('status_failed'))
    expect(said(d('status_failed'))).toBe(1)
    expect(screen.queryByTestId('identity-documents-consent-tick')).toBeNull()
    press('identity-documents-status-retry')
    await settle()
    expect(document.body.textContent).not.toContain(d('consent_who'))
    expect(screen.getByTestId('identity-documents-consent-tick')).toBeInTheDocument()
  })

  it('the draft read then says there are none: the ordinary consent, as before', async () => {
    const api = server({ taken: [] })
    api.kycDocumentsStatus.mockRejectedValue(new TypeError('offline'))
    const { props } = await open(api)
    expect(screen.getByTestId('identity-documents-status-failed')).toBeInTheDocument()
    props({ mayHaveDraftPhotos: false })
    await settle()
    expect(document.body).toHaveTextContent(d('consent_who'))
  })
})

describe('the draft ends while its photos are on screen (AC9)', () => {
  it.each(['the photos', 'their consent', 'a Retake'])('%s: off the screen and off the phone at once; under "This wasn’t me" nothing moves on and no camera opens', async (where) => {
    const api = server({ agreedWorker: where !== 'their consent', agreed: true })
    const { props } = await open(api)
    if (where === 'a Retake') {
      press('field-worker-photo-pan_card-retake')
      await settle()
    }
    const reads = api.kycDocumentsStatus.mock.calls.length
    props({ inFront: false })
    api.s.taken = []
    props({ inFront: false, draftGone: true, mayHaveDraftPhotos: false })
    await settle()
    expect(pictures()).toEqual([])
    expect([...mock.files]).toEqual([])
    expect(screen.queryByTestId('camera')).toBeNull()
    expect(screen.getByTestId('identity-documents-gone')).toHaveTextContent(d('worker_photos_gone'))
    expect(api.kycDocumentsStatus.mock.calls.length).toBe(reads)
    expect(said(d('worker_photos_gone'))).toBe(0)
    // "Done" pressed: this screen is in front again.
    props({ inFront: true, draftGone: true, mayHaveDraftPhotos: false })
    await settle()
    expect(said(d('worker_photos_gone'))).toBe(1)
    expect(screen.getByTestId('camera')).toBeInTheDocument()
    expect(screen.getByTestId('identity-documents-gone')).toBeInTheDocument()
  })

  it('a link that is refused (used or deleted elsewhere): the server is asked again and what it says is shown', async () => {
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: true })
    api.kycFieldWorkerPhotoLink.mockImplementationOnce(async () => {
      api.s.taken = ['selfie']
      throw refusal(404, 'kyc_documents.not_found')
    })
    await open(api)
    expect(pictures().map((p) => p.alt)).toEqual([photoName('selfie')])
    // Asked again: the refused one is not listed at all, ⛔ a photo that "could not be shown" for ever.
    expect(api.kycDocumentsStatus).toHaveBeenCalledTimes(2)
    expect(screen.queryByTestId('field-worker-photo-pan_card')).toBeNull()
    drawAll()
    expect(useButton()).toBeEnabled()
  })

  it('a signal that stays on never loops: the server’s answer is what counts', async () => {
    const api = server({ agreedWorker: true })
    const { props } = await open(api)
    props({ draftGone: true })
    await settle()
    expect(screen.getByTestId('field-worker-photos')).toBeInTheDocument()
    expect(api.kycDocumentsStatus).toHaveBeenCalledTimes(2)
  })
})

describe('answers that arrive late (the independent read of the build)', () => {
  it.each(['Use', 'the consent', 'a Retake'])('%s is answered while "This wasn’t me" is over the screen: no camera opens underneath; back in front, the server is asked again', async (what) => {
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: what !== 'the consent' })
    let answer!: () => void
    const held = <T,>(run: () => Promise<T>) => new Promise<T>((resolve, reject) => { answer = () => void run().then(resolve, reject) })
    const { props } = await open(api)
    if (what === 'the consent') {
      const real = api.kycDocumentsConsent.getMockImplementation()!
      api.kycDocumentsConsent.mockImplementationOnce((l, f) => held(() => real(l, f)))
      press('identity-documents-consent-tick')
      press('identity-documents-consent-continue')
    } else if (what === 'Use') {
      const real = api.kycUseFieldWorkerPhotos.getMockImplementation()!
      api.kycUseFieldWorkerPhotos.mockImplementationOnce((k) => held(() => real(k)))
      drawAll()
      press('field-worker-photos-use')
    } else {
      const real = api.kycDocumentUpload.getMockImplementation()!
      api.kycDocumentUpload.mockImplementationOnce((f, k) => held(() => real(f, k)))
      press('field-worker-photo-pan_card-retake')
      await settle()
      press('identity-documents-take')
      await settle()
      api.s.taken = ['pan_card'] // nothing else is offered: the next step would be a camera
      press('identity-documents-use')
    }
    await turn()
    props({ inFront: false })
    await act(async () => answer())
    await settle()
    expect(screen.queryByTestId('camera')).toBeNull()
    // Refused there: back in front, there is nothing of the worker's any more.
    api.s.taken = []
    props({ inFront: true, draftGone: true, mayHaveDraftPhotos: false })
    await settle()
    expect(screen.queryByTestId('field-worker-photos')).toBeNull()
    expect(screen.getByTestId('camera')).toBeInTheDocument()
    // Said only where something of the worker's really went: what was used is the person's own (`-709` Q8 A).
    expect(said(d('worker_photos_gone')) + screen.queryAllByTestId('identity-documents-gone').length > 0).toBe(what !== 'Use')
  })

  it('the status is asked after the consent, and the draft goes before it answers: the line is still said', async () => {
    const api = server({ taken: ['pan_card'] })
    const { props } = await open(api)
    let answer!: () => void
    const real = api.kycDocumentsStatus.getMockImplementation()!
    api.kycDocumentsStatus.mockImplementationOnce(() => new Promise((r) => { answer = () => void real().then(r) }))
    press('identity-documents-consent-tick')
    press('identity-documents-consent-continue')
    await turn()
    props({ inFront: false })
    api.s.taken = []
    props({ inFront: false, draftGone: true, mayHaveDraftPhotos: false })
    await act(async () => answer())
    await settle()
    props({ inFront: true, draftGone: true, mayHaveDraftPhotos: false })
    await settle()
    expect(screen.getByTestId('identity-documents-gone')).toHaveTextContent(d('worker_photos_gone'))
  })

  it.each(['the status after the consent', 'the status after Use'])('%s fails under "This wasn’t me": nothing is said there, and the server is asked again in front', async (what) => {
    const use = what === 'the status after Use'
    const api = server({ taken: ['pan_card'], agreedWorker: use })
    const { props } = await open(api)
    let fail!: () => void
    const failing = () => new Promise<never>((_r, reject) => { fail = () => reject(refusal(400, 'x')) })
    if (use) {
      drawAll()
      api.kycUseFieldWorkerPhotos.mockRejectedValueOnce(refusal(500, 'x'))
    }
    api.kycDocumentsStatus.mockImplementationOnce(failing)
    if (use) press('field-worker-photos-use')
    else {
      press('identity-documents-consent-tick')
      press('identity-documents-consent-continue')
    }
    await settle()
    props({ inFront: false })
    await act(async () => fail())
    await settle()
    expect(said(d('status_failed'))).toBe(0)
    props({ inFront: true })
    await settle()
    expect(screen.getByTestId('field-worker-photos')).toBeInTheDocument()
  })

  it('"No, go back" after an answer that waited: the flow goes on from what the server says', async () => {
    const api = server({ taken: ['selfie'], agreedWorker: true })
    let answer!: () => void
    const real = api.kycUseFieldWorkerPhotos.getMockImplementation()!
    api.kycUseFieldWorkerPhotos.mockImplementationOnce((k) => new Promise((r) => { answer = () => void real(k).then(r) }))
    const { props } = await open(api)
    drawAll()
    press('field-worker-photos-use')
    await turn()
    props({ inFront: false })
    await act(async () => answer())
    await settle()
    props({ inFront: true })
    await settle()
    expect(screen.getByRole('header')).toHaveTextContent(d('camera_pan'))
    expect(screen.queryByTestId('identity-documents-gone')).toBeNull()
  })

  it('Use is not answered and the status hangs too: "Try again" in the end, ⛔ "Saving…" for ever', async () => {
    mock.limits.call = 20
    const api = server({ agreedWorker: true })
    await open(api)
    drawAll()
    api.kycUseFieldWorkerPhotos.mockImplementationOnce(() => new Promise(() => undefined))
    api.kycDocumentsStatus.mockImplementation(() => new Promise(() => undefined))
    press('field-worker-photos-use')
    await turn(160)
    await settle()
    expect(screen.getByTestId('identity-documents-status-failed')).toBeInTheDocument()
  })

  it('an upload the person went back from ends while they take ANOTHER one again: that camera and its photo stay', async () => {
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: true })
    let land!: () => void
    api.kycDocumentUpload.mockImplementationOnce((_f, kind) => new Promise((r) => { land = () => { api.s.held.push(kind); r({ document_id: 'x', kind }) } }))
    await open(api)
    press('field-worker-photo-pan_card-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    press('identity-documents-use')
    await turn()
    press('identity-documents-go-back')
    await settle()
    press('field-worker-photo-selfie-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    const mine = pictures()[0]!.src
    await act(async () => land())
    await settle()
    expect(pictures().map((p) => p.src)).toEqual([mine])
    expect(mock.files.has(mine)).toBe(true)
    // Left: the list no longer has the one that landed.
    press('identity-documents-go-back')
    await settle()
    expect(pictures().map((p) => p.alt)).toEqual([photoName('selfie')])
  })

  it.each(['the button', 'the phone’s Back'])('… and while they take the SAME one again: the second photo stays; left by %s, on to what is missing', async (how) => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    let land!: () => void
    api.kycDocumentUpload.mockImplementationOnce((_f, kind) => new Promise((r) => { land = () => { api.s.held.push(kind); r({ document_id: 'x', kind }) } }))
    await open(api)
    press('field-worker-photo-pan_card-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    press('identity-documents-use')
    await turn()
    press('identity-documents-go-back')
    await settle()
    press('field-worker-photo-pan_card-retake')
    await settle()
    // BigDev 2026-12-31 (1A): no new photo of it while the first is out, or the old one could land last.
    expect(screen.getByTestId('identity-documents-take')).toBeDisabled()
    expect(screen.getByTestId('identity-documents-take')).toHaveTextContent(d('review_busy'))
    expect(screen.getByTestId('identity-documents-capture-alternative')).toBeInTheDocument() // the wait is never a dead end here
    expect(pictures()).toEqual([])
    await act(async () => land())
    await settle()
    // What they are doing now is not interrupted: the same camera, free again.
    press('identity-documents-take')
    await settle()
    const mine = pictures()[0]!.src
    expect(pictures().map((p) => p.src)).toEqual([mine])
    expect(mock.files.has(mine)).toBe(true)
    // Leaving now: nothing is offered any more, so on to what is missing, ⛔ an empty list with a "Use".
    if (how === 'the button') press('identity-documents-go-back')
    else act(() => void mock.back.at(-1)!())
    await settle()
    expect(screen.queryByTestId('field-worker-photos')).toBeNull()
    expect(screen.getByRole('header')).toHaveTextContent(d('camera_aadhaar'))
    expect(api.kycDocumentUpload).toHaveBeenCalledTimes(1)
  })

  it('the phone’s Back on "This wasn’t me" is not taken by the Retake under it', async () => {
    const { props } = await open(server({ taken: ['selfie'], agreedWorker: true }))
    press('field-worker-photo-selfie-retake')
    await settle()
    expect(mock.back).toHaveLength(1)
    props({ inFront: false })
    expect(mock.back).toEqual([])
    props({ inFront: true })
    expect(mock.back).toHaveLength(1)
  })
})

describe('"no longer here" is shown AND said, however the flow learns it (code review)', () => {
  const gone = async () => {
    await settle()
    expect(screen.getByTestId('identity-documents-gone')).toHaveTextContent(d('worker_photos_gone'))
    expect(said(d('worker_photos_gone'))).toBe(1)
  }

  it('a refused link, with nothing left on offer', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true, agreed: true })
    api.kycFieldWorkerPhotoLink.mockImplementationOnce(async () => {
      api.s.taken = []
      throw refusal(404, 'kyc_documents.not_found')
    })
    await open(api)
    await gone()
  })

  it('"Use", when the server no longer has them', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    await open(api)
    drawAll()
    api.s.taken = []
    press('field-worker-photos-use')
    await gone()
  })

  it('after the consent, when the next read has none', async () => {
    const api = server({ taken: ['pan_card'], agreed: true })
    await open(api)
    api.kycDocumentsConsent.mockImplementationOnce(async () => {
      api.s.taken = []
      return { consent_current: true as const }
    })
    await agree()
    await gone()
  })

  it('after "Try again", when the read that failed had photos on the screen before it', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    await open(api)
    drawAll()
    api.kycUseFieldWorkerPhotos.mockRejectedValueOnce(refusal(500, 'x'))
    for (let n = 0; n < 3; n += 1) api.kycDocumentsStatus.mockRejectedValueOnce(new TypeError('offline'))
    press('field-worker-photos-use')
    await settle()
    api.s.taken = []
    press('identity-documents-status-retry')
    await gone()
  })

  it('the draft goes while its photos are on screen and the next read fails: the line stays above the ordinary consent', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    const { props } = await open(api)
    for (let n = 0; n < 3; n += 1) api.kycDocumentsStatus.mockRejectedValueOnce(new TypeError('offline'))
    props({ draftGone: true, mayHaveDraftPhotos: false })
    await gone()
    expect(screen.getByTestId('identity-documents-consent-tick')).toBeInTheDocument()
  })

  it('"Try again" is showing and the draft read then says the draft is gone: the line, above the ordinary consent', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    const { props } = await open(api)
    drawAll()
    api.kycUseFieldWorkerPhotos.mockRejectedValueOnce(refusal(500, 'x'))
    for (let n = 0; n < 3; n += 1) api.kycDocumentsStatus.mockRejectedValueOnce(new TypeError('offline'))
    press('field-worker-photos-use')
    await settle()
    expect(screen.getByTestId('identity-documents-status-failed')).toBeInTheDocument()
    props({ draftGone: true, mayHaveDraftPhotos: false })
    await gone()
    expect(screen.getByTestId('identity-documents-consent-tick')).toBeInTheDocument()
  })

  it('said once at once, the server still offering them, and they go later: it is said again then', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true, agreed: true })
    const { props } = await open(api)
    api.kycFieldWorkerPhotoLink.mockImplementationOnce(async () => {
      api.s.taken = []
      throw refusal(404, 'kyc_documents.not_found')
    })
    // The draft read says gone; the status read still offers the photo, whose link is then refused.
    props({ draftGone: true })
    await settle()
    expect(screen.getByTestId('identity-documents-gone')).toHaveTextContent(d('worker_photos_gone'))
    expect(said(d('worker_photos_gone'))).toBe(2)
  })

  it('a status that cannot be read during a Retake: the phone’s Back is no longer the Retake’s', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    await open(api)
    press('field-worker-photo-pan_card-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    api.kycDocumentUpload.mockRejectedValueOnce(refusal(409, 'kyc_documents.consent_required'))
    for (let n = 0; n < 3; n += 1) api.kycDocumentsStatus.mockRejectedValueOnce(new TypeError('offline'))
    press('identity-documents-use')
    await settle()
    expect(screen.getByTestId('identity-documents-status-failed')).toBeInTheDocument()
    expect(mock.back).toEqual([])
  })

  it('a consent that is never answered ends at the time limit: Continue is there again', async () => {
    mock.limits.call = SHORT
    const api = server({ taken: ['pan_card'] })
    api.kycDocumentsConsent.mockImplementationOnce(() => new Promise(() => undefined))
    await open(api)
    press('identity-documents-consent-tick')
    press('identity-documents-consent-continue')
    await turn(150) // past the SHORT limit
    await settle()
    expect(screen.getByTestId('identity-documents-consent-continue')).toBeEnabled()
  })
})

describe('the person’s own send that is still out (second review)', () => {
  /** A retake of the PAN card sent and not answered; the person goes back to the worker's photos without it. */
  async function leftBehind(upload?: (kind: IdentityDocumentKind) => Promise<{ document_id: string; kind: IdentityDocumentKind }>) {
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: true })
    let land!: () => void
    api.kycDocumentUpload.mockImplementationOnce((_f, kind) => (upload !== undefined ? upload(kind) : new Promise((r) => { land = () => { api.s.held.push(kind); r({ document_id: 'x', kind }) } })))
    const f = await open(api)
    press('field-worker-photo-pan_card-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    press('identity-documents-use')
    await turn()
    press('identity-documents-go-back')
    await settle()
    return { api, land: () => land(), ...f }
  }

  it('⭐ "Use and continue" waits for it, or the old one would land last and replace (`-732`, 13.9a-D3)', async () => {
    const { api, land } = await leftBehind()
    drawAll()
    expect(useButton()).toBeDisabled()
    expect(useButton()).toHaveTextContent(d('review_busy'))
    expect(screen.getByTestId('field-worker-photos-alternative')).toBeEnabled()
    press('field-worker-photos-use')
    expect(api.kycUseFieldWorkerPhotos).not.toHaveBeenCalled()
    await act(async () => land())
    await settle()
    drawAll()
    expect(useButton()).toBeEnabled()
    expect(useButton()).toHaveTextContent(d('worker_photos_use'))
    expect(said(d('worker_photos_use'))).toBe(1) // free again, and said
    press('field-worker-photos-use')
    await settle()
    expect(api.kycUseFieldWorkerPhotos.mock.calls.map((c) => c[0])).toEqual([['selfie']])
  })

  it('an own photo of a kind the worker’s are not offering does not hold "Use"', async () => {
    void trackUpload(memberPhotoScope('aadhaar_masked'), new Promise<void>(() => undefined))
    await open(server({ taken: ['selfie'], agreedWorker: true }))
    drawAll()
    expect(useButton()).toBeEnabled()
  })

  it('a send given up on and then sent again, successfully, holds nothing', async () => {
    mock.limits.upload = SHORT // a member's own photo has the upload limit too (Story 7.23)
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    api.kycDocumentUpload.mockImplementationOnce(() => new Promise(() => undefined))
    await open(api)
    press('field-worker-photo-pan_card-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    press('identity-documents-use')
    await turn(150) // past the SHORT limit
    expect(uploadIsOut(memberPhotoScope('pan_card'))).toBe(true)
    press('identity-documents-use') // the same photo, the same key
    await settle()
    expect(uploadIsOut(memberPhotoScope('pan_card'))).toBe(false)
  })
})

describe('"no longer here": the rest of the paths (second review)', () => {
  const line = () => screen.queryByTestId('identity-documents-gone')

  it.each(['the upload', 'a refusal for consent'])('a Retake ends with %s and the other photos have gone meanwhile', async (how) => {
    const api = server({ taken: ['pan_card', 'selfie'], agreedWorker: true })
    await open(api)
    press('field-worker-photo-pan_card-retake')
    await settle()
    press('identity-documents-take')
    await settle()
    api.kycDocumentUpload.mockImplementationOnce(async (_f, kind) => {
      api.s.taken = []
      if (how !== 'the upload') throw refusal(409, 'kyc_documents.consent_required')
      api.s.held.push(kind)
      return { document_id: 'x', kind }
    })
    press('identity-documents-use')
    await settle()
    expect(line()).toHaveTextContent(d('worker_photos_gone'))
    expect(said(d('worker_photos_gone'))).toBe(1)
  })

  it('"Use" lost on the way and no status after it: ⛔ "no longer here" and ⛔ a camera when the draft read then has no photos; "Try again" shows the truth', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    const { props } = await open(api)
    drawAll()
    api.kycUseFieldWorkerPhotos.mockImplementationOnce(async (k) => {
      api.s.held.push(...k) // it landed
      throw new TypeError('offline')
    })
    for (let n = 0; n < 3; n += 1) api.kycDocumentsStatus.mockRejectedValueOnce(new TypeError('offline'))
    press('field-worker-photos-use')
    await settle()
    props({ mayHaveDraftPhotos: false })
    await settle()
    expect(screen.getByTestId('identity-documents-status-failed')).toBeInTheDocument()
    expect(said(d('worker_photos_gone'))).toBe(0)
    press('identity-documents-status-retry')
    await settle()
    expect(line()).toBeNull()
    expect(said(d('worker_photos_gone'))).toBe(0)
    expect(screen.getByRole('header')).toHaveTextContent(d('camera_aadhaar'))
  })

  it('learnt while "This wasn’t me" is over the screen: said when this one is in front, and once', async () => {
    const api = server({ taken: ['pan_card'], agreedWorker: true })
    const { props } = await open(api)
    drawAll()
    api.kycUseFieldWorkerPhotos.mockRejectedValueOnce(refusal(500, 'x'))
    for (let n = 0; n < 3; n += 1) api.kycDocumentsStatus.mockRejectedValueOnce(new TypeError('offline'))
    press('field-worker-photos-use')
    await settle()
    props({ inFront: false, draftGone: true, mayHaveDraftPhotos: false })
    await settle()
    expect(said(d('worker_photos_gone'))).toBe(0)
    props({ inFront: true, draftGone: true, mayHaveDraftPhotos: false })
    await settle()
    expect(said(d('worker_photos_gone'))).toBe(1)
    props({ inFront: false, draftGone: true, mayHaveDraftPhotos: false })
    props({ inFront: true, draftGone: true, mayHaveDraftPhotos: false })
    await settle()
    expect(said(d('worker_photos_gone'))).toBe(1)
  })
})

describe('a re-send (3.16a)', () => {
  it('never looks at a field worker’s photos, whatever the answer or the signals say', async () => {
    const api = server({ agreed: true })
    const view = render(
      createElement(LocaleProvider, { initialLocale: 'en' } as never, createElement(IdentityDocumentsFlow, { mode: 'resend', onLeave: vi.fn(), api: api as never, statusRetryDelaysMs: [0], mayHaveDraftPhotos: true, draftGone: true })),
    )
    await settle()
    expect(view.getByTestId('camera')).toBeInTheDocument()
    expect(api.kycFieldWorkerPhotoLink).not.toHaveBeenCalled()
  })
})
