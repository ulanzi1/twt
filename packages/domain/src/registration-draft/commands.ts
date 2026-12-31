// Story 13.9 — what a field worker and the person do to a registration draft. Every function runs on the caller's OPEN scope transaction and
// commits nothing. The API seals the contents, computes the hashes and takes the number lock before it calls in (TR13).
//
// LOCK ORDER, one for all (TR8): the number lock (a start only, the API's) → the member's `member_joining` lock (the person's acts and Submit)
// → the WORKER row (the worker's acts only) → the draft row → its photos (`photos.ts`). The text's outbox is only READ while the draft is held, never locked: the sweep
// takes its outbox row first, then the draft.
// ⚠ The worker row is locked `FOR NO KEY UPDATE`, ⛔ through `lockFieldWorkerRow` (`FOR UPDATE`): a refusal holds the draft and then inserts rows
// whose foreign keys take `KEY SHARE` on the worker row. That waits behind `FOR UPDATE` and would deadlock with a save waiting for the draft.
//
// A worker's act is CHECK then APPLY: every refusal is thrown by the check, before the API's audit wrapper opens; the apply writes.
// ⛔ A name, a number or a hash in any error (I12).

import type pg from 'pg';

import { assertPariwarScopeSet, bindScopedDb } from '../db.js';
import { districtAdminsOf, pariwarAdminsOf, writeFieldWorkerNotices } from '../field-worker/notices.js';
import { mayStartRegistrations } from '../field-worker/state.js';
import type { FieldWorkerId, MemberId, PariwarId, RegistrationDraftId, RegistrationDraftPhotoId } from '../ids/index.js';
import { NOT_JOINED_STATES } from '../member/joining-next-step.js';
import { getCurrentMemberState } from '../member/read.js';
import type { FieldWorkerState } from '../schema/field_workers.js';
import type { IdentityDocumentKind } from '../schema/member_identity_documents.js';
import { REGISTRATION_DRAFT_LIFETIME_HOURS } from '../schema/registration_drafts.js';
import {
  RegistrationDraftAlreadyAcceptedError,
  RegistrationDraftChangedMeanwhileError,
  RegistrationDraftLimitReachedError,
  RegistrationDraftNotFoundError,
  RegistrationDraftNotStoppedError,
  RegistrationDraftNumberUnavailableError,
  RegistrationDraftWorkerNotActiveError,
} from './errors.js';
import { doomPhotosOfDrafts, draftPhotoFlagColumns, type DraftPhotoFlagsRaw, holdDraftPhoto } from './photos.js';
import { removeRegistrationDrafts } from './remove.js';
import { enqueueRegistrationDraftSms } from './sms.js';
import { readDraftTextFacts, textCertainlyNotSent } from './text-state.js';

/** QE7 A — texts to people who are not members are capped by the drafts a worker may start in 24 hours. Guesses, nothing measured. */
export const REGISTRATION_DRAFTS_PER_DAY = 15;
/** QE7 A — undecided drafts a worker may have open at once; a stopped one is not counted. */
export const REGISTRATION_DRAFTS_OPEN_AT_ONCE = 40;

/** What the worker fills in: the sections kept in the draft's own row. The photos are not sections (Story 13.9a). ⛔ A health section (I1). */
export const REGISTRATION_DRAFT_SECTIONS = ['details', 'workplace', 'designation', 'nominees'] as const;
export type RegistrationDraftSection = (typeof REGISTRATION_DRAFT_SECTIONS)[number];
/** Which sections are filled and, while the draft is undecided, which photos are there. */
export type RegistrationDraftSectionFlags = Readonly<Record<RegistrationDraftSection | IdentityDocumentKind, boolean>>;

/** All a worker's WRITE may answer: no name, no content (I5, I15). */
export interface RegistrationDraftRef {
  readonly draftId: RegistrationDraftId;
  readonly startedAt: Date;
  readonly expiresAt: Date;
  readonly sections: RegistrationDraftSectionFlags;
}

