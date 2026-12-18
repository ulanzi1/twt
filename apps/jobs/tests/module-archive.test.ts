// The partner-module ARCHIVE sweep — Story 12.6 (`2026-12-04-552` QE1 (A), QE3, QE4, QE9, QE11 (B); AC3).
//
// Unit: the registration (queue, 5-minute cron, IST, `localConcurrency: 1`), boot.ts's dedicated `max: 3` pool and cron
// check, the Row 26 refusal, and a stubbed `failed` path (the SQLSTATE under `cause`; the loop goes on).
// Live (the story container — real streams, own pool, own commits): one tick archives a module past its end
// (`valid_until_reached`) and an active module at 0 places (`slot_capacity_exhausted`) — actor `system`, `events_log.actor_id`
// NULL, `payload.trigger = 'module.archive:<reason>'`, the audit rows exactly `[module.archived, actor null]`; a second tick
// writes nothing more for them; a module withdrawn BETWEEN selection and archive is `skipped` (intent +
// `module.archived_rolled_back`) and keeps `trustee_archived` (RVD5); a module not yet due is untouched; an RLS-bound pool
// refuses with ONE `module_archive.rls_bound_role` alarm.
// ⚠ The tick is GLOBAL (story TR13): it may archive other files' committed leftovers too — every assertion is on this file's
// OWN ids, never on a tick's totals. The row-equals-stream check and "leads untouched" (AC5) are the DOMAIN spec's
// (`packages/domain/tests/integration/marketplace/archive-sweep.spec.ts`) — no import of domain test fixtures here.

import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { createDb, encryption, ids, marketplace, withPariwarScope } from '@twt/domain';
import { QUEUE_NAMES } from '@twt/queue';
import type pg from 'pg';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { captureLogs } from './_captured-logs.js';

import {
  DEFAULT_MODULE_ARCHIVE_CRON,
  MODULE_ARCHIVE_TZ,
  archiveDueModule,
  registerModuleArchiveCron,
  runModuleArchiveTick,
} from '../src/scheduler/module-archive.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);

