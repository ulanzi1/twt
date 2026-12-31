// Story 3.16 (AC 2, AC 6) — the member's identity-photo routes, under `requireMemberSession`. The upload is multipart (one file;
// `kind` in the query string, validated BEFORE the body is read); ⛔ `.openapi()` body schema for it (multipart is documented by
// hand — the memorial / bank-statement precedent).

import {
  KycDocumentsConsentRequest,
  KycDocumentsConsentResponse,
  KycDocumentsResendRequest,
  KycDocumentsStatusResponse,
  KycDocumentsSubmitRequest,
  KycDocumentUploadQuery,
  KycDocumentUploadResponse,
  KycFieldWorkerPhotoLinkResponse,
  KycFieldWorkerPhotoParams,
  KycFieldWorkerPhotosUseRequest,
  KycStatusResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

import type { AppDeps } from '../../context.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { createKycDocumentsHandlers } from './handlers.js';

const TAG = 'member-kyc';

export function registerKycDocumentsRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createKycDocumentsHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberSession = requireMemberSession(deps);
  // Code review R8 — the memorial upload's own limit (`memberWrite`): a member can ⛔ loop consent / upload / submit with fresh
  // Idempotency-Keys, each upload a 10 MiB put and a transaction. `hook: 'preHandler'` so the limit runs AFTER the member's
  // session is read (the key is the member, not the address — [[project_rate_limit_prehandler_hook_order]]).
  const memberWrite: RouteRateLimit = {
    max: deps.config.writeRateMax,
    timeWindow: '1 minute',
    keyGenerator: perMemberKey,
    hook: 'preHandler',
  };

  r.post(
    '/api/v1/member/kyc/documents/consent',
    {
      schema: { body: KycDocumentsConsentRequest, response: { 200: KycDocumentsConsentResponse }, tags: [TAG] },
      config: { rateLimit: memberWrite },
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
      config: { rateLimit: memberWrite },
      preHandler: [memberSession],
    },
    h.upload,
  );

  r.post(
    '/api/v1/member/kyc/documents/submit',
    {
      schema: { body: KycDocumentsSubmitRequest, response: { 200: KycStatusResponse }, tags: [TAG] },
      config: { rateLimit: memberWrite },
      preHandler: [memberSession],
    },
    h.submit,
  );

  // Story 13.9a (AC6, AC7) — the photos a field worker took: a link to look at one, and "Use". ⛔ OpenAPI entry, as the other photo routes of a member.
  r.get(
    '/api/v1/member/kyc/documents/from-field-worker/:kind',
    {
      schema: { params: KycFieldWorkerPhotoParams, response: { 200: KycFieldWorkerPhotoLinkResponse }, tags: [TAG] },
      config: { rateLimit: { ...memberWrite, max: deps.config.readRateMax } },
      preHandler: [memberSession],
    },
    h.fieldWorkerPhotoLink,
  );
  r.post(
    '/api/v1/member/kyc/documents/from-field-worker',
    {
      schema: { body: KycFieldWorkerPhotosUseRequest, response: { 200: KycDocumentsStatusResponse }, tags: [TAG] },
      config: { rateLimit: memberWrite },
      preHandler: [memberSession],
    },
    h.useFieldWorkerPhotos,
  );

  // Story 3.16a (DL4) — a joined member's NEW set after "the photos could not be read". The same session and rate limit as submit;
  // ⛔ OpenAPI entry (none of the four has one); ⛔ Idempotency-Key.
  r.post(
    '/api/v1/member/kyc/documents/resend',
    {
      schema: { body: KycDocumentsResendRequest, response: { 200: KycDocumentsStatusResponse }, tags: [TAG] },
      config: { rateLimit: memberWrite },
      preHandler: [memberSession],
    },
    h.resend,
  );
}
