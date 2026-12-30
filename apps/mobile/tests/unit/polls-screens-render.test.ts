// @vitest-environment jsdom
// Story 7.22 (AC 5 to 8, 11, 15; M1 to M17) — the member's poll screens MOUNTED (`app/(polls)/index.tsx`, `app/(polls)/[surveyId].tsx`, `<PollsEntry>`), with the
// real `t()` in both languages, the real query hooks and a small server behind a mocked `pollApi`.
//
// What this does ⛔ prove: layout (a Tamagui button cut to one line, font size 2.0) and TalkBack. The harness mocks Tamagui; those need the emulator pass.
import '@testing-library/jest-dom/vitest'
import { createElement, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@twt/api-client'
import { t as realT } from '@twt/i18n'
import { MemberSurveyResponse, type MemberSurveyListItem } from '@twt/contracts'

const ID = '11111111-1111-4111-8111-111111111111'
const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'

const mock = vi.hoisted(() => ({
  locale: 'hi' as 'en' | 'hi',
  session: { memberId: 'm-1', pariwarId: 'p-1' } as { memberId: string; pariwarId: string } | null,
  list: vi.fn(),
  get: vi.fn(),
  submitResponse: vi.fn(),
  announce: vi.fn(),
  push: vi.fn(),
  back: vi.fn(),
  barOptions: vi.fn(),
  surveyId: '',
}))

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  type ListProps = { data: unknown[]; renderItem: (x: { item: unknown }) => ReactNode; keyExtractor: (x: unknown) => string; ListHeaderComponent?: ReactNode }
  return {
    Platform: { OS: 'android' },
    ScrollView: ({ children, refreshControl }: { children?: ReactNode; refreshControl?: ReactNode }) => createElement('div', null, refreshControl, children),
    // The pull itself cannot be done in jsdom: a button stands for it.
    RefreshControl: ({ onRefresh }: { onRefresh?: () => void }) => createElement('button', { onClick: onRefresh }, 'PULL'),
    FlatList: (p: ListProps) => createElement('div', { 'data-testid': 'list' }, p.ListHeaderComponent, ...p.data.map((item) => createElement('div', { key: p.keyExtractor(item) }, p.renderItem({ item })))),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; accessibilityRole?: string; accessibilityElementsHidden?: boolean; accessibilityLiveRegion?: string }
  const box = ({ children, accessibilityElementsHidden }: P) => createElement('div', accessibilityElementsHidden ? { 'aria-hidden': true } : null, children)
  return {
    Text: ({ children, accessibilityRole, accessibilityLiveRegion }: P) =>
      createElement('span', { role: accessibilityRole === 'header' ? 'heading' : accessibilityRole === 'alert' ? 'alert' : undefined, 'data-live': accessibilityLiveRegion }, children),
    XStack: box,
    YStack: box,
    Button: (p: P & { onPress?: () => void; disabled?: boolean; accessibilityLabel?: string; accessibilityState?: { checked?: boolean; selected?: boolean } }) =>
      createElement(
        'button',
        { onClick: p.onPress, disabled: p.disabled, role: p.accessibilityRole, 'aria-label': p.accessibilityLabel, 'aria-checked': p.accessibilityState?.checked },
        p.children,
      ),
  }
})
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useLocale: () => ({ locale: mock.locale }),
    useT: () => (key: string, params?: Record<string, unknown>, opts?: { namespace?: string }) => t(key, params as never, { locale: mock.locale, ...opts } as never),
  }
})
vi.mock('expo-router', () => ({
  Stack: {
    Screen: ({ options }: { options: unknown }) => {
      mock.barOptions(options)
      return null
    },
  },
  useRouter: () => ({ push: mock.push, back: mock.back }),
  useLocalSearchParams: () => ({ surveyId: mock.surveyId }),
}))
// The poll's own page remembers on the phone that the member was asked about it (Story 7.29; `poll-prompt-memory.test.ts`).
vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: mock.session, isLoading: false }) }))
vi.mock('../../lib/announce', () => ({ announce: (text: string) => mock.announce(text) }))
vi.mock('../../lib/turnstile', () => ({ getTurnstileToken: async () => 'token' }))
vi.mock('../../lib/poll-api', () => ({
  pollApi: {
    list: (...a: unknown[]) => mock.list(...a),
    get: (...a: unknown[]) => mock.get(...a),
    submitResponse: (...a: unknown[]) => mock.submitResponse(...a),
  },
}))

