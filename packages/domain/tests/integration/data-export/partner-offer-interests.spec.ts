// Story 12.3 (Task 6; AC9; Decision `2026-12-01-538` QE18; `2026-12-01-537` Q2 A) — the data export's `partnerOfferInterests`, live.
// Per-test ROLLBACK, a fresh random Pariwar per test.
//   · a member with one DELIVERED, one WITHDRAWN and one DUE interest: three entries, oldest first, the IST days shown / withdrawn (from
//     SQL), the partner's and offer's names — and ⛔ a field saying whether the details were sent, ⛔ a lead id;
//   · a member with none gets `[]`;
//   · TR34 — the export's read on a role shaped as the production JOBS login (0007 DD-3: BYPASSRLS, `IN ROLE twt_service`, created in
//     this transaction): it must read the handoffs and the partners on 0227's grants alone. A control proves the leg can fail: with the
//     grant revoked inside the transaction the same read is 42501.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { assembleMemberExport } from '../../../src/data-export/assemble.js';
import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import { memberId as toMemberId, pariwarId as toPariwarId, type PariwarId } from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { seedPartner } from '../marketplace/_fixtures.js';
import { seedLeadConsent, seedMemberRow, seedModule } from '../marketplace/_lead-handoff-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const kms = createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) });
const kekRef = { resourceName: 'fake:12-3-export' };
const NOW = new Date('2026-12-01T10:00:00Z');

async function lead(client: Client, p: string, moduleId: string, memberId: string, o: { status: 'due' | 'delivered'; createdAt: string; revokedAt?: string }) {
  const leadId = randomUUID();
  const consentId = await seedLeadConsent(client, p, { subjectId: memberId, artifactRef: leadId });
  if (o.revokedAt !== undefined) {
    await client.query("UPDATE consent_records SET revoked_at = $2::timestamptz, revocation_reason = 'member_withdrew_interest' WHERE consent_id = $1", [
      consentId,
      o.revokedAt,
    ]);
  }
  const delivered = o.status === 'delivered';
  await client.query(
    `INSERT INTO marketplace_lead_handoffs (lead_id, pariwar_id, module_id, member_id, consent_id, envelope_version, member_fields_ciphertext,
       audit_id, status, outcome_detail, delivered_at, created_at)
     VALUES ($1, $2, $3, $4, $5, 1, NULL, $6, $7, $8, CASE WHEN $9 THEN $10::timestamptz + interval '1 hour' ELSE NULL END, $10::timestamptz)`,
    [leadId, p, moduleId, memberId, consentId, randomUUID(), o.status, delivered ? 'delivered:http_2xx:200' : null, delivered, o.createdAt],
  );
  return leadId;
}

/** A member of `p` with three interests on three offers of one partner — delivered, withdrawn, due (as the superuser). */
async function world(client: Client): Promise<{ p: PariwarId; memberId: string; none: string; leads: string[]; modules: string[]; partnerNameEn: string }> {
  const p = toPariwarId(randomUUID());
  const partnerId = await seedPartner(client, p);
  const modules = [await seedModule(client, p, partnerId), await seedModule(client, p, partnerId), await seedModule(client, p, partnerId)];
  const memberId = await seedMemberRow(client, p);
  const none = await seedMemberRow(client, p);
  const leads = [
    await lead(client, p, modules[0]!, memberId, { status: 'delivered', createdAt: '2026-11-01T20:00:00Z' }), // 02 Nov in IST
    await lead(client, p, modules[1]!, memberId, { status: 'due', createdAt: '2026-11-03T05:00:00Z', revokedAt: '2026-11-04T19:00:00Z' }), // withdrawn 05 Nov IST
    await lead(client, p, modules[2]!, memberId, { status: 'due', createdAt: '2026-11-06T05:00:00Z' }),
  ];
  const partnerNameEn = ((await client.query('SELECT display_name_en FROM marketplace_partners WHERE partner_id = $1', [partnerId])).rows[0] as { display_name_en: string })
    .display_name_en;
  return { p, memberId, none, leads, modules, partnerNameEn };
}

