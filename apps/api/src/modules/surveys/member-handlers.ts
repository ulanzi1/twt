// Member-facing survey handlers — Story 10.15 (Task 7; AC6).
//
// The member app's polls surface: the list, one poll (Story 7.22: with the result once they have voted, and the
// trustees' decision), and the one-per-member vote. Two rules are inherited VERBATIM from Story 10.2's member helpdesk surface
// ([[project_helpdesk_member_surface_102]]) and are why this file exists separately from
// `handlers.ts`:
//
// ── RLS ──────────────────────────────────────────────────────────────────────────────────────────
// There is NO scope-resolution HOOK on a member route (that middleware also computes RBAC grants,
// which members do not have) — so each handler opens its OWN RLS-scoped tx via `openScopeTx` and
// passes `scopeTx.tx` to the domain. It NEVER persists through an unscoped pool.
//
// ── 404, not 403 ─────────────────────────────────────────────────────────────────────────────────
// The member JWT is the tenancy authority. A `:pariwarId` path segment that does not match it is a
// 404 — indistinguishable from a non-existent resource, so there is no cross-tenant existence oracle.
// A 403 would confirm the tenant exists. A `surveyId` from another tenant, or an unpublished draft,
// is likewise a 404 (RLS scopes the read, so a foreign id simply does not resolve).
//
// ── The write is gated FOUR ways, and the order matters ──────────────────────────────────────────
//   1. Turnstile (architecture §2.11/§5.8a) — a HEADER, verified before any DB work.
//   2. An `Idempotency-Key` claim — the first DB touch. A replay with the SAME key returns the
//      ORIGINAL 201 rather than the 409 a genuine second submission gets. ⚠ These two outcomes are
//      NOT the same event and must not be collapsed: a replay is one member submitting once over a
//      flaky network; a 409 is one member submitting twice.
//   3. The per-member FR-88 rate limit (in `member-routes.ts`, `hook:'preHandler'`).
//   4. The domain: the member must have JOINED (a 404 if not) and the poll must be OPEN by the DATABASE's clock (a 409 if not — expiry is enforced on the write
//      path, not merely hidden from the read), the answers must validate against the survey's own
//      questions (a 422 naming the offending `question_id`), and the composite PK enforces
//      one-response-per-member (a 409 on conflict — an idempotent INSERT, ⛔ never an upsert).

import type {
  MemberSurveyListItem,
  MemberSurveyListResponse,
  MemberSurveyResponse,
  SubmitSurveyResponseRequest,
  SubmitSurveyResponseResult,
} from '@twt/contracts';
import { SubmitSurveyResponseResult as SubmitSurveyResponseResultSchema } from '@twt/contracts';
import { type Db, idempotency, ids, pool as poolDomain, surveys as surveysDomain } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';

/**
 * How long a submit's idempotency claim is held. Sized with headroom over the worst-case
 * validate + insert runtime (the keyed-store TTL-sizing contract) — the same 300s the 10.2
 * member-ticket-create precedent uses. A response submit is a small JSON write, so the ceiling is
 * generous rather than tight.
 */
const SURVEY_SUBMIT_IDEMPOTENCY_TTL_SECONDS = 300;

/**
 * Project a poll → what the member's list shows. Deliberately narrower than the admin projection: no actor ids or names, no tone-signoff fields, no
 * audience, no `status`, no note — and ⭐ NO `response_threshold` (LBD-1). ⛔ Of a STOPPED poll nothing but that it was stopped: its words may be the mistake.
 * `valid_until` IS carried so the client can self-expire a cached survey without another round trip.
 */
function toListItem({ survey: row, view }: surveysDomain.MemberPollListItem): MemberSurveyListItem {
  const shown = view !== 'stopped';
  return {
    survey_id: row.surveyId,
    view,
    title: shown ? row.title : null,
    body: shown ? row.body : null,
    title_hi: shown ? row.titleHi : null,
    body_hi: shown ? row.bodyHi : null,
    valid_until: shown ? row.validUntil.toISOString() : null,
  };
}

const pair = (text: string | null, textHi: string | null) => (text === null || textHi === null ? null : { text, text_hi: textHi });

/** One poll as this member sees it. ⚠ WHAT that is (`view`, `result`, `decision`) is the domain's answer; ⛔ nothing is added here. */
function toMemberSurvey(poll: surveysDomain.MemberPoll): MemberSurveyResponse {
  const { survey, view, result, decision } = poll;
  return {
    ...toListItem(poll),
    // Passed through UNMAPPED — snake_case inner keys on both sides (the contracts round-trip guard).
    questions: view === 'stopped' ? [] : survey.questions,
    result: result === null ? null : { votes: result.votes, choices: result.choices.map((c) => ({ option_id: c.optionId, share_pct: c.sharePct })) },
    decision:
      decision === null
        ? null
        : {
            heading: decision.heading,
            option_ids: decision.row.optionIds,
            other: pair(decision.row.otherText, decision.row.otherTextHi),
            reason: pair(decision.row.reason, decision.row.reasonHi),
          },
  };
}

