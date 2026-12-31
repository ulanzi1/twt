// Story 13.9a (code review; BigDev 2026-12-31, 1A) — the photo uploads that have not been answered. A time limit ABANDONS a send, it does not stop it: a
// person or a worker who gave up on a slow one could take the same photo again, and the old one could land LAST and replace the new. So while a send of one
// photo is out, the camera takes no new one of it (`CaptureStep`). ⚠ Held in memory: closing the app forgets it.

// Each send has a mark of its own (with its Idempotency-Key): one that settles after a `forget` can never release a newer one.
const out = new Map<string, Map<object, string | undefined>>()
const listeners = new Set<() => void>()
const tell = (): void => listeners.forEach((l) => l())
/** Whose the member sends are: the last member this phone had a session for. */
let owner: string | null = null

/**
 * Count `send` as out until it settles. ⚠ Give it the request itself, ⛔ only a time-limited wrapper of it: that settles while the request runs on.
 * One that SUCCEEDS releases every other send under its `key` too: the server has kept that photo, and replays or refuses the same key from then on.
 */
export function trackUpload<T>(scope: string, send: Promise<T>, key?: string): Promise<T> {
  const mark = {}
  const marks = out.get(scope) ?? new Map<object, string | undefined>()
  out.set(scope, marks.set(mark, key))
  tell()
  const settled = (kept: boolean): void => {
    const still = out.get(scope)
    if (still === undefined || !still.has(mark)) return
    still.delete(mark)
    if (kept && key !== undefined) for (const [other, k] of still) if (k === key) still.delete(other)
    if (still.size === 0) out.delete(scope)
    tell()
  }
  Promise.resolve(send).then(
    () => settled(true),
    () => settled(false),
  )
  return send
}

export const uploadIsOut = (scope: string): boolean => out.has(scope)

export function onUploadsChanged(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * A member has a session. Another member than before: their camera is not held by the last one's send, which goes under the last one's session. ⛔ Dropped at
 * sign-out: the same member signing in again is still held (`-732` 1A: until the send ends, or the app is closed).
 */
export function uploadsAreFor(memberId: string): void {
  if (owner !== null && owner !== memberId) {
    for (const scope of out.keys()) if (scope.startsWith(MEMBER)) out.delete(scope)
    tell()
  }
  owner = memberId
}

/** For tests: module state outlives a test. */
export function resetUnsettledUploads(): void {
  owner = null
  out.clear()
  tell()
}

/** Which photo: the signed-in person's own of a kind, or one of a worker's draft. */
const MEMBER = 'member:'
export const memberPhotoScope = (kind: string): string => `${MEMBER}${kind}`
export const workerPhotoScope = (draftId: string, kind: string): string => `worker:${draftId}:${kind}`
