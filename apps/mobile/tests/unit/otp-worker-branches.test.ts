// Story 13.3a (Task 5.1; AC1, AC3; TR30) — `otp.tsx`'s worker branches, pinned on the source (comments stripped): the worker session
// branch signs in and NEVER navigates (the root guard does — TR30); the worker's Pariwar choice renders inline from component state;
// the member branches keep their order; `field_worker.not_active` is answered AHEAD of the generic "invalid code"; `otp.tsx` stays the
// ONE `takeLinkTarget` consumer; no new raw colour.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

const RAW = readFileSync(join(__dirname, '../../app/(auth)/otp.tsx'), 'utf8')
const OTP = RAW.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1')

function at(hay: string, needle: string): number {
  const i = hay.indexOf(needle)
  expect(i, needle).toBeGreaterThan(-1)
  return i
}

describe('otp.tsx — the worker branches (Story 13.3a)', () => {
  it('the worker session branch signs in and does NOT navigate', () => {
    const branch = OTP.slice(at(OTP, "res.sessionType === 'field_worker_session'"), at(OTP, "res.sessionType === 'field_worker_pariwar_select'"))
    expect(branch).toContain('await signInWorker(res)')
    expect(branch).not.toMatch(/router\.(replace|push|navigate)/)
  })

  it('the worker branches come AFTER the member full-session and signup branches', () => {
    expect(at(OTP, "res.sessionType === 'field_worker_session'")).toBeGreaterThan(at(OTP, "res.sessionType === 'signup_continuation'"))
    expect(at(OTP, "res.sessionType === 'signup_continuation'")).toBeGreaterThan(at(OTP, "res.sessionType === 'full_session'"))
  })

  it('the Pariwar choice is held in component state and rendered inline (⛔ params, ⛔ storage)', () => {
    const branch = OTP.slice(at(OTP, "res.sessionType === 'field_worker_pariwar_select'"))
    expect(branch.slice(0, 300)).toContain('setWorkerChoice({ selectToken: res.selectToken, registrations: res.registrations })')
    expect(OTP).toContain('<WorkerPariwarSelect')
    expect(OTP).not.toMatch(/selectToken[^\n]*(params|setItem|SecureStore)/)
  })

  it('field_worker.not_active ⇒ the refusal screen, AHEAD of the generic invalid-code ternary', () => {
    const notActive = at(OTP, "e.code === 'field_worker.not_active'")
    expect(OTP.slice(notActive, notActive + 200)).toContain("router.replace('/(auth)/field-worker-refused')")
    expect(notActive).toBeLessThan(at(OTP, "t('auth.otp_error_invalid')"))
  })

  it('otp.tsx stays the ONE takeLinkTarget consumer, and adds no raw colour', () => {
    expect(OTP.match(/takeLinkTarget\(\)/g)).toHaveLength(1)
    expect((RAW.match(/#[0-9A-Fa-f]{6}\b/g) ?? []).sort()).toEqual(['#1E8E3E', '#C0392B'])
  })
})
