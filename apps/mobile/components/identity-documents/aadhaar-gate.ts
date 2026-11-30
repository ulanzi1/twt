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
  /**
   * Delete the copy `blank` returned (code review R2). A blanked copy is WRITTEN before it is checked; when the check then
   * refuses it, nothing else holds a reference to it — and it is the copy most likely to still show digits. REQUIRED, ⛔ optional:
   * an `Img` that owns a file must say how to remove it. Best effort: a failure here never changes the refusal.
   */
  discard(image: Img): Promise<void> | void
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
const TIMES = String.fromCharCode(0x00d7)
/**
 * What may sit BETWEEN the digits of one number (code review R12, R35): a space (any Unicode space — a no-break space, a thin space),
 * a hyphen or any dash variant, a dot, a middle dot, a bullet or a hyphenation point (OCR reads printed gaps as any of them).
 * Numeric code points, ⛔ escapes. ⛔ A slash or a comma: "18/01/1980" is a date the staff must be able to read, and merging it would
 * blank it. A wider set only MERGES runs — more is blanked or refused, never less. The masked-line pattern below is built FROM this
 * set, so the two cannot disagree (R35: "XXXX·XXXX·1234" gave no masked evidence while the digit runs already merged across "·").
 */
const SEPARATOR_CODES: ReadonlySet<number> = new Set([
  0x09, 0x20, 0x2d, 0x2e, 0xa0, 0xb7, 0x2007, 0x2009, 0x202f, 0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015, 0x2212, 0x2022, 0x2027, 0x2219,
  0x22c5,
])
const isSeparator = (c: string) => SEPARATOR_CODES.has(c.codePointAt(0) ?? -1) || /\s/.test(c)
// The separators as a character-class body, built from the SAME set (escaping the four characters a class treats specially).
const SEPARATOR_CLASS = [...SEPARATOR_CODES]
  .map((code) => String.fromCodePoint(code))
  .map((c) => (c === '-' || c === '\\' || c === ']' || c === '^' ? `\\${c}` : c))
  .join('')
const MASKED = new RegExp(`[xX${TIMES}*]{4}[\\s${SEPARATOR_CLASS}]*[xX${TIMES}*]{4}[\\s${SEPARATOR_CLASS}]*([0-9]{4})(?![0-9])`)

const isDigit = (c: string) => c >= '0' && c <= '9'
const isDigitLike = (c: string) => isDigit(c) || CONFUSABLE.has(c)

/** Where one digit-like character of a run sits: which element, and its index in that element's text. */
interface Pos {
  readonly element: number
  readonly index: number
}

interface Run {
  /** The run's digit-like characters, separators dropped (confusables kept as read). */
  readonly chars: string
  readonly positions: readonly Pos[]
  readonly length: number
}

/**
 * The runs of digit-like characters in a line, read CHARACTER BY CHARACTER across its words: a run may start or end inside
 * a word ("VID:0161 6203 …" — the label glued to the first group must not cut a 16-digit VID into a 12-digit "number").
 * Separators (space, dash, dot) may sit between digits; any other character ends the run. A run counts only when at least
 * half of it is real digits (so a word such as "DOB" is not a number).
 */
function runsOf(line: OcrLine): Run[] {
  const stream: { c: string; pos: Pos | null }[] = []
  line.elements.forEach((e, element) => {
    if (element > 0) stream.push({ c: ' ', pos: null })
    let index = 0
    for (const c of e.text) {
      stream.push({ c, pos: { element, index } })
      index += 1
    }
  })
  const runs: Run[] = []
  let chars = ''
  let positions: Pos[] = []
  const flush = () => {
    const real = [...chars].filter(isDigit).length
    if (chars.length > 0 && real * 2 >= chars.length) runs.push({ chars, positions, length: chars.length })
    chars = ''
    positions = []
  }
  for (const s of stream) {
    if (isDigitLike(s.c) && s.pos !== null) {
      chars += s.c
      positions.push(s.pos)
    } else if (!isSeparator(s.c)) flush()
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

/** Every element a run touches, in order. */
const elementsOf = (run: Run) => [...new Set(run.positions.map((p) => p.element))]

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
      const exact12 = run.length === 12 && allDigits(run.chars)
      if (exact12) fullNumbers += 1
      if (exact12 && allowFullBlank) {
        // Hide digits 1–8, keep 9–12: every element before the one holding the 8th digit goes whole; that element goes
        // whole too when the 9th digit is in the next one, else only its part up to the 8th digit (by character position,
        // with a margin — the second read checks the four kept digits are intact).
        const eighth = run.positions[7]!
        const ninth = run.positions[8]!
        for (const i of elementsOf(run)) if (i < eighth.element) blanks.push(asBox(line.elements[i]!))
        const holder = line.elements[eighth.element]!
        if (ninth.element !== eighth.element) blanks.push(asBox(holder))
        else blanks.push(leftPart(holder, Math.min(1, (eighth.index + 1.35) / [...holder.text].length)))
        fullNumberLast4.push(run.chars.slice(8))
      } else if (!exact12) {
        // 8–11 or 13+ digit-like characters (a VID, a number half-read, a run with a confusable): hide every word it touches.
        longRuns += 1
        for (const i of elementsOf(run)) blanks.push(asBox(line.elements[i]!))
      }
    }
  }
  return { maskedLast4, fullNumberLast4, blanks, fullNumbers, longRuns }
}

