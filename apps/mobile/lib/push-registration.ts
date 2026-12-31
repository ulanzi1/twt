// This phone's address for app notifications — Story 5.15 (AC 4 to 8, 16; `2026-12-31-749` DL3 to DL6).
//
// ⭐ ONE RULE (DL5): this phone has an address at Google only while a MEMBER is signed in AND notifications are on. `reconcile()` makes that true, and
// is run whenever it may have stopped being true: at sign-in and sign-out, at a start, on return to the app, after Android's question, and when Google
// changes the address. It asks everything anew and trusts only what it finds, so a run that failed or was cut off is repaired by the next.
//
// ⛔ WHY IT MATTERS: a push that Google accepts ENDS the ladder on our server. An address of a phone that shows nothing would silence WhatsApp and SMS.
// ⛔ The address is never logged and never part of an error: nothing here logs at all, and every failure is silent (AC 4, 16).

import { requireOptionalNativeModule } from 'expo'
import * as Notifications from 'expo-notifications'
import { useT } from '@twt/i18n/react'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AppState } from 'react-native'

import { memberAuth } from './member-api'
import { mmkvStorage } from './mmkv'
import { pushAvailable } from './push-available'
import { isPhoneAsking, notePhoneAsking } from './push-prompt-memory'
import { useSession } from './session-context'
import { CALL_TIMEOUT_MS, withTimeout } from './with-timeout'

export const PUSH_NOTE_KEY = 'push.registered.v1'
/** While nothing changed, the address is sent once a day (DL6): each registration is a line in the audit chain, which has one global lock. */
export const SEND_AGAIN_AFTER_MS = 24 * 60 * 60 * 1000
/** The channel's id, as `app.config.ts` names it. */
export const PUSH_CHANNEL = 'default'
/** A pop-up that waits for the phone's answer holds the poll back: after this it counts as "no". */
export const CAN_ASK_TIMEOUT_MS = 5_000

/** What the phone remembers: an address MAY be registered for this member; with `at`, it was, at that time. ⚠ `token` in clear, as in Google's own library. */
export interface PushNote {
  readonly memberId: string
  readonly token: string
  readonly at: number | null
}

