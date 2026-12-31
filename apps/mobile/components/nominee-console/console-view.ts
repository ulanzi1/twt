// Nominee Console — the PURE view-decision logic (Story 9.1, Task 1/3; Story 7.25, AC2).
//
// The console's render decisions are factored HERE as pure functions the page renders from and the unit tests pin directly (the
// pool-onboarding-gate / tone-gradient precedent). The `<NomineeConsole>` component stays a thin projection of these.
//
// Server-authoritative (the 8.2/8.3 posture): the client resolves NOTHING about nominee-hood — it only maps the already-decided
// `NomineeConsoleResponse`, and what is known about how old it is, to a view.

import type { NomineeConsoleAccount, NomineeConsoleResponse } from '@twt/contracts'

export interface NomineeConsoleShown {
  readonly kind: 'console'
  readonly pool: { readonly letterCode: string; readonly name: string | null; readonly canonicalIdentifier: string }
  readonly daysSinceEngagement: number
  readonly poolOpenAtIso: string
  readonly lastUpdatedIso: string
  /** The family's accounts: with two, the upload asks which one (Story 7.18). */
  readonly accounts: readonly NomineeConsoleAccount[]
  /** `false`: the answer is one read back from the phone, which keeps no accounts. ⛔ Not the same as a claim that has none. */
  readonly accountsKnown: boolean
  /** The days to pay are over: what is said after a file is sent then differs (F4, F5). */
  readonly driveClosed: boolean
}

/**
 * What the page shows. ⛔ Never nothing: a family that came here from Home, or was sent here by phone, reads why there is no page.
 *   · `loading`      — nothing to go by yet.
 *   · `not-opened`   — the read failed or took too long.
 *   · `nothing-here` — the server says that this account has no such page.
 *   · `console`      — the page.
 */
export type NomineeConsoleView = { readonly kind: 'loading' } | { readonly kind: 'not-opened' } | { readonly kind: 'nothing-here' } | NomineeConsoleShown

/** The read, as the page sees it. */
export interface NomineeConsoleRead {
  readonly data: NomineeConsoleResponse | undefined
  /** The newest answer to a read that began after the page opened was a failure. */
  readonly failed: boolean
  /** An answer has come, good or bad, since the page opened. */
  readonly answered: boolean
  /** The family pressed "Try again", and nothing has come yet. */
  readonly asking: boolean
}

function shown(data: Extract<NomineeConsoleResponse, { isNominee: true }>): NomineeConsoleShown {
  return {
    kind: 'console',
    pool: data.pool,
    daysSinceEngagement: data.takeover.daysSinceEngagement,
    poolOpenAtIso: data.poolOpenAtIso,
    lastUpdatedIso: data.lastUpdatedIso,
    // The copy kept on the phone has none, and nor has an older app's. Nobody is asked from it, and nothing is sent until the console has answered.
    accounts: data.accounts ?? [],
    accountsKnown: data.accounts !== undefined,
    driveClosed: data.driveClosed ?? false,
  }
}

/**
 * The view, from the read. An answer with the accounts stands whatever a later read says of itself: it came in this run of the app, and the server checks every
 * upload again. One WITHOUT them is what the phone kept: after a failure its page would have a file button that cannot be pressed and no reason, so it is not shown.
 * An old "no" the phone kept is not shown either.
 */
export function resolveNomineeConsoleView({ data, failed, answered, asking }: NomineeConsoleRead): NomineeConsoleView {
  if (data?.isNominee && data.accounts !== undefined) return shown(data)
  if (asking) return { kind: 'loading' }
  if (failed) return { kind: 'not-opened' }
  if (!answered || data === undefined) return { kind: 'loading' }
  return data.isNominee ? shown(data) : { kind: 'nothing-here' }
}

/**
 * Format the daily-delta "last updated" instant for display (UX spec L1560/L1700). Latin numerals + a
 * FIXED `Asia/Kolkata` (IST) short form — never the device's local timezone (Review fix: two nominees on
 * devices set to different timezones, or a misconfigured device clock, must not see different "last
 * updated" times for the same server instant; matches the app's Gregorian/IST display discipline
 * elsewhere). Returns `''` for an unparseable value (the caller omits the line).
 */
export function formatLastUpdated(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(d)
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('day')}-${part('month')} ${part('hour')}:${part('minute')}`
}
