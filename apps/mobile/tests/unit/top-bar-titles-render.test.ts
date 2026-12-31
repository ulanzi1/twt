// @vitest-environment jsdom
// Story 7.22 follow-ups — what the top bar says. A route group that neither hides the root Stack's bar nor names it gets its FOLDER
// name there, "(claim)"; a screen listed nowhere gets its route's name, "(polls)/index". Real `t()` in both languages; the root
// Stack is MOUNTED with `expo-router` recording what it is told.
//
// ⛔ Not proven here: the bar's arrow. It is the native Stack's own; it needs the emulator pass.
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement, type ReactNode } from 'react'
import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Options = { title?: string; headerShown?: boolean }

const mock = vi.hoisted(() => ({
  locale: 'hi' as 'en' | 'hi',
  screens: new Map<string, Options>(),
}))

vi.mock('../../tamagui.generated.css', () => ({}))
vi.mock('expo-router', () => ({
  SplashScreen: { preventAutoHideAsync: vi.fn(), hideAsync: vi.fn() },
  Stack: Object.assign(
    ({ children }: { children?: ReactNode }) => children ?? null,
    {
      Screen: ({ name, options }: { name: string; options: Options }) => {
        mock.screens.set(name, options)
        return null
      },
    },
  ),
  ErrorBoundary: () => null,
  useRouter: () => ({ replace: vi.fn() }),
  useSegments: () => [],
  usePathname: () => '/',
  useGlobalSearchParams: () => ({}),
}))
vi.mock('react-native', () => ({ useColorScheme: () => 'light' }))
vi.mock('expo-status-bar', () => ({ StatusBar: () => null }))
vi.mock('@react-navigation/native', () => ({ ThemeProvider: ({ children }: { children?: ReactNode }) => children, DarkTheme: {}, DefaultTheme: {} }))
vi.mock('@twt/i18n/react', async () => {
  const { t } = await import('@twt/i18n')
  return {
    LocaleProvider: () => null,
    useT: () => (key: string, params?: Record<string, unknown>, opts?: { namespace?: string }) => t(key, params as never, { locale: mock.locale, ...opts } as never),
  }
})
vi.mock('expo-font', () => ({ useFonts: () => [true, null] }))
vi.mock('components/Provider', () => ({ Provider: () => null }))
vi.mock('tamagui', () => ({ useTheme: () => ({ background: { val: '#fff' } }) }))
vi.mock('@expo-google-fonts/tiro-devanagari-hindi', () => ({ TiroDevanagariHindi_400Regular: 1 }))
vi.mock('@expo-google-fonts/noto-sans-devanagari', () => ({ NotoSansDevanagari_400Regular: 1, NotoSansDevanagari_500Medium: 1 }))
vi.mock('@expo-google-fonts/ibm-plex-sans-devanagari', () => ({ IBMPlexSansDevanagari_400Regular: 1, IBMPlexSansDevanagari_500Medium: 1 }))
vi.mock('../../lib/session-context', () => ({ SessionProvider: () => null, useSession: () => ({}) }))
vi.mock('../../lib/worker-session-context', () => ({ WorkerSessionProvider: () => null, useWorkerSession: () => ({}) }))
vi.mock('../../lib/link-target', () => ({ recordLinkTarget: vi.fn() }))
// Story 5.15 — this phone's address for app notifications and the tap on one: ⛔ neither may be loaded here (`react-native` below has one function).
vi.mock('../../lib/push-registration', () => ({ usePushRegistration: () => undefined }))
vi.mock('../../lib/push-tap', () => ({ usePushTap: () => undefined }))
vi.mock('../../lib/loop-timing-session', () => ({ markLoopPhase: vi.fn() }))
vi.mock('../../lib/app-language', () => ({ readStoredLanguage: () => null }))

const { RootStack } = await import('../../app/_layout')

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../app')
const GROUPS = readdirSync(APP, { withFileTypes: true })
  .filter((e) => e.isDirectory() && e.name.startsWith('('))
  .map((e) => e.name)
/** What the root stack holds for a group: the group itself when it has a layout, else each of its route files. */
const rootNames = (group: string): string[] => {
  const files = readdirSync(path.join(APP, group), { withFileTypes: true }).map((e) => e.name)
  return files.includes('_layout.tsx') ? [group] : files.map((f) => `${group}/${f.replace(/\.tsx$/, '')}`)
}

const root = () => render(createElement(RootStack, { colorScheme: 'light', backgroundColor: '#fff' }))

beforeEach(() => {
  mock.locale = 'hi'
  mock.screens.clear()
})
afterEach(cleanup)

describe('the root bar', () => {
  it('⭐⭐ every route group hides it or names it: ⛔ no folder or file name in its place', () => {
    root()
    expect(GROUPS.length).toBeGreaterThan(10)
    const unnamed = GROUPS.flatMap(rootNames).filter((name) => {
      const options = mock.screens.get(name)
      return !(options?.headerShown === false || (options?.title ?? '') !== '')
    })
    expect(unnamed).toEqual([])
  })

  // `app/index.tsx` owns "/" (`launch-route.test.ts`); it is no group, so the leg above does not see it.
  it('the launch screen has no bar and no animation', () => {
    root()
    expect(mock.screens.get('index')).toEqual({ headerShown: false, animation: 'none' })
  })

  it.each([
    ['hi', 'सहायता का अनुरोध', 'पंजीकरण'],
    ['en', 'Request for support', 'Registration'],
  ] as const)('%s: the titles of the claim and joining screens', (locale, claim, registration) => {
    mock.locale = locale
    root()
    expect(mock.screens.get('(claim)')).toEqual({ title: claim })
    expect(mock.screens.get('(signup)')).toEqual({ title: registration })
  })

  it.each([
    ['hi', 'सदस्यता स्थिति', 'मतसंग्रह'],
    ['en', 'Membership status', 'Polls'],
  ] as const)('%s: membership status and polls name each of their screens', (locale, membership, polls) => {
    mock.locale = locale
    root()
    // ⚠ Titled, ⛔ `headerShown: false`: this bar is the only one they have.
    expect(mock.screens.get('(membership)/index')).toEqual({ title: membership })
    expect(mock.screens.get('(membership)/appeal')).toEqual({ title: membership })
    expect(mock.screens.get('(polls)/index')).toEqual({ title: polls })
    expect(mock.screens.get('(polls)/[surveyId]')).toEqual({ title: polls })
  })

  it.each([
    ['hi', 'अपना बैंक स्टेटमेंट साझा कीजिए'],
    ['en', 'Share your bank statement'],
  ] as const)('%s: the family’s statement page (Story 7.25)', (locale, title) => {
    mock.locale = locale
    root()
    expect(mock.screens.get('(nominee)')).toEqual({ title })
    // Its own Stack hides its bar, or two would stand there.
    expect(readFileSync(path.join(APP, '(nominee)/_layout.tsx'), 'utf8')).toMatch(/<Stack screenOptions=\{\{ headerShown: false \}\} \/>/)
    expect(readFileSync(path.join(APP, '(nominee)/index.tsx'), 'utf8')).not.toMatch(/Stack\.Screen/)
  })

  it('⛔ membership status and polls have no Stack of their own: on iOS its first screen would have no arrow', () => {
    expect(rootNames('(membership)').sort()).toEqual(['(membership)/appeal', '(membership)/index'])
    expect(rootNames('(polls)').sort()).toEqual(['(polls)/[surveyId]', '(polls)/index'])
  })
})
