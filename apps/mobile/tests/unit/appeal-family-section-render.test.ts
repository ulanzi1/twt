// @vitest-environment jsdom
// Story 6.43 (AC1, AC2, AC12, AC14) — the family's two boxes on its appeal card, MOUNTED on the real claim screen, with the real `t()` in both locales.
//
// What this proves: when the boxes stand, one press ⇒ one request and one line, the text that stays after a failure, one id per text, and what an answer that never
// came turns into. What it does ⛔ prove: layout, the keyboard, font 2.0 and TalkBack (the harness mocks Tamagui and the pickers) — the emulator pass does.
import '@testing-library/jest-dom/vitest'
import { createElement, useEffect } from 'react'
import { QueryClient, QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { t as realT } from '@twt/i18n'
import { APPEAL_WORDS_MAX_CHARS, type MemberClaimStatusResponse } from '@twt/contracts'

const CLAIM = '11111111-1111-4111-8111-111111111111'
type Family = NonNullable<MemberClaimStatusResponse['family']>
type Words = { statement_id: string; text: string }

const mock = vi.hoisted(() => ({
  locale: 'en' as 'en' | 'hi',
  getClaimStatus: vi.fn<(id: string) => Promise<unknown>>(),
  initiateAppeal: vi.fn<(id: string) => Promise<unknown>>(),
  sendWords: vi.fn<(id: string, v: { statement_id: string; text: string }) => Promise<unknown>>(),
  sendPaper: vi.fn<(id: string, paperId: string, form: FormData) => Promise<unknown>>(),
  announce: vi.fn(),
  permission: vi.fn(),
  camera: vi.fn(),
  files: vi.fn(),
  holdFile: vi.fn(),
  fileToSend: vi.fn(),
  dropRestored: vi.fn(),
  focus: new Set<() => void>(),
  callTimeoutMs: 60,
  uploadTimeoutMs: 60,
}))

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    Platform: { OS: 'android' },
    AppState: { addEventListener: () => ({ remove: () => undefined }) },
    View: ({ children }: { children?: React.ReactNode }) => createElement('div', null, children),
    KeyboardAvoidingView: ({ children, behavior }: { children?: React.ReactNode; behavior?: string }) => createElement('div', { 'data-testid': 'keyboard-room', 'data-behavior': behavior }, children),
    ScrollView: ({ children, keyboardShouldPersistTaps }: { children?: React.ReactNode; keyboardShouldPersistTaps?: string }) =>
      createElement('div', { 'data-testid': 'screen-scroll', 'data-taps': keyboardShouldPersistTaps }, children),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: React.ReactNode; testID?: string }
  const container = ({ children, testID }: P) => createElement('div', { 'data-testid': testID }, children)
  return {
    Text: ({ children }: P) => createElement('span', null, children),
    Paragraph: ({ children, testID }: P) => createElement('p', { 'data-testid': testID }, children),
    H2: container, H4: container, XStack: container, YStack: container, Spinner: () => null,
    TextArea: (p: { value?: string; onChangeText?: (v: string) => void; disabled?: boolean; testID?: string; accessibilityLabel?: string; maxLength?: number }) =>
      createElement('textarea', { value: p.value, disabled: p.disabled, maxLength: p.maxLength, 'data-testid': p.testID, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
    Button: (p: { children?: React.ReactNode; onPress?: () => void; disabled?: boolean; testID?: string; accessibilityLabel?: string; accessibilityState?: { disabled?: boolean } }) =>
      createElement('button', { onClick: p.onPress, 'data-testid': p.testID, 'aria-label': p.accessibilityLabel, 'aria-disabled': String(p.accessibilityState?.disabled), 'data-disabled': String(p.disabled) }, p.children),
  }
})
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useLocale: () => ({ locale: mock.locale }),
    useT: () => (key: string, params?: Record<string, unknown>, opts?: { namespace?: string }) => t(key, params as never, { locale: mock.locale, ...(opts?.namespace ? { namespace: opts.namespace } : {}) } as never),
  }
})
vi.mock('expo-router', () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  useLocalSearchParams: () => ({ claimCaseId: CLAIM }),
  useFocusEffect: (cb: () => void) => {
    useEffect(() => {
      mock.focus.add(cb)
      cb()
      return () => void mock.focus.delete(cb)
    }, [cb])
  },
}))
vi.mock('expo-linking', () => ({ openURL: vi.fn() }))
vi.mock('expo-image-picker', () => ({ requestCameraPermissionsAsync: () => mock.permission(), launchCameraAsync: () => mock.camera() }))
vi.mock('expo-document-picker', () => ({ getDocumentAsync: () => mock.files() }))
vi.mock('../../components/common/CallHelplineCTA', async () => {
  const { createElement } = await import('react')
  return { CallHelplineCTA: () => createElement('button', { 'data-testid': 'helpline-cta' }, 'helpline') }
})
vi.mock('../../lib/claim-api', () => ({
  claimApi: {
    getShepherd: () => Promise.resolve({ status: 'unassigned' }),
    getClaimStatus: (id: string) => mock.getClaimStatus(id),
    initiateAppeal: (id: string) => mock.initiateAppeal(id),
    sendAppealWords: (id: string, v: Words) => mock.sendWords(id, v),
    sendAppealPaper: (id: string, paperId: string, form: FormData) => mock.sendPaper(id, paperId, form),
  },
}))
vi.mock('../../components/claim/ShepherdContactCard', () => ({ ShepherdContactCard: () => null }))
vi.mock('../../lib/filed-claim', () => ({ getFiledClaimCaseId: vi.fn(), setFiledClaimCaseId: vi.fn(), cacheShepherd: vi.fn(), clearCachedShepherd: vi.fn(), loadCachedShepherd: () => null }))
vi.mock('../../lib/use-death-certificate-status', () => ({ useDeathCertificateStatus: () => ({ phase: 'loading', freshRead: null, notice: null, refetch: vi.fn() }) }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: { memberId: 'm-1', pariwarId: 'p-1' }, isLoading: false }) }))
vi.mock('../../lib/held-file', () => ({
  holdFile: (...a: unknown[]) => mock.holdFile(...a),
  fileToSend: (...a: unknown[]) => mock.fileToSend(...a),
  dropRestored: (...a: unknown[]) => mock.dropRestored(...a),
}))
vi.mock('../../lib/announce', () => ({ announce: (...said: unknown[]) => mock.announce(...said) }))
vi.mock('../../lib/with-timeout', async (importActual) => ({
  ...(await importActual<typeof import('../../lib/with-timeout')>()),
  get CALL_TIMEOUT_MS() { return mock.callTimeoutMs },
  get UPLOAD_TIMEOUT_MS() { return mock.uploadTimeoutMs },
}))

