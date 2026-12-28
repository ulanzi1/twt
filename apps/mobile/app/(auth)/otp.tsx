// Member login — enter OTP (Story 3.2, Task 10).
//
// Verifies the OTP → full session (sign in + go home), signup-continuation (the
// verified-mobile seam Story 3.6 consumes), or pariwar-select (multi-membership;
// the Passport selection UI defers, R2). Dignified, plain-language errors (UX-DR55):
// we cannot tell expired from wrong (both 401), so we show the generic invalid-code
// message; rate-limit (429) gets its own message.

import { useState } from 'react'

import { ApiError } from '@twt/api-client'
import { useT } from '@twt/i18n/react'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { Button, H2, Input, Paragraph, Spinner, Text, YStack } from 'tamagui'

import { announce } from '../../lib/announce'
import { useFieldWorkerT } from '../../lib/field-worker-i18n'
import { memberAuth } from '../../lib/member-api'
import { clearLinkTarget, recordLinkTarget, takeLinkTarget } from '../../lib/link-target'
import { getDeviceId } from '../../lib/session'
import { useSession } from '../../lib/session-context'
import { clearWorkerSession } from '../../lib/worker-session'
import { useWorkerSession } from '../../lib/worker-session-context'
import { isToDecide, readRegistrationDraft, STARTED_FOR_YOU_HREF } from '../../components/registration-draft/useRegistrationDraft'
import { WorkerPariwarSelect, type WorkerRegistrationChoice } from '../../components/field-worker/WorkerPariwarSelect'

