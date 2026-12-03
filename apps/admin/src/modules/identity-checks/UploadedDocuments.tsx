// Story 3.16 (DL8, DL9 (c), (d); AC 9, AC 10) — the photos a member sent, the "Check the uploaded photos" form, and the destroy act.
//
// Each photo is ONE audited read: its link query runs ONCE per mount (⛔ a focus / reconnect refetch, ⛔ a retry), the image is
// rendered from that 300 s link with `referrerPolicy="no-referrer"`, and when the link expires the image goes and ONLY a press of
// "Show again" asks for a new link (a new audit line) — ⛔ an automatic refresh. The E form offers EXACTLY its three reasons (the
// fourth, "the Aadhaar photo showed the whole number", is the destroy act's alone). The destroy act asks for a note (⛔ the number in
// it) and states what will happen before it runs.

import type { IdentityCheckAadhaarDestroyResponse, IdentityCheckDetailResponse, IdentityCheckDocumentsReviewRequest } from '@twt/contracts';
import { IDENTITY_CHECK_UPLOAD_REVIEW_REASONS, IDENTITY_DOCUMENT_URL_TTL_SECONDS } from '@twt/contracts';
import type { FormEvent, ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { type AttemptKey, attemptKey } from '../../api/hooks.js';
import {
  isAccessLost,
  isDisplayNameMissing,
  isPhotosChanged,
  standingRefusalOf,
  useDestroyIdentityDocumentAadhaar,
  useIdentityDocumentLink,
  useRecordIdentityDocumentsReview,
  type StandingRefusal,
} from './hooks.js';
import { allReasonLabels, identityCheckEn } from './i18n-en.js';

const t = identityCheckEn;

type Doc = NonNullable<IdentityCheckDetailResponse['documents']>[number];

/** A photo's caption — the approved document names, and BigDev's "Photo of the member" for the selfie (⛔ "Photo on record"). */
export function captionOf(kind: Doc['kind']): string {
  if (kind === 'pan_card') return t.form.documentKinds['pan_card']!;
  if (kind === 'aadhaar_masked') return t.form.documentKinds['aadhaar_card']!;
  return t.uploads.selfieCaption;
}

export function DocumentImage({ pariwarId, memberId, doc }: { pariwarId: string; memberId: string; doc: Doc }): ReactElement {
  const link = useIdentityDocumentLink(pariwarId, memberId, doc.document_id);
  const [expired, setExpired] = useState(false);
  const [broken, setBroken] = useState(false);
  // A REF, ⛔ `link.isFetching`: two presses in the same moment both see the last render's `false`, and `refetch()` CANCELS and
  // restarts a fetch in flight — a second AUDITED read for one press of intent.
  const asking = useRef(false);
  // Code review R41 — "Show again" is a button that UNMOUNTS when the new link lands, and focus would fall to the top of the page: the
  // press is remembered and the photo takes the focus when it arrives (an image with its caption as `alt` is read by a screen reader).
  const refocus = useRef(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const hasLink = link.data !== undefined;
  const receivedAt = link.dataUpdatedAt;
  useEffect(() => {
    if (!hasLink) return;
    setExpired(false);
    setBroken(false);
    // Code review R16 — the link's life runs from when it ARRIVED here: 300 s from arrival. ⛔ The server's `expires_at` read
    // against THIS browser's clock: a clock 300 s fast made every image "expired" on arrival, and every "Show again" then wrote
    // another audit line for a photo nobody saw.
    const ms = IDENTITY_DOCUMENT_URL_TTL_SECONDS * 1000 - (Date.now() - receivedAt);
    if (ms <= 0) {
      setExpired(true);
      return;
    }
    const timer = setTimeout(() => setExpired(true), ms);
    return () => clearTimeout(timer);
  }, [hasLink, receivedAt]);
  const caption = captionOf(doc.kind);
  const failed = link.isError || broken;
  const showImage = hasLink && !expired && !broken;
  useEffect(() => {
    if (showImage && refocus.current) {
      refocus.current = false;
      imgRef.current?.focus();
    }
  }, [showImage]);
  return (
    <figure className="flex flex-col gap-1" data-testid={`identity-document-${doc.kind}`}>
      <figcaption className="text-sm font-medium">{caption}</figcaption>
      {/* ALWAYS mounted (a status region inserted already populated is often ignored); the text is what arrives. */}
      <div role="status" data-testid={`identity-document-status-${doc.kind}`}>
        {link.isFetching ? <p className="text-sm">{t.queue.loading}</p> : null}
      </div>
      {failed ? (
        <p role="alert" className="text-sm" data-testid={`identity-document-error-${doc.kind}`}>
          {t.uploads.photoOpenError}
        </p>
      ) : null}
      {showImage ? (
        <img
          ref={imgRef}
          tabIndex={-1}
          src={link.data.url}
          alt={caption}
          referrerPolicy="no-referrer"
          // A signed link can fail AT STORAGE (an object gone, an edge refusal): the browser shows a broken-image icon and nothing
          // else. It is treated like an expired link — the error line and "Show again" (code review R16).
          onError={() => setBroken(true)}
          className="h-48 w-auto rounded border object-contain"
          data-testid={`identity-document-image-${doc.kind}`}
        />
      ) : null}
      {(hasLink && (expired || broken)) || link.isError ? (
        <button
          type="button"
          className={`self-start rounded border px-3 py-1 text-sm${link.isFetching ? ' cursor-not-allowed opacity-50' : ''}`}
          // `aria-disabled` + a guard, ⛔ native `disabled`: a second press while a link is on its way would be a second AUDITED read.
          aria-disabled={link.isFetching}
          data-testid={`identity-document-show-again-${doc.kind}`}
          onClick={() => {
            if (asking.current || link.isFetching) return;
            asking.current = true;
            refocus.current = true;
            void link
              .refetch()
              .then((res) => {
                if (res.isError) refocus.current = false; // no photo came: the focus stays on the button
              })
              .finally(() => {
                asking.current = false;
              });
          }}
        >
          {t.uploads.showAgain}
        </button>
      ) : null}
    </figure>
  );
}

export function UploadedDocuments({
  pariwarId,
  memberId,
  documents,
  earlier = false,
  recordWillBeWritten,
  onDestroyed,
  onDestroyFailed,
  onAlreadyGone,
  onSignedOut,
}: {
  pariwarId: string;
  memberId: string;
  documents: readonly Doc[];
  /** Story 3.16a (DL7 (b)) — an EARLIER set's photos (superseded by a re-send): the same tiles and destroy act, its own test id. */
  earlier?: boolean;
  /** The member is awaiting a check — destroying the Aadhaar photo also records "could not confirm" and tells them. */
  recordWillBeWritten: boolean;
  /**
   * The destroy act's answer, handed UP to the page (code review R5): the re-read that follows drops the Aadhaar photo from
   * `documents`, which unmounts this section and the destroy control with it — so the outcome cannot live inside either.
   */
  onDestroyed: (r: IdentityCheckAadhaarDestroyResponse) => void;
  /**
   * The destroy act's RECORD could not be written AFTER the photo was deleted (a 503) — handed UP for the same reason (code review
   * R28): the forced re-read drops the photo and unmounts this section with the failure line inside it. Told WHICH photo (code review P3).
   */
  onDestroyFailed: (documentId: string) => void;
  /** The destroy found the Aadhaar photo ALREADY gone (a 409) — handed UP for the same reason: the re-read may drop the tile and the form (story R53). Told WHICH photo (code review P3). */
  onAlreadyGone: (documentId: string) => void;
  /** A destroy answered 401 — the session ended: sign in again (route A's and the E form's do the same). */
  onSignedOut: () => void;
}): ReactElement {
  const aadhaar = documents.find((d) => d.kind === 'aadhaar_masked');
  return (
    <section className="mt-4 flex flex-col gap-3" data-testid={earlier ? 'identity-documents-earlier' : 'identity-documents'}>
      <div className="flex flex-wrap gap-4">
        {documents.map((d) => (
          <DocumentImage key={d.document_id} pariwarId={pariwarId} memberId={memberId} doc={d} />
        ))}
      </div>
      {aadhaar !== undefined ? (
        // Story 3.16a code review P2 — ⭐ `key` = the photo: a re-send can swap the current set's Aadhaar under an OPEN form, and the
        // form (its note, its idempotency key) belongs to the photo staff were looking at when they opened it, ⛔ to "the current one".
        <DestroyAadhaar
          key={aadhaar.document_id}
          pariwarId={pariwarId}
          memberId={memberId}
          documentId={aadhaar.document_id}
          recordWillBeWritten={recordWillBeWritten}
          onDestroyed={onDestroyed}
          onDestroyFailed={onDestroyFailed}
          onAlreadyGone={onAlreadyGone}
          onSignedOut={onSignedOut}
        />
      ) : null}
    </section>
  );
}

function DestroyAadhaar({
  pariwarId,
  memberId,
  documentId,
  recordWillBeWritten,
  onDestroyed,
  onDestroyFailed,
  onAlreadyGone,
  onSignedOut,
}: {
  pariwarId: string;
  memberId: string;
  /** Story 3.16a (DL7 (c), (e)) — the photo this button sits on: the act deletes THAT one (current set or earlier). */
  documentId: string;
  recordWillBeWritten: boolean;
  onDestroyed: (r: IdentityCheckAadhaarDestroyResponse) => void;
  onDestroyFailed: (documentId: string) => void;
  onAlreadyGone: (documentId: string) => void;
  onSignedOut: () => void;
}): ReactElement {
  // The PAGE's outcomes ride on the HOOK (code review round 2, C5): per-call callbacks are dropped once this form unmounts, and a re-read
  // that drops the Aadhaar photo can land before the answer does.
  const destroy = useDestroyIdentityDocumentAadhaar(pariwarId, memberId, { onDestroyed, onRecordNotWritten: onDestroyFailed, onAlreadyGone, onSignedOut });
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  // `retry` — a failure a second try can mend; `display_name` — the account has none (no retry can). A failure after which the photo
  // is GONE (the record could not be written) is the PAGE's line (`onDestroyFailed`), not this form's — it unmounts with the tile.
  const [failed, setFailed] = useState<'retry' | 'display_name' | null>(null);
  const keyRef = useRef<AttemptKey | null>(null);
  const busy = useRef(false);
  const noteRef = useRef<HTMLTextAreaElement>(null);
  const openRef = useRef<HTMLButtonElement>(null);
  // Code review R21 — opening the form replaces the button that was pressed, so focus would fall to the page: it goes to the note
  // (the field the form asks for), and Escape closes the form and gives focus back to the button. No visible Cancel: it would be a
  // new staff word (BigDev's to approve — recorded in the story's review notes).
  useEffect(() => {
    if (open) noteRef.current?.focus();
  }, [open]);
  const submit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (busy.current || destroy.isPending) return;
    if (note.trim() === '') {
      setNoteMissing(true);
      e.currentTarget.querySelector<HTMLElement>('#identity-document-destroy-note')?.focus();
      return;
    }
    busy.current = true;
    setFailed(null);
    const body = { document_id: documentId, note: note.trim() };
    destroy.mutate(
      { body, idempotencyKey: attemptKey(keyRef, body) },
      {
        onSuccess: () => {
          busy.current = false;
          keyRef.current = null;
          setOpen(false);
          setNote('');
        },
        onError: (err) => {
          busy.current = false;
          // Code review R28 — every outcome is told, each in ITS words. The PAGE's — the sign-out, the success line, the destroy whose
          // RECORD could not be written — ride on the HOOK (round 2, C5: they must survive this form unmounting); what is left here is
          // inline: no display name has its own approved line; a destroy whose record could not be written (the photo IS gone) closes
          // the form; a refusal the page tells itself (the standing refusals, a lost grant — the hook already re-read) is not
          // repeated; everything else (a concurrent change, a request still in progress, a failure on the way) is the try-again line.
          if (err instanceof ApiError && err.status === 401) return;
          if (isDisplayNameMissing(err)) setFailed('display_name');
          else if (err instanceof ApiError && err.status === 503 && err.code === 'identity_validation.audit_unavailable') {
            keyRef.current = null;
            setOpen(false);
            setNote('');
          } else if (!isAccessLost(err) && standingRefusalOf(err) === null) setFailed('retry');
        },
      },
    );
  };
  return (
    <div className="flex flex-col gap-2" data-testid="identity-document-destroy">
      {!open ? (
        <button
          ref={openRef}
          type="button"
          className="self-start rounded border border-red-700 px-3 py-1 text-sm text-red-800"
          data-testid="identity-document-destroy-open"
          onClick={() => setOpen(true)}
        >
          {t.uploads.destroyButton}
        </button>
      ) : (
        <form
          onSubmit={submit}
          onKeyDown={(e) => {
            if (e.key !== 'Escape' || destroy.isPending) return;
            setOpen(false);
            setNoteMissing(false); // a reopened form is a fresh one: no stale "write a note" alert, no stale failure line, no old text
            setFailed(null);
            setNote('');
            keyRef.current = null;
            // The form (and the focus in it) is replaced by the button this render: hand the focus back after it mounts.
            queueMicrotask(() => openRef.current?.focus());
          }}
          className="flex flex-col gap-2 rounded border border-red-700 p-3"
          data-testid="identity-document-destroy-form"
        >
          <label className="flex flex-col text-sm" htmlFor="identity-document-destroy-note">
            {t.uploads.destroyNoteLead}
            <textarea
              ref={noteRef}
              id="identity-document-destroy-note"
              data-testid="identity-document-destroy-note"
              className="mt-1 rounded border p-1"
              maxLength={1000}
              aria-invalid={noteMissing ? true : undefined}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (e.target.value.trim() !== '') setNoteMissing(false);
              }}
            />
          </label>
          {noteMissing ? (
            <p role="alert" className="text-xs" data-testid="identity-document-destroy-note-required">
              {t.form.noteRequired}
            </p>
          ) : null}
          <p className="text-sm font-medium" data-testid="identity-document-destroy-confirm-line">
            {recordWillBeWritten ? t.uploads.destroyConfirmRecord : t.uploads.destroyConfirm}
          </p>
          <button
            type="submit"
            className={`self-start rounded border border-red-700 px-3 py-1 text-sm text-red-800${destroy.isPending ? ' cursor-not-allowed opacity-50' : ''}`}
            aria-disabled={destroy.isPending}
            data-testid="identity-document-destroy-submit"
          >
            {destroy.isPending ? t.form.saving : t.uploads.destroyButton}
          </button>
        </form>
      )}
      {failed === 'display_name' ? (
        <p role="alert" className="text-sm" data-testid="identity-document-destroy-display-name-missing">
          {t.form.displayNameMissing}
        </p>
      ) : null}
      {failed === 'retry' ? (
        <p role="alert" className="text-sm" data-testid="identity-document-destroy-error">
          {t.uploads.destroyError}
        </p>
      ) : null}
    </div>
  );
}

