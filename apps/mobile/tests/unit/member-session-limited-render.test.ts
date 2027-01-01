// @vitest-environment jsdom
// Story 14.10 (AC5.3, AC5.4) — what a member SEES when the renewal of their session is refused with 429, and after a real 401. The screens
// are mounted over the REAL `lib/session`, the real api clients and the real words; stand-ins are `fetch`, the phone's two stores, the router
// and the native parts. `pay.tsx` and `ShepherdContactCard.tsx` are not changed by the story: what changed is what reaches them.
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { t as realT } from '@twt/i18n'

const mock = vi.hoisted(() => {
  const now = { secure: new Map<string, string>(), mmkv: new Map<string, string>(), answer: (() => undefined) as (url: string, init: { headers: Record<string, string> }) => unknown }
  // ⚠ In place before the api clients are made: each keeps the `fetch` it finds then.
  globalThis.fetch = (async (url: string, init: { headers: Record<string, string> }) => now.answer(url, init)) as unknown as typeof fetch
  return now
})

vi.mock('expo-secure-store', () => ({
  getItemAsync: async (k: string) => mock.secure.get(k) ?? null,
  setItemAsync: async (k: string, v: string) => {
    mock.secure.set(k, v)
  },
  deleteItemAsync: async (k: string) => {
    mock.secure.delete(k)
  },
}))
vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: {
    getItem: (k: string) => mock.mmkv.get(k) ?? null,
    setItem: (k: string, v: string) => mock.mmkv.set(k, v),
    removeItem: (k: string) => mock.mmkv.delete(k),
    getAllKeys: () => [...mock.mmkv.keys()],
  },
}))
// The two reads that open the payment screen are given; the payment itself goes through the real client.
vi.mock('../../lib/member-api', async (original) => {
  const real = await original<typeof import('../../lib/member-api')>()
  return {
    ...real,
    memberAuth: {
      ...real.memberAuth,
      memberNomineeAccounts: async () => ({
        available: true,
        accounts: [{ rank: 1, accountHolderName: 'Asha Devi', bankName: 'Example Bank', accountNumber: '00112233445566', ifsc: 'EXAM0000001', vpaPresent: false }],
        myContribution: 'none',
      }),
      memberContributionIntent: async () => ({ available: false, reason: 'vpa_not_collected', myContribution: 'none', tr: 'tr-1', amountInr: 310 }),
    },
  }
})
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    useT: () => (key: string, params?: Record<string, unknown>, options?: { namespace?: string }) =>
      t(key, params as never, { locale: 'en', namespace: options?.namespace ?? 'common' }),
    useLocale: () => ({ locale: 'en', setLocale: () => undefined }),
  }
})
vi.mock('expo-router', () => ({ useRouter: () => ({ back: vi.fn(), replace: vi.fn() }), useFocusEffect: () => undefined }))
vi.mock('expo-linking', () => ({ openURL: vi.fn() }))
vi.mock('../../components/member-status/useMemberValidityQuery', async (original) => ({
  ...(await original<object>()),
  useMemberValidityQuery: () => ({ data: undefined, isError: false }),
}))
vi.mock('../../components/status-pill/StatusPill', () => ({ StatusPill: () => null }))
vi.mock('../../components/claim/CallHelplineCTA', () => ({ CallHelplineCTA: () => null }))
vi.mock('../../components/life-events/draft-store', () => ({ clearAllMemberDrafts: () => undefined }))
vi.mock('../../lib/app-language', () => ({ syncAppLanguage: async () => undefined }))
vi.mock('../../lib/loop-timing-session', () => ({ finalizeLoopSession: vi.fn(), markLoopPhase: vi.fn(), markUpiReturn: vi.fn() }))
vi.mock('../../lib/loop-timing-store', () => ({ loopTimingEnabled: () => false }))
vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    AppState: { currentState: 'active', addEventListener: () => ({ remove: () => undefined }) },
    AccessibilityInfo: { announceForAccessibility: () => undefined },
    Linking: { canOpenURL: async () => true, openURL: async () => undefined },
    Platform: { OS: 'android' },
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', {}, children),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; testID?: string; accessibilityLabel?: string; onPress?: () => void; disabled?: boolean; value?: string; onChangeText?: (v: string) => void }
  const box = (p: P) => createElement('div', { 'data-testid': p.testID }, p.children)
  return {
    YStack: box,
    XStack: box,
    View: box,
    H2: box,
    H4: box,
    Paragraph: box,
    Text: box,
    Spinner: () => null,
    Input: (p: P) => createElement('input', { value: p.value, 'aria-label': p.accessibilityLabel, onChange: (e: { target: { value: string } }) => p.onChangeText?.(e.target.value) }),
    Button: (p: P) => createElement('button', { onClick: p.onPress, disabled: p.disabled, 'aria-label': p.accessibilityLabel, 'data-testid': p.testID }, p.children),
  }
})

