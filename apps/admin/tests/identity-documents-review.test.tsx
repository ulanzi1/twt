// Story 3.16 (AC 9, AC 10, AC 18; DL9, DL12, Trap 3) — the staff review of uploaded photos in the console: the A form's option
// lists stay EXACTLY 3.13's, the E form offers exactly its three reasons, every enum value has a history label, each photo is ONE
// read per mount (⛔ a focus / reconnect refetch, ⛔ a retry) and after expiry only "Show again" asks again, the destroy act's
// confirm line, and the label maps iterate the contract's enums (a route or a strength with no label is a silent blank).

import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import {
  IDENTITY_CHECK_DOCUMENT_KINDS,
  IDENTITY_CHECK_EVIDENCE_KINDS,
  IDENTITY_CHECK_NOT_CONFIRMED_REASONS,
  IdentityCheckQueueEntry,
  KycVerificationStrength,
  MEMBERSHIP_CHECK_KYC_ROUTES,
} from '@twt/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../src/api/client.js';
import { renderWithClient } from './_helpers.js';

const navigate = vi.hoisted(() => vi.fn());
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode }) => <a>{p.children}</a>,
  Outlet: () => null,
  useNavigate: () => navigate,
  useParams: () => ({}),
  useRouter: () => ({ invalidate: vi.fn() }),
}));

const getIdentityCheckDetail = vi.fn();
const getIdentityDocumentLink = vi.fn();
const recordIdentityDocumentsReview = vi.fn();
const destroyIdentityDocumentAadhaar = vi.fn();
vi.mock('../src/api/client.js', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getIdentityCheckDetail: (...a: unknown[]) => getIdentityCheckDetail(...a),
    getIdentityDocumentLink: (...a: unknown[]) => getIdentityDocumentLink(...a),
    recordIdentityDocumentsReview: (...a: unknown[]) => recordIdentityDocumentsReview(...a),
    destroyIdentityDocumentAadhaar: (...a: unknown[]) => destroyIdentityDocumentAadhaar(...a),
  };
});

const { IdentityCheckDetailView } = await import('../src/modules/identity-checks/IdentityCheckDetailPage.js');
const { UploadReviewForm } = await import('../src/modules/identity-checks/UploadedDocuments.js');
const { identityCheckEn: t, allReasonLabels } = await import('../src/modules/identity-checks/i18n-en.js');
const { DocumentImage, UPLOAD_REVIEW_REASON_OPTIONS, captionOf } = await import('../src/modules/identity-checks/UploadedDocuments.js');
const { verifierConsoleEn } = await import('../src/modules/claim-verification/i18n-en.js');
const { KYC_STRENGTH_LABELS } = await import('../src/modules/member-status/i18n-en.js');

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const M = '11111111-1111-4111-8111-111111111111';
const DOC = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const SET_ID = '00000000-0000-4000-8000-0000000000a1';
const docs = [
  { document_id: DOC(1), kind: 'pan_card', captured_at: '2026-11-29T05:30:00.000Z' },
  { document_id: DOC(2), kind: 'aadhaar_masked', captured_at: '2026-11-29T05:31:00.000Z' },
  { document_id: DOC(3), kind: 'selfie', captured_at: '2026-11-29T05:32:00.000Z' },
];

function detail(over: Record<string, unknown> = {}) {
  return {
    member_id: M,
    short_member_id: '11111111',
    state: 'lock-in',
    signed_up_at: '2026-06-01T05:30:00.000Z',
    kyc_source: 'manual',
    identity: { name: 'Sita Devi', date_of_birth: '1971-03-09', photo: null },
    masked_mobile: '+91·····1234',
    posting: { district: 'Patna', workplace_name: null },
    designation: null,
    death_reported: false,
    eligible: true,
    history: [] as unknown[],
    documents: docs,
    documents_reviewable: true,
    sent_photos: true,
    // Story 3.16a (AC 7 / AC 8 — the contract grew): the current set, the earlier sets, the new-photos signal.
    documents_set_id: SET_ID,
    documents_sent_at: '2026-11-29T05:33:00.000Z',
    earlier_documents: [] as unknown[],
    new_set_to_check: false,
    ...over,
  };
}
const link = (n: number, inMs = 300_000) => ({ url: `https://signed.test/${n}`, expires_at: new Date(Date.now() + inMs).toISOString() });

beforeEach(() => {
  getIdentityDocumentLink.mockImplementation((_p: string, _m: string, id: string) => Promise.resolve(link(Number(id.slice(-1)))));
});
afterEach(() => {
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe('Story 3.16 — the A form keeps 3.13’s lists; the E form its three (Trap 3, AC 9)', () => {
  it('⭐ the A form’s evidence and reason options are EXACTLY 3.13’s', () => {
    expect(Object.keys(t.form.evidenceKinds)).toEqual(['photo_id_in_person', 'photo_id_video_call']);
    expect(Object.keys(t.reasons)).toEqual(['details_do_not_match', 'photo_does_not_match', 'no_document_shown', 'member_not_reached']);
  });

  it('⭐ the E form offers EXACTLY three reasons — ⛔ "the whole number" (the destroy act’s)', async () => {
    expect(UPLOAD_REVIEW_REASON_OPTIONS).toEqual(['details_do_not_match', 'photo_does_not_match', 'documents_unreadable']);
    getIdentityCheckDetail.mockResolvedValue(detail());
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    const select = await screen.findByTestId('upload-review-reason');
    const options = [...select.querySelectorAll('option')].map((o) => o.getAttribute('value')).filter((v) => v !== '');
    expect(options).toEqual(['details_do_not_match', 'photo_does_not_match', 'documents_unreadable']);
    // and the A form below it keeps its own four
    const a = screen.getByTestId('not-confirmed-reason');
    expect([...a.querySelectorAll('option')].map((o) => o.getAttribute('value')).filter((v) => v !== '')).toEqual(Object.keys(t.reasons));
  });

  it('the E lead (DL12 (a), verbatim) shows for a reviewable member; 3.13’s lead otherwise', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    const { unmount } = renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId('identity-check-lead')).toHaveTextContent(t.detail.leadUploads);
    unmount();
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: null, documents_reviewable: false, sent_photos: false }));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId('identity-check-lead')).toHaveTextContent(t.detail.lead);
    expect(screen.queryByTestId('identity-check-upload-review')).toBeNull();
  });

  it('⭐ the photos gone: the line (DL12 (e)) and ONLY the A form', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: null, documents_reviewable: false, sent_photos: true }));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId('identity-check-photos-gone')).toHaveTextContent('The uploaded photos were deleted. Use the form below.');
    expect(screen.queryByTestId('identity-check-upload-review')).toBeNull();
    expect(screen.getByTestId('identity-check-forms')).toBeInTheDocument();
  });

  it('⭐ the E form posts route E’s body: confirmed, or a reason with its note', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    recordIdentityDocumentsReview.mockResolvedValue({ validation_id: DOC(9), outcome: 'confirmed', superseded_validation_id: null, state: 'lock-in', kyc_completed: false });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('upload-review-confirm'));
    await waitFor(() => expect(recordIdentityDocumentsReview).toHaveBeenCalledTimes(1));
    // Story 3.16a (AC 7 — the forced edit): the save names the set the page showed.
    expect(recordIdentityDocumentsReview.mock.calls[0]![2]).toEqual({ set_id: SET_ID, outcome: 'confirmed' });
    expect(typeof recordIdentityDocumentsReview.mock.calls[0]![3]).toBe('string');
  });
});

