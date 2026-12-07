// @vitest-environment jsdom
// Story 13.3a (Task 4.3; AC11) — the phone's ONE root guard, RENDERED: `useRootGuard()` from `app/_layout.tsx` inside React DOM with
// `expo-router` and BOTH session hooks mocked (the `language-screen-render.test.ts` pattern). One case per row of AC11's table, plus
// the two the story names: a worker on `(tabs)` or on `(field-worker)` is NEVER sent to the login. The literal `router.replace(…)` calls
// stay in the layout's effect, where the F22 / F23 source pins read them.
import { createElement } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => ({
  replace: vi.fn(),
  record: vi.fn(),
  signOutWorker: vi.fn(async () => undefined),
  clearTerminationNotice: vi.fn(),
  clearWorkerRefusalNotice: vi.fn(),
  segments: ['(tabs)'] as string[],
  member: {
    session: null as { memberId: string } | null,
    isLoading: false,
    terminationNotice: null as { hasFurtherCommunication: boolean } | null,
  },
  worker: {
    workerSession: null as { fieldWorkerId: string } | null,
    isLoading: false,
    workerRefusalNotice: false,
  },
}))

vi.mock('../../tamagui.generated.css', () => ({}))
vi.mock('expo-router', () => ({
  SplashScreen: { preventAutoHideAsync: vi.fn(), hideAsync: vi.fn() },
  Stack: Object.assign(() => null, { Screen: () => null }),
  ErrorBoundary: () => null,
  useRouter: () => ({ replace: mock.replace }),
  useSegments: () => mock.segments,
  usePathname: () => '/x',
  useGlobalSearchParams: () => ({}),
}))
vi.mock('react-native', () => ({ useColorScheme: () => 'light' }))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('@react-navigation/native', () => ({ ThemeProvider: () => null, DarkTheme: {}, DefaultTheme: {} }))
vi.mock('@twt/i18n/react', () => ({ LocaleProvider: () => null }))
vi.mock('expo-font', () => ({ useFonts: () => [true, null] }))
vi.mock('components/Provider', () => ({ Provider: () => null }))
vi.mock('tamagui', () => ({ useTheme: () => ({ background: { val: '#fff' } }) }))
vi.mock('@expo-google-fonts/tiro-devanagari-hindi', () => ({ TiroDevanagariHindi_400Regular: 1 }))
vi.mock('@expo-google-fonts/noto-sans-devanagari', () => ({ NotoSansDevanagari_400Regular: 1, NotoSansDevanagari_500Medium: 1 }))
vi.mock('@expo-google-fonts/ibm-plex-sans-devanagari', () => ({ IBMPlexSansDevanagari_400Regular: 1, IBMPlexSansDevanagari_500Medium: 1 }))
vi.mock('../../lib/session-context', () => ({
  SessionProvider: () => null,
  useSession: () => ({ ...mock.member, clearTerminationNotice: mock.clearTerminationNotice }),
}))
vi.mock('../../lib/worker-session-context', () => ({
  WorkerSessionProvider: () => null,
  useWorkerSession: () => ({
    ...mock.worker,
    clearWorkerRefusalNotice: mock.clearWorkerRefusalNotice,
    signOutWorker: mock.signOutWorker,
  }),
}))
vi.mock('../../lib/link-target', () => ({ recordLinkTarget: mock.record }))
vi.mock('../../lib/loop-timing-session', () => ({ markLoopPhase: vi.fn() }))
vi.mock('../../lib/app-language', () => ({ readStoredLanguage: () => null }))

const { useRootGuard } = await import('../../app/_layout')

function Guard(): null {
  useRootGuard()
  return null
}

function run(o: {
  segments: string[]
  member?: { memberId: string } | null
  worker?: { fieldWorkerId: string } | null
  memberLoading?: boolean
  workerLoading?: boolean
  termination?: boolean
  refusal?: boolean
}): void {
  mock.segments = o.segments
  mock.member.session = o.member ?? null
  mock.member.isLoading = o.memberLoading ?? false
  mock.member.terminationNotice = o.termination ? { hasFurtherCommunication: false } : null
  mock.worker.workerSession = o.worker ?? null
  mock.worker.isLoading = o.workerLoading ?? false
  mock.worker.workerRefusalNotice = o.refusal ?? false
  render(createElement(Guard))
}

const MEMBER = { memberId: 'm-1' }
const WORKER = { fieldWorkerId: 'w-1' }
const targets = () => mock.replace.mock.calls.map((c) => c[0] as unknown)

