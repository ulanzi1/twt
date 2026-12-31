// @vitest-environment jsdom
// Story 3.17 code review R3 (family 12, cross-member ownership) — the joining-fee status read (`['member',
// 'vyawastha-shulk-status']`) and the lock-in status read (`['member', 'lock-in-status']`) are MEMBER data that the app
// persists for 7 days and that no key scopes to an account. On a shared phone the next member would open Home on the previous
// member's "you joined without paying" card and unpaid lock-in line until a refetch landed (staleTime 1 h, no refetch on
// reconnect). The identity-check card beside them is cleared on all FOUR account-change paths of the REAL `SessionProvider`;
// these two are now cleared beside it. EXECUTED through the real provider and the app's REAL query client, once per path:
// signIn (a different member), signOut, the refresh-REJECTED handler and the terminated-during-refresh handler. Each leg seeds
// both keys plus a control key that must SURVIVE (a `queryClient.clear()` would be the lazy fix and over-clear), runs the path,
// then asserts both keys are gone from the cache AND from what the next whole-client persist would write (`dehydrate`).
// Stubbed: the transport, SecureStore (`lib/session` — its two handler registrations are CAPTURED so the legs can fire them),
// the language sync, and the native / navigator primitives (the 3.13a harness).
// ⭐ Story 3.18 (DL6 (b), AC7) — the joining next-step read (`['member', 'joining-next-step']`) is the THIRD key cleared on the
// same four paths: member A's "Continue joining" step must never reach member B on a shared phone (a field worker helping two
// people). Each leg now seeds it too and asserts it gone; the source pin names the third clear.
// ⭐ Story 3.19a (AC4) — the renewal-status read (`['member', 'renewal-status']`) is the FOURTH: it now decides Home's "Membership
// fee" request card, so member A's card must never reach member B. It WAS this file's control key ("the control key survives");
// the control moves to `['member', 'life-events']` (a member read no path clears) and renewal-status is asserted GONE — from the
// cache and from the persisted copy. The source pin widens the run by `clearRenewalStatusCache(queryClient)` after the lock-in clear.
// ⭐ Story 3.19a (`deferred-work.md` `3.19a-D1`, BigDev: "fix 3.19a-D1 on this branch") — the status screen's validity read
// (`['member', 'validity']`) is the FIFTH: on the emulator the next member opened the status screen on the previous member's status.
// Seeded and asserted gone on every path; the run regex widens by `clearMemberValidityCache(queryClient)`.
import '@testing-library/jest-dom/vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createElement } from 'react'
import type { ReactNode } from 'react'
import { QueryClientProvider, dehydrate } from '@tanstack/react-query'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

type Stored = { accessToken: string; accessTokenExpiresAt: string; refreshToken: string; memberId: string; pariwarId: string }

const mock = vi.hoisted(() => ({
  store: new Map<string, string>(),
  stored: null as Stored | null,
  logout: vi.fn<() => Promise<void>>(),
  refreshRejected: null as (() => void) | null,
  terminated: null as ((notice: unknown) => void) | null,
  setLocale: (): void => undefined,
}))

vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: {
    getItem: (k: string) => mock.store.get(k) ?? null,
    setItem: (k: string, v: string) => void mock.store.set(k, v),
    removeItem: (k: string) => void mock.store.delete(k),
  },
}))
vi.mock('../../lib/member-api', () => ({ memberAuth: { logout: () => mock.logout() } }))
vi.mock('../../lib/session', () => ({
  loadSession: async () => mock.stored,
  saveSession: async (s: Stored) => { mock.stored = s },
  clearSession: async () => { mock.stored = null },
  setRefreshRejectedHandler: (h: (() => void) | null) => { mock.refreshRejected = h },
  setTerminatedDuringRefreshHandler: (h: ((notice: unknown) => void) | null) => { mock.terminated = h },
}))
vi.mock('../../lib/app-language', () => ({ syncAppLanguage: async () => undefined }))
vi.mock('@twt/i18n/react', () => ({ useT: () => (key: string) => key, useLocale: () => ({ locale: 'en', setLocale: mock.setLocale }) }))
vi.mock('react-native', () => ({
  AppState: { addEventListener: () => ({ remove: () => undefined }) },
  Linking: { openURL: async () => undefined },
  AccessibilityInfo: { announceForAccessibility: () => undefined },
  Platform: { OS: 'android' },
}))
vi.mock('expo-router', () => ({ useFocusEffect: () => undefined, useRouter: () => ({ push: () => undefined }) }))