export default function OtpScreen() {
  const t = useT()
  const tWorker = useFieldWorkerT()
  const router = useRouter()
  const { signIn } = useSession()
  // Story 13.3a — the field worker's sign-in (`2026-12-07-558`): the verify answers a worker session or the worker's Pariwar choice.
  const { signInWorker } = useWorkerSession()
  const [workerChoice, setWorkerChoice] = useState<{ selectToken: string; registrations: WorkerRegistrationChoice[] } | null>(null)
  const { mobile } = useLocalSearchParams<{ mobile?: string }>()
  const [otp, setOtp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(): Promise<void> {
    if (!mobile) return
    setBusy(true)
    setError(null)
    try {
      const deviceId = await getDeviceId()
      const res = await memberAuth.verifyOtp({ mobile, otp, deviceId })
      if (res.sessionType === 'full_session') {
        // Story 6.30 AL6 (iii) — the ONE consumer of the link target: taken BEFORE `signIn` (its state
        // change re-runs the root guard), consumed once; ⛔ no target ⇒ home. A `signIn` that throws (a
        // SecureStore write failure) stored ⛔ no session — the target goes back so the retry keeps its place.
        const target = takeLinkTarget()
        try {
          await signIn(res)
        } catch (signInErr) {
          if (target) recordLinkTarget(target.pathname, target.params)
          throw signInErr
        }
        if (target) {
          router.replace({ pathname: target.pathname, params: { c: target.params.c } })
        } else {
          router.replace('/(tabs)')
        }
      } else if (res.sessionType === 'signup_continuation') {
        // First signup (Story 3.6a) — create the member from the continuation token, store the full
        // session it returns, and enter the wizard at the first step (T&C). No second OTP. A failure
        // here is its own dignified message (the OTP WAS valid — only member-creation failed).
        setNotice(t('signup.creating'))
        // Story 6.30 AL6 (iv) — a first signup goes to the wizard; a link target ⛔ never carries over.
        clearLinkTarget()
        try {
          const full = await memberAuth.signupCreate(res.signupContinuationToken, { mobile, deviceId })
          await signIn(full)
          // Story 13.9 (AC6) — a field worker may have started a registration on this number: it is shown before any other step. In its OWN
          // `try`, at most 5 s: a failure here is ⛔ "signup failed" (the person IS signed in) — joining goes on as it always did, and every
          // step and Home offer it again. (The root guard leaves this screen alone while it waits: it never routes from `(auth)/otp`.)
          let first: '/(signup)/tc' | typeof STARTED_FOR_YOU_HREF = '/(signup)/tc'
          try {
            if (isToDecide(await readRegistrationDraft())) first = STARTED_FOR_YOU_HREF
          } catch {
            // As above.
          }
          router.replace(first)
        } catch (createErr) {
          setNotice(null)
          // Story 3.10 — a withdrawn identity inside its 12-month rejoin window is blocked with
          // auth.rejoin_locked (keyed on error.code, NOT bare 403). Route to the dignified date-block
          // surface carrying the withdrawn/rejoin dates (error.details), NOT a generic toast.
          if (createErr instanceof ApiError && createErr.code === 'auth.rejoin_locked') {
            const d = (createErr.details ?? {}) as {
              withdrawn_at?: string
              rejoin_permitted_at?: string
            }
            router.replace({
              pathname: '/(auth)/rejoin-locked',
              params: {
                ...(d.withdrawn_at ? { withdrawnDate: d.withdrawn_at } : {}),
                ...(d.rejoin_permitted_at ? { rejoinDate: d.rejoin_permitted_at } : {}),
              },
            })
          } else if (createErr instanceof ApiError && createErr.code === 'auth.number_belongs_to_field_worker') {
            // Story 13.3d (AC11; `2026-12-07-559` (i)) — the number was registered as a field worker's between the code and the creation:
            // the ratified joining line, ⛔ the generic signup failure. (The link target was already cleared above.)
            router.replace('/(auth)/field-worker-number')
          } else {
            setError(t('signup.error_generic'))
          }
        }
      } else if (res.sessionType === 'field_worker_session') {
        // Story 13.3a — a field worker. ⛔ Navigation here: the ROOT guard sends a signed-in worker to their home (TR30).
        // The server call is DONE and the code is spent: a failure of THIS phone's own save is ⛔ "invalid code" (the code was right), so it
        // has its own catch, ahead of the outer one (code review 2026-12-07; round 2: it also clears the half-written keys and the field).
        try {
          await signInWorker(res)
        } catch {
          // A save that failed part-way leaves some `twt.fw.*` keys behind: clear them (best effort), and clear the field — the code is
          // SPENT, so a second tap with it would only show "invalid code", the very mislabel this catch exists to avoid.
          await clearWorkerSession().catch(() => undefined)
          setOtp('')
          const line = tWorker('error_generic')
          setError(line)
          announce(line)
        }
      } else if (res.sessionType === 'field_worker_pariwar_select') {
        // Story 13.3a — the worker is active in more than one Pariwar: the choice renders INLINE (the token stays in this state only).
        setWorkerChoice({ selectToken: res.selectToken, registrations: res.registrations })
      } else {
        // Multi-Pariwar — the Passport scope-selection UI defers (R2).
        setNotice(t('auth.otp_sent', { mobile }))
      }
    } catch (e) {
      // ── Story 10.19 (AC10) — a terminated member must NOT be told their correct code was wrong ──
      //
      // ⚠ THIS IS THE OUTER CATCH, AND THAT IS THE POINT. The `auth.rejoin_locked` precedent above
      // sits in the INNER `catch (createErr)` around `signupCreate` — the SIGNUP path.
      // `auth.member_terminated` is thrown by `completeMemberLogin` on the VERIFY path, so it lands
      // here. A branch added to the inner catch would never be reached by this response.
      //
      // Keyed on `ApiError.code`, never a bare 403 — the technique the rejoin-locked precedent
      // establishes. Placed AHEAD of the 429/generic ternary, which otherwise resolves this to
      // `auth.otp_error_invalid`: "invalid code", to a member whose code was correct. That is the
      // copy-truth defect class this story closes.
      //
      // ⛔ Not "login failed". OTP verification SUCCEEDED and identity was verified; session issuance
      // was denied (Decision `2026-08-10-098` clause 3).
      if (e instanceof ApiError && e.code === 'auth.member_terminated') {
        // The structured notice (AC4). `summary` is deliberately not forwarded — it is
        // `{ available: false }` until Story 10.20, and the surface renders no element for it.
        //
        // Runtime-validated, not just cast: `details` crosses an HTTP boundary, so a malformed or
        // unexpected shape must degrade to "absent" rather than pass a non-string into a router
        // param (which the terminated screen would then render or format as-is).
        const raw = e.details && typeof e.details === 'object' ? (e.details as Record<string, unknown>) : {}
        const groundLabelKey = typeof raw.ground_label_key === 'string' ? raw.ground_label_key : undefined
        const effectiveAt = typeof raw.effective_at === 'string' ? raw.effective_at : undefined
        // Story 6.22d (AC12) — a Trust ban stands: the screen adds the ban line. Only a literal `true` counts.
        const banned = raw.banned === true
        // `further_communication` (AC10) — forwarded as a presence flag, not hardcoded on the
        // terminated screen: an absent element must render nothing there, never placeholder text.
        const hasFurtherCommunication =
          raw.further_communication !== null &&
          typeof raw.further_communication === 'object' &&
          raw.further_communication !== undefined
        // Story 6.30 AL6 (iv) — the termination surface WINS over any link target.
        clearLinkTarget()
        router.replace({
          pathname: '/(auth)/terminated',
          params: {
            ...(groundLabelKey ? { groundLabelKey } : {}),
            ...(effectiveAt ? { effectiveAt } : {}),
            ...(hasFurtherCommunication ? { hasFurtherCommunication: 'true' } : {}),
            ...(banned ? { banned: 'true' } : {}),
          },
        })
        return
      }
      // Story 13.3a (AC3) — a worker whose registration left `active` under the sign-in lock: the refusal screen (the Panel's line),
      // ⛔ "invalid code" (their code was right).
      if (e instanceof ApiError && e.code === 'field_worker.not_active') {
        router.replace('/(auth)/field-worker-refused')
        return
      }
      // Story 13.3d (AC11; `2026-12-07-559` (i), `-571` Q3 A) — the VERIFY refused to start a membership on a number that belongs to a field
      // worker (waiting, working or suspended): the ratified joining line, ⛔ "invalid code" (the code was right). No session; the link
      // target is cleared, as for the terminated member above.
      if (e instanceof ApiError && e.code === 'auth.number_belongs_to_field_worker') {
        clearLinkTarget()
        router.replace('/(auth)/field-worker-number')
        return
      }
      setError(
        e instanceof ApiError && e.status === 429
          ? t('auth.otp_error_rate_limit')
          : t('auth.otp_error_invalid'),
      )
    } finally {
      setBusy(false)
    }
  }

  async function onResend(): Promise<void> {
    if (!mobile) return
    setError(null)
    try {
      await memberAuth.requestOtp(mobile)
      setNotice(t('auth.otp_sent', { mobile }))
    } catch {
      setError(t('auth.otp_error_rate_limit'))
    }
  }

  if (workerChoice !== null) {
    return (
      <YStack flex={1} justify="center" gap="$4" px="$6" bg="$background">
        <WorkerPariwarSelect
          selectToken={workerChoice.selectToken}
          registrations={workerChoice.registrations}
          onSignedIn={signInWorker}
        />
      </YStack>
    )
  }

  return (
    <YStack flex={1} justify="center" gap="$4" px="$6" bg="$background">
      <H2>{t('auth.otp_prompt')}</H2>
      <Paragraph color="$colorPress">{t('auth.otp_help', { mobile: mobile ?? '' })}</Paragraph>
      <Input
        value={otp}
        onChangeText={setOtp}
        keyboardType="number-pad"
        placeholder="••••••"
        maxLength={8}
        autoFocus
        accessibilityLabel={t('auth.otp_prompt')}
      />
      {error ? <Text color="#C0392B">{error}</Text> : null}
      {notice ? <Text color="#1E8E3E">{notice}</Text> : null}
      <Button theme="accent" disabled={busy} onPress={onSubmit}>
        {busy ? <Spinner /> : t('auth.verify')}
      </Button>
      <Button chromeless onPress={onResend}>
        {t('auth.resend')}
      </Button>
    </YStack>
  )
}
