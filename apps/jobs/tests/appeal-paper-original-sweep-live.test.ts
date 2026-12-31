// Story 6.43 (code review; DL14, AC10) — the retry of a darkened paper's first file on a live DB (own-committing; each leg in its own Pariwar):
//   · the delete is retried and recorded WHATEVER the review's status: after the last answer nobody may open the paper, so the page's retry cannot reach it;
//   · one delete that keeps failing does not stop the row behind it, and is reported once a day old, with no key, claim or member in the line;
//   · a production process with no bucket deletes nothing and records nothing.

import { randomUUID } from 'node:crypto';

import { encryption } from '@twt/domain';
import pg from 'pg';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { APPEAL_PAPER_ORIGINAL_SWEEP_RUN_CAP, appealPaperSweepStorage, runAppealPaperOriginalSweep } from '../src/appeal-paper-original-sweep.js';
import { buildJobsEncryptionDeps } from '../src/deps.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const enc = buildJobsEncryptionDeps('appeal-paper-original-sweep-live-pepper');
/** Marks this file's rows. */
const DARKENED_BY = 'appeal-paper-original-sweep-live-test';

describe('the store the sweep may delete from', () => {
  const real = { delete: async () => undefined };
  it('production with no bucket refuses every delete; a named bucket, or anywhere else, is the store given', async () => {
    for (const env of [{ NODE_ENV: 'production' }, { NODE_ENV: ' Production ', CLAIM_DOCUMENT_BUCKET: '  ' }]) {
      await expect(appealPaperSweepStorage(env, real).delete!('k')).rejects.toThrow('CLAIM_DOCUMENT_BUCKET');
    }
    expect(appealPaperSweepStorage({ NODE_ENV: 'production', CLAIM_DOCUMENT_BUCKET: 'b' }, real)).toBe(real);
    expect(appealPaperSweepStorage({ NODE_ENV: 'test' }, real)).toBe(real);
    expect(appealPaperSweepStorage({}, real)).toBe(real);
  });
});

