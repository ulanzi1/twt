import '../tamagui.generated.css'

import { useEffect, useState } from 'react'
import { useColorScheme } from 'react-native'
import { StatusBar } from 'expo-status-bar'
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { LocaleProvider, useT } from '@twt/i18n/react'
import { useFonts } from 'expo-font'
import { SplashScreen, Stack, useGlobalSearchParams, usePathname, useRouter, useSegments } from 'expo-router'
import { Provider } from 'components/Provider'
import { useTheme } from 'tamagui'
import { SessionProvider, useSession } from '../lib/session-context'
import { WorkerSessionProvider, useWorkerSession } from '../lib/worker-session-context'
import { recordLinkTarget } from '../lib/link-target'
import { usePushRegistration } from '../lib/push-registration'
import { usePushTap } from '../lib/push-tap'
import { markLoopPhase } from '../lib/loop-timing-session'
import { readStoredLanguage } from '../lib/app-language'

// Devanagari font roles per UX spec lines 712-714 + 1108-1114
// Display (Tiro Devanagari Hindi): memorial names, claim titles, ceremonial copy
// Body (Noto Sans Devanagari): body copy, navigation, buttons, forms
// Tabular numerics (IBM Plex Sans Devanagari + tnum): FM-2 substitute for
//   IBM Plex Mono Devanagari (which is not a published font) per UX spec line 714
//   fallback path. tnum applied per-component via font-feature-settings.
import { TiroDevanagariHindi_400Regular } from '@expo-google-fonts/tiro-devanagari-hindi'
import {
  NotoSansDevanagari_400Regular,
  NotoSansDevanagari_500Medium,
} from '@expo-google-fonts/noto-sans-devanagari'
import {
  IBMPlexSansDevanagari_400Regular,
  IBMPlexSansDevanagari_500Medium,
} from '@expo-google-fonts/ibm-plex-sans-devanagari'

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router'

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
}

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    // Tamagui defaults (Latin — needed for English UI chrome + Latin numerals)
    Inter: require('@tamagui/font-inter/otf/Inter-Medium.otf'),
    InterBold: require('@tamagui/font-inter/otf/Inter-Bold.otf'),

    // Devanagari display
    TiroDevanagariHindi_400Regular,

    // Devanagari body
    NotoSansDevanagari_400Regular,
    NotoSansDevanagari_500Medium,

    // Devanagari tabular numerics (FM-2 substitute for IBM Plex Mono Devanagari
    // per UX spec line 714 — published IBM Plex family has no Mono Devanagari)
    IBMPlexSansDevanagari_400Regular,
    IBMPlexSansDevanagari_500Medium,
  })

  useEffect(() => {
    if (fontsLoaded || fontError) {
      // Hide the splash screen after the fonts have loaded (or an error was returned) and the UI is ready.
      SplashScreen.hideAsync()
    }
  }, [fontsLoaded, fontError])

  // Story 8.12 — the cold-start `app_open` mark for the 90-second-loop measurement (AC1). Mount-once
  // (empty deps + `once`) so no re-render can re-stamp it. Debug-gated → inert in production member builds.
  useEffect(() => {
    markLoopPhase('app_open', { once: true })
  }, [])

  // Story 3.16 (DL3, I2) — empty the identity-photo and camera caches once per process: a killed app leaves ⛔ copy.
  // (Loaded on demand so importing the root layout does not load the file system — its tests do not stub it.)
  useEffect(() => {
    void import('../components/identity-documents/capture-files')
      .then((m) => m.sweepIdentityDocumentCaches())
      .catch(() => undefined)
  }, [])

  if (!fontsLoaded && !fontError) {
    return null
  }

  return (
    <Providers>
      <RootLayoutNav />
    </Providers>
  )
}

// Hindi-default (Epic 3 intro line 1575) — LocaleProvider's initialLocale defaults to
// DEFAULT_LOCALE ('hi'). SessionProvider loads the persisted member session so the
// auth guard can redirect; both sit outside Tamagui so screens can use useT/useSession.
// Story 6.35 (2026-10-23, LS3 / T4) — the language the member last chose (or adopted) on THIS phone is read
// SYNCHRONOUSLY from MMKV here, because `initialLocale` is read on mount only; nothing stored ⇒ `undefined` ⇒ Hindi.
// A later change goes through `setLocale` (the language screen, the login switch, `syncAppLanguage`).
const Providers = ({ children }: { children: React.ReactNode }) => {
  return (
    <LocaleProvider initialLocale={readStoredLanguage() ?? undefined}>
      <SessionProvider>
        {/* Story 13.3a — the field worker's session, beside the member's (⛔ the member SessionProvider edited). */}
        <WorkerSessionProvider>
          <Provider>{children}</Provider>
        </WorkerSessionProvider>
      </SessionProvider>
    </LocaleProvider>
  )
}

