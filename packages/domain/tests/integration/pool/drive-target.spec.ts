// The per-Pariwar DRIVE TARGET — live-DB integration (Story 11b.13; the setter's legs removed by Story 11b.18).
//
// Governance of record: `2026-09-07-204` cl.2, 3, 10 (nobody sets the target; the table stays) · `2026-09-04-190` cl.7(b)/(c) ·
// `-189` cl.3 · `2026-09-06-203` cl.5 · `2026-12-28-702`.
//
// ⛔ There is ⛔ no setter for the target: it is calculated. Legs that need a row in `pariwar_drive_target_schedule` insert one
// directly. What the calculated target shows is proven in `apps/api/tests/integration/public-pages/sahyog-drive.spec.ts`.
//
// What is proven here (`tests/pool/drive-target.test.ts` owns the pure half):
//   · (a) HIDDEN IS THE DEFAULT — a Pariwar with no configuration reveals the target to NOBODY (cl.7(b)).
//   · (b) THE KEPT TABLE'S OWN RULES — one open row per Pariwar; the money and window CHECKs.
//   · (c) THE KEPT WINDOW RESOLVER returns the row IN FORCE at `asOf`, ⛔ not merely the newest.
//   · (d) WHO MAY REVEAL — `super_admin` can; `pariwar_admin`, `district_admin` and `state_trustee` ⛔ cannot.
//   · (e) `member ≥ public` is REFUSED at the accessor AND by the DB CHECK.
//   · (f) the governance refusals are the ACCESSOR's — no rationale, no anchor, no display name.
//   · (g) the reveal is LAST-WRITE-WINS, by ruling.
//   · (h) TENANT ISOLATION — PARIWAR_B's rows are invisible under PARIWAR_A's scope.
//
// Heeds [[project_live_db_test_gotchas]]: asserts MEMBERSHIP / explicit values (⛔ never bare counts
// over a shared tenant), ⛔ never regenerates an applied migration, ⛔ never DROPs a schema.

import { randomUUID } from 'node:crypto';

import { and, eq } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { userId as toUserId } from '../../../src/ids/index.js';
import {
  DriveTargetVisibilityInvalidError,
  MAX_DRIVE_TARGET_INR,
  UngovernedDriveTargetChangeError,
  resolveDriveTargetVisibility,
  resolveEffectiveDriveTargetInr,
  setDriveTargetVisibility,
} from '../../../src/pool/index.js';
import type { EffectiveGrant } from '../../../src/rbac/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope } from '../_helpers.js';

const T0 = new Date('2026-06-01T00:00:00.000Z');
const DAY_MS = 24 * 60 * 60 * 1000;
const at = (n: number) => new Date(T0.getTime() + n * DAY_MS);

const ACTOR = toUserId('55555555-5555-5555-5555-555555555555');
const DISPLAY = 'Test Admin';

/**
 * A `pariwar_admin` grant.
 *
 * ⚠ No key is listed here, and that is the MECHANISM rather than a shortcut: `hasPermission` resolves a ROLE to its seeded bundle.
 * That is what makes the REVEAL denial below meaningful.
 */
function pariwarAdminGrants(pariwarId: string): EffectiveGrant[] {
  return [{ role: 'pariwar_admin', pariwarId, scopeDimension: 'pariwar', scopeValue: pariwarId }];
}

/** A `super_admin` grant — carries the reveal key, and only because `PERMISSION_CATALOG.keys` does. */
function superAdminGrants(pariwarId: string): EffectiveGrant[] {
  return [{ role: 'super_admin', pariwarId, scopeDimension: 'global', scopeValue: null }];
}

/** A `district_admin` grant — INERT on a pariwar-dimension key in both directions. */
function districtAdminGrants(pariwarId: string): EffectiveGrant[] {
  return [
    { role: 'district_admin', pariwarId, scopeDimension: 'district', scopeValue: randomUUID() },
  ];
}

/** A `state_trustee` grant — inert for the mirror-image reason (a broader ceiling). */
function stateTrusteeGrants(pariwarId: string): EffectiveGrant[] {
  return [{ role: 'state_trustee', pariwarId, scopeDimension: 'state', scopeValue: randomUUID() }];
}

/**
 * Run a statement expected to violate a DB constraint, and return the constraint NAME.
 *
 * ⚠ TWO gotchas, both load-bearing (carried from the masking spec, ⛔ not re-learned):
 *   (1) the constraint name is on `err.cause`, ⛔ not on the drizzle wrapper's own message — so
 *       `rejects.toThrow(/constraint_name/)` would ⛔ never match and the probe would be vacuous
 *       ([[project_domain_limit_clamp_and_savepoint_retry]]);
 *   (2) a failed statement ABORTS the enclosing transaction, so a second probe in the same tx would
 *       fail with *"current transaction is aborted"* carrying ⛔ NO constraint — a PASS-shaped
 *       `undefined` that silently makes every probe after the first meaningless.
 *   ⇒ each probe runs inside its own raw SAVEPOINT.
 */
