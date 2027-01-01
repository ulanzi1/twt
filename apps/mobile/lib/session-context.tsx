// Member session context (Story 3.2, Task 10).
//
// Loads the persisted session from expo-secure-store on mount (session-resume —
// §2.2 line 1343: resume does not require OTP unless a force-re-OTP signal fires)
// and exposes signIn / signOut. The root layout's auth guard reads `session` +
// `isLoading` to redirect unauthenticated users to the login screen.
//
// Story 6.35 (2026-10-23, LS3 / LS5) — the app language is reconciled with the member's server record HERE: ONE effect
// keyed on `session?.memberId` (sign-in AND start with a stored session) and ONE app-level `AppState` → `active`
// listener (the resync), both calling `syncAppLanguage` (`lib/app-language.ts`). The FOUR member-data clear paths
// (sign-in, sign-out and the two refresh handlers below) do NOT clear the language keys (`app-language.v1`, `app-language.pending.v1`):
// they are a PHONE setting, like the OS language, and are kept DELIBERATELY — a pending choice tagged with another member
// is dropped by `syncAppLanguage` itself.
//
// Story 13.3a code review round 2 (decision B2, BigDev 2026-12-07; Task 4.2's "this file is NOT edited" amended BY NAME) — ONE edit:
// `signOut()` bounds its server logout with `withTimeout(…, CALL_TIMEOUT_MS)` inside the existing best-effort `try`, so the local clear
// that follows always happens within the bound. Nothing else in this file changed.

import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AppState } from 'react-native'

import type { MemberFullSession } from '@twt/contracts'
import { useLocale } from '@twt/i18n/react'

import { memberAuth } from './member-api'
import { syncAppLanguage } from './app-language'
import { clearLinkTarget } from './link-target'
import {
  clearSession,
  loadSession,
  saveSession,
  setRefreshRejectedHandler,
  setTerminatedDuringRefreshHandler,
  type StoredSession,
  type TerminationDuringRefresh,
} from './session'
import { clearAllMemberDrafts } from '../components/life-events/draft-store'
import { clearPeerRequestsCache } from '../components/peer-request/peer-request-cache'
import { clearKnownPeopleCache } from '../components/known-people/known-people-cache'
// Story 5.14 — the announcement channels' member read (keyed per account) and the home card's once-for-good dismissal.
import { clearAnnouncementChannelsCache } from '../components/announcement-channels/useAnnouncementChannelsQuery'
import { clearIdentityCheckNoticeCache } from '../components/identity-check/useIdentityCheckNoticeQuery'
// Story 3.17 code review R3 — the fee-status and lock-in-status reads are member data too (persisted 7 days, unscoped by account).
import { clearJoiningNextStepCache } from '../components/fee/joining-next-step-cache'
import { clearVyawasthaShulkStatusCache } from '../components/fee/useVyawasthaShulkStatusQuery'
import { clearLockInStatusCache } from '../components/lock-in/useLockInClockQuery'
// Story 3.19a (AC4) — the renewal-status read now decides Home's "Membership fee" request card (persisted 7 days, unscoped).
import { clearRenewalStatusCache } from '../components/renewal/useRenewalStatusQuery'
// Story 3.19a (`3.19a-D1`) — the status screen's validity read (the member's own status; persisted 7 days, unscoped).
import { clearMemberValidityCache } from '../components/member-status/useMemberValidityQuery'
import { clearMemberAppealStatusCache } from '../components/claim/member-appeal-status-cache'
import { clearAnnouncementCardDismissal } from './announcement-channels-dismissal'
import { clearNomineeLinksCache } from '../components/nominee-links/nominee-links-cache'
import { clearOffersCache } from '../components/offer-shelf/offers-cache'
import { clearHomeSectionsCache } from '../components/offer-shelf/home-sections-cache'
// Story 3.19b — the fee-cards gate (never persisted; cleared on every account change, directly after the home-sections gate).
import { clearFeeCardsCache } from '../components/fee/fee-cards-cache'
// Story 13.7 — the member's invite link and full name (in memory only; cleared on every account change).
import { clearInviteLinkCache } from '../components/invite/invite-link-cache'
// Story 7.22 — the member's polls: what they may see depends on whether THEY voted (in memory only; cleared on every account change).
import { clearPollsCache } from '../components/polls/polls-cache'
import { clearNomineeConsoleCache } from '../components/nominee-console/nominee-console-cache'
import { clearAnswerKeys } from '../components/workplace/suggestion-answer-key-cache'
import { clearSavedNames } from './known-people-saved-names'
// Story 3.15b code review P1 — the per-text announcement counter keys on the announced STRING, which can hold another member's name.
import { resetAnnouncementRepeats } from './announce-repeat'
import { uploadsAreFor } from './unsettled-uploads'
import { clearHomeCardDismissals, clearSessionSuggestionDismissals } from './home-card-dismissals'
import { queryClient } from './query-client'
import { clearRegistrationDraftCache } from './registration-draft-cache'
import { CALL_TIMEOUT_MS, withTimeout } from './with-timeout'

