// Story 13.3b (code-review patch, two rounds; AC7, AC8) — the home's counts are GUARDED and BOUNDED, DB-free: a fake client records the
// SQL it is sent (the live proof against a real aborted transaction is in `field-worker-people.spec.ts`).
//   · success ⇒ SAVEPOINT, the budget (`set_config('statement_timeout', '<n>ms', true)`), the read, ROLLBACK TO (it reverts the budget),
//     RELEASE; the counts come back;
//   · a DATABASE failure — an error with a database error's SHAPE, a SQLSTATE `code` AND a `severity` (a statement timeout 57014, a lock
//     timeout 55P03, a missing grant 42501, …) ⇒ SAVEPOINT, the budget, the read, ONE error line (the class and the SQLSTATE and nothing
//     else), THEN ROLLBACK TO — `null`; the log is written BEFORE the rollback, so a dead connection cannot swallow it;
//   · NOT swallowed (an error in OUR code stays loud): the scope-mismatch error, a `TypeError`, a Node errno of exactly five characters
//     (`EPIPE`: it matches a SQLSTATE's pattern and has no severity), any error without a database error's shape — and no ROLLBACK TO
//     is sent for them.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { memberAttribution } from '@twt/domain';
import { describe, expect, it, vi } from 'vitest';

import { PEOPLE_COUNTS_BUDGET_MS, peopleCountsOrNull } from '../../src/modules/field-worker-self/people-counts.js';

const INPUT = { pariwarId: '5e5e5e5e-0000-4000-8000-000000133b01', code: '123456' } as unknown as Parameters<typeof peopleCountsOrNull>[1];
const COUNTS: memberAttribution.AttributedCounts = { usedCode: 4, identityChecked: 3, feePaid: 2, firstContribution: 1 };
const SP = 'field_worker_people_counts';
const BUDGET = 'BUDGET'; // the `set_config('statement_timeout', LEAST(existing, $1), true)` statement, normalised below

function harness(count: () => Promise<memberAttribution.AttributedCounts>, failOn?: (sql: string) => Error | null) {
  const sent: string[] = [];
  const params: unknown[][] = [];
  const client = {
    query: vi.fn(async (sql: string, p?: unknown[]) => {
      sent.push(sql.startsWith('SELECT set_config') ? BUDGET : sql);
      if (p !== undefined) params.push(p);
      const err = failOn?.(sql) ?? null;
      if (err !== null) throw err;
      return { rows: [] };
    }),
  } as unknown as Parameters<typeof peopleCountsOrNull>[0];
  const lines: Array<[object, string]> = [];
  const log = { error: (o: object, m: string) => void lines.push([o, m]) };
  const run = (budget?: number) => peopleCountsOrNull(client, INPUT, log, count as never, budget);
  return { sent, params, lines, run, client };
}

/** What `pg` throws for a failed statement, by shape: the class name `error`, a SQLSTATE `code`, a `severity`. */
const dbError = (code: string, name = 'error') => Object.assign(new Error('boom: SELECT … 123456 … a name'), { code, name, severity: 'ERROR' });

