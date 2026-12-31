// What the pop-up "Get the Trust's notices" and the poll pop-up must know of each other, and of Android's own question — Story 5.15 (AC 1 to 3).
//
// ⛔ Nothing of the notification library is imported here: `PollPrompt` reads this file, and its tests load it for real.
//
//   · ON THE PHONE, for good: this member was asked on this phone (`push.asked.v1.<memberId>`). ⛔ NOT cleared at sign-out: "once" holds after signing
//     out and in. Phones are shared, so the next member is asked for themselves.
//   · IN MEMORY, for this run of the app: the same (for a phone that cannot store it); who was decided on in this opening; whether a pop-up holds
//     the poll back; whether the poll is up; whether Android is asking.

import { mmkvStorage } from './mmkv'
import type { SyncStorage } from './poll-prompt-memory'

export const pushAskedKey = (memberId: string): string => `push.asked.v1.${memberId}`

const askedInThisRun = new Set<string>()
const decided = new Set<string>()
const holding = new Set<symbol>()
const listeners = new Set<() => void>()
/** How often the poll was let go: it asks again after each, also when nobody drew the moment in between. */
let releases = 0
let pollUp = false
let asking = false

export function wasPushAsked(memberId: string, storage: SyncStorage = mmkvStorage): boolean {
  if (askedInThisRun.has(memberId)) return true
  try {
    return storage.getItem(pushAskedKey(memberId)) !== null
  } catch {
    return false // asked once more, at most
  }
}

/** ⭐ Written when it APPEARS, ⛔ not on a press: however it goes away, it does not come back. */
export function rememberPushAsked(memberId: string, storage: SyncStorage = mmkvStorage): void {
  askedInThisRun.add(memberId)
  try {
    storage.setItem(pushAskedKey(memberId), '1')
  } catch {
    // The half in memory holds while the app runs.
  }
}

/** Is it still open whether this member is asked, in this opening of the app? */
export const pushUndecided = (memberId: string): boolean => !decided.has(memberId) && !wasPushAsked(memberId)
export const decidePush = (memberId: string): void => void decided.add(memberId)
/** The app was opened again. */
export const newPushOpening = (): void => decided.clear()

const changed = (): void => {
  for (const listener of [...listeners]) listener()
}
/** This pop-up is up, or not yet decided: the poll waits. ⚠ Without a `PushPrompt` nobody holds, and the poll asks as before. */
export function holdPoll(who: symbol): void {
  if (holding.has(who)) return
  holding.add(who)
  changed()
}
export function releasePoll(who: symbol): void {
  if (!holding.delete(who)) return
  releases += 1
  changed()
}
export const pollIsHeld = (): boolean => holding.size > 0
/** For `useSyncExternalStore`: -1 while the poll is held, else a number that is new after each release. */
export const pollHoldState = (): number => (holding.size > 0 ? -1 : releases)
export function onPollHoldChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** The poll pop-up is on the screen: then this one does not come in the same opening. */
export const notePollUp = (up: boolean): void => void (pollUp = up)
export const isPollUp = (): boolean => pollUp

/**
 * ⚠ Android's own question looks like leaving the app: React Native reports `background`, then `active`. While this is true a `background` is taken
 * for nothing, so that the return is no opening. ⛔ Set by `askPhone()` alone.
 */
export const notePhoneAsking = (is: boolean): void => void (asking = is)
export const isPhoneAsking = (): boolean => asking

/** @internal tests only: a fresh start of the app. */
export function restartPushPromptMemory(): void {
  askedInThisRun.clear()
  decided.clear()
  holding.clear()
  listeners.clear()
  releases = 0
  pollUp = false
  asking = false
}