import PollScreen from '../../app/(polls)/[surveyId]'
import PollsListScreen from '../../app/(polls)/index'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'
import { PollsEntry } from '../../components/polls/PollsEntry'

const w = (key: string, params?: Record<string, string | number>) => realT(key, params as never, { locale: mock.locale, namespace: 'polls' } as never)

const option = (option_id: string, en: string, hi: string) => ({ option_id, option_text: en, option_text_hi: hi, meaning: `${en} means this.`, meaning_hi: `${hi} का यह मतलब है।` })
function poll(over: Partial<MemberSurveyResponse> = {}): MemberSurveyResponse {
  return MemberSurveyResponse.parse({
    survey_id: ID, view: 'to_vote', title: 'Drives', title_hi: 'ड्राइव', body: 'Tell us.', body_hi: 'बताइए।', valid_until: '2027-01-12T04:30:00.000Z',
    questions: [{ question_id: ID, question_text: 'How many?', question_text_hi: 'कितने?', type: 'single_choice', options: [option(A, 'Two', 'दो'), option(B, 'Three', 'तीन')] }],
    result: null, decision: null, ...over,
  })
}
const RESULT = { votes: 3, choices: [{ option_id: A, share_pct: 67 }, { option_id: B, share_pct: 33 }] }
const DECISION = { heading: 'plain' as const, option_ids: [B], other: null, reason: { text: 'Two is too few.', text_hi: 'दो बहुत कम है।' } }
const STOPPED = poll({ view: 'stopped', title: null, title_hi: null, body: null, body_hi: null, valid_until: null, questions: [] })
const conflict = (code: string, status = 409) => Promise.reject(new ApiError(status, code, 'x'))

let qc: QueryClient
/** The app's own defaults, so that what the poll queries say about themselves is what counts. */
const show = (el: ReactNode) => render(createElement(QueryClientProvider, { client: qc }, el))
const open = () => show(createElement(PollScreen))
const text = () => document.body.textContent
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const choice = (name: RegExp) => screen.getByRole('radio', { name })

beforeEach(() => {
  vi.clearAllMocks()
  qc = new QueryClient({ defaultOptions: { queries: { staleTime: 3_600_000, gcTime: 604_800_000, retry: 1, retryDelay: 1, refetchOnWindowFocus: false } } })
  mock.locale = 'hi'
  mock.surveyId = ID
  mock.session = { memberId: 'm-1', pariwarId: 'p-1' }
  mock.get.mockResolvedValue(poll())
  mock.list.mockResolvedValue({ items: [], next_offset: null, may_ask: true })
  mock.submitResponse.mockResolvedValue({ survey_id: ID, submitted_at: '2027-01-05T00:00:00.000Z' })
})
afterEach(cleanup)

