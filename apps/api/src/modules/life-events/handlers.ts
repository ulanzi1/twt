// Life Events panel handlers — Story 3.9 (Task 5; AC1/AC4/AC5).
//
// The member self-service SURFACE for life changes (FR-5). Four sub-types, but only TWO are built
// here — address + posting (the nominee + medical sub-types REUSE the existing 3.4 declare / 3.5
// submit SERVICES unchanged, wired as gated ROUTES in routes.ts). Plus the GET summary read that
// hydrates the panel index.
//
// ── Scope-tx discipline (mirror nominee.handlers.ts) ─────────────────────────────────────
// `requireMemberSession` sets `request.requestContext.{actorId,pariwarId}` but does NOT open a
// scope tx, so each handler opens its own (`openScopeTx`) and the projector gets the raw
// `scopeTx.client`. The append write + event append + state projection run inside ONE scope tx so a
// torn view never exists; the audit line fires AFTER buildSummary succeeds + ok is set (so a
// rollback never leaves a phantom audit — nominee.handlers.ts:158).
//
// ── PII discipline (R1) ──────────────────────────────────────────────────────────────────
// The address line is Tier-1 encrypted in the handler before the accessor sees it; the event
// payload + audit carry ONLY a presence marker — NEVER the raw address bytes. The posting district
// is non-PII geographic plaintext (safe in the column + event). The summary echoes presence flags +
// counts, never raw bytes.

import {
  type AddressUpdateRequest,
  LifeEventsSummaryResponse,
  type LifeEventsSummaryResult,
  type MemberDesignationRequest,
  type MemberDesignationResponse,
  type PostingHistoryQuery,
  type PostingHistoryResponse,
  type PostingUpdateRequest,
  type WorkplaceAnswerRequest,
  WorkplaceAnswerResponse,
  type WorkplaceAnswerRefusalCode,
  type WorkplaceDistrictsQuery,
  type WorkplaceDistrictsResponse,
  type WorkplaceSearchQuery,
  type WorkplaceSearchResponse,
} from '@twt/contracts';
import {
  claim as claimDomain,
  idempotency,
  ids,
  medical as medicalDomain,
  member as memberDomain,
  nominee as nomineeDomain,
} from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ApiError, BadRequestError, ConflictError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import type { ScopeTx } from '../../types.js';
import { encryptAddressLine } from './address-crypto.js';

/**
 * Lifecycle states in which a Life Events update is rejected (terminal — mirror nominee/medical). ⭐ Story 6.36c (RV1 (i)):
 * the ONE set `@twt/domain` exports — the home prompts' workplace flags read the same one (⛔ a copy).
 */
const TERMINAL_STATES: ReadonlySet<string> = new Set(memberDomain.MEMBER_POSTING_TERMINAL_STATES);

/**
 * How long a posting write's idempotency claim — and its recorded result — is held. ⚠ [Review][Patch] 2026-10-15: was 300 s. The
 * picker keeps ONE key per answer and re-sends it on every retry, and the keyed store answers `already_claimed` with ⛔ result
 * once `expires_at` has passed — so a retry of the SAME answer six minutes after a lost response was a 409 until the hourly
 * vacuum, then a SECOND posting row (AC4: *"a replay returns the same result, ⛔ a second row"*). 24 h, the peer-request
 * precedent (`claims.peer-request.handlers.ts`), outlives any member's retry window.
 */
const POSTING_IDEMPOTENCY_TTL_SECONDS = 24 * 60 * 60;

/** The recorded result of a designation save — the row's id (`{ designationId }`); `null` for anything else. */
function storedDesignationId(stored: unknown): ids.MemberDesignationId | null {
  const id = (stored as { designationId?: unknown } | null)?.designationId;
  return typeof id === 'string' ? ids.memberDesignationId(id) : null;
}

/** The 422 messages — non-sensitive, ⛔ ever the member's input (they reach logs). ONE code per family (AC4). */
const WORKPLACE_REFUSAL_MESSAGES: Record<memberDomain.WorkplaceRefusalCode, string> = {
  'workplace.not_found': 'That workplace is not on the list',
  'workplace.district_not_found': 'That district is not on the list',
  'workplace.start_date_invalid': 'That start date cannot be used',
  'workplace.typed_name_invalid': 'That workplace name cannot be used',
  'workplace.choice_unavailable': 'That choice is not available for this Pariwar',
};

/** A domain refusal → the handler's 422 (AC4). */
function refuse(code: memberDomain.WorkplaceRefusalCode): never {
  throw new ApiError(422, code, WORKPLACE_REFUSAL_MESSAGES[code]);
}

