// The field worker's API client — Story 13.3a (Task 4.4; AC3, AC10, AC12). The `@twt/api-client` worker client on the worker's OWN
// bearer (`getWorkerAccessToken` — a worker 401 can never call the member refresh), every call WRAPPED:
//   · 403 `field_worker.not_active` ⇒ `raiseWorkerNotActive()` (clear + the refusal notice — the Panel's neutral line, `-555` Q2 A);
//   · 401 ⇒ ONE `resolveWorkerAccessToken({ force: true })` (bounded) and ONE retry. What the forced refresh found decides:
//       · a new token ⇒ the retry; the retry still 401 ⇒ `raiseWorkerSessionLost()` (back to the sign-in, ⛔ the ratified line — it is
//         ONLY for 403 `field_worker.not_active`);
//       · the session is DEAD (the refresh itself raised the matching handler) ⇒ the original 401 is rethrown, ⛔ a second raise;
//       · only TRANSIENTLY unrefreshable (a network error, a 5xx, a timeout) ⇒ the session is KEPT and a NETWORK-CLASS error is thrown
//         (a `TypeError`; a refresh that outlasts its bound throws the `CallTimeoutError`) — so the home reads it as OFFLINE and shows the
//         worker's SAVED code with the offline line and "Try again" (code review 2026-12-07: this used to sign the worker out and wipe the
//         saved code on a flaky link; round 2: rethrowing the 401 hid the saved code — the very case the snapshot exists for). AC10's
//         "a 401 is never offline" is AMENDED BY NAME: a 401 whose recovery refresh was ANSWERED is never offline; one whose refresh could
//         not be REACHED is;
//       · no stored session at all ⇒ `raiseWorkerSessionLost()`;
//   · everything else (offline, a timeout, a schema mismatch) passes through unchanged — the caller decides (AC10).
// Every call is bounded by `withTimeout(…, CALL_TIMEOUT_MS)` (the transport has none), a photo by `UPLOAD_TIMEOUT_MS`; so is the forced refresh.

import {
  ApiError,
  createFieldWorkerClient,
  type FieldWorkerClient,
  type FieldWorkerHome,
  type FieldWorkerPeoplePage,
  type FieldWorkerReachCheckResult,
  type FieldWorkerSession,
  type FieldWorkerVisitFields,
  type FieldWorkerVisitItem,
  type FieldWorkerVisitView,
  type FieldWorkerVisitsPageResult,
  type RegistrationSectionBodies,
  type WorkplaceSearchParams,
} from '@twt/api-client'
import type { IdentityDocumentKind, RegistrationDraftStartBody, RegistrationDraftWriteResponse, RegistrationDraftsPage, WorkplaceDistrictsResponse, WorkplaceSearchResponse } from '@twt/contracts'

import { trackUpload, workerPhotoScope } from './unsettled-uploads'
import { CALL_TIMEOUT_MS, CallTimeoutError, UPLOAD_TIMEOUT_MS, withTimeout } from './with-timeout'
import {
  currentWorkerSessionEpoch,
  getWorkerAccessToken,
  raiseWorkerNotActive,
  raiseWorkerSessionLost,
  resolveWorkerAccessToken,
} from './worker-session'

const baseUrl = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

const client: FieldWorkerClient = createFieldWorkerClient({ baseUrl, getAccessToken: () => getWorkerAccessToken() })

const NOT_ACTIVE = 'field_worker.not_active'

export function isWorkerNotActive(e: unknown): boolean {
  return e instanceof ApiError && e.status === 403 && e.code === NOT_ACTIVE
}

/** Run a guarded worker call with the 403 / 401 rules above. `limitMs`: how long one try may take. */
export async function workerCall<T>(fn: (c: FieldWorkerClient) => Promise<T>, limitMs: number = CALL_TIMEOUT_MS): Promise<T> {
  // Story 13.3b (R13.3a-5, AC13) — the session this call is made FOR: a refusal answered after it ended (another query's refusal already
  // cleared it, or a different worker signed in) raises nothing (`worker-session.ts`).
  const epoch = currentWorkerSessionEpoch()
  try {
    return await withTimeout(fn(client), limitMs)
  } catch (e) {
    if (isWorkerNotActive(e)) {
      await raiseWorkerNotActive(epoch)
      throw e
    }
    if (!(e instanceof ApiError) || e.status !== 401) throw e
    let renewed: Awaited<ReturnType<typeof resolveWorkerAccessToken>>
    try {
      renewed = await withTimeout(resolveWorkerAccessToken({ force: true }), CALL_TIMEOUT_MS)
    } catch (refreshErr) {
      // The refresh outlasted its bound: the outcome is UNKNOWN and the session is kept — an offline-class error (`CallTimeoutError`; the
      // refresh itself is NOT aborted, so a late answer still saves the rotated pair). Anything else (the store failed): the 401 stands.
      throw refreshErr instanceof CallTimeoutError ? refreshErr : e
    }
    // DEAD: the refresh itself raised the matching handler — the original 401 is rethrown, ⛔ a second raise.
    if (renewed.kind === 'dead') throw e
    // TRANSIENT: the session is kept, the refresh could not be reached — a network-class error, so the home shows the saved code.
    if (renewed.kind === 'transient') throw new TypeError('worker refresh unreachable')
    if (renewed.kind === 'none') {
      await raiseWorkerSessionLost(epoch)
      throw e
    }
    try {
      return await withTimeout(fn(client), limitMs)
    } catch (e2) {
      if (isWorkerNotActive(e2)) await raiseWorkerNotActive(epoch)
      else if (e2 instanceof ApiError && e2.status === 401) await raiseWorkerSessionLost(epoch)
      throw e2
    }
  }
}