describe('voting (M1, M2, M3, M16)', () => {
  it.each(['hi', 'en'] as const)('⭐⭐ %s: what a member reads before voting, with what each choice would mean, and ⛔ no number', async (locale) => {
    mock.locale = locale
    open()
    await screen.findByRole('radio', { name: locale === 'hi' ? 'दो. दो का यह मतलब है।' : 'Two. Two means this.' })
    for (const key of ['advisory_notice', 'one_answer_notice', 'choose_one', 'submit']) expect(text()).toContain(w(key))
    for (const words of locale === 'hi' ? ['ड्राइव', 'बताइए।', 'कितने?', 'तीन का यह मतलब है।'] : ['Drives', 'Tell us.', 'How many?', 'Three means this.']) expect(text()).toContain(words)
    expect(text()).not.toMatch(/\d/)
    expect(mock.get).toHaveBeenCalledWith('p-1', ID)
    expect(mock.list).not.toHaveBeenCalled() // ⛔ not looked for in the pages of the list
  })

  it('⭐ nothing chosen: said, and nothing is sent; the words go when a choice is made', async () => {
    open()
    await screen.findByRole('radio', { name: /^दो/ })
    press(w('submit'))
    expect(screen.getByRole('alert')).toHaveTextContent('कृपया पहले कोई विकल्प चुनें।')
    expect(screen.getByRole('alert')).toHaveAttribute('data-live', 'assertive')
    expect(mock.submitResponse).not.toHaveBeenCalled()
    fireEvent.click(choice(/^दो/))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('⭐⭐ the vote is sent once with its key, the poll is loaded again, and the result is there; M3 and the votes are spoken once', async () => {
    open()
    fireEvent.click(await screen.findByRole('radio', { name: /^तीन/ }))
    expect(choice(/^तीन/)).toHaveAttribute('aria-checked', 'true')
    let answer!: () => void
    mock.submitResponse.mockImplementation(() => new Promise((r) => (answer = () => r({}))))
    mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
    press(w('submit'))
    const sending = await screen.findByRole('button', { name: w('submitting') })
    expect(sending).toBeDisabled()
    fireEvent.click(sending)
    await waitFor(() => expect(mock.submitResponse).toHaveBeenCalledTimes(1))
    await act(async () => answer())
    await screen.findByText('अब तक मत: 3')
    expect(mock.submitResponse).toHaveBeenCalledWith('p-1', ID, [{ question_id: ID, selected_option_ids: [B] }], 'token', expect.stringMatching(/.{9,}/))
    for (const line of ['धन्यवाद। आपका मत दर्ज हो गया है।', 'दो: 67%', 'तीन: 33%', 'तीन का यह मतलब है।']) expect(text()).toContain(line)
    expect(text()).not.toContain(w('shares_note'))
    // ⛔ Nothing says which one was theirs, and the form is gone.
    expect(screen.queryByRole('radio')).toBeNull()
    expect(mock.announce.mock.calls).toEqual([['धन्यवाद। आपका मत दर्ज हो गया है। अब तक मत: 3']])
  })

  it('⭐ a multiple-choice poll: check boxes, several ticks, and why the shares add up to more than 100% (M13)', async () => {
    const multi = poll().questions.map((q) => ({ ...q, type: 'multi_choice' as const }))
    mock.get.mockResolvedValue(poll({ questions: multi }))
    open()
    fireEvent.click(await screen.findByRole('checkbox', { name: /^दो/ }))
    fireEvent.click(screen.getByRole('checkbox', { name: /^तीन/ }))
    expect(text()).toContain(w('choose_any'))
    mock.get.mockResolvedValue(poll({ view: 'voted', questions: multi, result: { ...RESULT, choices: [{ option_id: A, share_pct: 100 }, { option_id: B, share_pct: 67 }] } }))
    press(w('submit'))
    await screen.findByText(w('shares_note'))
    expect(mock.submitResponse.mock.calls[0]![2]).toEqual([{ question_id: ID, selected_option_ids: [A, B] }])
  })
})

describe('a vote whose answer was lost, or that was not taken (AC 15, M12, M14)', () => {
  const vote = async () => {
    open()
    fireEvent.click(await screen.findByRole('radio', { name: /^दो/ }))
    press(w('submit'))
  }

  it.each(['survey.already_responded', 'survey.idempotency_in_progress', 'survey.invalid_state'])('⭐⭐ %s, and the poll says they voted: the result, ⛔ not an error', async (code) => {
    mock.submitResponse.mockImplementation(() => {
      mock.get.mockResolvedValue(poll({ view: code === 'survey.invalid_state' ? 'ended' : 'voted', result: RESULT }))
      return conflict(code)
    })
    await vote()
    await screen.findByText('दो: 67%')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(mock.announce).toHaveBeenCalledWith(w('already_answered')) // the form and its button are gone: said aloud
  })

  it('⭐⭐ the first answer is lost, the second press ends on the result, with the SAME key', async () => {
    mock.submitResponse.mockRejectedValueOnce(new TypeError('Network request failed'))
    await vote()
    expect(await screen.findByRole('alert')).toHaveTextContent('आपका मत नहीं भेजा जा सका। कृपया पुनः प्रयास करें।')
    expect(choice(/^दो/)).toHaveAttribute('aria-checked', 'true')
    mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
    press(w('submit'))
    await screen.findByText('दो: 67%')
    const keys = mock.submitResponse.mock.calls.map((c) => c[4] as string)
    expect(keys).toHaveLength(2)
    expect(new Set(keys).size).toBe(1)
  })

  it.each(['hi', 'en'] as const)('⭐⭐ %s: the first answer is lost and they choose again: the first vote stands, and they are told (M18)', async (locale) => {
    mock.locale = locale
    mock.submitResponse.mockRejectedValueOnce(new TypeError('Network request failed'))
    open()
    fireEvent.click(await screen.findByRole('radio', { name: locale === 'hi' ? /^दो/ : /^Two/ }))
    press(w('submit'))
    await screen.findByRole('alert')
    fireEvent.click(choice(locale === 'hi' ? /^तीन/ : /^Three/))
    mock.submitResponse.mockImplementation(() => {
      mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
      return conflict('survey.other_vote_recorded')
    })
    press(w('submit'))
    await screen.findByText(locale === 'hi' ? 'दो: 67%' : 'Two: 67%')
    expect(screen.getByRole('alert')).toHaveTextContent(
      locale === 'hi' ? 'आपका मत पहले ही दर्ज हो चुका था, इसलिए बाद वाली पसंद नहीं गिनी गई। मत बदला नहीं जा सकता।' : 'Your vote had already been recorded, so this later choice was not counted. A vote cannot be changed.',
    )
    expect(mock.announce).toHaveBeenCalledWith(w('not_counted'))
    expect(text()).not.toContain(w('submitted'))
  })

  it.each([
    ['survey.already_responded', 'आप इस मतसंग्रह में पहले ही मत दे चुके हैं।'],
    ['survey.invalid_state', 'इस मतसंग्रह में अब मत नहीं दिया जा सकता।'],
    ['survey.idempotency_in_progress', 'आपका मत नहीं भेजा जा सका। कृपया पुनः प्रयास करें।'],
  ])('%s, and the poll still says "vote": M14', async (code, words) => {
    mock.submitResponse.mockImplementation(() => conflict(code))
    await vote()
    expect(await screen.findByRole('alert')).toHaveTextContent(words)
    expect(screen.getByRole('alert')).toHaveAttribute('data-live', 'assertive') // spoken, ⛔ not only shown
    expect(mock.get).toHaveBeenCalledTimes(2) // it was loaded again
  })

  it('⭐ it ended meanwhile and they had not voted: the poll is not there for them any more (M17)', async () => {
    mock.submitResponse.mockImplementation(() => {
      mock.get.mockImplementation(() => conflict('survey.not_found', 404))
      return conflict('survey.invalid_state')
    })
    await vote()
    expect(await screen.findByText('यह मतसंग्रह नहीं खोला जा सकता।')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: w('retry') })).toBeNull()
  })

  it('⭐⭐ the vote is in but the result cannot be loaded: M12, ⛔ never the form again; "Try again" shows it', async () => {
    mock.submitResponse.mockImplementation(async () => {
      mock.get.mockImplementation(() => conflict('x', 500))
      return {}
    })
    await vote()
    expect(await screen.findByText('आपका मत दर्ज है। परिणाम लोड नहीं हो सका। पुनः प्रयास करें।')).toBeInTheDocument()
    expect(screen.queryByRole('radio')).toBeNull()
    expect(mock.announce.mock.calls).toEqual([[w('result_error')]]) // M12 is spoken
    mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
    press(w('retry'))
    await screen.findByText('दो: 67%')
    expect(mock.announce).toHaveBeenCalledTimes(2) // then M3 and the votes, once
  })
})

