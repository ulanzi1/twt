// Story 3.20 (AC2, AC4) — the APP half of the designation rule: `normaliseDesignationText` + `isValidDesignationText` give exactly
// the answer of every `sides: 'both'` case in the shared fixture (the server half is `packages/domain/tests/member/designation.test.ts`),
// and `designationErrorKey` maps each failure to its words.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

import { designationErrorKey, isPlausibleDesignation, isValidDesignationText, normaliseDesignationText } from '../../lib/designation'

interface DesignationCase {
  name: string
  input: string
  valid: boolean
  stored?: string
  sides: 'both' | 'server'
}

const FIXTURE = join(__dirname, '..', '..', '..', '..', 'packages', 'contracts', 'tests', 'fixtures', 'designation-cases.json')
const { cases } = JSON.parse(readFileSync(FIXTURE, 'utf8')) as { cases: DesignationCase[] }
const both = cases.filter((c) => c.sides === 'both')

describe('the designation rule — the shared fixture (app half)', () => {
  it('runs most of the cases (the server-only legs are the other scripts’ digits)', () => {
    expect(both.length).toBeGreaterThan(25)
    expect(cases.filter((c) => c.sides === 'server').every((c) => !c.valid)).toBe(true)
  })

  it.each(both.map((c) => [c.name, c] as const))('%s', (_name, c) => {
    const stored = normaliseDesignationText(c.input)
    expect(isValidDesignationText(stored)).toBe(c.valid)
    expect(isPlausibleDesignation(c.input)).toBe(c.valid)
    if (c.valid) expect(stored).toBe(c.stored)
  })
})

describe('designationErrorKey — ONE helper for the step and the Life Events screen', () => {
  it('422 life_events.designation_invalid → error_invalid (designation)', () => {
    expect(designationErrorKey({ status: 422, code: 'life_events.designation_invalid' })).toEqual({ key: 'error_invalid', namespace: 'designation' })
  })

  it('409 life_events.death_reported → the common death-reported line (unchanged key)', () => {
    expect(designationErrorKey({ status: 409, code: 'life_events.death_reported' })).toEqual({
      key: 'lifeEvents.error_death_reported',
      namespace: 'common',
    })
  })

  it.each([
    { status: 409, code: 'life_events.member_terminal' },
    { status: 409, code: 'life_events.idempotency_in_progress' },
    { status: 422, code: 'something.else' },
    { status: 500 },
    new TypeError('Network request failed'),
    null,
  ])('any other failure → save_failed (%j)', (err) => {
    expect(designationErrorKey(err)).toEqual({ key: 'save_failed', namespace: 'designation' })
  })
})
