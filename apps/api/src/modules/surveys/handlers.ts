// Survey/Poll admin handlers — Story 10.15 (Task 6; AC1/AC2/AC4/AC7/AC8); Story 7.22 (a trustee approves, two trustees decide).
//
// The WRITER's side (list, read, create, edit, send for approval, take back, discard), the TRUSTEE's side (approve, send back, stop, and the decision after the
// poll) and the results. The keys on the routes only ADMIT: who may act as a trustee is a `trustee_panel` grant at the Pariwar, asked by the domain and by
// migration 0272's triggers. The approval ADDITIONALLY records the non-author tone-review sign-off through the dedicated `ToneReviewAuditSink` (never the raw
// copy and never the raw questions — a `contentHash`).
//
// ── ⭐ COMMIT FIRST, then the audit line, then the notice (Story 7.22, Task 4.5) ─────────────────
// Every write commits HERE, ⛔ not in the lifecycle hook after the answer: a line for a write that never landed would be false, and a worker that is faster
// than the COMMIT reads "not published" and tells nobody, for good. When the answer to the COMMIT is lost, Postgres is asked (`settled-commit.ts`).
//
// ── The DERIVED display state is computed HERE, at the DATABASE's `now` ──────────────────────
// It is never stored, and a client that caches the DTO across a window boundary holds a stale value —
// which is correct: the server's clock is the authority (AC2).
//
// ── ⛔ NO HANDLER HERE JOINS A RESPONSE TO A MEMBER (LBD-3) ───────────────────────────────────
// `aggregate` returns counts. `freeText` returns `{answer_text, submitted_at}`. Neither the domain
// accessors nor these projections can carry a member id, and the DTOs `.strict()`-refuse one. There
// is no "who answered" handler, and adding one would be a NEW story with a new key and a DPDPA
// consent question attached.

import { createHash } from 'node:crypto';

import type {
  SurveyAggregateResponse,
  ApproveSurveyRequest,
  CreateSurveyRequest,
  EnterSurveyDecisionRequest,
  SendBackSurveyRequest,
  StopSurveyRequest,
  SurveyDecision,
  SurveyDetailResponse,
  SurveyDisplayState,
  SurveyFreeTextListResponse,
  SurveyListResponse,
  SurveyResponse,
  SurveysWaitingQuery,
  SurveysWaitingResponse,
  UpdateSurveyRequest,
} from '@twt/contracts';
import { SURVEYS_WAITING_MAX } from '@twt/contracts';
import { audit, type Db, ids, pool as poolDomain, type schema, surveys as surveysDomain } from '@twt/domain';
import { getLogger } from '@twt/logger';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError, UnauthorizedError } from '../../http-errors.js';
import { CommitOutcomeUnknownError, commitScopeTx } from '../../lib/settled-commit.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { holdsPermission, loadGlobalActorGrants } from '../rbac/index.js';
import { recordToneReviewSignoff } from '../tone-review/index.js';
import { fromTrigger } from './refusals.js';

/** Write polls: create, edit, send, take back, discard. */
export const SURVEY_MANAGE_KEY = 'survey.manage';
/** A trustee's acts (Story 7.22). ⚠ It admits; the grant decides. */
export const SURVEY_APPROVE_KEY = 'survey.approve';

/**
 * The audit action names (Story 7.22, AC 17: each act has its own line; ⛔ none holds the poll's words, a note, a reason or a choice) (Story 1.10 taxonomy — dotted, past-tense).
 *
 * ⚠ `survey.responses_viewed` is the odd one out: it audits a READ, not a write. It is here because
 * the free-text read is the one place an admin sees member-authored personal data (LBD-3), and an
 * unaudited read of PII is exactly the access nobody can later account for. It carries the survey id
 * and the audited question — ⛔ never the answer content, and — [Review][Patch] — code review of
 * 10-15-survey-poll (2026-08-17), resolved: NOT a count either. `requestPayloadHash` is a one-way
 * digest, so nothing hashed into it is later recoverable; the load-bearing fact this line proves is
 * WHO viewed WHICH question's answers, not how many. (Three prior copies of this "carries a count"
 * claim — here and at `handlers.ts`'s `freeText` docstring and `read.ts`'s equivalent — were never
 * implemented and have been corrected rather than built, per that decision.)
 *
 * ⚠ There is deliberately no `survey.revised` sibling to 10.9's `banner.revised`: nothing in an approved poll changes.
 */