import ShepherdScreen from '../../app/(claim)/shepherd'
import { APPEAL_PAPER_MUTATION_OPTIONS, APPEAL_WORDS_MUTATION_OPTIONS } from '../../components/claim/AppealFamilySection'

const claimT = (key: string, params?: Record<string, unknown>) => realT(key, params as never, { locale: mock.locale, namespace: 'claim' })
const FREE: Family = { may_send_words: true, may_send_paper: true, last_sent_at: null }
const status = (over: Partial<MemberClaimStatusResponse> = {}): MemberClaimStatusResponse => ({
  claim_case_id: CLAIM, claim_state: 'appeal_stage_1', request_step: null, can_initiate: false, appeal_via_helpline: false, appeal_status: 'open', current_stage: '1', appeal_exhausted: false,
  closed_no_response: false, refusal_reason: null, being_reviewed_again: false, family: FREE, ...over,
})
const SAVED = { saved_at: '2026-12-30T10:00:00.000Z', replayed: false }
const held = <T,>() => {
  let settle: (v: T) => void = () => undefined
  const p = new Promise<T>((res) => { settle = res })
  return { p, settle }
}

let client: QueryClient
const show = async (s: MemberClaimStatusResponse = status()) => {
  mock.getClaimStatus.mockResolvedValue(s)
  render(createElement(QueryClientProvider, { client }, createElement(ShepherdScreen)))
  await waitFor(() => expect(screen.queryByTestId('appeal-status-card')).not.toBeNull())
}
const box = () => screen.getByTestId<HTMLTextAreaElement>('appeal-words-input')
const type = (v: string) => fireEvent.change(box(), { target: { value: v } })
const press = (id: string) => act(() => { fireEvent.click(screen.getByTestId(id)) })
const spoken = () => mock.announce.mock.calls.map(([t]) => t as string)
const off = (id: string) => screen.getByTestId(id).getAttribute('aria-disabled')

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: 1, retryDelay: 10, refetchOnWindowFocus: false, refetchOnReconnect: false } } })
  mock.locale = 'en'
  mock.callTimeoutMs = 60
  mock.uploadTimeoutMs = 60
  for (const f of [mock.getClaimStatus, mock.initiateAppeal, mock.sendWords, mock.sendPaper, mock.announce, mock.permission, mock.camera, mock.files, mock.holdFile, mock.fileToSend, mock.dropRestored]) f.mockReset()
  mock.holdFile.mockResolvedValue(new Uint8Array([1, 2, 3]))
  mock.fileToSend.mockImplementation((uri: string) => ({ uri, restored: false }))
  mock.sendWords.mockResolvedValue(SAVED)
  mock.sendPaper.mockResolvedValue(SAVED)
  mock.permission.mockResolvedValue({ granted: true })
  mock.camera.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://photo', fileName: 'p.jpg', mimeType: 'image/jpeg' }] })
  mock.files.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://doc', name: 'scan.pdf', mimeType: 'application/pdf', size: 1234 }] })
  mock.focus.clear()
})
afterEach(() => {
  cleanup()
  client.clear()
})

