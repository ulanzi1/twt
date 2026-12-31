// Internal 3-stage appeal routes — Story 6.16 (Task 7; AC1–AC11). The LAST story of Epic 6.
//
// The appeal surface — member-facing initiate/status + the admin stage-adjudication routes:
//   · POST /api/v1/member/claims/:claimCaseId/appeal                       → member self-initiate (AC1/AC7)
//   · GET  /api/v1/member/claims/:claimCaseId/status                       → the family's own status read (AC7; ⭐ Story 6.44: moved from `…/appeal`, `2026-12-31-768`)
//   · POST …/admin/claims/:claimCaseId/appeal                             → operator on-behalf initiate (AR-61)
//   · POST …/admin/claims/:claimCaseId/appeal/stage1                      → Stage-1 review (AC2, district-gated)
//   · POST …/admin/claims/:claimCaseId/appeal/stage2/{open,vote,finalize,cancel} → Stage-2 panel (AC3, pariwar)
//   · POST …/admin/claims/:claimCaseId/appeal/stage3                      → Stage-3 decision (AC4, pariwar, step-up)
//   · GET  …/admin/claims/appeal/decisions-by-reviewer                    → the AC6 audit query (+ D-H SLA)
//   · GET  …/admin/claims/:claimCaseId/appeal                             → the case, for any stage's adjudicator
//   · GET  …/admin/claims/appeal/cases                                    → ⭐ Story 6.16a: the two lists
//   · GET  …/admin/claims/appeal/reviewers                                → ⭐ Story 6.16a: who has decided a step here
//   · GET  …/admin/claims/:claimCaseId/appeal/stage2/eligible             → ⭐ Story 6.16a: who may sit on the panel
//   · …/member/claims/:claimCaseId/appeal/{words,papers} and …/admin/claims/:claimCaseId/appeal/family/*  → ⭐ Story 6.43: what a family writes and sends with its review
//
// The route IS the security control (AC10): every ADMIN stage-adjudication route requires an authenticated
// HUMAN admin session + the appeal WRITE key + tenant match — fail-closed, audited, and covered by the
// claim-adjudication human-actor CI gate. Stage 1 is checked at the deceased member's SERVER-DERIVED district
// (the verifier-decision precedent); Stage 2/3 at `dimension: 'pariwar'` (the r9_vote precedent). The
// reverse/deny-committing writes (stage-2 finalize, stage-3 decide) are ADDITIONALLY step-up-gated (the ₹50L
// stakes; the 6.14 finalize / 6.13 commit precedent). The member-facing INITIATE route is a CLAIMANT action —
// deliberately NOT in the adjudication-human-actor set (the operator on-behalf route uses the helpline key).