type SurveyAuditAction =
  | 'survey.created'
  | 'survey.updated'
  | 'survey.sent_for_approval'
  | 'survey.taken_back'
  | 'survey.sent_back'
  | 'survey.approved'
  | 'survey.stopped'
  | 'survey.closed'
  | 'survey.decision_entered'
  | 'survey.decision_approved'
  | 'survey.decision_withdrawn'
  | 'survey.responses_viewed';

type SurveyRow = schema.SurveyRow;

const iso = (d: Date | null | undefined): string | null => (d ? d.toISOString() : null);

const pair = (text: string | null, textHi: string | null): { text: string; text_hi: string } | null =>
  text === null || textHi === null ? null : { text, text_hi: textHi };

function toDecision(d: schema.SurveyDecisionRow, actorId: string): SurveyDecision {
  return {
    decision_id: d.decisionId,
    option_ids: d.optionIds,
    other: pair(d.otherText, d.otherTextHi),
    reason: pair(d.reason, d.reasonHi),
    entered_by_display: d.enteredByDisplay,
    entered_at: d.enteredAt.toISOString(),
    entered_by_you: d.enteredByActorId === actorId,
    approved_by_display: d.approvedByDisplay,
    approved_at: iso(d.approvedAt),
  };
}

/** Project a domain row → the admin wire DTO (camelCase → snake_case) + the derived display state + the decision that stands. */
function toSurveyResponse(row: SurveyRow, decision: schema.SurveyDecisionRow | undefined, actorId: string, now: Date): SurveyResponse {
  return {
    survey_id: row.surveyId,
    pariwar_id: row.pariwarId,
    title: row.title,
    body: row.body,
    title_hi: row.titleHi,
    body_hi: row.bodyHi,
    // ⭐ Passed through UNMAPPED — the questionnaire's inner keys are snake_case on both sides
    // (domain `surveys/types.ts`), which is what the contracts round-trip sync-guard pins.
    questions: row.questions,
    audience_scope: row.audienceScope,
    audience_scope_value: row.audienceScopeValue,
    valid_from: row.validFrom.toISOString(),
    valid_until: row.validUntil.toISOString(),
    response_threshold: row.responseThreshold,
    status: row.status,
    display_state: surveysDomain.deriveSurveyDisplayState(row, now),
    created_by_actor_id: row.createdByActorId,
    tone_signoff_content_hash: row.toneSignoffContentHash,
    tone_signoff_reviewed_at: iso(row.toneSignoffReviewedAt),
    tone_signoff_reviewed_by: row.toneSignoffReviewedBy,
    published_at: iso(row.publishedAt),
    closed_at: iso(row.closedAt),
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    submission: row.submission,
    submitted_at: iso(row.submittedAt),
    returned: row.returnedAt === null ? null : { by_display: row.returnedByDisplay!, note: row.returnedNote!, at: row.returnedAt.toISOString() },
    approved_by_display: row.approvedByDisplay,
    stopped: row.closedByDisplay === null ? null : { by_display: row.closedByDisplay, note: row.closedNote! },
    written_by_you: (row.writerActorIds as readonly string[]).includes(actorId),
    decision: decision === undefined ? null : toDecision(decision, actorId),
  };
}

