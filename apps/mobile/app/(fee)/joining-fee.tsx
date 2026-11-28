// Pay the joining fee at any time — Story 3.17 (DL6 (a); `-515` Q1 B: "paying stays possible at any time").
//
// Reached from the home "Membership fee" card, shown to a member in lock-in or past whose status says `paid: false`. The
// server path is TODAY's confirm from lock-in-or-past: the receipt is stored and ⛔ event is emitted (a payment after
// joining changes no claim outcome — `-522` F4 A). The body is the signup step's (`FeePaymentBody`) — ⛔ wizard chrome,
// ⛔ "Continue without paying". On success it invalidates the fee status and the lock-in status (so the card disappears
// and the lock-in line changes without a restart — the `(renewal)/payment.tsx` precedent invalidates its own status) and
// returns home.

import { useQueryClient } from '@tanstack/react-query'
import { useT } from '@twt/i18n/react'
import { Stack, useRouter } from 'expo-router'

import { FeePaymentBody } from '../../components/fee/FeePaymentBody'
import { vyawasthaShulkStatusKey } from '../../components/fee/useVyawasthaShulkStatusQuery'
import { lockInStatusKey } from '../../components/lock-in/useLockInClockQuery'

export default function JoiningFeeScreen() {
  const t = useT()
  const router = useRouter()
  const queryClient = useQueryClient()

  async function onPaid(): Promise<void> {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: vyawasthaShulkStatusKey }),
      queryClient.invalidateQueries({ queryKey: lockInStatusKey }),
    ])
    router.replace('/(tabs)')
  }

  return (
    <>
      <Stack.Screen options={{ title: t('fee_later.card_title') }} />
      <FeePaymentBody intro={t('fee_later.card_body')} onLockInEntered={onPaid} />
    </>
  )
}
