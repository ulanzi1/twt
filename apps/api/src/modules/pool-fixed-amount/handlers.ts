// The contribution amount's admin handlers — Story 7.5 (FR-15); Story 7.20 (the first amount); Story 7.21 (two trustees decide).
//
// ⭐ TWO TRUSTEES DECIDE EVERY AMOUNT (Trustee-ratified `2026-12-27-673`; `2026-12-29-707`). One ENTERS a change, which sets nothing; a
// DIFFERENT one APPROVES it, and only then is the amount written; any trustee WITHDRAWS one that waits. The keys on the routes only ADMIT:
// who may act is a `trustee_panel` grant at the Pariwar, asked by the domain (`pool/fixed-amount-proposals.ts`) and again by migration
// 0264's triggers. An emergency change needs a fresh step-up for BOTH acts (DL4 A).
//
// ── NOT the R9 voting lifecycle (D3) ──
// Two recorded acts, no session/vote/quorum. Do NOT pull the R9 subsystem in here.
//
// ── Concerns THIS file owns (the 6.11/6.13/6.14 posture) ──────────────────────
// (1) ACTOR-DISPLAY (R5) resolves FIRST, before any tx — server-side from users.display_name;
//     NULL/empty → AdminDisplayNameMissingError (409) fail-closed, no row/event. It is stored with each act, and is
//     the name on the Emergency Adjustment Record ([[project_admin_display_name_attribution]]), never id-fallback.
// (2) AUDIT IS A POST-COMMIT SINK — NON-PII: ids, kind, version, amount, dates, and (emergency) the
//     documented_reason (policy/operational ONLY, D3). Rejected attempts are audited too.
// (3) The notification SEAM (deps.poolFixedAmountChangedHook) fires POST-COMMIT at the APPROVAL only: before it, no amount changed.
// (4) A STALE SAVE IS REFUSED, AND A RETRY IS NOT A SECOND CHANGE (Story 11b.24; `2026-12-26-668`), on EVERY write path: entering
//     carries `expected_version` (a mismatch is 409 `pool.fixed_amount_version_conflict`), approving and withdrawing name the ONE change
//     the person saw, and an optional `Idempotency-Key` replays the first answer, with no second audit line and no second notification.
//     ⭐ The key is checked FIRST.

import type {
  PoolFixedAmountApprovalResponse,
  PoolFixedAmountEmergencyRecord,
  PoolFixedAmountFirstProposalRequest,
  PoolFixedAmountMissingListResponse,
  PoolFixedAmountMissingQuery,
  PoolFixedAmountProposalResponse,
  PoolFixedAmountScheduleEntry,
  PoolFixedAmountStandardProposalRequest,
  PoolFixedAmountView,
} from '@twt/contracts';
import { idempotency, ids, pool as poolDomain, rbac, type schema } from '@twt/domain';
import type { FastifyReply, FastifyRequest } from 'fastify';

