// Story 6.22d — the fraud register's BAN writers (Task 3; AC3–AC6; DL1, DL4 A; the sanction `-238` cl. 2–5, `-240` cl. 5,
// `-477` Q5 A, the Panel's `-623`). Transport-free; each runs in the CALLER's scope transaction, opened in the ban's ORIGIN
// Pariwar (the finding's), and writes ONLY the register:
//   · `referFraudBan`        — the Pariwar Admin REFERS a ban on a `member_found_guilty` finding (the ban row + `referred`);
//   · `recordFraudBanImposed` — a Trustee Panel member IMPOSES it (`imposed` + the keys: every membership it ends + the mobile flag);
//   · `declineFraudBan`      — a Trustee Panel member DECLINES it, with reasons (`imposition_declined`; final for the finding —
//                              `-623` Q1 B: "the trustee may decline with reasons, the Pariwar Admin must refer");
//   · `liftFraudBan`         — the Super Admin LIFTS it (`lifted`).
// The terminations, the member events on every keyed stream and the hops across Pariwars are the API orchestrator's (DL15 A) —
// it calls `recordFraudBanImposed` / `liftFraudBan` FIRST, in the origin scope, so every actor check runs BEFORE the first hop.
//
// ⭐ ACTOR SEPARATION (DL4 A, N2, N3): refer — a `pariwar_admin` grant AT the origin (`holdsPariwarRole`; a derived / global
// `super_admin` holds the key and is refused) and ⛔ the flagger or the finder; impose / decline — a `trustee_panel` grant AT the
// origin and ⛔ the flagger, finder or referrer; lift — ⛔ the imposer (PQ7 A: only the imposer may not lift). Each a typed 409
// `actor_excluded` with `roleInCase` (the 10.22 precedent maps an exclusion to 409, never 403).
//
// ⭐ CONCURRENCY (TR4): every writer takes the SUBJECT advisory lock (the ban's person key, `subject_mobile_blind_index`) before it
// reads the ban's steps. Two referrals of two findings for one person, or an impose racing a lift, serialise on it. ⚠ ⛔ a
// `FOR UPDATE` on the ban row: the table grants ⛔ UPDATE (append-only), and Postgres requires UPDATE privilege for a row lock —
// the subject lock is the ban's lock (every write on a ban takes its subject's). ⛔ The intake lock (TR6).
//
// ⛔ N8: nothing here touches the guilty finding, its locks, the six-copy release rule or the sticky freeze (PQ5 A, PQ3 A).

