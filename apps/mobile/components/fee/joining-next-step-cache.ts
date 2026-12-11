// Story 3.18 DL6: keep cache operations independent of the hook's native focus/foreground dependencies.
import type { QueryClient } from '@tanstack/react-query'

export const joiningNextStepKey = ['member', 'joining-next-step'] as const

/** Remove member progress on all four account-change paths; the next persisted snapshot drops it too. */
export function clearJoiningNextStepCache(client: QueryClient): void {
  client.removeQueries({ queryKey: joiningNextStepKey })
}
