// Story 13.7 (Task 2, Task 7; AC5, AC9; Decision `2026-12-25-640` QE5 A / QE9 A / QE11 A) — a member's ONE invite code, live.
// `findOrCreateInviteLink` runs as `twt_app` in the member's scope, as the route calls it. Members reach their state through REAL event
// sequences on their own stream (the gate reads the replay).
//   · first use / every later use: one row, the same code; the code's form;
//   · every `null` reason writes ⛔ a row: not joined (both states, and ⛔ event at all), withdrawn, anonymized, removed, death reported;
//   · suspended, lapsed and in lock-in: a link; a report that stands hides an EXISTING link, a finding of innocence brings the SAME one back;
//   · erased: the row stays with ⛔ code, and a later call gives `null`, ⛔ a new code; the export shows the code, then `null`;
//   · a code collision draws another, bounded; ⛔ an error's message holds the code;
//   · another Pariwar's scope makes ⛔ link for this member;
//   · RACES (own-committing): two first uses at once ⇒ one row, one code; a first use WAITS behind an erasure's keys and then makes ⛔ code.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { assembleMemberExport, readMemberInviteLink } from '../../../src/data-export/assemble.js';
import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import { claimId as toClaimId, memberId as toMemberId, pariwarId as toPariwarId, type MemberId } from '../../../src/ids/index.js';
import { anonymizeMember } from '../../../src/member/anonymize.js';
import { findOrCreateInviteLink, INVITE_LINK_CODE_ATTEMPTS } from '../../../src/member/invite-link.js';
import { acquireErasureLocks } from '../../../src/member/rtbf-legality.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, PARIWAR_A, PARIWAR_B, seedClaim, seedEvent, seedMember } from '../_helpers.js';

type Client = ReturnType<typeof getTx>['client'];
type Tx = ReturnType<typeof getTx>['tx'];

const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
const enc = { kms, kekRef: { resourceName: 'fake:invite-13-7-kek' } };
const CODE_FORM = /^[0-9A-Za-z]{12}$/;

const JOINED = ['member.signup_initiated', 'member.kyc_completed', 'member.vyawastha_shulk_paid'] as const; // → lock-in
const PATHS = {
  'no event at all': [],
  'pending-kyc': JOINED.slice(0, 1),
  'pending-fee': JOINED.slice(0, 2),
  'lock-in': JOINED,
  active: [...JOINED, 'member.lock_in_expired'],
  'lapsed-unpaid': [...JOINED, 'member.lock_in_expired', 'member.grace_entered', 'member.grace_expired'],
  suspended: [...JOINED, 'member.lock_in_expired', 'member.moderation.suspended'],
  removed: [...JOINED, 'member.lock_in_expired', 'member.moderation.suspended', 'member.moderation.terminated'],
  withdrawn: [...JOINED, 'member.lock_in_expired', 'member.withdrawal_completed'],
  anonymized: [...JOINED, 'member.lock_in_expired', 'member.withdrawal_completed', 'member.rtbf_anonymized'],
} as const satisfies Record<string, readonly string[]>;

const payloadOf = (eventType: string): unknown =>
  eventType === 'member.lock_in_expired' ? { kyc_verified: true } : eventType.includes('moderation') ? { reason_code: 'conduct', actor: 'trustee' } : {};

async function memberAt(tx: Tx, path: keyof typeof PATHS): Promise<MemberId> {
  const mid = toMemberId(await seedMember(tx, PARIWAR_A));
  for (const [i, eventType] of PATHS[path].entries()) await seedEvent(tx, PARIWAR_A, { streamId: mid, eventType, payload: payloadOf(eventType), eventVersion: i + 1 });
  return mid;
}

const rowsOf = async (client: Pick<pg.PoolClient, 'query'>, m: string) =>
  (await client.query<{ link_code: string | null }>('SELECT link_code FROM member_invite_links WHERE member_id = $1', [m])).rows;
const call = (client: Client, m: MemberId, opts?: Parameters<typeof findOrCreateInviteLink>[2]) => findOrCreateInviteLink(client, { pariwarId: PARIWAR_A, memberId: m }, opts);

