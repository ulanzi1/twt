// Story 13.6 (Task 3.3; AC1, AC6 (c), (d); I1, I4, I7; QE12) — the pattern sweep against the live DB (own-committing, the jobs login's
// OWNER posture — BYPASSRLS, as in production). Each test sweeps ONLY its own fresh Pariwars (`pariwarIds` — ⛔ a whole-database tick on
// a shared database). Small thresholds (many = 3 in 24 h; few = ≥ 4 people 30–90 days ago, < 25 % checked) — the rule is under test.
// Pinned: a tick opens exactly the right rows, each with ONE `field_worker.signal_opened` system line; a SECOND tick opens nothing and
// writes ZERO audit lines (I7); `suspended` / `under_review` is swept, `at_worker_request`, `terminated` and `pending_kyc` are ⛔ (each
// seeded above both thresholds); an open pattern SURVIVES the worker's later suspension or ending (only an officer closes it); a sweep
// leaves `field_workers` and the worker's event stream byte-identical (I1); an RLS-bound login refuses with one alarm.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { runFieldWorkerSignalSweepTick, type FieldWorkerSignalThresholds } from '../src/scheduler/field-worker-signal-sweep.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const T: FieldWorkerSignalThresholds = {
  manySignupsCount: 3,
  manySignupsWindowHours: 24,
  fewCheckedMin: 4,
  fewCheckedLookbackDays: 90,
  fewCheckedAgeDays: 30,
  fewCheckedPercent: 25,
};
type State = 'pending_kyc' | 'active' | 'suspended_under_review' | 'suspended_at_worker_request' | 'terminated';