describe.skipIf(!DATABASE_URL)('Story 6.43 — the retry of a darkened paper’s first file (live DB, own-committing)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  const claimIds: string[] = [];
  const pariwars: string[] = [];
  const failing = new Set<string>();
  const deleted: string[] = [];
  const alarms: string[] = [];
  const storage = {
    delete: async (key: string) => {
      if (failing.has(key)) throw new Error('storage unavailable');
      // ⛔ another test file's rows (the read is cross-tenant): only this file's keys "exist".
      if (!pariwars.some((p) => key.startsWith(`sweep-test/${p}/`))) throw new Error('not this test’s object');
      deleted.push(key);
    },
  };
  const run = (over: Partial<Parameters<typeof runAppealPaperOriginalSweep>[0]> = {}) =>
    runAppealPaperOriginalSweep({ pool, storage, encryption: enc, alarm: (l) => alarms.push(l), ...over });

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 4 });
    // What a run killed part way left behind: its rows would never leave (their keys are another run's), and would fill the cap.
    await pool.query('DELETE FROM claims WHERE claim_case_id IN (SELECT claim_case_id FROM claim_appeal_papers WHERE darkened_by_actor_id = $1)', [DARKENED_BY]);
  });
  beforeEach(() => {
    failing.clear();
    deleted.length = 0;
    alarms.length = 0;
  });
  afterAll(async () => {
    await pool.query('DELETE FROM claims WHERE claim_case_id = ANY($1)', [claimIds]); // cascades to the review and its papers
    await pool.end();
  });

  const seal = async (value: string, pariwarId: string) =>
    encryption.serializeEnvelope(await encryption.encryptTier1(Buffer.from(value, 'utf-8'), { pariwarId, fieldClass: encryption.CLAIM_APPEAL_FAMILY_FIELD_CLASS }, enc.kms, enc.kekRef));

  /** A claim whose review ended, with one darkened paper whose first file still waits. */
  async function waitingPaper(status = 'upheld_final'): Promise<{ paperId: string; first: string }> {
    const [pariwarId, claimId, memberId, appealId, paperId] = [randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    pariwars.push(pariwarId);
    claimIds.push(claimId);
    const first = `sweep-test/${pariwarId}/${paperId}/first`;
    const keys = [await seal(`sweep-test/${pariwarId}/${paperId}/dark`, pariwarId), await seal(first, pariwarId)];
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SET LOCAL app.claim_state_writer = 'on'"); // only the projector writes a claim row (Story 6.1 AC3)
      await client.query(
        `INSERT INTO claims (claim_case_id, pariwar_id, deceased_member_id, intake_channels, current_state, state_event_version) VALUES ($1, $2, $3, '{member_app}', 'appeal_stage_1', 1)`,
        [claimId, pariwarId, memberId],
      );
      await client.query(`INSERT INTO claim_appeals (appeal_id, claim_case_id, pariwar_id, current_stage, initiated_by_actor) VALUES ($1, $2, $3, '1', $4)`, [appealId, claimId, pariwarId, memberId]);
      await client.query(
        `INSERT INTO claim_appeal_papers (paper_id, appeal_id, claim_case_id, pariwar_id, deceased_member_id, object_key_ciphertext, content_type, size_bytes, channel, uploaded_by_actor_id,
           darkened_at, darkened_by_actor_id, darkened_by_display, original_key_ciphertext)
         VALUES ($1, $2, $3, $4, $5, $6, 'image/jpeg', 10, 'member_app', $8, clock_timestamp(), $9, 'R', $7)`,
        [paperId, appealId, claimId, pariwarId, memberId, ...keys, memberId, DARKENED_BY],
      );
      await client.query('UPDATE claim_appeals SET status = $2 WHERE appeal_id = $1', [appealId, status]);
      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
    return { paperId, first };
  }
  const stateOf = async (paperId: string) =>
    (await pool.query<{ waiting: boolean; gone: boolean }>('SELECT original_key_ciphertext IS NOT NULL AS waiting, original_deleted_at IS NOT NULL AS gone FROM claim_appeal_papers WHERE paper_id = $1', [paperId])).rows[0];

  it('deletes the waiting first file and records it, though the review is over; the next run asks nothing of it', async () => {
    const won = await waitingPaper('reversed');
    const lost = await waitingPaper('upheld_final');
    await run();
    expect(alarms.filter((l) => l.includes('run_cap_reached'))).toEqual([]);
    expect([...deleted].sort()).toEqual([won.first, lost.first].sort());
    for (const p of [won, lost]) expect(await stateOf(p.paperId)).toEqual({ waiting: false, gone: true });
    deleted.length = 0;
    await run();
    expect(deleted).toEqual([]);
  });

  it('a delete that keeps failing waits, does not stop the one behind it, and is reported once a day old', async () => {
    const stuck = await waitingPaper();
    const behind = await waitingPaper();
    failing.add(stuck.first);
    await run();
    expect(deleted).toEqual([behind.first]);
    expect(await stateOf(stuck.paperId)).toEqual({ waiting: true, gone: false });
    expect(alarms.filter((l) => l.includes(stuck.paperId))).toEqual([]);
    await run({ now: () => new Date(Date.now() + 25 * 60 * 60 * 1000) });
    const lines = alarms.filter((l) => l.includes(stuck.paperId));
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain(stuck.first);
    for (const p of pariwars) expect(lines[0]).not.toContain(p);
    failing.clear();
    await run();
    expect(await stateOf(stuck.paperId)).toEqual({ waiting: false, gone: true });
  });

  it('an erased member’s row is left quietly: the erasure deleted the files, and nothing is recorded or reported', async () => {
    const p = await waitingPaper();
    // What `anonymizeMember` leaves: the waiting key replaced by the marker.
    await pool.query('UPDATE claim_appeal_papers SET original_key_ciphertext = $2 WHERE paper_id = $1', [p.paperId, await seal('[anonymized]', pariwars.at(-1)!)]);
    const result = await run({ now: () => new Date(Date.now() + 25 * 60 * 60 * 1000) });
    expect(result.erased).toBeGreaterThanOrEqual(1);
    expect(alarms.filter((l) => l.includes(p.paperId))).toEqual([]);
    expect(deleted).not.toContain(p.first);
    expect(await stateOf(p.paperId)).toEqual({ waiting: true, gone: false });
  });

  it('more rows than one run takes: it reads page after page up to its cap, says that it stopped there, and the next run takes the rest', async () => {
    const p = await waitingPaper();
    // Copies of that one row, so that there are more than one run's worth.
    await pool.query(
      `INSERT INTO claim_appeal_papers (paper_id, appeal_id, claim_case_id, pariwar_id, deceased_member_id, object_key_ciphertext, content_type, size_bytes, channel, uploaded_by_actor_id,
         darkened_at, darkened_by_actor_id, darkened_by_display, original_key_ciphertext)
       SELECT gen_random_uuid(), appeal_id, claim_case_id, pariwar_id, deceased_member_id, object_key_ciphertext, content_type, size_bytes, channel, uploaded_by_actor_id,
         darkened_at, darkened_by_actor_id, darkened_by_display, original_key_ciphertext
       FROM claim_appeal_papers, generate_series(1, $2::int) WHERE paper_id = $1`,
      [p.paperId, APPEAL_PAPER_ORIGINAL_SWEEP_RUN_CAP],
    );
    const stillWaiting = async () =>
      (await pool.query<{ n: number }>('SELECT count(*)::int AS n FROM claim_appeal_papers WHERE claim_case_id = $1 AND original_key_ciphertext IS NOT NULL', [claimIds.at(-1)])).rows[0]!.n;
    const first = await run();
    expect(first.deleted + first.failed + first.erased).toBe(APPEAL_PAPER_ORIGINAL_SWEEP_RUN_CAP);
    expect(alarms.filter((l) => l.includes('run_cap_reached'))).toHaveLength(1);
    expect(await stillWaiting()).toBeGreaterThan(0);
    await run();
    expect(await stillWaiting()).toBe(0);
  });

  it('under a login that cannot read across Pariwars it says so, ⛔ a silent nothing', async () => {
    const p = await waitingPaper();
    const bound = new pg.Pool({ connectionString: DATABASE_URL, max: 2 });
    bound.on('connect', (client) => void client.query('SET ROLE twt_app'));
    try {
      expect(await run({ pool: bound })).toEqual({ deleted: 0, failed: 0, stuck: 0, erased: 0 });
    } finally {
      await bound.end();
    }
    expect(alarms).toEqual([expect.stringContaining('rls_bound_role')]);
    await run(); // leave nothing waiting
    expect(await stateOf(p.paperId)).toEqual({ waiting: false, gone: true });
  });

  it('a process that may not delete records nothing', async () => {
    const p = await waitingPaper();
    await run({ storage: appealPaperSweepStorage({ NODE_ENV: 'production' }, storage) });
    expect(await stateOf(p.paperId)).toEqual({ waiting: true, gone: false });
    await run(); // leave nothing waiting
  });
});
