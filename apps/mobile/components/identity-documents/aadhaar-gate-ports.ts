// Story 3.16 (DL4; Task 1.6) — the Aadhaar gate's REAL ports, over the in-repo native module (`modules/aadhaar-gate`: ML Kit
// Latin OCR, ML Kit barcode BOXES only, Canvas blanking). Every native result is in the UPRIGHT image's pixels and carries its
// size, so the geometry is rotation 0 / ⛔ mirrored (the selfie is never gated). Where the module is not built (iOS, web, an
// old dev client) every port THROWS and the gate refuses `check_failed` — fail-closed, ⛔ a pass.

import { AadhaarGateModule, type AadhaarGateNative } from '../../modules/aadhaar-gate'
import { runAadhaarGate, type AadhaarGatePorts, type AadhaarGateResult } from './aadhaar-gate'
import { deleteCapture, newFlowFileUri } from './capture-files'

export interface GateImage {
  readonly uri: string
}

/** Can this phone check an Aadhaar photo at all? Asked BEFORE the camera opens (Story 13.9a, AC1, AC6): without it every shot would be refused. */
export const isAadhaarGateAvailable = (): boolean => AadhaarGateModule !== null

function native(): AadhaarGateNative {
  if (AadhaarGateModule === null) throw new Error('the Aadhaar gate is not available on this phone')
  return AadhaarGateModule
}

export function createNativeGatePorts(
  newOutputUri: () => string = newFlowFileUri,
  // The blanked copy of a still the gate then REFUSED (code review R2) — deleted by the gate itself, ⛔ left for the next cold start.
  deleteFile: (uri: string) => void = deleteCapture,
): AadhaarGatePorts<GateImage> {
  return {
    async ocr(image) {
      const r = await native().recognizeText(image.uri)
      return {
        size: { width: r.width, height: r.height },
        lines: r.lines.map((l) => ({
          text: l.text,
          elements: l.elements.map((e) => ({
            text: e.text,
            frame: e.frame,
            ...(e.cornerPoints !== null && e.cornerPoints.length === 4 ? { cornerPoints: e.cornerPoints } : {}),
          })),
        })),
      }
    },
    async detectBarcodes(image) {
      const r = await native().detectBarcodes(image.uri)
      return {
        size: { width: r.width, height: r.height },
        hits: r.hits.map((h) => ({
          kind: h.kind,
          frame: h.frame,
          ...(h.cornerPoints !== null && h.cornerPoints.length === 4 ? { cornerPoints: h.cornerPoints } : {}),
        })),
      }
    },
    async blank(image, rects) {
      const target = newOutputUri()
      try {
        const out = await native().blank(image.uri, rects, target)
        return { uri: out.uri }
      } catch (e) {
        // Code review R35: the native module opens its output stream BEFORE it compresses, so a `blank` that fails mid-write leaves a
        // partial JPEG at `target` — which the gate cannot discard (it never got a result). The port that minted the path deletes it.
        deleteFile(target)
        throw e
      }
    },
    discard(image) {
      deleteFile(image.uri)
    },
  }
}

/** Run branch (a) — the branch BigDev confirmed (Task 1.6) — over a captured still. */
export async function gateAadhaarStill(
  uri: string,
  ports: AadhaarGatePorts<GateImage> = createNativeGatePorts(),
  size?: { width: number; height: number },
): Promise<AadhaarGateResult<GateImage>> {
  let decoded: { width: number; height: number }
  try {
    decoded = size ?? (await native().imageSize(uri))
  } catch {
    return { ok: false, reason: 'check_failed', stats: null }
  }
  return runAadhaarGate({ uri }, ports, { decoded, ocrRotation: 0, barcodeRotation: 0, mirrored: false }, 'blank_full_number')
}
