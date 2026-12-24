// The 0200 write guard and CHECKs, by raw SQL — Story 13.1 (AC2; I1–I3, I6, I10). Owner role (RLS cannot answer first),
// per-test ROLLBACK. Every trigger refusal is P0001 with the direct-write PREFIX AND the refusing RULE's own text (review
// R3-12: every RAISE shares the prefix, so a prefix-only match could not tell which rule fired — with the writer flag lost,
// rule (a) would answer every guarded leg); every CHECK is 23514 BY NAME. The projector-driven legs (a real transition, I4)
// live in `projector-trigger.spec.ts`.

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { isFieldWorkerStateDirectWriteError } from '../../../src/field-worker/errors.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A } from '../_helpers.js';
import {
  DIRECT_WRITE_PREFIX,
  GUARD_OFF,
  GUARD_ON,
  RAW_INSERT_SQL,
  expectSqlRejected,
  guardedUpdate,
  rawInsertParams,
} from './_fixtures.js';

/** Each trigger rule's distinguishing text — a fragment of its RAISE message in migration 0200 (review R3-12). */
const RULE = {
  unguardedInsert: 'only the event-replay projector may create',
  unguardedUpdate: 'only the event-replay projector may update',
  genesisShape: 'a genesis INSERT must be',
  // Story 13.1f (AD4) — 0207's rule (t′) replaces 0200 / 0201's (t) "a terminated field worker is never updated".
  terminated: 'a terminated field worker leaves terminated only by an undo',
  identity: 'identity is immutable',
  version: 'state_event_version must strictly increase',
  kycBackwards: 'kyc_status never goes completed -> pending',
  districtCoincides: 'a district change must not coincide',
  delete: 'a field-worker row is never deleted',
  approver: 'approved_by_display is set once', // Story 13.1a — 0201 rule (f)
  // Story 13.3e (I4) — 0235's rule (b′): the two mobile columns change only on the restore after an allowed appeal. It answers BEFORE (b),
  // so every mobile change outside that write — once (b)'s identity refusal — now carries THIS text (still refused, on purpose).
  number: 'mobile number changes only when a Pariwar Admin gives a new number after an allowed appeal',
} as const;

/** Story 13.1f (AD4) — the undo writer variable the projector sets for `field_worker.ending_undone` ONLY. */
const UNDO_ON = "SET LOCAL app.field_worker_undo_writer = 'on'";
const UNDO_OFF = "SET LOCAL app.field_worker_undo_writer = 'off'";
/** Story 13.3e (I4) — the number writer variable the projector sets for cause `appeal_allowed_new_number` ONLY, nested inside the undo's. */
const NUMBER_ON = "SET LOCAL app.field_worker_number_writer = 'on'";
const NUMBER_OFF = "SET LOCAL app.field_worker_number_writer = 'off'";

/** Run `text`, expect P0001 with the direct-write prefix and `rule`'s text; the tx stays usable (a savepoint). */
async function expectDirectWrite(client: pg.PoolClient, text: string, params: unknown[], rule: string): Promise<void> {
  await client.query('SAVEPOINT expect_direct_write');
  let caught: { code?: string; message?: string } | null = null;
  try {
    await client.query(text, params);
  } catch (e) {
    caught = e as { code?: string; message?: string };
  }
  await client.query('ROLLBACK TO SAVEPOINT expect_direct_write');
  await client.query('RELEASE SAVEPOINT expect_direct_write');
  expect(caught, `expected P0001 from: ${text}`).not.toBeNull();
  expect(caught!.code).toBe('P0001');
  expect(caught!.message).toMatch(new RegExp(`^${DIRECT_WRITE_PREFIX}`));
  expect(caught!.message, `the refusing rule for: ${text}`).toContain(rule);
  // G25 — every rule's message carries the shared prefix, so the API's matcher maps each refusal (13.1f AC4).
  expect(isFieldWorkerStateDirectWriteError(caught)).toBe(true);
}

/** A genesis row as the owner, guarded. */
async function seed(client: pg.PoolClient, district = 'Patna'): Promise<string> {
  const id = randomUUID();
  await client.query(GUARD_ON);
  await client.query(RAW_INSERT_SQL, rawInsertParams(id, PARIWAR_A, { district }));
  await client.query(GUARD_OFF);
  return id;
}

