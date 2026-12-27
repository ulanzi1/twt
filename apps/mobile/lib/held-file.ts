// A picked file that must outlive a wait — Story 7.19 (AC9).
//
// The picker leaves its copy in the app's CACHE, and Android empties that folder by itself when the phone is nearly full: seen on the emulator
// (2026-12-27), between the choice of a locked statement and its password. The second request then failed on the phone, every time. So the bytes
// wait in memory, and are written back only when the copy is gone. ⛔ The document folder: a bank statement must not stay on the phone.

import { File, Paths } from 'expo-file-system'

/** Its bytes, or `null` when they cannot be read (the copy itself may still do). */
export async function holdFile(uri: string): Promise<Uint8Array | null> {
  try {
    return await new File(uri).bytes()
  } catch {
    return null
  }
}

/** Where the file is now: its own place, or a new copy made from the bytes. `restored` ⇒ the caller deletes it ({@link dropRestored}). */
export function fileToSend(uri: string, held: Uint8Array | null): { readonly uri: string; readonly restored: boolean } {
  try {
    if (held === null || new File(uri).exists) return { uri, restored: false }
    const copy = new File(Paths.cache, 'statement-to-send')
    copy.create({ overwrite: true })
    copy.write(held)
    return { uri: copy.uri, restored: true }
  } catch {
    return { uri, restored: false }
  }
}

/** Best effort: the phone clears its cache by itself. */
export function dropRestored(uri: string): void {
  try {
    new File(uri).delete()
  } catch {
    // already gone
  }
}
