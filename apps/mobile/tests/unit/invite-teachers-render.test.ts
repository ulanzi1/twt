// @vitest-environment jsdom
// Story 13.7 (Task 5; AC1, AC3, AC4, AC6, AC11) — the invite screen and its Home entry, EXECUTED with React DOM, a REAL query client and the
// REAL copy; native layout, a real screen reader and what WhatsApp / SMS do with the text need a device.
//   · the order: heading, one line, the message, three equal buttons; the text sent IS the preview;
//   · the link: buttons wait ≤ 3 s; a failure / `null` / a timeout ⇒ today's message; a late answer updates the preview; the body sent is ⛔
//     anything (the call takes ⛔ argument but its signal);
//   · the cap: the words replace the SMS button at the 100th opening, spoken once; the button comes back at IST midnight with the screen
//     open, on focus and on foreground; a cap met since the button was drawn opens ⛔ composer;
//   · a failed opening: one spoken line, cleared by the next press; `busy` changes nothing;
//   · the entry: only for a member who has joined and has ⛔ standing death report; absent while either read is loading or failed; ⛔ a request.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { t as translate } from '@twt/i18n'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  store: new Map<string, string>(),
  link: vi.fn(),
  nextStep: vi.fn(),
  openURL: vi.fn(async () => undefined as unknown),
  share: vi.fn(async () => ({})),
  push: vi.fn(),
  replace: vi.fn(),
  announce: vi.fn(),
  os: 'ios' as 'ios' | 'android',
  locale: 'en' as 'en' | 'hi',
  feeCardsShown: true,
  focus: () => undefined as void,
  foreground: () => undefined as void,
}))

vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: { getItem: (k: string) => mock.store.get(k) ?? null, setItem: (k: string, v: string) => void mock.store.set(k, v), removeItem: (k: string) => void mock.store.delete(k) },
}))
vi.mock('../../lib/member-api', () => ({ memberAuth: { memberInviteLink: mock.link, memberJoiningNextStep: mock.nextStep } }))
vi.mock('../../lib/session-context', () => ({ useSession: () => ({ session: { memberId: 'm', pariwarId: 'p' }, isLoading: false }) }))
vi.mock('../../lib/trust-name', () => ({ configuredTrustName: () => 'The Trust' }))
vi.mock('../../components/fee/useFeeCardsGate', () => ({ useFeeCardsGate: () => ({ feeCardsShown: mock.feeCardsShown }) }))
vi.mock('@twt/i18n/react', () => ({
  useLocale: () => ({ locale: mock.locale, setLocale: () => undefined }),
  useT: () => (key: string, params?: Record<string, string>, o?: { namespace?: string }) => translate(key, params, { locale: mock.locale, ...o } as never),
}))
vi.mock('expo-router', async () => {
  const { useEffect, createElement: h } = await import('react')
  return {
    Stack: { Screen: ({ options }: { options: { title: string } }) => h('title', null, options.title) },
    useRouter: () => ({ push: mock.push, replace: mock.replace }),
    useFocusEffect: (effect: () => void | (() => void)) => {
      useEffect(() => {
        mock.focus = () => void effect()
        return effect()
      }, [effect])
    },
  }
})
vi.mock('react-native', async () => {
  const { createElement: h } = await import('react')
  return {
    ScrollView: ({ children }: { children: React.ReactNode }) => h('main', null, children),
    Share: { share: mock.share },
    Linking: { openURL: mock.openURL },
    Platform: { get OS() { return mock.os } },
    AccessibilityInfo: { announceForAccessibility: mock.announce },
    AppState: {
      addEventListener: (_e: string, cb: (s: string) => void) => {
        mock.foreground = () => cb('active')
        return { remove: () => undefined }
      },
    },
  }
})
vi.mock('tamagui', async () => {
  const { createElement: h } = await import('react')
  type P = { children?: React.ReactNode; testID?: string; accessibilityRole?: string; accessibilityLiveRegion?: string }
  const box = ({ children, testID, accessibilityRole, accessibilityLiveRegion, ...style }: P) => h('div', {
    'data-testid': testID,
    role: accessibilityRole === 'alert' ? 'alert' : undefined,
    'aria-live': accessibilityLiveRegion as 'polite' | 'assertive' | undefined,
    'data-style': JSON.stringify(style),
  }, children)
  return {
    H2: ({ children }: P) => h('h2', null, children),
    Paragraph: box, Text: box, YStack: box,
    Spinner: ({ testID, accessibilityLabel }: P & { accessibilityLabel?: string }) => h('span', { 'data-testid': testID, 'aria-label': accessibilityLabel }),
    Button: ({ children, onPress, disabled, testID, accessible, accessibilityRole, accessibilityLabel, accessibilityState, ...style }: P & Record<string, unknown>) =>
      h('button', {
        onClick: onPress as () => void, disabled: disabled as boolean, 'data-testid': testID, 'aria-label': accessibilityLabel as string,
        'data-a11y': `${String(accessible)}/${String(accessibilityRole)}/${JSON.stringify(accessibilityState ?? null)}`,
        'data-style': JSON.stringify(style),
      }, children as React.ReactNode),
  }
})

