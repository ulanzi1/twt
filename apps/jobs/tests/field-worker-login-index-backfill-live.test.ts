// Story 13.3a (Task 1.5; AC8; `2026-12-07-557` item 3) — the login-index BACKFILL against a live DB, own-committing:
//   · EVERY worker without a row gets one, in every state (⛔ only `active`); its hash EQUALS `fieldWorkerLoginIndex` of the number (TR37);
//   · one compensating audit line per decrypt (`field_worker.login_index_backfill_mobile_decrypted`, `field_worker/<id>`), and the KMS
//     hook's lines: a DEK unwrap per decrypt and ONE HMAC line per batch;
//   · idempotent: a second run inserts nothing and decrypts nothing; the check query answers 0;
//   · an unreadable mobile is REPORTED by id, never hashed, and the run goes on;
//   · it REFUSES to run without the KMS audit hook.

import { randomUUID } from 'node:crypto';

import { audit, encryption, fieldWorker, ids, rbac, withPariwarScope } from '@twt/domain';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildJobsEncryptionDeps, type JobsEncryptionDeps } from '../src/deps.js';
import {
  FIELD_WORKER_LOGIN_INDEX_BACKFILL_AUDIT_ACTION,
  assertKmsAuditHookInstalled,
  backfillPariwarLoginIndex,
  countWorkersWithoutLoginIndex,
  drainPool,
} from '../src/field-worker-login-index-backfill.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const ACTOR = randomUUID();

