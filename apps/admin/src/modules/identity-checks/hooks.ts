// Story 3.13 — the identity check's queries and mutations (kept beside the module, ⛔ in the shared `api/hooks.ts`).

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  IdentityCheckAadhaarDestroyRequest,
  IdentityCheckAadhaarDestroyResponse,
  IdentityCheckDocumentsReviewRequest,
  IdentityCheckRecordRequest,
} from '@twt/contracts';

import * as api from '../../api/client.js';

/** The queue's PREFIX key — every page of it (an invalidation by this key refreshes whichever page is on screen). */
export const identityCheckQueueKey = (pariwarId: string) => ['identity-check-queue', pariwarId] as const;
/** ONE page of the queue — the key carries the offset (`-504` item 3: the screen pages the queue). */
export const identityCheckQueuePageKey = (pariwarId: string, offset: number) => [...identityCheckQueueKey(pariwarId), offset] as const;
export const identityCheckDetailKey = (pariwarId: string, memberId: string) => ['identity-check-detail', pariwarId, memberId] as const;

/**
 * ONE page of the queue. `keepPreviousData`: while the next page loads the screen keeps the last page's rows (and the page
 * controls with them) — ⛔ a "Loading…" swap that unmounts the button staff just pressed and drops focus to the page.
 */
export function useIdentityCheckQueue(pariwarId: string, offset = 0) {
  return useQuery({
    queryKey: identityCheckQueuePageKey(pariwarId, offset),
    queryFn: () => api.getIdentityCheckQueue(pariwarId, offset),
    placeholderData: keepPreviousData,
  });
}

/**
 * The detail DECRYPTS the typed-in identity and is AUDITED per view, so ONE fetch is ONE view:
 * ⛔ a window-focus refetch, ⛔ a reconnect refetch (a reconnect is not a new view), ⛔ a retry (every fetch decrypts the
 * typed-in identity, and each decrypt writes KMS audit lines — a retry repeats that for no gain), ⛔ a cache that outlives
 * the page (`gcTime: 0` — the decrypted identity is gone on unmount). The record's invalidation below is still a deliberate re-read.
 */
export function useIdentityCheckDetail(pariwarId: string, memberId: string) {
  return useQuery({
    queryKey: identityCheckDetailKey(pariwarId, memberId),
    queryFn: () => api.getIdentityCheckDetail(pariwarId, memberId),
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
    retry: false,
  });
}

/** The two 409s that mean the member's standing changed under the form: no check is awaited any more, or a claim is now filed for the death. */
export type StandingRefusal = 'not_eligible' | 'death_reported';

/** Which standing refusal `err` is, or `null` (any other failure — a 401, a concurrent save, a 5xx, the network). ONE list, for the hooks AND the forms. */
export function standingRefusalOf(err: unknown): StandingRefusal | null {
  if (!(err instanceof api.ApiError) || err.status !== 409) return null;
  if (err.code === 'identity_validation.not_eligible') return 'not_eligible';
  if (err.code === 'identity_validation.death_reported') return 'death_reported';
  return null;
}

/** What the page hears from a write, in the SAME step that starts the refresh (see {@link useRecordIdentityCheck}). */
export interface RecordIdentityCheckListeners {
  /** A save went through: its outcome. */
  readonly onSaved?: (outcome: IdentityCheckRecordRequest['outcome']) => void;
  /** The server refused the write because the member's standing changed. */
  readonly onRefused?: (refusal: StandingRefusal) => void;
}

/**
 * Record the act; on success the detail AND the queue are refreshed (the member may have left the queue). A 409 REFUSAL
 * (not eligible any more, a death claim filed) refreshes both too: the page's history and banner must show what changed.
 * `onSaved` / `onRefused` are called in the SAME step that starts the refresh, so the page's "saved" line (or its refusal) is set
 * before the refetched detail — which, after a confirmation, says the member needs no check — can reach the screen: ⛔ left to a
 * per-call `mutate` callback, which runs later and ⛔ at all once the forms have unmounted.
 */
