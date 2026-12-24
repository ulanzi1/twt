// `holdsPariwarRole` — does an account hold a ROLE at `scope_dimension = 'pariwar'` at ONE Pariwar? (Story 14.1a's predicate,
// `-598` DL2; MOVED here by Story 6.22d — its second consumer, the fraud register's refer / impose actor checks, `-622` DL4 A.)
//
// ⛔ Lives OUTSIDE `rbac/`: that root is DB-free and called PURE by `apps/api/src/modules/rbac/index.ts`; this reads `role_grants`.
// Re-exported UNCHANGED from `disaster-window/lock.ts` (and so from the disaster-window barrel) — its callers there are untouched.

import { sql } from 'drizzle-orm';

import type { Db } from '../db.js';

/**
 * Does `actorId` hold `role` at `scope_dimension = 'pariwar'` at THIS Pariwar? A `super_admin` grant (`scope_dimension = 'global'`)
 * does NOT count — holding the KEY admits the route, only this grant lets the account act. Story 14.1a (DL11 A: `pariwar_admin`
 * signs; DL2 D-two: `trustee_panel` records) — the same predicate the 0240 triggers run (`pariwar_disaster_holds_role`); Story 6.22d
 * (DL4 A: `pariwar_admin` refers, `trustee_panel` imposes or declines, each AT the finding's Pariwar).
 */
export async function holdsPariwarRole(
  db: Db,
  actorId: string,
  pariwarId: string,
  role: 'pariwar_admin' | 'trustee_panel',
): Promise<boolean> {
  const [row] = (
    await db.execute<{ ok: boolean }>(
      sql`SELECT EXISTS (SELECT 1 FROM role_grants g WHERE g.user_id::text = ${actorId} AND g.pariwar_id = ${pariwarId}::uuid
            AND g.role = ${role} AND g.scope_dimension = 'pariwar') AS ok`,
    )
  ).rows;
  return row?.ok === true;
}
