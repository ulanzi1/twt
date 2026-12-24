// Story 13.6 (Task 2.4; AC1, AC6 (c); I4, I7; QE12) — the pattern DETECTION reads, live. Per-test ROLLBACK; rows seeded as the OWNER and
// read on the OWNER posture scoped to the Pariwar — the jobs login is BYPASSRLS, so these legs prove the explicit `pariwar_id` binding
// (TR7, #83(b)); a leg run as `twt_app` would pass with that predicate deleted. Thresholds are SMALL here (the env defaults are 20 / 24 h;
// 20 / 30–90 d / 25 %) — the rule, ⛔ the defaults, is under test. Every instant is relative to the transaction's `now()` (TR11).

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import {
  FEW_CHECKED_CANDIDATES_SQL,
  MANY_SIGNUPS_CANDIDATES_SQL,
  findSignalCandidates,
  type FieldWorkerSignalThresholds,
} from '../../../src/attribution-code/signals.js';
import { findSignalPariwars } from '../../../src/field-worker/signals.js';
import { AttributionCodeRequiresTransactionError, AttributionPariwarScopeMismatchError } from '../../../src/attribution-code/errors.js';
import { JOINING_EVENT_TYPES } from '../../../src/claim/membership-check-read.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B } from '../_helpers.js';
import { caught } from './_fixtures.js';
import { openPattern, ownerScope, reviewedPattern, typedCode, workerWithCode, type SweptState } from './_signal-fixtures.js';

const A = toPariwarId(PARIWAR_A);
const B = toPariwarId(PARIWAR_B);

/** Small thresholds: many = 3 in 24 h; few = at least 4 people captured 30–90 days ago, opened when fewer than 25 % are checked. */
const T: FieldWorkerSignalThresholds = {
  manySignupsCount: 3,
  manySignupsWindowHours: 24,
  fewCheckedMin: 4,
  fewCheckedLookbackDays: 90,
  fewCheckedAgeDays: 30,
  fewCheckedPercent: 25,
};
const code = (): string => String(100000 + Math.floor(Math.random() * 899999));