describe('Story 3.16 — the E form’s could-not-confirm path and its failures (AC 9; code review R13, R16, D2)', () => {
  const open = async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    return screen.findByTestId('upload-review-reason');
  };
  const fillAndSend = async () => {
    fireEvent.change(await open(), { target: { value: 'documents_unreadable' } });
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: '  Blurred  ' } });
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
  };

  it('⭐ "could not confirm" posts the reason and the TRIMMED note — and needs a reason and a note first', async () => {
    recordIdentityDocumentsReview.mockResolvedValue({ validation_id: DOC(9), outcome: 'not_confirmed', superseded_validation_id: null, state: 'lock-in', kyc_completed: false });
    fireEvent.change(await open(), { target: { value: 'photo_does_not_match' } });
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
    expect(await screen.findByTestId('upload-review-note-required')).toBeInTheDocument();
    expect(recordIdentityDocumentsReview).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: '  The selfie is someone else  ' } });
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
    await waitFor(() => expect(recordIdentityDocumentsReview).toHaveBeenCalledTimes(1));
    expect(recordIdentityDocumentsReview.mock.calls[0]![2]).toEqual({
      set_id: SET_ID,
      outcome: 'not_confirmed',
      not_confirmed_reason: 'photo_does_not_match',
      note: 'The selfie is someone else',
    });
  });

  it('⭐ R43 — "could not confirm" with NO reason sends nothing — the `required` reason blocks the submit (the focus move to the box is the browser\'s own: jsdom does not do it, so it is ⛔ asserted here)', async () => {
    fireEvent.change(await open(), { target: { value: '' } });
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: 'A note without a reason' } });
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
    await new Promise((r) => setTimeout(r, 30));
    expect(recordIdentityDocumentsReview).not.toHaveBeenCalled();
    expect(screen.queryByTestId('upload-review-note-required')).toBeNull();
  });

  it('⭐ D2 — its note carries the destroy note’s warning WORD FOR WORD (a number typed here would sit in the note, unwarned)', async () => {
    await open();
    expect(screen.getByTestId('upload-review-note-lead')).toHaveTextContent('Say why in words. Do not type the number.');
    expect(screen.getByLabelText(/Say why in words\. Do not type the number\./)).toBe(screen.getByTestId('upload-review-note'));
  });

  it('⭐ R16 — a save with NO display name says so (the approved line); a retry can never mend it', async () => {
    recordIdentityDocumentsReview.mockRejectedValue(new ApiError(409, 'admin.display_name_missing', 'x'));
    await fillAndSend();
    expect(await screen.findByTestId('upload-review-display-name-missing')).toHaveTextContent(t.form.displayNameMissing);
    expect(screen.queryByTestId('upload-review-save-error')).toBeNull();
  });

  it('⭐ R16 — a 401 signs the person out (to the login page, back to this check); ⛔ a try-again line', async () => {
    recordIdentityDocumentsReview.mockRejectedValue(new ApiError(401, 'auth.session_required', 'x'));
    await fillAndSend();
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ to: '/login' })));
    expect(screen.queryByTestId('upload-review-save-error')).toBeNull();
  });

  // The detail read is an AUDITED one — every re-read is a line in the log — so these pin the NUMBER of reads, after the page settles.
  const settle = () => new Promise((r) => setTimeout(r, 80));

  it.each([
    ['a concurrent change (409)', new ApiError(409, 'identity_validation.concurrent', 'x')],
    ['a 400 validation error (not the held-photos 400 — R53 has that)', new ApiError(400, 'validation.failed', 'x')],
  ])('⭐ R16 — %s is a try-again line AND re-reads the detail EXACTLY once more', async (_name, error) => {
    recordIdentityDocumentsReview.mockRejectedValue(error);
    await fillAndSend();
    expect(await screen.findByTestId('upload-review-save-error')).toHaveTextContent(t.form.saveError);
    await waitFor(() => expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2));
    await settle();
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2); // the page's own read, and the one refresh — ⛔ a third
  });

  it('⭐ R53 — the held photos CHANGED (a 400 `invalid_shape`): the FORM says nothing of its own (⛔ a try-again line — a retry mends nothing) and tells the page ONCE', async () => {
    recordIdentityDocumentsReview.mockRejectedValue(new ApiError(400, 'identity_validation.invalid_shape', 'x'));
    const onPhotosChanged = vi.fn();
    renderWithClient(<UploadReviewForm pariwarId={PARIWAR} memberId={M} onSaved={vi.fn()} onRefused={vi.fn()} onPhotosChanged={onPhotosChanged} onSignedOut={vi.fn()} setId={SET_ID} />);
    fireEvent.change(await screen.findByTestId('upload-review-reason'), { target: { value: 'documents_unreadable' } });
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: 'Blurred' } });
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
    await waitFor(() => expect(onPhotosChanged).toHaveBeenCalledTimes(1));
    await settle();
    expect(screen.queryByTestId('upload-review-save-error')).toBeNull();
    expect(onPhotosChanged).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the re-read lands (the form unmounts with it)', false],
    ['the re-read FAILS too (the same outage — stale data stays)', true],
  ])('⭐ R53 — the held photos CHANGED: the PAGE tells it in the approved words and the form goes AT ONCE; %s', async (_name, rereadFails) => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    if (rereadFails) getIdentityCheckDetail.mockRejectedValue(new ApiError(503, 'identity_validation.audit_unavailable', 'x'));
    else getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false }));
    recordIdentityDocumentsReview.mockRejectedValue(new ApiError(400, 'identity_validation.invalid_shape', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.change(await screen.findByTestId('upload-review-reason'), { target: { value: 'documents_unreadable' } });
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: 'Blurred' } });
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
    expect(await screen.findByTestId('identity-check-photos-changed')).toHaveTextContent(
      'The photos changed while you were reading, so nothing was saved. The page now shows what is still held.',
    );
    await waitFor(() => expect(screen.queryByTestId('identity-check-upload-review')).toBeNull()); // gone at once, ⛔ left standing over stale data
    await settle();
    expect(screen.getByTestId('identity-check-photos-changed')).toBeInTheDocument(); // it survives the re-read
    expect(screen.queryByTestId('upload-review-save-error')).toBeNull();
  });

  it('⭐ patch review F8 — a save with NO display name re-reads NOTHING (no re-read can mend it; every one is audited)', async () => {
    recordIdentityDocumentsReview.mockRejectedValue(new ApiError(409, 'admin.display_name_missing', 'x'));
    await fillAndSend();
    expect(await screen.findByTestId('upload-review-display-name-missing')).toBeInTheDocument();
    await settle();
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(1);
  });

  it('⭐ a STANDING refusal (the member no longer awaits a check) is told by the page — ⛔ a second, try-again line beside it', async () => {
    // The FORM alone: inside the page it unmounts the moment the refusal lands, so "no try-again line" could never fail there.
    recordIdentityDocumentsReview.mockRejectedValue(new ApiError(409, 'identity_validation.death_reported', 'x'));
    const onRefused = vi.fn();
    renderWithClient(<UploadReviewForm pariwarId={PARIWAR} memberId={M} onSaved={vi.fn()} onRefused={onRefused} onPhotosChanged={vi.fn()} onSignedOut={vi.fn()} setId={SET_ID} />);
    fireEvent.change(await screen.findByTestId('upload-review-reason'), { target: { value: 'documents_unreadable' } });
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: 'Blurred' } });
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
    await waitFor(() => expect(onRefused).toHaveBeenCalledWith('death_reported'));
    await settle();
    expect(screen.queryByTestId('upload-review-save-error')).toBeNull();
    expect(screen.queryByTestId('upload-review-display-name-missing')).toBeNull();
  });
});

