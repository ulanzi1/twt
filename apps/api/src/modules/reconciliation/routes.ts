// Reconciliation upload routes — Story 9.3 (Task 2; Decision D4). The FIRST reconciliation API surface.
//
// Two authenticated entry routes sharing ONE upload core (`createReconciliationHandlers`), the 6.5
// dual-surface precedent:
//   · nominee — POST /api/v1/member/reconciliation/statements (the member's session and ⛔ no code: Story 7.25,
//       `2026-12-31-763`; a limit per member instead). The pool is resolved server-side from the nominee's
//       ACTIVE pool (the Ravi-mode session-as-deceased identity).
//   · staff  — POST /api/v1/p/:pariwarId/reconciliation/statements (admin session + scopeResolutionHook +
//       requirePermissionHook('claim.file') + requireStepUp('claim_file') — the 6.5 helpline-operator
//       chain; REUSE `claim.file`, no catalog bump, Decision D4). The pool is resolved from `claim_case_id`.
//
// The member route mints + closes its OWN scope tx (the nominee-console/claims member-handler template);
// the staff route rides the scope-resolution middleware's `request.scopeTx`. Both fail-soft to a dignified
// 4xx when the nominee is not a validated nominee / the claim has no `live` or `closed` pool (never a 500, never an oracle).

