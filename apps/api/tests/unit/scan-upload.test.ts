// Story 7.23 (AC1, AC4, AC6) — the one step between an uploaded file and the store: what it writes, what it answers, and the ONE breaker all doors share.
// The audit line as the database keeps it: tests/integration/scan-upload-audit.spec.ts.

import type { FileScanVerdict } from '@twt/contracts';
import { captureLogger } from '@twt/logger';
import type { FastifyRequest } from 'fastify';
import { describe, expect, it, vi } from 'vitest';

import type { AuthAuditEvent } from '../../src/audit/audit-sink.js';
import type { AppDeps } from '../../src/context.js';
import { ApiError, BadRequestError } from '../../src/http-errors.js';
import { createFileScannerCall, scanUpload, uploadDoor, type UploadDoor } from '../../src/lib/scan-upload.js';
import { ResilientCall } from '../../src/modules/reconciliation/resilience.js';

const CLAIM = 'AAAAAAAA-1111-4111-8111-AAAAAAAAAAAA';
const FILE = new TextEncoder().encode('the content of a file');

function world(scan: (bytes: Uint8Array) => Promise<FileScanVerdict>, call: ResilientCall = createFileScannerCall()) {
  const events: AuthAuditEvent[] = [];
  const log = captureLogger();
  const deps = {
    fileScanner: { scan },
    fileScannerCall: call,
    auditSink: { emit: (event: AuthAuditEvent) => events.push(event) },
    clock: () => new Date(0),
  } as unknown as AppDeps;
  const request = { requestContext: { actorId: 'x', pariwarId: 'y', traceId: 't' }, log: log.logger } as unknown as FastifyRequest;
  const paper = uploadDoor('claim_paper', { actorId: 'actor', pariwarId: 'pariwar', record: `claim:${CLAIM}` }, () => new BadRequestError('refused', 'claim_document.file_refused'));
  const photo = uploadDoor('memorial_photo', { actorId: 'member', pariwarId: 'pariwar' }, () => new BadRequestError('refused', 'memorial.photo_refused'));
  const send = (door: UploadDoor = paper) =>
    scanUpload(deps, request, FILE, door).then(
      (bytes) => ({ bytes }),
      (err: unknown) => {
        if (!(err instanceof ApiError)) throw err;
        return { status: err.statusCode, code: err.code };
      },
    );
  return { events, log, send, paper, photo };
}

describe('scanUpload', () => {
  it('clean: the very same bytes come back, and nothing is written', async () => {
    const { send, events, log } = world(async () => ({ outcome: 'clean' }));
    expect(await send()).toEqual({ bytes: FILE });
    expect((await send() as { bytes: Uint8Array }).bytes).toBe(FILE);
    expect([events, log.lines()]).toEqual([[], []]);
  });

  it.each(['harmful', 'macros', 'not_checkable'] as const)('refused (%s): the door’s own answer, one line that names the record, the door and the reason', async (reason) => {
    const { send, events, log } = world(async () => ({ outcome: 'refused', reason, signature: 'Some.Signature-1' }));
    expect(await send()).toEqual({ status: 400, code: 'claim_document.file_refused' });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'upload.file_refused', actorId: 'actor', pariwarId: 'pariwar', resourceLocator: `claim:${CLAIM.toLowerCase()}:upload:claim_paper:${reason}` });
    // The signature's name is in the log, as the log is written (its censor did not take it out).
    expect(log.lines()).toHaveLength(1);
    expect(log.lines()[0]).toMatchObject({ signature: 'Some.Signature-1', reason });
  });

  it('a door without a record names the door and the reason', async () => {
    const { send, photo, events } = world(async () => ({ outcome: 'refused', reason: 'harmful', signature: 'S' }));
    expect(await send(photo)).toEqual({ status: 400, code: 'memorial.photo_refused' });
    expect(events[0]).toMatchObject({ actorId: 'member', resourceLocator: 'upload:memorial_photo:harmful' });
  });

  it.each([
    ['unfinished', async (): Promise<FileScanVerdict> => ({ outcome: 'unfinished', detail: 'Can’t allocate memory ERROR' }), 'allocate memory ERROR'],
    ['down', () => Promise.reject(new Error('connect ECONNREFUSED 10.0.0.9:3310')), 'ECONNREFUSED'],
  ])('%s: the 503, one line, and why in the log', async (reason, scan, why) => {
    const { send, events, log } = world(scan);
    expect(await send()).toEqual({ status: 503, code: 'upload.scanner_unavailable' });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'upload.scanner_unavailable', resourceLocator: `claim:${CLAIM.toLowerCase()}:upload:claim_paper:${reason}` });
    expect(JSON.stringify(log.lines())).toContain(why);
  });

  it('⛔ the file’s content is in no line', async () => {
    for (const scan of [
      async (): Promise<FileScanVerdict> => ({ outcome: 'refused', reason: 'harmful', signature: 'S' }),
      async (): Promise<FileScanVerdict> => ({ outcome: 'unfinished', detail: 'd' }),
      () => Promise.reject(new Error('down')),
    ]) {
      const { send, events, log } = world(scan);
      await send();
      const written = JSON.stringify([events, log.lines()]);
      expect(written).not.toContain('the content of a file');
      expect(written).not.toContain(JSON.stringify([...FILE.slice(0, 6)]).slice(1, -1));
    }
  });
});

