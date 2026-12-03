// "We could not confirm your identity yet" — which line the card shows, BY THE REASON (Story 3.13a; DL3; `2026-11-26-508` Q2 (ii)).
// Pure (⛔ React, ⛔ native) — the words' test imports it without the native primitives.

import type { IdentityCheckNotConfirmedReason } from '@twt/contracts'

/**
 * DL3 / PQ1 (b) (ii) (`-508`) — the "how to arrange it" line, BY THE REASON. ONE table, pinned by a literal in a test: a ruling
 * that changes it changes this map and the words together.
 */
export const IDENTITY_CHECK_HOW_KEY_BY_REASON = {
  details_do_not_match: 'identity_check.notice.how_details',
  photo_does_not_match: 'identity_check.notice.how',
  no_document_shown: 'identity_check.notice.how',
  member_not_reached: 'identity_check.notice.how_not_reached',
  // Story 3.16 (DL10; `-531` Q1 (a)) — both use the existing route-A how-line. "Could not be read" changes with row `3-16a`
  // (the re-send, `-531` Q1 (b) B — its new how-line goes back to the Panel first).
  documents_unreadable: 'identity_check.notice.how',
  aadhaar_number_visible: 'identity_check.notice.how',
} as const satisfies Record<IdentityCheckNotConfirmedReason, string>

/**
 * Story 3.16a (DL10; `2026-12-02-547` Q1 A, Q2 B) — the ONE override of the map above, for "the photos could not be read" only:
 *   · `available` — the member may send new photos: the ruled new how line (photos OR an original ID to staff);
 *   · `sent`      — new photos wait for staff: ONE line in place of the reason AND the how line.
 * A `resend` of `null` (or missing) keeps the map above — today's meeting line. ⛔ A second map of reasons.
 */
export const IDENTITY_CHECK_HOW_KEY_WHEN_RESEND = {
  available: 'identity_check.notice.how_resend',
  sent: 'identity_check.notice.photos_sent',
} as const

/** Story 3.16a (DL10 (a), `-547` Q1 A) — the card's second button, "Send new photos". */
export const IDENTITY_CHECK_SEND_PHOTOS_KEY = 'identity_check.notice.send_photos'

/** One full sentence per reason (⛔ a `{reason}` interpolation — `t()` throws on a missing param, and Hindi word order differs). */
export const IDENTITY_CHECK_REASON_KEY_BY_REASON = {
  details_do_not_match: 'identity_check.notice.reason.details_do_not_match',
  photo_does_not_match: 'identity_check.notice.reason.photo_does_not_match',
  no_document_shown: 'identity_check.notice.reason.no_document_shown',
  member_not_reached: 'identity_check.notice.reason.member_not_reached',
  // Story 3.16 — the two reason lines the Panel approved (`-531` Q1 (a)), in Hindi and English as written in the note.
  documents_unreadable: 'identity_check.notice.reason.documents_unreadable',
  aadhaar_number_visible: 'identity_check.notice.reason.aadhaar_number_visible',
} as const satisfies Record<IdentityCheckNotConfirmedReason, string>
