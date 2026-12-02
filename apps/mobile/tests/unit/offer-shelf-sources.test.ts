// Story 12.3 (Task 8; AC11, AC5, I11, I12, QE22, QE24) — the source pins for the member's partner offers.
//   · the cache is cleared at the FOUR account-change sites (a brace-matched block per site — the known-people-session shape);
//   · the shelf mounts EXACTLY once — since Story 12.4 as `<OfferSection />` (the gated shelf) — AFTER the renewal widget and BEFORE
//     the Life Events entry, and only it sits between them; the
//     renewal tag still appears exactly once in the file, comments INCLUDED (`joining-fee-home-card.test.ts` counts it unstripped);
//   · the `(offers)` group is registered in the root Stack with its own `_layout.tsx`;
//   · the offer files fence (G22 / I11 / I12 / I8): ⛔ an in-app browser or web view, ⛔ `canOpenURL`, ⛔ branding / accent, ⛔ a
//     delivery-status word, ⛔ a colour literal; the partner's page opens through `openPartnerForm` ONLY;
//   · `came_back` (QE12 A): the AppState listener is attached BEFORE the page opens, `left` seeded from `AppState.currentState`;
//   · QE24: every offer query is `gcTime: 0` and the app's dehydrate filter excludes it (⛔ persisted to MMKV);
//   · code review 2026-12-01 — P9 ⛔ a bare `accessibilityLiveRegion` (every line is `AnnouncedText`), P4 ⛔ the partner's name on the
//     route, P5 the shelf's foreground / focus read, P6 the body's `locale`, P14 the long-label recipe, P12 (a) (d) (e) the comments.

import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

import { QueryClient, dehydrate } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'

import { HOME_SECTIONS_CACHE_OPTIONS, clearHomeSectionsCache, homeSectionsKey } from '../../components/offer-shelf/home-sections-cache'
import { OFFERS_CACHE_OPTIONS, OFFERS_MUTATION_OPTIONS, clearOffersCache, offersShelfKey } from '../../components/offer-shelf/offers-cache'
import { PEER_REQUEST_DEHYDRATE_OPTIONS } from '../../components/peer-request/peer-request-cache'

const MOBILE = join(__dirname, '..', '..')
const raw = (f: string) => readFileSync(join(MOBILE, f), 'utf8')
const strip = (src: string) => src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')

function block(src: string, opener: RegExp): string {
  const m = opener.exec(src)
  if (!m) return ''
  const open = src.indexOf('{', m.index + m[0].length - 1)
  if (open < 0) return ''
  let depth = 0
  for (let i = open; i < src.length; i += 1) {
    if (src[i] === '{') depth += 1
    else if (src[i] === '}') {
      depth -= 1
      if (depth === 0) return src.slice(open, i + 1)
    }
  }
  return ''
}

const OFFER_FILES = [
  ...readdirSync(join(MOBILE, 'components/offer-shelf')).map((f) => `components/offer-shelf/${f}`),
  'app/(offers)/_layout.tsx',
  'app/(offers)/offer-interests.tsx',
  'app/(offers)/offer/[moduleId]/interest.tsx',
  'app/(offers)/offer/[moduleId]/partner-page.tsx',
  'lib/offers-api.ts',
]

