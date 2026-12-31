// Shared fixtures of Story 6.22c's specs: a claim in review whose nominees are declared, versioned and DETERMINED through the real writers.
// ⛔ `forceClaimState`: every claim here has the events that brought it where it is.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';

import {
  adjudicateClaim,
  answerNomineePerson,
  decideNomineeReview,
  getEffectiveNomineeDeclaration,
  raiseNomineeDoubt,
  recordNomineeDisqualificationFinding,
  recordNomineeFinding,
  recordNomineeReviewAsked,
  recordNomineeTold,
  writeClaimContact,
  type RaiseNomineeDoubtInput,
  type RecordNomineeDisqualificationInput,
  type StandingNominee,
} from '../../../src/claim/index.js';
import { bindScopedDb } from '../../../src/db.js';
import {
  claimId as toClaimId,
  claimNomineeFindingId,
  claimNomineeInvestigationStepId,
  type ClaimId,
  type PariwarId,
} from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { listNomineeDeclarationVersions } from '../../../src/nominee/declaration-history.js';
import { getTx } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, driveClaimTo, enterAppScope, seedClaimContact, seedNomineeDeclaration, seedNomineeDetermination, seedRoleGrant } from '../_helpers.js';

export const PID = PARIWAR_A as PariwarId;
export type Client = pg.PoolClient;

/** A certificate date after the first declaration and before any declared at {@link LATER}. */
export const DIED = '2026-03-10';
export const LATER = new Date('2026-04-01T06:00:00.000Z');

/** A member with 1 or 2 nominees and a claim in `verifier_review`, its declaration determined ("no discards"). */
export async function determinedClaim(nominees: 1 | 2 = 2, opts: { mid?: string; determine?: boolean } = {}) {
  const { client, tx } = getTx();
  await enterAppScope(client, PID);
  const mid = opts.mid ?? randomUUID();
  if (opts.mid === undefined) await seedNomineeDeclaration(tx, PID, mid, { nominees: nominees === 1 ? [{}] : [{}, {}] });
  const cid = toClaimId(randomUUID());
  await driveClaimTo(client, PID, cid, mid, 'verifier_review');
  if (opts.determine !== false) await seedNomineeDetermination(client, PID, cid);
  return { client, tx, cid, mid };
}

/** The versions of the member, by `rank:version_no`. */
export async function versionsOf(mid: string): Promise<Map<string, string>> {
  const rows = await listNomineeDeclarationVersions(getTx().tx, PID, mid as never);
  return new Map(rows.map((v) => [`${v.rank}:${v.versionNo}`, v.versionId as string]));
}

export const declarationOf = (cid: ClaimId) => getEffectiveNomineeDeclaration(getTx().tx, PID, cid);

/** `[rank, declaredRank, splitPct]` of every effective entry. */
export const shares = async (cid: ClaimId) => (await declarationOf(cid)).entries.map((e) => [e.rank, e.declaredRank, e.splitPct]);

export const findingInput = (cid: ClaimId, nomineeVersionId: string, over: Partial<RecordNomineeDisqualificationInput> = {}): RecordNomineeDisqualificationInput => ({
  claimCaseId: cid,
  pariwarId: PID,
  findingId: claimNomineeFindingId(randomUUID()),
  nomineeVersionId,
  actorId: 'd6d6d6d6-0000-4000-8000-000000000002',
  actorDisplay: 'District Admin',
  actor: 'operator',
  ...over,
});

export const disqualify = (client: Client, cid: ClaimId, nomineeVersionId: string, over: Partial<RecordNomineeDisqualificationInput> = {}) =>
  recordNomineeDisqualificationFinding(client, findingInput(cid, nomineeVersionId, over));

export async function eventsOf(client: Client, cid: string, type?: string) {
  const { rows } = await client.query<{ t: string; p: Record<string, unknown>; v: string }>(
    'SELECT event_type AS t, payload AS p, event_version AS v FROM events_log WHERE stream_id = $1 ORDER BY event_version',
    [cid],
  );
  return rows.map((r) => ({ type: r.t, payload: r.p, version: Number(r.v) })).filter((e) => type === undefined || e.type === type);
}

export async function stateOf(client: Client, cid: string): Promise<string | undefined> {
  const { rows } = await client.query<{ s: string }>('SELECT current_state AS s FROM claims WHERE claim_case_id = $1', [cid]);
  return rows[0]?.s;
}

/** The refusal's reason, or what came instead. */
export async function reasonOf(promise: Promise<unknown>): Promise<string> {
  const err = await promise.then(
    (v) => `resolved: ${JSON.stringify(v)}`,
    (e: unknown) => e,
  );
  return typeof err === 'string' ? err : ((err as { reason?: string }).reason ?? `not a refusal: ${String(err)}`);
}

