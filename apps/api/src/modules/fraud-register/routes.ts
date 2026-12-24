// Story 6.22d — the fraud register's MEMBER BAN: ROUTES (Task 6; AC3–AC6, AC9, AC11; DL3 A). Every path contains `fraud-register`
// (the human-actor gate's `COVERAGE_SET` entry names that substring — AC9). Every key is checked at `{ dimension: 'pariwar' }`:
//   · REFER — `member.refer_fraud_ban` (`pariwar_admin`; no step-up);
//   · IMPOSE / DECLINE — `member.impose_fraud_ban` (`trustee_panel` ONLY) + step-up `FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT`;
//   · LIFT — `member.lift_fraud_ban` (the derived `super_admin`) + step-up `FRAUD_BAN_LIFT_STEP_UP_CONTEXT`;
//   · the REGISTER — `member.view_fraud_bans` (`pariwar_admin`, `trustee_panel`).
// Holding a key only ADMITS the route: the domain refuses a refer / impose / decline by anyone without the ROLE at the finding's
// Pariwar (a derived `super_admin` included) or who took an earlier part (DL4 — a typed 409).
// ⚠ The admin step-up is an always-stub in production until roster Row 47's R4 closes (G16) — a go-live leg (Row 75 (c)).

import {
  FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT,
  FRAUD_BAN_LIFT_STEP_UP_CONTEXT,
  FraudBanImposeRequest,
  FraudBanReferRequest,
  FraudBanStepRequest,
  FraudBanStepResponse,
  FraudRegisterResponse,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import {
  FRAUD_BAN_IMPOSE_KEY,
  FRAUD_BAN_LIFT_KEY,
  FRAUD_BAN_REFER_KEY,
  FRAUD_BAN_VIEW_KEY,
  createFraudRegisterHandlers,
} from './handlers.js';

const TAG = 'fraud-register';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const FindingParam = z.object({ pariwarId: z.string().uuid(), findingId: z.string().uuid() }).strict();
const BanParam = z.object({ pariwarId: z.string().uuid(), banId: z.string().uuid() }).strict();
const StepResponses = { 200: FraudBanStepResponse, 201: FraudBanStepResponse };

export function registerFraudRegisterRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createFraudRegisterHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);

  const canView = requirePermissionHook(deps, FRAUD_BAN_VIEW_KEY, { dimension: 'pariwar' });
  const canRefer = requirePermissionHook(deps, FRAUD_BAN_REFER_KEY, { dimension: 'pariwar' });
  const canImpose = requirePermissionHook(deps, FRAUD_BAN_IMPOSE_KEY, { dimension: 'pariwar' });
  const canLift = requirePermissionHook(deps, FRAUD_BAN_LIFT_KEY, { dimension: 'pariwar' });
  const imposeStepUp = requireStepUp(deps, FRAUD_BAN_IMPOSE_STEP_UP_CONTEXT);
  const liftStepUp = requireStepUp(deps, FRAUD_BAN_LIFT_STEP_UP_CONTEXT);

  // (e) DL14 A — the register page.
  r.get(
    '/api/v1/p/:pariwarId/admin/fraud-register',
    {
      schema: { params: PariwarParam, response: { 200: FraudRegisterResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, canView],
    },
    h.getRegister,
  );

  // (a) AC3 — the Pariwar Admin REFERS a guilty finding.
  r.post(
    '/api/v1/p/:pariwarId/admin/fraud-register/findings/:findingId/refer',
    {
      schema: { params: FindingParam, body: FraudBanReferRequest, response: StepResponses, tags: [TAG] },
      preHandler: [adminSession, scope, canRefer],
    },
    h.postRefer,
  );

  // (b) AC4 — a Trustee Panel member IMPOSES it (every membership ends in one act).
  r.post(
    '/api/v1/p/:pariwarId/admin/fraud-register/bans/:banId/impose',
    {
      schema: { params: BanParam, body: FraudBanImposeRequest, response: StepResponses, tags: [TAG] },
      preHandler: [adminSession, scope, canImpose, imposeStepUp],
    },
    h.postImpose,
  );

  // (c) AC5 (PQ1 B) — a Trustee Panel member DECLINES it. ⛔ A decline route for the referrer (the key is `trustee_panel`'s alone).
  r.post(
    '/api/v1/p/:pariwarId/admin/fraud-register/bans/:banId/decline',
    {
      schema: { params: BanParam, body: FraudBanStepRequest, response: StepResponses, tags: [TAG] },
      preHandler: [adminSession, scope, canImpose, imposeStepUp],
    },
    h.postDecline,
  );

  // (d) AC6 — the Super Admin LIFTS it.
  r.post(
    '/api/v1/p/:pariwarId/admin/fraud-register/bans/:banId/lift',
    {
      schema: { params: BanParam, body: FraudBanStepRequest, response: StepResponses, tags: [TAG] },
      preHandler: [adminSession, scope, canLift, liftStepUp],
    },
    h.postLift,
  );
}
