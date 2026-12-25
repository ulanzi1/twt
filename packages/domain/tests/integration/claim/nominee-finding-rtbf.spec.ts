// Story 6.22c (AC12) — RTBF over a nominee's investigation and a payment on proof of succession. Live DB, as `twt_app`: without the column grants and
// the per-command UPDATE policies the scrub would match 0 rows under FORCE RLS (the 6.23a trap). Every Tier-1 column → sentinel, ⛔ only the ones
// somebody remembered: the leg reads the columns from the tables. What was decided, by whom and when is kept.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { addSuccessionProof, declineSuccession, recordSuccessionClaim, recordSuccessionYield } from '../../../src/claim/index.js';
import { CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS, CLAIM_SUCCESSION_FIELD_CLASS, createFakeKmsProvider } from '../../../src/encryption/index.js';
import { decryptTier1, parseEnvelope } from '../../../src/encryption/envelope.js';
import { claimId as toClaimId, claimSuccessionClaimId, claimSuccessionProofId, memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { ANONYMIZED_SENTINEL, anonymizeMember } from '../../../src/member/anonymize.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { driveClaimTo, enterAppScope, seedNomineeDeclaration, seedNomineeDetermination } from '../_helpers.js';
import { HELPLINE, foundAndOver, seedTrustee, type Client } from './_nominee-finding-fixtures.js';

const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
const kekRef = { resourceName: 'fake:rtbf-6-22c-kek' };
const TABLES = {
  claim_nominee_investigation_steps: CLAIM_NOMINEE_INVESTIGATION_FIELD_CLASS,
  claim_succession_claims: CLAIM_SUCCESSION_FIELD_CLASS,
  claim_succession_proofs: CLAIM_SUCCESSION_FIELD_CLASS,
} as const;
type Row = Record<string, unknown>;

describe.skipIf(!hasDatabase)('Story 6.22c — RTBF over a nominee finding and proof of succession (AC12)', { timeout: 30000 }, () => {
  setupLiveDb();

  async function world(client: Client) {
    const pid = toPariwarId(randomUUID());
    await enterAppScope(client, pid);
    const mid = randomUUID();
    await seedNomineeDeclaration(getTx().tx, pid, mid);
    const cid = toClaimId(randomUUID());
    await driveClaimTo(client, pid, cid, mid, 'verifier_review');
    await seedNomineeDetermination(client, pid, cid);
    const trustee = await seedTrustee(client, pid);
    await foundAndOver({ client, cid, pid });
    const by = (actorId: string) => ({ claimCaseId: cid, pariwarId: pid, actorId, actorDisplay: 'Staff Member', actor: 'operator' as const });
    const [a, b] = [claimSuccessionClaimId(randomUUID()), claimSuccessionClaimId(randomUUID())];
    for (const [id, note] of [[a, 'enc:v1:ZZ-note'], [b, null]] as const) {
      await recordSuccessionClaim(client, {
        ...by(HELPLINE), successionClaimId: id, nameCiphertext: 'enc:v1:ZZ-name', mobileCiphertext: 'enc:v1:ZZ-mobile', addressCiphertext: 'enc:v1:ZZ-address',
        relationship: 'daughter', noteCiphertext: note, confirmedNotAPersonFound: true,
      } as never);
      await addSuccessionProof(client, { ...by(HELPLINE), successionClaimId: id, proofId: claimSuccessionProofId(randomUUID()), objectKeyCiphertext: `enc:v1:ZZ-key-${id}`, contentType: 'application/pdf', sizeBytes: 10 } as never);
    }
    await recordSuccessionYield(client, { ...by(HELPLINE), successionClaimId: b, yieldsToId: a, basis: 'agrees', noteCiphertext: 'enc:v1:ZZ-yield' });
    await declineSuccession(client, { ...by(trustee), successionClaimId: a, noteCiphertext: 'enc:v1:ZZ-decision', toldMissingCiphertext: 'enc:v1:ZZ-missing' } as never);
    return { pid, mid, ids: [a, b] };
  }
  const rowsOf = async (client: Client, table: string, mid: string) =>
    (await client.query<Row>(`SELECT * FROM ${table} WHERE deceased_member_id = $1 ORDER BY 1`, [mid])).rows;

  it('⭐ every ciphertext of the erased member\'s three tables → sentinel, a NULL stays NULL, the rest is unchanged, and another member\'s rows are ⛔ touched', async () => {
    const { client, tx } = getTx();
    const other = await world(client);
    const w = await world(client);
    const before = Object.fromEntries(await Promise.all(Object.keys(TABLES).map(async (t) => [t, await rowsOf(client, t, w.mid)] as const)));

    const { successionProofKeyCiphertexts } = await anonymizeMember(tx, { kms, kekRef }, { memberId: toMemberId(w.mid), pariwarId: w.pid });
    // The two objects' keys come back AS STORED, for the caller to delete after commit.
    expect([...successionProofKeyCiphertexts].sort()).toEqual(w.ids.map((id) => `enc:v1:ZZ-key-${id}`).sort());

    let scrubbed = 0;
    for (const [table, fieldClass] of Object.entries(TABLES)) {
      const after = await rowsOf(client, table, w.mid);
      expect(after).toHaveLength(before[table]!.length);
      expect(after.length, table).toBeGreaterThan(0);
      for (const [i, row] of after.entries()) {
        const was = before[table]![i]!;
        for (const [column, value] of Object.entries(row)) {
          const at = `${table}.${column}`;
          if (!column.endsWith('_ciphertext') || was[column] === null) {
            expect(value, at).toEqual(was[column]);
            continue;
          }
          scrubbed += 1;
          expect(Buffer.from(await decryptTier1(parseEnvelope(value as string), { pariwarId: w.pid, fieldClass }, kms, kekRef)).toString('utf-8'), at).toBe(ANONYMIZED_SENTINEL);
        }
      }
      expect(JSON.stringify(after), table).not.toContain('ZZ-');
    }
    expect(scrubbed).toBeGreaterThanOrEqual(13);

    await enterAppScope(client, other.pid);
    expect(JSON.stringify(await rowsOf(client, 'claim_succession_claims', other.mid))).toContain('ZZ-name');
  });
});
