// Member-app partner-offers client instance (Story 12.3, Task 8; `2026-12-01-538` QE5). Mirrors `lib/nominee-links-api.ts`: the
// `@twt/api-client` SDK bound to the app's API origin and the secure-store access-token getter. ⛔ Never called before the session has
// loaded (the hooks are disabled until it has). ⛔ A lead id is ever sent or received.

import { createMemberOffersClient } from '@twt/api-client'

import { getAccessToken } from './session'

const baseUrl = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

export const offersApi = createMemberOffersClient({
  baseUrl,
  getAccessToken: () => getAccessToken(),
})