import InviteTeachersScreen from '../../app/(settings)/invite-teachers'
import { joiningNextStepKey } from '../../components/fee/joining-next-step-cache'
import { InviteTeachersEntry } from '../../components/invite/InviteTeachersEntry'
import { InviteLandingSlot } from '../../components/invite/InviteLandingSlot'
import { INVITE_LINK_WAIT_MS } from '../../components/invite/useInviteLink'
import { smsInviteUrl, whatsAppInviteUrl } from '../../lib/invite-share'
import { INVITE_SMS_DAILY_CAP, inviteSmsKey } from '../../lib/invite-sms-cap'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'

const LINK = 'https://links.example.org/invite?c=Ab3dE5gH9kLm'
const INVITE = { invite: { link: LINK, inviterName: 'Sushil Kumar', pariwarNameEn: 'Bihar Family', pariwarNameHi: 'बिहार परिवार' } }
const WITH_LINK = `I am inviting you to join Bihar Family. Here we financially help each other during difficult times. ${LINK} - Sushil Kumar`
const LINKLESS = 'I am inviting you to join The Trust. Here we financially help each other during difficult times.'
const NOW = new Date('2026-12-24T18:29:30.000Z') // 23:59:30 IST
const opened = (count: number) => mock.store.set(inviteSmsKey('m'), JSON.stringify({ date: '2026-12-24', count }))

let client: QueryClient
const mount = (el: React.ReactElement) => render(createElement(QueryClientProvider, { client }, el))
const tick = (ms = 0) => act(async () => void (await vi.advanceTimersByTimeAsync(ms)))
async function screenUp(): Promise<void> {
  mount(createElement(InviteTeachersScreen))
  await tick()
}
const press = async (id: string) => {
  fireEvent.click(screen.getByTestId(id))
  await tick()
}
const preview = () => screen.getByTestId('invite-preview').textContent

beforeEach(() => {
  vi.useFakeTimers({ now: NOW })
  mock.store.clear()
  mock.locale = 'en'
  mock.os = 'ios'
  mock.feeCardsShown = true
  mock.link.mockReset().mockResolvedValue(INVITE)
  mock.nextStep.mockReset()
  mock.openURL.mockReset().mockResolvedValue(undefined)
  for (const f of [mock.share, mock.push, mock.replace, mock.announce]) f.mockClear()
  client = new QueryClient()
})
afterEach(() => {
  cleanup()
  client.clear()
  vi.useRealTimers()
})

describe('the screen (AC1, AC11)', () => {
  it('heading, one line, the message, then three buttons of EQUAL weight, each a labelled button ≥ 48 dp that wraps', async () => {
    await screenUp()
    expect(document.querySelector('main')!.textContent).toMatch(
      /Invite a colleague.*If you think a colleague would find this useful, you can send them a message\..*Your message \(you can change it before sending\).*I am inviting you.*WhatsApp.*Please share with up to 5 people at a time\..*SMS.*Other apps/s,
    )
    const buttons = within(document.querySelector('main')!).getAllByRole('button')
    expect(buttons.map((b) => b.getAttribute('aria-label'))).toEqual(['WhatsApp', 'SMS', 'Other apps'])
    expect(new Set(buttons.map((b) => b.getAttribute('data-style'))).size).toBe(1)
    expect(JSON.parse(buttons[0]!.getAttribute('data-style')!)).toMatchObject({ height: 'auto', minH: 56, noTextWrap: true })
    for (const b of buttons) expect(b.getAttribute('data-a11y')).toBe('true/button/{"disabled":false}')
  })
  it('in Hindi: the Hindi message, with the Pariwar\'s Hindi name', async () => {
    mock.locale = 'hi'
    await screenUp()
    expect(preview()).toBe(`आपको बिहार परिवार से जुड़ने का निमंत्रण है। यहाँ हम मुश्किल समय में एक-दूसरे की आर्थिक मदद करते हैं। ${LINK} - Sushil Kumar`)
  })
})

