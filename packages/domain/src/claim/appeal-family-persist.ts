// Adding to a review, taking a paper in, darkening one — the ONE writer of `claim_appeal_statements` and `claim_appeal_papers`, and their reads (Story 6.43, Tasks 2.3 to
// 2.5; DL2, DL3, DL7, DL14; AC2, AC3, AC8 to AC10). Transport-free. ⛔ Who may READ: `appeal-family.ts`.
//
// ── The order of an add ──────────────────────────────────────────────────────────────────────────────────────────────────────────────────
//   the appeal's advisory key → the claim row → the REPLAY (the same id answers with the first result, also when the review has ended or the limit was reached
//   since) → the review is open → (staff) who takes the paper in → the limit of its channel → the row.
// ⚠ BOTH locks (F17): some closures hold the claim row and ⛔ the appeal key. ⛔ KMS, ⛔ storage under them: the caller has encrypted and stored before.
// ⚠ The helpline's code check holds the death's shared key until the caller's transaction ends (Trap 12): that key, then these two, in ONE transaction.
//
// ⛔ PII: the text and the storage keys arrive ALREADY ENCRYPTED. ⛔ An event, ⛔ a claim state: what a family sends changes nothing by itself.

import { and, asc, eq, isNotNull, isNull, notInArray, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { AppealId, ClaimAppealPaperId, ClaimAppealStatementId, ClaimId, PariwarId } from '../ids/index.js';
import {
  type AppealPaperChannel,
  type AppealPaperContentType,
  type AppealStatementChannel,
  type ClaimAppealPaperRow,
  type ClaimAppealStatementRow,
  claimAppealPapers,
  claimAppealStatements,
} from '../schema/claim_appeal_family.js';
import { type ClaimAppealRow } from '../schema/claim_appeals.js';
import { type ClaimRow } from '../schema/claims.js';
import { tookPartInClaimSql } from './appeal-eligibility.js';
import type { FamilyClaim } from './appeal-family.js';
import { hasRefusedBefore, refusedBeforeSql } from './appeal-family-sent.js';
import { clampLimit } from '../pagination.js';
import { appealAdvisoryLockKey } from './appeal-lock.js';
import { getAppealJourney } from './appeal-read.js';
import { isSameActorId } from './approver-own-visit.js';
import { type AppealFamilyRefusalReason, AppealFamilyRefusedError } from './errors.js';
import { latestPostingDistrictSql } from './fraud-flag-approval.js';
import { trusteeDecidesAppeal } from './lapse-exception-read.js';
import { lockClaimCase } from './read.js';

/** DL3 — per review and per channel: ten from the app and ten from staff, for texts and for papers alike. */
export const APPEAL_FAMILY_MAX_PER_CHANNEL = 10;

// ── Who takes a paper in (DL7) ───────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface PaperReceiver {
  readonly actorId: string;
  readonly displayName: string;
  readonly office: 'district_admin' | 'super_admin';
}

/**
 * ⭐ DL7 — the people who may take a paper in from this family, by name: the ACTIVE, NAMED District Admins of the member's latest posting district who did ⛔ refuse
 * the claim. One who approved it, or decided nothing, may (`-699` item 4). ⛔ The shepherds' list, which needs a phone number; ⛔ `isOriginalDecider`.
 * Where the district HAS an active District Admin and every one of them refused (`2026-12-30-737` Q2 B): the active, named Super Admins with a grant row in this
 * Pariwar and no part in the claim — they are who does the review — ⛔ on an appeal a trustee decides. A district with ⛔ District Admin at all: nobody.
 * ⭐ The page's list AND the check inside {@link addAppealPaper}, so the two cannot disagree. ⛔ Who refused is ever named.
 */
