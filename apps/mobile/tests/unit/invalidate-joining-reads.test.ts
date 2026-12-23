// Story 3.17 code review R6 — `invalidateJoiningReads` (components/fee): the "I just joined" refresh that BOTH joining screens
// call before going home. It must (1) START all five invalidations (Story 3.18 DL6 (a) added the joining next-step read; Story 3.19a
// AC3 (c) the renewal status and the status screen's validity read) before it returns control (the 2026-11-28 device-pass fix —
// Home must not show "Finish joining" after the member joined), (2) wait for Home's REAL refetches, (3) wait for them for a
// BOUNDED time only (a hung read must not hold a member the server already recorded), (4) never throw, (5) leave no timer.
// Real QueryClient + real observers (a mounted Home) — only the clock is faked, in the legs that need it.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { afterEach, describe, expect, it, vi } from 'vitest'

// The helper only needs the five QUERY KEYS, which live beside the hooks that import the transport — stubbed (it pulls in react-native).
vi.mock('../../lib/member-api', () => ({ memberAuth: {} }))

import { invalidateJoiningReads, JOINING_READS_WAIT_MS } from '../../components/fee/invalidate-joining-reads'
import { memberValidityKey } from '../../components/member-status/useMemberValidityQuery'
import { renewalStatusKey } from '../../components/renewal/useRenewalStatusQuery'

const FEE = ['member', 'vyawastha-shulk-status'] as const
const LOCK = ['member', 'lock-in-status'] as const
const NEXT = ['member', 'joining-next-step'] as const
const never = <T,>() => new Promise<T>(() => undefined)

const clients: QueryClient[] = []
const makeClient = () => {
  const c = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  clients.push(c)
  return c
}
afterEach(() => {
  vi.useRealTimers()
  for (const c of clients.splice(0)) c.clear()
})

/**
 * Three of the five reads, mounted (fee status, lock-in, next step): each observer is a real subscriber, so an invalidation makes a
 * REAL refetch. Story 3.19a's two (renewal status, validity) are pinned by the first leg, and the renewal status's refetch on a
 * mounted Home by `joining-fee-home-card.test.ts` (AC3 (c)).
 */
async function mountHome(client: QueryClient, opts: { hangAfterFirst?: boolean } = {}) {
  const calls = { fee: 0, lock: 0, next: 0 }
  const watch = (key: readonly string[], bump: () => number) =>
    new QueryObserver(client, {
      queryKey: key,
      staleTime: Infinity,
      queryFn: () => (bump() > 1 && opts.hangAfterFirst ? never<object>() : Promise.resolve({})),
    }).subscribe(() => undefined)
  const stops = [watch(FEE, () => ++calls.fee), watch(LOCK, () => ++calls.lock), watch(NEXT, () => ++calls.next)]
  await vi.waitFor(() => expect(calls).toEqual({ fee: 1, lock: 1, next: 1 }))
  await vi.waitFor(() => expect(client.getQueryState(LOCK)?.status).toBe('success'))
  await vi.waitFor(() => expect(client.getQueryState(NEXT)?.status).toBe('success'))
  return { calls, stop: () => stops.forEach((s) => s()) }
}

describe('invalidateJoiningReads (R6)', () => {
  it('STARTS all five invalidations synchronously — before the first await (so a caller that navigates next has already marked them)', () => {
    const client = makeClient()
    const spy = vi.spyOn(client, 'invalidateQueries')
    const done = invalidateJoiningReads(client)
    expect(spy).toHaveBeenCalledTimes(5) // no await has happened yet
    expect(spy).toHaveBeenCalledWith({ queryKey: FEE })
    expect(spy).toHaveBeenCalledWith({ queryKey: LOCK })
    expect(spy).toHaveBeenCalledWith({ queryKey: NEXT }) // Story 3.18 DL6 (a) — else Home shows "Finish joining" after joining
    // Story 3.19a AC3 (c) — else Home keeps the "Membership fee" request card, and the status screen the old date, after paying.
    expect(spy).toHaveBeenCalledWith({ queryKey: renewalStatusKey })
    expect(spy).toHaveBeenCalledWith({ queryKey: memberValidityKey })
    expect(renewalStatusKey).toEqual(['member', 'renewal-status'])
    expect(memberValidityKey).toEqual(['member', 'validity'])
    return done
  })

  it('waits for Home’s REAL refetches: when it returns all three mounted reads have been re-fetched and are fresh', async () => {
    const client = makeClient()
    const home = await mountHome(client)
    await invalidateJoiningReads(client)
    expect(home.calls).toEqual({ fee: 2, lock: 2, next: 2 })
    expect(client.getQueryState(FEE)?.isInvalidated).toBe(false)
    expect(client.getQueryState(LOCK)?.isInvalidated).toBe(false)
    expect(client.getQueryState(NEXT)?.isInvalidated).toBe(false)
    home.stop()
  })

  it('⭐ is BOUNDED: a hung refetch holds the caller for JOINING_READS_WAIT_MS (~2 s) and not a moment longer', async () => {
    const client = makeClient()
    const home = await mountHome(client, { hangAfterFirst: true })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    let settled = false
    const done = invalidateJoiningReads(client).then(() => {
      settled = true
    })
    await vi.advanceTimersByTimeAsync(JOINING_READS_WAIT_MS - 1)
    expect(settled).toBe(false) // inside the bound — still waiting on the hung read
    expect(home.calls).toEqual({ fee: 2, lock: 2, next: 2 }) // … which WAS started
    await vi.advanceTimersByTimeAsync(1)
    await done
    expect(settled).toBe(true)
    expect(JOINING_READS_WAIT_MS).toBeLessThanOrEqual(2500) // "a couple of seconds", not a minute
    home.stop()
  })

  it('never throws — a rejecting or throwing invalidate still lets the caller go home', async () => {
    const rejecting = makeClient()
    vi.spyOn(rejecting, 'invalidateQueries').mockRejectedValue(new Error('boom'))
    await expect(invalidateJoiningReads(rejecting)).resolves.toBeUndefined()
    const throwing = makeClient()
    vi.spyOn(throwing, 'invalidateQueries').mockImplementation(() => {
      throw new Error('sync boom')
    })
    await expect(invalidateJoiningReads(throwing)).resolves.toBeUndefined()
  })

  it('leaves NO timer behind when the refetches settle in time (the deadline timer is cleared)', async () => {
    const client = makeClient()
    const home = await mountHome(client)
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const before = vi.getTimerCount()
    await invalidateJoiningReads(client)
    expect(vi.getTimerCount()).toBe(before)
    home.stop()
  })
})

describe('both joining screens use it (source pins, comments stripped)', () => {
  const code = (rel: string) =>
    readFileSync(join(__dirname, '..', '..', rel), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '')
  it.each(['app/(signup)/payment.tsx', 'app/(fee)/joining-fee.tsx'])('%s awaits the bounded helper once, before `router.replace`, and has ⛔ its own unbounded `Promise.all`', (rel) => {
    const src = code(rel)
    expect(src.match(/await invalidateJoiningReads\(queryClient\)/g)).toHaveLength(1)
    expect(src).not.toMatch(/Promise\.all\(/)
    expect(src.indexOf('await invalidateJoiningReads(queryClient)')).toBeLessThan(src.indexOf("router.replace('/(tabs)')"))
  })
})
