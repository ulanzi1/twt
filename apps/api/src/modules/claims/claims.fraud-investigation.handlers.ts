// Story 6.22 — the fraud register's investigation: HTTP handlers (Task 4.3; DL3–DL7, DL10 (iv), DL14;
// `2026-11-01-438`). The domain writers decide; these handlers encrypt, resolve the actor's display name, map refusals and
// audit.
//
//   (a) POST …/claims/:claimCaseId/fraud-investigation/flag       — the helpline operator (`claim.flag_fraud`, pariwar).
//   (b) GET  …/members/:memberId/fraud-investigation/claims       — EVERY claim naming the member (same key, pariwar).
//   (c) POST …/claims/:claimCaseId/fraud-investigation/finding    — the District Admin (`claim.record_fraud_finding`,
//                                                                   district, step-up `FRAUD_FINDING_STEP_UP_CONTEXT`).
//   (d) GET  …/claims/:claimCaseId/fraud-investigation             — the console read (`claim.verify`, district): the notes
//                                                                   WITHHELD UNIFORMLY unless the viewer holds the finding key
//                                                                   at this district; a decrypting read is audited. A close-key-only
//                                                                   viewer (a Pariwar Admin) reads only the DL10 claims.
//   (e) GET  …/fraud-investigations                                — the work-list of OPEN flags (per-row district check; a Pariwar
//                                                                   Admin sees only the rows DL10 lets them close).
//   (f) POST …/claims/:claimCaseId/fraud-investigation/close      — ⭐ Story 6.22f: "the death is real" (`claim.close_fraud_flag`,
//                                                                   district, step-up `FRAUD_FLAG_CLOSE_STEP_UP_CONTEXT`).
//   (g) POST …/claims/:claimCaseId/fraud-investigation/reopen     — ⭐ Story 6.22f: the one-time re-open (the finding key, district,
//                                                                   step-up `FRAUD_FLAG_REOPEN_STEP_UP_CONTEXT`).
//
// ⛔ No Tier-1 in an audit context, a log line or an event (N6): ids, the outcome, `alive_confirmation`, reason codes.

import { AuthorizationDeniedError, claim as claimDomain, ids, member as memberDomain, rbac } from '@twt/domain';
import { isMemorialTextBlank } from '@twt/contracts';
import type {
  FraudFindingRequest,
  FraudFindingResponse,
  FraudFlagCloseResponse,
  FraudFlagReopenResponse,
  FraudFlagRequest,
  FraudFlagResponse,
  FraudFlagStepRequest,
  FraudInvestigationNote,
  FraudInvestigationResponse,
  MemberFraudClaimsResponse,
  OpenFraudInvestigationsResponse,
} from '@twt/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import {
  AdminDisplayNameMissingError,
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from '../../http-errors.js';
import { getDisplayName } from '../auth/admin/admin-auth.repo.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import { closeScopeTx, openScopeTx } from '../multi-tenant/scope-tx.js';
import { auditAuthorizationDenied, geoTreeResolverForRequest, loadActorGrants } from '../rbac/index.js';
import { readFraudFlagHistoryDtos } from './fraud-flag-history.js';
import { decryptFraudInvestigationNote, encryptFraudInvestigationNote } from './fraud-investigation-crypto.js';
import { refileConfirmationVia } from './refile-confirmation-via.js';

/** The flag + the helpline's per-member list — PARIWAR dimension (the operator is ⛔ district-scoped). */
export const FRAUD_FLAG_KEY = 'claim.flag_fraud';
/** The finding, the work-list and the console's note un-withholding — DISTRICT dimension. */
export const FRAUD_FINDING_KEY = 'claim.record_fraud_finding';
/** ⭐ Story 6.22f (DL10) — the close as "the death is real", the work-list, and (beside `claim.verify`) the investigation read. DISTRICT. */
export const FRAUD_FLAG_CLOSE_KEY = 'claim.close_fraud_flag';
/** The console read — the verifier console's own key (its holders already see the claim). */
export const FRAUD_INVESTIGATION_READ_KEY = 'claim.verify';