// ── The investigation's acts, through the real writers ──────────────────────────────────────────────

export const RAISER = 'a6a6a6a6-0000-4000-8000-00000000c101';
export const FINDER = 'd6d6d6d6-0000-4000-8000-00000000c102';
export const HELPLINE = 'a6a6a6a6-0000-4000-8000-00000000c103';

export interface On {
  readonly client: Client;
  readonly cid: ClaimId;
  readonly pid?: PariwarId;
}
const act = (on: On, actorId: string) => ({
  claimCaseId: on.cid,
  pariwarId: on.pid ?? PID,
  stepId: claimNomineeInvestigationStepId(randomUUID()),
  actorId,
  actorDisplay: 'Staff Member',
  actor: 'operator' as const,
});

/** The standing nominee declared at `rank` on this claim. */
export async function standingAt(on: On, rank: 1 | 2): Promise<StandingNominee> {
  const d = await getEffectiveNomineeDeclaration(bindScopedDb(on.client), on.pid ?? PID, on.cid);
  const p = d.standing.find((x) => x.declaredRank === rank);
  if (!p) throw new Error(`nobody stands at rank ${rank} (${d.status})`);
  return p;
}

export const raise = async (on: On, rank: 1 | 2 = 1, over: Partial<RaiseNomineeDoubtInput> = {}) =>
  raiseNomineeDoubt(on.client, {
    ...act(on, RAISER),
    noteCiphertext: 'enc:v1:raise-note',
    nomineeVersionId: over.nomineeVersionId ?? (await standingAt(on, rank)).versionId,
    ...over,
  });

export const found = (on: On, investigationId: string, outcome: 'took_part' | 'not_took_part' = 'took_part', over: Record<string, unknown> = {}) =>
  recordNomineeFinding(on.client, {
    ...act(on, FINDER),
    investigationId,
    noteCiphertext: 'enc:v1:finding-note',
    ...(outcome === 'took_part'
      ? { outcome, findingId: claimNomineeFindingId(randomUUID()), toldReasonCiphertext: 'enc:v1:told-reason' }
      : { outcome }),
    ...over,
  } as never);

export const answer = (on: On, investigationId: string, nomineeVersionId: string, a: 'same_person' | 'different_person', over: Record<string, unknown> = {}) =>
  answerNomineePerson(on.client, { ...act(on, FINDER), investigationId, nomineeVersionId, answer: a, noteCiphertext: 'enc:v1:who', ...over } as never);

export const told = (on: On, investigationId: string, rootVersionId: string, over: Record<string, unknown> = {}) =>
  recordNomineeTold(on.client, { ...act(on, HELPLINE), investigationId, rootVersionId, ...over } as never);

export const asked = (on: On, investigationId: string, rootVersionId: string, over: Record<string, unknown> = {}) =>
  recordNomineeReviewAsked(on.client, { ...act(on, HELPLINE), investigationId, rootVersionId, ...over } as never);

export const review = (on: On, investigationId: string, rootVersionId: string, decision: 'upheld' | 'set_aside', trustee: string, over: Record<string, unknown> = {}) =>
  decideNomineeReview(on.client, { ...act(on, trustee), investigationId, rootVersionId, decision, noteCiphertext: 'enc:v1:review-note', ...over } as never);

/** A `trustee_panel` grant AT the Pariwar, seeded as the superuser. Returns the user id. */
export async function seedTrustee(client: Client, pid: string = PID): Promise<string> {
  await client.query('RESET ROLE');
  const id = await seedRoleGrant(bindScopedDb(client), pid, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: pid });
  await enterAppScope(client, pid);
  return id;
}

/** "Told" `daysAgo` days ago — a raw row: the writer stamps the DB's own clock, and the table refuses to be re-dated. */
export async function toldDaysAgo(on: On, investigationId: string, rootVersionId: string, daysAgo: number): Promise<void> {
  await on.client.query(
    `INSERT INTO claim_nominee_investigation_steps
       (step_id, investigation_id, claim_case_id, pariwar_id, deceased_member_id, nominee_version_id, nominee_root_version_id, step, actor_id, actor_display, acted_at)
     SELECT gen_random_uuid(), r.investigation_id, r.claim_case_id, r.pariwar_id, r.deceased_member_id, $2, $2, 'nominee_told', $3, 'Helpline', now() - make_interval(days => $4)
       FROM claim_nominee_investigation_steps r WHERE r.step_id = $1`,
    [investigationId, rootVersionId, HELPLINE, daysAgo],
  );
}