describe('another poll opened while one is on the screen', () => {
  const OTHER = '22222222-2222-4222-8222-222222222222'
  const both = () => {
    const el = createElement(QueryClientProvider, { client: qc }, createElement(PollScreen))
    const view = render(el)
    return (id: string) => {
      mock.surveyId = id
      view.rerender(createElement(QueryClientProvider, { client: qc }, createElement(PollScreen)))
    }
  }

  it('⭐⭐ after a vote: the next poll, not voted in, never says "your vote is recorded"', async () => {
    const go = both()
    fireEvent.click(await screen.findByRole('radio', { name: /^दो/ }))
    mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
    press(w('submit'))
    await screen.findByText(w('submitted'))
    mock.get.mockResolvedValue(poll({ survey_id: OTHER, view: 'decided', decision: { ...DECISION, heading: 'most_votes', reason: null } }))
    go(OTHER)
    await screen.findByText(w('did_not_vote'))
    expect(text()).not.toContain(w('submitted'))
    expect(mock.announce).toHaveBeenCalledTimes(1)
  })

  it('⭐ the ticks and the submission key belong to one poll', async () => {
    const go = both()
    fireEvent.click(await screen.findByRole('radio', { name: /^दो/ }))
    mock.submitResponse.mockRejectedValue(new TypeError('Network request failed'))
    press(w('submit'))
    await screen.findByRole('alert')
    go(OTHER)
    await waitFor(() => expect(screen.getByRole('radio', { name: /^दो/ })).toHaveAttribute('aria-checked', 'false'))
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(choice(/^तीन/))
    press(w('submit'))
    await waitFor(() => expect(mock.submitResponse).toHaveBeenCalledTimes(2))
    const [first, second] = mock.submitResponse.mock.calls
    expect([first![1], second![1]]).toEqual([ID, OTHER])
    expect(second![4]).not.toBe(first![4])
  })
})