/** The flags of a draft row known as `draft` in the statement, in SQL: whether a section is filled or a photo is there, ⛔ what it holds. */
export const sectionFlagColumns = (draft: string): string =>
  [...REGISTRATION_DRAFT_SECTIONS.map((s) => `${draft}.${s}_ciphertext IS NOT NULL AS has_${s}`), draftPhotoFlagColumns(draft)].join(', ');
/** For the statements below, which all name the table without an alias. */
const REF_COLUMNS = `registration_drafts.draft_id, registration_drafts.started_at, registration_drafts.expires_at, ${sectionFlagColumns('registration_drafts')}`;

export type SectionFlagsRaw = Readonly<Record<`has_${RegistrationDraftSection}`, boolean>> & DraftPhotoFlagsRaw;
interface RefRaw extends SectionFlagsRaw {
  draft_id: RegistrationDraftId;
  started_at: Date;
  expires_at: Date;
}

export function sectionFlagsOf(r: SectionFlagsRaw): RegistrationDraftSectionFlags {
  return {
    details: r.has_details,
    workplace: r.has_workplace,
    designation: r.has_designation,
    nominees: r.has_nominees,
    pan_card: r.has_pan_card,
    aadhaar_masked: r.has_aadhaar_masked,
    selfie: r.has_selfie,
  };
}

function refOf(r: RefRaw): RegistrationDraftRef {
  return { draftId: r.draft_id, startedAt: r.started_at, expiresAt: r.expires_at, sections: sectionFlagsOf(r) };
}

function onlyRow<T>(res: pg.QueryResult<T & pg.QueryResultRow>, what: string): T {
  const row = res.rows[0];
  if (row === undefined) throw new Error(`registration-draft: ${what} returned no row`);
  return row;
}

async function assertScope(client: pg.PoolClient, pariwarId: PariwarId): Promise<void> {
  const bound = await assertPariwarScopeSet(client);
  if (bound.toLowerCase() !== pariwarId.toLowerCase()) {
    throw new Error(`registration-draft: the transaction is scoped to ${bound}, not ${pariwarId}`);
  }
}

// ── The worker ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

interface WorkerScope {
  readonly pariwarId: PariwarId;
  readonly fieldWorkerId: FieldWorkerId;
}

/** The worker row, held against a change of state, compatible with the `KEY SHARE` a refusal's inserts take (the header). */
async function lockWorkerState(client: pg.PoolClient, s: WorkerScope): Promise<FieldWorkerState | null> {
  const r = await client.query<{ current_state: FieldWorkerState }>(
    `SELECT current_state FROM field_workers WHERE pariwar_id = $1 AND field_worker_id = $2 FOR NO KEY UPDATE`,
    [s.pariwarId, s.fieldWorkerId],
  );
  return r.rows[0]?.current_state ?? null;
}

/**
 * The worker's own draft for a number, before any lock: the API seals the typed name under THIS id when there is one. Null: none, or another
 * worker's, or an expired one.
 */
export async function findOwnDraftForNumber(client: pg.PoolClient, s: WorkerScope & { readonly mobileBlindIndex: string }): Promise<RegistrationDraftId | null> {
  await assertScope(client, s.pariwarId);
  const r = await client.query<{ draft_id: RegistrationDraftId }>(
    `SELECT draft_id FROM registration_drafts
      WHERE pariwar_id = $1 AND mobile_blind_index = $2 AND field_worker_id = $3 AND expires_at > clock_timestamp()`,
    [s.pariwarId, s.mobileBlindIndex, s.fieldWorkerId],
  );
  return r.rows[0]?.draft_id ?? null;
}

export interface CheckDraftStartInput extends WorkerScope {
  readonly mobileBlindIndex: string;
  /** Read by the API under the number lock: any membership, ever, in any Pariwar (F22). */
  readonly numberHeldByMember: boolean;
  /** Read by the API under the number lock: a current worker's number, this worker's own included. */
  readonly numberHeldByWorker: boolean;
}

export type DraftStartPlan =
  /** The worker's own undecided draft. ⛔ A write. */
  | { readonly kind: 'existing'; readonly draft: RegistrationDraftRef }
  /** The worker's own stopped draft whose text went, or may have gone: the same row, the same day 30, no second text (I9). */
  | { readonly kind: 'reopen'; readonly draftId: RegistrationDraftId }
  /** A new draft with its own text. `replaces`: an expired draft, or the worker's own stopped one whose text certainly never went. */
  | { readonly kind: 'create'; readonly replaces: RegistrationDraftId | null };

