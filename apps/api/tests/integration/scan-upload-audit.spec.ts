// Story 7.23 (AC4) — the audit line of a refused upload, READ BACK from `audit_log_entries`: the sink keeps `context` only as a hash, so what was refused, for
// whom and why must stand in the locator. Live DB, own-committing (the log is append-only).

import { randomUUID } from 'node:crypto';

import type { FileScanVerdict } from '@twt/contracts';
import type { FastifyRequest } from 'fastify';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { createAuditLogSink } from '../../src/audit/audit-log-sink.js';
import type { AppDeps } from '../../src/context.js';
import { BadRequestError } from '../../src/http-errors.js';
import { scanUpload, uploadDoor, type UploadDoorName } from '../../src/lib/scan-upload.js';
import { buildTestDeps, hasDatabase, type TestDeps } from './_setup.js';

describe.skipIf(!hasDatabase)('the audit line of a refused upload, as it is stored', () => {
  let t: TestDeps;
  beforeAll(() => {
    t = buildTestDeps();
  });
  afterAll(async () => {
    await t.pool.end();
  });

  const refused = (reason: 'harmful' | 'macros' | 'not_checkable') => async (): Promise<FileScanVerdict> => ({ outcome: 'refused', reason, signature: 'S' });
  const CASES: readonly (readonly [UploadDoorName, 'claim' | 'registration-draft' | null, () => Promise<FileScanVerdict>, string, string])[] = [
    ['certificate_letter', 'claim', refused('not_checkable'), 'upload.file_refused', 'not_checkable'],
    ['draft_identity_photo', 'registration-draft', refused('not_checkable'), 'upload.file_refused', 'not_checkable'], // the longest of all
    ['helpdesk_file', null, refused('macros'), 'upload.file_refused', 'macros'],
    ['claim_paper', 'claim', async () => ({ outcome: 'unfinished', detail: 'x' }), 'upload.scanner_unavailable', 'unfinished'],
    ['identity_photo', null, () => Promise.reject(new Error('down')), 'upload.scanner_unavailable', 'down'],
  ];

  it.each(CASES)('%s (%s)', async (name, kind, scan, action, reason) => {
    const [actorId, pariwarId, id] = [randomUUID(), randomUUID(), randomUUID().toUpperCase()];
    const deps: AppDeps = { ...t.deps, auditSink: createAuditLogSink(t.pool), fileScanner: { scan } };
    const log = { warn: () => undefined, error: () => undefined };
    const request = { requestContext: { actorId: null, pariwarId: null, traceId: null }, log } as unknown as FastifyRequest;
    const door = uploadDoor(name, { actorId, pariwarId, ...(kind === null ? {} : { record: `${kind}:${id}` }) }, () => new BadRequestError('refused', 'x.refused'));
    await expect(scanUpload(deps, request, new Uint8Array([1]), door)).rejects.toThrow();
    const rows = async () =>
      (await t.pool.query('SELECT action, actor_id, resource_locator FROM audit_log_entries WHERE pariwar_id = $1', [pariwarId])).rows as unknown[];
    await vi.waitFor(async () => expect(await rows()).toHaveLength(1), { timeout: 10_000 });
    expect(await rows()).toEqual([{ action, actor_id: actorId, resource_locator: `${kind === null ? '' : `${kind}:${id.toLowerCase()}:`}upload:${name}:${reason}` }]);
  });
});
