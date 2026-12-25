// The nominee NAME CHECK write path — Story 6.18 (AC3, D1). Transport-free.
//
// The District Admin's recorded judgement on the holder name of each of the claim's two bank
// accounts, against the nominee(s) the deceased member declared (`2026-09-19-226` cl.3/cl.5).
//
// ⭐ D1 — THE CHECK IS ITS OWN WRITE, ⛔ NOT a field on the verification decision. Two reasons, both
// load-bearing: the check must be re-recordable AFTER an approval (a corrected account makes it
// stale — `-227` cl.12 / D5), and the Pariwar Admin's vote must be able to require a CURRENT one
// (AC4 P3). A field on the decision could do neither.
//
// ⛔⛔ THIS FILE COMPARES NO NAMES. It never reads a `name_ciphertext`, never decrypts, and has no
// access to a plaintext name at all — by construction, not by discipline. It records what a person
// decided and guards the process around that (Trap 1, `-226` cl.5).
//
// ⛔ THE CLAIM'S STATE DOES NOT MOVE. The event is an IDENTITY annotation; the reducer is a no-op.
// A `does_not_match` verdict denies nothing, escalates nothing and triggers nothing — the claim
// simply fails the AC4 gate and waits for a correction (cl.6, AC5).

import { and, eq } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, PariwarId } from '../ids/index.js';
import { claimNomineeBankAccounts } from '../schema/claim_nominee_bank_accounts.js';
import { claims } from '../schema/claims.js';
import type { ClaimEventActor } from './events.js';
import {
  NomineeBankAccountsRequiredError,
  NomineeNameCheckInvalidError,
  NomineeNameCheckNotRecordableError,
  NomineeNameCheckStaleError,
} from './errors.js';
import {
  NOMINEE_NAME_CHECK_RECORDABLE_STATES,
  type NomineeNameCheckAccountVerdict,
  type RecordedNomineeNameCheck,
  getLatestNomineeNameCheck,
} from './nominee-name-check.js';
import { getEffectiveNomineeDeclaration } from './nominee-effective.js';
import { projectClaimState } from './project.js';


/** Exactly two accounts, always — `-226` cl.7 and the 6.8 writer's own invariant. */
const REQUIRED_ACCOUNT_COUNT = 2;

export interface RecordNomineeNameCheckInput {
  readonly claimCaseId: ClaimId;
  readonly pariwarId: PariwarId;
  /** The declaration the District Admin asserts they looked at (D1's optimistic token). */
  readonly nomineeDeclarationToken: string;
  /** One entry per live account, both ranks. */
  readonly accounts: readonly NomineeNameCheckAccountVerdict[];
  readonly actorId: string;
  /**
   * The acting District Admin's display name, ALREADY RESOLVED server-side by the caller (the 6.11
   * / trustee-writer posture — this writer never resolves it and never falls back).
   *
   * ⚠ A non-empty snapshot is REQUIRED: the whole design rests on *a named human read the two
   * names*, so an anonymous check is worse than no check — it looks like attribution and is not.
   * ⛔ NEVER email-derived ([[project_admin_display_name_attribution]]).
   */
  readonly actorDisplay: string;
  readonly actor: ClaimEventActor;
  readonly auditId?: string;
  /**
   * ⭐ Story 6.22c (AC7, DL15) — REQUIRED while a finding against a nominee of this death stands: does the District Admin say that NEITHER
   * account is in the name of the person found? `false` cannot sit beside two passing verdicts. ⛔ Computed (N3).
   */
  readonly noAccountOfFoundPerson?: boolean;
}

export interface RecordNomineeNameCheckResult {
  readonly check: RecordedNomineeNameCheck;
  readonly eventVersion: number;
  readonly claimState: string;
}

/** Lock the claim row (`SELECT … FOR UPDATE`) to serialize concurrent edits + read its state. */
async function lockClaim(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId) {
  const rows = await db
    .select()
    .from(claims)
    .where(and(eq(claims.pariwarId, pariwarId), eq(claims.claimCaseId, claimCaseId)))
    .for('update');
  return rows[0];
}