/**
 * AC2 steps 6 to 8, in that order, on the caller's transaction, AFTER the number lock. Everything is read before the first refusal is chosen,
 * so no refusal is quicker than another (TR3).
 *
 * @throws RegistrationDraftWorkerNotActiveError | RegistrationDraftLimitReachedError | RegistrationDraftNumberUnavailableError
 */
export async function checkDraftStart(client: pg.PoolClient, i: CheckDraftStartInput): Promise<DraftStartPlan> {
  await assertScope(client, i.pariwarId);
  const state = await lockWorkerState(client, i);
  if (state === null || !mayStartRegistrations(state)) throw new RegistrationDraftWorkerNotActiveError();

  const held = await client.query<
    RefRaw & { field_worker_id: string; accepted: boolean; stopped: boolean; expired: boolean }
  >(
    `SELECT ${REF_COLUMNS}, field_worker_id, accepted_at IS NOT NULL AS accepted, stopped_at IS NOT NULL AS stopped,
            expires_at <= clock_timestamp() AS expired
       FROM registration_drafts WHERE pariwar_id = $1 AND mobile_blind_index = $2 FOR UPDATE`,
    [i.pariwarId, i.mobileBlindIndex],
  );
  const row = held.rows[0];
  const text = row === undefined ? null : await readDraftTextFacts(client, i.pariwarId, row.draft_id);
  // Under the worker lock: two starts by one worker on two numbers share no other lock.
  const load = onlyRow<{ today: number; open: number }>(
    await client.query(
      `SELECT (SELECT count(*)::int FROM registration_draft_sms_sends
                WHERE pariwar_id = $1 AND field_worker_id = $2 AND created_at > clock_timestamp() - interval '24 hours') AS today,
              (SELECT count(*)::int FROM registration_drafts
                WHERE pariwar_id = $1 AND field_worker_id = $2 AND expires_at > clock_timestamp()
                  AND accepted_at IS NULL AND stopped_at IS NULL) AS open`,
      [i.pariwarId, i.fieldWorkerId],
    ),
    'the count of drafts',
  );

  const live = row !== undefined && !row.expired ? row : null;
  const own = live !== null && live.field_worker_id === i.fieldWorkerId && !live.accepted ? live : null;
  // (6) The worker's own, before the caps: they know about it already.
  if (own !== null) {
    if (!own.stopped) return { kind: 'existing', draft: refOf(own) };
    if (!textCertainlyNotSent(text!.facts, text!.now)) return { kind: 'reopen', draftId: own.draft_id };
    // A bare row whose text certainly never went is replaced, and the replacement is a NEW start: on to the caps and the one refusal, as
    // for any number (`-661`, fourth dated line; `-709` Q10 A).
  }
  // (7) The caps, before anything about the number: after it, a worker at a cap could test numbers for free.
  if (load.today >= REGISTRATION_DRAFTS_PER_DAY || load.open >= REGISTRATION_DRAFTS_OPEN_AT_ONCE) throw new RegistrationDraftLimitReachedError();
  // (8) One refusal for every cause.
  if (i.numberHeldByMember || i.numberHeldByWorker || (live !== null && own === null)) throw new RegistrationDraftNumberUnavailableError();
  return { kind: 'create', replaces: row?.draft_id ?? null };
}

export interface ApplyDraftStartInput extends WorkerScope {
  readonly mobileBlindIndex: string;
  /** The id the name (and, for a new draft, the number) was sealed under. */
  readonly sealedFor: RegistrationDraftId;
  readonly personNameCiphertext: string;
  readonly mobileCiphertext: string;
  /** The `registration_draft.started` audit line. */
  readonly auditId: string;
}