describe('AC1 — when the two boxes stand', () => {
  it.each(['en', 'hi'] as const)('[%s] at all three steps, below the stage line and above the helpline button; the Panel’s two lines byte-equal; nothing shown back', async (locale) => {
    mock.locale = locale
    for (const step of ['1', '2', '3'] as const) {
      await show(status({ claim_state: `appeal_stage_${step}`, current_stage: step, family: { ...FREE, last_sent_at: '2026-12-30T06:00:00.000Z' } }))
      const card = screen.getByTestId('appeal-status-card')
      const order = ['appeal-status-line', 'appeal-tell-why', 'appeal-words-input', 'appeal-words-send', 'appeal-send-paper', 'appeal-paper-photo', 'appeal-paper-file', 'helpline-cta'].map((id) => within(card).getByTestId(id))
      for (const [i, el] of order.entries()) if (i > 0) expect(order[i - 1]!.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(within(card).getByTestId('appeal-tell-why').textContent).toBe(claimT('appeal.tell_why'))
      expect(within(card).getByTestId('appeal-send-paper').textContent).toBe(claimT('appeal.send_paper'))
      expect(within(card).getByText(claimT('appeal.words_limit', { max: 2000 }))).toBeInTheDocument()
      expect(within(card).getByTestId('appeal-last-sent').textContent).toContain(locale === 'en' ? '30 December 2026' : '30 दिसंबर 2026')
      cleanup()
      client.clear()
    }
  })

  it.each<[string, Partial<MemberClaimStatusResponse>]>([
    ['before a review is asked for', { claim_state: 'denied', can_initiate: true, appeal_status: null, current_stage: null, family: null }],
    ['once it was lost', { claim_state: 'denied', appeal_status: 'upheld_final', appeal_exhausted: true, family: null }],
    ['once it was won', { claim_state: 'reversed', request_step: 'being_checked', appeal_status: 'reversed', family: null }],
    ['while a won review is only being looked at again', { claim_state: 'reversed', request_step: 'being_checked', appeal_status: 'reversed', being_reviewed_again: true, family: null }],
  ])('⛔ %s', async (_, over) => {
    await show(status(over))
    expect(screen.queryByTestId('appeal-family')).toBeNull()
  })

  it('AC12 — asking is one press with nothing to fill in, and the boxes come with it, also when the next read fails', async () => {
    await show(status({ claim_state: 'denied', can_initiate: true, appeal_status: null, current_stage: null, family: null }))
    mock.initiateAppeal.mockResolvedValue({ appeal_id: 'a', claim_case_id: CLAIM, current_stage: '1', status: 'open', initiated_on_behalf: false, claim_state: 'appeal_stage_1' })
    mock.getClaimStatus.mockRejectedValue(new Error('offline'))
    press('appeal-file-button')
    await waitFor(() => expect(screen.queryByTestId('appeal-family')).not.toBeNull())
    expect(mock.initiateAppeal.mock.calls).toEqual([[CLAIM]])
    expect(mock.sendWords).not.toHaveBeenCalled()
  })

  it('a full box is replaced by the line that says to call; the other box stays', async () => {
    await show(status({ family: { ...FREE, may_send_words: false } }))
    expect(screen.queryByTestId('appeal-words-input')).toBeNull()
    expect(screen.getByTestId('appeal-add-full').textContent).toBe(claimT('appeal.add_full'))
    expect(screen.getByTestId('appeal-paper-photo')).toBeInTheDocument()
    // In the full box's place: ABOVE the paper buttons, ⛔ under them as if they were full.
    expect(screen.getByTestId('appeal-add-full').compareDocumentPosition(screen.getByTestId('appeal-send-paper')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('the tenth text sent: "received", and that no more can be taken here, both spoken', async () => {
    await show()
    mock.getClaimStatus.mockResolvedValue(status({ family: { ...FREE, may_send_words: false, last_sent_at: '2026-12-30T11:00:00.000Z' } }))
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(spoken()).toEqual([claimT('appeal.words_received'), claimT('appeal.add_full')]))
    expect(mock.announce.mock.calls[1]![1]).toEqual({ queue: true }) // on iOS an unqueued one would cut off "received"
  })

  it('the first press on "Send" is a press, ⛔ only the end of typing', async () => {
    await show()
    expect(screen.getByTestId('screen-scroll').getAttribute('data-taps')).toBe('handled')
    // …and the keyboard makes room: the box is inside what moves (that it does move, the emulator showed).
    expect(screen.getByTestId('keyboard-room').getAttribute('data-behavior')).toBe('padding')
    expect(screen.getByTestId('keyboard-room').contains(box())).toBe(true)
  })
})

describe('AC2 — the words', () => {
  it('one press, one request; busy while it runs; then the received line once, and an empty box', async () => {
    await show()
    expect(off('appeal-words-send')).toBe('true') // nothing written
    type('   ')
    expect(off('appeal-words-send')).toBe('true')
    type(' हमें लगता है ')
    expect(off('appeal-words-send')).toBe('false')
    const answer = held<typeof SAVED>()
    mock.callTimeoutMs = 5_000
    mock.sendWords.mockReturnValue(answer.p)
    press('appeal-words-send')
    press('appeal-words-send')
    await waitFor(() => expect(off('appeal-words-send')).toBe('true'))
    await waitFor(() => expect(mock.sendWords).toHaveBeenCalled())
    expect(mock.sendWords).toHaveBeenCalledTimes(1)
    for (const id of ['appeal-paper-photo', 'appeal-paper-file']) expect(off(id)).toBe('true')
    expect(mock.sendWords.mock.calls[0]).toEqual([CLAIM, { statement_id: expect.stringMatching(/^[0-9a-f-]{36}$/), text: 'हमें लगता है' }])
    mock.getClaimStatus.mockResolvedValue(status({ family: { ...FREE, last_sent_at: SAVED.saved_at } }))
    await act(async () => answer.settle(SAVED))
    await waitFor(() => expect(box().value).toBe(''))
    expect(screen.getByTestId('appeal-words-outcome').textContent).toBe(claimT('appeal.words_received'))
    expect(spoken()).toEqual([claimT('appeal.words_received')])
    expect(screen.getByTestId('appeal-last-sent')).toBeInTheDocument()
  })

  it('⭐ a failure keeps the text, says so once, and the same press again has the SAME id; another text has another', async () => {
    await show()
    mock.sendWords.mockRejectedValueOnce(new ApiError(500, 'internal', 'boom'))
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(screen.queryByTestId('appeal-words-outcome')?.textContent).toBe(claimT('appeal.add_failed')))
    expect(box().value).toBe('why')
    expect(spoken()).toEqual([claimT('appeal.add_failed')])
    mock.sendWords.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('offline'))
    press('appeal-words-send')
    await waitFor(() => expect(spoken()).toHaveLength(2))
    type('why, and more')
    press('appeal-words-send')
    await waitFor(() => expect(box().value).toBe(''))
    const ids = mock.sendWords.mock.calls.map(([, v]) => v.statement_id)
    expect(ids).toHaveLength(4) // the server's "no" once; no answer twice; the other text once
    expect([ids[1], ids[2]]).toEqual([ids[0], ids[0]])
    expect(ids[3]).not.toBe(ids[0])
    type('why, and more') // confirmed: written again, it is another one
    press('appeal-words-send')
    await waitFor(() => expect(mock.sendWords).toHaveBeenCalledTimes(5))
    expect(mock.sendWords.mock.calls[4]![1].statement_id).not.toBe(ids[3])
  })

  it('⭐ an answer that never came: the SAME text and id go once more, and the server’s answer says "received"', async () => {
    await show()
    mock.sendWords.mockReturnValueOnce(new Promise(() => undefined)).mockResolvedValue({ ...SAVED, replayed: true })
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(screen.queryByTestId('appeal-words-outcome')?.textContent).toBe(claimT('appeal.words_received')))
    await waitFor(() => expect(box().value).toBe(''))
    const sent = mock.sendWords.mock.calls.map(([, v]) => v)
    expect(sent).toHaveLength(2)
    expect(sent[1]).toEqual(sent[0])
    expect(spoken()).toEqual([claimT('appeal.words_received')])
  })

  it('⭐ no answer twice ⇒ ⛔ "received", whatever date the card then shows (words or a paper that arrived earlier), and the text stays', async () => {
    await show(status({ family: { ...FREE, last_sent_at: '2026-12-30T10:00:00.000Z' } }))
    mock.sendWords.mockReturnValue(new Promise(() => undefined))
    mock.getClaimStatus.mockResolvedValue(status({ family: { ...FREE, last_sent_at: '2026-12-30T11:00:00.000Z' } }))
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(screen.queryByTestId('appeal-words-outcome')?.textContent).toBe(claimT('appeal.add_failed')))
    expect(box().value).toBe('why')
    expect(mock.sendWords).toHaveBeenCalledTimes(2)
    expect(spoken()).toEqual([claimT('appeal.add_failed')])
  })

  it.each([408, 502, 503, 504, 520, 522, 524])('a gateway that gave up (%i, ⛔ a code of ours) is ⛔ an answer: the same id once more', async (status) => {
    await show()
    mock.sendWords.mockRejectedValueOnce(new ApiError(status, `http.${status}`, 'gateway'))
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(box().value).toBe(''))
    expect(mock.sendWords).toHaveBeenCalledTimes(2)
    expect(mock.sendWords.mock.calls[1]![1]).toEqual(mock.sendWords.mock.calls[0]![1])
  })

  it('the server’s own "no" is ⛔ taken for an arrival, whatever date the card then shows', async () => {
    await show()
    mock.sendWords.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    mock.getClaimStatus.mockResolvedValue(status({ family: { ...FREE, last_sent_at: '2026-12-30T11:00:00.000Z' } }))
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(spoken()).toEqual([claimT('appeal.add_failed')]))
    expect(box().value).toBe('why')
    expect(mock.sendWords).toHaveBeenCalledTimes(1) // an answer is ⛔ sent again
  })

  it('a review that ended meanwhile: the card shows the outcome, ⛔ an error line', async () => {
    await show()
    mock.sendWords.mockRejectedValue(new ApiError(409, 'appeal.review_finished', 'finished'))
    mock.getClaimStatus.mockResolvedValue(status({ claim_state: 'reversed', request_step: 'being_checked', appeal_status: 'reversed', family: null }))
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(screen.queryByTestId('appeal-reversed')).not.toBeNull())
    expect(screen.queryByTestId('appeal-family')).toBeNull()
    expect(spoken()).toEqual([screen.getByTestId('appeal-reversed').textContent])
  })

  it('the limit reached meanwhile: the line that says to call, spoken once', async () => {
    await show()
    mock.sendWords.mockRejectedValue(new ApiError(409, 'appeal.family_full', 'full'))
    mock.getClaimStatus.mockResolvedValue(status({ family: { ...FREE, may_send_words: false } }))
    type('why')
    press('appeal-words-send')
    await waitFor(() => expect(screen.queryByTestId('appeal-add-full')).not.toBeNull())
    expect(spoken()).toEqual([claimT('appeal.add_full')])
  })

  it('⭐ a re-read of the card ⛔ empties a half-written text', async () => {
    await show()
    type('half')
    mock.getClaimStatus.mockResolvedValue(status({ claim_state: 'appeal_stage_2', current_stage: '2' }))
    act(() => { for (const fn of mock.focus) fn() })
    await waitFor(() => expect(screen.getByTestId('appeal-status-line').textContent).toBe(claimT('appeal.status_stage2')))
    expect(box().value).toBe('half')
  })

  it('counts characters, ⛔ bytes: 2,000 Hindi letters fit, and no more', async () => {
    await show()
    type('क'.repeat(APPEAL_WORDS_MAX_CHARS + 5))
    expect(box().value).toBe('क'.repeat(APPEAL_WORDS_MAX_CHARS))
    // The phone's own limit, so a letter typed in the MIDDLE of a full box is refused instead of its last one being cut.
    expect(box()).toHaveAttribute('maxlength', String(APPEAL_WORDS_MAX_CHARS))
  })

  it('an emoji is one character, as the server counts it: the phone’s limit, which counts two, is raised by the difference', async () => {
    await show()
    type('🙏'.repeat(10) + 'क')
    expect(box()).toHaveAttribute('maxlength', String(APPEAL_WORDS_MAX_CHARS + 10))
    type('क')
    expect(box()).toHaveAttribute('maxlength', String(APPEAL_WORDS_MAX_CHARS))
  })

  it('a full box with an emoji, the emoji replaced by two letters: the change is refused, ⛔ the last letter cut', async () => {
    await show()
    const full = `🙏${'क'.repeat(APPEAL_WORDS_MAX_CHARS - 2)}ख`
    type(full)
    expect(box().value).toBe(full)
    type(full.replace('🙏', 'ab')) // as many units as before, so the phone's limit lets it through
    expect(box().value).toBe(full)
  })
})

