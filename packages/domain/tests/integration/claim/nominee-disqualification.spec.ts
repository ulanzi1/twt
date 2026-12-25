// Story 6.22c, Task 1 — a finding against a NOMINEE follows the PERSON (AC1, AC2; DL3, N1). Live DB.
//
//   AC1 — the writer: replay, conflict, the state window, the standing check, ONE identity event; every refusal typed.
//   AC2 — (i) / (ii) the re-rank; (iii) a correction does ⛔ block it; (iv) an earlier nominee who comes to stand is ⛔ dropped and ⛔ paid;
//         (v) `emptiedBy`. The pure rule is pinned in `tests/claim/nominee-effective.test.ts`; HERE the SQL that feeds it.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import {
  NomineeDeterminationRequiredError,
  NomineeNameCheckRequiredError,
  assertNomineeNameCheckForApproval,
  decideNomineeCorrectionAsDistrictAdmin,
  decideNomineeCorrectionAsPariwarAdmin,
  getEffectiveNomineeDeclarationAsOf,
  raiseNomineeCorrection,
} from '../../../src/claim/index.js';
import { claimId as toClaimId, claimNomineeFindingId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_B, enterAppScope, seedNomineeDeclaration, seedNomineeDetermination, seedNomineeNameCheck } from '../_helpers.js';
import { asSuperuser } from './_correction-closure-fixture.js';
import {
  DIED,
  LATER,
  PID,
  declarationOf,
  determinedClaim,
  disqualify,
  eventsOf,
  findingInput,
  reasonOf,
  shares,
  stateOf,
  versionsOf,
} from './_nominee-finding-fixtures.js';

/** Plant a found step and one more step of its investigation — the acts themselves are Task 2's (their own spec drives the writers). */
async function plantAnswer(cid: string, mid: string, findingId: string, found: string, about: string, step: 'version_same_person' | 'version_different_person' | 'review_set_aside', actedAt = new Date()) {
  const { tx } = getTx();
  const investigationId = randomUUID() as never;
  const row = {
    investigationId,
    claimCaseId: cid as never,
    pariwarId: PID,
    deceasedMemberId: mid as never,
    noteCiphertext: 'enc:v1:n',
    actorId: randomUUID(),
    actorDisplay: 'Seed',
  };
  const existing = await tx.execute<{ id: string }>(
    sql`SELECT investigation_id::text AS id FROM claim_nominee_investigation_steps WHERE finding_id = ${findingId}`,
  );
  const inv = (existing.rows[0]?.id ?? investigationId) as never;
  if (existing.rows.length === 0) {
    await tx.insert(schema.claimNomineeInvestigationSteps).values([
      { ...row, stepId: investigationId, step: 'raised', nomineeVersionId: found as never, nomineeRootVersionId: found as never },
      {
        ...row,
        stepId: randomUUID() as never,
        step: 'found_took_part',
        findingId: findingId as never,
        toldReasonCiphertext: 'enc:v1:r',
        nomineeVersionId: found as never,
        nomineeRootVersionId: found as never,
      },
    ]);
  }
  await tx
    .insert(schema.claimNomineeInvestigationSteps)
    .values({ ...row, actedAt, investigationId: inv, stepId: randomUUID() as never, step, nomineeVersionId: about as never, nomineeRootVersionId: about as never });
}