function scopeOf(request: FastifyRequest) {
  const scopeTx = request.scopeTx;
  const actorId = request.requestContext.actorId;
  if (!scopeTx || !actorId) throw new UnauthorizedError('Authentication required', 'auth.session_required');
  return { scopeTx, actorId, pariwarId: ids.pariwarId(scopeTx.pariwarId) };
}

async function resolveDisplay(deps: AppDeps, actorId: string): Promise<string> {
  const display = await getDisplayName(deps.pool, actorId);
  if (display == null || display.trim() === '') throw new AdminDisplayNameMissingError(actorId);
  return display;
}

const locator = (claimCaseId: string) => `claim:${claimCaseId.toLowerCase()}`;

/** Did THIS caller act? Case-insensitive — ONE comparison for every `viewer.is_…` flag and the work-list's (R2-6). */
const isSameActor = (stepActorId: string, actorId: string) => stepActorId.toLowerCase() === actorId.toLowerCase();

/**
 * Does the note carry a visible character? `trim()` strips ordinary whitespace but ⛔ U+200B-U+200D, U+2060, U+2800 or the Hangul
 * fillers (U+115F, U+1160, U+3164, U+FFA0 — LETTERS that draw nothing), so a note of those would satisfy "every step carries a note"
 * while being empty to a reader. The repo's ONE blank rule already handles all of them (strip the invisible class, then require a
 * letter, number, punctuation or symbol — the memorial's `isMemorialTextBlank`), so it is reused, ⛔ copied (code review 2026-11-02, RB11).
 */
export const hasVisibleText = (note: string): boolean => !isMemorialTextBlank(note);

/**
 * A refusal the WRITER owns, onto HTTP: 404 / 400 / 409 `fraud_investigation.<reason>` — ⛔ never a 500. EXPORTED so a unit test can turn
 * every domain reason into its wire code and pin `FRAUD_INVESTIGATION_ERROR_CODES` to it (RB6).
 */
export function translateFraudRefusal(err: unknown): never {
  if (err instanceof claimDomain.FraudInvestigationRefusedError) {
    const code = `fraud_investigation.${err.reason}`;
    if (err.reason === 'claim_not_found') throw new NotFoundError('Claim not found', code);
    if (err.reason === 'missing_note' || err.reason === 'missing_alive_confirmation') {
      throw new BadRequestError('The fraud investigation step is incomplete', code);
    }
    throw new ConflictError('The fraud investigation step was refused', code);
  }
  if (err instanceof claimDomain.ClaimStreamConcurrencyError) {
    throw new ConflictError('The claim changed while the step was being recorded — please try again', 'fraud_investigation.concurrent');
  }
  throw err;
}

/**
 * The bounded reason a refusal is audited with: the writer's reason, `concurrent`, or `missing_display` for the handler's own
 * `AdminDisplayNameMissingError` — whose WIRE code is the generic `admin.display_name_missing`, ⛔ `fraud_investigation.missing_display`.
 * ⛔ Never a message with data.
 */
function auditReason(err: unknown): string {
  if (err instanceof claimDomain.FraudInvestigationRefusedError) return err.reason;
  if (err instanceof claimDomain.ClaimStreamConcurrencyError) return 'concurrent';
  if (err instanceof AdminDisplayNameMissingError) return 'missing_display';
  return err instanceof Error ? err.name : 'unknown';
}

/** Best-effort audit: a failed audit write must ⛔ never turn a committed step into a 500, nor mask a refusal. */
function emitAuditBestEffort(
  deps: AppDeps,
  request: FastifyRequest,
  type: Parameters<typeof emitAuthAudit>[2],
  fields?: Parameters<typeof emitAuthAudit>[3],
): void {
  try {
    emitAuthAudit(deps, request, type, fields);
  } catch (err) {
    request.log.error({ err: err instanceof Error ? err.name : 'unknown' }, 'fraud-investigation: audit emit failed');
  }
}

