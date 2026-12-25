// Story 6.22c — the routes of a nominee's investigation and of a payment on proof of succession. ⛔ An approval or a denial of a claim on any of them:
// each records a named human's act (`2026-12-25-649`).
//
//   the raise                    — `claim.raise_nominee_doubt` at the claim's DISTRICT (a District Admin's own, or the helpline's wider grant);
//   the finding, the answer      — `claim.record_nominee_finding` at the district, step-up `nominee_finding`;
//   the helpline's calls         — `claim.raise_nominee_doubt` at the PARIWAR: a district grant never satisfies it, so they are the helpline's;
//   the review                   — `claim.decide_nominee_review` (pariwar), step-up `nominee_review`; the domain asks for the OFFICE;
//   a succession person, papers  — `claim.record_succession_claim` (pariwar);
//   the trustee's yes / no       — `claim.authorise_succession_payment` (pariwar), step-up `succession_decision`; the domain asks for the OFFICE.

import {
  NOMINEE_FINDING_STEP_UP_CONTEXT,
  NOMINEE_REVIEW_STEP_UP_CONTEXT,
  NomineeCallRequest,
  NomineeDoubtRequest,
  NomineeFindingRequest,
  NomineeInvestigationResponse,
  NomineeNotReachedRequest,
  NomineePersonAnswerRequest,
  NomineeReviewRequest,
  NomineeStepResponse,
  NomineeWorkQuery,
  NomineeWorkResponse,
  SUCCESSION_DECISION_STEP_UP_CONTEXT,
  SuccessionActResponse,
  SuccessionDecisionRequest,
  SuccessionDeclineRequest,
  SuccessionGivesWayRequest,
  SuccessionPaperResponse,
  SuccessionPersonRequest,
  SuccessionProofResponse,
  SuccessionResponse,
} from '@twt/contracts';
import type { rbac } from '@twt/domain';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requireAnyPermissionHook, requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import {
  NOMINEE_CONSOLE_READ_KEY,
  NOMINEE_DOUBT_KEY,
  NOMINEE_FINDING_KEY,
  NOMINEE_REVIEW_KEY,
  SUCCESSION_DECIDE_KEY,
  SUCCESSION_RECORD_KEY,
  createNomineeInvestigationHandlers,
} from './claims.nominee-investigation.handlers.js';
import { resolveNomineeNameCheckDistrict, resolveQueueScopeStash } from './claims.nominee-name-check.routes.js';
import { createSuccessionHandlers } from './claims.succession.handlers.js';

const TAG = 'nominee-investigation';
const ClaimParam = z.object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid() }).strict();
const PersonParam = ClaimParam.extend({ successionClaimId: z.string().uuid() }).strict();
const PaperParam = ClaimParam.extend({ proofId: z.string().uuid() }).strict();
const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const PaperQuery = z.object({ proof_id: z.string().uuid() }).strict();

