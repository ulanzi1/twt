// Shared fixtures of Story 13.9's live specs. A draft is made by the REAL writer, with values sealed by the REAL class (AI-11b-1): a test that
// encrypts its own fixture passes while production cannot read a row.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';

import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import {
  fieldWorkerId as toWorkerId,
  type FieldWorkerId,
  memberId as toMemberId,
  type MemberId,
  type PariwarId,
  registrationDraftId as toDraftId,
  type RegistrationDraftId,
  registrationDraftPhotoId as toPhotoId,
  type RegistrationDraftPhotoId,
} from '../../../src/ids/index.js';
import * as drafts from '../../../src/registration-draft/index.js';
import type { IdentityDocumentKind } from '../../../src/schema/member_identity_documents.js';
import { guardedUpdate, seedFieldWorker } from '../field-worker/_fixtures.js';

export const crypto: drafts.RegistrationDraftCryptoDeps = {
  kms: createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) }),
  kekRef: { resourceName: 'fake:kek' },
};

/** Run as the table owner, whatever role the caller is in, then go back. */
export async function asOwner<T>(client: pg.PoolClient, fn: () => Promise<T>): Promise<T> {
  const { rows } = await client.query<{ u: string }>('SELECT current_user AS u');
  const role = rows[0]!.u;
  await client.query('RESET ROLE');
  const out = await fn();
  // ⛔ `finally`: after a failed statement this would fail too and hide the real error. A rollback to a savepoint restores the role itself.
  if (role === 'twt_app') await client.query('SET LOCAL ROLE twt_app');
  return out;
}

const WORKER_IS = {
  pending_kyc: '',
  active: `current_state = 'active', kyc_status = 'completed', approved_by_display = 'Seed Admin'`,
  suspended: `current_state = 'suspended', kyc_status = 'completed', approved_by_display = 'Seed Admin', state_reason_code = 'under_review'`,
  terminated: `current_state = 'terminated', kyc_status = 'completed', approved_by_display = 'Seed Admin', state_reason_code = 'inactive', ended_on = CURRENT_DATE`,
} as const;

export async function activeWorker(client: pg.PoolClient, pariwarId: PariwarId, opts: { district?: string; state?: keyof typeof WORKER_IS } = {}): Promise<FieldWorkerId> {
  const id = await seedFieldWorker(client, pariwarId, { ...(opts.district === undefined ? {} : { district: opts.district }) });
  const state = opts.state ?? 'active';
  await asOwner(client, async () => {
    // As in life: approved first, then suspended or ended.
    if (state !== 'pending_kyc') await guardedUpdate(client, id, `${WORKER_IS.active}, state_event_version = 3`);
    if (state !== 'pending_kyc' && state !== 'active') await guardedUpdate(client, id, `${WORKER_IS[state]}, state_event_version = 4`);
  });
  return toWorkerId(id);
}

export const newNumber = (): string => `idx-${randomUUID()}`;

export interface StartOptions {
  readonly number?: string;
  readonly name?: string;
  readonly mobile?: string;
  readonly heldByMember?: boolean;
  readonly heldByWorker?: boolean;
}

/** A start exactly as the API makes it: look for one's own draft, seal under the right id, check, apply. */
export async function start(client: pg.PoolClient, pariwarId: PariwarId, fieldWorkerId: FieldWorkerId, o: StartOptions = {}) {
  const mobileBlindIndex = o.number ?? newNumber();
  const scope = { pariwarId, fieldWorkerId, mobileBlindIndex };
  const own = await drafts.findOwnDraftForNumber(client, scope);
  const fresh = toDraftId(randomUUID());
  const plan = await drafts.checkDraftStart(client, {
    ...scope,
    numberHeldByMember: o.heldByMember ?? false,
    numberHeldByWorker: o.heldByWorker ?? false,
  });
  if (plan.kind === 'existing') return { plan: plan.kind, draft: plan.draft, number: mobileBlindIndex };
  const sealedFor: RegistrationDraftId = plan.kind === 'reopen' ? own! : fresh;
  const seal = (v: string) => drafts.sealDraftValue(v, { pariwarId, draftId: sealedFor }, crypto);
  const draft = await drafts.applyDraftStart(client, plan, {
    ...scope,
    sealedFor,
    personNameCiphertext: await seal(o.name ?? 'Asha Devi'),
    mobileCiphertext: await seal(o.mobile ?? '+919812345678'),
    auditId: randomUUID(),
  });
  return { plan: plan.kind, draft, number: mobileBlindIndex };
}