async function rowOf(client: pg.PoolClient, id: string): Promise<Record<string, unknown>> {
  return (await client.query('SELECT *, ended_on::text AS ended_on FROM field_workers WHERE field_worker_id = $1', [id])).rows[0];
}

describe.skipIf(!hasDatabase)('field_workers write guard (AC2 — I1–I3, I6, I10)', () => {
  setupLiveDb();

  it('I1: an UNGUARDED INSERT is refused — CONTROL: the same INSERT guarded succeeds', async () => {
    const { client } = getTx();
    const id = randomUUID();
    await expectDirectWrite(client, RAW_INSERT_SQL, rawInsertParams(id, PARIWAR_A), RULE.unguardedInsert);
    await client.query(GUARD_ON);
    await client.query(RAW_INSERT_SQL, rawInsertParams(id, PARIWAR_A));
    expect((await rowOf(client, id)).current_state).toBe('pending_kyc');
  });

  it('I1: an UNGUARDED UPDATE of ANY column is refused — `audit_id` alone, a projected column, an identity column', async () => {
    const { client } = getTx();
    const id = await seed(client);
    for (const set of ['audit_id = gen_random_uuid()', "kyc_status = 'completed', state_event_version = 2", "registered_by_display = 'X'"]) {
      await expectDirectWrite(client, `UPDATE field_workers SET ${set} WHERE field_worker_id = $1`, [id], RULE.unguardedUpdate);
    }
  });

  it('I3: a guarded INSERT that is not the genesis shape is refused (state, kyc, version, reason, ended_on, blank district)', async () => {
    const { client } = getTx();
    await client.query(GUARD_ON);
    const cases: [string, unknown[]][] = [
      ['state', rawInsertParams(randomUUID(), PARIWAR_A, { currentState: 'active', kycStatus: 'completed' })],
      ['kyc', rawInsertParams(randomUUID(), PARIWAR_A, { kycStatus: 'completed' })],
      ['version', rawInsertParams(randomUUID(), PARIWAR_A, { stateEventVersion: 2 })],
      ['blank district', rawInsertParams(randomUUID(), PARIWAR_A, { district: '   ' })],
    ];
    for (const [, params] of cases) await expectDirectWrite(client, RAW_INSERT_SQL, params, RULE.genesisShape);
    // A reason or an ended_on at genesis — the INSERT column list carries neither, so add them.
    await expectDirectWrite(
      client,
      RAW_INSERT_SQL.replace('district, audit_id)', 'district, audit_id, state_reason_code)').replace('$12)', "$12, 'under_review')"),
      rawInsertParams(randomUUID(), PARIWAR_A),
      RULE.genesisShape,
    );
    await expectDirectWrite(
      client,
      RAW_INSERT_SQL.replace('district, audit_id)', 'district, audit_id, ended_on)').replace('$12)', "$12, '2026-11-01')"),
      rawInsertParams(randomUUID(), PARIWAR_A),
      RULE.genesisShape,
    );
  });

  it('I2: a GUARDED UPDATE that changes an identity column is refused — name, mobile index, pariwar, display, created_at', async () => {
    const { client } = getTx();
    const id = await seed(client);
    await client.query(GUARD_ON);
    // Story 13.3e (0235, on purpose) — the mobile columns are refused by rule (b′), which answers before (b): still refused, its own text.
    for (const set of ["mobile_blind_index = 'other-index'", "mobile_ciphertext = 'enc:v1:other'"]) {
      await expectDirectWrite(client, `UPDATE field_workers SET ${set}, state_event_version = 2 WHERE field_worker_id = $1`, [id], RULE.number);
    }
    for (const set of [
      "name_ciphertext = 'enc:v1:other'",
      `pariwar_id = '${randomUUID()}'`,
      "registered_by_display = 'Someone Else'",
      "created_at = now() - interval '1 day'",
    ]) {
      await expectDirectWrite(client, `UPDATE field_workers SET ${set}, state_event_version = 2 WHERE field_worker_id = $1`, [id], RULE.identity);
    }
  });

  it('I3: a guarded UPDATE with a non-increasing version is refused — CONTROL: version + 1 passes', async () => {
    const { client } = getTx();
    const id = await seed(client);
    await client.query(GUARD_ON);
    await expectDirectWrite(client, "UPDATE field_workers SET kyc_status = 'completed', state_event_version = 1 WHERE field_worker_id = $1", [id], RULE.version);
    await client.query("UPDATE field_workers SET kyc_status = 'completed', state_event_version = 2 WHERE field_worker_id = $1", [id]);
    expect((await rowOf(client, id)).kyc_status).toBe('completed');
  });

  it('I3 (d′): kyc_status never goes completed → pending, even guarded', async () => {
    const { client } = getTx();
    const id = await seed(client);
    await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
    await client.query(GUARD_ON);
    await expectDirectWrite(client, "UPDATE field_workers SET kyc_status = 'pending', state_event_version = 3 WHERE field_worker_id = $1", [id], RULE.kycBackwards);
  });

  it('I3 (e′): a district change together with a state / kyc / reason / ended_on change is refused — CONTROL: a district-only move passes', async () => {
    const { client } = getTx();
    const id = await seed(client);
    await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
    await guardedUpdate(client, id, "current_state = 'active', state_event_version = 3, approved_by_display = 'Raw Approver'");
    await client.query(GUARD_ON);
    for (const extra of [
      "current_state = 'suspended', state_reason_code = 'under_review'",
      "current_state = 'terminated', state_reason_code = 'inactive', ended_on = '2026-11-01'",
    ]) {
      await expectDirectWrite(client, `UPDATE field_workers SET district = 'Gaya', ${extra}, state_event_version = 4 WHERE field_worker_id = $1`, [id], RULE.districtCoincides);
    }
    // kyc: from a fresh pending row.
    const fresh = await seed(client);
    await client.query(GUARD_ON);
    await expectDirectWrite(client, "UPDATE field_workers SET district = 'Gaya', kyc_status = 'completed', state_event_version = 2 WHERE field_worker_id = $1", [fresh], RULE.districtCoincides);
    // CONTROL — the district alone.
    await client.query("UPDATE field_workers SET district = 'Gaya', state_event_version = 4 WHERE field_worker_id = $1", [id]);
    expect((await rowOf(client, id)).district).toBe('Gaya');
  });

  it('I6 (Story 13.1f AD4, rule (t′)): a GUARDED UPDATE of a TERMINATED row WITHOUT the undo variable is refused, whatever it changes', async () => {
    const { client } = getTx();
    const id = await seed(client);
    await guardedUpdate(client, id, "current_state = 'terminated', state_reason_code = 'registered_in_error', ended_on = '2026-11-01', state_event_version = 2");
    await client.query(GUARD_ON);
    for (const set of [
      "current_state = 'pending_kyc', state_reason_code = NULL, ended_on = NULL",
      'audit_id = gen_random_uuid()',
      "district = 'Gaya'",
      'updated_at = now()',
    ]) {
      await expectDirectWrite(client, `UPDATE field_workers SET ${set}, state_event_version = 3 WHERE field_worker_id = $1`, [id], RULE.terminated);
    }
  });

  describe('AC4 (Story 13.1f AD4) — the database admits only an UNDO-SHAPED update out of terminated', () => {
    /** A worker ended from pending_kyc at version 2. */
    async function ended(client: pg.PoolClient): Promise<string> {
      const id = await seed(client);
      await guardedUpdate(client, id, "current_state = 'terminated', state_reason_code = 'registered_in_error', ended_on = '2026-11-01', state_event_version = 2");
      return id;
    }
    const UNDO_SHAPE = "current_state = 'pending_kyc', state_reason_code = NULL, ended_on = NULL, state_event_version = 3";

    it('(1) UNGUARDED (no writer variable, the undo variable on) — rule (a) answers first', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(UNDO_ON);
      await expectDirectWrite(client, `UPDATE field_workers SET ${UNDO_SHAPE} WHERE field_worker_id = $1`, [id], RULE.unguardedUpdate);
    });

    it('(2) guarded WITHOUT the undo variable — (t′)', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(GUARD_ON);
      await client.query(UNDO_OFF);
      await expectDirectWrite(client, `UPDATE field_workers SET ${UNDO_SHAPE} WHERE field_worker_id = $1`, [id], RULE.terminated);
    });

    it('(3)-(6) with the undo variable: staying terminated, setting an ended_on, changing the district, changing the KYC status — each (t′), answering before (c)', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(GUARD_ON);
      await client.query(UNDO_ON);
      for (const set of [
        // (3) keeps `terminated` (another reason) — and the version does NOT increase, so (c) would refuse too: (t′) answers first.
        "current_state = 'terminated', state_reason_code = 'inactive', state_event_version = 2",
        // (4) leaves terminated but keeps a last day.
        "current_state = 'pending_kyc', state_reason_code = NULL, ended_on = '2026-11-01', state_event_version = 3",
        // (5) changes the district.
        "current_state = 'pending_kyc', state_reason_code = NULL, ended_on = NULL, district = 'Gaya', state_event_version = 3",
        // (6) changes the KYC status pending -> completed.
        "current_state = 'pending_kyc', state_reason_code = NULL, ended_on = NULL, kyc_status = 'completed', state_event_version = 3",
      ]) {
        await expectDirectWrite(client, `UPDATE field_workers SET ${set} WHERE field_worker_id = $1`, [id], RULE.terminated);
      }
    });

    it('CONTROL: the legal undo shape passes (guarded, the undo variable on) — and the other rules still bite: (b) an identity change with the undo shape; (c) a version that does not increase', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(GUARD_ON);
      await client.query(UNDO_ON);
      // Story 13.3e (0235, on purpose): a mobile change with the undo shape but WITHOUT the number writer — rule (b′), before (b).
      await expectDirectWrite(client, `UPDATE field_workers SET ${UNDO_SHAPE}, mobile_blind_index = 'x' WHERE field_worker_id = $1`, [id], RULE.number);
      await expectDirectWrite(client, `UPDATE field_workers SET ${UNDO_SHAPE}, name_ciphertext = 'enc:v1:x' WHERE field_worker_id = $1`, [id], RULE.identity);
      await expectDirectWrite(client, "UPDATE field_workers SET current_state = 'pending_kyc', state_reason_code = NULL, ended_on = NULL, state_event_version = 2 WHERE field_worker_id = $1", [id], RULE.version);
      await client.query(`UPDATE field_workers SET ${UNDO_SHAPE} WHERE field_worker_id = $1`, [id]);
      await client.query(UNDO_OFF);
      await client.query(GUARD_OFF);
      const row = await rowOf(client, id);
      expect(row.current_state).toBe('pending_kyc');
      expect(row.ended_on).toBeNull();
      expect(row.district).toBe('Patna');
    });

    it('(b) on a LIVE row still refuses an identity change, the undo variable notwithstanding', async () => {
      const { client } = getTx();
      const id = await seed(client);
      await client.query(GUARD_ON);
      await client.query(UNDO_ON);
      // Story 13.3e (0235, on purpose): the mobile — rule (b′); the name — rule (b), as before.
      await expectDirectWrite(client, "UPDATE field_workers SET mobile_blind_index = 'x', state_event_version = 2 WHERE field_worker_id = $1", [id], RULE.number);
      await expectDirectWrite(client, "UPDATE field_workers SET name_ciphertext = 'enc:v1:x', state_event_version = 2 WHERE field_worker_id = $1", [id], RULE.identity);
    });

    it('AC10 (b): previous_field_worker_id is immutable — a guarded UPDATE that SETS it on a row that never had one, and one that CLEARS or CHANGES it on a row written with one, is refused by rule (b)', async () => {
      const { client } = getTx();
      const old = await ended(client);
      const other = await ended(client);
      const fresh = await seed(client);
      await client.query(GUARD_ON);
      await expectDirectWrite(client, 'UPDATE field_workers SET previous_field_worker_id = $2, state_event_version = 2 WHERE field_worker_id = $1', [fresh, old], RULE.identity);
      // Code review round 2, R2B-9: the old test's second row came from the INSERT helper, which writes NO link - so "or CHANGES it" never ran
      // (its own comment said so). This row is written WITH one, as the projector's genesis INSERT writes it (the one allowed write).
      const linked = randomUUID();
      await client.query(GUARD_ON);
      await client.query(
        `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id, registered_by_display, current_state, state_event_version, kyc_status, district, audit_id, previous_field_worker_id)
         VALUES ($1, $2, 'enc:v1:n', 'enc:v1:m', $3, gen_random_uuid(), 'X', 'pending_kyc', 1, 'pending', 'Patna', gen_random_uuid(), $4)`,
        [linked, PARIWAR_A, `idx-${randomUUID()}`, old],
      );
      await client.query(GUARD_OFF);
      expect((await rowOf(client, linked))['previous_field_worker_id']).toBe(old); // CONTROL — the link was written, so the legs below have something to change
      await client.query(GUARD_ON);
      await expectDirectWrite(client, 'UPDATE field_workers SET previous_field_worker_id = NULL, state_event_version = 2 WHERE field_worker_id = $1', [linked], RULE.identity); // cleared
      await expectDirectWrite(client, 'UPDATE field_workers SET previous_field_worker_id = $2, state_event_version = 2 WHERE field_worker_id = $1', [linked, other], RULE.identity); // changed
    });
  });

  describe('AC7 (Story 13.3e, migration 0235 rule (b′)) — the mobile number changes ONLY on the restore after an allowed appeal', () => {
    /** A worker ended from pending_kyc at version 2. */
    async function ended(client: pg.PoolClient): Promise<string> {
      const id = await seed(client);
      await guardedUpdate(client, id, "current_state = 'terminated', state_reason_code = 'registered_in_error', ended_on = '2026-11-01', state_event_version = 2");
      return id;
    }
    const RESTORE = "current_state = 'pending_kyc', state_reason_code = NULL, ended_on = NULL, state_event_version = 3";
    const NEW_NUMBER = "mobile_ciphertext = 'enc:v1:new-number', mobile_blind_index = 'new-index'";

    it('ACCEPTED: the restoring write with BOTH writer variables and BOTH columns changed — the row is restored on the new number', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(GUARD_ON);
      await client.query(UNDO_ON);
      await client.query(NUMBER_ON);
      await client.query(`UPDATE field_workers SET ${RESTORE}, ${NEW_NUMBER} WHERE field_worker_id = $1`, [id]);
      await client.query(NUMBER_OFF);
      await client.query(UNDO_OFF);
      await client.query(GUARD_OFF);
      const row = await rowOf(client, id);
      expect(row.current_state).toBe('pending_kyc');
      expect(row.mobile_ciphertext).toBe('enc:v1:new-number');
      expect(row.mobile_blind_index).toBe('new-index');
    });

    it('REFUSED with the undo writer ONLY (no number writer) — and with the number writer ONLY (no undo writer: (t′) answers first)', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(GUARD_ON);
      await client.query(UNDO_ON);
      await client.query(NUMBER_OFF);
      await expectDirectWrite(client, `UPDATE field_workers SET ${RESTORE}, ${NEW_NUMBER} WHERE field_worker_id = $1`, [id], RULE.number);
      await client.query(UNDO_OFF);
      await client.query(NUMBER_ON);
      await expectDirectWrite(client, `UPDATE field_workers SET ${RESTORE}, ${NEW_NUMBER} WHERE field_worker_id = $1`, [id], RULE.terminated);
    });

    it('REFUSED on a LIVE row (active → active) with both writer variables on', async () => {
      const { client } = getTx();
      const id = await seed(client);
      await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
      await guardedUpdate(client, id, "current_state = 'active', approved_by_display = 'Approver', state_event_version = 3");
      await client.query(GUARD_ON);
      await client.query(UNDO_ON);
      await client.query(NUMBER_ON);
      await expectDirectWrite(client, `UPDATE field_workers SET ${NEW_NUMBER}, state_event_version = 4 WHERE field_worker_id = $1`, [id], RULE.number);
    });

    it('REFUSED when the row stays terminated, when only ONE of the two columns changes, and for the NAME — both writer variables on', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(GUARD_ON);
      await client.query(UNDO_ON);
      await client.query(NUMBER_ON);
      // Stays terminated — (t′) answers first (the number rule never sees a write that is not an undo).
      await expectDirectWrite(client, `UPDATE field_workers SET current_state = 'terminated', state_reason_code = 'inactive', state_event_version = 3, ${NEW_NUMBER} WHERE field_worker_id = $1`, [id], RULE.terminated);
      await expectDirectWrite(client, `UPDATE field_workers SET ${RESTORE}, mobile_ciphertext = 'enc:v1:new-number' WHERE field_worker_id = $1`, [id], RULE.number);
      await expectDirectWrite(client, `UPDATE field_workers SET ${RESTORE}, mobile_blind_index = 'new-index' WHERE field_worker_id = $1`, [id], RULE.number);
      await expectDirectWrite(client, `UPDATE field_workers SET ${RESTORE}, ${NEW_NUMBER}, name_ciphertext = 'enc:v1:new-name' WHERE field_worker_id = $1`, [id], RULE.identity);
      // CONTROL — the same transaction, the legal write: so each refusal above was the rule, not a broken fixture.
      await client.query(`UPDATE field_workers SET ${RESTORE}, ${NEW_NUMBER} WHERE field_worker_id = $1`, [id]);
      expect((await rowOf(client, id)).mobile_blind_index).toBe('new-index');
    });

    it('UNGUARDED (no state writer, both other variables on) — rule (a) answers first', async () => {
      const { client } = getTx();
      const id = await ended(client);
      await client.query(UNDO_ON);
      await client.query(NUMBER_ON);
      await expectDirectWrite(client, `UPDATE field_workers SET ${RESTORE}, ${NEW_NUMBER} WHERE field_worker_id = $1`, [id], RULE.unguardedUpdate);
    });
  });

  it('I10: a DELETE as the OWNER is refused by the BEFORE DELETE trigger (P0001)', async () => {
    const { client } = getTx();
    const id = await seed(client);
    await expectDirectWrite(client, 'DELETE FROM field_workers WHERE field_worker_id = $1', [id], RULE.delete);
    // ⛔ "the row survived" here (review R3-11): `expectDirectWrite` has already rolled back to its savepoint, so the row would be
    // back even had the DELETE succeeded — the P0001 with the delete rule's own text IS the proof.
  });
});

