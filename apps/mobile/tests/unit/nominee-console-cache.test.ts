// Story 7.18 (`2026-12-31-745`, sixth dated line) — the family's account numbers are never written to the phone. The REAL persister of `lib/query-client`
// writes the saved cache here; only the phone's store is stood in for.
import type { PersistedClient } from '@tanstack/react-query-persist-client'
import { afterEach, describe, expect, it, vi } from 'vitest'

const stored = vi.hoisted(() => new Map<string, string>())
vi.mock('../../lib/mmkv', () => ({
  mmkvStorage: { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => void stored.set(k, v), removeItem: (k: string) => void stored.delete(k) },
}))

import { persister } from '../../lib/query-client'

const NUMBER = '30918273645501'
const query = (queryKey: readonly string[], data: unknown) => ({ queryKey, queryHash: JSON.stringify(queryKey), state: { data, dataUpdatedAt: 1_000, status: 'success' } })
const saved = (): PersistedClient =>
  ({
    timestamp: 1,
    buster: '',
    clientState: {
      mutations: [],
      queries: [
        query(['member', 'nominee-console'], { isNominee: true, driveClosed: true, accounts: [{ accountRank: 1, accountNumber: NUMBER }] }),
        query(['member', 'life-events'], { accounts: ['another read’s own field'] }),
      ],
    },
  }) as unknown as PersistedClient

afterEach(() => {
  vi.useRealTimers()
})

describe('what the phone keeps of the family’s console', () => {
  it('everything but the accounts, marked old so that it is asked again; ⛔ another read is untouched', async () => {
    vi.useFakeTimers()
    void persister.persistClient(saved())
    await vi.advanceTimersByTimeAsync(2_000)
    const written = [...stored.values()].join('')
    expect(written).not.toContain(NUMBER)
    const [family, other] = (JSON.parse(written) as PersistedClient).clientState.queries
    expect(family!.state).toMatchObject({ data: { isNominee: true, driveClosed: true }, dataUpdatedAt: 0 })
    expect(family!.state.data).not.toHaveProperty('accounts')
    expect(other!.state).toMatchObject({ data: { accounts: ['another read’s own field'] }, dataUpdatedAt: 1_000 })
  })
})