describe('the text sent IS the preview (AC3, AC6)', () => {
  it('each channel carries exactly the previewed message; ⛔ "sent" is ever claimed', async () => {
    await screenUp()
    expect(preview()).toBe(WITH_LINK)
    const before = document.body.textContent
    await press('invite-whatsapp')
    await press('invite-sms')
    await press('invite-other')
    expect(mock.openURL.mock.calls).toEqual([[whatsAppInviteUrl(WITH_LINK)], [smsInviteUrl(WITH_LINK, 'ios')]])
    expect(mock.share.mock.calls).toEqual([[{ message: WITH_LINK }]])
    expect(document.body.textContent).toBe(before)
    expect(mock.announce.mock.calls).toEqual([[WITH_LINK]]) // the preview, once; channel presses do not repeat it
  })
  it('the link is asked for ONCE per opening, with ⛔ anything but a signal; the answer is kept OUT of the persisted cache', async () => {
    await screenUp()
    await act(async () => mock.focus())
    expect(mock.link).toHaveBeenCalledTimes(1)
    expect(mock.link.mock.calls[0]).toEqual([expect.any(AbortSignal)])
    const [q] = client.getQueryCache().findAll({ queryKey: ['invite-link'] })
    expect(q!.queryKey).toEqual(['invite-link', 'v1', 'p', 'm'])
    expect(q!.state.status).toBe('success')
    expect(PEER_REQUEST_DEHYDRATE_OPTIONS.shouldDehydrateQuery!(q as never)).toBe(false)
    expect(JSON.stringify([...mock.store])).not.toMatch(/Sushil|Ab3dE5gH9kLm/)
  })
  it.each([
    ['`{ invite: null }`', () => Promise.resolve({ invite: null })],
    ['a failure', () => Promise.reject(new Error('offline'))],
  ])('%s ⇒ today\'s message at once, everything works, ⛔ an error line, ⛔ a retry', async (_l, answer) => {
    mock.link.mockImplementation(answer)
    await screenUp()
    expect(preview()).toBe(LINKLESS)
    expect(mock.announce.mock.calls).toEqual([[LINKLESS]])
    expect(screen.queryByRole('alert')).toBeNull()
    await press('invite-whatsapp')
    expect(mock.openURL).toHaveBeenCalledWith(whatsAppInviteUrl(LINKLESS))
    await tick(10_000)
    expect(mock.link).toHaveBeenCalledTimes(1)
  })
  it.each(['ios', 'android'] as const)('on %s, the 3 s fallback and a LATE answer are announced, and the pressed button is ⛔ remounted (native focus needs a device)', async (os) => {
    mock.os = os
    let answer: (v: unknown) => void = () => undefined
    mock.link.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    await screenUp()
    expect(INVITE_LINK_WAIT_MS).toBe(3_000)
    await tick(INVITE_LINK_WAIT_MS - 1)
    expect(screen.getByTestId('invite-waiting')).toHaveAttribute('aria-label', 'Loading…') // review round 2 (CR2-P4) — the wait has a name
    expect(mock.announce).not.toHaveBeenCalled()
    for (const id of ['invite-whatsapp', 'invite-sms', 'invite-other']) expect(screen.getByTestId(id)).toBeDisabled()
    expect(screen.getByTestId('invite-sms').getAttribute('data-a11y')).toBe('true/button/{"disabled":true}')
    await tick(1)
    expect(preview()).toBe(LINKLESS)
    expect(screen.getByTestId('invite-preview')).toHaveAttribute('aria-live', 'polite')
    expect(mock.announce.mock.calls).toEqual(os === 'ios' ? [[LINKLESS]] : [])
    const whatsapp = screen.getByTestId('invite-whatsapp')
    whatsapp.focus()
    await press('invite-whatsapp')
    expect(mock.openURL).toHaveBeenLastCalledWith(whatsAppInviteUrl(LINKLESS))
    answer(INVITE)
    await tick()
    expect(preview()).toBe(WITH_LINK)
    // Review round 2 (CR2-P6 (c)) — what this CAN show: the late answer redraws the preview and leaves the button the SAME element (a
    // remount would drop a screen reader's focus). Where native focus actually rests is ⛔ shown by jsdom.
    expect(screen.getByTestId('invite-whatsapp')).toBe(whatsapp)
    expect(screen.getByTestId('invite-preview')).toHaveAttribute('aria-live', 'polite')
    expect(mock.announce.mock.calls).toEqual(os === 'ios' ? [[LINKLESS], [WITH_LINK]] : [])
    await press('invite-whatsapp')
    expect(mock.openURL).toHaveBeenLastCalledWith(whatsAppInviteUrl(WITH_LINK))
    expect(mock.announce.mock.calls).toEqual(os === 'ios' ? [[LINKLESS], [WITH_LINK]] : [])
  })
})