import ContributionPayScreen from '../../app/(contribution)/pay'
import { ShepherdContactCard } from '../../components/claim/ShepherdContactCard'
import { cacheShepherd, loadCachedShepherd } from '../../lib/filed-claim'
import { loadSession, saveSession } from '../../lib/session'
import { SessionProvider, useSession } from '../../lib/session-context'

const MEMBER = '00000000-0000-4000-8000-000000000001'
const CLAIM = '00000000-0000-4000-8000-0000000000c1'
const CONTACT = { status: 'assigned', display_name: 'Ravi Kumar', role_label: 'District Admin', contact: { phone: '+919800000000', whatsapp: null } } as const
const c = (key: string) => realT(`upi_intent.${key}`, undefined, { locale: 'en', namespace: 'contribution' })

const json = (status: number, body: unknown) => ({ ok: status < 300, status, statusText: '', json: async () => body }) as unknown as Response
const signedIn = (endsInMs: number) =>
  saveSession({ accessToken: 'at-1', accessTokenExpiresAt: new Date(Date.now() + endsInMs).toISOString(), refreshToken: 'rt-1', memberId: MEMBER, pariwarId: 'p-1' })

/** The server: what it says to a renewal, and a 401 to everything else. Every request is remembered with its bearer. */
let asked: Array<{ path: string; bearer: string | undefined }>
function server(refresh: () => Response): void {
  asked = []
  mock.answer = (url, init) => {
    const path = url.replace(/^.*\/api\/v1/, '')
    asked.push({ path, bearer: init.headers['authorization'] })
    return path.endsWith('/token/refresh') ? refresh() : json(401, { error: { code: 'auth.session_required' } })
  }
}
const LIMITED = () => json(429, { error: { code: 'rate_limit.exceeded' } })
const DEAD = () => json(401, { error: { code: 'auth.invalid_refresh' } })
const withoutToken = () => asked.filter(({ path, bearer }) => !path.endsWith('/token/refresh') && bearer === undefined)

beforeEach(() => {
  mock.secure.clear()
  mock.mmkv.clear()
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('the payment screen', () => {
  async function confirm(): Promise<void> {
    render(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(ContributionPayScreen)))
    const box = await screen.findByLabelText(c('utr_aria_transfer'))
    fireEvent.change(box, { target: { value: 'SBIN526010123456' } })
    fireEvent.click(screen.getByRole('button', { name: c('confirm_cta') }))
  }

  it('⭐ after a 429: "could not be recorded", ⛔ not "your session has expired"; nothing went out without a token', async () => {
    await signedIn(-1_000)
    server(LIMITED)
    await confirm()
    expect(await screen.findByText(c('attest_error'))).toBeInTheDocument()
    expect(screen.queryByText(c('session_expired_error'))).toBeNull()
    expect(withoutToken()).toEqual([])
    expect((await loadSession())?.refreshToken).toBe('rt-1')
  })

  it('control, as before: after a real 401 the screen says the session has expired', async () => {
    await signedIn(10 * 60_000)
    server(DEAD)
    await confirm()
    expect(await screen.findByText(c('session_expired_error'))).toBeInTheDocument()
    expect(screen.queryByText(c('attest_error'))).toBeNull()
  })
})

describe("the family's staff contact, kept on the phone", () => {
  const card = () => render(createElement(ShepherdContactCard, { claimCaseId: CLAIM }))

  it('⭐ after a 429 the kept contact is shown and stays', async () => {
    await signedIn(-1_000)
    cacheShepherd(CLAIM, CONTACT)
    server(LIMITED)
    card()
    expect(await screen.findByText('Ravi Kumar')).toBeInTheDocument()
    expect(screen.getByTestId('shepherd-offline-note')).toBeInTheDocument()
    expect(loadCachedShepherd(CLAIM)).toEqual(CONTACT)
    expect(withoutToken()).toEqual([])
  })

  it('control, as before: after a real 401 it is deleted', async () => {
    await signedIn(10 * 60_000)
    cacheShepherd(CLAIM, CONTACT)
    server(DEAD)
    card()
    expect(await screen.findByTestId('shepherd-card-error')).toBeInTheDocument()
    expect(loadCachedShepherd(CLAIM)).toBeNull()
  })
})

describe('signing out', () => {
  it('⭐ while renewals are refused with 429 it still clears the phone', async () => {
    await signedIn(-1_000)
    server(LIMITED)
    const now: { current: ReturnType<typeof useSession> | null } = { current: null }
    const Probe = (): ReactNode => {
      now.current = useSession()
      return null
    }
    render(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(SessionProvider, null, createElement(Probe))))
    await waitFor(() => expect(now.current?.session?.memberId).toBe(MEMBER))
    await act(async () => now.current!.signOut())
    expect(asked.map(({ path }) => path)).toEqual(['/member/auth/token/refresh'])
    expect(now.current!.session).toBeNull()
    expect(await loadSession()).toBeNull()
    expect([...mock.secure.keys()]).toEqual([])
  })
})