/** Raise, find, and let the 15 days pass: the finding STANDS and nothing waits. */
export async function foundAndOver(on: On, rank: 1 | 2 = 1) {
  const r = await raise(on, rank);
  const f = await found(on, r.investigationId);
  await toldDaysAgo(on, r.investigationId, r.rootVersionId, 16);
  return { investigationId: r.investigationId, root: r.rootVersionId, findingId: f.findingId!, moved: f.movedBackClaimIds };
}

/**
 * Two nominees declared, then declared AGAIN; the LATER first entry (`1:2`) is found; a redetermination then leaves the EARLIER entries standing, so
 * ⛔ human has said whether `one` (`1:1`) or `two` (`2:1`) is the person found.
 */
export async function unconfirmedClaim() {
  const c = await determinedClaim(2, { determine: false });
  await seedNomineeDeclaration(getTx().tx, PID, c.mid, { nominees: [{}, {}], declaredAt: LATER });
  await seedNomineeDetermination(c.client, PID, c.cid);
  const r = await raise(c);
  const f = await found(c, r.investigationId);
  await earlierEntriesStand(c);
  const v = await versionsOf(c.mid);
  return { ...c, inv: r.investigationId, findingId: f.findingId!, found: v.get('1:2')!, one: v.get('1:1')!, two: v.get('2:1')! };
}

/** Determine the claim again: every FIRST version stands, everything declared later is discarded. */
export async function earlierEntriesStand(on: { readonly client: Client; readonly cid: ClaimId; readonly mid: string }): Promise<void> {
  await seedNomineeDetermination(on.client, PID, on.cid, {
    certificateDate: DIED,
    marks: [...(await versionsOf(on.mid))].map(([k, id]) => ({ versionId: id, mark: k.endsWith(':1') ? ('stands' as const) : ('discarded' as const) })),
  });
}

/** The REAL District Admin's refusal: a finding holds up approvals, ⛔ this. */
export const refuse = (on: On) =>
  adjudicateClaim(on.client, {
    claimCaseId: on.cid, pariwarId: on.pid ?? PID, outcome: 'denied', reasonCode: 'concealment_flag_uphold' as never, rationaleCiphertext: 'enc:v1:why',
    actorId: 'd6d6d6d6-0000-4000-8000-00000000c104', actorDisplay: 'District Admin', actor: 'operator',
  });

/** The claim's contact record, its claimant the nominee entry `versionId`. */
export async function claimantIs(on: On, versionId: string): Promise<void> {
  await seedClaimContact(on.client, on.pid ?? PID, on.cid);
  const done = await on.client.query('UPDATE claim_contacts SET claimant_nominee_version_id = $2 WHERE claim_case_id = $1', [on.cid, versionId]);
  if (done.rowCount !== 1) throw new Error('no contact record');
}

export const stepsOf = async (client: Client, mid: string) =>
  (
    await client.query<{ step: string }>(
      'SELECT step FROM claim_nominee_investigation_steps WHERE deceased_member_id = $1 ORDER BY acted_at, step',
      [mid],
    )
  ).rows.map((r) => r.step);

/**
 * AC7 — "the helpline is asked to record the claimant again": the stored claimant was the person found. Through the REAL writer, in whatever
 * state the claim is in — so a claim taken back from the final vote is shown to have a way on (N8).
 */
export async function claimantIsTheSurvivor(on: On): Promise<void> {
  const db = bindScopedDb(on.client);
  const pid = on.pid ?? PID;
  const survivor = (await getEffectiveNomineeDeclaration(db, pid, on.cid)).entries[0]!;
  await writeClaimContact(db, {
    surface: 'helpline',
    pariwarId: pid,
    claimCaseId: on.cid,
    actorId: HELPLINE,
    locale: 'hi',
    rows: [],
    claimantNomineeVersionId: survivor.versionId,
    agreed: true,
    crypto: { encrypt: async (p) => `enc:v1:${p}`, decrypt: async (c) => c.replace('enc:v1:', '') },
    recordAgreement: async (deceased) => {
      const [row] = await db
        .insert(schema.consentRecords)
        .values({
          subjectId: deceased,
          pariwarId: pid,
          consentType: 'claim_contact_agreement',
          consentArtifactRef: on.cid,
          grantedViaActor: 'staff_assisted',
          consentPayload: { checkboxTextShown: 'fixture', locale: 'hi' },
          grantedAt: new Date(),
        })
        .returning({ consentId: schema.consentRecords.consentId });
      return row!.consentId;
    },
  });
}
