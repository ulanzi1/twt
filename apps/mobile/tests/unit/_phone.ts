// A phone for the mounted tests of Story 5.15: Android's permission, our channel, the tray, Google's address, the AppState. `mocks(phone)` is what
// `expo-notifications` and `expo` become. ⚠ Android's REAL answers (read in the library's `NotificationPermissionsModule.kt`): never asked is `denied` with
// `canAskAgain: true`, ⛔ never `undetermined`.
import { vi } from 'vitest'

export type Permission = { status: 'granted' | 'denied'; granted: boolean; canAskAgain: boolean }
export const NEVER_ASKED: Permission = { status: 'denied', granted: false, canAskAgain: true }
export const REFUSED: Permission = { status: 'denied', granted: false, canAskAgain: false }
export const ON: Permission = { status: 'granted', granted: true, canAskAgain: true }
/** Allowed as an app, but notifications are off: Android shows no question here. */
export const ALLOWED_BUT_OFF: Permission = { status: 'denied', granted: true, canAskAgain: true }

export type Tap = { notification: { request: { identifier: string; content: { data: Record<string, unknown> | null } } } }

export function createPhone() {
  const phone = {
    available: true,
    permission: NEVER_ASKED as Permission,
    channel: null as { name: string; importance: number } | null,
    channelMadeAs: [] as Record<string, unknown>[],
    address: null as string | null,
    made: 0,
    /** What happened, in order. */
    log: [] as string[],
    /** Making the channel takes until this is done. */
    channelGate: Promise.resolve() as Promise<void>,
    getPermission: vi.fn(),
    request: vi.fn(),
    read: vi.fn(),
    remove: vi.fn(),
    dismiss: vi.fn(),
    register: vi.fn(),
    openSettings: vi.fn(),
    handler: null as { handleNotification: () => Promise<Record<string, boolean>> } | null,
    tokenListeners: new Set<(t: { data: string }) => void>(),
    tapListeners: new Set<(r: Tap) => void>(),
    lastTap: null as Tap | null,
    appState: 'active',
    appStateHandlers: new Set<(next: string) => void>(),
    store: new Map<string, string>(),
    storeFails: false,
    /** What `AppState` reports, to everyone who listens. */
    goes(...states: string[]): void {
      for (const s of states) {
        phone.appState = s
        for (const h of [...phone.appStateHandlers]) h(s)
      }
    },
    reset(): void {
      Object.assign(phone, { available: true, permission: NEVER_ASKED, channel: null, channelMadeAs: [], address: null, made: 0, log: [], lastTap: null, appState: 'active', storeFails: false, channelGate: Promise.resolve() })
      for (const s of [phone.tokenListeners, phone.tapListeners, phone.appStateHandlers, phone.store]) s.clear()
      phone.getPermission.mockReset().mockImplementation(async () => phone.permission)
      phone.request.mockReset().mockImplementation(async () => (phone.log.push('Android asks'), phone.permission))
      phone.read.mockReset().mockImplementation(async () => (phone.address ??= `address-${(phone.made += 1)}`))
      phone.remove.mockReset().mockImplementation(async () => void (phone.log.push('deleted'), (phone.address = null)))
      phone.dismiss.mockReset().mockImplementation(async () => void phone.log.push('tray cleared'))
      phone.register.mockReset().mockImplementation(async (b: { token: string }) => void phone.log.push(`registered ${b.token}`))
      phone.openSettings.mockReset().mockResolvedValue(undefined)
    },
  }
  return phone
}
export type Phone = ReturnType<typeof createPhone>

export const notifications = (phone: Phone) => ({
  AndroidImportance: { NONE: 2, DEFAULT: 5 },
  AndroidNotificationVisibility: { PRIVATE: 2 },
  getPermissionsAsync: () => phone.getPermission(),
  requestPermissionsAsync: () => phone.request(),
  getNotificationChannelAsync: async () => phone.channel,
  setNotificationChannelAsync: async (id: string, c: { name: string; importance: number }) => {
    await phone.channelGate
    phone.log.push('channel')
    phone.channelMadeAs.push({ id, ...c })
    phone.channel ??= { ...c } // Android keeps the importance of a channel that is there
    phone.channel.name = c.name
  },
  unregisterForNotificationsAsync: () => phone.remove(),
  dismissAllNotificationsAsync: () => phone.dismiss(),
  setNotificationHandler: (h: Phone['handler']) => void (phone.handler = h),
  // ⛔ The library's own reader keeps a failed answer: nobody may call it.
  getDevicePushTokenAsync: () => {
    throw new Error('the library\'s own getDevicePushTokenAsync was used')
  },
  addPushTokenListener: (l: (t: { data: string }) => void) => (phone.tokenListeners.add(l), { remove: () => phone.tokenListeners.delete(l) }),
  addNotificationResponseReceivedListener: (l: (r: Tap) => void) => (phone.tapListeners.add(l), { remove: () => phone.tapListeners.delete(l) }),
  getLastNotificationResponse: () => phone.lastTap,
  clearLastNotificationResponse: () => void (phone.lastTap = null),
})
export const expo = (phone: Phone) => ({
  requireOptionalNativeModule: (name: string) => (name === 'ExpoPushTokenManager' ? { getDevicePushTokenAsync: () => phone.read() } : null),
})
export const appState = (phone: Phone) => ({
  get currentState() {
    return phone.appState
  },
  addEventListener: (_: string, h: (next: string) => void) => (phone.appStateHandlers.add(h), { remove: () => phone.appStateHandlers.delete(h) }),
})
export const mmkv = (phone: Phone) => ({
  mmkvStorage: {
    getItem: (k: string) => phone.store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (phone.storeFails) throw new Error('full')
      phone.store.set(k, v)
    },
    removeItem: (k: string) => void phone.store.delete(k),
  },
})