export function useRecordIdentityCheck(pariwarId: string, memberId: string, { onSaved, onRefused }: RecordIdentityCheckListeners = {}) {
  const qc = useQueryClient();
  const refresh = (): void => {
    void qc.invalidateQueries({ queryKey: identityCheckDetailKey(pariwarId, memberId) });
    void qc.invalidateQueries({ queryKey: identityCheckQueueKey(pariwarId) });
  };
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: IdentityCheckRecordRequest; idempotencyKey: string }) =>
      api.recordIdentityCheck(pariwarId, memberId, body, idempotencyKey),
    onSuccess: (_data, { body }) => {
      onSaved?.(body.outcome);
      refresh();
    },
    onError: (err) => {
      // A 403 / 404: the viewer may no longer see this member (a grant revoked, the posting moved districts) — the page is
      // re-read so its own 403 / 404 drops the identity and the forms (code review R4-P3; ⛔ a "Try again" that can never work
      // left beside the typed-in identity).
      if (isAccessLost(err)) {
        refresh();
        return;
      }
      const refusal = standingRefusalOf(err);
      if (refusal === null) return;
      onRefused?.(refusal);
      refresh();
    },
  });
}

/** A 403 / 404: the server now refuses this viewer this member — whatever the page still shows was read before. */
export function isAccessLost(err: unknown): boolean {
  return err instanceof api.ApiError && (err.status === 403 || err.status === 404);
}

/** A 409 `admin.display_name_missing`: the account has no display name, so no write of an act can name its actor — only an admin can mend it. */
export function isDisplayNameMissing(err: unknown): boolean {
  return err instanceof api.ApiError && err.status === 409 && err.code === 'admin.display_name_missing';
}

/** The server's own refusal of a number press: a 409 `identity_validation.*` (the member no longer awaits a check, a claim is filed for the death, the number is gone). */
export function isRevealRefusal(err: unknown): boolean {
  return err instanceof api.ApiError && err.status === 409 && err.code.startsWith('identity_validation.');
}

/**
 * The refusal that means the member's STANDING changed under the screen: a 409 `identity_validation.not_eligible` (the member no
 * longer awaits a check — a claim filed for the death is answered with the same code, `-504` item 4). ⛔ `mobile_unavailable`:
 * the number is gone, but whether a check is awaited is unchanged, so it is ⛔ a reason to re-read the AUDITED detail (R4-P2).
 */
export function isRevealStandingRefusal(err: unknown): boolean {
  return err instanceof api.ApiError && err.status === 409 && err.code === 'identity_validation.not_eligible';
}

/**
 * ONE showing per press — ⛔ retried, ⛔ cached (`gcTime: 0`: the number is gone from the mutation cache on unmount; it lives in the
 * component's state only). A STANDING refusal means the member's standing changed under the screen, so the detail and the queue
 * are re-read (code review R3-P2, narrowed by R4-P2) — ⛔ the typed-in identity, the forms and the press left up beside "can no
 * longer be shown here", ⛔ a row that no longer awaits a check left in the list. A 403 / 404 re-reads them too (R4-P3: the
 * viewer may no longer see this member). Any other failure refreshes nothing.
 */
export function useRevealIdentityCheckMobile(pariwarId: string, memberId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.revealIdentityCheckMobile(pariwarId, memberId),
    retry: false,
    gcTime: 0,
    onError: (err) => {
      if (!isRevealStandingRefusal(err) && !isAccessLost(err)) return;
      void qc.invalidateQueries({ queryKey: identityCheckDetailKey(pariwarId, memberId) });
      void qc.invalidateQueries({ queryKey: identityCheckQueueKey(pariwarId) });
    },
  });
}

// ── Story 3.16 — the staff review of uploaded photos ───────────────────────────────────────────────────────────────────────

export const identityDocumentLinkKey = (pariwarId: string, memberId: string, documentId: string) =>
  ['identity-document-link', pariwarId, memberId, documentId] as const;