describe('the four account-change sites clear the offers cache (QE24)', () => {
  const src = strip(raw('lib/session-context.tsx'))
  it.each([
    ['a terminated refresh', /setTerminatedDuringRefreshHandler\(\(notice\) => \{/],
    ['a rejected refresh', /setRefreshRejectedHandler\(\(\) => \{/],
    ['sign-out', /async function signOut\(\)/],
    ['sign-in', /async function signIn\(/],
  ])('%s', (_label, opener) => {
    const body = block(src, opener)
    expect(body).not.toBe('')
    expect(body).toContain('clearOffersCache(queryClient)')
    // Story 12.4 (QE5, I4) — the gate is cleared at the SAME four sites, sign-out included.
    expect(body).toContain('clearHomeSectionsCache(queryClient)')
  })

  it('Story 12.4 — clearHomeSectionsCache removes the gate, and nothing else; the gate key is OUTSIDE the offers prefix', () => {
    const qc = new QueryClient()
    qc.setQueryData(homeSectionsKey('p', 'm'), { offers: true })
    qc.setQueryData(offersShelfKey('p', 'm'), { pages: [] })
    clearOffersCache(qc)
    expect(qc.getQueryData(homeSectionsKey('p', 'm'))).toEqual({ offers: true }) // ⛔ removed by the clear it triggers
    clearHomeSectionsCache(qc)
    expect(qc.getQueryData(homeSectionsKey('p', 'm'))).toBeUndefined()
    expect(homeSectionsKey('p', 'm')[0]).not.toBe('offers')
  })

  it('clearOffersCache removes every offers query and mutation, and nothing else', () => {
    const qc = new QueryClient()
    qc.setQueryData(offersShelfKey('p', 'm'), { pages: [] })
    qc.setQueryData(['nominee-links', 'v1', 'p', 'm', 'marks'], { x: 1 })
    qc.getMutationCache().build(qc, { ...OFFERS_MUTATION_OPTIONS })
    clearOffersCache(qc)
    expect(qc.getQueryData(offersShelfKey('p', 'm'))).toBeUndefined()
    expect(qc.getQueryData(['nominee-links', 'v1', 'p', 'm', 'marks'])).toEqual({ x: 1 })
    expect(qc.getMutationCache().getAll()).toHaveLength(0)
  })
})

describe('the home mount (QE22, AC11; Story 12.4 AC8)', () => {
  const src = strip(raw('app/(tabs)/index.tsx'))
  const at = (tag: string) => src.indexOf(tag)
  it('the offers SECTION (the gated shelf) mounts exactly once, between the renewal widget and the Life Events entry — nothing else between', () => {
    for (const tag of ['<RenewalStatusWidget />', '<OfferSection />', '<LifeEventsEntry />']) {
      expect(src.split(tag), tag).toHaveLength(2)
    }
    expect(at('<RenewalStatusWidget />')).toBeLessThan(at('<OfferSection />'))
    expect(at('<OfferSection />')).toBeLessThan(at('<LifeEventsEntry />'))
    const between = src.slice(at('<RenewalStatusWidget />') + '<RenewalStatusWidget />'.length, at('<LifeEventsEntry />'))
    expect(between.replace(/\s+/g, '').replace(/\{\}/g, '')).toBe('<OfferSection/>') // a stripped JSX comment leaves `{}`
    expect(at('<ActiveContributionCard />')).toBeLessThan(at('<OfferSection />'))
  })

  it('Story 12.4 — `<OfferShelf` appears NOWHERE under app/ (comments included); it is mounted exactly once, inside OfferSection, behind the gate', () => {
    const appFiles = (dir: string): string[] =>
      readdirSync(join(MOBILE, dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? appFiles(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : [],
      )
    const files = appFiles('app')
    expect(files).toContain('app/(tabs)/index.tsx') // not vacuous
    expect(files.filter((f) => raw(f).includes('<OfferShelf'))).toEqual([])
    const section = strip(raw('components/offer-shelf/OfferSection.tsx'))
    expect(section.split('<OfferShelf')).toHaveLength(2) // exactly once
    const gateAt = section.indexOf("if (gate.state !== 'present') return null")
    expect(gateAt).toBeGreaterThan(0)
    expect(gateAt).toBeLessThan(section.indexOf('<OfferShelf')) // the first (only) mount sits AFTER the gate's return
  })

  it('the renewal tag appears exactly once UNSTRIPPED (a comment quoting it fails joining-fee-home-card.test.ts — TR38)', () => {
    expect(raw('app/(tabs)/index.tsx').split('<RenewalStatusWidget />')).toHaveLength(2)
  })
})

describe('the (offers) route group (G19b)', () => {
  it('is registered in the root Stack (headerShown: false) and has its own layout', () => {
    const root = strip(raw('app/_layout.tsx'))
    expect(root).toMatch(/<Stack\.Screen\s+name="\(offers\)"\s+options=\{\{\s+headerShown: false,\s+\}\}\s+\/>/)
    expect(strip(raw('app/(offers)/_layout.tsx'))).toContain('<Stack>')
  })

  it('Story 12.4 (QE3 item 4) — the layout sits behind the gate hook and leaves with dismissTo; NO file under app/ uses <Redirect', () => {
    const layout = strip(raw('app/(offers)/_layout.tsx'))
    expect(layout).toContain("from '../../components/offer-shelf/useOfferSection'")
    expect(layout).toContain('useOfferSection()')
    // ⚠ '/(tabs)', NEVER '/': eleven groups have an index and '/' resolved to (claim)/index on the device (2026-12-02).
    expect(layout).toContain("router.dismissTo('/(tabs)')")
    expect(layout).not.toMatch(/dismissTo\('\/'\)/)
    expect(layout).toContain('if (!keep) return null')
    const appFiles = (dir: string): string[] =>
      readdirSync(join(MOBILE, dir), { withFileTypes: true }).flatMap((e) =>
        e.isDirectory() ? appFiles(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : [],
      )
    expect(appFiles('app').filter((f) => raw(f).includes('<Redirect'))).toEqual([])
  })
})

describe('the offer-file fence (G22, I11, I12, I8, TR36)', () => {
  it('scans every offer file (not vacuous)', () => {
    expect(OFFER_FILES.length).toBeGreaterThanOrEqual(11)
    for (const f of OFFER_FILES) expect(raw(f).length, f).toBeGreaterThan(0)
  })

  it('Story 12.4 (AC8) — the gate files are IN the fenced set (they live in components/offer-shelf/, ⛔ lib/)', () => {
    for (const f of ['components/offer-shelf/useOfferSection.ts', 'components/offer-shelf/OfferSection.tsx', 'components/offer-shelf/home-sections-cache.ts']) {
      expect(OFFER_FILES).toContain(f)
    }
  })

  it.each(['prefetchQuery', 'prefetchInfiniteQuery', 'ensureQueryData', 'ensureInfiniteQueryData', 'setQueryData'])(
    'Story 12.4 (AC8) — no offer file and no gate file calls %s (nothing offer-related is put in the cache ahead of the gate)',
    (word) => {
      for (const f of OFFER_FILES) expect(strip(raw(f)), f).not.toContain(word)
    },
  )

  it('Story 12.4 (QE7, AC8) — ⛔ a flag, an env read or a setting in the gate files: no toggle bypasses the gate', () => {
    for (const f of ['components/offer-shelf/useOfferSection.ts', 'components/offer-shelf/OfferSection.tsx', 'components/offer-shelf/home-sections-cache.ts', 'app/(offers)/_layout.tsx']) {
      expect(raw(f), f).not.toMatch(/useFlag|FLAG_|process\.env|EXPO_PUBLIC_/)
    }
  })

  it('Story 12.4 (QE10, AC8) — the gate is read through memberAuth, ⛔ through the offers client', () => {
    expect(raw('lib/offers-api.ts')).not.toContain('home-sections')
    expect(raw('lib/offers-api.ts')).not.toContain('memberHomeSections')
    expect(strip(raw('components/offer-shelf/useOfferSection.ts'))).toContain('memberAuth.memberHomeSections(s)')
    expect(strip(raw('components/offer-shelf/useOfferSection.ts'))).not.toContain('offersApi')
  })

  it.each(['expo-web-browser', 'react-native-webview', 'WebBrowser', 'WebView', 'canOpenURL', 'branding', 'accent_color', 'pending_retry', 'failed_delivery', "'delivered'", "'cancelled'", 'toLocaleString', 'lead_id', 'leadId'])(
    'no offer file contains %s',
    (word) => {
      for (const f of OFFER_FILES) expect(raw(f), f).not.toContain(word)
    },
  )

  it('no colour literal (hex / rgb / hsl) in any offer file, comments included', () => {
    for (const f of OFFER_FILES) expect(raw(f), f).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/)
  })

  it('the partner\'s page opens through openPartnerForm only, in the partner-page step', () => {
    const users = OFFER_FILES.filter((f) => strip(raw(f)).includes('openPartnerForm('))
    expect(users).toEqual(['app/(offers)/offer/[moduleId]/partner-page.tsx'])
    expect(OFFER_FILES.filter((f) => strip(raw(f)).includes('Linking'))).toEqual([])
  })
})

describe('the interest form header is static (the 2026-12-01 device pass)', () => {
  it('⛔ a header option toggled with the lock, ⛔ usePreventRemove (each crashed or stuck the pop); Back is held by a beforeRemove listener on a ref', () => {
    const src = strip(raw('app/(offers)/offer/[moduleId]/interest.tsx'))
    expect(src).not.toMatch(/headerBackVisible|gestureEnabled/)
    // ⛔ usePreventRemove: native-stack maps it to a native header prop, and flipping it during the pop crashed (device pass).
    expect(src).not.toContain('usePreventRemove')
    expect(src).toContain("navigation.addListener('beforeRemove'")
    expect(src).toContain('lockedRef.current = false')
  })

  it('every offer button that can be disabled TELLS the screen reader (an explicit accessibilityState — Tamagui left it stale on Fabric)', () => {
    for (const f of [
      'app/(offers)/offer/[moduleId]/interest.tsx',
      'app/(offers)/offer/[moduleId]/partner-page.tsx',
      'app/(offers)/offer-interests.tsx',
      'components/offer-shelf/WithdrawInterest.tsx',
      'components/offer-shelf/OfferShelf.tsx',
    ]) {
      const src = strip(raw(f))
      const props = [...src.matchAll(/\bdisabled=\{([^{}]*)\}/g)].map((m) => m[1])
      expect(props.length, f).toBeGreaterThan(0)
      for (const e of props) expect(src, `${f}: ${e}`).toMatch(new RegExp(`accessibilityState=\\{\\{[^}]*\\bdisabled: ${e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\}\\}`))
    }
  })

  it('⛔ in-screen header options: the titles live in the group layout (a screen re-sending options while popped crashed)', () => {
    for (const f of ['app/(offers)/offer/[moduleId]/interest.tsx', 'app/(offers)/offer/[moduleId]/partner-page.tsx', 'app/(offers)/offer-interests.tsx']) {
      expect(strip(raw(f)), f).not.toContain('Stack.Screen')
    }
    expect(strip(raw('app/(offers)/_layout.tsx'))).toContain('name="offer/[moduleId]/interest"')
  })
})

describe('came_back (QE12 A)', () => {
  const src = strip(raw('app/(offers)/offer/[moduleId]/partner-page.tsx'))
  it('the AppState listener is attached BEFORE the page opens; `left` is seeded from AppState.currentState; it needs an opened page', () => {
    const seed = src.indexOf("let left = AppState.currentState === 'background'")
    const listen = src.indexOf("AppState.addEventListener('change'")
    const open = src.indexOf('await openPartnerForm(url)')
    expect(seed).toBeGreaterThan(0)
    expect(seed).toBeLessThan(listen)
    expect(listen).toBeLessThan(open)
    expect(src).toContain("next === 'active' && left && opened.current && !counted.current")
  })
})

describe('never persisted (QE24)', () => {
  it('every offer query AND the gate (Story 12.4, QE5) is gcTime 0 / staleTime 0 and the app\'s dehydrate filter leaves it out', async () => {
    expect(OFFERS_CACHE_OPTIONS).toEqual({ gcTime: 0, staleTime: 0, meta: { persist: false } })
    expect(HOME_SECTIONS_CACHE_OPTIONS).toEqual({ gcTime: 0, staleTime: 0, meta: { persist: false } })
    expect(OFFERS_MUTATION_OPTIONS.meta).toEqual({ persist: false })
    const qc = new QueryClient()
    const kept = qc.getQueryCache().build(qc, { queryKey: ['control'], gcTime: 60_000 })
    kept.setData('x')
    const offer = qc.getQueryCache().build(qc, { queryKey: offersShelfKey('p', 'm'), ...OFFERS_CACHE_OPTIONS })
    offer.setData({ pages: [] })
    const gate = qc.getQueryCache().build(qc, { queryKey: homeSectionsKey('p', 'm'), ...HOME_SECTIONS_CACHE_OPTIONS })
    gate.setData({ offers: true })
    const keys = dehydrate(qc, PEER_REQUEST_DEHYDRATE_OPTIONS).queries.map((q) => q.queryKey[0])
    expect(keys).toEqual(['control'])
  })
})

describe('code review 2026-12-01 pins', () => {
  const OUTCOME_FILES = [
    'app/(offers)/offer/[moduleId]/interest.tsx',
    'app/(offers)/offer/[moduleId]/partner-page.tsx',
    'app/(offers)/offer-interests.tsx',
    'components/offer-shelf/WithdrawInterest.tsx',
    'components/offer-shelf/OfferShelf.tsx',
  ]

  it('P9 — ⛔ a bare accessibilityLiveRegion in any offer file: the outcome lines are AnnouncedText (live region on Android, announce on iOS)', () => {
    for (const f of OFFER_FILES) expect(strip(raw(f)), f).not.toContain('accessibilityLiveRegion')
    for (const f of OUTCOME_FILES) expect(strip(raw(f)), f).toContain('<AnnouncedText')
  })

  it('P4 — ⛔ the partner\'s name rides the route: the card pushes the module id alone and the step reads the shelf\'s cache', () => {
    const card = strip(raw('components/offer-shelf/OfferCard.tsx'))
    expect(card).toContain("params: { moduleId: item.module_id } })")
    const step = strip(raw('app/(offers)/offer/[moduleId]/partner-page.tsx'))
    expect(step).toContain('useShelfOffer(moduleId)')
    expect(step).toContain('useLocalSearchParams<{ moduleId: string }>()')
    for (const f of [card, step]) expect(f).not.toMatch(/partnerEn|partnerHi/)
    // The passive reader is a DISABLED observer: it fetches nothing and listens to nothing.
    const hook = strip(raw('components/offer-shelf/useOfferQueries.ts'))
    expect(block(hook, /export function useShelfOffer\(/)).toContain('enabled: false')
    expect(block(hook, /export function useShelfOffer\(/)).not.toMatch(/AppState|useFocusEffect/)
  })

  // Story 12.4 (QE3 item 2; AC8) — P5 INVERTED: the foreground / focus re-read MOVED to the gate. The shelf hook has ⛔ listener; the
  // gate hook has both, joins a running read and never re-reads a disabled one; the shelf re-reads only on the gate's fresh `true`.
  it('P5 (moved by 12.4) — ⛔ a listener in the shelf hook; the GATE reads again on foreground and on focus, joining a running read, never a disabled one', () => {
    const shelfHook = block(strip(raw('components/offer-shelf/useOfferQueries.ts')), /export function useOfferShelfQuery\(/)
    expect(shelfHook).not.toBe('')
    expect(shelfHook).not.toContain('useFocusEffect')
    expect(shelfHook).not.toContain('AppState')
    const gate = block(strip(raw('components/offer-shelf/useOfferSection.ts')), /export function useOfferSection\(/)
    expect(gate).toContain('useFocusEffect(reread)')
    expect(gate).toContain("AppState.addEventListener('change'")
    expect(gate).toContain("state === 'active'")
    expect(gate).toContain('refetch({ cancelRefetch: false })')
    expect(gate).toContain('if (enabled)')
    const shelf = strip(raw('components/offer-shelf/OfferShelf.tsx'))
    expect(shelf).toContain('if (!ready || gateUpdatedAt === gateAtMount.current) return')
    expect(shelf).toContain('refetch({ cancelRefetch: false })')
  })

  it('P6 / P1 / P17 — the form sends the rendered locale, maps a failure by CODE (⛔ a blanket "gone"), and announces a recorded interest', () => {
    const src = strip(raw('app/(offers)/offer/[moduleId]/interest.tsx'))
    expect(src).toMatch(/agreed: true,\s+locale,/)
    expect(src).toContain('interestFailure(err)')
    expect(src).not.toMatch(/setOutcome\('gone'\)/)
    expect(src).toContain("announce(t('interests.shownOn', { date: showDate(response.shown_at) }))")
    expect(src.indexOf('announce(t(')).toBeLessThan(src.indexOf('router.back()'))
  })

  it('P8 — Continue is one flight: an in-flight ref, a mounted ref, disabled once opened (state passed explicitly)', () => {
    const src = strip(raw('app/(offers)/offer/[moduleId]/partner-page.tsx'))
    expect(src).toContain('flight.current')
    expect(src).toContain('if (!mounted.current) return')
    expect(src).toContain('const continueOff = page.isPending || launching || isOpened')
    expect(src.indexOf('if (!mounted.current) return')).toBeLessThan(src.indexOf("AppState.addEventListener('change'"))
  })

  it('P14 — the partner-named button is the long-label recipe: noTextWrap and its own Text', () => {
    const card = strip(raw('components/offer-shelf/OfferCard.tsx'))
    const at = card.search(/<Button\s+height="auto"/)
    expect(at).toBeGreaterThan(0)
    expect(card.slice(at, card.indexOf('</Button>', at))).toContain('<Text shrink={1} text="center">')
    expect(card).toMatch(/<Button\s+height="auto"\s+minH=\{48\}\s+py="\$2"\s+noTextWrap/)
  })

  it('P12 (a) — the withdraw header says the two button labels are chrome, ⛔ approved', () => {
    const src = raw('components/offer-shelf/WithdrawInterest.tsx')
    expect(src).toMatch(/`interests\.withdrawConfirmYes`[\s\S]*`interests\.withdrawConfirmNo`[\s\S]*CHROME/)
  })

  it('P12 (d) — each root-layout comment sits on its OWN screen: (offers) under Story 12.3, (fee) under Story 3.17', () => {
    const root = raw('app/_layout.tsx')
    expect(root).toMatch(/\{\/\* Story 12\.3 (?:(?!\*\/)[\s\S])*\*\/\}\s*<Stack\.Screen\s+name="\(offers\)"/)
    expect(root).toMatch(/\{\/\* Story 3\.17 \(DL6 \(a\)\) (?:(?!\*\/)[\s\S])*\*\/\}\s*<Stack\.Screen\s+name="\(fee\)"/)
  })

  it('P12 (e) — the marketplace i18n header is true: not "ONE key", not "Production caller until Story 12.3"', () => {
    const src = raw('lib/marketplace-i18n.ts')
    expect(src).not.toMatch(/ONE key|Production caller until/)
    expect(src).toContain('components/offer-shelf/*')
  })
})
