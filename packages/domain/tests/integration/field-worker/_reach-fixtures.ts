// Story 13.6a — fixtures for the reach-check specs: a person who used a worker's code, in the few states the rules ask about, and an ask in the
// past. Written as the OWNER; callers then enter `twt_app` (`enterAppScope`). Instants are RELATIVE to the DB clock (⛔ a JS clock).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';

export interface ReachPerson {
  readonly memberId: string;
  readonly attributionId: string;
}

export interface ReachPersonOptions {
  /** Submit, this long ago (an interval text). `null` ⇒ not joined. Default 5 days. */
  readonly joinedAgo?: string | null;
  /** ⛔ KYC row ⇒ no name. */
  readonly noName?: boolean;
  readonly district?: string;
}

export async function reachPerson(client: pg.PoolClient, p: string, code: string, o: ReachPersonOptions = {}): Promise<ReachPerson> {
  const memberId = randomUUID();
  const attributionId = randomUUID();
  const joinedAgo = o.joinedAgo === undefined ? '5 days' : o.joinedAgo;
  await client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, 1)`, [memberId, p, joinedAgo === null ? 'pending-fee' : 'lock-in']);
  await client.query(
    `INSERT INTO member_attribution (attribution_id, member_id, pariwar_id, attribution_source, captured_at) VALUES ($1, $2, $3, $4, now() - coalesce($5, '5 days')::interval)`,
    [attributionId, memberId, p, code, joinedAgo],
  );
  if (o.noName !== true) {
    await client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
         VALUES ($1, $2, $3, 'enc:v1:dob', 'self_declared', 'manual', false)`,
      [memberId, p, `enc:v1:name-${memberId}`],
    );
  }
  if (joinedAgo !== null) {
    await client.query(
      `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id, occurred_at)
         VALUES ($1, 'member.joining_submitted', '{"from_state":"pending-fee","to_state":"lock-in"}', 1, $2, now() - $3::interval)`,
      [memberId, p, joinedAgo],
    );
  }
  if (o.district !== undefined) {
    await client.query(`INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)`, [memberId, p, o.district]);
  }
  return { memberId, attributionId };
}

/** The Trust removed this person: their latest moderation action is a terminate. */
export async function removeByTrust(client: pg.PoolClient, p: string, memberId: string): Promise<void> {
  await client.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'member.moderation.terminated', '{}', 50, $2)`, [memberId, p]);
}

/** Erased, as the projector leaves it: the state and the KYC sentinel. */
export async function erasePerson(client: pg.PoolClient, memberId: string): Promise<void> {
  await client.query(`SET LOCAL app.member_state_writer = 'on'`);
  await client.query(`UPDATE members SET state = 'anonymized', state_event_version = state_event_version + 1 WHERE member_id = $1`, [memberId]);
  await client.query(`SET LOCAL app.member_state_writer = 'off'`);
  await client.query(`UPDATE member_kyc_profiles SET name_ciphertext = 'enc:v1:sentinel' WHERE member_id = $1`, [memberId]);
}

/** The person has left the Trust, as the projector leaves it. */
export async function withdrawPerson(client: pg.PoolClient, memberId: string): Promise<void> {
  await client.query(`SET LOCAL app.member_state_writer = 'on'`);
  await client.query(`UPDATE members SET state = 'withdrawn', state_event_version = state_event_version + 1 WHERE member_id = $1`, [memberId]);
  await client.query(`SET LOCAL app.member_state_writer = 'off'`);
}

/** A death reported and standing: a claim naming the person. */
export async function reportDeath(client: pg.PoolClient, p: string, memberId: string): Promise<string> {
  const claimId = randomUUID();
  await client.query(`SET LOCAL app.claim_state_writer = 'on'`);
  await client.query(
    `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version) VALUES ($1, $2, $3, '{member_app}', 'intake_pending', 1)`,
    [claimId, p, memberId],
  );
  await client.query(`SET LOCAL app.claim_state_writer = 'off'`);
  return claimId;
}

/** An OPEN check asked `ago` (an interval text; the guard admits a past ask, never a future one). */
export async function openCheck(client: pg.PoolClient, p: string, workerId: string, attributionId: string, ago = '1 minute'): Promise<string> {
  const id = randomUUID();
  await client.query(
    `INSERT INTO field_worker_reach_checks (check_id, pariwar_id, field_worker_id, attribution_id, asked_at) VALUES ($1, $2, $3, $4, clock_timestamp() - $5::interval)`,
    [id, p, workerId, attributionId, ago],
  );
  return id;
}

/** Everything a check must never change (AC9 (a)) — one digest of the rows and every event of the Pariwar. */
export async function digestOf(client: pg.PoolClient, p: string): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const t of ['members', 'member_attribution', 'field_workers', 'field_worker_attribution_codes', 'member_kyc_profiles', 'events_log']) {
    const r = await client.query<{ d: string }>(`SELECT count(*)::text || ':' || coalesce(md5(string_agg(x::text, '|' ORDER BY x::text)), '') AS d FROM ${t} x WHERE x.pariwar_id = $1`, [p]);
    out[t] = r.rows[0]!.d;
  }
  return out;
}