describe('after the end (M4, M6 to M10)', () => {
  it('⭐ ended and not decided', async () => {
    mock.get.mockResolvedValue(poll({ view: 'ended', result: RESULT }))
    open()
    await screen.findByText('मतदान समाप्त हो गया है। निर्णय जल्द ही प्रकाशित किया जाएगा।')
    expect(text()).toContain('कुल मत: 3')
    expect(text()).not.toContain(w('submitted')) // said only right after the vote
    expect(mock.announce).not.toHaveBeenCalled()
  })

  it('⭐⭐ decided, for one who voted: the result, the heading, the decision and the reason', async () => {
    mock.get.mockResolvedValue(poll({ view: 'decided_voted', result: RESULT, decision: DECISION }))
    open()
    expect(await screen.findByRole('heading', { name: 'हमारा निर्णय' })).toBeInTheDocument()
    for (const words of ['दो: 67%', 'यह सबसे अधिक मत पाने वाला विकल्प नहीं है। कारण:', 'दो बहुत कम है।']) expect(text()).toContain(words)
    expect(text()).not.toContain(w('did_not_vote'))
    expect(text()).not.toContain(w('ended_undecided'))
  })

  it('⭐⭐ decided, for one who did not vote: that they did not, and the decision, ⛔ no number', async () => {
    mock.get.mockResolvedValue(poll({ view: 'decided', decision: { ...DECISION, heading: 'most_votes', reason: null } }))
    open()
    expect(await screen.findByRole('heading', { name: 'हमारा निर्णय: सबसे अधिक मत पाने वाला विकल्प' })).toBeInTheDocument()
    expect(text()).toContain('आपने इस मतसंग्रह में मत नहीं दिया।')
    expect(text()).toContain('तीन')
    expect(text()).not.toContain(w('reason_heading'))
    expect(text()).not.toMatch(/\d/)
  })

  it('⭐ stopped: only that (M10)', async () => {
    mock.get.mockResolvedValue(STOPPED)
    open()
    await screen.findByRole('heading', { name: 'रोका गया मतसंग्रह' })
    expect(text()).toBe(w('stopped_title') + w('stopped_line') + w('back'))
  })

  it('a poll that could not be loaded has a button and can be pulled, as its words say, and is spoken', async () => {
    mock.get.mockImplementation(() => conflict('x', 500))
    open()
    expect(await screen.findByRole('alert')).toHaveTextContent(w('list_error'))
    await waitFor(() => expect(mock.announce).toHaveBeenCalledWith(w('list_error')))
    mock.get.mockImplementation(() => new Promise(() => undefined))
    press('PULL')
    await screen.findByText(w('loading'))
    expect(screen.getByRole('button', { name: 'PULL' })).toBeTruthy() // the control stays while it reads, ⛔ or the pull ends half-way
    cleanup()
    mock.get.mockImplementation(() => conflict('x', 500))
    qc.clear()
    open()
    await screen.findByRole('alert')
    mock.get.mockResolvedValue(poll())
    press('PULL')
    await screen.findByRole('radio', { name: /^दो/ })
  })

  it('a 404 is read once, has no button to try again, and is spoken', async () => {
    mock.get.mockImplementation(() => conflict('survey.not_found', 404))
    open()
    expect(await screen.findByRole('alert')).toHaveTextContent(w('not_available'))
    expect(screen.queryByRole('button', { name: w('retry') })).toBeNull()
    expect(mock.announce).toHaveBeenCalledWith(w('not_available'))
    expect(mock.get).toHaveBeenCalledTimes(1)
  })

  it('⭐⭐ what the poll says of itself is news to the list under it: it is read again (a stopped poll must not keep its words there)', async () => {
    mock.get.mockResolvedValue(STOPPED)
    mock.list.mockResolvedValue({ items: [], next_offset: null, may_ask: true })
    show(createElement('div', null, createElement(PollsEntry), createElement(PollScreen)))
    await screen.findByRole('heading', { name: w('stopped_title') })
    await waitFor(() => expect(mock.list.mock.calls.length).toBeGreaterThan(1))
  })

  it('⭐ the vote is taken and the poll is still being read: it says so, ⛔ not only "Loading…"', async () => {
    open()
    fireEvent.click(await screen.findByRole('radio', { name: /^दो/ }))
    mock.get.mockImplementation(() => new Promise(() => undefined))
    press(w('submit'))
    await screen.findByText(w('loading'))
    expect(text()).toContain(w('submitted'))
  })
})

