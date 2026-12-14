// benefit_mechanism write guards — Story 14.5 (D2 = A, D3 = A).
//
// Ratified ADR-0015 (Decision 2026-06-21-059), Context: "v1 ships only `pool`-tagged rules". Until 14.5
// that held only for the SQL files the CI gate scans; any runtime writer could store `reserve`. Two
// guards, split BY PATH so neither is dead code (story Trap 16):
//
//   · CREATE paths → `assertBenefitMechanismPermitted` (D2): the value must be in
//     `V1_PERMITTED_BENEFIT_MECHANISMS`. Throws `BenefitMechanismNotPermittedError` (422).
//   · AMEND paths  → `assertBenefitMechanismUnchanged` (D3): a SUPPLIED value must equal the clause's
//     latest version; an OMITTED one inherits it. Throws `BenefitMechanismImmutableError` (422). While
//     v1 holds every prior is `pool` (migration 0238's CHECK), so a D2 check on an amend path could
//     never fire — D3's is the one that does.
//
// The database is the backstop for every writer these guards do not see (migration 0238: three CHECKs
// + the immutability trigger now naming `benefit_mechanism`). The guards exist so a refusal is a
// designed 422 with a stable code, ⛔ a 23514 surfacing as a 500.
//
// ⚠ D3 is a v1-era guard the v2 / Durghatana Sahayata design may keep or lift — ⛔ a ratified permanence.

import type { Db } from '../db.js';
import type { ClauseId, PariwarId } from '../ids/index.js';
import type { ClauseDraftOperation } from '../schema/clause_drafts.js';
import { V1_PERMITTED_BENEFIT_MECHANISMS } from '../schema/clause_versions.js';
import { BenefitMechanismImmutableError, BenefitMechanismNotPermittedError } from './errors.js';
import { latestVersionRow } from './read.js';

/** True iff this version may WRITE a rule / pool with `value`. */
export function isBenefitMechanismPermitted(value: string): boolean {
  return (V1_PERMITTED_BENEFIT_MECHANISMS as readonly string[]).includes(value);
}

/** CREATE-path guard (D2). Throws `BenefitMechanismNotPermittedError` for a non-permitted value. */
export function assertBenefitMechanismPermitted(value: string): void {
  if (!isBenefitMechanismPermitted(value)) {
    throw new BenefitMechanismNotPermittedError(value, V1_PERMITTED_BENEFIT_MECHANISMS);
  }
}

/**
 * AMEND-path guard (D3). `requested === undefined` means "inherit the prior" and always passes;
 * a supplied value must equal `prior`.
 */
export function assertBenefitMechanismUnchanged(
  clauseId: string,
  prior: string,
  requested: string | undefined,
): void {
  if (requested !== undefined && requested !== prior) {
    throw new BenefitMechanismImmutableError(clauseId, prior, requested);
  }
}

/** The draft fields the publish precondition reads (a `ClauseDraftRow` satisfies it). */
export interface PublishableDraftMechanism {
  readonly pariwarId: PariwarId;
  readonly clauseId: ClauseId;
  readonly operation: ClauseDraftOperation;
  readonly benefitMechanism: string;
}

/**
 * The publish PRECONDITION (D2 (v)): the 2.4 publish route calls this BEFORE its audit write, beside the
 * naked-PII check, so a refused publish leaves ⛔ audit line (the route's "all BEFORE the audit write"
 * rule). A create draft must carry a permitted mechanism; an amend draft must carry its clause's current
 * one. An amend whose clause has no version is left to `amendClause` (`ClauseNotFoundError`).
 *
 * While migration 0238's CHECK stands no stored draft can carry `reserve`, so this is reachable only
 * once the CHECKs are dropped — it is the guard the v2 flip must consciously keep or change. It is
 * tested with an in-memory draft (`clause-benefit-mechanism.spec.ts`).
 */
export async function assertDraftBenefitMechanismPublishable(
  db: Db,
  draft: PublishableDraftMechanism,
): Promise<void> {
  if (draft.operation !== 'amend') {
    assertBenefitMechanismPermitted(draft.benefitMechanism);
    return;
  }
  const prior = await latestVersionRow(db, draft.pariwarId, draft.clauseId);
  if (prior) {
    assertBenefitMechanismUnchanged(draft.clauseId, prior.benefitMechanism, draft.benefitMechanism);
  }
}