describe.skipIf(!hasDatabase)('Story 13.7 — findOrCreateInviteLink', { timeout: 20000 }, () => {
  setupLiveDb();

  it.each(['lock-in', 'active', 'lapsed-unpaid', 'suspended'] as const)('%s: the first use makes ONE row; every later use gives the same code', async (path) => {
    const { client, tx } = getTx();
    const m = await memberAt(tx, path);
    await enterAppScope(client, PARIWAR_A);
    const first = await call(client, m);
    expect(first).toEqual({ code: expect.stringMatching(CODE_FORM), created: true });
    expect(await call(client, m)).toEqual({ code: first!.code, created: false });
    expect(await rowsOf(client, m)).toEqual([{ link_code: first!.code }]);
  });

  it.each(['no event at all', 'pending-kyc', 'pending-fee', 'withdrawn', 'anonymized', 'removed'] as const)('%s: ⛔ link, ⛔ a row written', async (path) => {
    const { client, tx } = getTx();
    const m = await memberAt(tx, path);
    await enterAppScope(client, PARIWAR_A);
    expect(await call(client, m)).toBeNull();
    expect(await rowsOf(client, m)).toEqual([]);
  });

  it('a member who had a link and is then REMOVED: ⛔ link; the row and its code stay as they were', async () => {
    const { client, tx } = getTx();
    const m = await memberAt(tx, 'active');
    await enterAppScope(client, PARIWAR_A);
    const { code } = (await call(client, m))!;
    await client.query('RESET ROLE');
    for (const [i, eventType] of ['member.moderation.suspended', 'member.moderation.terminated'].entries())
      await seedEvent(tx, PARIWAR_A, { streamId: m, eventType, payload: payloadOf(eventType), eventVersion: PATHS.active.length + 1 + i });
    await enterAppScope(client, PARIWAR_A);
    expect(await call(client, m)).toBeNull();
    expect(await rowsOf(client, m)).toEqual([{ link_code: code }]);
  });

  it('QE11 A — a standing death report: ⛔ first link, ⛔ row; an EXISTING link is withheld, and a finding of innocence brings the SAME one back', async () => {
    const { client, tx } = getTx();
    const [fresh, had] = [await memberAt(tx, 'active'), await memberAt(tx, 'active')];
    await enterAppScope(client, PARIWAR_A);
    const { code } = (await call(client, had))!;
    await client.query('RESET ROLE');
    await seedClaim(tx, PARIWAR_A, { deceasedMemberId: fresh });
    const claim = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: had, currentState: 'denied' });
    await enterAppScope(client, PARIWAR_A);
    expect(await call(client, fresh)).toBeNull();
    expect(await rowsOf(client, fresh)).toEqual([]);
    expect(await call(client, had)).toBeNull();
    await client.query('RESET ROLE');
    await tx.insert(schema.claimNomineeFindings).values({
      findingId: randomUUID() as never,
      claimCaseId: toClaimId(claim),
      pariwarId: PARIWAR_A,
      kind: 'member_found_innocent',
      rank: null,
      recordedByActorId: 'investigator',
      recordedByDisplay: 'Investigator',
    });
    await enterAppScope(client, PARIWAR_A);
    expect(await call(client, had)).toEqual({ code, created: false });
  });

  it('AC9 — erased: the export shows the code, then `null`; the row stays; a second erasure runs; a later call gives ⛔ new code — even were the member active', async () => {
    const { client, tx } = getTx();
    const [m, other, never] = [await memberAt(tx, 'active'), await memberAt(tx, 'active'), await memberAt(tx, 'active')];
    await enterAppScope(client, PARIWAR_A);
    const { code } = (await call(client, m))!;
    const theirs = (await call(client, other))!.code;
    const exported = async (who: MemberId) => {
      const sections = await assembleMemberExport(tx, enc, { exportId: randomUUID(), memberId: who, pariwarId: PARIWAR_A, now: new Date() } as never);
      return (sections['profile.json'] as { inviteLink: unknown }).inviteLink;
    };
    expect(await exported(m)).toEqual({ code, createdAt: expect.any(String) });
    expect(await exported(never)).toBeNull();
    await anonymizeMember(tx, enc, { memberId: m, pariwarId: PARIWAR_A });
    await anonymizeMember(tx, enc, { memberId: m, pariwarId: PARIWAR_A });
    expect(await rowsOf(client, m)).toEqual([{ link_code: null }]);
    expect(await rowsOf(client, other)).toEqual([{ link_code: theirs }]);
    expect(await exported(m)).toEqual({ code: null, createdAt: expect.any(String) });
    // The stream still replays to `active` here, so ONLY the erased row answers — ⛔ the state gate.
    expect(await call(client, m)).toBeNull();
    expect(await rowsOf(client, m)).toEqual([{ link_code: null }]);
  });

  it('a code another member holds: another is drawn, bounded; the transaction stays usable; ⛔ the code in the error', async () => {
    const { client, tx } = getTx();
    const [holder, m, unlucky] = [await memberAt(tx, 'active'), await memberAt(tx, 'active'), await memberAt(tx, 'active')];
    await enterAppScope(client, PARIWAR_A);
    const taken = (await call(client, holder))!.code;
    const free = randomUUID().replaceAll('-', '').slice(0, 12);
    const draws = [taken, taken, free];
    expect(await call(client, m, { generateCode: () => draws.shift()! })).toEqual({ code: free, created: true });
    let tries = 0;
    const err = await call(client, unlucky, { generateCode: () => ((tries += 1), taken) }).catch((e: unknown) => e as Error);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toMatch(/no free code after the bounded attempts/);
    expect((err as Error).message).not.toContain(taken);
    expect(tries).toBe(INVITE_LINK_CODE_ATTEMPTS);
    expect(await rowsOf(client, unlucky)).toEqual([]);
    // CONTROL: the same member, the same transaction, a free draw — it works.
    expect((await call(client, unlucky))?.created).toBe(true);
  });

  it('⛔ cross-tenant: in another Pariwar’s scope the member has ⛔ stream and ⛔ link is made', async () => {
    const { client, tx } = getTx();
    const m = await memberAt(tx, 'active');
    await enterAppScope(client, PARIWAR_B);
    expect(await findOrCreateInviteLink(client, { pariwarId: PARIWAR_B, memberId: m })).toBeNull();
    await client.query('RESET ROLE');
    expect(await rowsOf(client, m)).toEqual([]);
  });

  it('the JOBS-LOGIN leg: `readMemberInviteLink` as twt_app + twt_service; SELECT revoked from BOTH ⇒ 42501; from twt_app ONLY ⇒ it still reads', async () => {
    const { client, tx } = getTx();
    const m = await memberAt(tx, 'active');
    await enterAppScope(client, PARIWAR_A);
    const { code } = (await call(client, m))!;
    await client.query('RESET ROLE');
    const login = `twt_service_login_spec_${randomUUID().replaceAll('-', '')}`;
    await client.query(`CREATE ROLE ${login} NOLOGIN BYPASSRLS IN ROLE twt_app, twt_service`);
    const readAs = async (revokeFrom: string): Promise<unknown> => {
      await client.query('SAVEPOINT revoked');
      await client.query(`REVOKE SELECT ON member_invite_links FROM ${revokeFrom}`);
      await client.query(`SET LOCAL ROLE ${login}`);
      try {
        return await readMemberInviteLink(tx, { pariwarId: PARIWAR_A, memberId: m });
      } catch (e) {
        const err = e as { code?: string; cause?: { code?: string } };
        return err.code ?? err.cause?.code;
      } finally {
        await client.query('ROLLBACK TO SAVEPOINT revoked');
        await client.query('RESET ROLE');
      }
    };
    expect(await readAs('twt_service, twt_app')).toBe('42501');
    expect(await readAs('twt_app')).toEqual({ code, createdAt: expect.any(String) });
  });
});

