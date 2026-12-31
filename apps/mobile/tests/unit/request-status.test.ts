// Story 6.44 (AC2 to AC4; DL6, DL7) — what stands on top of a family's request page, the pure rule: from the server's step, whether its last read succeeded, and the
// certificate reading.

import { RequestStep } from '@twt/contracts'
import { t } from '@twt/i18n'
import { describe, expect, it } from 'vitest'

import type { CertificateNoticeView } from '../../lib/death-certificate-view'
import { type CertificateReading, requestStatusView } from '../../lib/request-status'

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
