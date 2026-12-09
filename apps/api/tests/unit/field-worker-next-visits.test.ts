// Story 13.3c, code review D1 (decision `2026-12-09-567`) — the home's next visits are GUARDED and BOUNDED, DB-free: a fake client records
// the SQL it is sent (the live proof against a real aborted transaction is in `field-worker-visits.spec.ts`). The MECHANISM is shared with
// the 13.3b counts (`guarded-read.ts`, extracted when this second consumer arrived; the counts' own unit test still pins its exact SQL order),
// so this file pins what is THIS read's: its savepoint, its 2 s budget, its log line, what it hands back, and that the route uses it.
//   · success ⇒ SAVEPOINT, the budget, the read, ROLLBACK TO, RELEASE; the rows come back (an EMPTY list is `[]`, ⛔ `null`);
//   · a DATABASE failure (a SQLSTATE `code` AND a `severity`) ⇒ ONE error line (the class and the SQLSTATE and nothing else), THEN ROLLBACK TO;
//     `null`;
//   · NOT swallowed: a scope-mismatch error, a `TypeError`, a Node errno — and no ROLLBACK TO for them.

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { fieldWorker } from '@twt/domain';
import { describe, expect, it, vi } from 'vitest';

import { NEXT_VISITS_BUDGET_MS, nextVisitsOrNull } from '../../src/modules/field-worker-self/next-visits.js';

type Read = Parameters<typeof nextVisitsOrNull>[3] & object;
const INPUT = { pariwarId: '5e5e5e5e-0000-4000-8000-000000133c01', fieldWorkerId: '5e5e5e5e-0000-4000-8000-000000133c02' } as unknown as Parameters<typeof nextVisitsOrNull>[1];
const ROWS = [{ visitId: 'v1', plannedOn: '2026-12-10', kind: 'other', expectedPeople: 3 }] as unknown as Awaited<ReturnType<Read>>;
const SP = 'field_worker_next_visits';
const BUDGET = 'BUDGET';

function harness(read: (...args: unknown[]) => Promise<unknown>) {
  const sent: string[] = [];
  const params: unknown[][] = [];
  const client = {
    query: vi.fn(async (sql: string, p?: unknown[]) => {
      sent.push(sql.startsWith('SELECT set_config') ? BUDGET : sql);
      if (p !== undefined) params.push(p);
      return { rows: [] };
    }),
  } as unknown as Parameters<typeof nextVisitsOrNull>[0];
  const lines: Array<[object, string]> = [];
  const log = { error: (o: object, m: string) => void lines.push([o, m]) };
  const run = (budget?: number) => nextVisitsOrNull(client, INPUT, log, read as never, budget);
  return { sent, params, lines, run, client };
}

const dbError = (code: string, name = 'error') => Object.assign(new Error('boom: SELECT … a code … a name'), { code, name, severity: 'ERROR' });

