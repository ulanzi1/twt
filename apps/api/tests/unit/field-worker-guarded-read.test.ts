// Story 13.3c, code review round 3 — `guardedRead` ITSELF, DB-free. Until now it was tested only through its two wrappers
// (`peopleCountsOrNull`, `nextVisitsOrNull`), each of which fixes the options; this pins that the OPTIONS are honoured — the savepoint
// name in every statement, the failure message in the log, the caller's name in the programming-error message — so a third consumer cannot
// silently inherit someone else's. The mechanism's own order and error shapes are pinned (for the counts) by
// `field-worker-people-counts.test.ts`, and (for the visits) by `field-worker-next-visits.test.ts`.

import { describe, expect, it, vi } from 'vitest';

import { guardedRead, MAX_BUDGET_MS, type GuardedReadOptions } from '../../src/modules/field-worker-self/guarded-read.js';

const OPTIONS: GuardedReadOptions = { savepoint: 'a_third_reads_savepoint', budgetMs: 750, failureMessage: 'the third read failed; the home answers without it', name: 'thirdRead' };
const dbError = (code: string) => Object.assign(new Error('boom'), { code, name: 'error', severity: 'ERROR' });

function client() {
  const sent: string[] = [];
  const params: unknown[][] = [];
  return {
    sent,
    params,
    c: {
      query: vi.fn(async (sql: string, p?: unknown[]) => {
        sent.push(sql.startsWith('SELECT set_config') ? 'BUDGET' : sql);
        if (p !== undefined) params.push(p);
        return { rows: [] };
      }),
    },
  };
}

describe('guardedRead — the options are honoured', () => {
  it('success: the CALLER’S savepoint in every statement, its budget as the parameter, the read’s own answer back (⛔ wrapped, ⛔ copied)', async () => {
    const h = client();
    const answer = { rows: [1, 2, 3] };
    const read = vi.fn<(c: typeof h.c) => Promise<typeof answer>>(async () => answer);
    expect(await guardedRead(h.c, read, { error: () => undefined }, OPTIONS)).toBe(answer);
    expect(h.sent).toEqual([`SAVEPOINT ${OPTIONS.savepoint}`, 'BUDGET', `ROLLBACK TO SAVEPOINT ${OPTIONS.savepoint}`, `RELEASE SAVEPOINT ${OPTIONS.savepoint}`]);
    expect(h.params).toEqual([[750]]);
    expect(read).toHaveBeenCalledTimes(1);
    expect(read.mock.calls[0]![0]).toBe(h.c);
  });

  it('a database failure: the CALLER’S message and the class and the SQLSTATE only — written BEFORE the rollback to the CALLER’S savepoint — then null', async () => {
    const h = client();
    const order: string[] = [];
    h.c.query.mockImplementation(async (sql: string) => {
      order.push(sql.startsWith('SELECT set_config') ? 'BUDGET' : sql);
      return { rows: [] };
    });
    const out = await guardedRead(
      h.c,
      async () => {
        throw dbError('55P03');
      },
      { error: (o, m) => void order.push(`LOG ${JSON.stringify(o)} ${m}`) },
      OPTIONS,
    );
    expect(out).toBeNull();
    expect(order).toEqual([
      `SAVEPOINT ${OPTIONS.savepoint}`,
      'BUDGET',
      `LOG ${JSON.stringify({ error: 'error', sqlstate: '55P03' })} ${OPTIONS.failureMessage}`,
      `ROLLBACK TO SAVEPOINT ${OPTIONS.savepoint}`,
    ]);
  });

  it('a non-database error is rethrown ITSELF (⛔ wrapped), with no log and no rollback', async () => {
    const h = client();
    const bug = new TypeError('x is not a function');
    const lines: unknown[] = [];
    await expect(
      guardedRead(
        h.c,
        async () => {
          throw bug;
        },
        { error: (o) => void lines.push(o) },
        OPTIONS,
      ),
    ).rejects.toBe(bug);
    expect(lines).toEqual([]);
    expect(h.sent).toEqual([`SAVEPOINT ${OPTIONS.savepoint}`, 'BUDGET']);
  });

  it('the budget: a positive integer up to a Postgres `int`; anything else is a RangeError that names the CALLER, before any SQL', async () => {
    for (const bad of [0, -5, 0.5, Number.NaN, Number.POSITIVE_INFINITY, MAX_BUDGET_MS + 1]) {
      const h = client();
      await expect(guardedRead(h.c, async () => 1, { error: () => undefined }, { ...OPTIONS, budgetMs: bad }), String(bad)).rejects.toThrow(
        /^thirdRead: budgetMs must be a positive integer no greater than 2147483647 \(a Postgres int\), got /,
      );
      expect(h.sent).toEqual([]);
    }
    const h = client();
    expect(await guardedRead(h.c, async () => 'ok', { error: () => undefined }, { ...OPTIONS, budgetMs: MAX_BUDGET_MS })).toBe('ok');
    expect(MAX_BUDGET_MS).toBe(2_147_483_647);
  });
});