/** The reasons the E form offers — EXACTLY three (AC 9). */
export const UPLOAD_REVIEW_REASON_OPTIONS: readonly string[] = IDENTITY_CHECK_UPLOAD_REVIEW_REASONS;

export function UploadReviewForm({
  pariwarId,
  memberId,
  setId,
  onSaved,
  onRefused,
  onPhotosChanged,
  onSignedOut,
}: {
  pariwarId: string;
  memberId: string;
  /** Story 3.16a (DL6, I4) — the set whose photos this page shows (`documents_set_id`): the save lands only on those photos. */
  setId: string;
  onSaved: (outcome: IdentityCheckDocumentsReviewRequest['outcome'] | null) => void;
  onRefused: (r: StandingRefusal) => void;
  /** The held photos changed under the form (a 400) — the PAGE tells it; this form says nothing of its own (story R53). */
  onPhotosChanged: () => void;
  /** A save answered 401 — the session ended: sign in again (route A's form does the same). */
  onSignedOut: () => void;
}): ReactElement {
  const record = useRecordIdentityDocumentsReview(pariwarId, memberId, { onSaved, onRefused, onPhotosChanged });
  const keyRef = useRef<AttemptKey | null>(null);
  const saving = useRef(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  // `retry` — any failure a retry can mend; `display_name` — a 409 `admin.display_name_missing`, which a retry can NEVER mend (the
  // approved line says who to ask). Code review R16: both used to be one silent branch, and a 401 never signed the person out.
  const [saveError, setSaveError] = useState<'retry' | 'display_name' | null>(null);
  const send = (body: IdentityCheckDocumentsReviewRequest): void => {
    if (record.isPending || saving.current) return;
    saving.current = true;
    setSaveError(null);
    onSaved(null);
    record.mutate(
      { body, idempotencyKey: attemptKey(keyRef, body) },
      {
        onSuccess: () => {
          saving.current = false;
          keyRef.current = null;
          setReason('');
          setNote('');
        },
        onError: (err) => {
          saving.current = false;
          if (err instanceof ApiError && err.status === 401) onSignedOut();
          else if (isDisplayNameMissing(err)) setSaveError('display_name');
          // A STANDING refusal (the member no longer awaits a check, a death claim) is told by the page itself through `onRefused`;
          // everything else — a concurrent change, a request still in progress, a 400 "not all held" — is a retry line.
          // A standing refusal is the page's to tell (`onRefused`), and so is a held set that CHANGED (`onPhotosChanged`) — a retry mends neither.
          else if (standingRefusalOf(err) === null && !isPhotosChanged(err)) setSaveError('retry');
        },
      },
    );
  };
  const confirm = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    send({ set_id: setId, outcome: 'confirmed' });
  };
  const couldNotConfirm = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (reason === '') {
      e.currentTarget.querySelector<HTMLElement>('#upload-review-reason')?.focus();
      return;
    }
    if (note.trim() === '') {
      setNoteMissing(true);
      e.currentTarget.querySelector<HTMLElement>('#upload-review-note')?.focus();
      return;
    }
    send({ set_id: setId, outcome: 'not_confirmed', not_confirmed_reason: reason as never, note: note.trim() });
  };
  return (
    <section className="mt-6 flex flex-col gap-4 rounded border p-3" data-testid="identity-check-upload-review" aria-labelledby="upload-review-title">
      <h2 id="upload-review-title" className="text-sm font-semibold">
        {t.uploads.formTitle}
      </h2>
      <form onSubmit={confirm}>
        <button
          type="submit"
          className={`rounded border px-3 py-1${record.isPending ? ' cursor-not-allowed opacity-50' : ''}`}
          aria-disabled={record.isPending}
          data-testid="upload-review-confirm"
        >
          {record.isPending ? t.form.saving : t.form.confirm}
        </button>
      </form>
      <form onSubmit={couldNotConfirm} className="flex flex-col gap-2" data-testid="upload-review-not-confirmed-form">
        <label className="flex flex-col text-sm" htmlFor="upload-review-reason">
          {t.form.reason}
          <select
            id="upload-review-reason"
            data-testid="upload-review-reason"
            className="mt-1 rounded border p-1"
            required
            aria-describedby="upload-review-reason-hint"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          >
            <option value="">{t.form.choose}</option>
            {UPLOAD_REVIEW_REASON_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {allReasonLabels[r]}
              </option>
            ))}
          </select>
        </label>
        <p id="upload-review-reason-hint" className="text-xs text-gray-600">
          {t.form.reasonToldToMember}
        </p>
        <label className="flex flex-col text-sm" htmlFor="upload-review-note">
          {t.form.note}
          {/* Code review D2 (BigDev, option A): the destroy note's warning, WORD FOR WORD — a PAN or Aadhaar number typed here would
              sit in the note, ⛔ unwarned. */}
          <span className="text-xs text-gray-600" data-testid="upload-review-note-lead">
            {t.uploads.destroyNoteLead}
          </span>
          <textarea
            id="upload-review-note"
            data-testid="upload-review-note"
            className="mt-1 rounded border p-1"
            maxLength={1000}
            aria-invalid={noteMissing ? true : undefined}
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              if (e.target.value.trim() !== '') setNoteMissing(false);
            }}
          />
        </label>
        {noteMissing ? (
          <p role="alert" className="text-xs" data-testid="upload-review-note-required">
            {t.form.noteRequired}
          </p>
        ) : null}
        <button
          type="submit"
          className={`self-start rounded border px-3 py-1${record.isPending ? ' cursor-not-allowed opacity-50' : ''}`}
          aria-disabled={record.isPending}
          data-testid="upload-review-could-not-confirm"
        >
          {record.isPending ? t.form.saving : t.form.couldNotConfirm}
        </button>
      </form>
      {saveError === 'retry' ? (
        <p role="alert" className="text-sm" data-testid="upload-review-save-error">
          {t.form.saveError}
        </p>
      ) : null}
      {saveError === 'display_name' ? (
        <p role="alert" className="text-sm" data-testid="upload-review-display-name-missing">
          {t.form.displayNameMissing}
        </p>
      ) : null}
    </section>
  );
}
