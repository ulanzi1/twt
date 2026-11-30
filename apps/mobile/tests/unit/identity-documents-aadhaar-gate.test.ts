// Story 3.16 (DL4, AC 4, I3) — the Aadhaar gate over INJECTED fake ports and fixtures of recognised text and barcode boxes
// (never images). Every leg names the mutant it is red on. Numbers here are invented and begin with 0 or 1 (no real
// Aadhaar number does).

import { describe, expect, it, vi } from 'vitest'

import {
  runAadhaarGate,
  type AadhaarGateGeometry,
  type AadhaarGatePorts,
  type BarcodeResult,
  type OcrLine,
  type OcrResult,
} from '../../components/identity-documents/aadhaar-gate'
import type { PixelRect } from '../../components/identity-documents/box-mapping'

type Img = { readonly id: string }
const SIZE = { width: 2000, height: 1500 }
const GEOMETRY: AadhaarGateGeometry = { decoded: SIZE, ocrRotation: 0, barcodeRotation: 0, mirrored: false }

/** A line of words laid left to right at height y, each word 40 px tall, 22 px a character. */
function line(y: number, ...words: string[]): OcrLine {
  let x = 100
  const elements = words.map((text) => {
    const e = { text, frame: { x, y, width: text.length * 22, height: 40 } }
    x += text.length * 22 + 20
    return e
  })
  return { text: words.join(' '), elements }
}

const ocr = (...lines: OcrLine[]): OcrResult => ({ size: SIZE, lines })
const QR_BOX = { x: 1500, y: 400, width: 300, height: 300 }
const qr = (extra: Record<string, unknown> = {}): BarcodeResult => ({
  size: SIZE,
  hits: [{ kind: 'qr', frame: QR_BOX, ...extra } as BarcodeResult['hits'][number]],
})
const NO_CODES: BarcodeResult = { size: SIZE, hits: [] }

const NAME = line(200, 'Sunita', 'Devi', 'Namuna')
const DOB = line(260, 'DOB:', '18/01/1980')

interface Script {
  first: OcrResult
  second?: OcrResult
  codes?: BarcodeResult
  secondCodes?: BarcodeResult
  ocrThrows?: 'first' | 'second'
  codesThrow?: boolean
}

function ports(s: Script) {
  const img: Img = { id: 'still' }
  const out: Img = { id: 'blanked' }
  const ocrFn = vi.fn(async (i: Img) => {
    if (i === img) {
      if (s.ocrThrows === 'first') throw new Error('ml kit failed')
      return s.first
    }
    if (s.ocrThrows === 'second') throw new Error('ml kit failed')
    return s.second ?? ocr(NAME, DOB, line(900, '7977'))
  })
  const codesFn = vi.fn(async (i: Img) => {
    if (s.codesThrow === true) throw new Error('detector failed')
    return i === img ? (s.codes ?? qr()) : (s.secondCodes ?? NO_CODES)
  })
  const blank = vi.fn<(i: Img, rects: readonly PixelRect[]) => Promise<Img>>(async () => out)
  const discard = vi.fn<(i: Img) => Promise<void>>(async () => undefined)
  const p: AadhaarGatePorts<Img> = { ocr: ocrFn, detectBarcodes: codesFn, blank, discard }
  return { img, out, p, ocrFn, codesFn, blank, discard }
}

const FULL = line(900, '0063', '5263', '7977')
const MASKED = line(900, 'XXXX', 'XXXX', '7977')

describe('runAadhaarGate — branch (b), masked only', () => {
  it('the masked pattern passes, the QR is blanked, and the BLANKED image is returned', async () => {
    const t = ports({ first: ocr(NAME, DOB, MASKED), second: ocr(NAME, DOB, MASKED) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')
    expect(r).toMatchObject({ ok: true, evidence: 'masked' })
    expect(r.ok && r.image).toBe(t.out)
    // mutant "QR box dropped before blank": the spy sees the QR's rectangle (padded 8 % of its side).
    const rects = t.blank.mock.calls[0]![1]
    expect(rects).toContainEqual({ x: 1476, y: 376, width: 348, height: 348 })
  })

  it('a full number only is refused as visible', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: false, reason: 'full_number_visible' })
    expect(t.blank).not.toHaveBeenCalled()
  })

  it('the masked pattern beside a full number elsewhere is refused', async () => {
    const t = ports({ first: ocr(MASKED, line(1200, '0063', '5263', '7977')) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: false, reason: 'full_number_visible' })
  })
})

