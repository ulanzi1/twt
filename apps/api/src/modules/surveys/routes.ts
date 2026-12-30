// Survey/Poll admin routes — Story 10.15 (Task 6; AC1/AC2/AC4/AC7/AC9); Story 7.22.
//
// Under …/p/:pariwarId/surveys:
//   · GET  /, /:surveyId, /:surveyId/aggregate                       → the list, one poll, the counts-only results   (either key)
//   · POST /, PATCH /:surveyId, POST /:surveyId/{send,take-back,close} → write a draft, send it, take it back, discard  (survey.manage)
//   · POST /:surveyId/{approve,send-back,stop}                       → a trustee approves, sends back, stops          (survey.approve)
//   · POST /:surveyId/decisions, …/:decisionId/{approve,withdraw}    → two trustees decide after it ends              (survey.approve)
//   · GET  /:surveyId/questions/:questionId/free-text                → the UNATTRIBUTED written answers of an old poll (survey.manage)
// and GET /api/v1/admin/surveys/waiting (⛔ under /p/)               → the lines on every console page                (session only)
//
// The route IS the security control for WHO MAY COME IN: an authenticated HUMAN admin session + a key at `dimension: 'pariwar'` (value = scopeTx.pariwarId — the
// tenant IS the target). ⚠ `survey.approve` only ADMITS: who may ACT is a `trustee_panel` grant at that Pariwar, asked by the domain and by migration 0272. A
// Super Admin holds both keys and is refused. NOT step-up-gated.
//
// ⛔ No route publishes a poll without a trustee (`…/publish` is gone), changes an approved one, or reopens a closed one. No route "opens" or "expires" one:
// `valid_from`/`valid_until` are a pure READ-TIME window (AC2). ⛔ No `Idempotency-Key` on these acts: each can happen once by the poll's own state, so a second
// press after a lost answer is refused, and the page that loads again shows who did it.
// The results carry no member id, no row id and no ordinal (LBD-3). The MEMBER surface lives in `member-routes.ts` and touches NO RBAC key at all.

import {
  ApproveSurveyRequest,
  CloseSurveyRequest,
  CreateSurveyRequest,
  EnterSurveyDecisionRequest,
  SendBackSurveyRequest,
  StopSurveyRequest,
  SurveyAggregateResponse,
  SurveyDetailResponse,
  SurveyDisplayState,
  SurveyFreeTextListResponse,
  SurveyListResponse,
  SurveyResponse,
  SurveysWaitingQuery,
  SurveysWaitingResponse,
  UpdateSurveyRequest,
} from '@twt/contracts';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requireAnyPermissionHook, requirePermissionHook } from '../rbac/index.js';
import { createSurveyHandlers, SURVEY_APPROVE_KEY, SURVEY_MANAGE_KEY } from './handlers.js';

const TAG = 'surveys';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const SurveyParam = z.object({ pariwarId: z.string().uuid(), surveyId: z.string().uuid() }).strict();
const DecisionParam = z.object({ pariwarId: z.string().uuid(), surveyId: z.string().uuid(), decisionId: z.string().uuid() }).strict();
const QuestionParam = z
  .object({ pariwarId: z.string().uuid(), surveyId: z.string().uuid(), questionId: z.string().uuid() })
  .strict();
const ListQuery = z
  .object({
    // The DERIVED display state (AC2), never a stored one. ⭐ The contract's own list, ⛔ not a second one here.
    display_state: SurveyDisplayState.optional(),
    limit: z.coerce.number().int().positive().max(200).optional(),
    offset: z.coerce.number().int().nonnegative().optional(),
  })
  .strict();
const PageQuery = z
  .object({
    limit: z.coerce.number().int().positive().max(200).optional(),
    offset: z.coerce.number().int().nonnegative().optional(),
  })
  .strict();

