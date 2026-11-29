// Story 3.16 (DL4, I1, I3) — the Aadhaar gate. It runs ON THE PHONE over the captured still, BEFORE anything is sent, and
// is FAIL-CLOSED: a still passes only on POSITIVE evidence that the first eight digits are hidden — the UIDAI masked pattern
// ("XXXX XXXX 1234") read off the still, or (branch (a) only) the app's own blanking of a full number, confirmed by a
// SECOND read of the blanked image. Every QR / barcode and every long run of digits is blanked first; an Aadhaar still with
// no QR found is refused; a read or detection error is its OWN refusal, never "no text".
//
// Shape: a pure orchestrator over INJECTED ports (`ocr`, `detectBarcodes`, `blank`) so every leg can fail in a unit test.
// I3: the OCR text and any barcode payload are used here, in memory, to decide and to blank, and then dropped — the result
// carries counts only, never a digit, and a barcode hit is copied field by field (its payload is never read).

import { boxesToPixels, type DetectedBox, type PixelRect, type Point, type Rotation, type Size } from './box-mapping'

export interface OcrElement {
  readonly text: string
  readonly frame: DetectedBox['frame']
  readonly cornerPoints?: readonly Point[]
}

export interface OcrLine {
  readonly text: string
  readonly elements: readonly OcrElement[]
}

export interface OcrResult {
  /** The coordinate space of every frame below. */
  readonly size: Size
  readonly lines: readonly OcrLine[]
}

export interface BarcodeHit extends DetectedBox {
  readonly kind: 'qr' | 'other'
}

export interface BarcodeResult {
  readonly size: Size
  readonly hits: readonly BarcodeHit[]
}

export interface AadhaarGatePorts<Img> {
  ocr(image: Img): Promise<OcrResult>
  detectBarcodes(image: Img): Promise<BarcodeResult>
  /** Paint every rectangle opaque on a copy of the image, in the decoded image's pixels, and return the copy. */
  blank(image: Img, rects: readonly PixelRect[]): Promise<Img>
}

export interface AadhaarGateGeometry {
  /** The decoded image's size, as `blank` draws on it. */
  readonly decoded: Size
  /** Clockwise rotation from the OCR frame to the decoded image (ML Kit applies EXIF; a decoder may not). */
  readonly ocrRotation: Rotation
  /** Clockwise rotation from the barcode detector's frame to the decoded image. */
  readonly barcodeRotation: Rotation
  readonly mirrored: boolean
}

/** Branch (a): the app may blank a full number itself. Branch (b): only a still showing the masked pattern is accepted. */
export type AadhaarGateBranch = 'blank_full_number' | 'masked_only'

export type AadhaarGateRefusal =
  /** No positive evidence: neither the masked pattern nor (branch (a)) a full number the app could hide. */
  | 'unreadable'
  /** Branch (b): a full number is visible. */
  | 'full_number_visible'
  /** No QR was found — the still cannot be proven to have had it hidden. */
  | 'no_qr'
  /** A read, detection or drawing step failed, or the blanked image did not check out. */
  | 'check_failed'

export interface AadhaarGateStats {
  readonly maskedGroups: number
  readonly fullNumbersBlanked: number
  readonly longRunsBlanked: number
  readonly barcodesBlanked: number
}

export type AadhaarGateResult<Img> =
  | { readonly ok: true; readonly image: Img; readonly evidence: 'masked' | 'blanked'; readonly stats: AadhaarGateStats }
  | { readonly ok: false; readonly reason: AadhaarGateRefusal; readonly stats: AadhaarGateStats | null }

// ── text analysis ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Letters OCR confuses with digits. Used ONLY to find more runs to blank or refuse on — never to pass a still. */
const CONFUSABLE = new Set(['O', 'o', 'D', 'Q', 'I', 'l', '|', 'i', '!', 'Z', 'z', 'S', 's', 'B', 'b', 'G', 'g', 'q'])
const SEPARATOR = /[\s\-–.]/
const MASK_CHAR = '[xX×*]'
const MASKED = new RegExp(`${MASK_CHAR}{4}[\\s\\-\\u2013.]*${MASK_CHAR}{4}[\\s\\-\\u2013.]*([0-9]{4})(?![0-9])`)

const isDigit = (c: string) => c >= '0' && c <= '9'

/** The element's characters with separators dropped, or null when it is not digit-like (all digits or confusables, and at
 *  least half of them real digits). Leading / trailing punctuation such as "No.:" is NOT stripped — such an element is not
 *  digit-like and ends a run. */
