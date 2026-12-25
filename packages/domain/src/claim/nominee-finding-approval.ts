// The investigation of a NOMINEE as every approval reads it: where each stands, and what a claim WAITS for — Story 6.22c (DL13, DL14, DL16; AC4,
// AC5). Transport-free, read-only.
//
// `2026-12-25-649` Q2 (a) A (Trustee-ratified): *"Yes, it waits at every approval, and also between the final vote and the opening of the
// drive"*; Q3 (a) A: one review, 15 days, from *"the day they are told, or the day of the third failed call"*. ⇒ a claim waits, in this order:
//   1. `nominee_investigation_open` — a doubt is raised and ⛔ decided;
//   2. `nominee_person_unconfirmed` — ⛔ human has said whether somebody standing is the person found;
//   3. `nominee_review_period`      — the person found has ⛔ been told yet, or may still ask (`endsOn` = the last day);
//   4. `nominee_review_undecided`   — they asked, and ⛔ trustee has decided;
// and, once a trustee has agreed to pay a person who proved succession (Q4 (c) A: *"If the relatives disagree, the claim waits"*):
//   5. `relatives_disagree`         — a second person has come forward and ⛔ given way.
// A denial, an escalation, a route to R9 and a return ⛔ never wait. The days end BY THE CLOCK, ⛔ by a job.
//
// ⭐ Read by (Pariwar, deceased member), ⛔ by claim (DL16; Q7 A): an investigation on a REFUSED claim still holds the claim filed after it.
//
// ⚠⚠ IMPORT DISCIPLINE (TR6): `nominee-name-check.ts` imports THIS module ⇒ it must ⛔ never reach `claim/events.ts`, `claim/nominee-name-check.ts` or
// `claim/nominee-lock.ts`, TRANSITIVELY. `approval-warnings.test.ts`' scan covers it.

import { sql } from 'drizzle-orm';

import { addCalendarDays, istDateOf, istMidnightAt, type CalendarDateString } from '../cycle-calendar/holiday-resolver.js';
import type { Db } from '../db.js';
import type { ClaimId, ClaimNomineeInvestigationStepId, MemberId, PariwarId } from '../ids/index.js';
import type { NomineeInvestigationStep } from '../schema/claim_nominee_investigation_steps.js';
import { NomineeFindingWaitError, type NomineeFindingWait } from './errors.js';
import { latestPostingDistrictSql } from './fraud-flag-approval.js';
import { getEffectiveNomineeDeclaration } from './nominee-effective.js';

/** `2026-12-25-649` Q3 (a) — *"15 days"*. */
export const NOMINEE_REVIEW_DAYS = 15;

/** One step as the reads need it — ⛔ a note, ⛔ a name. */
export interface NomineeStepFact {
  readonly stepId: string;
  readonly investigationId: string;
  readonly claimCaseId: string;
  readonly step: NomineeInvestigationStep;
  readonly nomineeVersionId: string;
  /** The person the step is about. */
  readonly rootVersionId: string;
  readonly findingId: string | null;
  readonly actorId: string;
  readonly actedAt: Date;
}

/** Where one person found stands with their review:
 *   · `not_told`  — the helpline still has to reach them; the days have ⛔ started;
 *   · `may_ask`   — the days run, until the end of `endsOn` (IST);
 *   · `asked`     — a Trustee Panel member must decide;
 *   · `upheld` / `set_aside` — decided;
 *   · `days_over` — ⛔ asked in time: the finding stands. */
export type NomineeReviewState = 'not_told' | 'may_ask' | 'asked' | 'upheld' | 'set_aside' | 'days_over';

export interface FoundPerson {
  readonly rootVersionId: string;
  /** `finding` — the person the investigation was about; `same_person` — added by a District Admin's answer (`-649` Q1 (b)). */
  readonly via: 'finding' | 'same_person';
  readonly review: NomineeReviewState;
  /** When the days started: the earlier of "told" and the third failed call. */
  readonly startedAt: Date | null;
  /** The last IST day a review may be asked for, once the days have started. */
  readonly endsOn: CalendarDateString | null;
}

export interface NomineeInvestigation {
  readonly investigationId: string;
  readonly claimCaseId: string;
  readonly raisedRootVersionId: string;
  readonly raisedVersionId: string;
  readonly raisedByActorId: string;
  readonly raisedAt: Date;
  readonly outcome: 'open' | 'took_part' | 'not_took_part';
  readonly findingId: string | null;
  /** Empty unless `took_part`. The first is the person the investigation was about. */
  readonly people: readonly FoundPerson[];
  /** ⛔ Set aside at the person it names: the finding still reaches somebody. */
  readonly live: boolean;
  readonly steps: readonly NomineeStepFact[];
}

