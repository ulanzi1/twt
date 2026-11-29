// Story 3.16 (AC 2, AC 6) — the member's identity-photo routes, under `requireMemberSession`. The upload is multipart (one file;
// `kind` in the query string, validated BEFORE the body is read); ⛔ `.openapi()` body schema for it (multipart is documented by
// hand — the memorial / bank-statement precedent).

import {
  KycDocumentsConsentRequest,
  KycDocumentsConsentResponse,
  KycDocumentsStatusResponse,
  KycDocumentsSubmitRequest,
  KycDocumentUploadQuery,
  KycDocumentUploadResponse,
  KycStatusResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { createKycDocumentsHandlers } from './handlers.js';

const TAG = 'member-kyc';

export function registerKycDocumentsRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createKycDocumentsHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberSession = requireMemberSession(deps);

  r.post(
    '/api/v1/member/kyc/documents/consent',
    {
      schema: { body: KycDocumentsConsentRequest, response: { 200: KycDocumentsConsentResponse }, tags: [TAG] },
      preHandler: [memberSession],
    },
    h.consent,
  );

  r.get(
    '/api/v1/member/kyc/documents',
    { schema: { response: { 200: KycDocumentsStatusResponse }, tags: [TAG] }, preHandler: [memberSession] },
    h.status,
  );

  r.post(
    '/api/v1/member/kyc/documents',
    {
      schema: {
        querystring: KycDocumentUploadQuery,
        consumes: ['multipart/form-data'],
        response: { 201: KycDocumentUploadResponse },
        tags: [TAG],
      },
      preHandler: [memberSession],
    },
    h.upload,
  );

  r.post(
    '/api/v1/member/kyc/documents/submit',
    {
      schema: { body: KycDocumentsSubmitRequest, response: { 200: KycStatusResponse }, tags: [TAG] },
      preHandler: [memberSession],
    },
    h.submit,
  );
}
