// Story 13.9 — the reads of a registration draft: the worker's own list, the person's one draft, and the officer's one press.
//
// Every read asks `expires_at > clock_timestamp()` (a refusal's record: `delete_after`), so past day 30 there is nothing, before the hourly job
// has run (I17, I19). Ciphertext only leaves here: the API audits, ends its transaction, then opens the values. ⛔ A number, except the
// ciphertext of a refusal's for the officer who was told of it.

import type pg from 'pg';

import { assertPariwarScopeSet, bindScopedDb } from '../db.js';
import { decodeFieldWorkerCursor, encodeFieldWorkerCursor } from '../field-worker/read.js';
import { fieldWorkerId as asFieldWorkerId, type FieldWorkerId, type FieldWorkerNoticeId, type PariwarId, type RegistrationDraftId } from '../ids/index.js';
import { designationGivenSql, nomineesGivenSql, workplaceGivenSql } from '../member-attribution/read.js';
import { getCurrentMemberState } from '../member/read.js';
import { clampLimit } from '../pagination.js';
import type { IdentityDocumentKind } from '../schema/member_identity_documents.js';
import {
  draftRefusalRecipients,
  type DraftPersonScope,
  type DraftRefusalTold,
  isSigningUp,
  type RegistrationDraftSectionFlags,
  sectionFlagColumns,
  sectionFlagsOf,
  type SectionFlagsRaw,
} from './commands.js';
import { heldDraftPhotoKindsSql } from './photos.js';
import {
  type RegistrationDraftTextState,
  registrationDraftTextState,
  TEXT_FACTS_COLUMNS,
  TEXT_REPORT_JOIN,
  textFactsOf,
  type TextFactsRaw,
} from './text-state.js';

/** A page is 25 at most: each line carries a decrypted name. */
export const LIST_DRAFTS_DEFAULT_LIMIT = 25;
export const LIST_DRAFTS_MAX_LIMIT = 25;

async function assertScope(client: pg.PoolClient, pariwarId: PariwarId): Promise<void> {
  const bound = await assertPariwarScopeSet(client);
  if (bound.toLowerCase() !== pariwarId.toLowerCase()) {
    throw new Error(`registration-draft read: the transaction is scoped to ${bound}, not ${pariwarId}`);
  }
}

// ── The worker's list (AC4) ──────────────────────────────────────────────────────────────────────────────────────────────────

export const REGISTRATION_DRAFT_STATES = ['undecided', 'accepted', 'stopped'] as const;
export type RegistrationDraftState = (typeof REGISTRATION_DRAFT_STATES)[number];

export interface OwnDraftLine {
  readonly draftId: RegistrationDraftId;
  readonly state: RegistrationDraftState;
  /** Null on a stopped one: the name is deleted. */
  readonly personNameCiphertext: string | null;
  readonly startedAt: Date;
  readonly expiresAt: Date;
  readonly sections: RegistrationDraftSectionFlags;
  /** While undecided only. */
  readonly text: RegistrationDraftTextState | null;
}

/**
 * A keyset page of the drafts this worker started, newest first.
 * @throws FieldWorkerCursorInvalidError (a malformed cursor, before any SQL) | RangeError
 */
export async function pageOwnDrafts(
  client: pg.PoolClient,
  i: { readonly pariwarId: PariwarId; readonly fieldWorkerId: FieldWorkerId; readonly cursor?: string; readonly limit?: number },
): Promise<{ readonly lines: readonly OwnDraftLine[]; readonly nextCursor: string | null }> {
  if (i.limit !== undefined && !Number.isInteger(i.limit)) throw new RangeError(`pageOwnDrafts: limit must be an integer, got ${String(i.limit)}`);
  const after = i.cursor === undefined ? undefined : decodeFieldWorkerCursor(i.cursor);
  await assertScope(client, i.pariwarId);
  const limit = clampLimit(i.limit, { default: LIST_DRAFTS_DEFAULT_LIMIT, cap: LIST_DRAFTS_MAX_LIMIT });
  const fetch = clampLimit(limit + 1, { default: LIST_DRAFTS_DEFAULT_LIMIT + 1, cap: LIST_DRAFTS_MAX_LIMIT + 1 });
  const params: unknown[] = [i.pariwarId, i.fieldWorkerId, fetch];
  let keyset = '';
  if (after !== undefined) {
    params.push(after.createdAtExact, after.fieldWorkerId);
    keyset = 'AND (d.started_at, d.draft_id) < ($4::timestamptz, $5::uuid)';
  }
  const { rows } = await client.query<
    TextFactsRaw &
      SectionFlagsRaw & {
        draft_id: RegistrationDraftId;
        person_name_ciphertext: string | null;
        started_at: Date;
        started_at_exact: string;
        expires_at: Date;
        accepted: boolean;
        stopped: boolean;
        now: Date;
      }
  >(
    `SELECT d.draft_id, d.person_name_ciphertext, d.started_at, d.started_at::text AS started_at_exact, d.expires_at,
            d.accepted_at IS NOT NULL AS accepted, d.stopped_at IS NOT NULL AS stopped, ${sectionFlagColumns('d')},
            ${TEXT_FACTS_COLUMNS}, clock_timestamp() AS now
       FROM registration_drafts d
       LEFT JOIN registration_draft_sms_sends s ON s.draft_id = d.draft_id AND s.pariwar_id = d.pariwar_id
       ${TEXT_REPORT_JOIN}
      WHERE d.pariwar_id = $1 AND d.field_worker_id = $2 AND d.expires_at > clock_timestamp() ${keyset}
      ORDER BY d.started_at DESC, d.draft_id DESC
      LIMIT $3`,
    params,
  );
  const page = rows.slice(0, limit);
  const last = page[page.length - 1];
  return {
    lines: page.map((r) => {
      const state: RegistrationDraftState = r.stopped ? 'stopped' : r.accepted ? 'accepted' : 'undecided';
      return {
        draftId: r.draft_id,
        state,
        personNameCiphertext: r.person_name_ciphertext,
        startedAt: r.started_at,
        expiresAt: r.expires_at,
        sections: sectionFlagsOf(r),
        text: state === 'undecided' ? registrationDraftTextState(textFactsOf(r), r.now) : null,
      };
    }),
    // The worker-list codec: `w` is typed as a worker id; a draft id is the same lower-case shape.
    nextCursor:
      rows.length > limit && last !== undefined
        ? encodeFieldWorkerCursor({ createdAtExact: last.started_at_exact, fieldWorkerId: asFieldWorkerId(last.draft_id) })
        : null,
  };
}

