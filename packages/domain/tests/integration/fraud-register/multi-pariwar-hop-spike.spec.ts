// Story 6.22d, Task 1.2 — the DL5 SPIKE (DL5 A, author-commit `-622`): ONE transaction, as `twt_app` (⛔ superuser — TR5),
// that writes in Pariwar A and then RE-SCOPES (`SET LOCAL app.pariwar_id`) to Pariwar B and writes B's rows there. No
// production path has set the scope twice in one transaction (G6) — this proves the imposing / lifting act's shape before any
// writer depends on it. ⇒ RED here = stop and take DL5 B with BigDev.
//
// What it proves (DL5 A's list):
//   (1) after a write in A, the REAL termination writer (`moderateMember` — suspend, then terminate one ms later on the
//       immediate route) writes in B: `events_log`, `members` (the 0018 projector guard), `member_moderation_actions`,
//       `member_moderation_grounds`, and whatever the projector's triggers touch (the 0036 validity-cache trigger,
//       `member_search_projection`);
//   (2) after the hop, A's rows are REFUSED (invisible) — the hop really moved the scope;
//   (3) B's scope reads A's ban and its chain through 0241's read policy once a key names B — and ⛔ before;
//   (4) B's `role_grants` read works during the hop (the AC10 recipient read's table) — a SEEDED Pariwar Admin is read back — and the outbox
//       row for it is INSERTED during the hop (`recordFraudBanPariwarAdminEmails`, DL5 A's "and the new outbox insert"; CR2-P16 / T5);
//   (5) the hop back to A sees A's rows again and ⛔ B's.
//
// Live DB only; one rolled-back transaction.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { setPariwarScope } from '../../../src/db.js';
import { recordFraudBanPariwarAdminEmails } from '../../../src/fraud-register/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId } from '../../../src/ids/index.js';
import { moderateMember } from '../../../src/member/moderation/write.js';
import * as schema from '../../../src/schema/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, PARIWAR_B, enterAppScope, seedClaim, seedMember, seedOpenMemberStream } from '../_helpers.js';

const CT = 'enc:v1:spike';
const ESC_INADEQUACY = 'enc:v1:inadequacy';
const ESC_PROPORTIONALITY = 'enc:v1:proportionality';
const IMMEDIATE = 'enc:v1:immediate';

