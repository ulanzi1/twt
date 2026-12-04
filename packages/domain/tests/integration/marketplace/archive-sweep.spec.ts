// Story 12.6 (`2026-12-04-552`; AC5; I5; 12.5 K-2 / `-483` QE22 (A)) — what an AUTOMATIC archive does to leads: nothing.
// Live DB, REAL event streams (story TR3: `archiveModule` checks the stream head, so a planted row cannot be archived).
//
// The job adds nothing to I5 beyond calling `archiveModule` (actor `system`), so this is proven HERE, where the fixtures
// live (no `apps/jobs` test imports domain test fixtures). For each automatic reason a module with a `due` handoff row is
// archived; afterwards the row equals its stream (I4), the transport's waiting pass reads `moduleWithdrawn: false` (it
// would cancel only a WITHDRAWN offer's sends — `trustee_archived`), the handoff is still `due`, and the member's own
// interests list still shows the offer. Control: a withdrawn module reads `moduleWithdrawn: true`, so the leg can fail.
//
// `now()` is the TRANSACTION START, and `authorModule` refuses an end already passed (`-429` A5): so transaction 1 authors
// a module that ends 2 s later and COMMITS; we wait it out; transaction 2 does everything else and is ROLLED BACK. Cleanup
// removes transaction 1's committed rows by id (`session_replication_role = 'replica'` sheds the events_log append-only
// trigger for the purge — the commands-clock.spec.ts shape).

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { memberId as toMemberId, moduleLeadId, pariwarId as toPariwarId, type ModuleId } from '../../../src/ids/index.js';
import { activateModule, archiveModule, authorModule, submitModuleLead } from '../../../src/marketplace/commands.js';
import { listMemberLeadInterests } from '../../../src/marketplace/interests.js';
import { listWaitingLeadHandoffs, type WaitingLeadHandoff } from '../../../src/marketplace/lead-handoff.js';
import { DATABASE_URL, hasDatabase } from '../../../src/test-utils/integration-setup.js';
import { seedEvent } from '../_helpers.js';
import { HOUR_MS, expectRowMatchesStream, manifestInput, newModuleId, rowOf, seedPartner, txNow } from './_fixtures.js';
import { insertHandoffRaw, seedLeadConsent, seedMemberRow, type HandoffWorld } from './_lead-handoff-fixtures.js';

const P = toPariwarId(randomUUID());
const OPERATOR = randomUUID();
const EDGE_MS = 2_000;

/** A member the interests reader treats as joined (`memberStop` reads the member's own stream — interests.spec.ts's shape). */
const JOINED = [
  { type: 'member.signup_initiated' },
  { type: 'member.kyc_completed' },
  { type: 'member.vyawastha_shulk_paid' },
  { type: 'member.lock_in_expired', payload: { kyc_verified: true } },
];

