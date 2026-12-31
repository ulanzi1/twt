// The camera and the file picker for ONE paper — taken out of `use-death-certificate-upload.ts` by Story 6.43 (Task 4.2), unchanged, when a paper sent with a review
// became its second user. ⛔ An upload, ⛔ an outcome line: what is done with the file is the caller's.
//
// A THROWING picker (no camera, "picking in progress", …) is a dignified generic failure — ⛔ never an unhandled rejection with nothing on screen.

import { useCallback, useState } from 'react'

import * as DocumentPicker from 'expo-document-picker'
import * as ImagePicker from 'expo-image-picker'

/** The RN file descriptor FormData accepts for a multipart upload (the document.tsx precedent). */
export interface PickedFile {
  uri: string
  name: string
  type: string
}

/** `denied` — the camera is not allowed; `failed` — the picker itself broke. */
export type PaperPick = { readonly kind: 'picked'; readonly file: PickedFile; /** In bytes, where the phone says (Android: `null` where it does not). */ readonly size?: number | null | undefined } | { readonly kind: 'cancelled' | 'denied' | 'failed' }

export interface UsePaperPickerResult {
  /** A native picker is OPEN — the surfaces count it as busy (⛔ a second picker while one is open). */
  readonly picking: boolean
  pickPhoto: () => Promise<PaperPick>
  pickFile: () => Promise<PaperPick>
}

/** `fallbackName` — the file's name when the phone gives none. */
export function usePaperPicker(fallbackName: string): UsePaperPickerResult {
  const [picking, setPicking] = useState(false)

  const run = useCallback(async (open: () => Promise<{ file: PickedFile; size?: number | undefined } | null | 'denied'>): Promise<PaperPick> => {
    setPicking(true)
    try {
      const picked = await open()
      if (picked === 'denied') return { kind: 'denied' }
      return picked === null ? { kind: 'cancelled' } : { kind: 'picked', ...picked }
    } catch {
      return { kind: 'failed' }
    } finally {
      setPicking(false)
    }
  }, [])

  const pickPhoto = useCallback(
    (): Promise<PaperPick> =>
      run(async () => {
        const perm = await ImagePicker.requestCameraPermissionsAsync()
        if (!perm.granted) return 'denied'
        const res = await ImagePicker.launchCameraAsync({ quality: 0.8 })
        // ⛔ `fileSize` here: on Android it is the camera's full-quality original, ⛔ the smaller copy that is sent, and a good photo would be refused as too large.
        if (res.canceled || !res.assets[0]) return null
        const a = res.assets[0]
        return { file: { uri: a.uri, name: a.fileName ?? `${fallbackName}-${Date.now()}.jpg`, type: a.mimeType ?? 'image/jpeg' } }
      }),
    [run, fallbackName],
  )

  const pickFile = useCallback(
    (): Promise<PaperPick> =>
      run(async () => {
        const res = await DocumentPicker.getDocumentAsync({
          type: ['application/pdf', 'image/jpeg', 'image/png'],
          copyToCacheDirectory: true,
        })
        if (res.canceled || !res.assets[0]) return null
        const a = res.assets[0]
        return { file: { uri: a.uri, name: a.name ?? `${fallbackName}-${Date.now()}.pdf`, type: a.mimeType ?? 'application/pdf' }, size: a.size }
      }),
    [run, fallbackName],
  )

  return { picking, pickPhoto, pickFile }
}
