// Story 3.16 (DL8, DL9 (c), (d); AC 9, AC 10) — the photos a member sent, the "Check the uploaded photos" form, and the destroy act.
//
// Each photo is ONE audited read: its link query runs ONCE per mount (⛔ a focus / reconnect refetch, ⛔ a retry), the image is
// rendered from that 300 s link with `referrerPolicy="no-referrer"`, and when the link expires the image goes and ONLY a press of
// "Show again" asks for a new link (a new audit line) — ⛔ an automatic refresh. The E form offers EXACTLY its three reasons (the
// fourth, "the Aadhaar photo showed the whole number", is the destroy act's alone). The destroy act asks for a note (⛔ the number in
// it) and states what will happen before it runs.

import type { IdentityCheckDetailResponse, IdentityCheckDocumentsReviewRequest } from '@twt/contracts';
import { IDENTITY_CHECK_UPLOAD_REVIEW_REASONS } from '@twt/contracts';
import type { FormEvent, ReactElement } from 'react';
import { useEffect, useRef, useState } from 'react';

import { ApiError } from '../../api/client.js';
import { type AttemptKey, attemptKey } from '../../api/hooks.js';
import { useDestroyIdentityDocumentAadhaar, useIdentityDocumentLink, useRecordIdentityDocumentsReview, type StandingRefusal } from './hooks.js';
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
  const expiresAt = link.data?.expires_at;
  useEffect(() => {
    if (expiresAt === undefined) return;
    setExpired(false);
    const ms = new Date(expiresAt).getTime() - Date.now();
    if (ms <= 0) {
      setExpired(true);
      return;
    }
    const timer = setTimeout(() => setExpired(true), ms);
    return () => clearTimeout(timer);
  }, [expiresAt]);
  const caption = captionOf(doc.kind);
  return (
    <figure className="flex flex-col gap-1" data-testid={`identity-document-${doc.kind}`}>
      <figcaption className="text-sm font-medium">{caption}</figcaption>
      {link.isLoading ? <p role="status" className="text-sm">{t.queue.loading}</p> : null}
      {link.isError ? (
        <p role="alert" className="text-sm" data-testid={`identity-document-error-${doc.kind}`}>
          {t.detail.loadError}
        </p>
      ) : null}
      {link.data !== undefined && !expired ? (
        <img
          src={link.data.url}
          alt={caption}
          referrerPolicy="no-referrer"
          className="h-48 w-auto rounded border object-contain"
          data-testid={`identity-document-image-${doc.kind}`}
        />
      ) : null}
      {(link.data !== undefined && expired) || link.isError ? (
        <button
          type="button"
          className="self-start rounded border px-3 py-1 text-sm"
          data-testid={`identity-document-show-again-${doc.kind}`}
          onClick={() => void link.refetch()}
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
  recordWillBeWritten,
}: {
  pariwarId: string;
  memberId: string;
  documents: readonly Doc[];
  /** The member is awaiting a check — destroying the Aadhaar photo also records "could not confirm" and tells them. */
  recordWillBeWritten: boolean;
}): ReactElement {
  const aadhaar = documents.find((d) => d.kind === 'aadhaar_masked');
  return (
    <section className="mt-4 flex flex-col gap-3" data-testid="identity-documents">
      <div className="flex flex-wrap gap-4">
        {documents.map((d) => (
          <DocumentImage key={d.document_id} pariwarId={pariwarId} memberId={memberId} doc={d} />
        ))}
      </div>
      {aadhaar !== undefined ? <DestroyAadhaar pariwarId={pariwarId} memberId={memberId} recordWillBeWritten={recordWillBeWritten} /> : null}
    </section>
  );
}

function DestroyAadhaar({ pariwarId, memberId, recordWillBeWritten }: { pariwarId: string; memberId: string; recordWillBeWritten: boolean }): ReactElement {
  const destroy = useDestroyIdentityDocumentAadhaar(pariwarId, memberId);
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const keyRef = useRef<AttemptKey | null>(null);
  const busy = useRef(false);
  const submit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (busy.current || destroy.isPending) return;
    if (note.trim() === '') {
      setNoteMissing(true);
      e.currentTarget.querySelector<HTMLElement>('#identity-document-destroy-note')?.focus();
      return;
    }
    busy.current = true;
    setFailed(false);
    const body = { note: note.trim() };
    destroy.mutate(
      { body, idempotencyKey: attemptKey(keyRef, body) },
      {
        onSuccess: (r) => {
          busy.current = false;
          keyRef.current = null;
          setPending(!r.object_deleted);
          setOpen(false);
          setNote('');
        },
        onError: (err) => {
          busy.current = false;
          if (!(err instanceof ApiError && err.status === 409)) setFailed(true);
        },
      },
    );
  };
  return (
    <div className="flex flex-col gap-2" data-testid="identity-document-destroy">
      <div role="status">
        {pending ? (
          <p className="text-sm" data-testid="identity-document-object-pending">
            {t.uploads.objectPending}
          </p>
        ) : null}
      </div>
      {!open ? (
        <button
          type="button"
          className="self-start rounded border border-red-700 px-3 py-1 text-sm text-red-800"
          data-testid="identity-document-destroy-open"
          onClick={() => setOpen(true)}
        >
          {t.uploads.destroyButton}
        </button>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-2 rounded border border-red-700 p-3" data-testid="identity-document-destroy-form">
          <label className="flex flex-col text-sm" htmlFor="identity-document-destroy-note">
            {t.uploads.destroyNoteLead}
            <textarea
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
      {failed ? (
        <p role="alert" className="text-sm" data-testid="identity-document-destroy-error">
          {t.form.saveError}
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
  onSaved,
  onRefused,
}: {
  pariwarId: string;
  memberId: string;
  onSaved: (outcome: IdentityCheckDocumentsReviewRequest['outcome'] | null) => void;
  onRefused: (r: StandingRefusal) => void;
}): ReactElement {
  const record = useRecordIdentityDocumentsReview(pariwarId, memberId, { onSaved, onRefused });
  const keyRef = useRef<AttemptKey | null>(null);
  const saving = useRef(false);
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [noteMissing, setNoteMissing] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const send = (body: IdentityCheckDocumentsReviewRequest): void => {
    if (record.isPending || saving.current) return;
    saving.current = true;
    setSaveError(false);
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
          if (!(err instanceof ApiError && err.status === 409)) setSaveError(true);
        },
      },
    );
  };
  const confirm = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    send({ outcome: 'confirmed' });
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
    send({ outcome: 'not_confirmed', not_confirmed_reason: reason as never, note: note.trim() });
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
      {saveError ? (
        <p role="alert" className="text-sm" data-testid="upload-review-save-error">
          {t.form.saveError}
        </p>
      ) : null}
    </section>
  );
}
