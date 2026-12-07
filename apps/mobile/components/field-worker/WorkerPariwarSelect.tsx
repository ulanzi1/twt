// The worker's Pariwar choice, INLINE on the code screen — Story 13.3a (Task 5.1; AC1; TR13, TR36).
//
// Shown when the verify answers `field_worker_pariwar_select` (the worker's number is `active` in more than one Pariwar). Each row is the
// Pariwar's name AND the worker's district there (TR36 — a raw id is never the only thing shown). The select token lives in the PARENT's
// state only (⛔ params, ⛔ storage). A choice locks the list; on success the worker is signed in and the ROOT GUARD navigates (TR30 — ⛔
// navigation here). A timeout is an UNKNOWN outcome (TR13): the list stays locked and "Try again" resends the SAME choice — as does a 408 /
// 429 / 500 / 502 / 503 / 504 (nothing was spent, or the outcome is unknown, like a timeout). A 403 `field_worker.not_active` goes to the refusal screen; a used / expired token
// or any other answer offers "Back to sign in". The phone's OWN save of the session is a separate step (code review 2026-12-07): if it
// fails the server has already spent the token, so "Try again" would only meet 401 `select_token_consumed` — it offers "Back to sign in".

import { useState } from 'react'

import { ApiError, type FieldWorkerSession } from '@twt/api-client'
import { useRouter } from 'expo-router'
import { Button, H2, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { fieldWorkerApi, isWorkerNotActive } from '../../lib/field-worker-api'
import { useFieldWorkerT } from '../../lib/field-worker-i18n'
import { FIELD_TOUCH_TARGET } from '../../lib/touch-targets'
import { CallTimeoutError } from '../../lib/with-timeout'
import { clearWorkerSession } from '../../lib/worker-session'

export interface WorkerRegistrationChoice {
  readonly pariwarId: string
  readonly pariwarName: string
  readonly district: string
}

/**
 * An answer that proves nothing was spent, OR an UNKNOWN outcome (no answer, a gateway or server failure — like a timeout, the token may
 * have been spent and the answer lost): the SAME choice may be sent again. A retry that meets a spent token costs one extra
 * "token used" screen; a start-over costs an SMS (code review round 2).
 */
function isRetryable(e: unknown): boolean {
  if (e instanceof CallTimeoutError || e instanceof TypeError || !(e instanceof ApiError)) return true
  return e.status === 408 || e.status === 429 || e.status === 500 || e.status === 502 || e.status === 503 || e.status === 504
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
      let session: FieldWorkerSession
      try {
        session = await fieldWorkerApi.selectPariwar(selectToken, pariwarId)
      } catch (e) {
        if (isWorkerNotActive(e)) {
          router.replace('/(auth)/field-worker-refused')
          return
        }
        // A timeout (or a dropped connection) may have committed: lock the choice, retry the SAME payload.
        setFailure(isRetryable(e) ? 'retry' : 'start_over')
        announce(t('error_generic'))
        return
      }
      try {
        await onSignedIn(session)
      } catch {
        // The server answered and SPENT the token; only this phone's own save failed. ⛔ "Try again" (it would resend a used token). A
        // save that failed part-way leaves some `twt.fw.*` keys behind: clear them (best effort), so no half-written session survives.
        await clearWorkerSession().catch(() => undefined)
        setFailure('start_over')
        announce(t('error_generic'))
      }
    } finally {
      setBusy(false)
    }
  }

  const locked = busy || chosen !== null
  return (
    <YStack gap="$4" testID="worker-pariwar-select">
      <H2 accessibilityRole="header">{t('select.title')}</H2>
      {registrations.map((r) => (
        // A row is TWO lines (the Pariwar's name, then the worker's district), so it must GROW with the text: `height="auto"` plus a 56 dp
        // `minH`. `style={{ minHeight }}` did NOT — a Tamagui Button's own fixed height wins — and on the device at font 2.0 / 360 dp the two
        // lines filled the whole 56 dp button, flush to both edges (the 2026-12-07 device re-pass, Task 8.2 D1). The render harness mocks
        // Tamagui, so the layout is proved on a device, not by a test (`worker-pariwar-select-layout.test.ts` pins only that the props stay).
        <Button
          key={r.pariwarId}
          height="auto"
          minH={FIELD_TOUCH_TARGET}
          py="$2"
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
