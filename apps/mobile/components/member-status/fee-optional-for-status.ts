// Story 3.19a (AC6; Decision `2026-12-20-619` DL3 A) — what the membership status screen tells the shared presenter about the fee
// switch: the fee-status read's `feeOptional` ONLY once that read SUCCEEDED; loading or failed ⇒ `undefined` (the presenter's
// output is then today's, byte for byte). Pure, for the legs — the screen itself has no rendering test.
// ⚠ A server-side switch failure answers `feeOptional: true` as a SUCCESS (DL1's recorded cost): in a fee-required Pariwar the
// screen then drops "Days remaining until lapse" until the fee read is next fetched.

export function feeOptionalForStatus(feeStatus: {
  isSuccess: boolean
  data?: { feeOptional: boolean } | undefined
}): boolean | undefined {
  return feeStatus.isSuccess && feeStatus.data !== undefined ? feeStatus.data.feeOptional : undefined
}
