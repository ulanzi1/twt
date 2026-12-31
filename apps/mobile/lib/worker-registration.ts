// The field worker's registrations — the pure parts (Story 13.9, Task 7; AC1–AC4): the sections, the route params, a failed write's words, and
// the worker's own wording for the two shared forms (`WorkplacePicker`, `NomineeForm`), which speak to the person themselves elsewhere.
// ⛔ The designation form: `-633` Q4 B rules the SAME words in a worker's draft.
// ⛔ Anything about health, anywhere in this file or its screens (I1).

import { ApiError } from '@twt/api-client'
import type { TranslateParams } from '@twt/i18n'
import { IDENTITY_DOCUMENT_KINDS, type IdentityDocumentKind, type RegistrationDraftLine } from '@twt/contracts'

import { designationErrorKey } from './designation'
import { toDisplayDate, todayInIst } from './peer-request'
import { foldDigits, normalizeMobileOnPhone } from './phone-normalize'
import { CallTimeoutError } from './with-timeout'
import { refusalCopyKey } from './workplace'

type T = (key: string, params?: TranslateParams) => string

/** In the order the person meets them. All four are needed to join in the app. */
export const REGISTRATION_SECTIONS = ['details', 'workplace', 'designation', 'nominees'] as const
export type RegistrationSection = (typeof REGISTRATION_SECTIONS)[number]

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
type Raw = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined): string | undefined => (Array.isArray(v) ? undefined : v)

export function parseDraftParams(raw: Raw): { readonly draftId: string; readonly existing: boolean } | null {
  const draftId = one(raw.draftId)
  return draftId !== undefined && UUID.test(draftId) ? { draftId, existing: one(raw.existing) === '1' } : null
}

export function parseSectionParams(raw: Raw): { readonly draftId: string; readonly section: RegistrationSection } | null {
  const draft = parseDraftParams(raw)
  const section = REGISTRATION_SECTIONS.find((s) => s === one(raw.section))
  return draft !== null && section !== undefined ? { draftId: draft.draftId, section } : null
}

/** Story 13.9a — the three photos, optional, in the order they are listed. ⛔ Sections: those drive the four forms and their save routes. */
export const REGISTRATION_PHOTOS: readonly IdentityDocumentKind[] = IDENTITY_DOCUMENT_KINDS

export function parsePhotoParams(raw: Raw): { readonly draftId: string; readonly kind: IdentityDocumentKind } | null {
  const draft = parseDraftParams(raw)
  const kind = REGISTRATION_PHOTOS.find((k) => k === one(raw.kind))
  return draft !== null && kind !== undefined ? { draftId: draft.draftId, kind } : null
}

/** "PAN card photo: added" — the line of one photo, in the list and on the registration. */
export const photoLine = (t: T, line: Pick<RegistrationDraftLine, 'sections'>, kind: IdentityDocumentKind): string =>
  t(line.sections[kind] ? 'registration_photo.added' : 'registration_photo.not_added', { photo: t(`registration_photo.name_${kind}`) })

/** Why the camera screen closed by itself: the refusals after which no photo can be added. The registration's own screen says it. */
export const PHOTO_ENDS = ['registration_draft.already_accepted', 'registration_draft.not_found', 'registration_draft.not_available', 'registration_draft.photos_closed'] as const
export type PhotoEnd = (typeof PHOTO_ENDS)[number]
export const parsePhotoEnd = (raw: Raw): PhotoEnd | null => PHOTO_ENDS.find((c) => c === one(raw.ended)) ?? null

/** A server instant → its IST day as `DD-MM-YYYY`. */
export const istDay = (instant: string): string => toDisplayDate(todayInIst(new Date(instant)))

/** The date-of-birth floor the server accepts (`DraftDateOfBirth`). */
export const DATE_OF_BIRTH_FLOOR = '1900-01-01'

/**
 * Story 13.9a (AC15, P10) — the number typed twice. `mobile` when both boxes hold the same valid number, after the usual clean-up (spaces and +91 do not
 * matter); else the line to show. One box empty is "not the same"; both empty is not a number.
 */
export function numberTypedTwice(first: string, second: string): { readonly mobile: string } | { readonly error: 'registration.mobile_mismatch' | 'registration.mobile_invalid' } {
  const [a, b] = [normalizeMobileOnPhone(first), normalizeMobileOnPhone(second)]
  if (a !== null && a === b) return { mobile: a }
  const digits = (x: string): string => foldDigits(x).replace(/\D/g, '')
  return { error: a === null && b === null && digits(first) === digits(second) ? 'registration.mobile_invalid' : 'registration.mobile_mismatch' }
}

/** The text's line, or `null` when there is nothing to say (it went). */
export function textLineKey(line: Pick<RegistrationDraftLine, 'state' | 'text'>): string | null {
  if (line.state !== 'undecided') return null
  return line.text === null || line.text === 'sent' ? null : `registrations.text_${line.text}`
}