let probeSeq = 0;
async function constraintOf(
  client: { query: (q: string) => Promise<unknown> },
  run: () => Promise<unknown>,
): Promise<string | undefined> {
  const sp = `probe_${String((probeSeq += 1))}`;
  await client.query(`SAVEPOINT ${sp}`);
  try {
    await run();
    await client.query(`RELEASE SAVEPOINT ${sp}`);
    return undefined;
  } catch (err) {
    await client.query(`ROLLBACK TO SAVEPOINT ${sp}`);
    return (err as { cause?: { constraint?: string } }).cause?.constraint;
  }
}

/** A row of the kept schedule table, inserted directly: nothing in the product writes one. */
function typedTargetRow(
  overrides: Partial<typeof schema.pariwarDriveTargetSchedule.$inferInsert> = {},
): typeof schema.pariwarDriveTargetSchedule.$inferInsert {
  return {
    pariwarId: PARIWAR_A,
    version: 1,
    targetInr: 500_000,
    effectiveFrom: at(0),
    effectiveUntil: null,
    ...overrides,
  };
}

/** The minimum governed reveal write. */
function visibilityInput(
  overrides: Partial<Parameters<typeof setDriveTargetVisibility>[1]> = {},
) {
  return {
    pariwarId: PARIWAR_A,
    visibility: { revealToMembers: true, revealToPublic: false },
    changedByActor: ACTOR,
    changedByDisplay: DISPLAY,
    rationale: 'Trust decision — members of this Pariwar may see the target.',
    auditId: randomUUID(),
    actorGrants: superAdminGrants(PARIWAR_A),
    now: at(0),
    ...overrides,
  };
}