describe('runAadhaarGate — branch (a), the app blanks a full number', () => {
  it('blanks the first eight digits, keeps the last four, and verifies with a SECOND read', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
    expect(r).toMatchObject({ ok: true, evidence: 'blanked', stats: { fullNumbersBlanked: 1 } })
    expect(t.ocrFn).toHaveBeenCalledTimes(2)
    expect(t.ocrFn.mock.calls[1]![0]).toBe(t.out)
    const rects = t.blank.mock.calls[0]![1]
    // "0063" at x 100..188 and "5263" at 208..296, padded 10 px (25 % of 40): both hidden; "7977" (316..404) is not.
    expect(rects).toContainEqual({ x: 90, y: 890, width: 108, height: 60 })
    expect(rects).toContainEqual({ x: 198, y: 890, width: 108, height: 60 })
    expect(rects.some((r) => r.x <= 316 + 10 && r.x + r.width > 330 && r.y < 940 && r.y + r.height > 900)).toBe(false)
  })

  it('a full number LEFT after blanking is refused — the fake reads a different fixture the second time (mutant: second pass skipped)', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL), second: ocr(NAME, line(900, '0063', '5263', '7977')) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')).toMatchObject({ ok: false, reason: 'check_failed' })
    expect(t.ocrFn).toHaveBeenCalledTimes(2)
  })

  it('a second read that lost the last four digits is refused (the kept group must be intact)', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL), second: ocr(NAME, DOB) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')).toMatchObject({ ok: false, reason: 'check_failed' })
  })

  it('twelve digits run together in one word: only the part before the last four is blanked', async () => {
    const t = ports({ first: ocr(line(900, '006352637977')) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
    expect(r.ok).toBe(true)
    const word = t.blank.mock.calls[0]![1][0]!
    // the word spans 100..364; 8 of 12 characters (+0.35 of one) ≈ 0.69 → right edge ≈ 282 plus padding 10
    expect(word.x).toBe(90)
    expect(word.x + word.width).toBeGreaterThan(270)
    expect(word.x + word.width).toBeLessThan(300)
  })

  it('a still with neither the masked pattern nor a full number is refused even in branch (a)', async () => {
    const t = ports({ first: ocr(NAME, DOB) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')).toMatchObject({ ok: false, reason: 'unreadable' })
  })
})

describe('runAadhaarGate — runs are read character by character across words (spike run 1, 2026-11-30)', () => {
  // ML Kit read a PVC card's VID as "VID:0161 | 6203 | 7032 | 4424": the label glued to the first group. Read word by
  // word, "VID:0161" is not a number, so the last three groups looked like a 12-digit Aadhaar number — the gate then
  // hid only two groups of the VID and left "0161" and "4424" visible.
  const gluedVid = line(1000, 'VID:0161', '6203', '7032', '4424')

  it('a VID whose label is glued to its first group is ONE 16-digit run, hidden whole — never a full number', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL, gluedVid) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
    expect(r).toMatchObject({ ok: true, stats: { fullNumbersBlanked: 1, longRunsBlanked: 1 } })
    const rects = t.blank.mock.calls[0]![1].filter((x) => x.y === 990)
    // all four words of the VID line, the glued label included
    expect(rects).toHaveLength(4)
    expect(rects[0]).toMatchObject({ x: 90 })
  })

  it('branch (b): the glued VID is not mistaken for a visible full number', async () => {
    const t = ports({ first: ocr(MASKED, gluedVid), second: ocr(MASKED) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: true, stats: { longRunsBlanked: 1 } })
  })

  it('a label glued to a full number ("No:0063 5263 7977") hides that word whole and keeps the last four', async () => {
    const t = ports({ first: ocr(line(900, 'No:0063', '5263', '7977')) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
    expect(r).toMatchObject({ ok: true, stats: { fullNumbersBlanked: 1 } })
    const rects = t.blank.mock.calls[0]![1].filter((x) => x.y === 890)
    expect(rects).toHaveLength(2)
    expect(rects.every((x) => x.x + x.width < 100 + 7 * 22 + 20 + 4 * 22 + 20)).toBe(true)
  })

  it('"DOB" (three confusable letters) and a date are never runs of eight', async () => {
    const t = ports({ first: ocr(MASKED, line(300, 'DOB:', '17/08/1991'), line(340, 'DOB', 'BOSS')), second: ocr(MASKED) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: true, stats: { longRunsBlanked: 0 } })
  })
})

describe('runAadhaarGate — fail-closed in both branches', () => {
  for (const branch of ['masked_only', 'blank_full_number'] as const) {
    it(`${branch}: no text is refused as unreadable (mutant: the pass made unconditional)`, async () => {
      const t = ports({ first: ocr() })
      expect(await runAadhaarGate(t.img, t.p, GEOMETRY, branch)).toMatchObject({ ok: false, reason: 'unreadable' })
      expect(t.blank).not.toHaveBeenCalled()
    })

    it(`${branch}: an OCR error is its OWN refusal, never "no text" (mutant: caught and turned into no text)`, async () => {
      const t = ports({ first: ocr(MASKED), ocrThrows: 'first' })
      expect(await runAadhaarGate(t.img, t.p, GEOMETRY, branch)).toMatchObject({ ok: false, reason: 'check_failed' })
    })

    it(`${branch}: an OCR error on the second read refuses`, async () => {
      const t = ports({ first: ocr(MASKED), ocrThrows: 'second' })
      expect(await runAadhaarGate(t.img, t.p, GEOMETRY, branch)).toMatchObject({ ok: false, reason: 'check_failed' })
    })

    it(`${branch}: a barcode detector error refuses`, async () => {
      const t = ports({ first: ocr(MASKED), codesThrow: true })
      expect(await runAadhaarGate(t.img, t.p, GEOMETRY, branch)).toMatchObject({ ok: false, reason: 'check_failed' })
    })

    it(`${branch}: no QR on an Aadhaar is refused (mutant: the no-QR refusal removed)`, async () => {
      const t = ports({ first: ocr(MASKED), codes: NO_CODES })
      expect(await runAadhaarGate(t.img, t.p, GEOMETRY, branch)).toMatchObject({ ok: false, reason: 'no_qr' })
      expect(t.blank).not.toHaveBeenCalled()
    })

    it(`${branch}: a QR still found on the blanked image refuses`, async () => {
      const t = ports({ first: ocr(MASKED), second: ocr(MASKED), secondCodes: qr() })
      expect(await runAadhaarGate(t.img, t.p, GEOMETRY, branch)).toMatchObject({ ok: false, reason: 'check_failed' })
    })

    it(`${branch}: a 16-digit VID is blanked whole, and must be gone on the second read`, async () => {
      const vid = line(1000, 'VID', ':', '0097', '9331', '6114', '0894')
      const t = ports({ first: ocr(MASKED, vid), second: ocr(MASKED) })
      const r = await runAadhaarGate(t.img, t.p, GEOMETRY, branch)
      expect(r).toMatchObject({ ok: true, stats: { longRunsBlanked: 1 } })
      const rects = t.blank.mock.calls[0]![1]
      expect(rects.filter((x) => x.y === 990)).toHaveLength(4)
      const left = ports({ first: ocr(MASKED, vid), second: ocr(MASKED, vid) })
      expect(await runAadhaarGate(left.img, left.p, GEOMETRY, branch)).toMatchObject({ ok: false, reason: 'check_failed' })
    })

    it(`${branch}: a run with a confusable letter ("O" for 0) is still treated as digits and blanked`, async () => {
      const t = ports({ first: ocr(MASKED, line(1100, '0O63', '5263', '79')), second: ocr(MASKED) })
      const r = await runAadhaarGate(t.img, t.p, GEOMETRY, branch)
      expect(r).toMatchObject({ ok: true, stats: { longRunsBlanked: 1 } })
    })
  }

  it('I3: a barcode payload holding twelve digits is nowhere in the result', async () => {
    const payload = '<uid="012345678901">'
    const t = ports({ first: ocr(MASKED), second: ocr(MASKED), codes: qr({ data: payload, raw: payload, value: payload }) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')
    expect(r.ok).toBe(true)
    expect(JSON.stringify(r)).not.toContain('012345678901')
    expect(JSON.stringify(t.blank.mock.calls)).not.toContain('012345678901')
  })

  it('I3: the result carries counts only — no digit of the number', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
    const text = JSON.stringify(r)
    for (const g of ['0063', '5263', '7977']) expect(text).not.toContain(g)
  })
})

// ── Code review R2 — a blanked copy that FAILED its check is deleted, ⛔ left in the cache ────────────────────────────────────

describe('runAadhaarGate — the blanked copy of a refused still is discarded (R2)', () => {
  const REFUSED_AFTER_BLANK: [string, Script][] = [
    ['the second read throws', { first: ocr(NAME, DOB, FULL), ocrThrows: 'second' }],
    ['a barcode survives the blanking', { first: ocr(NAME, DOB, FULL), secondCodes: qr() }],
    ['a run of eight digits survives the blanking', { first: ocr(NAME, DOB, FULL), second: ocr(NAME, DOB, line(900, '0063', '5263', '7977')) }],
    ['the kept four are gone from the second read', { first: ocr(NAME, DOB, FULL), second: ocr(NAME, DOB) }],
  ]
  for (const [label, script] of REFUSED_AFTER_BLANK) {
    it(`${label} → refused \`check_failed\`, and the blanked copy is discarded exactly once`, async () => {
      const t = ports(script)
      const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
      expect(r).toMatchObject({ ok: false, reason: 'check_failed' })
      expect(t.blank).toHaveBeenCalledTimes(1)
      expect(t.discard).toHaveBeenCalledTimes(1)
      expect(t.discard).toHaveBeenCalledWith(t.out) // the BLANKED copy — never the raw still
    })
  }

  it('a pass keeps the blanked copy (it is the image the person sees and sends): nothing is discarded', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
    expect(r).toMatchObject({ ok: true, evidence: 'blanked' })
    expect(t.discard).not.toHaveBeenCalled()
  })

  it('a refusal BEFORE the blank has no copy to discard (no QR, nothing readable, a failed first read)', async () => {
    for (const script of [{ first: ocr(NAME, DOB, FULL), codes: NO_CODES }, { first: ocr(NAME, DOB) }, { first: ocr(NAME), ocrThrows: 'first' as const }]) {
      const t = ports(script)
      expect((await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')).ok).toBe(false)
      expect(t.blank).not.toHaveBeenCalled()
      expect(t.discard).not.toHaveBeenCalled()
    }
  })

  it('a `blank` that itself throws wrote nothing to discard; and a `discard` that throws never changes the refusal', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL) })
    t.blank.mockRejectedValueOnce(new Error('canvas failed'))
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')).toMatchObject({ ok: false, reason: 'check_failed' })
    expect(t.discard).not.toHaveBeenCalled()
    const u = ports({ first: ocr(NAME, DOB, FULL), secondCodes: qr() })
    u.discard.mockRejectedValueOnce(new Error('file is gone'))
    expect(await runAadhaarGate(u.img, u.p, GEOMETRY, 'blank_full_number')).toMatchObject({ ok: false, reason: 'check_failed' })
    expect(u.discard).toHaveBeenCalledTimes(1)
  })
})

