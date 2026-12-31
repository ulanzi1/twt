// The registration a field worker started for this person — the person's side (Story 13.9, Task 8; AC6–AC9, AC17).
//
//   · `useRegistrationDraftQuery` — the ONE read, its own key (⛔ a second reader of the next-step query), bounded at 5 s, never on disk;
//   · `useStepDraft` — what a step of joining opens on: ONLY an answer fetched after the step mounted, held once (a later one never replaces a
//     form on screen), and nothing on any failure: the step then opens empty, as it always did;
//   · `useDraftPhotosSignal` — whether a field worker's photos may be waiting, and whether the draft has just gone (Story 13.9a);
//   · `useOpenDraftOr` — "Continue joining": the first screen while there is something to decide, else where it was going;
//   · `useDraftActs` — Continue, "This wasn't me", "Join by myself". After each one that ends the draft, `{ status: 'none' }` is WRITTEN (a read in
//     flight is cancelled first, or it would put the old answer back): the signup layout stays mounted across steps, so removing it is not enough.

import { ApiError } from '@twt/api-client'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import type { IdentityDocumentKind, MemberRegistrationDraft } from '@twt/contracts'
import { useRouter, type Href } from 'expo-router'

import { memberAuth } from '../../lib/member-api'
import { MEMBER_REGISTRATION_DRAFT_MUTATION_OPTIONS, memberRegistrationDraftKey, REGISTRATION_DRAFT_QUERY_OPTIONS } from '../../lib/registration-draft-cache'
import { useSession } from '../../lib/session-context'
import { CALL_TIMEOUT_MS, withTimeout } from '../../lib/with-timeout'
import { FINISH_JOINING_HREFS } from '../fee/joining-hrefs'

/** The longest anything waits for the draft (the `assisted` step's bound). */
export const DRAFT_READ_TIMEOUT_MS = 5_000

export type AcceptedDraft = Extract<MemberRegistrationDraft, { status: 'accepted' }>
export type UndecidedDraft = Extract<MemberRegistrationDraft, { status: 'undecided' }>
export type StoppedDraft = Extract<MemberRegistrationDraft, { status: 'stopped' }>
export type LiveDraft = AcceptedDraft | UndecidedDraft | StoppedDraft

export const readRegistrationDraft = (): Promise<MemberRegistrationDraft> => withTimeout(memberAuth.registrationDraft(), DRAFT_READ_TIMEOUT_MS)

/** Something the person has not decided on yet: the first screen comes before any other step. */
export const isToDecide = (draft: MemberRegistrationDraft | undefined): draft is UndecidedDraft | StoppedDraft => draft?.status === 'undecided' || draft?.status === 'stopped'

export const STARTED_FOR_YOU_HREF = '/(signup)/started-for-you'

const optionsFor = (pariwarId: string | undefined, memberId: string | undefined) => ({
  ...REGISTRATION_DRAFT_QUERY_OPTIONS,
  queryKey: memberRegistrationDraftKey(pariwarId, memberId),
  queryFn: readRegistrationDraft,
})

export function useRegistrationDraftQuery() {
  const { session } = useSession()
  return useQuery({ ...optionsFor(session?.pariwarId, session?.memberId), enabled: Boolean(session?.memberId) })
}

/**
 * What a step opens on. `ready: false` for at most 5 s; then `draft` is the accepted one, or `null` (none, undecided, stopped, a failure): the step
 * opens empty. Once `ready` it never changes on its own — except when the draft is deleted while the step is open ("This wasn't me"), which empties
 * it; `formKey` changes then, and only then, so a form that reads its first values once is mounted again.
 */
export function useStepDraft(): { readonly ready: boolean; readonly draft: AcceptedDraft | null; readonly formKey: string } {
  const { session } = useSession()
  const query = useRegistrationDraftQuery()
  const held = useRef<{ draft: AcceptedDraft | null } | null>(null)
  if (held.current === null && (!session?.memberId || (query.isFetchedAfterMount && query.fetchStatus === 'idle'))) {
    held.current = { draft: !query.isError && query.data?.status === 'accepted' ? query.data : null }
  }
  const filled = held.current?.draft ?? null
  const deleted = filled !== null && query.data?.status === 'none'
  return { ready: held.current !== null, draft: deleted ? null : filled, formKey: deleted ? 'emptied' : 'first' }
}

/** What the draft read says about the photos a field worker took (Story 13.9a, AC5, AC9). ⚠ A SIGNAL: the photos' own status decides what is offered. */
export interface DraftPhotosSignal {
  /** Listed by the draft read as it is NOW, not as the step opened. */
  readonly kinds: readonly IdentityDocumentKind[]
  readonly workerName: string | null
  /** There may be some: listed, or the read failed, or it has not answered yet. ⛔ "No draft" for either of the last two. */
  readonly possible: boolean
  /** A draft that was there is not any more ("This wasn't me", here or over this screen). ⛔ One that could not be read. */
  readonly gone: boolean
}

/** Beside `useStepDraft`, which gives `null` for a failed read, one still running and "no draft" alike, and stays as it is for the other steps. */
export function useDraftPhotosSignal(): DraftPhotosSignal {
  const { session } = useSession()
  const query = useRegistrationDraftQuery()
  const data: MemberRegistrationDraft | undefined = query.data
  const wasThere = useRef(false)
  if (data !== undefined && data.status !== 'none') wasThere.current = true
  const accepted = data?.status === 'accepted' ? data : null
  const kinds = accepted?.contents.photos ?? []
  const answered = !session?.memberId || (query.isFetchedAfterMount && !query.isError)
  return { kinds, workerName: accepted?.workerName ?? null, possible: kinds.length > 0 || !answered, gone: wasThere.current && data?.status === 'none' }
}

