// Relationship confirm → intake (Story 6.2, Task 6; AC3).
//
// THE node that emits `claim.intake_initiated` (→ freezes the deceased's account). Ravi picks his
// relationship to the deceased and confirms; the screen calls `claimApi.initiateIntake`, which
// mints the claim_case_id server-side. Idempotent server-side: a re-tap returns the same claim. On
// success it persists the claimCaseId to the draft and advances to the document step — unless the claim came back CLOSED
// (Story 6.28 OP10: the death is already paid on another claim), which routes to the calm closed screen instead.
//
// If the handover-trust elevation has lapsed the server returns 403 `auth.step_up_required` (keyed
// on error.code, NOT bare 403 — the 3.9/3.10 step-up lesson) → route back to the handover-OTP step.

import { useState } from 'react'

import { ApiError } from '@twt/api-client'
import { useRouter } from 'expo-router'
import { Button, Paragraph, Spinner, Text, ToggleGroup, YStack } from 'tamagui'

import { ClaimProxyFlowShell } from '../../components/claim/ClaimProxyFlowShell'
import { claimApi } from '../../lib/claim-api'
import { boundClaimEntryRead, mayRecordClosedClaimPointer } from '../../lib/claim-entry-gate'
import { fetchClaimEntryReadOutcome } from '../../lib/fetch-claim-entry-outcome'
import { getFiledClaimCaseId, setFiledClaimCaseId } from '../../lib/filed-claim'
import { useClaimT } from '../../lib/claim-i18n'
import { useClaimMemberName } from '../../lib/use-claim-member-name'
import { loadClaimDraft, saveClaimDraft } from '../../lib/claim-draft'
import { CLAIM_INTAKE_REFUSED_CODE } from '../../lib/cannot-file-copy'
import { isRefileHeld, REFILE_HELD_VARIANT, REFILE_REQUIRES_CONFIRMATION_CODE } from '../../lib/refile-helpline-copy'
import { useSession } from '../../lib/session-context'

const RELATIONSHIPS = ['spouse', 'child', 'parent', 'sibling', 'other'] as const
type Relationship = (typeof RELATIONSHIPS)[number]

export default function RelationshipScreen(): React.ReactElement {
  const t = useClaimT()
  const router = useRouter()
  const { session } = useSession()
  // `2026-10-27-409` — the member's registered name (Pariwar form); `member_fallback` until it answers, or with ⛔ name.
  const name = useClaimMemberName()
  // Resume: restore a previously-picked relationship instead of always starting unselected (AC6).
  const [relationship, setRelationship] = useState<Relationship | null>(
    () => (session?.memberId && loadClaimDraft(session.memberId).relationship) || null,
  )
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onConfirm(): Promise<void> {
    if (!relationship) return
    setBusy(true)
    setError(null)
    try {
      const res = await claimApi.initiateIntake({ relationship })
      // ⭐ Story 6.28 (OP10) — the death is already paid on another claim, so the filing was CLOSED at once (H(ii)): the calm
      // closed screen, ⛔ never the wizard (uploads are refused on a closed claim), ⛔ no draft `lastStep`. The closed claim
      // becomes the filed-claim pointer ONLY when ⛔ none is on record or the recorded one reads terminal — so re-entry
      // goes through the entry gate's `claim_closed` bit, ⛔ never a fresh wizard minting another closed claim.
      if (res.state === 'closed') {
        // ⭐ Code review chunk 3/4 — the server-side closure already SUCCEEDED (that's what `res.state === 'closed'`
        // means); the pointer below is a local bookkeeping optimization, ⛔ never the gate (OP2 is). A failure
        // recording it must ⛔ never surface as the generic error screen for what is, to the member, a successful
        // outcome — so it is isolated in its own try/catch rather than the outer one.
        const memberId = session?.memberId
        if (memberId) {
          try {
            const recorded = getFiledClaimCaseId(memberId)
            const outcome = recorded === null ? null : await boundClaimEntryRead(fetchClaimEntryReadOutcome(recorded))
            if (mayRecordClosedClaimPointer(recorded !== null, outcome)) setFiledClaimCaseId(memberId, res.claimCaseId)
          } catch (e) {
            // Best-effort — the closed-helpline screen below is still correct either way. Logged (code review
            // chunk 3/4 round 2) so a recurring failure here is visible instead of silent.
            console.error('[relationship] filed-claim pointer recording failed', e)
          }
        }
        router.replace('/(claim)/closed-helpline')
        return
      }
      if (session?.memberId) {
        saveClaimDraft(session.memberId, { relationship, claimCaseId: res.claimCaseId, lastStep: 'relationship' })
      }
      router.push('/(claim)/consent')
    } catch (e) {
      // A lapsed handover-trust elevation → return to the OTP step (keyed on the CODE).
      if (e instanceof ApiError && e.code === 'auth.step_up_required') {
        router.replace('/(claim)/handover-otp')
        return
      }
      // Story 6.19c (`-273` §9) — the death's last claim was closed for no response and ⛔ no re-file confirmation is
      // recorded (a phone without the filed-claim pointer reaches the wizard): the SAME calm helpline state.
      if (e instanceof ApiError && e.code === REFILE_REQUIRES_CONFIRMATION_CODE) {
        // ⭐ Story 6.22f (DL7) — or a District Admin must check the claim first: the same state, its own words, ⛔ reason.
        if (isRefileHeld(e.details)) {
          router.replace({ pathname: '/(claim)/refile-helpline', params: { variant: REFILE_HELD_VARIANT } })
          return
        }
        router.replace('/(claim)/refile-helpline')
        return
      }
      // Story 6.38 (DL10; `2026-10-30-423` Q3 B) — the claim door refused: the person was ⛔ a member when the death was
      // first reported. ⛔ Claim was kept, so ⛔ draft is saved; the calm state carries ONE general reason (⛔ which case).
      if (e instanceof ApiError && e.code === CLAIM_INTAKE_REFUSED_CODE) {
        router.replace('/(claim)/cannot-file')
        return
      }
      setError(t('relationship.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ClaimProxyFlowShell deceasedName={name}>
      <YStack gap="$4" pt="$4">
        <Text fontSize="$7" fontWeight="700">
          {t('relationship.title', { name })}
        </Text>
        <Paragraph color="$colorPress">{t('relationship.help')}</Paragraph>
        <ToggleGroup
          type="single"
          orientation="vertical"
          value={relationship ?? ''}
          onValueChange={(v) => setRelationship((v || null) as Relationship | null)}
          disableDeactivation={false}
        >
          {RELATIONSHIPS.map((r) => (
            <ToggleGroup.Item key={r} value={r} aria-label={t(`relationship.${r}`)}>
              <Paragraph>{t(`relationship.${r}`)}</Paragraph>
            </ToggleGroup.Item>
          ))}
        </ToggleGroup>
        {error ? <Text color="#C0392B">{error}</Text> : null}
        <Button theme="accent" disabled={busy || !relationship} onPress={onConfirm}>
          {busy ? <Spinner /> : t('relationship.confirm')}
        </Button>
      </YStack>
    </ClaimProxyFlowShell>
  )
}