export async function listPaperReceivers(db: Db, pariwarId: PariwarId, claim: FamilyClaim): Promise<{ readonly district: string | null; readonly receivers: readonly PaperReceiver[] }> {
  const [p, c] = [sql`${pariwarId}::uuid`, sql`${claim.claimCaseId}::uuid`];
  const [posting] = (await db.execute<{ district: string | null }>(sql`SELECT ${latestPostingDistrictSql(p, sql`${claim.deceasedMemberId}::uuid`)} AS district`)).rows;
  const district = posting?.district ?? null;
  if (district === null) return { district, receivers: [] };
  const { rows: admins } = await db.execute<{ id: string; name: string | null; refused: boolean }>(sql`
    SELECT DISTINCT u.id, u.display_name AS name, ${refusedBeforeSql(p, c, sql`u.id::text`)} AS refused
      FROM role_grants g JOIN users u ON u.id = g.user_id
     WHERE g.pariwar_id = ${p} AND g.role = 'district_admin' AND g.scope_dimension = 'district' AND g.scope_value = ${district} AND u.status = 'active'`);
  const named = (r: { readonly name: string | null }): boolean => r.name !== null && r.name.trim() !== '';
  const byName = (rows: readonly { readonly id: string; readonly name: string | null }[], office: PaperReceiver['office']): PaperReceiver[] =>
    rows
      .filter(named)
      .map((r) => ({ actorId: r.id, displayName: r.name!, office }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName) || (a.actorId < b.actorId ? -1 : 1));
  if (admins.length === 0 || admins.some((a) => !a.refused)) return { district, receivers: byName(admins.filter((a) => !a.refused), 'district_admin') };
  if (await trusteeDecidesAppeal(db, pariwarId, claim)) return { district, receivers: [] };
  const { rows: supers } = await db.execute<{ id: string; name: string | null }>(sql`
    SELECT DISTINCT u.id, u.display_name AS name
      FROM role_grants g JOIN users u ON u.id = g.user_id
     WHERE g.pariwar_id = ${p} AND g.role = 'super_admin' AND u.status = 'active' AND NOT ${tookPartInClaimSql(p, c, sql`u.id::text`)}`);
  return { district, receivers: byName(supers, 'super_admin') };
}

// ── Adding (DL2, DL3) ────────────────────────────────────────────────────────────────────────────────────────────────────────────────────

interface AddBase {
  readonly pariwarId: PariwarId;
  readonly claimCaseId: ClaimId;
  readonly actorId: string;
  /** Snapshotted server-side for staff; `null` exactly for the app (DL4). */
  readonly actorDisplay: string | null;
}
export interface AddAppealStatementInput extends AddBase {
  readonly statementId: ClaimAppealStatementId;
  readonly channel: AppealStatementChannel;
  readonly familyWordsCiphertext: string;
}
export interface AddAppealPaperInput extends AddBase {
  readonly paperId: ClaimAppealPaperId;
  readonly channel: AppealPaperChannel;
  readonly objectKeyCiphertext: string;
  readonly contentType: AppealPaperContentType;
  readonly sizeBytes: number;
}
export interface AddedToAppeal {
  readonly at: Date;
  /** The same press again: ⛔ a second row. A replayed paper keeps the FIRST file, so the caller deletes the one it just stored. */
  readonly replayed: boolean;
}

const refuser = (claimCaseId: string) => (reason: AppealFamilyRefusalReason, detail: string) => new AppealFamilyRefusedError(claimCaseId, reason, detail);

/** The first result, when this id was already used for this claim and channel; `null` when it is free. ⛔ Free, ⛔ the same: `id_conflict`. */
async function replayOf(db: Db, table: 'text' | 'paper', pariwarId: PariwarId, id: string, claimCaseId: ClaimId, channel: string): Promise<AddedToAppeal | null> {
  const [row] =
    table === 'text'
      ? await db
          .select({ claimCaseId: claimAppealStatements.claimCaseId, channel: claimAppealStatements.channel, at: claimAppealStatements.recordedAt })
          .from(claimAppealStatements)
          .where(and(eq(claimAppealStatements.pariwarId, pariwarId), eq(claimAppealStatements.statementId, id as ClaimAppealStatementId)))
      : await db
          .select({ claimCaseId: claimAppealPapers.claimCaseId, channel: claimAppealPapers.channel, at: claimAppealPapers.uploadedAt })
          .from(claimAppealPapers)
          .where(and(eq(claimAppealPapers.pariwarId, pariwarId), eq(claimAppealPapers.paperId, id as ClaimAppealPaperId)));
  if (!row) return null;
  if (row.claimCaseId.toLowerCase() !== claimCaseId.toLowerCase() || row.channel !== channel) throw refuser(claimCaseId)('id_conflict', 'that id was used for something else');
  return { at: row.at, replayed: true };
}