/** The last IST day on which a review may be asked for: D + 15, where D is the day the days started (the `-292` RF14 shape). */
export function nomineeReviewEndsOn(startedAt: Date): CalendarDateString {
  return addCalendarDays(istDateOf(startedAt), NOMINEE_REVIEW_DAYS);
}

/** Are the days over at `clock`? From 00:00 IST on the day after `endsOn`. */
export function isNomineeReviewOver(startedAt: Date, clock: Date): boolean {
  return clock.getTime() >= istMidnightAt(addCalendarDays(nomineeReviewEndsOn(startedAt), 1)).getTime();
}

function reviewOf(steps: readonly NomineeStepFact[], rootVersionId: string, clock: Date): Pick<FoundPerson, 'review' | 'startedAt' | 'endsOn'> {
  const mine = steps.filter((s) => s.rootVersionId === rootVersionId);
  const starts = mine.filter((s) => s.step === 'nominee_told' || s.step === 'nominee_not_reached').map((s) => s.actedAt.getTime());
  const startedAt = starts.length === 0 ? null : new Date(Math.min(...starts));
  const endsOn = startedAt === null ? null : nomineeReviewEndsOn(startedAt);
  const has = (step: NomineeInvestigationStep) => mine.some((s) => s.step === step);
  const review: NomineeReviewState = has('review_set_aside')
    ? 'set_aside'
    : has('review_upheld')
      ? 'upheld'
      : has('review_asked')
        ? 'asked'
        : startedAt === null
          ? 'not_told'
          : isNomineeReviewOver(startedAt, clock)
            ? 'days_over'
            : 'may_ask';
  return { review, startedAt, endsOn };
}

/** ⭐ THE one reading of the step rows of one death — the gate, the writers, the console, the helpline and the trustee's page. PURE. */
export function foldNomineeInvestigations(facts: readonly NomineeStepFact[], clock: Date): NomineeInvestigation[] {
  const byInvestigation = new Map<string, NomineeStepFact[]>();
  for (const f of facts) byInvestigation.set(f.investigationId, [...(byInvestigation.get(f.investigationId) ?? []), f]);
  const out: NomineeInvestigation[] = [];
  for (const [investigationId, steps] of byInvestigation) {
    const raised = steps.find((s) => s.step === 'raised');
    if (!raised) throw new Error(`[nominee-finding] investigation ${investigationId} has no raise`);
    const found = steps.find((s) => s.step === 'found_took_part');
    const outcome = found ? 'took_part' : steps.some((s) => s.step === 'found_not_took_part') ? 'not_took_part' : 'open';
    const people: FoundPerson[] = !found
      ? []
      : [
          { rootVersionId: found.rootVersionId, via: 'finding' as const },
          ...steps.filter((s) => s.step === 'version_same_person').map((s) => ({ rootVersionId: s.rootVersionId, via: 'same_person' as const })),
        ].map((p) => ({ ...p, ...reviewOf(steps, p.rootVersionId, clock) }));
    out.push({
      investigationId,
      claimCaseId: raised.claimCaseId,
      raisedRootVersionId: raised.rootVersionId,
      raisedVersionId: raised.nomineeVersionId,
      raisedByActorId: raised.actorId,
      raisedAt: raised.actedAt,
      outcome,
      findingId: found?.findingId ?? null,
      people,
      live: found !== undefined && people[0]!.review !== 'set_aside',
      steps,
    });
  }
  return out.sort((a, b) => a.raisedAt.getTime() - b.raisedAt.getTime() || (a.investigationId < b.investigationId ? -1 : 1));
}

/**
 * Which roots name ONE person, as humans have said so: every "same person" answer that ⛔ review has set aside joins its root to the root of
 * the person found. ⛔ A computation about names. Used for "one open doubt per person" and "at most twice".
 */
export function samePersonRoots(investigations: readonly NomineeInvestigation[], rootVersionId: string): ReadonlySet<string> {
  const group = new Set([rootVersionId]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const inv of investigations) {
      const joined = inv.people.filter((p) => p.via === 'finding' || p.review !== 'set_aside').map((p) => p.rootVersionId);
      if (!joined.some((r) => group.has(r))) continue;
      for (const r of joined) {
        if (!group.has(r)) {
          group.add(r);
          grew = true;
        }
      }
    }
  }
  return group;
}

