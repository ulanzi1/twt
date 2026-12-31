// Story 3.16 — the identity-photo vocabularies and the consent version, pinned equal to the domain (the domain never imports
// from contracts — [[project_contracts_domain_bundle_boundary]] — so the lockstep is proved here).

import { kyc, schema } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import { KycProfileSummaryResponse, KycVerificationStrength } from '../src/kyc/index.js';
import { MemberSearchResultItem } from '../src/members/validity.js';
import {
  IDENTITY_DOCUMENT_DESTROYED_REASONS,
  IDENTITY_DOCUMENT_KINDS,
  IDENTITY_DOCUMENT_MAX_BYTES,
  IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION,
  IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER,
  IDENTITY_DOCUMENT_URL_TTL_SECONDS,
  KycDocumentsConsentRequest,
  KycDocumentsStatusResponse,
  KycDocumentUploadQuery,
  KycFieldWorkerPhotosUseRequest,
} from '../src/index.js';

describe('Story 3.16 — the identity-photo vocabularies (lockstep with the domain)', () => {
  it('the kinds, the destroyed reasons and the consent version equal the domain’s', () => {
    expect(IDENTITY_DOCUMENT_KINDS).toEqual(schema.IDENTITY_DOCUMENT_KINDS);
    expect(IDENTITY_DOCUMENT_DESTROYED_REASONS).toEqual(schema.IDENTITY_DOCUMENT_DESTROYED_REASONS);
    expect(IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION).toBe(kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION);
    expect(IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER).toBe(kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER);
    expect(IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER).not.toBe(IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION);
  });

  it('⭐ R22 — the verification-strength enum is written THREE times in the contracts (the profile, the confirm view, the member search); each equals the domain’s tuple', () => {
    const domain = [...schema.MEMBER_KYC_VERIFICATION_STRENGTHS].sort();
    expect([...KycVerificationStrength.options].sort()).toEqual(domain);
    expect([...KycProfileSummaryResponse.shape.verificationStrength.options].sort()).toEqual(domain);
    expect([...MemberSearchResultItem.shape.verificationStrength.unwrap().options].sort()).toEqual(domain);
    expect(domain).toContain('documents_uploaded');
  });

  it('the cap is 10 MiB and a signed link lives 300 s (DL6)', () => {
    expect(IDENTITY_DOCUMENT_MAX_BYTES).toBe(10 * 1024 * 1024);
    expect(IDENTITY_DOCUMENT_URL_TTL_SECONDS).toBe(300);
  });

  it('the upload query takes ONLY a known kind; the status carries ONLY the kinds and the consent flag (AC 5, AC 6 (b))', () => {
    expect(KycDocumentUploadQuery.safeParse({ kind: 'pan_card' }).success).toBe(true);
    expect(KycDocumentUploadQuery.safeParse({ kind: 'voter_id' }).success).toBe(false);
    expect(KycDocumentUploadQuery.safeParse({ kind: 'pan_card', number: '0123' }).success).toBe(false);
    expect(KycDocumentsStatusResponse.safeParse({ held: ['selfie'], consent_current: true, from_field_worker: null }).success).toBe(true);
    expect(KycDocumentsStatusResponse.safeParse({ held: [], consent_current: true, from_field_worker: null, url: 'x' }).success).toBe(false);
  });

  it('Story 13.9a — what a field worker photographed: kinds and that consent’s currency, never a name or a link; null when nothing is offered', () => {
    const parse = (from_field_worker: unknown) => KycDocumentsStatusResponse.safeParse({ held: [], consent_current: false, from_field_worker }).success;
    expect(parse({ kinds: ['pan_card'], consent_current: false })).toBe(true);
    for (const bad of [undefined, { kinds: [], consent_current: true }, { kinds: ['pan_card'], consent_current: true, workerName: 'x' }, { kinds: ['pan_card'], consent_current: true, url: 'x' }]) {
      expect(parse(bad), JSON.stringify(bad)).toBe(false);
    }
    expect(KycDocumentsConsentRequest.safeParse({ locale: 'hi', for: 'field_worker_photos' }).success).toBe(true);
    expect(KycDocumentsConsentRequest.safeParse({ locale: 'hi', for: 'anything' }).success).toBe(false);
    for (const [kinds, ok] of [[['pan_card', 'selfie'], true], [[], false], [['selfie', 'selfie'], false], [['passport'], false]] as const) {
      expect(KycFieldWorkerPhotosUseRequest.safeParse({ kinds }).success, JSON.stringify(kinds)).toBe(ok);
    }
  });
});
