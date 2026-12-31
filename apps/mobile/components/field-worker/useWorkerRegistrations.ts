// The field worker's registrations — the ONE list read every screen shares, and the ONE write (Story 13.9, Task 7; AC4, AC17).
//
// There is ⛔ a read of one registration: the list is the only place a name comes from (I5, I15). The list screen stays mounted under the
// others, so they read its answer; opened directly, they ask for it themselves. Each page asked for is one audit line on the server.
// ⛔ A copy on the phone: offline shows a line, never a saved list (these are people who have not agreed to anything yet).

import { useEffect, useRef } from 'react'

import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import type { RegistrationDraftLine } from '@twt/contracts'

import { fieldWorkerApi } from '../../lib/field-worker-api'
import { newIdempotencyKey } from '../../lib/idempotency-key'
import { FIELD_WORKER_REGISTRATION_MUTATION_OPTIONS, REGISTRATION_DRAFT_QUERY_OPTIONS, workerRegistrationsKey } from '../../lib/registration-draft-cache'
import { registrationFailure } from '../../lib/worker-registration'
import { useWorkerSession } from '../../lib/worker-session-context'

export function useWorkerRegistrations() {
  const { workerSession } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  const query = useInfiniteQuery({
    ...REGISTRATION_DRAFT_QUERY_OPTIONS,
    queryKey: workerRegistrationsKey(fieldWorkerId ?? 'none'),
    queryFn: ({ pageParam }) => fieldWorkerApi.registrations(pageParam ?? undefined),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.nextCursor ?? undefined,
    enabled: fieldWorkerId !== null,
  })
  const lines: readonly RegistrationDraftLine[] | null = query.data?.pages.flatMap((p) => p.items) ?? null
  // From the page answered last (Story 13.9a, AC13): the pages are read one after another, and the switch or the Pariwar may have changed between them.
  const photosOpen = query.data?.pages.at(-1)?.photosOpen ?? false
  return { query, lines, photosOpen, fieldWorkerId }
}

/**
 * One line of it. A registration started long ago may sit on a later page: the pages are asked for until it is found or there are no more
 * (then `gone`). `line` is `null` until then.
 */
export function useWorkerRegistration(draftId: string | null): {
  readonly line: RegistrationDraftLine | null
  readonly gone: boolean
  readonly failed: boolean
  /** The list is being asked for now: what `line` says may be about to change. */
  readonly reading: boolean
  /** The last read failed and none is running: `line`, if any, is an older answer. */
  readonly readFailed: boolean
  readonly retry: () => void
  /** Photos can be added just now. */
  readonly photosOpen: boolean
} {
  const { query, lines, photosOpen } = useWorkerRegistrations()
  const line = lines?.find((l) => l.draftId === draftId) ?? null
  const looking = line === null && lines !== null && query.hasNextPage && !query.isFetching && !query.isError
  const { fetchNextPage } = query
  useEffect(() => {
    if (looking) void fetchNextPage()
  }, [looking, fetchNextPage])
  return {
    line,
    gone: draftId === null || (lines !== null && line === null && !query.hasNextPage && !query.isFetching && !query.isError),
    failed: line === null && query.isError,
    reading: query.isFetching,
    readFailed: query.isError && !query.isFetching,
    retry: () => void query.refetch(),
    photosOpen,
  }
}

/**
 * The one write. A repeat of the SAME payload after an unknown or busy answer goes out under the SAME key (the server replays what it did); a
 * new payload, or a definite answer, takes a new one. Every settled write re-reads the list — a refusal too, since it may prove the list stale.
 * ⛔ Queued, ⛔ saved to the phone.
 */
export function useRegistrationWrite() {
  const queryClient = useQueryClient()
  const { workerSession } = useWorkerSession()
  const fieldWorkerId = workerSession?.fieldWorkerId ?? null
  const kept = useRef<{ body: string; key: string } | null>(null)
  const flight = useRef(false)
  const mutation = useMutation({
    ...FIELD_WORKER_REGISTRATION_MUTATION_OPTIONS,
    mutationFn: (run: () => Promise<unknown>) => run(),
  })
  /** Resolves with the answer; rejects with the failure; `undefined` when a press is already out. */
  async function write<R>(act: string, body: unknown, send: (key: string) => Promise<R>): Promise<R | undefined> {
    if (flight.current) return undefined
    flight.current = true
    const payload = JSON.stringify([act, body])
    if (kept.current?.body !== payload) kept.current = { body: payload, key: newIdempotencyKey() }
    const key = kept.current.key
    try {
      const answer = (await mutation.mutateAsync(() => send(key))) as R
      kept.current = null
      return answer
    } catch (err) {
      if (!registrationFailure(err).keepKey) kept.current = null
      throw err
    } finally {
      flight.current = false
      if (fieldWorkerId !== null) void queryClient.invalidateQueries({ queryKey: workerRegistrationsKey(fieldWorkerId) })
    }
  }
  return { write, busy: mutation.isPending }
}
