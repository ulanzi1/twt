// R1 — the actual summary read on READ COMMITTED, with a second connection committing a new capture after its first data
// statement returns. Related counts must describe that statement's snapshot; the next read must see the committed capture.
// Each case owns and drops a shadow schema, so the race needs no committed rows in the application's append-only tables.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { summariseBroughtIn } from '../../../src/attribution-code/brought-in.js';
import { pariwarId } from '../../../src/ids/index.js';
import { DATABASE_URL, hasDatabase } from '../../../src/test-utils/integration-setup.js';

describe.skipIf(!hasDatabase)('Story 13.4 R1 — one summary snapshot across a concurrent capture', () => {
  let pool: pg.Pool;
  beforeAll(() => { pool = new pg.Pool({ connectionString: DATABASE_URL, max: 2, connectionTimeoutMillis: 5000 }); });
  afterAll(async () => { await pool?.end(); });

  it.each([undefined, 'Patna'])('keeps all returned levels consistent in view %s', async (district) => {
    const reader = await pool.connect();
    const writer = await pool.connect();
    const schema = `review_13_4_${randomUUID().replaceAll('-', '')}`;
    const p = pariwarId(randomUUID());
    const w = randomUUID();
    let schemaCreated = false;
    try {
      await writer.query(`CREATE SCHEMA ${schema}`);
      schemaCreated = true;
      await writer.query(`SET search_path TO ${schema}, public`);
      await writer.query(`
        CREATE TABLE field_workers (field_worker_id uuid, pariwar_id uuid, name_ciphertext text, district text, current_state text, created_at timestamptz);
        CREATE TABLE field_worker_attribution_codes (field_worker_id uuid, pariwar_id uuid, code text, allocated_at timestamptz);
        CREATE TABLE member_attribution (attribution_id uuid, member_id uuid, pariwar_id uuid, attribution_source text, captured_at timestamptz);
        CREATE TABLE members (member_id uuid, pariwar_id uuid, state text);
        CREATE TABLE events_log (pariwar_id uuid, stream_id uuid, event_type text, payload jsonb, event_version int, occurred_at timestamptz);
        CREATE TABLE member_kyc_profiles (member_id uuid, pariwar_id uuid, verification_strength text, trustee_verified boolean, name_ciphertext text);
        CREATE TABLE vyawastha_shulk_receipts (member_id uuid, pariwar_id uuid, paid_at timestamptz);
        CREATE TABLE member_contribution_ledger (member_id uuid, pariwar_id uuid, reversed_at timestamptz);
        GRANT USAGE ON SCHEMA ${schema} TO twt_app;
        GRANT SELECT ON ALL TABLES IN SCHEMA ${schema} TO twt_app;
      `);
      await writer.query(`INSERT INTO field_workers VALUES ($1, $2, 'opaque', 'Patna', 'active', now())`, [w, p]);
      await writer.query(`INSERT INTO field_worker_attribution_codes VALUES ($1, $2, '123456', now() - interval '1 year')`, [w, p]);
      const capture = async () => {
        const m = randomUUID();
        await writer.query(`INSERT INTO members VALUES ($1, $2, 'pending-kyc')`, [m, p]);
        await writer.query(`INSERT INTO member_attribution VALUES ($1, $2, $3, '123456', clock_timestamp())`, [randomUUID(), m, p]);
      };
      await capture();
      await reader.query('BEGIN ISOLATION LEVEL READ COMMITTED');
      await reader.query(`SET LOCAL search_path TO ${schema}, public`);
      await reader.query('SET LOCAL ROLE twt_app');
      await reader.query(`SELECT set_config('app.pariwar_id', $1, true)`, [p]);
      const query = reader.query.bind(reader);
      let concurrentCommit = false;
      const observedReader = new Proxy(reader, {
        get(target, key, receiver) {
          if (key !== 'query') return Reflect.get(target, key, receiver);
          return async (sql: string, values?: unknown[]) => {
            const result = await query(sql, values);
            if (!concurrentCommit && /^\s*WITH\s/.test(sql) && sql.includes('field_workers')) {
              // The second connection's autocommit completes before the caller can issue any further data statement.
              await capture();
              concurrentCommit = true;
            }
            return result;
          };
        },
      });
      const first = await summariseBroughtIn(observedReader, { pariwarId: p, district });
      expect(concurrentCommit).toBe(true);
      expect(first.workers).toHaveLength(1);
      expect(first.workers[0]!.counts.usedCode).toBe(1);
      expect(first.districts).toHaveLength(1);
      expect(first.districts![0]!.counts).toEqual(first.workers[0]!.counts);
      if (district === undefined) {
        expect(first.pariwar).toEqual(first.districts![0]!.counts);
        expect(first.codeNotMatched).toBe(0);
      } else {
        expect(first.pariwar).toBeNull();
        expect(first.codeNotMatched).toBeNull();
      }
      // READ COMMITTED remains in force: consistency is per response, not a stale transaction-wide snapshot.
      const next = await summariseBroughtIn(reader, { pariwarId: p, district });
      expect(next.workers[0]!.counts.usedCode).toBe(2);
      expect(next.districts![0]!.counts).toEqual(next.workers[0]!.counts);
      if (district === undefined) expect(next.pariwar).toEqual(next.districts![0]!.counts);
    } finally {
      await reader.query('ROLLBACK');
      reader.release();
      let writerReset = false;
      try {
        try {
          if (schemaCreated) await writer.query(`DROP SCHEMA ${schema} CASCADE`);
        } finally {
          // ⛔ skipped when the DROP throws: the writer would go back to the pool with this case's search_path (review S5).
          await writer.query('RESET search_path');
          writerReset = true;
        }
      } finally {
        // A connection that could not be reset is destroyed, never returned to the pool.
        writer.release(!writerReset);
      }
    }
  });
});
