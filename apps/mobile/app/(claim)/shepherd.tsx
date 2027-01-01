// The family's request page (Story 6.44: the status line on top) — first built as the point-of-contact re-entry screen (Story 6.12, Task 5; AC3 / R3).
//
// The persistent, re-reachable shepherd view opened from the home-surface <ClaimPointOfContactEntry>
// (R3 — the acknowledgement card alone is a one-shot end-of-wizard terminal; this makes the point-of-
// contact view reachable AFTER filing). Reads the filed `claimCaseId` from the route params and renders
// the SAME <ShepherdContactCard>. Read-only; grief-mode.
//
// ── Story 6.21b (D3) — the death-certificate notice ──────────────────────────────────────────────
// Above the shepherd card (below it until Story 6.44): a `<DeathCertificateNotice>` fed by the SAME `useDeathCertificateStatus`
// hook the replacement screen uses (D1's marker precedence, pure/tested). REFETCHES ON FOCUS
// (`useFocusEffect`) — `router.back()` from the replacement screen does not remount this screen, so a
// focus-only refetch is the only way the family sees the post-upload state without a manual reload.
//
// ── Story 6.40 (`2026-12-15-592` item 3, DL3) — the family's appeal card ────────────────────────────────────────
// <AppealStatusSection> BELOW the certificate notice: it renders only for a refused claim, an appeal journey, or a
// closure for no response — a live claim shows ⛔ card. This is how a refused family reaches
// the card: from Home (the claim ENTRY routes a `denied` claim to the wizard, `-249` §2 — ⛔ changed). The stack sits
// in a ScrollView: at font 2.0 the card would push its button and "back to home" off screen. Since Story 6.43 the card has a text box:
// `keyboardShouldPersistTaps`, or the first press on "Send" would only close the keyboard; and `KeyboardAvoidingView`, or the keyboard covers the box (seen on the
// emulator: the window does ⛔ shrink). It counts from the top of the WINDOW, so it is told where
// this screen starts, below the status bar AND the header (`measureInWindow` leaves the first out on Android).
//
// ── Story 6.44 (`2026-12-16-596` item 2; `2026-12-31-770` Q3 A) — the status line ───────────────────────────────────────────
// From top to bottom: the title, <RequestStatusLine>, the certificate notice, the contact card, the appeal card. The notice follows the line, because "We need a
// document from you to go on." must have its button right under it; for a refused claim it renders nothing, so that page keeps its order.
//   · a CLOSED request says so once (DL9): the line and ONE helpline button. The certificate notice ("This request has been closed…") is left out while the line
//     stands — ⛔ when the step could ⛔ be read — and the line has ⛔ button where the appeal card brings its own.
//   · closed or completed, nobody ever named ⇒ ⛔ contact card: "Their name will appear here" would be a promise.
//   What stands and who brings the helpline button is decided in ONE place, `requestPageView` (`lib/request-status.ts`), also for a reading that is late or failed.

import { useCallback, useRef, useState } from 'react'
import { KeyboardAvoidingView, ScrollView, View } from 'react-native'

import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router'
import { Button, H2, Paragraph, YStack } from 'tamagui'

import { AppealStatusSection } from '../../components/claim/AppealStatusSection'
import { CallHelplineCTA } from '../../components/claim/CallHelplineCTA'
import { DeathCertificateNotice } from '../../components/claim/DeathCertificateNotice'
import { RequestStatusLine } from '../../components/claim/RequestStatusLine'
import { ShepherdContactCard } from '../../components/claim/ShepherdContactCard'
import { appealStatusToRender, hasAppealSomethingToSay, useMemberClaimStatusQuery } from '../../components/claim/useMemberClaimStatusQuery'
import { useClaimT } from '../../lib/claim-i18n'
import { requestPageView } from '../../lib/request-status'
import { useDeathCertificateStatus } from '../../lib/use-death-certificate-status'

export default function ShepherdScreen(): React.ReactElement {
  const t = useClaimT()
  const router = useRouter()
  const params = useLocalSearchParams<{ claimCaseId?: string }>()
  const claimCaseId = typeof params.claimCaseId === 'string' ? params.claimCaseId : undefined
  // Re-read on foreground too (a shepherd can sit open in the background — `-249` §1's class).
  const certificate = useDeathCertificateStatus(claimCaseId, { refetchOnForeground: true })

  // The same key as <AppealStatusSection>'s, so ONE request serves both. The line needs the last read to have SUCCEEDED; the appeal card keeps its last good one.
  const claimStatus = useMemberClaimStatusQuery(claimCaseId)
  const shown = appealStatusToRender(claimStatus)
  const page = requestPageView({
    answer: shown,
    lastReadOk: claimStatus.isSuccess,
    // ⛔ `isError`: with ⛔ data a new try sets the query back to "pending", and the page would blink on every focus.
    neverRead: shown === undefined && claimStatus.errorUpdateCount > 0,
    certificate,
    hasAppealCard: shown !== undefined && hasAppealSomethingToSay(shown),
  })

  // ONE replacement screen per press — a double tap would push two, and after the top one's upload the
  // lower one's stale read would still offer the picker (a second upload while the first is processing,
  // D1 rule 4's case). Re-armed whenever this screen regains focus (code review 2026-09-27).
  const openingRef = useRef(false)
  const refetchCertificate = certificate.refetch
  useFocusEffect(
    useCallback(() => {
      openingRef.current = false
      void refetchCertificate()
    }, [refetchCertificate]),
  )

  const screenRef = useRef<View>(null)
  const [top, setTop] = useState(0)

  return (
    <View ref={screenRef} style={{ flex: 1 }} onLayout={() => screenRef.current?.measure((_x, _y, _w, _h, _pageX, pageY) => setTop(pageY))}>
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={top} style={{ flex: 1 }}>
    <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <YStack flex={1} p="$4" gap="$4" pt="$6">
        <H2 lineHeight="$10">{t('shepherd.screen_title')}</H2>
        {claimCaseId ? (
          <>
            <RequestStatusLine view={page.line} helplineButton={page.lineHelpline} noticeSaysClosed={page.noticeSaysClosed} />
            {certificate.notice && page.notice ? (
              <DeathCertificateNotice
                notice={certificate.notice}
                onUploadPress={() => {
                  if (openingRef.current) return
                  openingRef.current = true
                  router.push(`/(claim)/certificate-replacement?claimCaseId=${encodeURIComponent(claimCaseId)}`)
                }}
              />
            ) : null}
            <ShepherdContactCard claimCaseId={claimCaseId} unassigned={page.unassigned} helplineButton={page.contactHelpline} />
            {page.pageHelpline ? <CallHelplineCTA /> : null}
            {/* ⛔ Mounted later: it reads the same query, and a second user that mounts after the answer asks for it again. */}
            <AppealStatusSection claimCaseId={claimCaseId} hidden={!page.appealCard} />
          </>
        ) : (
          <Paragraph color="$colorPress">{t('shepherd.not_assigned')}</Paragraph>
        )}
        <Button size="$4" chromeless onPress={() => router.replace('/(tabs)')}>
          {t('shepherd.back_home')}
        </Button>
      </YStack>
    </ScrollView>
    </KeyboardAvoidingView>
    </View>
  )
}
