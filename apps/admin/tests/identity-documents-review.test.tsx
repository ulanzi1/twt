// Story 3.16 (AC 9, AC 10, AC 18; DL9, DL12, Trap 3) — the staff review of uploaded photos in the console: the A form's option
// lists stay EXACTLY 3.13's, the E form offers exactly its three reasons, every enum value has a history label, each photo is ONE
// read per mount (⛔ a focus / reconnect refetch, ⛔ a retry) and after expiry only "Show again" asks again, the destroy act's
// confirm line, and the label maps iterate the contract's enums (a route or a strength with no label is a silent blank).

import { focusManager, onlineManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import {
  IDENTITY_CHECK_DOCUMENT_KINDS,
  IDENTITY_CHECK_EVIDENCE_KINDS,
  IDENTITY_CHECK_NOT_CONFIRMED_REASONS,
  KycVerificationStrength,
  MEMBERSHIP_CHECK_KYC_ROUTES,
} from '@twt/contracts';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { renderWithClient } from './_helpers.js';

vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode }) => <a>{p.children}</a>,
  Outlet: () => null,
  useNavigate: () => vi.fn(),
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
const { identityCheckEn: t, allReasonLabels } = await import('../src/modules/identity-checks/i18n-en.js');
const { DocumentImage, UPLOAD_REVIEW_REASON_OPTIONS, captionOf } = await import('../src/modules/identity-checks/UploadedDocuments.js');
const { verifierConsoleEn } = await import('../src/modules/claim-verification/i18n-en.js');
const { KYC_STRENGTH_LABELS } = await import('../src/modules/member-status/i18n-en.js');

const PARIWAR = '44444444-4444-4444-8444-444444444444';
const M = '11111111-1111-4111-8111-111111111111';
const DOC = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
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
    death_reported: false,
    eligible: true,
    history: [] as unknown[],
    documents: docs,
    documents_reviewable: true,
    sent_photos: true,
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
    expect(recordIdentityDocumentsReview.mock.calls[0]![2]).toEqual({ outcome: 'confirmed' });
    expect(typeof recordIdentityDocumentsReview.mock.calls[0]![3]).toBe('string');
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

  it('the queue’s route words (DL12 (h))', () => {
    expect(t.queue.route).toEqual({ documents: 'Photos', typed: 'Typed in' });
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
    expect(await screen.findByTestId('identity-document-error-selfie')).toBeInTheDocument();
    expect(getIdentityDocumentLink).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('identity-document-show-again-selfie')).toBeInTheDocument();
  });

  it('⭐ after the link expires the image goes; ONLY a press of "Show again" asks for a new link (a new audit line)', async () => {
    getIdentityDocumentLink.mockResolvedValueOnce(link(2, 50));
    renderWithClient(<DocumentImage pariwarId={PARIWAR} memberId={M} doc={docs[1] as never} />);
    expect(await screen.findByTestId('identity-document-image-aadhaar_masked')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByTestId('identity-document-image-aadhaar_masked')).toBeNull());
    await new Promise((r) => setTimeout(r, 30));
    expect(getIdentityDocumentLink).toHaveBeenCalledTimes(1); // ⛔ an automatic refresh
    fireEvent.click(screen.getByTestId('identity-document-show-again-aadhaar_masked'));
    await waitFor(() => expect(getIdentityDocumentLink).toHaveBeenCalledTimes(2));
    expect(await screen.findByTestId('identity-document-image-aadhaar_masked')).toHaveAttribute('src', 'https://signed.test/2');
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
    expect(destroyIdentityDocumentAadhaar.mock.calls[0]![2]).toEqual({ note: 'Showed all twelve digits' });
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

  it('the destroy act shows only when an AADHAAR photo is listed', async () => {
    getIdentityCheckDetail.mockResolvedValue(detail({ documents: [docs[0], docs[2]], documents_reviewable: false }));
    renderWithClient(<IdentityCheckDetailView pariwarId={PARIWAR} memberId={M} />);
    expect(await screen.findByTestId('identity-documents')).toBeInTheDocument();
    expect(screen.queryByTestId('identity-document-destroy-open')).toBeNull();
  });
});
