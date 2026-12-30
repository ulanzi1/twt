// The shared death-certificate picker/upload hook — Story 6.21b (D2).
//
// Extracted from `(claim)/document.tsx` so BOTH it and the new `(claim)/certificate-replacement.tsx`
// use ONE upload path — never a second copy. The PURE error→outcome mapping lives in
// `death-certificate-upload-outcome.ts` (tested in node, BW-C1); this hook is the thin React
// wrapper around it plus the in-flight marker write. The native picker calls are `use-paper-picker.ts` (Story 6.43, its second user).

import { useCallback, useRef, useState } from 'react'

import type { MemberDeathCertificateStatusResponse } from '@twt/contracts'

import { claimApi } from './claim-api'
import {
  mapDeathCertificateUploadError,
  type DeathCertificateUploadOutcome,
} from './death-certificate-upload-outcome'
import { writeCertificatePendingMarker } from './filed-claim'
import { type PaperPick, type PickedFile, usePaperPicker } from './use-paper-picker'

export type { PickedFile }

export interface DeathCertificateUploadState {
  readonly phase: 'idle' | 'uploading' | 'done'
  readonly outcome: DeathCertificateUploadOutcome | null
  /** The picker itself failed (camera permission) — a hook-local concern, ⛔ not an upload outcome. */
  readonly permissionNeeded: boolean
}

/** The fresh D1 read the screen made before it offered the upload — the marker's write context (D1). */
export interface CertificateMarkerWriteContext {
  readonly statusAtWrite: MemberDeathCertificateStatusResponse['status']
  readonly tokenAtWrite: string | null
}

export interface UseDeathCertificateUploadResult {
  readonly state: DeathCertificateUploadState
  /** A native picker is OPEN — the surfaces count it as busy (⛔ a second picker while one is open). */
  readonly picking: boolean
  readonly lastPicker: 'photo' | 'file' | null
  /** Resolves `true` when a file was actually picked (the picker was ⛔ not cancelled or refused). */
  pickPhoto: () => Promise<boolean>
  pickFile: () => Promise<boolean>
  /** Re-send the LAST picked file (after a successful step-up verify) — NEVER re-prompts the picker. */
  retryWithPickedFile: () => Promise<void>
  reset: () => void
}

export function useDeathCertificateUpload(
  claimCaseId: string | undefined,
  writeContext: CertificateMarkerWriteContext | null,
): UseDeathCertificateUploadResult {
  const [state, setState] = useState<DeathCertificateUploadState>({
    phase: 'idle',
    outcome: null,
    permissionNeeded: false,
  })
  const [lastPicker, setLastPicker] = useState<'photo' | 'file' | null>(null)
  const { picking, pickPhoto: openCamera, pickFile: openFiles } = usePaperPicker('death-certificate')
  const pickedFileRef = useRef<PickedFile | null>(null)

  const doUpload = useCallback(
    async (file: PickedFile): Promise<void> => {
      // No claim (the wizard's defensive 6.2 seam): nothing to send — the caller marks the pick locally.
      if (!claimCaseId) return
      pickedFileRef.current = file
      setState({ phase: 'uploading', outcome: null, permissionNeeded: false })
      try {
        const form = new FormData()
        // RN multipart: append the { uri, name, type } descriptor (cast — RN's FormData accepts it).
        form.append('file', file as unknown as Blob)
        await claimApi.uploadClaimDocument(claimCaseId, form, 'death_certificate')
        if (writeContext) {
          writeCertificatePendingMarker(claimCaseId, {
            writtenAt: new Date().toISOString(),
            serverStatusAtWrite: writeContext.statusAtWrite,
            tokenAtWrite: writeContext.tokenAtWrite,
          })
        }
        setState({ phase: 'done', outcome: { kind: 'success' }, permissionNeeded: false })
      } catch (err) {
        setState({ phase: 'done', outcome: mapDeathCertificateUploadError(err), permissionNeeded: false })
      }
    },
    [claimCaseId, writeContext],
  )

  /** What the picker gave ⇒ the state the screens draw, or the upload. */
  const use = useCallback(
    async (pick: PaperPick): Promise<boolean> => {
      if (pick.kind === 'failed') setState({ phase: 'done', outcome: { kind: 'generic_failure' }, permissionNeeded: false })
      if (pick.kind === 'denied') setState({ phase: 'done', outcome: null, permissionNeeded: true })
      if (pick.kind !== 'picked') return false
      await doUpload(pick.file)
      return true
    },
    [doUpload],
  )

  const pickPhoto = useCallback(async (): Promise<boolean> => {
    setLastPicker('photo')
    return use(await openCamera())
  }, [openCamera, use])

  const pickFile = useCallback(async (): Promise<boolean> => {
    setLastPicker('file')
    return use(await openFiles())
  }, [openFiles, use])

  const retryWithPickedFile = useCallback(async (): Promise<void> => {
    // ⛔ Never make the family pick again — the SAME file, re-sent after a successful step-up verify.
    if (pickedFileRef.current) await doUpload(pickedFileRef.current)
  }, [doUpload])

  const reset = useCallback((): void => {
    setState({ phase: 'idle', outcome: null, permissionNeeded: false })
  }, [])

  return { state, picking, lastPicker, pickPhoto, pickFile, retryWithPickedFile, reset }
}
