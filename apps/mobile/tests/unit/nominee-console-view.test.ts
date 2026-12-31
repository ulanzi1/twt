// Nominee Console view-resolver unit tests (Story 9.1, Task 5; Story 7.25, AC2). Pins the PURE render decisions of the family's statement page. What the read
// itself reports (`failed`, `answered`) is in `nominee-console-page-render.test.ts`, with a real query client.

import { describe, expect, it } from 'vitest'

import type { NomineeConsoleResponse } from '@twt/contracts'

import { formatLastUpdated, resolveNomineeConsoleView, type NomineeConsoleRead } from '../../components/nominee-console/console-view'

const VALIDATED = (overrides?: Partial<Extract<NomineeConsoleResponse, { isNominee: true }>>): NomineeConsoleResponse => ({
  isNominee: true,
  pool: { letterCode: 'F', name: null, canonicalIdentifier: 'P-2026-07-001' },
  takeover: { eligible: false, daysSinceEngagement: 2 },
  poolOpenAtIso: '2026-07-01T00:00:00.000Z',
  lastUpdatedIso: '2026-07-03T09:30:00.000Z',
  accounts: [{ accountRank: 1, bankName: 'State Bank of India', accountNumber: '1', branch: null, ask: null }],
  driveClosed: true,
  ...overrides,
})
const KEPT = VALIDATED({ accounts: undefined, driveClosed: undefined }) // what the phone keeps, and what an older app left
const NO: NomineeConsoleResponse = { isNominee: false }
const view = (data: NomineeConsoleResponse | undefined, over: Partial<NomineeConsoleRead> = {}) => resolveNomineeConsoleView({ data, failed: false, answered: true, asking: false, ...over })

describe('resolveNomineeConsoleView — ⛔ never nothing (Story 7.25, AC2)', () => {
  it.each([
    ['nothing yet', undefined, { answered: false }, 'loading'],
    ['the read failed', undefined, { failed: true }, 'not-opened'],
    ['the server says no', NO, {}, 'nothing-here'],
    ['the phone kept an old “no”, and the new answer is on its way', NO, { answered: false }, 'loading'],
    ['… and the new read failed', NO, { failed: true }, 'not-opened'],
    ['the phone kept a page without its accounts, and the new answer is on its way', KEPT, { answered: false }, 'loading'],
    ['⛔ … and the new read failed: not a page whose file button cannot be pressed', KEPT, { failed: true }, 'not-opened'],
    ['“Try again” after a failure', undefined, { failed: true, asking: true }, 'loading'],
    ['“Try again” after a “no”', NO, { asking: true }, 'loading'],
    ['a page with its accounts', VALIDATED(), {}, 'console'],
    ['… read earlier, while it is read again', VALIDATED(), { answered: false }, 'console'],
    ['⭐ … whose re-read failed: it stays', VALIDATED(), { failed: true }, 'console'],
  ] as const)('%s', (_name, data, over, kind) => {
    expect(view(data, over).kind).toBe(kind)
  })
})

describe('resolveNomineeConsoleView — the page (AC1)', () => {
  it('carries the drive, its accounts and whether the days to pay are over', () => {
    expect(view(VALIDATED())).toEqual({
      kind: 'console',
      pool: { letterCode: 'F', name: null, canonicalIdentifier: 'P-2026-07-001' },
      daysSinceEngagement: 2,
      poolOpenAtIso: '2026-07-01T00:00:00.000Z',
      lastUpdatedIso: '2026-07-03T09:30:00.000Z',
      accounts: [{ accountRank: 1, bankName: 'State Bank of India', accountNumber: '1', branch: null, ask: null }],
      accountsKnown: true,
      driveClosed: true,
    })
  })

  it('Stories 7.19, 7.18 — a fresh answer without accounts: the page shows, and nobody is asked', () => {
    expect(view(KEPT)).toMatchObject({ kind: 'console', accounts: [], accountsKnown: false, driveClosed: false })
  })

  it('passes the curated pool name through when present', () => {
    expect(view(VALIDATED({ pool: { letterCode: 'F', name: 'Yudhishthira', canonicalIdentifier: 'P-2026-07-001' } }))).toMatchObject({ pool: { name: 'Yudhishthira' } })
  })

  it('⛔ says nothing of staff looking after it, whatever the server sends (DL6, `2026-12-31-761`)', () => {
    expect(view(VALIDATED({ takeover: { eligible: true, daysSinceEngagement: 9 } }))).not.toHaveProperty('staffTakeover')
  })
})

describe('formatLastUpdated — operational numerals (Latin), never Devanagari', () => {
  it('formats a valid ISO to DD-MM HH:MM fixed to Asia/Kolkata (IST), regardless of runner/device TZ', () => {
    // 2026-07-03T09:30:00.000Z + 5:30 IST offset = 2026-07-03 15:00 IST — deterministic (Review fix: no
    // longer dependent on the runner's local timezone).
    const out = formatLastUpdated('2026-07-03T09:30:00.000Z')
    expect(out).toBe('03-07 15:00')
    expect(out).not.toMatch(/[०-९]/) // no Devanagari digits on an operational figure (UX-DR73)
  })

  it('returns empty string for an unparseable value (the caller omits the line)', () => {
    expect(formatLastUpdated('not-a-date')).toBe('')
  })
})