describe('Story 13.3b — peopleCountsOrNull (the counts never hide the worker’s code, and never hold it up)', () => {
  it('success: SAVEPOINT, the budget, the read, ROLLBACK TO (reverts the budget), RELEASE — the counts are returned', async () => {
    const h = harness(async () => COUNTS);
    expect(await h.run()).toEqual(COUNTS);
    expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET, `ROLLBACK TO SAVEPOINT ${SP}`, `RELEASE SAVEPOINT ${SP}`]);
    expect(h.params).toEqual([[PEOPLE_COUNTS_BUDGET_MS]]);
    expect(h.lines).toEqual([]);
  });

  it('the budget is 5 s by default (the phone gives up at 15 s) and a caller can narrow it', async () => {
    expect(PEOPLE_COUNTS_BUDGET_MS).toBe(5_000);
    const h = harness(async () => COUNTS);
    await h.run(250);
    expect(h.params).toEqual([[250]]);
  });

  it('the budget is never LOOSER than a cap already in force, and an existing 0 (off) yields to it — decided in SQL', async () => {
    const h = harness(async () => COUNTS);
    await h.run();
    const setBudget = (h.client.query as unknown as { mock: { calls: Array<[string]> } }).mock.calls[1]![0]; // [0] is the SAVEPOINT
    expect(setBudget).toMatch(/LEAST\(s\.v, \$1::int\)/);
    expect(setBudget).toMatch(/CASE WHEN s\.v = 0 THEN \$1::int/);
    expect(setBudget).toMatch(/pg_settings WHERE name = 'statement_timeout'/);
    expect(setBudget).toMatch(/set_config\(\s*'statement_timeout'[\s\S]*true\)/); // LOCAL: transaction-scoped, reverted by ROLLBACK TO
  });

  it.each([0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY])('a budget of %s is a programming error — a RangeError BEFORE any SQL (0 would switch the cap off; NaN is an invalid setting)', async (bad) => {
    const h = harness(async () => COUNTS);
    await expect(h.run(bad)).rejects.toBeInstanceOf(RangeError);
    expect(h.sent).toEqual([]);
  });

  // The success-path cleanup is NOT the read: a cleanup failure is not a counts failure.
  it('the read SUCCEEDED but `RELEASE` throws (a dying connection): the error propagates (a 500), NO "counts failed" line, no second ROLLBACK TO — valid counts are not dressed up as a failure', async () => {
    const dying = Object.assign(new Error('terminating connection'), { code: '57P01', severity: 'FATAL' });
    const h = harness(async () => COUNTS, (sql) => (sql.startsWith('RELEASE') ? dying : null));
    await expect(h.run()).rejects.toBe(dying);
    expect(h.lines).toEqual([]);
    expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET, `ROLLBACK TO SAVEPOINT ${SP}`, `RELEASE SAVEPOINT ${SP}`]);
  });

  it.each([['57014', 'statement timeout'], ['55P03', 'lock timeout'], ['42501', 'missing grant'], ['42P01', 'undefined table']])(
    'a database failure (%s, %s): one error line, THEN ROLLBACK TO, `null` — the class and the SQLSTATE only',
    async (code) => {
      const h = harness(async () => { throw dbError(code); });
      expect(await h.run()).toBeNull();
      expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET, `ROLLBACK TO SAVEPOINT ${SP}`]);
      expect(h.lines).toHaveLength(1);
      expect(h.lines[0]![0]).toEqual({ error: 'error', sqlstate: code });
      // ⛔ the message (it can carry SQL text, a code, a name) and ⛔ the input never reach the log
      expect(JSON.stringify(h.lines)).not.toMatch(/boom|123456|5e5e5e5e|a name/);
    },
  );

  it('the log line is written BEFORE the rollback: a ROLLBACK TO that itself throws (a dead connection) loses neither the trace nor the second error', async () => {
    const dead = Object.assign(new Error('terminating connection'), { code: '57P01', severity: 'FATAL' });
    const h = harness(
      async () => { throw dbError('57014'); },
      (sql) => (sql.startsWith('ROLLBACK TO') ? dead : null),
    );
    await expect(h.run()).rejects.toBe(dead); // the response is a 500 — the connection is gone
    expect(h.lines).toHaveLength(1);
    expect(h.lines[0]![0]).toEqual({ error: 'error', sqlstate: '57014' }); // the ORIGINAL failure is on record
  });

  it('NOT swallowed: the scope-mismatch error (a tenancy bug) is rethrown — no ROLLBACK TO, no `null`, no log', async () => {
    const h = harness(async () => { throw new memberAttribution.AttributedPeopleScopeMismatchError('a', 'b'); });
    await expect(h.run()).rejects.toBeInstanceOf(memberAttribution.AttributedPeopleScopeMismatchError);
    expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET]);
    expect(h.lines).toEqual([]);
  });

  it('NOT swallowed: a TypeError, and a five-character Node errno that MATCHES a SQLSTATE’s pattern but is not a database error (EPIPE: no severity)', async () => {
    const t = harness(async () => { throw new TypeError('x is undefined'); });
    await expect(t.run()).rejects.toBeInstanceOf(TypeError);
    const epipe = Object.assign(new Error('write EPIPE'), { code: 'EPIPE', errno: -32, syscall: 'write' });
    const s = harness(async () => { throw epipe; });
    await expect(s.run()).rejects.toBe(epipe);
    const code = Object.assign(new Error('has a code, no severity'), { code: '42501' }); // a SQLSTATE-shaped code alone is not enough
    const c = harness(async () => { throw code; });
    await expect(c.run()).rejects.toBe(code);
    for (const h of [t, s, c]) {
      expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET]);
      expect(h.lines).toEqual([]);
    }
  });

  it('a value that is not an Error (a bare string) is rethrown, not read as the database’s', async () => {
    const h = harness(async () => { throw 'nope'; });
    await expect(h.run()).rejects.toBe('nope');
  });

  // The helper is only worth anything if `/me` goes through it: a revert to the bare `countAttributedForCode` call would leave every
  // test above green and bring the 500 back, so the handler's source is pinned.
  it('`GET /me` reads its counts through the guard, never the bare domain call', () => {
    const src = readFileSync(join(__dirname, '../../src/modules/field-worker-self/index.ts'), 'utf8');
    expect(src).toMatch(/await peopleCountsOrNull\(scopeTx\.client, \{ pariwarId, code: held\.code \}, request\.log, deps\.fieldWorkerPeopleCountsRead\)/);
    expect(src).not.toMatch(/countAttributedForCode\(/);
  });
});
