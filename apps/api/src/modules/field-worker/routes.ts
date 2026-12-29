// The field-worker routes — Story 13.1 (Task 7; QE9; AC8) and Story 13.1a (Tasks 6–8; AD4, AD5).
//
//   · POST …/p/:pariwarId/field-workers   → register a worker and allocate their attribution code (201 — ⛔ the code, QE22)
//   Story 13.1a (AD5 — `/districts` is registered BEFORE `/:fieldWorkerId`: a static segment beats a parametric one in
//   find-my-way, and the UUID param schema could never match `districts` anyway — TR14):
//   · GET  …/field-workers/districts                     → the recorded districts (session + scope; ⛔ key)
//   · GET  …/field-workers                               → a keyset page (`field_worker.view`, AD4 b — `district` or `pariwar`)
//   · GET  …/field-workers/:fieldWorkerId                → one worker's identity (`field_worker.view`, AD4 a)
//   · POST …/field-workers/:fieldWorkerId/approve        → approve (`field_worker.approve`, AD4 a)
//   · GET  …/field-workers/:fieldWorkerId/code           → the code, by hand (`field_worker.read_code`, AD4 a)
//   Story 13.1c (AD6) — the lifecycle acts and the log, each on the same per-worker chain with ITS key:
//   · POST …/field-workers/:fieldWorkerId/move           → a direct move (`field_worker.move` — pariwar_admin)
//   · POST …/field-workers/:fieldWorkerId/suspend        → suspend (`field_worker.suspend`)
//   · POST …/field-workers/:fieldWorkerId/reactivate     → reactivate (`field_worker.reactivate`; the body is `{}`)
//   · POST …/field-workers/:fieldWorkerId/terminate      → end (`field_worker.terminate`)
//   · GET  …/field-workers/:fieldWorkerId/log            → the worker's log (`field_worker.read_log`; the named `read` rate limit)
//   Story 13.1d (AD5, AD6) — the move request and the notices (registered BEFORE `/:fieldWorkerId`):
//   · GET  …/field-workers/move-requests                     → a page (`field_worker.read_move_requests` — `district` or `pariwar`)
//   · GET  …/field-workers/move-requests/:moveRequestId      → one request + the worker's work history (`read_move_requests`, either end)
//   · POST …/field-workers/move-requests/:moveRequestId/{accept,refuse}  → `field_worker.answer_move_request` (the counterpart)
//   · POST …/field-workers/move-requests/:moveRequestId/withdraw         → `field_worker.request_move` (the opener's end)
//   · POST …/field-workers/move-requests/:moveRequestId/close            → `field_worker.settle_move_request` (the source)
//   · GET  …/field-workers/notices, POST …/notices/seen      → the officer's own notices (session + scope; ⛔ key — AD9)
//   · POST …/field-workers/:fieldWorkerId/move-requests      → open (`field_worker.request_move`, the end the officer holds)
//   Story 13.4 ("Members brought in" — registered with the other STATIC segments, before `/:fieldWorkerId`):
//   · GET  …/field-workers/brought-in                    → the counts (`field_worker.read_brought_in_counts` — `district` or `pariwar`)
//   · GET  …/field-workers/brought-in/allocation-flags   → the allocation flags (`field_worker.read_brought_in`, pariwar dimension)
//   · GET  …/field-workers/:fieldWorkerId/brought-in     → one worker's members (`field_worker.read_brought_in`, PARIWAR dimension —
//     ⛔ `perWorker`: an unknown worker is 404 `field_worker.not_found`, a recorded departure from 13.1d CR24, story I8)
//   Story 13.6 (the patterns to check — STATIC segments before `/:fieldWorkerId`; ⛔ any route acts on a worker, I1):
//   · GET  …/field-workers/signals                       → the queue (`field_worker.read_signals` — `district` or `pariwar`, the list gate)
//   · GET  …/field-workers/signals/count                 → the open count (the same gate; ⛔ audited)
//   · GET  …/field-workers/:fieldWorkerId/signals        → one worker's patterns (`field_worker.read_signals`, `perWorker`)
//   · POST …/field-workers/:fieldWorkerId/signals/:signalId/review → record a finding (`field_worker.review_signal`, `perWorker`)
//   A per-worker route's target is the worker's CURRENT district, stashed by `loadFieldWorkerGateDistrict` (`gate.ts`); an unknown
//   worker, another Pariwar's or one outside the grant is the SAME 403. The three decrypting / code GETs carry the named `read`
//   rate limit (each decrypt is a KMS call; each code read an audit line).
//
// The route IS the security control: an authenticated HUMAN admin session (`requireAdminSession`) → the scope hook (zero
// grants in this Pariwar ⇒ 404, so tenants cannot be probed) → `field_worker.register` at `dimension: 'district'`, the target
// being the BODY's `district` (QE9, TR12): `resolveValue` is SYNCHRONOUS (it reads the already-validated body, never the
// database) and returns `null` — which fails CLOSED — for anything but a string; a District Admin's grant matches by EXACT
// bytes (its own district only), a Pariwar Admin's covers any district of its Pariwar (the fill-in, `-441`). The gate stores
// its VERIFIED result on `request.authorizations['field_worker.register']` (QE18) — the handler passes that object on.
// The body is validated (400 `request.validation`) BEFORE the hooks run; the content rules are the handler's (422). The route
// declares its 201 response schema (the forced-pagination gate examines only routes that do).
// 13.1's lost-201 residual (its TR11) is answered by 13.1a's list: a registration whose 201 was lost shows in `pending_kyc`.

