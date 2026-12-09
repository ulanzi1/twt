// Story 13.3d (Task 6.1; AC9) — the number-overlap report against a live DB, own-committing:
//   · a CURRENT worker whose number is a member's is reported (ids and state only); a clean current worker is not; an ENDED worker whose
//     number is a member's is NOT read at all (only current workers are scanned);
//   · one compensating audit line per decrypt (`field_worker.number_overlap_report_mobile_decrypted`, `field_worker/<id>`), ONE KMS HMAC
//     line for the batch; NO row written except audit lines;
//   · it refuses to run without the KMS audit hook.

import { randomUUID } from 'node:crypto';

import { audit, encryption, fieldWorker, ids, rbac, withPariwarScope } from '@twt/domain';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildJobsEncryptionDeps, type JobsEncryptionDeps } from '../src/deps.js';
import { drainPool } from '../src/field-worker-login-index-backfill.js';
import { FIELD_WORKER_NUMBER_OVERLAP_AUDIT_ACTION, scanPariwarNumberOverlaps } from '../src/field-worker-number-overlap-report.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const ACTOR = randomUUID();

function randomE164(): string {
  let n = `+91${String(6 + Math.floor(Math.random() * 4))}`;
  for (let i = 0; i < 9; i++) n += Math.floor(Math.random() * 10);
  return n;
}

describe.skipIf(!hasDatabase)('Story 13.3d — the number-overlap report (live DB, own-committing)', { timeout: 60_000 }, () => {
  let pool: pg.Pool;
  let enc: JobsEncryptionDeps;
  const pariwars: string[] = [];

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
    enc = buildJobsEncryptionDeps('field-worker-number-overlap-report-pepper');
    enc.kms.auditHook = audit.createKmsAuditHook(pool);
  });

  afterAll(async () => {
    await drainPool(pool);
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      await c.query('DELETE FROM field_workers WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM member_identities WHERE pariwar_id::text = ANY($1)', [pariwars]);
      await c.query('DELETE FROM members WHERE pariwar_id::text = ANY($1)', [pariwars]);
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

  /** A worker registered through the domain command (a REAL sealed mobile), then moved to `state` as the superuser. */
  async function worker(pid: string, mobileE164: string, state: 'pending_kyc' | 'active' | 'terminated'): Promise<string> {
    const id = randomUUID();
    const mobileCiphertext = await seal(mobileE164, pid);
    const nameCiphertext = await seal('Overlap Worker', pid);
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
    if (state !== 'pending_kyc') {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        await c.query("SET LOCAL session_replication_role = 'replica'");
        await c.query(
          `UPDATE field_workers SET current_state = $2, kyc_status = 'completed', approved_by_display = 'Seed Approver',
                  state_reason_code = $3, ended_on = $4 WHERE field_worker_id = $1`,
          [id, state, state === 'terminated' ? 'left_voluntarily' : null, state === 'terminated' ? '2026-12-01' : null],
        );
        await c.query('COMMIT');
      } finally {
        c.release();
      }
    }
    return id;
  }

  async function memberOn(pid: string, mobileE164: string): Promise<void> {
    const memberId = randomUUID();
    await pool.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'withdrawn', 1)`, [memberId, pid]);
    await pool.query('INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)', [
      memberId,
      pid,
      await encryption.encryptMobile(mobileE164, enc),
      await encryption.mobileBlindIndex(mobileE164, enc),
    ]);
  }

  const auditLines = async (pid: string, action: string) =>
    (await pool.query<{ resource_locator: string }>('SELECT resource_locator FROM audit_log_entries WHERE pariwar_id = $1 AND action = $2 ORDER BY seq', [pid, action])).rows.map(
      (r) => r.resource_locator,
    );

  it('reports the current worker whose number is a member’s (another Pariwar’s, withdrawn) — not the clean one, not the ended one; audited per decrypt, ONE HMAC line; writes nothing else', async () => {
    const pid = randomUUID();
    const memberP = randomUUID();
    pariwars.push(pid, memberP);
    const both = randomE164();
    const endedBoth = randomE164();
    const overlapping = await worker(pid, both, 'active');
    const clean = await worker(pid, randomE164(), 'pending_kyc');
    await worker(pid, endedBoth, 'terminated');
    await memberOn(memberP, both);
    await memberOn(memberP, endedBoth);
    const rows = async () =>
      (await pool.query<{ n: string }>('SELECT (SELECT count(*) FROM field_workers WHERE pariwar_id = $1) + (SELECT count(*) FROM member_identities WHERE pariwar_id = $2) AS n', [pid, memberP])).rows[0]!.n;
    const before = await rows();

    const r = await scanPariwarNumberOverlaps({ pool, encryption: enc }, pid);
    expect(r).toEqual({ pariwarId: pid, scanned: 2, overlaps: [{ field_worker_id: overlapping, pariwar_id: pid, state: 'active' }], unreadable: [] });
    expect(await rows()).toBe(before);

    expect((await auditLines(pid, FIELD_WORKER_NUMBER_OVERLAP_AUDIT_ACTION)).sort()).toEqual([`field_worker/${overlapping}`, `field_worker/${clean}`].sort());
    await drainPool(pool);
    const hmac = await auditLines(pid, 'kms.compute_hmac');
    expect(hmac).toHaveLength(1);
    expect(hmac[0]).toMatch(/field_worker_number_overlap_report:n=2$/);
  });

  it('refuses to run without the KMS audit hook', async () => {
    const bare = buildJobsEncryptionDeps('field-worker-number-overlap-report-pepper');
    await expect(scanPariwarNumberOverlaps({ pool, encryption: bare }, randomUUID())).rejects.toThrow(/KMS audit hook is not installed/);
  });
});