describe.skipIf(!hasDatabase)('field_workers CHECKs, by name (AC2 — 23514)', () => {
  setupLiveDb();

  async function seeded(): Promise<{ client: pg.PoolClient; id: string }> {
    const { client } = getTx();
    return { client, id: await seed(client) };
  }

  it('_active_needs_kyc: a guarded move to active while kyc is pending', async () => {
    const { client, id } = await seeded();
    await client.query(GUARD_ON);
    await expectSqlRejected(client, "UPDATE field_workers SET current_state = 'active', state_event_version = 2 WHERE field_worker_id = $1", [id], '23514', 'field_workers_active_needs_kyc');
  });

  it('_state_reason_pair: suspended without a reason; a reason on an active worker', async () => {
    const { client, id } = await seeded();
    await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
    await guardedUpdate(client, id, "current_state = 'active', state_event_version = 3, approved_by_display = 'Raw Approver'");
    await client.query(GUARD_ON);
    await expectSqlRejected(client, "UPDATE field_workers SET current_state = 'suspended', state_event_version = 4 WHERE field_worker_id = $1", [id], '23514', 'field_workers_state_reason_pair');
    await expectSqlRejected(client, "UPDATE field_workers SET state_reason_code = 'under_review', state_event_version = 4 WHERE field_worker_id = $1", [id], '23514', 'field_workers_state_reason_pair');
  });

  it('_state_reason_subset: `reassigned` stored as a suspension reason; `under_review` as a termination reason', async () => {
    const { client, id } = await seeded();
    await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
    await guardedUpdate(client, id, "current_state = 'active', state_event_version = 3, approved_by_display = 'Raw Approver'");
    await client.query(GUARD_ON);
    await expectSqlRejected(client, "UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'reassigned', state_event_version = 4 WHERE field_worker_id = $1", [id], '23514', 'field_workers_state_reason_subset');
    await expectSqlRejected(client, "UPDATE field_workers SET current_state = 'terminated', state_reason_code = 'under_review', ended_on = '2026-11-01', state_event_version = 4 WHERE field_worker_id = $1", [id], '23514', 'field_workers_state_reason_subset');
  });

  it('_state_reason_subset (0203 + 0204, Story 13.1c AC6 (g)): `died` stored as a suspension reason is refused; on a terminated row it is accepted', async () => {
    const { client, id } = await seeded();
    await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
    await guardedUpdate(client, id, "current_state = 'active', state_event_version = 3, approved_by_display = 'Raw Approver'");
    await client.query(GUARD_ON);
    await expectSqlRejected(client, "UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'died', state_event_version = 4 WHERE field_worker_id = $1", [id], '23514', 'field_workers_state_reason_subset');
    // CONTROL — the same row, ended `died`.
    await client.query("UPDATE field_workers SET current_state = 'terminated', state_reason_code = 'died', ended_on = '2026-11-01', state_event_version = 4 WHERE field_worker_id = $1", [id]);
    const row = await rowOf(client, id);
    expect(row.current_state).toBe('terminated');
    expect(row.state_reason_code).toBe('died');
  });

  // Story 13.6 (AC5; 0244 + 0245) — `conduct` and `fraud_confirmed` are refused as a SUSPENSION reason and accepted on a terminated row.
  it.each(['conduct', 'fraud_confirmed'])('_state_reason_subset (0244 + 0245, Story 13.6 AC5): `%s` stored as a suspension reason is refused; on a terminated row it is accepted', async (reason) => {
    const { client, id } = await seeded();
    await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
    await guardedUpdate(client, id, "current_state = 'active', state_event_version = 3, approved_by_display = 'Raw Approver'");
    await client.query(GUARD_ON);
    await expectSqlRejected(client, 'UPDATE field_workers SET current_state = \'suspended\', state_reason_code = $2, state_event_version = 4 WHERE field_worker_id = $1', [id, reason], '23514', 'field_workers_state_reason_subset');
    // CONTROL — the same row, ended for that reason.
    await client.query("UPDATE field_workers SET current_state = 'terminated', state_reason_code = $2, ended_on = '2026-11-01', state_event_version = 4 WHERE field_worker_id = $1", [id, reason]);
    const row = await rowOf(client, id);
    expect(row.current_state).toBe('terminated');
    expect(row.state_reason_code).toBe(reason);
  });

  it('_ended_on_pair: a transition to terminated without ended_on; an ended_on on a live worker', async () => {
    const { client, id } = await seeded();
    await client.query(GUARD_ON);
    await expectSqlRejected(client, "UPDATE field_workers SET current_state = 'terminated', state_reason_code = 'inactive', state_event_version = 2 WHERE field_worker_id = $1", [id], '23514', 'field_workers_ended_on_pair');
    await expectSqlRejected(client, "UPDATE field_workers SET ended_on = '2026-11-01', state_event_version = 2 WHERE field_worker_id = $1", [id], '23514', 'field_workers_ended_on_pair');
  });

  it('_district_nonblank and _registered_by_display_nonblank (a blank district moved to, a blank display at genesis)', async () => {
    const { client, id } = await seeded();
    await client.query(GUARD_ON);
    await expectSqlRejected(client, "UPDATE field_workers SET district = ' ', state_event_version = 2 WHERE field_worker_id = $1", [id], '23514', 'field_workers_district_nonblank');
    await expectSqlRejected(client, RAW_INSERT_SQL, rawInsertParams(randomUUID(), PARIWAR_A, { registeredByDisplay: '  ' }), '23514', 'field_workers_registered_by_display_nonblank');
  });

  it('the partial unique: a second LIVE worker with the same mobile index ⇒ 23505 by name; once the first is terminated, the mobile registers again', async () => {
    const { client } = getTx();
    const first = randomUUID();
    await client.query(GUARD_ON);
    await client.query(RAW_INSERT_SQL, rawInsertParams(first, PARIWAR_A, { mobileBlindIndex: 'same-mobile' }));
    await expectSqlRejected(client, RAW_INSERT_SQL, rawInsertParams(randomUUID(), PARIWAR_A, { mobileBlindIndex: 'same-mobile' }), '23505', 'field_workers_pariwar_mobile_live_uq');
    await client.query("UPDATE field_workers SET current_state = 'terminated', state_reason_code = 'registered_in_error', ended_on = '2026-11-01', state_event_version = 2 WHERE field_worker_id = $1", [first]);
    await client.query(RAW_INSERT_SQL, rawInsertParams(randomUUID(), PARIWAR_A, { mobileBlindIndex: 'same-mobile' }));
  });
});


