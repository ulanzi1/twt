// Story 13.9 — a draft goes when the person joins (AC11), when they are erased (AC14) and on day 30 (AC12).
// ⛔ The `member/` barrel here: `member/anonymize.ts` imports this file.

import { and, eq, inArray, or } from 'drizzle-orm';
import type pg from 'pg';

import type { Db } from '../db.js';
import type { MemberId, PariwarId, RegistrationDraftId } from '../ids/index.js';
import { memberIdentities } from '../schema/member_identities.js';
import { registrationDraftRefusals, registrationDrafts } from '../schema/registration_drafts.js';
import { removeRegistrationDrafts } from './remove.js';

interface PersonOfDraft {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
}

/** The person's stored number index. Erasure keeps it (the rejoin lock), so it is there whenever this runs. */
async function numberIndexesOf(db: Db, p: PersonOfDraft): Promise<string[]> {
  const rows = await db
    .select({ index: memberIdentities.mobileBlindIndex })
    .from(memberIdentities)
    .where(and(eq(memberIdentities.pariwarId, p.pariwarId), eq(memberIdentities.memberId, p.memberId)));
  return rows.map((r) => r.index);
}

async function removeDraftsOn(db: Db, p: PersonOfDraft, numberIndexes: readonly string[]): Promise<RegistrationDraftId[]> {
  const rows = await db
    .select({ draftId: registrationDrafts.draftId })
    .from(registrationDrafts)
    .where(
      and(
        eq(registrationDrafts.pariwarId, p.pariwarId),
        or(inArray(registrationDrafts.mobileBlindIndex, [...numberIndexes]), eq(registrationDrafts.acceptedMemberId, p.memberId)),
      ),
    );
  return removeRegistrationDrafts(db, p.pariwarId, rows.map((r) => r.draftId));
}

/** Submit: every draft on this person's number, decided or not, expired or not, and any they accepted. */
export async function removeDraftsOfMember(db: Db, p: PersonOfDraft): Promise<RegistrationDraftId[]> {
  return removeDraftsOn(db, p, await numberIndexesOf(db, p));
}

/** Erasure: the drafts, and what was kept of a refusal on their number. The disowned mark holds ids only and stays. */
export async function eraseRegistrationDraftsOfMember(db: Db, p: PersonOfDraft): Promise<void> {
  const numberIndexes = await numberIndexesOf(db, p);
  await removeDraftsOn(db, p, numberIndexes);
  await db
    .delete(registrationDraftRefusals)
    .where(and(eq(registrationDraftRefusals.pariwarId, p.pariwarId), inArray(registrationDraftRefusals.mobileBlindIndex, numberIndexes)));
}

/**
 * The hourly job: drafts past day 30, whatever their state, the oldest first.
 * DELIBERATE (checklist family 9): it reads every Pariwar's rows, on the job's own BYPASSRLS login, ids only; the caller proves the login can
 * see them first. Re-examine if it ever returns more than ids.
 */
export async function expiredRegistrationDrafts(
  q: Pick<pg.Pool, 'query'>,
  limit: number,
): Promise<ReadonlyArray<{ readonly pariwarId: PariwarId; readonly draftId: RegistrationDraftId }>> {
  const { rows } = await q.query<{ pariwar_id: PariwarId; draft_id: RegistrationDraftId }>(
    `SELECT pariwar_id, draft_id FROM registration_drafts WHERE expires_at <= clock_timestamp() ORDER BY expires_at, draft_id LIMIT $1`,
    [limit],
  );
  return rows.map((r) => ({ pariwarId: r.pariwar_id, draftId: r.draft_id }));
}

/**
 * The hourly job: every refusal's record past its date, in every Pariwar. Returns how many went.
 * DELIBERATE (checklist family 9): one DELETE across every Pariwar, on the job's own BYPASSRLS login, on the date alone; it returns a count and
 * reads no row. The caller proves the login can see them first. Re-examine if it ever takes any other condition or returns anything of a row.
 */
export async function purgeExpiredRefusals(q: Pick<pg.Pool, 'query'>): Promise<number> {
  const { rowCount } = await q.query(`DELETE FROM registration_draft_refusals WHERE delete_after <= clock_timestamp()`);
  return rowCount ?? 0;
}
