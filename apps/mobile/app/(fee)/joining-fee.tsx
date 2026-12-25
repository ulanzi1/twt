// Pay the membership fee at any time — Story 3.17 (DL6 (a); `-515` Q1 B: "paying stays possible at any time").
//
// Reached from THREE home cards, all "Pay the fee": ⭐ Story 3.17a (DL6 A) — `fee_due`, for a member who never paid, where the fee is now
// required, while their 90 days run or once they have lapsed; the "Membership fee" card for a member in lock-in or past whose status says
// `paid: false` (Story 3.17, `fee_later`), and — Story 3.19a (`2026-12-12-586` option A; DL2 A, "same button as today") — the
// "Membership fee" REQUEST card for a member who HAS paid, whose paid-for year has ended, while the fee is optional
// (`fee_request`, in `RenewalStatusWidget`'s slot). The server path is the joining Confirm from lock-in-or-past: the
// receipt is stored; ⭐ Story 3.17a: from grace or lapsed it also returns the member to `active` (from every other state ⛔ event is
// emitted). A payment after joining changes no claim outcome by itself (`-522` F4 A); for a paid member the fold
// moves the paid-through date to the end of the current membership year. The body is the signup step's (`FeePaymentBody`) —
// ⛔ wizard chrome, ⛔ "Continue without paying".
//
// The intro is picked from a FRESH fee status (Story 3.19a AC3 (a); the words-picking option of `useVyawasthaShulkStatusQuery`
// — `refetchOnMount: 'always'`, decided on `isFetchedAfterMount && !isFetching`, ⛔ a stale persisted `paid`): `paid: true` ⇒
// the ruled request-card body; `paid: false` ⇒ `fee_later.card_body` — ⭐ Story 3.17a: but where the fee is REQUIRED the renewal status
// (read as fresh) decides too: in grace ⇒ `fee_due.intro_grace`, lapsed ⇒ `fee_due.intro_lapsed` (⛔ "You can pay it at any time");
// not yet known, or failed ⇒ NO intro (`FeePaymentBody`'s R10 rule). The Confirm hint is this screen's own (AC3 (b)): every member who reaches it has already joined, so ⛔ "…complete
// signup".
//
// On success it refreshes the five reads of `invalidateJoiningReads` — the fee status, the lock-in status, the next step, the
// renewal status and the validity read (so either card disappears and the status screen shows the new date without a restart;
// the `(renewal)/payment.tsx` precedent invalidates its own status) — and returns home.

import { useState } from 'react'

import { useQueryClient } from '@tanstack/react-query'
import { useT } from '@twt/i18n/react'
import { Stack, useRouter } from 'expo-router'

import { FeePaymentBody } from '../../components/fee/FeePaymentBody'
import { invalidateJoiningReads } from '../../components/fee/invalidate-joining-reads'
import { feeDueStanding, type FeeStatusForCards, type RenewalForCards } from '../../components/fee/useFeeHomeCards'
import { useVyawasthaShulkStatusQuery } from '../../components/fee/useVyawasthaShulkStatusQuery'
import { memberValidityKey } from '../../components/member-status/useMemberValidityQuery'
import { useRenewalStatusQuery } from '../../components/renewal/useRenewalStatusQuery'

/**
 * The intro's key from the FRESH reads (`undefined` = not yet known, or failed). The same rule as Home's cards (`useFeeHomeCards`), so
 * the screen says what the card that opened it said. Pure, for the legs.
 */
export function joiningFeeIntroKey(
  fee: Pick<FeeStatusForCards, 'paid' | 'feeOptional'> | undefined,
  renewal: RenewalForCards | undefined,
): 'fee_request.card_body' | 'fee_later.card_body' | 'fee_due.intro_grace' | 'fee_due.intro_lapsed' | null {
  if (fee === undefined) return null
  if (fee.paid) return 'fee_request.card_body'
  if (fee.feeOptional) return 'fee_later.card_body'
  if (renewal === undefined) return null
  const due = feeDueStanding(renewal)
  if (due === null) return 'fee_later.card_body'
  return due.kind === 'lapsed' ? 'fee_due.intro_lapsed' : 'fee_due.intro_grace'
}

/** A read's data once THIS mount's fetch has answered (⛔ a stale persisted copy). */
function freshData<T>(q: { isSuccess: boolean; isFetchedAfterMount: boolean; isFetching: boolean; data: T | undefined }): T | undefined {
  return q.isSuccess && q.isFetchedAfterMount && !q.isFetching ? q.data : undefined
}

export default function JoiningFeeScreen() {
  const t = useT()
  const router = useRouter()
  const queryClient = useQueryClient()
  const feeStatus = useVyawasthaShulkStatusQuery({ refetchOnMount: 'always' })
  const renewalStatus = useRenewalStatusQuery({ refetchOnMount: 'always' })
  // ⭐ 3.17a code review — the last line worked out from fresh answers STAYS while either read runs again, or fails: Home re-reads
  // on return to the foreground (the UPI app) and the intro must not blink out under the member's thumb. ⛔ Never worked out from
  // an old answer beside a new one (just after paying that read "You can pay it at any time").
  const freshFee = freshData(feeStatus)
  const freshKey = joiningFeeIntroKey(freshFee, freshData(renewalStatus))
  // ⭐ Code review round 2 (CR2-P5) — ⛔ held: a "You can pay it at any time" worked out while the fee was OPTIONAL, once a fresh fee status
  // says REQUIRED and the renewal status cannot yet say whether their 90 days run (AC8). Dropped for good: the next fresh pair of answers
  // names the line. The same line worked out while REQUIRED (their 90 days have not started) is held like any other, as Home holds its card.
  const freshOptional = freshFee?.feeOptional === true
  const [held, setHeld] = useState({ key: freshKey, optional: freshOptional })
  const heldUntrue = freshKey === null && held.optional && freshFee !== undefined && !freshFee.feeOptional
  if (freshKey !== null && (freshKey !== held.key || freshOptional !== held.optional)) setHeld({ key: freshKey, optional: freshOptional })
  else if (heldUntrue) setHeld({ key: null, optional: false })
  const introKey = freshKey ?? (heldUntrue ? null : held.key)

  async function onPaid(): Promise<void> {
    // Story 3.17 code review R6 — the same bounded wait as the signup step: ≤ ~2 s for Home's refetches, then home.
    await invalidateJoiningReads(queryClient)
    router.replace('/(tabs)')
  }

  return (
    <>
      <Stack.Screen options={{ title: t('fee_later.card_title') }} />
      <FeePaymentBody
        intro={introKey === null ? '' : t(introKey)}
        confirmHint={t('joining_fee.confirm_hint')}
        onLockInEntered={onPaid}
        // CR2-P6 — the payment may be stored although its reply was lost: the status screen asks again (Home re-reads on focus).
        onConfirmFailed={() => void queryClient.invalidateQueries({ queryKey: memberValidityKey })}
      />
    </>
  )
}
