// Story 6.44 (AC2 to AC4; DL6, DL7) — what stands on top of a family's request page, the pure rule: from the server's step, whether its last read succeeded, and the
// certificate reading.

import { RequestStep } from '@twt/contracts'
import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

import type { CertificateNoticeView } from '../../lib/death-certificate-view'
import { type CertificateReading, requestPageView, requestStatusView } from '../../lib/request-status'

const READ = {} as NonNullable<CertificateReading['freshRead']>
const notice = (over: Partial<CertificateNoticeView> = {}): CertificateNoticeView => ({
  status: 'accepted', replacementReason: null, reassurance: null, uploadAllowed: false, identityCheckWaiting: false, ...over,
})
const UNREAD: CertificateReading = { freshRead: null, notice: null }
const FINE: CertificateReading = { freshRead: READ, notice: notice() }
const MISSING: CertificateReading = { freshRead: READ, notice: notice({ status: 'missing', uploadAllowed: true }) }
const TURNED_BACK: CertificateReading = { freshRead: READ, notice: notice({ status: 'replacement_requested', uploadAllowed: true }) }

const view = (request_step: RequestStep | null, certificate: CertificateReading = FINE, ok = true) => requestStatusView({ request_step }, ok, certificate)
const EARLY = ['received', 'being_checked'] as const
const LATER = ['approved', 'collection_open', 'collection_closed', 'completed'] as const

