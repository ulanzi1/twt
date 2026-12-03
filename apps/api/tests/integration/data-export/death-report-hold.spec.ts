// Story 12.4b — the download HOLD on the MEMBER's own routes (`2026-12-03-549` Q2 B; `-550` QE12–QE15; AC10 (b), (e); AC11). Live DB.
//
// A download BUILT before a still-standing death claim was filed is cancelled — committed — before the route reads it, and the route
// answers as it already does for an expired download (410 `data_export.expired`, which the app shows as `dataExport.expired`).
// A download built AFTER the claim is handed over (the 6.38 leg in `data-export.spec.ts`, and (b2) here). A new request after a
// cancellation prepares a NEW download at once (QE14). The cancellation's audit line is the SYSTEM's, so it never reaches the
// family's download (AC11).

import { randomUUID } from 'node:crypto';

import { claim, dataExport, encryption, ids } from '@twt/domain';
import JSZip from 'jszip';
import { describe, expect, it } from 'vitest';

import { runDataExportBuild } from '@twt/jobs';
import { cancelHeldExports } from '../../../src/modules/data-export/death-report-hold.js';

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

/** Real offer records make the absence assertions meaningful. */
async function seedOffers(t: TestApp, memberId: string, pariwarId: string): Promise<void> {
  const c = await t.pool.connect();
  try {
    await c.query('BEGIN');
    const partner = randomUUID();
    const offer = randomUUID();
    const lead = randomUUID();
    const consent = randomUUID();
    await c.query(`INSERT INTO marketplace_partners (partner_id, pariwar_id, display_name_en, display_name_hi, created_by_actor_id, audit_id)
      VALUES ($1,$2,$3,'पार्टनर',$4,$5)`, [partner, pariwarId, `Partner ${partner}`, randomUUID(), randomUUID()]);
    await c.query("SET LOCAL app.marketplace_module_state_writer = 'on'");
    await c.query(`INSERT INTO marketplace_modules (module_id, pariwar_id, partner_id, name_en, name_hi, description_en, description_hi, eligibility_filter,
      scope_filter, valid_from, valid_until, slot_capacity, lead_handoff_url, lead_handoff_signing_key_secret_name, branding_bundle,
      manifest_schema_version, lead_route, current_state, state_event_version, slots_remaining, audit_id)
      VALUES ($1,$2,$3,'Offer','ऑफ़र','d','द','{"version":1,"clauses":[]}','{"version":1,"scope":"members-all"}',
      now() - interval '1 hour', now() + interval '1 hour',5,'https://partner.example/lead','k',
      '{"version":1,"logo_object_key":null,"accent_color_hex":null}',2,'trust_sends','draft',1,5,$4)`, [offer, pariwarId, partner, randomUUID()]);
    await c.query(`INSERT INTO consent_records (consent_id, subject_id, pariwar_id, consent_type, consent_artifact_ref, granted_via_actor, consent_payload, granted_at)
      VALUES ($1,$2,$3,'module_lead_handoff',$4,'member_self','{}',now())`, [consent, memberId, pariwarId, lead]);
    await c.query(`INSERT INTO marketplace_lead_handoffs (lead_id, pariwar_id, module_id, member_id, consent_id, envelope_version, member_fields_ciphertext, audit_id, status)
      VALUES ($1,$2,$3,$4,$5,1,NULL,$6,'due')`, [lead, pariwarId, offer, memberId, consent, randomUUID()]);
    await c.query('INSERT INTO marketplace_partner_form_visits (visit_id, pariwar_id, module_id, member_id) VALUES ($1,$2,$3,$4)', [randomUUID(), pariwarId, offer, memberId]);
    await c.query('COMMIT');
  } catch (err) {
    await c.query('ROLLBACK');
    throw err;
  } finally {
    c.release();
  }
}

