// Migration 0241 — the fraud register's BAN record: RLS + DB-level backstops (Story 6.22d, Task 1.1 / AC1; DL1 A).
//
// ⚠ These assert the CONSTRAINTS DIRECTLY — ⛔ never inferred through the ban writers (TR5: RLS legs run as `twt_app`).
//   · one ban per finding, and only a `member_found_guilty` finding of the ban's own claim (the composite FK);
//   · each step at most once; imposed XOR declined; the step ORDER (the BEFORE INSERT trigger);
//   · append-only for every role (only a step's reasons may be scrubbed; only the `claims` cascade deletes; ⛔ TRUNCATE);
//   · RLS: written in the origin only; read in the origin OR in a Pariwar a key names; keys by their own columns.
//
// Live DB only; each test runs in its own rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { setPariwarScope } from '../../../src/db.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppRoleNoScope, enterAppScope, seedClaim, seedMember } from '../_helpers.js';

const TABLES = ['fraud_register_bans', 'fraud_register_ban_steps', 'fraud_register_ban_keys'] as const;
const CT = 'enc:v1:reasons';

function pgCode(err: unknown): string | undefined {
  return (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code;
}
function pgConstraint(err: unknown): string | undefined {
  return (err as { constraint?: string }).constraint ?? (err as { cause?: { constraint?: string } }).cause?.constraint;
}

type Client = ReturnType<typeof getTx>['client'];

/** Run `attempt` under a savepoint and return the error it raised (or `undefined`). */
async function failure(client: Client, attempt: () => Promise<unknown>): Promise<unknown> {
  await client.query('SAVEPOINT leg');
  const err = await attempt().then(
    () => undefined,
    (e: unknown) => e,
  );
  await client.query('ROLLBACK TO SAVEPOINT leg');
  return err;
}

/** As the superuser: a member of A, a claim naming them, a finding of `kind` on it. */
async function seedFinding(kind: 'member_found_guilty' | 'member_found_innocent' = 'member_found_guilty') {
  const { tx } = getTx();
  const memberId = await seedMember(tx, PARIWAR_A, { state: 'active' });
  const claimCaseId = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: memberId, currentState: 'closed' });
  const findingId = randomUUID();
  await tx.insert(schema.claimNomineeFindings).values({
    findingId: findingId as never,
    claimCaseId: claimCaseId as never,
    pariwarId: PARIWAR_A,
    kind,
    rank: null,
    recordedByActorId: randomUUID(),
    recordedByDisplay: 'Test District Admin',
  });
  return { memberId, claimCaseId, findingId };
}

async function insertBan(client: Client, f: { memberId: string; claimCaseId: string; findingId: string }, banId = randomUUID()) {
  await client.query(
    `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
     VALUES ($1, $2, 'member', $3, 'blind-1', $4, $5)`,
    [banId, PARIWAR_A, f.memberId, f.findingId, f.claimCaseId],
  );
  return banId;
}

async function insertStep(client: Client, banId: string, step: string, pariwarId: string = PARIWAR_A) {
  await client.query(
    `INSERT INTO fraud_register_ban_steps (step_id, ban_id, pariwar_id, step, rationale_ciphertext, actor_id, actor_display)
     VALUES ($1, $2, $3, $4, $5, $6, 'Test Actor')`,
    [randomUUID(), banId, pariwarId, step, CT, randomUUID()],
  );
}

/** A referred ban in A's scope (as twt_app). */
async function referredBan() {
  const { client } = getTx();
  const f = await seedFinding();
  await enterAppScope(client, PARIWAR_A);
  const banId = await insertBan(client, f);
  await insertStep(client, banId, 'referred');
  return { ...f, client, banId };
}