/** Story 6.36c (AC4) — the answer route's refusals' messages. ⛔ The member's input in a message. */
const WORKPLACE_ANSWER_MESSAGES: Record<WorkplaceAnswerRefusalCode, string> = {
  'workplace.request_not_found': 'No such workplace request',
  'workplace.request_closed': 'That suggestion is no longer open',
  'workplace.suggestion_stale': 'That suggestion can no longer be used — it has gone back for review',
  'workplace.suggestion_changed': 'That suggestion has changed — please look at it again',
  'workplace.start_date_invalid': 'That start date cannot be used',
};

/** The status of each answer refusal. */
const WORKPLACE_ANSWER_STATUS: Record<WorkplaceAnswerRefusalCode, 404 | 409 | 422> = {
  'workplace.request_not_found': 404,
  'workplace.request_closed': 409,
  'workplace.suggestion_stale': 409,
  // Code review round 2 — the body's `workplaceId` is ⛔ the request's current suggestion (a stale screen): ⛔ state change.
  'workplace.suggestion_changed': 409,
  'workplace.start_date_invalid': 422,
};

/** ⭐ Review — the SAME typed-subclass dispatch as `workplaces/handlers.ts`'s `refuse()`, so `instanceof NotFoundError` /
 * `ConflictError` checks behave consistently for both modules' errors (⛔ a bare `ApiError` for every status). */
function refuseAnswer(code: WorkplaceAnswerRefusalCode): never {
  const status = WORKPLACE_ANSWER_STATUS[code];
  const message = WORKPLACE_ANSWER_MESSAGES[code];
  if (status === 404) throw new NotFoundError(message, code);
  if (status === 409) throw new ConflictError(message, code);
  throw new ApiError(422, code, message);
}