/** How many this review already holds from one channel. */
async function countOf(db: Db, table: 'text' | 'paper', pariwarId: PariwarId, appealId: AppealId, channel: string): Promise<number> {
  const rows =
    table === 'text'
      ? await db
          .select({ id: claimAppealStatements.statementId })
          .from(claimAppealStatements)
          .where(and(eq(claimAppealStatements.pariwarId, pariwarId), eq(claimAppealStatements.appealId, appealId), eq(claimAppealStatements.channel, channel as AppealStatementChannel)))
      : await db
          .select({ id: claimAppealPapers.paperId })
          .from(claimAppealPapers)
          .where(and(eq(claimAppealPapers.pariwarId, pariwarId), eq(claimAppealPapers.appealId, appealId), eq(claimAppealPapers.channel, channel as AppealPaperChannel)));
  return rows.length;
}

async function openAppealOf(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<ClaimAppealRow> {
  const refuse = refuser(claimCaseId);
  const anchor = await getAppealJourney(db, pariwarId, claimCaseId);
  if (!anchor) throw refuse('no_appeal', 'no review was asked for on this claim');
  if (anchor.status !== 'open') throw refuse('review_finished', 'the review has ended');
  return anchor;
}

type AddTarget = Pick<AddBase, 'pariwarId' | 'claimCaseId'> & { readonly channel: string };

/** Every check of an add, in the header's order. A `replayed` answer needs nothing more. `mayAdd` — the staff's own check, once the review is known to be open. */
async function checkAdd(db: Db, table: 'text' | 'paper', input: AddTarget, id: string, mayAdd: () => Promise<void> = async () => {}): Promise<AddedToAppeal | ClaimAppealRow> {
  const replay = await replayOf(db, table, input.pariwarId, id, input.claimCaseId, input.channel);
  if (replay !== null) return replay;
  const anchor = await openAppealOf(db, input.pariwarId, input.claimCaseId);
  await mayAdd();
  if ((await countOf(db, table, input.pariwarId, anchor.appealId, input.channel)) >= APPEAL_FAMILY_MAX_PER_CHANNEL) {
    // Asked again: the precheck holds ⛔ lock, and the SAME id (the app's second send) may have become the tenth between the two reads. ⛔ "Full" for that.
    const late = await replayOf(db, table, input.pariwarId, id, input.claimCaseId, input.channel);
    if (late !== null) return late;
    throw refuser(input.claimCaseId)('full', 'the limit of this channel is reached');
  }
  return anchor;
}

/**
 * ⭐ The helpline asks this BEFORE it checks a code, so ⛔ code is spent on words that cannot be saved, and a save repeated after a lost answer needs ⛔ new code
 * (AC3). `null`: go on. The writer asks again under its locks.
 */
export async function precheckAppealStatement(db: Db, input: Pick<AddAppealStatementInput, 'pariwarId' | 'claimCaseId' | 'statementId' | 'channel'>): Promise<AddedToAppeal | null> {
  const found = await checkAdd(db, 'text', input, input.statementId);
  return 'replayed' in found ? found : null;
}

/** The same for a paper, BEFORE its file is read (Trap 7): ⛔ ten megabytes for a review that has ended, or from somebody who may ⛔ take it. */
export async function precheckAppealPaper(
  db: Db,
  input: Pick<AddAppealPaperInput, 'pariwarId' | 'paperId' | 'channel' | 'actorId'> & { readonly claim: FamilyClaim },
): Promise<AddedToAppeal | null> {
  const target = { pariwarId: input.pariwarId, claimCaseId: input.claim.claimCaseId, channel: input.channel };
  const found = await checkAdd(db, 'paper', target, input.paperId, async () => {
    if (input.channel === 'staff') await assertPaperReceiver(db, input.pariwarId, input.claim, input.actorId);
  });
  return 'replayed' in found ? found : null;
}

/** The locks, the claim, {@link checkAdd} under them, and the row. */
async function lockedAdd<T extends 'text' | 'paper'>(
  client: pg.PoolClient,
  table: T,
  input: (AddAppealStatementInput | AddAppealPaperInput) & { readonly channel: string },
  id: string,
  mayAdd: (db: Db, claimRow: ClaimRow) => Promise<void>,
  insert: (db: Db, claimRow: ClaimRow, anchor: ClaimAppealRow) => Promise<Date>,
): Promise<AddedToAppeal> {
  const refuse = refuser(input.claimCaseId);
  await client.query('SELECT pg_advisory_xact_lock($1)', [appealAdvisoryLockKey(input.pariwarId, input.claimCaseId).toString()]);
  const db = bindScopedDb(client);
  const claimRow = await lockClaimCase(db, input.pariwarId, input.claimCaseId);
  if (!claimRow) throw refuse('claim_not_found', 'no such claim in this Pariwar');
  const anchor = await checkAdd(db, table, input, id, () => mayAdd(db, claimRow));
  if ('replayed' in anchor) return anchor;
  // A savepoint: an id another Pariwar used is hidden by RLS above, and the failed insert must ⛔ take the caller's transaction with it (Trap 6).
  await client.query('SAVEPOINT appeal_family_add');
  try {
    const at = await insert(db, claimRow, anchor);
    await client.query('RELEASE SAVEPOINT appeal_family_add');
    return { at, replayed: false };
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT appeal_family_add');
    const e = err as { code?: string; cause?: { code?: string } };
    if ((e.code ?? e.cause?.code) === '23505') throw refuse('id_conflict', 'that id was used for something else');
    throw err;
  }
}

/** Add one text. @throws AppealFamilyRefusedError */
export async function addAppealStatement(client: pg.PoolClient, input: AddAppealStatementInput): Promise<AddedToAppeal> {
  return lockedAdd(
    client,
    'text',
    input,
    input.statementId,
    async () => {},
    async (db, claimRow, anchor) => {
      const [row] = await db
        .insert(claimAppealStatements)
        .values({
          statementId: input.statementId,
          appealId: anchor.appealId,
          claimCaseId: input.claimCaseId,
          pariwarId: input.pariwarId,
          deceasedMemberId: claimRow.deceasedMemberId,
          familyWordsCiphertext: input.familyWordsCiphertext,
          channel: input.channel,
          recordedByActorId: input.actorId,
          recordedByDisplay: input.actorDisplay,
        })
        .returning({ at: claimAppealStatements.recordedAt });
      return row!.at;
    },
  );
}

/**
 * Is this person the one a family may give a paper to (DL7)? The page asks before the file is read, the writer again under its locks.
 * @throws AppealFamilyRefusedError `paper_receiver_refused` — they refused the claim; `not_a_paper_receiver` — they are ⛔ on the list.
 */
export async function assertPaperReceiver(db: Db, pariwarId: PariwarId, claim: FamilyClaim, actorId: string): Promise<void> {
  const { receivers } = await listPaperReceivers(db, pariwarId, claim);
  if (receivers.some((r) => isSameActorId(r.actorId, actorId))) return;
  const refuse = refuser(claim.claimCaseId);
  if (await hasRefusedBefore(db, pariwarId, claim.claimCaseId, actorId)) throw refuse('paper_receiver_refused', 'this person refused the claim');
  throw refuse('not_a_paper_receiver', 'this person is not on the list of those who may take it');
}

/** Add one paper. @throws AppealFamilyRefusedError */
export async function addAppealPaper(client: pg.PoolClient, input: AddAppealPaperInput): Promise<AddedToAppeal> {
  return lockedAdd(
    client,
    'paper',
    input,
    input.paperId,
    async (db, claimRow) => {
      if (input.channel === 'staff') await assertPaperReceiver(db, input.pariwarId, claimRow, input.actorId);
    },
    async (db, claimRow, anchor) => {
      const [row] = await db
        .insert(claimAppealPapers)
        .values({
          paperId: input.paperId,
          appealId: anchor.appealId,
          claimCaseId: input.claimCaseId,
          pariwarId: input.pariwarId,
          deceasedMemberId: claimRow.deceasedMemberId,
          objectKeyCiphertext: input.objectKeyCiphertext,
          contentType: input.contentType,
          sizeBytes: input.sizeBytes,
          channel: input.channel,
          uploadedByActorId: input.actorId,
          uploadedByDisplay: input.actorDisplay,
        })
        .returning({ at: claimAppealPapers.uploadedAt });
      return row!.at;
    },
  );
}

// ── Darkening (DL14; `2026-12-30-737` Q3, `-738` item 3) ─────────────────────────────────────────────────────────────────────────────────

export interface DarkenAppealPaperInput {
  readonly pariwarId: PariwarId;
  readonly claimCaseId: ClaimId;
  readonly paperId: ClaimAppealPaperId;
  /** The storage key AS STORED that the caller drew from. */
  readonly drawnFromKeyCiphertext: string;
  readonly objectKeyCiphertext: string;
  readonly contentType: AppealPaperContentType;
  readonly sizeBytes: number;
  readonly actorId: string;
  readonly actorDisplay: string;
}

/**
 * Swap the stored file for its darkened copy, and put the first one's key aside until that file is deleted. ⛔ An advisory key: the row itself settles two readers
 * at once — the second UPDATE waits, then finds another key in the row and changes nothing.
 * @throws AppealFamilyRefusedError `paper_not_found` / `original_waiting` / `paper_changed`
 */
export async function darkenAppealPaper(db: Db, input: DarkenAppealPaperInput): Promise<ClaimAppealPaperRow> {
  const mine = and(eq(claimAppealPapers.pariwarId, input.pariwarId), eq(claimAppealPapers.claimCaseId, input.claimCaseId), eq(claimAppealPapers.paperId, input.paperId));
  const [row] = await db
    .update(claimAppealPapers)
    .set({
      objectKeyCiphertext: input.objectKeyCiphertext,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      darkenedAt: sql`clock_timestamp()`,
      darkenedByActorId: input.actorId,
      darkenedByDisplay: input.actorDisplay,
      originalKeyCiphertext: input.drawnFromKeyCiphertext,
      originalDeletedAt: null,
    })
    .where(and(mine, eq(claimAppealPapers.objectKeyCiphertext, input.drawnFromKeyCiphertext), isNull(claimAppealPapers.originalKeyCiphertext)))
    .returning();
  if (row) return row;
  const refuse = refuser(input.claimCaseId);
  const now = await getAppealPaper(db, input.pariwarId, input.claimCaseId, input.paperId);
  if (now === null) throw refuse('paper_not_found', 'no such paper on this claim');
  if (now.objectKeyCiphertext === input.drawnFromKeyCiphertext) throw refuse('original_waiting', 'the last file darkened is not deleted yet');
  throw refuse('paper_changed', 'the file is no longer the one the person drew on');
}

/** The first file is GONE: its key goes, and the moment stays. FALSE — another press already recorded it. */
export async function recordAppealPaperOriginalDeleted(
  db: Db,
  input: Pick<DarkenAppealPaperInput, 'pariwarId' | 'claimCaseId' | 'paperId'> & { readonly originalKeyCiphertext: string },
): Promise<boolean> {
  const done = await db
    .update(claimAppealPapers)
    .set({ originalKeyCiphertext: null, originalDeletedAt: sql`clock_timestamp()` })
    .where(
      and(
        eq(claimAppealPapers.pariwarId, input.pariwarId),
        eq(claimAppealPapers.claimCaseId, input.claimCaseId),
        eq(claimAppealPapers.paperId, input.paperId),
        eq(claimAppealPapers.originalKeyCiphertext, input.originalKeyCiphertext),
      ),
    )
    .returning({ paperId: claimAppealPapers.paperId });
  return done.length > 0;
}

export interface WaitingAppealPaperOriginal {
  readonly pariwarId: PariwarId;
  readonly claimCaseId: ClaimId;
  readonly paperId: ClaimAppealPaperId;
  readonly originalKeyCiphertext: string;
  readonly darkenedAt: Date;
}

/**
 * ⭐ Every darkened paper whose FIRST file is ⛔ yet recorded as gone, the oldest darkening first (code review; DL14, AC10). ⛔ Reader rule: the delete is owed
 * whoever may open the paper now — after the last answer NOBODY may, so the page's own retry can ⛔ reach it. Across every Pariwar: the jobs sweep asks on its
 * service pool and records each row in that row's own scope; a scoped caller sees its own Pariwar only.
 */
export async function selectAppealPaperOriginalsWaiting(
  db: Db,
  opts: { readonly limit: number; readonly excludePaperIds: readonly ClaimAppealPaperId[] },
): Promise<WaitingAppealPaperOriginal[]> {
  const waiting = isNotNull(claimAppealPapers.originalKeyCiphertext);
  const rows = await db
    .select({
      pariwarId: claimAppealPapers.pariwarId,
      claimCaseId: claimAppealPapers.claimCaseId,
      paperId: claimAppealPapers.paperId,
      originalKeyCiphertext: claimAppealPapers.originalKeyCiphertext,
      darkenedAt: claimAppealPapers.darkenedAt,
    })
    .from(claimAppealPapers)
    .where(opts.excludePaperIds.length === 0 ? waiting : and(waiting, notInArray(claimAppealPapers.paperId, [...opts.excludePaperIds])))
    .orderBy(asc(claimAppealPapers.darkenedAt), asc(claimAppealPapers.paperId))
    .limit(clampLimit(opts.limit, { default: 50, cap: 200 }));
  // Both are NOT NULL wherever a first file waits (`claim_appeal_papers_darkening_check`).
  return rows.map((r) => ({ ...r, originalKeyCiphertext: r.originalKeyCiphertext!, darkenedAt: r.darkenedAt! }));
}

// ── Reads — ciphertext AS STORED (the boundary decrypts, AFTER `familyAccess`) ──────────────────────────────────────────────────────────

export interface AppealFamilyRows {
  readonly statements: readonly ClaimAppealStatementRow[];
  readonly papers: readonly ClaimAppealPaperRow[];
}

/** Everything a family sent with this claim's review, oldest first. ⚠ Ask `familyAccess` FIRST. */
export async function listAppealFamily(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<AppealFamilyRows> {
  const statements = await db
    .select()
    .from(claimAppealStatements)
    .where(and(eq(claimAppealStatements.pariwarId, pariwarId), eq(claimAppealStatements.claimCaseId, claimCaseId)))
    .orderBy(asc(claimAppealStatements.recordedAt), asc(claimAppealStatements.statementId));
  const papers = await db
    .select()
    .from(claimAppealPapers)
    .where(and(eq(claimAppealPapers.pariwarId, pariwarId), eq(claimAppealPapers.claimCaseId, claimCaseId)))
    .orderBy(asc(claimAppealPapers.uploadedAt), asc(claimAppealPapers.paperId));
  return { statements, papers };
}

/** One paper, on ITS claim — or `null`. */
export async function getAppealPaper(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId, paperId: string): Promise<ClaimAppealPaperRow | null> {
  const [row] = await db
    .select()
    .from(claimAppealPapers)
    .where(and(eq(claimAppealPapers.pariwarId, pariwarId), eq(claimAppealPapers.claimCaseId, claimCaseId), eq(claimAppealPapers.paperId, paperId as ClaimAppealPaperId)))
    .limit(1);
  return row ?? null;
}

export interface MemberFamilyState {
  readonly maySendWords: boolean;
  readonly maySendPaper: boolean;
  /** ⚠ Only what came FROM THE APP (AC6): ⛔ that somebody told the helpline, ⛔ that a District Admin took a paper in. */
  readonly lastSentAt: Date | null;
}

/** AC1 — the app's two boxes: `null` unless the review is OPEN. ⛔ A word, a paper, a count. */
export async function readMemberFamilyState(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<MemberFamilyState | null> {
  const anchor = await getAppealJourney(db, pariwarId, claimCaseId);
  if (anchor?.status !== 'open') return null;
  const { statements, papers } = await listAppealFamily(db, pariwarId, claimCaseId);
  const words = statements.filter((s) => s.channel === 'member_app');
  const files = papers.filter((p) => p.channel === 'member_app');
  const times = [...words.map((s) => s.recordedAt.getTime()), ...files.map((p) => p.uploadedAt.getTime())];
  return {
    maySendWords: words.length < APPEAL_FAMILY_MAX_PER_CHANNEL,
    maySendPaper: files.length < APPEAL_FAMILY_MAX_PER_CHANNEL,
    lastSentAt: times.length === 0 ? null : new Date(Math.max(...times)),
  };
}
