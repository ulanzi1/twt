// The READS of a nominee's investigation: one claim's (the console, the helpline, the trustee's page) and the three work-lists (Story 6.22c;
// AC9; N8 — every state a claim is put in is on somebody's list). Ciphertext AS STORED; the API decrypts, or withholds, per reader.

import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { and, desc, eq, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import type { NomineeInvestigationStep } from '../schema/claim_nominee_investigation_steps.js';
import { claims } from '../schema/claims.js';
import { readClaimantOnFile } from './claimant-recipient.js';
import { latestPostingDistrictSql } from './fraud-flag-approval.js';
import { getEffectiveNomineeDeclaration, getEffectiveNomineeDeclarationBulk } from './nominee-effective.js';
import { type NomineeInvestigation, type NomineeStepFact, foldNomineeInvestigations, readNomineeInvestigationsOfDeath } from './nominee-finding-approval.js';
import { NOMINEE_ACT_CLOSED_STATES, nomineeActStateRefusal } from './nominee-lock.js';
import { nomineeVersionRootSql } from './nominee-person.js';

/** A step's stored words and names, beside the ref-only fact. */
export interface NomineeStepRecord extends NomineeStepFact {
  readonly actorDisplay: string;
  readonly noteCiphertext: string | null;
  readonly toldReasonCiphertext: string | null;
  readonly failedCallDates: readonly string[] | null;
}

export async function readNomineeStepRecords(db: Db, pariwarId: PariwarId, deceasedMemberId: MemberId): Promise<{ readonly records: readonly NomineeStepRecord[]; readonly clock: Date }> {
  const result = await db.execute<{
    clock: string | Date; step_id: string | null; investigation_id: string; claim_case_id: string; step: NomineeInvestigationStep;
    nominee_version_id: string; nominee_root_version_id: string; finding_id: string | null; actor_id: string; actor_display: string;
    acted_at: string | Date; note_ciphertext: string | null; told_reason_ciphertext: string | null; failed_call_dates: string[] | null;
  }>(sql`
    SELECT nr_c.clock, nr_s.step_id, nr_s.investigation_id, nr_s.claim_case_id, nr_s.step, nr_s.nominee_version_id, nr_s.nominee_root_version_id,
           nr_s.finding_id, nr_s.actor_id, nr_s.actor_display, nr_s.acted_at, nr_s.note_ciphertext, nr_s.told_reason_ciphertext,
           nr_s.failed_call_dates::text[] AS failed_call_dates
      FROM (SELECT clock_timestamp() AS clock) nr_c
      LEFT JOIN claim_nominee_investigation_steps nr_s ON nr_s.pariwar_id = ${pariwarId} AND nr_s.deceased_member_id = ${deceasedMemberId}
     ORDER BY nr_s.acted_at, nr_s.step_id
  `);
  const at = (v: string | Date) => (v instanceof Date ? v : new Date(v));
  const rows = result.rows ?? [];
  return {
    clock: at(rows[0]!.clock),
    records: rows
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
        actorDisplay: r.actor_display,
        actedAt: at(r.acted_at),
        noteCiphertext: r.note_ciphertext,
        toldReasonCiphertext: r.told_reason_ciphertext,
        failedCallDates: r.failed_call_dates,
      })),
  };
}

/** What a claim of the death needs next, for the three lists. */
export type NomineeWorkItemKind =
  /** A District Admin (or the Super Admin): the doubt is open. */
  | 'decide'
  /** The same: somebody stands whom nobody has told apart from the person found. ⭐ The ONE kind also listed on a REFUSED claim (Story 6.45 DL6). */
  | 'identify'
  /** The helpline: the person found has ⛔ been told, and three calls have ⛔ failed. */
  | 'tell'
  /** A Trustee Panel member: a review was asked for. */
  | 'review'
  /** The helpline: nobody is left to pay, the days are over, and nobody has come forward. */
  | 'find_successor'
  /** A Trustee Panel member: somebody recorded waits for an answer. */
  | 'authorise'
  /** A Trustee Panel member: somebody was agreed to, and the yes can still be taken back (`-649` Q4 (d), until the drive opens). */
  | 'authorised';

export interface NomineeWorkItem {
  readonly kind: NomineeWorkItemKind;
  /**
   * The claim to open — an OPEN claim of the death, or (Story 6.45, `identify` alone) the REFUSED one where the person stands and can be answered
   * about. The investigation may have been raised on another.
   */
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  readonly claimState: string;
  readonly district: string | null;
  readonly investigationId: string | null;
  readonly rootVersionId: string | null;
  /** When this became somebody's to do. */
  readonly since: Date;
  /** ⛔ Shown; the caller marks what the VIEWER may ⛔ do (they raised it, found it…). */
  readonly investigation: NomineeInvestigation | null;
  readonly successionClaimId: string | null;
}

