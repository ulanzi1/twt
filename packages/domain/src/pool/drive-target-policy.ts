// Per-Pariwar DRIVE TARGET — who may SEE it (Story 11b.13; the setting half removed by Story 11b.18).
//
// Governance of record: `2026-09-07-204` **cl.2, 3, 10** (Trustee-ratified: the target is calculated, nobody sets it) ·
// `2026-09-04-190` **cl.7(b)/(c)** (Trustee-ratified: hidden until a Super Admin reveals it) · `2026-09-04-189` **cl.3**
// (*member ≥ public*) · `2026-09-06-203` **cl.5** (no version check on the reveal) · `2026-12-28-702` (what went, what stays).
//
// ── ⛔ NOBODY SETS THE TARGET ───────────────────────────────────────────────────────────────────────
// It is **assigned members × the pool's fixed amount**, worked out per drive in `public-read.ts`
// (`resolveDriveTargetForPublic` / `resolveDriveTargetForMembers`). Story 11b.13 shipped a setter for one typed figure per Pariwar,
// before that ruling; Story 11b.18 removed the setter and its permission key. ⛔ Do not add one back.
//
// ── WHAT IS HERE ──────────────────────────────────────────────────────────────────────────────────────
//   · {@link setDriveTargetVisibility} — the ONE write: REVEAL the target. `pariwar.manage_drive_target_visibility`,
//     ⛔ `super_admin` ONLY (cl.7(c)). Its readers {@link resolveDriveTargetVisibility} / {@link getDriveTargetVisibilityRow} are LIVE.
//     An absent row means HIDDEN from everyone — FAIL-CLOSED, deliberately the OPPOSITE of the masking schedule's `D8-default`.
//   · {@link resolveEffectiveDriveTargetRow} / {@link resolveEffectiveDriveTargetInr} — the readers of the old typed figure. KEPT with
//     their table by `-204` cl.10, and ⛔ called by nothing: see each.
//
// ⛔ THE REVEAL HAS NO VERSION CHECK (`-203` cl.5): the last save wins, by ruling. The optional `Idempotency-Key` lives at the HTTP
// boundary (`apps/api/src/modules/drive-target/handlers.ts`).
//
// The pure bounds + predicate live in `drive-target.ts`, so a surface that needs only those does not drag a database into its graph.
//
// ── Transaction contract (the masking / terms-and-conditions precedent) ─────────────────────────
// These accessors run their statements DIRECTLY on the passed `db` and do ⛔ NOT open their own
// transaction. RLS scope (`SET LOCAL app.pariwar_id`) is transaction-scoped, so any scoped caller is
// already inside one.

import { and, desc, eq, gt, isNull, lte, or } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { PariwarId, UserId } from '../ids/index.js';
import { hasPermission, type EffectiveGrant } from '../rbac/index.js';
import {
  type PariwarDriveTargetScheduleRow,
  pariwarDriveTargetSchedule,
} from '../schema/pariwar_drive_target_schedule.js';
import {
  type PariwarDriveTargetVisibilityRow,
  pariwarDriveTargetVisibility,
} from '../schema/pariwar_drive_target_visibility.js';
import {
  DEFAULT_DRIVE_TARGET_VISIBILITY,
  type DriveTargetVisibility,
  isRevealCombinationAllowed,
} from './drive-target.js';
import { DriveTargetVisibilityInvalidError, UngovernedDriveTargetChangeError } from './errors.js';

/**
 * ⭐ Is `value` a canonical UUID? — code review Pass 2.
 *
 * `auditId` is the one identifier on this input that is ⛔ NOT branded (every sibling is a
 * `PariwarId` / `UserId`), and the column is `uuid`. The emptiness guards below catch `null` and
 * `''`; without this, a plausible-looking `'audit-2026-09-06-001'` passes every governance check and
 * dies at Postgres as `22P02`, which is ⛔ not in the error-mapping registry ⇒ the opaque 500 this
 * module is built to avoid. ⛔ A shape check, ⛔ not an existence check — nothing here asserts the
 * anchor names a real audit row.
 */
function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/**
 * The permission key that gates REVEALING the target. ⛔ `super_admin` ONLY.
 *
 * ⭐ That is a RULING: cl.7(c) reserves the disclosure act to the Trust. ⛔ Do not grant it to `pariwar_admin`.
 */
export const DRIVE_TARGET_VISIBILITY_PERMISSION_KEY = 'pariwar.manage_drive_target_visibility';

// ── READS ───────────────────────────────────────────────────────────────────────────────────────

