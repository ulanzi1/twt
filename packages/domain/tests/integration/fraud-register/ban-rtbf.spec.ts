// Story 6.22d (AC1, Task 1.3) — RTBF over the fraud register BAN's step reasons. Live DB, as `twt_app` (0241's column grant +
// the origin-only UPDATE policy — without the policy the scrub matches 0 rows under FORCE RLS).
//
// ⚠ Unreachable in production while PQ5 A's lock stands (a guilty member stays erasure-locked — `-623` Q5 A); the scrub is
// written now so the day the lock is ruled otherwise the reasons go with the person. This leg calls `anonymizeMember`
// DIRECTLY (⛔ through the erasure gate) for exactly that reason.
//   · the ORIGIN subject's erasure: every step's reasons → the sentinel; the ban, its steps and keys are KEPT;
//   · a membership the ban ENDED in another Pariwar (a `member_id` key, ⛔ the subject): its erasure leaves the ban untouched
//     (`6.22d-D2`).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { setPariwarScope } from '../../../src/db.js';
import { decryptTier1, encryptTier1, parseEnvelope, serializeEnvelope } from '../../../src/encryption/envelope.js';
import { FRAUD_REGISTER_BAN_FIELD_CLASS, createFakeKmsProvider } from '../../../src/encryption/index.js';
import { memberId as toMemberId, type PariwarId } from '../../../src/ids/index.js';
import { ANONYMIZED_SENTINEL, anonymizeMember } from '../../../src/member/anonymize.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedClaim, seedMember } from '../_helpers.js';

const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
const kekRef = { resourceName: 'fake:rtbf-6-22d-kek' };
const field = { pariwarId: PARIWAR_A as PariwarId, fieldClass: FRAUD_REGISTER_BAN_FIELD_CLASS };

async function dec(serialized: string): Promise<string> {
  return Buffer.from(await decryptTier1(parseEnvelope(serialized), field, kms, kekRef)).toString('utf-8');
}
async function encr(value: string): Promise<string> {
  return serializeEnvelope(await encryptTier1(Buffer.from(value, 'utf-8'), field, kms, kekRef));
}

describe.skipIf(!hasDatabase)('Story 6.22d — RTBF over the ban steps\' reasons (AC1)', { timeout: 20000 }, () => {
  setupLiveDb();

  async function seedImposedBan() {
    const { tx, client } = getTx();
    const subject = await seedMember(tx, PARIWAR_A, { state: 'active' });
    const keyedInB = await seedMember(tx, PARIWAR_B, { state: 'active' });
    const claimCaseId = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: subject, currentState: 'closed' });
    const findingId = randomUUID();
    await tx.insert(schema.claimNomineeFindings).values({
      findingId: findingId as never,
      claimCaseId: claimCaseId as never,
      pariwarId: PARIWAR_A,
      kind: 'member_found_guilty',
      rank: null,
      recordedByActorId: randomUUID(),
      recordedByDisplay: 'Test District Admin',
    });
    await enterAppScope(client, PARIWAR_A);
    const banId = randomUUID();
    await client.query(
      `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
       VALUES ($1, $2, 'member', $3, 'blind-rtbf', $4, $5)`,
      [banId, PARIWAR_A, subject, findingId, claimCaseId],
    );
    const reasons: Record<string, string> = {};
    for (const step of ['referred', 'imposed']) {
      reasons[step] = await encr(`ZZ-${step.toUpperCase()}-REASONS`);
      await client.query(
        `INSERT INTO fraud_register_ban_steps (step_id, ban_id, pariwar_id, step, rationale_ciphertext, actor_id, actor_display)
         VALUES ($1, $2, $3, $4, $5, $6, 'Test Actor')`,
        [randomUUID(), banId, PARIWAR_A, step, reasons[step], randomUUID()],
      );
    }
    await client.query(
      `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id)
       VALUES ($1, $2, 'member_id', $3, $2), ($1, $2, 'member_id', $4, $5), ($1, $2, 'mobile_flag', 'blind-rtbf', NULL)`,
      [banId, PARIWAR_A, subject, keyedInB, PARIWAR_B],
    );
    return { tx, client, subject, keyedInB, banId, reasons };
  }

  it('⭐ the ORIGIN subject\'s erasure: every step\'s reasons → the sentinel (rows matched > 0); the ban, steps and keys KEPT', async () => {
    const { tx, client, subject, banId, reasons } = await seedImposedBan();

    await anonymizeMember(tx, { kms, kekRef }, { memberId: toMemberId(subject), pariwarId: PARIWAR_A });

    const { rows } = await client.query<{ step: string; rationale_ciphertext: string; actor_display: string }>(
      'SELECT step, rationale_ciphertext, actor_display FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at',
      [banId],
    );
    expect(rows.map((r) => r.step)).toEqual(['referred', 'imposed']);
    for (const r of rows) {
      expect(r.rationale_ciphertext).not.toBe(reasons[r.step]);
      expect(await dec(r.rationale_ciphertext)).toBe(ANONYMIZED_SENTINEL);
      expect(r.actor_display).toBe('Test Actor');
    }
    expect((await client.query('SELECT 1 FROM fraud_register_bans WHERE ban_id = $1', [banId])).rows).toHaveLength(1);
    expect((await client.query('SELECT 1 FROM fraud_register_ban_keys WHERE ban_id = $1', [banId])).rows).toHaveLength(3);
  });

  it('a membership the ban ENDED in another Pariwar: its erasure leaves the ban\'s reasons untouched (6.22d-D2)', async () => {
    const { tx, client, keyedInB, banId, reasons } = await seedImposedBan();

    await setPariwarScope(client, PARIWAR_B);
    await anonymizeMember(tx, { kms, kekRef }, { memberId: toMemberId(keyedInB), pariwarId: PARIWAR_B });

    await setPariwarScope(client, PARIWAR_A);
    const { rows } = await client.query<{ step: string; rationale_ciphertext: string }>(
      'SELECT step, rationale_ciphertext FROM fraud_register_ban_steps WHERE ban_id = $1',
      [banId],
    );
    expect(rows).toHaveLength(2);
    for (const r of rows) expect(r.rationale_ciphertext).toBe(reasons[r.step]);
  });
  it('⭐ CR2-P16 / T5 — the same erasure run as the OWNER (RLS cannot mask): a key-named membership\'s erasure still scrubs ⛔ the ban\'s reasons — the scrub keys on the SUBJECT, not on the keys', async () => {
    // The leg above runs as `twt_app` in B's scope, where the UPDATE policy is origin-only: it would stay green even if the scrub were wrongly
    // keyed through `fraud_register_ban_keys`. As the superuser nothing hides A's rows, so only the statement's own predicate can spare them.
    const { tx, client, keyedInB, banId, reasons } = await seedImposedBan();
    await client.query('RESET ROLE');
    await anonymizeMember(tx, { kms, kekRef }, { memberId: toMemberId(keyedInB), pariwarId: PARIWAR_B });
    const { rows } = await client.query<{ step: string; rationale_ciphertext: string }>(
      'SELECT step, rationale_ciphertext FROM fraud_register_ban_steps WHERE ban_id = $1',
      [banId],
    );
    expect(rows).toHaveLength(2);
    for (const r of rows) expect(r.rationale_ciphertext).toBe(reasons[r.step]);
  });
});
