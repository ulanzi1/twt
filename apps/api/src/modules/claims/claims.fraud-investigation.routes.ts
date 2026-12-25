// Story 6.22 — the fraud register's investigation: ROUTES (Task 4.3; DL4–DL7, DL10 (iv); `2026-11-01-438` item 5). Every path
// contains `fraud-investigation(s)` (the human-actor gate's COVERAGE_SET entry names that substring).
//
//   · the flag and the helpline's per-member list — `claim.flag_fraud` at `{ dimension: 'pariwar' }` (the helpline operator is
//     ⛔ district-scoped; ⛔ resolver — the house shape of `claim.file` / `claim.raise_nominee_correction`);
//   · the FINDING — `claim.record_fraud_finding` at the deceased's SERVER-DERIVED district (`resolveNomineeNameCheckDistrict()`),
//     then a FRESH step-up (`FRAUD_FINDING_STEP_UP_CONTEXT`, the ONE constant the admin caller imports) — AFTER the permission
//     hook, so an unauthorized actor never reaches step-up;
//   · ⭐ Story 6.22f — the CLOSE as "the death is real": `claim.close_fraud_flag` at that district, then its OWN fresh step-up; the
//     one-time RE-OPEN: the finding's key, then its own;
//   · the investigation read — `claim.verify` at the district (the console's own key), or the close key for a viewer without it (a
//     Pariwar Admin, who closes from the work-list); the work-list — `claim.close_fraud_flag` (every finding-key role holds it) gated at
//     the caller's own scope (`resolveQueueScopeStash`), each ROW then checked at its district in the handler.

import {
  FRAUD_FINDING_STEP_UP_CONTEXT,
  FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT,
  FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT,
  FraudFindingRequest,
  FraudFindingResponse,
  FraudFlagCloseResponse,
  FraudFlagReopenResponse,
  FraudFlagRequest,
  FraudFlagResponse,
  FraudFlagStepRequest,
  FraudInvestigationResponse,
  MemberFraudClaimsResponse,
  OpenFraudInvestigationsResponse,
} from '@twt/contracts';
import { claim, type rbac } from '@twt/domain';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { holdsPermission, requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import {
  FRAUD_FINDING_KEY,
  FRAUD_FLAG_CLOSE_KEY,
  FRAUD_FLAG_KEY,
  FRAUD_INVESTIGATION_READ_KEY,
  createFraudInvestigationHandlers,
} from './claims.fraud-investigation.handlers.js';
import { resolveNomineeNameCheckDistrict, resolveQueueScopeStash } from './claims.nominee-name-check.routes.js';

const TAG = 'fraud-investigation';

const ClaimParam = z.object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid() }).strict();
const MemberParam = z.object({ pariwarId: z.string().uuid(), memberId: z.string().uuid() }).strict();
const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const PageQuery = z.object({ limit: z.coerce.number().int().min(1).max(claim.OPEN_FRAUD_INVESTIGATIONS_MAX_LIMIT).optional() }).strict();

