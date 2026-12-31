// Story 7.29 (AC 13, 14; `2026-12-30-741` DL6) — which polls this phone already asked a member about, and the one turn of an opening.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../../lib/mmkv', () => ({ mmkvStorage: { getItem: () => null, setItem: () => undefined, removeItem: () => undefined } }))

import { hasPollTurn, newPollOpening, pollsAsked, pollsAskedKey, rememberPollAsked, restartPollPromptMemory, takePollTurn, type SyncStorage } from '../../lib/poll-prompt-memory'

const memory = (): SyncStorage & { map: Map<string, string> } => {
  const map = new Map<string, string>()
  return { map, getItem: (k) => map.get(k) ?? null, setItem: (k, v) => void map.set(k, v) }
}
const asked = (m: string, s: SyncStorage) => [...pollsAsked(m, s)]
beforeEach(restartPollPromptMemory)

describe('what the phone keeps', () => {
  it('⭐ the ids alone, by member, and still there after the app was closed', () => {
    const s = memory()
    rememberPollAsked('m-1', 'a', undefined, s)
    rememberPollAsked('m-1', 'b', undefined, s)
    rememberPollAsked('m-1', 'a', undefined, s) // twice is once
    expect([...s.map]).toEqual([['polls.asked.v1.m-1', '["b","a"]']])
    restartPollPromptMemory()
    expect(asked('m-1', s).sort()).toEqual(['a', 'b'])
    expect(asked('m-2', s)).toEqual([])
  })

  it('⭐ a poll that is no longer in the whole list is dropped; without the whole list nothing is', () => {
    const s = memory()
    for (const id of ['old', 'still']) rememberPollAsked('m-1', id, undefined, s)
    rememberPollAsked('m-1', 'new', ['still', 'new', 'other'], s)
    expect(JSON.parse(s.map.get(pollsAskedKey('m-1'))!)).toEqual(['still', 'new'])
    rememberPollAsked('m-1', 'newer', undefined, s)
    expect(JSON.parse(s.map.get(pollsAskedKey('m-1'))!)).toEqual(['still', 'new', 'newer'])
  })

  it.each(['{not json', '{"a":1}', '"a"', 'null', '[1,{"x":2}]'])('a broken value (%s) reads as empty, and is replaced', (broken) => {
    const s = memory()
    s.map.set(pollsAskedKey('m-1'), broken)
    expect(asked('m-1', s)).toEqual([])
    rememberPollAsked('m-1', 'a', undefined, s)
    expect(s.map.get(pollsAskedKey('m-1'))).toBe('["a"]')
  })

  it('⭐ a phone that cannot store or read it: still not again while the app runs', () => {
    const broken: SyncStorage = { getItem: () => { throw new Error('x') }, setItem: () => { throw new Error('x') } }
    rememberPollAsked('m-1', 'a', undefined, broken)
    expect(asked('m-1', broken)).toEqual(['a'])
  })

  // ⚠ That signing out does not clear it (DL6) is EXECUTED in `announcement-channels-signout.test.ts`, through the real session provider.
})

describe('where the pop-up is mounted (AC 11)', () => {
  it('⭐ in the layout of the tabs: without this line no other test here would notice that it is gone', () => {
    const layout = readFileSync(join(process.cwd(), 'app/(tabs)/_layout.tsx'), 'utf-8')
    expect(layout).toMatch(/^\s*<PollPrompt \/>$/m)
  })
})

describe('the one turn of an opening', () => {
  it('⭐ is each member\'s own, and comes back when the app is opened again', () => {
    expect(hasPollTurn('m-1')).toBe(true)
    takePollTurn('m-1')
    expect([hasPollTurn('m-1'), hasPollTurn('m-2')]).toEqual([false, true])
    newPollOpening()
    expect(hasPollTurn('m-1')).toBe(true)
  })
})