/**
 * ONE photo's signed link (DL9 (c), I6): every fetch is ONE AUDITED read, so ONE request per image per mount — ⛔ a window-focus
 * refetch, ⛔ a reconnect refetch, ⛔ a retry, ⛔ a cache that outlives the page (`gcTime: 0`), ⛔ a stale-time refetch. After the
 * link expires only the page's "Show again" press asks for a new one (`refetch`).
 */
export function useIdentityDocumentLink(pariwarId: string, memberId: string, documentId: string) {
  const qc = useQueryClient();
  return useQuery({
    queryKey: identityDocumentLinkKey(pariwarId, memberId, documentId),
    queryFn: async () => {
      try {
        return await api.getIdentityDocumentLink(pariwarId, memberId, documentId);
      } catch (err) {
        // Code review R16 — a link answered 401 / 403 / 404 / 409 means the viewer's standing, or the photo itself, changed under
        // the page (a session ended, a grant revoked, a death claim filed, the copy destroyed): the detail is read AGAIN so the
        // page stops offering a photo it can no longer open. ⛔ A retry of the link itself — every fetch is one audited read.
        if (err instanceof api.ApiError && [401, 403, 404, 409].includes(err.status)) {
          // `cancelRefetch: false` (patch review F8): several photos can answer 409 together (a death claim filed between the detail
          // read and the link fetches); each default invalidation would CANCEL and RESTART the detail fetch — one audited read each.
          // A re-read already under way is JOINED instead.
          void qc.invalidateQueries({ queryKey: identityCheckDetailKey(pariwarId, memberId) }, { cancelRefetch: false });
        }
        throw err;
      }
    },
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    staleTime: Infinity,
    gcTime: 0,
    retry: false,
  });
}

/**
 * The held photos CHANGED under the "Check the uploaded photos" form (another staff member destroyed one; the member did not send
 * photos): the save answers 400 `identity_validation.invalid_shape` (3.16-W15 — a state conflict through that channel). A retry can
 * ⛔ mend it, so the form says nothing of its own and the PAGE tells it (BigDev, `2026-11-30-534` item 1; story R53).
 */
export function isPhotosChanged(err: unknown): boolean {
  return err instanceof api.ApiError && err.status === 400 && err.code === 'identity_validation.invalid_shape';
}

/** The destroy act found the Aadhaar photo already gone (or no longer one staff may act on): 409 `identity_validation.not_eligible`. */
export function isAlreadyGone(err: unknown): boolean {
  return err instanceof api.ApiError && err.status === 409 && err.code === 'identity_validation.not_eligible';
}

/** What the page hears from route E's save — the write's own listeners, and that the held photos changed under the form (story R53). */
export interface RecordDocumentsReviewListeners extends RecordIdentityCheckListeners {
  /** The save was refused because the held photos changed (a 400): nothing was saved; the page tells it, the form says nothing. */
  readonly onPhotosChanged?: () => void;
}

/** Route E's record ("Check the uploaded photos") — the same listeners and refresh as {@link useRecordIdentityCheck}. */
export function useRecordIdentityDocumentsReview(
  pariwarId: string,
  memberId: string,
  { onSaved, onRefused, onPhotosChanged }: RecordDocumentsReviewListeners = {},
) {
  const qc = useQueryClient();
  const refresh = (): void => {
    void qc.invalidateQueries({ queryKey: identityCheckDetailKey(pariwarId, memberId) });
    void qc.invalidateQueries({ queryKey: identityCheckQueueKey(pariwarId) });
  };
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: IdentityCheckDocumentsReviewRequest; idempotencyKey: string }) =>
      api.recordIdentityDocumentsReview(pariwarId, memberId, body, idempotencyKey),
    onSuccess: (_data, { body }) => {
      onSaved?.(body.outcome);
      refresh();
    },
    onError: (err) => {
      if (isAccessLost(err)) {
        refresh();
        return;
      }
      const refusal = standingRefusalOf(err);
      if (refusal !== null) {
        onRefused?.(refusal);
        refresh();
        return;
      }
      // Code review R16 — a 400 ("the photos to review are not all held": another staff member destroyed one) or any other 409
      // (a concurrent change) means the page's photo list is STALE: re-read it, so the form and the images stop being offered.
      // ⛔ A missing display name (patch review F8): no re-read can mend it, and every detail read is an AUDITED one.
      if (isDisplayNameMissing(err)) return;
      // Said in the SAME step that starts the re-read — the form unmounts with it (story R53).
      if (isPhotosChanged(err)) onPhotosChanged?.();
      if (err instanceof api.ApiError && (err.status === 400 || err.status === 409)) refresh();
    },
  });
}