export function registerSurveyRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createSurveyHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  // survey.manage at dimension:'pariwar' (EXPLICIT — the target IS the tenant; resolveValue defaults
  // to scopeTx.pariwarId, the news.manage / banner.manage / helpdesk.create pariwar-wide precedent; no
  // district — district_admin is DEFERRED because a district-ceiling grant can never satisfy this
  // check, and seeding one would be an inert capability).
  const writer = [adminSession, scope, requirePermissionHook(deps, SURVEY_MANAGE_KEY, { dimension: 'pariwar' })];
  const trustee = [adminSession, scope, requirePermissionHook(deps, SURVEY_APPROVE_KEY, { dimension: 'pariwar' })];
  // Either key opens the page, and a reader with either leaves no denial line.
  const reader = [adminSession, scope, requireAnyPermissionHook(deps, [SURVEY_MANAGE_KEY, SURVEY_APPROVE_KEY], { dimension: 'pariwar' })];

  r.get(
    '/api/v1/p/:pariwarId/surveys',
    {
      schema: { params: PariwarParam, querystring: ListQuery, response: { 200: SurveyListResponse }, tags: [TAG] },
      preHandler: reader,
    },
    h.list,
  );

  r.post(
    '/api/v1/p/:pariwarId/surveys',
    {
      schema: { params: PariwarParam, body: CreateSurveyRequest, response: { 201: SurveyResponse }, tags: [TAG] },
      preHandler: writer,
    },
    h.create,
  );

  r.get(
    '/api/v1/p/:pariwarId/surveys/:surveyId',
    {
      schema: { params: SurveyParam, response: { 200: SurveyDetailResponse }, tags: [TAG] },
      preHandler: reader,
    },
    h.get,
  );

  r.patch(
    '/api/v1/p/:pariwarId/surveys/:surveyId',
    {
      schema: { params: SurveyParam, body: UpdateSurveyRequest, response: { 200: SurveyResponse }, tags: [TAG] },
      preHandler: writer,
    },
    h.update,
  );

  const one = { params: SurveyParam, response: { 200: SurveyResponse }, tags: [TAG] };
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/send', { schema: one, preHandler: writer }, h.send);
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/take-back', { schema: one, preHandler: writer }, h.takeBack);
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/approve', { schema: { ...one, body: ApproveSurveyRequest }, preHandler: trustee }, h.approve);
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/send-back', { schema: { ...one, body: SendBackSurveyRequest }, preHandler: trustee }, h.sendBack);
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/stop', { schema: { ...one, body: StopSurveyRequest }, preHandler: trustee }, h.stop);
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/decisions', { schema: { ...one, body: EnterSurveyDecisionRequest }, preHandler: trustee }, h.enterDecision);
  const decision = { ...one, params: DecisionParam };
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/decisions/:decisionId/approve', { schema: decision, preHandler: trustee }, h.approveDecision);
  r.post('/api/v1/p/:pariwarId/surveys/:surveyId/decisions/:decisionId/withdraw', { schema: decision, preHandler: trustee }, h.withdrawDecision);

  // `[adminSession]` only, DELIBERATE: see `waiting`.
  r.get(
    '/api/v1/admin/surveys/waiting',
    { schema: { querystring: SurveysWaitingQuery, response: { 200: SurveysWaitingResponse }, tags: [TAG] }, preHandler: [adminSession] },
    h.waiting,
  );

  r.post(
    '/api/v1/p/:pariwarId/surveys/:surveyId/close',
    {
      schema: { params: SurveyParam, body: CloseSurveyRequest, response: { 200: SurveyResponse }, tags: [TAG] },
      preHandler: writer,
    },
    h.close,
  );

  r.get(
    '/api/v1/p/:pariwarId/surveys/:surveyId/aggregate',
    {
      schema: { params: SurveyParam, response: { 200: SurveyAggregateResponse }, tags: [TAG] },
      preHandler: reader,
    },
    h.aggregate,
  );

  // ⭐ The one admin read that sees member-authored personal data — and the one that writes a
  // `survey.responses_viewed` audit line (carrying the survey id and question, never the content or
  // a count — code review of 10-15-survey-poll, 2026-08-17).
  r.get(
    '/api/v1/p/:pariwarId/surveys/:surveyId/questions/:questionId/free-text',
    {
      schema: {
        params: QuestionParam,
        querystring: PageQuery,
        response: { 200: SurveyFreeTextListResponse },
        tags: [TAG],
      },
      preHandler: writer,
    },
    h.freeText,
  );
}
