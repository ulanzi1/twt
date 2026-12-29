// Story 13.9 — the SQL of the one text's outbox (`registration_draft_sms_sends`, 0265), on the 13.1b pattern (`field-worker/code-sms.ts`
// explains the row's life, its two clocks and why at most once). The jobs sweep drives it. What differs:
//   · `claimedDraftStillWaiting` — after the claim the draft is re-read UNDER ITS LOCK and, when it is gone, expired, decided or stopped, the
//     row is settled `skipped_draft_gone` IN THE SAME TRANSACTION. Were the two apart, a worker could start the number again in between
//     (re-opening the stopped row) and the person would never be told. The lock is taken BY ID and the state tested on the locked row: a
//     `WHERE stopped_at IS NULL` would neither lock nor wait for a stopped row that a re-open is changing. Lock order: the outbox row, then the
//     draft (TR8).
//   · ⛔ the worker's state (QE9): a suspended worker's draft stays finishable, so its text still goes.
// PII: ⛔ here. ⛔ `detail` on the wire.

import type pg from 'pg';

import type { PariwarId } from '../ids/index.js';
import {
  REGISTRATION_DRAFT_SMS_DETAIL_PATTERN,
  type RegistrationDraftSmsLocale,
  type RegistrationDraftSmsOutcome,
} from '../schema/registration_draft_sms_sends.js';

type Queryable = Pick<pg.Pool, 'query'> | Pick<pg.PoolClient, 'query'>;

/** The 13.1b clocks, for the same reasons: the lease covers one row's work, the max age ends a long outage, the ceiling bounds a stuck row. */
export const REGISTRATION_DRAFT_SMS_LEASE_MS = 5 * 60_000;
export const REGISTRATION_DRAFT_SMS_MAX_AGE_MS = 24 * 3_600_000;
export const REGISTRATION_DRAFT_SMS_MAX_ATTEMPTS = 10;

const DETAIL = new RegExp(REGISTRATION_DRAFT_SMS_DETAIL_PATTERN);
/** Only what DEFINITELY did not reach the gateway goes back to `due`. */
const RELEASE_DETAIL = /^(config_unavailable:secret_manager|api_unavailable:(kms|audit|db)|rate_limited:[A-Za-z0-9_.-]{1,64})$/;

function assertDetail(detail: string | null): void {
  if (detail !== null && !DETAIL.test(detail)) throw new Error('registration_draft_sms_sends: a detail outside the grammar');
}

export interface ClaimedRegistrationDraftSms {
  readonly sendId: string;
  readonly pariwarId: string;
  readonly draftId: string;
  readonly fieldWorkerId: string;
  readonly attemptCount: number;
}

/**
 * Claim the next due row, or null; one statement, so it commits on its own on a pool.
 *
 * DELIBERATE (checklist family 9): it reads EVERY Pariwar's `due` rows, on the sweep's own BYPASSRLS pool. Rationale and re-examination
 * triggers are `claimNextFieldWorkerCodeSms`'s: a platform-wide job, ids only, and the caller proves `canReadAcrossPariwars` first.
 */
export async function claimNextRegistrationDraftSms(q: Queryable, input: { readonly claimToken: string }): Promise<ClaimedRegistrationDraftSms | null> {
  const { rows } = await q.query<{ send_id: string; pariwar_id: string; draft_id: string; field_worker_id: string; attempt_count: number }>(
    `WITH next AS MATERIALIZED (
       SELECT send_id FROM registration_draft_sms_sends
        WHERE outcome = 'due'
          AND (attempt_count = 0 OR updated_at <= clock_timestamp() - (2 ^ (attempt_count - 1)) * interval '1 minute')
        ORDER BY updated_at, send_id
        FOR UPDATE SKIP LOCKED
        LIMIT 1
     )
     UPDATE registration_draft_sms_sends s
        SET outcome = 'attempting', claim_token = $1, attempt_count = s.attempt_count + 1, updated_at = clock_timestamp()
       FROM next
      WHERE s.send_id = next.send_id
      RETURNING s.send_id, s.pariwar_id, s.draft_id, s.field_worker_id, s.attempt_count`,
    [input.claimToken],
  );
  const r = rows[0];
  return r === undefined
    ? null
    : { sendId: r.send_id, pariwarId: r.pariwar_id, draftId: r.draft_id, fieldWorkerId: r.field_worker_id, attemptCount: r.attempt_count };
}

export type ClaimedDraftReading =
  | { readonly kind: 'waiting'; readonly mobileCiphertext: string; readonly workerNameCiphertext: string | null }
  /** Settled `skipped_draft_gone` by this call. */
  | { readonly kind: 'gone' }
  /** The lease ended this claim meanwhile. */
  | { readonly kind: 'moved_on' };

/**
 * On ONE open transaction of the sweep: lock the outbox row, then the draft; read what the text needs, or settle the row. `field_workers` is
 * read by the three columns 0265 grants the jobs login, ⛔ any other.
 */