/** Every step of one death, oldest first — ONE statement, with the DB's clock (⛔ this process's) on each row. */
export async function readNomineeInvestigationsOfDeath(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
): Promise<{ readonly investigations: readonly NomineeInvestigation[]; readonly clock: Date }> {
  const result = await db.execute<{
    clock: string | Date;
    step_id: string | null;
    investigation_id: string;
    claim_case_id: string;
    step: NomineeInvestigationStep;
    nominee_version_id: string;
    nominee_root_version_id: string;
    finding_id: string | null;
    actor_id: string;
    acted_at: string | Date;
  }>(sql`
    SELECT nf_c.clock, nf_s.step_id, nf_s.investigation_id, nf_s.claim_case_id, nf_s.step, nf_s.nominee_version_id,
           nf_s.nominee_root_version_id, nf_s.finding_id, nf_s.actor_id, nf_s.acted_at
      FROM (SELECT clock_timestamp() AS clock) nf_c
      LEFT JOIN claim_nominee_investigation_steps nf_s
        ON nf_s.pariwar_id = ${pariwarId}
       AND nf_s.deceased_member_id = ${deceasedMemberId}
     ORDER BY nf_s.acted_at, nf_s.step_id
  `);
  const rows = result.rows ?? [];
  const at = (v: string | Date) => (v instanceof Date ? v : new Date(v));
  const clock = at(rows[0]!.clock);
  const facts = rows
    .filter((r) => r.step_id !== null)
    .map((r) => ({
      stepId: r.step_id!,
      investigationId: r.investigation_id,
      claimCaseId: r.claim_case_id,
      step: r.step,
      nomineeVersionId: r.nominee_version_id,
      rootVersionId: r.nominee_root_version_id,
      findingId: r.finding_id,
      actorId: r.actor_id,
      actedAt: at(r.acted_at),
    }));
  return { investigations: foldNomineeInvestigations(facts, clock), clock };
}

/**
 * Who can end a wait that needs a District Admin who did ⛔ raise the doubt (`-649` Q1 (a), (b)): `super_admin` where the district has ⛔ other
 * active District Admin, or where the member has ⛔ posted district (6.22f's `waits_on`, narrowed to this act).
 */
export async function readNomineeDecisionWaitsOn(
  db: Db,
  pariwarId: PariwarId,
  deceasedMemberId: MemberId,
  raisedByActorId: string,
): Promise<'district_admin' | 'super_admin'> {
  const result = await db.execute<{ others: number }>(sql`
    SELECT count(DISTINCT nw_g.user_id)::int AS others
      FROM role_grants nw_g
      JOIN users nw_u ON nw_u.id = nw_g.user_id AND nw_u.status = 'active'
     WHERE nw_g.pariwar_id = ${pariwarId}
       AND nw_g.role = 'district_admin'
       AND nw_g.scope_dimension = 'district'
       AND nw_g.scope_value = ${latestPostingDistrictSql(sql`${pariwarId}::uuid`, sql`${deceasedMemberId}::uuid`)}
       AND nw_g.user_id::text <> lower(${raisedByActorId})
  `);
  return Number(result.rows?.[0]?.others ?? 0) > 0 ? 'district_admin' : 'super_admin';
}

/** The review's half of the wait — what `no_honest_nominee` carries too, so staff are ⛔ sent to record a successor too early. */
function reviewWait(investigations: readonly NomineeInvestigation[]): NomineeFindingWait | null {
  const people = investigations.filter((i) => i.live).flatMap((i) => i.people);
  const notTold = people.find((p) => p.review === 'not_told');
  if (notTold) return { reason: 'nominee_review_period', endsOn: null, waitsOn: null };
  const running = people.filter((p) => p.review === 'may_ask').map((p) => p.endsOn!);
  if (running.length > 0) return { reason: 'nominee_review_period', endsOn: running.sort().at(-1)!, waitsOn: null };
  return people.some((p) => p.review === 'asked') ? { reason: 'nominee_review_undecided', endsOn: null, waitsOn: null } : null;
}

/**
 * ⭐ DL14 — what the claim waits for, the FIRST of the four, or `null`. `person_unconfirmed` is read off the claim's own declaration (another
 * claim of the death may have a different one).
 */
