// WHO a declaration version is about — the ROOT of its correction chain (Story 6.22c; DL3, N1). A LEAF: SQL and ids only.
//
// `corrects_version_id` is set ONLY by an approved correction (0119's CHECK keeps it NULL on every `source = 'member'` version), so a chain
// links CORRECTIONS of one entry and nothing else (G2): a member who declared the same person twice leaves two unrelated roots. ⇒ A root says
// "the same entry, corrected"; ⛔ it never says that two entries are ⛔ the same person. That is a District Admin's answer, ⛔ a computation —
// and ⛔ no name is read here.
//
// ⚠⚠ IMPORT DISCIPLINE: `nominee-effective.ts` imports THIS module ⇒ it must ⛔ never reach `claim/events.ts` (the TDZ cycle).

import { type SQL, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { NomineeVersionId, PariwarId } from '../ids/index.js';

/**
 * The root version id of `versionId`, as a scalar SQL expression (NULL for an unknown version). The argument is raw SQL — an outer column or a
 * bound parameter; the aliases `np_up` / `np_v` are unique to this fragment. The FK on `corrects_version_id` and the append-only guard make
 * a cycle impossible; the depth bound is a belt.
 */
export function nomineeVersionRootSql(versionId: SQL): SQL {
  return sql`(
    WITH RECURSIVE np_up AS (
      SELECT np_v.version_id, np_v.corrects_version_id, 1 AS depth
        FROM member_nominee_versions np_v
       WHERE np_v.version_id = ${versionId}
      UNION ALL
      SELECT np_v.version_id, np_v.corrects_version_id, np_up.depth + 1
        FROM np_up
        JOIN member_nominee_versions np_v ON np_v.version_id = np_up.corrects_version_id
       WHERE np_up.depth < 1000
    )
    SELECT np_up.version_id FROM np_up WHERE np_up.corrects_version_id IS NULL LIMIT 1
  )`;
}

/** The root of one version, or `null` when the version is ⛔ visible in this Pariwar. */
export async function readNomineeVersionRoot(db: Db, pariwarId: PariwarId, versionId: string): Promise<NomineeVersionId | null> {
  const result = await db.execute<{ root: string | null }>(sql`
    SELECT ${nomineeVersionRootSql(sql`v.version_id`)}::text AS root
      FROM member_nominee_versions v
     WHERE v.pariwar_id = ${pariwarId} AND v.version_id = ${versionId}::uuid
  `);
  return (result.rows?.[0]?.root ?? null) as NomineeVersionId | null;
}

/**
 * The LATEST correction of the entry `versionId` belongs to — itself when the entry was ⛔ corrected. Read from the entry's ROOT, so a
 * correction made beside this one (two claims each correcting the same version) is seen too.
 */
export async function readNomineeVersionHead(db: Db, pariwarId: PariwarId, versionId: NomineeVersionId): Promise<NomineeVersionId> {
  const root = await readNomineeVersionRoot(db, pariwarId, versionId);
  if (root === null) return versionId;
  const result = await db.execute<{ head: string }>(sql`
    WITH RECURSIVE np_down AS (
      SELECT np_v.version_id, np_v.version_no, 1 AS depth
        FROM member_nominee_versions np_v
       WHERE np_v.pariwar_id = ${pariwarId} AND np_v.version_id = ${root}::uuid
      UNION ALL
      SELECT np_v.version_id, np_v.version_no, np_down.depth + 1
        FROM np_down
        JOIN member_nominee_versions np_v ON np_v.corrects_version_id = np_down.version_id
       WHERE np_down.depth < 1000
    )
    SELECT np_down.version_id::text AS head FROM np_down ORDER BY np_down.version_no DESC, np_down.depth DESC LIMIT 1
  `);
  return (result.rows?.[0]?.head ?? versionId) as NomineeVersionId;
}
