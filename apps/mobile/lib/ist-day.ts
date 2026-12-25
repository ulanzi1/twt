// The IST calendar day on the phone (a fixed +05:30 — India has no DST). ONE copy: `todayInIst` came from `lib/peer-request.ts` and
// `msUntilNextIstMidnight` from `lib/field-worker-people-snapshot.ts` when the invite screen's SMS cap became the next user of both
// (Story 13.7, Task 4); both files re-export them. A LEAF — ⛔ imports.

const IST_OFFSET_MS = 330 * 60 * 1000
const DAY_MS = 24 * 60 * 60 * 1000

/** Today in IST as `YYYY-MM-DD`. */
export function todayInIst(now: Date): string {
  return new Date(now.getTime() + IST_OFFSET_MS).toISOString().slice(0, 10)
}

/** Milliseconds until the next IST midnight (≥ 1). */
export function msUntilNextIstMidnight(now: Date = new Date()): number {
  const intoIstDay = (now.getTime() + IST_OFFSET_MS) % DAY_MS
  return Math.max(1, DAY_MS - intoIstDay)
}