import { and, eq, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type {
  ClaimNomineeFindingId,
  FraudRegisterBanId,
  FraudRegisterBanStepId,
  MemberId,
  PariwarId,
} from '../ids/index.js';
import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { claimFraudInvestigationSteps } from '../schema/claim_fraud_investigation_steps.js';
import { MEMBER_FINDING_KIND_BY_OUTCOME, claimNomineeFindings } from '../schema/claim_nominee_findings.js';
import { claims } from '../schema/claims.js';
import {
  type FraudBanStep,
  type FraudRegisterBanRow,
  type FraudRegisterBanStepRow,
  fraudRegisterBanKeys,
  fraudRegisterBanSteps,
  fraudRegisterBans,
} from '../schema/fraud_register_bans.js';
import { memberIdentities } from '../schema/member_identities.js';
import { FraudBanRefusedError, type FraudBanRoleInCase } from './errors.js';
// The subject lock (TR4) lives in the LEAF so the restore guard in `moderateMember` takes the SAME lock (6.22d-CR1-P1).
import { lockFraudBanSubject } from './standing-ban-leaf.js';

/**
 * The cross-Pariwar "does this person already have an OPEN ban?" read (N1, AC3) — a REFERRED or STANDING ban (⛔ declined,
 * ⛔ lifted), by the person key. ⚠ Runs on `servicePool` (BYPASSRLS — a referred ban in another Pariwar has no key naming this one
 * yet, so RLS would hide it); the writer calls it AFTER taking the subject lock, so a concurrent referral for the same person has
 * committed or not started. Injected as a PORT so the writer stays pool-free (the API passes `readOpenFraudBansForSubject` bound to
 * `servicePool`).
 *
 * ── DELIBERATE: a CROSS-TENANT READ on the BYPASSRLS pool (family 9) ──
 * AUTHORITY: N1 (at most one referred-or-standing ban per subject, checked on `servicePool` under the subject lock — AC3), recorded
 * in the author-commit `-622` (DL0–DL15 as recommended).
 * BOUNDS: keyed by ONE person key the caller's own scope already read (the subject's `mobile_blind_index`, from its own identity
 * row); RETURNS ban ids only — ⛔ a Pariwar id, a member id, a step, a reason or any other tenant's content; the refusal it drives
 * (`subject_has_open_ban`) names no other Pariwar. ⛔ A write on this pool. RE-EXAMINE when: the result carries more than ids, the read
 * projects a content column (reasons, display names), a caller passes a person key its scope did not read, a write is added on
 * this pool, the pool loses BYPASSRLS, or row `6-22e` keys bans by an identifier other than the mobile blind index.
 */
export type OpenFraudBansForSubjectReader = (subjectMobileBlindIndex: string) => Promise<readonly string[]>;

/** The default `OpenFraudBansForSubjectReader` body — call it with a `servicePool`-bound `Db`. Returns the open bans' ids. */
export async function readOpenFraudBansForSubject(serviceDb: Db, subjectMobileBlindIndex: string): Promise<readonly string[]> {
  const result = await serviceDb.execute<{ ban_id: string }>(sql`
    SELECT b.ban_id
      FROM fraud_register_bans b
     WHERE b.subject_mobile_blind_index = ${subjectMobileBlindIndex}
       AND NOT EXISTS (
             SELECT 1 FROM fraud_register_ban_steps s
              WHERE s.ban_id = b.ban_id AND s.step IN ('imposition_declined', 'lifted'))
  `);
  return (result.rows ?? []).map((r) => r.ban_id);
}

interface StepActorInput {
  readonly pariwarId: PariwarId;
  /** Producer-supplied — a retry with the same id BY THE SAME ACTOR replays. */
  readonly stepId: FraudRegisterBanStepId;
  /** Tier-1 — encrypted by the caller under `FRAUD_REGISTER_BAN_FIELD_CLASS`, AAD = the ORIGIN Pariwar. */
  readonly rationaleCiphertext: string;
  readonly actorId: string;
  /** Resolved server-side from `users.display_name` by the caller — ⛔ a fallback, ⛔ email-derived. */
  readonly actorDisplay: string;
}

const sameId = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

function requireReasonsAndDisplay(subjectId: string, rationaleCiphertext: string, actorDisplay: string): void {
  if (rationaleCiphertext.trim() === '') throw new FraudBanRefusedError(subjectId, 'missing_reasons', 'every ban step carries its reasons');
  if (actorDisplay.trim() === '') throw new FraudBanRefusedError(subjectId, 'missing_display', 'a ban step is attributed to a named human');
}

function excluded(subjectId: string, roleInCase: FraudBanRoleInCase, detail: string): FraudBanRefusedError {
  return new FraudBanRefusedError(subjectId, 'actor_excluded', detail, roleInCase);
}

function isPrimaryKeyCollision(err: unknown, constraint: string): boolean {
  const e = err as { code?: string; constraint?: string; cause?: { code?: string; constraint?: string } };
  return (e.code ?? e.cause?.code) === '23505' && (e.constraint ?? e.cause?.constraint) === constraint;
}

/** The investigation's two people on the finding's claim: the operator who flagged, the District Admin who found. */
async function readInvestigationActors(db: Db, pariwarId: PariwarId, claimCaseId: string): Promise<{ flagger: string | null; finder: string | null }> {
  const steps = await db
    .select({ step: claimFraudInvestigationSteps.step, actorId: claimFraudInvestigationSteps.actorId })
    .from(claimFraudInvestigationSteps)
    .where(and(eq(claimFraudInvestigationSteps.pariwarId, pariwarId), eq(claimFraudInvestigationSteps.claimCaseId, claimCaseId as never)));
  return {
    flagger: steps.find((s) => s.step === 'flagged')?.actorId ?? null,
    finder: steps.find((s) => s.step === 'found_guilty')?.actorId ?? null,
  };
}

async function readBanInScope(db: Db, pariwarId: PariwarId, banId: string): Promise<FraudRegisterBanRow | undefined> {
  const [row] = await db
    .select()
    .from(fraudRegisterBans)
    .where(and(eq(fraudRegisterBans.pariwarId, pariwarId), eq(fraudRegisterBans.banId, banId as FraudRegisterBanId)));
  return row;
}

/**
 * The offices the VIEWER holds AT the ban's Pariwar — the same predicate the writers refuse on (`holdsPariwarRole`: a derived / global
 * `super_admin` holds the KEYS but is ⛔ a Pariwar Admin or a trustee here). The register uses it to offer only what the writer will accept
 * (Story 6.22d CR3-P2): ⛔ a step-up for an act that was never the viewer's.
 */
export async function readViewerFraudBanOffices(db: Db, pariwarId: PariwarId, actorId: string): Promise<{ readonly pariwarAdmin: boolean; readonly trustee: boolean }> {
  const [pariwarAdmin, trustee] = await Promise.all([
    holdsPariwarRole(db, actorId, pariwarId, 'pariwar_admin'),
    holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel'),
  ]);
  return { pariwarAdmin, trustee };
}

/**
 * Is a step with THIS id already recorded on the ban (in the caller's scope)? The idempotent no-op pre-check the audited steps run
 * BEFORE they write an audit intent (ADR-0030 §1; Story 6.22d CR2-P5): a replay writes nothing, so it must write no line either.
 */
export async function fraudBanStepRecorded(db: Db, pariwarId: PariwarId, banId: string, stepId: string): Promise<boolean> {
  const rows = await db
    .select({ stepId: fraudRegisterBanSteps.stepId })
    .from(fraudRegisterBanSteps)
    .where(
      and(
        eq(fraudRegisterBanSteps.pariwarId, pariwarId),
        eq(fraudRegisterBanSteps.banId, banId as FraudRegisterBanId),
        eq(fraudRegisterBanSteps.stepId, stepId as FraudRegisterBanStepId),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

async function readBanSteps(db: Db, banId: string): Promise<FraudRegisterBanStepRow[]> {
  return db.select().from(fraudRegisterBanSteps).where(eq(fraudRegisterBanSteps.banId, banId as FraudRegisterBanId));
}

async function insertStep(db: Db, ban: FraudRegisterBanRow, step: FraudBanStep, input: StepActorInput): Promise<FraudRegisterBanStepRow> {
  try {
    const [row] = await db
      .insert(fraudRegisterBanSteps)
      .values({
        stepId: input.stepId,
        banId: ban.banId,
        pariwarId: ban.pariwarId,
        step,
        rationaleCiphertext: input.rationaleCiphertext,
        actorId: input.actorId,
        actorDisplay: input.actorDisplay,
      })
      .returning();
    if (!row) throw new Error('[fraud-register] step insert returned no row — check session scope');
    return row;
  } catch (err) {
    if (isPrimaryKeyCollision(err, 'fraud_register_ban_steps_pkey')) {
      throw new FraudBanRefusedError(ban.banId, 'step_conflict', 'that step id is already used');
    }
    throw err;
  }
}

/** A step of `kind` already recorded under this step id by this actor ⇒ the replay; under another id or actor ⇒ the refusal. */
function replayOf(steps: readonly FraudRegisterBanStepRow[], kind: FraudBanStep, input: StepActorInput): FraudRegisterBanStepRow | null {
  const same = steps.find((s) => sameId(s.stepId, input.stepId));
  if (!same) return null;
  if (same.step !== kind || !sameId(same.actorId, input.actorId)) {
    throw new FraudBanRefusedError(same.banId, 'step_conflict', 'that step id was used for another step or by another actor');
  }
  return same;
}

// ── Refer (AC3) ─────────────────────────────────────────────────────────────────────────────────────

export interface ReferFraudBanInput extends StepActorInput {
  readonly findingId: ClaimNomineeFindingId;
  /** Producer-supplied — a retry with the same ban id and step id by the same actor replays. */
  readonly banId: FraudRegisterBanId;
  /** The servicePool read of the person's open bans (N1) — see `OpenFraudBansForSubjectReader`. */
  readonly openBansForSubject: OpenFraudBansForSubjectReader;
}

export interface FraudBanStepResult {
  readonly banId: FraudRegisterBanId;
  readonly stepId: FraudRegisterBanStepId;
  /** The ban's subject (the origin membership found guilty). */
  readonly subjectMemberId: MemberId;
  readonly subjectMobileBlindIndex: string;
  readonly claimCaseId: string;
  readonly actedAt: Date;
  /** `true` ⇒ this call repeated an earlier step with the same step id — ⛔ row written. */
  readonly replayed: boolean;
}

/**
 * ⭐ AC3 — the Pariwar Admin REFERS a ban on a `member_found_guilty` finding of THIS Pariwar (N1). Writes the ban row and its
 * `referred` step under the subject lock. Refuses: not a guilty finding here ⇒ `finding_not_found`; the finding already has a ban
 * ⇒ `already_referred`; the person has another referred-or-standing ban (any Pariwar) ⇒ `subject_has_open_ban`; the actor ⛔ a
 * `pariwar_admin` AT this Pariwar, or the flagger / finder ⇒ `actor_excluded`.
 */
export async function referFraudBan(client: pg.PoolClient, input: ReferFraudBanInput): Promise<FraudBanStepResult> {
  requireReasonsAndDisplay(input.findingId, input.rationaleCiphertext, input.actorDisplay);
  const db = bindScopedDb(client);

  const [finding] = await db
    .select({ findingId: claimNomineeFindings.findingId, claimCaseId: claimNomineeFindings.claimCaseId, kind: claimNomineeFindings.kind })
    .from(claimNomineeFindings)
    .where(and(eq(claimNomineeFindings.pariwarId, input.pariwarId), eq(claimNomineeFindings.findingId, input.findingId)));
  if (!finding || finding.kind !== MEMBER_FINDING_KIND_BY_OUTCOME.guilty) {
    throw new FraudBanRefusedError(input.findingId, 'finding_not_found', 'no guilty finding of that id in this Pariwar');
  }
  const [claim] = await db
    .select({ deceasedMemberId: claims.deceasedMemberId })
    .from(claims)
    .where(and(eq(claims.pariwarId, input.pariwarId), eq(claims.claimCaseId, finding.claimCaseId)));
  if (!claim) throw new Error(`[fraud-register] finding ${finding.findingId} names a claim this scope cannot read`);
  const subjectMemberId = claim.deceasedMemberId;
  const [identity] = await db
    .select({ blindIndex: memberIdentities.mobileBlindIndex })
    .from(memberIdentities)
    .where(and(eq(memberIdentities.pariwarId, input.pariwarId), eq(memberIdentities.memberId, subjectMemberId)));
  if (!identity) throw new Error(`[fraud-register] member ${subjectMemberId} has no identity row (every member has a mobile)`);

  await lockFraudBanSubject(db, identity.blindIndex);

  // One ban per finding, ever (N1) — and the replay.
  const [existing] = await db.select().from(fraudRegisterBans).where(eq(fraudRegisterBans.findingId, finding.findingId));
  if (existing) {
    if (sameId(existing.banId, input.banId)) {
      const steps = await readBanSteps(db, existing.banId);
      const replayed = replayOf(steps, 'referred', input);
      if (replayed) {
        return {
          banId: existing.banId,
          stepId: replayed.stepId,
          subjectMemberId,
          subjectMobileBlindIndex: existing.subjectMobileBlindIndex,
          claimCaseId: finding.claimCaseId,
          actedAt: replayed.actedAt,
          replayed: true,
        };
      }
    }
    throw new FraudBanRefusedError(input.findingId, 'already_referred', 'this finding already has a ban');
  }

  // DL4 A — the office AT this Pariwar, then the earlier parts.
  if (!(await holdsPariwarRole(db, input.actorId, input.pariwarId, 'pariwar_admin'))) {
    throw excluded(input.findingId, 'not_pariwar_admin', 'a ban is referred by a Pariwar Admin of the finding\'s Pariwar');
  }
  const people = await readInvestigationActors(db, input.pariwarId, finding.claimCaseId);
  if (people.flagger !== null && sameId(people.flagger, input.actorId)) {
    throw excluded(input.findingId, 'flagger', 'the person who flagged the claim may not refer its ban');
  }
  if (people.finder !== null && sameId(people.finder, input.actorId)) {
    throw excluded(input.findingId, 'finder', 'the person who found the member guilty may not refer the ban');
  }

  // N1 — at most one referred-or-standing ban per PERSON, across Pariwars (servicePool, AFTER the subject lock).
  const open = await input.openBansForSubject(identity.blindIndex);
  if (open.length > 0) {
    throw new FraudBanRefusedError(input.findingId, 'subject_has_open_ban', 'this person already has a referred or standing ban');
  }

  let ban: FraudRegisterBanRow;
  try {
    const [row] = await db
      .insert(fraudRegisterBans)
      .values({
        banId: input.banId,
        pariwarId: input.pariwarId,
        subjectKind: 'member',
        subjectMemberId,
        subjectMobileBlindIndex: identity.blindIndex,
        findingId: finding.findingId,
        claimCaseId: finding.claimCaseId,
      })
      .returning();
    if (!row) throw new Error('[fraud-register] ban insert returned no row — check session scope');
    ban = row;
  } catch (err) {
    if (isPrimaryKeyCollision(err, 'fraud_register_bans_pkey')) {
      throw new FraudBanRefusedError(input.findingId, 'step_conflict', 'that ban id is already used');
    }
    throw err;
  }
  const step = await insertStep(db, ban, 'referred', input);
  return {
    banId: ban.banId,
    stepId: step.stepId,
    subjectMemberId,
    subjectMobileBlindIndex: ban.subjectMobileBlindIndex,
    claimCaseId: finding.claimCaseId,
    actedAt: step.actedAt,
    replayed: false,
  };
}

// ── Impose / decline (AC4, AC5) ─────────────────────────────────────────────────────────────────────

export interface FraudBanDecisionInput extends StepActorInput {
  readonly banId: FraudRegisterBanId;
}

/** A membership the ban ENDS (DL2 A) — every `member_identities` row sharing the subject's blind index, read before the tx. */
export interface FraudBanMembershipKey {
  readonly memberId: MemberId;
  readonly pariwarId: PariwarId;
}

export interface RecordFraudBanImposedInput extends FraudBanDecisionInput {
  /** Every membership the ban ends or lists (DL2 A). Each becomes a `member_id` key; the subject's blind index the `mobile_flag`. */
  readonly memberships: readonly FraudBanMembershipKey[];
}

export interface FraudBanDecisionResult extends FraudBanStepResult {
  /** The referrer — excluded from the decision, and (as built) ⛔ from the appeal: that exclusion is AC4's `actor_id` on the acts. */
  readonly referrerId: string;
}

/** Lock the ban's subject and read the ban + its steps, refusing a ban this Pariwar did not originate. */
async function lockedBan(db: Db, pariwarId: PariwarId, banId: string) {
  const unlocked = await readBanInScope(db, pariwarId, banId);
  if (!unlocked) throw new FraudBanRefusedError(banId, 'ban_not_found', 'no such ban in this Pariwar');
  await lockFraudBanSubject(db, unlocked.subjectMobileBlindIndex);
  const steps = await readBanSteps(db, unlocked.banId);
  const referred = steps.find((s) => s.step === 'referred');
  if (!referred) throw new Error(`[fraud-register] ban ${unlocked.banId} has no referred step`);
  return { ban: unlocked, steps, referred };
}

function resultOf(ban: FraudRegisterBanRow, step: FraudRegisterBanStepRow, referrerId: string, replayed: boolean): FraudBanDecisionResult {
  return {
    banId: ban.banId,
    stepId: step.stepId,
    subjectMemberId: ban.subjectMemberId as MemberId,
    subjectMobileBlindIndex: ban.subjectMobileBlindIndex,
    claimCaseId: ban.claimCaseId as string,
    actedAt: step.actedAt,
    replayed,
    referrerId,
  };
}

/** DL4 A for impose / decline: a `trustee_panel` grant AT the origin, and ⛔ the flagger, finder or referrer. */
async function assertTrusteeMayDecide(db: Db, ban: FraudRegisterBanRow, referrerId: string, actorId: string): Promise<void> {
  if (!(await holdsPariwarRole(db, actorId, ban.pariwarId, 'trustee_panel'))) {
    throw excluded(ban.banId, 'not_trustee', 'a ban is imposed or declined by a Trustee Panel member of the finding\'s Pariwar');
  }
  const people = await readInvestigationActors(db, ban.pariwarId, ban.claimCaseId as string);
  if (people.flagger !== null && sameId(people.flagger, actorId)) throw excluded(ban.banId, 'flagger', 'the flagger may not decide the ban');
  if (people.finder !== null && sameId(people.finder, actorId)) throw excluded(ban.banId, 'finder', 'the finder may not decide the ban');
  if (sameId(referrerId, actorId)) throw excluded(ban.banId, 'referrer', 'the ban is imposed by a trustee, never by the person who referred it');
}

/**
 * ⭐ AC4 (the register half) — a Trustee Panel member IMPOSES a referred ban: the `imposed` step + one `member_id` key per
 * membership it ends (DL2 A — listed, ⛔ a bar key) + one `mobile_flag` key (a FLAG only — N5). The caller then ends each
 * membership in ITS Pariwar (DL5 A / DL15 A).
 */
export async function recordFraudBanImposed(client: pg.PoolClient, input: RecordFraudBanImposedInput): Promise<FraudBanDecisionResult> {
  requireReasonsAndDisplay(input.banId, input.rationaleCiphertext, input.actorDisplay);
  const db = bindScopedDb(client);
  const { ban, steps, referred } = await lockedBan(db, input.pariwarId, input.banId);
  const replayed = replayOf(steps, 'imposed', input);
  if (replayed) return resultOf(ban, replayed, referred.actorId, true);
  if (steps.some((s) => s.step === 'imposed' || s.step === 'imposition_declined')) {
    throw new FraudBanRefusedError(ban.banId, 'already_decided', 'this ban was already imposed or declined');
  }
  await assertTrusteeMayDecide(db, ban, referred.actorId, input.actorId);

  const step = await insertStep(db, ban, 'imposed', input);
  const seen = new Set<string>();
  const keys = [];
  for (const m of input.memberships) {
    const id = m.memberId.toLowerCase();
    if (seen.has(id)) continue;
    seen.add(id);
    keys.push({ banId: ban.banId, banPariwarId: ban.pariwarId, keyKind: 'member_id' as const, keyValue: id, keyPariwarId: m.pariwarId });
  }
  keys.push({ banId: ban.banId, banPariwarId: ban.pariwarId, keyKind: 'mobile_flag' as const, keyValue: ban.subjectMobileBlindIndex, keyPariwarId: null });
  await db.insert(fraudRegisterBanKeys).values(keys);
  return resultOf(ban, step, referred.actorId, false);
}

/**
 * ⭐ AC5 (PQ1 B) — a Trustee Panel member DECLINES a referred ban, with reasons: `imposition_declined`. ⛔ Termination, ⛔ keys;
 * the finding and its locks unchanged (N8). Final for the finding (a second referral of it is `already_referred`).
 */
export async function declineFraudBan(client: pg.PoolClient, input: FraudBanDecisionInput): Promise<FraudBanDecisionResult> {
  requireReasonsAndDisplay(input.banId, input.rationaleCiphertext, input.actorDisplay);
  const db = bindScopedDb(client);
  const { ban, steps, referred } = await lockedBan(db, input.pariwarId, input.banId);
  const replayed = replayOf(steps, 'imposition_declined', input);
  if (replayed) return resultOf(ban, replayed, referred.actorId, true);
  if (steps.some((s) => s.step === 'imposed' || s.step === 'imposition_declined')) {
    throw new FraudBanRefusedError(ban.banId, 'already_decided', 'this ban was already imposed or declined');
  }
  await assertTrusteeMayDecide(db, ban, referred.actorId, input.actorId);
  const step = await insertStep(db, ban, 'imposition_declined', input);
  return resultOf(ban, step, referred.actorId, false);
}

// ── Lift (AC6) ──────────────────────────────────────────────────────────────────────────────────────

export interface LiftFraudBanResult extends FraudBanStepResult {
  /** Every membership the ban keys — the caller writes `member.fraud_ban.lifted` on each, in ITS Pariwar. */
  readonly memberships: readonly FraudBanMembershipKey[];
}

/**
 * ⭐ AC6 — the Super Admin LIFTS an imposed ban: `lifted`. ⛔ The imposer (PQ7 A). ⛔ Restores anything; ⛔ touches the finding,
 * the release rule or the sticky freeze (N8, PQ3 A). The ban stops "standing" — a trustee may then restore each membership (AC7).
 */
export async function liftFraudBan(client: pg.PoolClient, input: FraudBanDecisionInput): Promise<LiftFraudBanResult> {
  requireReasonsAndDisplay(input.banId, input.rationaleCiphertext, input.actorDisplay);
  const db = bindScopedDb(client);
  const { ban, steps } = await lockedBan(db, input.pariwarId, input.banId);
  const keyed = await db
    .select({ memberId: fraudRegisterBanKeys.keyValue, pariwarId: fraudRegisterBanKeys.keyPariwarId })
    .from(fraudRegisterBanKeys)
    .where(and(eq(fraudRegisterBanKeys.banId, ban.banId), eq(fraudRegisterBanKeys.keyKind, 'member_id')));
  const memberships = keyed.map((k) => ({ memberId: k.memberId as MemberId, pariwarId: k.pariwarId as PariwarId }));
  const base = (step: FraudRegisterBanStepRow, replayed: boolean): LiftFraudBanResult => ({
    banId: ban.banId,
    stepId: step.stepId,
    subjectMemberId: ban.subjectMemberId as MemberId,
    subjectMobileBlindIndex: ban.subjectMobileBlindIndex,
    claimCaseId: ban.claimCaseId as string,
    actedAt: step.actedAt,
    replayed,
    memberships,
  });
  const replayed = replayOf(steps, 'lifted', input);
  if (replayed) return base(replayed, true);
  const imposed = steps.find((s) => s.step === 'imposed');
  if (!imposed) throw new FraudBanRefusedError(ban.banId, 'not_imposed', 'only an imposed ban can be lifted');
  if (steps.some((s) => s.step === 'lifted')) throw new FraudBanRefusedError(ban.banId, 'already_lifted', 'this ban was already lifted');
  if (sameId(imposed.actorId, input.actorId)) {
    throw excluded(ban.banId, 'imposer', 'the trustee who imposed the ban may not lift it');
  }
  const step = await insertStep(db, ban, 'lifted', input);
  return base(step, false);
}

// ── Pre-transaction read (AC4 / AC6) ────────────────────────────────────────────────────────────────

/**
 * The ban's ORIGIN row as the caller's scope reads it (UNLOCKED — before the imposing / lifting transaction): the subject's person key
 * the orchestrator pre-reads the memberships by. `null` ⇒ ⛔ such ban in this Pariwar. The writer re-reads it under the subject lock.
 */
export async function readFraudBanSubject(
  db: Db,
  pariwarId: PariwarId,
  banId: string,
): Promise<{ banId: FraudRegisterBanId; subjectMobileBlindIndex: string; subjectMemberId: MemberId | null } | null> {
  const row = await readBanInScope(db, pariwarId, banId);
  if (!row) return null;
  return { banId: row.banId, subjectMobileBlindIndex: row.subjectMobileBlindIndex, subjectMemberId: row.subjectMemberId };
}
