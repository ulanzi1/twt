// AppealStatusCard — the member-facing appeal surface (Story 6.16, Task 9; AC7).
//
// Shows a denied claimant their appeal eligibility (no deadline, D-E) + a "file appeal" affordance, and the
// appeal's stage/outcome as it progresses. On an exhausted (Stage-3-uphold) outcome it surfaces the D-G
// external-remedy disclosure (exhausting the internal appeal does NOT waive external legal/consumer-forum
// recourse). Bilingual + tone-guide compliant (the dignified "fursat" register), copy in claim.json. The
// AR-61 helpline fallback rides the existing <CallHelplineCTA>. Filing an appeal has no OTP/step-up (a denied
// family's right to appeal must be low-friction — see the friction-budget ledger).
//
// ⭐ Story 6.40 (`2026-12-15-592`) — MOUNTED on the post-filing claim screen by <AppealStatusSection>. Three changes while it is:
//   · a refusal whose appeal is filed through the helpline (`showHelplineAppeal`, DL2 (iv)) shows the "you can ask" line and ⛔
//     the button, ⛔ "no time limit" (that refusal has a time limit) — the card's own <CallHelplineCTA /> is the way to ask;
//   · the button carries `accessibilityState` (Tamagui's `disabled` goes stale for a11y) and the one-line-text fix: a Tamagui 2
//     Button cuts its string child to ONE line on native, so it gets `height="auto"` + `noTextWrap` and its own wrapping
//     <Text> (only a device proves the layout — the render harness mocks Tamagui);
//   · `fileError` shows `appeal.file_error` under the button (DL5 — the container decides when).
// The <CallHelplineCTA /> stays UNCONDITIONAL (TR5): in the usual decided-claim state it is the only one on the screen.

import { Button, Paragraph, Text, YStack } from 'tamagui'

import { useClaimT } from '../../lib/claim-i18n'
import { type MemberAppealStatus, deriveAppealView } from '../../lib/appeal-status'
import { CallHelplineCTA } from './CallHelplineCTA'

export interface AppealStatusCardProps {
  status: MemberAppealStatus
  /** Fired when the claimant taps "file appeal" (the container POSTs the initiate route). */
  onFileAppeal: () => void
  /** True while the initiate request is in flight. */
  filing?: boolean
  /** ⭐ Story 6.40 (DL5) — the ask failed and a re-read did ⛔ show it filed: `appeal.file_error` under the button. */
  fileError?: boolean
  /** ⭐ Story 6.43 (AC1) — the family's two boxes, between the stage line and the helpline button. The container decides when. */
  family?: React.ReactNode
}

export function AppealStatusCard({ status, onFileAppeal, filing, fileError, family }: AppealStatusCardProps): React.ReactElement {
  const t = useClaimT()
  const view = deriveAppealView(status)

  // Nothing appeal-relevant to show (e.g. the claim is not denied and no appeal exists) — the AR-61 helpline
  // CTA still renders unconditionally below (a claimant in an unmapped state must not silently lose it, the
  // 6.16 review finding).

  return (
    <YStack gap="$3" testID="appeal-status-card">
      {view.showFileAffordance ? (
        <YStack gap="$2" testID="appeal-file-affordance">
          {/* Story 6.39 (`-473` Q3 B) — the reason the family is told, joined into the line (6.39b: the joining wait; 6.39c: a lapse). */}
          <Paragraph testID="appeal-eligible-line">{t(view.eligibleKey)}</Paragraph>
          <Paragraph size="$2" opacity={0.7}>
            {t('appeal.no_deadline')}
          </Paragraph>
          <Button
            height="auto"
            minH={48}
            py="$2"
            noTextWrap
            accessibilityRole="button"
            accessibilityLabel={t('appeal.file_button')}
            accessibilityState={{ disabled: filing === true }}
            disabled={filing}
            onPress={onFileAppeal}
            testID="appeal-file-button"
          >
            <Text shrink={1} text="center">
              {t('appeal.file_button')}
            </Text>
          </Button>
          {fileError ? <Paragraph testID="appeal-file-error">{t('appeal.file_error')}</Paragraph> : null}
        </YStack>
      ) : null}

      {view.showHelplineAppeal ? (
        // ⭐ Story 6.40 (DL2 (iv)) — "you can ask us to look at it again", and the CTA below is how: ⛔ button, ⛔ "no time limit".
        <Paragraph testID="appeal-helpline-line">{t('appeal.eligible')}</Paragraph>
      ) : null}

      {/* ⭐ Story 6.41 (`2026-12-28-698` item 2) — why it was refused stays while the review is going on; the review line stands below it. */}
      {view.reasonKey ? <Paragraph testID="appeal-reason-line">{t(view.reasonKey)}</Paragraph> : null}

      {view.statusKey ? (
        <Paragraph testID="appeal-status-line">{t(view.statusKey)}</Paragraph>
      ) : null}

      {family}

      {view.showReversed ? <Paragraph testID="appeal-reversed">{t('appeal.reversed')}</Paragraph> : null}

      {view.showExhausted ? (
        <YStack gap="$2" testID="appeal-exhausted">
          <Paragraph>{t('appeal.upheld_final')}</Paragraph>
          {view.showExternalRemedy ? (
            <Paragraph size="$2" testID="appeal-external-remedy">
              {t('appeal.external_remedy')}
            </Paragraph>
          ) : null}
        </YStack>
      ) : null}

      <CallHelplineCTA />
    </YStack>
  )
}