export function registerNomineeInvestigationRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createNomineeInvestigationHandlers(deps);
  const s = createSuccessionHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const resolveDistrict = resolveNomineeNameCheckDistrict();
  const atDistrict = { dimension: 'district' as const, resolveValue: (request: FastifyRequest): string | null => request.nomineeNameCheckDistrict ?? null };
  const atPariwar = { dimension: 'pariwar' as const };

  const canRaise = requirePermissionHook(deps, NOMINEE_DOUBT_KEY, atDistrict);
  const canFind = requirePermissionHook(deps, NOMINEE_FINDING_KEY, atDistrict);
  const findingStepUp = requireStepUp(deps, NOMINEE_FINDING_STEP_UP_CONTEXT);
  const isHelpline = requirePermissionHook(deps, NOMINEE_DOUBT_KEY, atPariwar);
  const canReview = requirePermissionHook(deps, NOMINEE_REVIEW_KEY, atPariwar);
  const reviewStepUp = requireStepUp(deps, NOMINEE_REVIEW_STEP_UP_CONTEXT);
  const canRecordSuccession = requirePermissionHook(deps, SUCCESSION_RECORD_KEY, atPariwar);
  const canDecideSuccession = requirePermissionHook(deps, SUCCESSION_DECIDE_KEY, atPariwar);
  const successionStepUp = requireStepUp(deps, SUCCESSION_DECISION_STEP_UP_CONTEXT);
  const canReadConsole = requireAnyPermissionHook(deps, [NOMINEE_CONSOLE_READ_KEY, NOMINEE_FINDING_KEY], atDistrict);
  const isTrustee = requireAnyPermissionHook(deps, [NOMINEE_REVIEW_KEY, SUCCESSION_DECIDE_KEY], atPariwar);
  const canReadSuccession = requireAnyPermissionHook(deps, [SUCCESSION_RECORD_KEY, SUCCESSION_DECIDE_KEY], atPariwar);

  // ⛔ The paths are written out: the human-actor gate reads plain string literals only.
  const step = { 200: NomineeStepResponse, 201: NomineeStepResponse };

  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/raise', { schema: { params: ClaimParam, body: NomineeDoubtRequest, response: step, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, canRaise] }, h.postRaise);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/finding', { schema: { params: ClaimParam, body: NomineeFindingRequest, response: step, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, canFind, findingStepUp] }, h.postFinding);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/answer', { schema: { params: ClaimParam, body: NomineePersonAnswerRequest, response: step, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, canFind, findingStepUp] }, h.postAnswer);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/told', { schema: { params: ClaimParam, body: NomineeCallRequest, response: step, tags: [TAG] }, preHandler: [adminSession, scope, isHelpline] }, h.postTold);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/not-reached', { schema: { params: ClaimParam, body: NomineeNotReachedRequest, response: step, tags: [TAG] }, preHandler: [adminSession, scope, isHelpline] }, h.postNotReached);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/review-asked', { schema: { params: ClaimParam, body: NomineeCallRequest, response: step, tags: [TAG] }, preHandler: [adminSession, scope, isHelpline] }, h.postReviewAsked);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/review', { schema: { params: ClaimParam, body: NomineeReviewRequest, response: step, tags: [TAG] }, preHandler: [adminSession, scope, canReview, reviewStepUp] }, h.postReview);

  r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation', { schema: { params: ClaimParam, response: { 200: NomineeInvestigationResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, canReadConsole] }, h.getConsole);
  r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/helpline', { schema: { params: ClaimParam, response: { 200: NomineeInvestigationResponse }, tags: [TAG] }, preHandler: [adminSession, scope, isHelpline, resolveDistrict] }, h.getHelpline);
  r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/nominee-investigation/trustee', { schema: { params: ClaimParam, response: { 200: NomineeInvestigationResponse }, tags: [TAG] }, preHandler: [adminSession, scope, isTrustee] }, h.getTrustee);

  // The work-list: admitted by ANY of the offices that act, at the viewer's own scope; the handler then shows each kind under its own key.
  const workKeys = [NOMINEE_FINDING_KEY, NOMINEE_DOUBT_KEY, NOMINEE_REVIEW_KEY, SUCCESSION_DECIDE_KEY, SUCCESSION_RECORD_KEY] as const;
  const resolveWorkScope = async (request: FastifyRequest): Promise<void> => {
    for (const key of workKeys) {
      await (resolveQueueScopeStash(key) as unknown as (req: FastifyRequest) => Promise<void>)(request);
      if (request.nomineeNameCheckQueueScope?.value != null) return;
    }
  };
  const canReadWork = requireAnyPermissionHook(deps, [...workKeys], {
    dimension: 'district',
    resolveDimension: (request: FastifyRequest): rbac.ScopeDimension => request.nomineeNameCheckQueueScope?.dimension ?? 'district',
    resolveValue: (request: FastifyRequest): string | null => request.nomineeNameCheckQueueScope?.value ?? null,
  });
  r.get('/api/v1/p/:pariwarId/admin/nominee-work', { schema: { params: PariwarParam, querystring: NomineeWorkQuery, response: { 200: NomineeWorkResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveWorkScope, canReadWork] }, h.getWork);

  const acted = { 200: SuccessionActResponse, 201: SuccessionActResponse };
  r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession', { schema: { params: ClaimParam, response: { 200: SuccessionResponse }, tags: [TAG] }, preHandler: [adminSession, scope, canReadSuccession] }, s.getSuccession);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession', { schema: { params: ClaimParam, body: SuccessionPersonRequest, response: acted, tags: [TAG] }, preHandler: [adminSession, scope, canRecordSuccession] }, s.postPerson);
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession/:successionClaimId/papers',
    { schema: { params: PersonParam, querystring: PaperQuery, response: { 200: SuccessionProofResponse, 201: SuccessionProofResponse }, tags: [TAG], consumes: ['multipart/form-data'] }, preHandler: [adminSession, scope, canRecordSuccession] },
    s.postPaper,
  );
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession/:successionClaimId/gives-way', { schema: { params: PersonParam, body: SuccessionGivesWayRequest, response: acted, tags: [TAG] }, preHandler: [adminSession, scope, canRecordSuccession] }, s.postGivesWay);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession/:successionClaimId/authorise', { schema: { params: PersonParam, body: SuccessionDecisionRequest, response: acted, tags: [TAG] }, preHandler: [adminSession, scope, canDecideSuccession, successionStepUp] }, s.postAuthorise);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession/:successionClaimId/decline', { schema: { params: PersonParam, body: SuccessionDeclineRequest, response: acted, tags: [TAG] }, preHandler: [adminSession, scope, canDecideSuccession, successionStepUp] }, s.postDecline);
  r.post('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession/:successionClaimId/withdraw', { schema: { params: PersonParam, body: SuccessionDecisionRequest, response: acted, tags: [TAG] }, preHandler: [adminSession, scope, canDecideSuccession, successionStepUp] }, s.postWithdraw);
  r.get('/api/v1/p/:pariwarId/admin/claims/:claimCaseId/succession/papers/:proofId', { schema: { params: PaperParam, response: { 200: SuccessionPaperResponse }, tags: [TAG] }, preHandler: [adminSession, scope, canDecideSuccession] }, s.getPaper);
}
