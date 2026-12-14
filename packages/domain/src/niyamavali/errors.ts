// Niyamavali registry typed domain errors — Story 2.3 (Task 6, AC3).
//
// @twt/domain owns these typed errors; the HTTP mapping lands at the Story 2.4
// admin route (Dev Notes §"409 ownership"): `ClauseIdConflictError` → HTTP 409,
// `ClauseNotFoundError` → HTTP 404. 2.3 delivers the typed domain conflict + the
// DB `unique (pariwar_id, clause_id, version)` guard; it does NOT build an HTTP
// handler. Surfaced at the @twt/domain top level (../index.ts) so the apps/api
// error-mapping middleware imports the class + code directly — mirroring
// `AuthorizationDeniedError` / `ToneReviewRequiredError`.

import type { ErrorResponseShape } from '../errors.js';

/** Namespaced error code for a clause-id allocation conflict (HTTP 409 at transport). */
export const CLAUSE_ID_CONFLICT_CODE = 'niyamavali.clause_id_conflict';

/**
 * Thrown by `createClause` when a `clause_id` is already allocated for the Pariwar
 * (AC3: "allocated by the trustee … immutable … allocation conflicts rejected").
 * Fail-closed: raised either by the in-transaction pre-check OR by mapping the
 * DB unique-violation (23505) on the race. The 2.4 route maps this → HTTP 409.
 */
export class ClauseIdConflictError extends Error {
  public readonly name = 'ClauseIdConflictError';
  public readonly code = CLAUSE_ID_CONFLICT_CODE;
  public constructor(
    public readonly pariwarId: string,
    public readonly clauseId: string,
  ) {
    super(
      `clause_id '${clauseId}' is already allocated for this Pariwar — ` +
        `clause ids are immutable and never reused (AC3)`,
    );
  }

  /** Project into the transport ErrorResponse envelope (the 2.4 route supplies requestId). */
  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { clause_id: this.clauseId },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for an absent clause (HTTP 404 at transport). */
export const CLAUSE_NOT_FOUND_CODE = 'niyamavali.clause_not_found';

/**
 * Thrown by `amendClause` / `deprecateClause` when no version of the given
 * `clause_id` exists for the Pariwar (cannot amend/deprecate what was never
 * created). The 2.4 route maps this → HTTP 404.
 */
export class ClauseNotFoundError extends Error {
  public readonly name = 'ClauseNotFoundError';
  public readonly code = CLAUSE_NOT_FOUND_CODE;
  public constructor(
    public readonly pariwarId: string,
    public readonly clauseId: string,
  ) {
    super(`no clause_id '${clauseId}' exists for this Pariwar`);
  }

  /** Project into the transport ErrorResponse envelope (the 2.4 route supplies requestId). */
  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { clause_id: this.clauseId },
        request_id: requestId,
      },
    };
  }
}

// ── Draft-store errors (Story 2.4) ───────────────────────────────────────────
// The draft accessors (niyamavali/drafts.ts) own a small state machine; these
// typed errors let the 2.4 route map them to stable HTTP envelopes without 500ing
// on a legitimate out-of-order request. Mirrors the ClauseId* projector shape.

/** Namespaced error code for an absent draft (HTTP 404 at transport). */
export const DRAFT_NOT_FOUND_CODE = 'niyamavali.draft_not_found';

