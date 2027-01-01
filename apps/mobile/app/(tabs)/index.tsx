import { ScrollView } from 'react-native'
import { YStack } from 'tamagui'

import { ActiveContributionCard } from 'components/active-contribution/ActiveContributionCard'
import { ViewContributorsEntry } from 'components/contributor-list/ViewContributorsEntry'
import { SahyogVivranEntry } from 'components/sahyog-vivran/SahyogVivranEntry'
import { StatementEntry } from 'components/nominee-console/StatementEntry'
import { ClaimProxyFlowEntry } from 'components/claim/ClaimProxyFlowEntry'
import { MemorialEntry } from 'components/memorial-authorship/MemorialEntry'
import { ClaimPointOfContactEntry } from 'components/claim/ClaimPointOfContactEntry'
import { DataExportEntry } from 'components/data-export/DataExportEntry'
import { LifeEventsEntry } from 'components/life-events/LifeEventsEntry'
import { OfferSection } from 'components/offer-shelf/OfferSection'
import {
  NotificationSettingsEntry,
  TelegramNotificationSettingsEntry,
} from 'components/notifications/NotificationSettingsEntry'
import { AppNotificationsEntry } from 'components/notifications/AppNotificationsEntry'
import { LanguageSettingsEntry } from 'components/settings/LanguageSettingsEntry'
import { TermsEntry } from 'components/settings/TermsEntry'
import { PrivacyPolicyLink } from 'components/settings/PrivacyPolicyLink'
import { MembershipStatusEntry } from 'components/member-status/MembershipStatusEntry'
import { PoolOnboardingSettingsEntry } from 'components/pool-onboarding/PoolOnboardingSettingsEntry'
import { LockInClockWidget } from 'components/lock-in/LockInClockWidget'
import { JoiningFeeHomeCard } from 'components/fee/JoiningFeeHomeCard'
import { DraftHomeCard } from 'components/registration-draft/DraftNotices'
import { RenewalStatusWidget } from 'components/renewal/RenewalStatusWidget'
import { WithdrawalEntry } from 'components/withdrawal/WithdrawalEntry'
// Story 13.3a (`2026-12-07-561`) — every member's understated "Sign out" entry, directly above the withdrawal entry (it asks first).
import { SignOutEntry } from 'components/settings/SignOutEntry'
import { YogdaanBahiEntry } from 'components/yogdaan-bahi/YogdaanBahiEntry'
import { PeerRequestEntry } from 'components/peer-request/PeerRequestEntry'
import { KnownPeopleRequestEntry } from 'components/known-people/KnownPeopleRequestEntry'
import { NomineeLinkRequestEntry } from 'components/nominee-links/NomineeLinkRequestEntry'
import { HomePromptCards } from 'components/home/HomePromptCards'
import { AnnouncementChannelsCard } from 'components/home/AnnouncementChannelsCard'
import { IdentityCheckNoticeCard } from 'components/identity-check/IdentityCheckNoticeCard'
import { AnnouncementChannelsEntry } from 'components/notifications/AnnouncementChannelsEntry'
import { InviteTeachersEntry } from 'components/invite/InviteTeachersEntry'

