// Story 6.39c — true two-connection races (own-committing): two trustees on one case ⇒ ONE decision (AC6); two claims of ONE death decided at once ⇒ the second sees
// the first (DL5: one answer per lapse); the lock order (the death's intake key FIRST, so a new claim for the death and a decision wait for each other). Each waits on a
// REAL lock (`pg_stat_activity`), ⛔ a sleep.
//
// ⚠ OWN-COMMITTING: a FRESH random Pariwar per test; cleanup table by table in replica mode — fixture cleanup ONLY.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  type DecideLapseExceptionInput,
  adjudicateClaim,
  decideLapseException,
  initiateAppeal,
  intakeAdvisoryLockKey,
  prepareAppealCiphertext,
} from '../../../src/claim/index.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { claimId as toClaimId, claimLapseExceptionId, pariwarId as toPariwarId, type ClaimId, type PariwarId } from '../../../src/ids/index.js';
import { driveClaimTo, enterAppScope, seedAcceptedDeathCertificate, seedMembershipCheck, seedNomineeNameCheck, seedRoleGrant } from '../_helpers.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const TIMEOUT = 60_000;
const DA = 'b3b3b3b3-0000-4000-8000-00000000d201';
const FAMILY = 'b3b3b3b3-0000-4000-8000-00000000d202';