describe('Story 13.3c D1 — nextVisitsOrNull (the next visits never hide the worker’s code, and never hold it up)', () => {
  it('success: SAVEPOINT, the budget, the read, ROLLBACK TO, RELEASE — the rows come back; an empty list is [] (⛔ null)', async () => {
    const read = vi.fn<(...args: unknown[]) => Promise<typeof ROWS>>(async () => ROWS);
    const h = harness(read);
    expect(await h.run()).toEqual(ROWS);
    expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET, `ROLLBACK TO SAVEPOINT ${SP}`, `RELEASE SAVEPOINT ${SP}`]);
    expect(h.lines).toEqual([]);
    expect(await harness(async () => []).run()).toEqual([]);
    // ⭐ round 3 — the read gets THIS transaction's client and THIS worker's input, once (a harness read that ignores its arguments could
    // not tell `read(c, input)` from `read(c, somebodyElse)` — the worker-scoping of the whole list)
    expect(read).toHaveBeenCalledTimes(1);
    expect(read.mock.calls[0]![0]).toBe(h.client);
    expect(read.mock.calls[0]![1]).toBe(INPUT);
  });

  it('the budget is 2 s (one indexed LIMIT 3; /me already carries the counts’ two budgets and the phone gives up at 15 s), and a caller can narrow it', async () => {
    expect(NEXT_VISITS_BUDGET_MS).toBe(2_000);
    const h = harness(async () => ROWS);
    await h.run();
    expect(h.params).toEqual([[2_000]]);
    const n = harness(async () => ROWS);
    await n.run(250);
    expect(n.params).toEqual([[250]]);
  });

  it.each([
    ['a statement timeout', '57014'],
    ['a lock timeout', '55P03'],
    ['a missing grant', '42501'],
    ['a missing table (a deploy ahead of its migration)', '42P01'],
  ])('%s (%s) ⇒ ONE error line (the class and the SQLSTATE only), THEN ROLLBACK TO — and `null`', async (_what, sqlstate) => {
    const h = harness(async () => {
      throw dbError(sqlstate);
    });
    expect(await h.run()).toBeNull();
    expect(h.lines).toEqual([[{ error: 'error', sqlstate }, '[field-worker-self] the next visits failed; the home answers without them']]);
    expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET, `ROLLBACK TO SAVEPOINT ${SP}`]); // the line is written BEFORE the rollback; no RELEASE
  });

  it.each([
    ['the REAL scope-mismatch error (a tenancy bug)', new fieldWorker.FieldWorkerVisitScopeMismatchError('5e5e5e5e-0000-4000-8000-000000133c01', '5e5e5e5e-0000-4000-8000-000000133c99')],
    ['a TypeError', new TypeError('x is not a function')],
    ['a Node errno (five characters, no severity)', Object.assign(new Error('write EPIPE'), { code: 'EPIPE' })],
    ['a bare string', 'boom'],
  ])('%s is NOT swallowed — the request stays a 500 — and no ROLLBACK TO is sent', async (_what, err) => {
    const h = harness(async () => {
      throw err;
    });
    await expect(h.run()).rejects.toBe(err);
    expect(h.lines).toEqual([]);
    expect(h.sent).toEqual([`SAVEPOINT ${SP}`, BUDGET]);
  });

  it('a budget that would switch the cap off or is not a number is a programming error BEFORE any SQL', async () => {
    // …and ⭐ round 3: a value past a Postgres `int` — it would pass an "integer above 0" check and raise 22003 INSIDE the guard, logged and
    // degraded on EVERY request
    for (const bad of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, 2_147_483_648, Number.MAX_SAFE_INTEGER]) {
      const h = harness(async () => ROWS);
      await expect(h.run(bad), String(bad)).rejects.toThrow(/nextVisitsOrNull: budgetMs must be a positive integer/);
      expect(h.sent).toEqual([]);
    }
    const edge = harness(async () => ROWS);
    expect(await edge.run(2_147_483_647)).toEqual(ROWS); // the largest `int` is fine
  });
});

describe('the route reads the next visits ONLY through the guard (source pin)', () => {
  const dir = join(import.meta.dirname, '../../src/modules/field-worker-self');
  const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const index = strip(readFileSync(join(dir, 'index.ts'), 'utf8'));
  const visits = strip(readFileSync(join(dir, 'visits.ts'), 'utf8'));

  it('`GET /me` calls `nextVisitsOrNull(scopeTx.client, { pariwarId, fieldWorkerId }, request.log, deps.fieldWorkerNextVisitsRead)` and carries `null` through; no bare `nextVisitsForHome` call remains in the module', () => {
    expect(index).toContain('await nextVisitsOrNull(scopeTx.client, { pariwarId, fieldWorkerId }, request.log, deps.fieldWorkerNextVisitsRead)');
    expect(index).toContain('nextVisits: next === null ? null : next.map(');
    expect(index).not.toMatch(/\bnextVisitsForHome\(/);
    expect(visits).not.toMatch(/\bnextVisitsForHome\(/);
  });
});
