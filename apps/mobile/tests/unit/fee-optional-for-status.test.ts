// Story 3.19a (AC6) — the status screen's wiring of the fee switch into the shared presenter (`feeOptionalForStatus`): the
// fee-status read's last GOOD `feeOptional` (kept through a failed re-read — Story 3.17a CR2-D2); none yet ⇒ `undefined`. Plus a source pin
// that `app/(membership)/index.tsx` passes it — the screen has no rendering test.
import { QueryClient, QueryObserver } from '@tanstack/react-query'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { feeOptionalForStatus } from '../../components/member-status/fee-optional-for-status'

describe('Story 3.19a AC6 — `feeOptionalForStatus`', () => {
  it('success ⇒ the read’s own answer (true and false)', () => {
    expect(feeOptionalForStatus({ data: { feeOptional: true } })).toBe(true)
    expect(feeOptionalForStatus({ data: { feeOptional: false } })).toBe(false)
  })

  it('loading, or failed with nothing stored ⇒ undefined', () => {
    expect(feeOptionalForStatus({ data: undefined })).toBeUndefined()
  })

  // Story 3.17a code review round 2 (CR2-D2, BigDev: A) — REPLACES 3.19a's "a failed REFETCH ⇒ undefined", against a REAL query.
  it('a failed REFETCH keeps the last good answer', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    let up = true
    const observer = new QueryObserver(client, {
      queryKey: ['fee'],
      queryFn: async () => {
        if (!up) throw new Error('no signal')
        return { feeOptional: true }
      },
    })
    await observer.refetch()
    up = false
    const after = await observer.refetch()
    expect(after.status).toBe('error')
    expect(feeOptionalForStatus(after)).toBe(true)
    client.clear()
  })

  it('the status screen passes it to the presenter (source pin)', () => {
    const src = readFileSync(join(__dirname, '..', '..', 'app', '(membership)', 'index.tsx'), 'utf8')
    expect(src).toContain("buildMemberStatusViewModel(data.validity, { variant: 'member', feeOptional: feeOptionalForStatus(feeStatus) })")
    expect(src).toContain('const feeStatus = useVyawasthaShulkStatusQuery()')
  })
})