/** Where joining goes now: the step the server names, or Home when it names none, fails or takes too long. */
export async function nextJoiningHref(): Promise<Href> {
  try {
    const { nextStep } = await withTimeout(memberAuth.memberJoiningNextStep(), DRAFT_READ_TIMEOUT_MS)
    return nextStep === null ? '/(tabs)' : FINISH_JOINING_HREFS[nextStep]
  } catch {
    return '/(tabs)'
  }
}

/** Go to a screen of joining: the first screen while there is something to decide (asked now, at most 5 s), else `href`. One press at a time. */
export function useOpenDraftOr(): (href: Href, stillHere?: () => boolean) => Promise<void> {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { session } = useSession()
  const opening = useRef(false)
  return async (href, stillHere) => {
    if (opening.current) return
    opening.current = true
    try {
      const draft = await queryClient.fetchQuery(optionsFor(session?.pariwarId, session?.memberId)).catch(() => undefined)
      // The person went elsewhere while the read ran (up to 5 s): ⛔ open a screen over where they are.
      if (stillHere?.() === false) return
      router.push(isToDecide(draft) ? STARTED_FOR_YOU_HREF : href)
    } finally {
      opening.current = false
    }
  }
}

/** The draft is gone: every reader hears it at once, and a read in flight cannot bring it back. ⛔ Throws. */
export async function writeDraftGone(client: QueryClient, pariwarId: string | undefined, memberId: string | undefined): Promise<void> {
  const queryKey = memberRegistrationDraftKey(pariwarId, memberId)
  try {
    await client.cancelQueries({ queryKey })
    client.setQueryData<MemberRegistrationDraft>(queryKey, { status: 'none' })
  } catch {
    // Home and every step read it again themselves.
  }
}

export function useDraftGone(): () => Promise<void> {
  const queryClient = useQueryClient()
  const { session } = useSession()
  return useCallback(() => writeDraftGone(queryClient, session?.pariwarId, session?.memberId), [queryClient, session?.pariwarId, session?.memberId])
}

/** `changed` — "Join by myself" met a draft that is live again (the worker restarted it): the read shows it, ⛔ a failure. */
export type RefusalOutcome = 'deleted' | 'nothing_to_delete' | 'changed' | 'failed'

export function useDraftActs() {
  const queryClient = useQueryClient()
  const { session } = useSession()
  const gone = useDraftGone()
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  const mutation = useMutation({ ...MEMBER_REGISTRATION_DRAFT_MUTATION_OPTIONS, mutationFn: (run: () => Promise<unknown>) => withTimeout(run(), CALL_TIMEOUT_MS) })
  const act = <R>(run: () => Promise<R>): Promise<R> => mutation.mutateAsync(run) as Promise<R>
  // An act is not over when its call answers: the re-read after it still runs, and the buttons stay off until it has.
  const [settling, setSettling] = useState(false)
  async function whole<R>(run: () => Promise<R>): Promise<R> {
    setSettling(true)
    try {
      return await run()
    } finally {
      if (mounted.current) setSettling(false)
    }
  }
  /** Ask again NOW — a read already in flight may have been answered before the act, so it is dropped first. `undefined` when it cannot be read. */
  async function reread(): Promise<MemberRegistrationDraft | undefined> {
    const options = optionsFor(session?.pariwarId, session?.memberId)
    await queryClient.cancelQueries({ queryKey: options.queryKey }).catch(() => undefined)
    return queryClient.fetchQuery(options).catch(() => undefined)
  }

  /**
   * Continue. A lost or late answer is ⛔ a failure: the draft is read again, and an accepted one IS the success. `{ accepted: true }` ⇒ the draft
   * has been read again too, so the first step opens filled in.
   */
  async function acceptOnce(): Promise<{ readonly accepted: boolean; readonly failed: boolean }> {
    let failed = false
    let stopped = false
    try {
      stopped = (await act(() => memberAuth.acceptRegistrationDraft()))?.result === 'stopped'
    } catch {
      failed = true
    }
    const now = await reread()
    // Stopped, and the screen that says so cannot be read: said as not done, so the next press asks again.
    if (now === undefined) return { accepted: !failed && !stopped, failed: failed || stopped }
    // `none`: it ran out, or was sent already — nothing to decide, so joining goes on.
    const over = now.status === 'accepted' || now.status === 'none'
    return { accepted: over, failed: failed && !over }
  }

  async function end(run: () => Promise<{ result: 'deleted' | 'nothing_to_delete' }>): Promise<RefusalOutcome> {
    try {
      const { result } = await act(run)
      await gone()
      return result
    } catch (err) {
      const now = await reread()
      if (now?.status === 'none') return 'deleted'
      return err instanceof ApiError && err.code === 'registration_draft.not_stopped' && now !== undefined ? 'changed' : 'failed'
    }
  }

  return {
    busy: mutation.isPending || settling,
    mounted,
    reread,
    accept: () => whole(acceptOnce),
    refuse: () => whole(() => end(() => memberAuth.refuseRegistrationDraft())),
    dismiss: () => whole(() => end(() => memberAuth.dismissRegistrationDraft())),
  }
}