/**
 * What the PAGE hears from the destroy act. Hook-level, ⛔ per-call `mutate(…, { onSuccess })`: those run only while the observer is
 * still mounted, and the re-read this act (or a link failure) starts can drop the Aadhaar photo — and the form with it — before the
 * answer lands (code review round 2, C5; the same trap `useRecordIdentityCheck`'s listeners exist for).
 */
export interface DestroyListeners {
  /** The act went through: its outcome. */
  readonly onDestroyed?: (r: IdentityCheckAadhaarDestroyResponse) => void;
  /**
   * The photo IS deleted but the RECORD of it could not be written (a 503). Story 3.16a code review P3 — told WHICH photo (the one the
   * act named, from the mutation's own variables), so the page marks THAT photo gone ⛔ "the current Aadhaar", which a re-send can change.
   */
  readonly onRecordNotWritten?: (documentId: string) => void;
  /**
   * The act found the Aadhaar photo already gone — another staff member deleted it first (a 409 `not_eligible`; 3.16-W16, story R53).
   * Told which photo, as above.
   */
  readonly onAlreadyGone?: (documentId: string) => void;
  /** The session ended (a 401): sign in again. */
  readonly onSignedOut?: () => void;
}

/** A failure after which the page may SHOW something different: access lost (403 / 404), a conflict (409), the photo gone (the 503 audit). */
function destroyFailureChangesThePage(err: api.ApiError): boolean {
  if (isDisplayNameMissing(err)) return false;
  return err.status === 403 || err.status === 404 || err.status === 409 || (err.status === 503 && err.code === 'identity_validation.audit_unavailable');
}

/** The destroy act (DL8). An outcome that changes what the page may show re-reads the detail and the queue (the photo list changed). */
export function useDestroyIdentityDocumentAadhaar(
  pariwarId: string,
  memberId: string,
  { onDestroyed, onRecordNotWritten, onAlreadyGone, onSignedOut }: DestroyListeners = {},
) {
  const qc = useQueryClient();
  const refresh = (): void => {
    void qc.invalidateQueries({ queryKey: identityCheckDetailKey(pariwarId, memberId) });
    void qc.invalidateQueries({ queryKey: identityCheckQueueKey(pariwarId) });
  };
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: IdentityCheckAadhaarDestroyRequest; idempotencyKey: string }) =>
      api.destroyIdentityDocumentAadhaar(pariwarId, memberId, body, idempotencyKey),
    onSuccess: (r) => {
      onDestroyed?.(r);
      refresh();
    },
    onError: (err, { body }) => {
      if (!(err instanceof api.ApiError)) return;
      // Code review R28 / round 2 C8 (patch-diff review F8's rule, here too): every detail read is an AUDITED one, so only an answer
      // that CHANGES what the page may show re-reads — ⛔ a 401 (a sign-in), a missing display name, a 429, a 400, a 5xx.
      if (err.status === 401) {
        onSignedOut?.();
        return;
      }
      if (err.status === 503 && err.code === 'identity_validation.audit_unavailable') onRecordNotWritten?.(body.document_id);
      if (isAlreadyGone(err)) onAlreadyGone?.(body.document_id);
      if (destroyFailureChangesThePage(err)) refresh();
    },
  });
}