// ── The person's draft (AC6, AC9) ────────────────────────────────────────────────────────────────────────────────────────────

interface PersonsDraftBase {
  readonly draftId: RegistrationDraftId;
  readonly fieldWorkerId: FieldWorkerId;
  readonly workerNameCiphertext: string;
  readonly startedAt: Date;
  readonly expiresAt: Date;
  readonly told: DraftRefusalTold;
}

export type PersonsDraft =
  | { readonly kind: 'none' }
  | (PersonsDraftBase & { readonly kind: 'stopped' })
  | (PersonsDraftBase & { readonly kind: 'undecided'; readonly personNameCiphertext: string; readonly sections: RegistrationDraftSectionFlags })
  /** A section the person has already sent themselves is null, whatever the draft holds: the draft never replaces it (AC9). */
  | (PersonsDraftBase & {
      readonly kind: 'accepted';
      readonly personNameCiphertext: string | null;
      readonly detailsCiphertext: string | null;
      readonly workplaceCiphertext: string | null;
      readonly designationCiphertext: string | null;
      readonly nomineesCiphertext: string | null;
      /** The photos the worker took that are still here; none once identity is sent. ⚠ The ones the person holds themselves are NOT taken out here. */
      readonly photos: readonly IdentityDocumentKind[];
    });