beforeEach(() => {
  mock.replace.mockReset()
  mock.record.mockReset()
  mock.signOutWorker.mockClear()
  mock.clearTerminationNotice.mockReset()
  mock.clearWorkerRefusalNotice.mockReset()
})
afterEach(() => cleanup())

describe('Story 13.3a — the root guard (AC11)', () => {
  it('either session still loading ⇒ nothing', () => {
    run({ segments: ['(tabs)'], workerLoading: true })
    run({ segments: ['(tabs)'], memberLoading: true, worker: WORKER })
    expect(mock.replace).not.toHaveBeenCalled()
    expect(mock.signOutWorker).not.toHaveBeenCalled()
  })

  it('a worker refusal notice ⇒ the refused screen; the guard does NOT clear it (the refused screen does, on mount) and sends ⛔ one to the login', () => {
    run({ segments: ['(field-worker)', 'field-worker'], refusal: true })
    expect(targets()).toEqual(['/(auth)/field-worker-refused'])
    expect(mock.clearWorkerRefusalNotice).not.toHaveBeenCalled()
    expect(mock.record).not.toHaveBeenCalled()
  })

  it('the device-pass race: while the notice stands and the segments still say (field-worker), ⛔ login replace — only the refused one', () => {
    // No session of either kind (both cleared by the refusal), the router not yet moved: the old code cleared the notice and the
    // re-run sent "nobody" to the login.
    run({ segments: ['(field-worker)', 'field-worker'], refusal: true })
    run({ segments: ['(field-worker)', 'field-worker'], refusal: true })
    expect(targets()).toEqual(['/(auth)/field-worker-refused', '/(auth)/field-worker-refused'])
  })

  it('already on the refused screen with the notice still set ⇒ nothing', () => {
    run({ segments: ['(auth)', 'field-worker-refused'], refusal: true })
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('the member termination notice still comes FIRST', () => {
    run({ segments: ['(tabs)'], termination: true, refusal: true })
    expect(targets()).toEqual([{ pathname: '/(auth)/terminated', params: {} }])
    expect(mock.clearWorkerRefusalNotice).not.toHaveBeenCalled()
  })

  it('both sessions found ⇒ the worker is signed out, no navigation (the member wins)', () => {
    run({ segments: ['(tabs)'], member: MEMBER, worker: WORKER })
    expect(mock.signOutWorker).toHaveBeenCalledTimes(1)
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('nobody, outside (auth) ⇒ the login, the link target recorded', () => {
    run({ segments: ['(tabs)'] })
    expect(mock.record).toHaveBeenCalledTimes(1)
    expect(targets()).toEqual(['/(auth)/login'])
  })

  it('nobody, inside (auth) ⇒ stays', () => {
    run({ segments: ['(auth)', 'otp'] })
    run({ segments: ['(auth)', 'field-worker-refused'] })
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('a member on (auth)/login or in the worker group ⇒ /(tabs); on (auth)/otp or in a member group ⇒ stays', () => {
    run({ segments: ['(auth)', 'login'], member: MEMBER })
    run({ segments: ['(field-worker)', 'field-worker'], member: MEMBER })
    expect(targets()).toEqual(['/(tabs)', '/(tabs)'])
    mock.replace.mockReset()
    run({ segments: ['(auth)', 'otp'], member: MEMBER })
    run({ segments: ['(tabs)'], member: MEMBER })
    run({ segments: ['(withdrawal)'], member: MEMBER })
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('a worker anywhere else — (tabs), (auth)/otp, (auth)/login — ⇒ the worker home; in the worker group ⇒ stays', () => {
    run({ segments: ['(tabs)'], worker: WORKER })
    run({ segments: ['(auth)', 'otp'], worker: WORKER })
    run({ segments: ['(auth)', 'login'], worker: WORKER })
    expect(targets()).toEqual(['/(field-worker)/field-worker', '/(field-worker)/field-worker', '/(field-worker)/field-worker'])
    mock.replace.mockReset()
    run({ segments: ['(field-worker)', 'field-worker'], worker: WORKER })
    expect(mock.replace).not.toHaveBeenCalled()
  })

  it('a worker on (tabs) or on (field-worker) is NEVER sent to the login', () => {
    run({ segments: ['(tabs)'], worker: WORKER })
    run({ segments: ['(field-worker)', 'field-worker'], worker: WORKER })
    expect(targets()).not.toContain('/(auth)/login')
    expect(mock.record).not.toHaveBeenCalled()
  })
})