describe.skipIf(!hasDatabase)('migration 0241 — the fraud register bans: RLS + DB backstops', { timeout: 20000 }, () => {
  setupLiveDb();

  it('FORCE ROW LEVEL SECURITY on all three tables (the catalog guard)', async () => {
    const { client } = getTx();
    const rls = await client.query<{ relname: string; relrowsecurity: boolean; relforcerowsecurity: boolean }>(
      'SELECT relname, relrowsecurity, relforcerowsecurity FROM pg_class WHERE relname = ANY($1) ORDER BY relname',
      [TABLES],
    );
    expect(rls.rows).toEqual(
      [...TABLES].sort().map((relname) => ({ relname, relrowsecurity: true, relforcerowsecurity: true })),
    );
  });

  it('⛔ no FOR ALL / DELETE policy — bans and keys SELECT + INSERT; steps SELECT + INSERT + UPDATE', async () => {
    const { client } = getTx();
    const pols = await client.query<{ tablename: string; cmd: string }>(
      'SELECT tablename, cmd FROM pg_policies WHERE tablename = ANY($1) ORDER BY tablename, cmd',
      [TABLES],
    );
    expect(pols.rows).toEqual([
      { tablename: 'fraud_register_ban_keys', cmd: 'INSERT' },
      { tablename: 'fraud_register_ban_keys', cmd: 'SELECT' },
      { tablename: 'fraud_register_ban_steps', cmd: 'INSERT' },
      { tablename: 'fraud_register_ban_steps', cmd: 'SELECT' },
      { tablename: 'fraud_register_ban_steps', cmd: 'UPDATE' },
      { tablename: 'fraud_register_bans', cmd: 'INSERT' },
      { tablename: 'fraud_register_bans', cmd: 'SELECT' },
    ]);
  });

  it('one ban per finding (23505), and only a GUILTY finding of the ban\'s own claim (23503)', async () => {
    const { client } = getTx();
    const guilty = await seedFinding();
    const innocent = await seedFinding('member_found_innocent');
    const other = await seedFinding();
    await enterAppScope(client, PARIWAR_A);
    await insertBan(client, guilty);

    const second = await failure(client, () => insertBan(client, guilty));
    expect(pgCode(second)).toBe('23505');
    expect(pgConstraint(second)).toBe('fraud_register_bans_finding_id_uq');

    const onInnocent = await failure(client, () => insertBan(client, innocent));
    expect(pgCode(onInnocent)).toBe('23503');
    expect(pgConstraint(onInnocent)).toBe('fraud_register_bans_finding_claim_kind_fk');

    // Another claim's finding: the claim_case_id leg of the composite FK.
    const crossed = await failure(client, () => insertBan(client, { ...other, claimCaseId: guilty.claimCaseId }));
    expect(pgCode(crossed)).toBe('23503');
  });

  it('a member ban needs its member, finding and claim (NULL-safe coherence CHECK); a blank blind index is refused', async () => {
    const { client } = getTx();
    const f = await seedFinding();
    await enterAppScope(client, PARIWAR_A);
    const noMember = await failure(client, () =>
      client.query(
        `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
         VALUES ($1, $2, 'member', NULL, 'blind-1', $3, $4)`,
        [randomUUID(), PARIWAR_A, f.findingId, f.claimCaseId],
      ),
    );
    expect(pgConstraint(noMember)).toBe('fraud_register_bans_subject_coherence_check');
    const blank = await failure(client, () =>
      client.query(
        `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
         VALUES ($1, $2, 'member', $3, '  ', $4, $5)`,
        [randomUUID(), PARIWAR_A, f.memberId, f.findingId, f.claimCaseId],
      ),
    );
    expect(pgConstraint(blank)).toBe('fraud_register_bans_blind_index_check');
    const filer = await failure(client, () =>
      client.query(
        `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
         VALUES ($1, $2, 'filer', $3, 'blind-1', $4, $5)`,
        [randomUUID(), PARIWAR_A, f.memberId, f.findingId, f.claimCaseId],
      ),
    );
    // Both the kind CHECK and the coherence CHECK refuse it (row `6-22e` widens both).
    expect(pgCode(filer)).toBe('23514');
    expect(['fraud_register_bans_subject_kind_check', 'fraud_register_bans_subject_coherence_check']).toContain(pgConstraint(filer));
  });

  it('the step ORDER: imposed / declined need referred; lifted needs imposed (the AFTER INSERT trigger, every role)', async () => {
    const { client } = getTx();
    const f = await seedFinding();
    await enterAppScope(client, PARIWAR_A);
    const banId = await insertBan(client, f);
    for (const step of ['imposed', 'imposition_declined', 'lifted']) {
      const err = await failure(client, () => insertStep(client, banId, step));
      expect(pgCode(err), step).toBe('23000');
      expect(String((err as Error).message), step).toMatch(/needs (a referred|an imposed) step first/);
    }
    await insertStep(client, banId, 'referred');
    const liftEarly = await failure(client, () => insertStep(client, banId, 'lifted'));
    expect(pgCode(liftEarly)).toBe('23000');
  });

  it('each step at most once (23505); imposed AFTER declined is refused (23505); lifted after imposed is accepted', async () => {
    const { client, banId } = await referredBan();
    const twice = await failure(client, () => insertStep(client, banId, 'referred'));
    expect(pgConstraint(twice)).toBe('fraud_register_ban_steps_one_step_per_ban_uq');

    await client.query('SAVEPOINT declined');
    await insertStep(client, banId, 'imposition_declined');
    const imposedAfterDecline = await failure(client, () => insertStep(client, banId, 'imposed'));
    expect(pgCode(imposedAfterDecline)).toBe('23505');
    expect(pgConstraint(imposedAfterDecline)).toBe('fraud_register_ban_steps_one_decision_per_ban_uq');
    await client.query('ROLLBACK TO SAVEPOINT declined');

    await insertStep(client, banId, 'imposed');
    await insertStep(client, banId, 'lifted');
    const steps = await client.query<{ step: string }>('SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at', [banId]);
    expect(steps.rows.map((r) => r.step)).toEqual(['referred', 'imposed', 'lifted']);
  });

  it('append-only for the app role: only a step\'s reasons are updatable; ⛔ DELETE; keys and bans never updated', async () => {
    const { client, banId } = await referredBan();
    await client.query(`UPDATE fraud_register_ban_steps SET rationale_ciphertext = 'enc:v1:scrubbed' WHERE ban_id = $1`, [banId]);
    const frozenStep = await failure(client, () => client.query(`UPDATE fraud_register_ban_steps SET actor_display = 'X' WHERE ban_id = $1`, [banId]));
    expect(pgCode(frozenStep)).toBe('42501');
    const banUpdate = await failure(client, () => client.query(`UPDATE fraud_register_bans SET subject_mobile_blind_index = 'x' WHERE ban_id = $1`, [banId]));
    expect(pgCode(banUpdate)).toBe('42501');
    const del = await failure(client, () => client.query('DELETE FROM fraud_register_ban_steps WHERE ban_id = $1', [banId]));
    expect(pgCode(del)).toBe('42501');
  });

  it('CR2-P15 — a `member_id` key is a LOWER-CASE uuid, or the row is refused (the matchers compare it as exact text); a `mobile_flag` key is free text', async () => {
    const { client, banId } = await referredBan();
    await client.query('RESET ROLE');
    const key = (kind: string, value: string, pariwar: string | null) =>
      client.query(`INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id) VALUES ($1, $2, $3, $4, $5)`, [
        banId, PARIWAR_A, kind, value, pariwar,
      ]);
    for (const bad of [randomUUID().toUpperCase(), ` ${randomUUID()}`, 'not-a-uuid', randomUUID().replace(/-/g, '')]) {
      const err = await failure(client, () => key('member_id', bad, PARIWAR_A));
      expect(pgCode(err), bad).toBe('23514');
      expect(pgConstraint(err), bad).toBe('fraud_register_ban_keys_member_id_shape_check');
    }
    expect(await failure(client, () => key('member_id', randomUUID(), PARIWAR_A))).toBeUndefined();
    expect(await failure(client, () => key('mobile_flag', 'Blind-Index-With-Capitals', null))).toBeUndefined();
  });

  it('append-only for the OWNER too: a frozen column, a direct DELETE and TRUNCATE are refused; the claims cascade deletes', async () => {
    const { client, banId, claimCaseId } = await referredBan();
    await client.query('RESET ROLE');
    await client.query(
      `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id) VALUES ($1, $2, 'mobile_flag', 'blind-1', NULL)`,
      [banId, PARIWAR_A],
    );
    for (const [label, sql] of [
      ['step frozen column', `UPDATE fraud_register_ban_steps SET step = 'imposed' WHERE ban_id = '${banId}'`],
      ['step created_at', `UPDATE fraud_register_ban_steps SET created_at = now() WHERE ban_id = '${banId}'`],
      ['ban update', `UPDATE fraud_register_bans SET subject_mobile_blind_index = 'x' WHERE ban_id = '${banId}'`],
      ['key update', `UPDATE fraud_register_ban_keys SET key_value = 'x' WHERE ban_id = '${banId}'`],
      ['step delete', `DELETE FROM fraud_register_ban_steps WHERE ban_id = '${banId}'`],
      ['key delete', `DELETE FROM fraud_register_ban_keys WHERE ban_id = '${banId}'`],
      ['ban delete', `DELETE FROM fraud_register_bans WHERE ban_id = '${banId}'`],
      ['truncate steps', 'TRUNCATE fraud_register_ban_steps'],
      ['truncate keys', 'TRUNCATE fraud_register_ban_keys'],
      ['truncate bans', 'TRUNCATE fraud_register_bans CASCADE'],
    ] as const) {
      const err = await failure(client, () => client.query(sql));
      expect(pgCode(err), label).toBe('23000');
      expect(String((err as Error).message), label).toMatch(/append-only/);
    }
    // The owner may scrub the reasons (the column-aware guard).
    await client.query(`UPDATE fraud_register_ban_steps SET rationale_ciphertext = 'enc:v1:scrubbed' WHERE ban_id = $1`, [banId]);

    // The claims delete cascades through findings → bans → steps / keys (the depth exception).
    await client.query('DELETE FROM claims WHERE claim_case_id = $1', [claimCaseId]);
    for (const t of TABLES) {
      const col = t === 'fraud_register_bans' || t === 'fraud_register_ban_steps' ? 'ban_id' : 'ban_id';
      expect((await client.query(`SELECT 1 FROM ${t} WHERE ${col} = $1`, [banId])).rows, t).toEqual([]);
    }
  });

  it('RLS: written in the origin only; read in A, ⛔ in B until a key names B, then the ban + chain (⛔ the origin\'s keys)', async () => {
    const { client, banId, memberId } = await referredBan();
    const memberB = randomUUID();

    // B cannot see or write A's ban.
    await setPariwarScope(client, PARIWAR_B);
    expect((await client.query('SELECT 1 FROM fraud_register_bans WHERE ban_id = $1', [banId])).rows).toEqual([]);
    expect((await client.query('SELECT 1 FROM fraud_register_ban_steps WHERE ban_id = $1', [banId])).rows).toEqual([]);
    const stepInB = await failure(client, () => insertStep(client, banId, 'imposed'));
    expect(pgCode(stepInB)).toBe('42501');
    const keyInB = await failure(client, () =>
      client.query(
        `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id) VALUES ($1, $2, 'member_id', $3, $4)`,
        [banId, PARIWAR_A, memberB, PARIWAR_B],
      ),
    );
    expect(pgCode(keyInB)).toBe('42501');

    // The origin writes the keys: A's own membership and B's.
    await setPariwarScope(client, PARIWAR_A);
    await insertStep(client, banId, 'imposed');
    await client.query(
      `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id)
       VALUES ($1, $2, 'member_id', $3, $2), ($1, $2, 'member_id', $4, $5), ($1, $2, 'mobile_flag', 'blind-1', NULL)`,
      [banId, PARIWAR_A, memberId, memberB, PARIWAR_B],
    );
    const badKey = await failure(client, () =>
      client.query(
        `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id) VALUES ($1, $2, 'mobile_flag', 'blind-2', $2)`,
        [banId, PARIWAR_A],
      ),
    );
    expect(pgConstraint(badKey)).toBe('fraud_register_ban_keys_pariwar_coherence_check');

    // Now B reads the ban and its chain through its key — and sees only its own key.
    await setPariwarScope(client, PARIWAR_B);
    expect((await client.query('SELECT 1 FROM fraud_register_bans WHERE ban_id = $1', [banId])).rows).toHaveLength(1);
    const chain = await client.query<{ step: string }>('SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at', [banId]);
    expect(chain.rows.map((r) => r.step)).toEqual(['referred', 'imposed']);
    const keys = await client.query<{ key_value: string }>('SELECT key_value FROM fraud_register_ban_keys WHERE ban_id = $1', [banId]);
    expect(keys.rows.map((r) => r.key_value)).toEqual([memberB]);
    // ⛔ B scrubs A's reasons (the update policy is origin-only — 0 rows touched).
    const scrub = await client.query(`UPDATE fraud_register_ban_steps SET rationale_ciphertext = 'enc:v1:x' WHERE ban_id = $1`, [banId]);
    expect(scrub.rowCount).toBe(0);

    // Unset scope: nothing.
    await client.query('RESET ROLE');
    await client.query(`SET LOCAL app.pariwar_id = ''`);
    await enterAppRoleNoScope(client);
    for (const t of TABLES) {
      expect((await client.query(`SELECT 1 FROM ${t} WHERE ban_id = $1`, [banId])).rows, t).toEqual([]);
    }
  });

  it('twt_service reads all three across Pariwars (SELECT only — the mobile-flag and subject reads)', async () => {
    const { client } = getTx();
    const grants = await client.query<{ table_name: string; privilege_type: string }>(
      `SELECT table_name, privilege_type FROM information_schema.role_table_grants
        WHERE grantee = 'twt_service' AND table_name = ANY($1) ORDER BY table_name, privilege_type`,
      [TABLES],
    );
    expect(grants.rows).toEqual([...TABLES].sort().map((table_name) => ({ table_name, privilege_type: 'SELECT' })));
  });
});