describe.skipIf(!hasDatabase)('Story 6.22c — a finding against a nominee follows the person (live DB)', { timeout: 30000 }, () => {
  setupLiveDb();

  describe('AC1 — the writer', () => {
    it('writes ONE finding row and ONE identity event with ids only; the claim stays where it is', async () => {
      const { client, tx, cid, mid } = await determinedClaim();
      const v = await versionsOf(mid);
      const findingId = claimNomineeFindingId(randomUUID());
      const res = await disqualify(client, cid, v.get('1:1')!, { findingId });
      expect(res).toMatchObject({ replayed: false, movedBackClaimIds: [] });
      const [row] = await tx.select().from(schema.claimNomineeFindings);
      expect(row).toMatchObject({
        findingId,
        kind: 'nominee_disqualified',
        rank: 1,
        nomineeVersionId: v.get('1:1'),
        nomineeRootVersionId: v.get('1:1'),
        besideRootVersionId: v.get('2:1'),
      });
      const events = await eventsOf(client, cid, 'claim.nominee_disqualified');
      expect(events).toHaveLength(1);
      expect(events[0]!.version).toBe(res.eventVersion);
      expect(events[0]!.payload).toEqual({
        from_state: 'verifier_review',
        to_state: 'verifier_review',
        trigger: 'nominee_disqualification_finding',
        actor: 'operator',
        finding_id: findingId,
        nominee_version_id: v.get('1:1'),
        recorded_on_claim_case_id: cid,
      });
      expect(await stateOf(client, cid)).toBe('verifier_review');
    });

    it('the same finding id, claim, version and actor REPLAYS: ⛔ second row, ⛔ second event; any difference is `finding_conflict`', async () => {
      const { client, tx, cid, mid } = await determinedClaim();
      const v = await versionsOf(mid);
      const input = findingInput(cid, v.get('1:1')!);
      const first = await disqualify(client, cid, v.get('1:1')!, input);
      const again = await disqualify(client, cid, v.get('1:1')!, { ...input, nomineeVersionId: v.get('1:1')!.toUpperCase(), actorId: input.actorId.toUpperCase() });
      expect(again).toEqual({ eventVersion: first.eventVersion, replayed: true, movedBackClaimIds: [] });
      expect(await tx.select().from(schema.claimNomineeFindings)).toHaveLength(1);
      expect(await eventsOf(client, cid, 'claim.nominee_disqualified')).toHaveLength(1);
      expect(await reasonOf(disqualify(client, cid, v.get('2:1')!, { ...input, nomineeVersionId: v.get('2:1')! }))).toBe('finding_conflict');
      expect(await reasonOf(disqualify(client, cid, v.get('1:1')!, { ...input, actorId: randomUUID() }))).toBe('finding_conflict');
      // A NEW id for the same person: they already have a live finding.
      expect(await reasonOf(disqualify(client, cid, v.get('1:1')!))).toBe('duplicate');
    });

    it('⭐ a finding id used in ANOTHER Pariwar (invisible under RLS) is `finding_conflict` — ⛔ "duplicate", ⛔ a raw 23505', async () => {
      const { client, tx, cid, mid } = await determinedClaim();
      const v = await versionsOf(mid);
      const taken = claimNomineeFindingId(randomUUID());
      const other = randomUUID();
      await enterAppScope(client, PARIWAR_B);
      const [theirs] = await seedNomineeDeclaration(tx, PARIWAR_B, other);
      const { driveClaimTo } = await import('../_helpers.js');
      const theirClaim = toClaimId(randomUUID());
      await driveClaimTo(client, PARIWAR_B, theirClaim, other, 'verifier_review');
      await tx.insert(schema.claimNomineeFindings).values({
        findingId: taken,
        claimCaseId: theirClaim,
        pariwarId: toPariwarId(PARIWAR_B),
        kind: 'nominee_disqualified',
        rank: 1,
        nomineeVersionId: theirs!.versionId,
        nomineeRootVersionId: theirs!.versionId,
        recordedByActorId: 'x',
        recordedByDisplay: 'X',
      });
      await enterAppScope(client, PID);
      expect(await reasonOf(disqualify(client, cid, v.get('1:1')!, { findingId: taken }))).toBe('finding_conflict');
      expect(await eventsOf(client, cid, 'claim.nominee_disqualified')).toEqual([]);
    });

    it('refuses, typed: an unknown claim, a blank name, ⛔ determination, a version that is ⛔ this member’s, one that does ⛔ stand', async () => {
      const { client, tx, cid, mid } = await determinedClaim(1);
      const v = await versionsOf(mid);
      const one = v.get('1:1')!;
      expect(await reasonOf(disqualify(client, toClaimId(randomUUID()), one))).toBe('claim_not_found');
      expect(await reasonOf(disqualify(client, cid, one, { actorDisplay: ' ' }))).toBe('missing_display');
      expect(await reasonOf(disqualify(client, cid, randomUUID()))).toBe('not_a_standing_nominee');
      const [stranger] = await seedNomineeDeclaration(tx, PID, randomUUID());
      expect(await reasonOf(disqualify(client, cid, stranger!.versionId))).toBe('not_a_standing_nominee');
      // Declared after the death ⇒ discarded by the determination ⇒ ⛔ standing.
      const second = await determinedClaim(1, { determine: false });
      const [late] = await seedNomineeDeclaration(tx, PID, second.mid, { declaredAt: LATER });
      expect(await reasonOf(disqualify(client, second.cid, late!.versionId))).toBe('not_determined');
      const sv = await versionsOf(second.mid);
      await seedNomineeDetermination(client, PID, second.cid, {
        certificateDate: DIED,
        marks: [
          { versionId: sv.get('1:1')!, mark: 'stands' },
          { versionId: sv.get('1:2')!, mark: 'discarded' },
        ],
      });
      expect(await reasonOf(disqualify(client, second.cid, late!.versionId))).toBe('not_a_standing_nominee');
      // Control: the one who stands can be found.
      expect((await disqualify(client, second.cid, sv.get('1:1')!)).replayed).toBe(false);
    });
  });

  describe('AC2 — the person, ⛔ the rank', () => {
    it('(i) rank 1 found ⇒ the other at rank 1, 100%, with ⛔ further act; (ii) rank 2 found ⇒ rank 1 at 100%', async () => {
      const a = await determinedClaim();
      expect(await shares(a.cid)).toEqual([
        [1, 1, 75],
        [2, 2, 25],
      ]);
      await disqualify(a.client, a.cid, (await versionsOf(a.mid)).get('1:1')!);
      expect(await shares(a.cid)).toEqual([[1, 2, 100]]);
      const b = await determinedClaim();
      await disqualify(b.client, b.cid, (await versionsOf(b.mid)).get('2:1')!);
      expect(await shares(b.cid)).toEqual([[1, 1, 100]]);
    });

    it('AC7 (half) — a name check on file goes STALE with the finding', async () => {
      const { client, tx, cid, mid } = await determinedClaim();
      await seedNomineeNameCheck(client, PID, cid);
      await assertNomineeNameCheckForApproval(tx, PID, cid, mid as never);
      await disqualify(client, cid, (await versionsOf(mid)).get('1:1')!);
      const err = await assertNomineeNameCheckForApproval(tx, PID, cid, mid as never).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(NomineeNameCheckRequiredError);
      expect((err as NomineeNameCheckRequiredError).reason).toBe('stale');
    });

    it('(iii) corrected, then found on the CORRECTED version ⇒ disqualified; the finding keeps the chain’s root', async () => {
      const { client, tx, cid, mid } = await determinedClaim();
      const v = await versionsOf(mid);
      const step = (correctionId: string, actorId: string) => ({
        claimCaseId: cid,
        pariwarId: PID,
        correctionId,
        outcome: 'approve' as const,
        noteCiphertext: 'enc:v1:ok',
        actorId,
        actorDisplay: 'Decider',
        actor: 'operator' as const,
      });
      const { correctionId } = await raiseNomineeCorrection(client, {
        claimCaseId: cid,
        pariwarId: PID,
        rank: 1,
        proposedNameCiphertext: 'enc:v1:fixed',
        proposedRelationship: 'spouse',
        proposedMobileCiphertext: 'enc:v1:m',
        proposedAddressCiphertext: null,
        raiseNoteCiphertext: 'enc:v1:why',
        raisedVia: 'helpline',
        raisedByActorId: randomUUID(),
      });
      await decideNomineeCorrectionAsDistrictAdmin(client, step(correctionId, randomUUID()) as never);
      await decideNomineeCorrectionAsPariwarAdmin(client, step(correctionId, randomUUID()) as never);
      await seedNomineeDetermination(client, PID, cid);
      const corrected = (await versionsOf(mid)).get('1:2')!;
      await disqualify(client, cid, corrected);
      const [row] = await tx.select().from(schema.claimNomineeFindings);
      expect([row!.nomineeVersionId, row!.nomineeRootVersionId]).toEqual([corrected, v.get('1:1')]);
      expect(await shares(cid)).toEqual([[1, 2, 100]]);
    });

    it('⭐⭐ (iv) a redetermination makes an EARLIER nominee stand ⇒ `person_unconfirmed`, ⛔ approval; DIFFERENT ⇒ they stand; SAME ⇒ disqualified', async () => {
      const { client, tx, cid, mid } = await determinedClaim(2, { determine: false });
      // The member re-declared rank 1 and rank 2 before the death; the determination at first lets the newest stand.
      await seedNomineeDeclaration(tx, PID, mid, { nominees: [{}, {}], declaredAt: LATER });
      await seedNomineeDetermination(client, PID, cid);
      const v = await versionsOf(mid);
      const { findingId } = findingInput(cid, v.get('1:2')!);
      await disqualify(client, cid, v.get('1:2')!, { findingId });
      expect(await shares(cid)).toEqual([[1, 2, 100]]);
      // A new certificate date puts the later declaration after the death: the earlier entries stand, with roots of their own.
      await seedNomineeDetermination(client, PID, cid, {
        certificateDate: DIED,
        marks: [...v].map(([k, id]) => ({ versionId: id, mark: k.endsWith(':1') ? ('stands' as const) : ('discarded' as const) })),
      });
      const waiting = await declarationOf(cid);
      expect(waiting.status).toBe('person_unconfirmed');
      expect(waiting.standing.map((p) => p.unansweredFindingIds)).toEqual([[findingId], [findingId]]);
      await seedNomineeNameCheck(client, PID, cid);
      const err = await assertNomineeNameCheckForApproval(tx, PID, cid, mid as never).catch((e: unknown) => e);
      expect(err).toBeInstanceOf(NomineeDeterminationRequiredError);
      expect((err as NomineeDeterminationRequiredError).reason).toBe('person_unconfirmed');
      // ⛔ A finding against somebody nobody has identified.
      expect(await reasonOf(disqualify(client, cid, v.get('1:1')!))).toBe('person_unconfirmed');
      await plantAnswer(cid, mid, findingId, v.get('1:2')!, v.get('2:1')!, 'version_different_person');
      await client.query('SAVEPOINT answers');
      await plantAnswer(cid, mid, findingId, v.get('1:2')!, v.get('1:1')!, 'version_different_person');
      expect(await shares(cid)).toEqual([
        [1, 1, 75],
        [2, 2, 25],
      ]);
      // …and can be found in their own right.
      expect((await disqualify(client, cid, v.get('1:1')!)).replayed).toBe(false);
      await client.query('ROLLBACK TO SAVEPOINT answers');
      await plantAnswer(cid, mid, findingId, v.get('1:2')!, v.get('1:1')!, 'version_same_person');
      expect(await shares(cid)).toEqual([[1, 2, 100]]);
    });

    it('(v) both found, and a lone nominee found ⇒ `empty` by `disqualification`; everybody discarded ⇒ by `determination`', async () => {
      const a = await determinedClaim();
      const v = await versionsOf(a.mid);
      await disqualify(a.client, a.cid, v.get('1:1')!);
      await disqualify(a.client, a.cid, v.get('2:1')!);
      expect(await declarationOf(a.cid)).toMatchObject({ status: 'empty', emptiedBy: 'disqualification' });
      const lone = await determinedClaim(1);
      await disqualify(lone.client, lone.cid, (await versionsOf(lone.mid)).get('1:1')!);
      expect(await declarationOf(lone.cid)).toMatchObject({ status: 'empty', emptiedBy: 'disqualification' });
      const none = await determinedClaim(1, { determine: false });
      const nv = await versionsOf(none.mid);
      await seedNomineeDetermination(none.client, PID, none.cid, {
        certificateDate: '2026-01-01',
        marks: [{ versionId: nv.get('1:1')!, mark: 'discarded' }],
      });
      expect(await declarationOf(none.cid)).toMatchObject({ status: 'empty', emptiedBy: 'determination' });
    });

    it('a SET-ASIDE finding is ignored, with a token that is ⛔ the pre-finding one; `asOf` reads each act at its own instant', async () => {
      const { client, tx, cid, mid } = await determinedClaim();
      const v = await versionsOf(mid);
      const before = await declarationOf(cid);
      const { findingId } = findingInput(cid, v.get('1:1')!);
      await disqualify(client, cid, v.get('1:1')!, { findingId });
      const hours = (n: number) => new Date(Date.now() + n * 3_600_000);
      await asSuperuser(client, () => client.query('UPDATE claim_nominee_findings SET recorded_at = $1 WHERE finding_id = $2', [hours(24), findingId]));
      await plantAnswer(cid, mid, findingId, v.get('1:1')!, v.get('1:1')!, 'review_set_aside', hours(48));
      const after = await declarationOf(cid);
      expect(after.entries).toEqual(before.entries);
      expect(after.token).not.toBe(before.token);
      const at = (n: number) => getEffectiveNomineeDeclarationAsOf(tx, PID, cid, hours(n));
      expect((await at(12)).token).toBe(before.token);
      expect((await at(36)).entries.map((e) => [e.rank, e.declaredRank, e.splitPct])).toEqual([[1, 2, 100]]);
      expect((await at(60)).token).toBe(after.token);
    });
  });
});
