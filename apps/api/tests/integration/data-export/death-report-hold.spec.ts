// Story 12.4b — the download HOLD on the MEMBER's own routes (`2026-12-03-549` Q2 B; `-550` QE12–QE15; AC10 (b), (e); AC11). Live DB.
//
// A download BUILT before a still-standing death claim was filed is cancelled — committed — before the route reads it, and the route
// answers as it already does for an expired download (410 `data_export.expired`, which the app shows as `dataExport.expired`).
// A download built AFTER the claim is handed over (the 6.38 leg in `data-export.spec.ts`, and (b2) here). A new request after a
// cancellation prepares a NEW download at once (QE14). The cancellation's audit line is the SYSTEM's, so it never reaches the
// family's download (AC11).

import { randomUUID } from 'node:crypto';

import { dataExport, encryption, ids } from '@twt/domain';
import { describe, expect, it } from 'vitest';

import * as memberAuthRepo from '../../../src/modules/auth/member/member-auth.repo.js';
import { signAccessToken } from '../../../src/modules/auth/member/tokens.js';
import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { fileClaim, seedLifecycleMember } from '../_death-report-fixture.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';

type Json = Record<string, unknown>;
const BASE = '/api/v1/member/data-export';

const token = (t: TestApp, memberId: string, pariwarId: string): string =>
  signAccessToken(t.app, { memberId, pariwarId, deviceId: 'test-device' }, 15 * 60 * 1000);

async function elevate(t: TestApp, memberId: string): Promise<void> {
  await memberAuthRepo.insertElevation(t.deps.pool, { memberId, actionContext: 'data_export', elevatedUntil: new Date(Date.now() + 5 * 60 * 1000) });
}

/** A `ready` export with a real envelope; `builtBefore` stamps `ready_at` an hour ago (built before a claim filed next). */
async function seedReadyExport(t: TestApp, memberId: string, pariwarId: string, opts: { builtBefore: boolean }): Promise<string> {
  const plaintext = Buffer.from('the-zip-built-at-ready_at');
  const ct = await encryption.encryptTier1(plaintext, { pariwarId, fieldClass: 'data_export' }, t.deps.encryption.kms, t.deps.encryption.kekRef);
  const res = await t.pool.query<{ export_id: string }>(
    `INSERT INTO data_exports (member_id, pariwar_id, status, requested_at, ready_at, expires_at, artifact_ciphertext, artifact_bytes)
     VALUES ($1, $2, 'ready', now(), ${opts.builtBefore ? "now() - interval '1 hour'" : 'now()'}, now() + interval '1 day', $3, $4)
     RETURNING export_id`,
    [memberId, pariwarId, encryption.serializeEnvelope(ct), plaintext.length],
  );
  return res.rows[0]!.export_id;
}

async function inject(t: TestApp, method: 'GET' | 'POST', url: string, tok: string): Promise<{ status: number; body: Json; contentType: string }> {
  const res = await t.app.inject({ method, url, headers: { origin: 'http://localhost:3001', authorization: `Bearer ${tok}` } });
  let body: Json = {};
  try {
    body = res.json();
  } catch {
    body = {};
  }
  return { status: res.statusCode, body, contentType: String(res.headers['content-type'] ?? '') };
}

async function exportState(t: TestApp, exportId: string): Promise<{ status: string; artifact_ciphertext: string | null }> {
  // A FRESH pool connection: the cancellation must be COMMITTED, ⛔ visible only inside the route's transaction.
  return (await t.pool.query('SELECT status, artifact_ciphertext FROM data_exports WHERE export_id = $1', [exportId])).rows[0];
}

async function heldAuditLines(t: TestApp, exportId: string): Promise<Array<{ actor_id: string | null }>> {
  return (
    await t.pool.query(
      `SELECT actor_id FROM audit_log_entries WHERE action = 'member_data_export.held_after_report' AND resource_locator = $1`,
      [`data-export/${exportId.toLowerCase()}`],
    )
  ).rows;
}