describe('Story 3.16 — every value has a label (AC 9, AC 18)', () => {
  it('⭐ the history: every evidence kind, document kind and reason has a label — ⛔ "—" (route E uses its own template)', () => {
    for (const e of IDENTITY_CHECK_EVIDENCE_KINDS) {
      const covered = e === 'uploaded_documents' ? t.history.confirmedUploads.length > 0 : (t.form.evidenceKinds[e] ?? '').length > 0;
      expect(covered, e).toBe(true);
    }
    for (const d of IDENTITY_CHECK_DOCUMENT_KINDS) expect(t.form.documentKinds[d], d).toBeTruthy();
    for (const r of IDENTITY_CHECK_NOT_CONFIRMED_REASONS) expect(allReasonLabels[r], r).toBeTruthy();
    expect(t.uploadReasons).toEqual({
      documents_unreadable: 'The photos could not be read',
      aadhaar_number_visible: 'The Aadhaar photo showed the whole number',
    });
  });

  it('⭐ an E history line reads its own template (DL12 (j)) and a route-E reason its label', async () => {
    getIdentityCheckDetail.mockResolvedValue(
      detail({
        eligible: false,
        identity: null,
        masked_mobile: null,
        documents_reviewable: false,
        history: [
          { validation_id: DOC(7), outcome: 'confirmed', evidence_kind: 'uploaded_documents', document_kind: null, not_confirmed_reason: null, decided_by_display: 'Asha', decided_at: '2026-11-29T06:00:00.000Z', live: true, note: null },
          { validation_id: DOC(8), outcome: 'not_confirmed', evidence_kind: 'uploaded_documents', document_kind: null, not_confirmed_reason: 'aadhaar_number_visible', decided_by_display: 'Ravi', decided_at: '2026-11-28T06:00:00.000Z', live: false, note: null },
        ],
      }),
    );
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId(`identity-check-history-${DOC(7)}`)).toHaveTextContent(/^Identity confirmed by Asha on .+ \(uploaded photos\)\.$/);
    expect(screen.getByTestId(`identity-check-history-${DOC(8)}`)).toHaveTextContent('The Aadhaar photo showed the whole number');
    expect(screen.getByTestId('identity-check-history').textContent).not.toContain('—');
  });

  it('⭐ AC 18 — 6.39’s console has a label for EVERY KYC route (a missing one renders blank)', () => {
    for (const route of MEMBERSHIP_CHECK_KYC_ROUTES) expect(verifierConsoleEn.membershipCheck.kycRoute[route], route).toBeTruthy();
    expect(verifierConsoleEn.membershipCheck.kycRoute['documents_unchecked']).toBe('Photos uploaded, not yet checked');
  });

  it('⭐ AC 18 — the member status panel labels EVERY KYC strength (⛔ the raw value)', () => {
    for (const s of KycVerificationStrength.options) expect(KYC_STRENGTH_LABELS[s], s).toBeTruthy();
    expect(KYC_STRENGTH_LABELS['documents_uploaded']).toBe('Typed in, with photos');
  });

  it('⭐ browser pass 2026-11-30 — the selfie is captioned "Photo of the member" (BigDev) — ⛔ "Photo on record", the DigiLocker row’s words', async () => {
    expect(captionOf('selfie')).toBe('Photo of the member');
    expect(captionOf('selfie')).not.toBe(t.detail.photo);
    expect(captionOf('pan_card')).toBe('PAN card');
    expect(captionOf('aadhaar_masked')).toBe('Aadhaar card');
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[2] as never} />);
    expect(await screen.findByTestId('identity-document-image-selfie')).toHaveAttribute('alt', 'Photo of the member');
  });

  it('the queue’s route words (DL12 (h)) — one label for EVERY route the contract can send (a third route is a blank cell)', () => {
    expect(t.queue.route).toEqual({ documents: 'Photos', typed: 'Typed in' });
    for (const route of IdentityCheckQueueEntry.shape.route.options) expect(t.queue.route[route], route).toBeTruthy();
    expect(Object.keys(t.queue.route).sort()).toEqual([...IdentityCheckQueueEntry.shape.route.options].sort());
  });
});

