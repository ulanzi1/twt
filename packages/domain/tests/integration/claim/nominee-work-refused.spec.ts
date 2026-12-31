// Story 6.45, Task 3 (AC6; DL6, DL7) — the work-list's REFUSED claims: a District Admin is sent to one only where a claimant waits for the "same
// person?" answer. Live DB, as `twt_app`, through the real writers, per-test ROLLBACK. The open claims' own list is `succession.spec.ts`'s.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  addSuccessionProof,
  authoriseSuccession,
  listNomineeWork,
  readClaimantOnFile,
  readRefusedClaimantCandidates,
  recordSuccessionClaim,
  type NomineeWorkItem,
} from '../../../src/claim/index.js';
import { claimSuccessionClaimId, claimSuccessionProofId, type ClaimId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_B, enterAppScope, seedClaimContact, seedNomineeDeclaration } from '../_helpers.js';
import {
  HELPLINE,
  LATER,
  PID,
  answer,
  asked,
  claimantIs,
  declarationOf,
  determinedClaim,
  earlierEntriesStand,
  found,
  foundAndOver,
  raise,
  reasonOf,
  refuse,
  review,
  seedTrustee,
  told,
  unconfirmedClaim,
  versionsOf,
} from './_nominee-finding-fixtures.js';
import { emitClaim } from './_one-payment-fixtures.js';

const work = async (mid: string, caps?: Parameters<typeof listNomineeWork>[2]) => (await listNomineeWork(getTx().tx, PID, caps)).items.filter((i) => i.deceasedMemberId === mid);
const brief = (items: readonly NomineeWorkItem[]) => items.map((i) => [i.kind, i.claimCaseId, i.rootVersionId]);
const candidates = async (mid: string) => (await readRefusedClaimantCandidates(getTx().tx, PID, 1000)).filter((x) => x.deceasedMemberId === mid).map((x) => x.claimCaseId);
const onFile = async (cid: ClaimId, mid: string) => (await readClaimantOnFile(getTx().tx, PID, cid, mid as never)).kind;

