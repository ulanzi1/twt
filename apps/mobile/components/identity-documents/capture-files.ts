// Story 3.16 (DL3, I2, AC 3) — no copy of an identity photo is left on the phone. `expo-camera` writes each still to
// `Paths.cache/Camera/`; the flow MOVES it at once into its own folder `Paths.cache/identity-documents/` (the gate's blanked
// output is written there too). A file there is deleted after a 2xx upload, on a re-take and when the flow is left; and a
// START-UP sweep (root `app/_layout.tsx`, once per process) empties BOTH folders, so a killed app leaves nothing.
// ⛔ `MediaLibrary`, the gallery or a file picker anywhere in the flow (an import fence pins it — AC 13 (d)).

import { Directory, File, Paths } from 'expo-file-system'

/** The flow's own folder. */
export const IDENTITY_DOCUMENTS_CACHE_DIR = 'identity-documents'
/** Where `expo-camera` writes its stills (F34 — `<cacheDir>/Camera/<uuid>.jpg`). */
export const CAMERA_CACHE_DIR = 'Camera'

function flowDir(): Directory {
  const dir = new Directory(Paths.cache, IDENTITY_DOCUMENTS_CACHE_DIR)
  if (!dir.exists) dir.create({ intermediates: true, idempotent: true })
  return dir
}

/** Move a camera still into the flow's folder; returns its new `file://` URI. The original is gone. */
export function moveCaptureIntoFlow(uri: string): string {
  const source = new File(uri)
  const target = new File(flowDir(), `${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`)
  source.move(target)
  return target.uri
}

/** A new file URI in the flow's folder (the gate's blanked output). */
export function newFlowFileUri(): string {
  return new File(flowDir(), `${Date.now()}-${Math.random().toString(36).slice(2)}-blanked.jpg`).uri
}

/** Story 13.9a — a new file URI in the flow's folder for a photo fetched to be looked at. A NEW path for every try: a second download to one path throws. */
export function newFetchedFileUri(): string {
  return new File(flowDir(), `${Date.now()}-${Math.random().toString(36).slice(2)}-fetched.jpg`).uri
}

/**
 * Story 13.9a — fetch a photo into `uri`. ⚠ It cannot be stopped, and a connection dropped half-way leaves a part of the file: whoever asked deletes `uri`
 * when this fails, when they stop waiting for it, and when it finishes after they have gone.
 */
export async function fetchIntoFlow(url: string, uri: string): Promise<void> {
  await File.downloadFileAsync(url, new File(uri))
}

/** Delete one capture (best effort — a missing file is fine). */
export function deleteCapture(uri: string | null | undefined): void {
  if (uri === null || uri === undefined) return
  try {
    const f = new File(uri)
    if (f.exists) f.delete()
  } catch {
    // The start-up sweep removes anything left.
  }
}

/** Empty one cache folder, keeping the folder. Returns how many entries were removed. */
function emptyFolder(name: string): number {
  const dir = new Directory(Paths.cache, name)
  if (!dir.exists) return 0
  let removed = 0
  for (const entry of dir.list()) {
    try {
      entry.delete()
      removed += 1
    } catch {
      // Left for the next start-up.
    }
  }
  return removed
}

/**
 * Empty BOTH folders now, whatever ran before — the end of a field worker's session (Story 13.9a, AC12): the next person to hold the phone may be anyone.
 * Never throws. Returns how many entries were removed.
 */
export function emptyIdentityDocumentCaches(): number {
  let removed = 0
  for (const name of [IDENTITY_DOCUMENTS_CACHE_DIR, CAMERA_CACHE_DIR]) {
    try {
      removed += emptyFolder(name)
    } catch {
      // ⛔ stopping a sign-out, or the app opening, on a cache folder.
    }
  }
  return removed
}

let swept = false

/**
 * ⭐ The start-up sweep — empties `Paths.cache/identity-documents/` AND `Paths.cache/Camera/`. Once per process (a second call
 * is a no-op). Never throws (a sweep failure must not stop the app opening).
 */
export function sweepIdentityDocumentCaches(): number {
  if (swept) return 0
  swept = true
  return emptyIdentityDocumentCaches()
}

/** Tests only — let the next `sweepIdentityDocumentCaches()` run again. */
export function resetIdentityDocumentCacheSweepForTests(): void {
  swept = false
}