function RootLayoutNav() {
  const colorScheme = useColorScheme()
  const theme = useTheme()
  useRootGuard()
  // Story 5.15 — this phone's address for app notifications follows the session; a tap on one opens its page. ⚠ AFTER the guard.
  usePushRegistration()
  usePushTap()

  return (
    <RootStack colorScheme={colorScheme} backgroundColor={theme.background.val} />
  )
}

/**
 * The phone's ONE root guard (Story 13.3a AC11 — exported so `tests/unit/root-guard-worker.test.ts` renders it; the routing literals stay
 * in this effect, where every source pin reads them). Who is signed in decides where they may be:
 *   · either session still loading ⇒ nothing;
 *   · the member's termination notice — routed and cleared at once — then the WORKER's refusal notice (`/(auth)/field-worker-refused`, the
 *     Panel's neutral line): a LATCH, ⛔ cleared here. The refused screen clears it on mount, and until then every run of this effect stops
 *     at the refused screen (a recorded variance from the termination pattern, found on the device pass: clearing it in this run re-ran
 *     the effect while `useSegments()` still said `(field-worker)` and the login replace landed last);
 *   · BOTH sessions found ⇒ the worker is signed out (the member wins — `2026-12-07-560`); if that sign-out cannot clear the phone, THAT
 *     stored worker session is ignored for ROUTING (the member goes where a member goes) and the clear is retried on the next launch — a
 *     worker who signs in LATER is a new session and is routed as a worker;
 *   · nobody ⇒ the login (the link target recorded, as today) — `session` is the MEMBER session, so a signed-in worker is not "nobody";
 *   · a member ⇒ anything a member may reach today; `/(tabs)` for any other `(auth)` screen AND for the worker group;
 *   · a worker ⇒ the worker group only; `/(field-worker)/field-worker` for anything else, `(tabs)` and `(auth)/otp` included (the guard is
 *     the worker's only navigator after sign-in — TR30). The worker home is reached by its path, ⛔ `'/'` (TR9).
 */
