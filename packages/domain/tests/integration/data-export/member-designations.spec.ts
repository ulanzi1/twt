// Story 3.20 (Task 8; AC9; Decision `2026-12-24-632` DL6 A / DL5 A) — the data export's `designations`, live. Per-test ROLLBACK, a fresh
// random Pariwar per test.
//   · the member's designations, OLDEST first, each with when it was recorded; an erased value is `null` (the row kept); another member's
//     rows and another Pariwar's are never read;
//   · the JOBS-LOGIN leg (TR34's shape, `partner-offer-interests.spec.ts`): the export's OWN read, `readMemberDesignations`, on a role shaped
//     as the production jobs login (BYPASSRLS, `IN ROLE twt_app, twt_service`): it reads; with the SELECT revoked from BOTH roles it is
//     42501 (the read touches `member_designations`); revoked from `twt_app` ONLY it still reads — 0248's `twt_service` GRANT is
//     load-bearing. ⚠ Roster Row 26 (the production jobs login's posture) is OPEN — this proves the GRANT, ⛔ production.
import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { readMemberDesignations } from '../../../src/data-export/assemble.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';

type Client = ReturnType<typeof getTx>['client'];

/** The SQLSTATE of a refusal, whether the driver or drizzle's query wrapper raised it. */
const sqlState = (e: unknown): string | undefined => {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code ?? err.cause?.code;
};

async function member(client: Client, p: string): Promise<string> {
  const id = randomUUID();
  await client.query(`INSERT INTO members (member_id, pariwar_id, state, state_event_version) VALUES ($1, $2, 'active', 1)`, [id, p]);
  return id;
}

async function put(client: Client, p: string, m: string, text: string, at: string): Promise<void> {
  await client.query(`INSERT INTO member_designations (member_id, pariwar_id, designation, created_at) VALUES ($1, $2, $3, $4::timestamptz)`, [
    m,
    p,
    text,
    at,
  ]);
}

/** A member with three designations (the oldest erased), a second member and another Pariwar's member with their own (as the superuser). */
async function world(client: Client) {
  const p = randomUUID();
  const other = randomUUID();
  const m = await member(client, p);
  const neighbour = await member(client, p);
  const foreign = await member(client, other);
  await put(client, p, m, 'सहायक अध्यापक', '2026-01-10T05:00:00Z');
  await put(client, p, m, 'प्रधानाध्यापक', '2026-06-10T05:00:00Z');
  await put(client, p, m, 'वरिष्ठ लिपिक', '2026-09-10T05:00:00Z');
  await client.query(`UPDATE member_designations SET designation = NULL WHERE member_id = $1 AND created_at = '2026-01-10T05:00:00Z'`, [m]);
  await put(client, p, neighbour, 'NEIGHBOUR', '2026-03-01T05:00:00Z');
  await put(client, other, foreign, 'FOREIGN', '2026-03-01T05:00:00Z');
  return { p: toPariwarId(p), m: toMemberId(m), neighbour: toMemberId(neighbour), foreign: toMemberId(foreign) };
}

const EXPECTED = [
  { designation: null, recordedAt: '2026-01-10T05:00:00.000Z' },
  { designation: 'प्रधानाध्यापक', recordedAt: '2026-06-10T05:00:00.000Z' },
  { designation: 'वरिष्ठ लिपिक', recordedAt: '2026-09-10T05:00:00.000Z' },
];

describe.skipIf(!hasDatabase)("Story 3.20 — the export's designations (AC9; DL6 A)", () => {
  setupLiveDb();

  it('every designation, OLDEST first, with when; an erased one is null (the row kept); ⛔ another member’s, ⛔ another Pariwar’s', async () => {
    const { client, tx } = getTx();
    const w = await world(client);
    expect(await readMemberDesignations(tx, { pariwarId: w.p, memberId: w.m })).toEqual(EXPECTED);
    // The foreign member's id under THIS Pariwar reads nothing (the explicit `pariwar_id` predicate — the superuser bypasses RLS).
    expect(await readMemberDesignations(tx, { pariwarId: w.p, memberId: w.foreign })).toEqual([]);
    expect((await readMemberDesignations(tx, { pariwarId: w.p, memberId: w.neighbour })).map((d) => d.designation)).toEqual(['NEIGHBOUR']);
  });

  it('the JOBS-LOGIN leg: it reads as twt_app + twt_service; SELECT revoked from BOTH ⇒ 42501; revoked from twt_app ONLY ⇒ it still reads (the twt_service GRANT is load-bearing)', async () => {
    const { client, tx } = getTx();
    const w = await world(client);
    const login = `twt_service_login_spec_${randomUUID().replaceAll('-', '')}`;
    await client.query(`CREATE ROLE ${login} NOLOGIN BYPASSRLS IN ROLE twt_app, twt_service`);
    const input = { pariwarId: w.p, memberId: w.m };

    await client.query(`SET LOCAL ROLE ${login}`);
    expect(await readMemberDesignations(tx, input)).toEqual(EXPECTED);
    await client.query('RESET ROLE');

    await client.query('SAVEPOINT both_gone');
    await client.query('REVOKE SELECT ON member_designations FROM twt_service, twt_app');
    await client.query(`SET LOCAL ROLE ${login}`);
    let refused: unknown;
    try {
      await readMemberDesignations(tx, input);
    } catch (e) {
      refused = e;
    }
    expect(sqlState(refused)).toBe('42501');
    await client.query('ROLLBACK TO SAVEPOINT both_gone');
    await client.query('RESET ROLE');

    await client.query('SAVEPOINT app_gone');
    await client.query('REVOKE SELECT ON member_designations FROM twt_app');
    await client.query(`SET LOCAL ROLE ${login}`);
    expect(await readMemberDesignations(tx, input)).toEqual(EXPECTED);
    await client.query('ROLLBACK TO SAVEPOINT app_gone');
    await client.query('RESET ROLE');
  });
});