/** The person's one draft, by their OWN stored number. `none`: no draft, an expired one, or they are past signing up. ⛔ A lock. */
export async function readPersonsDraft(client: pg.PoolClient, s: DraftPersonScope): Promise<PersonsDraft> {
  await assertScope(client, s.pariwarId);
  const state = await getCurrentMemberState(bindScopedDb(client), s.memberId);
  if (!isSigningUp(state)) return { kind: 'none' };
  const { rows } = await client.query<
    SectionFlagsRaw & {
      draft_id: RegistrationDraftId;
      field_worker_id: FieldWorkerId;
      worker_name_ciphertext: string;
      district: string;
      started_at: Date;
      expires_at: Date;
      accepted: boolean;
      stopped: boolean;
      person_name_ciphertext: string | null;
      details_ciphertext: string | null;
      workplace_ciphertext: string | null;
      designation_ciphertext: string | null;
      nominees_ciphertext: string | null;
      photos: IdentityDocumentKind[];
    }
  >(
    `SELECT d.draft_id, d.field_worker_id, w.name_ciphertext AS worker_name_ciphertext, w.district, d.started_at, d.expires_at,
            d.accepted_at IS NOT NULL AS accepted, d.stopped_at IS NOT NULL AS stopped, ${sectionFlagColumns('d')},
            CASE WHEN d.accepted_at IS NOT NULL AND NOT $3::boolean THEN ${heldDraftPhotoKindsSql('d')} ELSE '{}' END AS photos,
            CASE WHEN d.accepted_at IS NULL OR NOT $3::boolean THEN d.person_name_ciphertext END AS person_name_ciphertext,
            CASE WHEN d.accepted_at IS NOT NULL AND NOT $3::boolean THEN d.details_ciphertext END AS details_ciphertext,
            CASE WHEN d.accepted_at IS NOT NULL AND NOT ${workplaceGivenSql('i', '$1')} THEN d.workplace_ciphertext END AS workplace_ciphertext,
            CASE WHEN d.accepted_at IS NOT NULL AND NOT ${designationGivenSql('i', '$1')} THEN d.designation_ciphertext END AS designation_ciphertext,
            CASE WHEN d.accepted_at IS NOT NULL AND NOT ${nomineesGivenSql('i', '$1')} THEN d.nominees_ciphertext END AS nominees_ciphertext
       FROM registration_drafts d
       JOIN member_identities i ON i.pariwar_id = d.pariwar_id AND i.mobile_blind_index = d.mobile_blind_index
       JOIN field_workers w ON w.pariwar_id = d.pariwar_id AND w.field_worker_id = d.field_worker_id
      WHERE d.pariwar_id = $1 AND i.member_id = $2 AND d.expires_at > clock_timestamp()`,
    // Identity is sent once the person is past `pending-kyc` (F4).
    [s.pariwarId, s.memberId, state !== 'pending-kyc'],
  );
  const r = rows[0];
  if (r === undefined) return { kind: 'none' };
  const { told } = await draftRefusalRecipients(client, s.pariwarId, r.district);
  const base: PersonsDraftBase = {
    draftId: r.draft_id,
    fieldWorkerId: r.field_worker_id,
    workerNameCiphertext: r.worker_name_ciphertext,
    startedAt: r.started_at,
    expiresAt: r.expires_at,
    told,
  };
  if (r.stopped) return { ...base, kind: 'stopped' };
  if (!r.accepted) return { ...base, kind: 'undecided', personNameCiphertext: r.person_name_ciphertext!, sections: sectionFlagsOf(r) };
  return {
    ...base,
    kind: 'accepted',
    personNameCiphertext: r.person_name_ciphertext,
    detailsCiphertext: r.details_ciphertext,
    workplaceCiphertext: r.workplace_ciphertext,
    designationCiphertext: r.designation_ciphertext,
    nomineesCiphertext: r.nominees_ciphertext,
    photos: r.photos,
  };
}

// ── The officer's press (AC13, I19) ──────────────────────────────────────────────────────────────────────────────────────────

export type RefusalForOfficer =
  /** Not this officer's notice, not a refusal's notice, or none. */
  | { readonly kind: 'not_found' }
  /** Theirs, and they no longer hold the role for that district or Pariwar. */
  | { readonly kind: 'not_allowed' }
  | { readonly kind: 'no_longer_kept' }
  | {
      readonly kind: 'kept';
      readonly draftId: RegistrationDraftId;
      /** Null: the worker had stopped the draft, and the name went then. */
      readonly personNameCiphertext: string | null;
      readonly mobileCiphertext: string;
      /** The role by which they see it, for the audit line. */
      readonly role: 'district_admin' | 'pariwar_admin';
    };

/** One recorded press by the officer who was told. The role is the notice email's rule: the notice's district, or the Pariwar. */
export async function readRefusalForOfficer(
  client: pg.PoolClient,
  i: { readonly pariwarId: PariwarId; readonly noticeId: FieldWorkerNoticeId; readonly officerUserId: string },
): Promise<RefusalForOfficer> {
  await assertScope(client, i.pariwarId);
  const notice = await client.query<{ draft_id: RegistrationDraftId; role: 'district_admin' | 'pariwar_admin' | null }>(
    `SELECT n.draft_id,
            (SELECT g.role FROM role_grants g JOIN users u ON u.id = g.user_id
                     WHERE g.user_id = n.recipient_user_id AND g.pariwar_id = n.pariwar_id AND u.status = 'active'
                       AND ((g.role = 'district_admin' AND g.scope_dimension = 'district' AND g.scope_value = n.from_district)
                         OR (g.role = 'pariwar_admin' AND g.scope_dimension = 'pariwar' AND g.scope_value = g.pariwar_id::text))
               ORDER BY g.role LIMIT 1) AS role
       FROM field_worker_notices n
      WHERE n.pariwar_id = $1 AND n.notice_id = $2 AND n.recipient_user_id = $3 AND n.kind = 'registration_not_recognised'`,
    [i.pariwarId, i.noticeId, i.officerUserId],
  );
  const n = notice.rows[0];
  if (n === undefined) return { kind: 'not_found' };
  if (n.role === null) return { kind: 'not_allowed' };
  const kept = await client.query<{ person_name_ciphertext: string | null; mobile_ciphertext: string }>(
    `SELECT person_name_ciphertext, mobile_ciphertext FROM registration_draft_refusals
      WHERE pariwar_id = $1 AND draft_id = $2 AND delete_after > clock_timestamp()`,
    [i.pariwarId, n.draft_id],
  );
  const r = kept.rows[0];
  return r === undefined
    ? { kind: 'no_longer_kept' }
    : { kind: 'kept', draftId: n.draft_id, personNameCiphertext: r.person_name_ciphertext, mobileCiphertext: r.mobile_ciphertext, role: n.role };
}
