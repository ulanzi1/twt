// The worker shares their OWN code — Story 13.3a (Task 5.3; AC9). ONE share sheet per tap: a COPY of `invite-share.ts`'s in-flight guard
// (⛔ imported — that module is the member invite's, and its guard would make a worker's Share and a member's invite block each other).
// The message is the WORKER's own words (Task 5.6's approved lines): with the Trust's name from config (`configuredTrustName()`), or the
// `_no_name` line while the legal name is pending. ⛔ A link (no app / store link exists in config); ⛔ anything about another person.

import { Share } from 'react-native'

export type FieldWorkerT = (key: string, params?: Record<string, string | number>) => string

/** The message the share sheet opens with. */
export function fieldWorkerShareMessage(t: FieldWorkerT, trustName: string | null, code: string): string {
  return trustName === null ? t('home.share_message_no_name', { code }) : t('home.share_message', { trustName, code })
}

let open: Promise<void> | null = null

/** The longest the in-flight guard holds (a sheet the OS dropped without settling must not leave Share dead). */
export const FIELD_WORKER_SHARE_GUARD_MS = 30_000

async function openSheet(message: string): Promise<void> {
  try {
    await Share.share({ message })
  } catch {
    // the worker closed the share sheet
  }
}

/** Open ONE share sheet with the worker's code; a second tap while one is open gets the SAME promise back. */
export function shareFieldWorkerCode(t: FieldWorkerT, trustName: string | null, code: string): Promise<void> {
  if (open !== null) return open
  const guarded: Promise<void> = new Promise<void>((resolve) => {
    const release = () => {
      clearTimeout(bound)
      if (open === guarded) open = null
      resolve()
    }
    const bound = setTimeout(release, FIELD_WORKER_SHARE_GUARD_MS)
    void openSheet(fieldWorkerShareMessage(t, trustName, code)).then(release)
  })
  open = guarded
  return guarded
}
