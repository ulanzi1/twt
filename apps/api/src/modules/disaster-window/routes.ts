// Disaster-window admin routes — Story 14.1 (Decision `2026-12-15-594`; AC2, DL5, DL10).
//
// Writes: [adminSession, scope, requirePermissionHook('disaster.declare', pariwar), requireStepUp('disaster_window_declare')]
// — architecture §2.2 lists the disaster-window declaration among step-up actions. ⚠ Admin step-up is ⛔ deliverable in
// production today (roster R4), so ⛔ window can be declared there until R4 is discharged (roster Row 68 (c)).
// The history GET is bounded (`limit`, clamped in the domain); the actor-scoped active GET is bounded by its own cap.
//
// ⭐ Story 14.1a (PQ4 B — `-595` item 5; `-598` DL2 "D-two", DL6 A, DL8 A, DL11 A): the Trustee Panel's accounts record / confirm /
// withdraw / revoke its decision under `disaster.record_decision`; the Pariwar Admins propose / confirm a window on it and propose /
// confirm / withdraw its END under `disaster.declare` — the same chain, the same step-up context. The decisions GET admits EITHER key
// at the Pariwar (the carriers pick a decision, the Panel reads its own). The one-holder `POST …/:windowId/end` is REMOVED (DL8 A — a
// 404 now; nothing in production called it: no window is declarable there while R4 is open).

import {
  DisasterDecisionListQuery,
  DisasterDecisionListResponse,
  DisasterDecisionRecordRequest,
  DisasterDecisionResponse,
  DisasterDecisionRevokeRequest,
  DisasterWindowActiveListResponse,
  DisasterWindowActiveQuery,
  DisasterWindowEndProposeRequest,
  DisasterWindowListQuery,
  DisasterWindowListResponse,
  DisasterWindowProposeRequest,
  DisasterWindowResponse,
} from '@twt/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { holdsPermission, requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { DISASTER_DECLARE_KEY, DISASTER_RECORD_DECISION_KEY, createDisasterWindowHandlers } from './handlers.js';

const TAG = 'disaster-window';
/** The step-up action context for every disaster-window write (an open string — `requireStepUp`). */
export const DISASTER_WINDOW_STEP_UP_CONTEXT = 'disaster_window_declare';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const WindowParams = z.object({ pariwarId: z.string().uuid(), windowId: z.string().uuid() }).strict();
const ProposalParams = z.object({ pariwarId: z.string().uuid(), proposalId: z.string().uuid() }).strict();
const DecisionParams = z.object({ pariwarId: z.string().uuid(), decisionId: z.string().uuid() }).strict();

