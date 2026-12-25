// The READS of a nominee's investigation: one claim's (the console, the helpline, the trustee's page) and the three work-lists (Story 6.22c;
// AC9; N8 — every state a claim is put in is on somebody's list). Ciphertext AS STORED; the API decrypts, or withholds, per reader.

import { holdsPariwarRole } from '../rbac-grants/holds-pariwar-role.js';
import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { ClaimId, MemberId, PariwarId } from '../ids/index.js';
import type { NomineeInvestigationStep } from '../schema/claim_nominee_investigation_steps.js';
import { latestPostingDistrictSql } from './fraud-flag-approval.js';
import { getEffectiveNomineeDeclaration } from './nominee-effective.js';
import { type NomineeInvestigation, type NomineeStepFact, foldNomineeInvestigations } from './nominee-finding-approval.js';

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
  /** The same: somebody stands whom nobody has told apart from the person found. */
  | 'identify'
  /** The helpline: the person found has ⛔ been told, and three calls have ⛔ failed. */
  | 'tell'
  /** A Trustee Panel member: a review was asked for. */
  | 'review'
  /** The helpline: nobody is left to pay, the days are over, and nobody has come forward. */
  | 'find_successor'
  /** A Trustee Panel member: somebody recorded waits for an answer. */
  | 'authorise';

export interface NomineeWorkItem {
  readonly kind: NomineeWorkItemKind;
  /** The claim to open — an OPEN claim of the death; the investigation may have been raised on another. */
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
 * ⭐ AC9 / N8 — everything about a nominee, or a person who proves succession, that waits for a human in this Pariwar, oldest first. A death
 * whose every claim is denied, closed, approved or settled is ⛔ here (DL16 (1): one open claim keeps it, whichever the doubt was raised on).
 */
export async function listNomineeWork(db: Db, pariwarId: PariwarId): Promise<{ readonly items: readonly NomineeWorkItem[]; readonly truncated: boolean }> {
  const rows = (
    await db.execute<{
      deceased_member_id: string; claim_case_id: string; current_state: string; district: string | null; clock: string | Date;
      steps: { step_id: string; investigation_id: string; claim_case_id: string; step: NomineeInvestigationStep; version_id: string; root_id: string; finding_id: string | null; actor_id: string; acted_at: string }[];
      people: { id: string; status: string; recorded_at: string }[] | null;
    }>(sql`
      SELECT nl_d.deceased_member_id, nl_c.claim_case_id, nl_c.current_state::text AS current_state, clock_timestamp() AS clock,
             ${latestPostingDistrictSql(sql`${pariwarId}::uuid`, sql`nl_d.deceased_member_id`)} AS district,
             (SELECT json_agg(json_build_object('step_id', s.step_id, 'investigation_id', s.investigation_id, 'claim_case_id', s.claim_case_id, 'step', s.step,
                       'version_id', s.nominee_version_id, 'root_id', s.nominee_root_version_id, 'finding_id', s.finding_id, 'actor_id', s.actor_id, 'acted_at', s.acted_at)
                       ORDER BY s.acted_at, s.step_id)
                FROM claim_nominee_investigation_steps s
               WHERE s.pariwar_id = ${pariwarId} AND s.deceased_member_id = nl_d.deceased_member_id) AS steps,
             (SELECT json_agg(json_build_object('id', p.succession_claim_id, 'status', p.status, 'recorded_at', p.recorded_at) ORDER BY p.recorded_at)
                FROM claim_succession_claims p
               WHERE p.pariwar_id = ${pariwarId} AND p.claim_case_id = nl_c.claim_case_id) AS people
        FROM (SELECT r.deceased_member_id, min(r.acted_at) AS first_at
                FROM claim_nominee_investigation_steps r
               WHERE r.pariwar_id = ${pariwarId} AND r.step = 'raised'
                 AND EXISTS (SELECT 1 FROM claims o WHERE o.pariwar_id = ${pariwarId} AND o.deceased_member_id = r.deceased_member_id
                               AND o.current_state NOT IN ('denied', 'closed', 'approved', 'settled'))
               GROUP BY r.deceased_member_id
               ORDER BY min(r.acted_at), r.deceased_member_id
               LIMIT ${NOMINEE_WORK_DEATHS_CAP + 1}) nl_d
        JOIN claims nl_c ON nl_c.pariwar_id = ${pariwarId} AND nl_c.deceased_member_id = nl_d.deceased_member_id
                        AND nl_c.current_state NOT IN ('denied', 'closed', 'approved', 'settled')
       ORDER BY nl_d.first_at, nl_d.deceased_member_id, nl_c.created_at DESC, nl_c.claim_case_id
    `)
  ).rows ?? [];
  const deaths = new Map<string, typeof rows>();
  for (const r of rows) deaths.set(r.deceased_member_id, [...(deaths.get(r.deceased_member_id) ?? []), r]);
  const truncated = deaths.size > NOMINEE_WORK_DEATHS_CAP;
  const items: NomineeWorkItem[] = [];
  for (const openClaims of [...deaths.values()].slice(0, NOMINEE_WORK_DEATHS_CAP)) {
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
      const waiting = (c.people ?? []).filter((p) => p.status === 'recorded');
      if (d.status === 'empty' && waiting.length === 0 && !stillReviewing) items.push(item(c, { kind: 'find_successor', since: foundAt }));
      for (const p of waiting) items.push(item(c, { kind: 'authorise', since: new Date(p.recorded_at), successionClaimId: p.id }));
    }
  }
  return { items: items.sort((a, b) => a.since.getTime() - b.since.getTime()), truncated };
}

/**
 * Does the VIEWER hold a trustee's OFFICE at this Pariwar — the predicate the review's and the authorisation's writers refuse on (a derived
 * `super_admin` holds the keys and ⛔ the office), so a screen never offers an act its own writer refuses.
 */
export const isTrusteePanelMember = (db: Db, actorId: string, pariwarId: PariwarId): Promise<boolean> => holdsPariwarRole(db, actorId, pariwarId, 'trustee_panel');
