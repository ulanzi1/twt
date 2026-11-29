// Story 3.16 (DL4 (a), Task 1.3) — map a box from the OCR / barcode detector's frame to the decoded image's pixels.
//
// The detectors and the blanker do not always see the same image: ML Kit reads a file with its EXIF orientation applied, a
// decoder may not; a selfie may be mirrored; the detector may have worked on a scaled copy. This is where a blanker breaks,
// so the mapping is one pure function with its own tests. A box in, a pixel rectangle out, ALWAYS grown outward (rounding,
// padding) and clamped to the image — a blank that is one pixel short can leave a digit's edge readable.

export interface Point {
  readonly x: number
  readonly y: number
}

export interface Size {
  readonly width: number
  readonly height: number
}

/** A box as a detector returns it: an axis-aligned frame, and (when the detector gives them) its four corner points. */
export interface DetectedBox {
  readonly frame: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
  readonly cornerPoints?: readonly Point[]
}

export interface PixelRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}

export type Rotation = 0 | 90 | 180 | 270

export interface BoxMapping {
  /** The size of the coordinate space the detector's boxes are in. */
  readonly frame: Size
  /** The size of the image the blanker draws on. */
  readonly decoded: Size
  /** The CLOCKWISE rotation that turns the frame space into the decoded image's space. */
  readonly rotation: Rotation
  /** The decoded image is the frame's mirror image (left ↔ right), applied after the rotation. */
  readonly mirrored: boolean
  /** The margin added on every side, in decoded pixels. */
  readonly padding: number
}

function rotatePoint(p: Point, frame: Size, rotation: Rotation): Point {
  switch (rotation) {
    case 0:
      return p
    case 90:
      return { x: frame.height - p.y, y: p.x }
    case 180:
      return { x: frame.width - p.x, y: frame.height - p.y }
    case 270:
      return { x: p.y, y: frame.width - p.x }
  }
}

function cornersOf(box: DetectedBox): readonly Point[] {
  if (box.cornerPoints !== undefined && box.cornerPoints.length >= 3) return box.cornerPoints
  const f = box.frame
  return [
    { x: f.x, y: f.y },
    { x: f.x + f.width, y: f.y },
    { x: f.x + f.width, y: f.y + f.height },
    { x: f.x, y: f.y + f.height },
  ]
}

/** One detector box → the decoded pixels it covers (the bounding rectangle of its mapped corners, plus the padding). */
export function boxToPixels(box: DetectedBox, m: BoxMapping): PixelRect | null {
  const quarter = m.rotation === 90 || m.rotation === 270
  const rotatedW = quarter ? m.frame.height : m.frame.width
  const rotatedH = quarter ? m.frame.width : m.frame.height
  if (rotatedW <= 0 || rotatedH <= 0) return null
  const sx = m.decoded.width / rotatedW
  const sy = m.decoded.height / rotatedH
  const mapped = cornersOf(box).map((p) => {
    const r = rotatePoint(p, m.frame, m.rotation)
    const x = m.mirrored ? rotatedW - r.x : r.x
    return { x: x * sx, y: r.y * sy }
  })
  const minX = Math.floor(Math.min(...mapped.map((p) => p.x)) - m.padding)
  const minY = Math.floor(Math.min(...mapped.map((p) => p.y)) - m.padding)
  const maxX = Math.ceil(Math.max(...mapped.map((p) => p.x)) + m.padding)
  const maxY = Math.ceil(Math.max(...mapped.map((p) => p.y)) + m.padding)
  const x0 = Math.max(0, minX)
  const y0 = Math.max(0, minY)
  const x1 = Math.min(m.decoded.width, maxX)
  const y1 = Math.min(m.decoded.height, maxY)
  if (x1 <= x0 || y1 <= y0) return null
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }
}

export function boxesToPixels(boxes: readonly DetectedBox[], m: BoxMapping): PixelRect[] {
  const out: PixelRect[] = []
  for (const b of boxes) {
    const r = boxToPixels(b, m)
    if (r !== null) out.push(r)
  }
  return out
}
