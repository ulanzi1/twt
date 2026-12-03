// Story 12.3 (Task 6; AC9; Decision `2026-12-01-538` QE18; `2026-12-01-537` Q2 A) — the data export's `partnerOfferInterests`, live.
// Per-test ROLLBACK, a fresh random Pariwar per test.
//   · a member with one DELIVERED, one WITHDRAWN and one DUE interest: three entries, oldest first, the IST days shown / withdrawn (from
//     SQL), the partner's and offer's names — and ⛔ a field saying whether the details were sent, ⛔ a lead id;
//   · a member with none gets `[]`;
//   · TR34 — the export's read on a role shaped as the production JOBS login (0007 DD-3: BYPASSRLS, `IN ROLE twt_service`, created in
//     this transaction): it must read the handoffs and the partners on 0227's grants alone. A control proves the leg can fail: with the
//     grant revoked inside the transaction the same read is 42501.
// Story 12.4b (`2026-12-02-544` Q2 B; `2026-12-03-548` QE5; AC5) — while the member's death report stands, `partnerOfferInterests` AND
// `partnerOfferVisits` are `[]` (keys kept), neither offer read runs, and every other file is unchanged (`2026-12-03-549` Q1 A).

import { randomUUID } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import {
  flagClaimForFraudInvestigation,
  recordFraudFinding,
  type FraudFindingOutcome,
} from '../../../src/claim/index.js';
import { assembleMemberExport, readPartnerOfferInterests } from '../../../src/data-export/assemble.js';
import { bindScopedDb } from '../../../src/db.js';
import { createFakeKmsProvider } from '../../../src/encryption/index.js';
import {
  claimFraudInvestigationStepId as toStepId,
  claimNomineeFindingId as toFindingId,
  memberId as toMemberId,
  pariwarId as toPariwarId,
  type ClaimId,
  type PariwarId,
} from '../../../src/ids/index.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { seedPartner } from '../marketplace/_fixtures.js';
import { seedLeadConsent, seedMemberRow, seedModule } from '../marketplace/_lead-handoff-fixtures.js';
import { driveClaimTo, enterAppScope, seedClaim } from '../_helpers.js';
import { claimAt } from '../claim/_one-payment-fixtures.js';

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

/** The SQLSTATE of a refusal, whether the driver or drizzle's query wrapper raised it. */
const sqlState = (e: unknown): string | undefined => {
  const err = e as { code?: string; cause?: { code?: string } };
  return err.code ?? err.cause?.code;
};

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

  // TR34 (code review P13) — the export's OWN read, `readPartnerOfferInterests` (the function `assembleMemberExport` calls — ⛔ a copy of
  // its SQL, which is what this leg ran before and which left out the `consent_records` join), on the JOBS login's privileges.
  // ⚠ Roster Row 26 (the jobs login's role posture) is OPEN: 0227's header says the production login "inherits ONLY `twt_service`", but
  // `twt_service` holds no SELECT on `members` or `consent_records` (the existing export reads both), so under THAT posture the whole export
  // is 42501 with or without this story. The first leg runs the read under Row 26's option (a) — a member of `twt_app` (BYPASSRLS) plus
  // `twt_service`; the second pins the known gap so it turns red the day Row 26 settles it.
  it('TR34: the real read runs on a login that is a member of twt_app + twt_service (Row 26 option (a)), and with the SELECT on ANY table it touches gone from BOTH roles it is 42501', async () => {
    const { client } = getTx();
    const w = await world(client);
    const login = `twt_service_login_spec_${randomUUID().replaceAll('-', '')}`;
    await client.query(`CREATE ROLE ${login} NOLOGIN BYPASSRLS IN ROLE twt_app, twt_service`);
    const input = { pariwarId: w.p, memberId: toMemberId(w.memberId) };
    await client.query(`SET LOCAL ROLE ${login}`);
    const rows = await readPartnerOfferInterests(getTx().tx, input);
    expect(rows.map((e) => e.moduleId).sort()).toEqual([...w.modules].sort());
    await client.query('RESET ROLE');
    // The controls: the SAME function with one table's SELECT revoked from every role the login holds (inside a savepoint — rolled back) is
    // refused — so each leg proves its table is READ, and a table added to the read later without a grant fails here, ⛔ in production.
    for (const table of ['marketplace_lead_handoffs', 'marketplace_partners', 'marketplace_modules', 'consent_records']) {
      await client.query('SAVEPOINT grant_gone');
      await client.query(`REVOKE SELECT ON ${table} FROM twt_service, twt_app`);
      await client.query(`SET LOCAL ROLE ${login}`);
      let refused: unknown;
      try {
        await readPartnerOfferInterests(getTx().tx, input);
      } catch (e) {
        refused = e;
      }
      expect(sqlState(refused), `${table} revoked`).toBe('42501');
      await client.query('ROLLBACK TO SAVEPOINT grant_gone');
      await client.query('RESET ROLE');
    }
  });

  it('KNOWN GAP (roster Row 26 open): a login that inherits ONLY twt_service — 0227\'s header\'s premise — is refused on consent_records, which the read joins; this leg turns red when Row 26 settles the posture', async () => {
    const { client } = getTx();
    const w = await world(client);
    const login = `twt_service_only_spec_${randomUUID().replaceAll('-', '')}`;
    await client.query(`CREATE ROLE ${login} NOLOGIN BYPASSRLS IN ROLE twt_service`);
    await client.query('SAVEPOINT refused');
    await client.query(`SET LOCAL ROLE ${login}`);
    let refused: unknown;
    try {
      await readPartnerOfferInterests(getTx().tx, { pariwarId: w.p, memberId: toMemberId(w.memberId) });
    } catch (e) {
      refused = e;
    }
    expect(sqlState(refused)).toBe('42501');
    // The TABLE, not just the code: a refusal on any other table would also be 42501 and would pass a bare SQLSTATE check. The read joins
    // the handoffs, the modules and the partners (all granted to twt_service) BEFORE `consent_records` (not granted).
    const message = String((refused as { cause?: { message?: string } }).cause?.message ?? (refused as Error).message);
    expect(message).toContain('permission denied for table consent_records');
    await client.query('ROLLBACK TO SAVEPOINT refused');
    await client.query('RESET ROLE');
  });
});