export async function claimedDraftStillWaiting(
  client: pg.PoolClient,
  row: { readonly pariwarId: string; readonly sendId: string; readonly draftId: string; readonly fieldWorkerId: string; readonly claimToken: string },
): Promise<ClaimedDraftReading> {
  const held = await client.query(
    `SELECT 1 FROM registration_draft_sms_sends
      WHERE pariwar_id = $1 AND send_id = $2 AND outcome = 'attempting' AND claim_token = $3 FOR UPDATE`,
    [row.pariwarId, row.sendId, row.claimToken],
  );
  if (held.rowCount === 0) return { kind: 'moved_on' };
  // By id alone, so a re-open in flight is waited for and its committed row read (the header).
  const draft = await client.query<{ mobile_ciphertext: string; waiting: boolean }>(
    `SELECT mobile_ciphertext, expires_at > clock_timestamp() AND accepted_at IS NULL AND stopped_at IS NULL AS waiting
       FROM registration_drafts WHERE pariwar_id = $1 AND draft_id = $2 FOR UPDATE`,
    [row.pariwarId, row.draftId],
  );
  const found = draft.rows[0];
  if (found === undefined || !found.waiting) {
    await settleRegistrationDraftSms(client, { ...row, outcome: 'skipped_draft_gone', detail: null });
    return { kind: 'gone' };
  }
  const worker = await client.query<{ name_ciphertext: string }>(
    `SELECT name_ciphertext FROM field_workers WHERE pariwar_id = $1 AND field_worker_id = $2`,
    [row.pariwarId, row.fieldWorkerId],
  );
  return { kind: 'waiting', mobileCiphertext: found.mobile_ciphertext, workerNameCiphertext: worker.rows[0]?.name_ciphertext ?? null };
}

export type RegistrationDraftSmsFinalOutcome = Exclude<RegistrationDraftSmsOutcome, 'due' | 'attempting'>;

/** The compare-and-set `attempting → <final>`. `false`: the row moved on. */
export async function settleRegistrationDraftSms(
  q: Queryable,
  input: {
    readonly pariwarId: string;
    readonly sendId: string;
    readonly claimToken: string;
    readonly outcome: RegistrationDraftSmsFinalOutcome;
    readonly detail: string | null;
    readonly providerMessageId?: string | null;
    readonly locale?: RegistrationDraftSmsLocale | null;
  },
): Promise<boolean> {
  assertDetail(input.detail);
  if (input.outcome === 'accepted' && !input.providerMessageId) throw new Error('settleRegistrationDraftSms: accepted needs the provider request id');
  const { rowCount } = await q.query(
    `UPDATE registration_draft_sms_sends
        SET outcome = $4, detail = $5, provider_message_id = $6, locale = $7, updated_at = clock_timestamp()
      WHERE pariwar_id = $1 AND send_id = $2 AND outcome = 'attempting' AND claim_token = $3`,
    [input.pariwarId, input.sendId, input.claimToken, input.outcome, input.detail, input.providerMessageId ?? null, input.locale ?? null],
  );
  return (rowCount ?? 0) > 0;
}

/** The compare-and-set `attempting → due`, only for a detail that proves the gateway was not reached. */
export async function releaseRegistrationDraftSms(
  q: Queryable,
  input: { readonly pariwarId: string; readonly sendId: string; readonly claimToken: string; readonly detail: string },
): Promise<boolean> {
  assertDetail(input.detail);
  if (!RELEASE_DETAIL.test(input.detail)) throw new Error('releaseRegistrationDraftSms: the detail does not prove the gateway was not reached');
  const { rowCount } = await q.query(
    `UPDATE registration_draft_sms_sends SET outcome = 'due', detail = $4, updated_at = clock_timestamp()
      WHERE pariwar_id = $1 AND send_id = $2 AND outcome = 'attempting' AND claim_token = $3`,
    [input.pariwarId, input.sendId, input.claimToken, input.detail],
  );
  return (rowCount ?? 0) > 0;
}

export interface LapsedRegistrationDraftSms {
  readonly sendId: string;
  readonly pariwarId: string;
  readonly detail: 'exhausted:outcome_unknown' | 'exhausted:expired';
}

/** Every tick, first: a crashed claim past its lease, and a due row past the max age. DELIBERATE cross-Pariwar, as the claim. */
export async function lapseRegistrationDraftSms(
  q: Queryable,
  opts: { readonly leaseMs?: number; readonly maxAgeMs?: number } = {},
): Promise<LapsedRegistrationDraftSms[]> {
  const { rows } = await q.query<{ send_id: string; pariwar_id: string; detail: LapsedRegistrationDraftSms['detail'] }>(
    `UPDATE registration_draft_sms_sends
        SET outcome = 'error',
            detail = CASE outcome WHEN 'attempting' THEN 'exhausted:outcome_unknown' ELSE 'exhausted:expired' END,
            updated_at = clock_timestamp()
      WHERE (outcome = 'attempting' AND updated_at < clock_timestamp() - ($1::bigint * interval '1 millisecond'))
         OR (outcome = 'due' AND created_at < clock_timestamp() - ($2::bigint * interval '1 millisecond'))
      RETURNING send_id, pariwar_id, detail`,
    [opts.leaseMs ?? REGISTRATION_DRAFT_SMS_LEASE_MS, opts.maxAgeMs ?? REGISTRATION_DRAFT_SMS_MAX_AGE_MS],
  );
  return rows.map((r) => ({ sendId: r.send_id, pariwarId: r.pariwar_id, detail: r.detail }));
}

/** Record the text as due, on the starting transaction. The four columns 0265 grants `twt_app`. */
export async function enqueueRegistrationDraftSms(
  client: pg.PoolClient,
  input: { readonly pariwarId: PariwarId; readonly draftId: string; readonly fieldWorkerId: string; readonly startedAuditId: string },
): Promise<void> {
  await client.query(
    `INSERT INTO registration_draft_sms_sends (pariwar_id, draft_id, field_worker_id, started_audit_id) VALUES ($1, $2, $3, $4)`,
    [input.pariwarId, input.draftId, input.fieldWorkerId, input.startedAuditId],
  );
}
