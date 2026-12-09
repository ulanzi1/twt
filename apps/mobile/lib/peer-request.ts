// The neighbours' answer screens — PURE logic (Story 6.27a PM11, Task 5). Node-testable, so every decision the screen
// makes lives here and the components stay thin (the jsdom render test exercises the screen itself):
//   · which questions of a page are shown (the server's `showIf`, against the member's CURRENT answers);
//   · the words in the app's locale (the server resolved both — a new version needs ⛔ no app release);
//   · the save line's state machine (Saved / Saving / "Not saved — retrying") and which failures retry;
//   · how a load / save error maps to a screen state (⛔ a hard error: a dignified "could not be opened");
//   · the date field (DD-MM-YYYY on screen, YYYY-MM-DD on the wire; ⛔ never in the future).

import type {
  PeerRequestAnswerValue,
  PeerRequestDetailResponse,
  PeerRequestQuestion,
  PeerRequestWords,
} from '@twt/contracts'

export type AnswerMap = ReadonlyMap<string, PeerRequestAnswerValue>

/** The live answers as a map by question key. */
export function answersToMap(answers: PeerRequestDetailResponse['answers']): Map<string, PeerRequestAnswerValue> {
  return new Map(answers.flatMap((a) => 'unavailable' in a.value ? [] : [[a.questionKey, a.value] as const]))
}

/** Is `q` shown, given the answers on screen? (The server re-checks every save.) */
export function isShown(q: PeerRequestQuestion, answers: AnswerMap): boolean {
  if (q.showIf === null) return true
  const parent = answers.get(q.showIf.key)
  if (parent === undefined || !('codes' in parent)) return false
  return parent.codes.some((c) => q.showIf!.anyOf.includes(c))
}

/** The questions of one page that are shown now. */
export function visibleQuestions(questions: readonly PeerRequestQuestion[], answers: AnswerMap): PeerRequestQuestion[] {
  return questions.filter((q) => isShown(q, answers))
}

/** The pages that have at least one question shown now (a page whose questions are all hidden is skipped). */
export function visiblePages(detail: Pick<PeerRequestDetailResponse, 'questionnaire'>, answers: AnswerMap): PeerRequestQuestion[][] {
  return detail.questionnaire.pages.map((p) => visibleQuestions(p.questions, answers)).filter((qs) => qs.length > 0)
}

/**
 * May the member move past this page? Only an unanswered REQUIRED question holds them. ⭐ A saved answer that could ⛔ not
 * be shown (`{ unavailable: true }`) IS answered — pass the map WITH those entries (second-pass review S38: "please answer
 * this first" beside "could not be shown" told the member to answer a question they had answered).
 */
export function canLeavePage(questions: readonly PeerRequestQuestion[], answers: ReadonlyMap<string, unknown>): boolean {
  return questions.every((q) => q.optional || answers.has(q.key))
}

/** The words in the app's locale. */
export function wordsIn(words: PeerRequestWords, locale: string): string {
  return locale === 'en' ? words.en : words.hi
}

/** Toggle one option of a question into a new answer value (single / yes_no replace; multi toggles; exclusive alone). */
export function toggleOption(q: PeerRequestQuestion, current: PeerRequestAnswerValue | undefined, code: string): PeerRequestAnswerValue | null {
  if (q.kind !== 'multi') return { codes: [code] }
  const prev = current !== undefined && 'codes' in current ? current.codes : []
  const option = q.options.find((o) => o.code === code)
  if (option?.exclusive) return prev.includes(code) ? null : { codes: [code] }
  const withoutExclusive = prev.filter((c) => !q.options.find((o) => o.code === c)?.exclusive)
  const next = withoutExclusive.includes(code) ? withoutExclusive.filter((c) => c !== code) : [...withoutExclusive, code]
  return next.length === 0 ? null : { codes: next }
}

// ── the date ───────────────────────────────────────────────────────────────────────────────────────────────────────

/** Devanagari digits (U+0966–U+096F, what a Hindi keyboard types) → ASCII (second-pass review S37 — JavaScript's `\d` is
 *  ASCII-only). The screen SHOWS Latin numerals (amendment A2); this only ACCEPTS what was typed. */
export function asciiDigits(input: string): string {
  return input.replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966))
}

/** `DD-MM-YYYY` (ASCII or Devanagari digits; `-`, `/` or `.` between) → `YYYY-MM-DD` when it is a REAL calendar date, else `null`. No
 *  bound on the date — each caller applies its own (Story 13.3c shares it with `lib/future-date.ts`). */
export function displayDateToIso(input: string): string | null {
  const m = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/.exec(asciiDigits(input.trim()))
  if (!m) return null
  const iso = `${m[3]}-${m[2]!.padStart(2, '0')}-${m[1]!.padStart(2, '0')}`
  const ms = Date.parse(`${iso}T00:00:00Z`)
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== iso) return null
  return iso
}

/** `DD-MM-YYYY` (what the member types — ASCII or Devanagari digits) → `YYYY-MM-DD`, or `null` when it is not a real date /
 *  is in the future / is before 1900. `todayIst` is `YYYY-MM-DD`. */