/**
 * The DERIVED display states that map onto a stored status, for narrowing the scan.
 *
 * ⚠ `draft` / `waiting` share `status='draft'`, and `scheduled` / `open` / `expired` share `status='published'` and differ only by the clock, so
 * the SQL predicate can narrow the scan but cannot answer the question — the final filter is
 * the pure derivation applied below. ⛔ Do not "optimise" this into a `now()` comparison in SQL: that
 * would be a second implementation of `deriveSurveyDisplayState`, drifting the first time either
 * changed ([[project_yogdaan_status_derivation_convention]]).
 */
const DISPLAY_STATE_TO_STATUSES: Readonly<Record<SurveyDisplayState, readonly schema.SurveyStatus[]>> = {
  draft: ['draft'],
  waiting: ['draft'],
  scheduled: ['published'],
  open: ['published'],
  expired: ['published'],
  closed: ['closed'],
};

interface ActorCtx {
  actorId: string;
  pariwarId: ids.PariwarId;
  traceId: string;
}

export function createSurveyHandlers(deps: AppDeps) {
  function ctxOf(request: FastifyRequest): ActorCtx {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    return { actorId, pariwarId: ids.pariwarId(scopeTx.pariwarId), traceId: request.requestContext.traceId };
  }

  /** Fire-and-forget action audit (Story 1.10 global chain) — never throws into the request path. */
  function emitAudit(ctx: ActorCtx, action: SurveyAuditAction, surveyId: string, status: number): void {
    const input: audit.AuditEntryInput = {
      pariwarId: ctx.pariwarId,
      actorId: ctx.actorId,
      actorRole: null,
      action,
      resourceLocator: surveysDomain.surveyResourceLocator(surveyId),
      // ⛔ The authored copy, the questions and every answer are NEVER audited; hash the non-secret
      // locator+action for the payload digest.
      requestPayloadHash: auditPayloadHash(action, surveyId),
      responseStatus: status,
      traceId: ctx.traceId,
    };
    void audit.writeAuditEntry(deps.servicePool, input).catch((err: unknown) => {
      getLogger().error({ component: 'survey-audit', action, err }, 'failed to persist action audit line');
    });
  }

  const clock = (tx: Db): Promise<Date> => poolDomain.readClockAfterLock(tx);

  /** One poll with the decision that stands, as this reader sees it. */
  async function project(tx: Db, ctx: ActorCtx, row: SurveyRow): Promise<SurveyResponse> {
    const decision = (await surveysDomain.listStandingDecisions(tx, ctx.pariwarId, [row.surveyId])).get(row.surveyId);
    return toSurveyResponse(row, decision, ctx.actorId, await clock(tx));
  }

  const holdsManage = holdsPermission(SURVEY_MANAGE_KEY, { dimension: 'pariwar' });
  /** ⭐ `can_act` is the trustee GRANT, ⛔ not the key: a Super Admin holds the key and can do nothing here. */
  const standing = async (request: FastifyRequest, ctx: ActorCtx) => ({
    can_write: await holdsManage(request),
    can_act: await surveysDomain.isSurveyTrustee(request.scopeTx!.tx, ctx.pariwarId, ctx.actorId),
  });

  const surveyIdOf = (request: FastifyRequest): ids.SurveyId => ids.surveyId((request.params as { surveyId: string }).surveyId);

  /** One write: the act, the answer, the COMMIT, and ⛔ only then the audit line. A refusal by 0272's triggers is the refusal it backs up. */
  async function write(
    request: FastifyRequest,
    ctx: ActorCtx,
    action: SurveyAuditAction,
    run: (tx: Db) => Promise<SurveyRow>,
    status = 200,
  ): Promise<SurveyResponse> {
    const scopeTx = request.scopeTx!;
    let answer: SurveyResponse;
    try {
      answer = await project(scopeTx.tx, ctx, await run(scopeTx.tx));
    } catch (err) {
      throw fromTrigger(err, (request.params as { surveyId?: string }).surveyId ?? '');
    }
    // `closeScopeTx` marks it closed, so the lifecycle hook's own close does nothing.
    if ((await commitScopeTx(deps.pool, scopeTx)) !== 'committed') {
      request.log.error({ surveyId: answer.survey_id, action }, '[surveys] the outcome of the COMMIT is unknown: look at the poll');
      throw new CommitOutcomeUnknownError('survey.outcome_unknown');
    }
    emitAudit(ctx, action, answer.survey_id, status);
    return answer;
  }

  /** What every act of a trustee names. ⚠ Their display name is stored with the act; without one the act is refused (409), ⛔ no fallback. */
  async function trusteeAct(request: FastifyRequest, ctx: ActorCtx): Promise<surveysDomain.SurveyTrusteeActInput> {
    const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
    if (actorDisplay === null) throw new AdminDisplayNameMissingError(ctx.actorId);
    return { pariwarId: ctx.pariwarId, surveyId: surveyIdOf(request), actorId: ids.userId(ctx.actorId), actorDisplay };
  }

  /** An act on the decision answers with its poll. */
  const pollOf = (tx: Db, by: surveysDomain.SurveyTrusteeActInput): Promise<SurveyRow> => surveysDomain.getSurveyOrThrow(tx, by.pariwarId, by.surveyId);
  const settle = (action: SurveyAuditAction, act: typeof surveysDomain.approveDecision) =>
    async function settleDecision(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      const by = await trusteeAct(request, ctx);
      const decisionId = ids.surveyDecisionId((request.params as { decisionId: string }).decisionId);
      return write(request, ctx, action, async (tx) => {
        await act(tx, { ...by, decisionId });
        return pollOf(tx, by);
      });
    };

  return {
    /** GET the Pariwar's surveys (paginated, derived-display-state filterable), each with the decision that stands. */
    async list(request: FastifyRequest): Promise<SurveyListResponse> {
      const ctx = ctxOf(request);
      const tx = request.scopeTx!.tx;
      const q = request.query as { display_state?: SurveyDisplayState; limit?: number; offset?: number };
      // Capped at 199, one below the domain accessor's hard `clampLimit` ceiling (200) — the
      // "fetch one extra to detect hasMore" trick requests `limit + 1`, and if that itself hit 201 it
      // would be re-clamped back to 200, making `hasMore` always false at the boundary (the 10.5
      // news-list finding, applied here rather than repeated).
      const limit = clampInt(q.limit, 50, 199);
      const offset = Math.max(0, Number(q.offset ?? 0) || 0);
      const rows = await surveysDomain.listSurveysForPariwar(tx, ctx.pariwarId, {
        ...(q.display_state ? { statuses: DISPLAY_STATE_TO_STATUSES[q.display_state] } : {}),
        ...(q.display_state === 'waiting' || q.display_state === 'draft' ? { sent: q.display_state === 'waiting' } : {}),
        limit: limit + 1,
        offset,
      });
      const now = await clock(tx);
      // ⭐ The DERIVED filter, applied after the SQL narrowing — see DISPLAY_STATE_TO_STATUSES.
      // ⚠ `hasMore` is read off the RAW rows (Story 7.22): read off the filtered ones, a poll that waits behind a page of drafts was never reachable.
      // So a filtered page may be shorter than `limit` and still have a next one.
      const page = rows.slice(0, limit).filter((r) => !q.display_state || surveysDomain.deriveSurveyDisplayState(r, now) === q.display_state);
      const decisions = await surveysDomain.listStandingDecisions(tx, ctx.pariwarId, page.map((r) => r.surveyId));
      return {
        items: page.map((r) => toSurveyResponse(r, decisions.get(r.surveyId), ctx.actorId, now)),
        next_offset: rows.length > limit ? offset + limit : null,
        ...(await standing(request, ctx)),
      };
    },

    /** GET a single survey (admin), and what this reader may do. */
    async get(request: FastifyRequest): Promise<SurveyDetailResponse> {
      const ctx = ctxOf(request);
      const tx = request.scopeTx!.tx;
      const row = await surveysDomain.getSurveyOrThrow(tx, ctx.pariwarId, surveyIdOf(request));
      return { ...(await project(tx, ctx, row)), ...(await standing(request, ctx)) };
    },

    /** POST create a draft. */
    async create(request: FastifyRequest, reply: FastifyReply): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      const body = request.body as CreateSurveyRequest;
      const answer = await write(
        request,
        ctx,
        'survey.created',
        (tx) =>
          surveysDomain.createDraft(tx, {
            pariwarId: ctx.pariwarId,
            title: body.title ?? null,
            body: body.body ?? null,
            titleHi: body.title_hi ?? null,
            bodyHi: body.body_hi ?? null,
            questions: body.questions ?? [],
            audienceScope: body.audience_scope,
            audienceScopeValue: body.audience_scope_value ?? null,
            validFrom: new Date(body.valid_from),
            validUntil: new Date(body.valid_until),
            responseThreshold: body.response_threshold ?? null,
            createdByActorId: ids.userId(ctx.actorId),
          }),
        201,
      );
      void reply.status(201);
      return answer;
    },

    /** PATCH edit a DRAFT. Whether it still is one is the DOMAIN's answer; whoever changes it becomes one of its writers (Story 7.22, AC 2). */
    async update(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      const body = request.body as UpdateSurveyRequest;
      const patch: surveysDomain.UpdateSurveyPatch = {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...(body.body !== undefined ? { body: body.body } : {}),
        ...(body.title_hi !== undefined ? { titleHi: body.title_hi } : {}),
        ...(body.body_hi !== undefined ? { bodyHi: body.body_hi } : {}),
        ...(body.questions !== undefined ? { questions: body.questions } : {}),
        ...(body.audience_scope !== undefined ? { audienceScope: body.audience_scope } : {}),
        ...(body.audience_scope_value !== undefined ? { audienceScopeValue: body.audience_scope_value } : {}),
        ...(body.valid_from !== undefined ? { validFrom: new Date(body.valid_from) } : {}),
        ...(body.valid_until !== undefined ? { validUntil: new Date(body.valid_until) } : {}),
        ...(body.response_threshold !== undefined ? { responseThreshold: body.response_threshold } : {}),
      };
      return write(request, ctx, 'survey.updated', (tx) => surveysDomain.updateSurvey(tx, ctx.pariwarId, surveyIdOf(request), patch, ids.userId(ctx.actorId)));
    },

    /** POST send — the writer sends a finished draft for approval (AC 1, 2). */
    async send(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      return write(request, ctx, 'survey.sent_for_approval', (tx) => surveysDomain.sendForApproval(tx, ctx.pariwarId, surveyIdOf(request), ids.userId(ctx.actorId)));
    },

    /** POST take-back — the writer takes back a poll that waits, to change it. */
    async takeBack(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      return write(request, ctx, 'survey.taken_back', (tx) => surveysDomain.takeBack(tx, ctx.pariwarId, surveyIdOf(request)));
    },

    /** POST close — the writer discards a draft. Terminal. */
    async close(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      return write(request, ctx, 'survey.closed', (tx) => surveysDomain.close(tx, ctx.pariwarId, surveyIdOf(request)));
    },

    /**
     * POST approve — a trustee who did not write it approves the poll they read (AC 2 to 4), then the notice is queued for the instant it opens.
     *
     * ⚠ THE ORDER: COMMIT (in `write`), the audit lines, the job. ⚠ The enqueue is BEST-EFFORT and never fails the request (10.15 AC8). ⛔ The fan-out itself is
     * NOT performed here: it needs MEMBER Tier-1 field crypto and this is the admin-identity request path (the 10.4 crypto boundary).
     */
    async approve(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      const { submission } = request.body as ApproveSurveyRequest;
      const by = await trusteeAct(request, ctx);
      let done: surveysDomain.ApproveSurveyResult | undefined;
      const answer = await write(request, ctx, 'survey.approved', async (tx) => {
        done = await surveysDomain.approve(tx, { ...by, submission });
        return done.row;
      });
      const { row, signoff } = done!;
      // The sign-off through the dedicated audit seam (tone_review.signoff — NOT the auth taxonomy, and NO raw copy or raw questions: only the contentHash).
      recordToneReviewSignoff(deps, {
        reviewedBy: signoff.reviewedBy,
        resourceLocator: signoff.resourceLocator,
        contentHash: signoff.contentHash,
        pariwarId: ctx.pariwarId,
        traceId: ctx.traceId,
      });
      await deps.surveyPublishQueue
        ?.enqueuePublish({
          surveyId: row.surveyId,
          pariwarId: ctx.pariwarId,
          requestId: ctx.traceId,
          actorId: ctx.actorId,
          traceId: ctx.traceId,
          startAfter: row.validFrom,
        })
        .catch((err: unknown) => request.log.warn({ err }, 'survey: publish fan-out enqueue failed'));
      return answer;
    },

    /** POST send-back — a trustee who did not write it sends the poll back with a note (AC 2). */
    async sendBack(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      const { submission, note } = request.body as SendBackSurveyRequest;
      const by = await trusteeAct(request, ctx);
      return write(request, ctx, 'survey.sent_back', (tx) => surveysDomain.sendBack(tx, { ...by, submission, note }));
    },

    /** POST stop — a trustee stops an approved poll because of a mistake (AC 8). */
    async stop(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      const { note } = request.body as StopSurveyRequest;
      const by = await trusteeAct(request, ctx);
      return write(request, ctx, 'survey.stopped', (tx) => surveysDomain.stop(tx, { ...by, note }));
    },

    /** POST decisions — after the end, a trustee writes what is decided (AC 9, 10). ⛔ Whether a reason is owed is worked out by the domain, from the votes. */
    async enterDecision(request: FastifyRequest): Promise<SurveyResponse> {
      const ctx = ctxOf(request);
      const body = request.body as EnterSurveyDecisionRequest;
      const by = await trusteeAct(request, ctx);
      const sentence = (s: { text: string; text_hi: string } | null) => (s === null ? null : { en: s.text, hi: s.text_hi });
      return write(request, ctx, 'survey.decision_entered', async (tx) => {
        await surveysDomain.enterDecision(tx, { ...by, optionIds: body.option_ids, other: sentence(body.other), reason: sentence(body.reason) });
        return pollOf(tx, by);
      });
    },

    /** POST decisions/:decisionId/approve — a DIFFERENT trustee; from now on members see it. */
    approveDecision: settle('survey.decision_approved', surveysDomain.approveDecision),
    /** POST decisions/:decisionId/withdraw — any trustee, while it waits. */
    withdrawDecision: settle('survey.decision_withdrawn', surveysDomain.withdrawDecision),

    /**
     * GET /api/v1/admin/surveys/waiting — the lines on every console page (AC 13), ACTOR-SCOPED. A trustee sees what waits for them in the Pariwars where they
     * hold a `trustee_panel` grant; anyone else, a Super Admin included, gets `[]` with ⛔ no denial line (it is fetched on EVERY page).
     *
     * ⭐ DELIBERATE (checklist family 9), the shape of `pool-fixed-amount/handlers.ts` `getMissing`: `[adminSession]` only, and a BYPASSRLS read on
     * `deps.serviceDb` with the Pariwar set bound EXPLICITLY. The gate is THIS function's grant check. RE-EXAMINE when a tenant-deactivation predicate ships
     * (a deactivated Pariwar must stop showing) or anybody but a trustee may act on a poll.
     */
    async waiting(request: FastifyRequest): Promise<SurveysWaitingResponse> {
      const actorId = request.requestContext.actorId;
      if (!actorId) throw new Error('[surveys] the waiting read ran without an admin session');
      const grants = await loadGlobalActorGrants(deps.servicePool, actorId);
      const pariwarIds = [...new Set(grants.filter((g) => g.role === 'trustee_panel' && g.scopeDimension === 'pariwar').map((g) => g.pariwarId))];
      if (pariwarIds.length === 0) return { items: [] };
      const limit = Math.min((request.query as SurveysWaitingQuery).limit ?? SURVEYS_WAITING_MAX, SURVEYS_WAITING_MAX);
      const rows = await surveysDomain.listSurveysWaitingFor(deps.serviceDb, pariwarIds, actorId, await clock(deps.serviceDb));
      return { items: rows.slice(0, limit).map((r) => ({ pariwar_id: r.pariwarId, display_name: r.displayNameEn, kind: r.kind })) };
    },

    /**
     * GET the aggregate results (AC7).
     *
     * ⛔ Counts only. The domain accessor selects `answers` and nothing else, folds through the pure
     * `aggregateResponses`, and the DTO has no field that could hold an identifier. Deliberately NOT
     * audited as a PII read: an aggregate is not personal data — the free-text read below is, and
     * that one IS audited.
     */
    async aggregate(request: FastifyRequest): Promise<SurveyAggregateResponse> {
      const ctx = ctxOf(request);
      const { surveyId } = request.params as { surveyId: string };
      const agg = await surveysDomain.getSurveyAggregate(
        request.scopeTx!.tx,
        ctx.pariwarId,
        ids.surveyId(surveyId),
      );
      const choices = (agg.questions[0]?.option_counts ?? []).map((c) => ({ optionId: c.option_id, count: c.count }));
      return { survey_id: surveyId, ...agg, leading_option_ids: surveysDomain.leadingOptionIds(choices) };
    },

    /**
     * GET the UNATTRIBUTED free-text answers to one question (AC7, LBD-3).
     *
     * ⭐ THIS IS THE ONE READ THAT SEES MEMBER-AUTHORED PERSONAL DATA, so it is the one read that
     * writes an audit line — carrying the survey id and the audited question, ⛔ never the answer
     * content and (code review of 10-15-survey-poll, 2026-08-17) never a count either, since the
     * payload field is a one-way hash. Free text is PII tier 3 at best: never logged, never in an
     * audit payload, and with no export path in v1 (Story 10.7's reports library is the seam if one is
     * ever wanted).
     */
    async freeText(request: FastifyRequest): Promise<SurveyFreeTextListResponse> {
      const ctx = ctxOf(request);
      const { surveyId, questionId } = request.params as { surveyId: string; questionId: string };
      const q = request.query as { limit?: number; offset?: number };
      const limit = clampInt(q.limit, 50, 199);
      const offset = Math.max(0, Number(q.offset ?? 0) || 0);
      const rows = await surveysDomain.listFreeTextAnswers(
        request.scopeTx!.tx,
        ctx.pariwarId,
        ids.surveyId(surveyId),
        questionId,
        { limit: limit + 1, offset },
      );
      const hasMore = rows.length > limit;
      const page = hasMore ? rows.slice(0, limit) : rows;
      emitAudit(ctx, 'survey.responses_viewed', surveyId, 200);
      return {
        items: page.map((r) => ({ answer_text: r.answer_text, submitted_at: r.submitted_at.toISOString() })),
        next_offset: hasMore ? offset + limit : null,
      };
    },
  };
}

function clampInt(v: unknown, def: number, cap: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return def;
  return Math.max(1, Math.min(Math.trunc(n), cap));
}

/** A non-secret digest of the audited coordinates (⛔ never the copy, the questions or an answer). */
function auditPayloadHash(action: string, surveyId: string): string {
  return createHash('sha256').update(`${action}:${surveyId}`, 'utf8').digest('hex');
}