export const fieldWorkerApi = {
  /** The worker's own district and code, and (13.3b) the counts (three since 13.3f) — `null` while the people list is off. */
  me: (): Promise<FieldWorkerHome> => workerCall((c) => c.me()),
  /** Story 13.3b — one page of the people who entered the worker's code (`cursor` = the previous page's `nextCursor`). */
  people: (cursor?: string): Promise<FieldWorkerPeoplePage> => workerCall((c) => c.people(cursor)),
  /**
   * Story 13.6a — tell the Trust that one of these people cannot be reached, and take it back. One key per press, resent after an unknown outcome. ⛔ Queued:
   * a plain call, never a mutation the persister could hold.
   */
  askReachCheck: (attributionId: string, key: string): Promise<FieldWorkerReachCheckResult> => workerCall((c) => c.askReachCheck(attributionId, key)),
  withdrawReachCheck: (attributionId: string, key: string): Promise<FieldWorkerReachCheckResult> => workerCall((c) => c.withdrawReachCheck(attributionId, key)),
  /** Story 13.3c — one page of one view of the worker's own visits. */
  visits: (view: FieldWorkerVisitView, cursor?: string): Promise<FieldWorkerVisitsPageResult> => workerCall((c) => c.visits(view, cursor)),
  /**
   * Story 13.3c — the four writes (AC9). One key per payload, minted by the form; the SAME key and payload after an unknown outcome. The
   * 401 path's one retry resends the same key (the server replays the recorded answer). ⛔ Wrapped in `withTimeout` again — `workerCall`
   * already bounds each call (F18).
   */
  planVisit: (body: FieldWorkerVisitFields, key: string): Promise<{ visit: FieldWorkerVisitItem }> => workerCall((c) => c.planVisit(body, key)),
  changeVisit: (visitId: string, body: FieldWorkerVisitFields, key: string): Promise<{ visit: FieldWorkerVisitItem }> =>
    workerCall((c) => c.changeVisit(visitId, body, key)),
  completeVisit: (visitId: string, metPeople: number, key: string): Promise<{ visit: FieldWorkerVisitItem }> =>
    workerCall((c) => c.completeVisit(visitId, { metPeople }, key)),
  cancelVisit: (visitId: string, key: string): Promise<{ visit: FieldWorkerVisitItem }> => workerCall((c) => c.cancelVisit(visitId, key)),
  /** Story 13.9 — the registrations this worker starts for people: the list (names and which sections are filled, ⛔ what they hold) … */
  registrations: (cursor?: string): Promise<RegistrationDraftsPage> => workerCall((c) => c.registrations(cursor)),
  /** … and the writes, one Idempotency-Key per payload (`useRegistrationWrite`). */
  startRegistration: (body: RegistrationDraftStartBody, key: string): Promise<RegistrationDraftWriteResponse> => workerCall((c) => c.startRegistration(body, key)),
  saveRegistrationSection: <S extends keyof RegistrationSectionBodies>(
    draftId: string,
    section: S,
    body: RegistrationSectionBodies[S],
    key: string,
  ): Promise<RegistrationDraftWriteResponse> => workerCall((c) => c.saveRegistrationSection(draftId, section, body, key)),
  /** Story 13.9a — one photo: up to 10 MB on a slow line, so two minutes and not fifteen seconds. ⛔ A mutation: `CaptureStep` keeps its one key. */
  uploadRegistrationPhoto: (draftId: string, kind: IdentityDocumentKind, form: FormData, key: string): Promise<RegistrationDraftWriteResponse> =>
    // Counted as out until each REQUEST settles, not until the two minutes are up (BigDev 2026-12-31, 1A) — and over the whole call, so that the gap
    // between a 401 and its resend, while the token is renewed, is not a free camera.
    trackUpload(
      workerPhotoScope(draftId, kind),
      workerCall((c) => trackUpload(workerPhotoScope(draftId, kind), c.uploadRegistrationPhoto(draftId, kind, form, key), key), UPLOAD_TIMEOUT_MS),
      key,
    ),
  stopRegistration: (draftId: string, key: string): Promise<unknown> => workerCall((c) => c.stopRegistration(draftId, key)),
  /** The Pariwar's listed workplaces, on the WORKER's session (the picker's reads). */
  registrationDistricts: (): Promise<WorkplaceDistrictsResponse> => workerCall((c) => c.registrationWorkplaceDistricts()),
  registrationWorkplaces: (params: WorkplaceSearchParams, opts: { signal?: AbortSignal }): Promise<WorkplaceSearchResponse> =>
    workerCall((c) => c.registrationWorkplaces(params, opts)),
  /** The worker's Pariwar choice (public — the select token; ⛔ the 401 retry: there is no session yet). */
  selectPariwar: (selectToken: string, pariwarId: string): Promise<FieldWorkerSession> =>
    withTimeout(client.selectPariwar(selectToken, pariwarId), CALL_TIMEOUT_MS),
  /** Revoke this phone's chain with the STORED token (AC12). */
  logout: (accessToken: string): Promise<void> => withTimeout(client.logout(accessToken), CALL_TIMEOUT_MS),
}