export interface RegistrationFailure {
  /** A `field_worker_app` key; `null` — the session is over and the root guard leaves the screen. */
  readonly key: string | null
  /** The outcome is not known, or the service was busy: the SAME press is repeated under the SAME `Idempotency-Key`. */
  readonly keepKey: boolean
  /** The draft cannot be changed any more, by this worker or at all: the list is stale. */
  readonly over: boolean
}
const failure = (key: string | null, o: { keepKey?: boolean; over?: boolean } = {}): RegistrationFailure => ({ key, keepKey: o.keepKey ?? false, over: o.over ?? false })

const BY_CODE: Readonly<Record<string, RegistrationFailure>> = {
  'registration_draft.number_unavailable': failure('registration.error_number'),
  'registration_draft.limit_reached': failure('registration.error_limit'),
  'rate_limit.exceeded': failure('registration.error_attempts'),
  'registration_draft.text_unavailable': failure('registration.error_text'),
  'registration_draft.pariwar_not_open': failure('registration.error_pariwar'),
  'registration_draft.already_accepted': failure('registration.error_accepted', { over: true }),
  'registration_draft.not_found': failure('registration.error_gone', { over: true }),
  'registration_draft.changed_meanwhile': failure('registration.error_changed'),
  'registration_draft.not_available': failure('registrations.unavailable'),
  'registration_draft.photos_closed': failure('registration_photo.closed'),
  'registration_draft.mobile_invalid': failure('registration.mobile_invalid'),
  'registration_draft.date_of_birth_invalid': failure('registration.dob_invalid'),
}

/** A failed worker write → its words. ⛔ The server's message, ever. */
export function registrationFailure(err: unknown): RegistrationFailure {
  if (err instanceof CallTimeoutError || !(err instanceof ApiError)) return failure('registration.error_unknown', { keepKey: true })
  if (err.status === 401 || (err.status === 403 && err.code === 'field_worker.not_active')) return failure(null)
  const known = BY_CODE[err.code]
  if (known !== undefined) return known
  if (err.status >= 500 || err.status === 429 || (err.status === 409 && err.code === 'field_worker.idempotency_in_progress')) {
    return failure('registration.error_busy', { keepKey: true })
  }
  return failure('error_generic')
}

/** The line of one of the refusals that close the camera screen. */
export const photoEndKey = (end: PhotoEnd): string => BY_CODE[end]!.key!

/**
 * Story 13.9a — a photo that did not go through. As a section's failure, but a limit reached is "busy": the upload's limit is a minute, and "wait an hour" is
 * the line of starting registrations.
 */
export function photoFailureKey(err: unknown): string | null {
  const { key } = registrationFailure(err)
  return key === 'registration.error_attempts' ? 'registration.error_busy' : key
}

/** The workplace step's failure: the draft's own refusals, then the picker's (the list moved, the date, the typed name). */
export function workplaceFailureWords(err: unknown, t: T, workplaceT: T): { readonly text: string; readonly listMoved: boolean } {
  const f = registrationFailure(err)
  if (f.key !== null && f.key !== 'error_generic') return { text: t(f.key), listMoved: false }
  const key = refusalCopyKey(err)
  // The shared line about the date speaks of "your previous workplace": the picker's own rule on the date is the one that applies here.
  const own = key === 'refusal.start_date_invalid' ? 'date_invalid' : key
  return { text: workplaceT(own), listMoved: key === 'refusal.not_found' || key === 'refusal.district_not_found' || key === 'refusal.choice_unavailable' }
}

/** The designation form's failure: the draft's own refusals, else the ruled words. */
export function designationFailureWords(err: unknown, t: T, designationT: T): string {
  const f = registrationFailure(err)
  if (f.key !== null && f.key !== 'error_generic') return t(f.key)
  const { key, namespace } = designationErrorKey(err)
  return designationT(namespace === 'designation' ? key : 'save_failed')
}

const WORKPLACE_OWN = new Set([
  'step_title', 'step_intro', 'district_prompt', 'kind_prompt', 'not_listed', 'retired', 'search_label_school', 'search_label_office', 'search_empty',
  'typed_name_label', 'started_label', 'retired_label', 'chosen_label', 'no_list_intro', 'no_list_retired',
])
const NOMINEES_OWN = new Set([
  'changes_stop_notice', 'name_help', 'name_required', 'relationship', 'relationship_help', 'relationship_required', 'relationship_other_warning',
  'mobile_help', 'mobile_required', 'address_help', 'split_75_25',
])

/** The picker's words for a worker: its own set, the shared namespace for the rest (the date rule, "Continue", the loading lines). */
export const workerWorkplaceWords = (t: T, shared: T): T => (key, params) => (WORKPLACE_OWN.has(key) ? t(`registration_workplace.${key}`, params) : shared(key, params))

/** The nominee form's words for a worker; `undefined` ⇒ the shared one. */
export const workerNomineeWords = (t: T) => (key: string): string | undefined =>
  key.startsWith('nominees.') && NOMINEES_OWN.has(key.slice('nominees.'.length)) ? t(`registration_nominees.${key.slice('nominees.'.length)}`) : undefined
