// The PUBLIC IN MEMORIAM ROLL — live-DB integration (Story 11b.6, Task 2; AC1, AC2, AC3) and the finding conjunct the
// two Sahyog surfaces gained (AC15 `/sahyog`, AC16 the per-claim Sahyog Vivran page and its photo route).
//
// ⭐ LIVE-DB, because every property here is SQL: the basis called in WHERE, the time-ordered finding rule, the
// DISTINCT ON keep-the-earliest, the derived-table order and the look-ahead. ⛔ No DB-free test can see a broken
// correlation ([[project_epic6_drizzle_correlated_subquery_bug]]) — the roll would simply come back empty, and green.
//
// ⚠ DAY-ONE EMPTY IS CORRECT (Trap 3): ⛔ nothing pins the clause and ⛔ nothing opens a drive in production. Every leg
// here seeds BOTH itself — the pin (`seedTcVersion` / `seedPinnedClause`, ONE current T&C version per Pariwar) and the
// pool state (⛔ no producer moves a pool there, PREMISE 5). A green leg proves the SQL, ⛔ never production reach.
// ⚠ Every absence leg is preceded by a PRESENCE control on the same fixture shape.
// ⚠ The finding kinds come from `schema.MEMBER_FINDING_KIND_BY_OUTCOME` — ⛔ never typed as literals (the N1 fence).

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { ids, pool as poolDomain, schema } from '../../../src/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import {
  PARIWAR_A,
  PARIWAR_B,
  enterAppScope,
  seedClaim,
  seedClauseVersion,
  seedConsentRecord,
  seedDeathCertificate,
  seedEvent,
  seedMember,
  seedMemberPosting,
  seedPinnedClause,
  seedPool,
  seedTcVersion,
} from '../_helpers.js';
import type { Db } from '../../../src/db.js';

type Client = ReturnType<typeof getTx>['client'];

const NOW = new Date();
const A = ids.pariwarId(PARIWAR_A);

/** The Pariwar's ONE current T&C version, pinning the posthumous clause. Returns its id for acceptances. */
async function seedPinnedTc(tx: Db, pariwarId: string): Promise<string> {
  const tcVersionId = await seedTcVersion(tx, pariwarId, { version: 1 });
  const clauseVersionId = await seedClauseVersion(tx, pariwarId, {
    clauseId: poolDomain.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID,
  });
  await seedPinnedClause(tx, pariwarId, tcVersionId, clauseVersionId);
  return tcVersionId;
}

/** The member's own `tc_acceptance` of `tcVersionId` — exactly as `member-terms.handlers.ts` writes it. */
async function accept(
  tx: Db,
  pariwarId: string,
  memberId: string,
  tcVersionId: string,
  revokedAt: Date | null = null,
): Promise<void> {
  await seedConsentRecord(tx, pariwarId, {
    subjectId: memberId,
    consentType: 'tc_acceptance',
    consentArtifactRef: tcVersionId,
    grantedAt: new Date(NOW.getTime() - 3_600_000),
    revokedAt,
  });
}

async function setClaimCreatedAt(tx: Db, claimCaseId: string, at: Date): Promise<void> {
  await tx.execute(sql.raw("SET LOCAL app.claim_state_writer = 'on'"));
  await tx.execute(sql`UPDATE claims SET created_at = ${at} WHERE claim_case_id = ${claimCaseId}`);
  await tx.execute(sql.raw("SET LOCAL app.claim_state_writer = 'off'"));
}

async function setPoolCreatedAt(tx: Db, poolId: string, at: Date): Promise<void> {
  await tx.execute(sql.raw("SET LOCAL app.pool_state_writer = 'on'"));
  await tx.execute(sql`UPDATE pools SET created_at = ${at} WHERE pool_id = ${poolId}`);
  await tx.execute(sql.raw("SET LOCAL app.pool_state_writer = 'off'"));
}

/** A claim for `memberId`, filed at `filedAt`, and (unless `poolState` is null) its pool in that state. */
async function seedClaimAndPool(
  tx: Db,
  pariwarId: string,
  memberId: string,
  opts: { filedAt?: Date; poolState?: schema.PoolLifecycleState | null; poolCreatedAt?: Date } = {},
): Promise<{ claimCaseId: string; poolId: string | null }> {
  const claimCaseId = await seedClaim(tx, pariwarId, { deceasedMemberId: memberId });
  await setClaimCreatedAt(tx, claimCaseId, opts.filedAt ?? new Date(NOW.getTime() - 30 * 86_400_000));
  if (opts.poolState === null) return { claimCaseId, poolId: null };
  const poolId = await seedPool(tx, pariwarId, {
    claimCaseId,
    currentState: opts.poolState ?? 'live',
    poolCanonicalIdentifier: `P-2026-12-${randomUUID().slice(0, 8)}`,
  });
  if (opts.poolCreatedAt !== undefined) await setPoolCreatedAt(tx, poolId, opts.poolCreatedAt);
  return { claimCaseId, poolId };
}

