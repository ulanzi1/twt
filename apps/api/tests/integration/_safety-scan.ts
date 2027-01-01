// Story 7.23 (AC2, AC4, AC5) — ONE contract for every door a file comes in by. Each of the 13 uploads asks it from its own spec, where its world is built:
//
//   the scan refuses (each reason)  → the door's own 4xx, and NOTHING is left: the store was not asked, no row, no event, no job; one audit line
//   it does not finish, or is down  → 503, the same nothing; one audit line
//   it says clean                   → as before, with the SAME Idempotency-Key; what was scanned is byte for byte what was stored
//
// `apps/api/tests/unit/scan-upload-fence.test.ts` checks that no door is missing.

import type { FileScanVerdict } from '@twt/contracts';
import { expect, vi } from 'vitest';

import type { AuthAuditEventType } from '../../src/audit/audit-sink.js';
import { authEventToAuditInput } from '../../src/audit/audit-log-sink.js';
import type { AppDeps } from '../../src/context.js';
import { ApiError } from '../../src/http-errors.js';
import { FILE_NOT_STORED_MESSAGE } from '../../src/lib/scan-upload.js';
import type { CapturingAuditSink } from './_setup.js';

/** What the door answered. */
export interface Said {
  readonly status: number;
  readonly code?: string;
  readonly message?: string;
}
/** Of a response, as either of the two test clients gives it. */
export async function saidBy(answer: Promise<{ statusCode: number; json(): unknown } | { status: number; body: unknown }>): Promise<Said> {
  const res = await answer;
  const [status, body] = 'statusCode' in res ? [res.statusCode, res.json()] : [res.status, res.body];
  const error = (body as { error?: { code: string; message: string } }).error;
  return { status, ...(error === undefined ? {} : { code: error.code, message: error.message }) };
}
/** Of a handler called without a server. */
export const saidByHandler = (run: Promise<unknown>): Promise<Said> =>
  run.then(
    () => ({ status: 200 }),
    (err: unknown) => {
      if (!(err instanceof ApiError)) throw err;
      return { status: err.statusCode, code: err.code, message: err.message };
    },
  );

type Scan = (bytes: Uint8Array) => Promise<FileScanVerdict>;
/** Runs with this scan in the place of the app's own. */
export async function withScan<T>(deps: AppDeps, scan: Scan, run: () => Promise<T>): Promise<T> {
  const own = deps.fileScanner;
  const open = deps as { fileScanner: AppDeps['fileScanner'] };
  open.fileScanner = { scan };
  try {
    return await run();
  } finally {
    open.fileScanner = own;
  }
}

export interface Door {
  readonly deps: AppDeps;
  readonly auditSink: CapturingAuditSink;
  readonly store: { put(key: string, bytes: Uint8Array, opts: { contentType: string }): Promise<void>; delete?(key: string): Promise<void> };
  /** The same upload each time, under one Idempotency-Key where the door has one. */
  readonly send: () => Promise<Said>;
  /** Whatever a refused upload must not leave behind, counted or read. */
  readonly traces: () => Promise<unknown>;
  readonly refused: Said;
  /** Default: the shared 503. */
  readonly unavailable?: Omit<Said, 'status'>;
  /** The audit lines' locators, up to the reason. One text when the door has no event types of its own. */
  readonly at: string | { readonly refused: readonly [AuthAuditEventType, string]; readonly unavailable: readonly [AuthAuditEventType, string] };
  readonly clean: number;
}

export async function expectScannedBeforeStored(door: Door): Promise<void> {
  const put = vi.spyOn(door.store, 'put');
  const removed = vi.spyOn(door.store as Required<Door['store']>, 'delete');
  const [refusedType, refusedAt] = typeof door.at === 'string' ? (['upload.file_refused', door.at] as const) : door.at.refused;
  const [unavailableType, unavailableAt] = typeof door.at === 'string' ? (['upload.scanner_unavailable', door.at] as const) : door.at.unavailable;
  const lines = (type: AuthAuditEventType) => door.auditSink.events.filter((event) => event.type === type);
  try {
    const before = await door.traces();
    const cases: readonly (readonly [Scan, Said, AuthAuditEventType, string])[] = [
      ...(['harmful', 'macros', 'not_checkable'] as const).map(
        (reason) => [async () => ({ outcome: 'refused', reason, signature: 'A.Signature' }) as const, door.refused, refusedType, `${refusedAt}:${reason}`] as const,
      ),
      [
        async () => ({ outcome: 'unfinished', detail: 'x' }),
        { status: 503, code: 'upload.scanner_unavailable', message: FILE_NOT_STORED_MESSAGE, ...door.unavailable },
        unavailableType,
        `${unavailableAt}:unfinished`,
      ],
      [
        () => Promise.reject(new Error('connect ECONNREFUSED')),
        { status: 503, code: 'upload.scanner_unavailable', message: FILE_NOT_STORED_MESSAGE, ...door.unavailable },
        unavailableType,
        `${unavailableAt}:down`,
      ],
    ];
    for (const [scan, expected, type, locator] of cases) {
      const had = lines(type).length;
      const said = await withScan(door.deps, scan, door.send);
      expect(said, locator).toMatchObject(expected);
      const added = lines(type).slice(had);
      expect(added, locator).toHaveLength(1);
      // ⭐ As it will be STORED: a locator of the wrong shape is replaced by `user:<id>` without a word.
      expect(authEventToAuditInput(added[0]!).resourceLocator).toBe(locator);
      expect(JSON.stringify(added[0]), 'a key in the store').not.toContain('pariwar/');
      expect(await door.traces(), locator).toEqual(before);
    }
    expect(put, 'the store is not asked to keep a file that was not checked').not.toHaveBeenCalled();
    expect(removed, 'nor to delete what it never had').not.toHaveBeenCalled();

    const scanned: Buffer[] = [];
    const clean: Scan = async (bytes) => {
      expect(put, 'the scan comes first').not.toHaveBeenCalled();
      scanned.push(Buffer.from(bytes));
      return { outcome: 'clean' };
    };
    expect(await withScan(door.deps, clean, door.send)).toEqual({ status: door.clean });
    expect(scanned).toHaveLength(1);
    expect(put).toHaveBeenCalledTimes(1);
    expect(Buffer.from(put.mock.calls[0]![1]).equals(scanned[0]!), 'what is scanned is what is stored').toBe(true);
  } finally {
    put.mockRestore();
    removed.mockRestore();
  }
}
