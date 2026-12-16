// Disaster-window admin handlers — Story 14.1 (Decision `2026-12-15-594`; AC2, AC3, DL4–DL8, DL10, N4, N6, N8).
//
// Every write: (1) the refusal checks run as PRE-CHECKS on the scope tx (ranges, a pending proposal, the same signer, a stale
// proposal, an end already set) — so a REFUSED act writes ⛔ chain line (DL8; `audit/compensating.ts`); (2) then the act runs
// inside `audit.withCompensatingAudit` (the Story 1.10 chain: the INTENT line commits first on its own pool; a failure writes
// `${action}_rolled_back`). The domain re-checks under the Pariwar lock — a race lost after the pre-check is refused there and
// compensated. Refusals are translated to 4xx HERE, in the module's own translator (⛔ the shared error-mapping middleware).
//
// ⛔ env / config / flag read in this module (N6 — the `disaster-mode-invariant` gate scans for one).
//
// ⭐ Story 14.1a (PQ4 B — Decision `-595` item 5; `-597`; author-commit `-598`): the Trustee Panel's accounts RECORD / CONFIRM /
// WITHDRAW / REVOKE its decision (`disaster.record_decision`, DL2 "D-two"); the Pariwar Admins propose / confirm a window ON a live
// decision and propose / confirm / withdraw its early END (`disaster.declare`, DL11 A). The one-holder `…/end` is REMOVED (DL8 A).
// Holding a key only admits the route — the domain refuses an account without the role's grant at THIS Pariwar (409, plain words).

import { createHash, randomUUID } from 'node:crypto';

