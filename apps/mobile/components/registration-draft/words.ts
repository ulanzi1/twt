// What a person is told about a registration someone started for them — the sentences that change with the case, as pure key lists (Story 13.9; AC6,
// AC8). Each sentence must be true for THIS draft: who is told, what they can see, what goes and what stays.

import { IDENTITY_DOCUMENT_KINDS, type MemberRegistrationDraft } from '@twt/contracts'

import { istDay } from '../../lib/worker-registration'
import type { LiveDraft, UndecidedDraft } from './useRegistrationDraft'

export interface Sentence {
  readonly key: string
  readonly params?: Record<string, string>
}

const SECTIONS = ['details', 'workplace', 'designation', 'nominees'] as const

/** The parts a worker filled in, beside the name (which the screen shows by itself). */
export const filledSectionKeys = (draft: UndecidedDraft): string[] => SECTIONS.filter((s) => draft.sections[s]).map((s) => `started_for_you.section_${s}`)

/** The photos the worker took (Story 13.9a): a sentence of their own, for a photo is not "filled in". */
export const takenPhotoKeys = (draft: UndecidedDraft): string[] => IDENTITY_DOCUMENT_KINDS.filter((k) => draft.sections[k]).map((k) => `started_for_you.photo_${k}`)

/**
 * "This wasn't me", asked once (AC8). A stopped draft's contents are gone already: ⛔ the deletion sentence, and its reader sees the number alone.
 * After Continue, and only when THIS worker's code is the recorded one, the worker loses sight of the person.
 */
export function refusalSentences(draft: LiveDraft): Sentence[] {
  const name = draft.workerName
  const stopped = draft.status === 'stopped'
  const until = istDay(draft.expiresAt)
  return [
    ...(stopped ? [] : [{ key: draft.told === 'none' ? 'started_for_you.ask_delete' : 'started_for_you.ask_delete_except_name', params: { name } }]),
    ...(draft.told === 'none'
      ? []
      : [stopped ? { key: `started_for_you.told_${draft.told}_mobile_only`, params: { date: until } } : { key: `started_for_you.told_${draft.told}`, params: { name, date: until } }]),
    ...(draft.status === 'accepted' && draft.workerCodeRecorded ? [{ key: 'started_for_you.ask_worker_loses', params: { name } }] : []),
    { key: 'started_for_you.ask_stays' },
  ]
}

export const isLive = (draft: MemberRegistrationDraft | undefined): draft is LiveDraft => draft !== undefined && draft.status !== 'none'
