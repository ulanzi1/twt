// Shared fixtures of Story 6.22c's specs: a claim in review whose nominees are declared, versioned and DETERMINED through the real writers.
// ⛔ `forceClaimState`: every claim here has the events that brought it where it is.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';

import {
  getEffectiveNomineeDeclaration,
  recordNomineeDisqualificationFinding,
  type RecordNomineeDisqualificationInput,
} from '../../../src/claim/index.js';
import {
  claimId as toClaimId,
  claimNomineeFindingId,
  type ClaimId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { listNomineeDeclarationVersions } from '../../../src/nominee/declaration-history.js';
import { getTx } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, driveClaimTo, enterAppScope, seedNomineeDeclaration, seedNomineeDetermination } from '../_helpers.js';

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
