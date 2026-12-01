// Marketplace i18n helper (Story 12.5b, Task 8; `2026-11-22-489` QE14).
//
// The partner-offer member copy lives in the dedicated `marketplace` i18n namespace (packages/i18n/locales/{en,hi}/
// marketplace.json, registered in packages/i18n/src/catalog.ts). `useT()` resolves against `common` by default, so this thin
// hook binds the active locale + the `marketplace` namespace (the `helpdesk-i18n.ts` shape). The namespace holds every word the
// member's partner offers show (Story 12.3): the shelf and its card, the interest form and its consent sentence, the withdraw and
// interests lines, the partner's-page step's two buttons, and `partnerForm.notice` — the Panel's sentence (`-486` R5), shown before
// `openPartnerForm`. Its callers: `components/offer-shelf/*` and `app/(offers)/*`.

import { useT } from '@twt/i18n/react'
import type { TranslateParams } from '@twt/i18n'

export function useMarketplaceT(): (key: string, params?: TranslateParams) => string {
  const t = useT()
  return (key, params) => t(key, params, { namespace: 'marketplace' })
}