import { feeCardsKey } from '../../components/fee/fee-cards-cache'
import { joiningNextStepKey } from '../../components/fee/joining-next-step-cache'
import { inviteLinkKey } from '../../components/invite/invite-link-cache'
import { MEMBER_REGISTRATION_DRAFT_MUTATION_OPTIONS, memberRegistrationDraftKey } from '../../lib/registration-draft-cache'
import { inviteSmsKey } from '../../lib/invite-sms-cap'
import { vyawasthaShulkStatusKey } from '../../components/fee/useVyawasthaShulkStatusQuery'
import { lockInStatusKey } from '../../components/lock-in/useLockInClockQuery'
import { memberValidityKey } from '../../components/member-status/useMemberValidityQuery'
import { pollKey, pollsListKey } from '../../components/polls/polls-cache'
import { nomineeConsoleKey, statementEntryKey } from '../../components/nominee-console/nominee-console-cache'
import { renewalStatusKey } from '../../components/renewal/useRenewalStatusQuery'
import { queryClient } from '../../lib/query-client'
import { SessionProvider, useSession } from '../../lib/session-context'

const P = '00000000-0000-4000-8000-0000000000aa'
const A = '00000000-0000-4000-8000-000000000001'
const B = '00000000-0000-4000-8000-000000000002'
const stored = (memberId: string): Stored => ({ accessToken: `at-${memberId}`, accessTokenExpiresAt: '2026-11-28T12:00:00.000Z', refreshToken: `rt-${memberId}`, memberId, pariwarId: P })
const full = (memberId: string) => ({ sessionType: 'full_session' as const, deviceId: 'd-1', ...stored(memberId) })

const CONTROL_KEY = ['member', 'life-events'] as const
const ctx: { current: ReturnType<typeof useSession> | null } = { current: null }
function Probe(): ReactNode {
  ctx.current = useSession()
  return null
}
const app = () => render(createElement(QueryClientProvider, { client: queryClient }, createElement(SessionProvider, null, createElement(Probe))))
const has = (key: readonly unknown[]) => queryClient.getQueryCache().find({ queryKey: key, exact: true }) !== undefined
/** What the next whole-client persist (PersistQueryClientProvider → MMKV) would write. */
const persistedKeys = () => dehydrate(queryClient).queries.map((q) => JSON.stringify(q.queryKey))