describe('Story 6.44 — the line on top of the page', () => {
  it('every step has its number, its short name and its sentence; both collection lines are step 4', () => {
    const steps = RequestStep.options.map((s) => view(s))
    expect(steps.map((v) => (v.kind === 'step' ? v.step : v.kind))).toEqual([1, 2, 3, 4, 4, 5, 'closed'])
    for (const s of [...EARLY, ...LATER]) expect(view(s)).toMatchObject({ kind: 'step', titleKey: `status_line.title.${s}`, lineKey: `status_line.${s}` })
  })

  it('⛔ step from the server ⇒ ⛔ line; ⛔ answer yet ⇒ ⛔ line', () => {
    for (const c of [UNREAD, FINE, MISSING]) {
      expect(view(null, c)).toEqual({ kind: 'none' })
      expect(requestStatusView(undefined, true, c)).toEqual({ kind: 'none' })
    }
  })

  it('⭐ DL7 — the last reading failed ⇒ ⛔ line, whatever the old answer said', () => {
    for (const s of RequestStep.options) for (const c of [FINE, MISSING]) expect(view(s, c, false), s).toEqual({ kind: 'none' })
  })

  it('⭐ DL7 — steps 1 and 2 wait until the certificate was read (`null` and a missing field both count as unread); the others do ⛔', () => {
    for (const c of [UNREAD, { notice: null }, { freshRead: null, notice: notice({ status: 'missing', uploadAllowed: true }) }]) {
      for (const s of EARLY) expect(view(s, c), s).toEqual({ kind: 'none' })
      for (const s of LATER) expect(view(s, c), s).toMatchObject({ kind: 'step' })
      expect(view('closed', c)).toEqual({ kind: 'closed' })
    }
  })

  it('⭐ AC3 — missing or turned back, and an upload allowed ⇒ "document needed" INSTEAD of step 1 or 2; at any other step never', () => {
    for (const c of [MISSING, TURNED_BACK]) {
      for (const s of EARLY) expect(view(s, c), s).toEqual({ kind: 'document_needed' })
      for (const s of LATER) expect(view(s, c), s).toMatchObject({ kind: 'step' })
      expect(view('closed', c)).toEqual({ kind: 'closed' })
      expect(view(null, c)).toEqual({ kind: 'none' })
    }
  })

  it('⛔ upload allowed, or the phone’s own marker ("we are checking it") ⇒ the step', () => {
    for (const s of EARLY) {
      expect(view(s, { freshRead: READ, notice: notice({ status: 'missing', uploadAllowed: false }) })).toMatchObject({ kind: 'step' })
      expect(view(s, { freshRead: READ, notice: notice({ status: 'awaiting_review' }) })).toMatchObject({ kind: 'step' })
      expect(view(s, { freshRead: READ, notice: null })).toMatchObject({ kind: 'step' })
    }
  })

  it('⭐ the certificate reading already says "closed" ⇒ ⛔ step over it, whichever; once the step says it too, the closed line', () => {
    const closed: CertificateReading = { freshRead: READ, notice: notice({ status: 'closed' }) }
    for (const s of [...EARLY, ...LATER]) expect(view(s, closed), s).toEqual({ kind: 'none' })
    expect(view('closed', closed)).toEqual({ kind: 'closed' })
  })

  it('⭐ step 2 over a certificate that is ⛔ needed ⇒ ⛔ line: the two readings are of different moments, and "You do not need to do anything" could stand over a refusal', () => {
    const over: CertificateReading = { freshRead: READ, notice: notice({ status: 'not_needed' }) }
    expect(view('being_checked', over)).toEqual({ kind: 'none' })
    for (const s of ['received', ...LATER] as const) expect(view(s, over), s).toMatchObject({ kind: 'step' })
  })

  it('AC2 — the title line: "Step 3 of 5: Approved" / "5 में से चरण 3: स्वीकृत", Latin digits in both', () => {
    const title = (step: number, key: string, locale: 'en' | 'hi') => {
      const opts = { locale, namespace: 'claim' } as const
      return t('status_line.step', { step, title: t(key, undefined, opts) }, opts)
    }
    expect(title(3, 'status_line.title.approved', 'en')).toBe('Step 3 of 5: Approved')
    expect(title(3, 'status_line.title.approved', 'hi')).toBe('5 में से चरण 3: स्वीकृत')
    for (const s of [...EARLY, ...LATER]) {
      const v = view(s)
      if (v.kind !== 'step') throw new Error(s)
      for (const locale of ['en', 'hi'] as const) expect(title(v.step, v.titleKey, locale)).not.toMatch(/[०-९]|\{/)
    }
  })
})

describe('the whole page: who stands, and who brings the helpline button', () => {
  const CLOSED: CertificateReading = { freshRead: READ, notice: notice({ status: 'closed' }) }
  const NOT_NEEDED: CertificateReading = { freshRead: READ, notice: notice({ status: 'not_needed' }) }
  const page = (step: RequestStep | null | undefined, over: Partial<Parameters<typeof requestPageView>[0]> = {}) =>
    requestPageView({ answer: step === undefined ? undefined : { request_step: step }, lastReadOk: step !== undefined, neverRead: false, certificate: FINE, hasAppealCard: false, ...over })
  /** Every helpline button the family sees. `ownButton` — the contact card is in one of the two states that bring one. */
  const buttons = (p: ReturnType<typeof page>, c: CertificateReading, ownButton: boolean) =>
    [p.line.kind === 'closed' && p.lineHelpline, p.notice && c.notice?.status === 'closed', p.appealCard, p.pageHelpline, p.contactHelpline && ownButton].filter(Boolean).length

  it('⭐ a closed request has exactly ONE, in every combination of readings and cards, and ⛔ promise of a name', () => {
    let tried = 0
    for (const step of [...RequestStep.options, null, undefined]) {
      for (const certificate of [UNREAD, FINE, NOT_NEEDED, CLOSED]) {
        if (step !== 'closed' && certificate !== CLOSED) continue // ⛔ known to be closed
        for (const lastReadOk of step === undefined ? [false] : [true, false]) {
          for (const neverRead of step === undefined ? [true, false] : [false]) {
            for (const hasAppealCard of step === undefined ? [false] : [true, false]) {
              for (const ownButton of [true, false]) {
                const p = page(step, { certificate, lastReadOk, neverRead, hasAppealCard })
                const why = JSON.stringify({ step, certificate: certificate.notice?.status ?? null, lastReadOk, neverRead, hasAppealCard, ownButton })
                expect(buttons(p, certificate, ownButton), why).toBe(1)
                expect(p.unassigned, why).toBe('hide')
                expect(p.line.kind === 'none' || p.line.kind === 'closed', why).toBe(true)
                tried += 1
              }
            }
          }
        }
      }
    }
    expect(tried).toBe(92)
  })

  it('⭐ completed: ⛔ promise of a name, also after a failed re-read, and then ONE way to call is left', () => {
    expect(page('completed')).toMatchObject({ unassigned: 'hide', pageHelpline: false, contactHelpline: true })
    for (const certificate of [UNREAD, NOT_NEEDED, FINE]) {
      expect(page('completed', { lastReadOk: false, certificate })).toMatchObject({ line: { kind: 'none' }, unassigned: 'hide', pageHelpline: true, contactHelpline: false })
    }
  })

  it('⭐ the first answer on its way ⇒ the contact card waits; it failed and there was ⛔ one before ⇒ ⛔ promise, and ONE way to call', () => {
    expect(page(undefined)).toMatchObject({ unassigned: 'wait', pageHelpline: false, contactHelpline: true })
    expect(page(undefined, { neverRead: true })).toMatchObject({ unassigned: 'hide', pageHelpline: true, contactHelpline: false })
  })

  it('a request that goes on says that nobody is named yet, keeps the contact card’s own button, and ⛔ one of the page’s — also after a failed re-read', () => {
    for (const s of ['received', 'being_checked', 'approved', 'collection_open', 'collection_closed', null] as const) {
      for (const lastReadOk of [true, false]) expect(page(s, { lastReadOk }), String(s)).toMatchObject({ unassigned: 'say', pageHelpline: false, contactHelpline: true })
    }
  })

  it('⭐ the notice says "closed" before the answer does ⇒ the appeal card of the older answer goes; once the answer says it, it is back', () => {
    expect(page(null, { certificate: CLOSED, hasAppealCard: true })).toMatchObject({ notice: true, noticeSaysClosed: true, appealCard: false })
    expect(page('closed', { certificate: CLOSED, hasAppealCard: true })).toMatchObject({ line: { kind: 'closed' }, notice: false, appealCard: true, lineHelpline: false })
  })

  it('AC5 — a refused request: its appeal card, and nothing of the above', () => {
    expect(page(null, { certificate: NOT_NEEDED, hasAppealCard: true })).toEqual({
      line: { kind: 'none' }, lineHelpline: false, notice: true, appealCard: true, noticeSaysClosed: false, pageHelpline: false, unassigned: 'say', contactHelpline: true,
    })
  })
})