export function registerFraudInvestigationRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createFraudInvestigationHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const resolveDistrict = resolveNomineeNameCheckDistrict();
  const districtFromStash = (request: FastifyRequest): string | null => request.nomineeNameCheckDistrict ?? null;

  const canFlag = requirePermissionHook(deps, FRAUD_FLAG_KEY, { dimension: 'pariwar' });
  const canFind = requirePermissionHook(deps, FRAUD_FINDING_KEY, { dimension: 'district', resolveValue: districtFromStash });
  const findingStepUp = requireStepUp(deps, FRAUD_FINDING_STEP_UP_CONTEXT);
  const canClose = requirePermissionHook(deps, FRAUD_FLAG_CLOSE_KEY, { dimension: 'district', resolveValue: districtFromStash });
  const closeStepUp = requireStepUp(deps, FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT);
  const reopenStepUp = requireStepUp(deps, FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT);
  const canReadInConsole = requirePermissionHook(deps, FRAUD_INVESTIGATION_READ_KEY, { dimension: 'district', resolveValue: districtFromStash });
  // ⭐ Story 6.22f — the read admits EITHER key: the one the caller holds chooses the hook (`holdsPermission` — 14.1a's precedent), so each keeps
  // its own fail-closed check and audited denial, and ⛔ denial is recorded for a key the caller did not need. With neither: the console's.
  const holdsConsoleKey = holdsPermission(FRAUD_INVESTIGATION_READ_KEY, { dimension: 'district', resolveValue: districtFromStash });
  const holdsCloseKey = holdsPermission(FRAUD_FLAG_CLOSE_KEY, { dimension: 'district', resolveValue: districtFromStash });
  const canRead = async function preHandler(request: FastifyRequest, reply: unknown): Promise<void> {
    const viaClose = !(await holdsConsoleKey(request)) && (await holdsCloseKey(request));
    await ((viaClose ? canClose : canReadInConsole) as (req: FastifyRequest, rep: unknown) => Promise<void>)(request, reply);
  };
  const resolveWorkListScope = resolveQueueScopeStash(FRAUD_FLAG_CLOSE_KEY);
  const canReadWorkList = requirePermissionHook(deps, FRAUD_FLAG_CLOSE_KEY, {
    dimension: 'district',
    resolveDimension: (request: FastifyRequest): rbac.ScopeDimension => request.nomineeNameCheckQueueScope?.dimension ?? 'district',
    resolveValue: (request: FastifyRequest): string | null => request.nomineeNameCheckQueueScope?.value ?? null,
  });

  // (a) DL4 — the helpline operator FLAGS a claim (any state, once).
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/fraud-investigation/flag',
    {
      schema: { params: ClaimParam, body: FraudFlagRequest, response: { 200: FraudFlagResponse, 201: FraudFlagResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, canFlag],
    },
    h.postFlag,
  );

  // (b) DL5 — EVERY claim naming the member the operator has found and read back (every state; ⛔ PII).
  r.get(
    '/api/v1/p/:pariwarId/admin/members/:memberId/fraud-investigation/claims',
    {
      schema: { params: MemberParam, response: { 200: MemberFraudClaimsResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, canFlag],
    },
    h.getMemberClaims,
  );

  // (c) DL3 — the District Admin's FINDING, behind a fresh step-up.
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/fraud-investigation/finding',
    {
      schema: { params: ClaimParam, body: FraudFindingRequest, response: { 200: FraudFindingResponse, 201: FraudFindingResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, resolveDistrict, canFind, findingStepUp],
    },
    h.postFinding,
  );

  // (d) DL7 — the console read (notes withheld uniformly unless the viewer may record a finding here).
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/fraud-investigation',
    {
      schema: { params: ClaimParam, response: { 200: FraudInvestigationResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, resolveDistrict, canRead],
    },
    h.getInvestigation,
  );

  // (f) Story 6.22f DL3 — close the flag as "the death is real", behind its own fresh step-up.
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/fraud-investigation/close',
    {
      schema: { params: ClaimParam, body: FraudFlagStepRequest, response: { 200: FraudFlagCloseResponse, 201: FraudFlagCloseResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, resolveDistrict, canClose, closeStepUp],
    },
    h.postClose,
  );

  // (g) Story 6.22f DL12 — open that doubt again, once, behind its own fresh step-up.
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/fraud-investigation/reopen',
    {
      schema: { params: ClaimParam, body: FraudFlagStepRequest, response: { 200: FraudFlagReopenResponse, 201: FraudFlagReopenResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, resolveDistrict, canFind, reopenStepUp],
    },
    h.postReopen,
  );

  // (e) DL10 (iv) — the work-list.
  r.get(
    '/api/v1/p/:pariwarId/admin/fraud-investigations',
    {
      schema: { params: PariwarParam, querystring: PageQuery, response: { 200: OpenFraudInvestigationsResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, resolveWorkListScope, canReadWorkList],
    },
    h.getOpenInvestigations,
  );
}
