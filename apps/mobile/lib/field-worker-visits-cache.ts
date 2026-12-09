// The field worker's visit plan — the query keys and the mutation options (Story 13.3c; I9; F20; parent TR6).
//
// ⭐ Every worker query runs with `retry: false` and `gcTime: 0`: the provider's dehydrate skips `gcTime === 0`
// (`components/peer-request/peer-request-cache.ts`), so the plan never lands in the 7-day PLAINTEXT persister — its only offline copy is
// `field-worker-visits-snapshot.ts`. ⭐ Writes are NEVER queued (QE8): the mutation key is a CONSTANT (`['field-worker', 'visit']`, the
// `['offers']` / `['peer-requests']` precedent), `networkMode: 'always'` (a mutation never pauses, so it is never dehydrated),
// `gcTime: 0`, `meta: { persist: false }`; `forgetWorker` removes every mutation whose key starts `'field-worker'`.

import type { FieldWorkerVisitView } from '@twt/api-client'

/** One view's query key (`useInfiniteQuery` with `retry: false, gcTime: 0` at the call site — pinned by source). The prefix
 *  `['field-worker', id, 'visits']` invalidates both views. */
export const fieldWorkerVisitsQueryKey = (fieldWorkerId: string, view: FieldWorkerVisitView) => ['field-worker', fieldWorkerId, 'visits', view] as const
export const fieldWorkerVisitsPrefix = (fieldWorkerId: string) => ['field-worker', fieldWorkerId, 'visits'] as const

/** The visit writes' options (pinned by source — I9). */
export const FIELD_WORKER_VISIT_MUTATION_OPTIONS = {
  mutationKey: ['field-worker', 'visit'],
  gcTime: 0,
  networkMode: 'always',
  meta: { persist: false },
} as const