/**
 * The schedule row IN FORCE at `asOf`, or `null` when none is.
 *
 * ⛔ **NOTHING CALLS THIS, AND NOTHING WRITES ITS TABLE.** Since 2026-09-07 the target is calculated (`2026-09-07-204` cl.2), and
 * Story 11b.18 removed the setter. In production it can only answer `null`. Kept with the table by `-204` cl.10
 * (`2026-12-28-702` DL1). ⛔ Do not wire it to a screen: the typed figure would override the calculated one.
 *
 * ⚠ `null` is a first-class ABSENCE, ⛔ not an error: unlike `getEffectiveFixedAmount` (which throws, because an unset
 * contribution amount has no safe answer).
 *
 * The window predicate is `effective_from <= asOf AND (effective_until IS NULL OR asOf <
 * effective_until)` — the `resolveEffectiveFixedAmountRow` / `getEffectiveTc` shape, unchanged.
 * O(1) rows (`ORDER BY … LIMIT 1`), driven by the `(pariwar_id, effective_from)` index.
 */
export async function resolveEffectiveDriveTargetRow(
  db: Db,
  pariwarId: PariwarId,
  asOf: Date,
): Promise<PariwarDriveTargetScheduleRow | null> {
  const rows = await db
    .select()
    .from(pariwarDriveTargetSchedule)
    .where(
      and(
        eq(pariwarDriveTargetSchedule.pariwarId, pariwarId),
        lte(pariwarDriveTargetSchedule.effectiveFrom, asOf),
        or(
          isNull(pariwarDriveTargetSchedule.effectiveUntil),
          gt(pariwarDriveTargetSchedule.effectiveUntil, asOf),
        ),
      ),
    )
    .orderBy(
      desc(pariwarDriveTargetSchedule.effectiveFrom),
      desc(pariwarDriveTargetSchedule.version),
    )
    .limit(1);
  return rows[0] ?? null;
}

/**
 * The old typed target in force at `asOf`, in whole rupees — or `null` when none is.
 *
 * ⛔ **NOTHING CALLS THIS, AND NOTHING WRITES ITS TABLE.** Since 2026-09-07 the target is calculated (`2026-09-07-204` cl.2), and
 * Story 11b.18 removed the setter. In production it can only answer `null`. Kept with the table by `-204` cl.10
 * (`2026-12-28-702` DL1). ⛔ Do not wire it to a screen: the typed figure would override the calculated one.
 */
export async function resolveEffectiveDriveTargetInr(
  db: Db,
  pariwarId: PariwarId,
  asOf: Date,
): Promise<number | null> {
  const row = await resolveEffectiveDriveTargetRow(db, pariwarId, asOf);
  return row === null ? null : row.targetInr;
}

/**
 * The Pariwar's visibility row, or `null` when it has never been configured.
 *
 * ⚠ Prefer {@link resolveDriveTargetVisibility} on any read path that decides what to SHOW — it
 * resolves the absent row to the ruled default rather than leaving a `null` for a caller to
 * interpret, and a caller interpreting it is exactly how a fail-closed default becomes fail-open.
 */