function digitLike(text: string): string | null {
  let core = ''
  for (const c of text) if (!SEPARATOR.test(c)) core += c
  if (core.length === 0) return null
  let real = 0
  for (const c of core) {
    if (isDigit(c)) real += 1
    else if (!CONFUSABLE.has(c)) return null
  }
  return real * 2 >= core.length ? core : null
}

interface Run {
  readonly elements: readonly OcrElement[]
  readonly cores: readonly string[]
  readonly length: number
}

function runsOf(line: OcrLine): Run[] {
  const runs: Run[] = []
  let els: OcrElement[] = []
  let cores: string[] = []
  const flush = () => {
    if (els.length > 0) runs.push({ elements: els, cores, length: cores.reduce((n, c) => n + c.length, 0) })
    els = []
    cores = []
  }
  for (const e of line.elements) {
    const core = digitLike(e.text)
    if (core === null) flush()
    else {
      els.push(e)
      cores.push(core)
    }
  }
  flush()
  return runs
}

const allDigits = (s: string) => s.length > 0 && [...s].every(isDigit)

function quadOf(e: OcrElement): readonly Point[] {
  if (e.cornerPoints !== undefined && e.cornerPoints.length === 4) return e.cornerPoints
  const f = e.frame
  return [
    { x: f.x, y: f.y },
    { x: f.x + f.width, y: f.y },
    { x: f.x + f.width, y: f.y + f.height },
    { x: f.x, y: f.y + f.height },
  ]
}

const lerp = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

