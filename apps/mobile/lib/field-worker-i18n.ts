// The field worker app's copy hook — Story 13.3a (Task 5.6). The worker screens and components live in the `field_worker_app` namespace
// (`packages/i18n/locales/{hi,en}/field_worker_app.json`) — ⛔ the `field_worker` namespace, which is SERVER text (the code SMS, the
// officers' notice emails). The `useHelpdeskT` precedent.

import { useT } from '@twt/i18n/react'
import type { TranslateParams } from '@twt/i18n'

export function useFieldWorkerT(): (key: string, params?: TranslateParams) => string {
  const t = useT()
  return (key, params) => t(key, params, { namespace: 'field_worker_app' })
}