export function createMemberSurveyHandlers(deps: AppDeps) {
  /**
   * Read the authenticated member's (memberId, pariwarId) or fail 401; assert the path `pariwarId`
   * matches the session's. The 10.2 / 10.9 `memberCtx` contract, verbatim.
   */
  function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    const pathPariwarId = (request.params as { pariwarId?: string }).pariwarId;
    if (pathPariwarId && pathPariwarId !== pariwarIdStr) {
      throw new NotFoundError('Not found', 'survey.not_found');
    }
    return { memberIdStr, pariwarIdStr };
  }

  /** Read + verify the Turnstile token from the `x-turnstile-token` HEADER (the 10.2 posture — a
   *  header, so it is checked before the body is touched). 400 if absent, 403 if the verifier rejects. */
  async function requireTurnstile(request: FastifyRequest): Promise<void> {
    const raw = request.headers['x-turnstile-token'];
    const token = Array.isArray(raw) ? raw[0] : raw;
    if (!token || token.trim() === '') {
      throw new BadRequestError('An x-turnstile-token header is required', 'survey.turnstile_token_required');
    }
    const ok = await deps.turnstile.verify({ token: token.trim(), remoteIp: request.ip });
    if (!ok) {
      throw new ForbiddenError('Verification failed — please try again', 'survey.turnstile_failed');
    }
  }

  /** Read the caller-supplied `Idempotency-Key` header (required on submit). */
  function requireIdempotencyKey(request: FastifyRequest): string {
    const raw = request.headers['idempotency-key'];
    const key = Array.isArray(raw) ? raw[0] : raw;
    if (!key || key.trim() === '') {
      throw new BadRequestError('An Idempotency-Key header is required', 'survey.idempotency_key_required');
    }
    return key.trim();
  }

  const idempotencyStore = idempotency.createKeyedStore(deps.pool);

  /** A read in its own RLS-scoped transaction (see the header). */
  async function reading<T>(pariwarIdStr: string, read: (tx: Db) => Promise<T>): Promise<T> {
    const scopeTx = await openScopeTx(deps, pariwarIdStr);
    let ok = false;
    try {
      const out = await read(scopeTx.tx);
      ok = true;
      return out;
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }

  return {
    /** GET /api/v1/p/:pariwarId/member/surveys — the member's polls, open ones first. ⛔ No question, no result and no decision: they are on the poll itself. */
    async list(request: FastifyRequest): Promise<MemberSurveyListResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const q = request.query as { limit?: number; offset?: number };
      const [pariwarId, memberId] = [ids.pariwarId(pariwarIdStr), ids.memberId(memberIdStr)];
      const { items, hasMore, mayAsk } = await reading(pariwarIdStr, async (tx) => ({
        ...(await surveysDomain.listSurveysForMember(tx, pariwarId, memberId, await poolDomain.readClockAfterLock(tx), q)),
        // ⛔ Beside the list, never a filter on it: the list and the vote stay open to a member whom the app does not ask (Story 7.29, DL7).
        mayAsk: await surveysDomain.mayBeAskedToVote(tx, pariwarId, memberId),
      }));
      return { items: items.map(toListItem), next_offset: hasMore ? (q.offset ?? 0) + items.length : null, may_ask: mayAsk };
    },

    /** GET /api/v1/p/:pariwarId/member/surveys/:surveyId — one poll as this member sees it (Story 7.22), or the 404 of one that does not exist. */
    async get(request: FastifyRequest): Promise<MemberSurveyResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const { surveyId } = request.params as { surveyId: string };
      return toMemberSurvey(
        await reading(pariwarIdStr, async (tx) =>
          surveysDomain.getSurveyForMember(tx, ids.pariwarId(pariwarIdStr), ids.memberId(memberIdStr), ids.surveyId(surveyId), await poolDomain.readClockAfterLock(tx)),
        ),
      );
    },

    /**
     * POST /api/v1/p/:pariwarId/member/surveys/:surveyId/responses — record the member's response
     * (201, or the ORIGINAL 201 payload on an idempotent replay).
     *
     * ⚠ A REPLAY and a SECOND SUBMISSION are different events with different answers: the same
     * `Idempotency-Key` replays the original result; a genuine second submission is a 409 (LBD-6 —
     * one response per member, and submission is final). ⛔ Do not collapse them into an upsert "for
     * convenience"; it changes what the aggregate means.
     */
    async submit(request: FastifyRequest, reply: FastifyReply): Promise<SubmitSurveyResponseResult> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const { surveyId: surveyIdStr } = request.params as { surveyId: string };
      const body = request.body as SubmitSurveyResponseRequest;

      // (1) Turnstile bot-gate — the FIRST thing, before any DB work (FR-88; the 10.2 posture).
      await requireTurnstile(request);

      // (2) Idempotency claim — the first DB touch. A replay with the SAME key returns the original
      // 201 result instead of reaching the domain and 409-ing on the composite PK.
      const idempotencyKey = requireIdempotencyKey(request);
      // ⚠ The poll is part of the key: one key sent to two polls must not answer the second with the first's vote.
      const vote = { pariwarId: ids.pariwarId(pariwarIdStr), surveyId: ids.surveyId(surveyIdStr), memberId: ids.memberId(memberIdStr), answers: body.answers, attempt: idempotencyKey };
      const idemKey = `survey.member_response_submit:${pariwarIdStr}:${memberIdStr}:${vote.surveyId}:${idempotencyKey}`;
      const claimOutcome = await idempotencyStore.claim(idemKey, SURVEY_SUBMIT_IDEMPOTENCY_TTL_SECONDS);
      if (claimOutcome === 'already_claimed') {
        // ⭐ The same key with OTHER ticks is a member who changed their choice after a lost answer: the first vote stands, and they are told (M18).
        // ⚠ Asked whether or not a replay is stored: it may be gone (expired, or never recorded) while the vote is in. ⚠ And asked AFTER the replay is
        // read: a replay means the vote has committed, so the question cannot come too early for it (the first press may still be on its way).
        const stored = await idempotencyStore.getResult(idemKey);
        if (await reading(pariwarIdStr, (tx) => surveysDomain.hasOtherVote(tx, vote))) throw new surveysDomain.SurveyAlreadyRespondedError(vote.surveyId, true);
        const replay = stored === null ? null : SubmitSurveyResponseResultSchema.safeParse(stored);
        if (replay?.success) {
          void reply.status(201);
          return replay.data;
        }
        // [Review][Patch] — code review of 10-15-survey-poll (2026-08-17): a live claim whose stored
        // payload exists but fails `safeParse` (corrupt row, or a future schema change mid-deploy) was
        // previously indistinguishable from a genuinely in-flight attempt — both fell through to the
        // same "please wait and retry" 409. Logged separately so a real storage/shape problem doesn't
        // read as ordinary contention.
        if (stored !== null && !replay?.success) {
          request.log.error(
            { idemKey, issues: replay?.error?.issues },
            '[survey-idempotency] stored result failed to parse — treating as in-progress, but this is not ordinary contention',
          );
        }
        // A live claim with no recorded result yet — the original attempt is still in flight.
        throw new ConflictError(
          'A request with this Idempotency-Key is already in progress — please wait and retry',
          'survey.idempotency_in_progress',
        );
      }

      // ⭐ COMMIT FIRST, record after (Story 7.22, Task 4.4; `updatePosting` in `life-events/handlers.ts`). The other way round, a vote whose COMMIT failed
      // left a stored 201: pressing again answered "your vote is recorded" for a vote that is ⛔ not there.
      let committed = false;
      try {
        const scopeTx = await openScopeTx(deps, pariwarIdStr);
        let ok = false;
        let result: SubmitSurveyResponseResult;
        try {
          const row = await surveysDomain.recordResponse(scopeTx.tx, vote);
          ok = true;
          // ⛔ The recorded result carries NO choice — a replay returns the acknowledgement, not the vote (AC 7).
          result = { survey_id: row.surveyId, submitted_at: row.submittedAt.toISOString() };
        } finally {
          await closeScopeTx(scopeTx, ok); // rethrows a failed COMMIT, so `committed` stays false
        }
        committed = true;
        try {
          await idempotencyStore.recordResult(idemKey, result);
        } catch (err) {
          // The vote is in, so the member gets the 201. The key stays held: a retry with it waits (409), and the app then finds the vote by itself.
          request.log.error({ err, idemKey }, '[survey-idempotency] the vote is committed but its replay could not be recorded');
        }
        void reply.status(201);
        return result;
      } finally {
        // A failed attempt releases the claim so the member can press again. ⚠ This includes the 409 of a second vote: the retry reaches the domain and gets the
        // same honest 409, rather than "already in progress".
        if (!committed) await idempotencyStore.release(idemKey).catch(() => undefined);
      }
    },
  };
}