describe('Story 3.16 — each photo is ONE audited read (DL9 (c), I6)', () => {
  it('⭐ the image renders from its link with `referrerPolicy="no-referrer"`; ONE request per mount — ⛔ on window focus, ⛔ on reconnect', async () => {
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[0] as never} />);
    const img = await screen.findByTestId('identity-document-image-pan_card');
    expect(img).toHaveAttribute('src', 'https://signed.test/1');
    expect(img).toHaveAttribute('referrerpolicy', 'no-referrer');
    act(() => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
      onlineManager.setOnline(false);
      onlineManager.setOnline(true);
    });
    await new Promise((r) => setTimeout(r, 20));
    expect(getIdentityDocumentLink).toHaveBeenCalledTimes(1);
  });

  it('⭐ a failed read is ⛔ retried — one request, an error line and "Show again"', async () => {
    getIdentityDocumentLink.mockRejectedValueOnce(new Error('503'));
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[2] as never} />);
    expect(await screen.findByTestId('identity-document-error-selfie')).toHaveTextContent('This photo could not be opened. Press Show again.');
    expect(getIdentityDocumentLink).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('identity-document-show-again-selfie')).toBeInTheDocument();
  });

  it('⭐ after the link expires (300 s from ARRIVAL) the image goes; ONLY a press of "Show again" asks for a new link (a new audit line)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], shouldAdvanceTime: true });
    getIdentityDocumentLink.mockResolvedValueOnce(link(2));
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[1] as never} />);
    expect(await screen.findByTestId('identity-document-image-aadhaar_masked')).toBeInTheDocument();
    // `shouldAdvanceTime` lets REAL time run on the fake clock too: the "not yet" check is taken 10 s short of the limit, so a slow
    // machine's real milliseconds cannot flip it (code review R43 — the old 299 s left ~1 s and the load flakes showed that is reachable).
    act(() => {
      vi.advanceTimersByTime(290_000);
    });
    expect(screen.getByTestId('identity-document-image-aadhaar_masked')).toBeInTheDocument(); // not yet
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    await waitFor(() => expect(screen.queryByTestId('identity-document-image-aadhaar_masked')).toBeNull());
    expect(getIdentityDocumentLink).toHaveBeenCalledTimes(1); // ⛔ an automatic refresh
    fireEvent.click(screen.getByTestId('identity-document-show-again-aadhaar_masked'));
    await waitFor(() => expect(getIdentityDocumentLink).toHaveBeenCalledTimes(2));
    expect(await screen.findByTestId('identity-document-image-aadhaar_masked')).toHaveAttribute('src', 'https://signed.test/2');
  });

  it('⭐ R41 — after "Show again" succeeds the focus goes to the PHOTO, ⛔ to the top of the page (the button that held it unmounted)', async () => {
    getIdentityDocumentLink.mockResolvedValueOnce(link(1)).mockResolvedValueOnce(link(2));
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[0] as never} />);
    fireEvent.error(await screen.findByTestId('identity-document-image-pan_card')); // a link that failed AT STORAGE: the button appears
    const again = await screen.findByTestId('identity-document-show-again-pan_card');
    again.focus();
    fireEvent.click(again);
    await waitFor(() => expect(getIdentityDocumentLink).toHaveBeenCalledTimes(2));
    const image = await screen.findByTestId('identity-document-image-pan_card');
    expect(image).toHaveAttribute('src', 'https://signed.test/2');
    await waitFor(() => expect(image).toHaveFocus());
  });

  it('⭐ R16 — a browser clock that runs FAST does not expire an image on arrival (the life runs from arrival — ⛔ the server’s `expires_at` read against this clock)', async () => {
    getIdentityDocumentLink.mockResolvedValueOnce(link(1, -600_000)); // `expires_at` ten minutes in THIS browser's past
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[0] as never} />);
    expect(await screen.findByTestId('identity-document-image-pan_card')).toBeInTheDocument();
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByTestId('identity-document-image-pan_card')).toBeInTheDocument();
    expect(screen.queryByTestId('identity-document-show-again-pan_card')).toBeNull();
    expect(getIdentityDocumentLink).toHaveBeenCalledTimes(1);
  });

  it('⭐ R16 — an image that FAILS to load at storage shows the error line and "Show again" (⛔ a broken-image icon and nothing else); a double press is ONE audited read', async () => {
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[0] as never} />);
    fireEvent.error(await screen.findByTestId('identity-document-image-pan_card'));
    expect(await screen.findByTestId('identity-document-error-pan_card')).toHaveTextContent('This photo could not be opened. Press Show again.'); // R53: ⛔ the page's "The identity check could not be loaded."
    expect(screen.queryByTestId('identity-document-image-pan_card')).toBeNull();
    let release!: (v: unknown) => void;
    getIdentityDocumentLink.mockImplementationOnce(() => new Promise((resolve) => (release = resolve)));
    const again = screen.getByTestId('identity-document-show-again-pan_card');
    fireEvent.click(again);
    fireEvent.click(again);
    await waitFor(() => expect(getIdentityDocumentLink).toHaveBeenCalledTimes(2));
    expect(again).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByTestId('identity-document-status-pan_card')).toHaveTextContent(t.queue.loading);
    release(link(1));
    expect(await screen.findByTestId('identity-document-image-pan_card')).toBeInTheDocument();
    expect(getIdentityDocumentLink).toHaveBeenCalledTimes(2);
  });

  it.each([401, 403, 404, 409])('⭐ R16 — a link answered %i (a session ended, a grant revoked, the copy gone, a death claim filed) re-reads the detail ONCE: the page stops offering a photo it cannot open', async (status) => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    getIdentityDocumentLink.mockImplementation((_p: string, _m: string, id: string) =>
      id === DOC(1) ? Promise.reject(new ApiError(status, 'x.refused', 'x')) : Promise.resolve(link(Number(id.slice(-1)))),
    );
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId('identity-document-error-pan_card')).toBeInTheDocument();
    await waitFor(() => expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2));
    await new Promise((r) => setTimeout(r, 80));
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2);
  });

  it('⭐ patch review F8 — ALL THREE photos answered 409 together re-read the detail ONCE, ⛔ once each (each re-read is an audited line)', async () => {
    let releaseDetail!: (v: ReturnType<typeof detail>) => void;
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    // the refresh's read is SLOW, so the second and third failures land while it is still in flight
    getIdentityCheckDetail.mockImplementationOnce(() => new Promise((resolve) => (releaseDetail = resolve)));
    getIdentityDocumentLink.mockImplementation(async () => {
      await new Promise((r) => setTimeout(r, 10));
      throw new ApiError(409, 'identity_validation.not_eligible', 'x');
    });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    await waitFor(() => expect(getIdentityDocumentLink).toHaveBeenCalledTimes(3));
    await new Promise((r) => setTimeout(r, 120));
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2); // the page's read + ONE refresh, joined by the others
    releaseDetail(detail());
  });
});

describe('Story 3.16 — the destroy act (AC 10, DL12 (d), (f))', () => {
  it('⭐ awaiting a check: the confirm line says the member is told; the note is required; then the act is sent', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    destroyIdentityDocumentAadhaar.mockResolvedValue({ document_id: DOC(2), record_written: true, object_deleted: false });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    expect(screen.getByTestId('identity-document-destroy-confirm-line')).toHaveTextContent(t.uploads.destroyConfirmRecord);
    expect(screen.getByLabelText(t.uploads.destroyNoteLead)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    expect(await screen.findByTestId('identity-document-destroy-note-required')).toBeInTheDocument();
    expect(destroyIdentityDocumentAadhaar).not.toHaveBeenCalled();
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1));
    // Story 3.16a (AC 8 — the forced edit): the act names the photo the button sits on.
    expect(destroyIdentityDocumentAadhaar.mock.calls[0]![2]).toEqual({ document_id: DOC(2), note: 'Showed all twelve digits' });
    expect(await screen.findByTestId('identity-document-object-pending')).toHaveTextContent(t.uploads.objectPending);
  });

  it('⭐ NOT awaiting a check (a confirmed member): the photos and the destroy act show, ⛔ the forms; the confirm line says only "deleted"', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ eligible: false, identity: null, masked_mobile: null, documents_reviewable: false }));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId('identity-documents')).toBeInTheDocument();
    expect(screen.queryByTestId('identity-check-forms')).toBeNull();
    expect(screen.queryByTestId('identity-check-upload-review')).toBeNull();
    fireEvent.click(screen.getByTestId('identity-document-destroy-open'));
    expect(screen.getByTestId('identity-document-destroy-confirm-line')).toHaveTextContent(t.uploads.destroyConfirm);
    expect(screen.getByTestId('identity-document-destroy-confirm-line')).not.toHaveTextContent('told');
  });

  it('⭐ R5 — the destroy outcome SURVIVES the re-read that drops the Aadhaar photo: the control unmounts with the tile, the "removed within a few minutes" line stays', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false })); // after the act: the Aadhaar copy is gone
    destroyIdentityDocumentAadhaar.mockResolvedValue({ document_id: DOC(2), record_written: true, object_deleted: false });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    // The Aadhaar TILE leaving is the re-read having landed (⛔ `destroy-open`: opening the form already removed that button, so
    // waiting on it waited for nothing — code review R43).
    await waitFor(() => expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull());
    expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('identity-document-object-pending')).toHaveTextContent('Deleted. The stored copy will be removed within a few minutes.');
    expect(screen.getByTestId('identity-document-destroy-status')).toContainElement(screen.getByTestId('identity-document-object-pending'));
  });

  it('⭐ R5 control — an act whose object was deleted at once says nothing more (the line is for a failed delete only)', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false }));
    destroyIdentityDocumentAadhaar.mockResolvedValue({ document_id: DOC(2), record_written: true, object_deleted: true });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Whole number' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull()); // the act answered AND the re-read landed
    expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('identity-document-object-pending')).toBeNull();
  });

  it('⭐ D2 / R21 — SOME photos gone (the rest listed): the second line, ⛔ "The uploaded photos were deleted" beside photos still shown', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false }));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    const line = await screen.findByTestId('identity-check-photos-gone');
    expect(line).toHaveTextContent('Some of the uploaded photos were deleted. Only the photos shown here are still held. Use the form below.');
    expect(line).not.toHaveTextContent('The uploaded photos were deleted.');
    expect(screen.getByTestId('identity-documents')).toBeInTheDocument();
  });

  it('⭐ R21 — opening the destroy form puts focus in the note; Escape closes it and gives focus back to the button', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    expect(document.activeElement).toBe(screen.getByTestId('identity-document-destroy-note'));
    fireEvent.keyDown(screen.getByTestId('identity-document-destroy-form'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('identity-document-destroy-form')).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('identity-document-destroy-open')));
    expect(destroyIdentityDocumentAadhaar).not.toHaveBeenCalled();
  });

  it('⭐ R13 — the approved staff words are pinned as LITERALS (⛔ against the module’s own constants — a reworded line must fail here)', () => {
    expect(t.uploads.formTitle).toBe('Check the uploaded photos');
    expect(t.uploads.destroyButton).toBe('Destroy this Aadhaar photo — it shows the whole number');
    expect(t.uploads.destroyNoteLead).toBe('Say why in words. Do not type the number.');
    expect(t.uploads.destroyConfirmRecord).toBe('The photo is deleted at once and cannot be recovered. The member is told their identity could not be confirmed.');
    expect(t.uploads.destroyConfirm).toBe('The photo is deleted at once and cannot be recovered.');
    expect(t.uploads.objectPending).toBe('Deleted. The stored copy will be removed within a few minutes.');
    expect(t.uploads.showAgain).toBe('Show again');
    // BigDev, 2026-11-30 (`2026-11-30-534` item 1) — four lines approved VERBATIM (story R53):
    expect(t.uploads.destroyAlreadyGone).toBe('That photo was already deleted. The page now shows what is still held.');
    expect(t.uploads.reviewPhotosChanged).toBe('The photos changed while you were reading, so nothing was saved. The page now shows what is still held.');
    expect(t.uploads.photoOpenError).toBe('This photo could not be opened. Press Show again.');
    expect(t.uploads.destroyError).toBe('The photo could not be deleted. Try again.');
    expect(t.detail.photosGone).toBe('The uploaded photos were deleted. Use the form below.');
    expect(t.detail.photosPartlyGone).toBe('Some of the uploaded photos were deleted. Only the photos shown here are still held. Use the form below.');
  });

  it('the destroy act shows only when an AADHAAR photo is listed', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false }));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId('identity-documents')).toBeInTheDocument();
    expect(screen.queryByTestId('identity-document-destroy-open')).toBeNull();
  });
});