describe.skipIf(!hasDatabase)('Story 12.4b — while the death report stands the download leaves out both offer sections (-544 Q2 B; AC5)', { timeout: 60000 }, () => {
  setupLiveDb();

  const OPERATOR = 'a6a6a6a6-0000-4000-8000-0000000000aa';
  const DA = 'd6d6d6d6-0000-4000-8000-0000000000bb';
  type Profile = { partnerOfferInterests: unknown[]; partnerOfferVisits: unknown[] } & Record<string, unknown>;

  /** A member of a fresh Pariwar with ONE interest and ONE partner-form visit (as the superuser). */
  async function offerWorld(client: Client): Promise<{ p: PariwarId; memberId: string }> {
    const p = toPariwarId(randomUUID());
    const partnerId = await seedPartner(client, p);
    const moduleId = await seedModule(client, p, partnerId);
    const memberId = await seedMemberRow(client, p);
    await lead(client, p, moduleId, memberId, { status: 'delivered', createdAt: '2026-11-01T20:00:00Z' });
    await client.query(
      `INSERT INTO marketplace_partner_form_visits (visit_id, pariwar_id, module_id, member_id, opened_at) VALUES ($1, $2, $3, $4, $5::timestamptz)`,
      [randomUUID(), p, moduleId, memberId, '2026-11-02T05:00:00Z'],
    );
    return { p, memberId };
  }

  /** Build the export as the superuser (the job's local posture) and return every section. */
  async function build(client: Client, p: PariwarId, memberId: string): Promise<Record<string, unknown>> {
    await client.query('RESET ROLE');
    return assembleMemberExport(bindScopedDb(client), { kms, kekRef }, { exportId: randomUUID(), memberId: toMemberId(memberId), pariwarId: p, now: NOW });
  }
  const profile = (sections: Record<string, unknown>): Profile => sections['profile.json'] as Profile;

  /** Flag, then record the finding — through the real writer, in the Pariwar's scope (it closes a CLOSABLE claim). */
  async function investigate(client: Client, p: PariwarId, cid: ClaimId, outcome: FraudFindingOutcome): Promise<void> {
    const base = { claimCaseId: cid, pariwarId: p, noteCiphertext: 'enc:v1:note', actor: 'operator' as const };
    await flagClaimForFraudInvestigation(client, { ...base, stepId: toStepId(randomUUID()), actorId: OPERATOR, actorDisplay: 'Helpline Operator' });
    await recordFraudFinding(client, {
      ...base,
      outcome,
      aliveConfirmation: 'in_person',
      stepId: toStepId(randomUUID()),
      findingId: toFindingId(randomUUID()),
      actorId: DA,
      actorDisplay: 'District Admin',
    });
  }

  const expectWithheld = (pr: Profile): void => {
    expect('partnerOfferInterests' in pr).toBe(true); // the KEY stays (the strict ProfileSection)
    expect('partnerOfferVisits' in pr).toBe(true);
    expect(pr.partnerOfferInterests).toEqual([]);
    expect(pr.partnerOfferVisits).toEqual([]);
  };
  const expectPresent = (pr: Profile): void => {
    expect(pr.partnerOfferInterests).toHaveLength(1);
    expect(pr.partnerOfferVisits).toHaveLength(1);
  };

  it('⭐ (a) POSITIVE CONTROL — with no claim, the member\'s interest and visit are both in the download', async () => {
    const { client } = getTx();
    const w = await offerWorld(client);
    expectPresent(profile(await build(client, w.p, w.memberId)));
  });

  it('⭐ (b) a claim naming the member (open) — both sections [] and both keys present', async () => {
    const { client, tx } = getTx();
    const w = await offerWorld(client);
    await seedClaim(tx, w.p, { deceasedMemberId: w.memberId });
    expectWithheld(profile(await build(client, w.p, w.memberId)));
  });

  it('⭐ (c) the claim SETTLED (the overlay lifted) — still both []', async () => {
    const { client } = getTx();
    const w = await offerWorld(client);
    await enterAppScope(client, w.p);
    await claimAt(client, w.p, w.memberId, 'settled', { bare: true });
    expectWithheld(profile(await build(client, w.p, w.memberId)));
  });

  it('(d) an innocent finding on a CLOSABLE claim — both sections come back', async () => {
    const { client } = getTx();
    const w = await offerWorld(client);
    await enterAppScope(client, w.p);
    const cid = randomUUID() as ClaimId;
    await driveClaimTo(client, w.p, cid, w.memberId, 'verifier_review');
    await investigate(client, w.p, cid, 'innocent');
    expectPresent(profile(await build(client, w.p, w.memberId)));
  });

  it('(e) an innocent finding on an APPROVED claim — both come back although the account stays frozen (Q2 B has no freeze conjunct)', async () => {
    const { client } = getTx();
    const w = await offerWorld(client);
    await enterAppScope(client, w.p);
    await investigate(client, w.p, await claimAt(client, w.p, w.memberId, 'approved', { bare: true }), 'innocent');
    expectPresent(profile(await build(client, w.p, w.memberId)));
  });

  it('⭐ (f) a GUILTY finding — both stay []', async () => {
    const { client } = getTx();
    const w = await offerWorld(client);
    await enterAppScope(client, w.p);
    const cid = randomUUID() as ClaimId;
    await driveClaimTo(client, w.p, cid, w.memberId, 'verifier_review');
    await investigate(client, w.p, cid, 'guilty');
    expectWithheld(profile(await build(client, w.p, w.memberId)));
  });

  it('⭐ (g) every other file is unchanged by the report — consent_records.json and audit_history.json deep-equal before and after, BOTH non-empty (-549 Q1 A)', async () => {
    const { client, tx } = getTx();
    const w = await offerWorld(client);
    // The activity log must HOLD a line, or the comparison below cannot fail (code review round 2, P3: this half used to compare two
    // empty lists). One member-actor `module.lead_submitted` line, written as the superuser: the table is append-only but takes an
    // INSERT, and `audit_hash` need only be unique. Rolled back with the test.
    await client.query(
      `INSERT INTO audit_log_entries (pariwar_id, actor_id, actor_role, action, resource_locator, request_payload_hash, response_status, audit_hash)
       VALUES ($1, $2, 'member', 'module.lead_submitted', $3, $4, 200, $5)`,
      [w.p, w.memberId, `marketplace-module/${randomUUID()}`, 'a'.repeat(64), randomUUID().replaceAll('-', '').padEnd(64, 'b')],
    );
    const before = await build(client, w.p, w.memberId);
    await seedClaim(tx, w.p, { deceasedMemberId: w.memberId }); // a bare row: the claim path writes no consent and no member audit line
    const after = await build(client, w.p, w.memberId);
    expectWithheld(profile(after)); // the claim WAS seen …
    // … and the consent record (which holds the member's offer consent — not empty, so the comparison is not vacuous) is untouched.
    expect((before['consent_records.json'] as { records: unknown[] }).records.length).toBeGreaterThan(0);
    expect(after['consent_records.json']).toEqual(before['consent_records.json']);
    // … and so is the activity log, which holds the member's own line in BOTH builds (⭐ non-empty — the other half of "not vacuous").
    const actions = (s: Record<string, unknown>): string[] => (s['audit_history.json'] as { records: { action: string }[] }).records.map((r) => r.action);
    expect(actions(before)).toEqual(['module.lead_submitted']);
    expect(actions(after)).toEqual(['module.lead_submitted']);
    expect(after['audit_history.json']).toEqual(before['audit_history.json']);
  });

  it('⭐ (h) while the report stands NEITHER offer table is queried — with the control that the same spy sees both without it', async () => {
    const { client, tx } = getTx();
    const texts = async (w: { p: PariwarId; memberId: string }): Promise<string> => {
      await client.query('RESET ROLE');
      const spy = vi.spyOn(client, 'query');
      try {
        await assembleMemberExport(bindScopedDb(client), { kms, kekRef }, { exportId: randomUUID(), memberId: toMemberId(w.memberId), pariwarId: w.p, now: NOW });
        return spy.mock.calls.map(([q]) => (typeof q === 'string' ? q : String((q as { text?: string }).text ?? ''))).join('\n');
      } finally {
        spy.mockRestore();
      }
    };
    const control = await offerWorld(client);
    const controlSql = await texts(control);
    expect(controlSql).toContain('marketplace_lead_handoffs');
    expect(controlSql).toContain('marketplace_partner_form_visits');

    const w = await offerWorld(client);
    await seedClaim(tx, w.p, { deceasedMemberId: w.memberId });
    const withheldSql = await texts(w);
    expect(withheldSql).toContain('claim_nominee_findings'); // the gate's read ran
    expect(withheldSql).not.toContain('marketplace_lead_handoffs');
    expect(withheldSql).not.toContain('marketplace_partner_form_visits');
  });
});