describe('the ONE breaker (AC6)', () => {
  const DOWN = { status: 503, code: 'upload.scanner_unavailable' };

  it('⭐ six files in a row that were not finished do not open it: the next, ordinary one passes', async () => {
    let slow = true;
    const scan = vi.fn(async (): Promise<FileScanVerdict> => (slow ? { outcome: 'unfinished', detail: 'no answer within 35000 ms' } : { outcome: 'clean' }));
    const { send } = world(scan);
    for (let i = 0; i < 6; i += 1) expect(await send()).toEqual(DOWN);
    slow = false;
    expect(await send()).toEqual({ bytes: FILE });
    expect(scan).toHaveBeenCalledTimes(7);
  });

  it('five missing PONGs open it, through two doors together; the scanner is not asked again until the pause is over', async () => {
    let now = 0;
    let down = true;
    const scan = vi.fn((): Promise<FileScanVerdict> => (down ? Promise.reject(new Error('no answer within 2000 ms')) : Promise.resolve({ outcome: 'clean' })));
    const { send, paper, photo, events } = world(scan, new ResilientCall('file-scanner', { attempts: 1, now: () => now }));
    for (const door of [paper, photo, paper, photo, paper]) expect(await send(door)).toEqual(DOWN);
    expect(scan).toHaveBeenCalledTimes(5); // ⛔ a second try for any of them
    down = false;
    expect(await send(photo)).toEqual(DOWN);
    expect(scan).toHaveBeenCalledTimes(5);
    expect(events.at(-1)).toMatchObject({ resourceLocator: 'upload:memorial_photo:down' });
    now = 30_000;
    expect(await send(photo)).toEqual({ bytes: FILE });
  });

  it('the api’s own asks ONCE: a second try would double the wait', async () => {
    const scan = vi.fn(() => Promise.reject(new Error('down')));
    expect(await world(scan).send()).toEqual(DOWN);
    expect(scan).toHaveBeenCalledTimes(1);
  });

  it('the api’s own waits longer than the adapter’s 2 s and 35 s', async () => {
    vi.useFakeTimers();
    try {
      const scan = vi.fn(() => new Promise<FileScanVerdict>((resolve) => setTimeout(() => resolve({ outcome: 'clean' }), 37_500)));
      const { send } = world(scan);
      const sent = send();
      await vi.advanceTimersByTimeAsync(37_500);
      expect(await sent).toEqual({ bytes: FILE });
      const stuck = world(vi.fn(() => new Promise<FileScanVerdict>(() => undefined)));
      const never = stuck.send();
      await vi.advanceTimersByTimeAsync(40_000);
      expect(await never).toEqual(DOWN);
    } finally {
      vi.useRealTimers();
    }
  });
});