describe.skipIf(!hasDatabase)('Story 13.6 — the pattern detection reads (owner posture; live)', () => {
  setupLiveDb();

  const candidates = async (p = A, t = T) => {
    const { client } = getTx();
    await ownerScope(client, p);
    return findSignalCandidates(client, { pariwarId: p, thresholds: t });
  };
  const of = (rows: Awaited<ReturnType<typeof candidates>>, w: string) => rows.filter((r) => r.fieldWorkerId === w).map((r) => ({ kind: r.kind, observed: r.observed, checked: r.checked }));

  it('many_signups: 3 captures in the last 24 h open it (observed 3, the window ends now()); 2 do not; a capture 25 h ago does not count', async () => {
    const { client } = getTx();
    const [c1, c2] = [code(), code()];
    const hot = await workerWithCode(client, A, c1);
    const cold = await workerWithCode(client, A, c2);
    await typedCode(client, A, c1, 3, '2 hours');
    await typedCode(client, A, c2, 2, '2 hours');
    await typedCode(client, A, c2, 5, '25 hours');
    const rows = await candidates();
    expect(of(rows, hot)).toEqual([{ kind: 'many_signups', observed: 3, checked: null }]);
    expect(of(rows, cold)).toEqual([]);
    const r = rows.find((x) => x.fieldWorkerId === hot)!;
    const now = (await client.query<{ n: Date }>('SELECT now() AS n')).rows[0]!.n;
    expect(r.windowTo.getTime()).toBe(now.getTime());
    expect(now.getTime() - r.windowFrom.getTime()).toBe(24 * 3_600_000);
  });

  it('few_identity_checked: of 5 people captured 40 days ago, 1 checked (20 %) opens it; 1 of 4 (25 %) does not; 3 people (below the minimum) do not; people captured 10 days ago are ⛔ counted', async () => {
    const { client } = getTx();
    const [c1, c2, c3] = [code(), code(), code()];
    const low = await workerWithCode(client, A, c1);
    const edge = await workerWithCode(client, A, c2);
    const few = await workerWithCode(client, A, c3);
    await typedCode(client, A, c1, 5, '40 days', { checked: 1 });
    await typedCode(client, A, c1, 6, '10 days'); // too young to judge — ⛔ counted
    await typedCode(client, A, c2, 4, '40 days', { checked: 1 });
    await typedCode(client, A, c3, 3, '40 days');
    const rows = await candidates();
    expect(of(rows, low)).toEqual([{ kind: 'few_identity_checked', observed: 5, checked: 1 }]);
    expect(of(rows, edge)).toEqual([]);
    expect(of(rows, few)).toEqual([]);
    const r = rows.find((x) => x.fieldWorkerId === low)!;
    const now = (await client.query<{ n: Date }>('SELECT now() AS n')).rows[0]!.n;
    expect(now.getTime() - r.windowTo.getTime()).toBe(30 * 86_400_000);
    expect(now.getTime() - r.windowFrom.getTime()).toBe(90 * 86_400_000);
  });

  it('13.3b’s line filter: a person erased BEFORE Submit is ⛔ counted (4 people, 2 erased → below the minimum)', async () => {
    const { client } = getTx();
    const c = code();
    const w = await workerWithCode(client, A, c);
    await typedCode(client, A, c, 4, '40 days', { erased: 2 });
    expect(of(await candidates(), w)).toEqual([]);
    // CONTROL — the same shape with nobody erased opens it.
    const c2 = code();
    const w2 = await workerWithCode(client, A, c2);
    await typedCode(client, A, c2, 4, '40 days');
    expect(of(await candidates(), w2)).toEqual([{ kind: 'few_identity_checked', observed: 4, checked: 0 }]);
  });

  it('holder-at-capture: captures BEFORE the code was allocated to the worker are ⛔ counted', async () => {
    const { client } = getTx();
    const c = code();
    const w = await workerWithCode(client, A, c, { allocatedAgo: '1 hour' });
    await typedCode(client, A, c, 3, '2 hours');
    expect(of(await candidates(), w)).toEqual([]);
    await typedCode(client, A, c, 3, '30 minutes');
    expect(of(await candidates(), w)).toEqual([{ kind: 'many_signups', observed: 3, checked: null }]);
  });

  // AC6 (c), QE12 A — each worker is seeded ABOVE BOTH thresholds, so only the state filter can exclude it.
  it.each<[SweptState, boolean]>([
    ['active', true],
    ['suspended_under_review', true],
    ['suspended_at_worker_request', false],
    ['terminated', false],
    ['pending_kyc', false],
  ])('QE12: a worker %s (above both thresholds) is swept: %s', async (state, swept) => {
    const { client } = getTx();
    const c = code();
    const w = await workerWithCode(client, A, c, { state });
    await typedCode(client, A, c, 3, '1 hour');
    await typedCode(client, A, c, 5, '40 days');
    const kinds = of(await candidates(), w).map((r) => r.kind).sort();
    expect(kinds).toEqual(swept ? ['few_identity_checked', 'many_signups'] : []);
  });

  it('I7: an OPEN pattern of a kind excludes that (worker, kind) — the other kind is still a candidate', async () => {
    const { client } = getTx();
    const c = code();
    const w = await workerWithCode(client, A, c);
    await typedCode(client, A, c, 3, '1 hour');
    await typedCode(client, A, c, 5, '40 days');
    await openPattern(client, A, w, 'many_signups');
    expect(of(await candidates(), w).map((r) => r.kind)).toEqual(['few_identity_checked']);
  });

  it('I7: after a REVIEW, only captures AFTER reviewed_at count — a burst before it opens nothing, the same burst after it opens one; the window starts at the review', async () => {
    const { client } = getTx();
    const c = code();
    const w = await workerWithCode(client, A, c);
    await typedCode(client, A, c, 3, '3 hours');
    await reviewedPattern(client, A, w, 'many_signups', '2 hours');
    expect(of(await candidates(), w)).toEqual([]);
    await typedCode(client, A, c, 3, '1 hour');
    const rows = await candidates();
    expect(of(rows, w)).toEqual([{ kind: 'many_signups', observed: 3, checked: null }]);
    const reviewedAt = (await client.query<{ t: Date }>("SELECT reviewed_at AS t FROM field_worker_signals WHERE field_worker_id = $1 AND status = 'reviewed'", [w])).rows[0]!.t;
    expect(rows.find((r) => r.fieldWorkerId === w)!.windowFrom.getTime()).toBe(reviewedAt.getTime());
  });

  // 13.6 code review — `many_signups` has an UPPER bound. A review (or a capture) that COMMITS after the sweep's transaction began
  // carries an instant LATER than that transaction's `now()` (the window's end). The legs seed exactly what the sweep then sees: rows
  // whose instants are ahead of its `now()` (a NEGATIVE interval). The real two-connection reproduction is `signals-concurrency.spec.ts`.
  it('review fix — a review stamped AFTER the sweep’s now() (window_from would be ≥ window_to) opens NOTHING, even with ≥ 3 captures after it; the control (floor in the past) opens one', async () => {
    const { client } = getTx();
    const [c1, c2] = [code(), code()];
    const raced = await workerWithCode(client, A, c1);
    const control = await workerWithCode(client, A, c2);
    await reviewedPattern(client, A, raced, 'many_signups', '-1 hour'); // reviewed_at = now() + 1 h
    await typedCode(client, A, c1, 3, '-2 hours'); // captured AFTER that review — and after now()
    await reviewedPattern(client, A, control, 'many_signups', '3 hours');
    await typedCode(client, A, c2, 3, '1 hour');
    const rows = await candidates();
    expect(of(rows, raced)).toEqual([]);
    expect(of(rows, control)).toEqual([{ kind: 'many_signups', observed: 3, checked: null }]);
    // Whatever IS a candidate can be written: window_from < window_to (the CHECK).
    for (const r of rows) expect(r.windowFrom.getTime(), r.fieldWorkerId).toBeLessThan(r.windowTo.getTime());
  });

  it('review fix — captures AFTER now() are ⛔ in the count (the window ends now()): 3 in the past + 3 in the future ⇒ observed 3; 3 in the future alone ⇒ nothing', async () => {
    const { client } = getTx();
    const [c1, c2] = [code(), code()];
    const mixed = await workerWithCode(client, A, c1);
    const future = await workerWithCode(client, A, c2);
    await typedCode(client, A, c1, 3, '1 hour');
    await typedCode(client, A, c1, 3, '-30 minutes');
    await typedCode(client, A, c2, 3, '-30 minutes');
    const rows = await candidates();
    expect(of(rows, mixed)).toEqual([{ kind: 'many_signups', observed: 3, checked: null }]);
    expect(of(rows, future)).toEqual([]);
  });

  it('I4 — ONE Pariwar on the OWNER posture: B’s worker with the SAME code text, and B’s captures, never reach A’s candidates (and vice versa)', async () => {
    const { client } = getTx();
    const c = code();
    const inA = await workerWithCode(client, A, c);
    const inB = await workerWithCode(client, B, c);
    await typedCode(client, B, c, 3, '1 hour'); // B's captures of the same code text
    await typedCode(client, B, c, 5, '40 days');
    const rowsA = await candidates(A);
    expect(rowsA.map((r) => r.fieldWorkerId)).not.toContain(inB);
    expect(of(rowsA, inA)).toEqual([]); // ⛔ B's captures counted for A's holder of the same text
    const rowsB = await candidates(B);
    expect(of(rowsB, inB).map((r) => r.kind).sort()).toEqual(['few_identity_checked', 'many_signups']);
    expect(rowsB.map((r) => r.fieldWorkerId)).not.toContain(inA);
  });

  it('I4 — the read refuses a pool (no transaction) and a transaction scoped to ANOTHER Pariwar', async () => {
    const { client } = getTx();
    await ownerScope(client, B);
    expect(await caught(() => findSignalCandidates(client, { pariwarId: A, thresholds: T }))).toBeInstanceOf(AttributionPariwarScopeMismatchError);
    // A pool has no `release` — the guard's duck type (it never reaches SQL).
    const poolLike = { query: () => Promise.resolve({ rows: [] }) };
    expect(await caught(() => findSignalCandidates(poolLike as never, { pariwarId: A, thresholds: T }))).toBeInstanceOf(AttributionCodeRequiresTransactionError);
  });

  it('findSignalPariwars: a Pariwar with an active or suspended worker is listed; one with only waiting / ended workers is ⛔', async () => {
    const { client } = getTx();
    const live = toPariwarId(randomUUID());
    const dead = toPariwarId(randomUUID());
    await workerWithCode(client, live, code(), { state: 'suspended_at_worker_request' });
    await workerWithCode(client, dead, code(), { state: 'terminated' });
    await workerWithCode(client, dead, code(), { state: 'pending_kyc' });
    // The read is run on the test's own connection (a pool would not see the uncommitted rows): a client exposes the same `query`.
    const listed = await findSignalPariwars(client);
    expect(listed).toContain(live);
    expect(listed).not.toContain(dead);
  });

  it('EXPLAIN — at 200 workers / 10,000 captures, member_attribution is reached per CODE: an Index Cond on pariwar_id, attribution_source AND captured_at (≥ 2 codes seeded)', async () => {
    const { client } = getTx();
    const p = toPariwarId(randomUUID());
    // 200 workers, each with a code and 50 captures spread over 100 days (bulk, one statement per table).
    await client.query(`SET LOCAL app.field_worker_state_writer = 'on'`);
    await client.query(
      `INSERT INTO field_workers (field_worker_id, pariwar_id, name_ciphertext, mobile_ciphertext, mobile_blind_index, registered_by_user_id,
                                  registered_by_display, current_state, state_event_version, kyc_status, district, audit_id)
       SELECT gen_random_uuid(), $1, 'enc:v1:n', 'enc:v1:m', 'seed-' || g, gen_random_uuid(), 'Seed', 'pending_kyc', 1, 'pending', 'Patna', gen_random_uuid()
         FROM generate_series(1, 200) g`,
      [p],
    );
    await client.query(`UPDATE field_workers SET kyc_status = 'completed', state_event_version = 2 WHERE pariwar_id = $1`, [p]);
    await client.query(`UPDATE field_workers SET current_state = 'active', state_event_version = 3, approved_by_display = 'S' WHERE pariwar_id = $1`, [p]);
    await client.query(`SET LOCAL app.field_worker_state_writer = 'off'`);
    await client.query("SET LOCAL session_replication_role = 'replica'");
    await client.query(
      `INSERT INTO field_worker_attribution_codes (pariwar_id, field_worker_id, code, allocation_attempts, allocated_at)
       SELECT $1, fw.field_worker_id, lpad((300000 + row_number() OVER (ORDER BY fw.field_worker_id))::text, 6, '0'), 1, now() - interval '400 days'
         FROM field_workers fw WHERE fw.pariwar_id = $1`,
      [p],
    );
    await client.query("SET LOCAL session_replication_role = 'origin'");
    await client.query(
      `WITH m AS (
         INSERT INTO members (member_id, pariwar_id, state, state_event_version)
         SELECT gen_random_uuid(), $1, 'pending-fee', 1 FROM generate_series(1, 10000) RETURNING member_id
       ), numbered AS (SELECT member_id, row_number() OVER () AS n FROM m),
       codes AS (SELECT code, row_number() OVER (ORDER BY code) AS k FROM field_worker_attribution_codes WHERE pariwar_id = $1)
       INSERT INTO member_attribution (member_id, pariwar_id, attribution_source, captured_at)
       SELECT nb.member_id, $1, c.code, now() - ((nb.n % 100) || ' days')::interval - interval '1 minute'
         FROM numbered nb JOIN codes c ON c.k = 1 + (nb.n % 200)`,
      [p],
    );
    await client.query('ANALYZE field_workers, field_worker_attribution_codes, member_attribution, field_worker_signals');
    await ownerScope(client, p);
    const plan = async (sql: string, params: unknown[]): Promise<string> =>
      JSON.stringify((await client.query<{ 'QUERY PLAN': unknown }>(`EXPLAIN (FORMAT JSON) ${sql}`, params)).rows[0]!['QUERY PLAN']);
    const joining = [...JOINING_EVENT_TYPES];
    for (const text of [
      await plan(MANY_SIGNUPS_CANDIDATES_SQL, [p, joining, 24, 20, 500]),
      await plan(FEW_CHECKED_CANDIDATES_SQL, [p, joining, 90, 30, 20, 25, 500]),
    ]) {
      expect(text).toContain('member_attribution_pariwar_source_idx');
      const conds = [...text.matchAll(/"Index Cond":\s*"([^"]*attribution_source[^"]*)"/g)].map((m) => m[1]!);
      expect(conds.length, text.slice(0, 400)).toBeGreaterThan(0);
      for (const cond of conds) {
        expect(cond).toContain('pariwar_id');
        expect(cond).toContain('captured_at');
      }
      expect(text).not.toMatch(/"Node Type":\s*"Seq Scan",\s*"Parent Relationship":\s*"[^"]*",[^}]*"Relation Name":\s*"member_attribution"/);
    }
  });
});
