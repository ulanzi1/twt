// Disaster-window admin handlers — Story 14.1 (Decision `2026-12-15-594`; AC2, AC3, DL4–DL8, DL10, N4, N6, N8).
//
// Every write: (1) the refusal checks run as PRE-CHECKS on the scope tx (ranges, a pending proposal, the same signer, a stale
// proposal, an end already set) — so a REFUSED act writes ⛔ chain line (DL8; `audit/compensating.ts`); (2) then the act runs
// inside `audit.withCompensatingAudit` (the Story 1.10 chain: the INTENT line commits first on its own pool; a failure writes
// `${action}_rolled_back`). The domain re-checks under the Pariwar lock — a race lost after the pre-check is refused there and
// compensated. Refusals are translated to 4xx HERE, in the module's own translator (⛔ the shared error-mapping middleware).
//
// ⛔ env / config / flag read in this module (N6 — the `disaster-mode-invariant` gate scans for one).

import { createHash, randomUUID } from 'node:crypto';

import { audit, canonicalJsonStringify, disasterWindow, ids, rbac, type Db, type schema } from '@twt/domain';
import type {
  DisasterWindowActiveListResponse,
  DisasterWindowActiveQuery,
  DisasterWindowEndRequest,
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

/** The ONE key for propose / confirm / withdraw / end (DL5) — referenced by its STRING (⛔ a per-key constant in roles.ts). */
export const DISASTER_DECLARE_KEY = 'disaster.declare';
/** A holder of the cycle-freeze key also sees the banner (the trustee who presses Commit must know the month is paced). */
const CYCLE_FREEZE_KEY = 'cycle.freeze';

const AUDIT_PROPOSED = 'pariwar.disaster_window.proposed';
const AUDIT_CONFIRMED = 'pariwar.disaster_window.confirmed';
const AUDIT_WITHDRAWN = 'pariwar.disaster_window.withdrawn';
const AUDIT_ENDED = 'pariwar.disaster_window.ended';

/** The module's OWN translator (the `translateCycleFreezeError` pattern) — a domain refusal → its 4xx, else rethrow. */
export function translateDisasterWindowError(err: unknown): never {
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
  throw err;
}

function iso(d: Date | null): string | null {
  return d ? d.toISOString() : null;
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

  function intent(request: FastifyRequest, ctx: { pariwarIdStr: string; actorId: string }, action: string, locator: string, body: Record<string, unknown>) {
    return {
      pariwarId: ctx.pariwarIdStr,
      actorId: ctx.actorId,
      actorRole: null,
      action,
      resourceLocator: `pariwar/${ctx.pariwarIdStr}/disaster-windows/${locator}`,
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

    /** POST …/:windowId/end — ONE holder + a reason ends an active window early (the BUILD — PQ4 B, `-595`, makes it two accounts; roster Row 70). */
    async end(request: FastifyRequest): Promise<DisasterWindowResponse> {
      const ctx = scopeCtx(request);
      const windowId = windowIdOf(request);
      const body = request.body as DisasterWindowEndRequest;
      const actorDisplay = await getDisplayName(deps.pool, ctx.actorId);
      await precheck(() =>
        disasterWindow.assertEndable(ctx.tx, { pariwarId: ctx.pariwarId, windowId, note: body.reason, actorId: ctx.actorId, actorDisplay }),
      );
      try {
        return await audit.withCompensatingAudit(deps.servicePool, {
          auditIntent: intent(request, ctx, AUDIT_ENDED, `${windowId}/end`, { window_id: windowId, reason: body.reason.trim() }),
          mutate: async () => {
            await disasterWindow.endDisasterWindow(ctx.tx, { pariwarId: ctx.pariwarId, windowId, actorId: ctx.actorId, note: body.reason });
            return readBack(ctx.tx, ctx.pariwarId, windowId);
          },
        });
      } catch (err) {
        return translateDisasterWindowError(err);
      }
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