export function createLifeEventsHandlers(deps: AppDeps) {
  const enc = deps.encryption;
  const idempotencyStore = idempotency.createKeyedStore(deps.pool);

  /** Release a claim whose attempt failed — three tries with a short back-off (the pool may be what failed); never throws. */
  async function releaseClaimWithRetry(idemKey: string): Promise<void> {
    for (const waitMs of [0, 200, 800]) {
      if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
      try {
        await idempotencyStore.release(idemKey);
        return;
      } catch {
        // retry
      }
    }
  }

  /** Read the caller-supplied `Idempotency-Key` header (required on the posting write — AC4). */
  function requireIdempotencyKey(request: FastifyRequest): string {
    const raw = request.headers['idempotency-key'];
    const key = Array.isArray(raw) ? raw[0] : raw;
    if (!key || key.trim() === '') {
      throw new BadRequestError('An Idempotency-Key header is required', 'life_events.idempotency_key_required');
    }
    return key.trim();
  }

  /** Read the authenticated member's (memberId, pariwarId) or fail 401. */
  function memberCtx(request: FastifyRequest): { memberIdStr: string; pariwarIdStr: string } {
    const memberIdStr = request.requestContext.actorId;
    const pariwarIdStr = request.requestContext.pariwarId;
    if (!memberIdStr || !pariwarIdStr) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    return { memberIdStr, pariwarIdStr };
  }

  /** Assemble the NON-PII panel summary from the current row-sets across all four sub-types. */
  async function buildSummary(
    scopeTx: ScopeTx,
    pariwarId: ids.PariwarId,
    memberId: ids.MemberId,
  ): Promise<LifeEventsSummaryResult> {
    const [nominees, addressLatest, postingLatest, retiredEver, disclosures] = await Promise.all([
      nomineeDomain.getMemberNominees(scopeTx.tx, pariwarId, memberId),
      memberDomain.getMemberAddressLatest(scopeTx.tx, pariwarId, memberId),
      memberDomain.getMemberPostingLatest(scopeTx.tx, pariwarId, memberId),
      // Retirement is a one-way permanent flag (first-ever row where is_retirement=true).
      // Epic 4 Story 4.5 anchors retired_at on this; using latest-row would mislead users
      // who file a later non-retirement district change (review D2).
      memberDomain.getMemberPostingRetiredEver(scopeTx.tx, pariwarId, memberId),
      medicalDomain.getMedicalDisclosures(scopeTx.tx, pariwarId, memberId),
    ]);
    return {
      nominees: { declared: nominees.length > 0, count: nominees.length },
      address: { recorded: addressLatest !== null },
      posting: {
        recorded: postingLatest !== null,
        is_retirement: retiredEver,
      },
      medical: { disclosed: disclosures.length > 0, disclosure_count: disclosures.length },
    };
  }

  /**
   * Guard: check member existence first (getMemberStateAt is non-nullable — a missing member
   * replays to pending-kyc, so a bare state check would pass for deleted members). Then reject
   * updates when the member is in a terminal state (mirrors medical.handlers.ts:136-148).
   */
  async function assertMemberExistsAndNotTerminal(
    scopeTx: ScopeTx,
    pariwarId: ids.PariwarId,
    memberId: ids.MemberId,
  ): Promise<memberDomain.MemberLifecycleState> {
    const exists = await memberDomain.memberExists(scopeTx.tx, pariwarId, memberId);
    if (!exists) {
      throw new ConflictError('Member not found', 'life_events.member_not_found');
    }
    // ⭐ Story 6.38 (DL19 (a); `2026-10-31-424` Q2 (b) A): once a death is reported the record is ⛔ changed DIRECTLY from the
    // account — the family ASKS (the data-rights helpdesk ticket + the staff correction). The ONE guard of address, posting
    // and the suggested-workplace answer. The intake key FIRST, then the ONE predicate; lifted only by the innocence finding.
    if (await claimDomain.lockAndReadDeathReport(scopeTx.client, pariwarId, memberId)) {
      throw new ConflictError(
        "A claim has been filed for this member's death — these details can no longer be changed here",
        'life_events.death_reported',
      );
    }
    const state = await memberDomain.getMemberStateAt(scopeTx.tx, memberId, deps.clock());
    if (TERMINAL_STATES.has(state)) {
      throw new ConflictError(
        'Member is in a terminal state — Life Events updates are not permitted',
        'life_events.member_terminal',
      );
    }
    return state;
  }

  /**
   * The replay of a completed designation save: the first answer, READ from the row it wrote (Story 3.20, CR1-P1). An erased row answers
   * what a fresh write by that member answers — 409 `life_events.member_terminal` (a designation is erased only by the RTBF, which
   * leaves the member `anonymized`).
   */
  async function replayDesignation(
    pariwarIdStr: string,
    memberIdStr: string,
    designationId: ids.MemberDesignationId,
  ): Promise<MemberDesignationResponse> {
    const scopeTx = await openScopeTx(deps, pariwarIdStr);
    let ok = false;
    try {
      const designation = await memberDomain.getMemberDesignationById(
        scopeTx.tx,
        ids.pariwarId(pariwarIdStr),
        ids.memberId(memberIdStr),
        designationId,
      );
      ok = true;
      if (designation === null) {
        throw new ConflictError(
          'Member is in a terminal state — Life Events updates are not permitted',
          'life_events.member_terminal',
        );
      }
      return { designation };
    } finally {
      await closeScopeTx(scopeTx, ok);
    }
  }

  return {
    /**
     * POST /api/v1/member/life-events/address — record an address change (NO step-up). Appends a
     * Tier-1-encrypted row to the append-only history (AC1 "prior value preserved"), emits the
     * `member.address_updated` NON-TRANSITION marker (NON-PII presence payload — R1/AC5), and audits
     * the change AFTER the summary build succeeds.
     */
    async updateAddress(request: FastifyRequest): Promise<LifeEventsSummaryResult> {
      const body = request.body as AddressUpdateRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);

      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const memberId = ids.memberId(memberIdStr);
        const pariwarId = ids.pariwarId(pariwarIdStr);
        const state = await assertMemberExistsAndNotTerminal(scopeTx, pariwarId, memberId);

        const addressLineCiphertext = await encryptAddressLine(body.addressLine, pariwarIdStr, enc);
        await memberDomain.insertMemberAddress(scopeTx.tx, {
          memberId,
          pariwarId,
          addressLineCiphertext,
          locale: body.locale,
        });

        // Non-transition marker: from_state === to_state. NON-PII payload — presence marker ONLY
        // (the raw address bytes live Tier-1-encrypted in member_addresses; R1/AC5).
        await memberDomain.projectMemberState(scopeTx.client, {
          memberId,
          pariwarId,
          eventType: 'member.address_updated',
          payload: {
            from_state: state,
            to_state: state,
            trigger: 'life_events_address_update',
            actor: 'member',
            address_present: true,
          },
          actorId: memberIdStr,
        });

        const result = await buildSummary(scopeTx, pariwarId, memberId);
        ok = true;
        emitAuthAudit(deps, request, 'member_life_events.address_updated', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: { locale: body.locale },
        });
        return result;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * POST /api/v1/member/life-events/posting — record WHERE the member works, and since when (Story 6.36a, AC4; SW5–SW9).
     * NO step-up (change after a death is answered by 6.36's cut, ⛔ by friction — SW8). A per-member rate limit (the
     * route) and a REQUIRED `Idempotency-Key` (a replay returns the original result and writes ⛔ a second row).
     *
     * The body is a choice: `workplace` (a listed school or office — the posting's district is the WORKPLACE's mapped
     * spelling, SW5) · `not_listed` (the request row FIRST, then the posting that names it) · `retired` (the retirement
     * row, its date) · and, ONLY in a Pariwar with ⛔ no imported list, `district_only` (today's free-text box, SW7).
     * ONE transaction: the member's posting writes serialised, the district (and the workplace) read `FOR SHARE`, the
     * start date checked against the member's latest one, ONE posting row (the ONE writer ends the member's older open
     * request), the `member.posting_updated` marker. The audit line carries the district and the CHOICE — ⛔ never the
     * typed text. Domain refusals → 422, ONE code per family.
     */
    async updatePosting(request: FastifyRequest): Promise<LifeEventsSummaryResult> {
      const body = request.body as PostingUpdateRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);

      const idempotencyKey = requireIdempotencyKey(request);
      const idemKey = `life_events.posting_update:${pariwarIdStr}:${memberIdStr}:${idempotencyKey}`;
      const claimOutcome = await idempotencyStore.claim(idemKey, POSTING_IDEMPOTENCY_TTL_SECONDS);
      if (claimOutcome === 'already_claimed') {
        const stored = await idempotencyStore.getResult(idemKey);
        const replay = stored === null ? null : LifeEventsSummaryResponse.safeParse(stored);
        if (replay?.success) return replay.data;
        throw new ConflictError(
          'A request with this Idempotency-Key is already in progress — please wait and retry',
          'life_events.idempotency_in_progress',
        );
      }

      // ⚠ [Review][Patch] 2026-10-15 — the claim is HELD from here, so everything below sits inside ONE try/finally: a failure
      // anywhere before the COMMIT (the pool, the scope tx, the domain) RELEASES it — a corrected retry may reuse the key. The
      // first cut opened the scope tx OUTSIDE the try (a pool failure leaked the claim for the whole TTL) and recorded the
      // replay result BEFORE the commit — the personal-event precedent (`personal-event-handlers.ts`) commits FIRST and only
      // THEN records, so a replay says "saved" only for a row that landed: `closeScopeTx` RETHROWS a COMMIT that REPORTS
      // failure (fixed in the same review, round 2 — it used to swallow one), and a throw there leaves `committed` false ⇒ the
      // claim is released. ⚠ A COMMIT whose reply was LOST (the socket dropped after the server committed) also throws —
      // then the row IS there and a retry with a fresh key appends a second one; an unknowable outcome is treated as "⛔
      // landed" because the member can see their history (the 409 copy says so) — the lesser harm vs a false "saved".
      let committed = false;
      let claimSettled = false;
      try {
        const memberId = ids.memberId(memberIdStr);
        const pariwarId = ids.pariwarId(pariwarIdStr);
        let result: LifeEventsSummaryResult;
        // The district, the CHOICE and the retirement flag (3.9's audit carried it; `district_only` may set it) — ⛔ the typed text.
        let auditContext: { district: string; choice: PostingUpdateRequest['choice']; is_retirement: boolean };

        const scopeTx = await openScopeTx(deps, pariwarIdStr);
        let ok = false;
        try {
          const state = await assertMemberExistsAndNotTerminal(scopeTx, pariwarId, memberId);
          const tx = scopeTx.tx;

          // The member's posting writes, one at a time (the start-date check and the "end the older request" step read a
          // stable history).
          await memberDomain.lockMemberPostingWrites(tx, memberId);
          const hasList = await memberDomain.pariwarHasWorkplaceList(tx, pariwarId);
          const previousStart = await memberDomain.latestPostingStartedOn(tx, pariwarId, memberId);
          const now = deps.clock();
          const checkStart = (startedOn: string): void => {
            if (!memberDomain.isValidStartDate(startedOn, now, previousStart)) refuse('workplace.start_date_invalid');
          };

          let posting: {
            district: string;
            isRetirement: boolean;
            startedOn: string | null;
            workplaceId: ids.WorkplaceId | null;
            workplaceKind: 'school' | 'office' | null;
            workplaceRequestId: ids.WorkplaceRequestId | null;
            pariwarRef: string | null;
          };
          if (body.choice === 'district_only') {
            if (hasList) refuse('workplace.choice_unavailable');
            if (body.startedOn !== undefined) checkStart(body.startedOn);
            posting = {
              district: body.district,
              isRetirement: body.isRetirement ?? false,
              startedOn: body.startedOn ?? null,
              workplaceId: null,
              workplaceKind: null,
              workplaceRequestId: null,
              pariwarRef: body.pariwarRef ?? null,
            };
          } else {
            if (!hasList) refuse('workplace.choice_unavailable');
            if (body.choice === 'workplace') {
              // The district FIRST, then the workplace, both FOR SHARE (a concurrent rename waits — SF13).
              const w = await memberDomain.lockListedWorkplace(tx, pariwarId, body.workplaceId);
              if (!w) refuse('workplace.not_found');
              checkStart(body.startedOn);
              posting = {
                district: w.district,
                isRetirement: false,
                startedOn: body.startedOn,
                workplaceId: w.workplaceId,
                workplaceKind: w.kind,
                workplaceRequestId: null,
                pariwarRef: body.pariwarRef ?? null,
              };
            } else {
              if (!(await memberDomain.lockListedDistrict(tx, pariwarId, body.district))) refuse('workplace.district_not_found');
              checkStart(body.startedOn);
              if (body.choice === 'not_listed') {
                // The request row FIRST — the posting names it (I2: the member's own act writes both).
                const req = await memberDomain.insertWorkplaceRequest(tx, {
                  pariwarId,
                  memberId,
                  district: body.district,
                  typedName: body.typedName,
                  typedPlace: body.typedPlace ?? null,
                  startedOn: body.startedOn,
                });
                posting = {
                  district: body.district,
                  isRetirement: false,
                  startedOn: body.startedOn,
                  workplaceId: null,
                  workplaceKind: null,
                  workplaceRequestId: req.requestId,
                  pariwarRef: null,
                };
              } else {
                posting = {
                  district: body.district,
                  isRetirement: true,
                  startedOn: body.startedOn,
                  workplaceId: null,
                  workplaceKind: null,
                  workplaceRequestId: null,
                  pariwarRef: body.pariwarRef ?? null,
                };
              }
            }
          }

          await memberDomain.insertMemberPosting(tx, {
            memberId,
            pariwarId,
            district: posting.district,
            pariwarRef: posting.pariwarRef,
            isRetirement: posting.isRetirement,
            workplaceId: posting.workplaceId,
            workplaceRequestId: posting.workplaceRequestId,
            startedOn: posting.startedOn,
          });

          // Non-transition marker. NON-PII: the district, ids, a kind, a date, flags — ⛔ the typed text.
          await memberDomain.projectMemberState(scopeTx.client, {
            memberId,
            pariwarId,
            eventType: 'member.posting_updated',
            payload: {
              from_state: state,
              to_state: state,
              trigger: 'life_events_posting_update',
              actor: 'member',
              district: posting.district,
              ...(posting.pariwarRef ? { pariwar_ref: posting.pariwarRef } : {}),
              is_retirement: posting.isRetirement,
              workplace_id: posting.workplaceId,
              workplace_kind: posting.workplaceKind,
              started_on: posting.startedOn,
              not_listed: posting.workplaceRequestId !== null,
            },
            actorId: memberIdStr,
          });

          result = await buildSummary(scopeTx, pariwarId, memberId);
          auditContext = { district: posting.district, choice: body.choice, is_retirement: posting.isRetirement };
          ok = true;
        } catch (err) {
          if (err instanceof memberDomain.WorkplaceWriteRefusedError) refuse(err.code);
          throw err;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }

        // COMMITTED. From here the write is durable, so the claim is KEPT whatever happens below — a retry replays rather
        // than writing twice (the survey precedent). The replay result FIRST (the narrowest window between the commit and
        // a replayable key), the audit line second — it carries the district and the CHOICE, ⛔ the typed text.
        committed = true;
        try {
          await idempotencyStore.recordResult(idemKey, result);
        } catch (err) {
          // The row is committed: the member gets the honest 200. A retry with this key answers 409 until the claim expires
          // (⛔ a duplicate — the claim is held), which is the lesser harm; the store failure is logged at `error` (⛔ `warn`
          // — unlike the audit sink, `recordResult` has no "never throws" guarantee, so this failure must be alertable), ⛔
          // hidden, with enough detail (the idempotency key + the request's trace id) to find it — the
          // `known-people-idempotency` precedent.
          request.log.error(
            { err, idemKey },
            '[life-events-idempotency] posting write committed but its idempotency result could not be recorded',
          );
        }
        claimSettled = true;
        emitAuthAudit(deps, request, 'member_life_events.posting_updated', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
          context: auditContext,
        });
        return result;
      } finally {
        // A failed attempt releases its claim (a corrected retry may reuse the key); a COMMITTED write keeps it. ⚠ The claim
        // is held 24 h, so a release that ALSO fails (the pool is what broke) would lock this exact answer for a day — the
        // release is retried with a short back-off. A process kill between the claim and here is the accepted residual (the
        // peer-request precedent's trade-off); the member recovers by changing the answer (a new key).
        if (!claimSettled && !committed) await releaseClaimWithRetry(idemKey);
      }
    },

    /**
     * POST /api/v1/member/life-events/workplace-requests/:requestId/answer — the MEMBER answers a Pariwar Admin's suggestion
     * (Story 6.36c, AC4; `-330` SW9 A). ⭐ The ONE write near who is asked about a death — and the member's own act: *"Yes"*
     * writes a posting through the ONE writer (6.36 reads it like any other, as of the cut — SW20, `-339`); a Pariwar Admin's
     * suggestion alone changes nothing. Gate = the posting route's (`assertMemberExistsAndNotTerminal` — since Story 6.38
     * DL19 it also refuses while a death report stands, 409 `life_events.death_reported`). The SAME closure-local `requireIdempotencyKey`, keyed store, 24 h TTL and `releaseClaimWithRetry` as
     * `updatePosting`, under its OWN key prefix (one key ⛔ replays across routes). ONE transaction: the domain serialises the
     * member's posting writes, re-reads the request, and takes district → workplace → request.
     *   · `confirmed` ⇒ the `member.posting_updated` marker (the posting route's payload shape), the summary, recorded, 200
     *     `{ answer: 'yes', summary }`, audited as `member_life_events.posting_updated`;
     *   · `declined` ⇒ recorded, 200 `{ answer: 'no' }`, audited `member_life_events.workplace_suggestion_declined`;
     *   · `stale` (RV11) ⇒ the request back to `pending` is COMMITTED, the claim RELEASED explicitly (a retry then sees
     *     `pending` ⇒ 409 `request_closed`), and 409 `workplace.suggestion_stale`;
     *   · the body's `workplaceId` ⛔ the current suggestion (code review round 2) ⇒ 409 `workplace.suggestion_changed`,
     *     ⛔ state change (the stored suggestion is valid), the claim released like any pre-COMMIT failure.
     */
    async answerWorkplaceSuggestion(request: FastifyRequest): Promise<WorkplaceAnswerResponse> {
      const body = request.body as WorkplaceAnswerRequest;
      const { requestId } = request.params as { requestId: string };
      const { memberIdStr, pariwarIdStr } = memberCtx(request);

      const idempotencyKey = requireIdempotencyKey(request);
      // ⭐ Code review round 2 — the key carries the REQUEST id, so a key reused on another request can ⛔ replay this one's
      // result (lower-cased: the param is a UUID in either case, the branded-id convention).
      const idemKey = `life_events.workplace_answer:${pariwarIdStr}:${memberIdStr}:${requestId.toLowerCase()}:${idempotencyKey}`;
      const claimOutcome = await idempotencyStore.claim(idemKey, POSTING_IDEMPOTENCY_TTL_SECONDS);
      if (claimOutcome === 'already_claimed') {
        const stored = await idempotencyStore.getResult(idemKey);
        const replay = stored === null ? null : WorkplaceAnswerResponse.safeParse(stored);
        if (replay?.success) return replay.data;
        throw new ConflictError(
          'A request with this Idempotency-Key is already in progress — please wait and retry',
          'life_events.idempotency_in_progress',
        );
      }

      // The claim is HELD from here — the `updatePosting` shape: a failure before the COMMIT releases it; a committed write
      // keeps it (a retry replays).
      let committed = false;
      let claimSettled = false;
      try {
        const memberId = ids.memberId(memberIdStr);
        const pariwarId = ids.pariwarId(pariwarIdStr);
        let outcome: memberDomain.WorkplaceAnswerResult;
        let result: WorkplaceAnswerResponse | null = null;

        const scopeTx = await openScopeTx(deps, pariwarIdStr);
        let ok = false;
        try {
          const state = await assertMemberExistsAndNotTerminal(scopeTx, pariwarId, memberId);
          // ⭐ Code review round 2 — the body's `workplaceId` is the workplace the member was SHOWN; the domain refuses a
          // mismatch with `workplace.suggestion_changed` (409, ⛔ state change), for "yes" and "no" alike.
          outcome = await memberDomain.answerWorkplaceSuggestion(scopeTx.tx, {
            pariwarId,
            memberId,
            requestId,
            workplaceId: body.workplaceId,
            answer: body.answer,
            now: deps.clock(),
          });
          if (outcome.kind === 'confirmed') {
            const p = outcome.posting;
            // Non-transition marker — the posting route's payload shape. NON-PII: the district, ids, a kind, a date, flags.
            await memberDomain.projectMemberState(scopeTx.client, {
              memberId,
              pariwarId,
              eventType: 'member.posting_updated',
              payload: {
                from_state: state,
                to_state: state,
                trigger: 'life_events_workplace_confirm',
                actor: 'member',
                district: p.district,
                is_retirement: false,
                workplace_id: p.workplaceId,
                workplace_kind: p.workplaceKind,
                started_on: p.startedOn,
                not_listed: false,
              },
              actorId: memberIdStr,
            });
            result = { answer: 'yes', summary: await buildSummary(scopeTx, pariwarId, memberId) };
          } else if (outcome.kind === 'declined') {
            result = { answer: 'no' };
          }
          ok = true;
        } catch (err) {
          if (err instanceof memberDomain.WorkplaceAnswerRefusedError) refuseAnswer(err.code);
          throw err;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }

        // COMMITTED.
        committed = true;
        if (outcome.kind === 'stale') {
          // The return to `pending` is durable; this answer acted on nothing — release the key (a retry sees `pending`).
          await releaseClaimWithRetry(idemKey);
          claimSettled = true;
          refuseAnswer('workplace.suggestion_stale');
        }
        if (result === null) {
          // ⭐ Review — `outcome.kind` is none of 'confirmed' / 'declined' / 'stale': an internal invariant broke (a new
          // `WorkplaceAnswerResult` kind added above without a matching branch). ⛔ NEVER fold this into the `stale` 409 —
          // that would silently hand the client a routine-looking refusal for what is actually a server bug.
          throw new ApiError(500, 'life_events.unexpected_answer_outcome', 'An unexpected error occurred');
        }
        try {
          await idempotencyStore.recordResult(idemKey, result);
        } catch (err) {
          // ⛔ `requestId` here for the trace id — this function already has a `requestId` meaning the workplace
          // request's own id (used below for the audit `resourceLocator`); keep the two distinct (code review).
          request.log.error(
            { err, idemKey, workplaceRequestId: requestId },
            '[life-events-idempotency] workplace answer committed but its idempotency result could not be recorded',
          );
        }
        claimSettled = true;
        if (outcome.kind === 'confirmed') {
          emitAuthAudit(deps, request, 'member_life_events.posting_updated', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: { district: outcome.posting.district, choice: 'workplace', is_retirement: false },
            resourceLocator: `workplace_request:${requestId.toLowerCase()}`,
          });
        } else {
          emitAuthAudit(deps, request, 'member_life_events.workplace_suggestion_declined', {
            actorId: memberIdStr,
            pariwarId: pariwarIdStr,
            context: { choice: 'workplace' },
            resourceLocator: `workplace_request:${requestId.toLowerCase()}`,
          });
        }
        return result;
      } finally {
        if (!claimSettled && !committed) await releaseClaimWithRetry(idemKey);
      }
    },

    /**
     * GET /api/v1/member/life-events/workplaces/districts — the Pariwar's LISTED district spellings, A–Z (AC3), and whether
     * the Pariwar has a list at all (`hasList: false` ⇒ the app shows today's district box — SW7).
     */
    async workplaceDistricts(request: FastifyRequest): Promise<WorkplaceDistrictsResponse> {
      const { pariwarIdStr } = memberCtx(request);
      const q = request.query as WorkplaceDistrictsQuery;
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const pariwarId = ids.pariwarId(pariwarIdStr);
        const hasList = await memberDomain.pariwarHasWorkplaceList(scopeTx.tx, pariwarId);
        // ⚠ [Review][Patch] 2026-10-15: `hasMore` was hard-coded false while `limit` was honoured (`?limit=1` on a 38-district
        // Pariwar declared the list complete). The domain reads ONE past the page; `nextCursor` stays null — the contract
        // promises ⛔ a second page (the cap exceeds any state's district count), so the remedy is a larger `limit`.
        const page = await memberDomain.pageWorkplaceDistricts(scopeTx.tx, pariwarId, { ...(q.limit !== undefined ? { limit: q.limit } : {}) });
        ok = true;
        return { items: page.items.map((district) => ({ district })), nextCursor: null, hasMore: page.hasMore, hasList };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /** GET /api/v1/member/life-events/workplaces — the picker's server-side search (AC3, SW4). */
    async searchWorkplaces(request: FastifyRequest): Promise<WorkplaceSearchResponse> {
      const { pariwarIdStr } = memberCtx(request);
      const q = request.query as WorkplaceSearchQuery;
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const page = await memberDomain.searchWorkplaces(scopeTx.tx, {
          pariwarId: ids.pariwarId(pariwarIdStr),
          district: q.district,
          kind: q.kind,
          q: q.q,
          limit: q.limit,
          cursor: q.cursor,
        });
        ok = true;
        return page;
      } catch (err) {
        if (err instanceof memberDomain.WorkplaceCursorInvalidError) {
          ok = true;
          throw new BadRequestError('The page cursor is not valid', 'workplace.cursor_invalid');
        }
        throw err;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /** GET /api/v1/member/life-events/postings — the member's OWN posting history, newest first (AC3b). */
    async postingHistory(request: FastifyRequest): Promise<PostingHistoryResponse> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const q = request.query as PostingHistoryQuery;
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const page = await memberDomain.listMemberPostingHistory(scopeTx.tx, ids.pariwarId(pariwarIdStr), ids.memberId(memberIdStr), {
          limit: q.limit,
          cursor: q.cursor,
        });
        ok = true;
        return page;
      } catch (err) {
        if (err instanceof memberDomain.WorkplaceCursorInvalidError) {
          ok = true;
          throw new BadRequestError('The page cursor is not valid', 'workplace.cursor_invalid');
        }
        throw err;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * GET /api/v1/member/life-events/designation — the member's CURRENT designation (Story 3.20, AC3; DL8 A): the newest row,
     * `null` when none (or erased). Prefills the joining step and the Life Events screen. `private, no-store`; ⛔ audited.
     */
    async designation(request: FastifyRequest, reply: FastifyReply): Promise<MemberDesignationResponse> {
      void reply.header('cache-control', 'private, no-store');
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const designation = await memberDomain.getMemberDesignationLatest(
          scopeTx.tx,
          ids.pariwarId(pariwarIdStr),
          ids.memberId(memberIdStr),
        );
        ok = true;
        return { designation };
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },

    /**
     * POST /api/v1/member/life-events/designation — record the member's designation (Story 3.20, AC3; `-632` DL3 A / DL4 A / DL8 A):
     * the joining step AND the Life Events change write here. Each save is a NEW row (the history is kept — `-424` Q2 (b) A's
     * *"old entry cannot be gone"*). ⭐ The ORDER is `updatePosting`'s, exactly: (1) the idempotency claim, BEFORE any transaction
     * (its OWN key prefix — ⛔ a key replays across routes); (2) the scope transaction; (3) `assertMemberExistsAndNotTerminal`
     * (member exists → `claimDomain.lockAndReadDeathReport`, the claim-intake lock FIRST — ⛔ any other advisory lock before it,
     * ⛔ a bare `isDeathReportStanding` → terminal state); (4) the rule (`recordMemberDesignation` normalises and checks —
     * 422 `life_events.designation_invalid`); (5) the INSERT; (6) COMMIT; (7) `recordResult` — the row's ID, ⛔ the text (a replay reads the row, so an erased
     * designation is ⛔ answered again); (8) ONE audit line — `member.designation_recorded`, ⛔ the text. ⛔ A posting lock, ⛔ a domain event (⛔ consumer). 200 (⛔ 201 — the store keeps
     * only the body, so a 201 would replay as 200).
     */
    async updateDesignation(request: FastifyRequest): Promise<MemberDesignationResponse> {
      const body = request.body as MemberDesignationRequest;
      const { memberIdStr, pariwarIdStr } = memberCtx(request);

      const idempotencyKey = requireIdempotencyKey(request);
      const idemKey = `life_events.designation_update:${pariwarIdStr}:${memberIdStr}:${idempotencyKey}`;
      const claimOutcome = await idempotencyStore.claim(idemKey, POSTING_IDEMPOTENCY_TTL_SECONDS);
      if (claimOutcome === 'already_claimed') {
        const stored = await idempotencyStore.getResult(idemKey);
        const designationId = stored === null ? null : storedDesignationId(stored);
        if (designationId !== null) return replayDesignation(pariwarIdStr, memberIdStr, designationId);
        throw new ConflictError(
          'A request with this Idempotency-Key is already in progress — please wait and retry',
          'life_events.idempotency_in_progress',
        );
      }

      // The claim is HELD from here (the posting route's shape): a failure before the COMMIT releases it; a commit keeps it.
      let committed = false;
      let claimSettled = false;
      try {
        const memberId = ids.memberId(memberIdStr);
        const pariwarId = ids.pariwarId(pariwarIdStr);
        let recorded: Extract<memberDomain.RecordMemberDesignationResult, { kind: 'recorded' }>;

        const scopeTx = await openScopeTx(deps, pariwarIdStr);
        let ok = false;
        try {
          await assertMemberExistsAndNotTerminal(scopeTx, pariwarId, memberId);
          const outcome = await memberDomain.recordMemberDesignation(scopeTx.tx, {
            pariwarId,
            memberId,
            designation: body.designation,
          });
          if (outcome.kind === 'invalid') {
            // ⛔ The member's input in the message (it reaches logs).
            throw new ApiError(422, 'life_events.designation_invalid', 'That designation cannot be used');
          }
          recorded = outcome;
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }

        committed = true;
        try {
          // ⛔ The text (CR1-P1): the store is a plain table no erasure reaches, and this write can land AFTER one.
          await idempotencyStore.recordResult(idemKey, { designationId: recorded.designationId });
        } catch (err) {
          // The row is committed: the honest 200. A retry with this key answers 409 until the claim expires (⛔ a duplicate).
          request.log.error(
            { err, idemKey },
            '[life-events-idempotency] designation write committed but its idempotency result could not be recorded',
          );
        }
        claimSettled = true;
        emitAuthAudit(deps, request, 'member.designation_recorded', {
          actorId: memberIdStr,
          pariwarId: pariwarIdStr,
        });
        return { designation: recorded.designation };
      } finally {
        if (!claimSettled && !committed) await releaseClaimWithRetry(idemKey);
      }
    },

    /** GET /api/v1/member/life-events — the NON-PII panel summary (presence flags + counts). */
    async summary(request: FastifyRequest): Promise<LifeEventsSummaryResult> {
      const { memberIdStr, pariwarIdStr } = memberCtx(request);
      const scopeTx = await openScopeTx(deps, pariwarIdStr);
      let ok = false;
      try {
        const result = await buildSummary(
          scopeTx,
          ids.pariwarId(pariwarIdStr),
          ids.memberId(memberIdStr),
        );
        ok = true;
        return result;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    },
  };
}