export async function save(
  client: pg.PoolClient,
  s: { pariwarId: PariwarId; fieldWorkerId: FieldWorkerId; draftId: RegistrationDraftId },
  section: drafts.RegistrationDraftSection,
  value: string,
  name = 'Asha Devi',
) {
  await drafts.checkDraftSave(client, s);
  const ciphertext = await drafts.sealDraftValue(value, s, crypto);
  return drafts.applyDraftSave(
    client,
    s,
    section === 'details' ? { section, ciphertext, personNameCiphertext: await drafts.sealDraftValue(name, s, crypto) } : { section, ciphertext },
  );
}

export async function stop(client: pg.PoolClient, s: { pariwarId: PariwarId; fieldWorkerId: FieldWorkerId; draftId: RegistrationDraftId }) {
  const plan = await drafts.checkDraftStop(client, s);
  if (plan.act !== 'none') await drafts.applyDraftStop(client, s, plan.act);
  return plan.act;
}

/** The person signs in: a member with this number's index, still signing up. `past`: they have joined. */
export async function signedInPerson(client: pg.PoolClient, pariwarId: PariwarId, number: string, opts: { past?: boolean; identitySent?: boolean } = {}): Promise<MemberId> {
  const memberId = toMemberId(randomUUID());
  await asOwner(client, async () => {
    const states: ReadonlyArray<readonly [string, string, string]> = [
      ['member.signup_initiated', '', 'pending-kyc'],
      ...(opts.past || opts.identitySent ? ([['member.kyc_completed', 'pending-kyc', 'pending-fee']] as const) : []),
      ...(opts.past ? ([['member.joining_submitted', 'pending-fee', 'lock-in']] as const) : []),
    ];
    const last = states[states.length - 1]!;
    await client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, $3, $4)`, [memberId, pariwarId, last[2], states.length]);
    await client.query(`INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, 'enc:v1:x', $3)`, [memberId, pariwarId, number]);
    for (const [n, [type, from, to]] of states.entries()) {
      await client.query(`INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, $2, $3, $4, $5)`, [
        memberId,
        type,
        JSON.stringify({ from_state: from === '' ? null : from, to_state: to, trigger: 'test', actor: 'member' }),
        n + 1,
        pariwarId,
      ]);
    }
  });
  return memberId;
}

/** Record a code for this member, as the one writer does. Returns the recorded row's id. */
export async function recordCode(client: pg.PoolClient, pariwarId: PariwarId, memberId: MemberId, code: string): Promise<string> {
  const { rows } = await client.query<{ attribution_id: string }>(
    `INSERT INTO member_attribution (member_id, pariwar_id, attribution_source, captured_at) VALUES ($1, $2, $3, clock_timestamp()) RETURNING attribution_id`,
    [memberId, pariwarId, code],
  );
  return rows[0]!.attribution_id;
}

/** Move a draft's whole life back in time, past its guard (the dates are frozen for everyone else). */
export async function ageDraft(client: pg.PoolClient, draftId: string, hours: number): Promise<void> {
  await asOwner(client, async () => {
    await client.query("SET LOCAL session_replication_role = 'replica'");
    await client.query(
      `UPDATE registration_drafts SET started_at = started_at - $2 * interval '1 hour', expires_at = expires_at - $2 * interval '1 hour' WHERE draft_id = $1`,
      [draftId, hours],
    );
    await client.query("SET LOCAL session_replication_role = 'origin'");
  });
}

/** Put the draft's text into a state the sweep would have left it in. */
export async function textIs(client: pg.PoolClient, draftId: string, outcome: string, opts: { detail?: string } = {}): Promise<void> {
  await asOwner(client, async () => {
    await client.query(`UPDATE registration_draft_sms_sends SET outcome = 'attempting', claim_token = 'test' WHERE draft_id = $1 AND outcome = 'due'`, [draftId]);
    if (outcome === 'attempting') return;
    await client.query(`UPDATE registration_draft_sms_sends SET outcome = $2, detail = $3, provider_message_id = $4 WHERE draft_id = $1`, [
      draftId,
      outcome,
      opts.detail ?? null,
      outcome === 'accepted' ? 'msg1' : null,
    ]);
  });
}

export async function draftRow(client: pg.PoolClient, draftId: string): Promise<Record<string, unknown> | null> {
  const { rows } = await client.query<Record<string, unknown>>('SELECT * FROM registration_drafts WHERE draft_id = $1', [draftId]);
  return rows[0] ?? null;
}

/** The object's key as the API makes it, sealed for its draft. */
export async function pendingPhoto(
  client: pg.PoolClient,
  s: { pariwarId: PariwarId; draftId: RegistrationDraftId },
  kind: IdentityDocumentKind = 'pan_card',
): Promise<{ photoId: RegistrationDraftPhotoId; kind: IdentityDocumentKind }> {
  const photoId = toPhotoId(randomUUID());
  const storageObjectKeyCiphertext = await drafts.sealDraftValue(`pariwar/${s.pariwarId}/registration-drafts/${photoId}`, s, crypto);
  await drafts.insertPendingDraftPhoto(client, { pariwarId: s.pariwarId, draftId: s.draftId, photoId, kind, storageObjectKeyCiphertext, byteSize: 1234 });
  return { photoId, kind };
}

/** An upload exactly as the API makes it: check, the pending row, (the object), check, hold. */
export async function photo(
  client: pg.PoolClient,
  s: { pariwarId: PariwarId; fieldWorkerId: FieldWorkerId; draftId: RegistrationDraftId },
  kind: IdentityDocumentKind = 'pan_card',
): Promise<{ photoId: RegistrationDraftPhotoId; draft: drafts.RegistrationDraftRef }> {
  await drafts.checkDraftSave(client, s);
  const pending = await pendingPhoto(client, s, kind);
  await drafts.checkDraftSave(client, s);
  return { photoId: pending.photoId, draft: await drafts.applyDraftPhoto(client, s, pending) };
}

export type PhotoState = 'pending' | 'held' | 'doomed' | 'pending, doomed' | 'gone';
export async function photoState(client: Pick<pg.PoolClient, 'query'>, photoId: string): Promise<PhotoState> {
  const { rows } = await client.query<{ stored: boolean; doomed: boolean }>(
    'SELECT stored_at IS NOT NULL AS stored, doomed_at IS NOT NULL AS doomed FROM registration_draft_photos WHERE photo_id = $1',
    [photoId],
  );
  const r = rows[0];
  if (r === undefined) return 'gone';
  return r.stored ? (r.doomed ? 'doomed' : 'held') : r.doomed ? 'pending, doomed' : 'pending';
}

/** Move a photo's dates back in time, past its guard. */
export async function agePhoto(client: pg.PoolClient, photoId: string, minutes: number): Promise<void> {
  await asOwner(client, async () => {
    await client.query("SET LOCAL session_replication_role = 'replica'");
    await client.query(
      `UPDATE registration_draft_photos SET captured_at = captured_at - $2 * interval '1 minute', stored_at = stored_at - $2 * interval '1 minute',
              doomed_at = doomed_at - $2 * interval '1 minute' WHERE photo_id = $1`,
      [photoId, minutes],
    );
    await client.query("SET LOCAL session_replication_role = 'origin'");
  });
}