describe('the top bar (7.22 follow-ups)', () => {
  // The group's Stack shows the bar with the arrow back to the list (`top-bar-titles-render.test.ts`): a screen that hid it would leave
  // no arrow at all.
  it('⛔ neither screen hides it or sets it, while loading and once loaded', async () => {
    open()
    await screen.findByRole('radio', { name: /^दो/ })
    cleanup()
    show(createElement(PollsListScreen))
    await screen.findByText(w('list_empty'))
    expect(mock.barOptions).not.toHaveBeenCalled()
  })
})

describe('the list and the way in (M10, M11, M15)', () => {
  const item = (n: number, view: MemberSurveyListItem['view'], over: Partial<MemberSurveyListItem> = {}): MemberSurveyListItem => ({
    survey_id: `00000000-0000-4000-8000-00000000000${n}`, view, title: `T${n}`, title_hi: `शीर्षक ${n}`, body: null, body_hi: null, valid_until: '2027-01-12T04:30:00.000Z', ...over,
  })
  const ALL = [item(1, 'to_vote'), item(2, 'voted'), item(3, 'ended'), item(4, 'decided_voted'), item(5, 'decided'), item(6, 'stopped', { title: null, title_hi: null, valid_until: null })]

  it('⭐⭐ each poll with its words; the last date only while it is open; a stopped one says so', async () => {
    mock.list.mockResolvedValue({ items: ALL, next_offset: null, may_ask: true })
    show(createElement(PollsListScreen))
    await screen.findByTestId('list')
    const rows = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label'))
    const until = expect.stringMatching(/मतदान की अंतिम तिथि: 12 जनवरी 2027.*10:00/)
    expect(rows).toEqual([until, until, 'शीर्षक 3. मतदान समाप्त', 'शीर्षक 4. निर्णय हो चुका है', 'शीर्षक 5. निर्णय हो चुका है', 'रोका गया मतसंग्रह. हमें इस मतसंग्रह में एक गलती मिली, इसलिए इसे रोक दिया गया है। इसके मत गिने नहीं जाएँगे।'])
    expect(rows[0]).toMatch(/^शीर्षक 1\. मत दें\. /)
    expect(rows[1]).toMatch(/^शीर्षक 2\. आपने मत दे दिया है\. /)
    fireEvent.click(screen.getAllByRole('button')[0]!)
    expect(mock.push).toHaveBeenCalledWith('/(polls)/00000000-0000-4000-8000-000000000001')
  })

  it('⭐ the way in counts the open polls not voted in, shows no number when there are none, and nothing without any poll', async () => {
    mock.list.mockResolvedValue({ items: [...ALL, item(7, 'to_vote')], next_offset: null, may_ask: true })
    const first = show(createElement(PollsEntry))
    expect(await screen.findByRole('button', { name: 'मतसंग्रह: 2' })).toHaveTextContent('2')
    expect(text()).toContain('यह मतसंग्रह आपकी राय जानने के लिए है।')
    first.unmount()
    mock.list.mockResolvedValue({ items: ALL.slice(1), next_offset: null, may_ask: true })
    const second = show(createElement(PollsEntry))
    expect(await screen.findByRole('button', { name: 'मतसंग्रह' })).not.toHaveTextContent(/\d/)
    second.unmount()
    mock.list.mockResolvedValue({ items: [], next_offset: null, may_ask: true })
    show(createElement(PollsEntry))
    await waitFor(() => expect(mock.list).toHaveBeenCalledTimes(3))
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull())
  })
})