async function buildExport(t: TestApp, memberId: string, pariwarId: string, now = new Date()): Promise<string> {
  const id = (await t.pool.query(`INSERT INTO data_exports (member_id, pariwar_id, status, requested_at) VALUES ($1,$2,'pending',now()) RETURNING export_id`, [memberId, pariwarId])).rows[0].export_id as string;
  expect((await runDataExportBuild({ pool: t.pool, kms: t.deps.encryption.kms, kekRef: t.deps.encryption.kekRef, now: () => now }, {
    requestId: randomUUID(), pariwarId, actorId: memberId, traceId: randomUUID(), payload: { exportId: id },
  })).status).toBe('ready');
  return id;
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

  it('(b2) CONTROL — a real build AFTER the report downloads a ZIP with both offer sections empty', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      await seedOffers(t, memberId, pariwarId);
      await fileClaim(t, pariwarId, memberId);
      const id = await buildExport(t, memberId, pariwarId);
      await elevate(t, memberId);
      const res = await t.app.inject({ method: 'GET', url: `${BASE}/${id}/download`, headers: { authorization: `Bearer ${token(t, memberId, pariwarId)}` } });
      expect(res.statusCode).toBe(200);
      const zip = await JSZip.loadAsync(res.rawPayload);
      const profile = JSON.parse(await zip.file('profile.json')!.async('string'));
      expect(profile.partnerOfferInterests).toEqual([]);
      expect(profile.partnerOfferVisits).toEqual([]);
      expect(await heldAuditLines(t, id)).toEqual([]);
    } finally {
      await teardown(t);
    }
  });

  it('an intake begun BEFORE the build but committed AFTER it cannot release an offer-containing artifact', async () => {
    const t = await createTestApp();
    const intake = await t.pool.connect();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      await seedOffers(t, memberId, pariwarId);
      await intake.query('BEGIN');
      const began = (await intake.query('SELECT now() AS at')).rows[0].at as Date;
      await claim.projectClaimState(intake, {
        claimCaseId: ids.claimId(randomUUID()), pariwarId: ids.pariwarId(pariwarId), deceasedMemberId: ids.memberId(memberId),
        intakeChannels: ['helpline'], claimantActorId: null, actorId: null, eventType: 'claim.intake_initiated',
        payload: { from_state: null, to_state: 'intake_pending', trigger: 'seed', actor: 'system', deceased_member_id: memberId, intake_channel: 'helpline', claimant_actor_id: null },
      });
      const id = await buildExport(t, memberId, pariwarId, new Date(began.getTime() + 1000));
      const row = (await t.pool.query('SELECT artifact_ciphertext, ready_at FROM data_exports WHERE export_id = $1', [id])).rows[0];
      const bytes = await encryption.decryptTier1(encryption.parseEnvelope(row.artifact_ciphertext), { pariwarId, fieldClass: 'data_export' }, t.deps.encryption.kms, t.deps.encryption.kekRef);
      const zip = await JSZip.loadAsync(Buffer.from(bytes));
      const profile = JSON.parse(await zip.file('profile.json')!.async('string'));
      expect(profile.partnerOfferInterests).toHaveLength(1);
      expect(profile.partnerOfferVisits).toHaveLength(1);
      expect(row.ready_at.getTime()).toBeGreaterThan(began.getTime());
      await intake.query('COMMIT'); // the report is now visible, despite its earlier created_at
      await elevate(t, memberId);
      expect((await inject(t, 'GET', `${BASE}/${id}/download`, token(t, memberId, pariwarId))).status).toBe(410);
      expect(await exportState(t, id)).toEqual({ status: 'expired', artifact_ciphertext: null });
    } finally {
      await intake.query('ROLLBACK');
      intake.release();
      await teardown(t);
    }
  });

  it('an audit failure rolls cancellation back; retry commits cancellation with exactly one system audit', async () => {
    const t = await createTestApp();
    try {
      const { memberId, pariwarId } = await seedLifecycleMember(t);
      const id = await seedReadyExport(t, memberId, pariwarId, { builtBefore: true });
      await fileClaim(t, pariwarId, memberId);
      // Exercise the real writer's validation failure, without replacing the database or writer.
      await expect(cancelHeldExports(t.deps, { pariwarId, memberId, traceId: 'x'.repeat(257) })).rejects.toThrow();
      expect((await exportState(t, id)).status).toBe('ready');
      expect((await exportState(t, id)).artifact_ciphertext).not.toBeNull();
      expect(await heldAuditLines(t, id)).toEqual([]);
      await Promise.all([cancelHeldExports(t.deps, { pariwarId, memberId, traceId: null }), cancelHeldExports(t.deps, { pariwarId, memberId, traceId: null })]);
      expect(await exportState(t, id)).toEqual({ status: 'expired', artifact_ciphertext: null });
      expect(await heldAuditLines(t, id)).toEqual([{ actor_id: null }]);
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