export function useRootGuard(): void {
  const { session, isLoading, terminationNotice, clearTerminationNotice } = useSession()
  const {
    workerSession: storedWorkerSession,
    isLoading: workerIsLoading,
    workerRefusalNotice,
    clearWorkerRefusalNotice,
    signOutWorker,
  } = useWorkerSession()
  // The stored worker session whose sign-out FAILED (the member wins, and the clear was rejected): it is ignored for routing, so a rejected
  // clear cannot stall the guard on the both-sessions branch for ever. Keyed to THAT session object, so it never outlives it — a worker
  // who signs in later is a NEW session object and is routed as a worker (code review round 2: a plain boolean was never reset, and
  // stranded that worker on the OTP screen until the app restarted).
  const [signOutFailedFor, setSignOutFailedFor] = useState<typeof storedWorkerSession>(null)
  const workerSession = storedWorkerSession !== null && signOutFailedFor === storedWorkerSession ? null : storedWorkerSession
  const segments = useSegments()
  // Story 6.30 AL6 (ii) — `useSegments()` carries ⛔ no query and keeps group names, so the screen a link
  // asked for is read from the pathname + the GLOBAL search params (this layout is above the leaf).
  const pathname = usePathname()
  const searchParams = useGlobalSearchParams()
  const router = useRouter()

  // Expo Router auth guard: redirect unauthenticated users into the (auth) group,
  // and authenticated users out of it. The (auth) group is NOT inherently protected
  // — this guard, in the root layout, is what enforces the login wall.
  useEffect(() => {
    if (isLoading || workerIsLoading) return
    // Story 10.19 (AC5) — a background token refresh discovered the member was terminated. Routes to
    // the SAME termination surface the OTP-verify path reaches (`otp.tsx`), carrying the same AC4
    // payload fields, instead of falling through to the bare `/(auth)/login` redirect below.
    if (terminationNotice) {
      router.replace({
        pathname: '/(auth)/terminated',
        params: {
          ...(terminationNotice.groundLabelKey ? { groundLabelKey: terminationNotice.groundLabelKey } : {}),
          ...(terminationNotice.effectiveAt ? { effectiveAt: terminationNotice.effectiveAt } : {}),
          ...(terminationNotice.hasFurtherCommunication ? { hasFurtherCommunication: 'true' } : {}),
          ...(terminationNotice.banned ? { banned: 'true' } : {}),
        },
      })
      clearTerminationNotice()
      return
    }
    // Story 13.3a (AC3) — the server refused the signed-in worker as not active: the refusal screen (its only text is the ratified
    // line, so it takes no param). ⚠ The notice is ⛔ cleared here (a recorded variance from the termination pattern above, found on the
    // device pass): clearing it in this run re-ran the effect while `useSegments()` still said `(field-worker)` — "nobody" outside
    // `(auth)` — and the login replace landed LAST ([[project_expo_router_guard_race]]). The refused screen clears it on mount; until
    // then every run of this effect stops here.
    if (workerRefusalNotice) {
      if ((segments as readonly string[])[1] !== 'field-worker-refused') router.replace('/(auth)/field-worker-refused')
      return
    }
    // Story 13.3a — both kinds signed in on one phone (found at load): the member wins, the worker is signed out (`-560`).
    if (session && workerSession) {
      void signOutWorker().catch(() => setSignOutFailedFor(workerSession))
      return
    }
    const inAuthGroup = segments[0] === '(auth)'
    // Read as a plain array: without generated typed routes (`.expo/types` — absent in CI) `useSegments()` is typed `[string]`.
    const onOtpScreen = inAuthGroup && (segments as readonly string[])[1] === 'otp'
    const inWorkerGroup = segments[0] === '(field-worker)'
    if (!session && !workerSession && !inAuthGroup) {
      // Story 6.30 AL6 (ii) — record the requested screen IN MEMORY (an app-link path + its `c` only;
      // anything else records ⛔ no target) so `otp.tsx` can return to it after the login.
      recordLinkTarget(pathname, searchParams)
      router.replace('/(auth)/login')
    } else if (session && ((inAuthGroup && !onOtpScreen) || inWorkerGroup)) {
      // ⛔ Never reads the link-target holder — `otp.tsx` is its ONE consumer (AL6 (iii)). ⛔ Skipped on
      // `(auth)/otp` (code review 2026-10-11): `otp.tsx` routes itself on EVERY success branch (the target,
      // `/(tabs)`, `/(signup)/tc`), and its `signIn` → `router.replace(…)` commit in ONE render while
      // `useSegments()` still says `(auth)` (the router store updates in the navigation container's effect,
      // which runs AFTER this one) — so a replace from here would land LAST and send the member home.
      router.replace('/(tabs)')
    } else if (workerSession && !inWorkerGroup) {
      // Story 13.3a — a worker anywhere else (the member tabs, the login, the code screen) is sent to their own home.
      router.replace('/(field-worker)/field-worker')
    }
  }, [
    session,
    isLoading,
    segments,
    pathname,
    searchParams,
    router,
    terminationNotice,
    clearTerminationNotice,
    workerSession,
    workerIsLoading,
    workerRefusalNotice,
    clearWorkerRefusalNotice,
    signOutWorker,
  ])
}