/** @throws RegistrationDraftChangedMeanwhileError — the values were sealed for another draft than the plan names. */
export async function applyDraftStart(
  client: pg.PoolClient,
  plan: Exclude<DraftStartPlan, { kind: 'existing' }>,
  i: ApplyDraftStartInput,
): Promise<RegistrationDraftRef> {
  if (plan.kind === 'reopen') {
    if (plan.draftId !== i.sealedFor) throw new RegistrationDraftChangedMeanwhileError();
    return refOf(
      onlyRow<RefRaw>(
        await client.query(
          `UPDATE registration_drafts SET stopped_at = NULL, person_name_ciphertext = $3, updated_at = clock_timestamp()
            WHERE pariwar_id = $1 AND draft_id = $2 RETURNING ${REF_COLUMNS}`,
          [i.pariwarId, plan.draftId, i.personNameCiphertext],
        ),
        'the re-opened draft',
      ),
    );
  }
  if (plan.replaces === i.sealedFor) throw new RegistrationDraftChangedMeanwhileError();
  if (plan.replaces !== null) await removeRegistrationDrafts(bindScopedDb(client), i.pariwarId, [plan.replaces]);
  const created = refOf(
    onlyRow<RefRaw>(
      await client.query(
        `INSERT INTO registration_drafts
           (draft_id, pariwar_id, field_worker_id, mobile_ciphertext, mobile_blind_index, person_name_ciphertext, started_at, expires_at)
         SELECT $1, $2, $3, $4, $5, $6, t.at, t.at + interval '${String(REGISTRATION_DRAFT_LIFETIME_HOURS)} hours'
           FROM (SELECT clock_timestamp() AS at) t
         RETURNING ${REF_COLUMNS}`,
        [i.sealedFor, i.pariwarId, i.fieldWorkerId, i.mobileCiphertext, i.mobileBlindIndex, i.personNameCiphertext],
      ),
      'the new draft',
    ),
  );
  await enqueueRegistrationDraftSms(client, {
    pariwarId: i.pariwarId,
    draftId: i.sealedFor,
    fieldWorkerId: i.fieldWorkerId,
    startedAuditId: i.auditId,
  });
  return created;
}

export interface OwnDraftInput extends WorkerScope {
  readonly draftId: RegistrationDraftId;
}

/** The worker, then their own live draft, both locked. Another worker's draft answers as one that does not exist (I6). */
async function lockOwnDraft(client: pg.PoolClient, i: OwnDraftInput): Promise<RefRaw & { accepted: boolean; stopped: boolean; mobile_blind_index: string }> {
  await assertScope(client, i.pariwarId);
  const state = await lockWorkerState(client, i);
  if (state === null || !mayStartRegistrations(state)) throw new RegistrationDraftWorkerNotActiveError();
  const r = await client.query<RefRaw & { accepted: boolean; stopped: boolean; mobile_blind_index: string }>(
    `SELECT ${REF_COLUMNS}, accepted_at IS NOT NULL AS accepted, stopped_at IS NOT NULL AS stopped, mobile_blind_index
       FROM registration_drafts
      WHERE pariwar_id = $1 AND draft_id = $2 AND field_worker_id = $3 AND expires_at > clock_timestamp()
      FOR UPDATE`,
    [i.pariwarId, i.draftId, i.fieldWorkerId],
  );
  const row = r.rows[0];
  if (row === undefined) throw new RegistrationDraftNotFoundError();
  return row;
}

/** Has the person with this number joined, or left, in this Pariwar? Then a draft an earlier clean-up failed to delete is no longer the worker's. */
async function numberIsPastSigningUp(client: pg.PoolClient, pariwarId: PariwarId, mobileBlindIndex: string): Promise<boolean> {
  const r = await client.query<{ member_id: MemberId }>(
    `SELECT member_id FROM member_identities WHERE pariwar_id = $1 AND mobile_blind_index = $2`,
    [pariwarId, mobileBlindIndex],
  );
  const memberId = r.rows[0]?.member_id;
  return memberId !== undefined && !isSigningUp(await getCurrentMemberState(bindScopedDb(client), memberId));
}

/**
 * AC3 — may this section be saved?
 * @throws RegistrationDraftWorkerNotActiveError | RegistrationDraftNotFoundError (gone, expired or stopped) | RegistrationDraftAlreadyAcceptedError
 */