describe('the SMS cap (AC4)', () => {
  it('the 100th opening: the words take the button\'s place, spoken ONCE; the other two stay; ⛔ a count is ever shown', async () => {
    opened(INVITE_SMS_DAILY_CAP - 1)
    await screenUp()
    await press('invite-sms')
    expect(screen.queryByTestId('invite-sms')).toBeNull()
    expect(screen.getByTestId('invite-sms-enough')).toHaveTextContent("You've shared enough for today, thanks!")
    expect(mock.announce.mock.calls).toEqual([[WITH_LINK], ["You've shared enough for today, thanks!"]])
    await press('invite-whatsapp')
    await press('invite-other')
    expect(mock.openURL).toHaveBeenCalledTimes(2)
    expect(mock.share).toHaveBeenCalledTimes(1)
    expect(mock.announce).toHaveBeenCalledTimes(2)
    expect(document.body.textContent).not.toMatch(/\b(99|100)\b/)
  })
  it('the button is back at 00:00 IST with the screen open — and ⛔ a moment before', async () => {
    opened(INVITE_SMS_DAILY_CAP)
    await screenUp()
    await tick(29_999)
    expect(screen.queryByTestId('invite-sms')).toBeNull()
    await tick(1)
    expect(screen.getByTestId('invite-sms')).toBeEnabled()
    expect(vi.getTimerCount()).toBeLessThanOrEqual(1) // ⛔ the midnight timer left running (the 3 s wait may still be)
  })
  it.each(['focus', 'foreground'] as const)('re-read on %s', async (how) => {
    opened(INVITE_SMS_DAILY_CAP)
    await screenUp()
    mock.store.clear()
    await act(async () => mock[how]())
    expect(screen.getByTestId('invite-sms')).toBeInTheDocument()
  })
  it('a cap met since the button was drawn: the press opens ⛔ composer and shows the words', async () => {
    await screenUp()
    opened(INVITE_SMS_DAILY_CAP)
    await press('invite-sms')
    expect(mock.openURL).not.toHaveBeenCalled()
    expect(screen.getByTestId('invite-sms-enough')).toBeInTheDocument()
  })
  it('a composer that could not open is ⛔ counted', async () => {
    mock.openURL.mockRejectedValueOnce(new Error('no app'))
    await screenUp()
    await press('invite-sms')
    expect(mock.store.has(inviteSmsKey('m'))).toBe(false)
    await press('invite-sms')
    expect(JSON.parse(mock.store.get(inviteSmsKey('m'))!)).toEqual({ date: '2026-12-24', count: 1 })
  })
})

describe('a channel that could not open (AC3)', () => {
  it('one spoken line; the other channels work; the next press clears it; a second failure is spoken again', async () => {
    mock.openURL.mockRejectedValue(new Error('no app'))
    await screenUp()
    await press('invite-whatsapp')
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(screen.getByRole('alert')).toHaveTextContent('This could not be opened. Please try another way.')
    await press('invite-sms')
    expect(screen.getAllByRole('alert')).toHaveLength(1)
    expect(mock.announce.mock.calls).toEqual([[WITH_LINK], ['This could not be opened. Please try another way.'], ['This could not be opened. Please try another way.']])
    await press('invite-other')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(mock.share).toHaveBeenCalledTimes(1)
  })
  it('a press while another channel is opening changes nothing: ⛔ a line, ⛔ a count', async () => {
    let release: (v?: unknown) => void = () => undefined
    mock.openURL.mockReturnValueOnce(new Promise((resolve) => (release = resolve)))
    await screenUp()
    await press('invite-whatsapp')
    await press('invite-sms')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(mock.store.has(inviteSmsKey('m'))).toBe(false)
    expect(mock.openURL).toHaveBeenCalledTimes(1)
    release()
    await tick()
  })
})