/** Exported so `tests/unit/top-bar-titles-render.test.ts` renders it. */
export function RootStack({ colorScheme, backgroundColor }: { colorScheme: ReturnType<typeof useColorScheme>; backgroundColor: string }) {
  const t = useT()
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack>
        <Stack.Screen
          name="(tabs)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="(auth)"
          options={{
            headerShown: false,
          }}
        />

        {/* The launch path "/" (`app/index.tsx`): it only leaves again, so it shows ⛔ bar and ⛔ animation. */}
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'none' }} />

        {/* Story 7.22 follow-ups — a group that is not listed here gets the bar's title from its folder name, "(claim)". These three keep
            this bar; their own Stacks hide theirs. ⚠ Set here, ⛔ not by a `<Stack.Screen options>` inside the group's layout, which would
            re-send its options while the group is being popped (see `(offers)/_layout.tsx`). */}
        <Stack.Screen name="(claim)" options={{ title: t('screenBar.claim') }} />
        <Stack.Screen name="(signup)" options={{ title: t('screenBar.registration') }} />
        {/* Story 7.25 (AC2) — the family's statement page, opened from Home. */}
        <Stack.Screen name="(nominee)" options={{ title: t('upload.title', undefined, { namespace: 'nominee-console' }) }} />

        {/* Story 7.22 follow-ups — membership status and polls have ⛔ no `_layout.tsx`, so their screens sit directly in THIS stack: one
            bar, whose arrow goes back one screen (the poll to the list) on both platforms. ⛔ Do not give either group a Stack of its own:
            on iOS the FIRST screen of a nested stack gets no arrow. Membership (Story 4.7): the status screen, reached from Home, and the
            appeal against a moderation action. Polls (Story 10.15; 7.22): the list and one poll.
            ⚠ DECLARED SUBSTITUTION (Escalation 3, Story 10.15): `architecture.md:4234` names `apps/mobile/app/p/[pariwarId]/polls/`; this
            app uses route groups, and the member's Pariwar comes from the session, ⛔ from a route param. */}
        <Stack.Screen name="(membership)/index" options={{ title: t('memberStatus.title') }} />
        <Stack.Screen name="(membership)/appeal" options={{ title: t('memberStatus.title') }} />
        <Stack.Screen name="(polls)/index" options={{ title: t('title', undefined, { namespace: 'polls' }) }} />
        <Stack.Screen name="(polls)/[surveyId]" options={{ title: t('title', undefined, { namespace: 'polls' }) }} />

        {/* Story 12.3 — the member's partner offers: the interest form, the step before a partner's page, the interests list. */}
        <Stack.Screen
          name="(offers)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 3.17 (DL6 (a)) — pay the joining fee at any time, OUTSIDE the signup wizard (like `(renewal)`). */}
        <Stack.Screen
          name="(fee)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="(renewal)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="(life-events)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="(withdrawal)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="(data-export)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 5.4 — notification settings (WhatsApp opt-in) route group. */}
        <Stack.Screen
          name="(settings)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 8.3 — the Live Contributor List route group (the member-facing live-pool view the My Pool
            card links to). */}
        <Stack.Screen
          name="(contribution)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 7.10 — pool-engine onboarding tutorial route group. Presented modally (no sibling
            group uses modal presentation today, so it is wired explicitly here). */}
        <Stack.Screen
          name="(pool-onboarding)"
          options={{
            headerShown: false,
            presentation: 'modal',
          }}
        />

        {/* Story 11b.4 — the family memorial route group (the nominee writes for the family; each screen owns its sticky
            "Save and come back" header). Reached ONLY from <MemorialEntry /> on home. */}
        <Stack.Screen
          name="(memorial)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 10.2 — the member helpdesk route group (file + view support tickets). The
            tickets/:ticketId deep-link destination (the pre-wired helpdesk_reply target). */}
        <Stack.Screen
          name="(helpdesk)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 3.16a (DL11) — send the identity photos again, from Home's card. ⛔ Header, ⛔ swipe-back (the flow's Back lock is the
            hardware Back only). */}
        <Stack.Screen
          name="(identity)"
          options={{
            headerShown: false,
            gestureEnabled: false,
          }}
        />

        {/* Story 13.3a — the field worker's own app (its home, `/field-worker`). Reached only through the root guard. */}
        <Stack.Screen
          name="(field-worker)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 6.30 (AL16) — the app-link route shell for `/peer-request` (6.27a fills it). */}
        <Stack.Screen
          name="(peer-request)"
          options={{
            headerShown: false,
          }}
        />

        {/* Story 13.7 — the app-link route shell for `/invite` (13.8 fills it). */}
        <Stack.Screen
          name="(invite)"
          options={{
            headerShown: false,
          }}
        />

        <Stack.Screen
          name="modal"
          options={{
            title: 'Tamagui + Expo',
            presentation: 'modal',
            animation: 'slide_from_right',
            gestureEnabled: true,
            gestureDirection: 'horizontal',
            contentStyle: {
              backgroundColor,
            },
          }}
        />
      </Stack>
    </ThemeProvider>
  )
}
