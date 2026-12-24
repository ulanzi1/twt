// Designation i18n helper (Story 3.20, AC4 / AC6). The step, the Life Events screen and the shared form live in the `designation`
// namespace (`packages/i18n/locales/{en,hi}/designation.json`). `useT()` resolves against `common` by default AND THROWS on a missing
// key, so this thin hook binds the `designation` namespace (the `useWorkplaceT` precedent).
// ⚠ `useT()` returns a FRESH closure every render — depend on `locale`, ⛔ on the returned `t`, in a memo.

import type { TranslateParams } from '@twt/i18n'
import { useT } from '@twt/i18n/react'

export function useDesignationT(): (
  key: string,
  params?: TranslateParams,
  opts?: { readonly namespace: 'designation' | 'common' },
) => string {
  const t = useT()
  // `opts.namespace: 'common'` for the ONE line this namespace must ⛔ hold — the death-reported refusal (`designationErrorKey`).
  return (key, params, opts) => t(key, params, { namespace: opts?.namespace ?? 'designation' })
}