/** Thrown when a `draft_id` does not resolve in the active Pariwar. → HTTP 404. */
export class DraftNotFoundError extends Error {
  public readonly name = 'DraftNotFoundError';
  public readonly code = DRAFT_NOT_FOUND_CODE;
  public constructor(
    public readonly pariwarId: string,
    public readonly draftId: string,
  ) {
    super(`no draft '${draftId}' exists for this Pariwar`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { draft_id: this.draftId },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for an invalid draft state transition (HTTP 409). */
export const DRAFT_INVALID_STATE_CODE = 'niyamavali.draft_invalid_state';

/**
 * Thrown when a draft state transition is illegal for the draft's current status
 * (e.g. editing a published draft, signing off a draft not in review, publishing
 * an unsigned draft). The 2.4 route maps this → HTTP 409 (a conflict with current
 * resource state, retryable once the precondition holds).
 */
export class DraftStateError extends Error {
  public readonly name = 'DraftStateError';
  public readonly code = DRAFT_INVALID_STATE_CODE;
  public constructor(
    public readonly draftId: string,
    public readonly currentStatus: string,
    public readonly detail: string,
  ) {
    super(`draft '${draftId}' (status=${currentStatus}): ${detail}`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { draft_id: this.draftId, current_status: this.currentStatus },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for a self-review sign-off attempt (HTTP 409). */
export const DRAFT_SELF_REVIEW_CODE = 'niyamavali.draft_self_review';

/**
 * Thrown by `recordDraftSignoff` when the would-be reviewer authored the draft —
 * an author cannot tone-review their own copy (AC1d; defense-in-depth alongside the
 * publish gate's invariant 3). The 2.4 route maps this → HTTP 409.
 */
export class DraftSelfReviewError extends Error {
  public readonly name = 'DraftSelfReviewError';
  public readonly code = DRAFT_SELF_REVIEW_CODE;
  public constructor(public readonly draftId: string) {
    super(`draft '${draftId}': the author cannot tone-review their own draft`);
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { draft_id: this.draftId },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for naked PII detected in a clause payload (HTTP 422). */
export const CLAUSE_PAYLOAD_PII_CODE = 'niyamavali.clause_payload_pii';

/**
 * Thrown at the publish precondition when `detectNakedPii` matches inside the
 * canonical JSON of a clause payload (Story 11a.4 / AC3a, Decision 2026-08-22-149
 * cl.4). The 2.4 route maps this → HTTP 422: the request is well-formed, but its
 * CONTENT is not publishable.
 *
 * ⛔ THIS ERROR CARRIES PATTERN TYPES ONLY — ⛔ NEVER THE MATCHED VALUE, and that
 * is the whole point of the class. Echoing the value back would write the leaked
 * PII into the response body, the request log and the client — i.e. the check
 * would itself become a disclosure channel, leaking further than the publish it
 * blocked. The author already has the payload in front of them and needs the
 * TYPE to find it. ⛔ Do not add a `value`, `sample`, `context` or `snippet`
 * field, and ⛔ do not interpolate a match into `message`. A test asserts the
 * planted value is absent from the response body.
 *
 * ⚠ This is a BACKSTOP, ⛔ not the primary control. The primary control is the
 * non-author human sign-off (`reviewedBy !== authoredBy`, content-bound by hash).
 */
export class ClausePayloadPiiError extends Error {
  public readonly name = 'ClausePayloadPiiError';
  public readonly code = CLAUSE_PAYLOAD_PII_CODE;
  /** Distinct matched pattern types, sorted. ⛔ Types only — ⛔ never values. */
  public readonly patternTypes: readonly string[];

  public constructor(
    public readonly draftId: string,
    patternTypes: readonly string[],
  ) {
    // ⛔ The message names TYPES only. ⛔ Never interpolate a matched value here.
    const types = [...new Set(patternTypes)].sort();
    super(
      `draft '${draftId}': the clause payload contains naked PII ` +
        `(pattern type(s): ${types.join(', ')}). Remove it and re-submit for sign-off. ` +
        `The matched value is deliberately not echoed back.`,
    );
    this.patternTypes = types;
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        // ⛔ pattern_types ONLY. ⛔ Never the matched value.
        details: { draft_id: this.draftId, pattern_types: this.patternTypes },
        request_id: requestId,
      },
    };
  }
}

// ── benefit_mechanism write guards (Story 14.5, D2 = A / D3 = A) ─────────────
// Ratified ADR-0015 (Decision 2026-06-21-059): "v1 ships only `pool`-tagged rules". Before 14.5 nothing
// at runtime enforced it — a `reserve` clause could be drafted, tone-reviewed and published. These two
// errors are the domain's designed rejections; migration 0238's CHECKs (and the replaced immutability
// trigger) are the database's. Both are registered at 422 in apps/api error-mapping — an unregistered
// domain error surfaces as a 500 (the Story 10.30 finding). ⛔ Neither carries the clause payload.

/** Namespaced error code for a mechanism this version may not write (HTTP 422). */
export const BENEFIT_MECHANISM_NOT_PERMITTED_CODE = 'niyamavali.benefit_mechanism_not_permitted';

/**
 * Thrown on a CREATE path (`createDraft` create arm, `updateDraft` on a create draft, the clause-v1
 * insert behind `createClause` / `splitClause` / `mergeClauses`, `planCycleSpawn`, and the publish
 * precondition) when the mechanism is not in `V1_PERMITTED_BENEFIT_MECHANISMS`. The 2.4 route maps it
 * → HTTP 422: the request is well-formed, but this version does not carry that kind of rule.
 */
export class BenefitMechanismNotPermittedError extends Error {
  public readonly name = 'BenefitMechanismNotPermittedError';
  public readonly code = BENEFIT_MECHANISM_NOT_PERMITTED_CODE;
  public constructor(
    public readonly benefitMechanism: string,
    public readonly permitted: readonly string[],
  ) {
    super(
      `benefit_mechanism '${benefitMechanism}' cannot be written in this version — ` +
        `permitted: ${permitted.join(', ')} (ADR-0015: v1 carries only pool rules)`,
    );
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: { benefit_mechanism: this.benefitMechanism, permitted: [...this.permitted] },
        request_id: requestId,
      },
    };
  }
}

/** Namespaced error code for an amendment that would change a clause's mechanism (HTTP 422). */
export const BENEFIT_MECHANISM_IMMUTABLE_CODE = 'niyamavali.benefit_mechanism_immutable';

/**
 * Thrown on an AMEND path (`createDraft` amend arm, `updateDraft` on an amend draft, `amendClause`,
 * and the publish precondition) when a SUPPLIED mechanism differs from the clause's latest version.
 * An OMITTED mechanism still inherits the prior one. A rule of another kind is a NEW `clause_id`.
 *
 * ⚠ A v1-era guard (D3 = A): the v2 / Durghatana Sahayata design may keep or lift it — ⛔ a ratified
 * permanence. The database twin is migration 0238's replaced `clause_versions_reject_immutable_update()`.
 */
export class BenefitMechanismImmutableError extends Error {
  public readonly name = 'BenefitMechanismImmutableError';
  public readonly code = BENEFIT_MECHANISM_IMMUTABLE_CODE;
  public constructor(
    public readonly clauseId: string,
    public readonly priorBenefitMechanism: string,
    public readonly requestedBenefitMechanism: string,
  ) {
    super(
      `clause '${clauseId}' is a '${priorBenefitMechanism}' rule; an amendment cannot change its ` +
        `benefit_mechanism to '${requestedBenefitMechanism}' — a rule of another kind is a new clause`,
    );
  }

  public toErrorResponse(requestId: string): ErrorResponseShape {
    return {
      error: {
        code: this.code,
        message: this.message,
        details: {
          clause_id: this.clauseId,
          benefit_mechanism: this.priorBenefitMechanism,
          requested_benefit_mechanism: this.requestedBenefitMechanism,
        },
        request_id: requestId,
      },
    };
  }
}
