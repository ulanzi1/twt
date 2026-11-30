// Story 3.16 (AC 4; code review R11, R2) — the Aadhaar gate's REAL ports over the native module, and their fail-closed path.
//
// The orchestrator (`aadhaar-gate.ts`) is tested over fake ports; THIS is the wiring a clean clone depends on (review R1): where
// the native module is not built (iOS, web, a dev client without it) every port THROWS and the gate answers `check_failed` —
// never a pass. The module is faked at its import, once absent and once present; each leg names the mutant it is red on.

import { afterEach, describe, expect, it, vi } from 'vitest'

import type { AadhaarGateNative, NativeBarcodeResult, NativeTextResult } from '../../modules/aadhaar-gate'

// `capture-files` imports `expo-file-system` (native); these legs inject their own delete, so the real file code is never reached.
vi.mock('expo-file-system', () => ({ Directory: class {}, File: class {}, Paths: { cache: { uri: 'file:///cache' } } }))

const SIZE = { width: 2000, height: 1500 }
const text = (...rows: [string, number][]): NativeTextResult => ({
  ...SIZE,
  lines: rows.map(([t, y]) => ({
    text: t,
    elements: t.split(' ').map((w, i) => ({ text: w, frame: { x: 100 + i * 120, y, width: w.length * 22, height: 40 }, cornerPoints: null })),
  })),
})
const QR: NativeBarcodeResult = { ...SIZE, hits: [{ kind: 'qr', frame: { x: 1500, y: 400, width: 300, height: 300 }, cornerPoints: null }] }
const NO_CODES: NativeBarcodeResult = { ...SIZE, hits: [] }

afterEach(() => {
  vi.resetModules()
  vi.doUnmock('../../modules/aadhaar-gate')
})

async function load(native: AadhaarGateNative | null) {
  vi.resetModules()
  vi.doMock('../../modules/aadhaar-gate', () => ({ AadhaarGateModule: native }))
  return import('../../components/identity-documents/aadhaar-gate-ports')
}

describe('the native gate ports — the module ABSENT (iOS, web, a dev client without it) fails CLOSED', () => {
  it('every port throws; `gateAadhaarStill` answers `check_failed` with no stats — ⛔ a pass, ⛔ a throw out of the gate', async () => {
    const { createNativeGatePorts, gateAadhaarStill } = await load(null)
    const ports = createNativeGatePorts(() => 'file:///out.jpg', vi.fn())
    await expect(ports.ocr({ uri: 'file:///a.jpg' })).rejects.toThrow('not available on this phone')
    await expect(ports.detectBarcodes({ uri: 'file:///a.jpg' })).rejects.toThrow('not available on this phone')
    await expect(ports.blank({ uri: 'file:///a.jpg' }, [])).rejects.toThrow('not available on this phone')
    expect(await gateAadhaarStill('file:///a.jpg')).toEqual({ ok: false, reason: 'check_failed', stats: null })
    expect(await gateAadhaarStill('file:///a.jpg', ports, SIZE)).toMatchObject({ ok: false, reason: 'check_failed' }) // even with a known size
  })
})