import {
  AcceptTranscriptionRequest,
  BANK_STATEMENT_REFUSALS,
  BankStatementUploadRequest,
  BankStatementUploadResponse,
  CloseTranscriptionRequest,
  CloseTranscriptionResponse,
  OpenStatementResponse,
  STATEMENT_LIST_MAX_BODY_BYTES,
  SendBackTranscriptionRequest,
  SendStatementListRequest,
  SendStatementListResponse,
  StatementDrivesQuery,
  StatementDrivesResponse,
  StatementSetAsideRequest,
  StatementSetAsideResponse,
  StatementWithdrawRequest,
  StatementWithdrawResponse,
  StatementWithdrawalCount,
  TranscriptionDecisionResponse,
  TranscriptionQuery,
  TranscriptionResponse,
} from '@twt/contracts';
import { ids, nomineeConsole, reconciliation } from '@twt/domain';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { BadRequestError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import type { ScopeTx } from '../../types.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { requireAnyPermissionHook, requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { createReconciliationHandlers, type InScope, type UploadTarget } from './handlers.js';
import { createStatementDrivesHandlers } from './statement-drives.handlers.js';
import { LIST_ADD_KEY, LIST_CHECK_KEY } from './statement-list.policy.js';
import { createStatementListsHandlers, type MatchTarget } from './statement-lists.handlers.js';

const RECONCILIATION_TAG = 'reconciliation';

/** Story 6.3 claim-filing permission key (catalog) — REUSED for the staff path (Decision D4, no new key). */
const CLAIM_FILE_KEY = 'claim.file';
/** Story 7.14 (DL2) — the reviewer's key: who may set a statement aside, and withdraw one (Story 7.16, DL1). Unchanged; ⛔ a new key. */
const RECONCILIATION_REVIEW_KEY = 'reconciliation.review';
const STATEMENT_SET_ASIDE_STEP_UP_CONTEXT = 'statement_set_aside';
const STATEMENT_WITHDRAW_STEP_UP_CONTEXT = 'statement_withdraw';
/** Story 7.17 — a step-up for each act on a statement the system could not read. */
const STATEMENT_FILE_OPEN_STEP_UP_CONTEXT = 'statement_file_open';
const STATEMENT_HAND_READING_STEP_UP_CONTEXT = 'statement_hand_reading';
const STATEMENT_HAND_CHECK_STEP_UP_CONTEXT = 'statement_hand_check';
const STATEMENT_REQUEST_CLOSE_STEP_UP_CONTEXT = 'statement_request_close';
/** The admin step-up action context the staff upload requires (the operator's OWN fresh admin step-up). */
const CLAIM_FILE_STEP_UP_CONTEXT = 'claim_file';

/** Non-file upload fields ride the querystring (the 6.5 `documentType` precedent; the bytes ride multipart). */
const MemberUploadQuery = BankStatementUploadRequest.pick({ account_rank: true, bank_name: true, bank_code: true }).strict();
const StaffUploadQuery = BankStatementUploadRequest; // … + claim_case_id
const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const StatementParam = z.object({ pariwarId: z.string().uuid(), statementEventId: z.string().uuid() }).strict();
const TranscriptionParam = z.object({ pariwarId: z.string().uuid(), statementEventId: z.string().uuid(), transcriptionId: z.string().uuid() }).strict();

/**
 * Per-request post-commit enqueue handoff (Decision D6/D7 — the enqueue-primary MUST fire after the upload is
 * committed, never before). The handler stashes what the enqueue needs; the route's `onResponse` hook reads it
 * back and fires the enqueue. The upload core commits its own filing transaction before the handler returns.
 */
const pendingMatchEnqueue = new WeakMap<FastifyRequest, { readonly cycleId: string; readonly pariwarId: string }>();

/**
 * A short transaction of its own for each thing the upload core asks of the database (`2026-12-27-686`): ⛔ none is open while the file arrives or
 * is read.
 */
function scopeRunner(deps: AppDeps, pariwarId: string): InScope {
  return async (work) => {
    const scopeTx = await openScopeTx(deps, pariwarId);
    let ok = false;
    try {
      const result = await work(scopeTx);
      ok = true;
      return result;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  };
}

/** An app from before 7.19 sends one of five codes and no name, and expects a code back. */
const answeringAs = ({ bank_name: named, bank_code: oldCode }: { bank_name?: string; bank_code?: string }): { answerAsBank?: string } =>
  named === undefined && oldCode !== undefined ? { answerAsBank: oldCode } : {};

/** What each refusal says, and its code: the app and the page then ask for the claim's accounts again. */
const ACCOUNT_REFUSALS = {
  bank_required: ['Which of the family’s banks is this statement from?', BANK_STATEMENT_REFUSALS.bankRequired],
  bank_not_on_claim: ['That bank is not on this claim', BANK_STATEMENT_REFUSALS.bankNotOnClaim],
  account_required: ['Which of the family’s two accounts is this statement from?', BANK_STATEMENT_REFUSALS.accountRequired],
  account_not_on_claim: ['That account is not on this claim', BANK_STATEMENT_REFUSALS.accountNotOnClaim],
} as const;

/**
 * The account the statement is from: by its rank (Story 7.18, DL4), or by its bank's name where the two are at different banks (Story 7.19, DL1). ⛔ Never found in
 * the file: a person says it. The bank is its name on the claim.
 */
async function accountOf(
  scopeTx: ScopeTx,
  pariwarId: ids.PariwarId,
  claimCaseId: ids.ClaimId,
  { account_rank: accountRank, bank_name: bankName, bank_code: oldCode }: Pick<z.infer<typeof BankStatementUploadRequest>, 'account_rank' | 'bank_name' | 'bank_code'>,
): Promise<Pick<UploadTarget, 'bankName' | 'accountRank'>> {
  const accounts = await reconciliation.listFamilyBanks(scopeTx.tx, { pariwarId, claimCaseIds: [claimCaseId] });
  const account = reconciliation.chooseStatementAccount(accounts.get(claimCaseId) ?? [], { accountRank, bankName, oldCode });
  if ('refused' in account) {
    const [message, code] = ACCOUNT_REFUSALS[account.refused];
    throw new BadRequestError(message, code);
  }
  return { bankName: account.bankName, ...(account.accountRank === undefined ? {} : { accountRank: account.accountRank as 1 | 2 }) };
}

export function registerReconciliationRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createReconciliationHandlers(deps);
  const drives = createStatementDrivesHandlers(deps);
  const lists = createStatementListsHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const memberSession = requireMemberSession(deps);
  const adminSession = requireAdminSession(deps);
  const scope = scopeResolutionHook(deps);
  const canFileClaim = requirePermissionHook(deps, CLAIM_FILE_KEY);
  const stepUp = requireStepUp(deps, CLAIM_FILE_STEP_UP_CONTEXT);
  /** Story 7.25 — each file is opened and read here: 10 a minute from one member. ⭐ `preHandler`: counted after the session check, before the file is read. */
  const familyUploadRate: RouteRateLimit = {
    max: 10,
    timeWindow: '1 minute',
    keyGenerator: perMemberKey,
    hook: 'preHandler',
  };
  /** Fires strictly after the response is sent (after `onSend`'s commit) — the post-commit enqueue seam. */
  const firePendingMatchEnqueue = async (request: FastifyRequest): Promise<void> => {
    const pending = pendingMatchEnqueue.get(request);
    if (!pending) return;
    pendingMatchEnqueue.delete(request);
    await enqueueMatchBestEffort(deps, request, pending.cycleId, pending.pariwarId);
  };

  // ── Nominee (member Ravi-mode) upload ──────────────────────────────────────────────────────────────
  r.post(
    '/api/v1/member/reconciliation/statements',
    {
      schema: {
        querystring: MemberUploadQuery,
        response: { 200: BankStatementUploadResponse },
        tags: [RECONCILIATION_TAG],
        consumes: ['multipart/form-data'],
      },
      config: { rateLimit: familyUploadRate },
      preHandler: [memberSession],
      onResponse: [firePendingMatchEnqueue],
    },
    async (request: FastifyRequest): Promise<BankStatementUploadResponse> => {
      const memberIdStr = request.requestContext.actorId;
      const pariwarIdStr = request.requestContext.pariwarId;
      if (!memberIdStr || !pariwarIdStr) {
        throw new UnauthorizedError('Authentication required', 'auth.session_required');
      }
      const query = request.query as z.infer<typeof MemberUploadQuery>;
      const pariwarId = ids.pariwarId(pariwarIdStr);
      const memberId = ids.memberId(memberIdStr);
      const inScope = scopeRunner(deps, pariwarIdStr);
      const target = await inScope(async (scopeTx): Promise<UploadTarget> => {
        // The pool is the nominee's ACTIVE pool (the Ravi-mode session-as-deceased identity): `live`, or `closed` and
        // still being checked (Story 7.12). Not a validated nominee with such a pool ⇒ a dignified 404 (no
        // cross-pool existence oracle).
        const active = await nomineeConsole.resolveActiveNomineePool(scopeTx.tx, { pariwarId, memberId });
        if (active === null) {
          throw new NotFoundError('No active pool to reconcile', 'reconciliation.no_active_pool');
        }
        return {
          pariwarId,
          poolId: ids.poolId(active.pool.poolId),
          claimCaseId: ids.claimId(active.pool.claimCaseId),
          cycleId: active.pool.cycleId,
          ...(await accountOf(scopeTx, pariwarId, ids.claimId(active.pool.claimCaseId), query)),
          ...answeringAs(query),
          actorId: memberIdStr,
          role: 'nominee',
        };
      });
      const body = await h.uploadBankStatement(request, target, inScope);
      // Decision D7 — the enqueue-primary latency optimizer. Handed off to the route's `onResponse` hook
      // (fires strictly after the upload is committed, never before — see `pendingMatchEnqueue`'s header).
      pendingMatchEnqueue.set(request, { cycleId: target.cycleId, pariwarId: pariwarIdStr });
      return body;
    },
  );

  // ── Staff (District-Admin takeover / fallback resolution) upload ─────────────────────────────────────
  r.post(
    '/api/v1/p/:pariwarId/reconciliation/statements',
    {
      schema: {
        params: PariwarParam,
        querystring: StaffUploadQuery,
        response: { 200: BankStatementUploadResponse },
        tags: [RECONCILIATION_TAG],
        consumes: ['multipart/form-data'],
      },
      preHandler: [adminSession, scope, canFileClaim, stepUp],
      onResponse: [firePendingMatchEnqueue],
    },
    async (request: FastifyRequest): Promise<BankStatementUploadResponse> => {
      const scopeTx = request.scopeTx as ScopeTx | undefined;
      const operatorId = request.requestContext.actorId;
      if (!scopeTx || !operatorId) {
        throw new UnauthorizedError('Authentication required', 'auth.session_required');
      }
      const { claim_case_id: claimCaseIdStr, ...bank } = request.query as z.infer<
        typeof StaffUploadQuery
      >;
      if (!claimCaseIdStr) {
        // A missing required parameter is a 400-shaped problem, not "the claim doesn't exist" (404).
        throw new BadRequestError('A claim is required to file a statement', 'reconciliation.claim_required');
      }
      const pariwarId = ids.pariwarId(scopeTx.pariwarId);
      // Story 7.12 (AC4) — the claim's pool while it is `live` or `closed`; a `settled` one answers 404.
      const pool = await reconciliation.resolveStatementPoolByClaim(scopeTx.tx, {
        pariwarId,
        claimCaseId: ids.claimId(claimCaseIdStr),
      });
      if (pool === null) {
        throw new NotFoundError('No live pool for that claim', 'reconciliation.no_live_pool');
      }
      const target: UploadTarget = {
        pariwarId,
        poolId: ids.poolId(pool.poolId),
        claimCaseId: ids.claimId(pool.claimCaseId),
        cycleId: pool.cycleId,
        ...(await accountOf(scopeTx, pariwarId, ids.claimId(pool.claimCaseId), bank)),
        ...answeringAs(bank),
        actorId: operatorId,
        role: 'staff',
      };
      // ⛔ The middleware's transaction has done its work (the permission check, the drive, the bank): ended HERE, so that its connection is not
      // held while the file arrives and is read. The lifecycle hooks find it closed. The core runs its own.
      await closeScopeTx(scopeTx, true);
      const body = await h.uploadBankStatement(request, target, scopeRunner(deps, scopeTx.pariwarId));
      // Decision D7 — the enqueue-primary latency optimizer, handed off to the route's `onResponse` hook.
      pendingMatchEnqueue.set(request, { cycleId: pool.cycleId, pariwarId });
      return body;
    },
  );

  /** An accepted list is matched like an uploaded file, and after a withdrawal another statement may hold a payment: the matcher is told once the answer is sent. */
  const answer = <T>(request: FastifyRequest, { body, cycleId }: { readonly body: T } & MatchTarget): T => {
    const pariwarId = request.requestContext.pariwarId;
    if (cycleId !== null && pariwarId) pendingMatchEnqueue.set(request, { cycleId, pariwarId });
    return body;
  };

  // ── The Bank statements page (Story 7.14) ───────────────────────────────────────────
  // AC1 — either key opens the list: the helpline adds a statement, a reviewer sets one aside (DL1, DL2).
  r.get(
    '/api/v1/p/:pariwarId/admin/reconciliation/drives',
    {
      schema: { params: PariwarParam, querystring: StatementDrivesQuery, response: { 200: StatementDrivesResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [adminSession, scope, requireAnyPermissionHook(deps, [CLAIM_FILE_KEY, RECONCILIATION_REVIEW_KEY], { dimension: 'pariwar' })],
    },
    drives.getDrives,
  );

  // AC4 — a person sets aside a statement that keeps failing. ⛔ Undo (DL5).
  r.post(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/set-aside',
    {
      schema: { params: StatementParam, body: StatementSetAsideRequest, response: { 201: StatementSetAsideResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [
        adminSession,
        scope,
        requirePermissionHook(deps, RECONCILIATION_REVIEW_KEY, { dimension: 'pariwar' }),
        requireStepUp(deps, STATEMENT_SET_ASIDE_STEP_UP_CONTEXT),
      ],
    },
    drives.postSetAside,
  );

  // Story 7.16 (AC2) — a reviewer takes back a statement that should not have been in the drive. ⛔ Undo (DL7): the file is added again.
  r.post(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/withdraw',
    {
      schema: { params: StatementParam, body: StatementWithdrawRequest, response: { 201: StatementWithdrawResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [
        adminSession,
        scope,
        requirePermissionHook(deps, RECONCILIATION_REVIEW_KEY, { dimension: 'pariwar' }),
        requireStepUp(deps, STATEMENT_WITHDRAW_STEP_UP_CONTEXT),
      ],
      onResponse: [firePendingMatchEnqueue],
    },
    async (request: FastifyRequest, reply): Promise<StatementWithdrawResponse> => answer(request, await drives.postWithdraw(request, reply)),
  );

  // AC3 — what it would leave behind, for the confirm step. A number, and no step-up.
  r.get(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/withdrawal',
    {
      schema: { params: StatementParam, response: { 200: StatementWithdrawalCount }, tags: [RECONCILIATION_TAG] },
      preHandler: [adminSession, scope, requirePermissionHook(deps, RECONCILIATION_REVIEW_KEY, { dimension: 'pariwar' })],
    },
    drives.getWithdrawal,
  );

  // ── A statement the system could not read (Story 7.17) ─────────────────────────────
  // AC2 — download the bank's file. A POST, so that no error, focus or return to the page opens it again by itself: one audit line per opening.
  r.post(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/open',
    {
      schema: { params: StatementParam, response: { 200: OpenStatementResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [
        adminSession,
        scope,
        requireAnyPermissionHook(deps, [LIST_ADD_KEY, LIST_CHECK_KEY], { dimension: 'pariwar' }),
        requireStepUp(deps, STATEMENT_FILE_OPEN_STEP_UP_CONTEXT),
      ],
    },
    lists.postOpen,
  );

  // AC3 — add a list. The answer says what the system's check found.
  r.post(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/transcriptions',
    {
      schema: { params: StatementParam, body: SendStatementListRequest, response: { 200: SendStatementListResponse }, tags: [RECONCILIATION_TAG] },
      bodyLimit: STATEMENT_LIST_MAX_BODY_BYTES,
      preHandler: [
        adminSession,
        scope,
        requirePermissionHook(deps, LIST_ADD_KEY, { dimension: 'pariwar' }),
        requireStepUp(deps, STATEMENT_HAND_READING_STEP_UP_CONTEXT),
      ],
      onResponse: [firePendingMatchEnqueue],
    },
    async (request: FastifyRequest): Promise<SendStatementListResponse> => answer(request, await lists.postList(request)),
  );

  // AC5 — the latest version, for whoever may check it and for whoever added it.
  r.get(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/transcription',
    {
      schema: { params: StatementParam, querystring: TranscriptionQuery, response: { 200: TranscriptionResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [adminSession, scope, requireAnyPermissionHook(deps, [LIST_ADD_KEY, LIST_CHECK_KEY], { dimension: 'pariwar' })],
    },
    lists.getList,
  );

  // AC5, AC6 — a second person accepts it …
  r.post(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/transcriptions/:transcriptionId/accept',
    {
      schema: { params: TranscriptionParam, body: AcceptTranscriptionRequest, response: { 200: TranscriptionDecisionResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [
        adminSession,
        scope,
        requirePermissionHook(deps, LIST_CHECK_KEY, { dimension: 'pariwar' }),
        requireStepUp(deps, STATEMENT_HAND_CHECK_STEP_UP_CONTEXT),
      ],
      onResponse: [firePendingMatchEnqueue],
    },
    async (request: FastifyRequest): Promise<TranscriptionDecisionResponse> => answer(request, await lists.postAccept(request)),
  );

  // … or sends it back.
  r.post(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/transcriptions/:transcriptionId/send-back',
    {
      schema: { params: TranscriptionParam, body: SendBackTranscriptionRequest, response: { 200: TranscriptionDecisionResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [
        adminSession,
        scope,
        requirePermissionHook(deps, LIST_CHECK_KEY, { dimension: 'pariwar' }),
        requireStepUp(deps, STATEMENT_HAND_CHECK_STEP_UP_CONTEXT),
      ],
    },
    lists.postSendBack,
  );

  // AC9 — a reviewer closes the request without a list. ⛔ Undo (DL9).
  r.post(
    '/api/v1/p/:pariwarId/admin/reconciliation/statements/:statementEventId/close-request',
    {
      schema: { params: StatementParam, body: CloseTranscriptionRequest, response: { 201: CloseTranscriptionResponse }, tags: [RECONCILIATION_TAG] },
      preHandler: [
        adminSession,
        scope,
        requirePermissionHook(deps, LIST_CHECK_KEY, { dimension: 'pariwar' }),
        requireStepUp(deps, STATEMENT_REQUEST_CLOSE_STEP_UP_CONTEXT),
      ],
    },
    lists.postCloseRequest,
  );
}

/**
 * Best-effort RECONCILIATION_MATCH enqueue (Decision D7). No-ops when the queue seam is unwired (tests) or the
 * cycle is unknown; swallows any enqueue error (the 4h recovery sweep is the safety net — a dropped job never
 * strands a member). NEVER throws into the request path.
 */
async function enqueueMatchBestEffort(
  deps: AppDeps,
  request: FastifyRequest,
  cycleId: string | undefined,
  pariwarId: string,
): Promise<void> {
  if (!deps.reconciliationMatchQueue || !cycleId) return;
  try {
    const traceId = request.requestContext.traceId || `reconciliation.upload:${cycleId}`;
    await deps.reconciliationMatchQueue.enqueueMatch({
      cycleId,
      pariwarId,
      requestId: traceId,
      actorId: request.requestContext.actorId ?? null,
      traceId,
    });
  } catch (err) {
    request.log?.warn?.(
      { err, cycleId },
      '[reconciliation] match-enqueue failed post-upload (best-effort; the 4h sweep will heal)',
    );
  }
}