/** Decrypt one note for an authorized reader: a failure / empty is `unreadable`; the RTBF sentinel is `anonymized`. */
async function readNote(deps: AppDeps, request: FastifyRequest, ciphertext: string, pariwarId: string, claimCaseId: string): Promise<FraudInvestigationNote> {
  try {
    const value = await decryptFraudInvestigationNote(ciphertext, pariwarId, deps.encryption);
    if (value === '') return { state: 'unreadable' };
    if (value === memberDomain.ANONYMIZED_SENTINEL) return { state: 'anonymized' };
    return { state: 'readable', value };
  } catch (err) {
    // The class name only — ⛔ never the ciphertext or a fragment of a decrypt.
    request.log.warn({ err: err instanceof Error ? err.name : 'unknown', claimCaseId }, 'fraud-investigation: decrypt failed; unreadable');
    return { state: 'unreadable' };
  }
}

export function createFraudInvestigationHandlers(deps: AppDeps) {
  const enc = deps.encryption;

  /** The grants of the caller that hold `key` at this district (the per-claim gate's own predicate, asked of ONE grant at a time). */
  async function grantsHolding(request: FastifyRequest, key: string, district: string | null) {
    const { scopeTx, actorId } = scopeOf(request);
    const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
    request.scopeGrants = grants;
    const target = { dimension: 'district', value: district, pariwarId: scopeTx.pariwarId } as const;
    const resolver = geoTreeResolverForRequest(request);
    return grants.filter((g) => rbac.hasPermission([g], key, target, { resolver }));
  }

  /**
   * ⭐ Story 6.22f DL10 — the authority the caller closes under: `holder` when ANY grant that carries the close key here is ⛔ a Pariwar
   * Admin's (a District Admin of this district, the Super Admin); `pariwar_admin` when that is all they have — the domain then applies the
   * one ruled case inside the write; `null` — ⛔ the key here.
   */
  async function closingAuthority(request: FastifyRequest, district: string | null): Promise<'holder' | 'pariwar_admin' | null> {
    const holding = await grantsHolding(request, FRAUD_FLAG_CLOSE_KEY, district);
    if (holding.length === 0) return null;
    return holding.some((g) => g.role !== 'pariwar_admin') ? 'holder' : 'pariwar_admin';
  }

  /** ⭐ Story 6.22f — the close and the re-open are ONE request shape: the display name, the blank check, the encryption, ONE scope-tx, the
   *  audits (a refusal too) and the refusal → HTTP map. `write` is the domain writer; ⛔ note, ⛔ name in an audit. */
  async function runFlagStep(
    request: FastifyRequest,
    reply: FastifyReply,
    audits: { readonly done: 'admin_claim.fraud_flag_closed' | 'admin_claim.fraud_flag_reopened'; readonly rejected: 'admin_claim.fraud_flag_close_rejected' | 'admin_claim.fraud_flag_reopen_rejected' },
    write: (
      client: Parameters<typeof claimDomain.reopenFraudFlag>[0],
      input: Parameters<typeof claimDomain.reopenFraudFlag>[1],
    ) => Promise<claimDomain.FraudFlagStepResult>,
  ): Promise<claimDomain.FraudFlagStepResult> {
    const { scopeTx: outer, actorId } = scopeOf(request);
    const { claimCaseId } = request.params as { claimCaseId: string };
    const body = request.body as FraudFlagStepRequest;
    const p = outer.pariwarId;

    let result: claimDomain.FraudFlagStepResult | undefined;
    let failure: unknown;
    try {
      const actorDisplay = await resolveDisplay(deps, actorId);
      if (!hasVisibleText(body.note)) {
        throw new claimDomain.FraudInvestigationRefusedError(claimCaseId, 'missing_note', 'every step carries a note');
      }
      const noteCiphertext = await encryptFraudInvestigationNote(body.note, p, enc);
      const scopeTx = await openScopeTx(deps, p);
      let ok = false;
      try {
        result = await write(scopeTx.client, {
          claimCaseId: ids.claimId(claimCaseId),
          pariwarId: ids.pariwarId(p),
          stepId: ids.claimFraudInvestigationStepId(body.step_id),
          noteCiphertext,
          actorId,
          actorDisplay,
          actor: 'operator',
        });
        ok = true;
      } finally {
        await closeScopeTx(scopeTx, ok);
      }
    } catch (err) {
      failure = err;
    }
    if (failure !== undefined || result === undefined) {
      emitAuditBestEffort(deps, request, audits.rejected, {
        actorId,
        pariwarId: p,
        resourceLocator: locator(claimCaseId),
        context: { claim_case_id: claimCaseId.toLowerCase(), reason: auditReason(failure) },
      });
      if (failure instanceof AdminDisplayNameMissingError) throw failure;
      return translateFraudRefusal(failure);
    }
    if (!result.replayed) {
      emitAuditBestEffort(deps, request, audits.done, {
        actorId,
        pariwarId: p,
        resourceLocator: locator(claimCaseId),
        context: { claim_case_id: claimCaseId.toLowerCase(), step_id: result.stepId, step: result.step, claim_state: result.claimState },
      });
    }
    void reply.status(result.replayed ? 200 : 201);
    return result;
  }

  return {
    /** (a) POST — the helpline operator FLAGS the claim. 201 new / 200 replay. */
    async postFlag(request: FastifyRequest, reply: FastifyReply): Promise<FraudFlagResponse> {
      const { scopeTx: outer, actorId } = scopeOf(request);
      const { claimCaseId } = request.params as { claimCaseId: string };
      const body = request.body as FraudFlagRequest;
      const p = outer.pariwarId;

      let result: Awaited<ReturnType<typeof claimDomain.flagClaimForFraudInvestigation>> | undefined;
      let failure: unknown;
      try {
        const actorDisplay = await resolveDisplay(deps, actorId);
        // An empty or visually-empty PLAINTEXT note is caught here, before it is encrypted (an empty plaintext does ⛔ encrypt to empty).
        if (!hasVisibleText(body.note)) {
          throw new claimDomain.FraudInvestigationRefusedError(claimCaseId, 'missing_note', 'every step carries a note');
        }
        const noteCiphertext = await encryptFraudInvestigationNote(body.note, p, enc);
        const scopeTx = await openScopeTx(deps, p);
        let ok = false;
        try {
          result = await claimDomain.flagClaimForFraudInvestigation(scopeTx.client, {
            claimCaseId: ids.claimId(claimCaseId),
            pariwarId: ids.pariwarId(p),
            stepId: ids.claimFraudInvestigationStepId(body.step_id),
            noteCiphertext,
            actorId,
            actorDisplay,
            actor: 'operator',
          });
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
      } catch (err) {
        failure = err;
      }

      if (failure !== undefined || result === undefined) {
        emitAuditBestEffort(deps, request, 'admin_claim.fraud_flag_rejected', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(claimCaseId),
          context: { claim_case_id: claimCaseId.toLowerCase(), reason: auditReason(failure) },
        });
        if (failure instanceof AdminDisplayNameMissingError) throw failure;
        return translateFraudRefusal(failure);
      }
      if (!result.replayed) {
        emitAuditBestEffort(deps, request, 'admin_claim.fraud_flagged', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(claimCaseId),
          context: { claim_case_id: claimCaseId.toLowerCase(), step_id: result.stepId, claim_state: result.claimState },
        });
      }
      void reply.status(result.replayed ? 200 : 201);
      return { claim_case_id: claimCaseId.toLowerCase(), step_id: result.stepId, claim_state: result.claimState, replayed: result.replayed };
    },

    /** (b) GET — every claim naming the member the operator has found and read back, in EVERY state. ⛔ PII. */
    async getMemberClaims(request: FastifyRequest): Promise<MemberFraudClaimsResponse> {
      const { scopeTx, actorId, pariwarId } = scopeOf(request);
      const { memberId } = request.params as { memberId: string };
      const memberIdBrand = ids.memberId(memberId);
      const rows = await claimDomain.listClaimsNamingMemberForFraudFlag(scopeTx.tx, pariwarId, memberIdBrand);
      // ⭐ Audited like its 6.21b sibling (`admin_death_certificate.claims_read`) — code review 2026-11-02, RB9: this list shows EVERY claim
      // naming ANY member of the Pariwar, in every state, to any `claim.flag_fraud` holder. The member id and a count — ⛔ a state, ⛔ a name.
      emitAuditBestEffort(deps, request, 'admin_claim.fraud_claims_read', {
        actorId,
        pariwarId: scopeTx.pariwarId,
        resourceLocator: `member:${memberIdBrand}`,
        context: { member_id: memberIdBrand, claim_count: rows.length },
      });
      // What each OPEN flag waits on — the approvers' own read, under its savepoint: a failed read is `null` (the plain status line), ⛔ a 500.
      const flagOf = await readFraudFlagHistoryDtos(scopeTx.client, scopeTx.tx, request.log, pariwarId, rows.map((r) => String(r.claimCaseId)));
      return {
        claims: rows.map((r) => {
          const flag = flagOf(String(r.claimCaseId));
          return {
            claim_case_id: String(r.claimCaseId).toLowerCase(),
            claim_state: r.currentState,
            filed_at: r.filedAt.toISOString(),
            investigation: r.investigation,
            waits_on: flag.available ? flag.waits_on : null,
          };
        }),
      };
    },

    /** (c) POST — the District Admin's FINDING (behind step-up). 201 new / 200 replay. */
    async postFinding(request: FastifyRequest, reply: FastifyReply): Promise<FraudFindingResponse> {
      const { scopeTx: outer, actorId } = scopeOf(request);
      const { claimCaseId } = request.params as { claimCaseId: string };
      const body = request.body as FraudFindingRequest;
      const p = outer.pariwarId;

      let result: Awaited<ReturnType<typeof claimDomain.recordFraudFinding>> | undefined;
      let failure: unknown;
      try {
        const actorDisplay = await resolveDisplay(deps, actorId);
        if (!hasVisibleText(body.note)) {
          throw new claimDomain.FraudInvestigationRefusedError(claimCaseId, 'missing_note', 'every step carries a note');
        }
        if (body.alive_confirmation === undefined) {
          throw new claimDomain.FraudInvestigationRefusedError(claimCaseId, 'missing_alive_confirmation', 'how the member was confirmed alive');
        }
        const noteCiphertext = await encryptFraudInvestigationNote(body.note, p, enc);
        const scopeTx = await openScopeTx(deps, p);
        let ok = false;
        try {
          result = await claimDomain.recordFraudFinding(scopeTx.client, {
            claimCaseId: ids.claimId(claimCaseId),
            pariwarId: ids.pariwarId(p),
            outcome: body.outcome,
            aliveConfirmation: body.alive_confirmation,
            stepId: ids.claimFraudInvestigationStepId(body.step_id),
            findingId: ids.claimNomineeFindingId(body.finding_id),
            noteCiphertext,
            actorId,
            actorDisplay,
            actor: 'operator',
          });
          ok = true;
        } finally {
          await closeScopeTx(scopeTx, ok);
        }
      } catch (err) {
        failure = err;
      }

      if (failure !== undefined || result === undefined) {
        emitAuditBestEffort(deps, request, 'admin_claim.fraud_finding_rejected', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(claimCaseId),
          context: {
            claim_case_id: claimCaseId.toLowerCase(),
            outcome: body.outcome,
            alive_confirmation: body.alive_confirmation ?? null,
            reason: auditReason(failure),
          },
        });
        if (failure instanceof AdminDisplayNameMissingError) throw failure;
        return translateFraudRefusal(failure);
      }
      const notClosedReason = result.close.closed ? null : result.close.reason;
      if (!result.replayed) {
        emitAuditBestEffort(deps, request, 'admin_claim.fraud_finding_recorded', {
          actorId,
          pariwarId: p,
          resourceLocator: locator(claimCaseId),
          context: {
            claim_case_id: claimCaseId.toLowerCase(),
            step_id: result.stepId,
            finding_id: result.findingId,
            outcome: result.outcome,
            alive_confirmation: body.alive_confirmation,
            closed: result.close.closed,
            not_closed_reason: notClosedReason,
            other_standing_claims: result.otherStandingClaims.length,
          },
        });
      }
      void reply.status(result.replayed ? 200 : 201);
      return {
        claim_case_id: claimCaseId.toLowerCase(),
        step_id: result.stepId,
        finding_id: result.findingId,
        outcome: result.outcome,
        closed: result.close.closed,
        not_closed_reason: notClosedReason,
        other_standing_claims: result.otherStandingClaims.map((c) => ({
          claim_case_id: c.claimCaseId.toLowerCase(),
          claim_state: c.currentState,
          filed_at: c.filedAt.toISOString(),
        })),
        replayed: result.replayed,
      };
    },

    /** (d) GET — the console read: the steps; every note WITHHELD unless the viewer holds the finding key here (uniform). */
    async getInvestigation(request: FastifyRequest, reply: FastifyReply): Promise<FraudInvestigationResponse> {
      const { scopeTx, actorId, pariwarId } = scopeOf(request);
      const { claimCaseId } = request.params as { claimCaseId: string };
      const claimRow = await claimDomain.getClaimCase(scopeTx.tx, pariwarId, ids.claimId(claimCaseId));
      if (!claimRow) throw new NotFoundError('Claim not found', 'fraud_investigation.claim_not_found');
      const district = request.nomineeNameCheckDistrict ?? null;
      const holder = (await grantsHolding(request, FRAUD_FINDING_KEY, district)).length > 0;
      const steps = await claimDomain.listFraudInvestigationSteps(scopeTx.tx, pariwarId, claimRow.claimCaseId);
      // ⭐ Story 6.22f N1 — the ONE definition of where the investigation stands.
      const status = claimDomain.fraudInvestigationStatus(steps.map((s) => s.step));
      const open = claimDomain.isFraudFlagOpen(status);
      // ⭐ Story 6.22f DL10 — a caller admitted on the CLOSE key alone (a Pariwar Admin) reads only a claim they may close, or one on which
      // THEY confirmed the death (`2026-12-25-638`, dated line): ⛔ who raised a doubt on any other claim. "May close" needs an OPEN flag
      // (review round 2, CR2-P1): once someone else has ended the doubt it is ⛔ theirs to read, as it is ⛔ on their work-list. The denial
      // is the console key's, audited like the hook's.
      const confirmedByCaller = steps.some((s) => claimDomain.isClosedStep(s.step) && isSameActor(s.actorId, actorId));
      if (
        !holder &&
        !confirmedByCaller &&
        (await grantsHolding(request, FRAUD_INVESTIGATION_READ_KEY, district)).length === 0 &&
        !(open && (await claimDomain.readPariwarAdminMayClose(scopeTx.tx, pariwarId, claimRow.claimCaseId)))
      ) {
        const denial: rbac.AuthorizationDenial = {
          actorId,
          permissionKey: FRAUD_INVESTIGATION_READ_KEY,
          requiredScope: 'district',
          targetLocator: { dimension: 'district', value: district },
        };
        auditAuthorizationDenied(deps, request, actorId, scopeTx.pariwarId)(denial);
        throw new AuthorizationDeniedError(denial);
      }
      // Who did what, case-insensitively.
      const did = (is: (step: (typeof steps)[number]['step']) => boolean) => steps.some((s) => is(s.step) && isSameActor(s.actorId, actorId));
      const isFlagger = did((s) => s === 'flagged');
      const isReopener = did((s) => s === 'reopened');
      const isCloser = did(claimDomain.isClosedStep);
      // DL10, asked only where the answer matters: an OPEN flag, a viewer the chain does ⛔ bar.
      let canCloseFlag = false;
      if (open && !isFlagger && !isReopener) {
        const authority = await closingAuthority(request, district);
        canCloseFlag =
          authority === 'holder' ||
          (authority === 'pariwar_admin' && (await claimDomain.readPariwarAdminMayClose(scopeTx.tx, pariwarId, claimRow.claimCaseId)));
      }
      const closeBlocked = open ? await claimDomain.readFraudFlagCloseBlocker(scopeTx.tx, pariwarId, claimRow.claimCaseId) : null;
      // DL12 — a CLOSED doubt, before approval, once, ⛔ by a closer. The two reasons a holder is told are named; a claim that is ⛔ awaiting
      // approval simply offers ⛔ re-open.
      const reopenable =
        holder && status === 'closed' && !(claimDomain.FRAUD_FLAG_NOT_REOPENABLE_STATES as readonly string[]).includes(claimRow.currentState);
      const reopenBlocked = !reopenable
        ? null
        : steps.some((s) => s.step === 'reopened')
          ? ('already_reopened' as const)
          : isCloser
            ? ('reopener_is_closer' as const)
            : null;

      // ⭐ H1, H6 — is THIS the claim the member's found-alive hold keys on? Then a District Admin of its district may let one new claim through.
      const hold = status === 'found' ? await claimDomain.readFoundAliveHold(scopeTx.tx, pariwarId, claimRow.deceasedMemberId) : null;
      const isHoldClaim = hold !== null && hold.foundClaimCaseId === claimRow.claimCaseId;
      const canReleaseHold =
        isHoldClaim &&
        refileConfirmationVia(
          request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId)),
          { dimension: 'district', value: district, foundAlive: true },
          scopeTx.pariwarId,
          { resolver: geoTreeResolverForRequest(request) },
        ) === 'district_admin';

      const views = await Promise.all(
        steps.map(async (s) => ({
          step: s.step,
          actor_display: s.actorDisplay,
          acted_at: s.actedAt.toISOString(),
          alive_confirmation: s.aliveConfirmation,
          note: holder ? await readNote(deps, request, s.noteCiphertext, scopeTx.pariwarId, claimCaseId) : ({ state: 'withheld' } as const),
        })),
      );
      if (holder) {
        // Decrypted Tier-1 notes: ⛔ cached by a browser or a proxy (the sibling decrypting reads set it too — RB7).
        void reply.header('cache-control', 'no-store');
      }
      if (holder && steps.length > 0) {
        emitAuditBestEffort(deps, request, 'admin_claim.fraud_notes_read', {
          actorId,
          pariwarId: scopeTx.pariwarId,
          resourceLocator: locator(claimCaseId),
          context: { claim_case_id: claimCaseId.toLowerCase(), step_count: steps.length },
        });
      }
      return {
        claim_case_id: String(claimRow.claimCaseId).toLowerCase(),
        claim_state: claimRow.currentState,
        steps: views,
        viewer: {
          // DL11 — a finding may follow a close, ⛔ by the flagger or a closer.
          can_record_finding: holder && status !== 'none' && status !== 'found' && !isFlagger && !isCloser,
          is_flagger: isFlagger,
          can_close_flag: canCloseFlag,
          close_blocked: closeBlocked,
          is_reopener: isReopener,
          can_reopen: reopenable && reopenBlocked === null,
          reopen_blocked: reopenBlocked,
          can_release_hold: canReleaseHold,
        },
        refile_hold: isHoldClaim ? { open_confirmation: hold.confirmationId !== null } : null,
      };
    },

    /** (e) GET — the work-list: claims whose flag is OPEN, each inside the caller's districts (Story 6.22f: a Pariwar Admin's rows are DL10's). */
    async getOpenInvestigations(request: FastifyRequest): Promise<OpenFraudInvestigationsResponse> {
      const { scopeTx, actorId, pariwarId } = scopeOf(request);
      const grants = request.scopeGrants ?? (await loadActorGrants(scopeTx, actorId));
      const geoTree = geoTreeResolverForRequest(request);
      const holdsAt = (key: string, district: string | null) =>
        rbac.hasPermission(grants, key, { dimension: 'district', value: district, pariwarId: scopeTx.pariwarId }, { resolver: geoTree });
      const limit = (request.query as { limit?: number } | undefined)?.limit;
      const rows = await claimDomain.listOpenFraudInvestigations(scopeTx.tx, pariwarId, {
        ...(limit !== undefined ? { limit } : {}),
        // ⭐ The per-claim gate's OWN predicate, per row, BEFORE the page limit (the correction queue's shape); a row
        // whose district cannot be resolved (`null`) is DROPPED — ⛔ shown.
        // ⭐ Story 6.22f DL10 — a holder of the close key ALONE (a Pariwar Admin) sees a row only where they may close it.
        isVisible: (row) => holdsAt(FRAUD_FINDING_KEY, row.district) || (row.pariwarAdminMayClose && holdsAt(FRAUD_FLAG_CLOSE_KEY, row.district)),
      });
      // ⭐ A close-key-only caller's way back to the deaths THEY confirmed; anyone with the console opens theirs there.
      const listed = new Set(rows.map((r) => String(r.claimCaseId).toLowerCase()));
      const confirmed = await claimDomain.listDeathsConfirmedBy(scopeTx.tx, pariwarId, actorId, {
        ...(limit !== undefined ? { limit } : {}),
        isVisible: (row) => holdsAt(FRAUD_FLAG_CLOSE_KEY, row.district) && !holdsAt(FRAUD_INVESTIGATION_READ_KEY, row.district),
      });
      return {
        confirmed_by_you: confirmed.claims
          .filter((r) => !listed.has(String(r.claimCaseId).toLowerCase()))
          .map((r) => ({
            claim_case_id: String(r.claimCaseId).toLowerCase(),
            claim_state: r.currentState,
            claim_filed_at: r.claimFiledAt.toISOString(),
            flagged_at: r.flaggedAt.toISOString(),
            confirmed_at: r.confirmedAt.toISOString(),
            since: r.investigation === 'found' ? ('found' as const) : r.investigation === 'reopened' ? ('reopened' as const) : null,
            reopened_at: r.reopenedAt?.toISOString() ?? null,
          })),
        confirmed_by_you_has_more: confirmed.hasMore,
        items: rows.map((r) => ({
          claim_case_id: String(r.claimCaseId).toLowerCase(),
          claim_state: r.currentState,
          claim_filed_at: r.claimFiledAt.toISOString(),
          flagged_at: r.flaggedAt.toISOString(),
          reopened_at: r.reopenedAt?.toISOString() ?? null,
          // R2-6 — a row the CALLER flagged (a Super Admin holds both keys; one person may hold both roles) is labelled,
          // ⛔ dropped: another District Admin must record its finding (`finder_is_flagger`), and a lone Super Admin
          // must still see that it exists.
          is_flagger: isSameActor(r.flaggerActorId, actorId),
          // ⭐ Story 6.22f — a Pariwar Admin does ⛔ hold `claim.verify`: the console would refuse them, so the list itself carries the panel.
          can_open_console: holdsAt(FRAUD_INVESTIGATION_READ_KEY, r.district),
        })),
        // Each grant asked alone at its OWN scope, so a district grant counts (`resolveQueueScopeStash`'s shape).
        can_open_by_id: grants.some(
          (g) =>
            g.pariwarId === scopeTx.pariwarId &&
            rbac.hasPermission([g], FRAUD_INVESTIGATION_READ_KEY, { dimension: g.scopeDimension, value: g.scopeValue, pariwarId: g.pariwarId }),
        ),
      };
    },

    /** (f) POST — ⭐ Story 6.22f: close the flag as "the death is real" (behind step-up). 201 new / 200 replay. */
    async postClose(request: FastifyRequest, reply: FastifyReply): Promise<FraudFlagCloseResponse> {
      // The route's gate admitted the caller; WHICH authority they act under decides whether DL10's rule binds (`null` ⇒ the rule binds).
      const authority = (await closingAuthority(request, request.nomineeNameCheckDistrict ?? null)) ?? 'pariwar_admin';
      const r = await runFlagStep(
        request,
        reply,
        { done: 'admin_claim.fraud_flag_closed', rejected: 'admin_claim.fraud_flag_close_rejected' },
        (client, input) => claimDomain.closeFraudFlagAsDeathConfirmed(client, { ...input, closingAs: authority }),
      );
      return {
        claim_case_id: (request.params as { claimCaseId: string }).claimCaseId.toLowerCase(),
        step_id: r.stepId,
        step: r.step === 'death_reconfirmed' ? 'death_reconfirmed' : 'death_confirmed',
        claim_state: r.claimState,
        replayed: r.replayed,
      };
    },

    /** (g) POST — ⭐ Story 6.22f: open a doubt closed as "the death is real" again, once (behind step-up). 201 new / 200 replay. */
    async postReopen(request: FastifyRequest, reply: FastifyReply): Promise<FraudFlagReopenResponse> {
      const r = await runFlagStep(
        request,
        reply,
        { done: 'admin_claim.fraud_flag_reopened', rejected: 'admin_claim.fraud_flag_reopen_rejected' },
        (client, input) => claimDomain.reopenFraudFlag(client, input),
      );
      return {
        claim_case_id: (request.params as { claimCaseId: string }).claimCaseId.toLowerCase(),
        step_id: r.stepId,
        claim_state: r.claimState,
        replayed: r.replayed,
      };
    },
  };
}