/** Member A's phone: the three joining reads and the renewal status are cached (as Home leaves them), plus a control that must survive. */
function seedMemberA(): void {
  queryClient.setQueryData(vyawasthaShulkStatusKey, { paid: false, lockInEntered: true, outstanding: [], feeOptional: true })
  queryClient.setQueryData(lockInStatusKey, { state: 'lock-in', lockIn: null })
  queryClient.setQueryData(joiningNextStepKey, { nextStep: 'medical' })
  queryClient.setQueryData(renewalStatusKey, { paid_through: '2026-01-10T00:00:00.000Z', days_until_lapse: 0 })
  queryClient.setQueryData(memberValidityKey, { validity: { memberId: A } })
  // Story 3.19b (AC7) — A's fee-cards gate (in memory only; a `true` must never reach B's Home).
  queryClient.setQueryData(feeCardsKey('p-a', A), { feeCards: true })
  // Story 13.7 (AC6) — A's invite link and FULL NAME (in memory only; they must never reach B's invite message).
  queryClient.setQueryData(inviteLinkKey('p-a', A), { invite: { link: 'https://links.example.org/invite?c=Ab3dE5gH9kLm', inviterName: 'Member A', pariwarNameEn: 'P', pariwarNameHi: 'प' } })
  // Story 13.9 (AC17) — a registration a field worker started for A, and A's failed answer to it (in memory only).
  queryClient.setQueryData(memberRegistrationDraftKey('p-a', A), { status: 'accepted', workerName: 'W', contents: { personName: 'Member A' } })
  queryClient.getMutationCache().build(queryClient, { ...MEMBER_REGISTRATION_DRAFT_MUTATION_OPTIONS, gcTime: Infinity })
  // Story 7.22 — what A may see of a poll: B, who has not voted, must see no number. The last one is as an older app version stored it.
  queryClient.setQueryData(pollsListKey('p-a', A), { pages: [], pageParams: [] })
  queryClient.setQueryData(pollKey('p-a', A, 's-1'), { view: 'voted', result: { votes: 3 } })
  queryClient.setQueryData(['polls', 'list', 'p-a'], { pages: [], pageParams: [] })
  // Story 7.18 — A's family console, with the two account numbers.
  queryClient.setQueryData(nomineeConsoleKey, { isNominee: true, accounts: [{ accountNumber: '30918273645501' }] })
  // Story 7.25 — and that A has a statement page: B's Home must not show the way to it.
  queryClient.setQueryData(statementEntryKey('p-a', A), true)
  queryClient.setQueryData(CONTROL_KEY, { events: [] })
  // Story 13.7 review round 2 (CR2-P6 (e); AC4) — A's SMS count for today, on the phone: an account change must LEAVE it (a clear would reset the cap).
  mock.store.set(inviteSmsKey(A), SMS_COUNT)
}
const SMS_COUNT = JSON.stringify({ date: '2026-12-25', count: 7 })
function expectBothGone(label: string): void {
  expect(has(vyawasthaShulkStatusKey), `${label}: the fee-status read is gone from the cache`).toBe(false)
  expect(has(lockInStatusKey), `${label}: the lock-in-status read is gone from the cache`).toBe(false)
  expect(queryClient.getQueryData(vyawasthaShulkStatusKey), label).toBeUndefined()
  expect(queryClient.getQueryData(lockInStatusKey), label).toBeUndefined()
  // Story 3.18 (DL6 (b)) — A's next step is gone too.
  expect(has(joiningNextStepKey), `${label}: the joining next-step read is gone from the cache`).toBe(false)
  expect(queryClient.getQueryData(joiningNextStepKey), label).toBeUndefined()
  expect(persistedKeys(), label).not.toContain(JSON.stringify(joiningNextStepKey))
  // … and from what the next persist writes (the 7-day MMKV copy is rebuilt from the cache).
  expect(persistedKeys(), label).not.toContain(JSON.stringify(vyawasthaShulkStatusKey))
  expect(persistedKeys(), label).not.toContain(JSON.stringify(lockInStatusKey))
  // Story 3.19a (AC4) — A's renewal status (the request card's input) is gone too.
  expect(has(renewalStatusKey), `${label}: the renewal-status read is gone from the cache`).toBe(false)
  expect(queryClient.getQueryData(renewalStatusKey), label).toBeUndefined()
  expect(persistedKeys(), label).not.toContain(JSON.stringify(renewalStatusKey))
  // Story 3.19a (`3.19a-D1`) — A's own status (the status screen's read) is gone too.
  expect(has(memberValidityKey), `${label}: the validity read is gone from the cache`).toBe(false)
  expect(queryClient.getQueryData(memberValidityKey), label).toBeUndefined()
  expect(persistedKeys(), label).not.toContain(JSON.stringify(memberValidityKey))
  // Story 3.19b (AC7) — A's fee-cards gate is gone too.
  expect(queryClient.getQueryCache().findAll({ queryKey: ['fee-cards'] }), `${label}: the fee-cards gate is gone`).toHaveLength(0)
  // Story 13.7 (AC6) — A's invite link and name are gone too.
  expect(queryClient.getQueryCache().findAll({ queryKey: ['invite-link'] }), `${label}: the invite link is gone`).toHaveLength(0)
  // Story 13.9 (AC17) — so are the started registration and the act on it.
  expect(queryClient.getQueryCache().findAll({ queryKey: ['registration-draft'] }), `${label}: the started registration is gone`).toHaveLength(0)
  expect(queryClient.getMutationCache().findAll({ mutationKey: ['registration-draft'] }), `${label}: the act on it is gone`).toHaveLength(0)
  // Story 7.18 — so is the family console; Story 7.25 — and the way to it on Home (the same prefix).
  expect(has(statementEntryKey('p-a', A)), `${label}: the way to the statement page is gone`).toBe(false)
  expect(queryClient.getQueryCache().findAll({ queryKey: nomineeConsoleKey }), `${label}: the family console is gone`).toHaveLength(0)
  // Story 7.22 — A's polls are gone, the old version's too.
  expect(queryClient.getQueryCache().findAll({ queryKey: ['polls'] }), `${label}: the polls are gone`).toHaveLength(0)
  // Story 13.7 review round 2 (CR2-P6 (e); AC4) — today's SMS count is ⛔ cleared: a date and a number, kept per account.
  expect(mock.store.get(inviteSmsKey(A)), `${label}: the SMS count stays`).toBe(SMS_COUNT)
  // The clear is SCOPED: an unrelated member read is untouched (⛔ a `queryClient.clear()`).
  expect(has(CONTROL_KEY), `${label}: the control key survives`).toBe(true)
}