describe('the invite landing (AC8, AC11)', () => {
  it.each([
    ['en', 'An invitation', 'This link invites a colleague to join. You are already signed in to the app, so you do not need to do anything here.'],
    ['hi', 'एक निमंत्रण', 'यह लिंक किसी साथी को जुड़ने का निमंत्रण देता है। आप ऐप में पहले से साइन इन हैं, इसलिए आपको यहाँ कुछ करने की ज़रूरत नहीं है।'],
  ] as const)('review round 2 (CR2-P5) — its words in %s come from the REAL catalog (a mistyped key would show the key)', (locale, title, body) => {
    mock.locale = locale
    mount(createElement(InviteLandingSlot, { code: 'Ab3dE5gH9kLm' }))
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent(title)
    expect(screen.getByText(body)).toBeInTheDocument()
    expect(document.body.textContent).not.toMatch(/invite\.landing_|Ab3dE5gH9kLm/)
  })
  it('its Hindi Home label can wrap in a growing button and still takes the member Home', () => {
    mock.locale = 'hi'
    mount(createElement(InviteLandingSlot, { code: 'Ab3dE5gH9kLm' }))
    const label = translate('not_found.go_home', undefined, { locale: 'hi' })
    const button = screen.getByRole('button', { name: label })
    expect(JSON.parse(button.getAttribute('data-style')!)).toMatchObject({ height: 'auto', minH: 56, noTextWrap: true })
    expect(button.getAttribute('data-a11y')).toBe('true/button/null')
    const textStyle = JSON.parse(within(button).getByText(label).getAttribute('data-style')!)
    expect(textStyle).toMatchObject({ shrink: 1, text: 'center' })
    expect(textStyle).not.toHaveProperty('numberOfLines')
    expect(textStyle).not.toHaveProperty('ellipsis')
    fireEvent.click(button)
    expect(mock.replace).toHaveBeenCalledWith('/(tabs)')
    expect(mock.link).not.toHaveBeenCalled()
  })
})

describe('the Home entry (AC1; QE4 A, QE11 A)', () => {
  const entry = () => mount(createElement(InviteTeachersEntry))
  it('a joined member, ⛔ a standing report: a quiet labelled button ≥ 48 dp; it opens the screen; ⛔ a joining or link request on mount', async () => {
    client.setQueryData(joiningNextStepKey, { nextStep: null })
    entry()
    const button = screen.getByRole('button', { name: 'Invite a colleague' })
    expect(JSON.parse(button.getAttribute('data-style')!)).toMatchObject({ chromeless: true, height: 'auto', minH: 48, noTextWrap: true })
    fireEvent.click(button)
    expect(mock.push).toHaveBeenCalledWith('/(settings)/invite-teachers')
    await tick()
    expect(mock.nextStep).not.toHaveBeenCalled()
    expect(mock.link).not.toHaveBeenCalled()
    // Review round 2 (CR2-P6 (a)) — and ⛔ on a later focus or foreground either, BY CONSTRUCTION: the entry's joining observer is
    // `enabled: false` and it registers ⛔ focus effect of its own (the gate's reads are the fee cards', mocked here).
    expect(client.getQueryCache().find({ queryKey: joiningNextStepKey })!.observers.map((o) => o.options.enabled)).toEqual([false])
    expect(readFileSync(join(__dirname, '../../components/invite/InviteTeachersEntry.tsx'), 'utf8')).not.toMatch(/useFocusEffect|AppState|refetch\(/)
  })
  it('it FOLLOWS the card\'s read: absent while there is ⛔ answer, there once the member has joined', async () => {
    entry()
    expect(screen.queryByRole('button')).toBeNull()
    await act(async () => void client.setQueryData(joiningNextStepKey, { nextStep: 'payment' }))
    await tick()
    expect(screen.queryByRole('button')).toBeNull()
    await act(async () => void client.setQueryData(joiningNextStepKey, { nextStep: null }))
    await tick()
    expect(screen.getByRole('button')).toBeInTheDocument()
  })
  it('⛔ while a death report stands, or while that read has ⛔ answered (`useFeeCardsGate` is fail-closed)', () => {
    client.setQueryData(joiningNextStepKey, { nextStep: null })
    mock.feeCardsShown = false
    entry()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
