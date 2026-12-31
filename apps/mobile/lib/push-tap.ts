// What a tap on one of the Trust's notices opens — Story 5.15 (AC 9 to 11; `2026-12-31-749` DL7).
//
// The link (`twt://p/<pariwar>/<resource>/<id>`) travels as data in the message. A poll opens that poll, a moderation notice the membership page;
// everything else Home, where the drive's card stands first.
//
// ⭐ A TAP NEVER TAKES A MEMBER OUT OF A PAGE WHERE THEY FILL SOMETHING IN OR PAY. `mayLeave` lists the pages it may leave; on every other the tap is dropped,
// and the app only comes to the front. ⚠ A new group, or a page with an id under a group that lists its index alone, is safe without anyone thinking of
// this file. A new form page under `(contribution)`, `(settings)` or `(tabs)` must be named here: the test lists every screen.
// ⚠ NOT COVERED (AC 11): it sees the page IN FRONT only. A form page lying under it is closed by a tap that leads Home (`deferred-work.md`).
//
// ⚠ A DEPARTURE FROM `architecture.md` §4.7 item 2: for another Pariwar's link that asks for an offer to change over. The app holds ONE Pariwar for each
// sign-in and has nothing to change over to, so such a link opens Home.
//
// ⚠ Signed out, the link waits in memory: the login comes first, then the page. ⛔ `link-target.ts` has no part in it (its one reader is `otp.tsx`).

import { parseDeepLink } from '@twt/contracts'
import * as Notifications from 'expo-notifications'
import { useRouter, useSegments, type Href } from 'expo-router'
import { useEffect, useRef, useState } from 'react'

import { mmkvStorage } from './mmkv'
import { pushAvailable } from './push-available'
import { useSession } from './session-context'

export const PUSH_TAP_KEY = 'push.tap.v1'
export const HOME = '/(tabs)'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** PURE: the page for a link. ⚠ `parseDeepLink` neither decodes nor checks an id, so it is checked here: ⛔ no text from a message becomes part of a path. */
export function pageForLink(link: string | null, pariwarId: string): string {
  const target = link === null ? null : parseDeepLink(link)
  if (target === null || target.pariwarId !== pariwarId) return HOME
  const id = target.resourceId !== null && UUID.test(target.resourceId) ? target.resourceId : null
  if (target.resource === 'polls' && id !== null) return `/(polls)/${id}`
  if (target.resource === 'membership') return '/(membership)'
  return HOME
}

/** PURE: may a tap leave the page in front? `wait`: nobody is there yet (the launch path, the login). ⚠ A group's index is the group alone. */
export function mayLeave(segments: readonly string[]): 'yes' | 'no' | 'wait' {
  const [group, page] = segments
  const index = page === undefined || page === 'index'
  switch (group) {
    case undefined:
    case 'index':
    case '(auth)':
      return 'wait'
    case '(tabs)':
    case '(settings)':
      return 'yes'
    case '(contribution)':
      // ⛔ Not paying, nor Yogdaan Bahi: it has the form for a missed cycle.
      return page === 'pay' || page === 'yogdaan' ? 'no' : 'yes'
    // ⛔ Not one poll (chosen answers), one ticket or a new one (written text). `(membership)` has a form on each of its pages: `default`.
    case '(polls)':
    case '(helpdesk)':
      return index ? 'yes' : 'no'
    default:
      return 'no'
  }
}

/** How many taps the phone remembers. */
const TAPS_KEPT = 50
const takenInThisRun = new Set<string>()
/** The taps taken up before, by identifier alone. Anything that is not such a list is empty. */
function taken(): string[] {
  try {
    const value: unknown = JSON.parse(mmkvStorage.getItem(PUSH_TAP_KEY) ?? '[]')
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : []
  } catch {
    return []
  }
}
/**
 * Is this tap new? Then it is remembered at once. ⚠ Android hands an old one over again when it had closed the app in the background, and ⛔ not always the
 * last: the app's window keeps the tap that STARTED it, whatever was tapped since (seen on the emulator, Android 15). So several are kept.
 */
function take(identifier: string): boolean {
  const before = taken()
  if (takenInThisRun.has(identifier) || before.includes(identifier)) return false
  takenInThisRun.add(identifier)
  try {
    mmkvStorage.setItem(PUSH_TAP_KEY, JSON.stringify([...before, identifier].slice(-TAPS_KEPT)))
  } catch {
    // The half in memory holds while the app runs.
  }
  return true
}

/** @internal tests only: a fresh start of the app. */
export function restartPushTap(): void {
  takenInThisRun.clear()
}

/** Mounted once, in the root layout. */
export function usePushTap(): void {
  const { session, isLoading } = useSession()
  const memberId = session?.memberId ?? null
  const pariwarId = session?.pariwarId ?? null
  const segments = useSegments() as readonly string[]
  const router = useRouter()
  /** The link that was tapped, and whose it is: the member signed in at that moment, or the first to sign in after it. */
  const [waiting, setWaiting] = useState<{ readonly link: string | null; readonly of: string | null } | null>(null)
  const now = useRef(memberId)
  useEffect(() => {
    now.current = memberId
  })

  useEffect(() => {
    if (!pushAvailable()) return
    const tapped = (response: Notifications.NotificationResponse): void => {
      try {
        Notifications.clearLastNotificationResponse()
      } catch {
        // Then the same one may come again, and is known.
      }
      const { identifier, content } = response.notification.request
      if (!take(identifier)) return
      const link: unknown = content.data?.['deepLink']
      setWaiting({ link: typeof link === 'string' ? link : null, of: now.current })
    }
    // The listener first: nothing can fall between the two. Both can bring the same tap.
    const sub = Notifications.addNotificationResponseReceivedListener(tapped)
    try {
      const first = Notifications.getLastNotificationResponse()
      if (first) tapped(first)
    } catch {
      // No tap started the app.
    }
    return () => sub.remove()
  }, [])

  useEffect(() => {
    if (waiting === null || isLoading) return
    // Signing out drops it, and so does another member: it was not theirs.
    if (waiting.of !== null && waiting.of !== memberId) return setWaiting(null)
    if (memberId === null || pariwarId === null) return
    const may = mayLeave(segments)
    if (may === 'wait') {
      if (waiting.of === null) setWaiting({ ...waiting, of: memberId })
      return
    }
    setWaiting(null)
    if (may === 'no') return
    const page = pageForLink(waiting.link, pariwarId)
    if (page !== HOME) {
      router.push(page as Href)
    } else if (segments[0] !== '(tabs)') {
      router.dismissTo(HOME) // ⛔ not `push`: a second Home
    } else if (segments[1] !== undefined && segments[1] !== 'index') {
      router.navigate(HOME)
    }
  }, [waiting, isLoading, memberId, pariwarId, segments, router])
}
