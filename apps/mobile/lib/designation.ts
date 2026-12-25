// A member's DESIGNATION — the app's mirror of the server rule, and the one error helper (Story 3.20; AC2, AC4; Decision
// `2026-12-24-632` DL2 A). PURE (no React) so the node tests run it against the shared cases.
//
// ⚠ LOCKSTEP, rule for rule, with `packages/domain/src/member/designation.ts` (the app ⛔ depends on `@twt/domain`). The shared
// cases are `packages/contracts/tests/fixtures/designation-cases.json` (both suites run them; a case marked `sides: 'server'`
// is the server's alone — the server folds EVERY script's digits, this folds ASCII and Devanagari, what a Hindi keyboard types).
// The server is authoritative: this only enables *Continue* and words the refusal before the round trip.
//
// ⭐ Only THIS file imports `death-report-copy` — the screens and the component do ⛔ (the import path trips the microcopy
// `report` rule in any `code_globs` file; this file stays out of `code_globs`, as every current importer is).

import { lifeEventsDeathReportedKey } from './death-report-copy'
import { asciiDigits } from './peer-request'

export const DESIGNATION_MIN = 2
export const DESIGNATION_MAX = 80

// The server's character classes, copied (its own copies of `name-render.ts`'s and `workplace.ts`'s).
// ⚠ `no-misleading-character-class` IS SUPPRESSED DELIBERATELY (as in `name-render.ts`, whose class this copies): `\u034f` (CGJ) and
// `\ufe00-\ufe0f` (variation selectors) are combining marks detected ON THEIR OWN at the edges; the `u` flag makes each escape one code point.
/* eslint-disable no-misleading-character-class */
const EDGE_INVISIBLE_OR_SPACE =
  /^[\s\u00ad\u034f\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\u2800\u3164\ufe00-\ufe0f\ufeff]+|[\s\u00ad\u034f\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\u2800\u3164\ufe00-\ufe0f\ufeff]+$/gu
/* eslint-enable no-misleading-character-class */
const BIDI_CONTROLS = /[\u202a-\u202e\u2066-\u2069]/gu
const INVISIBLE_RE = /[\p{Cf}\p{M}\u115f\u1160\u3164\uffa0\u2800]/gu
const LETTER_RE = /\p{L}/u
// A control character (whitespace ones are already spaces by here); U+0000 the database cannot store.
const CONTROL_RE = /\p{Cc}/u
const URL_RE = /(https?:\/\/|www\.)\S/i
const EMAIL_RE = /[^\s@]+@[^\s@]+\.[^\s@]+/

/** What the server stores: NFC; bidi controls removed; edges trimmed; whitespace collapsed. ⛔ An interior ZWJ / ZWNJ is touched. */
export function normaliseDesignationText(text: string): string {
  return text.normalize('NFC').replace(BIDI_CONTROLS, '').replace(EDGE_INVISIBLE_OR_SPACE, '').replace(/\s+/g, ' ')
}

/**
 * Why the server's rule refuses a NORMALISED value, or `null` when it accepts it. Each reason is one message (`2026-12-25-636`:
 * `error_<reason>`). The order picks the message when a value breaks several parts: a bare phone number is told to remove the number,
 * ⛔ to write in letters.
 */
export type DesignationProblem = 'empty' | 'number' | 'contact' | 'long' | 'invalid' | 'short'

export function designationProblem(normalised: string): DesignationProblem | null {
  if (normalised === '') return 'empty'
  // `hasSevenDigitRun`'s line — ⛔ a lookbehind (Hermes); the captured digit is put back.
  if (/[0-9]{7}/.test(asciiDigits(normalised).replace(/([0-9])[\s.-]+(?=[0-9])/g, '$1'))) return 'number'
  if (URL_RE.test(normalised) || EMAIL_RE.test(normalised)) return 'contact'
  const len = [...normalised].length
  if (len > DESIGNATION_MAX) return 'long'
  const residue = normalised.replace(INVISIBLE_RE, '').trim()
  if (residue === '' || !LETTER_RE.test(residue) || CONTROL_RE.test(normalised)) return 'invalid'
  if (len < DESIGNATION_MIN) return 'short'
  return null
}

/** The server's rule on the normalised value (2–80 code points, a visible letter, ⛔ a control character, ⛔ seven digits, ⛔ a URL, ⛔ an email). */
export function isValidDesignationText(normalised: string): boolean {
  return designationProblem(normalised) === null
}

/** The typed text as the step and the Life Events screen judge it (normalise, then check). */
export function isPlausibleDesignation(text: string): boolean {
  return isValidDesignationText(normaliseDesignationText(text))
}

/** The 422 the route answers for a designation that fails the rule (`-632`). */
export const DESIGNATION_INVALID_CODE = 'life_events.designation_invalid'

/** A failed save → the copy key and its namespace. ONE helper for the step and the Life Events screen. */
export function designationErrorKey(err: unknown): { readonly key: string; readonly namespace: 'designation' | 'common' } {
  const e = err as { status?: number; code?: string } | null
  if (e?.status === 422 && e.code === DESIGNATION_INVALID_CODE) return { key: 'error_invalid', namespace: 'designation' }
  // The 409 `life_events.death_reported` — the `common` line (the `designation` namespace names ⛔ death or claim).
  const deathKey = lifeEventsDeathReportedKey(err)
  if (deathKey !== null) return { key: deathKey, namespace: 'common' }
  return { key: 'save_failed', namespace: 'designation' }
}
