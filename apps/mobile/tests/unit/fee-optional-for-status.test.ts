// Story 3.19a (AC6) — the status screen's wiring of the fee switch into the shared presenter (`feeOptionalForStatus`): the
// fee-status read's `feeOptional` only once it SUCCEEDED; loading or failed ⇒ `undefined` (today's output). Plus a source pin
// that `app/(membership)/index.tsx` passes it — the screen has no rendering test.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { feeOptionalForStatus } from '../../components/member-status/fee-optional-for-status'

describe('Story 3.19a AC6 — `feeOptionalForStatus`', () => {
  it('success ⇒ the read’s own answer (true and false)', () => {
    expect(feeOptionalForStatus({ isSuccess: true, data: { feeOptional: true } })).toBe(true)
    expect(feeOptionalForStatus({ isSuccess: true, data: { feeOptional: false } })).toBe(false)
  })

  it('loading (no data) ⇒ undefined', () => {
    expect(feeOptionalForStatus({ isSuccess: false, data: undefined })).toBeUndefined()
  })

  it('failed — also a failed REFETCH that keeps the last good data — ⇒ undefined', () => {
    expect(feeOptionalForStatus({ isSuccess: false, data: undefined })).toBeUndefined()
    expect(feeOptionalForStatus({ isSuccess: false, data: { feeOptional: true } })).toBeUndefined()
  })

  it('the status screen passes it to the presenter (source pin)', () => {
    const src = readFileSync(join(__dirname, '..', '..', 'app', '(membership)', 'index.tsx'), 'utf8')
    expect(src).toContain("buildMemberStatusViewModel(data.validity, { variant: 'member', feeOptional: feeOptionalForStatus(feeStatus) })")
    expect(src).toContain('const feeStatus = useVyawasthaShulkStatusQuery()')
  })
})
