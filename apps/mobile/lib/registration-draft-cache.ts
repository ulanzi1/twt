// A registration a field worker started for someone — the query keys, the ONE options object and the account-change clear (Story 13.9; AC17).
//
// ⭐ `gcTime: 0` is what keeps a draft off the phone's disk: the provider's dehydrate skips `gcTime === 0`
// (`components/peer-request/peer-request-cache.ts`); `meta: { persist: false }` alone would look right and do nothing (TR16). TanStack keeps
// the LONGEST `gcTime` among a query's watchers, so EVERY reader spreads this object, the `enabled: false` ones included.
// `staleTime: 0`: the app's default is one hour. `networkMode: 'always'`: an offline query fails instead of pausing for ever (AC9).
// Writes are never queued and never saved: the visit writes' shape (13.3c, I9), under keys of their own.
// A file of its own, ⛔ inside a hook's file, so the session module imports no hook (the invite-link precedent).

import type { QueryClient } from '@tanstack/react-query'

import { FIELD_WORKER_VISIT_MUTATION_OPTIONS } from './field-worker-visits-cache'

export const REGISTRATION_DRAFT_QUERY_OPTIONS = {
  gcTime: 0,
  staleTime: 0,
  retry: false,
  networkMode: 'always',
  meta: { persist: false },
} as const

// ── The worker. `forgetWorker` clears every `['field-worker', …]` query and mutation when the session ends. ──
export const workerRegistrationsKey = (fieldWorkerId: string) => ['field-worker', fieldWorkerId, 'registrations'] as const
export const FIELD_WORKER_REGISTRATION_MUTATION_OPTIONS = {
  ...FIELD_WORKER_VISIT_MUTATION_OPTIONS,
  mutationKey: ['field-worker', 'registration'],
} as const

// ── The person. ──
export const memberRegistrationDraftKey = (pariwarId: string | undefined, memberId: string | undefined) =>
  ['registration-draft', 'v1', pariwarId, memberId] as const
export const MEMBER_REGISTRATION_DRAFT_MUTATION_OPTIONS = {
  ...FIELD_WORKER_VISIT_MUTATION_OPTIONS,
  mutationKey: ['registration-draft'],
} as const

/** Remove every draft query and draft write (an account change). */
export function clearRegistrationDraftCache(client: QueryClient): void {
  client.removeQueries({ queryKey: ['registration-draft'] })
  const mutations = client.getMutationCache()
  for (const m of mutations.getAll()) if (m.options.mutationKey?.[0] === 'registration-draft') mutations.remove(m)
}