export async function readNomineeFindingWait(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<NomineeFindingWait | null> {
  const { investigations } = await readNomineeInvestigationsOfDeath(db, pariwarId, deceasedMemberId);
  // ⭐ The common case costs ONE read: a death with ⛔ doubt raised.
  if (investigations.length === 0) return null;
  const open = investigations.find((i) => i.outcome === 'open');
  if (open) {
    const waitsOn = await readNomineeDecisionWaitsOn(db, pariwarId, deceasedMemberId, open.raisedByActorId);
    return { reason: 'nominee_investigation_open', endsOn: null, waitsOn };
  }
  const declaration = await getEffectiveNomineeDeclaration(db, pariwarId, claimCaseId);
  if (declaration.status === 'person_unconfirmed') {
    const asked = declaration.standing.flatMap((p) => p.unansweredFindingIds)[0];
    const raiser = investigations.find((i) => i.findingId === asked)?.raisedByActorId ?? '';
    const waitsOn = await readNomineeDecisionWaitsOn(db, pariwarId, deceasedMemberId, raiser);
    return { reason: 'nominee_person_unconfirmed', endsOn: null, waitsOn };
  }
  const review = reviewWait(investigations);
  if (review !== null || declaration.successionClaimId === null) return review;
  return (await haveRelativesDisagreed(db, pariwarId, claimCaseId, declaration.successionClaimId))
    ? { reason: 'relatives_disagree', endsOn: null, waitsOn: null }
    : null;
}

/**
 * ⭐ PQ4 (c) (ruled A), and the build reading BigDev confirmed: a second person coming forward is enough for "disagree". TRUE while ANOTHER
 * person recorded on the claim is live (`recorded`) and has ⛔ been marked as giving way to `successionClaimId`.
 */
export async function haveRelativesDisagreed(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, successionClaimId: string): Promise<boolean> {
  const result = await db.execute<{ others: boolean }>(sql`
    SELECT EXISTS (
      SELECT 1 FROM claim_succession_claims rd_s
       WHERE rd_s.pariwar_id = ${pariwarId}
         AND rd_s.claim_case_id = ${claimCaseId}
         AND rd_s.succession_claim_id <> ${successionClaimId}::uuid
         AND rd_s.status = 'recorded'
         AND rd_s.yields_to_id IS DISTINCT FROM ${successionClaimId}::uuid
    ) AS others
  `);
  return result.rows?.[0]?.others === true;
}

/** The review's half alone — for the gate's `no_honest_nominee` refusal. */
export async function readNomineeReviewWait(db: Db, pariwarId: PariwarId, deceasedMemberId: MemberId): Promise<NomineeFindingWait | null> {
  return reviewWait((await readNomineeInvestigationsOfDeath(db, pariwarId, deceasedMemberId)).investigations);
}

/**
 * ⭐ THE CONJUNCT (DL14, AC4). TWO approval call points, as 6.22f's: `assertClaimApprovable`'s outer body (the six callers and the `-251` waived
 * approve inherit it) and `resolveEscalation` on an `approved` outcome, which runs ⛔ gate (TR8). The cycle commit reads
 * {@link readNomineeFindingWait} and skips. Called AFTER the claim row lock: every writer of Story 6.22c locks every claim of the death.
 *
 * @throws NomineeFindingWaitError (→ 409 `<prefix>.<reason>`). ⛔ A denial — the claim WAITS.
 */
export async function assertNoNomineeFindingWaitForApproval(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<void> {
  const wait = await readNomineeFindingWait(db, pariwarId, claimCaseId, deceasedMemberId);
  if (wait !== null) throw new NomineeFindingWaitError(claimCaseId, wait);
}

/**
 * ⭐ DL5's BACKSTOP at the cycle commit, DEFINED AS: the declaration names ⛔ one to pay any more, OR a finding, a "same person" answer or a
 * succession withdrawal is NEWER than the latest live approving row. Every act that does so takes the claim back from the final vote in its
 * own transaction, so only a raw write reaches this. ⛔ Never "the name check is current" (G12): a `-251` approval may stand on a missing one.
 */
export async function hasNomineeChangeSinceApproval(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
  deceasedMemberId: MemberId,
): Promise<boolean> {
  const result = await db.execute<{ newer: boolean | null }>(sql`
    WITH approved AS (
      SELECT max(ns_d.decided_at) AS at
        FROM claim_state_trustee_decisions ns_d
       WHERE ns_d.pariwar_id = ${pariwarId}
         AND ns_d.claim_case_id = ${claimCaseId}
         AND ns_d.phase IN ('frozen_vote', 'r9_outcome')
         AND ns_d.superseded_at IS NULL
    )
    SELECT (
      EXISTS (SELECT 1
                FROM claims ns_c
                JOIN claim_nominee_findings ns_f ON ns_f.pariwar_id = ns_c.pariwar_id AND ns_f.claim_case_id = ns_c.claim_case_id
               WHERE ns_c.pariwar_id = ${pariwarId} AND ns_c.deceased_member_id = ${deceasedMemberId}
                 AND ns_f.kind = 'nominee_disqualified' AND ns_f.recorded_at > approved.at)
      OR EXISTS (SELECT 1
                   FROM claim_nominee_investigation_steps ns_s
                  WHERE ns_s.pariwar_id = ${pariwarId} AND ns_s.deceased_member_id = ${deceasedMemberId}
                    AND ns_s.step = 'version_same_person' AND ns_s.acted_at > approved.at)
      OR EXISTS (SELECT 1
                   FROM claim_succession_claims ns_w
                  WHERE ns_w.pariwar_id = ${pariwarId} AND ns_w.deceased_member_id = ${deceasedMemberId}
                    AND ns_w.withdrawn_at > approved.at)
    ) AS newer
      FROM approved
  `);
  return result.rows?.[0]?.newer === true;
}

/** An investigation's id is its raise's step id (0254's CHECK). */
export const asInvestigationId = (id: string): ClaimNomineeInvestigationStepId => id as ClaimNomineeInvestigationStepId;