describe.skipIf(!hasDatabase)('per-Pariwar drive target (PARIWAR_A scope)', () => {
  setupLiveDb();

  // ── (a) HIDDEN IS THE DEFAULT ─────────────────────────────────────────────────────────────────

  it('a Pariwar with no configuration has NO typed target and reveals the target to NOBODY', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);

    // ⭐ `null` is a first-class ABSENCE, ⛔ not an error.
    expect(await resolveEffectiveDriveTargetInr(tx, PARIWAR_A, at(1))).toBeNull();
    // ⭐⭐ FAIL-CLOSED — cl.7(b). ⚠ The deliberate OPPOSITE of the masking schedule's `D8-default`
    // FAIL-OPEN: an absent row here lands on NON-DISCLOSURE.
    expect(await resolveDriveTargetVisibility(tx, PARIWAR_A)).toEqual({
      revealToMembers: false,
      revealToPublic: false,
    });
  });

  // ── (b)(c) THE KEPT TABLE AND ITS READER ──────────────────────────────────────────────────────

  it('the resolver returns the row IN FORCE at asOf, ⛔ not merely the newest', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);

    await tx.insert(schema.pariwarDriveTargetSchedule).values([
      typedTargetRow({ effectiveUntil: at(10) }),
      // A zero-width `[T, T)` row, which the CHECK allows: it must never be in force, not even at T.
      typedTargetRow({ version: 2, targetInr: 1, effectiveFrom: at(5), effectiveUntil: at(5) }),
      typedTargetRow({ version: 3, targetInr: 750_000, effectiveFrom: at(10) }),
    ]);

    expect(await resolveEffectiveDriveTargetInr(tx, PARIWAR_A, at(0))).toBe(500_000); // the start is in the window
    expect(await resolveEffectiveDriveTargetInr(tx, PARIWAR_A, at(5))).toBe(500_000);
    expect(await resolveEffectiveDriveTargetInr(tx, PARIWAR_A, at(10))).toBe(750_000); // the end is not
    expect(await resolveEffectiveDriveTargetInr(tx, PARIWAR_A, at(20))).toBe(750_000);
    // Before the first window opens there is no target in force at all.
    expect(await resolveEffectiveDriveTargetInr(tx, PARIWAR_A, at(-1))).toBeNull();
  });

  it('the partial unique REFUSES a second open head', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);

    await tx.insert(schema.pariwarDriveTargetSchedule).values(typedTargetRow());

    expect(
      await constraintOf(client, () =>
        tx.insert(schema.pariwarDriveTargetSchedule).values({
          pariwarId: PARIWAR_A,
          version: 99,
          targetInr: 111,
          effectiveFrom: at(5),
          effectiveUntil: null,
        }),
      ),
    ).toBe('pariwar_drive_target_schedule_pariwar_current_uq');
  });

  it('the DB CHECKs are REAL — a raw insert of 0, of a negative, and of an absurd target all fail', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);

    // ⭐ With the setter gone these CHECKs are the table's only guard.
    for (const [value, constraint] of [
      [0, 'pariwar_drive_target_schedule_target_positive'],
      [-5, 'pariwar_drive_target_schedule_target_positive'],
      [MAX_DRIVE_TARGET_INR + 1, 'pariwar_drive_target_schedule_target_max'],
    ] as const) {
      expect(
        await constraintOf(client, () =>
          tx.insert(schema.pariwarDriveTargetSchedule).values({
            pariwarId: PARIWAR_A,
            version: 1,
            targetInr: value,
            effectiveFrom: at(0),
            effectiveUntil: null,
          }),
        ),
      ).toBe(constraint);
    }
    // ⭐ And the inverted-window guard, on the same table.
    expect(
      await constraintOf(client, () =>
        tx.insert(schema.pariwarDriveTargetSchedule).values({
          pariwarId: PARIWAR_A,
          version: 1,
          targetInr: 500,
          effectiveFrom: at(10),
          effectiveUntil: at(5),
        }),
      ),
    ).toBe('pariwar_drive_target_schedule_window_not_inverted');
  });

  // ── (d) WHO MAY REVEAL ────────────────────────────────────────────────────────────────────────

  it('⭐⭐ `pariwar_admin` ⛔ CANNOT reveal', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    // `2026-09-04-190` cl.7(c) reserves the disclosure act to the Trust.
    await expect(
      setDriveTargetVisibility(
        tx,
        visibilityInput({ actorGrants: pariwarAdminGrants(PARIWAR_A) }),
      ),
    ).rejects.toThrow(UngovernedDriveTargetChangeError);
    // And nothing was written.
    expect(await resolveDriveTargetVisibility(tx, PARIWAR_A)).toEqual({
      revealToMembers: false,
      revealToPublic: false,
    });
  });

  it('`super_admin` CAN reveal', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    const vis = await setDriveTargetVisibility(tx, visibilityInput());
    expect(vis.revealToMembers).toBe(true);
    expect(vis.revealToPublic).toBe(false);
  });

  it.each([
    ['district_admin', districtAdminGrants],
    ['state_trustee', stateTrusteeGrants],
  ])('%s ⛔ CANNOT reveal — inert in both directions', async (_role, grantsFn) => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await expect(
      setDriveTargetVisibility(tx, visibilityInput({ actorGrants: grantsFn(PARIWAR_A) })),
    ).rejects.toThrow(UngovernedDriveTargetChangeError);
  });

  // ── (e) `member ≥ public` ──────────────────────────────────────────────────────────────────────

  it('⭐⭐ public-revealed-while-member-hidden is REFUSED at the accessor', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await expect(
      setDriveTargetVisibility(
        tx,
        visibilityInput({ visibility: { revealToMembers: false, revealToPublic: true } }),
      ),
    ).rejects.toThrow(DriveTargetVisibilityInvalidError);
  });

  it('⭐ …and by the DB CHECK — a raw insert bypassing the accessor also fails', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    // ⚠ Family 5: an app rule on a disclosure boundary owes a constraint that mirrors it. ⛔ The
    // handler is not the only thing standing between the public and more than a member sees.
    expect(
      await constraintOf(client, () =>
        tx.insert(schema.pariwarDriveTargetVisibility).values({
          pariwarId: PARIWAR_A,
          revealToMembers: false,
          revealToPublic: true,
        }),
      ),
    ).toBe('pariwar_drive_target_visibility_member_ge_public');
  });

  it('the other THREE combinations are all expressible — the switches are INDEPENDENT (AC3)', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);

    for (const visibility of [
      { revealToMembers: false, revealToPublic: false },
      { revealToMembers: true, revealToPublic: false },
      { revealToMembers: true, revealToPublic: true },
    ]) {
      const row = await setDriveTargetVisibility(tx, visibilityInput({ visibility }));
      expect({
        revealToMembers: row.revealToMembers,
        revealToPublic: row.revealToPublic,
      }).toEqual(visibility);
    }
    // ⭐ And it moves in EVERY direction — a public reveal can be withdrawn.
    const back = await setDriveTargetVisibility(
      tx,
      visibilityInput({ visibility: { revealToMembers: false, revealToPublic: false } }),
    );
    expect(back.revealToPublic).toBe(false);
  });

  it('the reveal setter ⛔ CANNOT touch the schedule table', async () => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);

    await tx.insert(schema.pariwarDriveTargetSchedule).values(typedTargetRow());
    const readRows = () =>
      tx
        .select()
        .from(schema.pariwarDriveTargetSchedule)
        .where(eq(schema.pariwarDriveTargetSchedule.pariwarId, PARIWAR_A));
    const before = await readRows();
    expect(before).toHaveLength(1);

    await setDriveTargetVisibility(tx, visibilityInput());
    await setDriveTargetVisibility(
      tx,
      visibilityInput({ visibility: { revealToMembers: true, revealToPublic: true } }),
    );

    expect(await readRows()).toEqual(before);
  });

  // ── (f) THE GOVERNANCE REFUSALS ARE THE ACCESSOR'S ────────────────────────────────────────────

  it.each([
    ['a blank rationale', { rationale: '' }],
    ['a rationale of spaces only', { rationale: '   ' }],
    ['no audit anchor', { auditId: null }],
    // ⭐ Pass 2 — a MALFORMED anchor, ⛔ not merely a missing one. The column is `uuid` and
    // `auditId` is the one unbranded id on these inputs, so without a shape check this reached
    // Postgres as an unregistered `22P02` ⇒ the opaque 500 this module exists to avoid.
    ['a malformed (non-UUID) audit anchor', { auditId: 'audit-2026-09-06-001' }],
    ['an attributed change with no display name', { changedByDisplay: '' }],
    // ⭐⭐ A `super_admin`-only DISCLOSURE record attributed to no actor but bearing a human's name would read as made by someone
    // who did not make it.
    ['a system write carrying a human display name', { changedByActor: null }],
    ['grants that do not carry the key', { actorGrants: [] as EffectiveGrant[] }],
  ])('the REVEAL write refuses %s', async (_label, overrides) => {
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);
    await expect(
      setDriveTargetVisibility(tx, visibilityInput(overrides)),
    ).rejects.toThrow(UngovernedDriveTargetChangeError);
  });

  // ── (g) LAST WRITE WINS ───────────────────────────────────────────────────────────────────────

  it('⭐⭐ the REVEAL record is LAST-WRITE-WINS BY RULING (`-203` cl.5) — ⛔ no expectedVersion, and the second writer overwrites wholesale', async () => {
    // ⚠⛔ THIS PINS AN ABSENCE, DELIBERATELY. `setDriveTargetVisibility` carries ⛔ NO lost-update guard — no version,
    // no `updatedAt` precondition, no advisory lock. ⭐ That is a RULING, ⛔ not an oversight:
    // `2026-09-06-203` cl.5 declined to have the reveal record inherit `expectedVersion`, matching
    // the two sibling `super_admin`-only disclosure controls, whose accountability is the required
    // rationale + actor + display snapshot + the §1.5 audit chain rather than a version compare.
    //
    // ⭐ WHY IT IS WRITTEN DOWN AS A TEST. Three review layers across two passes each read this
    // absence as a defect and raised it; twice it was resolved by pointing at cl.5. An absence
    // cannot be read off the code, so it is asserted here — BigDev, code review Pass 2, decision D-A.
    // ⛔ If a future story ADDS a precondition, this test SHOULD fail: that is a governance change and
    // owes its own decision entry, ⛔ not a quiet patch.
    const { tx, client } = getTx();
    await enterAppScope(client, PARIWAR_A);

    // Writer A: members-only.
    await setDriveTargetVisibility(
      tx,
      visibilityInput({
        visibility: { revealToMembers: true, revealToPublic: false },
        rationale: 'A: members only, for now.',
      }),
    );

    // Writer B read the SAME prior state A did (there is no token by which it could prove that —
    // which is the point) and now publishes. ⭐ It is ACCEPTED.
    await setDriveTargetVisibility(
      tx,
      visibilityInput({
        visibility: { revealToMembers: true, revealToPublic: true },
        rationale: 'B: publish it.',
      }),
    );

    // ⭐ B WON WHOLESALE — both flags AND the rationale are B's. A's decision left ⛔ no trace in the
    // row; its trace is in the §1.5 audit chain, which is exactly what cl.5 relies on.
    expect(await resolveDriveTargetVisibility(tx, PARIWAR_A)).toEqual({
      revealToMembers: true,
      revealToPublic: true,
    });
    const rows = await tx
      .select()
      .from(schema.pariwarDriveTargetVisibility)
      .where(eq(schema.pariwarDriveTargetVisibility.pariwarId, PARIWAR_A));
    expect(rows).toHaveLength(1); // ⛔ upsert, ⛔ never a second row
    expect(rows[0]?.rationale).toBe('B: publish it.');
  });

  // ⚠⛔ Pass 2 — the "the permission key is the CATALOG's string" test that stood here MOVED to
  // `tests/pool/drive-target.test.ts`. Two defects, one cause: it compared each constant to a
  // HAND-TYPED LITERAL (i.e. precisely the "re-typed literal" its own title disclaimed — rename the
  // catalog key and it stayed green while every `hasPermission` check silently denied), and being
  // DB-free it was nonetheless trapped inside this `skipIf(!hasDatabase)` suite, so it did not run
  // at all without a live database. ⛔ Do not re-add a literal-comparison version here.

  // ── (h) TENANT ISOLATION ──────────────────────────────────────────────────────────────────────

  it('PARIWAR_B\'s target and reveal posture are INVISIBLE under PARIWAR_A\'s scope', async () => {
    const { tx, client } = getTx();

    // Seed B as superuser (RLS bypassed), BEFORE entering app scope.
    await tx.insert(schema.pariwarDriveTargetSchedule).values({
      pariwarId: PARIWAR_B,
      version: 1,
      targetInr: 42_000,
      effectiveFrom: at(0),
      effectiveUntil: null,
    });
    await tx.insert(schema.pariwarDriveTargetVisibility).values({
      pariwarId: PARIWAR_B,
      revealToMembers: true,
      revealToPublic: true,
    });

    // ⚠⛔ PROVE THE FIXTURE LANDED, ⛔ BEFORE entering scope (code review Pass 2). Without this the
    // visibility half of this test is FAIL-CLOSED-TAUTOLOGICAL: the expected value below is
    // byte-identical to `DEFAULT_DRIVE_TARGET_VISIBILITY`, which is what the resolver returns for
    // ANY zero-row read — including "the seed silently did nothing". The schedule half already had
    // its raw `select`; the visibility half did ⛔ not, so a dead fixture would have reported tenant
    // isolation as PROVEN.
    const seededB = await tx
      .select({ revealToPublic: schema.pariwarDriveTargetVisibility.revealToPublic })
      .from(schema.pariwarDriveTargetVisibility)
      .where(eq(schema.pariwarDriveTargetVisibility.pariwarId, PARIWAR_B));
    expect(seededB).toHaveLength(1);
    expect(seededB[0]?.revealToPublic).toBe(true);

    await enterAppScope(client, PARIWAR_A);

    // ⭐ Membership assertions, ⛔ never counts over the shared fixture.
    expect(await resolveEffectiveDriveTargetInr(tx, PARIWAR_B, at(1))).toBeNull();
    // ⭐⭐ AND B'S REVEAL DOES NOT LEAK ACROSS: an out-of-scope read lands on the FAIL-CLOSED
    // default, ⛔ never on B's `revealToPublic: true` — which the assertion above proved is really
    // there to leak.
    expect(await resolveDriveTargetVisibility(tx, PARIWAR_B)).toEqual({
      revealToMembers: false,
      revealToPublic: false,
    });
    const visibleVisibility = await tx
      .select({ pariwarId: schema.pariwarDriveTargetVisibility.pariwarId })
      .from(schema.pariwarDriveTargetVisibility)
      .where(eq(schema.pariwarDriveTargetVisibility.pariwarId, PARIWAR_B));
    expect(visibleVisibility).toEqual([]);
    const visible = await tx
      .select({ pariwarId: schema.pariwarDriveTargetSchedule.pariwarId })
      .from(schema.pariwarDriveTargetSchedule)
      .where(eq(schema.pariwarDriveTargetSchedule.pariwarId, PARIWAR_B));
    expect(visible).toEqual([]);
  });

  it('the open-head rule is PER PARIWAR — another tenant\'s open row does not block this one\'s', async () => {
    const { tx, client } = getTx();
    await tx.insert(schema.pariwarDriveTargetSchedule).values({
      pariwarId: PARIWAR_B,
      version: 1,
      targetInr: 42_000,
      effectiveFrom: at(0),
      effectiveUntil: null,
    });
    await enterAppScope(client, PARIWAR_A);
    await tx.insert(schema.pariwarDriveTargetSchedule).values(typedTargetRow());
    const mine = await tx
      .select()
      .from(schema.pariwarDriveTargetSchedule)
      .where(
        and(
          eq(schema.pariwarDriveTargetSchedule.pariwarId, PARIWAR_A),
          eq(schema.pariwarDriveTargetSchedule.version, 1),
        ),
      );
    expect(mine.map((r) => r.targetInr)).toEqual([500_000]);
  });
});
