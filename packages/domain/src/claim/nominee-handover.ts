// WHO gets the filing code and the memorial handover while a finding against a nominee stands, and closing the door on the one who had it
// (Story 6.22c, Task 4; DL9, AC8; Trustee-ratified `2026-12-25-649` Q3 (c) A: the person found no longer gets the filing code or the
// reminders; *"the other nominee gets them"*).
//
// The `claim_handover` step-up is held by the MEMBER (one row per member and action) and records ⛔ recipient (G7), so a live one cannot be
// traced to a nominee. It opens claim intake, the certificate and BANK DETAILS, and memorial writes; ⛔ not the family's bank statement, which
// needs no code (Story 7.25, `2026-12-31-760`): a person found can still send one while the phone is signed in. ⇒ when a finding names the
// person the code goes to NOW, the finding's own transaction deletes the step-up and every unused code.

import { sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import type { ClaimId, MemberId, NomineeVersionId, PariwarId } from '../ids/index.js';
import { intakeAdvisoryLockKey } from './icp-lock.js';
import { getEffectiveNomineeDeclaration, payeeOfDeclaration } from './nominee-effective.js';
import { nomineeVersionRootSql, readNomineeVersionHead, readNomineeVersionRoot } from './nominee-person.js';
import { readSuspicionRefusalRecipient } from './suspicion-refusal.js';

/** The step-up the nominee's code opens. ⚠ LOCKSTEP with `apps/api` `CLAIM_HANDOVER_ACTION_CONTEXT` (a unit test pins them equal). */
export const CLAIM_HANDOVER_STEP_UP_ACTION = 'claim_handover';

/**
 * Who the filing code and the memorial handover go to:
 *   · `at_death` — a `-239` refusal stands: the nominee the District Admin found in place at the death (`-262` FQ6 B). UNCHANGED, and FIRST;
 *   · `survivor` — a finding against a nominee stands: the rank-1 person of the declaration in force, ⛔ the member's current rank 1;
 *   · `latest`   — neither: the member's current rank-1 nominee, exactly as before this story (the caller reads them);
 *   · `none`     — nobody can be reached; the screen sends the family to the helpline.
 */
export type ClaimNomineeRecipient =
  | { readonly kind: 'at_death'; readonly versionId: NomineeVersionId }
  | { readonly kind: 'survivor'; readonly versionId: NomineeVersionId }
  | { readonly kind: 'latest' }
  | { readonly kind: 'none'; readonly because: 'at_death' | 'survivor' };

/** ⭐ DL9 — the ONE resolver. Ids only: the caller reads the ciphertext BY VERSION ID. */
export async function resolveClaimNomineeRecipient(db: Db, pariwarId: PariwarId, deceasedMemberId: MemberId): Promise<ClaimNomineeRecipient> {
  const refusal = await readSuspicionRefusalRecipient(db, pariwarId, deceasedMemberId);
  if (refusal !== null) return refusal.kind === 'at_death' ? refusal : { kind: 'none', because: 'at_death' };

  // EVERY claim of this death, open ones first and newest first within each — asked for ⛔ only when the death carries a nominee finding, so an
  // ordinary member costs one indexed read more than before. ⚠ ⛔ Only open claims (DL9 (2) as first worded, narrowed back by its dated line
  // on `-648`): a finding stands for the DEATH, so with every claim denied or closed the person found must ⛔ become `latest` again (`-649`
  // Q3 (c), Q7).
  const claimsOfDeath = await db.execute<{ claim_case_id: string; open: boolean }>(sql`
    SELECT nh_c.claim_case_id, nh_c.current_state NOT IN ('closed', 'denied') AS open
      FROM claims nh_c
     WHERE nh_c.pariwar_id = ${pariwarId}
       AND nh_c.deceased_member_id = ${deceasedMemberId}
       AND EXISTS (
         SELECT 1
           FROM claims nh_o
           JOIN claim_nominee_findings nh_f ON nh_f.pariwar_id = nh_o.pariwar_id AND nh_f.claim_case_id = nh_o.claim_case_id
          WHERE nh_o.pariwar_id = nh_c.pariwar_id
            AND nh_o.deceased_member_id = nh_c.deceased_member_id
            AND nh_f.kind = 'nominee_disqualified')
     ORDER BY open DESC, nh_c.created_at DESC, nh_c.claim_case_id
  `);
  let findingStands = false;
  // TRUE once an OPEN claim has said who the nominees are: a closed or denied claim's older answer is then ⛔ asked.
  let decidedByAnOpenClaim = false;
  for (const { claim_case_id: id, open } of claimsOfDeath.rows ?? []) {
    if (!open && decidedByAnOpenClaim) break;
    const declaration = await getEffectiveNomineeDeclaration(db, pariwarId, id as ClaimId);
    if (declaration.liveFindingIds.length === 0) continue; // set aside
    findingStands = true;
    const rankOne = payeeOfDeclaration(declaration.status) === 'nominees' ? declaration.entries.find((e) => e.rank === 1) : undefined;
    // ⚠ ANY claim's answer can be OLDER than a correction — a correction moves only its own claim's determination, so another claim, open or
    // closed, still names the version before it. The code goes to the latest correction of that person's entry, ⛔ to the number it replaced.
    if (rankOne) return { kind: 'survivor', versionId: await readNomineeVersionHead(db, pariwarId, rankOne.versionId) };
    if (open && declaration.status !== 'undetermined' && declaration.status !== 'unversioned') decidedByAnOpenClaim = true;
  }
  return findingStands ? { kind: 'none', because: 'survivor' } : { kind: 'latest' };
}

/** The ROOT of the person the code goes to now, or `null`. `latest` ⇒ the newest rank-1 version, as the memorial records it. */
async function currentRecipientRoot(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<string | null> {
  const recipient = await resolveClaimNomineeRecipient(db, pariwarId, memberId);
  if (recipient.kind === 'none') return null;
  if (recipient.kind !== 'latest') return readNomineeVersionRoot(db, pariwarId, recipient.versionId);
  const result = await db.execute<{ root: string | null }>(sql`
    SELECT ${nomineeVersionRootSql(sql`nr_v.version_id`)}::text AS root
      FROM (SELECT v.version_id FROM member_nominee_versions v
             WHERE v.pariwar_id = ${pariwarId} AND v.member_id = ${memberId} AND v.rank = 1
             ORDER BY v.version_no DESC LIMIT 1) nr_v
  `);
  return result.rows?.[0]?.root ?? null;
}

/**
 * Run `act` — which records a finding or a "same person" answer — and, if it names whoever the code goes to NOW, end what that person could
 * still use: the member's `claim_handover` step-up and every unused handover code. In the caller's transaction, under the death's intake key.
 * ⚠ A survivor in the middle of sending a certificate or a photo must ask for a new code (the accepted cost of DL9).
 */
export async function closingHandoverOn<T extends { readonly replayed: boolean }>(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  memberId: MemberId,
  foundRootVersionId: string,
  act: () => Promise<T>,
): Promise<T> {
  const db = bindScopedDb(client);
  const before = await currentRecipientRoot(db, pariwarId, memberId);
  const result = await act();
  if (!result.replayed && before === foundRootVersionId) {
    await client.query('DELETE FROM member_step_up_elevations WHERE member_id = $1 AND action_context = $2', [memberId, CLAIM_HANDOVER_STEP_UP_ACTION]);
    await client.query('DELETE FROM member_auth_otps WHERE member_id = $1 AND action_context = $2 AND consumed_at IS NULL', [
      memberId,
      CLAIM_HANDOVER_STEP_UP_ACTION,
    ]);
  }
  return result;
}

/**
 * ⭐ Mint or spend a handover code so that ⛔ finding can slip between: a SHARED hold on the death's intake key, which every finding takes
 * EXCLUSIVELY and first. Either the finding is already committed — and `fn` sees the new recipient — or it waits, and then finds the code or
 * the step-up `fn` left and deletes it. SESSION-level on the caller's own client, released in `finally`: ⛔ held while a text is delivered.
 * ⚠ `fn` must ⛔ take the same key, and must ⛔ call the KMS.
 *
 * ⭐ `inTransaction` MUST be true when the caller's client is inside a transaction: a failed statement in `fn` then aborts it, the unlock fails
 * too, and ⛔ ROLLBACK releases a session lock — the pooled connection would keep it, and every finding and intake for the death would hang.
 * A savepoint puts the transaction back before the unlock.
 */
export async function withHandoverHold<T>(
  client: pg.PoolClient,
  pariwarId: PariwarId,
  memberId: MemberId,
  fn: () => Promise<T>,
  options: { readonly inTransaction?: boolean } = {},
): Promise<T> {
  const key = intakeAdvisoryLockKey(pariwarId, memberId).toString();
  await client.query('SELECT pg_advisory_lock_shared($1)', [key]);
  try {
    if (options.inTransaction !== true) return await fn();
    await client.query('SAVEPOINT handover_hold');
    try {
      const result = await fn();
      await client.query('RELEASE SAVEPOINT handover_hold');
      return result;
    } catch (err) {
      await client.query('ROLLBACK TO SAVEPOINT handover_hold');
      throw err;
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock_shared($1)', [key]);
  }
}