describe.skipIf(!hasDatabase)('Story 13.7 — the first use, own-committing races', { timeout: 20000 }, () => {
  const PARIWAR = toPariwarId(randomUUID()); // a fresh tenant — committed rows never pollute PARIWAR_A
  const created: string[] = [];
  let pool: pg.Pool;

  beforeAll(() => {
    pool = new pg.Pool({ connectionString: process.env['DATABASE_URL'], max: 6 });
  });
  afterAll(async () => {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query("SET LOCAL session_replication_role = 'replica'"); // test-only purge of append-only rows
      for (const table of ['member_invite_links', 'members']) await client.query(`DELETE FROM ${table} WHERE member_id = ANY($1::uuid[])`, [created]);
      await client.query('DELETE FROM events_log WHERE stream_id = ANY($1::uuid[])', [created]);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK').catch(() => undefined);
      console.error('[invite-link.spec] cleanup:', (e as Error).message);
    } finally {
      client.release();
    }
    await pool.end();
  });

  async function activeMember(): Promise<MemberId> {
    const client = await pool.connect();
    try {
      const db = bindScopedDb(client);
      const mid = toMemberId(await seedMember(db, PARIWAR));
      created.push(mid);
      for (const [i, eventType] of PATHS.active.entries()) await seedEvent(db, PARIWAR, { streamId: mid, eventType, payload: payloadOf(eventType), eventVersion: i + 1 });
      return mid;
    } finally {
      client.release();
    }
  }
  async function begin(): Promise<pg.PoolClient> {
    const client = await pool.connect();
    await client.query('BEGIN');
    await client.query('SET LOCAL ROLE twt_app');
    await setPariwarScope(client, PARIWAR);
    return client;
  }
  async function end(client: pg.PoolClient, how: 'COMMIT' | 'ROLLBACK'): Promise<void> {
    try {
      await client.query(how);
    } finally {
      client.release();
    }
  }
  /** The backend pid — ⛔ a query: one on a client whose own query is waiting would queue behind it. */
  const pidOf = (client: pg.PoolClient): number => Number((client as unknown as { processID: number }).processID);
  async function blockedBy(waiter: number, holder: number): Promise<boolean> {
    for (const deadline = Date.now() + 5000; Date.now() < deadline; await new Promise((r) => setTimeout(r, 25))) {
      const r = await pool.query<{ blockers: number[] }>('SELECT pg_blocking_pids($1) AS blockers', [waiter]);
      if ((r.rows[0]?.blockers ?? []).map(Number).includes(holder)) return true;
    }
    return false;
  }

  it('two first uses at once: the second WAITS for the first, then both hold the SAME code; ONE row', async () => {
    const m = await activeMember();
    const [a, b] = [await begin(), await begin()];
    const first = await findOrCreateInviteLink(a, { pariwarId: PARIWAR, memberId: m });
    const second = findOrCreateInviteLink(b, { pariwarId: PARIWAR, memberId: m });
    second.catch(() => undefined);
    const waited = await blockedBy(pidOf(b), pidOf(a));
    await end(a, 'COMMIT');
    const got = await second;
    await end(b, 'COMMIT');
    expect(waited).toBe(true);
    expect(first?.created).toBe(true);
    expect(got).toEqual({ code: first!.code, created: false });
    expect(await rowsOf(pool as unknown as pg.PoolClient, m)).toEqual([{ link_code: first!.code }]);
  });

  it('an erasure holding its keys: a first use WAITS, reads the member erased, and makes ⛔ code', async () => {
    const m = await activeMember();
    const [eraser, inviter] = [await begin(), await begin()];
    await acquireErasureLocks(eraser, PARIWAR, m);
    const pending = findOrCreateInviteLink(inviter, { pariwarId: PARIWAR, memberId: m });
    pending.catch(() => undefined);
    const waited = await blockedBy(pidOf(inviter), pidOf(eraser));
    const db = bindScopedDb(eraser);
    for (const [i, eventType] of ['member.withdrawal_completed', 'member.rtbf_anonymized'].entries())
      await seedEvent(db, PARIWAR, { streamId: m, eventType, eventVersion: PATHS.active.length + 1 + i });
    await end(eraser, 'COMMIT');
    const got = await pending;
    await end(inviter, 'COMMIT');
    expect(waited).toBe(true);
    expect(got).toBeNull();
    expect(await rowsOf(pool as unknown as pg.PoolClient, m)).toEqual([]);
  });
});
