// The SMS invite's daily cap (Story 13.7, Task 4; AC4; `2026-12-25-640` QE6 A; FR-87's "≤ 100 a day") — kept ON THIS PHONE, as far as a
// phone can honestly keep it: it counts how often the SMS composer OPENED from the invite screen today (IST), ⛔ how many people a message
// went to and ⛔ whether it was sent (the app cannot know — I5). The `home-card-dismissals.ts` shape: injected storage + clock.
//
// MMKV key `invite.sms-opened.v1.<accountId>` → `{ "date": "YYYY-MM-DD", "count": n }` — a date and a number, ⛔ else. ⛔ Cleared on
// sign-out: that would reset the cap. ⛔ Ever sent to the Trust, ⛔ ever shown as a count (I3 — a counter turns inviting into a score).
// Only a value dated TODAY counts: unreadable, malformed, older and future-dated (a phone clock since corrected) all read as 0.

import { todayInIst } from './ist-day'
import type { SyncStorage } from './home-card-dismissals'
import { mmkvStorage } from './mmkv'

export const INVITE_SMS_DAILY_CAP = 100
export const INVITE_SMS_KEY_BASE = 'invite.sms-opened.v1'

export function inviteSmsKey(accountId: string): string {
  return `${INVITE_SMS_KEY_BASE}.${accountId}`
}

/** How often the composer opened today (IST) for `accountId`. */
function openedToday(accountId: string, now: Date, storage: SyncStorage): number {
  try {
    const raw = storage.getItem(inviteSmsKey(accountId))
    if (raw === null) return 0
    const { date, count } = JSON.parse(raw) as { date?: unknown; count?: unknown }
    return date === todayInIst(now) && Number.isInteger(count) && (count as number) > 0 ? (count as number) : 0
  } catch {
    return 0
  }
}

/** `true` once the composer has opened {@link INVITE_SMS_DAILY_CAP} times today. */
export function isInviteSmsCapMet(accountId: string, now: Date, storage: SyncStorage = mmkvStorage): boolean {
  return openedToday(accountId, now, storage) >= INVITE_SMS_DAILY_CAP
}

/** Count ONE opening. Call it only once the composer has opened (inside the share guard — `openInviteSms`'s `onOpened`). ⛔ Throws. */
export function recordInviteSmsOpened(accountId: string, now: Date, storage: SyncStorage = mmkvStorage): void {
  try {
    storage.setItem(inviteSmsKey(accountId), JSON.stringify({ date: todayInIst(now), count: openedToday(accountId, now, storage) + 1 }))
  } catch {
    // A failed write only means the day's number stays as it was.
  }
}
