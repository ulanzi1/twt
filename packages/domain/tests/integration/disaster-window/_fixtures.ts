// Shared disaster-window fixtures — Story 14.1a (AC11; N5's fixture ripple, F14). Not a `.spec.ts`, so vitest does not collect it.
//
// Under 0240 a window rests on a LIVE recorded Trustee Panel decision (recorded by one `trustee_panel` account, confirmed by
// ANOTHER — DL2 "D-two"), and only an account holding a `pariwar_admin` grant at the Pariwar signs (DL11 A), neither of whom is the
// decision's recorder or confirmer (N3). `role_grants.user_id` has an FK to `users` (0005), so every fake actor gets a `users` row
// and a grant at `scope_dimension = 'pariwar'`. Seeding runs as the SUPERUSER (RLS bypassed) and restores the caller's role —
// `app.pariwar_id` survives `RESET ROLE` in one transaction, so a `twt_app` scope comes back as it was.
//
// ⚠ ONE decision rests ONE window (DL10 B): `declareWindow` records a FRESH decision per call.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';

import type { Db } from '../../../src/db.js';
import {
  confirmDisasterDecision,
  confirmDisasterWindow,
  decisionMaxValidUntilSql,
  proposeDisasterWindow,
  readClockNow,
  recordDisasterDecision,
} from '../../../src/disaster-window/index.js';
import type { PariwarId } from '../../../src/ids/index.js';
import type { PariwarDisasterDecisionRow } from '../../../src/schema/pariwar_disaster_windows.js';

/** Three Pariwar Admin accounts (the carriers) — 14.1's fake signers, now real `users` rows with a `pariwar_admin` grant. */
export const ALICE = '0a000000-0000-4000-8000-00000000000a';
export const BOB = '0b000000-0000-4000-8000-00000000000b';
export const CAROL = '0c000000-0000-4000-8000-00000000000c';
/** Three Trustee Panel accounts — any one records, any OTHER confirms (DL2 D-two). */
export const TRUSTEE_1 = '0d000000-0000-4000-8000-0000000000d1';
export const TRUSTEE_2 = '0d000000-0000-4000-8000-0000000000d2';
export const TRUSTEE_3 = '0d000000-0000-4000-8000-0000000000d3';

export const CARRIERS = [ALICE, BOB, CAROL] as const;
export const TRUSTEES = [TRUSTEE_1, TRUSTEE_2, TRUSTEE_3] as const;

/** Three carriers and three trustees — a set of accounts a spec acts as. */
export interface ActorSet {
  readonly carriers: readonly [string, string, string];
  readonly trustees: readonly [string, string, string];
}
/** The shared, fixed accounts the BEGIN/ROLLBACK specs use (their `users` rows only ever exist inside a rolled-back transaction). */
export const SHARED_ACTORS: ActorSet = { carriers: CARRIERS, trustees: TRUSTEES };
/**
 * A PRIVATE set of accounts (fresh ids) for an OWN-COMMITTING spec. ⚠ Those specs commit their `users` rows and sweep them in an `afterAll`;
 * on the SHARED fixed ids that sweep races the other files' rolled-back `INSERT users … ON CONFLICT DO NOTHING` + `role_grants` insert
 * (the row seen at the insert is gone by the grant's foreign-key check ⇒ a 23503 red in a file that did nothing wrong). Private ids
 * touch nobody else's rows.
 */
export function privateActors(): ActorSet {
  return {
    carriers: [randomUUID(), randomUUID(), randomUUID()],
    trustees: [randomUUID(), randomUUID(), randomUUID()],
  };
}

const DISPLAY: Record<string, string> = {
  [ALICE]: 'Alice Admin',
  [BOB]: 'Bob Admin',
  [CAROL]: 'Carol Admin',
  [TRUSTEE_1]: 'Trustee One',
  [TRUSTEE_2]: 'Trustee Two',
  [TRUSTEE_3]: 'Trustee Three',
};
export function displayOf(actorId: string): string {
  return DISPLAY[actorId] ?? 'Test Account';
}

/** Run `fn` as the superuser, then restore the caller's role (the scope setting survives). */
async function asOwner<T>(tx: Db, fn: () => Promise<T>): Promise<T> {
  const [row] = (await tx.execute<{ r: string }>(sql`SELECT current_user AS r`)).rows;
  const wasApp = row?.r === 'twt_app';
  if (wasApp) await tx.execute(sql`RESET ROLE`);
  try {
    return await fn();
  } finally {
    if (wasApp) await tx.execute(sql`SET LOCAL ROLE twt_app`);
  }
}

/** A `users` row + a `role` grant at `scope_dimension = 'pariwar'` at `pariwarId` (idempotent). */
export async function seedGrant(tx: Db, pariwarId: string, userId: string, role: 'pariwar_admin' | 'trustee_panel' | 'super_admin'): Promise<void> {
  await asOwner(tx, async () => {
    await tx.execute(
      sql`INSERT INTO users (id, display_name) VALUES (${userId}::uuid, ${displayOf(userId)}) ON CONFLICT (id) DO NOTHING`,
    );
    const dim = role === 'super_admin' ? 'global' : 'pariwar';
    await tx.execute(sql`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension)
      SELECT ${userId}::uuid, ${pariwarId}::uuid, ${role}, ${dim}::scope_dimension
       WHERE NOT EXISTS (SELECT 1 FROM role_grants WHERE user_id = ${userId}::uuid AND pariwar_id = ${pariwarId}::uuid AND role = ${role}
                           AND scope_dimension = ${dim}::scope_dimension)`);
  });
}

