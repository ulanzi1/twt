// Story 13.3b (code review round 2) — the REAL `mmkvStorage` adapter exposes the keys the people-copy sweep lists. Every other test mocks
// `lib/mmkv`, so a renamed or missing `getAllKeys` would turn the sweep into a silent no-op with every fake still supplying its own.
// Here the MMKV library is the fake and the adapter is the real one: the adapter must forward to the instance's `getAllKeys`.
import { describe, expect, it, vi } from 'vitest'

const instance = vi.hoisted(() => ({
  store: new Map<string, string>(),
}))

vi.mock('react-native-mmkv', () => ({
  createMMKV: () => ({
    getString: (k: string) => instance.store.get(k),
    set: (k: string, v: string) => void instance.store.set(k, v),
    remove: (k: string) => instance.store.delete(k),
    getAllKeys: () => [...instance.store.keys()],
  }),
}))

const { mmkvStorage } = await import('../../lib/mmkv')

describe('the real mmkvStorage adapter (Story 13.3b, round 2)', () => {
  it('getAllKeys forwards to the instance (the sweep lists copies it cannot name)', () => {
    mmkvStorage.setItem('field-worker-people:w-1', 'x')
    mmkvStorage.setItem('other', 'y')
    expect(mmkvStorage.getAllKeys().sort()).toEqual(['field-worker-people:w-1', 'other'])
    mmkvStorage.removeItem('other')
    expect(mmkvStorage.getAllKeys()).toEqual(['field-worker-people:w-1'])
  })

  it('and the people-copy sweep, given the REAL adapter, finds and removes a stale copy it was never told the id of', async () => {
    const { purgeStaleFieldWorkerPeopleSnapshots, FIELD_WORKER_PEOPLE_SNAPSHOT_TTL_MS } = await import('../../lib/field-worker-people-snapshot')
    const old = new Date(Date.now() - FIELD_WORKER_PEOPLE_SNAPSHOT_TTL_MS - 60_000).toISOString()
    mmkvStorage.setItem('field-worker-people:w-unknown', JSON.stringify({ writtenAt: old, items: [] }))
    purgeStaleFieldWorkerPeopleSnapshots(null)
    expect(mmkvStorage.getItem('field-worker-people:w-unknown')).toBeNull()
  })
})