import {
  APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT,
  APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT,
  AdminAppealCaseResponse,
  AppealCasesQuery,
  AppealCasesResponse,
  AppealDecisionResponse,
  AppealDecisionsByReviewerQuery,
  AppealDecisionsByReviewerResponse,
  AppealEligiblePanelResponse,
  AppealFamilyAddedResponse,
  AppealFamilyPaperLinkResponse,
  AppealFamilyPaperPageResponse,
  AppealFamilyResponse,
  AppealPanelFinalizeResponse,
  AppealPanelSessionResponse,
  AppealPanelVoteResponse,
  AppealPaperDarkenRequest,
  AppealPaperDarkenResponse,
  AppealPaperReceiversResponse,
  AppealPaperUploadQuery,
  APPEAL_PAPER_MAX_PAGES,
  AppealReviewersResponse,
  AppealStage1ReviewRequest,
  AppealStage2CancelRequest,
  AppealStage2FinalizeRequest,
  AppealStage2OpenRequest,
  AppealStage2VoteRequest,
  AppealStage3DecideRequest,
  HelplineAppealClaimsResponse,
  HelplineAppealWordsCodeRequest,
  HelplineAppealWordsRequest,
  HelplineAppealWordsResponse,
  HelplineCodeSendResponse,
  InitiateAppealRequest,
  InitiateAppealResponse,
  MemberClaimStatusResponse,
  MemberAppealWordsRequest,
} from '@twt/contracts';
import { claim, ids, member as memberDomain, type rbac } from '@twt/domain';
import type { FastifyInstance, FastifyRequest, preHandlerHookHandler } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import type { AppDeps } from '../../context.js';
import { UnauthorizedError } from '../../http-errors.js';
import { scopeResolutionHook } from '../../middleware/scope-resolution/index.js';
import { perMemberKey, type RouteRateLimit } from '../../plugins/rate-limit/index.js';
import { helplineCodeSendThrottle, helplineCodeVerifyThrottle } from '../auth/member/otp-rate-limit.js';
import { requireAdminSession } from '../auth/shared/session-guard.js';
import { requireMemberSession } from '../auth/shared/member-session-guard.js';
import { requireAnyPermissionHook, requirePermissionHook } from '../rbac/index.js';
import { requireStepUp } from '../step-up/gate.js';
import { APPEAL_FINAL_KEY, APPEAL_REVIEW_KEY, APPEAL_VOTE_KEY, createAppealHandlers } from './claims.appeal.handlers.js';
import { createAppealFamilyHandlers } from './claims.appeal-family.handlers.js';
import { resolveQueueScopeStash } from './claims.nominee-name-check.routes.js';

const TAG = 'appeal';

/** The helpline capability the operator on-behalf initiate reuses (AR-61). */
const CLAIM_FILE_KEY = 'claim.file';

const ClaimParam = z.object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid() }).strict();
const PariwarParam = z.object({ pariwarId: z.string().uuid() }).strict();
const MemberClaimParam = z.object({ claimCaseId: z.string().uuid() }).strict();
const PaperParam = z.object({ pariwarId: z.string().uuid(), claimCaseId: z.string().uuid(), paperId: z.string().uuid() }).strict();
const PaperPageParam = PaperParam.extend({ page: z.coerce.number().int().min(1).max(APPEAL_PAPER_MAX_PAGES) }).strict();
const MemberParam = z.object({ pariwarId: z.string().uuid(), memberId: z.string().uuid() }).strict();

/**
 * PreHandler: derive the deceased member's latest posting district SERVER-SIDE and stash it so the
 * (synchronous) district `resolveValue` can read it (the client never submits the authz district — the
 * verifier-decision `resolveDecisionDistrict` precedent). A claim missing in this Pariwar stashes `null`
 * (⇒ the district gate fails closed to 403).
 */
function resolveAppealDistrict(): preHandlerHookHandler {
  return async function preHandler(request: FastifyRequest): Promise<void> {
    const scopeTx = request.scopeTx;
    if (!scopeTx) throw new UnauthorizedError('Authentication required', 'auth.session_required');
    const { claimCaseId } = request.params as { claimCaseId: string };
    const claimRow = await claim.getClaimCase(scopeTx.tx, ids.pariwarId(scopeTx.pariwarId), ids.claimId(claimCaseId));
    if (!claimRow) {
      request.decisionDistrict = null;
      return;
    }
    const posting = await memberDomain.getMemberPostingLatest(scopeTx.tx, ids.pariwarId(scopeTx.pariwarId), claimRow.deceasedMemberId);
    request.decisionDistrict = posting?.district ?? null;
  };
}