export async function checkDraftSave(client: pg.PoolClient, i: OwnDraftInput): Promise<void> {
  const row = await lockOwnDraft(client, i);
  if (row.stopped) throw new RegistrationDraftNotFoundError();
  if (row.accepted || (await numberIsPastSigningUp(client, i.pariwarId, row.mobile_blind_index))) throw new RegistrationDraftAlreadyAcceptedError();
}

/** Replaces the whole section. `details` also replaces the ONE stored name. */
export type DraftSectionValue =
  | { readonly section: 'details'; readonly ciphertext: string; readonly personNameCiphertext: string }
  | { readonly section: Exclude<RegistrationDraftSection, 'details'>; readonly ciphertext: string };

export async function applyDraftSave(client: pg.PoolClient, i: OwnDraftInput, value: DraftSectionValue): Promise<RegistrationDraftRef> {
  const name = value.section === 'details' ? value.personNameCiphertext : null;
  return refOf(
    onlyRow<RefRaw>(
      await client.query(
        `UPDATE registration_drafts
            SET ${value.section}_ciphertext = $3, person_name_ciphertext = coalesce($4, person_name_ciphertext), updated_at = clock_timestamp()
          WHERE pariwar_id = $1 AND draft_id = $2 RETURNING ${REF_COLUMNS}`,
        [i.pariwarId, i.draftId, value.ciphertext, name],
      ),
      'the saved draft',
    ),
  );
}

/**
 * AC3 (Story 13.9a) — the photo's object is stored: hold it. `checkDraftSave` comes first, on this same transaction.
 * @throws RegistrationDraftChangedMeanwhileError — the draft was stopped and re-opened during the upload.
 */
export async function applyDraftPhoto(
  client: pg.PoolClient,
  i: OwnDraftInput,
  photo: { readonly photoId: RegistrationDraftPhotoId; readonly kind: IdentityDocumentKind },
): Promise<RegistrationDraftRef> {
  await holdDraftPhoto(client, { pariwarId: i.pariwarId, draftId: i.draftId, ...photo });
  return refOf(
    onlyRow<RefRaw>(
      await client.query(
        `UPDATE registration_drafts SET updated_at = clock_timestamp() WHERE pariwar_id = $1 AND draft_id = $2 RETURNING ${REF_COLUMNS}`,
        [i.pariwarId, i.draftId],
      ),
      'the draft of the saved photo',
    ),
  );
}

export interface DraftStopPlan {
  readonly draft: RegistrationDraftRef;
  /** `none`: already stopped. `delete`: the text certainly never went. `keep_bare`: it went, or may have (QE6 A). */
  readonly act: 'none' | 'delete' | 'keep_bare';
}

/** @throws RegistrationDraftWorkerNotActiveError | RegistrationDraftNotFoundError | RegistrationDraftAlreadyAcceptedError */
export async function checkDraftStop(client: pg.PoolClient, i: OwnDraftInput): Promise<DraftStopPlan> {
  const row = await lockOwnDraft(client, i);
  if (row.accepted || (await numberIsPastSigningUp(client, i.pariwarId, row.mobile_blind_index))) throw new RegistrationDraftAlreadyAcceptedError();
  if (row.stopped) return { draft: refOf(row), act: 'none' };
  const text = await readDraftTextFacts(client, i.pariwarId, i.draftId);
  return { draft: refOf(row), act: textCertainlyNotSent(text.facts, text.now) ? 'delete' : 'keep_bare' };
}

export async function applyDraftStop(client: pg.PoolClient, i: OwnDraftInput, act: Exclude<DraftStopPlan['act'], 'none'>): Promise<void> {
  if (act === 'delete') {
    await removeRegistrationDrafts(bindScopedDb(client), i.pariwarId, [i.draftId]);
    return;
  }
  await client.query(
    `UPDATE registration_drafts
        SET stopped_at = clock_timestamp(), person_name_ciphertext = NULL, details_ciphertext = NULL, workplace_ciphertext = NULL,
            designation_ciphertext = NULL, nominees_ciphertext = NULL, updated_at = clock_timestamp()
      WHERE pariwar_id = $1 AND draft_id = $2`,
    [i.pariwarId, i.draftId],
  );
  // The bare row stays, so the remover is not here to do it (Story 13.9a, AC9).
  await doomPhotosOfDrafts(bindScopedDb(client), i.pariwarId, [i.draftId]);
}

