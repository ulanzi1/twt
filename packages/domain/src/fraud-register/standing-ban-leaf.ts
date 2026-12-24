// Story 6.22d — the STANDING-BAN LEAF (DL7 A, DL8 A; TR13). Two reads of one member's ban, in the CALLER's scope transaction:
//   · `readStandingBanForMember` — an IMPOSED, ⛔ lifted ban keys this `member_id` (the restore guard in `moderateMember`, AC7;
//     the member status flag `fraud_ban_standing`, AC12);
//   · `readImposedBanForMember`  — ANY imposed ban (standing OR lifted) keys it (the intake door, AC8: a lifted-but-not-restored
//     member is still terminated, and once restored the door admits by its own `removed` arm).
//
// ⚠ A LEAF: imports `drizzle-orm` and the `Db` TYPE only (⛔ `member/`, ⛔ `claim/`, ⛔ any other `fraud-register/` module) — the
// restore guard sits in `member/moderation/write.ts` and the door in `claim/icp.ts`; a `member/` import of a module that imports
// `claim/` re-creates the member → claim runtime init cycle, which typecheck cannot see ([[project_type_only_import_cycle_trap]]).
//
// RLS: read in the member's OWN Pariwar scope — the key is visible there by `key_pariwar_id`, the ban's steps by 0241's read
// policy (a key names this Pariwar). ⛔ servicePool.

import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';

/** The ban a read found. */
export interface MemberBanLeafRow {
  readonly banId: string;
  /** The ban's ORIGIN Pariwar. */
  readonly banPariwarId: string;
  readonly lifted: boolean;
}

async function readBanForMember(db: Db, memberId: string, standingOnly: boolean): Promise<MemberBanLeafRow | null> {
  const result = await db.execute<{ ban_id: string; ban_pariwar_id: string; lifted: boolean }>(sql`
    SELECT k.ban_id, k.ban_pariwar_id,
           EXISTS (SELECT 1 FROM fraud_register_ban_steps l WHERE l.ban_id = k.ban_id AND l.step = 'lifted') AS lifted
      FROM fraud_register_ban_keys k
     WHERE k.key_kind = 'member_id'
       AND k.key_value = ${memberId.toLowerCase()}
       AND EXISTS (SELECT 1 FROM fraud_register_ban_steps i WHERE i.ban_id = k.ban_id AND i.step = 'imposed')
     ORDER BY lifted ASC, k.created_at DESC
     LIMIT 1
  `);
  const row = result.rows?.[0];
  if (!row) return null;
  if (standingOnly && row.lifted) return null;
  return { banId: row.ban_id, banPariwarId: row.ban_pariwar_id, lifted: row.lifted === true };
}

/** An IMPOSED and ⛔ LIFTED ban keys this membership (N7 — the restore guard; the status flag). */
export async function readStandingBanForMember(db: Db, memberId: string): Promise<MemberBanLeafRow | null> {
  return readBanForMember(db, memberId, true);
}

/** ANY imposed ban — standing or lifted — keys this membership (DL8 A — the intake door's conjunct). */
export async function readImposedBanForMember(db: Db, memberId: string): Promise<MemberBanLeafRow | null> {
  return readBanForMember(db, memberId, false);
}

/**
 * AS OF `at` (AC12 — the validity payload's `fraud_ban_standing` flag, read at the payload's pinned instant so a historic replay keeps
 * its hash after a later lift): an IMPOSED ban keys this membership whose `imposed` step is at or before `at` and whose `lifted`
 * step, if any, is after `at`. Uses the steps' `acted_at` (the transaction's time — the same clock as the member events the
 * payload's other reads are bounded by).
 */
export async function readStandingBanForMemberAt(db: Db, memberId: string, at: Date): Promise<MemberBanLeafRow | null> {
  const result = await db.execute<{ ban_id: string; ban_pariwar_id: string }>(sql`
    SELECT k.ban_id, k.ban_pariwar_id
      FROM fraud_register_ban_keys k
     WHERE k.key_kind = 'member_id'
       AND k.key_value = ${memberId.toLowerCase()}
       AND EXISTS (SELECT 1 FROM fraud_register_ban_steps i
                    WHERE i.ban_id = k.ban_id AND i.step = 'imposed' AND i.acted_at <= ${at.toISOString()}::timestamptz)
       AND NOT EXISTS (SELECT 1 FROM fraud_register_ban_steps l
                        WHERE l.ban_id = k.ban_id AND l.step = 'lifted' AND l.acted_at <= ${at.toISOString()}::timestamptz)
     ORDER BY k.created_at DESC
     LIMIT 1
  `);
  const row = result.rows?.[0];
  return row ? { banId: row.ban_id, banPariwarId: row.ban_pariwar_id, lifted: false } : null;
}