describe('the native gate ports — the module present', () => {
  function fake(over: Partial<AadhaarGateNative> = {}) {
    const native: AadhaarGateNative = {
      recognizeText: vi.fn(async (uri: string) => (uri === 'file:///blanked.jpg' ? text(['Sunita Devi', 200], ['7977', 900]) : text(['Sunita Devi', 200], ['0063 5263 7977', 900]))),
      detectBarcodes: vi.fn(async (uri: string) => (uri === 'file:///blanked.jpg' ? NO_CODES : QR)),
      blank: vi.fn(async () => ({ uri: 'file:///blanked.jpg', ...SIZE })),
      imageSize: vi.fn(async () => SIZE),
      ...over,
    }
    return native
  }

  it('a still with a full number is blanked THROUGH the native module and the BLANKED file is what passes', async () => {
    const native = fake()
    const { createNativeGatePorts, gateAadhaarStill } = await load(native)
    const deleted = vi.fn()
    const r = await gateAadhaarStill('file:///still.jpg', createNativeGatePorts(() => 'file:///blanked.jpg', deleted))
    expect(r).toMatchObject({ ok: true, evidence: 'blanked', image: { uri: 'file:///blanked.jpg' } })
    expect(native.imageSize).toHaveBeenCalledWith('file:///still.jpg')
    expect(native.blank).toHaveBeenCalledWith('file:///still.jpg', expect.any(Array), 'file:///blanked.jpg') // the output path is the flow's own
    expect(deleted).not.toHaveBeenCalled() // a pass keeps its copy
  })

  it('⭐ R2 — a still the gate REFUSES after blanking has its blanked file deleted through the real port', async () => {
    const native = fake({
      recognizeText: vi.fn(async (uri: string) => {
        if (uri === 'file:///blanked.jpg') throw new Error('ml kit failed on the second read')
        return text(['Sunita Devi', 200], ['0063 5263 7977', 900])
      }),
    })
    const { createNativeGatePorts, gateAadhaarStill } = await load(native)
    const deleted = vi.fn()
    expect(await gateAadhaarStill('file:///still.jpg', createNativeGatePorts(() => 'file:///blanked.jpg', deleted))).toMatchObject({ ok: false, reason: 'check_failed' })
    expect(deleted).toHaveBeenCalledTimes(1)
    expect(deleted).toHaveBeenCalledWith('file:///blanked.jpg') // the BLANKED copy — ⛔ the raw still (the step deletes that one)
  })

  it('⭐ R35 — a `blank` that FAILS mid-write leaves a partial file the gate never got a result for: the port that minted the path deletes it (and the failure still refuses `check_failed`)', async () => {
    const native = fake({ blank: vi.fn(async () => Promise.reject(new Error('disk full while compressing'))) })
    const { createNativeGatePorts, gateAadhaarStill } = await load(native)
    const deleted = vi.fn()
    expect(await gateAadhaarStill('file:///still.jpg', createNativeGatePorts(() => 'file:///partial.jpg', deleted))).toMatchObject({ ok: false, reason: 'check_failed' })
    expect(deleted).toHaveBeenCalledTimes(1)
    expect(deleted).toHaveBeenCalledWith('file:///partial.jpg')
  })

  it('⭐ R44 — the geometry is WIRED: boxes the OCR and the detector report at HALF the decoded size land on the full-size pixels (×2), the digits covered and the kept last four not', async () => {
    const HALF = { width: 1000, height: 750 }
    const word = (t: string, x: number) => ({ text: t, frame: { x, y: 450, width: 44, height: 20 }, cornerPoints: null })
    const native = fake({
      recognizeText: vi.fn(async (uri: string) =>
        uri === 'file:///blanked.jpg'
          ? { ...HALF, lines: [{ text: '7977', elements: [word('7977', 170)] }] }
          : { ...HALF, lines: [{ text: '0063 5263 7977', elements: [word('0063', 50), word('5263', 110), word('7977', 170)] }] },
      ),
      detectBarcodes: vi.fn(async (uri: string) =>
        uri === 'file:///blanked.jpg' ? { ...HALF, hits: [] } : { ...HALF, hits: [{ kind: 'qr' as const, frame: { x: 750, y: 200, width: 150, height: 150 }, cornerPoints: null }] },
      ),
      imageSize: vi.fn(async () => SIZE), // the DECODED upright size is twice what the detectors report
    })
    const { createNativeGatePorts, gateAadhaarStill } = await load(native)
    const r = await gateAadhaarStill('file:///still.jpg', createNativeGatePorts(() => 'file:///blanked.jpg', vi.fn()))
    expect(r).toMatchObject({ ok: true, evidence: 'blanked' })
    const rects = (native.blank as ReturnType<typeof vi.fn>).mock.calls[0]![1] as { x: number; y: number; width: number; height: number }[]
    const covers = (x: number, y: number) => rects.some((q) => x >= q.x && x <= q.x + q.width && y >= q.y && y <= q.y + q.height)
    expect(rects.length).toBeGreaterThan(0)
    expect(covers(144, 920), 'the first group, at ×2').toBe(true)
    expect(covers(252, 920), 'the second group, at ×2').toBe(true)
    expect(covers(384, 920), 'the kept last four are NOT covered').toBe(false)
    expect(covers(1650, 550), 'the QR box, at ×2').toBe(true)
  })

  it('a failed `imageSize` is a refusal `check_failed` before anything is read or drawn', async () => {
    const native = fake({ imageSize: vi.fn(async () => Promise.reject(new Error('cannot decode'))) })
    const { createNativeGatePorts, gateAadhaarStill } = await load(native)
    expect(await gateAadhaarStill('file:///still.jpg', createNativeGatePorts(() => 'x', vi.fn()))).toEqual({ ok: false, reason: 'check_failed', stats: null })
    expect(native.recognizeText).not.toHaveBeenCalled()
    expect(native.blank).not.toHaveBeenCalled()
  })

  it('the native results are mapped faithfully: sizes, frames, and corner points ONLY when there are four', async () => {
    const quad = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }, { x: 0, y: 5 }]
    const native = fake({
      recognizeText: vi.fn(async () => ({
        ...SIZE,
        lines: [{ text: 'AB CD', elements: [{ text: 'AB', frame: { x: 1, y: 2, width: 3, height: 4 }, cornerPoints: quad }, { text: 'CD', frame: { x: 5, y: 6, width: 7, height: 8 }, cornerPoints: [{ x: 1, y: 1 }] }] }],
      })),
      detectBarcodes: vi.fn(async () => ({ ...SIZE, hits: [{ kind: 'other' as const, frame: { x: 9, y: 9, width: 9, height: 9 }, cornerPoints: null }] })),
    })
    const { createNativeGatePorts } = await load(native)
    const ports = createNativeGatePorts(() => 'x', vi.fn())
    const ocr = await ports.ocr({ uri: 'u' })
    expect(ocr.size).toEqual(SIZE)
    expect(ocr.lines[0]!.elements[0]).toEqual({ text: 'AB', frame: { x: 1, y: 2, width: 3, height: 4 }, cornerPoints: quad })
    expect(ocr.lines[0]!.elements[1]).toEqual({ text: 'CD', frame: { x: 5, y: 6, width: 7, height: 8 } }) // a 1-point list is ⛔ passed on
    const codes = await ports.detectBarcodes({ uri: 'u' })
    expect(codes.hits).toEqual([{ kind: 'other', frame: { x: 9, y: 9, width: 9, height: 9 } }])
  })
})