const profileOf = async (client: Client, p: PariwarId, memberId: string) => {
  const { tx } = getTx();
  void client;
  const sections = await assembleMemberExport(tx, { kms, kekRef }, { exportId: randomUUID(), memberId: toMemberId(memberId), pariwarId: p, now: NOW });
  return sections['profile.json'] as { partnerOfferInterests: Record<string, unknown>[] };
};

const interestsQuery = `SELECT h.module_id, pr.display_name_en FROM marketplace_lead_handoffs h
   JOIN marketplace_modules m ON m.pariwar_id = h.pariwar_id AND m.module_id = h.module_id
   JOIN marketplace_partners pr ON pr.pariwar_id = m.pariwar_id AND pr.partner_id = m.partner_id
  WHERE h.pariwar_id = $1 AND h.member_id = $2`;

describe.skipIf(!hasDatabase)('Story 12.3 — the export\'s partnerOfferInterests (AC9; QE18)', () => {
  setupLiveDb();

  it('delivered, withdrawn and due: three entries, oldest first, the IST days — ⛔ sent / not sent, ⛔ status, ⛔ lead id; a member with none gets []', async () => {
    const { client } = getTx();
    const w = await world(client);
    const profile = await profileOf(client, w.p, w.memberId);
    expect(profile.partnerOfferInterests).toEqual([
      { moduleId: w.modules[0], offerNameEn: 'n', offerNameHi: 'n', partnerNameEn: w.partnerNameEn, partnerNameHi: 'एचडीएफसी', interestShownAt: '2026-11-02', withdrawnAt: null },
      { moduleId: w.modules[1], offerNameEn: 'n', offerNameHi: 'n', partnerNameEn: w.partnerNameEn, partnerNameHi: 'एचडीएफसी', interestShownAt: '2026-11-03', withdrawnAt: '2026-11-05' },
      { moduleId: w.modules[2], offerNameEn: 'n', offerNameHi: 'n', partnerNameEn: w.partnerNameEn, partnerNameHi: 'एचडीएफसी', interestShownAt: '2026-11-06', withdrawnAt: null },
    ]);
    const text = JSON.stringify(profile.partnerOfferInterests);
    for (const word of ['delivered', 'due', 'sent', 'status', 'pending', 'failed', 'cancelled']) expect(text).not.toContain(word);
    for (const id of w.leads) expect(text).not.toContain(id);
    expect((await profileOf(client, w.p, w.none)).partnerOfferInterests).toEqual([]);
  });

  it('TR34: the read runs on the JOBS login\'s own privileges (BYPASSRLS, IN ROLE twt_service); with 0227\'s grant revoked the same read is 42501', async () => {
    const { client } = getTx();
    const w = await world(client);
    const login = `twt_service_login_spec_${randomUUID().replaceAll('-', '')}`;
    await client.query(`CREATE ROLE ${login} NOLOGIN BYPASSRLS IN ROLE twt_service`);
    await client.query(`SET LOCAL ROLE ${login}`);
    const { rows } = await client.query<{ module_id: string; display_name_en: string }>(interestsQuery, [w.p, w.memberId]);
    expect(rows.map((r) => r.module_id).sort()).toEqual([...w.modules].sort());
    await client.query('RESET ROLE');
    // The control: the same read with the grant gone (inside this transaction — rolled back) is refused.
    await client.query('REVOKE SELECT ON marketplace_lead_handoffs FROM twt_service');
    await client.query(`SET LOCAL ROLE ${login}`);
    await client.query('SAVEPOINT refused');
    await expect(client.query(interestsQuery, [w.p, w.memberId])).rejects.toMatchObject({ code: '42501' });
    await client.query('ROLLBACK TO SAVEPOINT refused');
    await client.query('RESET ROLE');
  });
});