/** A Pariwar's deaths with a nominee's investigation, bounded. ⛔ Expected to be reached: a doubt about a nominee is rare. */
export const NOMINEE_WORK_DEATHS_CAP = 500;

/**
 * ⭐ Story 6.45 (DL7) — the refused claims looked at, a cap of their OWN. Refused claims never leave the database: under one cap with the open ones
 * they would in time push out deaths whose claims still wait to be paid.
 */
export const NOMINEE_WORK_REFUSED_CAP = 500;

/** A refused claim whose nominee claimant some finding of the death has left unanswered. */
export interface RefusedClaimantCandidate {
  readonly claimCaseId: ClaimId;
  readonly deceasedMemberId: MemberId;
  /** The root of the claimant's own entry. */
  readonly rootVersionId: string;
  readonly district: string | null;
}

/**
 * ⭐ Story 6.45 (Task 3.1; DL7) — the refused claims whose claimant MAY be waiting for a "same person?" answer, oldest first. ONE statement, and it
 * only NARROWS: `readClaimantOnFile` decides. A claim leaves it when it is answered, when the finding is set aside, or when ANY finding that stands
 * names the claimant. Some claims that can never be listed still stay (recorded in `deferred-work.md`).
 */
export async function readRefusedClaimantCandidates(db: Db, pariwarId: PariwarId, limit: number): Promise<readonly RefusedClaimantCandidate[]> {
  const result = await db.execute<{ claim_case_id: string; deceased_member_id: string; root_id: string; district: string | null }>(sql`
    SELECT rc_c.claim_case_id, rc_c.deceased_member_id, rc_c.root_id::text AS root_id,
           ${latestPostingDistrictSql(sql`${pariwarId}::uuid`, sql`rc_c.deceased_member_id`)} AS district
      FROM (SELECT rc_o.claim_case_id, rc_o.deceased_member_id, rc_o.created_at, ${nomineeVersionRootSql(sql`rc_k.claimant_nominee_version_id`)} AS root_id
              FROM claims rc_o
              JOIN claim_contacts rc_k ON rc_k.pariwar_id = rc_o.pariwar_id AND rc_k.claim_case_id = rc_o.claim_case_id AND rc_k.claimant_nominee_version_id IS NOT NULL
             WHERE rc_o.pariwar_id = ${pariwarId}
               AND rc_o.current_state = 'denied'
               AND rc_o.deceased_member_id IN (SELECT rc_d.deceased_member_id FROM claim_nominee_investigation_steps rc_d
                                                WHERE rc_d.pariwar_id = ${pariwarId} AND rc_d.step = 'found_took_part')) rc_c
     WHERE EXISTS (
             SELECT 1
               FROM claim_nominee_investigation_steps rc_f
               JOIN claim_nominee_findings rc_n ON rc_n.pariwar_id = rc_f.pariwar_id AND rc_n.finding_id = rc_f.finding_id
              WHERE rc_f.pariwar_id = ${pariwarId}
                AND rc_f.deceased_member_id = rc_c.deceased_member_id
                AND rc_f.step = 'found_took_part'
                AND rc_n.beside_root_version_id IS DISTINCT FROM rc_c.root_id
                AND NOT EXISTS (
                      SELECT 1
                        FROM claim_nominee_investigation_steps rc_s
                       WHERE rc_s.pariwar_id = rc_f.pariwar_id
                         AND rc_s.investigation_id = rc_f.investigation_id
                         AND ((rc_s.step IN ('found_took_part', 'version_same_person', 'version_different_person') AND rc_s.nominee_root_version_id = rc_c.root_id)
                              OR (rc_s.step = 'review_set_aside' AND rc_s.nominee_root_version_id = rc_f.nominee_root_version_id))))
       -- The claimant is the person found, under ANY finding that stands: never listed. A review that sets aside the person a finding names ends
       -- the whole finding; one for a person added by a "same person" answer releases that person only.
       AND NOT EXISTS (
             SELECT 1
               FROM claim_nominee_investigation_steps rc_g
               JOIN claim_nominee_investigation_steps rc_h
                 ON rc_h.pariwar_id = rc_g.pariwar_id AND rc_h.investigation_id = rc_g.investigation_id AND rc_h.step = 'found_took_part'
              WHERE rc_g.pariwar_id = ${pariwarId}
                AND rc_g.deceased_member_id = rc_c.deceased_member_id
                AND rc_g.step IN ('found_took_part', 'version_same_person')
                AND rc_g.nominee_root_version_id = rc_c.root_id
                AND NOT EXISTS (
                      SELECT 1
                        FROM claim_nominee_investigation_steps rc_x
                       WHERE rc_x.pariwar_id = rc_g.pariwar_id
                         AND rc_x.investigation_id = rc_g.investigation_id
                         AND rc_x.step = 'review_set_aside'
                         AND rc_x.nominee_root_version_id IN (rc_c.root_id, rc_h.nominee_root_version_id)))
     ORDER BY rc_c.created_at, rc_c.claim_case_id
     LIMIT ${limit}
  `);
  return (result.rows ?? []).map((r) => ({
    claimCaseId: r.claim_case_id as ClaimId, deceasedMemberId: r.deceased_member_id as MemberId, rootVersionId: r.root_id, district: r.district,
  }));
}

