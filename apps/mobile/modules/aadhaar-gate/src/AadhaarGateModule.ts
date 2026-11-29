// Story 3.16 — the JS face of the in-repo native module. `requireOptionalNativeModule` ⇒ `null` where it is not built (iOS, web,
// a dev client without it): the gate's ports then THROW, and the gate refuses (`check_failed` — fail-closed, ⛔ a pass).
import { requireOptionalNativeModule } from 'expo'

export interface NativeRect {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}
export interface NativePoint {
  readonly x: number
  readonly y: number
}
export interface NativeTextResult {
  readonly width: number
  readonly height: number
  readonly lines: readonly {
    readonly text: string
    readonly elements: readonly { readonly text: string; readonly frame: NativeRect; readonly cornerPoints: readonly NativePoint[] | null }[]
  }[]
}
export interface NativeBarcodeResult {
  readonly width: number
  readonly height: number
  readonly hits: readonly { readonly kind: 'qr' | 'other'; readonly frame: NativeRect; readonly cornerPoints: readonly NativePoint[] | null }[]
}

export interface AadhaarGateNative {
  recognizeText(uri: string): Promise<NativeTextResult>
  detectBarcodes(uri: string): Promise<NativeBarcodeResult>
  blank(uri: string, rects: readonly NativeRect[], outUri: string): Promise<{ uri: string; width: number; height: number }>
  imageSize(uri: string): Promise<{ width: number; height: number }>
}

export const AadhaarGateModule = requireOptionalNativeModule<AadhaarGateNative>('AadhaarGate')