import {
  FieldWorkerAllocationFlagsPage,
  FieldWorkerBroughtInMembersPage,
  FieldWorkerBroughtInMembersParams,
  FieldWorkerBroughtInMembersQuery,
  FieldWorkerBroughtInSummary,
  FieldWorkerBroughtInSummaryQuery,
  DecideFieldWorkerEndingAppealRequest,
  DecideFieldWorkerEndingAppealResponse,
  FieldWorkerAppealEligiblePage,
  FieldWorkerAppealEligibleQuery,
  FieldWorkerEndingAppeal,
  FieldWorkerEndingAppealListQuery,
  FieldWorkerEndingAppealPage,
  FieldWorkerEndingAppealParams,
  FieldWorkerEndingAppealsOf,
  FieldWorkerEndingAppealsOfQuery,
  LodgeFieldWorkerEndingAppealRequest,
  UndoFieldWorkerEndingRequest,
  GiveFieldWorkerNewNumberRequest,
  WithdrawFieldWorkerEndingAppealRequest,
  FieldWorkerMoveRequestActRequest,
  FieldWorkerMoveRequestDetail,
  FieldWorkerMoveRequestListQuery,
  FieldWorkerMoveRequestPage,
  FieldWorkerMoveRequestParams,
  FieldWorkerMoveRequestResult,
  FieldWorkerNoticeListQuery,
  FieldWorkerNoticePage,
  FieldWorkerNoticeParams,
  FieldWorkerNoticePersonResponse,
  MarkFieldWorkerNoticesSeenRequest,
  OpenFieldWorkerMoveRequestRequest,
  RefuseFieldWorkerMoveRequestRequest,
  ApproveFieldWorkerRequest,
  ApproveFieldWorkerResponse,
  FieldWorkerCodeResponse,
  FieldWorkerDistrictsResponse,
  FieldWorkerLifecycleResult,
  FieldWorkerLog,
  FieldWorkerLogQuery,
  FieldWorkerIdentityResponse,
  FieldWorkerListQuery,
  FieldWorkerListResponse,
  FieldWorkerParams,
  MoveFieldWorkerRequest,
  ReactivateFieldWorkerRequest,
  RegisterFieldWorkerRequest,
  RegisterFieldWorkerResponse,
  SuspendFieldWorkerRequest,
  TerminateFieldWorkerRequest,
} from '@twt/contracts';
import {
  FieldWorkerSignalReviewBody,
  FieldWorkerSignalReviewParams,
  FieldWorkerSignalReviewResult,
  FieldWorkerSignalsCount,
  FieldWorkerSignalsCountQuery,
  FieldWorkerSignalsForWorkerQuery,
  FieldWorkerSignalsPage,
  FieldWorkerSignalsParams,
  FieldWorkerSignalsQuery,
} from '@twt/contracts';
import {
  FieldWorkerReachCheckCloseBody,
  FieldWorkerReachCheckCloseResult,
  FieldWorkerReachCheckMobile,
  FieldWorkerReachCheckParams,
  FieldWorkerReachChecksCount,
  FieldWorkerReachChecksCountQuery,
  FieldWorkerReachChecksPage,
  FieldWorkerReachChecksQuery,
} from '@twt/contracts';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { namedRateLimits } from '../../plugins/rate-limit/index.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { holdsPermission, requirePermissionHook } from '../rbac/index.js';
import { FIELD_WORKER_APPROVE_KEY, createFieldWorkerApprovalHandlers } from './approval-handlers.js';
import {
  FIELD_WORKER_READ_BROUGHT_IN_COUNTS_KEY,
  FIELD_WORKER_READ_BROUGHT_IN_KEY,
  createFieldWorkerBroughtInHandlers,
} from './brought-in-handlers.js';
import {
  FIELD_WORKER_HEAR_ENDING_APPEAL_AS_PANEL_KEY,
  FIELD_WORKER_HEAR_ENDING_APPEAL_KEY,
  FIELD_WORKER_READ_ENDING_APPEALS_KEY,
  createFieldWorkerEndingAppealHandlers,
} from './ending-appeal-handlers.js';
import { FIELD_WORKER_UNDO_ENDING_KEY, createFieldWorkerUndoHandlers } from './undo-handlers.js';
import { FIELD_WORKER_GIVE_NEW_NUMBER_KEY, createFieldWorkerNewNumberHandlers } from './new-number-handlers.js';
import {
  endingAppealGateDistrict,
  fieldWorkerGateDistrict,
  listGateDimension,
  listGateValue,
  loadFieldWorkerGateDistrict,
  loadMoveRequestGate,
  loadEndingAppealGate,
  loadEndingAppealLodgeGate,
  loadMoveRequestOpenTarget,
  moveRequestGateDistrict,
  requireEndingAppealHearer,
  type MoveRequestGateFor,
} from './gate.js';
import { FIELD_WORKER_REGISTER_KEY, createFieldWorkerHandlers } from './handlers.js';
import {
  FIELD_WORKER_MOVE_KEY,
  FIELD_WORKER_REACTIVATE_KEY,
  FIELD_WORKER_SUSPEND_KEY,
  FIELD_WORKER_TERMINATE_KEY,
  createFieldWorkerLifecycleHandlers,
} from './lifecycle-handlers.js';
import { FIELD_WORKER_READ_LOG_KEY, createFieldWorkerLogHandlers } from './log-handlers.js';
import {
  FIELD_WORKER_ANSWER_MOVE_REQUEST_KEY,
  FIELD_WORKER_READ_MOVE_REQUESTS_KEY,
  FIELD_WORKER_REQUEST_MOVE_KEY,
  FIELD_WORKER_SETTLE_MOVE_REQUEST_KEY,
  createFieldWorkerMoveRequestHandlers,
} from './move-request-handlers.js';
import { createFieldWorkerNoticeHandlers } from './notice-handlers.js';
import { FIELD_WORKER_READ_CODE_KEY, FIELD_WORKER_VIEW_KEY, createFieldWorkerReadHandlers } from './read-handlers.js';
import {
  FIELD_WORKER_CLOSE_REACH_CHECK_KEY,
  FIELD_WORKER_READ_REACH_CHECKS_KEY,
  MEMBER_REVEAL_MOBILE_FOR_REACH_CHECK_KEY,
  createFieldWorkerReachCheckHandlers,
} from './reach-check-handlers.js';
import { FIELD_WORKER_READ_SIGNALS_KEY, FIELD_WORKER_REVIEW_SIGNAL_KEY, createFieldWorkerSignalHandlers } from './signal-handlers.js';