import { ADMIN_GLOBAL_NAMESPACE, type AppDeps } from '../../context.js';
import type { AuthAuditEventType } from '../../audit/audit-sink.js';
import {
  AdminDisplayNameMissingError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../http-errors.js';
import { assertUsableIdempotencyKey, withIdempotencyInTx } from '../../lib/optional-idempotency.js';
import { CommitOutcomeUnknownError, commitScopeTx } from '../../lib/settled-commit.js';
import type { ScopeTx } from '../../types.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { loadGlobalActorGrants } from '../rbac/index.js';

/** Enter a first or a normal change, approve one, withdraw any. */
export const FIXED_AMOUNT_SET_KEY = 'pool.fixed_amount_set';
/** The key to approve drives (`claims.cycle-freeze.handlers.ts`): its holder is told that nothing can be approved, and may SEE the amount
 *  page (`2026-12-29-707` DL2 A). */
export const CYCLE_FREEZE_KEY = 'cycle.freeze';

type ScheduleRow = typeof schema.poolFixedAmountSchedule.$inferSelect;
type AttestationRow = typeof schema.poolFixedAmountEmergencyAttestations.$inferSelect;
type ProposalKind = schema.FixedAmountProposalKind;

/**
 * Migration 0264's FIXED messages (SQLSTATE 23000), mapped to the domain refusal they back up: a grant removed between the domain's check and
 * the write. ⛔ A race must never be a 500. (The shape of `disaster-window/handlers.ts`; ⛔ nothing is imported from there.)
 */
const TRIGGER_REFUSALS: readonly [RegExp, () => Error][] = [
  [/pool_fixed_amount_proposals_guard: only a trustee_panel account/, () => new poolDomain.PoolFixedAmountNotTrusteeError('')],
  [/pool_fixed_amount_proposals_guard: the person who entered this change is no longer/, () => new poolDomain.PoolFixedAmountFirstTrusteeLeftError('')],
  [/pool_fixed_amount_proposals_guard: an approved or closed change never changes/, () => new poolDomain.PoolFixedAmountProposalSettledError('')],
];

export function fromTrigger(err: unknown): unknown {
  const e = err as { code?: string; message?: string; cause?: { code?: string; message?: string } } | null;
  const pg = e?.code === '23000' ? e : e?.cause?.code === '23000' ? e.cause : null;
  if (!pg?.message) return err;
  for (const [re, make] of TRIGGER_REFUSALS) if (re.test(pg.message)) return make();
  return err;
}

/** Map a fixed-amount domain error to its stable HTTP shape (the words: `2026-12-29-707` X9). Rethrows ApiErrors + unknown as-is. */
function translateFixedAmountError(err: unknown): never {
  if (err instanceof poolDomain.PoolFixedAmountReasonRequiredError) {
    throw new BadRequestError('A reason of 1 to 1,000 characters is required', 'pool.fixed_amount_reason_required');
  }
  if (err instanceof poolDomain.PoolFixedAmountInvalidError) {
    throw new BadRequestError(
      'The fixed amount must be a positive whole-rupee integer within the guard-rail ceiling',
      'pool.fixed_amount_invalid',
    );
  }
  if (err instanceof poolDomain.PoolFixedAmountVersionConflictError) {
    throw new ConflictError('The contribution amount schedule has changed since this page was loaded — reload and try again', 'pool.fixed_amount_version_conflict');
  }
  if (err instanceof poolDomain.PoolFixedAmountNotTrusteeError) {
    throw new ForbiddenError('Only a trustee of this Pariwar can enter, approve or withdraw a contribution amount.', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountAlreadyWaitingError) {
    throw new ConflictError('Another change is already waiting. Approve or withdraw it first.', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountProposalNotFoundError) {
    throw new NotFoundError('No such change of the contribution amount', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountProposalSettledError) {
    throw new ConflictError('This change is no longer waiting. Reload the page to see what happened.', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountSamePersonError) {
    throw new ConflictError('A different trustee must approve this change.', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountProposalExpiredError) {
    throw new ConflictError('This change was not approved within 7 days, so it can no longer be approved. Enter it again.', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountFirstTrusteeLeftError) {
    throw new ConflictError('The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again.', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountProposalOvertakenError) {
    throw new ConflictError('The contribution amount has changed since this was entered, so it can no longer be approved. Enter it again.', err.code);
  }
  if (err instanceof poolDomain.PoolFixedAmountWrongApprovalError) {
    throw new ConflictError('This change is approved in another way: an emergency change needs a confirming code, the others do not', err.code);
  }
  throw err;
}

/** The error's class name for the 'rejected' audit line (non-PII). */
function rejectionReason(err: unknown): string {
  return err instanceof Error ? err.name : 'unknown';
}

const IDEMPOTENCY_KEY_INVALID_CODE = 'pool.fixed_amount_idempotency_key_invalid';

interface FixedAmountContext {
  actorId: string;
  pariwarId: ids.PariwarId;
  pariwarIdStr: string;
  /** The R5 decision-time display snapshot — resolved FIRST (fail-closed on missing). */
  actorDisplay: string;
}

export function createPoolFixedAmountHandlers(deps: AppDeps) {
  const idempotencyStore = idempotency.createKeyedStore(deps.pool);

  /**
   * `2026-09-05-201` cl.2: the key is checked BEFORE `expected_version`. Reversed, a trustee whose first press worked but whose answer
   * was lost would press again and be told the amount had changed, when they had changed it.
   * ⚠ `run` covers everything up to the audit event and the hook, so a replay repeats none of them. It must `record` its answer before it
   * commits the transaction it is given: the change and its answer stand or fall together.
   * `route` names the act and, for approving and withdrawing, the change: one key can never answer for two of them.
   */
  function once<T extends object>(request: FastifyRequest, ctx: FixedAmountContext, route: string, run: (record: (answer: T) => Promise<void>, scopeTx: ScopeTx) => Promise<T>): Promise<T> {
    return withIdempotencyInTx(
      request,
      idempotencyStore,
      {
        namespace: `pool-fixed-amount:${route}:${ctx.pariwarIdStr}`,
        invalidCode: IDEMPOTENCY_KEY_INVALID_CODE,
        inProgressCode: 'pool.fixed_amount_idempotency_in_progress',
      },
      () => openScopeTx(deps, ctx.pariwarIdStr),
      run,
    );
  }

  /**
   * End the request's OWN transaction: these writes open another one, and nothing uses this one after `contextOf` has read the
   * Pariwar from it. ⚠ Left open, `onSend` would COMMIT it after the save. When every connection broke together that COMMIT failed, and a
   * person whose change was saved got a 500 (Story 11b.18 review, 2026-12-28).
   */
  const endRequestTx = async (request: FastifyRequest): Promise<void> => {
    if (request.scopeTx) await closeScopeTx(request.scopeTx, false);
  };

  /**
   * COMMIT the change. ⚠ When the answer to the COMMIT is lost the change may stand, so Postgres is asked (`2026-12-28-704` item 2): it
   * used to end as an error with ⛔ no audit event and ⛔ no notification, although the amount had changed. Undone ⇒ the original error.
   * Nobody can tell ⇒ a 503, no event (it would have to claim one or the other) and an error in the log.
   */
  async function commitOrUnknown(request: FastifyRequest, scopeTx: ScopeTx): Promise<void> {
    if ((await commitScopeTx(deps.pool, scopeTx)) === 'committed') return;
    request.log.error({ pariwarId: scopeTx.pariwarId }, '[pool-fixed-amount] the outcome of the COMMIT is unknown: check the newest change entered and the newest version');
    throw new CommitOutcomeUnknownError('pool.fixed_amount_outcome_unknown');
  }

  /**
   * Establish the request context + resolve the actor-display snapshot (R5) FIRST — before any tx.
   * A missing/empty display name BLOCKS with AdminDisplayNameMissingError (409), fail-closed: no
   * row and no notification, and ONE `admin_pool_fixed_amount.rejected` audit event (rejected attempts are audited). NO fallback of any kind.
   */
  async function contextOf(request: FastifyRequest): Promise<FixedAmountContext> {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) {
      throw new UnauthorizedError('Authentication required', 'auth.session_required');
    }
    const actorDisplay = await getDisplayName(deps.pool, actorId);
    if (actorDisplay === null) {
      // Rejected attempts are audited too (this file's own posture, item 2) — the actor's OWN
      // missing R5 display is a rejection just like a downstream domain-validation failure, so it
      // gets the same audit line even though no FixedAmountContext exists yet to build it from.
      emitAuthAudit(deps, request, 'admin_pool_fixed_amount.rejected', {
        actorId,
        pariwarId: ids.pariwarId(scopeTx.pariwarId),
        context: { action: 'context', reason: 'AdminDisplayNameMissingError' },
      });
      throw new AdminDisplayNameMissingError(actorId);
    }
    return {
      actorId,
      pariwarId: ids.pariwarId(scopeTx.pariwarId),
      pariwarIdStr: scopeTx.pariwarId,
      actorDisplay,
    };
  }

  function audit(
    request: FastifyRequest,
    type: AuthAuditEventType,
    ctx: FixedAmountContext,
    context: Record<string, unknown>,
  ): void {
    emitAuthAudit(deps, request, type, { actorId: ctx.actorId, pariwarId: ctx.pariwarId, context });
  }

  function toEmergencyRecord(row: AttestationRow): PoolFixedAmountEmergencyRecord {
    return {
      schedule_version: row.scheduleVersion,
      fixed_amount: row.fixedAmount,
      panel: row.panel.map((m) => ({ actor_id: m.actor_id, actor_display: m.actor_display })),
      attested_by_actor: row.attestedByActor,
      attested_display: row.attestedDisplay,
      documented_reason: row.documentedReason,
      attested_at: row.attestedAt.toISOString(),
    };
  }

  function toEntry(
    row: ScheduleRow,
    emergencyByVersion: ReadonlyMap<number, AttestationRow>,
    decidedBy: { readonly enteredBy: string; readonly approvedBy: string } | null,
  ): PoolFixedAmountScheduleEntry {
    const rec = row.changeType === 'emergency' ? emergencyByVersion.get(row.version) : undefined;
    return {
      version: row.version,
      fixed_amount: row.fixedAmount,
      effective_from: row.effectiveFrom.toISOString(),
      effective_until: row.effectiveUntil ? row.effectiveUntil.toISOString() : null,
      change_type: row.changeType,
      created_by_actor: row.createdByActor,
      created_at: row.createdAt.toISOString(),
      emergency_record: rec ? toEmergencyRecord(rec) : null,
      decided_by: decidedBy === null ? null : { entered_by: decidedBy.enteredBy, approved_by: decidedBy.approvedBy },
    };
  }

  /** A refused act: one `.rejected` line, then its HTTP shape. Throws, and `once` rolls back. */
  function refuse(request: FastifyRequest, ctx: FixedAmountContext, raw: unknown, context: Record<string, unknown>): never {
    const err = fromTrigger(raw);
    audit(request, 'admin_pool_fixed_amount.rejected', ctx, { ...context, reason: rejectionReason(err) });
    return translateFixedAmountError(err);
  }

  /**
   * POST …/proposals/{first,standard,emergency} — a trustee ENTERS a change (AC 1). It sets nothing, so ⛔ no hook.
   * ⚠ The order of every write here: usable key → `contextOf` → `endRequestTx` → `once` → `record` → `commitOrUnknown` → audit (→ hook).
   */
  const enter = (kind: ProposalKind) =>
    async function enterChange(request: FastifyRequest, reply: FastifyReply): Promise<PoolFixedAmountProposalResponse> {
      // A bad key is a 400 with no audit line, whatever this handler would refuse next: `contextOf` audits a missing display name
      // (11b.24 AC 6). The route's hooks and the body's validation have already run.
      assertUsableIdempotencyKey(request, IDEMPOTENCY_KEY_INVALID_CODE);
      const ctx = await contextOf(request);
      await endRequestTx(request);
      const body = request.body as PoolFixedAmountFirstProposalRequest & Partial<PoolFixedAmountStandardProposalRequest>;
      const asked = { action: `enter_${kind}`, fixed_amount: body.fixed_amount, requested_from: body.requested_from ?? null };
      const response = await once(request, ctx, `enter-${kind}`, async (record, scopeTx): Promise<PoolFixedAmountProposalResponse> => {
        let entered: schema.PoolFixedAmountProposalRow;
        try {
          entered = await poolDomain.enterFixedAmountProposal(scopeTx.tx, {
            pariwarId: ctx.pariwarId,
            kind,
            expectedVersion: body.expected_version,
            fixedAmount: body.fixed_amount,
            requestedFrom: body.requested_from == null ? null : new Date(body.requested_from),
            reason: body.reason,
            actorId: ctx.actorId,
            actorDisplay: ctx.actorDisplay,
          });
        } catch (err) {
          return refuse(request, ctx, err, asked);
        }
        const answer = { proposal_id: entered.proposalId, fixed_amount: entered.fixedAmount };
        await record(answer);
        await commitOrUnknown(request, scopeTx);
        audit(request, 'admin_pool_fixed_amount.entered', ctx, { ...asked, kind, proposal_id: entered.proposalId });
        return answer;
      });
      // Outside the wrapper, so a replay is a 201 too.
      void reply.status(201);
      return response;
    };

  const APPROVED_EVENT = {
    first: 'admin_pool_fixed_amount.first',
    standard: 'admin_pool_fixed_amount.schedule',
    emergency: 'admin_pool_fixed_amount.emergency',
  } as const satisfies Record<ProposalKind, AuthAuditEventType>;

  /**
   * POST …/proposals/:proposalId/approve and …/approve-emergency — a DIFFERENT trustee approves, and the amount is written with it (AC 2).
   * Two routes, because a route's hooks are fixed before the row is read: `emergency` says which one this is, and each refuses the other's.
   */
  const approve = (emergency: boolean) =>
    async function approveChange(request: FastifyRequest, reply: FastifyReply): Promise<PoolFixedAmountApprovalResponse> {
      assertUsableIdempotencyKey(request, IDEMPOTENCY_KEY_INVALID_CODE); // before `contextOf`, as in `enter`
      const ctx = await contextOf(request);
      await endRequestTx(request);
      const proposalId = proposalIdOf(request);
      const act = emergency ? 'approve-emergency' : 'approve';
      const response = await once(request, ctx, `${act}:${proposalId}`, async (record, scopeTx): Promise<PoolFixedAmountApprovalResponse> => {
        let done: poolDomain.ApproveFixedAmountProposalResult;
        try {
          done = await poolDomain.approveFixedAmountProposal(scopeTx.tx, {
            pariwarId: ctx.pariwarId,
            proposalId,
            actorId: ctx.actorId,
            actorDisplay: ctx.actorDisplay,
            emergency,
          });
        } catch (err) {
          return refuse(request, ctx, err, { action: act, proposal_id: proposalId });
        }
        const { proposal, schedule: entry, attestation } = done;
        const answer = {
          proposal_id: proposal.proposalId,
          entry: toEntry(entry, new Map(attestation ? [[attestation.scheduleVersion, attestation]] : []), {
            enteredBy: proposal.enteredByDisplay,
            approvedBy: ctx.actorDisplay,
          }),
        };
        await record(answer);
        await commitOrUnknown(request, scopeTx);
        audit(request, APPROVED_EVENT[proposal.kind], ctx, {
          proposal_id: proposal.proposalId,
          entered_by_actor_id: proposal.enteredByActorId,
          change_type: entry.changeType,
          version: entry.version,
          fixed_amount: entry.fixedAmount,
          effective_from: entry.effectiveFrom.toISOString(),
          ...(attestation === null
            ? {}
            : {
                // From the WRITTEN record, ⛔ not from the request: the line says what was really stored. Policy/operational only (D3).
                panel_actor_ids: attestation.panel.map((m) => m.actor_id),
                documented_reason: attestation.documentedReason,
              }),
        });
        fireHook(deps, request, entry, emergency ? 'immediate' : 'queued');
        return answer;
      });
      void reply.status(201); // outside the wrapper, so a replay is a 201 too
      return response;
    };

  return {
    enterFirst: enter('first'),
    enterStandard: enter('standard'),
    enterEmergency: enter('emergency'),
    approve: approve(false),
    approveEmergency: approve(true),

    /** POST …/proposals/:proposalId/withdraw — any trustee of the Pariwar, while the change waits (AC 8). ⛔ No hook: no amount changed. */
    async withdraw(request: FastifyRequest, reply: FastifyReply): Promise<PoolFixedAmountProposalResponse> {
      assertUsableIdempotencyKey(request, IDEMPOTENCY_KEY_INVALID_CODE); // before `contextOf`, as in `enter`
      const ctx = await contextOf(request);
      await endRequestTx(request);
      const proposalId = proposalIdOf(request);
      const response = await once(request, ctx, `withdraw:${proposalId}`, async (record, scopeTx): Promise<PoolFixedAmountProposalResponse> => {
        let gone: schema.PoolFixedAmountProposalRow;
        try {
          gone = await poolDomain.withdrawFixedAmountProposal(scopeTx.tx, {
            pariwarId: ctx.pariwarId,
            proposalId,
            actorId: ctx.actorId,
            actorDisplay: ctx.actorDisplay,
          });
        } catch (err) {
          return refuse(request, ctx, err, { action: 'withdraw', proposal_id: proposalId });
        }
        const answer = { proposal_id: gone.proposalId, fixed_amount: gone.fixedAmount };
        await record(answer);
        await commitOrUnknown(request, scopeTx);
        audit(request, 'admin_pool_fixed_amount.withdrawn', ctx, { proposal_id: gone.proposalId, kind: gone.kind, fixed_amount: gone.fixedAmount });
        return answer;
      });
      void reply.status(200);
      return response;
    },

    /**
     * GET /api/v1/admin/pool-fixed-amount/missing — the line on every console page (Story 7.20, AC 10), ACTOR-SCOPED. A GLOBAL holder of
     * `pool.fixed_amount_set` or `cycle.freeze` (incl. super_admin) sees every Pariwar with no amount in force; a Pariwar holder sees those
     * of its own; anyone else gets `[]` with ⛔ denial line (it is fetched on EVERY page).
     *
     * ⭐ DELIBERATE (checklist family 9), the shape of the disaster-window line's read (`disaster-window/handlers.ts` `active`):
     * `[adminSession]` only, and a BYPASSRLS read on `deps.serviceDb` with the Pariwar set bound EXPLICITLY. The gate is THIS function's
     * grant check. BOTH keys count: a Pariwar Admin does not set the amount (Story 7.21) but still approves drives. RE-EXAMINE when
     * a tenant-deactivation predicate ships (a deactivated Pariwar must stop showing) or a third key may see the line.
     *
     * ⭐ `can_set` and `waiting` (Story 7.21) ask for a `trustee_panel` grant IN that Pariwar, ⛔ not for the key: a Super Admin holds the key
     * and can neither set nor approve an amount.
     *
     * ⚠ "In force" is asked of the DATABASE's clock, ⛔ `new Date()`: a first amount starts on that clock, and with an app clock slightly
     * behind it the Pariwar would still be listed right after the save, and nothing reads again.
     */
    async getMissing(request: FastifyRequest): Promise<PoolFixedAmountMissingListResponse> {
      const actorId = request.requestContext.actorId;
      if (!actorId) throw new Error('[pool-fixed-amount] the missing-amount read ran without an admin session');
      const grants = await loadGlobalActorGrants(deps.servicePool, actorId);
      const keys = [FIXED_AMOUNT_SET_KEY, CYCLE_FREEZE_KEY];
      const global = keys.some((k) =>
        rbac.hasPermission(grants, k, { dimension: 'global', value: null, pariwarId: ADMIN_GLOBAL_NAMESPACE }),
      );
      /** The Pariwars where a grant HELD THERE gives `key`. */
      const pariwarsHolding = (key: string): Set<string> =>
        new Set(
          grants
            .filter((g) => rbac.hasPermission([g], key, { dimension: 'pariwar', value: g.pariwarId, pariwarId: g.pariwarId }))
            .map((g) => g.pariwarId),
        );
      // The test of `holdsPariwarRole`, over the grants already loaded.
      const trusteeAt = new Set(grants.filter((g) => g.role === 'trustee_panel' && g.scopeDimension === 'pariwar').map((g) => g.pariwarId));
      const pariwarIds = global ? [] : [...new Set([...pariwarsHolding(FIXED_AMOUNT_SET_KEY), ...pariwarsHolding(CYCLE_FREEZE_KEY)])];
      const q = request.query as PoolFixedAmountMissingQuery;
      const limit = Math.min(q.limit ?? poolDomain.PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP, poolDomain.PARIWARS_WITHOUT_FIXED_AMOUNT_LIMIT_CAP);
      if (!global && pariwarIds.length === 0) return { items: [], limit, truncated: false, waiting: [] };
      const at = await poolDomain.readDbNow(deps.serviceDb);
      const { rows, truncated } = await poolDomain.listPariwarsWithoutFixedAmount(deps.serviceDb, global ? 'all' : { pariwarIds }, at, limit);
      const waiting = await poolDomain.listFixedAmountProposalsWaitingFor(deps.serviceDb, [...trusteeAt], actorId, at);
      return {
        items: rows.map((r) => ({ pariwar_id: r.pariwarId, display_name: r.displayNameEn, can_set: trusteeAt.has(r.pariwarId) })),
        limit,
        truncated,
        waiting: waiting.map((w) => ({
          pariwar_id: w.pariwarId,
          display_name: w.displayNameEn,
          proposal_id: w.proposalId,
          fixed_amount: w.fixedAmount,
          expires_at: w.expiresAt.toISOString(),
        })),
      };
    },

    /** GET …/admin/pool-fixed-amount — the schedule, the amount effective NOW, the change that waits, and what this reader may do. */
    async getView(request: FastifyRequest, reply: FastifyReply): Promise<PoolFixedAmountView> {
      const ctx = await contextOf(request);
      const tx = await openScopeTx(deps, ctx.pariwarIdStr);
      let ok = false;
      try {
        // ⭐ Story 10.13 (AC4) — ONE DB-authoritative instant (§1.11) shared by ALL the reads, sourced
        // here rather than defaulted twice. `resolveEffectiveFixedAmountRow` and
        // `resolveUpcomingFixedAmountChange` partition the schedule at `asOf` (in force at / strictly
        // after), so reading them at two different clock instants could show the SAME entry as both
        // "effective now" and "scheduled", or as neither. ⛔ Never a JS `new Date()`.
        const asOf = await poolDomain.readDbNow(tx.tx);
        // Amount effective NOW (a display read, not the spawn path).
        const effective = await poolDomain.resolveEffectiveFixedAmountRow(tx.tx, ctx.pariwarId, asOf);
        // The next change NOT YET in force. The resolver has existed since Story 7.5 and its only
        // consumer was the MEMBER card — the trustee's own setter never showed it, which is the one
        // literal epic clause ("current + scheduled values") 7.5 left unsatisfied.
        const upcoming = await poolDomain.resolveUpcomingFixedAmountChange(tx.tx, ctx.pariwarId, asOf);
        const schedule = await poolDomain.listFixedAmountSchedule(tx.tx, ctx.pariwarId);
        const attestations = await poolDomain.listEmergencyAttestations(tx.tx, ctx.pariwarId);
        const emergencyByVersion = new Map(attestations.rows.map((a) => [a.scheduleVersion, a]));
        const names = await poolDomain.listFixedAmountApprovers(
          tx.tx,
          ctx.pariwarId,
          schedule.rows.flatMap((r) => (r.proposalId === null ? [] : [r.proposalId])),
        );
        const { canAct, waiting, lastClosed } = await poolDomain.readFixedAmountStanding(tx.tx, ctx.pariwarId, ctx.actorId, asOf);
        ok = true;
        void reply.status(200);
        return {
          pariwar_id: ctx.pariwarIdStr,
          effective_amount: effective ? effective.fixedAmount : null,
          effective_version: effective ? effective.version : null,
          upcoming: upcoming
            ? {
                version: upcoming.version,
                fixed_amount: upcoming.fixedAmount,
                effective_from: upcoming.effectiveFrom.toISOString(),
                change_type: upcoming.changeType,
              }
            : null,
          schedule: schedule.rows.map((r) => toEntry(r, emergencyByVersion, r.proposalId === null ? null : (names.get(r.proposalId) ?? null))),
          schedule_has_more: schedule.hasMore,
          can_act: canAct,
          waiting:
            waiting === null
              ? null
              : {
                  proposal_id: waiting.proposal.proposalId,
                  kind: waiting.proposal.kind,
                  fixed_amount: waiting.proposal.fixedAmount,
                  reason: waiting.proposal.reason,
                  entered_by_display: waiting.proposal.enteredByDisplay,
                  entered_at: waiting.proposal.enteredAt.toISOString(),
                  expires_at: waiting.expiresAt.toISOString(),
                  start_rule: waiting.start.rule,
                  starts_at: waiting.start.startsAt.toISOString(),
                  cancels: waiting.cancels.map((r) => ({ fixed_amount: r.fixedAmount, effective_from: r.effectiveFrom.toISOString() })),
                  approve_block: waiting.approveBlock,
                },
          last_closed:
            lastClosed === null
              ? null
              : {
                  proposal_id: lastClosed.proposal.proposalId,
                  fixed_amount: lastClosed.proposal.fixedAmount,
                  outcome: lastClosed.status,
                  entered_by_display: lastClosed.proposal.enteredByDisplay,
                  withdrawn_by_display: lastClosed.proposal.closedByDisplay,
                },
        };
      } finally {
        await closeScopeTx(tx, ok);
      }
    },
  };
}

const proposalIdOf = (request: FastifyRequest): ids.FixedAmountProposalId =>
  ids.fixedAmountProposalId((request.params as { proposalId: string }).proposalId);

/** Fire the member-notification scaffolding seam (post-commit; never throws into the response). */
function fireHook(
  deps: AppDeps,
  request: FastifyRequest,
  entry: ScheduleRow,
  cadence: 'queued' | 'immediate',
): void {
  try {
    deps.poolFixedAmountChangedHook({
      pariwarId: entry.pariwarId,
      version: entry.version,
      fixedAmount: entry.fixedAmount,
      effectiveFrom: entry.effectiveFrom.toISOString(),
      changeType: entry.changeType,
      cadence,
    });
  } catch (err) {
    request.log.error({ err }, 'pool-fixed-amount notification hook failed (non-fatal)');
  }
}