describe.skipIf(!hasDatabase)('DL5 spike — one transaction re-scoped across two Pariwars, as twt_app', { timeout: 30000 }, () => {
  setupLiveDb();

  it('writes in A, hops to B and terminates there through moderateMember, then reads per scope as 0241 says', async () => {
    const { tx, client } = getTx();

    // ── Seed as the superuser: a guilty finding in A, and the same person's membership in B (its own stream). ──
    const memberA = await seedMember(tx, PARIWAR_A, { state: 'lock-in' });
    await seedOpenMemberStream(tx, PARIWAR_A, memberA);
    const memberB = await seedMember(tx, PARIWAR_B, { state: 'lock-in' });
    await seedOpenMemberStream(tx, PARIWAR_B, memberB);
    const claimCaseId = await seedClaim(tx, PARIWAR_A, { deceasedMemberId: memberA, currentState: 'closed' });
    const findingId = randomUUID();
    await tx.insert(schema.claimNomineeFindings).values({
      findingId: findingId as never,
      claimCaseId: claimCaseId as never,
      pariwarId: PARIWAR_A,
      kind: 'member_found_guilty',
      rank: null,
      recordedByActorId: randomUUID(),
      recordedByDisplay: 'Spike District Admin',
    });
    const actorId = randomUUID();
    // B's Pariwar Admin (the AC10 recipient): an active user with a login and a grant AT B (`scope_value = B`).
    const adminB = randomUUID();
    await client.query(`INSERT INTO users (id, identity_type, status) VALUES ($1, 'admin', 'active')`, [adminB]);
    await client.query(`INSERT INTO admin_credentials (user_id, email_ciphertext, email_blind_index, password_hash) VALUES ($1, 'enc:v1:x', $2, 'hash')`, [adminB, `bidx-spike-${adminB}`]);
    await client.query(`INSERT INTO role_grants (user_id, pariwar_id, role, scope_dimension, scope_value) VALUES ($1, $2, 'pariwar_admin', 'pariwar', $3)`, [adminB, PARIWAR_B, PARIWAR_B]);

    // ── As twt_app, scope A: the ban, its referred + imposed steps, its keys. ──
    await enterAppScope(client, PARIWAR_A);
    const banId = randomUUID();
    await client.query(
      `INSERT INTO fraud_register_bans (ban_id, pariwar_id, subject_kind, subject_member_id, subject_mobile_blind_index, finding_id, claim_case_id)
       VALUES ($1, $2, 'member', $3, 'blind-spike', $4, $5)`,
      [banId, PARIWAR_A, memberA, findingId, claimCaseId],
    );
    for (const step of ['referred', 'imposed']) {
      await client.query(
        `INSERT INTO fraud_register_ban_steps (step_id, ban_id, pariwar_id, step, rationale_ciphertext, actor_id, actor_display)
         VALUES ($1, $2, $3, $4, $5, $6, 'Spike Actor')`,
        [randomUUID(), banId, PARIWAR_A, step, CT, actorId],
      );
    }

    // (3, before) — B cannot see A's ban until a key names B. Hop to B and look.
    await setPariwarScope(client, PARIWAR_B);
    const beforeKey = await client.query('SELECT ban_id FROM fraud_register_bans WHERE ban_id = $1', [banId]);
    expect(beforeKey.rows).toEqual([]);

    // Back to A for the keys (written in the origin scope — the insert policy).
    await setPariwarScope(client, PARIWAR_A);
    await client.query(
      `INSERT INTO fraud_register_ban_keys (ban_id, ban_pariwar_id, key_kind, key_value, key_pariwar_id)
       VALUES ($1, $2, 'member_id', $3, $2), ($1, $2, 'member_id', $4, $5), ($1, $2, 'mobile_flag', 'blind-spike', NULL)`,
      [banId, PARIWAR_A, memberA, memberB, PARIWAR_B],
    );
    const aSeesOwnMember = await client.query('SELECT member_id FROM members WHERE member_id = $1', [memberA]);
    expect(aSeesOwnMember.rows).toHaveLength(1);

    // ── (1) HOP to B and terminate B's membership with the real writer: suspend at now, terminate at now + 1 ms. ──
    await setPariwarScope(client, PARIWAR_B);
    const now = new Date();
    const suspended = await moderateMember(client, {
      memberId: toMemberId(memberB),
      pariwarId: toPariwarId(PARIWAR_B),
      action: 'suspend',
      reasonCode: 'r14-forgery',
      decisionNoteCiphertext: CT,
      actorId,
      actorDisplay: 'Spike Trustee',
      now,
    });
    const terminated = await moderateMember(client, {
      memberId: toMemberId(memberB),
      pariwarId: toPariwarId(PARIWAR_B),
      action: 'terminate',
      reasonCode: 'r14-forgery',
      decisionNoteCiphertext: CT,
      escalationInadequacyCiphertext: ESC_INADEQUACY,
      escalationProportionalityCiphertext: ESC_PROPORTIONALITY,
      immediateTerminationReasonCiphertext: IMMEDIATE,
      actorId,
      actorDisplay: 'Spike Trustee',
      now: new Date(now.getTime() + 1),
      rejoinPermittedAt: new Date(now.getTime() + 365 * 24 * 3600 * 1000),
    });
    expect(suspended.toStatus).toBe('suspended');
    expect(terminated.toStatus).toBe('terminated');
    expect(terminated.actedAt.getTime()).toBeGreaterThan(suspended.actedAt.getTime());

    const bEvents = await client.query<{ event_type: string }>(
      `SELECT event_type FROM events_log WHERE stream_id = $1 ORDER BY event_version`,
      [memberB],
    );
    expect(bEvents.rows.map((r) => r.event_type).slice(-2)).toEqual(['member.moderation.suspended', 'member.moderation.terminated']);
    const bActions = await client.query(`SELECT action FROM member_moderation_actions WHERE member_id = $1 ORDER BY acted_at`, [memberB]);
    expect(bActions.rows.map((r: { action: string }) => r.action)).toEqual(['suspend', 'terminate']);
    const bGrounds = await client.query(`SELECT 1 FROM member_moderation_grounds WHERE member_id = $1`, [memberB]);
    expect(bGrounds.rows).toHaveLength(2);

    // (2) — after the hop, A's rows are invisible: A's member, A's moderation-free stream, A's claim.
    expect((await client.query('SELECT 1 FROM members WHERE member_id = $1', [memberA])).rows).toEqual([]);
    expect((await client.query('SELECT 1 FROM events_log WHERE stream_id = $1', [memberA])).rows).toEqual([]);
    expect((await client.query('SELECT 1 FROM claims WHERE claim_case_id = $1', [claimCaseId])).rows).toEqual([]);

    // (3, after) — B reads A's ban and its whole chain through the key that names B; the keys it sees are only its own
    // and the origin's are hidden (the key read policy is per row: `key_pariwar_id = B`).
    expect((await client.query('SELECT ban_id FROM fraud_register_bans WHERE ban_id = $1', [banId])).rows).toHaveLength(1);
    const chain = await client.query<{ step: string }>(
      'SELECT step FROM fraud_register_ban_steps WHERE ban_id = $1 ORDER BY created_at',
      [banId],
    );
    expect(chain.rows.map((r) => r.step)).toEqual(['referred', 'imposed']);
    const keysInB = await client.query<{ key_value: string }>('SELECT key_value FROM fraud_register_ban_keys WHERE ban_id = $1', [banId]);
    expect(keysInB.rows.map((r) => r.key_value)).toEqual([memberB]);
    // ⛔ B writes into A's ban: the insert policies refuse a step in B's scope.
    await client.query('SAVEPOINT refused');
    const refused = await client
      .query(
        `INSERT INTO fraud_register_ban_steps (step_id, ban_id, pariwar_id, step, rationale_ciphertext, actor_id, actor_display)
         VALUES ($1, $2, $3, 'lifted', $4, $5, 'Spike Actor')`,
        [randomUUID(), banId, PARIWAR_A, CT, actorId],
      )
      .then(
        () => undefined,
        (e: unknown) => e as { code?: string },
      );
    await client.query('ROLLBACK TO SAVEPOINT refused');
    expect(refused?.code).toBe('42501');

    // (4) — B's role_grants read works during the hop (the AC10 recipient read's table).
    const grants = await client.query<{ user_id: string }>(
      `SELECT user_id FROM role_grants WHERE scope_dimension = 'pariwar' AND scope_value = $1 AND role = 'pariwar_admin'`,
      [PARIWAR_B],
    );
    expect(grants.rows.map((r) => r.user_id)).toEqual([adminB]); // ⛔ `Array.isArray` — the seeded admin is READ BACK
    // …and the outbox insert the AC10 hop makes: one `due` row for that admin, written in B's scope while A's rows are invisible.
    expect(await recordFraudBanPariwarAdminEmails(client, { banId: banId as never, pariwarId: PARIWAR_B as never })).toEqual({ rows: 1, noTarget: false });
    const outbox = await client.query<{ pariwar_id: string; recipient_user_id: string; outcome: string }>(
      'SELECT pariwar_id, recipient_user_id, outcome FROM fraud_ban_pariwar_admin_emails WHERE ban_id = $1',
      [banId],
    );
    expect(outbox.rows).toEqual([{ pariwar_id: PARIWAR_B, recipient_user_id: adminB, outcome: 'due' }]);

    // (5) — hop back to A: A's rows again, ⛔ B's.
    await setPariwarScope(client, PARIWAR_A);
    expect((await client.query('SELECT 1 FROM members WHERE member_id = $1', [memberA])).rows).toHaveLength(1);
    expect((await client.query('SELECT 1 FROM member_moderation_actions WHERE member_id = $1', [memberB])).rows).toEqual([]);
    expect((await client.query('SELECT key_value FROM fraud_register_ban_keys WHERE ban_id = $1', [banId])).rows).toHaveLength(3);
  });
});