/**
 * A number the OCR returned in ROWS (code review R12): two or more CONSECUTIVE lines that are each exactly one group of four real
 * digits ("0063" / "5263" / "7977" one under another). `runsOf` reads one line at a time, so it never sees them as one number —
 * and a masked-looking line elsewhere could then supply the positive evidence while this stays visible. It is used ONLY to refuse
 * (and to fail the second read) — never to pass a still, never to choose what to blank. Deliberately NARROW: a line of four
 * digits beside a line of six (a helpline, a PIN code) is not a number, and refusing it would add retakes nobody measured.
 */
function digitRowsFormLongRun(ocr: OcrResult): boolean {
  let rows = 0
  for (const line of ocr.lines) {
    const kept = [...line.text].filter((c) => !isSeparator(c))
    // Four digit-LIKE characters, at least two of them real digits (code review R35): "S263" / "OO63" are a group of four the OCR
    // misread — `runsOf` already tolerates look-alikes, so a row detector that did not would reset on the one misread row.
    if (kept.length === 4 && kept.every(isDigitLike) && kept.filter(isDigit).length >= 2) {
      rows += 1
      if (rows >= 2) return true
    } else rows = 0
  }
  return false
}

/** The second read: no digit-like run of 8 or more anywhere, and every kept group of four still there, alone in its run. */
function verifyBlanked(ocr: OcrResult, keptLast4: readonly string[], maskedLast4: readonly string[]): boolean {
  if (digitRowsFormLongRun(ocr)) return false
  const lone4 = new Set<string>()
  const masked = new Set<string>()
  for (const line of ocr.lines) {
    const m = MASKED.exec(line.text)
    if (m !== null && m[1] !== undefined) masked.add(m[1])
    for (const run of runsOf(line)) {
      if (run.length >= 8) return false
      if (run.length === 4 && allDigits(run.chars)) lone4.add(run.chars)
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
  // A number the OCR split into rows cannot be blanked as one (the boxes are per line): ⛔ pass it, ask for a clearer photo.
  if (digitRowsFormLongRun(ocr)) {
    return {
      ok: false,
      reason: 'unreadable',
      // Nothing was blanked on this path — ⛔ say it was (code review R35).
      stats: { maskedGroups: plan.maskedLast4.length, fullNumbersBlanked: 0, longRunsBlanked: 0, barcodesBlanked: 0 },
    }
  }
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
  let blanked: Img | undefined
  let second: OcrResult
  let secondCodes: BarcodeResult
  // Every refusal from here on has a blanked copy on disk (or may have): it is removed before the refusal is returned.
  const refuseAfterBlank = async (): Promise<AadhaarGateResult<Img>> => {
    if (blanked !== undefined) {
      try {
        await ports.discard(blanked)
      } catch {
        // best effort — the caller tracks every path it handed the `blank` port, so its own cleanup (unmount, retake, a good upload) deletes it again; the next cold start's sweep is the last line
      }
    }
    return { ok: false, reason: 'check_failed', stats }
  }
  try {
    blanked = await ports.blank(image, rects)
    second = await ports.ocr(blanked)
    secondCodes = await ports.detectBarcodes(blanked)
  } catch {
    return refuseAfterBlank()
  }
  if (secondCodes.hits.length > 0) return refuseAfterBlank()
  if (!verifyBlanked(second, plan.fullNumberLast4, plan.maskedLast4)) return refuseAfterBlank()
  return { ok: true, image: blanked, evidence, stats }
}
