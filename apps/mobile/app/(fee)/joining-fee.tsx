// Pay the membership fee at any time — Story 3.17 (DL6 (a); `-515` Q1 B: "paying stays possible at any time").
//
// Reached from TWO home cards, both "Pay the fee": the "Membership fee" card for a member in lock-in or past whose status says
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
// the ruled request-card body; `paid: false` ⇒ `fee_later.card_body`; not yet known, or failed ⇒ NO intro (`FeePaymentBody`'s
// R10 rule). The Confirm hint is this screen's own (AC3 (b)): every member who reaches it has already joined, so ⛔ "…complete
// signup".
//
// On success it refreshes the five reads of `invalidateJoiningReads` — the fee status, the lock-in status, the next step, the
// renewal status and the validity read (so either card disappears and the status screen shows the new date without a restart;
// the `(renewal)/payment.tsx` precedent invalidates its own status) — and returns home.

import { useQueryClient } from '@tanstack/react-query'
import { useT } from '@twt/i18n/react'
import { Stack, useRouter } from 'expo-router'

import { FeePaymentBody } from '../../components/fee/FeePaymentBody'
import { invalidateJoiningReads } from '../../components/fee/invalidate-joining-reads'
import { useVyawasthaShulkStatusQuery } from '../../components/fee/useVyawasthaShulkStatusQuery'

/** The intro's key from a FRESH `paid` (`undefined` = not yet known, or failed ⇒ no intro). Pure, for the legs. */
export function joiningFeeIntroKey(freshPaid: boolean | undefined): 'fee_request.card_body' | 'fee_later.card_body' | null {
  if (freshPaid === undefined) return null
  return freshPaid ? 'fee_request.card_body' : 'fee_later.card_body'
}

export default function JoiningFeeScreen() {
  const t = useT()
  const router = useRouter()
  const queryClient = useQueryClient()
  const feeStatus = useVyawasthaShulkStatusQuery({ refetchOnMount: 'always' })
  const freshPaid =
    feeStatus.isSuccess && feeStatus.isFetchedAfterMount && !feeStatus.isFetching ? feeStatus.data.paid : undefined
  const introKey = joiningFeeIntroKey(freshPaid)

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
      />
    </>
  )
}
