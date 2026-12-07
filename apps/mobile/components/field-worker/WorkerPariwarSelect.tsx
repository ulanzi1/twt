// The worker's Pariwar choice, INLINE on the code screen — Story 13.3a (Task 5.1; AC1; TR13, TR36).
//
// Shown when the verify answers `field_worker_pariwar_select` (the worker's number is `active` in more than one Pariwar). Each row is the
// Pariwar's name AND the worker's district there (TR36 — a raw id is never the only thing shown). The select token lives in the PARENT's
// state only (⛔ params, ⛔ storage). A choice locks the list; on success the worker is signed in and the ROOT GUARD navigates (TR30 — ⛔
// navigation here). A timeout is an UNKNOWN outcome (TR13): the list stays locked and "Try again" resends the SAME choice. A 403
// `field_worker.not_active` goes to the refusal screen; a used / expired token or any other answer offers "Back to sign in".

import { useState } from 'react'

import { ApiError, type FieldWorkerSession } from '@twt/api-client'
import { useRouter } from 'expo-router'
import { Button, H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { fieldWorkerApi, isWorkerNotActive } from '../../lib/field-worker-api'
import { useFieldWorkerT } from '../../lib/field-worker-i18n'
import { FIELD_TOUCH_TARGET } from '../../lib/touch-targets'
import { CallTimeoutError } from '../../lib/with-timeout'

export interface WorkerRegistrationChoice {
  readonly pariwarId: string
  readonly pariwarName: string
  readonly district: string
}

export function WorkerPariwarSelect({
  selectToken,
  registrations,
  onSignedIn,
}: {
  selectToken: string
  registrations: readonly WorkerRegistrationChoice[]
  onSignedIn: (session: FieldWorkerSession) => Promise<void>
}) {
  const t = useFieldWorkerT()
  const router = useRouter()
  const [chosen, setChosen] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState<'retry' | 'start_over' | null>(null)

  async function choose(pariwarId: string): Promise<void> {
    setChosen(pariwarId)
    setBusy(true)
    setFailure(null)
    try {
      const session = await fieldWorkerApi.selectPariwar(selectToken, pariwarId)
      await onSignedIn(session)
    } catch (e) {
      if (isWorkerNotActive(e)) {
        router.replace('/(auth)/field-worker-refused')
        return
      }
      // A timeout (or a dropped connection) may have committed: lock the choice, retry the SAME payload.
      setFailure(e instanceof CallTimeoutError || e instanceof TypeError || !(e instanceof ApiError) ? 'retry' : 'start_over')
      announce(t('error_generic'))
    } finally {
      setBusy(false)
    }
  }

  const locked = busy || chosen !== null
  return (
    <YStack gap="$4" testID="worker-pariwar-select">
      <H2 accessibilityRole="header">{t('select.title')}</H2>
      {registrations.map((r) => (
        <Button
          key={r.pariwarId}
          style={{ minHeight: FIELD_TOUCH_TARGET }}
          noTextWrap
          disabled={locked}
          accessibilityRole="button"
          accessibilityState={{ disabled: locked, selected: chosen === r.pariwarId }}
          accessibilityLabel={`${r.pariwarName}, ${r.district}`}
          onPress={() => void choose(r.pariwarId)}
          testID={`worker-pariwar-${r.pariwarId}`}
        >
          <YStack>
            <Text>{r.pariwarName}</Text>
            <Text color="$colorPress">{r.district}</Text>
          </YStack>
        </Button>
      ))}
      {busy ? <Spinner /> : null}
      {failure !== null ? (
        <YStack gap="$3">
          <Paragraph>{t('error_generic')}</Paragraph>
          {failure === 'retry' && chosen !== null ? (
            <Button style={{ minHeight: FIELD_TOUCH_TARGET }} noTextWrap accessibilityRole="button" onPress={() => void choose(chosen)} testID="worker-pariwar-retry">
              <Text>{t('retry')}</Text>
            </Button>
          ) : (
            <Button
              style={{ minHeight: FIELD_TOUCH_TARGET }}
              noTextWrap
              accessibilityRole="button"
              onPress={() => router.replace('/(auth)/login')}
              testID="worker-pariwar-start-over"
            >
              <Text>{t('refused.back')}</Text>
            </Button>
          )}
        </YStack>
      ) : null}
    </YStack>
  )
}