/** A member with a KYC profile (name ciphertext marks the member) and a posting. */
async function seedRollMember(tx: Db, pariwarId: string, district = 'Jaipur'): Promise<string> {
  const memberId = await seedMember(tx, pariwarId);
  await tx.insert(schema.memberKycProfiles).values({
    memberId: ids.memberId(memberId),
    pariwarId: ids.pariwarId(pariwarId),
    nameCiphertext: `enc:v1:name-of-${memberId}`,
    dobCiphertext: 'enc:v1:dob',
    verificationStrength: 'self_declared',
    source: 'manual',
  });
  await seedMemberPosting(tx, pariwarId, memberId, district, {
    createdAt: new Date(NOW.getTime() - 400 * 86_400_000),
  });
  return memberId;
}

/** A listed member: basis + a visible drive. The PRESENCE control every absence leg is measured against. */
async function seedListed(
  tx: Db,
  tcVersionId: string,
  opts: {
    district?: string;
    filedAt?: Date;
    poolState?: schema.PoolLifecycleState;
    poolCreatedAt?: Date;
    pariwarId?: string;
  } = {},
): Promise<{ memberId: string; claimCaseId: string; poolId: string }> {
  const pariwarId = opts.pariwarId ?? PARIWAR_A;
  const memberId = await seedRollMember(tx, pariwarId, opts.district);
  await accept(tx, pariwarId, memberId, tcVersionId);
  const { claimCaseId, poolId } = await seedClaimAndPool(tx, pariwarId, memberId, opts);
  return { memberId, claimCaseId, poolId: poolId! };
}

type Outcome = 'innocent' | 'guilty';

/** A FINDING on `claimCaseId` (both outcomes need an alive confirmation), recorded at `actedAt`. */
async function seedFinding(
  tx: Db,
  pariwarId: string,
  claimCaseId: string,
  memberId: string,
  outcome: Outcome,
  actedAt: Date,
): Promise<void> {
  const findingId = randomUUID();
  await tx.insert(schema.claimNomineeFindings).values({
    findingId: findingId as never,
    claimCaseId: claimCaseId as never,
    pariwarId: pariwarId as never,
    kind: schema.MEMBER_FINDING_KIND_BY_OUTCOME[outcome],
    rank: null,
    recordedByActorId: randomUUID(),
    recordedByDisplay: 'Test District Admin',
  });
  await tx.insert(schema.claimFraudInvestigationSteps).values({
    stepId: randomUUID() as never,
    claimCaseId: claimCaseId as never,
    pariwarId: pariwarId as never,
    deceasedMemberId: memberId as never,
    step: outcome === 'innocent' ? 'found_innocent' : 'found_guilty',
    findingId: findingId as never,
    aliveConfirmation: 'in_person',
    noteCiphertext: 'enc:v1:note',
    actorId: randomUUID(),
    actorDisplay: 'Test District Admin',
    actedAt,
  });
}

/** Only a FLAG — ⛔ not a finding. */
async function seedFlag(tx: Db, pariwarId: string, claimCaseId: string, memberId: string): Promise<void> {
  await tx.insert(schema.claimFraudInvestigationSteps).values({
    stepId: randomUUID() as never,
    claimCaseId: claimCaseId as never,
    pariwarId: pariwarId as never,
    deceasedMemberId: memberId as never,
    step: 'flagged',
    findingId: null,
    aliveConfirmation: null,
    noteCiphertext: 'enc:v1:note',
    actorId: randomUUID(),
    actorDisplay: 'Test Operator',
  });
}

async function roll(client: Client, tx: Db, opts: poolDomain.ListInMemoriamRollOptions = {}) {
  await enterAppScope(client, PARIWAR_A);
  return poolDomain.listInMemoriamRoll(tx, A, { limit: 50, now: NOW, ...opts });
}

async function listedIds(client: Client, tx: Db): Promise<string[]> {
  const page = await roll(client, tx);
  return page.entries.map((e) => e.deceasedMemberId as string);
}

