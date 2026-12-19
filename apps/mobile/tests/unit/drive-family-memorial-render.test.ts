// @vitest-environment jsdom
//
// Story 11b.5c — the family memorial on the members' app drive screen, on the jsdom harness (AC5; MC4 (a-app), MC6, MC7, MC8 of
// `2026-12-19-617`). The `memorial-screens-render.test.ts` PATTERN, copied (⛔ not that file — its mocks lack `useQuery`, `Separator`,
// `Linking`, `canGoBack` and drop `source.headers`): RN and tamagui mocked, the two drive-detail queries, `lib/member-api` and
// `lib/session` mocked; the REAL `t()` in `hi` AND `en` (a transcribed string could not catch a wrong key).
// Legs: a full memorial; words only; a blank description ⇒ the fallback; a plural relation ⇒ the `_plural` label; `null` ⇒ the
// heading absent; a memorial error ⇒ the heading absent AND the drive still renders; the photo requested ONLY when `photo !== null`,
// with `Authorization: Bearer <token>`; one `onError` ⇒ a second request with a refreshed token; a second ⇒ ⛔ no image, the words
// still shown. Plus the placement source pin (comments stripped).

import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { createElement, type ReactNode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { getCatalog, t } from '@twt/i18n'
import { LocaleProvider } from '@twt/i18n/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { MemberDriveDetailResponse, MemberDriveMemorialResponse } from '@twt/contracts'

const mock = vi.hoisted(() => ({
  detail: null as unknown,
  detailError: false,
  detailRefetch: vi.fn(() => Promise.resolve()),
  memorialRefetch: vi.fn(() => Promise.resolve()),
  memorial: { state: 'data' as 'data' | 'loading' | 'error', value: null as unknown, photoVersion: null as string | null },
  tokens: [] as (string | null)[],
  tokenCalls: 0,
}))

vi.mock('react-native', async () => {
  const { createElement } = await import('react')
  return {
    ScrollView: ({ children }: { children?: ReactNode }) => createElement('div', null, children),
    Linking: { openURL: vi.fn(() => Promise.resolve()) },
    Image: (p: {
      accessibilityLabel?: string
      accessible?: boolean
      accessibilityRole?: string
      source?: { uri?: string; headers?: Record<string, string> }
      onError?: () => void
    }) =>
      createElement('img', {
        'aria-label': p.accessibilityLabel,
        'data-accessible': p.accessible === true ? 'true' : undefined,
        'data-role': p.accessibilityRole,
        'data-testid': 'img',
        'data-authorization': p.source?.headers?.['Authorization'],
        src: p.source?.uri,
        onError: p.onError,
      }),
  }
})
vi.mock('tamagui', async () => {
  const { createElement } = await import('react')
  type P = { children?: ReactNode; testID?: string; onPress?: () => void; accessibilityRole?: string; accessibilityLabel?: string; accessible?: boolean }
  const attrs = (p: P) => ({
    'data-testid': p.testID,
    role: p.accessibilityRole,
    'aria-label': p.accessibilityLabel,
    'data-accessible': p.accessible === true ? 'true' : undefined,
  })
  const container = (p: P) => createElement('div', attrs(p), p.children)
  return {
    YStack: container,
    XStack: container,
    Paragraph: (p: P) => createElement('p', attrs(p), p.children),
    Text: (p: P) => createElement('span', attrs(p), p.children),
    H2: (p: P) => createElement('h2', attrs(p), p.children),
    H3: (p: P) => createElement('h3', attrs(p), p.children),
    Separator: () => createElement('hr'),
    Button: (p: P) => createElement('button', { ...attrs(p), onClick: p.onPress }, p.children),
  }
})
vi.mock('expo-router', () => ({
  useRouter: () => ({ back: vi.fn(), replace: vi.fn(), push: vi.fn(), canGoBack: () => true }),
}))
vi.mock('../../components/drive-detail/useMemberDriveDetailQuery', () => ({
  useMemberDriveDetailQuery: () => ({
    data: mock.detailError ? undefined : mock.detail,
    isLoading: false,
    isError: mock.detailError,
    error: mock.detailError ? new Error('down') : null,
    refetch: mock.detailRefetch,
  }),
}))
vi.mock('../../components/drive-detail/useMemberDriveMemorialQuery', () => ({
  useMemberDriveMemorialQuery: () => ({
    data: mock.memorial.state === 'data' ? { familyMemorial: mock.memorial.value, photoVersion: mock.memorial.photoVersion } : undefined,
    isLoading: mock.memorial.state === 'loading',
    isError: mock.memorial.state === 'error',
    refetch: mock.memorialRefetch,
  }),
}))
vi.mock('../../lib/member-api', () => ({ memberApiBaseUrl: 'https://api.test', memberAuth: {} }))
vi.mock('../../lib/session', () => ({
  getAccessToken: () => {
    mock.tokenCalls += 1
    return Promise.resolve(mock.tokens.shift() ?? null)
  },
}))

import { DriveFamilyMemorial } from '../../components/drive-detail/DriveFamilyMemorial'
import { MemberDriveDetail } from '../../components/drive-detail/MemberDriveDetail'

const DRIVE_TOKEN = 'tok/ab c'
const PHOTO_VERSION = '0123456789abcdef'
const PHOTO_URI = `https://api.test/api/v1/member/drive-detail/${encodeURIComponent(DRIVE_TOKEN)}/memorial-photo?v=${PHOTO_VERSION}`
const DETAIL: MemberDriveDetailResponse = {
  poolLetterCode: 'A',
  poolCanonicalIdentifier: 'P-2026-09-001',
  publicToken: DRIVE_TOKEN,
  deceasedMemberName: 'परीक्षा-सदस्य',
  nomineeName: null,
  status: 'closed',
  closedAt: null,
  district: null,
  confirmedContributionCount: 0,
  confirmedPercentage: null,
  amountRaisedInr: 0,
  fundingOutcome: null,
  nomineeAccounts: [],
}
type Memorial = NonNullable<MemberDriveMemorialResponse['familyMemorial']>
const FULL: Memorial = {
  words: ['माँ हमेशा मुस्कुराती थीं।', 'हम उन्हें रोज़ याद करते हैं।'],
  photo: { altText: 'माँ बगीचे में' },
  kinship: [
    { relation: 'wife', names: ['परीक्षा-पत्नी'] },
    { relation: 'son', names: ['परीक्षा-पुत्र एक', 'परीक्षा-पुत्र दो'] },
  ],
}

const tr = (key: string, locale: 'hi' | 'en', namespace: string) => t(key, undefined, { locale, namespace })
const settle = () => act(() => new Promise((r) => setTimeout(r, 10)))
const renderDetail = (locale: 'hi' | 'en') =>
  render(createElement(LocaleProvider, { initialLocale: locale }, createElement(MemberDriveDetail, { driveToken: DRIVE_TOKEN })))
const renderSection = (
  value: MemberDriveMemorialResponse['familyMemorial'],
  locale: 'hi' | 'en' = 'en',
  photoVersion: string | null = value?.photo ? PHOTO_VERSION : null,
) =>
  render(
    createElement(
      LocaleProvider,
      { initialLocale: locale },
      createElement(DriveFamilyMemorial, { familyMemorial: value, photoVersion, driveToken: DRIVE_TOKEN }),
    ),
  )

beforeEach(() => {
  mock.detail = DETAIL
  mock.detailError = false
  mock.detailRefetch.mockClear()
  mock.memorialRefetch.mockClear()
  mock.memorial = { state: 'data', value: FULL, photoVersion: PHOTO_VERSION }
  mock.tokens = ['bearer-1', 'bearer-2', 'bearer-3']
  mock.tokenCalls = 0
})
afterEach(() => {
  cleanup()
})

describe('Story 11b.5c — the memorial on the drive screen', () => {
  it.each(['hi', 'en'] as const)('a full memorial (%s): the heading, the photo with its description, every paragraph, the list with the real labels', async (locale) => {
    renderDetail(locale)
    await settle()
    const heading = screen.getByText(tr('family_memorial.heading', locale, 'sahyog-vivran'))
    // An `H2` announced as a header (the mock maps `accessibilityRole` to `role`).
    expect(heading.tagName).toBe('H2')
    expect(heading).toHaveAttribute('role', 'header')
    const img = screen.getByTestId('img')
    expect(img).toHaveAttribute('aria-label', 'माँ बगीचे में')
    expect(img).toHaveAttribute('data-accessible', 'true')
    expect(img).toHaveAttribute('data-role', 'image')
    for (const p of FULL.words) expect(screen.getByText(p)).toBeInTheDocument()
    expect(screen.getByText(tr('kinship.heading', locale, 'memorial'))).toBeInTheDocument()
    expect(screen.getByText(`${tr('kinship.wife', locale, 'memorial')}: परीक्षा-पत्नी`)).toBeInTheDocument()
    // A plural relation ⇒ the `_plural` label (the names arrive grouped, one row per relation).
    expect(screen.getByText(`${tr('kinship.son_plural', locale, 'memorial')}: परीक्षा-पुत्र एक, परीक्षा-पुत्र दो`)).toBeInTheDocument()
    // The `_plural` key is its OWN catalog entry in both locales (in Hindi it happens to read as the singular does).
    expect(getCatalog(locale, 'memorial')?.['kinship.son_plural']).toBeTruthy()
    if (locale === 'en') expect(tr('kinship.son_plural', locale, 'memorial')).not.toBe(tr('kinship.son', locale, 'memorial'))
  })

  it('the order mirrors the public section: heading → photo → words → list', async () => {
    renderDetail('en')
    await settle()
    const order = [
      screen.getByText(tr('family_memorial.heading', 'en', 'sahyog-vivran')),
      screen.getByTestId('img'),
      screen.getByText(FULL.words[0]!),
      screen.getByText(FULL.words[1]!),
      screen.getByTestId('drive-family-memorial-list'),
    ]
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i - 1]!.compareDocumentPosition(order[i]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
  })

  it('sits between the member’s name and the fact summary on the rendered screen', async () => {
    renderDetail('en')
    await settle()
    const name = screen.getByText('परीक्षा-सदस्य')
    const section = screen.getByTestId('drive-family-memorial')
    expect(name.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    // The fact block is the one labelled `accessible` text container after the name; the section precedes it and is ⛔ not inside it.
    const factBlock = [...document.querySelectorAll('[data-accessible="true"][role="text"]')].find(
      (el) => (name.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 && el !== section,
    )!
    expect(factBlock).toBeDefined()
    expect(section.compareDocumentPosition(factBlock) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(factBlock.contains(section)).toBe(false)
  })

  it('words only: ⛔ no image is requested, ⛔ no list heading; the token is ⛔ never read', async () => {
    renderSection({ words: ['केवल शब्द।'], photo: null, kinship: [] })
    await settle()
    expect(screen.getByText('केवल शब्द।')).toBeInTheDocument()
    expect(screen.queryByTestId('img')).toBeNull()
    expect(screen.queryByText(tr('kinship.heading', 'en', 'memorial'))).toBeNull()
    expect(mock.tokenCalls).toBe(0)
  })

  it.each(['hi', 'en'] as const)('a blank description (%s) ⇒ the fallback label; a spaces-only one too (the test trims)', async (locale) => {
    renderSection({ words: ['शब्द।'], photo: { altText: '   ' }, kinship: [] }, locale)
    await settle()
    expect(screen.getByTestId('img')).toHaveAttribute('aria-label', tr('family_memorial.photo_alt_fallback', locale, 'sahyog-vivran'))
  })

  it('`null` ⇒ nothing at all (⛔ no heading)', async () => {
    mock.memorial = { state: 'data', value: null, photoVersion: null }
    renderDetail('en')
    await settle()
    expect(screen.queryByText(tr('family_memorial.heading', 'en', 'sahyog-vivran'))).toBeNull()
    expect(screen.queryByTestId('drive-family-memorial')).toBeNull()
    expect(screen.getByText('परीक्षा-सदस्य')).toBeInTheDocument()
  })

  it.each(['error', 'loading'] as const)('a memorial %s ⇒ the heading absent AND the drive still renders', async (state) => {
    mock.memorial = { state, value: null, photoVersion: null }
    renderDetail('en')
    await settle()
    expect(screen.queryByText(tr('family_memorial.heading', 'en', 'sahyog-vivran'))).toBeNull()
    expect(screen.getByText('परीक्षा-सदस्य')).toBeInTheDocument()
    expect(screen.getByText(tr('screen.title', 'en', 'member-drive-detail'))).toBeInTheDocument()
    // The FACTS still render: the announced fact block below the name, and the drive's own identifier inside the screen.
    expect(document.querySelectorAll('[data-accessible="true"][role="text"]').length).toBeGreaterThan(1)
    expect(document.body.textContent).toContain(DETAIL.poolCanonicalIdentifier)
  })

  it('the photo is requested from the member route with the bearer in `source.headers`', async () => {
    renderSection(FULL)
    await settle()
    const img = screen.getByTestId('img')
    expect(img).toHaveAttribute('src', PHOTO_URI)
    expect(img).toHaveAttribute('data-authorization', 'Bearer bearer-1')
  })

  it('a `null` token ⇒ ⛔ no photo (the words stay)', async () => {
    mock.tokens = [null]
    renderSection(FULL)
    await settle()
    expect(screen.queryByTestId('img')).toBeNull()
    expect(screen.getByText(FULL.words[0]!)).toBeInTheDocument()
  })

  it('one `onError` ⇒ a second request that RE-READS the token (re-keyed); a second `onError` ⇒ ⛔ no image, the words still shown', async () => {
    renderSection(FULL)
    await settle()
    const first = screen.getByTestId('img')
    expect(first).toHaveAttribute('data-authorization', 'Bearer bearer-1')
    fireEvent.error(first)
    await settle()
    const second = screen.getByTestId('img')
    // Re-keyed ⇒ a NEW element (a fresh request), with whatever the token store now returns (the mock hands out a new one; the real
    // store returns the same token until it nears expiry — the re-read, ⛔ not a forced refresh, is what is pinned).
    expect(second).not.toBe(first)
    expect(second).toHaveAttribute('data-authorization', 'Bearer bearer-2')
    expect(mock.tokenCalls).toBe(2)
    fireEvent.error(second)
    await settle()
    expect(screen.queryByTestId('img')).toBeNull()
    expect(mock.tokenCalls).toBe(2)
    for (const p of FULL.words) expect(screen.getByText(p)).toBeInTheDocument()
  })
})

describe('Story 11b.5c — the validation legs (2026-12-20)', () => {
  it('`-617` note 11 — the photo address carries the version marker, and a new marker is a NEW image element', async () => {
    const r = renderSection(FULL)
    await settle()
    expect(screen.getByTestId('img')).toHaveAttribute('src', PHOTO_URI)
    const before = screen.getByTestId('img')
    r.rerender(
      createElement(
        LocaleProvider,
        { initialLocale: 'en' },
        createElement(DriveFamilyMemorial, { familyMemorial: FULL, photoVersion: 'fedcba9876543210', driveToken: DRIVE_TOKEN }),
      ),
    )
    await settle()
    const after = screen.getByTestId('img')
    expect(after).not.toBe(before)
    expect(after.getAttribute('src')).toContain('?v=fedcba9876543210')
  })

  it('a photo with ⛔ no marker is ⛔ never requested (fail closed)', async () => {
    renderSection(FULL, 'en', null)
    await settle()
    expect(screen.queryByTestId('img')).toBeNull()
    expect(screen.getByText(FULL.words[0]!)).toBeInTheDocument()
  })

  it('APP-4 — the photo box is reserved while the token is read (⛔ never a layout jump)', async () => {
    let release: (v: string) => void = () => undefined
    mock.tokens = []
    const pending = new Promise<string>((r) => {
      release = r
    })
    const session = await import('../../lib/session')
    const spy = vi.spyOn(session, 'getAccessToken').mockImplementationOnce(() => pending)
    renderSection(FULL)
    expect(screen.getByTestId('drive-family-memorial-photo-pending')).toBeInTheDocument()
    expect(screen.queryByTestId('img')).toBeNull()
    await act(async () => {
      release('bearer-x')
      await pending
    })
    await settle()
    expect(screen.queryByTestId('drive-family-memorial-photo-pending')).toBeNull()
    expect(screen.getByTestId('img')).toHaveAttribute('data-authorization', 'Bearer bearer-x')
    spy.mockRestore()
  })

  it('APP-3 — Retry on the drive\u2019s error state refetches the memorial too', async () => {
    mock.detailError = true
    renderDetail('en')
    await settle()
    fireEvent.click(screen.getByLabelText(tr('error.retry', 'en', 'member-drive-detail')))
    await settle()
    expect(mock.detailRefetch).toHaveBeenCalledTimes(1)
    expect(mock.memorialRefetch).toHaveBeenCalledTimes(1)
  })
})

// ── The placement source pin (comments stripped) ─────────────────────────────────────────────────────────────────────────────
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const code = (src: string): string =>
  src
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\{\s*\}/g, '')
    .split('\n')
    .filter((l) => !/^\s*\/\//.test(l))
    .join('\n')

describe('Story 11b.5c — the placement pin (MC6 / MC7)', () => {
  const screenCode = code(readFileSync(path.join(repoRoot, 'apps/mobile/components/drive-detail/MemberDriveDetail.tsx'), 'utf8'))

  it('`<DriveFamilyMemorial` sits after the name and before the fact block’s label', () => {
    const name = screenCode.indexOf('detail.deceasedMemberName ?? detail.poolLetterCode')
    const section = screenCode.indexOf('<DriveFamilyMemorial')
    const facts = screenCode.indexOf('accessibilityLabel={screenA11y}')
    expect(name).toBeGreaterThan(-1)
    expect(section).toBeGreaterThan(name)
    expect(facts).toBeGreaterThan(section)
    expect(screenCode.split('<DriveFamilyMemorial').length - 1).toBe(1)
  })

  it('the memorial query is CALLED in `MemberDriveDetail` (beside the detail query), ⛔ not inside `DriveDetailBody`', () => {
    const top = screenCode.slice(screenCode.indexOf('export function MemberDriveDetail('), screenCode.indexOf('function DriveDetailBody('))
    const body = screenCode.slice(screenCode.indexOf('function DriveDetailBody('))
    expect(top).toContain('useMemberDriveMemorialQuery(driveToken)')
    expect(body).not.toContain('useMemberDriveMemorialQuery')
  })
})