export function registerAppealRoutes(app: FastifyInstance, deps: AppDeps): void {
  const h = createAppealHandlers(deps);
  const r = app.withTypeProvider<ZodTypeProvider>();
  const adminSession = requireAdminSession(deps);
  const memberSession = requireMemberSession(deps);
  const scope = scopeResolutionHook(deps);
  const resolveDistrict = resolveAppealDistrict();
  const districtFromStash = (request: FastifyRequest): string | null => request.decisionDistrict ?? null;

  const requireAppealReview = requirePermissionHook(deps, APPEAL_REVIEW_KEY, { dimension: 'district', resolveValue: districtFromStash });
  const requireAppealVote = requirePermissionHook(deps, APPEAL_VOTE_KEY, { dimension: 'pariwar' });
  const requireAppealFinal = requirePermissionHook(deps, APPEAL_FINAL_KEY, { dimension: 'pariwar' });
  const requireClaimFile = requirePermissionHook(deps, CLAIM_FILE_KEY, { dimension: 'pariwar' });

  /**
   * EVERY stage's surface reads the case (Stage-1 District-Admin reviewer, Stage-2 panel voter, Stage-3 Trustee): any ONE of the three appeal keys admits it, each at
   * its own scope (6.16 review finding: the vote key alone locked the Stage-1 reviewers out). ⭐ Story 6.16a (F10) — through `requireAnyPermissionHook`, which enforces
   * the key the caller HOLDS: trying the three hooks in turn wrote two false `authz.denied` lines every time a District Admin opened an appeal. ⚠ The review key is
   * listed FIRST: a caller with none of the three is refused and logged under it, with the district (the line a District Admin of another district needs). The vote key is asked
   * at the PARIWAR, so a case whose member has no posting still opens for a Pariwar Admin (F13). MUST run after `resolveDistrict` / `resolveListDistrict`.
   */
  const requireAnyAppealAccess = requireAnyPermissionHook(deps, [
    { key: APPEAL_REVIEW_KEY, opts: { dimension: 'district', resolveValue: districtFromStash } },
    { key: APPEAL_VOTE_KEY, opts: { dimension: 'pariwar' } },
    { key: APPEAL_FINAL_KEY, opts: { dimension: 'pariwar' } },
  ]);
  /** The LISTS have no one district: the review key is asked at the caller's OWN (`resolveQueueScopeStash`), and each ROW at its own, in the handler. */
  const resolveListDistrict = resolveQueueScopeStash(APPEAL_REVIEW_KEY);
  const requireAppealList = requireAnyPermissionHook(deps, [
    {
      key: APPEAL_REVIEW_KEY,
      opts: {
        resolveDimension: (request: FastifyRequest): rbac.ScopeDimension => request.nomineeNameCheckQueueScope?.dimension ?? 'district',
        resolveValue: (request: FastifyRequest): string | null => request.nomineeNameCheckQueueScope?.value ?? null,
      },
    },
    { key: APPEAL_VOTE_KEY, opts: { dimension: 'pariwar' } },
    { key: APPEAL_FINAL_KEY, opts: { dimension: 'pariwar' } },
  ]);

  // ── AC1/AC7 — member self-initiate + status (member session; pariwar from the session). NOT an
  //    adjudication route (a claimant action) → deliberately excluded from the human-actor gate. ──
  r.post(
    '/api/v1/member/claims/:claimCaseId/appeal',
    { schema: { params: MemberClaimParam, body: InitiateAppealRequest, response: { 201: InitiateAppealResponse }, tags: [TAG] }, preHandler: [memberSession] },
    h.postMemberInitiate,
  );
  r.get(
    '/api/v1/member/claims/:claimCaseId/status',
    { schema: { params: MemberClaimParam, response: { 200: MemberClaimStatusResponse }, tags: [TAG] }, preHandler: [memberSession] },
    h.getMemberStatus,
  );

  // ── AC1/AR-61 — operator on-behalf initiate (admin session + helpline capability). Also NOT an
  //    adjudication route — the operator files on the claimant's behalf, they do not adjudicate. ──
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal',
    { schema: { params: ClaimParam, body: InitiateAppealRequest, response: { 201: InitiateAppealResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireClaimFile] },
    h.postOperatorInitiate,
  );

  // ── ⭐ Story 6.24a RF14 (b) — the HELPLINE appeal screen's read: the selected member's refused claims and whether each
  //    can be appealed now (the `-239` refusal's 90-day date). `claim.file` — the key the on-behalf initiate already
  //    requires, so an operator holding ONLY `claim.file` reaches both (⛔ no new permission key). ──
  r.get(
    '/api/v1/p/:pariwarId/admin/members/:memberId/appeals',
    { schema: { params: MemberParam, response: { 200: HelplineAppealClaimsResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireClaimFile] },
    h.getHelplineAppealClaims,
  );

  // ── Admin per-claim appeal case model (readable by any stage's adjudicator — the Stage surfaces render
  //    from it; `resolveDistrict` runs first so the Stage-1 branch of requireAnyAppealAccess can check it). ──
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal',
    { schema: { params: ClaimParam, response: { 200: AdminAppealCaseResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, requireAnyAppealAccess] },
    h.getCase,
  );

  // ── ⭐ Story 6.16a (AC2–AC4) — the two lists: the appeals THIS person may open. ⛔ A name, a reason or an audit line. ──
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/appeal/cases',
    { schema: { params: PariwarParam, querystring: AppealCasesQuery, response: { 200: AppealCasesResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveListDistrict, requireAppealList] },
    h.getCases,
  );

  // ── ⭐ Story 6.16a (AC10) — people by NAME: who may sit on this claim's panel, and who has decided a step here. ──
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/stage2/eligible',
    { schema: { params: ClaimParam, response: { 200: AppealEligiblePanelResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealVote] },
    h.getEligiblePanel,
  );
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/appeal/reviewers',
    { schema: { params: PariwarParam, response: { 200: AppealReviewersResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealVote] },
    h.getReviewers,
  );

  // ── AC2 — Stage-1 District-Admin review (district-gated; human-actor CI gate covers it). ──
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/stage1',
    { schema: { params: ClaimParam, body: AppealStage1ReviewRequest, response: { 201: AppealDecisionResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, requireAppealReview] },
    h.postStage1,
  );

  // ── AC3 — Stage-2 panel (pariwar-gated). finalize ADDS a step-up (after the permission hook). ──
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/stage2/open',
    { schema: { params: ClaimParam, body: AppealStage2OpenRequest, response: { 201: AppealPanelSessionResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealVote] },
    h.postStage2Open,
  );
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/stage2/vote',
    { schema: { params: ClaimParam, body: AppealStage2VoteRequest, response: { 201: AppealPanelVoteResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealVote] },
    h.postStage2Vote,
  );
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/stage2/finalize',
    { schema: { params: ClaimParam, body: AppealStage2FinalizeRequest, response: { 200: AppealPanelFinalizeResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealVote, requireStepUp(deps, APPEAL_STAGE2_FINALIZE_STEP_UP_CONTEXT)] },
    h.postStage2Finalize,
  );
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/stage2/cancel',
    { schema: { params: ClaimParam, body: AppealStage2CancelRequest, response: { 200: AppealPanelSessionResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealVote] },
    h.postStage2Cancel,
  );

  // ── AC4 — Stage-3 Trustee discretion, final (pariwar-gated + step-up). ──
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/stage3',
    { schema: { params: ClaimParam, body: AppealStage3DecideRequest, response: { 201: AppealDecisionResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealFinal, requireStepUp(deps, APPEAL_STAGE3_DECIDE_STEP_UP_CONTEXT)] },
    h.postStage3,
  );

  // ── AC6 — the decisions-by-reviewer audit query (pariwar-gated; bounded/clamped/forced-pagination). ──
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/appeal/decisions-by-reviewer',
    { schema: { params: PariwarParam, querystring: AppealDecisionsByReviewerQuery, response: { 200: AppealDecisionsByReviewerResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireAppealVote] },
    h.getDecisionsByReviewer,
  );

  // ── ⭐ Story 6.43 — what a FAMILY writes and sends with its review ─────────────────────────────────────────────────────────────────────────
  const f = createAppealFamilyHandlers(deps);
  const added = { 200: AppealFamilyAddedResponse, 201: AppealFamilyAddedResponse };

  // The app: the claimant's own acts, ⛔ adjudication. The limit is per ACCOUNT: without `preHandler` the session is not known yet and the key falls back to the address.
  const memberWrite: RouteRateLimit = { max: deps.config.writeRateMax, timeWindow: '1 minute', keyGenerator: perMemberKey, hook: 'preHandler' };
  r.post(
    '/api/v1/member/claims/:claimCaseId/appeal/words',
    { schema: { params: MemberClaimParam, body: MemberAppealWordsRequest, response: added, tags: [TAG] }, config: { rateLimit: memberWrite }, preHandler: [memberSession] },
    f.postMemberWords,
  );
  r.post(
    '/api/v1/member/claims/:claimCaseId/appeal/papers',
    { schema: { params: MemberClaimParam, querystring: AppealPaperUploadQuery, response: added, tags: [TAG], consumes: ['multipart/form-data'] }, config: { rateLimit: memberWrite }, preHandler: [memberSession] },
    f.postMemberPaper,
  );

  // The helpline: `claim.file`, with 6.41's own limits on codes.
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family/words/code',
    { schema: { params: ClaimParam, body: HelplineAppealWordsCodeRequest, response: { 200: HelplineCodeSendResponse }, tags: [TAG] }, preHandler: [adminSession, scope, requireClaimFile, helplineCodeSendThrottle(deps)] },
    f.postWordsCode,
  );
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family/words',
    {
      schema: { params: ClaimParam, body: HelplineAppealWordsRequest, response: { 200: HelplineAppealWordsResponse, 201: HelplineAppealWordsResponse }, tags: [TAG] },
      preHandler: [adminSession, scope, requireClaimFile, helplineCodeVerifyThrottle(deps)],
    },
    f.postHelplineWords,
  );

  // A paper by hand. ⚠ The review key first: a caller with neither is refused and logged under it (Trap 2).
  const requireReceiversRead = requireAnyPermissionHook(deps, [
    { key: APPEAL_REVIEW_KEY, opts: { dimension: 'district', resolveValue: districtFromStash } },
    { key: CLAIM_FILE_KEY, opts: { dimension: 'pariwar' } },
  ]);
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family/receivers',
    { schema: { params: ClaimParam, response: { 200: AppealPaperReceiversResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, requireReceiversRead] },
    f.getReceivers,
  );
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family/papers',
    { schema: { params: ClaimParam, querystring: AppealPaperUploadQuery, response: added, tags: [TAG], consumes: ['multipart/form-data'] }, preHandler: [adminSession, scope, resolveDistrict, requireAppealReview] },
    f.postStaffPaper,
  );

  // Reading. ⚠ The keys only ADMIT (F4): whether THIS person may open it is `familyAccess`, in the handler.
  const requireFamilyRead = requireAnyPermissionHook(deps, [
    { key: APPEAL_REVIEW_KEY, opts: { dimension: 'district', resolveValue: districtFromStash } },
    ...[APPEAL_VOTE_KEY, APPEAL_FINAL_KEY, 'cycle.freeze', 'claim.r9_vote', 'claim.decide_lapse_exception'].map((key) => ({ key, opts: { dimension: 'pariwar' as const } })),
  ]);
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family',
    { schema: { params: ClaimParam, response: { 200: AppealFamilyResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, requireFamilyRead] },
    f.getFamily,
  );
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family/papers/:paperId',
    { schema: { params: PaperParam, response: { 200: AppealFamilyPaperLinkResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, requireFamilyRead] },
    f.getPaper,
  );
  r.get(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family/papers/:paperId/pages/:page',
    { schema: { params: PaperPageParam, response: { 200: AppealFamilyPaperPageResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, requireFamilyRead] },
    f.getPaperPage,
  );
  r.post(
    '/api/v1/p/:pariwarId/admin/claims/:claimCaseId/appeal/family/papers/:paperId/darken',
    { schema: { params: PaperParam, body: AppealPaperDarkenRequest, response: { 200: AppealPaperDarkenResponse }, tags: [TAG] }, preHandler: [adminSession, scope, resolveDistrict, requireFamilyRead] },
    f.postDarken,
  );
}
