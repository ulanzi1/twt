// Story 3.14b (AC1; Task 1.2) — the ONE "removed" predicate (`member/moderation/removed.ts`) against the live DB.
//
// Every moderated fixture is written as LEGAL raw `events_log` rows — suspend THEN terminate (3.14 R2-P2: a lone
// `terminated` is an illegal transition the overlay folds as identity, so a fixture built that way is inert for the overlay
// and a parity leg could pass for the wrong reason). No domain harness drives the real writer (`moderateMember` needs a
// provisioned dwell policy — `write.ts`). `seedMember` writes no events, so the version is `COALESCE(max, 0) + 1`.
//
// Legs (a)–(f) and (h) assert BOTH `isMemberRemoved` AND the overlay's fold (parity). (g) asserts the Pariwar binding ONLY —
// the overlay binds `stream_id` alone and relies on RLS, which this superuser connection bypasses (as production's BYPASSRLS
// jobs login does); the predicate's Pariwar binding is stricter by design.

import { randomUUID } from 'node:crypto';

import { sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';

import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { getCurrentMemberModerationOverlay } from '../../../src/member/moderation/overlay.js';
import { isMemberRemoved, notRemovedSql } from '../../../src/member/moderation/removed.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, seedMember } from '../_helpers.js';

type Tx = ReturnType<typeof getTx>['tx'];

const SUSPENDED = 'member.moderation.suspended';
const TERMINATED = 'member.moderation.terminated';
const RESTORED = 'member.moderation.restored';

/** Append events to the member's own stream at the next versions, tagged `pariwarId` (default: the member's own Pariwar). */
async function append(tx: Tx, pariwarId: string, memberId: string, eventTypes: readonly string[]): Promise<void> {
  for (const eventType of eventTypes) {
    await tx.execute(sql`
      INSERT INTO events_log (stream_id, event_type, payload, event_version, actor_id, pariwar_id)
      SELECT ${memberId}::uuid, ${eventType}, ${JSON.stringify({ reason_code: 'conduct' })}::jsonb,
             COALESCE(max(event_version), 0) + 1, NULL, ${pariwarId}::uuid
        FROM events_log WHERE stream_id = ${memberId}::uuid`);
  }
}

async function memberWith(tx: Tx, eventTypes: readonly string[]): Promise<string> {
  const m = await seedMember(tx, PARIWAR_A, { state: 'active' });
  await append(tx, PARIWAR_A, m, eventTypes);
  return m;
}

/** BOTH readers: the predicate and the overlay's fold. */
async function read(tx: Tx, m: string): Promise<{ removed: boolean; status: string }> {
  const removed = await isMemberRemoved(tx, PARIWAR_A, toMemberId(m));
  const { status } = await getCurrentMemberModerationOverlay(tx, toMemberId(m));
  return { removed, status };
}

describe.skipIf(!hasDatabase)('Story 3.14b — the ONE "removed" predicate (live DB)', () => {
  setupLiveDb();

  it('(a) a member never moderated is NOT removed (overlay: none)', async () => {
    const { tx } = getTx();
    const m = await memberWith(tx, []);
    expect(await read(tx, m)).toEqual({ removed: false, status: 'none' });
  });

  it('(b) a SUSPENDED member is NOT removed (the ruling\'s second half; overlay: suspended)', async () => {
    const { tx } = getTx();
    const m = await memberWith(tx, [SUSPENDED]);
    expect(await read(tx, m)).toEqual({ removed: false, status: 'suspended' });
  });

  it('(c) suspended then terminated IS removed (overlay: terminated)', async () => {
    const { tx } = getTx();
    const m = await memberWith(tx, [SUSPENDED, TERMINATED]);
    expect(await read(tx, m)).toEqual({ removed: true, status: 'terminated' });
  });

  it('(d) terminated then RESTORED is NOT removed (overlay: none)', async () => {
    const { tx } = getTx();
    const m = await memberWith(tx, [SUSPENDED, TERMINATED, RESTORED]);
    expect(await read(tx, m)).toEqual({ removed: false, status: 'none' });
  });

  it('(e) restored, then suspended and terminated again, IS removed', async () => {
    const { tx } = getTx();
    const m = await memberWith(tx, [SUSPENDED, TERMINATED, RESTORED, SUSPENDED, TERMINATED]);
    expect(await read(tx, m)).toEqual({ removed: true, status: 'terminated' });
  });

  it('(f) terminated, then an appeal filed and a ground appended on the same stream, is STILL removed (the type filter)', async () => {
    const { tx } = getTx();
    const m = await memberWith(tx, [
      SUSPENDED,
      TERMINATED,
      'member.moderation.appeal-filed',
      'member.moderation.ground-appended',
    ]);
    expect(await read(tx, m)).toEqual({ removed: true, status: 'terminated' });
  });

  it('(g) the Pariwar binding — a suspend + terminate pair tagged Pariwar B does not remove the member in Pariwar A (superuser)', async () => {
    const { tx } = getTx();
    const m = await seedMember(tx, PARIWAR_A, { state: 'active' });
    await append(tx, PARIWAR_B, m, [SUSPENDED, TERMINATED]);
    // Superuser: RLS cannot hide B's events — only the predicate's own `pariwar_id` binding can make (A) false.
    expect(await isMemberRemoved(tx, PARIWAR_A, toMemberId(m))).toBe(false);
    expect(await isMemberRemoved(tx, PARIWAR_B, toMemberId(m))).toBe(true);
  });

  it('(h) another member\'s termination does not reach this member (the member binding)', async () => {
    const { tx } = getTx();
    const other = await memberWith(tx, [SUSPENDED, TERMINATED]);
    const m = await memberWith(tx, []);
    expect(await read(tx, other)).toEqual({ removed: true, status: 'terminated' });
    expect(await read(tx, m)).toEqual({ removed: false, status: 'none' });
  });

  it('the set form returns exactly the not-removed members of (a)–(e)', async () => {
    const { tx } = getTx();
    const a = await memberWith(tx, []);
    const b = await memberWith(tx, [SUSPENDED]);
    const c = await memberWith(tx, [SUSPENDED, TERMINATED]);
    const d = await memberWith(tx, [SUSPENDED, TERMINATED, RESTORED]);
    const e = await memberWith(tx, [SUSPENDED, TERMINATED, RESTORED, SUSPENDED, TERMINATED]);
    const ids = [a, b, c, d, e];
    // `PARIWAR_A` is shared across specs — restrict to this run's ids.
    const rows = await tx.execute<{ member_id: string }>(sql`
      SELECT member_id FROM members
       WHERE pariwar_id = ${toPariwarId(PARIWAR_A)}
         AND member_id = ANY(${sql.raw(`ARRAY[${ids.map((id) => `'${id}'`).join(', ')}]::uuid[]`)})
         AND ${notRemovedSql(sql`"members"."pariwar_id"`, sql`"members"."member_id"`)}`);
    expect(rows.rows.map((r) => r.member_id).sort()).toEqual([a, b, d].sort());
  });

  it('a fresh random member id with no stream is not removed', async () => {
    const { tx } = getTx();
    expect(await isMemberRemoved(tx, PARIWAR_A, toMemberId(randomUUID()))).toBe(false);
  });
});