/** The left part of an element, up to fraction `t` of its width (corner order: top-left, top-right, bottom-right, bottom-left). */
function leftPart(e: OcrElement, t: number): DetectedBox {
  const [tl, tr, br, bl] = quadOf(e) as [Point, Point, Point, Point]
  const pts = [tl, lerp(tl, tr, t), lerp(bl, br, t), bl]
  const xs = pts.map((p) => p.x)
  const ys = pts.map((p) => p.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { frame: { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }, cornerPoints: pts }
}

const asBox = (e: OcrElement): DetectedBox => ({
  frame: e.frame,
  ...(e.cornerPoints !== undefined ? { cornerPoints: e.cornerPoints } : {}),
})

interface TextPlan {
  readonly maskedLast4: string[]
  readonly fullNumberLast4: string[]
  readonly blanks: DetectedBox[]
  readonly fullNumbers: number
  readonly longRuns: number
}

/** Which boxes to blank, and what positive evidence exists. `allowFullBlank` is branch (a). */
function planText(ocr: OcrResult, allowFullBlank: boolean): TextPlan {
  const maskedLast4: string[] = []
  const fullNumberLast4: string[] = []
  const blanks: DetectedBox[] = []
  let fullNumbers = 0
  let longRuns = 0
  for (const line of ocr.lines) {
    const m = MASKED.exec(line.text)
    if (m !== null && m[1] !== undefined) maskedLast4.push(m[1])
    for (const run of runsOf(line)) {
      if (run.length < 8) continue
      const exact12 = run.length === 12 && run.cores.every(allDigits)
      if (exact12) fullNumbers += 1
      if (exact12 && allowFullBlank) {
        const last = run.elements[run.elements.length - 1]!
        const lastCore = run.cores[run.cores.length - 1]!
        if (lastCore.length === 4) {
          // The usual "dddd dddd dddd": hide every element but the last.
          for (const e of run.elements.slice(0, -1)) blanks.push(asBox(e))
          fullNumberLast4.push(lastCore)
        } else {
          // The digits run together inside one element: hide the elements before it, and the part of it before its
          // last four digits (by character position, with a margin; the second read checks the four are intact).
          for (const e of run.elements.slice(0, -1)) blanks.push(asBox(e))
          const keep = 4
          const before = lastCore.length - keep
          if (before > 0) {
            let seen = 0
            let cut = 0
            const chars = [...last.text]
            for (let i = 0; i < chars.length; i += 1) {
              if (!SEPARATOR.test(chars[i]!)) seen += 1
              if (seen === before) {
                cut = i + 1
                break
              }
            }
            blanks.push(leftPart(last, Math.min(1, (cut + 0.35) / chars.length)))
          }
          fullNumberLast4.push(lastCore.slice(-keep))
        }
      } else if (!exact12) {
        // 8–11 or 13+ digit-like characters (a VID, a number half-read, a run with a confusable): hide all of it.
        longRuns += 1
        for (const e of run.elements) blanks.push(asBox(e))
      }
    }
  }
  return { maskedLast4, fullNumberLast4, blanks, fullNumbers, longRuns }
}

/** The second read: ⛔ digit-like run of 8 or more anywhere, and every kept group of four still there, alone in its run. */
function verifyBlanked(ocr: OcrResult, keptLast4: readonly string[], maskedLast4: readonly string[]): boolean {
  const lone4 = new Set<string>()
  const masked = new Set<string>()
  for (const line of ocr.lines) {
    const m = MASKED.exec(line.text)
    if (m !== null && m[1] !== undefined) masked.add(m[1])
    for (const run of runsOf(line)) {
      if (run.length >= 8) return false
      if (run.length === 4 && run.cores.length === 1 && allDigits(run.cores[0]!)) lone4.add(run.cores[0]!)
    }
  }
  for (const k of keptLast4) if (!lone4.has(k) && !masked.has(k)) return false
  for (const k of maskedLast4) if (!masked.has(k)) return false
  return true
}

// ── the gate ─────────────────────────────────────────────────────────────────────────────────────────────────────────────

const TEXT_PADDING_OF_HEIGHT = 0.25
const BARCODE_PADDING_OF_SIDE = 0.08

function paddingFor(boxes: readonly DetectedBox[], share: number, scale: number): number {
  const sides = boxes.map((b) => Math.min(b.frame.width, b.frame.height))
  return sides.length === 0 ? 0 : Math.ceil(Math.max(...sides) * share * scale)
}

function scaleOf(frame: Size, decoded: Size, rotation: Rotation): number {
  const quarter = rotation === 90 || rotation === 270
  const w = quarter ? frame.height : frame.width
  return w > 0 ? decoded.width / w : 1
}

export async function runAadhaarGate<Img>(
  image: Img,
  ports: AadhaarGatePorts<Img>,
  geometry: AadhaarGateGeometry,
  branch: AadhaarGateBranch,
): Promise<AadhaarGateResult<Img>> {
  let ocr: OcrResult
  let codes: BarcodeResult
  try {
    ocr = await ports.ocr(image)
    codes = await ports.detectBarcodes(image)
  } catch {
    return { ok: false, reason: 'check_failed', stats: null }
  }
  // I3: copy the boxes field by field — whatever else a detector returned (its payload) is never read.
  const hits = codes.hits.map((h) => ({
    kind: h.kind,
    frame: { x: h.frame.x, y: h.frame.y, width: h.frame.width, height: h.frame.height },
    ...(h.cornerPoints !== undefined ? { cornerPoints: h.cornerPoints.map((p) => ({ x: p.x, y: p.y })) } : {}),
  }))
  const plan = planText(ocr, branch === 'blank_full_number')
  const stats: AadhaarGateStats = {
    maskedGroups: plan.maskedLast4.length,
    fullNumbersBlanked: branch === 'blank_full_number' ? plan.fullNumberLast4.length : 0,
    longRunsBlanked: plan.longRuns,
    barcodesBlanked: hits.length,
  }
  if (branch === 'masked_only' && plan.fullNumbers > 0) return { ok: false, reason: 'full_number_visible', stats }
  const evidence = plan.maskedLast4.length > 0 ? 'masked' : plan.fullNumberLast4.length > 0 ? 'blanked' : null
  if (evidence === null) return { ok: false, reason: 'unreadable', stats }
  if (!hits.some((h) => h.kind === 'qr')) return { ok: false, reason: 'no_qr', stats }

  const textScale = scaleOf(ocr.size, geometry.decoded, geometry.ocrRotation)
  const codeScale = scaleOf(codes.size, geometry.decoded, geometry.barcodeRotation)
  const rects = [
    ...boxesToPixels(plan.blanks, {
      frame: ocr.size,
      decoded: geometry.decoded,
      rotation: geometry.ocrRotation,
      mirrored: geometry.mirrored,
      padding: paddingFor(plan.blanks, TEXT_PADDING_OF_HEIGHT, textScale),
    }),
    ...boxesToPixels(hits, {
      frame: codes.size,
      decoded: geometry.decoded,
      rotation: geometry.barcodeRotation,
      mirrored: geometry.mirrored,
      padding: paddingFor(hits, BARCODE_PADDING_OF_SIDE, codeScale),
    }),
  ]
  let blanked: Img
  let second: OcrResult
  let secondCodes: BarcodeResult
  try {
    blanked = await ports.blank(image, rects)
    second = await ports.ocr(blanked)
    secondCodes = await ports.detectBarcodes(blanked)
  } catch {
    return { ok: false, reason: 'check_failed', stats }
  }
  if (secondCodes.hits.length > 0) return { ok: false, reason: 'check_failed', stats }
  if (!verifyBlanked(second, plan.fullNumberLast4, plan.maskedLast4)) return { ok: false, reason: 'check_failed', stats }
  return { ok: true, image: blanked, evidence, stats }
}