describe.skipIf(!hasDatabase)('Story 13.3a — the field worker login-index backfill (live DB, own-committing)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  let enc: JobsEncryptionDeps;
  const pariwars: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
    enc = buildJobsEncryptionDeps('field-worker-login-index-backfill-pepper');
    enc.kms.auditHook = audit.createKmsAuditHook(pool);
  });

  afterAll(async () => {
    await drainPool(pool);
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('DELETE FROM field_worker_login_index WHERE pariwar_id::text = ANY($1)', [pariwars]);
      // Story 13.3c — the workers' visit plans and each visit's own stream go before the workers (replica mode disables the FK).
      await c.query('DELETE FROM events_log WHERE stream_id IN (SELECT visit_id FROM field_worker_visit_plans WHERE pariwar_id::text = ANY($1))', [pariwars]);
      // Story 13.6 (0246) — the patterns go first: replica mode disables their FK, and an orphan would feed a later sweep or queue read.
      await c.query('DELETE FROM field_worker_signals WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_worker_visit_plans WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM field_workers WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM events_log WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
      await pool.end();
    }
  }, 60_000);

  const seal = async (value: string, pid: string): Promise<string> =>
    encryption.serializeEnvelope(await encryption.encryptTier1(Buffer.from(value, 'utf-8'), { pariwarId: pid, fieldClass: 'field_worker' }, enc.kms, enc.kekRef));

  const verified = (pid: string) => {
    const result = rbac.authorize({
      actorId: ACTOR,
      grants: [{ pariwarId: pid, role: 'pariwar_admin', scopeDimension: 'pariwar', scopeValue: pid }],
      key: 'field_worker.register',
      resource: { dimension: 'district', value: 'Patna', pariwarId: pid },
    });
    if (result === null) throw new Error('the real check refused a pariwar_admin grant');
    return result;
  };

  /** A worker as registered BEFORE Story 13.3a: the domain command, ⛔ index row. */
  async function legacyWorker(pid: string, mobileE164: string, o: { mobileCiphertext?: string } = {}): Promise<string> {
    const id = randomUUID();
    const mobileCiphertext = o.mobileCiphertext ?? (await seal(mobileE164, pid));
    const nameCiphertext = await seal('Backfill Worker', pid);
    await withPariwarScope(pool, pid, async (_db, client) => {
      await fieldWorker.registerFieldWorker(client, {
        pariwarId: ids.pariwarId(pid),
        fieldWorkerId: ids.fieldWorkerId(id),
        auditId: randomUUID(),
        actor: 'operator',
        actorId: ACTOR,
        nameCiphertext,
        mobileCiphertext,
        mobileBlindIndex: `idx-${id}`,
        registeredByDisplay: 'Asha Verma',
        district: 'Patna',
        authorization: verified(pid),
      });
    });
    return id;
  }

  function freshPariwar(): string {
    const pid = randomUUID();
    pariwars.push(pid);
    return pid;
  }

  const auditLines = async (pid: string, action: string) =>
    (await pool.query<{ resource_locator: string }>('SELECT resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action = $2 ORDER BY seq', [pid, action])).rows.map(
      (r) => r.resource_locator,
    );

  it('every worker (pending_kyc included) gets one row whose hash equals fieldWorkerLoginIndex; one decrypt line each; ONE HMAC batch line', async () => {
    const pid = freshPariwar();
    const w1 = await legacyWorker(pid, '+919800000001');
    const w2 = await legacyWorker(pid, '+919800000002');
    const w3 = await legacyWorker(pid, '+919800000003');
    expect(await countWorkersWithoutLoginIndex(pool, [pid])).toBe(3);

    const r = await backfillPariwarLoginIndex({ pool, encryption: enc }, pid);
    expect(r).toEqual({ pariwarId: pid, missing: 3, inserted: 3, unreadable: [] });
    expect(await countWorkersWithoutLoginIndex(pool, [pid])).toBe(0);

    const { rows } = await pool.query<{ field_worker_id: string; blind_index: string }>(
      'SELECT field_worker_id, blind_index FROM field_worker_login_index WHERE pariwar_id = $1',
      [pid],
    );
    const byId = new Map(rows.map((x) => [x.field_worker_id, x.blind_index]));
    expect(byId.get(w1)).toBe(await encryption.fieldWorkerLoginIndex('+919800000001', enc));
    expect(byId.get(w2)).toBe(await encryption.fieldWorkerLoginIndex('+919800000002', enc));
    expect(byId.get(w3)).toBe(await encryption.fieldWorkerLoginIndex('+919800000003', enc));

    expect((await auditLines(pid, FIELD_WORKER_LOGIN_INDEX_BACKFILL_AUDIT_ACTION)).sort()).toEqual(
      [`field_worker/${w1}`, `field_worker/${w2}`, `field_worker/${w3}`].sort(),
    );
    await drainPool(pool);
    // The KMS hook's lines (fire-and-forget, drained above): a DEK unwrap per decrypt, ONE HMAC line for the batch of three.
    expect(await auditLines(pid, 'kms.decrypt_dek')).toHaveLength(3);
    const hmac = await auditLines(pid, 'kms.compute_hmac');
    expect(hmac).toHaveLength(1);
    expect(hmac[0]).toMatch(/\/field_worker_login\/field_worker_login_index_backfill:n=3$/);
  });

  it('idempotent: a second run decrypts nothing and inserts nothing', async () => {
    const pid = freshPariwar();
    await legacyWorker(pid, '+919800000011');
    await backfillPariwarLoginIndex({ pool, encryption: enc }, pid);
    const again = await backfillPariwarLoginIndex({ pool, encryption: enc }, pid);
    expect(again).toEqual({ pariwarId: pid, missing: 0, inserted: 0, unreadable: [] });
    expect(await auditLines(pid, FIELD_WORKER_LOGIN_INDEX_BACKFILL_AUDIT_ACTION)).toHaveLength(1);
  });

  it('pages by worker id (batch size 2 over five workers) and reports an unreadable mobile by id without hashing it', async () => {
    const pid = freshPariwar();
    const good = await Promise.all(['+919800000021', '+919800000022', '+919800000023', '+919800000024'].map((m) => legacyWorker(pid, m)));
    const bad = await legacyWorker(pid, '+919800000025', { mobileCiphertext: 'enc:v1:not-a-real-envelope' });
    const r = await backfillPariwarLoginIndex({ pool, encryption: enc, batchSize: 2 }, pid);
    expect(r.missing).toBe(5);
    expect(r.inserted).toBe(4);
    expect(r.unreadable).toEqual([bad]);
    const { rows } = await pool.query<{ field_worker_id: string }>('SELECT field_worker_id FROM field_worker_login_index WHERE pariwar_id = $1', [pid]);
    expect(rows.map((x) => x.field_worker_id).sort()).toEqual([...good].sort());
    expect(await countWorkersWithoutLoginIndex(pool, [pid])).toBe(1);
  });

  it('refuses to run without the KMS audit hook', async () => {
    const bare = buildJobsEncryptionDeps('field-worker-login-index-backfill-pepper');
    expect(() => assertKmsAuditHookInstalled(bare)).toThrow(/KMS audit hook is not installed/);
    await expect(backfillPariwarLoginIndex({ pool, encryption: bare }, freshPariwar())).rejects.toThrow(/KMS audit hook is not installed/);
  });
});
