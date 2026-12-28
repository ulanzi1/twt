// Per-Pariwar DRIVE TARGET admin handlers: who may SEE the target (Story 11b.13; the setting half removed by Story 11b.18).
//
// Thin handlers over the `@twt/domain` reveal accessors, on the scoped admin chain
// [requireAdminSession, scopeResolutionHook, requirePermissionHook(pariwar.manage_drive_target_visibility)] — the
// `nominee-bank-masking` precedent. The mechanism — rationale, audit anchor, actor/display consistency, the grant check, the
// `member ≥ public` refusal — is owned ENTIRELY by `pool/drive-target-policy.ts` and is ⛔ NOT re-implemented here.
//
// Governance of record: `2026-09-07-204` cl.2, 3 and `2026-09-04-190` cl.7(b)/(c) (Trustee-ratified) · `-189` cl.3 ·
// `2026-09-06-203` cl.5 (no version check) · `2026-09-05-201` cl.2-3 (the optional key) · `2026-12-28-702` DL4.
//
// ⛔ NOBODY SETS THE TARGET. It is calculated for each drive; there is no handler for it and ⛔ none may be added.
// ⭐ WHAT THIS CHANGES IS LIVE: the app's drive list and drive page follow the members' switch, the website's drive list the public
// one (cached for up to five minutes, `s-maxage=300`).
//
// ── The rejection paths, each with a DESIGNED status ────────────────────────────────────────────
// ⚠ KEPT IN SYNC with the OpenAPI `responses` blocks in `packages/contracts/scripts/emit-openapi.ts`: if you change one, change both.
//   400 — a blank rationale, rejected at the CONTRACT boundary (`SetDriveTargetVisibilityRequest`); an unusable `Idempotency-Key`
//         (blank, too long, or with a comma: `pariwar.drive_target_idempotency_key_invalid`).
//   401 — no admin session (`requireAdminSession`).
//   403 — the session lacks the grant (`requirePermissionHook`). ⭐ THIS is the denial a `pariwar_admin` hits.
//   404 — ⭐ the acting admin has ⛔ NO grant for this Pariwar at all, so scope resolution never
//         attaches it. ⚠ A DIFFERENT LAYER from the 403: *404 = "this Pariwar is not yours"*,
//         *403 = "it is yours, but you lack this key"*.
//   409 — `admin.display_name_missing`; `pariwar.drive_target_idempotency_in_progress`.
//   422 — `pariwar.drive_target_visibility_invalid` (public-revealed while members hidden).
//         ⚠ `pariwar.drive_target_ungoverned_change` is REGISTERED at 422 but is ⛔ UNREACHABLE
//         through HTTP: every one of its throw conditions is pre-empted upstream (Zod, the
//         always-minted audit anchor, the 409 display-name check, the 403 hook). It is a BACKSTOP
//         for non-HTTP callers, ⛔ not a response this API emits.
//   503 — `pariwar.drive_target_outcome_unknown`: the answer to the COMMIT was lost AND Postgres could not be asked what became of it.
//         The change may stand, so no `_rolled_back` line is written. The same request with the same key settles it.
// ⚠ A COMMIT that was undone is a 500, and the audit log then has `…changed_rolled_back`. So is the `!scopeTx || !actorId` guard below: a
// handler reached without its own hooks is a wiring bug, ⛔ not a caller error. Every DOMAIN error class this module can raise IS
// REGISTERED in `middleware/error-mapping/index.ts`. ⛔ Do not add a domain throw here without registering it.
//
// ── PII discipline ──────────────────────────────────────────────────────────────────────────────
// ⛔ NOTHING HERE READS, DECRYPTS, LOGS OR ECHOES MEMBER DATA. This module writes two booleans per Pariwar. The row + audit lines
// carry ids + timestamps + the chosen values + a staff-authored rationale + the acting admin's controlled `users.display_name`.

import { createHash } from 'node:crypto';

import type {
  DriveTargetVisibilityResponse,
  SetDriveTargetVisibilityRequest,
} from '@twt/contracts';
import {
  audit,
  canonicalJsonStringify,
  idempotency,
  ids,
  pool as poolDomain,
  schema,
  type Db,
} from '@twt/domain';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { AdminDisplayNameMissingError } from '../../http-errors.js';
import { withIdempotencyInTx } from '../../lib/optional-idempotency.js';
import { CommitOutcomeUnknownError, commitScopeTx } from '../../lib/settled-commit.js';
import type { ScopeTx } from '../../types.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';

