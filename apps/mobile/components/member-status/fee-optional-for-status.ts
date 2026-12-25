// Story 3.19a (AC6; Decision `2026-12-20-619` DL3 A) — what the membership status screen tells the shared presenter about the fee
// switch: the fee-status read's last GOOD `feeOptional`; no good answer yet (loading, or failed with nothing stored) ⇒ `undefined` (the
// presenter's output is then the pre-3.19a one, byte for byte). Pure, for the legs — the screen itself has no rendering test.
// ⭐ Story 3.17a code review round 2 (CR2-D2, BigDev: A) — a FAILED re-read ⛔ drops the last good answer (3.19a did): Home re-reads on every
// return to the foreground, so one lost signal showed "Days remaining until lapse." to a member of a fee-optional Pariwar.
// ⚠ (`3.19a-CR2-W3`, reworded by Story 3.17a) "the last good answer" includes one RESTORED from the app's 7-day store, and one up to 1 h old:
// if the Pariwar's switch flipped since, the screen words follow the OLD answer until the read is next fetched. Home re-reads it on
// focus and on return to the foreground (`fee/useFeeHomeCards.ts`), so passing through Home refreshes this screen too.
// ⚠ A server-side switch failure answers `feeOptional: true` as a SUCCESS (DL1's recorded cost): in a fee-required Pariwar the
// screen then drops "Days remaining until lapse" until the fee read is next fetched.

export function feeOptionalForStatus(feeStatus: { data?: { feeOptional: boolean } | undefined }): boolean | undefined {
  return feeStatus.data?.feeOptional
}