// Story 13.1a (migration 0201; decision `-447` item 2) — the approver's display name: set ONCE, by the approval write only.
describe.skipIf(!hasDatabase)('field_workers.approved_by_display (0201 — rule (f) and two CHECKs)', () => {
  setupLiveDb();

  async function kycDone(client: pg.PoolClient): Promise<string> {
    const id = await seed(client);
    await guardedUpdate(client, id, "kyc_status = 'completed', state_event_version = 2");
    return id;
  }

  it('a genesis INSERT with an approver is refused (the genesis shape) — CONTROL: the column is NULL after a genesis', async () => {
    const { client } = getTx();
    const id = await seed(client);
    expect((await rowOf(client, id)).approved_by_display).toBeNull();
    await client.query(GUARD_ON);
    const bad = randomUUID();
    await expectDirectWrite(
      client,
      RAW_INSERT_SQL.replace('audit_id)', 'audit_id, approved_by_display)').replace('$12)', "$12, 'Too Early')"),
      rawInsertParams(bad, PARIWAR_A),
      RULE.genesisShape,
    );
  });

  it('rule (f): the approver may be set ONLY in the pending_kyc → active write — set on a kyc-only write, on a suspend, renamed or cleared ⇒ refused', async () => {
    const { client } = getTx();
    const id = await kycDone(client);
    await client.query(GUARD_ON);
    // On the kyc-only write (state stays pending_kyc) — rule (f) answers before the CHECK.
    await expectDirectWrite(client, "UPDATE field_workers SET approved_by_display = 'Early', state_event_version = 3 WHERE field_worker_id = $1", [id], RULE.approver);
    // CONTROL — the approval write sets it.
    await client.query("UPDATE field_workers SET current_state = 'active', approved_by_display = 'Meera', state_event_version = 3 WHERE field_worker_id = $1", [id]);
    expect((await rowOf(client, id)).approved_by_display).toBe('Meera');
    for (const set of ["approved_by_display = 'Renamed'", 'approved_by_display = NULL', "current_state = 'suspended', state_reason_code = 'under_review', approved_by_display = 'Other'"]) {
      await expectDirectWrite(client, `UPDATE field_workers SET ${set}, state_event_version = 4 WHERE field_worker_id = $1`, [id], RULE.approver);
    }
    // A later transition that leaves it alone passes, and keeps it.
    await client.query("UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'under_review', state_event_version = 4 WHERE field_worker_id = $1", [id]);
    expect((await rowOf(client, id)).approved_by_display).toBe('Meera');
  });

  it('_approved_by_state: an activation WITHOUT an approver ⇒ 23514 by name (NOT VALID still checks every new write)', async () => {
    const { client } = getTx();
    const id = await kycDone(client);
    await client.query(GUARD_ON);
    await expectSqlRejected(client, "UPDATE field_workers SET current_state = 'active', state_event_version = 3 WHERE field_worker_id = $1", [id], '23514', 'field_workers_approved_by_state');
  });

  // CR26 — the CHECK's other two arms. The trigger's rule (f) answers first on every guarded path, so each arm is reached with
  // the triggers off (`session_replication_role = 'replica'`, the owner role), and each has its CONTROL: the same write with the
  // value the arm demands is accepted — so the refusal is the CHECK's, not a different constraint's.
  it('_approved_by_state, arm `pending_kyc ⇒ NULL`: an approver on a pending_kyc row ⇒ 23514 by name — CONTROL: NULL is accepted', async () => {
    const { client } = getTx();
    const id = await seed(client);
    await client.query("SET LOCAL session_replication_role = 'replica'");
    await expectSqlRejected(client, "UPDATE field_workers SET approved_by_display = 'Early' WHERE field_worker_id = $1", [id], '23514', 'field_workers_approved_by_state');
    // The control is that this does not throw: the row was already NULL, so reading it back would prove nothing.
    await client.query('UPDATE field_workers SET approved_by_display = NULL WHERE field_worker_id = $1', [id]);
  });

  it('_approved_by_state, arm `suspended ⇒ NOT NULL`: a suspended row without an approver ⇒ 23514 by name — CONTROL: with one it is accepted', async () => {
    const { client } = getTx();
    const id = await kycDone(client);
    await client.query("SET LOCAL session_replication_role = 'replica'");
    const suspend = "UPDATE field_workers SET current_state = 'suspended', state_reason_code = 'under_review', state_event_version = 3";
    await expectSqlRejected(client, `${suspend} WHERE field_worker_id = $1`, [id], '23514', 'field_workers_approved_by_state');
    await client.query(`${suspend}, approved_by_display = 'Meera' WHERE field_worker_id = $1`, [id]);
    expect(await rowOf(client, id)).toMatchObject({ current_state: 'suspended', approved_by_display: 'Meera' });
  });

  it('_approved_by_display_nonblank: a blank approver ⇒ 23514 by name', async () => {
    const { client } = getTx();
    const id = await kycDone(client);
    await client.query(GUARD_ON);
    await expectSqlRejected(
      client,
      "UPDATE field_workers SET current_state = 'active', approved_by_display = '   ', state_event_version = 3 WHERE field_worker_id = $1",
      [id],
      '23514',
      'field_workers_approved_by_display_nonblank',
    );
  });
});