// ── The person ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface DraftPersonScope {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
}

export function isSigningUp(state: string): boolean {
  return (NOT_JOINED_STATES as readonly string[]).includes(state);
}

/** One joining act of a person at a time: Continue, "This wasn't me", Submit, using a photo, identity sent. ⛔ Take the intake lock after it. */
export async function lockMemberJoining(client: pg.PoolClient, memberId: MemberId): Promise<void> {
  await client.query(`SELECT pg_advisory_xact_lock(hashtext('member_joining:' || $1::text))`, [memberId]);
}

interface PersonDraftRaw {
  draft_id: RegistrationDraftId;
  field_worker_id: FieldWorkerId;
  accepted: boolean;
  stopped: boolean;
}

/**
 * The person's own live draft, locked, found by their OWN stored number, never by an id from the phone. The joining lock comes first: Submit
 * takes it too (`enter-lock-in.ts`), so a refusal and a Submit cannot both win. Null: none, expired, or the person is past signing up.
 */
async function lockPersonsDraft(client: pg.PoolClient, s: DraftPersonScope): Promise<PersonDraftRaw | null> {
  await assertScope(client, s.pariwarId);
  await lockMemberJoining(client, s.memberId);
  if (!isSigningUp(await getCurrentMemberState(bindScopedDb(client), s.memberId))) return null;
  const r = await client.query<PersonDraftRaw>(
    `SELECT d.draft_id, d.field_worker_id, d.accepted_at IS NOT NULL AS accepted, d.stopped_at IS NOT NULL AS stopped
       FROM registration_drafts d
       JOIN member_identities i ON i.pariwar_id = d.pariwar_id AND i.mobile_blind_index = d.mobile_blind_index
      WHERE d.pariwar_id = $1 AND i.member_id = $2 AND d.expires_at > clock_timestamp()
      FOR UPDATE OF d`,
    [s.pariwarId, s.memberId],
  );
  return r.rows[0] ?? null;
}

export type AcceptDraftResult =
  /** `already`: a repeat of the same press. The caller records the worker's code only when this press was the one that accepted. */
  | { readonly kind: 'accepted'; readonly already: boolean; readonly draftId: RegistrationDraftId; readonly fieldWorkerId: FieldWorkerId }
  | { readonly kind: 'stopped' }
  | { readonly kind: 'none' };

/** AC7 — Continue. The caller records the worker's code on this same transaction, through the one writer (I4). */
export async function acceptRegistrationDraft(client: pg.PoolClient, s: DraftPersonScope): Promise<AcceptDraftResult> {
  const draft = await lockPersonsDraft(client, s);
  if (draft === null) return { kind: 'none' };
  if (draft.stopped) return { kind: 'stopped' };
  if (!draft.accepted) {
    await client.query(
      `UPDATE registration_drafts SET accepted_at = clock_timestamp(), accepted_member_id = $3, updated_at = clock_timestamp()
        WHERE pariwar_id = $1 AND draft_id = $2`,
      [s.pariwarId, draft.draft_id, s.memberId],
    );
  }
  return { kind: 'accepted', already: draft.accepted, draftId: draft.draft_id, fieldWorkerId: draft.field_worker_id };
}

/** Who hears of a refusal (`-709` Q7 A): the District Admins of the WORKER's district; with none, the Pariwar Admins; with neither, nobody. */
export type DraftRefusalTold = 'district_admin' | 'pariwar_admin' | 'none';

export async function draftRefusalRecipients(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  workerDistrict: string,
): Promise<{ readonly told: DraftRefusalTold; readonly recipients: readonly string[] }> {
  const district = await districtAdminsOf(client, pariwarId, workerDistrict);
  if (district.length > 0) return { told: 'district_admin', recipients: district };
  const pariwar = await pariwarAdminsOf(client, pariwarId);
  return pariwar.length > 0 ? { told: 'pariwar_admin', recipients: pariwar } : { told: 'none', recipients: [] };
}

