// Which open polls this phone has already asked a member to vote in — Story 7.29 (`2026-12-30-741` DL6; AC 13, 14).
//
// TWO HALVES, both by member: phones are shared, and the next person is asked for themselves.
//   · ON THE PHONE, for good: the polls asked about, a JSON list of ids under `polls.asked.v1.<memberId>`. Ids only, ⛔ no words of a poll and nothing
//     about a vote. ⛔ NOT cleared at sign-out, unlike the two card dismissals beside it: "never again for that poll" holds after signing out and in.
//   · IN MEMORY, for this run of the app: the same ids (for a phone that could not store them), and whether this opening's one turn is used.
//
// ⚠ At module level, ⛔ not in a component's state: the pop-up, the poll's own page and a second mounted Home (after a fresh sign-in) share it.

import { mmkvStorage } from './mmkv'

export const POLLS_ASKED_KEY_BASE = 'polls.asked.v1'
export const pollsAskedKey = (memberId: string): string => `${POLLS_ASKED_KEY_BASE}.${memberId}`

/** The storage seam (MMKV in the app; an in-memory map in tests), as in `announcement-channels-dismissal.ts`. */
export interface SyncStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

const askedInThisRun = new Map<string, Set<string>>()
const turnTaken = new Set<string>()

/** What the phone kept. Anything it cannot read, or that is not a list of ids, is an empty list: the member is asked once more. */
function stored(memberId: string, storage: SyncStorage): string[] {
  try {
    const value: unknown = JSON.parse(storage.getItem(pollsAskedKey(memberId)) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** The polls this member was already asked about on this phone. */
export function pollsAsked(memberId: string, storage: SyncStorage = mmkvStorage): ReadonlySet<string> {
  return new Set([...stored(memberId, storage), ...(askedInThisRun.get(memberId) ?? [])])
}

/**
 * This member has now been asked about this poll. `polls` is the member's WHOLE list, when it is at hand: ids that are no longer in it are dropped, so
 * that the list on the phone does not grow for ever. ⛔ Never a part of it: a poll on a later page would be asked about again.
 */
export function rememberPollAsked(memberId: string, surveyId: string, polls?: readonly string[], storage: SyncStorage = mmkvStorage): void {
  askedInThisRun.set(memberId, new Set([...(askedInThisRun.get(memberId) ?? []), surveyId]))
  const kept = stored(memberId, storage).filter((id) => id !== surveyId && (polls === undefined || polls.includes(id)))
  try {
    storage.setItem(pollsAskedKey(memberId), JSON.stringify([...kept, surveyId]))
  } catch {
    // The half in memory holds while the app runs.
  }
}

/** Has this member still their one pop-up of this opening of the app? */
export const hasPollTurn = (memberId: string): boolean => !turnTaken.has(memberId)
/** The turn is used: a pop-up appeared, or the member was on a poll's own page. */
export function takePollTurn(memberId: string): void {
  turnTaken.add(memberId)
}
/** The app was opened again: everybody has a turn. */
export function newPollOpening(): void {
  turnTaken.clear()
}

/** @internal tests only: a fresh start of the app. */
export function restartPollPromptMemory(): void {
  askedInThisRun.clear()
  turnTaken.clear()
}