/** Everything `reconcile` touches, so that it is tested without a phone. */
export interface PushPorts {
  available(): boolean
  /** The member signed in NOW; `null`: nobody; `undefined`: the session is still being read, so nothing may be decided. */
  member(): string | null | undefined
  /** Android's own answer (its `status`). */
  status(): Promise<string>
  /** Did the member switch off our channel alone? */
  channelBlocked(): Promise<boolean>
  readAddress(): Promise<string>
  deleteAddress(): Promise<unknown>
  /** Take the notices off the screen. */
  clearTray(): Promise<unknown>
  register(token: string): Promise<unknown>
  now(): number
  readonly storage: { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
}

/** How the last run ended, for the settings page. `done` also when there was nothing to do. */
export type PushRun = 'running' | 'done' | 'failed'

const bounded = <T>(call: () => Promise<T>): Promise<T> => withTimeout(call(), CALL_TIMEOUT_MS)

export function createPushRegistration(ports: PushPorts) {
  let state: PushRun = 'done'
  const listeners = new Set<() => void>()
  let running: Promise<void> | null = null
  let next: Promise<void> | null = null
  /** The address this run of the app read last: the library reports every read as if the address were new. */
  let lastRead: string | null = null

  const say = (now: PushRun): void => {
    if (state === now) return
    state = now
    for (const listener of [...listeners]) listener()
  }

  /** ⚠ A note that cannot be understood is somebody's: it names nobody, so the address is deleted before anyone is registered. */
  const readNote = (): PushNote | null => {
    const raw = ports.storage.getItem(PUSH_NOTE_KEY)
    if (raw === null) return null
    try {
      const { memberId, token, at } = JSON.parse(raw) as Partial<PushNote>
      if (typeof memberId === 'string' && typeof token === 'string') return { memberId, token, at: typeof at === 'number' ? at : null }
    } catch {
      // below
    }
    return { memberId: '', token: '', at: null }
  }
  const writeNote = (note: PushNote): void => ports.storage.setItem(PUSH_NOTE_KEY, JSON.stringify(note))
  const forget = async (theirs: boolean): Promise<void> => {
    // ⭐ Another member's notices, also those that came after they signed out. Before the deletion, which needs internet and may fail; and again after
    // it, for what arrived meanwhile.
    const clear = async (): Promise<void> => {
      if (theirs) await bounded(ports.clearTray).catch(() => undefined)
    }
    await clear()
    await bounded(ports.deleteAddress)
    await clear()
    ports.storage.removeItem(PUSH_NOTE_KEY)
  }

  /** On, off, or `null`: it could not be read. ⛔ `null` is not "off": that would delete a good address. */
  async function notificationsOn(): Promise<boolean | null> {
    if (!ports.available()) return null
    try {
      // ⛔ The library's field `granted` is not asked: it can be true while notifications are off.
      if ((await bounded(ports.status)) !== 'granted') return false
      return !(await bounded(ports.channelBlocked))
    } catch {
      return null
    }
  }

  /** One pass. A throw is a failure; the note then still says what may be registered. ⭐ After every wait it asks again who is signed in. */
  async function once(): Promise<PushRun> {
    const member = ports.member()
    if (member === undefined) return 'done'
    const moved = (): boolean => ports.member() !== member // the change itself brings the next run

    const note = readNote()
    // ⛔ Before anything else, also before the permission is read: never two members' messages on one phone (AC 6, 7). If this fails, nobody is registered.
    // ⚠ A build that cannot receive keeps none either: an earlier one may have registered this phone. ⚠ Deleting works only where the Firebase file
    // is in the build (`extra.pushAndroid` alone missing); in one without the file Google's library refuses, and the address stays.
    if (note !== null && (note.memberId !== member || !ports.available())) {
      await forget(note.memberId !== member)
      if (moved()) return 'done'
    }
    if (member === null || !ports.available()) return 'done'
    const own = note?.memberId === member ? note : null

    const on = await notificationsOn()
    if (moved()) return 'done'
    if (on === null) return 'failed'
    if (!on) {
      if (own !== null) await forget(false)
      return 'done'
    }

    const token = await bounded(ports.readAddress)
    lastRead = token
    if (moved()) return 'done'
    const age = own?.at == null ? null : ports.now() - own.at
    // An `at` in the future (a clock set back) counts as old.
    if (own?.token === token && age !== null && age >= 0 && age < SEND_AGAIN_AFTER_MS) return 'done'
    // ⭐ The note comes BEFORE the call: an app killed in between must still know that an address may be registered. If it cannot be written, no call.
    writeNote({ memberId: member, token, at: null })
    await bounded(() => ports.register(token))
    if (moved()) return 'done'
    writeNote({ memberId: member, token, at: ports.now() })
    return 'done'
  }

  const run = async (): Promise<void> => {
    let ended: PushRun
    try {
      ended = await once()
    } catch {
      ended = 'failed'
    }
    running = next
    next = null
    if (running === null) say(ended)
  }

  /** One at a time. A call during a run gets a run of its own AFTER it; more calls meanwhile share that one, which has not looked at anything yet. */
  function reconcile(): Promise<void> {
    say('running')
    if (running === null) return (running = run())
    return (next ??= running.then(run))
  }

  return {
    reconcile,
    notificationsOn,
    lastRun: (): PushRun => state,
    onRun(listener: () => void): () => void {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** The library says the address is new. ⚠ It says so at every read too: acting on those would never end. */
    addressChanged(token: string): void {
      let known: string | undefined
      try {
        known = readNote()?.token
      } catch {
        // Unknown: then only what was just read is left out.
      }
      if (token !== known && token !== lastRead) void reconcile()
    },
    /** Is this member's address at our server, as far as this phone knows? */
    connected(memberId: string): boolean {
      try {
        const note = readNote()
        return note !== null && note.memberId === memberId && note.at !== null
      } catch {
        return false
      }
    },
  }
}

// ── The app's own ───────────────────────────────────────────────────────────────────────────────────────────

/** Set by the root layout. Until then the session counts as not read. */
let signedIn: () => string | null | undefined = () => undefined
/** The channel as last made or named. ⭐ Android shows its question only once a channel exists. */
let channelMade: Promise<unknown> = Promise.resolve()

const registration = createPushRegistration({
  available: pushAvailable,
  member: () => signedIn(),
  status: async () => (await Notifications.getPermissionsAsync()).status,
  channelBlocked: async () => (await Notifications.getNotificationChannelAsync(PUSH_CHANNEL))?.importance === Notifications.AndroidImportance.NONE,
  // ⛔ Not the library's `getDevicePushTokenAsync()`: it keeps a FAILED answer for as long as the app runs, so one failure without internet would last
  // until the app is started anew. This is the same call on the phone's own module; on Android it answers the address as a string.
  readAddress: async () => {
    const phone = requireOptionalNativeModule<{ getDevicePushTokenAsync(): Promise<string> }>('ExpoPushTokenManager')
    if (phone === null) throw new Error('no push module in this build')
    return phone.getDevicePushTokenAsync()
  },
  deleteAddress: () => Notifications.unregisterForNotificationsAsync(),
  clearTray: () => Notifications.dismissAllNotificationsAsync(),
  register: (token) => memberAuth.registerPushDevice({ platform: 'android', token }),
  now: Date.now,
  storage: mmkvStorage,
})

export const { reconcile, notificationsOn } = registration

/**
 * Would Android still show its question? ⚠ "Never asked" comes back as `denied` with `canAskAgain: true`, ⛔ never as `undetermined`. With `granted` true
 * and notifications off it shows nothing. Never throws, and answers within 5 seconds: no answer is a no.
 */
export async function canAskPhone(): Promise<boolean> {
  if (!pushAvailable()) return false
  try {
    const p = await withTimeout(Notifications.getPermissionsAsync(), CAN_ASK_TIMEOUT_MS)
    return !p.granted && p.status !== 'granted' && p.canAskAgain
  } catch {
    return false
  }
}

/** ⭐ The ONE way to ask Android, for the pop-up and the page. The phone is registered right after a yes, without waiting for a return to the app. */
export async function askPhone(): Promise<void> {
  if (!pushAvailable()) return
  notePhoneAsking(true)
  try {
    await channelMade
    await Notifications.requestPermissionsAsync()
  } catch {
    // As a "no": what is so is read again below.
  } finally {
    notePhoneAsking(false)
  }
  await reconcile()
}

/** For the settings page: is a run going on, and is this member's address registered? */
export function usePushRun(memberId: string | undefined): { readonly running: boolean; readonly connected: boolean } {
  const run = useSyncExternalStore(registration.onRun, registration.lastRun)
  return { running: run === 'running', connected: memberId !== undefined && registration.connected(memberId) }
}

// Once, when the root layout is loaded: a notice also shows while the app is in front. ⛔ No number on the app's icon.
if (pushAvailable()) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  })
}