import { audit, canonicalJsonStringify, disasterWindow, ids, rbac, type Db, type schema } from '@twt/domain';
import type {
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
import type { FastifyRequest } from 'fastify';

import { ADMIN_GLOBAL_NAMESPACE, type AppDeps } from '../../context.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { loadGlobalActorGrants } from '../rbac/index.js';

/** The ONE key for propose / confirm / withdraw a window and propose / confirm / withdraw its end (`-594` DL5) — held by `pariwar_admin`. */
export const DISASTER_DECLARE_KEY = 'disaster.declare';
/** Story 14.1a — record / confirm / withdraw / revoke the Trustee Panel's decision (DL2 "D-two") — held by `trustee_panel`. */
export const DISASTER_RECORD_DECISION_KEY = 'disaster.record_decision';
/** A holder of the cycle-freeze key also sees the banner (the trustee who presses Commit must know the month is paced). */
const CYCLE_FREEZE_KEY = 'cycle.freeze';

const AUDIT_PROPOSED = 'pariwar.disaster_window.proposed';
const AUDIT_CONFIRMED = 'pariwar.disaster_window.confirmed';
const AUDIT_WITHDRAWN = 'pariwar.disaster_window.withdrawn';
// Story 14.1a — the two-account end and the recorded decision (DL9 A: chain lines; only the end CONFIRMATION also emits `disaster.ended`).
const AUDIT_END_PROPOSED = 'pariwar.disaster_window.end_proposed';
const AUDIT_END_CONFIRMED = 'pariwar.disaster_window.end_confirmed';
const AUDIT_END_WITHDRAWN = 'pariwar.disaster_window.end_withdrawn';
const AUDIT_DECISION_RECORDED = 'pariwar.disaster_decision.recorded';
const AUDIT_DECISION_CONFIRMED = 'pariwar.disaster_decision.confirmed';
const AUDIT_DECISION_WITHDRAWN = 'pariwar.disaster_decision.withdrawn';
const AUDIT_DECISION_REVOKED = 'pariwar.disaster_decision.revoked';

/**
 * Story 14.1a — the 0240 triggers' FIXED messages (SQLSTATE 23000), mapped to the domain refusal they back up: the µs between the
 * domain's `at` and the trigger's `clock_timestamp()`, a grant removed, or a recorder racing in. ⛔ A raw 23000 reaching the client as a 500.
 */
const TRIGGER_REFUSALS: readonly [RegExp, () => Error][] = [
  [/pariwar_disaster_windows_decision_check: a window rests on a live/, () => new disasterWindow.DisasterWindowDecisionNotLiveError(null)],
  [/the account that recorded or confirmed the decision cannot sign/, () => new disasterWindow.DisasterWindowRecorderCannotSignError('')],
  [/only a pariwar_admin account at this Pariwar/, () => new disasterWindow.DisasterWindowSignerNotPariwarAdminError('')],
  [/pariwar_disaster_decisions_guard: (the recorder holds no|only a) trustee_panel/, () => new disasterWindow.DisasterDecisionNotTrusteeError('')],
];

function fromTrigger(err: unknown): unknown {
  const e = err as { code?: string; message?: string; cause?: { code?: string; message?: string } };
  const pg = e?.code === '23000' ? e : e?.cause?.code === '23000' ? e.cause : null;
  if (!pg?.message) return err;
  for (const [re, make] of TRIGGER_REFUSALS) if (re.test(pg.message)) return make();
  return err;
}

/** The module's OWN translator (the `translateCycleFreezeError` pattern) — a domain refusal → its 4xx, else rethrow. */
export function translateDisasterWindowError(raw: unknown): never {
  const err = fromTrigger(raw);
  if (err instanceof disasterWindow.DisasterWindowInvalidError) {
    throw new BadRequestError(`The ${err.field.replace(/_/g, ' ')} ${err.detail}.`, 'disaster_window.invalid', { field: err.field });
  }
  if (err instanceof disasterWindow.DisasterWindowNotFoundError) {
    throw new NotFoundError('Disaster window not found', 'disaster_window.not_found');
  }
  if (err instanceof disasterWindow.DisasterWindowPendingExistsError) {
    throw new ConflictError(
      'A disaster window is already proposed and waiting for a second account to confirm it — confirm or withdraw it first',
      'disaster_window.pending_exists',
      { pending_window_id: err.pendingWindowId },
    );
  }
  if (err instanceof disasterWindow.DisasterWindowNotPendingError) {
    throw new ConflictError('This disaster window is no longer waiting for confirmation', 'disaster_window.not_pending');
  }
  if (err instanceof disasterWindow.DisasterWindowProposalStaleError) {
    throw new ConflictError(
      'This proposal is more than 7 days old and can no longer be confirmed — propose it again',
      'disaster_window.proposal_stale',
    );
  }
  if (err instanceof disasterWindow.DisasterWindowSameSignerError) {
    throw new ConflictError(
      'A disaster window must be confirmed by a different account from the one that proposed it',
      'disaster_window.same_signer',
    );
  }
  if (err instanceof disasterWindow.DisasterWindowNotActiveError) {
    throw new ConflictError(
      'Only a confirmed disaster window can be ended (a proposal that was never confirmed is withdrawn instead)',
      'disaster_window.not_active',
    );
  }
  if (err instanceof disasterWindow.DisasterWindowAlreadyEndedError) {
    throw new ConflictError('This disaster window’s end is already set', 'disaster_window.already_ended', {
      ended_at: err.endedAt.toISOString(),
    });
  }
  if (err instanceof disasterWindow.DisasterWindowSignerDisplayMissingError) {
    throw new ConflictError('Set your display name before signing a disaster window', 'disaster_window.display_name_missing');
  }
  // ── Story 14.1a ──
  if (err instanceof disasterWindow.DisasterWindowDecisionNotLiveError) {
    throw new ConflictError(
      'The recorded Trustee Panel decision this window rests on is not in force (not confirmed yet, withdrawn, revoked, or outside its dates)',
      'disaster_decision.not_live',
    );
  }
  if (err instanceof disasterWindow.DisasterWindowRecorderCannotSignError) {
    throw new ConflictError(
      'A trustee who recorded or confirmed the Panel decision cannot also sign a window that rests on it',
      'disaster_window.recorder_cannot_sign',
    );
  }
  if (err instanceof disasterWindow.DisasterWindowCapExceedsDecisionError) {
    throw new ConflictError(
      `The Panel's decision allows at most ${err.decisionCap} families a month — lower the number`,
      'disaster_window.cap_exceeds_decision',
      { max_monthly_claim_cap: err.decisionCap },
    );
  }
  if (err instanceof disasterWindow.DisasterWindowOutlastsDecisionError) {
    throw new ConflictError(
      'This window would run past the end of the Panel decision it rests on — shorten it or start it earlier',
      'disaster_window.outlasts_decision',
      { valid_until: err.validUntil.toISOString() },
    );
  }
  if (err instanceof disasterWindow.DisasterWindowDecisionAlreadyUsedError) {
    throw new ConflictError(
      'This Panel decision already has a window resting on it — a new window needs a new Panel decision',
      'disaster_window.decision_already_used',
    );
  }
  if (err instanceof disasterWindow.DisasterWindowSignerNotPariwarAdminError) {
    throw new ConflictError('Only a Pariwar Admin of this Pariwar can sign a disaster window', 'disaster_window.not_pariwar_admin');
  }
  if (err instanceof disasterWindow.DisasterWindowEndProposalNotFoundError) {
    throw new NotFoundError('End proposal not found', 'disaster_window.end_proposal_not_found');
  }
  if (err instanceof disasterWindow.DisasterWindowEndPendingExistsError) {
    throw new ConflictError(
      'Ending this window is already proposed and waiting for a second account — confirm or withdraw that first',
      'disaster_window.end_pending_exists',
      { proposal_id: err.proposalId },
    );
  }
  if (err instanceof disasterWindow.DisasterWindowEndProposalNotOpenError) {
    throw new ConflictError('This end proposal is no longer waiting for confirmation', 'disaster_window.end_not_open');
  }
  if (err instanceof disasterWindow.DisasterWindowEndProposalStaleError) {
    throw new ConflictError(
      'This end proposal is more than 7 days old and can no longer be confirmed — propose the end again',
      'disaster_window.end_proposal_stale',
    );
  }
  if (err instanceof disasterWindow.DisasterWindowEndSameSignerError) {
    throw new ConflictError(
      'Ending a window must be confirmed by a different account from the one that proposed it',
      'disaster_window.end_same_signer',
    );
  }
  if (err instanceof disasterWindow.DisasterDecisionInvalidError) {
    throw new BadRequestError(`The ${err.field.replace(/_/g, ' ')} ${err.detail}.`, 'disaster_decision.invalid', { field: err.field });
  }
  if (err instanceof disasterWindow.DisasterDecisionNotFoundError) {
    throw new NotFoundError('Recorded decision not found', 'disaster_decision.not_found');
  }
  if (err instanceof disasterWindow.DisasterDecisionNotTrusteeError) {
    throw new ConflictError('Only a Trustee Panel account of this Pariwar can record or act on a Panel decision', 'disaster_decision.not_trustee');
  }
  if (err instanceof disasterWindow.DisasterDecisionSelfConfirmError) {
    throw new ConflictError(
      'A Panel decision must be confirmed by a different trustee from the one who recorded it',
      'disaster_decision.self_confirm',
    );
  }
  if (err instanceof disasterWindow.DisasterDecisionStaleError) {
    throw new ConflictError(
      'This decision was recorded more than 7 days ago and can no longer be confirmed — record it again',
      'disaster_decision.stale',
    );
  }
  if (err instanceof disasterWindow.DisasterDecisionNotPendingError) {
    throw new ConflictError('This decision is no longer waiting for confirmation', 'disaster_decision.not_pending');
  }
  if (err instanceof disasterWindow.DisasterDecisionNotRevocableError) {
    throw new ConflictError('Only a confirmed decision that is not already revoked can be revoked', 'disaster_decision.not_revocable');
  }
  if (err instanceof disasterWindow.DisasterDecisionDuplicateRefError) {
    throw new ConflictError(
      'A decision with this Panel reference is already recorded for this Pariwar — use the Panel’s own, distinct reference',
      'disaster_decision.duplicate_ref',
    );
  }
  throw err;
}

function iso(d: Date | null): string | null {
  return d ? d.toISOString() : null;
}

function endProposalDto(p: schema.PariwarDisasterWindowEndProposalRow | null, now: Date): DisasterWindowResponse['end_proposal'] {
  if (!p) return null;
  const status =
    p.confirmedAt !== null
      ? ('confirmed' as const)
      : p.proposedAt.getTime() <= now.getTime() - disasterWindow.DISASTER_END_PROPOSAL_STALE_MS
        ? ('stale' as const)
        : ('open' as const);
  return {
    proposal_id: p.proposalId,
    status,
    reason: p.reason,
    proposed_by_actor_id: p.proposedByActorId,
    proposed_by_display: p.proposedByDisplay,
    proposed_at: p.proposedAt.toISOString(),
    confirmed_by_actor_id: p.confirmedByActorId ?? null,
    confirmed_by_display: p.confirmedByDisplay ?? null,
    confirmed_at: iso(p.confirmedAt),
  };
}

function decisionDto(d: schema.PariwarDisasterDecisionRow, now: Date): DisasterDecisionResponse {
  return {
    decision_id: d.decisionId,
    pariwar_id: d.pariwarId,
    status: disasterWindow.disasterDecisionStatusAt(d, now),
    decision_ref: d.decisionRef,
    max_monthly_claim_cap: d.maxMonthlyClaimCap,
    valid_from: d.validFrom.toISOString(),
    valid_until: d.validUntil.toISOString(),
    summary: d.summary,
    recorded_by_actor_id: d.recordedByActorId,
    recorded_by_display: d.recordedByDisplay,
    recorded_at: d.recordedAt.toISOString(),
    confirmed_by_actor_id: d.confirmedByActorId ?? null,
    confirmed_by_display: d.confirmedByDisplay ?? null,
    confirmed_at: iso(d.confirmedAt),
    withdrawn_at: iso(d.withdrawnAt),
    withdraw_reason: d.withdrawReason ?? null,
    withdrawn_by_display: d.withdrawnByDisplay ?? null,
    revoked_at: iso(d.revokedAt),
    revoked_by_display: d.revokedByDisplay ?? null,
    revoke_reason: d.revokeReason ?? null,
  };
}

function toDto(w: disasterWindow.DisasterWindowWithSignatures, now: Date): DisasterWindowResponse {
  const r = w.window;
  return {
    window_id: r.windowId,
    pariwar_id: r.pariwarId,
    status: disasterWindow.disasterWindowStatusAt(r, now, disasterWindow.DISASTER_WINDOW_PROPOSAL_STALE_MS),
    disaster_label: r.disasterLabel,
    effective_from: r.effectiveFrom.toISOString(),
    expected_duration_months: r.expectedDurationMonths,
    expires_at: r.expiresAt.toISOString(),
    monthly_claim_cap: r.monthlyClaimCap,
    reason: r.reason,
    proposed_at: r.proposedAt.toISOString(),
    activated_at: iso(r.activatedAt),
    withdrawn_at: iso(r.withdrawnAt),
    withdraw_reason: r.withdrawReason ?? null,
    ended_at: iso(r.endedAt),
    end_reason: r.endReason ?? null,
    end_note: r.endNote ?? null,
    superseded_by_window_id: r.supersededByWindowId ?? null,
    signatures: w.signatures.map((s: schema.PariwarDisasterWindowSignatureRow) => ({
      role: s.role,
      signer_actor_id: s.signerActorId,
      signer_display: s.signerDisplay,
      signed_at: s.signedAt.toISOString(),
    })),
    decision_id: r.decisionId ?? null,
    end_proposal: endProposalDto(w.endProposal, now),
  };
}

/**
 * The `:windowId` path param, LOWER-CASED (the branded-id rule — `uuidBrand`): Postgres matches either case, but the audit
 * `resourceLocator` and `requestPayloadHash` are built from this string, so an upper-case id would give the same window two
 * different locators and hashes across calls.
 */
function windowIdOf(request: FastifyRequest): string {
  return (request.params as { windowId: string }).windowId.toLowerCase();
}
/** The `:proposalId` path param, lower-cased (the same branded-id rule). */
function proposalIdOf(request: FastifyRequest): string {
  return (request.params as { proposalId: string }).proposalId.toLowerCase();
}
/** The `:decisionId` path param, lower-cased (the same branded-id rule). */
function decisionIdOf(request: FastifyRequest): string {
  return (request.params as { decisionId: string }).decisionId.toLowerCase();
}

/**
 * An ISO-8601 instant WITH an offset (`2026-12-20T09:30:00Z`, `…+05:30`) and a 4-digit year — the shape the responses carry. These
 * instants decide when the Panel's recorded decision is in force, so a loose string is ⛔ read in the API server's local zone
 * (`new Date("2026-12-20T00:00")`) or as a year-10000 `+010000-…` the response cannot serialize.
 */
// The hour is 00–23: ISO's `T24:00` is the NEXT day, the same silent date move the day check below refuses.
const ISO_INSTANT_RE = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;

/**
 * A body instant (types-only `z.string()` in the contract — a range failure in Zod would answer before the permission and step-up
 * hooks). Anything that is not an offset-bearing ISO-8601 instant becomes `Invalid Date`, which the domain refuses as a 400.
 */
export function instantOf(v: string): Date {
  if (!ISO_INSTANT_RE.test(v)) return new Date(Number.NaN);
  // V8 rolls an impossible day over (`2026-02-31` ⇒ 3 March): a legal validity date is ⛔ silently moved — refuse it.
  const [y, m, d] = v.slice(0, 10).split('-').map(Number) as [number, number, number];
  if (new Date(Date.UTC(y, m - 1, d)).getUTCDate() !== d) return new Date(Number.NaN);
  return new Date(v);
}

function payloadHash(o: Record<string, unknown>): string {
  return createHash('sha256').update(canonicalJsonStringify(o), 'utf8').digest('hex');
}

export function createDisasterWindowHandlers(deps: AppDeps) {
  function scopeCtx(request: FastifyRequest): { tx: Db; pariwarIdStr: string; pariwarId: ids.PariwarId; actorId: string } {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) throw new Error('[disaster-window] handler ran without session + scope-resolution');
    return { tx: scopeTx.tx, pariwarIdStr: scopeTx.pariwarId, pariwarId: ids.pariwarId(scopeTx.pariwarId), actorId };
  }

  async function readBack(tx: Db, pariwarId: ids.PariwarId, windowId: string): Promise<DisasterWindowResponse> {
    const w = await disasterWindow.getDisasterWindow(tx, pariwarId, windowId);
    if (!w) throw new Error('[disaster-window] the window just written is not readable');
    return toDto(w, new Date());
  }

  /** Run a pre-check, translating its refusal (a refused act writes ⛔ chain line). */
  async function precheck(fn: () => Promise<void>): Promise<void> {
    try {
      await fn();
    } catch (err) {
      translateDisasterWindowError(err);
    }
  }

  function intent(
    request: FastifyRequest,
    ctx: { pariwarIdStr: string; actorId: string },
    action: string,
    locator: string,
    body: Record<string, unknown>,
    collection: 'disaster-windows' | 'disaster-decisions' = 'disaster-windows',
  ) {
    return {
      pariwarId: ctx.pariwarIdStr,
      actorId: ctx.actorId,
      actorRole: null,
      action,
      resourceLocator: `pariwar/${ctx.pariwarIdStr}/${collection}/${locator}`,
      requestPayloadHash: payloadHash({ pariwar_id: ctx.pariwarIdStr, ...body }),
      traceId: request.requestContext.traceId ?? null,
    };
  }

  return {
    /** POST — propose (the FIRST signature). ⛔ Active until a different account confirms. */
    async propose(request: FastifyRequest): Promise<DisasterWindowResponse> {
      const ctx = scopeCtx(request);
      const body = request.body as DisasterWindowProposeRequest;
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const windowId = randomUUID();
      const input: disasterWindow.ProposeDisasterWindowInput = {
        windowId,
        pariwarId: ctx.pariwarId,
        actorId: ctx.actorId,
        actorDisplay,
        disasterLabel: body.disaster_label,
        effectiveFrom: body.effective_from ? new Date(body.effective_from) : new Date(),
        expectedDurationMonths: body.expected_duration_months,
        monthlyClaimCap: body.monthly_claim_cap,
        reason: body.reason,
        decisionId: body.decision_id,
      };
      await precheck(() => disasterWindow.assertProposable(ctx.tx, input, new Date()));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_PROPOSED, `${windowId};cap=${body.monthly_claim_cap}`, {
            window_id: windowId,
            disaster_label: body.disaster_label.trim(),
            effective_from: input.effectiveFrom.toISOString(),
            expected_duration_months: body.expected_duration_months,
            monthly_claim_cap: body.monthly_claim_cap,
            reason: body.reason.trim(),
            decision_id: body.decision_id.toLowerCase(),
          }),
          mutate: async () => {
            await disasterWindow.proposeDisasterWindow(ctx.tx, input);
            return readBack(ctx.tx, ctx.pariwarId, windowId);
          },
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/:windowId/confirm — the SECOND signature by a DIFFERENT account; the window becomes active (supersedes). */
    async confirm(request: FastifyRequest): Promise<DisasterWindowResponse> {
      const ctx = scopeCtx(request);
      const windowId = windowIdOf(request);
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const input = { pariwarId: ctx.pariwarId, windowId, actorId: ctx.actorId, actorDisplay };
      await precheck(() => disasterWindow.assertConfirmable(ctx.tx, input, new Date()));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_CONFIRMED, `${windowId}/confirm`, { window_id: windowId }),
          mutate: async () => {
            await disasterWindow.confirmDisasterWindow(ctx.tx, input);
            return readBack(ctx.tx, ctx.pariwarId, windowId);
          },
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/:windowId/withdraw — a pending proposal withdrawn (the proposer or any holder). Audit-only (⛔ event). */
    async withdraw(request: FastifyRequest): Promise<DisasterWindowResponse> {
      const ctx = scopeCtx(request);
      const windowId = windowIdOf(request);
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      await precheck(() => disasterWindow.assertWithdrawable(ctx.tx, { pariwarId: ctx.pariwarId, windowId, actorId: ctx.actorId, actorDisplay }));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_WITHDRAWN, `${windowId}/withdraw`, { window_id: windowId }),
          mutate: async () => {
            await disasterWindow.withdrawDisasterWindow(ctx.tx, { pariwarId: ctx.pariwarId, windowId, actorId: ctx.actorId });
            return readBack(ctx.tx, ctx.pariwarId, windowId);
          },
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/:windowId/end-proposals — the FIRST of two accounts proposes to end an active window, with a reason (N4). */
    async proposeEnd(request: FastifyRequest): Promise<DisasterWindowResponse> {
      const ctx = scopeCtx(request);
      const windowId = windowIdOf(request);
      const body = request.body as DisasterWindowEndProposeRequest;
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const proposalId = randomUUID();
      const input = { proposalId, pariwarId: ctx.pariwarId, windowId, actorId: ctx.actorId, actorDisplay, reason: body.reason };
      await precheck(() => disasterWindow.assertEndProposable(ctx.tx, input, new Date()));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_END_PROPOSED, `${windowId}/end-proposals/${proposalId}`, {
            window_id: windowId,
            proposal_id: proposalId,
            reason: body.reason.trim(),
          }),
          mutate: async () => {
            await disasterWindow.proposeDisasterWindowEnd(ctx.tx, input);
            return readBack(ctx.tx, ctx.pariwarId, windowId);
          },
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/end-proposals/:proposalId/confirm — a DIFFERENT account confirms; the window ends now (or closes `expired`). */
    async confirmEnd(request: FastifyRequest): Promise<DisasterWindowResponse> {
      const ctx = scopeCtx(request);
      const proposalId = proposalIdOf(request);
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const input = { pariwarId: ctx.pariwarId, proposalId, actorId: ctx.actorId, actorDisplay };
      await precheck(() => disasterWindow.assertEndConfirmable(ctx.tx, input, new Date()));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_END_CONFIRMED, `end-proposals/${proposalId}/confirm`, { proposal_id: proposalId }),
          mutate: async () => {
            const { window } = await disasterWindow.confirmDisasterWindowEnd(ctx.tx, input);
            return readBack(ctx.tx, ctx.pariwarId, window.windowId);
          },
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/end-proposals/:proposalId/withdraw — any carrier of the Pariwar (the proposer included). Audit-only (⛔ event). */
    async withdrawEnd(request: FastifyRequest): Promise<DisasterWindowResponse> {
      const ctx = scopeCtx(request);
      const proposalId = proposalIdOf(request);
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const input = { pariwarId: ctx.pariwarId, proposalId, actorId: ctx.actorId, actorDisplay };
      await precheck(() => disasterWindow.assertEndWithdrawable(ctx.tx, input));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_END_WITHDRAWN, `end-proposals/${proposalId}/withdraw`, { proposal_id: proposalId }),
          mutate: async () => {
            const p = await disasterWindow.withdrawDisasterWindowEnd(ctx.tx, input);
            return readBack(ctx.tx, ctx.pariwarId, p.windowId);
          },
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    // ── Story 14.1a — the Trustee Panel's recorded decision (DL2 "D-two") ────────────────────────────────────────────────

    /** POST …/disaster-decisions — a trustee RECORDS the Panel's decision (PENDING until ANOTHER trustee confirms). */
    async recordDecision(request: FastifyRequest): Promise<DisasterDecisionResponse> {
      const ctx = scopeCtx(request);
      const body = request.body as DisasterDecisionRecordRequest;
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const decisionId = randomUUID();
      const input: disasterWindow.RecordDisasterDecisionInput = {
        decisionId,
        pariwarId: ctx.pariwarId,
        actorId: ctx.actorId,
        actorDisplay,
        decisionRef: body.decision_ref,
        maxMonthlyClaimCap: body.max_monthly_claim_cap,
        validFrom: instantOf(body.valid_from),
        validUntil: instantOf(body.valid_until),
        summary: body.summary,
      };
      await precheck(() => disasterWindow.assertDecisionRecordable(ctx.tx, input, new Date()));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(
            request,
            ctx,
            AUDIT_DECISION_RECORDED,
            `${decisionId};cap=${body.max_monthly_claim_cap}`,
            {
              decision_id: decisionId,
              decision_ref: body.decision_ref.trim(),
              max_monthly_claim_cap: body.max_monthly_claim_cap,
              valid_from: input.validFrom.toISOString(),
              valid_until: input.validUntil.toISOString(),
              summary: body.summary.trim(),
            },
            'disaster-decisions',
          ),
          mutate: async () => decisionDto(await disasterWindow.recordDisasterDecision(ctx.tx, input), new Date()),
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/disaster-decisions/:decisionId/confirm — a DIFFERENT trustee confirms; the decision is live within its period. */
    async confirmDecision(request: FastifyRequest): Promise<DisasterDecisionResponse> {
      const ctx = scopeCtx(request);
      const decisionId = decisionIdOf(request);
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const input = { pariwarId: ctx.pariwarId, decisionId, actorId: ctx.actorId, actorDisplay };
      await precheck(() => disasterWindow.assertDecisionConfirmable(ctx.tx, input, new Date()));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_DECISION_CONFIRMED, `${decisionId}/confirm`, { decision_id: decisionId }, 'disaster-decisions'),
          mutate: async () => decisionDto(await disasterWindow.confirmDisasterDecision(ctx.tx, input), new Date()),
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/disaster-decisions/:decisionId/withdraw — any trustee of the Pariwar withdraws a PENDING decision. */
    async withdrawDecision(request: FastifyRequest): Promise<DisasterDecisionResponse> {
      const ctx = scopeCtx(request);
      const decisionId = decisionIdOf(request);
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const input = { pariwarId: ctx.pariwarId, decisionId, actorId: ctx.actorId, actorDisplay };
      await precheck(() => disasterWindow.assertDecisionWithdrawable(ctx.tx, input));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_DECISION_WITHDRAWN, `${decisionId}/withdraw`, { decision_id: decisionId }, 'disaster-decisions'),
          mutate: async () => decisionDto(await disasterWindow.withdrawDisasterDecision(ctx.tx, input), new Date()),
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** POST …/disaster-decisions/:decisionId/revoke — ONE trustee revokes a live decision (it stops NEW windows; ⛔ one in force). */
    async revokeDecision(request: FastifyRequest): Promise<DisasterDecisionResponse> {
      const ctx = scopeCtx(request);
      const decisionId = decisionIdOf(request);
      const body = request.body as DisasterDecisionRevokeRequest;
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      const input = { pariwarId: ctx.pariwarId, decisionId, actorId: ctx.actorId, actorDisplay, reason: body.reason };
      await precheck(() => disasterWindow.assertDecisionRevocable(ctx.tx, input));
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(
            request,
            ctx,
            AUDIT_DECISION_REVOKED,
            `${decisionId}/revoke`,
            { decision_id: decisionId, reason: body.reason.trim() },
            'disaster-decisions',
          ),
          mutate: async () => decisionDto(await disasterWindow.revokeDisasterDecision(ctx.tx, input), new Date()),
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
    },

    /** GET …/disaster-decisions?limit= — the Pariwar's decisions (bounded) + the ids a window can rest on now (DL10 B). */
    async listDecisions(request: FastifyRequest): Promise<DisasterDecisionListResponse> {
      const ctx = scopeCtx(request);
      const q = request.query as DisasterDecisionListQuery;
      const now = new Date();
      const rows = await disasterWindow.listDisasterDecisions(ctx.tx, ctx.pariwarId, q.limit);
      const available = await disasterWindow.listLiveDisasterDecisions(ctx.tx, ctx.pariwarId, now, disasterWindow.DISASTER_DECISION_LIST_LIMIT_CAP);
      return {
        items: rows.map((d) => decisionDto(d, now)),
        available_decision_ids: available.map((d) => d.decisionId),
        limit: Math.min(q.limit ?? disasterWindow.DISASTER_DECISION_LIST_LIMIT_DEFAULT, disasterWindow.DISASTER_DECISION_LIST_LIMIT_CAP),
      };
    },

    /** GET …/disaster-windows?limit= — the Pariwar's history (bounded). */
    async list(request: FastifyRequest): Promise<DisasterWindowListResponse> {
      const ctx = scopeCtx(request);
      const q = request.query as DisasterWindowListQuery;
      const rows = await disasterWindow.listDisasterWindows(ctx.tx, ctx.pariwarId, q.limit);
      const now = new Date();
      return {
        items: rows.map((w) => toDto(w, now)),
        limit: Math.min(q.limit ?? disasterWindow.DISASTER_WINDOW_HISTORY_LIMIT_DEFAULT, disasterWindow.DISASTER_WINDOW_HISTORY_LIMIT_CAP),
      };
    },

    /**
     * GET /api/v1/admin/disaster-windows/active — the chrome banner, ACTOR-SCOPED (AC2). ⛔ `requireGlobalOrAnyPariwarPermission`
     * (one key, a 403 and a denial line): it is fetched on EVERY admin page. A GLOBAL holder of `disaster.declare` or
     * `cycle.freeze` (incl. super_admin) sees every Pariwar's active windows; a Pariwar holder sees those Pariwars; anyone else
     * gets `[]` with ⛔ denial line. ONE query on `deps.serviceDb` with the Pariwar set bound EXPLICITLY.
     *
     * ⭐ DELIBERATE (checklist family 9): `[adminSession]` only — no scope hook, no `requireGlobalOrAnyPariwarPermission` — and a
     * BYPASSRLS read, because the banner must show a global holder every Pariwar's window on every page without a 403 or a denial
     * line per page view. The gate is THIS function's grant check (`loadGlobalActorGrants` + the per-Pariwar `hasPermission`), the
     * same two keys and dimensions as the cycle-freeze route. RE-EXAMINE (the sibling `requireGlobalOrAnyPariwarPermission`'s own
     * triggers) when (a) a tenant-liveness / Pariwar-deactivation predicate ships (a deactivated Pariwar's window must stop
     * showing), (b) `role_grants` gains a revocation path this read does not see, or (c) a third key may see the banner.
     * A global holder may be shown a window of a Pariwar whose PAGE they cannot open (a scoped grant is per Pariwar) — the banner
     * names it; the page is the grant's.
     */
    async active(request: FastifyRequest): Promise<DisasterWindowActiveListResponse> {
      const actorId = request.requestContext.actorId;
      if (!actorId) throw new Error('[disaster-window] active read ran without an admin session');
      const grants = await loadGlobalActorGrants(deps.servicePool, actorId);
      const keys = [DISASTER_DECLARE_KEY, CYCLE_FREEZE_KEY];
      const global = keys.some((k) =>
        rbac.hasPermission(grants, k, { dimension: 'global', value: null, pariwarId: ADMIN_GLOBAL_NAMESPACE }),
      );
      const pariwarIds = global
        ? []
        : [
            ...new Set(
              grants
                .filter((g) =>
                  keys.some((k) => rbac.hasPermission([g], k, { dimension: 'pariwar', value: g.pariwarId, pariwarId: g.pariwarId })),
                )
                .map((g) => g.pariwarId),
            ),
          ];
      const q = request.query as DisasterWindowActiveQuery;
      const limit = Math.min(q.limit ?? disasterWindow.DISASTER_WINDOW_ACTIVE_LIMIT_CAP, disasterWindow.DISASTER_WINDOW_ACTIVE_LIMIT_CAP);
      if (!global && pariwarIds.length === 0) return { items: [], limit, truncated: false };
      const { rows, truncated } = await disasterWindow.listActiveDisasterWindowsPage(
        deps.serviceDb,
        global ? 'all' : { pariwarIds },
        new Date(),
        limit,
      );
      return {
        items: rows.map((r) => ({
          window_id: r.windowId,
          pariwar_id: r.pariwarId,
          disaster_label: r.disasterLabel,
          monthly_claim_cap: r.monthlyClaimCap,
          effective_from: r.effectiveFrom.toISOString(),
          expires_at: r.expiresAt.toISOString(),
          ended_at: iso(r.endedAt),
        })),
        limit,
        truncated,
      };
    },
  };
}