// ── Code review R12 — separators and rows ────────────────────────────────────────────────────────────────────────────────

describe('runAadhaarGate — a number the OCR printed with odd separators or in rows (R12)', () => {
  const NBSP = String.fromCharCode(0xa0)
  const EM_DASH = String.fromCharCode(0x2014)
  const MINUS = String.fromCharCode(0x2212)
  const MIDDLE_DOT = String.fromCharCode(0xb7)
  const THIN = String.fromCharCode(0x2009)
  const BULLET = String.fromCharCode(0x2022)
  const HYPHENATION_POINT = String.fromCharCode(0x2027)
  const BULLET_OPERATOR = String.fromCharCode(0x2219)
  const DOT_OPERATOR = String.fromCharCode(0x22c5)
  const NB_HYPHEN = String.fromCharCode(0x2011)
  /** Does any rectangle cover the point? (the digits' centres — code review R44: the legs say WHERE the blanking landed.) */
  const covers = (rects: readonly PixelRect[], x: number, y: number): boolean =>
    rects.some((r) => x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height)

  for (const [label, sep] of [
    ['a bullet', BULLET],
    ['a hyphenation point', HYPHENATION_POINT],
    ['a bullet operator', BULLET_OPERATOR],
    ['a dot operator', DOT_OPERATOR],
    ['a no-break space', NBSP],
    ['an em dash', EM_DASH],
    ['a minus sign', MINUS],
    ['a middle dot', MIDDLE_DOT],
    ['a thin space', THIN],
  ] as const) {
    it(`${label} between the groups is still ONE number: it is found, blanked, and the second read passes`, async () => {
      const spaced = line(900, `0063${sep}5263${sep}7977`)
      const t = ports({ first: ocr(NAME, DOB, spaced), second: ocr(NAME, DOB, line(900, '7977')) })
      const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
      expect(r).toMatchObject({ ok: true, evidence: 'blanked' })
      expect(t.blank).toHaveBeenCalledTimes(1)
      // WHERE it landed (code review R44): the first eight digits are covered, the kept last four are not — the element is 14
      // characters at 22 px from x = 100, so the first digit's centre is x = 111 and the last digit's is x = 397; the row is y 900-940.
      const rects = t.blank.mock.calls[0]![1]
      expect(covers(rects, 111, 920), 'the first digit is covered').toBe(true)
      expect(covers(rects, 397, 920), 'the last four are kept').toBe(false)
    })
  }

  it('⭐ R35 — a number with BULLETS, beside a masked-looking line, is a FULL number: refused in masked_only (⛔ passed on the masked line’s word)', async () => {
    const t = ports({ first: ocr(NAME, MASKED, line(1000, `0063${BULLET}5263${BULLET}7977`)) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: false, reason: 'full_number_visible' })
  })

  for (const [label, sep] of [
    ['a middle dot', MIDDLE_DOT],
    ['an em dash', EM_DASH],
    ['a minus sign', MINUS],
    ['a non-breaking hyphen', NB_HYPHEN],
    ['a bullet', BULLET],
  ] as const) {
    it(`⭐ R35 — a MASKED line with ${label} between its groups is still masked evidence (⛔ a false refusal: the pattern and the digit runs share one separator set)`, async () => {
      const maskedLine = line(900, `XXXX${sep}XXXX${sep}7977`)
      const t = ports({ first: ocr(NAME, DOB, maskedLine), second: ocr(NAME, DOB, maskedLine) })
      expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: true, evidence: 'masked' })
    })
  }

  it('masked_only: the same number with a no-break space is seen as a FULL number and refused (⛔ three harmless 4-digit words)', async () => {
    const t = ports({ first: ocr(NAME, DOB, line(900, `0063${NBSP}5263${NBSP}7977`)) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: false, reason: 'full_number_visible' })
  })

  it('⭐ R35 — rows with one OCR look-alike ("S263") are still rows: refused `unreadable`; the refusal reports NOTHING blanked (⛔ stats for work that never happened)', async () => {
    const t = ports({ first: ocr(NAME, MASKED, line(1000, '0063'), line(1060, 'S263'), line(1120, '7977')) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')
    expect(r).toMatchObject({ ok: false, reason: 'unreadable' })
    expect(r.ok ? null : r.stats).toMatchObject({ fullNumbersBlanked: 0, longRunsBlanked: 0, barcodesBlanked: 0 })
    expect(t.blank).not.toHaveBeenCalled()
  })

  it('control — a slash is NOT a separator: the date of birth is still readable and never merged into a number', async () => {
    const t = ports({ first: ocr(NAME, DOB, MASKED), second: ocr(NAME, DOB, MASKED) })
    const r = await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')
    expect(r).toMatchObject({ ok: true, evidence: 'masked' })
    const rects = t.blank.mock.calls[0]![1]
    expect(rects.every((rect) => rect.y < 250 || rect.y > 300)).toBe(true) // nothing drawn over the DOB row (y 260)
  })

  it('three groups of four in ROWS, beside a masked-looking line, are refused `unreadable` — ⛔ passed on the masked line’s word; nothing is blanked', async () => {
    const t = ports({ first: ocr(NAME, MASKED, line(1000, '0063'), line(1060, '5263'), line(1120, '7977')) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')).toMatchObject({ ok: false, reason: 'unreadable' })
    expect(t.blank).not.toHaveBeenCalled()
  })

  it('control — a four-digit line beside a SIX-digit line (a helpline, a PIN code) is not a number: the still passes', async () => {
    const t = ports({ first: ocr(NAME, DOB, MASKED, line(1000, '1947'), line(1060, '800001')), second: ocr(NAME, DOB, MASKED, line(1000, '1947'), line(1060, '800001')) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'masked_only')).toMatchObject({ ok: true, evidence: 'masked' })
  })

  it('the SECOND read is as strict: groups that reappear in rows after the blanking fail the check, and the blanked copy is discarded', async () => {
    const t = ports({ first: ocr(NAME, DOB, FULL), second: ocr(NAME, DOB, line(900, '7977'), line(960, '0063'), line(1020, '5263')) })
    expect(await runAadhaarGate(t.img, t.p, GEOMETRY, 'blank_full_number')).toMatchObject({ ok: false, reason: 'check_failed' })
    expect(t.discard).toHaveBeenCalledTimes(1)
  })
})