/** Mounted once, in the root layout. ⛔ `session-context.tsx` knows nothing of it: every way a session ends goes through its `session`. */
export function usePushRegistration(): void {
  const { session, isLoading, currentMemberId } = useSession()
  const memberId = session?.memberId ?? null
  const channelName = useT()('appNotifications.channel')

  // First, so that every run below asks the session of this moment.
  useEffect(() => {
    signedIn = () => (isLoading ? undefined : currentMemberId())
  })

  // Before any question; and named again when the app's language changes. ⚠ Android never lets an app raise the importance later: `DEFAULT` is a sound,
  // and no window over what the member is doing. `PRIVATE`: the phone's own setting decides what a locked screen shows (DL8).
  useEffect(() => {
    if (!pushAvailable()) return
    channelMade = withTimeout(
      Notifications.setNotificationChannelAsync(PUSH_CHANNEL, {
        name: channelName,
        importance: Notifications.AndroidImportance.DEFAULT,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
      }),
      CALL_TIMEOUT_MS,
    ).catch(() => undefined)
  }, [channelName])

  const before = useRef<string | null>(null)
  useEffect(() => {
    if (isLoading) return
    // The notices on the screen are the last member's (AC 6). ⚠ Also at a start with nobody signed in: the app may have been closed before it cleared them.
    if (pushAvailable() && (memberId === null || (before.current !== null && before.current !== memberId))) {
      void Notifications.dismissAllNotificationsAsync().catch(() => undefined)
    }
    before.current = memberId
    void reconcile()
  }, [isLoading, memberId])

  useEffect(() => {
    if (!pushAvailable()) return
    let away = AppState.currentState === 'background'
    const app = AppState.addEventListener('change', (state) => {
      // ⚠ Android's own question looks like this too; `askPhone` runs `reconcile` itself.
      if (state === 'background') away = away || !isPhoneAsking()
      else if (state === 'active' && away) {
        away = false
        void reconcile()
      }
    })
    const address = Notifications.addPushTokenListener(({ data }) => registration.addressChanged(String(data)))
    return () => {
      app.remove()
      address.remove()
    }
  }, [])
}