describe('⭐⭐ a shared phone, and an hour-old answer (`polls-cache.ts`)', () => {
  it('the next member on this phone never sees what the last one may see', async () => {
    mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
    const first = open()
    await screen.findByText('दो: 67%')
    first.unmount()
    mock.session = { memberId: 'm-2', pariwarId: 'p-1' }
    mock.get.mockReturnValue(new Promise(() => undefined))
    open()
    expect(text()).toContain(w('loading'))
    expect(text()).not.toContain('67%')
  })

  it('⭐ what was ticked is not kept after the press', async () => {
    open()
    fireEvent.click(await screen.findByRole('radio', { name: /^दो/ }))
    mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
    press(w('submit'))
    await screen.findByText('दो: 67%')
    cleanup()
    await waitFor(() => expect(qc.getMutationCache().getAll()).toEqual([]))
  })

  it('nothing of a poll is written to the phone`s disk, and a poll that was stopped is asked for again at each visit', async () => {
    mock.get.mockResolvedValue(poll({ view: 'voted', result: RESULT }))
    mock.list.mockResolvedValue({ items: [], next_offset: null, may_ask: true })
    const first = show(createElement('div', null, createElement(PollScreen), createElement(PollsEntry)))
    await screen.findByText('दो: 67%')
    expect(qc.getQueryCache().getAll().length).toBeGreaterThan(0)
    expect(dehydrate(qc, PEER_REQUEST_DEHYDRATE_OPTIONS).queries).toEqual([])
    first.unmount()
    mock.get.mockResolvedValue(STOPPED)
    open()
    await screen.findByRole('heading', { name: 'रोका गया मतसंग्रह' })
  })
})
