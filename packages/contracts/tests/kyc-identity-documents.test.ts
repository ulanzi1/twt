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
  IDENTITY_DOCUMENT_URL_TTL_SECONDS,
  KycDocumentsStatusResponse,
  KycDocumentUploadQuery,
} from '../src/index.js';

describe('Story 3.16 — the identity-photo vocabularies (lockstep with the domain)', () => {
  it('the kinds, the destroyed reasons and the consent version equal the domain’s', () => {
    expect(IDENTITY_DOCUMENT_KINDS).toEqual(schema.IDENTITY_DOCUMENT_KINDS);
    expect(IDENTITY_DOCUMENT_DESTROYED_REASONS).toEqual(schema.IDENTITY_DOCUMENT_DESTROYED_REASONS);
    expect(IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION).toBe(kyc.IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION);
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
    expect(KycDocumentsStatusResponse.safeParse({ held: ['selfie'], consent_current: true }).success).toBe(true);
    expect(KycDocumentsStatusResponse.safeParse({ held: [], consent_current: true, url: 'x' }).success).toBe(false);
  });
});