describe('AC2 — the paper', () => {
  it('a photo: one request with one file; "Uploading…" while it runs; the received line once', async () => {
    await show()
    const answer = held<typeof SAVED>()
    mock.uploadTimeoutMs = 5_000
    mock.sendPaper.mockReturnValue(answer.p)
    press('appeal-paper-photo')
    await waitFor(() => expect(screen.queryByTestId('appeal-paper-uploading')).not.toBeNull())
    press('appeal-paper-file')
    expect(mock.files).not.toHaveBeenCalled()
    await act(async () => answer.settle(SAVED))
    await waitFor(() => expect(screen.queryByTestId('appeal-paper-outcome')?.textContent).toBe(claimT('appeal.paper_received')))
    expect(mock.sendPaper).toHaveBeenCalledTimes(1)
    expect(spoken()).toEqual([claimT('document.uploading'), claimT('appeal.paper_received')])
  })

  it.each([
    [new ApiError(415, 'appeal.paper_not_readable', 'x'), 'appeal.paper_not_readable'],
    [new ApiError(413, 'appeal.paper_too_large', 'x'), 'appeal.paper_too_large'],
    [new ApiError(503, 'appeal.paper_storage_unavailable', 'x'), 'appeal.add_failed'],
    // Story 7.23 — the safety scan: refused (by its status), and not checked just now.
    [new ApiError(415, 'appeal.paper_refused', 'x'), 'appeal.paper_not_readable'],
    [new ApiError(503, 'upload.scanner_unavailable', 'x'), 'appeal.add_failed'],
  ])('%s ⇒ %s', async (err, line) => {
    await show()
    mock.sendPaper.mockRejectedValue(err)
    press('appeal-paper-file')
    await waitFor(() => expect(screen.queryByTestId('appeal-paper-outcome')?.textContent).toBe(claimT(line)))
    expect(spoken()).toEqual([claimT('document.uploading'), claimT(line)])
  })

  const outcome = () => screen.queryByTestId('appeal-paper-outcome')?.textContent

  it('⭐ a photo whose answer never came goes once more, the SAME file and id (a new photo would be a second paper)', async () => {
    await show()
    mock.sendPaper.mockReturnValueOnce(new Promise(() => undefined))
    press('appeal-paper-photo')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.paper_received')))
    expect(mock.camera).toHaveBeenCalledTimes(1)
    const sent = mock.sendPaper.mock.calls.map(([, id]) => id)
    expect(sent).toHaveLength(2)
    expect(sent[1]).toBe(sent[0])
  })

  it('⭐ the picked copy emptied by the phone before the second send: the held bytes are written back, sent, and deleted again', async () => {
    await show()
    const HELD = new Uint8Array([9, 9])
    mock.holdFile.mockResolvedValue(HELD)
    mock.fileToSend.mockImplementationOnce((uri: string) => ({ uri, restored: false })).mockReturnValueOnce({ uri: 'file://cache/appeal-paper-to-send', restored: true })
    mock.sendPaper.mockReturnValueOnce(new Promise(() => undefined))
    // jsdom's FormData turns the phone's { uri, name, type } into a string: watch what is put in.
    const appended = vi.spyOn(FormData.prototype, 'append')
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.paper_received')))
    expect(appended.mock.calls.map(([, file]) => (file as unknown as { uri: string }).uri)).toEqual(['file://doc', 'file://cache/appeal-paper-to-send'])
    appended.mockRestore()
    expect(mock.holdFile).toHaveBeenCalledTimes(1) // read once, while the copy is surely there
    expect(mock.fileToSend.mock.calls.map(([, held, name]) => [held, name])).toEqual([[HELD, 'appeal-paper-to-send'], [HELD, 'appeal-paper-to-send']])
    expect(mock.sendPaper).toHaveBeenCalledTimes(2)
    expect(mock.dropRestored.mock.calls).toEqual([['file://cache/appeal-paper-to-send']])
  })

  it('the copy gone and no room to write it back: it did not go through, and nothing is sent as if it had', async () => {
    await show()
    mock.fileToSend.mockReturnValue(null)
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.add_failed')))
    expect(mock.sendPaper).not.toHaveBeenCalled()
  })

  it('no answer twice ⇒ it did not go through; the same file picked again keeps its id, another file does ⛔', async () => {
    await show()
    mock.sendPaper.mockReturnValueOnce(new Promise(() => undefined)).mockReturnValueOnce(new Promise(() => undefined))
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.add_failed')))
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.paper_received')))
    await waitFor(() => expect(off('appeal-paper-file')).toBe('false'))
    mock.files.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://doc2', name: 'scan.pdf', mimeType: 'application/pdf', size: 99 }] })
    press('appeal-paper-file')
    await waitFor(() => expect(mock.sendPaper).toHaveBeenCalledTimes(4))
    const ids = mock.sendPaper.mock.calls.map(([, id]) => id)
    expect([ids[1], ids[2]]).toEqual([ids[0], ids[0]])
    expect(ids[3]).not.toBe(ids[0])
  })

  it('⭐ Android states no size (`null`): two files of one name are ⛔ taken for one, or the second would be answered "received" with the first’s result', async () => {
    await show()
    mock.files.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://doc', name: 'scan.pdf', mimeType: 'application/pdf', size: null }] })
    mock.sendPaper.mockReturnValueOnce(new Promise(() => undefined)).mockReturnValueOnce(new Promise(() => undefined))
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.add_failed')))
    await waitFor(() => expect(off('appeal-paper-file')).toBe('false'))
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.paper_received')))
    const ids = mock.sendPaper.mock.calls.map(([, id]) => id)
    expect(ids).toHaveLength(3)
    expect(ids[2]).not.toBe(ids[0])
  })

  it('a send that failed also deletes the copy it wrote back', async () => {
    await show()
    mock.fileToSend.mockReturnValue({ uri: 'file://cache/appeal-paper-to-send', restored: true })
    mock.sendPaper.mockRejectedValue(new ApiError(500, 'internal', 'boom'))
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.add_failed')))
    expect(mock.dropRestored.mock.calls).toEqual([['file://cache/appeal-paper-to-send']])
  })

  it('a full paper box is replaced by the line that says to call; the words box stays', async () => {
    await show(status({ family: { ...FREE, may_send_paper: false } }))
    expect(screen.queryByTestId('appeal-paper-file')).toBeNull()
    expect(screen.queryByTestId('appeal-paper-photo')).toBeNull()
    expect(screen.getByTestId('appeal-add-full').textContent).toBe(claimT('appeal.add_full'))
    expect(screen.getByTestId('appeal-words-input')).toBeInTheDocument()
  })

  it('both boxes full: the line is there once', async () => {
    await show(status({ family: { ...FREE, may_send_words: false, may_send_paper: false } }))
    expect(screen.getAllByTestId('appeal-add-full')).toHaveLength(1)
  })

  it('the tenth paper sent: "received", and that no more can be taken here, both spoken', async () => {
    await show()
    mock.getClaimStatus.mockResolvedValue(status({ family: { ...FREE, may_send_paper: false, last_sent_at: '2026-12-30T11:00:00.000Z' } }))
    press('appeal-paper-file')
    await waitFor(() => expect(spoken()).toEqual([claimT('document.uploading'), claimT('appeal.paper_received'), claimT('appeal.add_full')]))
  })

  it('a chosen file over the limit is ⛔ sent: it says so at once', async () => {
    await show()
    mock.files.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://big', name: 'big.pdf', mimeType: 'application/pdf', size: 10 * 1024 * 1024 + 1 }] })
    press('appeal-paper-file')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.paper_too_large')))
    expect(mock.sendPaper).not.toHaveBeenCalled()
  })

  it('a camera photo is judged by the server, ⛔ by the size the phone states (on Android that is the original’s, ⛔ the sent copy’s)', async () => {
    await show()
    mock.camera.mockResolvedValue({ canceled: false, assets: [{ uri: 'file://p.jpg', fileName: 'p.jpg', mimeType: 'image/jpeg', fileSize: 10 * 1024 * 1024 + 1 }] })
    press('appeal-paper-photo')
    await waitFor(() => expect(outcome()).toBe(claimT('appeal.paper_received')))
    expect(mock.sendPaper).toHaveBeenCalledTimes(1)
  })

  it('two quick taps open ONE picker', async () => {
    await show()
    const answer = held<{ canceled: boolean; assets: null }>()
    mock.files.mockReturnValue(answer.p)
    act(() => {
      fireEvent.click(screen.getByTestId('appeal-paper-file'))
      fireEvent.click(screen.getByTestId('appeal-paper-file'))
    })
    await act(async () => answer.settle({ canceled: true, assets: null }))
    expect(mock.files).toHaveBeenCalledTimes(1)
  })

  it.each([
    ['the camera is not allowed', () => mock.permission.mockResolvedValue({ granted: false }), 'document.permission_needed'],
    ['the camera breaks', () => mock.camera.mockRejectedValue(new Error('no camera')), 'appeal.add_failed'],
    ['nothing was picked', () => mock.camera.mockResolvedValue({ canceled: true, assets: null }), null],
  ])('%s: ⛔ request', async (_, given, line) => {
    given()
    await show()
    press('appeal-paper-photo')
    if (line !== null) await waitFor(() => expect(screen.queryByTestId('appeal-paper-outcome')?.textContent).toBe(claimT(line)))
    else await act(async () => { await Promise.resolve() })
    expect(mock.sendPaper).not.toHaveBeenCalled()
    expect(spoken()).toEqual(line === null ? [] : [claimT(line)])
  })
})

it('⛔ the words or the file on disk: the two mutations are never kept', async () => {
  for (const o of [APPEAL_WORDS_MUTATION_OPTIONS, APPEAL_PAPER_MUTATION_OPTIONS]) expect(o).toMatchObject({ gcTime: 0, networkMode: 'always', meta: { persist: false } })
  await show()
  mock.callTimeoutMs = 5_000
  mock.sendWords.mockReturnValue(new Promise(() => undefined))
  type('ZZ-private')
  press('appeal-words-send')
  const { PEER_REQUEST_DEHYDRATE_OPTIONS } = await import('../../components/peer-request/peer-request-cache')
  expect(JSON.stringify(dehydrate(client, PEER_REQUEST_DEHYDRATE_OPTIONS))).not.toContain('ZZ-private')
  // The provider writes only a PAUSED mutation that does not say `persist: false`: ask its own filter about this one as if it had paused.
  const [mutation] = client.getMutationCache().getAll()
  expect(JSON.stringify(mutation!.state.variables)).toContain('ZZ-private')
  const paused = { state: { ...mutation!.state, isPaused: true }, options: mutation!.options }
  expect(PEER_REQUEST_DEHYDRATE_OPTIONS.shouldDehydrateMutation!(paused as never)).toBe(false)
})