// Tab 1 — home. The My Pool card (Story 8.2 — the first Epic-8 SURFACE) is now the TOPMOST element:
// for an `active` member assigned to a pool whose cycle alert is `live` it renders the contribution
// card (pool + deceased-member family + amount + days-remaining + confirmed progress + tone gradient +
// ≥56pt contribute CTA); for everyone else it self-suppresses (renders null) and the stack below shows
// unchanged (fail-soft). It sits ABOVE the lock-in / renewal widgets (they apply to different lifecycle
// phases and are mutually exclusive with an active-contribution member in practice).
//
// Below it, the lock-in clock widget (Story 3.7): for a member in `lock-in`
// it renders the countdown + clause ref + unlock date; for everyone else it returns null and the home
// content below shows unchanged (fail-soft — a failed status fetch simply renders nothing).
//
// Below it, the renewal-status widget (Story 3.8): for a PAID member whose renewal is due / in grace /
// lapsed it renders the renewal state + a UPI "Renew membership" CTA; for everyone else it self-suppresses
// (the two widgets are mutually exclusive in practice — lock-in is pre-active, renewal is post-lock-in).
//
// Below those: the Yogdaan Bahi pattern per UX spec §8 + lines 805 + 1156 (P0-5 measurement target —
// P1 Devanagari rendering + P5 list-performance baseline). The Epic-8 "My Pool" / Panchayat home
// stack eventually owns this surface (AC3 forward-compat).
export default function YogdaanTab() {
  return (
    // Code review (2026-07-27, Story 9.7 emulator spot-check) — this stack had no ScrollView. It never
    // mattered while every entry self-suppressed to a short row, but Story 9.7's inline <SelfVerifySurface>
    // (pill + explanation + two upload buttons + <CallHelplineCTA>) can push total content past one screen;
    // on the bare `flex={1}` YStack that was observed COMPRESSING the tail entries to near-zero height
    // (a live-emulator-only finding — an unreachable ≥56pt button + a vanished "always-reachable" helpline
    // CTA, invisible to the source-scan test harness). A ScrollView is the correct fix regardless of cause.
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <YStack flex={1}>
        {/* Story 8.2 — the My Pool card, TOPMOST. Self-suppresses unless the member is active + assigned
            to a pool whose cycle alert is live. The Epic-8 home anchor of the 90-second contribution loop. */}
        <ActiveContributionCard />
        {/* Story 8.3 — the "View contributors" affordance (just below the card, NOT inside it — D8). Navigates
            to the Live Contributor List view; self-suppresses in lock-step with the card. */}
        <ViewContributorsEntry />
        {/* Story 11b.10 — the `live`-drive INBOUND PATH (AC4, D4). `2026-09-03-184` (A) ratified that
            a live drive should be publicly REACHABLE and (B) made its address unguessable, which
            removed the only way anyone HAD of getting there — so this entry is the other half of
            ONE deliverable, not a nice-to-have. Beside the card, ⛔ NOT inside it (Story 8.3 D8);
            self-suppresses in LOCK-STEP with the card, because an entry that outlived it would be a
            dead link. ⛔ NOT on the Shradhanjali tab, which is a sample-data prototype (D4). */}
        <SahyogVivranEntry />
        {/* Story 7.25 (AC1, DL2; `2026-12-31-762` Q1 A) — the family's way to its bank statement page: renders NOTHING unless this account's member has a drive
            that is open, or closed and not yet Verified. High on purpose: a family must find it. BELOW the My Pool card, which stays topmost. */}
        <StatementEntry />
        {/* Story 6.27a (PM2 / PM11) — "The Trust has asked you about a member": renders NOTHING unless a request the
            Trust has TEXTED is open (DARK until 6.27c texts anyone). 6.30's copy promises it here (`app-links.json`
            `body.home_screen`) — a bare `/peer-request` after login lands here. ⭐ BELOW the My Pool card and its
            lock-step siblings (second-pass review S31): Story 8.2's AC keeps that card the TOPMOST element. */}
        <PeerRequestEntry />
        {/* Story 6.36b (AC6) — "Someone has named you": renders NOTHING unless a request naming the member is open, and
            only for an `active` member (the server's ONE 403 leaves it empty). In the app only — ⛔ SMS, push, WhatsApp. */}
        <KnownPeopleRequestEntry />
        {/* Story 6.36e (AC5, NE6) — "Someone has named you as their nominee": renders NOTHING unless a mark naming the member
            is open, and only for a member who may answer. AFTER the people card, BEFORE the prompt cards (My Pool stays
            topmost). In the app only — ⛔ SMS, push, WhatsApp. */}
        <NomineeLinkRequestEntry />
        {/* Story 6.36c (AC6; RV7) — the reminder cards: ONE at a time (a suggested workplace, add your workplace, someone can
            no longer be asked, a new workplace, a campaign, invite your colleagues). Self-suppresses on load / error / no
            card; BELOW the My Pool card (Story 8.2 keeps it topmost). In the app only — ⛔ SMS, push, WhatsApp. */}
        <HomePromptCards />
        {/* Story 5.14 (FS9 (a), FS11 (a)) — the ONE calm ask to follow the Trust's announcement channels: its own query, shown once per
            phone per account, and NOTHING while the channels are off or no link is set. Directly after the prompt cards. */}
        <AnnouncementChannelsCard />
        {/* Story 3.13a (DL1, `-508` / `-509`) — "We could not confirm your identity yet": renders NOTHING unless staff could ⛔
            confirm the member's typed-in identity and they still await a check; the reason + how to arrange it, one button to ask
            for help. Directly ABOVE the lock-in widget (BELOW the My Pool card). In the app only — ⛔ SMS, push, WhatsApp. */}
        <IdentityCheckNoticeCard />
        <LockInClockWidget />
        {/* Story 3.17 (DL6 (a)) — "Membership fee" (joined without paying — pay at any time) or, Story 3.18 (DL1), "Finish
            joining" for ANY member who has not joined (whatever the fee switch), opening the first outstanding step. At most
            one; NOTHING on load / error / neither, and none while the read is refreshing (review R1). */}
        <JoiningFeeHomeCard />
        {/* Story 13.9 (AC8, I16) — someone started a registration for this person: said here until they Submit, whatever the card above does. */}
        <DraftHomeCard />
        <RenewalStatusWidget />
        {/* Story 12.3 (QE22) — the member's partner offers: AFTER the Trust's own requests, notices and status widgets (the
            Trust's business first), above the settings-style entries; still below the My Pool card (FR-65). Story 12.4 — behind
            its gate: the shelf exists only on a fresh "yes, there is a section"; for a frozen or death-reported member it is never
            mounted, never asked for, never cached. Renders NOTHING otherwise — ⛔ heading, ⛔ empty state, ⛔ placeholder. */}
        <OfferSection />
        <LifeEventsEntry />
        {/* Story 6.2 — Ravi-mode claim-filing entry (understated; opens the (claim) proxy flow). The
            ONLY entry surface in 6.2 (the helpline deep-link handover is Story 6.3). */}
        <ClaimProxyFlowEntry />
        {/* Story 11b.4 — the family memorial entry (shown ONLY when the `entry` probe says there is a closed drive). */}
        <MemorialEntry />
        {/* Story 6.12 — the persistent post-filing point-of-contact entry (self-suppresses when the member
            has no filed claim on record). Re-opens the named-human shepherd view (R3). */}
        <ClaimPointOfContactEntry />
        {/* Story 4.7 — the member-facing MemberStatusPanel entry (own status; Hindi-first, a11y). */}
        <MembershipStatusEntry />
        {/* Story 7.10 — LIVE re-view entry into the pool-engine onboarding tutorial (re-viewable anytime). */}
        <PoolOnboardingSettingsEntry />
        {/* Story 8.6 — the Yogdaan Bahi (contribution passbook) now lives on its OWN full-height screen
            (app/(contribution)/yogdaan) so its FlatList owns the scroll (AC4/D5). This understated entry
            navigates in; the inline home mount (the P0-5 measurement scaffold) is retired. */}
        <YogdaanBahiEntry />
        {/* Story 5.15 — whether the Trust's notices come to this phone: directly above the language. */}
        <AppNotificationsEntry />
        {/* Story 6.35 (LS6 (a)) — understated app-language entry ("भाषा / Language"), above the notification one. */}
        <LanguageSettingsEntry />
        {/* Story 2.8 (`2026-12-31-755` DL6) — the way back to the terms after joining: a link to the public page. */}
        <TermsEntry />
        {/* Story 2.9 (`2027-01-01-775` DL4) — the Privacy Policy, a link to the public page like the terms, in the same quiet look. */}
        <YStack px="$6" py="$3" opacity={0.6}>
          <PrivacyPolicyLink words="title" />
        </YStack>
        {/* Story 5.4 — understated notification-settings (WhatsApp opt-in) entry (a member choice). */}
        <NotificationSettingsEntry />
        {/* Story 5.5 — understated Telegram opt-in entry (a member choice; the mirror side-channel). */}
        <TelegramNotificationSettingsEntry />
        {/* Story 5.14 — understated entry into the Trust's announcement channels (shown only while a link exists). */}
        <AnnouncementChannelsEntry />
        {/* Story 13.7 (QE4 A, QE11 A) — "Invite a colleague": always there and always quiet (⛔ card, ⛔ badge) for a member who has JOINED;
            absent until Home's own three reads say so, while a death report stands, and for a member the Trust has removed (13.7a). */}
        <InviteTeachersEntry />
        {/* Story 3.11 — understated DPDPA data-export entry (a member right, framed neutrally). */}
        <DataExportEntry />
        <SignOutEntry />
        {/* Story 3.10 — understated voluntary-withdrawal entry at the very bottom (deliberate, not encouraged). */}
        <WithdrawalEntry />
      </YStack>
    </ScrollView>
  )
}
