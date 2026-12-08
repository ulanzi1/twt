// Story 13.3b (Task 2.3; AC8; QB2 (A)) — the people-list switch seam, DB-free (the flag read is `deps.fieldWorkerPeopleFlagRead`):
//   · the evaluator gets the flag key, a Pariwar-only context, the `false` default and the observer;
//   · `true` only for an `enabled` decision; a failed lookup THROWS from `readPeopleListOn` and reads as OFF from the fail-closed form
//     both routes use (an unreadable switch never shows a name);
//   · the observer's log line carries the flag key, the reason, `enabled` (left out on a lookup error) and the source — never an id.

import { describe, expect, it, vi } from 'vitest';

import type { AppDeps } from '../../src/context.js';
import {
  FIELD_WORKER_PEOPLE_LIST_FLAG,
  peopleListAccessLogger,
  peopleListOnOrClosed,
  readPeopleListOn,
} from '../../src/modules/field-worker-self/people-switch.js';

const PARIWAR = '5e5e5e5e-0000-4000-8000-000000133b01';
const NOW = new Date('2026-12-08T06:00:00.000Z');
type Read = NonNullable<AppDeps['fieldWorkerPeopleFlagRead']>;
const depsWith = (read: Read): AppDeps => ({ serviceDb: {}, fieldWorkerPeopleFlagRead: read }) as unknown as AppDeps;
const decision = (enabled: boolean, reason: string) => ({ flagKey: FIELD_WORKER_PEOPLE_LIST_FLAG, flagVersion: null, enabled, matchedClauseIndex: null, reason });

describe('Story 13.3b — the people-list switch seam', () => {
  it('reads field_worker_people_list with a Pariwar-only context and the false default; true only when enabled', async () => {
    const read = vi.fn(async () => decision(true, 'state_full')) as unknown as Read;
    expect(await readPeopleListOn(depsWith(read), PARIWAR, NOW)).toBe(true);
    const args = (read as unknown as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(args[1]).toBe('field_worker_people_list');
    expect(args[3]).toEqual({ pariwarId: PARIWAR });
    expect(args[4]).toBe(NOW);
    expect(args[5]).toBe(false);
    const off = vi.fn(async () => decision(false, 'no_version_in_force')) as unknown as Read;
    expect(await readPeopleListOn(depsWith(off), PARIWAR, NOW)).toBe(false);
  });

  it('a failed lookup throws from the seam and reads as OFF (fail closed) from peopleListOnOrClosed, after the observer logged it', async () => {
    const read = vi.fn(async (_db: unknown, _k: string, _p: unknown, _c: unknown, _a: Date, _d: boolean, options?: { onAccess?: (d: never, s: never) => void }) => {
      options?.onAccess?.(decision(false, 'lookup_error') as never, null as never);
      throw new Error('flag store unreachable');
    }) as unknown as Read;
    await expect(readPeopleListOn(depsWith(read), PARIWAR, NOW)).rejects.toThrow('flag store unreachable');
    const lines: Array<[object, string]> = [];
    expect(await peopleListOnOrClosed(depsWith(read), PARIWAR, { debug: (o, m) => lines.push([o, m]) })).toBe(false);
    expect(lines).toEqual([[{ flag: 'field_worker_people_list', reason: 'lookup_error', source: null }, 'field-worker people list: flag lookup FAILED']]);
  });

  it('the observer line names no Pariwar and no worker', () => {
    const lines: Array<[object, string]> = [];
    peopleListAccessLogger({ debug: (o, m) => lines.push([o, m]) })({ reason: 'state_full', enabled: true }, 'pariwar');
    expect(lines).toEqual([[{ flag: 'field_worker_people_list', reason: 'state_full', enabled: true, source: 'pariwar' }, 'field-worker people list: flag resolved']]);
    expect(JSON.stringify(lines)).not.toContain(PARIWAR);
  });
});