export function registerDisasterWindowRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createDisasterWindowHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const declare = requirePermissionHook(deps, DISASTER_DECLARE_KEY, { dimension: 'pariwar' });
  const stepUp = requireStepUp(deps, DISASTER_WINDOW_STEP_UP_CONTEXT);
  const writeChain = [adminSession, scope, declare, stepUp];
  const base = '/api/v1/p/:pariwarId/admin/disaster-windows';
  // Story 14.1a — the Panel's own key, and a read gate admitting EITHER key at the Pariwar: a holder of `disaster.record_decision` passes
  // silently (`holdsPermission` — ⛔ a denial line for the key it did not need), everyone else is held to `disaster.declare` (its 403 and
  // denial line — the `field-worker` hearer-dispatch precedent). It gates BOTH reads of the admin page — the decisions list AND the windows
  // history — because the page always requests both: a Trustee Panel account holds only the Panel's key, and a windows read gated by
  // `disaster.declare` alone was a refused request plus an `authz.denied` line on every page open and every focus refetch (BigDev,
  // code review of 14.1a chunk 3, option A). The cost, accepted: a trustee can read each window's signers' display names — the mirror of
  // the carriers reading the trustees' names on the decisions list. Every WRITE keeps its own key.
  const recordDecision = requirePermissionHook(deps, DISASTER_RECORD_DECISION_KEY, { dimension: 'pariwar' });
  const holdsRecordDecision = holdsPermission(DISASTER_RECORD_DECISION_KEY, { dimension: 'pariwar' });
  const declareOrRecord = async function declareOrRecord(request: FastifyRequest, reply: unknown): Promise<void> {
    if (await holdsRecordDecision(request)) return;
    await (declare as (req: FastifyRequest, rep: unknown) => Promise<void>)(request, reply);
  };
  const decisionWriteChain = [adminSession, scope, recordDecision, stepUp];
  const decisions = '/api/v1/p/:pariwarId/admin/disaster-decisions';

  r.post(
    base,
    {
      schema: { params: PariwarParam, body: DisasterWindowProposeRequest, response: { 200: DisasterWindowResponse }, tags: [TAG] },
      preHandler: writeChain,
    },
    h.propose,
  );
  r.post(
    `${base}/:windowId/confirm`,
    { schema: { params: WindowParams, response: { 200: DisasterWindowResponse }, tags: [TAG] }, preHandler: writeChain },
    h.confirm,
  );
  r.post(
    `${base}/:windowId/withdraw`,
    { schema: { params: WindowParams, response: { 200: DisasterWindowResponse }, tags: [TAG] }, preHandler: writeChain },
    h.withdraw,
  );
  r.post(
    `${base}/:windowId/end-proposals`,
    {
      schema: { params: WindowParams, body: DisasterWindowEndProposeRequest, response: { 200: DisasterWindowResponse }, tags: [TAG] },
      preHandler: writeChain,
    },
    h.proposeEnd,
  );
  r.post(
    `${base}/end-proposals/:proposalId/confirm`,
    { schema: { params: ProposalParams, response: { 200: DisasterWindowResponse }, tags: [TAG] }, preHandler: writeChain },
    h.confirmEnd,
  );
  r.post(
    `${base}/end-proposals/:proposalId/withdraw`,
    { schema: { params: ProposalParams, response: { 200: DisasterWindowResponse }, tags: [TAG] }, preHandler: writeChain },
    h.withdrawEnd,
  );
  r.post(
    decisions,
    {
      schema: { params: PariwarParam, body: DisasterDecisionRecordRequest, response: { 200: DisasterDecisionResponse }, tags: [TAG] },
      preHandler: decisionWriteChain,
    },
    h.recordDecision,
  );
  r.post(
    `${decisions}/:decisionId/confirm`,
    { schema: { params: DecisionParams, response: { 200: DisasterDecisionResponse }, tags: [TAG] }, preHandler: decisionWriteChain },
    h.confirmDecision,
  );
  r.post(
    `${decisions}/:decisionId/withdraw`,
    { schema: { params: DecisionParams, response: { 200: DisasterDecisionResponse }, tags: [TAG] }, preHandler: decisionWriteChain },
    h.withdrawDecision,
  );
  r.post(
    `${decisions}/:decisionId/revoke`,
    {
      schema: { params: DecisionParams, body: DisasterDecisionRevokeRequest, response: { 200: DisasterDecisionResponse }, tags: [TAG] },
      preHandler: decisionWriteChain,
    },
    h.revokeDecision,
  );
  r.get(
    decisions,
    {
      schema: { params: PariwarParam, querystring: DisasterDecisionListQuery, response: { 200: DisasterDecisionListResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, declareOrRecord],
    },
    h.listDecisions,
  );
  r.get(
    base,
    {
      schema: { params: PariwarParam, querystring: DisasterWindowListQuery, response: { 200: DisasterWindowListResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, declareOrRecord],
    },
    h.list,
  );
  r.get(
    '/api/v1/admin/disaster-windows/active',
    {
      schema: { querystring: DisasterWindowActiveQuery, response: { 200: DisasterWindowActiveListResponse }, tags: [TAG] },
      preHandler: [adminSession],
    },
    h.active,
  );
}
