// What stands on top of a family's request page — Story 6.44 (Task 3.1; DL6, DL7, DL9; `2026-12-16-596` items 2 and 5; `2026-12-31-770` Q3 A). Pure, transport-free.
//
// The server works out the step (`request_step`); this file adds what only the phone knows: whether that answer is fresh, and whether a document is missing. After an
// upload the phone already knows the paper is on its way, and the server does ⛔ yet — it would ask for it again (DL6).
//   · the last reading failed ⇒ ⛔ line (DL7): an old "We are checking" could stand over a refusal. ⚠ The appeal card keeps its last good reading ON PURPOSE.
//   · steps 1 and 2 wait until the certificate was read (DL7): "You do not need to do anything" could stand over a missing document. ⛔ The other steps wait for it.
//   · the certificate reading already says "closed" and the step does ⛔ yet ⇒ ⛔ line: the two readings land one after the other, and a slow re-read of the step would leave
//     "You do not need to do anything" over "This request has been closed". The notice says it alone until the step has caught up.
//   · the same for a refusal: while a request is being checked the certificate reading is never `not_needed` (`resolveDeathCertificateFamilyStatus`: the review window's states are step 2's),
//     so `not_needed` under step 2 means that the two readings are of different moments (the checking is over, or has only just begun) ⇒ ⛔ line until they agree. ⛔ For step 1: `intake_pending` reads `not_needed`.
//   · ⛔ Memory of an earlier step: a request can go back from step 3 to step 2.

import type { MemberClaimStatusResponse, MemberDeathCertificateStatusResponse } from '@twt/contracts'

import type { CertificateNoticeView } from './death-certificate-view'

type RequestStep = NonNullable<MemberClaimStatusResponse['request_step']>
/** The steps with a number: every one but `closed`. */
type NumberedStep = Exclude<RequestStep, 'closed'>

/** The number, the short name and the sentence of a step. ⚠ Both collection lines are step 4 (`-770` Q3 A). */
const STEPS: Readonly<Record<NumberedStep, { readonly step: 1 | 2 | 3 | 4 | 5; readonly titleKey: string; readonly lineKey: string }>> = {
  received: { step: 1, titleKey: 'status_line.title.received', lineKey: 'status_line.received' },
  being_checked: { step: 2, titleKey: 'status_line.title.being_checked', lineKey: 'status_line.being_checked' },
  approved: { step: 3, titleKey: 'status_line.title.approved', lineKey: 'status_line.approved' },
  collection_open: { step: 4, titleKey: 'status_line.title.collection_open', lineKey: 'status_line.collection_open' },
  collection_closed: { step: 4, titleKey: 'status_line.title.collection_closed', lineKey: 'status_line.collection_closed' },
  completed: { step: 5, titleKey: 'status_line.title.completed', lineKey: 'status_line.completed' },
}

export type RequestStatusView =
  | { readonly kind: 'none' }
  | { readonly kind: 'document_needed' }
  | ({ readonly kind: 'step' } & (typeof STEPS)[NumberedStep])
  | { readonly kind: 'closed' }

/** The two parts of the certificate hook this file reads. `freshRead` — `null` or missing ⇒ ⛔ read (yet). */
export interface CertificateReading {
  readonly freshRead?: MemberDeathCertificateStatusResponse | null
  readonly notice: CertificateNoticeView | null
}

const NONE = { kind: 'none' } as const

/** Is a certificate missing or turned back, and may the family send one now? The notice is the one the page shows, the phone's own upload marker applied. */
function needsDocument(notice: CertificateNoticeView | null): boolean {
  return notice !== null && notice.uploadAllowed && (notice.status === 'missing' || notice.status === 'replacement_requested')
}

/** What the whole page shows; one place decides it, so that two cards cannot answer differently. */
export interface RequestPageView {
  readonly line: RequestStatusView
  /** The "closed" line has the helpline button under it. */
  readonly lineHelpline: boolean
  /** The certificate notice stands. ⛔ Over the "closed" line, which says it already (DL9). */
  readonly notice: boolean
  readonly appealCard: boolean
  /** The notice, ⛔ the line, tells that the request is closed. */
  readonly noticeSaysClosed: boolean
  /** A helpline button of the page's own: a request that is over, or was never read, and ⛔ line to say so. */
  readonly pageHelpline: boolean
  /** "Their name will appear here": say it; wait (⛔ known yet whether the request goes on); or hide the card (DL9 — it would be a promise). */
  readonly unassigned: 'say' | 'wait' | 'hide'
  /** The contact card may bring its own helpline button, in the two states that have one. */
  readonly contactHelpline: boolean
}

/**
 * ⭐ On a CLOSED request there is exactly ONE helpline button (AC6), whichever reading is in, late or failed; and a finished request ⛔ promises a name (DL9).
 * `answer` is the last GOOD one; `neverRead` — a reading failed and there was ⛔ a good one before it.
 */
export function requestPageView(facts: {
  readonly answer: Pick<MemberClaimStatusResponse, 'request_step'> | undefined
  readonly lastReadOk: boolean
  readonly neverRead: boolean
  readonly certificate: CertificateReading
  readonly hasAppealCard: boolean
}): RequestPageView {
  const { answer, certificate } = facts
  const line = requestStatusView(answer, facts.lastReadOk, certificate)
  // The notice says "closed" and has its own button. What an older answer left on the page (a review that goes on) is over, so the appeal card goes.
  const noticeSaysClosed = line.kind !== 'closed' && certificate.notice?.status === 'closed'
  const appealCard = facts.hasAppealCard && !noticeSaysClosed
  const unknown = answer === undefined && !noticeSaysClosed
  const isOver = noticeSaysClosed || answer?.request_step === 'closed' || answer?.request_step === 'completed'
  const pageHelpline = line.kind === 'none' && !noticeSaysClosed && !appealCard && (isOver || (unknown && facts.neverRead))
  const isClosed = line.kind === 'closed' || answer?.request_step === 'closed'
  return {
    line,
    lineHelpline: !appealCard,
    notice: certificate.notice !== null && line.kind !== 'closed',
    appealCard,
    noticeSaysClosed,
    pageHelpline,
    unassigned: isOver || (unknown && facts.neverRead) ? 'hide' : unknown ? 'wait' : 'say',
    contactHelpline: !(isClosed || noticeSaysClosed || pageHelpline),
  }
}

/** What stands on top of the page. `lastReadOk` — the query's `isSuccess`, ⛔ "there is data". */
export function requestStatusView(
  answer: Pick<MemberClaimStatusResponse, 'request_step'> | undefined,
  lastReadOk: boolean,
  certificate: CertificateReading,
): RequestStatusView {
  const step = lastReadOk ? (answer?.request_step ?? null) : null
  if (step === null) return NONE
  if (step === 'closed') return { kind: 'closed' }
  if (certificate.notice?.status === 'closed') return NONE
  if (step === 'being_checked' && certificate.notice?.status === 'not_needed') return NONE
  if (step === 'received' || step === 'being_checked') {
    // ⚠ `freshRead`, ⛔ `phase`: the phase goes back to "loading" on every focus and the line would blink.
    if (certificate.freshRead == null) return NONE
    if (needsDocument(certificate.notice)) return { kind: 'document_needed' }
  }
  return { kind: 'step', ...STEPS[step] }
}