describe.skipIf(!DATABASE_URL)('Story 6.39c — races (two connections, own-committing)', () => {
  let pool: pg.Pool;
  const pariwars: string[] = [];
  beforeAll(() => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6, ssl: false, connectionTimeoutMillis: 5000 });
  });
  afterAll(async () => {
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query("SET LOCAL session_replication_role = 'replica'");
      const { rows } = await c.query<{ table_name: string }>(
        `SELECT c.table_name FROM information_schema.columns c JOIN information_schema.tables t ON t.table_schema = c.table_schema AND t.table_name = c.table_name
          WHERE c.table_schema = 'public' AND c.column_name = 'pariwar_id' AND t.table_type = 'BASE TABLE'`,
      );
      for (const { table_name } of rows) await c.query(`DELETE FROM "${table_name}" WHERE pariwar_id::text = ANY($1)`, [pariwars]);
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      console.error('[lapse-exception-concurrency.spec] cleanup:', (e as Error).message);
    } finally {
      c.release();
    }
    await pool.end();
  });

  async function openTx(pid: PariwarId) {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, pid);
    const { rows } = await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid');
    const end = (sql: 'COMMIT' | 'ROLLBACK') => async () => {
      await client.query(sql);
      client.release();
    };
    return { client, backendPid: rows[0]!.pid, commit: end('COMMIT'), rollback: end('ROLLBACK') };
  }
  async function onOwnTx<T>(pid: PariwarId, fn: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const tx = await openTx(pid);
    try {
      const out = await fn(tx.client);
      await tx.commit();
      return out;
    } catch (err) {
      await tx.rollback().catch(() => undefined);
      throw err;
    }
  }
  async function waitUntilBlocked(backendPid: number): Promise<void> {
    for (let i = 0; i < 200; i += 1) {
      const { rows } = await pool.query<{ n: number }>(`SELECT count(*)::int AS n FROM pg_stat_activity WHERE pid = $1 AND wait_event_type = 'Lock'`, [backendPid]);
      if (rows[0]!.n === 1) return;
      await new Promise((r) => setTimeout(r, 25));
    }
    throw new Error(`backend ${backendPid} never blocked on a lock`);
  }
  /** `first` holds its locks; `second` starts and is SEEN waiting; `first` commits; both outcomes come back. */
  async function race<A, B>(pid: PariwarId, first: (c: pg.PoolClient) => Promise<A>, second: (c: pg.PoolClient) => Promise<B>) {
    const a = await openTx(pid);
    const b = await openTx(pid);
    const ra = await first(a.client);
    const pending = second(b.client).then(
      (value) => ({ ok: true as const, value }),
      (error: unknown) => ({ ok: false as const, error }),
    );
    await waitUntilBlocked(b.backendPid);
    await a.commit();
    const rb = await pending;
    await (rb.ok ? b.commit() : b.rollback());
    return { first: ra, second: rb };
  }
  const why = (r: { ok: boolean; error?: unknown }) => (r.ok ? 'SUCCEEDED' : ((r.error as { reason?: string }).reason ?? String(r.error)));

  /** `claims` claims of ONE death and ONE lapse, each refused for it and appealed; two trustees. */
  async function world(claims: 1 | 2) {
    const pid = toPariwarId(randomUUID());
    pariwars.push(pid);
    const mid = randomUUID();
    const lapse = randomUUID();
    return onOwnTx(pid, async (c) => {
      await c.query('RESET ROLE');
      const db = bindScopedDb(c);
      const trustees: string[] = [];
      for (let i = 0; i < 2; i += 1) trustees.push(await seedRoleGrant(db, pid, { role: 'trustee_panel', scopeDimension: 'pariwar', scopeValue: pid }));
      await enterAppScope(c, pid);
      const cases: { cid: ClaimId; checkId: string }[] = [];
      for (let i = 0; i < claims; i += 1) {
        const cid = toClaimId(randomUUID());
        await driveClaimTo(c, pid, cid, mid, 'verifier_review');
        await seedNomineeNameCheck(c, pid, cid, { membershipCheck: 'skip', inspection: 'completed' });
        const checkId = await seedMembershipCheck(db, {
          pariwarId: pid, claimCaseId: cid, deceasedMemberId: mid, reviewId: await seedAcceptedDeathCertificate(c, { pariwarId: pid, claimCaseId: cid }),
          lapseOutcome: 'lapsed_within_90_days', graceExpiredEventId: lapse,
        });
        await adjudicateClaim(c, { claimCaseId: cid, pariwarId: pid, outcome: 'denied', reasonCode: 'lapsed_before_death', rationaleCiphertext: 'enc:v1:why', actorId: DA, actorDisplay: 'DA', actor: 'operator' });
        await initiateAppeal(c, { claimCaseId: cid, pariwarId: pid, initiatedByActor: FAMILY, initiatedOnBehalf: false, actor: 'member' });
        cases.push({ cid, checkId });
      }
      return { pid, mid, cases, trustees };
    });
  }
  type W = Awaited<ReturnType<typeof world>>;
  const decide = (c: pg.PoolClient, w: W, i: number, trustee: number, decision: 'allowed' | 'refused') =>
    decideLapseException(c, {
      exceptionId: claimLapseExceptionId(randomUUID()), claimCaseId: w.cases[i]!.cid, pariwarId: w.pid, membershipCheckId: w.cases[i]!.checkId as DecideLapseExceptionInput['membershipCheckId'],
      decision, reasonCode: decision === 'allowed' ? 'hospital_stay' : null, reasonsCiphertext: 'enc:v1:reasons', proofCiphertext: decision === 'allowed' ? 'enc:v1:proof' : null,
      familyContact: 'asked', contactNumberAvailable: true, notInvolvedConfirmed: true, appealRationaleCiphertext: prepareAppealCiphertext('enc:v1:see-the-decision'),
      actorId: w.trustees[trustee]!, actorDisplay: 'A Trustee', actor: 'trustee',
    });
  const decisions = (w: W) =>
    onOwnTx(w.pid, async (c) => (await c.query<{ d: string }>('SELECT decision::text AS d FROM claim_lapse_exceptions WHERE deceased_member_id = $1 ORDER BY decided_at', [w.mid])).rows.map((r) => r.d));

  it('⭐ AC6 — two trustees decide one case at once ⇒ ONE decision; the second hears it no longer waits', async () => {
    const w = await world(1);
    const out = await race(w.pid, (c) => decide(c, w, 0, 0, 'allowed'), (c) => decide(c, w, 0, 1, 'refused'));
    expect(out.first).toMatchObject({ decision: 'allowed', replayed: false, claimState: 'reversed' });
    expect(why(out.second)).toBe('not_waiting');
    expect(await decisions(w)).toEqual(['allowed']);
  }, TIMEOUT);

  it('⭐ DL5 — two claims of ONE death decided at once: the second waits, then sees the first "no" and cannot allow', async () => {
    const w = await world(2);
    const out = await race(w.pid, (c) => decide(c, w, 0, 0, 'refused'), (c) => decide(c, w, 1, 1, 'allowed'));
    expect(why(out.second)).toBe('refused_before');
    expect(await decisions(w)).toEqual(['refused']);
  }, TIMEOUT);

  it('the lock order — while a new claim for the death holds its intake key, a decision WAITS, and holds ⛔ claim row meanwhile', async () => {
    const w = await world(1);
    const filing = await openTx(w.pid);
    await filing.client.query('SELECT pg_advisory_xact_lock($1)', [intakeAdvisoryLockKey(w.pid, w.mid).toString()]);
    const d = await openTx(w.pid);
    const pending = decide(d.client, w, 0, 0, 'allowed').then((r) => r.claimState, (e: unknown) => String(e));
    await waitUntilBlocked(d.backendPid);
    await onOwnTx(w.pid, (c) => c.query('SELECT 1 FROM claims WHERE claim_case_id = $1 FOR UPDATE NOWAIT', [w.cases[0]!.cid]));
    await filing.commit();
    expect(await pending).toBe('reversed');
    await d.commit();
  }, TIMEOUT);
});
