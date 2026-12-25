// Which fee card does Home show? — ONE decision for BOTH places that draw one (Story 3.17a, AC8): `JoiningFeeHomeCard` ("Membership fee",
// `fee_later`) and `RenewalStatusWidget`'s slot (the renewal card, the paid member's request card, and `fee_due`). Each calls this hook
// and gets the same answer from the same inputs, so the two can never both ask a member for the same first payment.
//
// ⭐ `fee_due` (`2026-12-25-642` PQ4 A; `-644` F2 A; the words by `-646`) — a member who joined free, in a Pariwar that now REQUIRES the
// fee, once their 90 days run or have run out. It REPLACES `fee_later` for them ("You can pay it at any time" is no longer true).
//
//   gate            fee status (never paid)   renewal status                        renewal slot   `fee_later`
//   false           any                       any                                   nothing        no
//   true            optional                  any                                   ⛔ `fee_due`    yes, as before 3.17a
//   true            required                  in grace with a count, or lapsed      `fee_due`      no
//   true            required                  loaded, neither                       nothing        yes
//   true            required                  no data                               nothing        no
//   true            loading / failed          any                                   nothing        as before, ⛔ when the last good fee
//                                                                                                  status says required AND the last good
//                                                                                                  renewal status is absent or shows it due
//
// A renewal status WITH a paid-through date beside a fee status that says "never paid" is an old fee status (just paid): neither card.
//
// ⚠ A switch the SERVER cannot read answers `feeOptional: true` as a success (3.14 R2c-W1): `fee_due` is then absent and `fee_later`
// shows — recorded, ⛔ a new departure. ⚠ `fee_due` inherits the gate's fail-closed rule (`3.19b-D2`).
//
// RE-READ: Home re-reads the fee status and the renewal status when it gains focus and when the app returns to the foreground — the
// gate's way (`cancelRefetch: false`: the two components' calls JOIN one read). Before 3.17a both could be an hour old, and an open
// Home never asked again — a Pariwar can start to require the fee, and the nightly run can start a grace, while Home is open.

import { useCallback, useEffect } from 'react'
import { AppState } from 'react-native'

import { useFocusEffect } from 'expo-router'

import { useRenewalStatusQuery } from '../renewal/useRenewalStatusQuery'
import { useFeeCardsGate } from './useFeeCardsGate'
import { useVyawasthaShulkStatusQuery } from './useVyawasthaShulkStatusQuery'

/** The renewal-due window: once now ≥ valid_through, days_until_lapse ≤ 91 (the grace span). */
export const RENEWAL_DUE_THRESHOLD_DAYS = 91

/** The fee-status fields the decision reads. */
export interface FeeStatusForCards {
  paid: boolean
  lockInEntered: boolean
  feeOptional: boolean
}

/** The renewal-status fields the decision reads. */
export interface RenewalForCards {
  paid_through: string | null
  days_until_lapse: number | null
  in_renewal_grace: boolean
  grace_remaining_days: number | null
}

export type FeeDueStanding = { kind: 'grace'; days: number } | { kind: 'lapsed' }

/** Where a member who NEVER paid stands (`paid_through` null): in grace with a known count, lapsed, or neither. Pure. */
export function feeDueStanding(renewal: RenewalForCards | undefined): FeeDueStanding | null {
  if (renewal === undefined || renewal.paid_through !== null) return null
  if (renewal.in_renewal_grace) {
    // No count ⇒ a grace with no known end (an old event): nothing true to say about days, so `fee_later` stays.
    return renewal.grace_remaining_days === null ? null : { kind: 'grace', days: renewal.grace_remaining_days }
  }
  return renewal.days_until_lapse === 0 ? { kind: 'lapsed' } : null
}

/**
 * Which card the renewal slot shows — pure, for the legs (Story 3.19a AC1; 3.17a AC8). `fee` is the fee-status read's data ONLY once it
 * SUCCEEDED (`undefined` = loading / failed ⇒ nothing); `renewal` is the renewal-status read's `data` as TanStack holds it (a failed
 * refetch keeps the last good data). `feeCardsShown` — the gate's answer (3.19b): `false` ⇒ null, before the rest.
 */
export function renewalCardFor(
  fee: Pick<FeeStatusForCards, 'feeOptional' | 'paid'> | undefined,
  renewal: RenewalForCards | undefined,
  feeCardsShown: boolean,
): 'renewal' | 'fee_request' | 'fee_due' | null {
  if (!feeCardsShown || fee === undefined || renewal === undefined) return null
  if (renewal.paid_through === null) {
    return !fee.paid && !fee.feeOptional && feeDueStanding(renewal) !== null ? 'fee_due' : null
  }
  if (renewal.days_until_lapse === null || renewal.days_until_lapse > RENEWAL_DUE_THRESHOLD_DAYS) return null
  return fee.feeOptional ? 'fee_request' : 'renewal'
}

/** May the "Membership fee" (`fee_later`) card show? `fee` is the last GOOD fee status, fresh or not (as before 3.17a). Pure. */
export function feeLaterFor(
  fee: FeeStatusForCards | undefined,
  renewal: RenewalForCards | undefined,
  feeCardsShown: boolean,
): boolean {
  if (!feeCardsShown || fee === undefined || !fee.lockInEntered || fee.paid) return false
  // ⭐ Code review round 2 (CR2-P1) — a paid-through date proves a payment, whatever the fee status still says: just after paying, the
  // renewal status can answer before the fee status does (or that read can fail). ⛔ "You joined without paying" to them.
  if (renewal !== undefined && renewal.paid_through !== null) return false
  // Required: "You can pay it at any time" is shown only once we KNOW their 90 days have not started.
  return fee.feeOptional || (renewal !== undefined && feeDueStanding(renewal) === null)
}

export interface FeeHomeCards {
  /** What `RenewalStatusWidget` draws. */
  slot: 'renewal' | 'fee_request' | 'fee_due' | null
  /** May `JoiningFeeHomeCard` draw `fee_later`? */
  feeLater: boolean
  /** The renewal status the slot's card reads its figures from. */
  renewal: RenewalForCards | undefined
}

export function useFeeHomeCards(): FeeHomeCards {
  const feeStatus = useVyawasthaShulkStatusQuery()
  const renewalStatus = useRenewalStatusQuery()
  const { feeCardsShown } = useFeeCardsGate()

  const { refetch: refetchFee } = feeStatus
  const { refetch: refetchRenewal } = renewalStatus
  const reread = useCallback(() => {
    void refetchFee({ cancelRefetch: false })
    void refetchRenewal({ cancelRefetch: false })
  }, [refetchFee, refetchRenewal])
  useFocusEffect(reread)
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reread()
    })
    return () => sub.remove()
  }, [reread])

  return {
    slot: renewalCardFor(feeStatus.isSuccess ? feeStatus.data : undefined, renewalStatus.data, feeCardsShown),
    feeLater: feeLaterFor(feeStatus.data, renewalStatus.data, feeCardsShown),
    renewal: renewalStatus.data,
  }
}
