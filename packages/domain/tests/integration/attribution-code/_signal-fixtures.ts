// Story 13.6 (Task 2.4) — fixtures for the pattern specs: a worker moved to a state through the guarded projection columns, a person who
// typed a code at an instant RELATIVE to the transaction's `now()` (TR11 — the DB clock, ⛔ a JS clock), optionally identity-checked or
// erased. Rows are written as the OWNER (the jobs login's posture); callers set the Pariwar scope with `ownerScope` (⛔ `enterAppScope`,
// which also switches to `twt_app`). Lives under `tests/` — ⛔ `src/test-utils/`, which the state-invariant gate scans.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';

import type { FieldWorkerId } from '../../../src/ids/index.js';
import { seedCode, seedFieldWorker } from './_fixtures.js';

export type SweptState = 'pending_kyc' | 'active' | 'suspended_under_review' | 'suspended_at_worker_request' | 'terminated';

/** The OWNER posture the jobs login has (BYPASSRLS), scoped to `p` — `app.pariwar_id` only, ⛔ a role switch. */
export async function ownerScope(client: pg.PoolClient, p: string): Promise<void> {
  await client.query('RESET ROLE');
  await client.query(`SELECT set_config('app.pariwar_id', $1, true)`, [p]);
}

/** Move a seeded (`pending_kyc`) worker to `state` through the guarded projection columns (the schema-trigger spec's steps). */
export async function moveWorkerTo(client: pg.PoolClient, id: string, state: SweptState): Promise<void> {
  if (state === 'pending_kyc') return;
  const step = async (sets: string): Promise<void> => {
    await client.query("SET LOCAL app.field_worker_state_writer = 'on'");
    await client.query(`UPDATE field_workers SET ${sets} WHERE field_worker_id = $1`, [id]);
    await client.query("SET LOCAL app.field_worker_state_writer = 'off'");
  };
  await step("kyc_status = 'completed', state_event_version = 2");
  await step("current_state = 'active', state_event_version = 3, approved_by_display = 'Seed Approver'");
  if (state === 'suspended_under_review') await step("current_state = 'suspended', state_reason_code = 'under_review', state_event_version = 4");
  if (state === 'suspended_at_worker_request') await step("current_state = 'suspended', state_reason_code = 'at_worker_request', state_event_version = 4");
  if (state === 'terminated') await step("current_state = 'terminated', state_reason_code = 'inactive', ended_on = (now() AT TIME ZONE 'Asia/Kolkata')::date, state_event_version = 4");
}

/** A worker in `p` (district `district`) in `state`, holding `code` since `allocatedAgo` (an interval text, default a year). */
export async function workerWithCode(
  client: pg.PoolClient,
  p: string,
  code: string,
  o: { state?: SweptState; district?: string; allocatedAgo?: string } = {},
): Promise<FieldWorkerId> {
  const w = await seedFieldWorker(client, p, { district: o.district ?? 'Patna' });
  const at = (await client.query<{ t: string }>(`SELECT (now() - $1::interval)::text AS t`, [o.allocatedAgo ?? '365 days'])).rows[0]!.t;
  await seedCode(client, p, code, { fieldWorkerId: w, allocatedAt: at });
  await moveWorkerTo(client, w, o.state ?? 'active');
  return w;
}

/**
 * `n` people who typed `code` in `p`, each `ago` before the transaction's `now()` (an interval text — `'2 hours'`, `'40 days'`). `checked`
 * of them carry an `aadhaar_kyc` KYC row (identity checked); `erased` of the rest are erased BEFORE Submit (13.3b's line filter drops them).
 */
export async function typedCode(
  client: pg.PoolClient,
  p: string,
  code: string,
  n: number,
  ago: string,
  o: { checked?: number; erased?: number } = {},
): Promise<string[]> {
  const members: string[] = [];
  for (let i = 0; i < n; i++) {
    const memberId = randomUUID();
    members.push(memberId);
    await client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'pending-fee', 1)`, [memberId, p]);
    await client.query(
      `INSERT INTO member_attribution (attribution_id, member_id, pariwar_id, attribution_source, captured_at)
         VALUES ($1, $2, $3, $4, now() - $5::interval)`,
      [randomUUID(), memberId, p, code, ago],
    );
    if (i < (o.checked ?? 0)) {
      await client.query(
        `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
           VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'manual', false)`,
        [memberId, p],
      );
    } else if (i < (o.checked ?? 0) + (o.erased ?? 0)) {
      await client.query(`SET LOCAL app.member_state_writer = 'on'`);
      await client.query(`UPDATE members SET state = 'anonymized', state_event_version = 2 WHERE member_id = $1`, [memberId]);
      await client.query(`SET LOCAL app.member_state_writer = 'off'`);
    }
  }
  return members;
}

/** A REVIEWED pattern of `kind` for worker `w`, reviewed `ago` before `now()` (the I7 floor) — written as the owner, triggers off. */
export async function reviewedPattern(client: pg.PoolClient, p: string, w: string, kind: 'many_signups' | 'few_identity_checked', ago: string): Promise<void> {
  const few = kind === 'few_identity_checked';
  await client.query("SET LOCAL session_replication_role = 'replica'");
  await client.query(
    `INSERT INTO field_worker_signals (pariwar_id, field_worker_id, kind, window_from, window_to, observed, checked, threshold_count, threshold_percent,
                                       opened_at, status, reviewed_at, reviewed_by, reviewed_by_display, outcome, note_ciphertext)
       VALUES ($1, $2, $3, now() - interval '100 days', now() - $4::interval - interval '1 hour', 30, $5, 20, $6,
               now() - $4::interval - interval '1 hour', 'reviewed', now() - $4::interval, gen_random_uuid(), 'Seed Reviewer', 'has_reason', 'enc:v1:note')`,
    [p, w, kind, ago, few ? 1 : null, few ? 25 : null],
  );
  await client.query("SET LOCAL session_replication_role = 'origin'");
}

/** An OPEN pattern of `kind` for worker `w` (the owner; the guard admits an open insert). */
export async function openPattern(client: pg.PoolClient, p: string, w: string, kind: 'many_signups' | 'few_identity_checked'): Promise<string> {
  const few = kind === 'few_identity_checked';
  const r = await client.query<{ signal_id: string }>(
    `INSERT INTO field_worker_signals (pariwar_id, field_worker_id, kind, window_from, window_to, observed, checked, threshold_count, threshold_percent)
       VALUES ($1, $2, $3, now() - interval '1 day', now(), 30, $4, 20, $5) RETURNING signal_id`,
    [p, w, kind, few ? 1 : null, few ? 25 : null],
  );
  return r.rows[0]!.signal_id;
}