describe.skipIf(!hasDatabase)('In Memoriam roll (Story 11b.6)', () => {
  setupLiveDb();

  // ⭐ Code review round 1, CR1-P5 (invariant family 3, REAL GAP): every other leg seeds Pariwar A only, and the
  // "clause pinned by ANOTHER Pariwar" leg proves clause correlation, ⛔ not isolation — B had ⛔ no eligible entry that
  // could leak. Here BOTH Pariwars hold a COMPLETE eligible roll (own pinned T&C, acceptance, member, visible drive).
  describe('AC1 — tenant isolation: two Pariwars, each with an eligible roll (CR1-P5)', () => {
    async function seedTwoRolls(tx: Db): Promise<{ a: string; b: string }> {
      const tcA = await seedPinnedTc(tx, PARIWAR_A);
      const tcB = await seedPinnedTc(tx, PARIWAR_B);
      const a = await seedListed(tx, tcA, { pariwarId: PARIWAR_A, district: 'Jaipur' });
      const b = await seedListed(tx, tcB, { pariwarId: PARIWAR_B, district: 'Jaipur' });
      return { a: a.memberId, b: b.memberId };
    }

    it('⭐ each Pariwar\'s SCOPED read (RLS on) lists its own entry and ⛔ never the other\'s', async () => {
      const { client, tx } = getTx();
      const { a, b } = await seedTwoRolls(tx);
      await enterAppScope(client, PARIWAR_A);
      const pageA = await poolDomain.listInMemoriamRoll(tx, A, { limit: 50, now: NOW });
      await enterAppScope(client, PARIWAR_B);
      const pageB = await poolDomain.listInMemoriamRoll(tx, ids.pariwarId(PARIWAR_B), { limit: 50, now: NOW });
      expect(pageA.entries.map((e) => e.deceasedMemberId as string)).toEqual([a]);
      expect(pageB.entries.map((e) => e.deceasedMemberId as string)).toEqual([b]);
      // The district filter is a second door — the SAME district in both ⇒ still only one's own.
      await enterAppScope(client, PARIWAR_A);
      const filtered = await poolDomain.listInMemoriamRoll(tx, A, { limit: 50, now: NOW, district: 'Jaipur' });
      expect(filtered.entries.map((e) => e.deceasedMemberId as string)).toEqual([a]);
    });

    it('⭐ with RLS BYPASSED (the suite\'s superuser), the read\'s OWN tenant predicates still keep each roll to its Pariwar', async () => {
      const { tx } = getTx();
      const { a, b } = await seedTwoRolls(tx);
      // ⛔ No `enterAppScope`: the superuser bypasses RLS, so ONLY the read's explicit `pariwar_id` predicates isolate.
      // Story 3.20 — a designation row for A's member under PARIWAR_B, NEWER than A's own: only `d.pariwar_id = claims.pariwar_id`
      // keeps it off A's line.
      await tx.insert(schema.memberDesignations).values([
        { memberId: ids.memberId(a), pariwarId: A, designation: 'Clerk', createdAt: new Date(NOW.getTime() - 30 * 86_400_000) },
        { memberId: ids.memberId(a), pariwarId: ids.pariwarId(PARIWAR_B), designation: 'Other Pariwar', createdAt: new Date(NOW.getTime() - 86_400_000) },
      ]);
      const pageA = await poolDomain.listInMemoriamRoll(tx, A, { limit: 50, now: NOW });
      const pageB = await poolDomain.listInMemoriamRoll(tx, ids.pariwarId(PARIWAR_B), { limit: 50, now: NOW });
      expect(pageA.entries.map((e) => e.deceasedMemberId as string)).toEqual([a]);
      expect(pageA.entries[0]?.designation).toBe('Clerk');
      expect(pageB.entries.map((e) => e.deceasedMemberId as string)).toEqual([b]);
      expect(pageA.hasMore).toBe(false);
    });
  });

  describe('AC1 — who is listed', () => {
    it('PRESENCE — a member with the basis and a live drive is listed, once', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const m = await seedListed(tx, tc);
      expect(await listedIds(client, tx)).toEqual([m.memberId]);
    });

    it('each visible state (live, closed, settled) is listed; spawned is not', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const live = await seedListed(tx, tc, { poolState: 'live' });
      const closed = await seedListed(tx, tc, { poolState: 'closed' });
      const settled = await seedListed(tx, tc, { poolState: 'settled' });
      const spawned = await seedListed(tx, tc, { poolState: 'spawned' });
      const listed = await listedIds(client, tx);
      expect(listed).toEqual(expect.arrayContaining([live.memberId, closed.memberId, settled.memberId]));
      expect(listed).not.toContain(spawned.memberId);
    });

    it('⛔ NO tc_acceptance ⇒ not listed', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const control = await seedListed(tx, tc);
      const memberId = await seedRollMember(tx, PARIWAR_A);
      await seedClaimAndPool(tx, PARIWAR_A, memberId);
      const listed = await listedIds(client, tx);
      expect(listed).toContain(control.memberId);
      expect(listed).not.toContain(memberId);
    });

    it('⛔ a REVOKED acceptance ⇒ not listed', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const control = await seedListed(tx, tc);
      const memberId = await seedRollMember(tx, PARIWAR_A);
      await accept(tx, PARIWAR_A, memberId, tc, new Date(NOW.getTime() - 60_000));
      await seedClaimAndPool(tx, PARIWAR_A, memberId);
      const listed = await listedIds(client, tx);
      expect(listed).toContain(control.memberId);
      expect(listed).not.toContain(memberId);
    });

    it('⛔ an accepted version that does NOT pin the clause ⇒ not listed', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const control = await seedListed(tx, tc);
      // An OLDER version, ⛔ no pin — historical, so the one-current-version index holds.
      const older = await seedTcVersion(tx, PARIWAR_A, {
        version: 2,
        effectiveFrom: new Date(NOW.getTime() - 900 * 86_400_000),
        effectiveUntil: new Date(NOW.getTime() - 800 * 86_400_000),
      });
      const memberId = await seedRollMember(tx, PARIWAR_A);
      await accept(tx, PARIWAR_A, memberId, older);
      await seedClaimAndPool(tx, PARIWAR_A, memberId);
      const listed = await listedIds(client, tx);
      expect(listed).toContain(control.memberId);
      expect(listed).not.toContain(memberId);
    });

    it('⛔ a Pariwar with NO pinned clause ⇒ nobody listed (the inert state)', async () => {
      const { client, tx } = getTx();
      const tc = await seedTcVersion(tx, PARIWAR_A, { version: 1 });
      const memberId = await seedRollMember(tx, PARIWAR_A);
      await accept(tx, PARIWAR_A, memberId, tc);
      await seedClaimAndPool(tx, PARIWAR_A, memberId);
      expect(await listedIds(client, tx)).not.toContain(memberId);
      // PRESENCE: pin it, and the same member appears.
      await client.query('RESET ROLE');
      const clauseVersionId = await seedClauseVersion(tx, PARIWAR_A, {
        clauseId: poolDomain.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID,
      });
      await seedPinnedClause(tx, PARIWAR_A, tc, clauseVersionId);
      expect(await listedIds(client, tx)).toContain(memberId);
    });

    it('⛔ the clause pinned by ANOTHER Pariwar ⇒ not listed', async () => {
      const { client, tx } = getTx();
      const tc = await seedTcVersion(tx, PARIWAR_A, { version: 1 });
      const clauseInB = await seedClauseVersion(tx, PARIWAR_B, {
        clauseId: poolDomain.SAHYOG_DRIVE_PUBLICATION_CLAUSE_ID,
      });
      await seedPinnedClause(tx, PARIWAR_B, tc, clauseInB);
      const memberId = await seedRollMember(tx, PARIWAR_A);
      await accept(tx, PARIWAR_A, memberId, tc);
      await seedClaimAndPool(tx, PARIWAR_A, memberId);
      expect(await listedIds(client, tx)).not.toContain(memberId);
    });

    it('⛔ a claim with NO pool ⇒ not listed', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const control = await seedListed(tx, tc);
      const memberId = await seedRollMember(tx, PARIWAR_A);
      await accept(tx, PARIWAR_A, memberId, tc);
      await seedClaimAndPool(tx, PARIWAR_A, memberId, { poolState: null });
      const listed = await listedIds(client, tx);
      expect(listed).toContain(control.memberId);
      expect(listed).not.toContain(memberId);
    });

    for (const outcome of ['innocent', 'guilty'] as const) {
      it(`⛔ a ${outcome} finding on the drive's OWN claim ⇒ not listed`, async () => {
        const { client, tx } = getTx();
        const tc = await seedPinnedTc(tx, PARIWAR_A);
        const control = await seedListed(tx, tc);
        const m = await seedListed(tx, tc);
        await seedFinding(tx, PARIWAR_A, m.claimCaseId, m.memberId, outcome, new Date(NOW.getTime() - 86_400_000));
        const listed = await listedIds(client, tx);
        expect(listed).toContain(control.memberId);
        expect(listed).not.toContain(m.memberId);
      });
    }

    it("⛔ a finding on an EARLIER claim, RECORDED AFTER the drive's claim was filed ⇒ not listed", async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const filed = new Date(NOW.getTime() - 30 * 86_400_000);
      const m = await seedListed(tx, tc, { filedAt: filed });
      const earlier = await seedClaimAndPool(tx, PARIWAR_A, m.memberId, {
        filedAt: new Date(filed.getTime() - 200 * 86_400_000),
        poolState: null,
      });
      expect(await listedIds(client, tx)).toContain(m.memberId); // PRESENCE before the finding
      await client.query('RESET ROLE');
      await seedFinding(tx, PARIWAR_A, earlier.claimCaseId, m.memberId, 'innocent', new Date(filed.getTime() + 86_400_000));
      expect(await listedIds(client, tx)).not.toContain(m.memberId);
    });

    it('⛔ a finding on a LATER claim ⇒ not listed', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const filed = new Date(NOW.getTime() - 30 * 86_400_000);
      const m = await seedListed(tx, tc, { filedAt: filed });
      const later = await seedClaimAndPool(tx, PARIWAR_A, m.memberId, {
        filedAt: new Date(filed.getTime() + 5 * 86_400_000),
        poolState: null,
      });
      await seedFinding(tx, PARIWAR_A, later.claimCaseId, m.memberId, 'guilty', new Date(filed.getTime() + 6 * 86_400_000));
      expect(await listedIds(client, tx)).not.toContain(m.memberId);
    });

    it("⭐ INCLUSION — a guilty finding RECORDED BEFORE the drive's claim was filed ⇒ STILL listed", async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const filed = new Date(NOW.getTime() - 30 * 86_400_000);
      const m = await seedListed(tx, tc, { filedAt: filed });
      const falseReport = await seedClaimAndPool(tx, PARIWAR_A, m.memberId, {
        filedAt: new Date(filed.getTime() - 300 * 86_400_000),
        poolState: null,
      });
      await seedFinding(tx, PARIWAR_A, falseReport.claimCaseId, m.memberId, 'guilty', new Date(filed.getTime() - 250 * 86_400_000));
      expect(await listedIds(client, tx)).toContain(m.memberId);
    });

    it('a FLAG alone (⛔ no finding) ⇒ still listed', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const m = await seedListed(tx, tc);
      await seedFlag(tx, PARIWAR_A, m.claimCaseId, m.memberId);
      expect(await listedIds(client, tx)).toContain(m.memberId);
    });

    it('⭐ INCLUSION — two visible drives for one member ⇒ ONE entry, the EARLIEST drive kept', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const m = await seedListed(tx, tc, { poolCreatedAt: new Date(NOW.getTime() - 20 * 86_400_000) });
      // A second claim + drive, spawned LATER and CLOSED — its district is frozen at its close.
      const second = await seedClaimAndPool(tx, PARIWAR_A, m.memberId, {
        poolState: 'closed',
        poolCreatedAt: new Date(NOW.getTime() - 5 * 86_400_000),
      });
      await seedEvent(tx, PARIWAR_A, {
        streamId: second.poolId!,
        eventType: 'pool.closed',
        eventVersion: 3,
        occurredAt: new Date(NOW.getTime() - 500 * 86_400_000),
        payload: {},
      });
      const page = await roll(client, tx);
      const mine = page.entries.filter((e) => e.deceasedMemberId === m.memberId);
      expect(mine).toHaveLength(1);
      // The EARLIEST (live) drive is kept: its district is the posting as at now ⇒ Jaipur, ⛔ the second drive's NULL.
      expect(mine[0]?.district).toBe('Jaipur');
    });
  });

  describe('AC2 — what an entry carries (still ciphertext)', () => {
    it('the name ciphertext, the district, ⛔ no workplace and ⛔ no date by default', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const m = await seedListed(tx, tc, { district: 'Ajmer' });
      const page = await roll(client, tx);
      expect(page.entries.find((e) => e.deceasedMemberId === m.memberId)).toEqual({
        deceasedMemberId: m.memberId,
        nameCiphertext: `enc:v1:name-of-${m.memberId}`,
        district: 'Ajmer',
        workplaceName: null,
        designation: null,
        certificateDateCiphertext: null,
      });
    });

    it('a CLOSED drive shows the posting as at its close; a LIVE drive the posting as at now', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const closed = await seedListed(tx, tc, { district: 'Ajmer', poolState: 'closed' });
      await seedEvent(tx, PARIWAR_A, {
        streamId: closed.poolId,
        eventType: 'pool.closed',
        eventVersion: 3,
        occurredAt: new Date(NOW.getTime() - 10 * 86_400_000),
        payload: {},
      });
      await seedMemberPosting(tx, PARIWAR_A, closed.memberId, 'Kota', { createdAt: new Date(NOW.getTime() - 86_400_000) });
      const live = await seedListed(tx, tc, { district: 'Ajmer', poolState: 'live' });
      await seedMemberPosting(tx, PARIWAR_A, live.memberId, 'Kota', { createdAt: new Date(NOW.getTime() - 86_400_000) });
      const page = await roll(client, tx);
      expect(page.entries.find((e) => e.deceasedMemberId === closed.memberId)?.district).toBe('Ajmer');
      expect(page.entries.find((e) => e.deceasedMemberId === live.memberId)?.district).toBe('Kota');
    });

    it("the workplace comes from the SAME posting as the district — a newer posting with ⛔ no workplace shows none", async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      await tx.insert(schema.workplaceDistricts).values({ pariwarId: A, district: 'Jaipur' }).onConflictDoNothing();
      const [wp] = await tx
        .insert(schema.workplaces)
        .values({ pariwarId: A, kind: 'school', name: 'Govt. Sr. Sec. School, Sanganer', district: 'Jaipur', source: 'staff', createdByActorId: randomUUID() })
        .returning();
      const withSchool = await seedListed(tx, tc);
      await tx.insert(schema.memberPostings).values({
        postingId: ids.postingId(randomUUID()),
        memberId: ids.memberId(withSchool.memberId),
        pariwarId: A,
        district: 'Jaipur',
        workplaceId: wp!.workplaceId,
        createdAt: new Date(NOW.getTime() - 100 * 86_400_000),
      });
      const movedOn = await seedListed(tx, tc);
      await tx.insert(schema.memberPostings).values({
        postingId: ids.postingId(randomUUID()),
        memberId: ids.memberId(movedOn.memberId),
        pariwarId: A,
        district: 'Jaipur',
        workplaceId: wp!.workplaceId,
        createdAt: new Date(NOW.getTime() - 100 * 86_400_000),
      });
      await seedMemberPosting(tx, PARIWAR_A, movedOn.memberId, 'Kota', { createdAt: new Date(NOW.getTime() - 50 * 86_400_000) });
      const page = await roll(client, tx);
      expect(page.entries.find((e) => e.deceasedMemberId === withSchool.memberId)?.workplaceName).toBe(
        'Govt. Sr. Sec. School, Sanganer',
      );
      const moved = page.entries.find((e) => e.deceasedMemberId === movedOn.memberId);
      expect(moved?.district).toBe('Kota');
      expect(moved?.workplaceName).toBeNull();
    });

    // ── Story 3.20 (AC7; DL7 A) — the designation, as at the drive's close instant (the district's) ──────────────────────
    const designate = (tx: Db, pariwarId: string, memberId: string, designation: string, daysAgo: number) =>
      tx.insert(schema.memberDesignations).values({
        memberId: ids.memberId(memberId),
        pariwarId: ids.pariwarId(pariwarId),
        designation,
        createdAt: new Date(NOW.getTime() - daysAgo * 86_400_000),
      });

    it('Story 3.20 — a recorded designation shows; the NEWER of two wins; ⛔ one recorded AFTER a closed drive closed', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const live = await seedListed(tx, tc, { poolState: 'live' });
      await designate(tx, PARIWAR_A, live.memberId, 'सहायक अध्यापक', 30);
      await designate(tx, PARIWAR_A, live.memberId, 'प्रधानाध्यापक', 1);
      const closed = await seedListed(tx, tc, { poolState: 'closed' });
      await seedEvent(tx, PARIWAR_A, {
        streamId: closed.poolId,
        eventType: 'pool.closed',
        eventVersion: 3,
        occurredAt: new Date(NOW.getTime() - 10 * 86_400_000),
        payload: {},
      });
      await designate(tx, PARIWAR_A, closed.memberId, 'Clerk', 30);
      await designate(tx, PARIWAR_A, closed.memberId, 'Head Clerk', 1); // recorded after the close
      const none = await seedListed(tx, tc, { poolState: 'live' });
      const page = await roll(client, tx);
      const by = (id: string) => page.entries.find((e) => e.deceasedMemberId === id);
      expect(by(live.memberId)?.designation).toBe('प्रधानाध्यापक');
      expect(by(closed.memberId)?.designation).toBe('Clerk');
      expect(by(none.memberId)?.designation).toBeNull();
    });

    it('Story 3.20 — an ERASED designation (NULL, RTBF) is absent — ⛔ an older value shown in its place', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const m = await seedListed(tx, tc);
      await designate(tx, PARIWAR_A, m.memberId, 'Clerk', 30);
      await designate(tx, PARIWAR_A, m.memberId, 'Head Clerk', 5);
      // control: before the erasure the newer value shows
      expect((await roll(client, tx)).entries.find((e) => e.deceasedMemberId === m.memberId)?.designation).toBe('Head Clerk');
      await client.query('RESET ROLE');
      await client.query(`UPDATE member_designations SET designation = NULL WHERE member_id = $1 AND designation IS NOT NULL`, [m.memberId]);
      expect((await roll(client, tx)).entries.find((e) => e.deceasedMemberId === m.memberId)?.designation).toBeNull();
    });

    it("the drive claim's CURRENT ACCEPTED certificate date is carried; a rejected one is not", async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const accepted = await seedListed(tx, tc);
      const rejected = await seedListed(tx, tc);
      for (const [m, verdict] of [
        [accepted, 'accepted'],
        [rejected, 'rejected'],
      ] as const) {
        const cert = await seedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: m.claimCaseId });
        await tx.insert(schema.claimDeathCertificateReviews).values({
          claimCaseId: ids.claimId(m.claimCaseId),
          pariwarId: A,
          deceasedMemberId: ids.memberId(m.memberId),
          uploadId: cert.uploadId as never,
          verdict,
          rejectionReason: verdict === 'rejected' ? schema.DEATH_CERTIFICATE_REJECTION_REASONS[0] : null,
          acceptedDateCiphertext: verdict === 'accepted' ? 'enc:v1:accepted-date:2026-03-14' : null,
          registerCheck: verdict === 'accepted' ? 'matches' : null,
          noteCiphertext: 'enc:v1:note',
          decidedByActorId: randomUUID(),
          decidedByDisplay: 'Test District Admin',
        });
      }
      const page = await roll(client, tx);
      expect(page.entries.find((e) => e.deceasedMemberId === accepted.memberId)?.certificateDateCiphertext).toBe(
        'enc:v1:accepted-date:2026-03-14',
      );
      expect(page.entries.find((e) => e.deceasedMemberId === rejected.memberId)?.certificateDateCiphertext).toBeNull();
    });

    // ⭐ Code review round 2, CR2-P2 — "CURRENT ACCEPTED" is THREE conjuncts (`public-certificate-date.ts`): a LIVE review
    // (`superseded_at IS NULL`), the verdict `accepted`, and a review of the CURRENT upload. The first build tested only
    // the verdict; dropping either of the other two left every test green while a Tier-1 date was published. Each absence
    // leg sits on the SAME page as a control whose review is live, accepted and of the current upload.
    it('⭐ a SUPERSEDED accepted review is not the current one — its date is NOT carried (beside a live accepted control)', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const live = await seedListed(tx, tc);
      const superseded = await seedListed(tx, tc);
      for (const [m, supersededAt] of [
        [live, null],
        [superseded, new Date(NOW.getTime() - 60_000)],
      ] as const) {
        const cert = await seedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: m.claimCaseId });
        await tx.insert(schema.claimDeathCertificateReviews).values({
          claimCaseId: ids.claimId(m.claimCaseId),
          pariwarId: A,
          deceasedMemberId: ids.memberId(m.memberId),
          uploadId: cert.uploadId as never,
          verdict: 'accepted',
          acceptedDateCiphertext: 'enc:v1:accepted-date:2026-03-14',
          registerCheck: 'matches',
          noteCiphertext: 'enc:v1:note',
          decidedByActorId: randomUUID(),
          decidedByDisplay: 'Test District Admin',
          supersededAt,
          ...(supersededAt === null ? {} : { supersededReason: 'replaced' as const }),
        });
      }
      const page = await roll(client, tx);
      expect(page.entries.find((e) => e.deceasedMemberId === live.memberId)?.certificateDateCiphertext).toBe(
        'enc:v1:accepted-date:2026-03-14',
      );
      expect(page.entries.find((e) => e.deceasedMemberId === superseded.memberId)?.certificateDateCiphertext).toBeNull();
    });

    // ⭐ CR3-P8 — the realistic pair: an OLDER accepted review SUPERSEDED by a NEWER live accepted review of the SAME upload
    // (a re-review). The newer date is the one carried — ⛔ never the superseded one, whatever order the rows come back in.
    it('⭐ an older SUPERSEDED review and a newer LIVE one on the same upload ⇒ the NEWER date is carried (beside a single-review control)', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const control = await seedListed(tx, tc);
      const reReviewed = await seedListed(tx, tc);
      const base = (m: { claimCaseId: string; memberId: string }, uploadId: string) => ({
        claimCaseId: ids.claimId(m.claimCaseId),
        pariwarId: A,
        deceasedMemberId: ids.memberId(m.memberId),
        uploadId: uploadId as never,
        verdict: 'accepted' as const,
        registerCheck: 'matches' as const,
        noteCiphertext: 'enc:v1:note',
        decidedByActorId: randomUUID(),
        decidedByDisplay: 'Test District Admin',
      });
      const controlCert = await seedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: control.claimCaseId });
      await tx.insert(schema.claimDeathCertificateReviews).values({
        ...base(control, controlCert.uploadId),
        acceptedDateCiphertext: 'enc:v1:accepted-date:2026-03-14',
      });
      const cert = await seedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: reReviewed.claimCaseId });
      await tx.insert(schema.claimDeathCertificateReviews).values({
        ...base(reReviewed, cert.uploadId),
        acceptedDateCiphertext: 'enc:v1:accepted-date:2026-01-05',
        supersededAt: new Date(NOW.getTime() - 60_000),
        supersededReason: 're_reviewed' as const,
      });
      await tx.insert(schema.claimDeathCertificateReviews).values({
        ...base(reReviewed, cert.uploadId),
        acceptedDateCiphertext: 'enc:v1:accepted-date:2026-04-02',
      });
      const page = await roll(client, tx);
      expect(page.entries.find((e) => e.deceasedMemberId === control.memberId)?.certificateDateCiphertext).toBe(
        'enc:v1:accepted-date:2026-03-14',
      );
      expect(page.entries.find((e) => e.deceasedMemberId === reReviewed.memberId)?.certificateDateCiphertext).toBe(
        'enc:v1:accepted-date:2026-04-02',
      );
    });

    it('⭐ an accepted review of an OLDER upload is not the current one after a re-upload — its date is NOT carried (beside a current-upload control)', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const current = await seedListed(tx, tc);
      const reUploaded = await seedListed(tx, tc);
      for (const m of [current, reUploaded]) {
        const cert = await seedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: m.claimCaseId });
        await tx.insert(schema.claimDeathCertificateReviews).values({
          claimCaseId: ids.claimId(m.claimCaseId),
          pariwarId: A,
          deceasedMemberId: ids.memberId(m.memberId),
          uploadId: cert.uploadId as never,
          verdict: 'accepted',
          acceptedDateCiphertext: 'enc:v1:accepted-date:2026-03-14',
          registerCheck: 'matches',
          noteCiphertext: 'enc:v1:note',
          decidedByActorId: randomUUID(),
          decidedByDisplay: 'Test District Admin',
        });
      }
      // The family RE-UPLOADS: a second upload (a new `upload_id`, the document row's key moves to it). The live review
      // above judged the FIRST upload, so it no longer judges the CURRENT one.
      await seedDeathCertificate(client, { pariwarId: PARIWAR_A, claimCaseId: reUploaded.claimCaseId, uploadedAt: new Date(NOW.getTime() + 60_000) });
      const page = await roll(client, tx);
      expect(page.entries.find((e) => e.deceasedMemberId === current.memberId)?.certificateDateCiphertext).toBe(
        'enc:v1:accepted-date:2026-03-14',
      );
      expect(page.entries.find((e) => e.deceasedMemberId === reUploaded.memberId)?.certificateDateCiphertext).toBeNull();
    });
  });

  describe('AC3 — order, pages, the district filter', () => {
    it('newest drive first; ties broken stably by member; hasMore from a look-ahead; pages never overlap', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const t = (days: number) => new Date(NOW.getTime() - days * 86_400_000);
      const oldest = await seedListed(tx, tc, { poolCreatedAt: t(30) });
      const tieA = await seedListed(tx, tc, { poolCreatedAt: t(10) });
      const tieB = await seedListed(tx, tc, { poolCreatedAt: t(10) });
      const newest = await seedListed(tx, tc, { poolCreatedAt: t(1) });
      const ties = [tieA.memberId, tieB.memberId].sort().reverse();

      const all = await roll(client, tx);
      expect(all.entries.map((e) => e.deceasedMemberId)).toEqual([newest.memberId, ...ties, oldest.memberId]);
      expect(all.hasMore).toBe(false);

      const p1 = await roll(client, tx, { limit: 2, offset: 0 });
      const p2 = await roll(client, tx, { limit: 2, offset: 2 });
      expect(p1.entries.map((e) => e.deceasedMemberId)).toEqual([newest.memberId, ties[0]]);
      expect(p1.hasMore).toBe(true);
      expect(p2.entries.map((e) => e.deceasedMemberId)).toEqual([ties[1], oldest.memberId]);
      expect(p2.hasMore).toBe(false);
      const past = await roll(client, tx, { limit: 2, offset: 4 });
      expect(past).toEqual({ entries: [], hasMore: false });
    });

    it('the district filter is exact, trimmed and case-folded', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const jaipur = await seedListed(tx, tc, { district: 'Jaipur' });
      const kota = await seedListed(tx, tc, { district: 'Kota' });
      const page = await roll(client, tx, { district: '  jAIPUR ' });
      const found = page.entries.map((e) => e.deceasedMemberId);
      expect(found).toContain(jaipur.memberId);
      expect(found).not.toContain(kota.memberId);
      expect((await roll(client, tx, { district: 'Jai' })).entries).toEqual([]);
    });
  });

  describe('Story 6.22f AC6 — a flag closed as "the death is real" is ⛔ a finding', () => {
    it('⭐ the drive stays on the roll, on `/sahyog` and on its Sahyog Vivran page', async () => {
      const { client, tx } = getTx();
      const tc = await seedPinnedTc(tx, PARIWAR_A);
      const m = await seedListed(tx, tc);
      await seedFlag(tx, PARIWAR_A, m.claimCaseId, m.memberId);
      await tx.insert(schema.claimFraudInvestigationSteps).values({
        stepId: randomUUID() as never,
        claimCaseId: m.claimCaseId as never,
        pariwarId: PARIWAR_A as never,
        deceasedMemberId: m.memberId as never,
        step: 'death_confirmed',
        findingId: null,
        aliveConfirmation: null,
        noteCiphertext: 'enc:v1:note',
        actorId: randomUUID(),
        actorDisplay: 'Test District Admin',
      });
      const [p] = await tx.select({ token: schema.pools.publicToken }).from(schema.pools).where(sql`pool_id = ${m.poolId}`);
      expect(await listedIds(client, tx)).toContain(m.memberId);
      expect((await poolDomain.listPublicSahyogDrivePools(tx, A, { limit: 50, now: NOW })).map((r) => r.poolId as string)).toContain(m.poolId);
      expect(await poolDomain.readPublicSahyogVivran(tx, A, p!.token, { now: NOW })).not.toBeNull();
    });
  });

  describe("AC15 — `/sahyog` drops a drive at a finding on its OWN claim (`-625` Q4 A)", () => {
    async function sahyog(client: Client, tx: Db) {
      await enterAppScope(client, PARIWAR_A);
      const rows = await poolDomain.listPublicSahyogDrivePools(tx, A, { limit: 50, now: NOW });
      const total = await poolDomain.countPublicSahyogDrivePools(tx, A, { now: NOW });
      return { poolIds: rows.map((r) => r.poolId as string), total };
    }

    for (const outcome of ['innocent', 'guilty'] as const) {
      it(`⛔ a ${outcome} finding on the drive's claim ⇒ gone from the list AND the total`, async () => {
        const { client, tx } = getTx();
        const m = await seedRollMember(tx, PARIWAR_A);
        const drive = await seedClaimAndPool(tx, PARIWAR_A, m);
        const before = await sahyog(client, tx);
        expect(before.poolIds).toContain(drive.poolId);
        await client.query('RESET ROLE');
        await seedFinding(tx, PARIWAR_A, drive.claimCaseId, m, outcome, NOW);
        const after = await sahyog(client, tx);
        expect(after.poolIds).not.toContain(drive.poolId);
        expect(after.total).toBe(before.total - 1);
      });
    }

    it("a finding on ANOTHER claim of the member, or a flag alone ⇒ still listed (Q4 A's scope)", async () => {
      const { client, tx } = getTx();
      const m = await seedRollMember(tx, PARIWAR_A);
      const drive = await seedClaimAndPool(tx, PARIWAR_A, m);
      const other = await seedClaimAndPool(tx, PARIWAR_A, m, { poolState: null });
      await seedFinding(tx, PARIWAR_A, other.claimCaseId, m, 'innocent', NOW);
      await seedFlag(tx, PARIWAR_A, drive.claimCaseId, m);
      expect((await sahyog(client, tx)).poolIds).toContain(drive.poolId);
    });
  });

  describe('AC16 — the Sahyog Vivran page and its photo route stop at a finding on the claim (`-626` F2 A)', () => {
    async function vivran(client: Client, tx: Db, poolId: string) {
      const [p] = await tx.select({ token: schema.pools.publicToken }).from(schema.pools).where(sql`pool_id = ${poolId}`);
      await enterAppScope(client, PARIWAR_A);
      return poolDomain.readPublicSahyogVivran(tx, A, p!.token, { now: NOW });
    }

    for (const outcome of ['innocent', 'guilty'] as const) {
      it(`⛔ a ${outcome} finding on the drive's claim ⇒ the page reads null (as an unknown token)`, async () => {
        const { client, tx } = getTx();
        const m = await seedRollMember(tx, PARIWAR_A);
        const drive = await seedClaimAndPool(tx, PARIWAR_A, m);
        expect(await vivran(client, tx, drive.poolId!)).not.toBeNull();
        await client.query('RESET ROLE');
        await seedFinding(tx, PARIWAR_A, drive.claimCaseId, m, outcome, NOW);
        expect(await vivran(client, tx, drive.poolId!)).toBeNull();
      });
    }

    it('a finding on ANOTHER claim, or a flag alone ⇒ still shown', async () => {
      const { client, tx } = getTx();
      const m = await seedRollMember(tx, PARIWAR_A);
      const drive = await seedClaimAndPool(tx, PARIWAR_A, m);
      const other = await seedClaimAndPool(tx, PARIWAR_A, m, { poolState: null });
      await seedFinding(tx, PARIWAR_A, other.claimCaseId, m, 'guilty', NOW);
      await seedFlag(tx, PARIWAR_A, drive.claimCaseId, m);
      expect(await vivran(client, tx, drive.poolId!)).not.toBeNull();
    });
  });
});
