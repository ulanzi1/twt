// Story 13.9a (code review; BigDev 2026-12-31, 1A) — the photo uploads that have not been answered. A time limit ABANDONS a send, it does not stop it: a
// person or a worker who gave up on a slow one could take the same photo again, and the old one could land LAST and replace the new. So while a send of one
// photo is out, the camera takes no new one of it (`CaptureStep`). ⚠ Held in memory: closing the app forgets it.

// Each send has a mark of its own: one that settles after a `forget` can never release a newer one.
const out = new Map<string, Set<object>>()
const listeners = new Set<() => void>()
const tell = (): void => listeners.forEach((l) => l())

/** Count `send` as out until it settles. ⚠ Give it the request itself, ⛔ only a time-limited wrapper of it: that settles while the request runs on. */
export function trackUpload<T>(scope: string, send: Promise<T>): Promise<T> {
  const mark = {}
  const marks = out.get(scope) ?? new Set<object>()
  out.set(scope, marks.add(mark))
  tell()
  const settled = (): void => {
    const still = out.get(scope)
    if (still === undefined || !still.delete(mark)) return
    if (still.size === 0) out.delete(scope)
    tell()
  }
  Promise.resolve(send).then(settled, settled)
  return send
}

export const uploadIsOut = (scope: string): boolean => out.has(scope)

export function onUploadsChanged(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** A member's session began or ended: the next account's camera is not held by the last one's send, which goes under the last one's session. */
export function forgetMemberUploads(): void {
  for (const scope of out.keys()) if (scope.startsWith(MEMBER)) out.delete(scope)
  tell()
}

/** For tests: module state outlives a test. */
export function resetUnsettledUploads(): void {
  out.clear()
  tell()
}

/** Which photo: the signed-in person's own of a kind, or one of a worker's draft. */
const MEMBER = 'member:'
export const memberPhotoScope = (kind: string): string => `${MEMBER}${kind}`
export const workerPhotoScope = (draftId: string, kind: string): string => `worker:${draftId}:${kind}`