interface SessionContextValue {
  session: StoredSession | null
  isLoading: boolean
  signIn: (full: MemberFullSession) => Promise<void>
  signOut: () => Promise<void>
  /** Read at the actual handoff of a queued language write, including after this screen unmounts. */
  currentMemberId: () => string | null
  /**
   * Story 10.19 (AC5) — set when a background token refresh discovered the member was terminated.
   * The root layout's guard redirects to `/(auth)/terminated` when this is non-null, then clears it.
   */
  terminationNotice: TerminationDuringRefresh | null
  clearTerminationNotice: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }): ReactNode {
  const [session, setSession] = useState<StoredSession | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [terminationNotice, setTerminationNotice] = useState<TerminationDuringRefresh | null>(null)
  // Story 13.9a — whose unanswered photo sends hold the camera.
  useEffect(() => {
    if (session?.memberId !== undefined) uploadsAreFor(session.memberId)
  }, [session?.memberId])
  const { setLocale } = useLocale()
  // Story 6.35 (LS5) — the session's member NOW, read by the foreground listener and by an in-flight sync (a result for a
  // member who is no longer signed in is dropped) — ⛔ a stale closure.
  const memberIdRef = useRef<string | null>(null)
  const memberId = session?.memberId ?? null

  useEffect(() => {
    memberIdRef.current = memberId
    if (memberId === null) return
    void syncAppLanguage(memberId, { setLocale, currentMemberId: () => memberIdRef.current })
  }, [memberId, setLocale])

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return
      const current = memberIdRef.current
      if (current === null) return
      void syncAppLanguage(current, { setLocale, currentMemberId: () => memberIdRef.current })
    })
    return () => sub.remove()
  }, [setLocale])

  useEffect(() => {
    let active = true
    loadSession()
      .then((s) => {
        if (active) {
          memberIdRef.current = s?.memberId ?? null
          setSession(s)
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setTerminatedDuringRefreshHandler((notice) => {
      memberIdRef.current = null
      clearPeerRequestsCache(queryClient)
      // The SecureStore side is already cleared by `refreshAccessToken`; this is what makes that
      // clear REACTIVE — without it `session` stays stale in context and the root guard never fires.
      setSession(null)
      // Story 6.36b — the people-who-know-me lists (other members' names) and the names the member SAVED on this phone.
      clearKnownPeopleCache(queryClient)
      clearAnnouncementChannelsCache(queryClient)
      clearIdentityCheckNoticeCache(queryClient)
      clearVyawasthaShulkStatusCache(queryClient)
      clearJoiningNextStepCache(queryClient)
      clearLockInStatusCache(queryClient)
      clearRenewalStatusCache(queryClient)
      clearMemberValidityCache(queryClient)
      // Story 6.40 — the family's appeal-status read (a claim's refusal; ⛔ persisted, cleared here).
      clearMemberAppealStatusCache(queryClient)
      // Story 6.36e — the nominee marks (other members' names), the form session's matched contacts and pick.
      clearNomineeLinksCache(queryClient)
      // Story 12.3 — the member's partner offers (the shelf, the four details, the interests).
      clearOffersCache(queryClient)
      clearHomeSectionsCache(queryClient)
      clearFeeCardsCache(queryClient)
      clearInviteLinkCache(queryClient)
      clearPollsCache(queryClient)
      clearNomineeConsoleCache(queryClient)
      clearRegistrationDraftCache(queryClient)
      clearSavedNames()
      // Story 3.15b — the announcement repeat counter (its keys are announced strings, which can hold a name).
      resetAnnouncementRepeats()
      // Story 6.36c (fix-review) — the home cards' dismissals are now namespaced per account (`lib/home-card-dismissals`),
      // so they no longer need clearing here: this handler (registered once, at mount) cannot reliably name the OLD
      // account to target anyway, and a DIFFERENT account signing in next is already isolated by its own key.
      setTerminationNotice(notice)
      // Story 6.30 AL6 (iv) — the termination redirect WINS over any link target.
      clearLinkTarget()
    })
    // Story 6.30 AL6 (i) — every refresh refused with a 4xx but a 429 (Story 14.10) makes the SecureStore clear reactive too, so the
    // guard sends the member to login FROM the link's screen (and records it as the target).
    setRefreshRejectedHandler(() => {
      memberIdRef.current = null
      clearPeerRequestsCache(queryClient)
      setSession(null)
      clearKnownPeopleCache(queryClient)
      clearAnnouncementChannelsCache(queryClient)
      clearIdentityCheckNoticeCache(queryClient)
      clearVyawasthaShulkStatusCache(queryClient)
      clearJoiningNextStepCache(queryClient)
      clearLockInStatusCache(queryClient)
      clearRenewalStatusCache(queryClient)
      clearMemberValidityCache(queryClient)
      // Story 6.40 — the family's appeal-status read (a claim's refusal; ⛔ persisted, cleared here).
      clearMemberAppealStatusCache(queryClient)
      // Story 6.36e — the nominee marks (other members' names), the form session's matched contacts and pick.
      clearNomineeLinksCache(queryClient)
      // Story 12.3 — the member's partner offers (the shelf, the four details, the interests).
      clearOffersCache(queryClient)
      clearHomeSectionsCache(queryClient)
      clearFeeCardsCache(queryClient)
      clearInviteLinkCache(queryClient)
      clearPollsCache(queryClient)
      clearNomineeConsoleCache(queryClient)
      clearRegistrationDraftCache(queryClient)
      clearSavedNames()
      // Story 3.15b — the announcement repeat counter (its keys are announced strings, which can hold a name).
      resetAnnouncementRepeats()
      // Story 6.36c (fix-review) — see the comment above: the namespaced dismissal key makes this clear unnecessary.
    })
    return () => {
      setTerminatedDuringRefreshHandler(null)
      setRefreshRejectedHandler(null)
    }
  }, [])

  async function signIn(full: MemberFullSession): Promise<void> {
    // Block queued language writes BEFORE the secure-store bearer changes, not only after React commits the session.
    memberIdRef.current = null
    clearPeerRequestsCache(queryClient)
    clearKnownPeopleCache(queryClient)
    clearAnnouncementChannelsCache(queryClient)
    clearIdentityCheckNoticeCache(queryClient)
    clearVyawasthaShulkStatusCache(queryClient)
    clearJoiningNextStepCache(queryClient)
    clearLockInStatusCache(queryClient)
    clearRenewalStatusCache(queryClient)
    clearMemberValidityCache(queryClient)
    // Story 6.40 — the family's appeal-status read (a claim's refusal; ⛔ persisted, cleared here).
    clearMemberAppealStatusCache(queryClient)
    // Story 6.36e — the nominee marks (other members' names), the form session's matched contacts and pick.
    clearNomineeLinksCache(queryClient)
    // Story 12.3 — the member's partner offers (the shelf, the four details, the interests).
    clearOffersCache(queryClient)
    clearHomeSectionsCache(queryClient)
    clearFeeCardsCache(queryClient)
    clearInviteLinkCache(queryClient)
    clearPollsCache(queryClient)
    clearNomineeConsoleCache(queryClient)
    clearRegistrationDraftCache(queryClient)
    // Story 3.15b — the announcement repeat counter (its keys are announced strings, which can hold a name).
    resetAnnouncementRepeats()
    // Story 6.36c (fix-review) — the dismissal key is namespaced per account (`lib/home-card-dismissals`), so a
    // DIFFERENT account's dismissals are already isolated from this one; clearing here would ALSO lose a same-account
    // sign-out/sign-in's own dismissals, which is exactly the bug this fixed.
    const s: StoredSession = {
      accessToken: full.accessToken,
      accessTokenExpiresAt: full.accessTokenExpiresAt,
      refreshToken: full.refreshToken,
      memberId: full.memberId,
      pariwarId: full.pariwarId,
    }
    await saveSession(s)
    memberIdRef.current = s.memberId
    setSession(s)
  }

  async function signOut(): Promise<void> {
    memberIdRef.current = null
    clearPeerRequestsCache(queryClient)
    clearKnownPeopleCache(queryClient)
    clearAnnouncementChannelsCache(queryClient)
    clearIdentityCheckNoticeCache(queryClient)
    clearVyawasthaShulkStatusCache(queryClient)
    clearJoiningNextStepCache(queryClient)
    clearLockInStatusCache(queryClient)
    clearRenewalStatusCache(queryClient)
    clearMemberValidityCache(queryClient)
    // Story 6.40 — the family's appeal-status read (a claim's refusal; ⛔ persisted, cleared here).
    clearMemberAppealStatusCache(queryClient)
    // Story 6.36e — the nominee marks (other members' names), the form session's matched contacts and pick.
    clearNomineeLinksCache(queryClient)
    // Story 12.3 — the member's partner offers (the shelf, the four details, the interests).
    clearOffersCache(queryClient)
    clearHomeSectionsCache(queryClient)
    clearFeeCardsCache(queryClient)
    clearInviteLinkCache(queryClient)
    clearPollsCache(queryClient)
    clearNomineeConsoleCache(queryClient)
    clearRegistrationDraftCache(queryClient)
    clearSavedNames()
    // Story 3.15b — the announcement repeat counter (its keys are announced strings, which can hold a name).
    resetAnnouncementRepeats()
    // Story 6.36c (fix-review) — sign-out IS a reliable point to name the account (`session` is still in scope, below),
    // so its dismissals are cleared here for privacy/cleanup on a shared device.
    clearHomeCardDismissals(session?.memberId)
    // Story 5.14 (FS10 (a)) — the announcement card's once-for-good dismissal, cleared for the same reason.
    clearAnnouncementCardDismissal(session?.memberId)
    // Story 7.29 (`2026-12-30-741` DL6) — ⛔ NOT the list of polls this phone already asked them about (`lib/poll-prompt-memory.ts`, ids only): the
    // pop-up never comes again for the same poll, also after signing out and in.
    // Code review round 2 — and the two IN-MEMORY 6.36c stores, which outlived a sign-out for the rest of the app
    // process: the suggestion card's session-only "Not now" (`lib/home-card-dismissals`) and the confirm question's
    // shared Idempotency-Keys (`components/workplace/suggestion-answer-key-cache`).
    clearSessionSuggestionDismissals()
    clearAnswerKeys()
    // Purge member-scoped drafts before clearing the session so the memberId is still available.
    if (session?.memberId) clearAllMemberDrafts(session.memberId)
    try {
      // Story 13.3a code review round 2 (decision B2, BigDev 2026-12-07) — BOUNDED. React Native's fetch has no timeout of its own, and
      // everything above has already cleared the drafts and the caches: a logout that never settled held this sign-out suspended with
      // the member still signed in and nothing left to sign out of. A timeout is the same swallowed failure as any other: the local
      // clear below always happens (the member's own "Sign out" entry relies on it — it has no timeout of its own).
      await withTimeout(memberAuth.logout(), CALL_TIMEOUT_MS)
    } catch {
      // Best-effort server revoke; clear locally regardless.
    }
    await clearSession()
    // Story 6.30 AL6 (iv) — a link target ⛔ never survives a sign-out.
    clearLinkTarget()
    // Cleared AGAIN, after the awaits: the screens stay mounted until `setSession(null)`, so a line announced while the logout
    // was in flight (the first clear is above) would otherwise survive the sign-out (Story 3.15b code review, held-logout leg).
    resetAnnouncementRepeats()
    setSession(null)
  }

  return (
    <SessionContext.Provider
      value={{
        session,
        isLoading,
        signIn,
        signOut,
        currentMemberId: () => memberIdRef.current,
        terminationNotice,
        clearTerminationNotice: () => setTerminationNotice(null),
      }}
    >
      {children}
    </SessionContext.Provider>
  )
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext)
  if (value === null) {
    throw new Error('useSession() must be used within a <SessionProvider>')
  }
  return value
}