export async function seedPariwarAdmin(tx: Db, pariwarId: string, userId: string): Promise<void> {
  await seedGrant(tx, pariwarId, userId, 'pariwar_admin');
}
export async function seedTrustee(tx: Db, pariwarId: string, userId: string): Promise<void> {
  await seedGrant(tx, pariwarId, userId, 'trustee_panel');
}

/** The three carriers and the three trustees at `pariwarId`. */
export async function seedDisasterActors(tx: Db, pariwarId: string, actors: ActorSet = SHARED_ACTORS): Promise<void> {
  for (const a of actors.carriers) await seedPariwarAdmin(tx, pariwarId, a);
  for (const t of actors.trustees) await seedTrustee(tx, pariwarId, t);
}

export interface DecisionOpts {
  readonly cap?: number;
  readonly validFrom?: Date;
  readonly validUntil?: Date;
  readonly ref?: string;
  readonly recorder?: string;
  /** `null` = leave it PENDING (unconfirmed). */
  readonly confirmer?: string | null;
  /** The accounts to seed and act as (default: the shared fixed ones). */
  readonly actors?: ActorSet;
}

/**
 * Record (TRUSTEE_1) and confirm (TRUSTEE_2) a decision through the DOMAIN — a LIVE decision by default: cap 500, from one minute
 * ago until the longest period the CHECK allows (30 days' lead + 12 IST months). Seeds the actors first.
 */
export async function recordLiveDecision(tx: Db, pariwarId: PariwarId, opts: DecisionOpts = {}): Promise<PariwarDisasterDecisionRow> {
  const actors = opts.actors ?? SHARED_ACTORS;
  await seedDisasterActors(tx, pariwarId, actors);
  const now = await readClockNow(tx);
  const validFrom = opts.validFrom ?? new Date(now.getTime() - 60_000);
  let validUntil = opts.validUntil;
  if (validUntil === undefined) {
    const [r] = (await tx.execute<{ m: Date | string }>(sql`SELECT ${decisionMaxValidUntilSql(validFrom)} AS m`)).rows;
    validUntil = r!.m instanceof Date ? r!.m : new Date(r!.m);
  }
  const recorder = opts.recorder ?? actors.trustees[0];
  const d = await recordDisasterDecision(tx, {
    pariwarId,
    actorId: recorder,
    actorDisplay: displayOf(recorder),
    decisionRef: opts.ref ?? `Panel minute ${randomUUID().slice(0, 8)}`,
    maxMonthlyClaimCap: opts.cap ?? 500,
    validFrom,
    validUntil,
    summary: 'The Trustee Panel decided to pace collections after the flood.',
  });
  if (opts.confirmer === null) return d;
  const confirmer = opts.confirmer ?? actors.trustees[1];
  return confirmDisasterDecision(tx, { pariwarId, decisionId: d.decisionId, actorId: confirmer, actorDisplay: displayOf(confirmer) });
}

export interface WindowOpts {
  readonly decisionId?: string;
  readonly actor?: string;
  readonly effectiveFrom?: Date;
  readonly months?: number;
  readonly cap?: number;
  readonly label?: string;
  /** The accounts to act as: the proposer is `carriers[0]`, the confirmer `carriers[1]` (default: the shared fixed ones). */
  readonly actors?: ActorSet;
}

/** Propose a window (ALICE by default) on a decision — a FRESH live decision when none is given. */
export async function proposeOnDecision(tx: Db, pariwarId: PariwarId, opts: WindowOpts = {}) {
  const decisionId = opts.decisionId ?? (await recordLiveDecision(tx, pariwarId, opts.actors === undefined ? {} : { actors: opts.actors })).decisionId;
  const now = await readClockNow(tx);
  const actor = opts.actor ?? opts.actors?.carriers[0] ?? ALICE;
  return proposeDisasterWindow(tx, {
    pariwarId,
    actorId: actor,
    actorDisplay: displayOf(actor),
    disasterLabel: opts.label ?? 'Flood, test district',
    effectiveFrom: opts.effectiveFrom ?? now,
    expectedDurationMonths: opts.months ?? 3,
    monthlyClaimCap: opts.cap ?? 2,
    reason: 'Many members died in the flood this week.',
    decisionId,
  });
}

/** Confirm a pending window (BOB by default). */
export async function confirmWindow(tx: Db, pariwarId: PariwarId, windowId: string, actor: string = BOB) {
  return confirmDisasterWindow(tx, { pariwarId, windowId, actorId: actor, actorDisplay: displayOf(actor) });
}

/** A fresh live decision, proposed (ALICE) and confirmed (BOB) ⇒ an ACTIVE window. */
export async function declareWindow(tx: Db, pariwarId: PariwarId, opts: WindowOpts = {}) {
  const w = await proposeOnDecision(tx, pariwarId, opts);
  return confirmWindow(tx, pariwarId, w.windowId, opts.actors?.carriers[1] ?? BOB);
}