/**
 * Record the District Admin's per-account name check.
 *
 * ⭐ EVERY TOKEN IS RE-VALIDATED UNDER THE CLAIM LOCK, and that is the concurrency design (D1). The
 * caller read the names, thought about them, and submitted a judgement some seconds later; in that
 * window a helpline operator may have corrected an account. Re-reading both the accounts and the
 * declaration inside the locked transaction and refusing on ANY divergence is what makes it
 * impossible for a judgement about old data to be recorded as if it were about the new data. A
 * separate write racing this one therefore cannot be silently blessed.
 *
 * @throws NomineeNameCheckNotRecordableError  claim outside the AC3 state window (→ 409)
 * @throws NomineeBankAccountsRequiredError    fewer than two live accounts (→ 409, cl.7)
 * @throws NomineeNameCheckStaleError          a token moved since the read (→ 409)
 */
export async function recordNomineeNameCheck(
  client: pg.PoolClient,
  input: RecordNomineeNameCheckInput,
): Promise<RecordNomineeNameCheckResult> {
  // (0) ⛔⛔ THE RULES THE BOUNDARY ENFORCES ARE RE-ENFORCED HERE, and the duplication is deliberate
  //     (code review 2026-09-20). Until now `verdict`/`clericalReason` coherence, the distinct-rank
  //     rule and the non-empty display name lived ONLY in the HTTP zod schema, so they held exactly
  //     as long as the route stayed the only caller. `-226` cl.5 — *"District Admin cannot proceed
  //     unless reason for name mismatch is selected"* — is the ONE control this story calls
  //     load-bearing, and a load-bearing control that a second caller can walk around is not one.
  //     ⚠ There is no DB constraint available to carry it: the verdicts live in a JSONB payload.
  if (input.actorDisplay.trim() === '') {
    throw new NomineeNameCheckInvalidError(
      input.claimCaseId,
      'a non-empty actorDisplay is required — a check is attributed to a named human or not recorded',
    );
  }
  for (const account of input.accounts) {
    if (account.verdict === 'clerical_difference' && account.clericalReason === null) {
      throw new NomineeNameCheckInvalidError(
        input.claimCaseId,
        `account #${account.accountRank}: a clerical reason is required for a clerical_difference verdict`,
      );
    }
    if (account.verdict !== 'clerical_difference' && account.clericalReason !== null) {
      throw new NomineeNameCheckInvalidError(
        input.claimCaseId,
        `account #${account.accountRank}: a clerical reason is only permitted for a clerical_difference verdict`,
      );
    }
  }
  if (new Set(input.accounts.map((a) => a.accountRank)).size !== input.accounts.length) {
    // ⚠ ⛔ NOT a staleness error. `[rank 1, rank 1]` used to fall through to the per-rank loop below
    //   and surface as *"check again"*, which tells a District Admin to redo a check that was never
    //   well-formed — a 400-shaped fault reported as a 409-shaped one.
    throw new NomineeNameCheckInvalidError(
      input.claimCaseId,
      'account ranks must be distinct across the submitted entries',
    );
  }

  const db = bindScopedDb(client);

  // (a) Lock the claim + read its state.
  const claimRow = await lockClaim(db, input.pariwarId, input.claimCaseId);
  if (!claimRow) throw new NomineeNameCheckNotRecordableError(input.claimCaseId, 'not_found');

  const state = claimRow.currentState as string;
  if (!(NOMINEE_NAME_CHECK_RECORDABLE_STATES as readonly string[]).includes(state)) {
    throw new NomineeNameCheckNotRecordableError(input.claimCaseId, state);
  }

  // (b) Re-read the live accounts UNDER THE LOCK. `-226` cl.7 — a claim without both accounts
  //     cannot be decided; it WAITS, it is never refused for it.
  const liveAccounts = await db
    .select({
      accountRank: claimNomineeBankAccounts.accountRank,
      updatedAt: claimNomineeBankAccounts.updatedAt,
    })
    .from(claimNomineeBankAccounts)
    .where(
      and(
        eq(claimNomineeBankAccounts.pariwarId, input.pariwarId),
        eq(claimNomineeBankAccounts.claimCaseId, input.claimCaseId),
      ),
    );
  if (liveAccounts.length !== REQUIRED_ACCOUNT_COUNT) {
    throw new NomineeBankAccountsRequiredError(input.claimCaseId, liveAccounts.length);
  }

  // (c) The submitted set must be EXACTLY the live accounts, both ranks, each carrying the live
  //     `updated_at`. A divergence means an edit landed between the read and the submit.
  if (input.accounts.length !== liveAccounts.length) {
    throw new NomineeNameCheckStaleError(
      input.claimCaseId,
      'the submitted account set does not match the live accounts',
    );
  }
  for (const live of liveAccounts) {
    const submitted = input.accounts.find((a) => a.accountRank === live.accountRank);
    if (!submitted) {
      throw new NomineeNameCheckStaleError(
        input.claimCaseId,
        `no verdict submitted for account #${live.accountRank}`,
      );
    }
    if (submitted.accountUpdatedAt !== live.updatedAt.toISOString()) {
      throw new NomineeNameCheckStaleError(
        input.claimCaseId,
        `account #${live.accountRank} was edited after the names were read — check again`,
      );
    }
  }

  // (d) The declaration must be the one the District Admin looked at. A re-declaration between the
  //     read and the submit can change WHO the member nominated, so the judgement no longer applies.
  // ⭐ Story 6.20 (AC5, site B) — the token of the declaration IN FORCE AT THE DEATH (the District
  // Admin's determination), ⛔ not of the current `member_nominees` rows. Re-read HERE, under the claim
  // lock, so a determination or correction that landed after the names were read is a 409. ⛔ Ref-only:
  // ranks, version ids and a determination id — this file never reaches a name (Trap 1 / Trap 4).
  const effective = await getEffectiveNomineeDeclaration(db, input.pariwarId, input.claimCaseId);
  const liveToken = effective.token;
  if (liveToken !== input.nomineeDeclarationToken) {
    throw new NomineeNameCheckStaleError(
      input.claimCaseId,
      'the declared nominees changed after the names were read — check again',
    );
  }

  // (e) Emit the identity annotation. ⛔ NO name, ⛔ NO hash of a name, ⛔ NO filer note (Trap 4).
  //     The claim's state is carried through unchanged on both audit fields.
  // ⭐ Story 6.22c (AC7, AC13 — a succession payment always follows a finding) — after a finding the District Admin says it in so many words, or the check is ⛔ recorded.
  const foundStands = effective.liveFindingIds.length > 0;
  if (foundStands && input.noAccountOfFoundPerson === undefined) {
    throw new NomineeNameCheckInvalidError(input.claimCaseId, 'say whether either account is in the name of the person found to have taken part');
  }
  if (foundStands && input.noAccountOfFoundPerson === false && input.accounts.every((a) => a.verdict !== 'does_not_match')) {
    throw new NomineeNameCheckInvalidError(input.claimCaseId, 'an account in the name of the person found does not match the nominee to be paid');
  }

  const projected = await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.nominee_name_checked',
    payload: {
      from_state: state,
      to_state: state,
      trigger: 'district_admin_nominee_name_check',
      actor: input.actor,
      checked_by_actor_display: input.actorDisplay,
      nominee_declaration_token: input.nomineeDeclarationToken,
      ...(foundStands ? { no_account_of_found_person: input.noAccountOfFoundPerson === true } : {}),
      accounts: input.accounts.map((a) => ({
        account_rank: a.accountRank,
        account_updated_at: a.accountUpdatedAt,
        verdict: a.verdict,
        clerical_reason: a.clericalReason,
      })),
    },
    actorId: input.actorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  // (f) Read the check back through the same accessor every consumer uses, so the response and the
  //     gates can never disagree about what was recorded.
  const check = await getLatestNomineeNameCheck(db, input.pariwarId, input.claimCaseId);
  if (!check) {
    // Unreachable: the event was just appended in this transaction.
    throw new Error('[nominee-name-check] the check could not be read back after being recorded');
  }

  return { check, eventVersion: projected.eventVersion, claimState: projected.state };
}
