// Story 3.16 (DL4 (a), AC 4) — `boxesToPixels`: rotation 0 / 90 / 180 / 270, mirroring, scaling, padding, clamping. The
// mapping is where a blanker breaks, so each leg pins one transform and is red on its mutant.

import { describe, expect, it } from 'vitest'

import { boxToPixels, boxesToPixels, type BoxMapping } from '../../components/identity-documents/box-mapping'

const box = { frame: { x: 10, y: 20, width: 30, height: 40 } }
const base: BoxMapping = {
  frame: { width: 100, height: 200 },
  decoded: { width: 100, height: 200 },
  rotation: 0,
  mirrored: false,
  padding: 0,
}

describe('boxToPixels', () => {
  it('rotation 0, same size: the box unchanged', () => {
    expect(boxToPixels(box, base)).toEqual({ x: 10, y: 20, width: 30, height: 40 })
  })

  it('rotation 90 (clockwise): x = H - y - h, y = x; the decoded image is H × W', () => {
    const m = { ...base, decoded: { width: 200, height: 100 }, rotation: 90 as const }
    expect(boxToPixels(box, m)).toEqual({ x: 200 - 20 - 40, y: 10, width: 40, height: 30 })
  })

  it('rotation 180: x = W - x - w, y = H - y - h', () => {
    const m = { ...base, rotation: 180 as const }
    expect(boxToPixels(box, m)).toEqual({ x: 100 - 10 - 30, y: 200 - 20 - 40, width: 30, height: 40 })
  })

  it('rotation 270: x = y, y = W - x - w', () => {
    const m = { ...base, decoded: { width: 200, height: 100 }, rotation: 270 as const }
    expect(boxToPixels(box, m)).toEqual({ x: 20, y: 100 - 10 - 30, width: 40, height: 30 })
  })

  it('mirroring flips left and right, after the rotation', () => {
    expect(boxToPixels(box, { ...base, mirrored: true })).toEqual({ x: 100 - 10 - 30, y: 20, width: 30, height: 40 })
    const m = { ...base, decoded: { width: 200, height: 100 }, rotation: 90 as const, mirrored: true }
    // rotated: x 140..180 → mirrored in a width of 200: 20..60
    expect(boxToPixels(box, m)).toEqual({ x: 20, y: 10, width: 40, height: 30 })
  })

  it('scaling: a detector frame at half the decoded size doubles every coordinate', () => {
    const m = { ...base, decoded: { width: 200, height: 400 } }
    expect(boxToPixels(box, m)).toEqual({ x: 20, y: 40, width: 60, height: 80 })
  })

  it('padding grows every side, and the result is clamped to the image', () => {
    expect(boxToPixels(box, { ...base, padding: 5 })).toEqual({ x: 5, y: 15, width: 40, height: 50 })
    expect(boxToPixels({ frame: { x: 0, y: 190, width: 100, height: 10 } }, { ...base, padding: 8 })).toEqual({
      x: 0,
      y: 182,
      width: 100,
      height: 18,
    })
  })

  it('rounds OUTWARD (a blank one pixel short can leave a digit edge)', () => {
    const r = boxToPixels({ frame: { x: 10.4, y: 20.6, width: 10.2, height: 5.1 } }, base)
    expect(r).toEqual({ x: 10, y: 20, width: 11, height: 6 })
  })

  it('a tilted box uses the bounding rectangle of its corner points', () => {
    const tilted = {
      frame: { x: 0, y: 0, width: 1, height: 1 },
      cornerPoints: [
        { x: 10, y: 30 },
        { x: 50, y: 20 },
        { x: 52, y: 40 },
        { x: 12, y: 50 },
      ],
    }
    expect(boxToPixels(tilted, base)).toEqual({ x: 10, y: 20, width: 42, height: 30 })
  })

  it('a box wholly outside the image maps to nothing; boxesToPixels drops it', () => {
    const outside = { frame: { x: 150, y: 10, width: 10, height: 10 } }
    expect(boxToPixels(outside, base)).toBeNull()
    expect(boxesToPixels([box, outside], base)).toHaveLength(1)
  })
})