describe('Story 3.16 — every destroy outcome is told, each in its own words (code review R28; D3, BigDev: A)', () => {
  const press = async (note = 'Showed all twelve digits') => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: note } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
  };
  const settle = () => new Promise((r) => setTimeout(r, 80));
  // Like `press`, but it queues NO read of its own: a test that scripts the first read AND the re-read says both itself.
  const pressOnly = async (note = 'Showed all twelve digits') => {
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: note } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
  };

  it('⭐ no display name → its approved line, ⛔ silence — and ⛔ a re-read (every detail read is an audited one; none can mend it)', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(409, 'admin.display_name_missing', 'x'));
    await press();
    expect(await screen.findByTestId('identity-document-destroy-display-name-missing')).toHaveTextContent(t.form.displayNameMissing);
    expect(screen.queryByTestId('identity-document-destroy-error')).toBeNull();
    await settle();
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(1);
  });

  it('⭐ a 401 signs the person out (to the login page); ⛔ a try-again line, ⛔ a re-read', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(401, 'auth.session_required', 'x'));
    await press();
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ to: '/login' })));
    expect(screen.queryByTestId('identity-document-destroy-error')).toBeNull();
    await settle();
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a concurrent change', new ApiError(409, 'identity_validation.concurrent', 'x'), 2],
    ['a request still in progress', new ApiError(409, 'idempotency_in_progress', 'x'), 2],
    ['a failure on the way (no answer at all)', new Error('offline'), 1],
  ])('⭐ %s → the try-again line, ⛔ silence', async (_name, error, detailReads) => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    destroyIdentityDocumentAadhaar.mockRejectedValue(error);
    await press();
    expect(await screen.findByTestId('identity-document-destroy-error')).toHaveTextContent('The photo could not be deleted. Try again.'); // R53: ⛔ "The check could not be saved."
    expect(screen.queryByTestId('identity-document-destroy-already-gone')).toBeNull(); // ⛔ "already deleted" for a failure a retry can mend
    await settle();
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(detailReads); // a server answer re-reads once; a network failure re-reads nothing
  });

  it('⭐ the photo IS deleted but its record could not be written (a 503): the page tells it in the approved words, and the line SURVIVES the re-read that drops the Aadhaar tile', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false })); // after the act: the copy is gone
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(503, 'identity_validation.audit_unavailable', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull()); // the tile — and the form in it — went
    expect(screen.getByTestId('identity-document-destroy-record-failed')).toHaveTextContent(
      'The photo was deleted, but the record of it could not be written. Reload the page to see where it stands.',
    );
    expect(screen.getByTestId('identity-document-destroy-status')).toContainElement(screen.getByTestId('identity-document-destroy-record-failed'));
    expect(screen.queryByTestId('identity-document-destroy-error')).toBeNull(); // ⛔ "The check could not be saved. Try again."
  });

  it('⭐ R53 — the destroy finds the photo ALREADY gone (a 409 `not_eligible`): the page tells it in the approved words, the line SURVIVES the re-read that drops the tile, ⛔ the try-again line', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false })); // another staff member deleted it first
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(409, 'identity_validation.not_eligible', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull());
    expect(screen.getByTestId('identity-document-destroy-already-gone')).toHaveTextContent('That photo was already deleted. The page now shows what is still held.');
    expect(screen.getByTestId('identity-document-destroy-status')).toContainElement(screen.getByTestId('identity-document-destroy-already-gone'));
    expect(screen.queryByTestId('identity-document-destroy-error')).toBeNull();
  });

  it.each([
    ['already deleted (a 409 `not_eligible`)', new ApiError(409, 'identity_validation.not_eligible', 'x'), 'identity-document-destroy-already-gone'],
    ['deleted, its record not written (a 503)', new ApiError(503, 'identity_validation.audit_unavailable', 'x'), 'identity-document-destroy-record-failed'],
  ])('⭐ R54 — the Aadhaar photo is %s but the re-read FAILS too (the same outage): its tile, its Destroy button and the uploaded-photos form go AT ONCE — ⛔ a stale tile beside the line', async (_name, error, lineId) => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockRejectedValue(new ApiError(503, 'identity_validation.audit_unavailable', 'x')); // the re-read: the audit sink is down for reads too
    destroyIdentityDocumentAadhaar.mockRejectedValue(error);
    await pressOnly();
    expect(await screen.findByTestId(lineId)).toBeInTheDocument();
    expect(await screen.findByTestId('identity-check-refresh-error')).toBeInTheDocument(); // the re-read DID fail: the stale detail stays on screen
    expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull();
    expect(screen.queryByTestId('identity-document-destroy-open')).toBeNull();
    expect(screen.queryByTestId('identity-check-upload-review')).toBeNull(); // a photo is gone: the set is no longer all held
    expect(screen.getByTestId('identity-document-pan_card')).toBeInTheDocument(); // the others are still listed
  });

  it('⭐ R54 — "…Reload the page to see where it stands." goes when a re-read that FAILED has RECOVERED ("Try again"); ⛔ while the page still could not re-read', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockRejectedValueOnce(new ApiError(503, 'identity_validation.audit_unavailable', 'x')); // the forced re-read fails
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false })); // "Try again" lands
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(503, 'identity_validation.audit_unavailable', 'x'));
    await pressOnly();
    expect(await screen.findByTestId('identity-check-refresh-error')).toBeInTheDocument();
    expect(screen.getByTestId('identity-document-destroy-record-failed')).toBeInTheDocument(); // still advice the page needs
    fireEvent.click(screen.getByTestId('identity-check-retry'));
    await waitFor(() => expect(screen.queryByTestId('identity-document-destroy-record-failed')).toBeNull());
    expect(screen.queryByTestId('identity-check-refresh-error')).toBeNull();
  });

  it.each([
    ['a failure that changes nothing — a rate limit (429)', new ApiError(429, 'rate_limited', 'x')],
    ['a failure that changes nothing — a validation error (400)', new ApiError(400, 'validation.failed', 'x')],
    ['a failure that changes nothing — a server error (500)', new ApiError(500, 'internal.error', 'x')],
  ])('⭐ C8 — %s: the try-again line and ⛔ a re-read (each detail read is audited; none of these changes what the page may show)', async (_name, error) => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    destroyIdentityDocumentAadhaar.mockRejectedValue(error);
    await press();
    expect(await screen.findByTestId('identity-document-destroy-error')).toHaveTextContent('The photo could not be deleted. Try again.');
    await settle();
    expect(getIdentityCheckDetail).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the act went through (object not yet deleted)', { kind: 'ok' as const }, 'identity-document-object-pending'],
    ['the record could not be written (a 503)', { kind: 'fail' as const, error: new ApiError(503, 'identity_validation.audit_unavailable', 'x') }, 'identity-document-destroy-record-failed'],
  ])('⭐ C5 — %s: the outcome reaches the page even when a re-read DROPPED the Aadhaar tile (and the form) before the answer landed — ⛔ a per-call callback on a form that is gone', async (_name, outcome, testId) => {
    let failLink!: () => void;
    getIdentityDocumentLink.mockImplementation((_p: string, _m: string, id: string) =>
      id === DOC(1)
        ? new Promise((_resolve, reject) => {
            failLink = () => reject(new ApiError(409, 'identity_validation.not_eligible', 'x')); // a link refusal: the page re-reads the detail
          })
        : Promise.resolve(link(Number(id.slice(-1)))),
    );
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false })); // the re-read: the Aadhaar copy is gone
    let answer!: (settle: () => unknown) => void;
    destroyIdentityDocumentAadhaar.mockImplementation(() => new Promise((resolve, reject) => (answer = (f) => (outcome.kind === 'ok' ? resolve(f()) : reject(outcome.error)))));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit')); // the act is OUT
    await waitFor(() => expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1));
    act(() => failLink());
    await waitFor(() => expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull()); // the tile — and the form in it — went
    await act(async () => answer(() => ({ document_id: DOC(2), record_written: true, object_deleted: false })));
    expect(await screen.findByTestId(testId)).toBeInTheDocument();
  });

  it('⭐ C5 — a 401 on a destroy whose form already unmounted still signs the person out', async () => {
    let failLink!: () => void;
    getIdentityDocumentLink.mockImplementation((_p: string, _m: string, id: string) =>
      id === DOC(1)
        ? new Promise((_resolve, reject) => {
            failLink = () => reject(new ApiError(409, 'identity_validation.not_eligible', 'x'));
          })
        : Promise.resolve(link(Number(id.slice(-1)))),
    );
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false }));
    let reject!: (e: unknown) => void;
    destroyIdentityDocumentAadhaar.mockImplementation(() => new Promise((_resolve, rej) => (reject = rej)));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1));
    act(() => failLink());
    await waitFor(() => expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull());
    await act(async () => reject(new ApiError(401, 'auth.session_required', 'x')));
    await waitFor(() => expect(navigate).toHaveBeenCalledWith(expect.objectContaining({ to: '/login' })));
  });

  it('⭐ Escape closes the form AND clears its stale state: a reopened form shows no "write a note" alert', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit')); // no note
    expect(await screen.findByTestId('identity-document-destroy-note-required')).toBeInTheDocument();
    fireEvent.keyDown(screen.getByTestId('identity-document-destroy-form'), { key: 'Escape' });
    expect(await screen.findByTestId('identity-document-destroy-open')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('identity-document-destroy-open'));
    expect(screen.queryByTestId('identity-document-destroy-note-required')).toBeNull();
    expect(screen.getByTestId('identity-document-destroy-note')).not.toHaveAttribute('aria-invalid');
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'half a note' } });
    fireEvent.keyDown(screen.getByTestId('identity-document-destroy-form'), { key: 'Escape' });
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    expect(screen.getByTestId('identity-document-destroy-note')).toHaveValue(''); // C11: ⛔ the old text under "a fresh form"
  });
});