const TAG = 'field-workers';

const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();

/** The gate's target: the body's REPORTING district, verbatim — `null` (deny) for anything that is not a string (TR12). */
export function registrationDistrict(request: FastifyRequest): string | null {
  const district = (request.body as { district?: unknown } | undefined)?.district;
  return typeof district === 'string' ? district : null;
}

export function registerFieldWorkerRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createFieldWorkerHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();

  r.post(
    '/api/v1/p/:pariwarId/field-workers',
    {
      schema: { params: PariwarParam, body: RegisterFieldWorkerRequest, response: { 201: RegisterFieldWorkerResponse }, tags: [TAG] },
      preHandler: [
        requireAdminSession(deps),
        scopeResolutionHook(deps),
        requirePermissionHook(deps, FIELD_WORKER_REGISTER_KEY, { dimension: 'district', resolveValue: registrationDistrict }),
      ],
    },
    h.register,
  );

  // ── Story 13.1a ──
  const approval = createFieldWorkerApprovalHandlers(deps);
  const reads = createFieldWorkerReadHandlers(deps);
  // Called HERE, inside the registrar (13.1a TR10 — 13.1's handler unit test imports this module without `deps.config`).
  const limits = namedRateLimits(deps);
  const session = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const loadWorker = loadFieldWorkerGateDistrict();
  const perWorker = (key: string) => [
    session,
    scope,
    loadWorker,
    requirePermissionHook(deps, key, { dimension: 'district', resolveValue: fieldWorkerGateDistrict }),
  ];

  // ── Story 13.1d (AD6) — the move requests and the notices. Static segments (`move-requests`, `notices`) are registered BEFORE
  // `/:fieldWorkerId` (as `/districts`): a static segment beats a parametric one in find-my-way, and the UUID param could never match. ──
  const moveRequests = createFieldWorkerMoveRequestHandlers(deps);
  const notices = createFieldWorkerNoticeHandlers(deps);
  const perRequest = (key: string, gateFor: MoveRequestGateFor) => [
    session,
    scope,
    loadMoveRequestGate(key, gateFor),
    requirePermissionHook(deps, key, { dimension: 'district', resolveValue: moveRequestGateDistrict }),
  ];
  r.get(
    '/api/v1/p/:pariwarId/field-workers/move-requests',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerMoveRequestListQuery, response: { 200: FieldWorkerMoveRequestPage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [
        session,
        scope,
        // AD5 — a District Admin names one of their districts (the requests with it at EITHER end); with none, a Pariwar grant only.
        requirePermissionHook(deps, FIELD_WORKER_READ_MOVE_REQUESTS_KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue }),
      ],
    },
    moveRequests.list,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId',
    {
      schema: { params: FieldWorkerMoveRequestParams, response: { 200: FieldWorkerMoveRequestDetail }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: perRequest(FIELD_WORKER_READ_MOVE_REQUESTS_KEY, 'either_end'),
    },
    moveRequests.detail,
  );
  for (const [act, key, gateFor, handler] of [
    ['accept', FIELD_WORKER_ANSWER_MOVE_REQUEST_KEY, 'counterpart', moveRequests.accept],
    ['withdraw', FIELD_WORKER_REQUEST_MOVE_KEY, 'opener_end', moveRequests.withdraw],
    ['close', FIELD_WORKER_SETTLE_MOVE_REQUEST_KEY, 'source', moveRequests.close],
  ] as const) {
    r.post(
      `/api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId/${act}`,
      {
        schema: { params: FieldWorkerMoveRequestParams, body: FieldWorkerMoveRequestActRequest, response: { 200: FieldWorkerMoveRequestResult }, tags: [TAG] },
        preHandler: perRequest(key, gateFor),
      },
      handler,
    );
  }
  r.post(
    '/api/v1/p/:pariwarId/field-workers/move-requests/:moveRequestId/refuse',
    {
      schema: { params: FieldWorkerMoveRequestParams, body: RefuseFieldWorkerMoveRequestRequest, response: { 200: FieldWorkerMoveRequestResult }, tags: [TAG] },
      preHandler: perRequest(FIELD_WORKER_ANSWER_MOVE_REQUEST_KEY, 'counterpart'),
    },
    moveRequests.refuse,
  );
  // DELIBERATE (checklist family 9): NO permission key on the two notices routes — a session plus a grant in this Pariwar, as
  // `/districts`. WHY: a notice is the officer's OWN row (the read and the seen mark filter on the session's actor in SQL — AD9); it
  // carries ids, districts and codes, never a name. RE-EXAMINE when a notice gains a name or a field that is not the officer's own.
  r.get(
    '/api/v1/p/:pariwarId/field-workers/notices',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerNoticeListQuery, response: { 200: FieldWorkerNoticePage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [session, scope],
    },
    notices.list,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/notices/seen',
    {
      schema: { params: PariwarParam, body: MarkFieldWorkerNoticesSeenRequest, tags: [TAG] },
      preHandler: [session, scope],
    },
    notices.seen,
  );
  // Story 13.9 (AC13, I19) — RE-EXAMINED, as the note above asks: this one gives a name and a number, so the handler requires the notice's own recipient
  // AND the role it was sent to, now, and writes an audit line before it decrypts. Still ⛔ a key: no key says "the officer who was told".
  // DELIBERATE (checklist family 9): no permission key on this route. Re-examine when a key can say "a recipient of this notice", or when anyone but
  // the notice's own recipient is to read the name and number.
  r.post(
    '/api/v1/p/:pariwarId/field-workers/notices/:noticeId/person',
    {
      schema: { params: FieldWorkerNoticeParams, response: { 200: FieldWorkerNoticePersonResponse }, tags: [TAG] },
      config: { rateLimit: limits.write },
      preHandler: [session, scope],
    },
    notices.person,
  );

  // ── Story 13.1f (AD13) — the appeal record's STATIC routes, registered HERE with the other static segments (`move-requests`, `notices`,
  // `districts`) and so BEFORE every `/:fieldWorkerId` route, as AD13 and Task 5.1 order (review R2C-6: they sat after `/:fieldWorkerId/code`
  // under a comment saying BEFORE). A static segment beats a parametric one in find-my-way either way; the ORDER is what keeps that visible.
  // Every GET carries `limits.read` (13.1d AC7 (d)). ──
  const appeals = createFieldWorkerEndingAppealHandlers(deps);
  const undos = createFieldWorkerUndoHandlers(deps);
  const newNumbers = createFieldWorkerNewNumberHandlers(deps);
  const readAppealsAtList = requirePermissionHook(deps, FIELD_WORKER_READ_ENDING_APPEALS_KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue });
  // AD9 — the two hear hooks are BUILT here with their fixed keys; the dispatcher invokes the one matching the stashed hearer.
  const hearHooks = {
    pariwarAdmin: requirePermissionHook(deps, FIELD_WORKER_HEAR_ENDING_APPEAL_KEY, { dimension: 'district', resolveValue: endingAppealGateDistrict }),
    panel: requirePermissionHook(deps, FIELD_WORKER_HEAR_ENDING_APPEAL_AS_PANEL_KEY, { dimension: 'district', resolveValue: endingAppealGateDistrict }),
    // The PURE twin of `panel` (the same key and options, no denial seam) - the dispatcher's no-hearer branch only (review R2C-2).
    holdsPanel: holdsPermission(FIELD_WORKER_HEAR_ENDING_APPEAL_AS_PANEL_KEY, { dimension: 'district', resolveValue: endingAppealGateDistrict }),
  };
  r.get(
    '/api/v1/p/:pariwarId/field-workers/ending-appeals',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerEndingAppealListQuery, response: { 200: FieldWorkerEndingAppealPage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [session, scope, readAppealsAtList],
    },
    appeals.list,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/ending-appeals/eligible',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerAppealEligibleQuery, response: { 200: FieldWorkerAppealEligiblePage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [session, scope, readAppealsAtList],
    },
    appeals.eligible,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/ending-appeals/:appealId/decide',
    {
      schema: { params: FieldWorkerEndingAppealParams, body: DecideFieldWorkerEndingAppealRequest, response: { 200: DecideFieldWorkerEndingAppealResponse }, tags: [TAG] },
      preHandler: [session, scope, loadEndingAppealGate(), requireEndingAppealHearer(hearHooks)],
    },
    appeals.decide,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/ending-appeals/:appealId/withdraw',
    {
      schema: { params: FieldWorkerEndingAppealParams, body: WithdrawFieldWorkerEndingAppealRequest, response: { 200: FieldWorkerEndingAppeal }, tags: [TAG] },
      preHandler: [session, scope, loadEndingAppealGate(), requireEndingAppealHearer(hearHooks)],
    },
    appeals.withdraw,
  );

  // DELIBERATE (checklist family 9): NO permission key on this route — a session plus a grant in this Pariwar is the whole gate.
  // WHY: it returns only the Pariwar's recorded district NAMES (curated labels: the geo tree's district nodes, or the listed
  // workplace districts — never member-typed text), which the register screen's picker needs before the officer has chosen
  // anything a key could gate on (AD4(c), AC8, decision `-446` item 4). No worker, mobile or count is in the response, so there
  // is nothing to audit or withhold. RE-EXAMINE when: (a) the response gains a per-district count or anything about a worker;
  // (b) a role whose holders must not see the district list gets a grant in a Pariwar (the floor is "any grant here", so it
  // admits every role — Story 13.3a gave the field-worker role a `self` grant in a Pariwar, but this route requires an ADMIN session,
  // which a worker never holds, so a worker still cannot reach it); (c) a district name can be member-typed.
  r.get(
    '/api/v1/p/:pariwarId/field-workers/districts',
    {
      schema: { params: PariwarParam, response: { 200: FieldWorkerDistrictsResponse }, tags: [TAG] },
      preHandler: [session, scope],
    },
    reads.districts,
  );

  // ── Story 13.4 — "Members brought in" (AC1–AC3, AC7; RP1–RP4; I8). The STATIC segments `brought-in` and
  // `brought-in/allocation-flags` sit here with the others; find-my-way ranks a static segment above `/:fieldWorkerId` whatever the
  // order (and the UUID param schema could never match `brought-in`) — the order keeps that visible (13.1f R2C-6). Each read decrypts,
  // so each carries the named `read` rate limit (⛔ a shared preHandler array — the rate-limit hook order). ──
  const broughtIn = createFieldWorkerBroughtInHandlers(deps);
  r.get(
    '/api/v1/p/:pariwarId/field-workers/brought-in',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerBroughtInSummaryQuery, response: { 200: FieldWorkerBroughtInSummary }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [
        session,
        scope,
        // RP2 — the worker list's gate: `?district=X` ⇒ district dimension, target X verbatim; none ⇒ the pariwar dimension (a District
        // Admin's district grant fails it — RBAC is asymmetric).
        requirePermissionHook(deps, FIELD_WORKER_READ_BROUGHT_IN_COUNTS_KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue }),
      ],
    },
    broughtIn.summary,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/brought-in/allocation-flags',
    {
      schema: { params: PariwarParam, response: { 200: FieldWorkerAllocationFlagsPage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [session, scope, requirePermissionHook(deps, FIELD_WORKER_READ_BROUGHT_IN_KEY)],
    },
    broughtIn.flags,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/brought-in',
    {
      schema: {
        params: FieldWorkerBroughtInMembersParams,
        querystring: FieldWorkerBroughtInMembersQuery,
        response: { 200: FieldWorkerBroughtInMembersPage },
        tags: [TAG],
      },
      config: { rateLimit: limits.read },
      // I8 — the DEFAULT `pariwar` dimension (the key is Pariwar-wide); ⛔ `perWorker` / `loadWorker`.
      preHandler: [session, scope, requirePermissionHook(deps, FIELD_WORKER_READ_BROUGHT_IN_KEY)],
    },
    broughtIn.members,
  );

  // ── Story 13.6 — the patterns to check (AC3; QE5 A, QE10 A; TR6, TR12, TR13). The STATIC segments `signals` and `signals/count` sit
  // here with the others, BEFORE `/:fieldWorkerId`. Both go through the EXISTING list gate: `?district=` named ⇒ district dimension,
  // target verbatim; omitted ⇒ the pariwar dimension (a District Admin's district grant fails it — TR6). Every signals read (the count too) carries
  // the named `read` rate limit; a FRESH preHandler array per route ([[index_fastify_traps]]). ──
  const signals = createFieldWorkerSignalHandlers(deps);
  r.get(
    '/api/v1/p/:pariwarId/field-workers/signals',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerSignalsQuery, response: { 200: FieldWorkerSignalsPage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [
        session,
        scope,
        requirePermissionHook(deps, FIELD_WORKER_READ_SIGNALS_KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue }),
      ],
    },
    signals.queue,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/signals/count',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerSignalsCountQuery, response: { 200: FieldWorkerSignalsCount }, tags: [TAG] },
      // The nav polls this on every field-worker page; it decrypts nothing but is still a per-request DB read — the queue's `read` limit.
      config: { rateLimit: limits.read },
      preHandler: [
        session,
        scope,
        // TR12 — the SAME gate as the queue: a District Admin's whole-Pariwar count is 403 (the nav shows the plain link — QE10 A).
        requirePermissionHook(deps, FIELD_WORKER_READ_SIGNALS_KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue }),
      ],
    },
    signals.count,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/signals',
    {
      schema: { params: FieldWorkerSignalsParams, querystring: FieldWorkerSignalsForWorkerQuery, response: { 200: FieldWorkerSignalsPage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: perWorker(FIELD_WORKER_READ_SIGNALS_KEY),
    },
    signals.forWorker,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/signals/:signalId/review',
    {
      schema: { params: FieldWorkerSignalReviewParams, body: FieldWorkerSignalReviewBody, response: { 200: FieldWorkerSignalReviewResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_REVIEW_SIGNAL_KEY),
    },
    signals.review,
  );

  // ── Story 13.6a — the people a worker says they cannot reach (AC6–AC8, AC11; `-722` Q1 B, Q2 A). The STATIC segments `reach-checks` and
  // `reach-checks/count` sit here with the others, BEFORE `/:fieldWorkerId`, through the EXISTING list gate; the answer and the number are gated at the
  // worker's CURRENT district. A FRESH preHandler array per route. ──
  const reachChecks = createFieldWorkerReachCheckHandlers(deps);
  const readReachChecks = () => [
    session,
    scope,
    requirePermissionHook(deps, FIELD_WORKER_READ_REACH_CHECKS_KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue }),
  ];
  r.get(
    '/api/v1/p/:pariwarId/field-workers/reach-checks',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerReachChecksQuery, response: { 200: FieldWorkerReachChecksPage }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: readReachChecks(),
    },
    reachChecks.list,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/reach-checks/count',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerReachChecksCountQuery, response: { 200: FieldWorkerReachChecksCount }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: readReachChecks(),
    },
    reachChecks.count,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/reach-checks/:checkId/close',
    {
      schema: { params: FieldWorkerReachCheckParams, body: FieldWorkerReachCheckCloseBody, response: { 200: FieldWorkerReachCheckCloseResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_CLOSE_REACH_CHECK_KEY),
    },
    reachChecks.close,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/reach-checks/:checkId/mobile',
    {
      schema: { params: FieldWorkerReachCheckParams, response: { 200: FieldWorkerReachCheckMobile }, tags: [TAG] },
      config: { rateLimit: limits.write },
      preHandler: perWorker(MEMBER_REVEAL_MOBILE_FOR_REACH_CHECK_KEY),
    },
    reachChecks.mobile,
  );

  r.get(
    '/api/v1/p/:pariwarId/field-workers',
    {
      schema: { params: PariwarParam, querystring: FieldWorkerListQuery, response: { 200: FieldWorkerListResponse }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: [
        session,
        scope,
        requirePermissionHook(deps, FIELD_WORKER_VIEW_KEY, { resolveDimension: listGateDimension, resolveValue: listGateValue }),
      ],
    },
    reads.list,
  );

  r.get(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId',
    {
      schema: { params: FieldWorkerParams, response: { 200: FieldWorkerIdentityResponse }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: perWorker(FIELD_WORKER_VIEW_KEY),
    },
    reads.identity,
  );

  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/approve',
    {
      schema: { params: FieldWorkerParams, body: ApproveFieldWorkerRequest, response: { 200: ApproveFieldWorkerResponse }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_APPROVE_KEY),
    },
    approval.approve,
  );

  r.get(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/code',
    {
      schema: { params: FieldWorkerParams, response: { 200: FieldWorkerCodeResponse }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: perWorker(FIELD_WORKER_READ_CODE_KEY),
    },
    reads.readCode,
  );

  // ── Story 13.1c (AD6) — the lifecycle acts and the log. The bodies are validated (400 `request.validation`) BEFORE the hooks run:
  // a reason outside the act's own list never reaches the domain (its 422 `reason_invalid` stays mapped but unreachable here). ──
  const lifecycle = createFieldWorkerLifecycleHandlers(deps);
  const logs = createFieldWorkerLogHandlers();
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/move',
    {
      schema: { params: FieldWorkerParams, body: MoveFieldWorkerRequest, response: { 200: FieldWorkerLifecycleResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_MOVE_KEY),
    },
    lifecycle.move,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/suspend',
    {
      schema: { params: FieldWorkerParams, body: SuspendFieldWorkerRequest, response: { 200: FieldWorkerLifecycleResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_SUSPEND_KEY),
    },
    lifecycle.suspend,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/reactivate',
    {
      schema: { params: FieldWorkerParams, body: ReactivateFieldWorkerRequest, response: { 200: FieldWorkerLifecycleResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_REACTIVATE_KEY),
    },
    lifecycle.reactivate,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/terminate',
    {
      schema: { params: FieldWorkerParams, body: TerminateFieldWorkerRequest, response: { 200: FieldWorkerLifecycleResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_TERMINATE_KEY),
    },
    lifecycle.terminate,
  );

  r.get(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/log',
    {
      schema: { params: FieldWorkerParams, querystring: FieldWorkerLogQuery, response: { 200: FieldWorkerLog }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: perWorker(FIELD_WORKER_READ_LOG_KEY),
    },
    logs.log,
  );

  // ── Story 13.1f (AD6, AD9, AD13) — the per-worker undo and appeal routes ──
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/undo-ending',
    {
      schema: { params: FieldWorkerParams, body: UndoFieldWorkerEndingRequest, response: { 200: FieldWorkerLifecycleResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_UNDO_ENDING_KEY),
    },
    undos.undo,
  );
  // Story 13.3e (`2026-12-09-571` item 2; `-573` Q3 B) — a new number after an appeal allowed on a member's number restores the worker. The
  // worker's district gates it (`perWorker` — a missing or foreign worker is 403); `pariwar_admin` + derived super_admin.
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/new-number',
    {
      schema: { params: FieldWorkerParams, body: GiveFieldWorkerNewNumberRequest, response: { 200: FieldWorkerLifecycleResult }, tags: [TAG] },
      preHandler: perWorker(FIELD_WORKER_GIVE_NEW_NUMBER_KEY),
    },
    newNumbers.giveNewNumber,
  );
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/ending-appeals',
    {
      schema: { params: FieldWorkerParams, body: LodgeFieldWorkerEndingAppealRequest, response: { 201: FieldWorkerEndingAppeal }, tags: [TAG] },
      // The loader READS THE WORKER (AD17): a missing or foreign worker is 403, never 404 (13.1d CR24).
      preHandler: [session, scope, loadEndingAppealLodgeGate(), requireEndingAppealHearer(hearHooks)],
    },
    appeals.lodge,
  );
  r.get(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/ending-appeals',
    {
      schema: { params: FieldWorkerParams, querystring: FieldWorkerEndingAppealsOfQuery, response: { 200: FieldWorkerEndingAppealsOf }, tags: [TAG] },
      config: { rateLimit: limits.read },
      preHandler: perWorker(FIELD_WORKER_READ_ENDING_APPEALS_KEY),
    },
    appeals.ofWorker,
  );

  // Story 13.1d (AD5, AD6) — open a move request: the target is the END the officer holds (`loadMoveRequestOpenTarget`, grant-aware).
  r.post(
    '/api/v1/p/:pariwarId/field-workers/:fieldWorkerId/move-requests',
    {
      schema: { params: FieldWorkerParams, body: OpenFieldWorkerMoveRequestRequest, response: { 201: FieldWorkerMoveRequestResult }, tags: [TAG] },
      preHandler: [
        session,
        scope,
        loadMoveRequestOpenTarget(FIELD_WORKER_REQUEST_MOVE_KEY),
        requirePermissionHook(deps, FIELD_WORKER_REQUEST_MOVE_KEY, { dimension: 'district', resolveValue: moveRequestGateDistrict }),
      ],
    },
    moveRequests.open,
  );
}