/**
 * ⭐ Story 6.45 (Task 3.2; DL6, AC6) — the `identify` items of REFUSED claims: only where a claimant is WAITING for the answer. The claimant's own
 * claim may have ⛔ determination, so ⛔ place to answer: the item then names another refused claim of the death where the same entry stands. ONE
 * person is listed once — the answer counts on every claim of the death.
 */
async function listRefusedIdentifyWork(db: Db, pariwarId: PariwarId, cap: number): Promise<{ readonly items: readonly NomineeWorkItem[]; readonly truncated: boolean }> {
  const candidates = await readRefusedClaimantCandidates(db, pariwarId, cap + 1);
  const items: NomineeWorkItem[] = [];
  const listed = new Set<string>();
  for (const candidate of candidates.slice(0, cap)) {
    const { deceasedMemberId, rootVersionId, district } = candidate;
    const person = `${deceasedMemberId as string}:${rootVersionId}`;
    if (listed.has(person)) continue;
    if ((await readClaimantOnFile(db, pariwarId, candidate.claimCaseId, deceasedMemberId)).kind !== 'wait') continue;
    // EVERY claim of the death, ⛔ only the candidates: the entry may stand on one with ⛔ contact record at all.
    const all = await db
      .select()
      .from(claims)
      .where(and(eq(claims.pariwarId, pariwarId), eq(claims.deceasedMemberId, deceasedMemberId)))
      .orderBy(desc(claims.createdAt), claims.claimCaseId);
    const declarations = await getEffectiveNomineeDeclarationBulk(db, pariwarId, all.map((c) => c.claimCaseId));
    const unansweredOn = (claimCaseId: string) => declarations.get(claimCaseId)?.standing.find((p) => p.rootVersionId === rootVersionId)?.unansweredFindingIds ?? [];
    const isOpen = (state: string) => !(NOMINEE_ACT_CLOSED_STATES as readonly string[]).includes(state);
    // Already on the list, on the open claim that waits for the same answer.
    if (all.some((c) => isOpen(c.currentState) && declarations.get(c.claimCaseId)?.status === 'person_unconfirmed' && unansweredOn(c.claimCaseId).length > 0)) continue;
    const refused = all.filter((c) => c.currentState === 'denied' && unansweredOn(c.claimCaseId).length > 0);
    const on = refused.find((c) => c.claimCaseId === candidate.claimCaseId) ?? refused[0];
    if (on === undefined) continue; // nobody can be asked: the writer would answer `nothing_to_answer`
    const { investigations } = await readNomineeInvestigationsOfDeath(db, pariwarId, deceasedMemberId);
    const since = new Date(Math.max(...investigations.flatMap((i) => i.steps).filter((s) => s.step === 'found_took_part').map((s) => s.actedAt.getTime())));
    for (const findingId of unansweredOn(on.claimCaseId)) {
      const investigation = investigations.find((i) => i.findingId === findingId);
      const own = all.find((c) => c.claimCaseId === investigation?.claimCaseId);
      // ⛔ Send anybody to an answer the writer would refuse (DL3: the doubt's own claim is being paid).
      if (investigation === undefined || own === undefined || nomineeActStateRefusal(own, all) === 'claim_committed') continue;
      listed.add(person);
      items.push({
        kind: 'identify', claimCaseId: on.claimCaseId, deceasedMemberId, claimState: on.currentState, district, investigationId: investigation.investigationId,
        rootVersionId, since, investigation, successionClaimId: null,
      });
    }
  }
  return { items, truncated: candidates.length > cap };
}