describe('Story 3.16a — the earlier photos and the new-photos label (DL7 (b), (e), DL8; AC 8, AC 9)', () => {
  const EARLIER_SET = '00000000-0000-4000-8000-0000000000b1';
  const E = (n: number) => `00000000-0000-4000-8000-0000000000e${n}`;
  const earlier = {
    set_id: EARLIER_SET,
    sent_at: '2026-11-20T05:33:00.000Z',
    documents: [
      { document_id: E(1), kind: 'pan_card', captured_at: '2026-11-20T05:30:00.000Z' },
      { document_id: E(2), kind: 'aadhaar_masked', captured_at: '2026-11-20T05:31:00.000Z' },
      { document_id: E(3), kind: 'selfie', captured_at: '2026-11-20T05:32:00.000Z' },
    ],
  };

  it('⭐ the earlier set shows under "Earlier photos" with its lead; the label shows while new photos wait', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ earlier_documents: [earlier], new_set_to_check: true }));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    const section = await screen.findByTestId('identity-check-earlier-photos');
    expect(within(section).getByRole('heading')).toHaveTextContent(/^Earlier photos$/);
    expect(within(section).getByTestId('identity-check-earlier-photos-lead')).toHaveTextContent(
      "Sent before the photos above. Kept as the person's other ID photos are.",
    );
    expect(within(section).getAllByRole('figure')).toHaveLength(3);
    expect(screen.getByTestId('identity-check-new-photos')).toHaveTextContent(/^New photos to check$/);
  });

  it('⛔ no earlier sets ⇒ no section; nothing new ⇒ no label', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    await screen.findByTestId('identity-documents');
    expect(screen.queryByTestId('identity-check-earlier-photos')).toBeNull();
    expect(screen.queryByTestId('identity-check-new-photos')).toBeNull();
  });

  it('⭐ PQ3 A — an EARLIER tile’s confirm is the plain "deleted" line while the CURRENT tile’s says the member is told; the act names the earlier photo', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ earlier_documents: [earlier] }));
    destroyIdentityDocumentAadhaar.mockResolvedValue({ document_id: E(2), record_written: false, object_deleted: true });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    const current = await screen.findByTestId('identity-documents');
    fireEvent.click(within(current).getByTestId('identity-document-destroy-open'));
    expect(within(current).getByTestId('identity-document-destroy-confirm-line')).toHaveTextContent(t.uploads.destroyConfirmRecord);
    const old = screen.getByTestId(`identity-check-earlier-set-${EARLIER_SET}`);
    fireEvent.click(within(old).getByTestId('identity-document-destroy-open'));
    expect(within(old).getByTestId('identity-document-destroy-confirm-line')).toHaveTextContent(new RegExp(`^${t.uploads.destroyConfirm}$`));
    fireEvent.change(within(old).getByTestId('identity-document-destroy-note'), { target: { value: 'Old photo showed all twelve digits' } });
    fireEvent.click(within(old).getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1));
    expect(destroyIdentityDocumentAadhaar.mock.calls[0]![2]).toEqual({ document_id: E(2), note: 'Old photo showed all twelve digits' });
  });

  it('⭐ an earlier photo already gone leaves the CURRENT Aadhaar photo and the review form in place', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ earlier_documents: [earlier] }));
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(409, 'identity_validation.not_eligible', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    const old = await screen.findByTestId(`identity-check-earlier-set-${EARLIER_SET}`);
    fireEvent.click(within(old).getByTestId('identity-document-destroy-open'));
    fireEvent.change(within(old).getByTestId('identity-document-destroy-note'), { target: { value: 'Whole number' } });
    fireEvent.click(within(old).getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1));
    expect(await screen.findByTestId('identity-document-destroy-already-gone')).toBeInTheDocument();
    const current = screen.getByTestId('identity-documents');
    expect(within(current).getByTestId('identity-document-aadhaar_masked')).toBeInTheDocument();
    expect(screen.getByTestId('identity-check-upload-review')).toBeInTheDocument();
  });

  // ── Story 3.16a code review P2 / P3 — a re-send swaps the CURRENT set's Aadhaar photo under a page that is already open ───────────────
  const NEW_SET_RS = '00000000-0000-4000-8000-0000000000c2';
  const N = (n: number) => `00000000-0000-4000-8000-0000000000d${n}`;
  const newCurrent = [
    { document_id: N(1), kind: 'pan_card', captured_at: '2026-12-03T05:30:00.000Z' },
    { document_id: N(2), kind: 'aadhaar_masked', captured_at: '2026-12-03T05:31:00.000Z' },
    { document_id: N(3), kind: 'selfie', captured_at: '2026-12-03T05:32:00.000Z' },
  ];

  it('⭐ code review P3 — "already deleted" for the OLD Aadhaar photo, then a re-send: the NEW set\'s Aadhaar tile and its review form are NOT hidden by it (⛔ a bare flag that outlives the set)', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    // After the act the re-read shows the member's RE-SEND: a new current set, the old Aadhaar photo (DOC 2) gone from every set.
    getIdentityCheckDetail.mockResolvedValue(
      detail({
        documents: newCurrent,
        documents_set_id: NEW_SET_RS,
        new_set_to_check: true,
        earlier_documents: [{ set_id: SET_ID, sent_at: '2026-11-29T05:33:00.000Z', documents: [docs[0], docs[2]] }],
      }),
    );
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(409, 'identity_validation.not_eligible', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    expect(await screen.findByTestId('identity-document-destroy-already-gone')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('identity-check-new-photos')).toBeInTheDocument()); // the re-read of the NEW set has landed
    // The OLD photo is gone and told so; the NEW set is shown whole and checkable.
    expect(destroyIdentityDocumentAadhaar.mock.calls[0]![2]).toEqual({ document_id: DOC(2), note: 'Showed all twelve digits' });
    const current = screen.getByTestId('identity-documents');
    expect(within(current).getByTestId('identity-document-aadhaar_masked')).toBeInTheDocument();
    expect(within(current).getAllByRole('figure')).toHaveLength(3);
    expect(screen.getByTestId('identity-check-upload-review')).toBeInTheDocument();
    expect(screen.queryByTestId('identity-check-photos-gone')).toBeNull(); // ⛔ "photos partly gone" — false for the new set
  });

  it('⭐ code review P3 control — the SAME answer for a photo that is still the current one hides its tile and the form AT ONCE (R54 holds)', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail());
    getIdentityCheckDetail.mockRejectedValue(new ApiError(503, 'identity_validation.audit_unavailable', 'x')); // the re-read fails too
    destroyIdentityDocumentAadhaar.mockRejectedValue(new ApiError(409, 'identity_validation.not_eligible', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('identity-document-destroy-open'));
    fireEvent.change(screen.getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(screen.getByTestId('identity-document-destroy-submit'));
    expect(await screen.findByTestId('identity-document-destroy-already-gone')).toBeInTheDocument();
    expect(await screen.findByTestId('identity-check-refresh-error')).toBeInTheDocument();
    expect(screen.queryByTestId('identity-document-aadhaar_masked')).toBeNull();
    expect(screen.queryByTestId('identity-check-upload-review')).toBeNull();
    expect(screen.getByTestId('identity-document-pan_card')).toBeInTheDocument(); // the stale page is still shown — it was ⛔ replaced by an error view
  });

  it('⭐ code review P2 — an OPEN destroy form belongs to the photo it was opened on: when a re-send swaps the current Aadhaar, the form closes and its note is gone (⛔ a note about one photo sent against another)', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail({ earlier_documents: [earlier] }));
    getIdentityCheckDetail.mockResolvedValue(
      detail({
        documents: newCurrent,
        documents_set_id: NEW_SET_RS,
        new_set_to_check: true,
        earlier_documents: [{ ...earlier, documents: [earlier.documents[0], earlier.documents[2]] }],
      }),
    );
    destroyIdentityDocumentAadhaar.mockResolvedValue({ document_id: E(2), record_written: false, object_deleted: true });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    const current = await screen.findByTestId('identity-documents');
    fireEvent.click(within(current).getByTestId('identity-document-destroy-open'));
    fireEvent.change(within(current).getByTestId('identity-document-destroy-note'), { target: { value: 'About the OLD photo' } });
    // A re-read arrives from another act on the page (an EARLIER tile's destroy) while the current form is open: the member has re-sent.
    const old = screen.getByTestId(`identity-check-earlier-set-${EARLIER_SET}`);
    fireEvent.click(within(old).getByTestId('identity-document-destroy-open'));
    fireEvent.change(within(old).getByTestId('identity-document-destroy-note'), { target: { value: 'Old photo showed the number' } });
    fireEvent.click(within(old).getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(screen.getByTestId('identity-check-new-photos')).toBeInTheDocument());
    const swapped = screen.getByTestId('identity-documents');
    expect(within(swapped).queryByTestId('identity-document-destroy-form')).toBeNull(); // the form for the OLD photo did not follow to the new one
    fireEvent.click(within(swapped).getByTestId('identity-document-destroy-open'));
    expect(within(swapped).getByTestId('identity-document-destroy-note')).toHaveValue(''); // ⛔ "About the OLD photo"
    expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1); // only the earlier tile's act was sent
  });

  const swappedDetail = () =>
    detail({
      documents: newCurrent,
      documents_set_id: NEW_SET_RS,
      new_set_to_check: true,
      earlier_documents: [{ ...earlier, documents: [earlier.documents[0], earlier.documents[2]] }],
    });

  it('⭐ code review round 2 — an OPEN review form belongs to the set staff were looking at: when a re-send makes another set current, its typed reason and note are gone (⛔ a decision about one set’s photos recorded against another’s)', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail({ earlier_documents: [earlier] }));
    getIdentityCheckDetail.mockResolvedValue(swappedDetail());
    destroyIdentityDocumentAadhaar.mockResolvedValue({ document_id: E(2), record_written: false, object_deleted: true });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.change(await screen.findByTestId('upload-review-reason'), { target: { value: 'documents_unreadable' } });
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: 'About the OLD photos' } });
    // A re-read arrives from another act on the page (an EARLIER tile's destroy) while the review form holds typed text: the member has re-sent.
    const old = screen.getByTestId(`identity-check-earlier-set-${EARLIER_SET}`);
    fireEvent.click(within(old).getByTestId('identity-document-destroy-open'));
    fireEvent.change(within(old).getByTestId('identity-document-destroy-note'), { target: { value: 'Old photo showed the number' } });
    fireEvent.click(within(old).getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(screen.getByTestId('identity-check-new-photos')).toBeInTheDocument());
    expect(screen.getByTestId('upload-review-reason')).toHaveValue(''); // ⛔ "documents_unreadable"
    expect(screen.getByTestId('upload-review-note')).toHaveValue(''); // ⛔ "About the OLD photos"
    fireEvent.click(screen.getByTestId('upload-review-could-not-confirm'));
    expect(recordIdentityDocumentsReview).not.toHaveBeenCalled(); // a reason is asked for again — nothing about the new photos was decided
  });

  it('⭐ code review round 2 control — a re-read that shows the SAME current set keeps what staff typed (the key is the set, ⛔ the render)', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ earlier_documents: [earlier] }));
    destroyIdentityDocumentAadhaar.mockResolvedValue({ document_id: E(2), record_written: false, object_deleted: true });
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.change(await screen.findByTestId('upload-review-reason'), { target: { value: 'photo_does_not_match' } });
    fireEvent.change(screen.getByTestId('upload-review-note'), { target: { value: 'The selfie is someone else' } });
    const old = screen.getByTestId(`identity-check-earlier-set-${EARLIER_SET}`);
    fireEvent.click(within(old).getByTestId('identity-document-destroy-open'));
    fireEvent.change(within(old).getByTestId('identity-document-destroy-note'), { target: { value: 'Old photo showed the number' } });
    fireEvent.click(within(old).getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2)); // the re-read ran
    expect(screen.getByTestId('upload-review-reason')).toHaveValue('photo_does_not_match');
    expect(screen.getByTestId('upload-review-note')).toHaveValue('The selfie is someone else');
  });

  it('⭐ code review round 2 — a 409 "already deleted" for the OLD photo that lands AFTER a re-read already showed the NEW set marks the OLD photo (the one the act named), ⛔ the new set’s Aadhaar', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail({ earlier_documents: [earlier] }));
    getIdentityCheckDetail.mockResolvedValue(swappedDetail());
    let rejectCurrent: (e: unknown) => void = () => undefined;
    destroyIdentityDocumentAadhaar
      .mockImplementationOnce(() => new Promise((_resolve, reject) => { rejectCurrent = reject; })) // the CURRENT tile's act (photo DOC 2): in flight
      .mockResolvedValueOnce({ document_id: E(2), record_written: false, object_deleted: true }); // an EARLIER tile's act
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    const current = await screen.findByTestId('identity-documents');
    fireEvent.click(within(current).getByTestId('identity-document-destroy-open'));
    fireEvent.change(within(current).getByTestId('identity-document-destroy-note'), { target: { value: 'Showed all twelve digits' } });
    fireEvent.click(within(current).getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(destroyIdentityDocumentAadhaar).toHaveBeenCalledTimes(1));
    const old = screen.getByTestId(`identity-check-earlier-set-${EARLIER_SET}`);
    fireEvent.click(within(old).getByTestId('identity-document-destroy-open'));
    fireEvent.change(within(old).getByTestId('identity-document-destroy-note'), { target: { value: 'Old photo showed the number' } });
    fireEvent.click(within(old).getByTestId('identity-document-destroy-submit'));
    await waitFor(() => expect(screen.getByTestId('identity-check-new-photos')).toBeInTheDocument()); // the page already shows the NEW set ...
    rejectCurrent(new ApiError(409, 'identity_validation.not_eligible', 'x')); // ... when the answer for the OLD photo lands
    expect(await screen.findByTestId('identity-document-destroy-already-gone')).toBeInTheDocument();
    const swapped = screen.getByTestId('identity-documents');
    expect(within(swapped).getByTestId('identity-document-aadhaar_masked')).toBeInTheDocument(); // ⛔ hidden: it is the NEW set's photo
    expect(screen.getByTestId('identity-check-upload-review')).toBeInTheDocument();
  });

  it('⭐ AC 7 — a save after a re-send (400 `invalid_shape`) shows the approved "photos changed" line and re-reads the detail', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail());
    recordIdentityDocumentsReview.mockRejectedValue(new ApiError(400, 'identity_validation.invalid_shape', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('upload-review-confirm'));
    expect(await screen.findByTestId('identity-check-photos-changed')).toHaveTextContent(t.uploads.reviewPhotosChanged);
    await waitFor(() => expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2));
    expect(recordIdentityDocumentsReview.mock.calls[0]![2]).toEqual({ set_id: SET_ID, outcome: 'confirmed' });
  });

  it('⭐ browser pass 2026-12-03 — a save refused because the member RE-SENT: the line stays, and the re-read’s NEW set brings the form back (⛔ a reload)', async () => {
    const NEW_SET = '00000000-0000-4000-8000-0000000000c1';
    getIdentityCheckDetail.mockResolvedValueOnce(detail()).mockResolvedValue(detail({ documents_set_id: NEW_SET, new_set_to_check: true }));
    recordIdentityDocumentsReview.mockRejectedValueOnce(new ApiError(400, 'identity_validation.invalid_shape', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('upload-review-confirm'));
    expect(await screen.findByTestId('identity-check-photos-changed')).toHaveTextContent(t.uploads.reviewPhotosChanged);
    await waitFor(() => expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2));
    recordIdentityDocumentsReview.mockResolvedValue({ validation_id: DOC(9), outcome: 'confirmed', superseded_validation_id: null, state: 'lock-in', kyc_completed: false });
    fireEvent.click(await screen.findByTestId('upload-review-confirm'));
    await waitFor(() => expect(recordIdentityDocumentsReview).toHaveBeenCalledTimes(2));
    expect(recordIdentityDocumentsReview.mock.calls[1]![2]).toEqual({ set_id: NEW_SET, outcome: 'confirmed' });
    expect(await screen.findByTestId('identity-check-saved')).toHaveTextContent(t.form.savedConfirmed);
    expect(screen.queryByTestId('identity-check-photos-changed')).toBeNull(); // the old refusal's line went with the new attempt
  });

  it('3.16’s case unchanged — a refusal on the SAME set (photos deleted under the reader) keeps the form hidden', async () => {
    getIdentityCheckDetail.mockResolvedValueOnce(detail()).mockResolvedValue(detail({ documents_reviewable: true }));
    recordIdentityDocumentsReview.mockRejectedValueOnce(new ApiError(400, 'identity_validation.invalid_shape', 'x'));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    fireEvent.click(await screen.findByTestId('upload-review-confirm'));
    await screen.findByTestId('identity-check-photos-changed');
    await waitFor(() => expect(getIdentityCheckDetail).toHaveBeenCalledTimes(2));
    await new Promise((r) => setTimeout(r, 50));
    expect(screen.queryByTestId('identity-check-upload-review')).toBeNull();
  });
});
