// @vitest-environment jsdom
// Story 13.3a (Task 4.3; AC11) — the phone's ONE root guard, RENDERED: `useRootGuard()` from `app/_layout.tsx` inside React DOM with
// `expo-router` and BOTH session hooks mocked (the `language-screen-render.test.ts` pattern). One case per row of AC11's table, plus
// the two the story names: a worker on `(tabs)` or on `(field-worker)` is NEVER sent to the login. The literal `router.replace(…)` calls
// stay in the layout's effect, where the F22 / F23 source pins read them.
// Code review 2026-12-07: the worker-session mock is STATEFUL (a subscribed store), so ONE mounted guard really re-renders when the
// refused screen clears the notice — the device-pass race is exercised on a single mounted tree, not a fresh mount per call; and a worker
// sign-out that rejects no longer stalls the guard on the both-sessions branch. Round 2: the "sign-out failed" marker belongs to the
// stored worker session it failed for — a worker who signs in LATER is routed as a worker (a plain boolean was never reset).
import { createElement } from 'react'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mock = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const store = { version: 0 }
  const worker = {
    workerSession: null as { fieldWorkerId: string } | null,
    isLoading: false,
    workerRefusalNotice: false,
  }
  return {
    replace: vi.fn(),
    record: vi.fn(),
    signOutWorker: vi.fn(async (): Promise<void> => undefined),
    clearTerminationNotice: vi.fn(),
    clearWorkerRefusalNotice: vi.fn(),
    segments: ['(tabs)'] as string[],
    member: {
      session: null as { memberId: string } | null,
      isLoading: false,
      terminationNotice: null as { hasFurtherCommunication: boolean } | null,
    },
    worker,
    store,
    listeners,
    /** What the real provider does: flip the notice AND re-render every mounted guard. */
    clearNoticeForReal(): void {
      worker.workerRefusalNotice = false
      store.version += 1
      for (const l of listeners) l()
    },
    /** Any change the real providers would make to the stored sessions: re-render every mounted guard. */
    notify(): void {
      store.version += 1
      for (const l of listeners) l()
    },
  }
})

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
vi.mock('../../lib/worker-session-context', async () => {
  const { useSyncExternalStore } = await import('react')
  return {
    WorkerSessionProvider: () => null,
    useWorkerSession: () => {
      useSyncExternalStore(
        (cb) => {
          mock.listeners.add(cb)
          return () => void mock.listeners.delete(cb)
        },
        () => mock.store.version,
      )
      return {
        ...mock.worker,
        clearWorkerRefusalNotice: mock.clearWorkerRefusalNotice,
        signOutWorker: mock.signOutWorker,
      }
    },
  }
})
vi.mock('../../lib/link-target', () => ({ recordLinkTarget: mock.record }))
// Story 5.15 — this phone's address for app notifications and the tap on one: ⛔ neither may be loaded here (`react-native` below has one function).
vi.mock('../../lib/push-registration', () => ({ usePushRegistration: () => undefined }))
vi.mock('../../lib/push-tap', () => ({ usePushTap: () => undefined }))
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
}) {
  mock.segments = o.segments
  mock.member.session = o.member ?? null
  mock.member.isLoading = o.memberLoading ?? false
  mock.member.terminationNotice = o.termination ? { hasFurtherCommunication: false } : null
  mock.worker.workerSession = o.worker ?? null
  mock.worker.isLoading = o.workerLoading ?? false
  mock.worker.workerRefusalNotice = o.refusal ?? false
  return render(createElement(Guard))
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
  // The real provider's `clearWorkerRefusalNotice`: flips the notice and re-renders every mounted guard.
  mock.clearWorkerRefusalNotice.mockImplementation(() => mock.clearNoticeForReal())
  mock.signOutWorker.mockReset()
  mock.signOutWorker.mockResolvedValue(undefined)
  mock.store.version = 0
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

  it('the device-pass race on ONE mounted guard: the notice stands while the segments LAG, every run stops at the refused screen (⛔ the login), then the segments move and the refused screen clears it', () => {
    // Both sessions are gone (the refusal cleared them); the router has not moved; the notice stands. The old guard cleared the notice in
    // ITS OWN effect: the state flipped, the effect re-ran while `useSegments()` still said (field-worker) — "nobody outside (auth)" — and
    // the login replace landed LAST. The guard is now a LATCH: it never clears, and it stops at the refused screen on EVERY run.
    const view = run({ segments: ['(field-worker)', 'field-worker'], refusal: true })
    expect(targets()).toEqual(['/(auth)/field-worker-refused'])
    // The router has not moved (the segments LAG) and the guard re-runs — twice, as it does on every state flip: the same decision, never the login.
    act(() => mock.notify())
    act(() => mock.notify())
    expect(targets()).toEqual(['/(auth)/field-worker-refused', '/(auth)/field-worker-refused', '/(auth)/field-worker-refused'])
    expect(mock.clearWorkerRefusalNotice).not.toHaveBeenCalled() // ⛔ the guard clearing the latch is the whole bug
    expect(mock.worker.workerRefusalNotice).toBe(true)
    // The router moves; the refused screen mounts: nothing more to do — and still nothing cleared by the guard.
    mock.segments = ['(auth)', 'field-worker-refused']
    act(() => mock.notify())
    expect(targets()).toHaveLength(3)
    // The refused screen clears the notice (its mount effect), on THIS mounted guard: "nobody" INSIDE (auth) ⇒ stays.
    act(() => mock.clearWorkerRefusalNotice())
    expect(mock.worker.workerRefusalNotice).toBe(false)
    expect(targets()).toHaveLength(3)
    // "Back to sign in" lands on the login (inside (auth)): still nothing.
    mock.segments = ['(auth)', 'login']
    act(() => mock.notify())
    expect(targets()).toHaveLength(3)
    expect(targets()).not.toContain('/(auth)/login')
    expect(mock.record).not.toHaveBeenCalled()
    view.unmount()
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

  it('both sessions found and the worker sign-out REJECTS ⇒ the stored worker session is ignored for routing: the member goes where a member goes, ⛔ a stall', async () => {
    mock.signOutWorker.mockRejectedValueOnce(new Error('secure store delete failed'))
    run({ segments: ['(auth)', 'login'], member: MEMBER, worker: WORKER })
    await act(async () => {
      await Promise.resolve()
    })
    expect(mock.signOutWorker).toHaveBeenCalledTimes(1)
    expect(targets()).toEqual(['/(tabs)'])
  })

  it('a worker who signs in AFTER a failed both-sessions sign-out is routed as a WORKER — the failure marker belongs to the OLD session (round 2)', async () => {
    mock.signOutWorker.mockRejectedValueOnce(new Error('secure store delete failed'))
    const view = run({ segments: ['(auth)', 'login'], member: MEMBER, worker: WORKER })
    await act(async () => {
      await Promise.resolve()
    })
    expect(targets()).toEqual(['/(tabs)']) // the stored worker session is ignored for routing; the member goes where a member goes
    // The member signs out; a (different) worker signs in on the OTP screen: a NEW stored session object.
    mock.member.session = null
    mock.worker.workerSession = { fieldWorkerId: 'w-2' }
    mock.segments = ['(auth)', 'otp']
    act(() => mock.notify())
    expect(targets()).toEqual(['/(tabs)', '/(field-worker)/field-worker']) // ⛔ stranded on the OTP screen as "nobody"
    expect(mock.signOutWorker).toHaveBeenCalledTimes(1) // ⛔ the new worker was never "signed out" as a leftover
    view.unmount()
  })

  it('the SAME stored session whose sign-out failed stays ignored on later runs (the marker is not forgotten while it stands)', async () => {
    mock.signOutWorker.mockRejectedValue(new Error('secure store delete failed'))
    const view = run({ segments: ['(auth)', 'login'], member: MEMBER, worker: WORKER })
    await act(async () => {
      await Promise.resolve()
    })
    expect(targets()).toEqual(['/(tabs)'])
    mock.segments = ['(tabs)']
    act(() => mock.notify())
    // Still ignored: not routed to the worker home, and not signed out a second time on every run.
    expect(targets()).toEqual(['/(tabs)'])
    expect(mock.signOutWorker).toHaveBeenCalledTimes(1)
    view.unmount()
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
