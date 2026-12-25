// The RE-FILE "please call the helpline" state's copy keys — Story 6.19c (AC15, `-273` §9). PURE (zero imports) so the
// real-`t()` test resolves every key in BOTH locales in node ([[feedback_stub_must_call_not_transcribe]]).
//
// Reached two ways, ONE state: the claim-entry gate (`refile_requires_confirmation` on the filed claim's fresh read) and
// the wizard's submit (a `409 claim.refile_requires_confirmation` — a phone without the filed-claim pointer: a
// helpline-filed claim, another device). ⛔ Never the wizard (it would only 409), ⛔ never a bare error. The copy states
// WHY the closure track exists (no response reached the bank-detail correction) — that category is the whole reason this
// screen is shown — but ⛔ no case-specific note or date from the closed claim is disclosed. Clarified 2026-10-02 (code
// review, Decision 2): the copy was human-reviewed and accepted as written (commit `45449354`); this comment was stale.

export const REFILE_HELPLINE_COPY = {
  title: 'refile.title',
  body: 'refile.body',
  call: 'refile.call',
  back: 'refile.back',
} as const

/**
 * ⭐ Story 6.22f (DL7, N9) — the HELD variant: a District Admin must check the claim first. It says ⛔ why (the filer's phone is never told that
 * the member was found alive). Reached ONLY from the wizard's 409 — a phone still holding the closed claim keeps the screen above.
 */
export const REFILE_HELD_COPY = {
  ...REFILE_HELPLINE_COPY,
  title: 'refile.held_title',
  body: 'refile.held_body',
} as const

/** The route param that asks for the held variant. */
export const REFILE_HELD_VARIANT = 'held'

/** The member route's 409 `details.reason` for that hold (the contracts package's `REFILE_HOLD_REASON_MEMBER` — cross-checked in the test). */
export const REFILE_HOLD_REASON = 'district_admin_check'

/** Does this 409's `details` ask for the held variant? Anything else keeps the shipped screen. */
export function isRefileHeld(details: unknown): boolean {
  return typeof details === 'object' && details !== null && (details as { reason?: unknown }).reason === REFILE_HOLD_REASON
}

/** The copy a `variant` param selects — ⛔ an unknown one never blanks the screen. */
export function refileCopyFor(variant: unknown): typeof REFILE_HELPLINE_COPY | typeof REFILE_HELD_COPY {
  return variant === REFILE_HELD_VARIANT ? REFILE_HELD_COPY : REFILE_HELPLINE_COPY
}

export type RefileHelplineCopyKey =
  | (typeof REFILE_HELPLINE_COPY)[keyof typeof REFILE_HELPLINE_COPY]
  | (typeof REFILE_HELD_COPY)[keyof typeof REFILE_HELD_COPY]

/** The wizard submit's 409 code that routes to this state (the API's `claim.refile_requires_confirmation`). */
export const REFILE_REQUIRES_CONFIRMATION_CODE = 'claim.refile_requires_confirmation'