describe('module-archive — registration and pool (unit)', () => {
  it('creates the queue, works it ONE tick at a time, and schedules every 5 minutes in IST', async () => {
    const createQueue = vi.fn(async () => undefined);
    const work = vi.fn(async () => 'worker-id');
    const schedule = vi.fn(async () => undefined);
    const boss = { createQueue, work, schedule } as unknown as Parameters<typeof registerModuleArchiveCron>[0];
    await registerModuleArchiveCron(boss, { pool: {} as pg.Pool });
    expect(DEFAULT_MODULE_ARCHIVE_CRON).toBe('*/5 * * * *');
    expect(MODULE_ARCHIVE_TZ).toBe('Asia/Kolkata');
    expect(QUEUE_NAMES.MODULE_ARCHIVE).toBe('module.archive');
    expect(createQueue).toHaveBeenCalledWith(QUEUE_NAMES.MODULE_ARCHIVE);
    expect(work).toHaveBeenCalledWith(QUEUE_NAMES.MODULE_ARCHIVE, { localConcurrency: 1 }, expect.any(Function));
    expect(schedule).toHaveBeenCalledWith(QUEUE_NAMES.MODULE_ARCHIVE, '*/5 * * * *', {}, { tz: 'Asia/Kolkata' });
  });

  it('the registered handler IS the tick: under an RLS-bound login it answers `refused`, with the pg-boss ARRAY of jobs counted', async () => {
    const work = vi.fn(async () => 'worker-id');
    const boss = { createQueue: vi.fn(async () => undefined), work, schedule: vi.fn(async () => undefined) } as unknown as Parameters<
      typeof registerModuleArchiveCron
    >[0];
    const pool = { query: vi.fn(async () => ({ rows: [{ ok: false }], rowCount: 1 })), connect: vi.fn() } as unknown as pg.Pool;
    const alarms: string[] = [];
    await registerModuleArchiveCron(boss, { pool, onAlarm: (m) => alarms.push(m) });
    const handler = (work.mock.calls[0] as unknown as [string, unknown, (jobs: unknown[]) => Promise<unknown>])[2];
    await expect(handler([{}])).resolves.toMatchObject({ jobs: 1, refused: true, selected: 0, archived: 0 });
    expect(alarms).toHaveLength(1);
  });

  it('boot.ts gives the sweep its OWN max:3 pool (⛔ the shared max:2 pool), ends it twice, and checks the cron shape', () => {
    const boot = readFileSync(new URL('../src/boot.ts', import.meta.url), 'utf-8');
    expect(boot).toMatch(/const \{ pool: moduleArchivePool \} = createDb\(connectionString, \{ max: 3, logger: false \}\)/);
    expect(boot).toMatch(/registerModuleArchiveCron\(\s*boss,\s*\{ pool: moduleArchivePool \},\s*\{ cron: MODULE_ARCHIVE_CRON, tz: MODULE_ARCHIVE_TZ \}/);
    expect(boot.match(/registerModuleArchiveCron\(/g)).toHaveLength(1);
    expect(boot.match(/moduleArchivePool\.end\(\)/g)).toHaveLength(2);
    expect(boot).toMatch(/process\.env\['MODULE_ARCHIVE_CRON'\] \?\? DEFAULT_MODULE_ARCHIVE_CRON/);
    expect(boot).toMatch(/MODULE_ARCHIVE_CRON must be a 5-field cron expression/);
  });

  it('the recheck under the module lock reads the scan’s OWN pending-status list, not a second literal (R12.6-8)', () => {
    // Comments removed first: a comment that quotes the code must neither satisfy nor trip the pin.
    const src = readFileSync(new URL('../src/scheduler/module-archive.ts', import.meta.url), 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/(^|\s)\/\/.*$/gm, '$1'); // whole-line AND trailing comments; `https://…` has no whitespace before `//`
    expect(src).toContain('status IN (${marketplace.PENDING_SEND_STATUS_SQL_LIST})');
    expect(src).not.toMatch(/\bIN\s*\(\s*'(?:due|attempting)'/i);
  });

  it('⛔ BYPASSRLS ⇒ ONE `module_archive.rls_bound_role` alarm and ⛔ scan (the scan would see ⛔ row, silently)', async () => {
    const statements: string[] = [];
    const pool = {
      query: vi.fn(async (text: string) => {
        statements.push(text);
        return { rows: [{ ok: false }], rowCount: 1 };
      }),
      connect: vi.fn(),
    } as unknown as pg.Pool;
    const alarms: string[] = [];
    expect(await runModuleArchiveTick({ pool, onAlarm: (m) => alarms.push(m) })).toEqual({
      refused: true,
      selected: 0,
      archived: 0,
      archivedByReason: { valid_until_reached: 0, slot_capacity_exhausted: 0 },
      skipped: 0,
      failed: 0,
    });
    expect(alarms).toHaveLength(1);
    expect(alarms[0]).toContain('module_archive.rls_bound_role');
    expect(statements).toHaveLength(1);
    expect(statements[0]).toContain('rolbypassrls');
  });
});

// The `failed` branch, STUBBED (no DB) — the activation sweep's RB6 shape. A pg error's own `name` is `"error"`, so the log
// carries the ids, the reason and the SQLSTATE found by walking `cause` — and one failure never ends the tick.
describe('module-archive — a failed candidate (unit, stubbed pool)', () => {
  const P1 = '0f8fad5b-d9cb-469f-a165-70867728950e';
  const M1 = '6ba7b810-9dad-41d1-80b4-00c04fd430c8';
  const P2 = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
  const M2 = '9b2f1c3e-5d4a-4b6c-8e7f-0a1b2c3d4e5f';

  it('logs pariwarId + moduleId + reason + the SQLSTATE under `cause` (⛔ the message), and the loop runs the next candidate', async () => {
    const pgError = Object.assign(new Error('terminating connection due to administrator command'), {
      name: 'error',
      code: '57P01',
      severity: 'FATAL',
    });
    const failures: unknown[] = [Object.assign(new Error('Failed query: BEGIN'), { cause: pgError }), new Error('not a pg error')];
    const connect = vi.fn(async () => {
      throw failures.shift();
    });
    const pool = {
      query: vi.fn(async (text: string) =>
        text.includes('rolbypassrls')
          ? { rows: [{ ok: true }], rowCount: 1 }
          : {
              rows: [
                { pariwar_id: P1, module_id: M1, reason: 'valid_until_reached' },
                { pariwar_id: P2, module_id: M2, reason: 'slot_capacity_exhausted' },
              ],
              rowCount: 2,
            },
      ),
      connect,
    } as unknown as pg.Pool;
    const logs = captureLogs();
    try {
      expect(await runModuleArchiveTick({ pool })).toEqual({
        refused: false,
        selected: 2,
        archived: 0,
        archivedByReason: { valid_until_reached: 0, slot_capacity_exhausted: 0 },
        skipped: 0,
        failed: 2,
      });
      expect(connect).toHaveBeenCalledTimes(2); // the SECOND candidate ran after the first failed
      const lines = logs.at('error').filter((l) => String(l.msg).includes('module-archive: archive failed'));
      expect(lines.map(({ pariwarId, moduleId, reason, error, sqlstate }) => ({ pariwarId, moduleId, reason, error, sqlstate }))).toEqual([
        { pariwarId: P1, moduleId: M1, reason: 'valid_until_reached', error: 'Error', sqlstate: '57P01' },
        { pariwarId: P2, moduleId: M2, reason: 'slot_capacity_exhausted', error: 'Error', sqlstate: null },
      ]);
      // I8 — ⛔ an error message in any log line.
      expect(logs.text()).not.toContain('terminating connection');
      const pick = (l: Record<string, unknown>) => {
        const { selected, archived, valid_until_reached, slot_capacity_exhausted, skipped, failed } = l;
        return { selected, archived, valid_until_reached, slot_capacity_exhausted, skipped, failed };
      };
      expect(logs.at('info').filter((l) => l['selected'] !== undefined).map(pick)).toEqual([
        { selected: 2, archived: 0, valid_until_reached: 0, slot_capacity_exhausted: 0, skipped: 0, failed: 2 },
      ]);
    } finally {
      logs.restore();
    }
  });
});

describe.skipIf(!hasDatabase)('module-archive — live ticks (own pool, own commits)', { timeout: 30_000 }, () => {
  let created: ReturnType<typeof createDb>;
  let pool: pg.Pool;
  const pariwar = ids.pariwarId(randomUUID());
  let partnerId: string;
  const mine: string[] = [];
  const members: string[] = [];
  const consents: string[] = [];
  const leads: string[] = [];

  beforeAll(async () => {
    created = createDb(DATABASE_URL as string, { max: 3, logger: false });
    pool = created.pool;
    partnerId = randomUUID();
    await pool.query(
      `INSERT INTO marketplace_partners (partner_id, pariwar_id, display_name_en, display_name_hi, created_by_actor_id, audit_id)
       VALUES ($1, $2, $3, 'एचडीएफसी', $4, $5)`,
      [partnerId, pariwar, `HDFC ${randomUUID()}`, randomUUID(), randomUUID()],
    );
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      await admin.query('DELETE FROM marketplace_lead_handoffs WHERE lead_id = ANY($1)', [leads]);
      await admin.query('DELETE FROM consent_records WHERE consent_id = ANY($1)', [consents]);
      await admin.query('DELETE FROM marketplace_modules WHERE module_id = ANY($1)', [mine]);
      await admin.query('DELETE FROM events_log WHERE stream_id = ANY($1)', [mine]);
      await admin.query('DELETE FROM members WHERE member_id = ANY($1)', [members]);
      await admin.query('DELETE FROM marketplace_partners WHERE partner_id = $1', [partnerId]);
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[module-archive.test] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  /**
   * Author + activate a module open since an hour ago, ending `endInMs` after the transaction's `now()`, with `capacity`
   * places; then take `taken` of them by REAL leads (story TR4 — the guard lets places fall only by a lead). Committed.
   */
  async function live(o: { endInMs?: number; capacity?: number | null; taken?: number } = {}): Promise<ids.ModuleId> {
    const moduleId = ids.moduleId(randomUUID());
    mine.push(moduleId);
    await withPariwarScope(pool, pariwar, async (_db, client) => {
      const now = (await client.query<{ now: Date }>('SELECT now() AS now')).rows[0]!.now;
      const base = { pariwarId: pariwar, moduleId, actor: 'operator' as const, actorId: randomUUID() };
      await marketplace.authorModule(client, {
        ...base,
        auditId: randomUUID(),
        manifest: {
          partner_id: partnerId,
          name_en: 'Health camp',
          name_hi: 'स्वास्थ्य शिविर',
          description_en: 'A free health camp.',
          description_hi: 'निःशुल्क स्वास्थ्य शिविर।',
          eligibility_filter: { version: 1, clauses: [] },
          scope_filter: { version: 1, scope: 'members-all' },
          valid_from: new Date(now.getTime() - 3_600_000).toISOString(),
          valid_until: new Date(now.getTime() + (o.endInMs ?? 3_600_000)).toISOString(),
          slot_capacity: o.capacity ?? null,
          lead_route: 'trust_sends',
          lead_handoff_url: 'https://leads.partner.example/camp',
          lead_handoff_signing_key_secret_name: 'marketplace-camp-key',
          branding_bundle: { version: 1, logo_object_key: null, accent_color_hex: null },
        },
      });
      await marketplace.activateModule(client, { ...base, auditId: randomUUID() });
      for (let i = 0; i < (o.taken ?? 0); i += 1) {
        const member = ids.memberId(randomUUID());
        await marketplace.submitModuleLead(client, {
          pariwarId: pariwar,
          moduleId,
          auditId: randomUUID(),
          actor: 'member',
          actorId: member,
          memberId: member,
          leadId: ids.moduleLeadId(randomUUID()),
        });
      }
    });
    return moduleId;
  }

  async function rowOf(moduleId: string): Promise<{ current_state: string; archive_reason: string | null }> {
    const r = await pool.query<{ current_state: string; archive_reason: string | null }>(
      'SELECT current_state, archive_reason FROM marketplace_modules WHERE module_id = $1',
      [moduleId],
    );
    return r.rows[0]!;
  }

  async function archivedEvents(moduleId: string): Promise<{ actor_id: string | null; payload: Record<string, unknown> }[]> {
    const r = await pool.query<{ actor_id: string | null; payload: Record<string, unknown> }>(
      "SELECT actor_id, payload FROM events_log WHERE stream_id = $1 AND event_type = 'module.archived' ORDER BY event_version",
      [moduleId],
    );
    return r.rows;
  }

  async function auditActions(moduleId: string): Promise<{ action: string; actor_id: string | null }[]> {
    const r = await pool.query<{ action: string; actor_id: string | null }>(
      'SELECT action, actor_id FROM audit_log_entries WHERE resource_locator = $1 ORDER BY seq',
      [`module/${moduleId}`],
    );
    return r.rows;
  }

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  it('one tick archives a module past its end (valid_until_reached) and one at 0 places (slot_capacity_exhausted) — actor system; a second tick writes nothing more', async () => {
    const ended = await live({ endInMs: 1_500 });
    const full = await live({ capacity: 1, taken: 1 });
    const notDue = await live({ capacity: 5, taken: 1 }); // open, places left
    await sleep(2_000);

    const first = await runModuleArchiveTick({ pool });
    expect(first.refused).toBe(false);

    for (const [id, reason] of [
      [ended, 'valid_until_reached'],
      [full, 'slot_capacity_exhausted'],
    ] as const) {
      expect(await rowOf(id)).toEqual({ current_state: 'archived', archive_reason: reason });
      const ev = await archivedEvents(id);
      expect(ev).toHaveLength(1);
      expect(ev[0]!.actor_id).toBeNull();
      expect(ev[0]!.payload).toMatchObject({ actor: 'system', reason, trigger: `module.archive:${reason}`, to_state: 'archived' });
      // Authoring, activation and the lead are commands with no audit line of their own here — the sweep's is the only one.
      expect(await auditActions(id)).toEqual([{ action: 'module.archived', actor_id: null }]);
    }
    expect(await rowOf(notDue)).toEqual({ current_state: 'active', archive_reason: null });

    await runModuleArchiveTick({ pool });
    for (const id of [ended, full]) {
      expect(await archivedEvents(id)).toHaveLength(1);
      expect(await auditActions(id)).toHaveLength(1);
    }
    expect(await rowOf(notDue)).toEqual({ current_state: 'active', archive_reason: null });
    expect(await auditActions(notDue)).toEqual([]);
  });

  it('a module withdrawn BETWEEN selection and archive is `skipped` — intent + `module.archived_rolled_back`, still trustee_archived (RVD5)', async () => {
    const full = await live({ capacity: 1, taken: 1 });
    const candidate = (await marketplace.selectDueArchiveModules(pool)).find((d) => d.moduleId === full);
    expect(candidate).toEqual({ pariwarId: pariwar, moduleId: full, reason: 'slot_capacity_exhausted' });
    await withPariwarScope(pool, pariwar, async (_db, client) => {
      await marketplace.archiveModule(client, {
        pariwarId: pariwar,
        moduleId: full,
        auditId: randomUUID(),
        actor: 'operator',
        actorId: randomUUID(),
        reason: 'trustee_archived',
      });
    });
    expect(await archiveDueModule({ pool }, candidate!)).toBe('skipped');
    expect(await rowOf(full)).toEqual({ current_state: 'archived', archive_reason: 'trustee_archived' });
    expect(await archivedEvents(full)).toHaveLength(1); // the withdraw's only
    expect((await auditActions(full)).map((a) => a.action)).toEqual(['module.archived', 'module.archived_rolled_back']);
  });

  it.each(['due', 'attempting'] as const)(
    'a lead committing across expiry with a %s send makes the waiting archive skip, preserving staff withdrawal (R12.6-1)',
    async (status) => {
      const ended = await live({ endInMs: 2_000, capacity: 2 });
      const member = ids.memberId(randomUUID());
      const leadId = ids.moduleLeadId(randomUUID());
      const consentId = randomUUID();
      members.push(member);
      leads.push(leadId);
      consents.push(consentId);
      const leadClient = await pool.connect();
      let archiving: Promise<'archived' | 'skipped' | 'failed'> | undefined;
      try {
        await leadClient.query('BEGIN');
        await leadClient.query("SELECT set_config('app.pariwar_id', $1, true)", [pariwar]);
        await leadClient.query(
          "INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)",
          [member, pariwar],
        );
        await marketplace.submitModuleLead(leadClient, {
          pariwarId: pariwar, moduleId: ended, memberId: member, leadId,
          auditId: randomUUID(), actor: 'member', actorId: member,
        });
        await leadClient.query(
          `INSERT INTO consent_records (consent_id, subject_id, pariwar_id, consent_type, consent_artifact_ref, granted_via_actor, consent_payload)
           VALUES ($1, $2, $3, 'module_lead_handoff', $4, 'member_self', '{}')`,
          [consentId, member, pariwar, leadId],
        );
        await marketplace.recordLeadHandoff(leadClient, {
          pariwarId: pariwar, moduleId: ended, memberId: member, leadId, consentId, auditId: randomUUID(),
          sealedFields: encryption.serializeEnvelope({
            kekRef: 'projects/p/locations/l/keyRings/r/cryptoKeys/k', encryptedDek: new Uint8Array([1]),
            iv: new Uint8Array(12).fill(2), ciphertext: new Uint8Array([3]), authTag: new Uint8Array(16).fill(4), aadShape: 'v1',
          }),
        });
        if (status === 'attempting') {
          await leadClient.query(
            "UPDATE marketplace_lead_handoffs SET status = 'attempting', claim_token = $2, claimed_at = now() WHERE lead_id = $1",
            [leadId, randomUUID()],
          );
        }
        const holderPid = (await leadClient.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0]!.pid;
        // The member transaction began in-window; keep its real lead, handoff and module lock uncommitted across expiry.
        for (let i = 0; i < 500; i += 1) {
          const expired = await pool.query<{ expired: boolean }>(
            'SELECT valid_until <= clock_timestamp() AS expired FROM marketplace_modules WHERE module_id = $1', [ended],
          );
          if (expired.rows[0]!.expired) break;
          await sleep(10);
        }
        const candidate = (await marketplace.selectDueArchiveModules(pool)).find((d) => d.moduleId === ended);
        expect(candidate).toEqual({ pariwarId: pariwar, moduleId: ended, reason: 'valid_until_reached' });
        archiving = archiveDueModule({ pool }, candidate!);
        let blocked = false;
        for (let i = 0; i < 500; i += 1) {
          const waiting = await pool.query<{ blocked: boolean }>(
            'SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE $1 = ANY(pg_blocking_pids(pid))) AS blocked', [holderPid],
          );
          if (waiting.rows[0]!.blocked) { blocked = true; break; }
          await sleep(10);
        }
        expect(blocked).toBe(true); // prove an actual two-connection wait, rather than relying on a timed interleaving
        await leadClient.query('COMMIT');
        expect(await archiving).toBe('skipped');
        expect(await rowOf(ended)).toEqual({ current_state: 'active', archive_reason: null });
        expect(await archivedEvents(ended)).toHaveLength(0);
        expect((await pool.query('SELECT status FROM marketplace_lead_handoffs WHERE lead_id = $1', [leadId])).rows).toEqual([{ status }]);
        expect((await auditActions(ended)).map((a) => a.action)).toEqual(['module.archived', 'module.archived_rolled_back']);
        // The staff stop is still available after the skipped automatic archive.
        await withPariwarScope(pool, pariwar, (_db, client) => marketplace.archiveModule(client, {
          pariwarId: pariwar, moduleId: ended, auditId: randomUUID(), actor: 'operator', actorId: randomUUID(), reason: 'trustee_archived',
        }));
        expect(await rowOf(ended)).toEqual({ current_state: 'archived', archive_reason: 'trustee_archived' });
      } finally {
        await leadClient.query('ROLLBACK');
        leadClient.release();
        await archiving;
      }
    },
  );

  it('under an RLS-bound role the tick refuses with ONE alarm and archives nothing', async () => {
    const full = await live({ capacity: 1, taken: 1 });
    const bound = Object.create(pool) as pg.Pool;
    bound.query = ((text: unknown, params?: unknown) =>
      typeof text === 'string' && text.includes('rolbypassrls')
        ? Promise.resolve({ rows: [{ ok: false }] })
        : (pool.query as (t: unknown, p?: unknown) => Promise<unknown>)(text, params)) as typeof pool.query;
    const alarms: string[] = [];
    const out = await runModuleArchiveTick({ pool: bound, onAlarm: (m) => alarms.push(m) });
    expect(out).toMatchObject({ refused: true, selected: 0, archived: 0 });
    expect(alarms.filter((a) => a.includes('module_archive.rls_bound_role'))).toHaveLength(1);
    expect(await rowOf(full)).toEqual({ current_state: 'active', archive_reason: null });
  });
});