describe.skipIf(!hasDatabase)('Story 6.45 — a refused claim on the work-list (live DB)', { timeout: 60_000 }, () => {
  setupLiveDb();

  /** Refused, the claimant (`1:1`) ⛔ yet told apart from the person found. */
  async function waiting() {
    const c = await unconfirmedClaim();
    await claimantIs(c, c.one);
    await refuse(c);
    // The other question that work holds — the call to the person found — is ⛔ made about a refused claim (PQ1).
    expect(await onFile(c.cid, c.mid)).toBe('wait');
    return c;
  }

  it('⭐ listed while the claimant waits, dated by the finding; gone once answered, either way — from the statement too', async () => {
    const c = await waiting();
    const [item, ...more] = await work(c.mid);
    expect(more).toEqual([]);
    const { rows } = await c.client.query<{ at: Date }>(`SELECT acted_at AS at FROM claim_nominee_investigation_steps WHERE investigation_id = $1 AND step = 'found_took_part'`, [c.inv]);
    expect(item).toMatchObject({ kind: 'identify', claimCaseId: c.cid, claimState: 'denied', investigationId: c.inv, rootVersionId: c.one, successionClaimId: null, since: rows[0]!.at });
    expect(item!.investigation!.findingId).toBe(c.findingId);
    expect(await candidates(c.mid)).toEqual([c.cid]);
    for (const said of ['same_person', 'different_person'] as const) {
      await c.client.query('SAVEPOINT said');
      await answer(c, c.inv, c.one, said);
      expect(await candidates(c.mid), said).toEqual([]);
      // ⭐ DL6 — `two` is still a question on this claim, and ⛔ claimant waits for it: ⛔ listed.
      expect((await declarationOf(c.cid)).standing.find((p) => p.rootVersionId === c.two)!.unansweredFindingIds).toHaveLength(1);
      expect(await work(c.mid), said).toEqual([]);
      await c.client.query('ROLLBACK TO SAVEPOINT said');
    }
  });

  it('⛔ listed: the claimant is cleared, is the person found, or is ⛔ a nominee; ⛔ once the finding is set aside', async () => {
    const c = await waiting();
    const legs: [string, () => Promise<unknown>][] = [
      ['the person found', () => claimantIs(c, c.found)],
      ['stood beside them', async () => claimantIs(c, (await versionsOf(c.mid)).get('2:2')!)],
      ['⛔ a nominee', () =>
        c.client.query(
          `UPDATE claim_contacts SET claimant_nominee_version_id = NULL, claimant_name_ciphertext = 'enc:v1:n', claimant_mobile_ciphertext = 'enc:v1:m', claimant_address_ciphertext = 'enc:v1:a' WHERE claim_case_id = $1`,
          [c.cid],
        )],
    ];
    for (const [who, make] of legs) {
      await c.client.query('SAVEPOINT leg');
      await make();
      expect(await onFile(c.cid, c.mid), who).not.toBe('wait');
      expect([await work(c.mid), await candidates(c.mid)], who).toEqual([[], []]);
      await c.client.query('ROLLBACK TO SAVEPOINT leg');
    }
    // Set aside on review: raised and found while the claim was open, asked for since, decided once another claim of the death is open.
    const trustee = await seedTrustee(c.client);
    const open = await determinedClaim(2, { mid: c.mid });
    await told(open, c.inv, c.found);
    await asked(open, c.inv, c.found);
    await review(open, c.inv, c.found, 'set_aside', trustee);
    expect(await onFile(c.cid, c.mid)).toBe('claimant');
    expect([(await work(c.mid)).filter((i) => i.kind === 'identify'), await candidates(c.mid)]).toEqual([[], []]);
  });

  it('⭐ DL6 — ⛔ listed where the claimant is ⛔ waiting for THIS: a trustee agreed to pay somebody else on their claim, so ⛔ answer would send them a text', async () => {
    const own = await determinedClaim(1);
    const trustee = await seedTrustee(own.client);
    const f = await foundAndOver(own);
    await seedNomineeDeclaration(getTx().tx, PID, own.mid, { nominees: [{}], declaredAt: LATER }); // before the yes: a new version moves its token
    const act = (actorId: string) => ({ claimCaseId: own.cid, pariwarId: PID, actorId, actorDisplay: 'Staff', actor: 'operator' as const });
    const successor = claimSuccessionClaimId(randomUUID());
    await recordSuccessionClaim(own.client, {
      ...act(HELPLINE), successionClaimId: successor, nameCiphertext: 'enc:v1:Meena', mobileCiphertext: 'enc:v1:+919800000001', addressCiphertext: 'enc:v1:Gaya', relationship: 'daughter',
      noteCiphertext: null, confirmedNotAPersonFound: true,
    } as never);
    await addSuccessionProof(own.client, {
      ...act(HELPLINE), successionClaimId: successor, proofId: claimSuccessionProofId(randomUUID()), objectKeyCiphertext: 'enc:v1:key', contentType: 'application/pdf', sizeBytes: 10,
    } as never);
    await authoriseSuccession(own.client, { ...act(trustee), successionClaimId: successor, noteCiphertext: 'enc:v1:seen' } as never);
    const again = (await versionsOf(own.mid)).get('1:2')!;
    await claimantIs(own, again);
    await refuse(own);
    const other = await determinedClaim(1, { mid: own.mid }); // where the later entry stands, and could be answered about
    await refuse(other);
    expect((await declarationOf(other.cid)).standing[0]).toMatchObject({ rootVersionId: again, unansweredFindingIds: [f.findingId] });
    expect(await candidates(own.mid)).toEqual([own.cid]); // the statement only narrows
    expect(await onFile(own.cid, own.mid)).toBe('claimant_not_authorised');
    expect(await work(own.mid)).toEqual([]);
  });

  it('⛔ listed where nobody can be asked: the claimant’s entry stands on ⛔ claim of the death (the writer: `nothing_to_answer`)', async () => {
    const c = await determinedClaim(1);
    await seedNomineeDeclaration(getTx().tx, PID, c.mid, { nominees: [{}], declaredAt: LATER });
    const other = await determinedClaim(1, { mid: c.mid, determine: false });
    const again = (await versionsOf(c.mid)).get('1:2')!;
    await claimantIs(other, again);
    const f = await foundAndOver(c);
    await refuse(c);
    await refuse(other);
    expect(await onFile(other.cid, c.mid)).toBe('wait');
    expect(await candidates(c.mid)).toEqual([other.cid]);
    expect(await work(c.mid)).toEqual([]);
    expect(await reasonOf(answer(other, f.investigationId, again, 'different_person'))).toBe('nothing_to_answer');
  });

  it('⛔ listed where the writer would answer `claim_committed`: the doubt’s own claim is being paid (DL3)', async () => {
    const own = await determinedClaim();
    const f = await foundAndOver(own);
    await seedNomineeDeclaration(getTx().tx, PID, own.mid, { nominees: [{}, {}], declaredAt: LATER });
    const b = await determinedClaim(2, { mid: own.mid });
    const later = (await versionsOf(own.mid)).get('1:2')!;
    await claimantIs(b, later);
    await refuse(b);
    await own.client.query('SAVEPOINT own_refused');
    await refuse(own);
    expect(brief(await work(own.mid))).toEqual([['identify', b.cid, later]]); // the control
    await own.client.query('ROLLBACK TO SAVEPOINT own_refused');
    for (const [from, to, type] of [
      ['verifier_review', 'verifier_approved', 'claim.verifier_approved'],
      ['verifier_approved', 'state_trustee_freeze', 'claim.state_trustee_frozen'],
      ['state_trustee_freeze', 'state_trustee_approved', 'claim.state_trustee_approved'],
      ['state_trustee_approved', 'approved', 'claim.approved'],
    ] as const) {
      await emitClaim(own.client, PID, own.cid, own.mid, from, to, type);
    }
    expect(await onFile(b.cid, own.mid)).toBe('wait');
    expect(await work(own.mid)).toEqual([]);
    expect(await reasonOf(answer(b, f.investigationId, later, 'different_person'))).toBe('claim_committed');
  });

  it('⭐ beside an OPEN claim of the death: listed on the refused one where only it can ask; ⛔ twice where the open one asks already', async () => {
    const c = await waiting();
    const open = await determinedClaim(2, { mid: c.mid }); // the later entries stand: the person found, and the one beside them
    expect((await declarationOf(open.cid)).status).toBe('effective');
    const identify = async () => brief((await work(c.mid)).filter((i) => i.kind === 'identify'));
    expect(await identify()).toEqual([['identify', c.cid, c.one]]);
    // The open claim's own work is there as before.
    expect((await work(c.mid)).filter((i) => i.kind !== 'identify').map((i) => [i.kind, i.claimCaseId])).toEqual([['tell', open.cid]]);
    await earlierEntriesStand(open); // now the open claim waits for the same two people
    expect((await identify()).sort()).toEqual([['identify', open.cid, c.one], ['identify', open.cid, c.two]].sort());
  });

  it('⭐ two refused claims with ONE waiting person ⇒ one item', async () => {
    const c = await waiting();
    const two = await determinedClaim(2, { mid: c.mid, determine: false });
    await earlierEntriesStand(two);
    await claimantIs(two, c.one);
    await refuse(two);
    expect(await onFile(two.cid, c.mid)).toBe('wait');
    expect((await candidates(c.mid)).sort()).toEqual([c.cid, two.cid].sort());
    const items = brief(await work(c.mid));
    expect(items).toHaveLength(1);
    expect(items[0]![2]).toBe(c.one);
  });

  it('⭐ the claimant’s own claim has ⛔ determination ⇒ listed on ANOTHER refused claim where the entry stands, which has ⛔ contact record', async () => {
    const c = await unconfirmedClaim();
    await refuse(c); // ⛔ contact record: ⛔ a candidate itself
    const own = await determinedClaim(2, { mid: c.mid, determine: false });
    await claimantIs(own, c.one);
    await refuse(own);
    expect(await candidates(c.mid)).toEqual([own.cid]);
    expect(brief(await work(c.mid))).toEqual([['identify', c.cid, c.one]]);
    await answer(c, c.inv, c.one, 'different_person');
    expect(await onFile(own.cid, c.mid)).toBe('claimant');
    expect(await work(c.mid)).toEqual([]);
  });

  it('another Pariwar’s claim is ⛔ seen — also as the SUPERUSER, where RLS hides nothing', async () => {
    const c = await waiting();
    const theirs = async () => [
      (await listNomineeWork(getTx().tx, PARIWAR_B as never)).items.filter((i) => i.deceasedMemberId === c.mid),
      (await readRefusedClaimantCandidates(getTx().tx, PARIWAR_B as never, 1000)).filter((x) => x.deceasedMemberId === c.mid),
    ];
    await enterAppScope(c.client, PARIWAR_B);
    expect(await theirs()).toEqual([[], []]);
    await c.client.query('RESET ROLE');
    expect(await theirs()).toEqual([[], []]);
    expect(await work(c.mid)).toHaveLength(1); // the control
  });

  it('⭐ DL7 — a cap of their OWN: refused claims ⛔ push out an open one, and a full cap says so; together they stand by date', async () => {
    const [a, b] = [await waiting(), await waiting()];
    const open = await determinedClaim();
    await seedClaimContact(open.client, PID, open.cid);
    await raise(open);
    const mine = new Set([a.mid, b.mid, open.mid]);
    // One transaction has ONE `now()`: put the open doubt BETWEEN the two findings (a raw re-dating, as the table owner, guard off).
    await open.client.query('RESET ROLE');
    await open.client.query(`SET LOCAL session_replication_role = 'replica'`); // ⛔ `ALTER TABLE`: it would lock the table for the other files
    for (const [mid, hours] of [[a.mid, 2], [open.mid, 1]] as const) {
      await open.client.query('UPDATE claim_nominee_investigation_steps SET acted_at = acted_at - make_interval(hours => $2) WHERE deceased_member_id = $1', [mid, hours]);
    }
    await open.client.query(`SET LOCAL session_replication_role = 'origin'`);
    await enterAppScope(open.client, PID);
    const listed = async (caps: Parameters<typeof listNomineeWork>[2]) => {
      const r = await listNomineeWork(getTx().tx, PID, caps);
      return { kinds: r.items.filter((i) => mine.has(i.deceasedMemberId)).map((i) => i.kind), truncated: r.truncated };
    };
    expect(await listed({ deaths: 1, refused: 2 })).toEqual({ kinds: ['identify', 'decide', 'identify'], truncated: false });
    // (The two claims were filed in one transaction, so WHICH of them the cap keeps is ⛔ fixed here.)
    const one = await listed({ deaths: 1, refused: 1 });
    expect([one.kinds.sort(), one.truncated]).toEqual([['decide', 'identify'], true]);
    // An answered claim leaves the statement, so it takes ⛔ place in the cap.
    await answer(a, a.inv, a.one, 'different_person');
    expect(await listed({ deaths: 1, refused: 1 })).toEqual({ kinds: ['decide', 'identify'], truncated: false });
  });

  it('⛔ a candidate where ANY finding that stands names the claimant, though another has ⛔ settled them; one again when that finding is set aside', async () => {
    const c = await determinedClaim();
    const mine = (await versionsOf(c.mid)).get('1:1')!;
    const other = await determinedClaim(2, { mid: c.mid, determine: false });
    await claimantIs(other, mine);
    const one = await raise(c, 1);
    await found(c, one.investigationId);
    await seedNomineeDeclaration(getTx().tx, PID, c.mid, { nominees: [{}, {}], declaredAt: LATER });
    const later = await determinedClaim(2, { mid: c.mid });
    const v = await versionsOf(c.mid);
    await answer(later, one.investigationId, v.get('1:2')!, 'different_person');
    await answer(later, one.investigationId, v.get('2:2')!, 'different_person');
    const two = await raise(later, 1);
    await found(later, two.investigationId); // of `1:1` this one says nothing
    await refuse(other);
    expect(await onFile(other.cid, c.mid)).toBe('claimant_not_authorised');
    expect(await candidates(c.mid)).toEqual([]);
    const trustee = await seedTrustee(c.client);
    await told(later, one.investigationId, mine);
    await asked(later, one.investigationId, mine);
    await review(later, one.investigationId, mine, 'set_aside', trustee);
    expect(await onFile(other.cid, c.mid)).toBe('wait');
    expect(await candidates(c.mid)).toEqual([other.cid]);
  });

  it('⛔ a candidate where a "same person" answer names the claimant; one again when a review releases THEM', async () => {
    const c = await determinedClaim();
    const other = await determinedClaim(2, { mid: c.mid, determine: false });
    const one = await raise(c, 1);
    await found(c, one.investigationId);
    await seedNomineeDeclaration(getTx().tx, PID, c.mid, { nominees: [{}, {}], declaredAt: LATER });
    const later = await determinedClaim(2, { mid: c.mid });
    const v = await versionsOf(c.mid);
    const mine = v.get('1:2')!;
    await claimantIs(other, mine);
    await answer(later, one.investigationId, mine, 'same_person');
    await answer(later, one.investigationId, v.get('2:2')!, 'different_person');
    const two = await raise(c, 2); // about `2:1`: of `1:2` this finding says nothing
    await found(c, two.investigationId);
    await refuse(other);
    expect(await onFile(other.cid, c.mid)).toBe('claimant_not_authorised');
    expect(await candidates(c.mid)).toEqual([]);
    const trustee = await seedTrustee(c.client);
    const setAside = async (who: string) => {
      await told(later, one.investigationId, who);
      await asked(later, one.investigationId, who);
      await review(later, one.investigationId, who, 'set_aside', trustee);
      expect(await onFile(other.cid, c.mid)).toBe('wait');
      expect(await candidates(c.mid)).toEqual([other.cid]);
    };
    // The person the finding NAMES set aside: the whole finding ends, so they are released too.
    await c.client.query('SAVEPOINT named');
    await setAside(v.get('1:1')!);
    await c.client.query('ROLLBACK TO SAVEPOINT named');
    await setAside(mine);
  });

  it('⭐ AC6 — `since` is the NEWEST finding of the death, also where the item belongs to an older one', async () => {
    const c = await determinedClaim();
    const honest = (await versionsOf(c.mid)).get('2:1')!;
    const own = await determinedClaim(2, { mid: c.mid, determine: false });
    await claimantIs(own, honest);
    const one = await foundAndOver(c, 1); // `2:1` stood beside: settled by this one
    await seedNomineeDeclaration(getTx().tx, PID, c.mid, { nominees: [{}, {}], declaredAt: LATER });
    const later = await determinedClaim(2, { mid: c.mid });
    const v = await versionsOf(c.mid);
    await answer(later, one.investigationId, v.get('1:2')!, 'different_person');
    await answer(later, one.investigationId, v.get('2:2')!, 'different_person');
    const two = await raise(later, 1);
    await found(later, two.investigationId); // `2:2` stood beside: of `2:1` this one says nothing
    await earlierEntriesStand(c);
    await refuse(c);
    await refuse(own);
    await refuse(later);
    // One transaction has ONE `now()`: make the item's own finding the OLDER one (a raw re-dating, as the table owner, guard off).
    await c.client.query('RESET ROLE');
    await c.client.query(`SET LOCAL session_replication_role = 'replica'`);
    await c.client.query(`UPDATE claim_nominee_investigation_steps SET acted_at = acted_at - interval '2 hours' WHERE investigation_id = $1 AND step = 'found_took_part'`, [two.investigationId]);
    await c.client.query(`SET LOCAL session_replication_role = 'origin'`);
    const { rows } = await c.client.query<{ at: Date }>(`SELECT acted_at AS at FROM claim_nominee_investigation_steps WHERE investigation_id = $1 AND step = 'found_took_part'`, [one.investigationId]);
    await enterAppScope(c.client, PID);
    const items = (await work(c.mid)).filter((i) => i.kind === 'identify');
    expect(items).toMatchObject([{ claimCaseId: c.cid, investigationId: two.investigationId, rootVersionId: honest, since: rows[0]!.at }]);
  });

  it('⭐ two refused claims where the entry stands ⇒ listed on the CLAIMANT’S OWN, also where it is ⛔ the first', async () => {
    const c = await unconfirmedClaim();
    const second = await determinedClaim(2, { mid: c.mid, determine: false });
    await earlierEntriesStand(second);
    await refuse(c);
    await refuse(second);
    // The claimant's claim is the LAST of the two in the list's own order, so `the first` cannot pass for `their own`.
    const { rows } = await c.client.query<{ cid: ClaimId }>('SELECT claim_case_id AS cid FROM claims WHERE deceased_member_id = $1 ORDER BY created_at DESC, claim_case_id', [c.mid]);
    const last = rows.at(-1)!.cid;
    await claimantIs({ client: c.client, cid: last }, c.one);
    expect(brief(await work(c.mid))).toEqual([['identify', last, c.one]]);
  });

  it('a corrected claimant’s entry is the same person: listed, and answered', async () => {
    const c = await waiting();
    const fixed = randomUUID();
    await c.client.query(
      `INSERT INTO member_nominee_versions (version_id, member_id, pariwar_id, rank, version_no, declaration_id, kind, source, name_ciphertext, relationship, mobile_ciphertext, split_pct, recorded_at, effective_at, corrects_version_id)
       SELECT $2, member_id, pariwar_id, rank, 3, gen_random_uuid(), kind, 'correction', 'enc:v1:fixed', relationship, mobile_ciphertext, split_pct, now(), effective_at, version_id
         FROM member_nominee_versions WHERE version_id = $1`,
      [c.one, fixed],
    );
    await claimantIs(c, fixed);
    expect(brief(await work(c.mid))).toEqual([['identify', c.cid, c.one]]);
    await answer(c, c.inv, c.one, 'different_person');
    expect([await onFile(c.cid, c.mid), await work(c.mid)]).toEqual(['claimant', []]);
  });
});