beforeEach(async () => {
  mock.store.clear()
  mock.stored = stored(A)
  mock.logout.mockReset().mockResolvedValue(undefined)
  mock.refreshRejected = null
  mock.terminated = null
  queryClient.clear()
  app()
  await waitFor(() => expect(ctx.current?.session?.memberId).toBe(A))
  await waitFor(() => expect(mock.refreshRejected).not.toBeNull())
})
afterEach(() => {
  cleanup()
  queryClient.clear()
})

describe('Story 3.17 R3 + Story 3.18 DL6 (b) — the fee-status, lock-in-status and joining next-step reads are cleared on ALL FOUR account-change paths', () => {
  it('⭐ signIn (a different member on the same phone)', async () => {
    seedMemberA()
    expect(persistedKeys()).toContain(JSON.stringify(vyawasthaShulkStatusKey)) // the control: the seed IS persisted-visible
    expect(persistedKeys()).toContain(JSON.stringify(joiningNextStepKey))
    expect(persistedKeys()).toContain(JSON.stringify(renewalStatusKey))
    expect(persistedKeys()).toContain(JSON.stringify(memberValidityKey))
    await act(() => ctx.current!.signIn(full(B)))
    expect(ctx.current!.session?.memberId).toBe(B)
    expectBothGone('signIn')
  })

  it('⭐ signOut', async () => {
    seedMemberA()
    await act(() => ctx.current!.signOut())
    expect(mock.logout).toHaveBeenCalledTimes(1)
    expect(ctx.current!.session).toBeNull()
    expectBothGone('signOut')
  })

  it('⭐ the refresh-REJECTED handler (a 4xx refresh clears SecureStore; this makes it reactive)', async () => {
    seedMemberA()
    act(() => mock.refreshRejected!())
    expect(ctx.current!.session).toBeNull()
    expectBothGone('refresh rejected')
  })

  it('⭐ the terminated-during-refresh handler', async () => {
    seedMemberA()
    act(() => mock.terminated!({ ground_label_key: 'x', effective_at: '2026-11-28T00:00:00.000Z', further_communication: false }))
    expect(ctx.current!.session).toBeNull()
    expectBothGone('terminated during refresh')
  })
})

describe('Story 3.17 R3 + Story 3.18 DL6 (b) — source pins: the three clears sit beside the identity-check clear in each of the four paths', () => {
  const session = readFileSync(join(__dirname, '..', '..', 'lib', 'session-context.tsx'), 'utf8')
  it('each of the four `clearIdentityCheckNoticeCache(queryClient)` is followed by the three clears (and there are exactly four of each)', () => {
    const runs = [
      ...session.matchAll(
        /clearIdentityCheckNoticeCache\(queryClient\)\s*\n\s*clearVyawasthaShulkStatusCache\(queryClient\)\s*\n\s*clearJoiningNextStepCache\(queryClient\)\s*\n\s*clearLockInStatusCache\(queryClient\)\s*\n\s*clearRenewalStatusCache\(queryClient\)\s*\n\s*clearMemberValidityCache\(queryClient\)/g,
      ),
    ]
    expect(runs).toHaveLength(4)
    expect(session.match(/clearIdentityCheckNoticeCache\(queryClient\)/g)).toHaveLength(4)
    expect(session.match(/clearVyawasthaShulkStatusCache\(queryClient\)/g)).toHaveLength(4)
    expect(session.match(/clearJoiningNextStepCache\(queryClient\)/g)).toHaveLength(4)
    expect(session.match(/clearLockInStatusCache\(queryClient\)/g)).toHaveLength(4)
    expect(session.match(/clearRenewalStatusCache\(queryClient\)/g)).toHaveLength(4) // Story 3.19a (AC4)
    expect(session.match(/clearMemberValidityCache\(queryClient\)/g)).toHaveLength(4) // Story 3.19a (`3.19a-D1`)
    expect(session.match(/clearRegistrationDraftCache\(queryClient\)/g)).toHaveLength(4) // Story 13.9 (AC17)
  })

  it('Story 7.18 — `clearNomineeConsoleCache(queryClient)` stands on each of the four paths', () => {
    expect(session.match(/clearNomineeConsoleCache\(queryClient\)/g)).toHaveLength(4)
  })

  it('Story 3.19b (AC7) — `clearFeeCardsCache(queryClient)` sits DIRECTLY after each of the four `clearHomeSectionsCache(queryClient)`', () => {
    expect(session.match(/clearFeeCardsCache\(queryClient\)/g)).toHaveLength(4)
    expect([...session.matchAll(/clearHomeSectionsCache\(queryClient\)\s*\n\s*clearFeeCardsCache\(queryClient\)/g)]).toHaveLength(4)
  })
})
