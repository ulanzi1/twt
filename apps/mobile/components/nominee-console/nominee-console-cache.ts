import type { QueryClient } from '@tanstack/react-query'
import type { PersistedClient } from '@tanstack/react-query-persist-client'

export const nomineeConsoleKey = ['member', 'nominee-console'] as const
/** Home's yes or no (Story 7.25): ⛔ not the key above, whose answer has the account numbers and is polled. It begins as that one does, so it is cleared with it. */
export const statementEntryKey = (pariwarId: string | undefined, memberId: string | undefined) => [...nomineeConsoleKey, 'entry', pariwarId, memberId] as const

/** The key names no member, so the answer goes at every change of account. */
export function clearNomineeConsoleCache(client: QueryClient): void {
  client.removeQueries({ queryKey: nomineeConsoleKey })
}

/**
 * What is written to the phone: the whole saved cache, with the console's answer WITHOUT the family's accounts, whose numbers stay in memory only
 * (Story 7.18; `2026-12-31-745`, sixth dated line). That answer is marked old, so that it is asked again as soon as it is read back.
 */
export function serializeWithoutAccountNumbers(persisted: PersistedClient): string {
  const queries = persisted.clientState.queries.map((query) => {
    const [first, second] = query.queryKey
    const data = query.state.data
    if (first !== nomineeConsoleKey[0] || second !== nomineeConsoleKey[1] || data === null || typeof data !== 'object' || !('accounts' in data)) return query
    const rest: Record<string, unknown> = { ...data }
    delete rest['accounts']
    return { ...query, state: { ...query.state, data: rest, dataUpdatedAt: 0 } }
  })
  return JSON.stringify({ ...persisted, clientState: { ...persisted.clientState, queries } })
}