describe.skipIf(!hasDatabase)('an automatic archive leaves leads deliverable (AC5, I5)', { timeout: 20_000 }, () => {
  let pool: pg.Pool;
  let partnerId: string;
  const ended = newModuleId(); // committed in transaction 1: active, ends EDGE_MS after its authoring
  const committed: ModuleId[] = [ended];

  beforeAll(async () => {
    pool = new pg.Pool({ connectionString: DATABASE_URL, max: 2, ssl: false });
    pool.on('error', (err) => console.error('[archive-sweep pool]', err.message));
    const c = await pool.connect();
    try {
      partnerId = await seedPartner(c, P);
      await c.query('BEGIN');
      await setPariwarScope(c, P);
      const now = await txNow(c);
      const base = { pariwarId: P, moduleId: ended, actor: 'operator' as const, actorId: OPERATOR };
      await authorModule(c, {
        ...base,
        auditId: randomUUID(),
        manifest: manifestInput(now, {
          partner_id: partnerId,
          valid_from: new Date(now.getTime() - HOUR_MS).toISOString(),
          valid_until: new Date(now.getTime() + EDGE_MS).toISOString(),
        }),
      });
      await activateModule(c, { ...base, auditId: randomUUID() });
      await c.query('COMMIT');
    } catch (e) {
      await c.query('ROLLBACK').catch(() => undefined);
      throw e;
    } finally {
      c.release();
    }
    await new Promise((r) => setTimeout(r, EDGE_MS + 500));
  });

  afterAll(async () => {
    if (!pool) return;
    const admin = await pool.connect();
    try {
      await admin.query('BEGIN');
      await admin.query("SET LOCAL session_replication_role = 'replica'");
      await admin.query('DELETE FROM marketplace_modules WHERE module_id = ANY($1)', [committed]);
      await admin.query('DELETE FROM events_log WHERE stream_id = ANY($1)', [committed]);
      await admin.query('DELETE FROM marketplace_partners WHERE partner_id = $1', [partnerId]);
      await admin.query('COMMIT');
    } catch (e) {
      await admin.query('ROLLBACK').catch(() => undefined);
      console.error('[archive-sweep.spec] cleanup:', (e as Error).message);
    } finally {
      admin.release();
      await pool.end();
    }
  });

  it('valid_until_reached and slot_capacity_exhausted: the row equals its stream, the due send stays due and deliverable, the member still sees the offer; a WITHDRAWN offer reads moduleWithdrawn', async () => {
    const c = await pool.connect();
    try {
      // Transaction 2 — the session user (RLS- and grant-exempt, like the jobs login) seeds the raw rows; ROLLED BACK.
      await c.query('BEGIN');
      await setPariwarScope(c, P);
      const now = await txNow(c);
      expect(now.getTime()).toBeGreaterThanOrEqual(Number((await rowOf(c, ended))!['valid_until'] as Date));
      const base = (moduleId: ModuleId, o: { actor?: 'operator' | 'system' } = {}) => ({
        pariwarId: P,
        moduleId,
        auditId: randomUUID(),
        actor: o.actor ?? ('operator' as const),
        actorId: o.actor === 'system' ? null : OPERATOR,
      });
      const open = (o: Record<string, unknown> = {}) =>
        manifestInput(now, { partner_id: partnerId, valid_until: new Date(now.getTime() + HOUR_MS).toISOString(), ...o });

      /** A joined member, a `module_lead_handoff` consent and a `due` handoff row on `moduleId` (its `leadId` if given). */
      const dueSend = async (moduleId: ModuleId, given?: { memberId: string; leadId: string }): Promise<HandoffWorld> => {
        const memberId = given?.memberId ?? (await joinedMember(c));
        const leadId = given?.leadId ?? randomUUID();
        const consentId = await seedLeadConsent(c, P, { subjectId: memberId, artifactRef: leadId });
        const w = { pariwarId: P, partnerId, moduleId, memberId, leadId, consentId };
        await insertHandoffRaw(c, w);
        return w;
      };

      // (1) `valid_until_reached` — the committed module, past its end, with a pending send.
      const endedSend = await dueSend(ended);

      // (2) `slot_capacity_exhausted` — capacity 1; a REAL lead takes the place (story TR4); its send is pending.
      const full = newModuleId();
      await authorModule(c, { ...base(full), manifest: open({ slot_capacity: 1 }) });
      await activateModule(c, base(full));
      const fullMember = await joinedMember(c);
      const fullLead = randomUUID();
      await submitModuleLead(c, {
        ...base(full),
        actor: 'member',
        actorId: fullMember,
        memberId: toMemberId(fullMember),
        leadId: moduleLeadId(fullLead),
      });
      const fullSend = await dueSend(full, { memberId: fullMember, leadId: fullLead });

      // (3) Control — a WITHDRAWN offer (the admin's `trustee_archived`), with a pending send.
      const withdrawn = newModuleId();
      await authorModule(c, { ...base(withdrawn), manifest: open() });
      await activateModule(c, base(withdrawn));
      const withdrawnSend = await dueSend(withdrawn);
      await archiveModule(c, { ...base(withdrawn), reason: 'trustee_archived' });

      // The two automatic archives — exactly what the job calls (actor `system`, no actor id).
      await archiveModule(c, { ...base(ended, { actor: 'system' }), reason: 'valid_until_reached' });
      await archiveModule(c, { ...base(full, { actor: 'system' }), reason: 'slot_capacity_exhausted' });

      for (const [id, reason] of [
        [ended, 'valid_until_reached'],
        [full, 'slot_capacity_exhausted'],
      ] as const) {
        expect(await rowOf(c, id)).toMatchObject({ current_state: 'archived', archive_reason: reason });
        await expectRowMatchesStream(c, id);
      }

      // The transport's waiting pass (S2) — the ONLY reader that decides a cancel on the module's state.
      const waiting = await waitingFor(c, [endedSend.leadId, fullSend.leadId, withdrawnSend.leadId]);
      expect(waiting.get(endedSend.leadId)).toMatchObject({ moduleId: ended, moduleWithdrawn: false });
      expect(waiting.get(fullSend.leadId)).toMatchObject({ moduleId: full, moduleWithdrawn: false });
      expect(waiting.get(withdrawnSend.leadId)).toMatchObject({ moduleId: withdrawn, moduleWithdrawn: true }); // control

      // An automatic archive writes NO handoff row: both sends are still `due`, their fields still sealed.
      const rows = await c.query<{ lead_id: string; status: string; sealed: boolean }>(
        `SELECT lead_id, status, member_fields_ciphertext IS NOT NULL AS sealed FROM marketplace_lead_handoffs WHERE lead_id = ANY($1::uuid[])`,
        [[endedSend.leadId, fullSend.leadId]],
      );
      expect(rows.rows.map((r) => [r.status, r.sealed])).toEqual([
        ['due', true],
        ['due', true],
      ]);

      // The member's own list still shows each offer (epic AC (ii) — past leads stay queryable).
      const db = bindScopedDb(c);
      for (const [member, moduleId] of [
        [endedSend.memberId, ended],
        [fullMember, full],
      ] as const) {
        const page = await listMemberLeadInterests(db, c, { pariwarId: P, memberId: toMemberId(member) });
        expect(page.items.map((i) => i.moduleId)).toEqual([moduleId]);
      }
    } finally {
      await c.query('ROLLBACK').catch(() => undefined);
      c.release();
    }
  });
});

/** Seed a member the interests reader treats as joined; returns its id. */
async function joinedMember(c: pg.PoolClient): Promise<string> {
  const m = await seedMemberRow(c, P);
  const tx = bindScopedDb(c);
  for (const [i, e] of JOINED.entries()) {
    await seedEvent(tx, P, {
      streamId: m,
      eventType: e.type,
      payload: e.payload ?? {},
      eventVersion: i + 1,
      occurredAt: new Date(Date.now() - (JOINED.length - i) * 60_000),
    });
  }
  return m;
}

/** Page the waiting pass (every Pariwar's `due` rows, by lead id) until each of `leadIds` is found or the pages run out. */
async function waitingFor(c: pg.PoolClient, leadIds: readonly string[]): Promise<Map<string, WaitingLeadHandoff>> {
  const found = new Map<string, WaitingLeadHandoff>();
  let after: string | null = null;
  for (let page = 0; page < 1_000 && found.size < leadIds.length; page += 1) {
    const rows = await listWaitingLeadHandoffs(c, { afterLeadId: after });
    if (rows.length === 0) break;
    for (const r of rows) if (leadIds.includes(r.leadId)) found.set(r.leadId, r);
    after = rows[rows.length - 1]!.leadId;
  }
  return found;
}