export async function getDriveTargetVisibilityRow(
  db: Db,
  pariwarId: PariwarId,
): Promise<PariwarDriveTargetVisibilityRow | null> {
  const rows = await db
    .select()
    .from(pariwarDriveTargetVisibility)
    .where(eq(pariwarDriveTargetVisibility.pariwarId, pariwarId))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * The Pariwar's reveal posture — the ruled default when no row exists.
 *
 * ⭐⭐ AN ABSENT ROW IS **HIDDEN FROM EVERYONE** (cl.7(b)) — FAIL-CLOSED. ⚠⛔ Deliberately the
 * OPPOSITE of `resolveEffectiveNomineeBankMasking`, whose `null` means NOT MASKED because the Panel
 * ruled `D8-default` FAIL-OPEN (`2026-09-02-179` cl.1). ⛔ Do ⛔ not "align" the two on the strength
 * of their shared shape — see the schema header for why the two defaults point opposite ways.
 * ⇒ an RLS scope failure yielding zero rows lands on **non-disclosure**.
 */
export async function resolveDriveTargetVisibility(
  db: Db,
  pariwarId: PariwarId,
): Promise<DriveTargetVisibility> {
  const row = await getDriveTargetVisibilityRow(db, pariwarId);
  if (row === null) return DEFAULT_DRIVE_TARGET_VISIBILITY;
  return { revealToMembers: row.revealToMembers, revealToPublic: row.revealToPublic };
}

// ── THE GOVERNED WRITE: THE REVEAL ──────────────────────────────────────────────────────────────

export interface SetDriveTargetVisibilityInput {
  pariwarId: PariwarId;
  /** The two switches, as ONE value — so an ILLEGAL COMBINATION is checkable before any write. */
  visibility: DriveTargetVisibility;
  changedByActor: UserId | null;
  changedByDisplay: string | null;
  /** WHY. ⛔ Non-empty for EVERY change (system/seed included) — a disclosure decision is not a value swap. */
  rationale: string;
  auditId: string | null;
  /** Checked against {@link DRIVE_TARGET_VISIBILITY_PERMISSION_KEY} at `dimension: 'pariwar'`. */
  actorGrants?: readonly EffectiveGrant[];
  /** The write instant (`updated_at`). Injected, ⛔ never a clock read inside the accessor. */
  now: Date;
}

/**
 * Set the Pariwar's reveal switches — the `super_admin`-only disclosure act (cl.7(c)).
 *
 * ⛔⛔ **IT ⛔ CANNOT TOUCH THE TARGET.** The figure is calculated and is not a column on this table (D2), so a reveal
 * ⛔ never changes what is being revealed.
 *
 * ⭐ REFUSES public-revealed-while-member-hidden (`-189` cl.3) BEFORE the write; the DB CHECK
 * `pariwar_drive_target_visibility_member_ge_public` is the backstop. ⚠ ENFORCED, ⛔ not documented.
 *
 * ⚠ A PLAIN UPSERT, ⛔ not a schedule — this record has no version chain and no effective window
 * (`-203` cl.5, which also rules that it does ⛔ NOT inherit `expectedVersion`: there is no version
 * to compare). Its trail lives in the §1.5 audit chain, exactly as for the two sibling
 * `super_admin`-only disclosure controls (`pariwar_public_name_presentation` /
 * `pariwar_directory_publication`). ⛔ Do not infer a weaker posture — it is the SAME one.
 */
export async function setDriveTargetVisibility(
  db: Db,
  input: SetDriveTargetVisibilityInput,
): Promise<PariwarDriveTargetVisibilityRow> {
  if (!isRevealCombinationAllowed(input.visibility)) {
    throw new DriveTargetVisibilityInvalidError();
  }
  if (input.rationale.trim() === '') {
    throw new UngovernedDriveTargetChangeError('a rationale');
  }
  // ⭐ SHAPE, ⛔ not just presence (Pass 2) — see `isUuid` for why.
  if (input.auditId === null || input.auditId === '' || !isUuid(input.auditId)) {
    throw new UngovernedDriveTargetChangeError('an audit anchor (auditId) in canonical UUID form');
  }
  if (input.changedByActor !== null && (input.changedByDisplay ?? '').trim() === '') {
    throw new UngovernedDriveTargetChangeError("the actor's display name");
  }
  if (input.changedByActor === null && input.changedByDisplay !== null) {
    throw new UngovernedDriveTargetChangeError(
      'a null changedByDisplay for a null changedByActor (a system/seed write must not carry a human display name)',
    );
  }
  if (
    input.changedByActor !== null &&
    !hasPermission(input.actorGrants ?? [], DRIVE_TARGET_VISIBILITY_PERMISSION_KEY, {
      dimension: 'pariwar',
      value: input.pariwarId,
      pariwarId: input.pariwarId,
    })
  ) {
    // ⛔⛔ THIS IS THE DENIAL A `pariwar_admin` HITS. `-190` cl.7(c) reserves this to the Trust; the key is `super_admin` ONLY.
    throw new UngovernedDriveTargetChangeError(
      `the ${DRIVE_TARGET_VISIBILITY_PERMISSION_KEY} permission (the actor's grants do not carry it — this is a super_admin-only disclosure act under 2026-09-04-190 cl.7(c))`,
    );
  }

  const rows = await db
    .insert(pariwarDriveTargetVisibility)
    .values({
      pariwarId: input.pariwarId,
      revealToMembers: input.visibility.revealToMembers,
      revealToPublic: input.visibility.revealToPublic,
      changedByActor: input.changedByActor,
      changedByDisplay: input.changedByDisplay,
      rationale: input.rationale,
      auditId: input.auditId,
      createdAt: input.now,
      updatedAt: input.now,
    })
    .onConflictDoUpdate({
      target: pariwarDriveTargetVisibility.pariwarId,
      set: {
        revealToMembers: input.visibility.revealToMembers,
        revealToPublic: input.visibility.revealToPublic,
        changedByActor: input.changedByActor,
        changedByDisplay: input.changedByDisplay,
        rationale: input.rationale,
        auditId: input.auditId,
        updatedAt: input.now,
        // ⛔ `createdAt` is deliberately NOT in the update set — it records when this Pariwar's
        // reveal posture was FIRST configured, which is a different fact from when it last changed.
      },
    })
    .returning();

  const row = rows[0];
  if (row === undefined) {
    throw new Error('drive-target visibility upsert returned no row (unexpected)');
  }
  return row;
}