describe.skipIf(!hasDatabase)('Story 12.4b — the download hold on the member routes (-549 Q2 B; AC10 (b), (e); AC11)', { timeout: 30000 }, () => {
  it('⭐ (b) a download built BEFORE the report: 410 data_export.expired, the export cancelled (committed), ONE system audit line', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      const id = await seedReadyExport(t, memberId, pariwarId, { builtBefore: true });
      await fileClaim(t, pariwarId, memberId);
      await elevate(t, memberId);

      const res = await inject(t, 'GET', `${BASE}/${id}/download`, token(t, memberId, pariwarId));
      expect(res.status).toBe(410);
      expect(String((res.body['error'] as Json)?.['code'])).toBe('data_export.expired');
      expect(await exportState(t, id)).toEqual({ status: 'expired', artifact_ciphertext: null });
      expect(await heldAuditLines(t, id)).toEqual([{ actor_id: null }]);
      expect(t.auditSink.ofType('member_data_export.downloaded')).toHaveLength(0); // nothing was handed over
    } finally {
      await teardown(t);
    }
  });

  it('(b2) CONTROL — a download built AFTER the report is handed over (its offer sections were already left out at build)', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      await fileClaim(t, pariwarId, memberId);
      const id = await seedReadyExport(t, memberId, pariwarId, { builtBefore: false });
      await elevate(t, memberId);

      const res = await inject(t, 'GET', `${BASE}/${id}/download`, token(t, memberId, pariwarId));
      expect(res.status).toBe(200);
      expect(res.contentType).toContain('application/zip');
      expect(await heldAuditLines(t, id)).toEqual([]);
    } finally {
      await teardown(t);
    }
  });

  // ⚠ (e1) and (e2) each run ONE route after the report, so each proves THAT route's own pre-step (a read that ran first would
  // cancel the held download for the other).
  it('⭐ (e1) a held download: a new REQUEST prepares a NEW download at once (QE14)', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      const tok = token(t, memberId, pariwarId);
      const id = await seedReadyExport(t, memberId, pariwarId, { builtBefore: true });

      // CONTROL — before the report, the same request hands back the ready download (the AC1 idempotency).
      const before = await inject(t, 'POST', BASE, tok);
      expect(before.status).toBe(200);
      expect(before.body['exportId']).toBe(id);

      await fileClaim(t, pariwarId, memberId);
      const after = await inject(t, 'POST', BASE, tok);
      expect(after.status).toBe(200);
      expect(after.body['exportId']).not.toBe(id); // ⭐ RED without the request route's pre-step: the held download's id comes back
      expect(after.body['status']).toBe('pending');
      expect(await exportState(t, id)).toEqual({ status: 'expired', artifact_ciphertext: null });
      expect(await heldAuditLines(t, id)).toEqual([{ actor_id: null }]);
    } finally {
      await teardown(t);
    }
  });

  it('⭐ (e2) a held download: GET status reports expired, ⛔ ready', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      const tok = token(t, memberId, pariwarId);
      const id = await seedReadyExport(t, memberId, pariwarId, { builtBefore: true });
      expect((await inject(t, 'GET', `${BASE}/${id}`, tok)).body['status']).toBe('ready'); // CONTROL — no report yet
      await fileClaim(t, pariwarId, memberId);
      const status = await inject(t, 'GET', `${BASE}/${id}`, tok);
      expect(status.status).toBe(200);
      expect(status.body['status']).toBe('expired');
    } finally {
      await teardown(t);
    }
  });

  it('⭐ AC11 — the cancellation\'s audit line never reaches the family\'s download (actor ≠ member)', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      const id = await seedReadyExport(t, memberId, pariwarId, { builtBefore: true });
      await fileClaim(t, pariwarId, memberId);
      await elevate(t, memberId);
      expect((await inject(t, 'GET', `${BASE}/${id}/download`, token(t, memberId, pariwarId))).status).toBe(410);
      expect(await heldAuditLines(t, id)).toHaveLength(1); // the line EXISTS …

      const scopeTx = await openScopeTx(t.deps, pariwarId);
      try {
        const sections = await dataExport.assembleMemberExport(scopeTx.tx, { kms: t.deps.encryption.kms, kekRef: t.deps.encryption.kekRef }, {
          exportId: randomUUID(),
          memberId: ids.memberId(memberId),
          pariwarId: ids.pariwarId(pariwarId),
          now: new Date(),
        });
        const actions = (sections['audit_history.json'] as { records: Array<{ action: string }> }).records.map((r) => r.action);
        expect(actions).not.toContain('member_data_export.held_after_report'); // … and is not in the member's activity log
      } finally {
        await closeScopeTx(scopeTx, false);
      }
    } finally {
      await teardown(t);
    }
  });
});