/**
 * ⭐ AC9 / N8 — everything about a nominee, or a person who proves succession, that waits for a human in this Pariwar, oldest first. A death
 * whose every claim is denied, closed, approved or settled is ⛔ here (DL16 (1): one open claim keeps it, whichever the doubt was raised on) — ⭐ but
 * for a refused claim whose claimant waits for the "same person?" answer (Story 6.45; {@link listRefusedIdentifyWork}), read by a statement and a
 * cap of its own. `caps` is for the tests.
 */
export async function listNomineeWork(
  db: Db,
  pariwarId: PariwarId,
  caps: { readonly deaths?: number; readonly refused?: number } = {},
): Promise<{ readonly items: readonly NomineeWorkItem[]; readonly truncated: boolean }> {
  const deathsCap = caps.deaths ?? NOMINEE_WORK_DEATHS_CAP;
  const rows = (
    await db.execute<{
      deceased_member_id: string; claim_case_id: string; current_state: string; district: string | null; clock: string | Date;
      steps: { step_id: string; investigation_id: string; claim_case_id: string; step: NomineeInvestigationStep; version_id: string; root_id: string; finding_id: string | null; actor_id: string; acted_at: string }[];
      people: { id: string; status: string; yields_to_id: string | null; recorded_at: string; decided_at: string | null }[] | null;
    }>(sql`
      SELECT nl_d.deceased_member_id, nl_c.claim_case_id, nl_c.current_state::text AS current_state, clock_timestamp() AS clock,
             ${latestPostingDistrictSql(sql`${pariwarId}::uuid`, sql`nl_d.deceased_member_id`)} AS district,
             (SELECT json_agg(json_build_object('step_id', s.step_id, 'investigation_id', s.investigation_id, 'claim_case_id', s.claim_case_id, 'step', s.step,
                       'version_id', s.nominee_version_id, 'root_id', s.nominee_root_version_id, 'finding_id', s.finding_id, 'actor_id', s.actor_id, 'acted_at', s.acted_at)
                       ORDER BY s.acted_at, s.step_id)
                FROM claim_nominee_investigation_steps s
               WHERE s.pariwar_id = ${pariwarId} AND s.deceased_member_id = nl_d.deceased_member_id) AS steps,
             (SELECT json_agg(json_build_object('id', p.succession_claim_id, 'status', p.status, 'yields_to_id', p.yields_to_id,
                       'recorded_at', p.recorded_at, 'decided_at', p.decided_at) ORDER BY p.recorded_at)
                FROM claim_succession_claims p
               WHERE p.pariwar_id = ${pariwarId} AND p.claim_case_id = nl_c.claim_case_id) AS people
        FROM (SELECT r.deceased_member_id, min(r.acted_at) AS first_at
                FROM claim_nominee_investigation_steps r
               WHERE r.pariwar_id = ${pariwarId} AND r.step = 'raised'
                 AND EXISTS (SELECT 1 FROM claims o WHERE o.pariwar_id = ${pariwarId} AND o.deceased_member_id = r.deceased_member_id
                               AND o.current_state NOT IN ('denied', 'closed', 'approved', 'settled'))
               GROUP BY r.deceased_member_id
               ORDER BY min(r.acted_at), r.deceased_member_id
               LIMIT ${deathsCap + 1}) nl_d
        JOIN claims nl_c ON nl_c.pariwar_id = ${pariwarId} AND nl_c.deceased_member_id = nl_d.deceased_member_id
                        AND nl_c.current_state NOT IN ('denied', 'closed', 'approved', 'settled')
       ORDER BY nl_d.first_at, nl_d.deceased_member_id, nl_c.created_at DESC, nl_c.claim_case_id
    `)
  ).rows ?? [];
  const deaths = new Map<string, typeof rows>();
  for (const r of rows) deaths.set(r.deceased_member_id, [...(deaths.get(r.deceased_member_id) ?? []), r]);
  const truncated = deaths.size > deathsCap;
  const items: NomineeWorkItem[] = [];
  for (const openClaims of [...deaths.values()].slice(0, deathsCap)) {
    const newest = openClaims[0]!;
    const facts: NomineeStepFact[] = newest.steps.map((s) => ({
      stepId: s.step_id, investigationId: s.investigation_id, claimCaseId: s.claim_case_id, step: s.step, nomineeVersionId: s.version_id,
      rootVersionId: s.root_id, findingId: s.finding_id, actorId: s.actor_id, actedAt: new Date(s.acted_at),
    }));
    const investigations = foldNomineeInvestigations(facts, new Date(newest.clock));
    const item = (c: (typeof rows)[number], over: Pick<NomineeWorkItem, 'kind' | 'since'> & Partial<NomineeWorkItem>): NomineeWorkItem => ({
      claimCaseId: c.claim_case_id as ClaimId,
      deceasedMemberId: c.deceased_member_id as MemberId,
      claimState: c.current_state,
      district: c.district,
      investigationId: null,
      rootVersionId: null,
      investigation: null,
      successionClaimId: null,
      ...over,
    });
    for (const inv of investigations) {
      // The investigation's own claim when it is still open — where its story is — else the newest open claim of the death.
      const on = openClaims.find((c) => c.claim_case_id === inv.claimCaseId) ?? newest;
      const base = { investigationId: inv.investigationId, investigation: inv };
      if (inv.outcome === 'open') items.push(item(on, { ...base, kind: 'decide', since: inv.raisedAt, rootVersionId: inv.raisedRootVersionId }));
      if (!inv.live) continue;
      for (const p of inv.people) {
        const last = Math.max(...inv.steps.filter((s) => s.rootVersionId === p.rootVersionId).map((s) => s.actedAt.getTime()));
        if (p.review === 'not_told') items.push(item(on, { ...base, kind: 'tell', since: new Date(last), rootVersionId: p.rootVersionId }));
        if (p.review === 'asked') items.push(item(on, { ...base, kind: 'review', since: new Date(last), rootVersionId: p.rootVersionId }));
      }
    }
    const stillReviewing = investigations.some((i) => i.outcome === 'open' || (i.live && i.people.some((p) => ['not_told', 'may_ask', 'asked'].includes(p.review))));
    if (!investigations.some((i) => i.live)) continue;
    // A claim's OWN declaration decides the rest — one read per open claim of a death that carries a live finding (rare by nature).
    for (const c of openClaims) {
      const d = await getEffectiveNomineeDeclaration(db, pariwarId, c.claim_case_id as ClaimId);
      const foundAt = new Date(Math.max(...facts.filter((f) => f.step === 'found_took_part').map((f) => f.actedAt.getTime())));
      if (d.status === 'person_unconfirmed') {
        for (const p of d.standing) {
          for (const findingId of p.unansweredFindingIds) {
            const inv = investigations.find((i) => i.findingId === findingId);
            if (inv) items.push(item(c, { kind: 'identify', since: foundAt, investigationId: inv.investigationId, investigation: inv, rootVersionId: p.rootVersionId }));
          }
        }
      }
      if (d.emptiedBy !== 'disqualification') continue;
      const people = c.people ?? [];
      // ⭐ The live yes, and ⛔ a void one: the accessor names it. Somebody must be able to take it back until the cycle commit.
      const agreed = d.successionClaimId === null ? undefined : people.find((p) => p.id === d.successionClaimId);
      if (agreed) items.push(item(c, { kind: 'authorised', since: new Date(agreed.decided_at ?? agreed.recorded_at), successionClaimId: agreed.id }));
      // Somebody who gave way to a person still standing, who has ⛔ since given way themselves, has ⛔ nothing for a trustee to decide.
      const standing = new Set(people.filter((p) => p.status === 'recorded' || p.id === d.successionClaimId).map((p) => p.id));
      const gaveWay = (p: (typeof people)[number]) => p.yields_to_id !== null && standing.has(p.yields_to_id);
      const waiting = people.filter((p) => p.status === 'recorded' && !(gaveWay(p) && !gaveWay(people.find((x) => x.id === p.yields_to_id)!)));
      if (d.status === 'empty' && waiting.length === 0 && !stillReviewing) items.push(item(c, { kind: 'find_successor', since: foundAt }));
      for (const p of waiting) items.push(item(c, { kind: 'authorise', since: new Date(p.recorded_at), successionClaimId: p.id }));
    }
  }
  const refused = await listRefusedIdentifyWork(db, pariwarId, caps.refused ?? NOMINEE_WORK_REFUSED_CAP);
  return { items: [...items, ...refused.items].sort((a, b) => a.since.getTime() - b.since.getTime()), truncated: truncated || refused.truncated };
}

/**
 * Does the VIEWER hold a trustee's OFFICE at this Pariwar — the predicate the review's and the authorisation's writers refuse on (a derived
 * `super_admin` holds the keys and ⛔ the office), so a screen never offers an act its own writer refuses.
 */
export const isTrusteePanelMember = (db: Db, actorId: string, pariwarId: PariwarId): Promise<boolean> => holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel');