export type RefuseDraftResult =
  | {
      readonly kind: 'deleted';
      readonly draftId: RegistrationDraftId;
      readonly fieldWorkerId: FieldWorkerId;
      readonly told: DraftRefusalTold;
      /** The recorded code was this worker's and is now marked (I20). */
      readonly disowned: boolean;
    }
  | { readonly kind: 'nothing_to_delete' };

/**
 * AC8 — "This wasn't me", in ONE transaction: what is kept for the officers who are told, their notices, the disowned mark, then the draft goes.
 * `workerCodeOf` gives the drafting worker's code (the registry is behind the API's door).
 */
export async function refuseRegistrationDraft(
  client: pg.PoolClient,
  s: DraftPersonScope,
  workerCodeOf: (fieldWorkerId: FieldWorkerId) => Promise<string | null>,
): Promise<RefuseDraftResult> {
  const draft = await lockPersonsDraft(client, s);
  if (draft === null) return { kind: 'nothing_to_delete' };
  const worker = onlyRow<{ district: string }>(
    await client.query(`SELECT district FROM field_workers WHERE pariwar_id = $1 AND field_worker_id = $2`, [s.pariwarId, draft.field_worker_id]),
    "the draft's worker",
  );
  const { told, recipients } = await draftRefusalRecipients(client, s.pariwarId, worker.district);
  if (told !== 'none') {
    // The two ciphertexts are COPIED: same class, same row key (I19). ⛔ A record nobody may read.
    await client.query(
      `INSERT INTO registration_draft_refusals
         (draft_id, pariwar_id, field_worker_id, person_name_ciphertext, mobile_ciphertext, mobile_blind_index, delete_after)
       SELECT draft_id, pariwar_id, field_worker_id, person_name_ciphertext, mobile_ciphertext, mobile_blind_index, expires_at
         FROM registration_drafts WHERE pariwar_id = $1 AND draft_id = $2`,
      [s.pariwarId, draft.draft_id],
    );
    await writeFieldWorkerNotices(
      client,
      {
        pariwarId: s.pariwarId,
        fieldWorkerId: draft.field_worker_id,
        moveRequestId: null,
        fromDistrict: worker.district,
        toDistrict: worker.district,
        draftId: draft.draft_id,
      },
      [['registration_not_recognised', recipients]],
      null,
    );
  }
  // Only a change of mind AFTER Continue (`-709` Q12): a code the person typed themselves before it is not taken back here.
  let disowned = false;
  if (draft.accepted) {
    const code = await workerCodeOf(draft.field_worker_id);
    if (code !== null) {
      const marked = await client.query(
        `INSERT INTO member_attribution_disowned (attribution_id, pariwar_id)
         SELECT attribution_id, pariwar_id FROM member_attribution WHERE pariwar_id = $1 AND member_id = $2 AND attribution_source = $3
         ON CONFLICT DO NOTHING`,
        [s.pariwarId, s.memberId, code],
      );
      disowned = (marked.rowCount ?? 0) > 0;
    }
  }
  await removeRegistrationDrafts(bindScopedDb(client), s.pariwarId, [draft.draft_id]);
  return { kind: 'deleted', draftId: draft.draft_id, fieldWorkerId: draft.field_worker_id, told, disowned };
}

/**
 * AC6 — "Join by myself", for a STOPPED draft only: the bare row goes and nobody is told.
 * @throws RegistrationDraftNotStoppedError — the worker re-opened it, or the person has continued it.
 */
export async function dismissStoppedDraft(
  client: pg.PoolClient,
  s: DraftPersonScope,
): Promise<{ readonly kind: 'deleted'; readonly draftId: RegistrationDraftId; readonly fieldWorkerId: FieldWorkerId } | { readonly kind: 'nothing_to_delete' }> {
  const draft = await lockPersonsDraft(client, s);
  if (draft === null) return { kind: 'nothing_to_delete' };
  if (!draft.stopped) throw new RegistrationDraftNotStoppedError();
  await removeRegistrationDrafts(bindScopedDb(client), s.pariwarId, [draft.draft_id]);
  return { kind: 'deleted', draftId: draft.draft_id, fieldWorkerId: draft.field_worker_id };
}