/** The one key (`super_admin` ONLY). ⛔ Sourced from the domain constant, ⛔ not re-typed: the key string lives in one place. */
const MANAGE_DRIVE_TARGET_VISIBILITY_KEY = poolDomain.DRIVE_TARGET_VISIBILITY_PERMISSION_KEY;

/** Story 1.10 audit action — dotted-lowercase MULTI-dot (the writer's regex permits multiple). */
const AUDIT_ACTION_VISIBILITY_CHANGED = 'pariwar.drive_target_visibility.changed';

/** Serialize a visibility row → the transport DTO. An absent row is the ruled FAIL-CLOSED default. */
function toVisibilityDto(
  row: schema.PariwarDriveTargetVisibilityRow | null,
): DriveTargetVisibilityResponse {
  if (row === null) {
    // ⭐⭐ cl.7(b): nobody has chosen this, and what applies is HIDDEN FROM EVERYONE. ⚠⛔ The
    // deliberate OPPOSITE of the masking control's `D8-default` FAIL-OPEN — and the operator is told
    // WHICH state they are looking at, because *"nobody configured this"* and *"the Trust decided to
    // hide it"* are different facts.
    return {
      visibility: { revealToMembers: false, revealToPublic: false },
      configured: false,
      changedByDisplay: null,
      rationale: null,
      updatedAt: null,
    };
  }
  return {
    visibility: { revealToMembers: row.revealToMembers, revealToPublic: row.revealToPublic },
    configured: true,
    changedByDisplay: row.changedByDisplay,
    rationale: row.rationale,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function createDriveTargetHandlers(deps: AppDeps) {
  const idempotencyStore = idempotency.createKeyedStore(deps.pool);

  /** Read the scope-resolved tx + actor, or throw (the route chain guarantees both are present). */
  function scopeCtx(request: FastifyRequest): { scopeTx: ScopeTx; tx: Db; pariwarIdStr: string; actorId: string } {
    const scopeTx = request.scopeTx;
    const actorId = request.requestContext.actorId;
    if (!scopeTx || !actorId) {
      throw new Error('[drive-target] handler ran without session + scope-resolution');
    }
    return { scopeTx, tx: scopeTx.tx, pariwarIdStr: scopeTx.pariwarId, actorId };
  }

  /** Resolve the acting admin's controlled display name, or fail closed with a 409. */
  async function requireDisplayName(actorId: string): Promise<string> {
    // ⛔ The client NEVER supplies this — a browser-supplied display name would let an operator lie
    // about who made the change. Resolved BEFORE the domain write so the 409 arrives with no partial
    // state change ([[project_admin_display_name_attribution]]).
    const actorDisplay = await getDisplayName(deps.pool, actorId);
    if (actorDisplay === null) throw new AdminDisplayNameMissingError(actorId);
    return actorDisplay;
  }

  return {
    MANAGE_DRIVE_TARGET_VISIBILITY_KEY,

    /**
     * GET the Pariwar's reveal posture. ⛔ `super_admin` ONLY — a `pariwar_admin` gets a **403**
     * from the route's gate; ⛔ no handler branches on the caller's role.
     */
    async getVisibility(request: FastifyRequest): Promise<DriveTargetVisibilityResponse> {
      const { tx, pariwarIdStr } = scopeCtx(request);
      const row = await poolDomain.getDriveTargetVisibilityRow(tx, ids.pariwarId(pariwarIdStr));
      return toVisibilityDto(row);
    },

    /**
     * PUT the reveal switches — the `super_admin`-only DISCLOSURE act (cl.7(c)).
     *
     * ⛔ It ⛔ cannot touch the target: the target is calculated, is not on the request shape and not a column on
     * the record this writes (D2).
     *
     * ⛔ NO VERSION CHECK, by ruling (`2026-09-06-203` cl.5): the last save wins. ⇒ a second run of the same key could replace what
     * another Super Admin decided in between, and nothing would refuse it. So the key's answer is recorded in the SAME transaction as the
     * switches (`withIdempotencyInTx`): both are there or neither is, and one key is one write (code review 2026-12-28).
     */
    async setVisibility(request: FastifyRequest): Promise<DriveTargetVisibilityResponse> {
      const { scopeTx, tx, pariwarIdStr, actorId } = scopeCtx(request);
      const body = request.body as SetDriveTargetVisibilityRequest;
      const pariwarId = ids.pariwarId(pariwarIdStr);

      return withIdempotencyInTx<DriveTargetVisibilityResponse>(
        request,
        idempotencyStore,
        {
          namespace: `drive-target:visibility:${pariwarIdStr}`,
          invalidCode: 'pariwar.drive_target_idempotency_key_invalid',
          inProgressCode: 'pariwar.drive_target_idempotency_in_progress',
        },
        scopeTx,
        async (record) => {
          const actorDisplay = await requireDisplayName(actorId);
          const now = deps.clock();

          const saved = await audit.withCompensatingAudit(deps.servicePool, {
            auditIntent: {
              pariwarId: pariwarIdStr,
              actorId,
              actorRole: null,
              action: AUDIT_ACTION_VISIBILITY_CHANGED,
              // Constructed narrowly (this Pariwar's reveal) and ⛔ not a widening of any existing locator (the `2026-08-21-146`
              // re-examination trigger).
              resourceLocator: `pariwar/${pariwarIdStr}/drive-target-visibility`,
              requestPayloadHash: createHash('sha256')
                .update(
                  // ⚠ `canonicalJsonStringify` (RFC 8785), ⛔ NEVER a bespoke `JSON.stringify`: a digest is a function of the
                  // change's MEANING, ⛔ not of a serializer's key order.
                  // ⛔ NO `audit_id` HERE: this hash is part of the audit line about to be written, so its own id would be circular,
                  // and a made-up one would make the digest a function of a random number.
                  canonicalJsonStringify({
                    pariwar_id: pariwarIdStr,
                    reveal_to_members: body.visibility.revealToMembers,
                    reveal_to_public: body.visibility.revealToPublic,
                    updated_at: now.toISOString(),
                    rationale: body.rationale,
                  }),
                  'utf8',
                )
                .digest('hex'),
              traceId: request.requestContext.traceId ?? null,
            },
            // ⭐⭐ `auditId` is the id of the audit line `withCompensatingAudit` has just written. ⛔ Never make one up here: the column
            // has no foreign key, so a made-up id points at nothing and nothing fails (`audit-id-minting-fence.test.ts`).
            mutate: async ({ auditId }) => {
              const row = await poolDomain.setDriveTargetVisibility(tx, {
                pariwarId,
                visibility: body.visibility,
                changedByActor: ids.userId(actorId),
                changedByDisplay: actorDisplay,
                rationale: body.rationale,
                auditId,
                // The grants `scopeResolutionHook` already loaded — ⛔ do NOT call loadActorGrants again. `?? []` is the house
                // fail-closed idiom. ⚠ The domain check is a BACKSTOP; `requirePermissionHook` produces the 403 a caller sees.
                actorGrants: request.scopeGrants ?? [],
                now,
              });
              // ⭐ THE COMMIT IS HERE, INSIDE `mutate`, so a COMMIT that was undone gets its `_rolled_back` line. In `onSend` it came
              // after the audit was final, and the log kept a change that was never made. ⛔ The answer is built and recorded BEFORE it,
              // and nothing that can throw may follow it: a throw after the commit would mark a saved change as rolled back.
              // ⚠ An UNKNOWN outcome is RETURNED, ⛔ not thrown, for the same reason. `onSend` then does nothing.
              const response = toVisibilityDto(row);
              await record(response);
              return { response, auditId, outcome: await commitScopeTx(deps.pool, scopeTx) };
            },
          });
          if (saved.outcome === 'unknown') {
            request.log.error(
              { auditId: saved.auditId },
              '[drive-target] the outcome of the COMMIT is unknown: the audit line may stand for a change that was not made',
            );
            throw new CommitOutcomeUnknownError('pariwar.drive_target_outcome_unknown');
          }
          return saved.response;
        },
      );
    },
  };
}