describe.skipIf(!hasDatabase)('Story 13.6 — the pattern sweep (live DB, own-committing)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 4 });
  });
  afterAll(async () => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const workers = (await c.query<{ id: string }>('SELECT field_worker_id AS id FROM field_workers WHERE pariwar_id::text = ANY($1)', [pariwars])).rows.map((r) => r.id);
      const members = (await c.query<{ id: string }>('SELECT member_id AS id FROM members WHERE pariwar_id::text = ANY($1)', [pariwars])).rows.map((r) => r.id);
      await c.query('DELETE FROM field_worker_signals WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM member_kyc_profiles WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM member_attribution WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM events_log WHERE pariwar_id::text = ANY($1) AND stream_id::text = ANY($2)', [pariwars, [...workers, ...members]]);
      await c.query('DELETE FROM members WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_worker_attribution_codes WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_workers WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
      await pool.end();
    }
  }, 60_000);

  const freshPariwar = (): string => {
    const p = randomUUID();
    pariwars.push(p);
    return p;
  };
  const tx = async (fn: (c: pg.PoolClient) => Promise<void>): Promise<void> => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await fn(c);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
  };
  const guarded = async (c: pg.PoolClient, id: string, sets: string): Promise<void> => {
    await c.query("SET LOCAL app.field_worker_state_writer = 'on'");
    await c.query(`UPDATE field_workers SET ${sets} WHERE field_worker_id = $1`, [id]);
    await c.query("SET LOCAL app.field_worker_state_writer = 'off'");
  };
  async function moveTo(id: string, state: Exclude<State, 'pending_kyc' | 'active'>, fromVersion: number): Promise<void> {
    await tx(async (c) => {
      if (state === 'suspended_under_review') await guarded(c, id, `current_state = 'suspended', state_reason_code = 'under_review', state_event_version = ${String(fromVersion + 1)}`);
      if (state === 'suspended_at_worker_request') await guarded(c, id, `current_state = 'suspended', state_reason_code = 'at_worker_request', state_event_version = ${String(fromVersion + 1)}`);
      if (state === 'terminated') {
        await guarded(c, id, `current_state = 'terminated', state_reason_code = 'inactive', ended_on = (now() AT TIME ZONE 'Asia/Kolkata')::date, state_event_version = ${String(fromVersion + 1)}`);
      }
    });
  }
  /** A worker in `p` in `state` holding a fresh code (allocated a year ago), with ONE genesis event on its stream. */
  async function worker(p: string, state: State): Promise<{ id: string; code: string }> {
    const id = randomUUID();
    const code = String(100000 + Math.floor(Math.random() * 899999));
    await tx(async (c) => {
      await c.query("SET LOCAL app.field_worker_state_writer = 'on'");
      await c.query(
        `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                    registered_by_display, current_state, state_event_version, kyc_status, district, audit_id)
           VALUES ($1, $2, 'enc:v1:n', 'enc:v1:m', $3, gen_random_uuid(), 'Seed', 'pending_kyc', 1, 'pending', 'Patna', gen_random_uuid())`,
        [id, p, `seed-${randomUUID()}`],
      );
      await c.query("SET LOCAL app.field_worker_state_writer = 'off'");
      await c.query(
        `INSERT INTO events_log (stream_id, event_type, payload, event_version, pariwar_id) VALUES ($1, 'field_worker.registered', '{"seed":true}', 1, $2)`,
        [id, p],
      );
      if (state !== 'pending_kyc') {
        await guarded(c, id, "kyc_status = 'completed', state_event_version = 2");
        await guarded(c, id, "current_state = 'active', state_event_version = 3, approved_by_display = 'Seed Approver'");
      }
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query(`INSERT INTO field_worker_attribution_codes (pariwar_id, field_worker_id, code, allocation_attempts, allocated_at) VALUES ($1, $2, $3, 1, now() - interval '365 days')`, [
        p,
        id,
        code,
      ]);
      await c.query("SET LOCAL session_replication_role = 'origin'");
    });
    if (state !== 'pending_kyc' && state !== 'active') await moveTo(id, state, 3);
    return { id, code };
  }
  /** `n` people who typed `code` `ago` before now (committed). */
  async function typed(p: string, code: string, n: number, ago: string): Promise<void> {
    await tx(async (c) => {
      for (let i = 0; i < n; i++) {
        const m = randomUUID();
        await c.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'pending-fee', 1)`, [m, p]);
        await c.query(`INSERT INTO member_attribution (member_id, pariwar_id, attribution_source, captured_at) VALUES ($1, $2, $3, now() - $4::interval)`, [m, p, code, ago]);
      }
    });
  }
  /** Above BOTH thresholds: 3 in the last hour and 5 unchecked people 40 days ago. */
  const aboveBoth = async (p: string, code: string): Promise<void> => {
    await typed(p, code, 3, '1 hour');
    await typed(p, code, 5, '40 days');
  };
  const patterns = async (w: string) =>
    (await pool.query<{ kind: string; status: string; observed: number; checked: number | null; threshold_count: number; threshold_percent: number | null }>(
      'SELECT kind, status, observed, checked, threshold_count, threshold_percent FROM field_worker_signals WHERE field_worker_id = $1 ORDER BY kind',
      [w],
    )).rows;
  const openedLines = async (p: string) =>
    (await pool.query<{ actor_id: string | null; actor_role: string; resource_locator: string }>(
      "SELECT actor_id, actor_role, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND split_part(action, '_rolled_back', 1) = 'field_worker.signal_opened' ORDER BY seq",
      [p],
    )).rows;
  const tick = (p: string[]) => runFieldWorkerSignalSweepTick({ pool, thresholds: T, pariwarIds: p });

  it('a tick opens one pattern per crossed (worker, kind), each with ONE system line naming it; a SECOND tick opens nothing and writes ZERO lines (I7)', async () => {
    const p = freshPariwar();
    const hot = await worker(p, 'active');
    const quiet = await worker(p, 'active');
    await aboveBoth(p, hot.code);
    await typed(p, quiet.code, 2, '1 hour');
    const first = await tick([p]);
    expect(first).toMatchObject({ refused: false, pariwars: 1, opened: 2, skipped: 0, failed: 0 });
    expect(await patterns(hot.id)).toEqual([
      { kind: 'few_identity_checked', status: 'open', observed: 5, checked: 0, threshold_count: 4, threshold_percent: 25 },
      { kind: 'many_signups', status: 'open', observed: 3, checked: null, threshold_count: 3, threshold_percent: null },
    ]);
    expect(await patterns(quiet.id)).toEqual([]);
    const lines = await openedLines(p);
    expect(lines).toHaveLength(2);
    for (const l of lines) expect(l).toMatchObject({ actor_id: null, actor_role: 'system' });
    const ids = (await pool.query<{ signal_id: string }>('SELECT signal_id FROM field_worker_signals WHERE field_worker_id = $1', [hot.id])).rows.map((r) => `field_worker_signal/${r.signal_id}`);
    expect(lines.map((l) => l.resource_locator).sort()).toEqual(ids.sort());
    // I7 — nothing new: no row, no line, no twin.
    expect(await tick([p])).toMatchObject({ opened: 0, skipped: 0, failed: 0 });
    expect(await openedLines(p)).toHaveLength(2);
    expect(await patterns(hot.id)).toHaveLength(2);
  });

  // AC6 (c), QE12 A — each worker is seeded ABOVE BOTH thresholds, so only the state filter can exclude it.
  it('QE12: `suspended` / `under_review` IS swept; `at_worker_request`, `terminated` and `pending_kyc` are ⛔ — each above both thresholds', async () => {
    const p = freshPariwar();
    const swept = await worker(p, 'suspended_under_review');
    const others = [await worker(p, 'suspended_at_worker_request'), await worker(p, 'terminated'), await worker(p, 'pending_kyc')];
    for (const w of [swept, ...others]) await aboveBoth(p, w.code);
    await tick([p]);
    expect((await patterns(swept.id)).map((r) => r.kind)).toEqual(['few_identity_checked', 'many_signups']);
    for (const w of others) expect(await patterns(w.id)).toEqual([]);
  });

  it('an OPEN pattern SURVIVES the worker’s later suspension and ending — the sweep closes nothing (QE12 A: only an officer closes it)', async () => {
    const p = freshPariwar();
    const a = await worker(p, 'active');
    const b = await worker(p, 'active');
    await typed(p, a.code, 3, '1 hour');
    await typed(p, b.code, 3, '1 hour');
    await tick([p]);
    await moveTo(a.id, 'suspended_at_worker_request', 3);
    await moveTo(b.id, 'terminated', 3);
    await typed(p, a.code, 3, '5 minutes');
    expect(await tick([p])).toMatchObject({ opened: 0, failed: 0 });
    expect(await patterns(a.id)).toEqual([expect.objectContaining({ kind: 'many_signups', status: 'open' })]);
    expect(await patterns(b.id)).toEqual([expect.objectContaining({ kind: 'many_signups', status: 'open' })]);
  });

  it('AC6 (d), I1 — a sweep that opens patterns leaves `field_workers` and the worker’s event stream byte-identical', async () => {
    const p = freshPariwar();
    const w = await worker(p, 'suspended_under_review');
    await aboveBoth(p, w.code);
    const snapshot = async () => ({
      row: (await pool.query('SELECT to_jsonb(fw) AS j FROM field_workers fw WHERE field_worker_id = $1', [w.id])).rows[0],
      stream: (await pool.query('SELECT event_type, event_version, payload FROM events_log WHERE stream_id = $1 ORDER BY event_version', [w.id])).rows,
    });
    const before = await snapshot();
    expect(before.stream).toHaveLength(1); // CONTROL — the stream the assertion guards is not empty
    expect((await tick([p])).opened).toBe(2);
    expect(await snapshot()).toEqual(before);
  });

  it('I4 — a tick over TWO Pariwars opens each pattern in its OWN Pariwar (the row and its line); nothing crosses', async () => {
    const p1 = freshPariwar();
    const p2 = freshPariwar();
    const w1 = await worker(p1, 'active');
    const w2 = await worker(p2, 'active');
    await typed(p1, w1.code, 3, '1 hour');
    await typed(p2, w2.code, 3, '1 hour');
    expect(await tick([p1, p2])).toMatchObject({ pariwars: 2, opened: 2 });
    const rows = (await pool.query<{ pariwar_id: string; field_worker_id: string }>('SELECT pariwar_id, field_worker_id FROM field_worker_signals WHERE pariwar_id = ANY($1::uuid[])', [[p1, p2]])).rows;
    expect(rows.map((r) => [r.pariwar_id, r.field_worker_id]).sort()).toEqual([[p1, w1.id], [p2, w2.id]].sort());
    expect(await openedLines(p1)).toHaveLength(1);
    expect(await openedLines(p2)).toHaveLength(1);
  });

  // Review 13.6 (checklist family 2) — the lost-open race THROUGH THE REAL `withCompensatingAudit` (the unit test replaces the wrapper with a
  // pass-through, so `err instanceof FieldWorkerSignalAlreadyOpenError` was never proven to survive it). FORCED: another connection holds an
  // UNCOMMITTED open pattern for the same (worker, kind) — the candidate read (`NOT EXISTS … open`) cannot see it, so the pair is a
  // candidate; the sweep's `INSERT … ON CONFLICT DO NOTHING` then WAITS on that unique entry; the holder commits; the insert loses.
  it('a LOST OPEN RACE through the real audit wrapper: counted `skipped` (⛔ `failed`, ⛔ alarm), the intent line AND its `_rolled_back` twin exist, ONE pattern (the other connection’s); the next tick is quiet', async () => {
    const p = freshPariwar();
    const w = await worker(p, 'active');
    await typed(p, w.code, 3, '1 hour');
    const holder = await pool.connect();
    const alarms: string[] = [];
    let result: Awaited<ReturnType<typeof runFieldWorkerSignalSweepTick>>;
    try {
      await holder.query('BEGIN');
      await holder.query(
        `INSERT INTO field_worker_signals (pariwar_id, field_worker_id, kind, window_from, window_to, observed, threshold_count)
           VALUES ($1, $2, 'many_signups', now() - interval '1 day', now(), 3, 3)`,
        [p, w.id],
      );
      const holderPid = (await holder.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
      const pending = runFieldWorkerSignalSweepTick({ pool, thresholds: T, pariwarIds: [p], onAlarm: (m) => alarms.push(m) });
      // The sweep's INSERT must be seen WAITING on the holder's unique entry — a leg that never reaches the race fails, it does not pass.
      const deadline = Date.now() + 8_000;
      for (;;) {
        const r = await pool.query<{ n: number }>('SELECT count(*)::int AS n FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))', [holderPid]);
        if (r.rows[0]!.n > 0) break;
        if (Date.now() > deadline) throw new Error('the sweep never blocked on the other connection’s open pattern');
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
      await holder.query('COMMIT');
      result = await pending;
    } finally {
      await holder.query('ROLLBACK').catch(() => undefined);
      holder.release();
    }
    expect(result).toEqual({ refused: false, pariwars: 1, opened: 0, skipped: 1, failed: 0 });
    expect(alarms).toEqual([]); // a lost race is not a fault
    expect(await patterns(w.id)).toEqual([expect.objectContaining({ kind: 'many_signups', status: 'open', observed: 3 })]);
    const lines = (
      await pool.query<{ action: string; resource_locator: string }>(
        "SELECT action, resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND split_part(action, '_rolled_back', 1) = 'field_worker.signal_opened' ORDER BY seq",
        [p],
      )
    ).rows;
    expect(lines.map((l) => l.action)).toEqual(['field_worker.signal_opened', 'field_worker.signal_opened_rolled_back']);
    expect(new Set(lines.map((l) => l.resource_locator)).size).toBe(1); // the twin names the SAME intended pattern
    expect(await tick([p])).toMatchObject({ opened: 0, skipped: 0, failed: 0 }); // I7 — the winner's open pattern excludes the pair
    expect((await openedLines(p)).length).toBe(2);
  });

  it('Row 26 — a pool whose login is RLS-bound (role twt_app): refused, ONE alarm, nothing opened', async () => {
    const p = freshPariwar();
    const w = await worker(p, 'active');
    await typed(p, w.code, 3, '1 hour');
    const bound = new pg.Pool({ connectionString: DATABASE_URL, max: 1, options: '-c role=twt_app' });
    try {
      expect((await bound.query<{ u: string }>('SELECT current_user AS u')).rows[0]!.u).toBe('twt_app'); // CONTROL
      const alarms: string[] = [];
      const r = await runFieldWorkerSignalSweepTick({ pool: bound, thresholds: T, pariwarIds: [p], onAlarm: (m) => alarms.push(m) });
      expect(r).toEqual({ refused: true, pariwars: 0, opened: 0, skipped: 0, failed: 0 });
      expect(alarms).toEqual([expect.stringContaining('field_worker_signal.rls_bound_role')]);
      expect(await patterns(w.id)).toEqual([]);
    } finally {
      await bound.end();
    }
  });
});
