// A picked file that must outlive a wait — Story 7.19 (AC9).
//
// The picker leaves its copy in the app's CACHE, and Android empties that folder by itself when the phone is nearly full: seen on the emulator
// (2026-12-27), between the choice of a locked statement and its password. The second request then failed on the phone, every time. So the bytes
// wait in memory from the moment the file is picked, and are written back only when the copy is gone. ⛔ The document folder: a bank statement must
// not stay on the phone.

import { File, Paths } from 'expo-file-system'

/** Its bytes, or `null` when they cannot be read, or are more than `maxBytes`: the server refuses such a file anyway (the copy itself may still do). */
export async function holdFile(uri: string, maxBytes: number): Promise<Uint8Array | null> {
  try {
    const file = new File(uri)
    return file.size > maxBytes ? null : await file.bytes()
  } catch {
    return null
  }
}

/** Where the file is now: its own place, or a new copy made from the bytes. `restored` ⇒ the caller deletes it ({@link dropRestored}). `null`: it is gone. */
export function fileToSend(uri: string, held: Uint8Array | null): { readonly uri: string; readonly restored: boolean } | null {
  try {
    if (new File(uri).exists) return { uri, restored: false }
    if (held === null) return null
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