export function parseDisplayDate(input: string, todayIst: string): string | null {
  const iso = displayDateToIso(input)
  if (iso === null) return null
  if (iso > todayIst || iso < '1900-01-01') return null
  return iso
}

/** `YYYY-MM-DD` → `DD-MM-YYYY` for the field. */
export function toDisplayDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

/** Today in IST as `YYYY-MM-DD` (a fixed +05:30 — India has no DST). */
export function todayInIst(now: Date): string {
  return new Date(now.getTime() + 330 * 60 * 1000).toISOString().slice(0, 10)
}

// ── the save line ──────────────────────────────────────────────────────────────────────────────────────────────────

export type SaveLine = 'idle' | 'saving' | 'saved' | 'retrying' | 'failed' | 'reload'

/**
 * What a failed call means for the screen. `retry` keeps the answer on screen and retries ("Not saved — retrying").
 * ⭐ Story 6.33 (R7) — `reload`: the questions CHANGED since the screen loaded them — the screen refetches the request and
 * rebuilds its questions, keeping every answer whose question is still asked (⛔ a retry: it would meet the same version).
 */
export type PeerRequestFailure = 'not_openable' | 'no_longer_open' | 'submitted' | 'invalid' | 'reload' | 'retry'

/** Map a transport failure (`ApiError`-shaped: `status` + `code`, or anything else) to the screen's response. */
export function classifyFailure(err: unknown): PeerRequestFailure {
  const e = err as { status?: number; code?: string } | null
  if (e?.status === 404) return 'not_openable'
  if (e?.status === 409 && e.code === 'peer_request.no_longer_open') return 'no_longer_open'
  if (e?.status === 409 && e.code === 'peer_request.submitted') return 'submitted'
  // ⭐ Story 6.33 (R7) — the version changed ⇒ RELOAD; the pinned version cannot be answered ⇒ the request closes (⛔ a
  // reload — it would return the same pin; ⛔ a retry — the 409 below would otherwise retry forever).
  if (e?.status === 409 && e.code === 'peer_request.questionnaire_version_stale') return 'reload'
  if (e?.status === 409 && e.code === 'peer_request.questionnaire_version_unreadable') return 'not_openable'
  if (e?.status === 422) return 'invalid'
  // ⭐ Second-pass review S32 — a 403 (e.g. the member was suspended mid-session) ⛔ never retries every 30 s behind a
  // blocked Back: the screen closes like the load path's. (A 401 still retries: the token refresh makes it transient, and
  // a dead session signs the member out, which unmounts the screen.)
  if (e?.status === 403) return 'not_openable'
  // a network failure, a 5xx, a 429, a 401, the stale-read 409, an in-flight idempotency 409 — all retry
  return 'retry'
}

/** The retry delay (ms) for the n-th consecutive failed save — capped exponential backoff, ⛔ never give up silently. */
export function retryDelayMs(attempt: number): number {
  return Math.min(30_000, 1_000 * 2 ** Math.max(0, attempt - 1))
}

// ⭐ Story 6.33 review RV7 — the hand-over merge of unsent answers is ONE rule shared with the admin screens: it lives in
// `@twt/api-client` beside `PeerAnswerEditor.carryOverDrafts`. Re-exported here so the screen and its tests keep one import.
export { mergeCarried, type CarriedDraft } from '@twt/api-client'

// ── the link (Story 6.27c, AC6) ────────────────────────────────────────────────────────────────────────────────────

/** What the `/peer-request` slot shows. */
export type PeerRequestSlotView =
  | { readonly kind: 'loading' }
  | { readonly kind: 'list' }
  | { readonly kind: 'questionnaire'; readonly pingId: string }
  | { readonly kind: 'not_openable' }

/**
 * The slot's ONE decision (AC6): ⛔ anything before the session has loaded; an open questionnaire wins; ⛔ code (missing,
 * malformed, or the member came Back from the link's request) ⇒ the list; the by-link call pending ⇒ loading, resolved ⇒ that
 * ping's questionnaire (its own 409s show "no longer open"), failed — a 404 OR a network fault — ⇒ the dignified not-openable
 * state (⛔ a hard error).
 */
export function peerRequestSlotView(input: {
  readonly pariwarId: string | undefined
  readonly openPingId: string | null
  readonly code: string | null
  readonly byLink: { readonly status: 'pending' | 'error' | 'success'; readonly pingId: string | null }
}): PeerRequestSlotView {
  if (input.pariwarId === undefined) return { kind: 'loading' }
  if (input.openPingId !== null) return { kind: 'questionnaire', pingId: input.openPingId }
  if (input.code === null) return { kind: 'list' }
  if (input.byLink.status === 'pending') return { kind: 'loading' }
  if (input.byLink.status === 'success' && input.byLink.pingId !== null) return { kind: 'questionnaire', pingId: input.byLink.pingId }
  return { kind: 'not_openable' }
}

// Story 6.36a — `newIdempotencyKey` MOVED to `lib/idempotency-key.ts` (a second caller — the workplace save — needs it);
// re-exported here so the neighbours' screens and their tests keep their import.
export { newIdempotencyKey } from './idempotency-key'
