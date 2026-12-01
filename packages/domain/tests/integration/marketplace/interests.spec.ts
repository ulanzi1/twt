// Story 12.3 (Task 3; AC4 domain half, AC7 domain half; QE8, QE9, QE15, QE16 A, QE17) — the four details, the member's interests,
// shown_at, withdraw and the staff signal, live. Per-test ROLLBACK, a fresh random Pariwar per test. The one audit line a withdraw
// needs (`consent_records.revoked_audit_id` is an FK to the audit log) is written on its own service pool — it COMMITS, under a fresh
// random tenant (the `end-every-wa-yes.spec.ts` discipline); the consent rows still roll back.

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { writeAuditEntry } from '../../../src/audit/write.js';
import { bindScopedDb } from '../../../src/db.js';
import { createFakeKmsProvider, encryptKycField, encryptMobile } from '../../../src/encryption/index.js';
import { memberId as toMemberId, moduleId as toModuleId, pariwarId as toPariwarId, type PariwarId } from '../../../src/ids/index.js';
import {
  EMPTY_INTERESTS_PAGE,
  MEMBER_WITHDREW_INTEREST_REASON,
  listInterestsWithdrawnAfterDelivery,
  listMemberLeadInterests,
  readMemberLeadShownAt,
  withdrawLeadInterest,
} from '../../../src/marketplace/interests.js';
import { leadDetailsDigest, openLeadFormDetails, readStoredLeadFormDetails } from '../../../src/marketplace/lead-form.js';
import { decodeModuleCursor } from '../../../src/marketplace/read.js';
import { DATABASE_URL, getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedEvent } from '../_helpers.js';
import { seedPartner } from './_fixtures.js';
import { seedLeadConsent, seedMemberRow, seedModule } from './_lead-handoff-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const enc = {
  kms: createFakeKmsProvider({ kekBytes: new Uint8Array(32).fill(7), hmacKeyBytes: new Uint8Array(32).fill(9) }),
  kekRef: { resourceName: 'fake:12-3-kek' },
  hmacKeyRef: { resourceName: 'fake:12-3-hmac' },
};

const JOINED = [
  { type: 'member.signup_initiated' },
  { type: 'member.kyc_completed' },
  { type: 'member.vyawastha_shulk_paid' },
  { type: 'member.lock_in_expired', payload: { kyc_verified: true } },
];

async function joined(client: Client, p: string, extra: ReadonlyArray<{ type: string; payload?: unknown }> = []): Promise<string> {
  const m = await seedMemberRow(client, p);
  const tx = bindScopedDb(client);
  const events = [...JOINED, ...extra];
  for (const [i, e] of events.entries()) {
    await seedEvent(tx, p, { streamId: m, eventType: e.type, payload: e.payload ?? {}, eventVersion: i + 1, occurredAt: new Date(Date.now() - (events.length - i) * 60_000) });
  }
  return m;
}

/** A lead of `memberId` on `moduleId`: its consent and its handoff row (`status`, `delivered_at` as SQL). */
async function lead(
  client: Client,
  p: string,
  moduleId: string,
  memberId: string,
  o: {
    status?: 'due' | 'attempting' | 'delivered' | 'failed_delivery' | 'cancelled';
    /** `attempt_count` (default 0 — and 1 for `delivered` / `attempting`, the states an attempt reached). */
    attempts?: number;
    deliveredAtSql?: string;
    createdAtSql?: string;
  } = {},
): Promise<{ leadId: string; consentId: string }> {
  const leadId = randomUUID();
  const consentId = await seedLeadConsent(client, p, { subjectId: memberId, artifactRef: leadId });
  const status = o.status ?? 'due';
  const delivered = status === 'delivered';
  const attempts = o.attempts ?? (delivered || status === 'attempting' ? 1 : 0);
  // The words the real transitions write (lead-handoff.ts): a `due` row after an attempt was RELEASED back by a lapse (W12's lease).
  const detail = {
    due: attempts > 0 ? 'lapsed:lease_expired' : null,
    attempting: null,
    delivered: 'delivered:http_2xx:200',
    failed_delivery: 'failed_delivery:outcome_unknown',
    cancelled: 'cancelled:consent_revoked',
  }[status];
  await client.query(
    `INSERT INTO marketplace_lead_handoffs (lead_id, pariwar_id, module_id, member_id, consent_id, envelope_version, member_fields_ciphertext,
       audit_id, status, outcome_detail, delivered_at, created_at, attempt_count, claim_token, claimed_at)
     VALUES ($1, $2, $3, $4, $5, 1, ${status === 'cancelled' ? 'NULL' : "'x'"}, $6, $7, $8,
       ${delivered ? (o.deliveredAtSql ?? "now() - interval '1 day'") : 'NULL'}, ${o.createdAtSql ?? 'now()'}, $9,
       ${status === 'attempting' ? "'claim-1', now()" : 'NULL, NULL'})`,
    [leadId, p, moduleId, memberId, consentId, randomUUID(), status, detail, attempts],
  );
  return { leadId, consentId };
}

async function fresh(client: Client): Promise<{ p: PariwarId; partnerId: string }> {
  const p = toPariwarId(randomUUID());
  return { p, partnerId: await seedPartner(client, p) };
}

const istDay = async (client: Client, sqlExpr = 'now()'): Promise<string> =>
  (await client.query<{ d: string }>(`SELECT to_char((${sqlExpr}) AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS d`)).rows[0]!.d;

let servicePool: pg.Pool | null = null;
beforeAll(() => {
  if (hasDatabase) servicePool = new pg.Pool({ connectionString: DATABASE_URL, max: 2, ssl: false });
});
afterAll(async () => {
  await servicePool?.end();
});

async function auditLine(memberId: string): Promise<string> {
  const row = await writeAuditEntry(servicePool!, {
    pariwarId: randomUUID(),
    actorId: memberId,
    actorRole: null,
    action: 'module.lead_interest_withdrawn',
    resourceLocator: `test/12-3/${randomUUID()}`,
    requestPayloadHash: 'a'.repeat(64),
    responseStatus: 200,
    traceId: null,
  });
  return row.auditId;
}

describe.skipIf(!hasDatabase)('Story 12.3 — the four details (QE8, QE9)', () => {
  setupLiveDb();

  it('read on the scoped transaction, opened after it: the name WHOLE, the canonical mobile, the NEWEST posting\'s district, the language as stored', async () => {
    const { client } = getTx();
    const { p } = await fresh(client);
    const m = await joined(client, p);
    const name = 'रीना कुमारी सिंह';
    await client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
       VALUES ($1, $2, $3, 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false)`,
      [m, p, await encryptKycField(name, p, enc)],
    );
    await client.query('INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)', [
      m,
      p,
      await encryptMobile('+919876543210', enc),
      randomUUID(),
    ]);
    await client.query(`INSERT INTO member_postings (member_id, pariwar_id, district, created_at) VALUES ($1, $2, 'Gaya', now() - interval '2 days')`, [m, p]);
    await client.query(`INSERT INTO member_postings (member_id, pariwar_id, district, created_at) VALUES ($1, $2, 'Patna', now() - interval '1 day')`, [m, p]);
    await enterAppScope(client, p);
    const stored = await readStoredLeadFormDetails(client, { pariwarId: p, memberId: toMemberId(m) });
    expect(stored).not.toBeNull();
    expect(JSON.stringify(stored)).not.toContain(name);
    const details = await openLeadFormDetails(stored!, p, enc);
    expect(details).toEqual({ full_name: name, mobile: '+919876543210', district: 'Patna', preferred_language: null });
    // The member chooses a language: the stored one is read as is.
    await client.query('RESET ROLE');
    await client.query("UPDATE members SET preferred_locale = 'hi', preferred_locale_set_at = now() WHERE member_id = $1", [m]);
    await enterAppScope(client, p);
    const chosen = await openLeadFormDetails((await readStoredLeadFormDetails(client, { pariwarId: p, memberId: toMemberId(m) }))!, p, enc);
    expect(chosen.preferred_language).toBe('hi');
    const binding = { pariwarId: p, memberId: toMemberId(m), moduleId: toModuleId(randomUUID()) };
    expect(await leadDetailsDigest(chosen, binding, enc)).not.toBe(await leadDetailsDigest(details, binding, enc));
  });

  it('no posting ⇒ district null; no name on record ⇒ null (the QE25 member); another Pariwar\'s member ⇒ null', async () => {
    const { client } = getTx();
    const { p } = await fresh(client);
    const m = await joined(client, p);
    const unnamed = await joined(client, p);
    for (const id of [m, unnamed]) {
      await client.query('INSERT INTO member_identities (member_id, pariwar_id, mobile_ciphertext, mobile_blind_index) VALUES ($1, $2, $3, $4)', [
        id,
        p,
        await encryptMobile('+919876543210', enc),
        randomUUID(),
      ]);
    }
    await client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
       VALUES ($1, $2, $3, 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false)`,
      [m, p, await encryptKycField('Reena', p, enc)],
    );
    await enterAppScope(client, p);
    const stored = await readStoredLeadFormDetails(client, { pariwarId: p, memberId: toMemberId(m) });
    expect((await openLeadFormDetails(stored!, p, enc)).district).toBeNull();
    expect(await readStoredLeadFormDetails(client, { pariwarId: p, memberId: toMemberId(unnamed) })).toBeNull();
    await enterAppScope(client, toPariwarId(randomUUID()));
    expect(await readStoredLeadFormDetails(client, { pariwarId: p, memberId: toMemberId(m) })).toBeNull();
  });
});

describe.skipIf(!hasDatabase)('Story 12.3 — the member\'s interests and shown_at (QE15)', () => {
  setupLiveDb();

  it('newest first, also on an ended offer, paginated by the module cursor, dates in IST from SQL; never another member\'s', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const live = await seedModule(client, p, partnerId);
    const ended = await seedModule(client, p, partnerId, { state: 'archived' });
    const third = await seedModule(client, p, partnerId);
    const m = await joined(client, p);
    const other = await joined(client, p);
    await lead(client, p, ended, m, { createdAtSql: "now() - interval '3 days'" });
    const second = await lead(client, p, live, m, { createdAtSql: "now() - interval '2 days'" });
    await lead(client, p, third, m, { createdAtSql: "now() - interval '1 day'" });
    await lead(client, p, live, other);
    await client.query("UPDATE consent_records SET revoked_at = now() - interval '1 hour', revocation_reason = 'x' WHERE consent_id = $1", [second.consentId]);
    const [d1, d2, d3, today] = [
      await istDay(client, "now() - interval '1 day'"),
      await istDay(client, "now() - interval '2 days'"),
      await istDay(client, "now() - interval '3 days'"),
      await istDay(client, "now() - interval '1 hour'"),
    ];
    await enterAppScope(client, p);
    const db = bindScopedDb(client);
    const first = await listMemberLeadInterests(db, client, { pariwarId: p, memberId: toMemberId(m), limit: 2 });
    expect(first.items.map((i) => [i.moduleId, i.shownAt, i.withdrawnAt])).toEqual([
      [third, d1, null],
      [live, d2, today],
    ]);
    expect(Object.keys(first.items[0]!).sort()).toEqual(['moduleId', 'offerNameEn', 'offerNameHi', 'partnerNameEn', 'partnerNameHi', 'shownAt', 'withdrawnAt'].sort());
    expect(first.nextCursor).not.toBeNull();
    const next = await listMemberLeadInterests(db, client, { pariwarId: p, memberId: toMemberId(m), limit: 2, after: decodeModuleCursor(first.nextCursor) });
    expect(next.items.map((i) => [i.moduleId, i.shownAt])).toEqual([[ended, d3]]);
    expect(next.nextCursor).toBeNull();
    expect((await listMemberLeadInterests(db, client, { pariwarId: p, memberId: toMemberId(other) })).items.map((i) => i.moduleId)).toEqual([live]);
  });

  it('a standing stop (withdrawn) answers the empty page; readMemberLeadShownAt is keyed by the member', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const mod = await seedModule(client, p, partnerId);
    const gone = await joined(client, p, [{ type: 'member.withdrawal_completed' }]);
    const m = await joined(client, p);
    await lead(client, p, mod, gone);
    const own = await lead(client, p, mod, m);
    const today = await istDay(client);
    await enterAppScope(client, p);
    const db = bindScopedDb(client);
    expect(await listMemberLeadInterests(db, client, { pariwarId: p, memberId: toMemberId(gone) })).toEqual(EMPTY_INTERESTS_PAGE);
    expect(await readMemberLeadShownAt(client, { pariwarId: p, memberId: toMemberId(m), leadId: own.leadId })).toBe(today);
    expect(await readMemberLeadShownAt(client, { pariwarId: p, memberId: toMemberId(gone), leadId: own.leadId })).toBeNull();
  });
});

describe.skipIf(!hasDatabase)('Story 12.3 — withdraw (QE17)', () => {
  setupLiveDb();

  it('revokes every open consent of THIS member\'s lead on THIS module and nothing else; repeat → 0; the reason and audit id are stored', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const a = await seedModule(client, p, partnerId);
    const b = await seedModule(client, p, partnerId);
    const m = await joined(client, p);
    const other = await joined(client, p);
    const onA = await lead(client, p, a, m);
    const onB = await lead(client, p, b, m);
    const theirs = await lead(client, p, a, other);
    const auditId = await auditLine(m);
    await enterAppScope(client, p);
    const db = bindScopedDb(client);
    const w = (moduleId: string) => withdrawLeadInterest(db, client, { pariwarId: p, memberId: toMemberId(m), moduleId: toModuleId(moduleId), auditId });
    expect(await w(a)).toEqual({ ok: true, revoked: 1 });
    expect(await w(a)).toEqual({ ok: true, revoked: 0 });
    await client.query('RESET ROLE');
    const { rows } = await client.query<{ consent_id: string; revoked: boolean; revocation_reason: string | null; revoked_audit_id: string | null }>(
      'SELECT consent_id, revoked_at IS NOT NULL AS revoked, revocation_reason, revoked_audit_id FROM consent_records WHERE consent_id = ANY($1::uuid[])',
      [[onA.consentId, onB.consentId, theirs.consentId]],
    );
    const by = new Map(rows.map((r) => [r.consent_id, r]));
    expect(by.get(onA.consentId)).toMatchObject({ revoked: true, revocation_reason: MEMBER_WITHDREW_INTEREST_REASON, revoked_audit_id: auditId });
    expect(by.get(onB.consentId)).toMatchObject({ revoked: false });
    expect(by.get(theirs.consentId)).toMatchObject({ revoked: false });
    expect(MEMBER_WITHDREW_INTEREST_REASON).toBe('member_withdrew_interest');
  });

  it('no interest of this member on the module → no_interest; a standing stop → that stop, nothing revoked', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const a = await seedModule(client, p, partnerId);
    const m = await joined(client, p);
    const other = await joined(client, p);
    const frozen = await joined(client, p);
    await lead(client, p, a, other);
    const frozenLead = await lead(client, p, a, frozen);
    await seedEvent(bindScopedDb(client), p, { streamId: randomUUID(), eventType: 'claim.intake_initiated', payload: { deceased_member_id: frozen }, occurredAt: new Date(Date.now() - 3_600_000) });
    await enterAppScope(client, p);
    const db = bindScopedDb(client);
    const auditId = randomUUID(); // never stored: both legs refuse before any write
    expect(await withdrawLeadInterest(db, client, { pariwarId: p, memberId: toMemberId(m), moduleId: toModuleId(a), auditId })).toEqual({ ok: false, refusal: 'no_interest' });
    expect(await withdrawLeadInterest(db, client, { pariwarId: p, memberId: toMemberId(frozen), moduleId: toModuleId(a), auditId })).toEqual({ ok: false, refusal: 'account_frozen' });
    await client.query('RESET ROLE');
    expect((await client.query('SELECT revoked_at FROM consent_records WHERE consent_id = $1', [frozenLead.consentId])).rows).toEqual([{ revoked_at: null }]);
  });
});

describe.skipIf(!hasDatabase)('Story 12.3 — the staff signal (QE16 A)', () => {
  setupLiveDb();

  it('lists every delivered lead whose consent is withdrawn — after the delivery OR while the send was in flight (-539): the lead and two IST dates, no member field', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const mod = await seedModule(client, p, partnerId);
    const otherMod = await seedModule(client, p, partnerId);
    const members = await Promise.all([1, 2, 3, 4, 5].map(() => joined(client, p)));
    const hit = await lead(client, p, mod, members[0]!, { status: 'delivered', deliveredAtSql: "now() - interval '2 days'" });
    const notWithdrawn = await lead(client, p, mod, members[1]!, { status: 'delivered' });
    const dueWithdrawn = await lead(client, p, mod, members[2]!);
    const before = await lead(client, p, mod, members[3]!, { status: 'delivered', deliveredAtSql: 'now()' });
    const elsewhere = await lead(client, p, otherMod, members[4]!, { status: 'delivered', deliveredAtSql: "now() - interval '2 days'" });
    const revoke = async (consentId: string, at: string) =>
      client.query(`UPDATE consent_records SET revoked_at = ${at}, revocation_reason = 'x' WHERE consent_id = $1`, [consentId]);
    await revoke(hit.consentId, "now() - interval '1 day'");
    await revoke(dueWithdrawn.consentId, "now() - interval '1 day'");
    // Withdrawn WHILE the send was in flight: the lead was `attempting`, the withdraw committed, then the 2xx settled — so `revoked_at`
    // sorts BEFORE `delivered_at` (the first build left this one off the list). Different instants from `hit`'s: one transaction has one now().
    await revoke(before.consentId, "now() - interval '3 hours'");
    await revoke(elsewhere.consentId, "now() - interval '1 day'");
    const [deliveredOn, withdrawnOn] = [await istDay(client, "now() - interval '2 days'"), await istDay(client, "now() - interval '1 day'")];
    const [inFlightDeliveredOn, inFlightWithdrawnOn] = [await istDay(client, 'now()'), await istDay(client, "now() - interval '3 hours'")];
    await enterAppScope(client, p);
    const rows = await listInterestsWithdrawnAfterDelivery(client, { pariwarId: p, moduleId: toModuleId(mod) });
    // Newest withdrawal first: the in-flight one (3 hours ago) before the after-delivery one (a day ago). NOT listed: a delivered lead
    // nobody withdrew, a lead withdrawn while still `due` (the sweep cancels it — nothing was sent), another offer's.
    expect(rows).toEqual([
      { leadId: before.leadId, deliveredOn: inFlightDeliveredOn, withdrawnOn: inFlightWithdrawnOn },
      { leadId: hit.leadId, deliveredOn, withdrawnOn },
    ]);
    expect(Object.keys(rows[0]!).sort()).toEqual(['deliveredOn', 'leadId', 'withdrawnOn']);
    void notWithdrawn;
  });

  it('-540 (code review P35): a withdrawn lead whose details MAY have reached the partner is listed with deliveredOn null — an attempt was made (attempting, due after a lapse, cancelled by the sweep, failed with an unknown outcome); a never-attempted one is NOT', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const mod = await seedModule(client, p, partnerId);
    const members = await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(() => joined(client, p)));
    const inFlight = await lead(client, p, mod, members[0]!, { status: 'attempting' });
    const lapsed = await lead(client, p, mod, members[1]!, { status: 'due', attempts: 1 });
    const cancelled = await lead(client, p, mod, members[2]!, { status: 'cancelled', attempts: 2 });
    const unknown = await lead(client, p, mod, members[3]!, { status: 'failed_delivery', attempts: 7 });
    const delivered = await lead(client, p, mod, members[4]!, { status: 'delivered', deliveredAtSql: "now() - interval '5 days'" });
    // NOT listed: never attempted (due, and cancelled by the sweep before any attempt), and an attempted lead nobody withdrew.
    const neverDue = await lead(client, p, mod, members[5]!, { status: 'due' });
    const neverCancelled = await lead(client, p, mod, members[6]!, { status: 'cancelled' });
    const attemptedKept = await lead(client, p, mod, members[7]!, { status: 'cancelled', attempts: 1 });
    const revoke = async (consentId: string, hoursAgo: number) =>
      client.query(`UPDATE consent_records SET revoked_at = now() - make_interval(hours => $2), revocation_reason = 'x' WHERE consent_id = $1`, [consentId, hoursAgo]);
    // Distinct instants so the order is fixed (one transaction has one now()).
    await revoke(inFlight.consentId, 1);
    await revoke(lapsed.consentId, 2);
    await revoke(cancelled.consentId, 3);
    await revoke(unknown.consentId, 4);
    await revoke(delivered.consentId, 5);
    await revoke(neverDue.consentId, 6);
    await revoke(neverCancelled.consentId, 7);
    void attemptedKept;
    const day = (h: number) => istDay(client, `now() - interval '${h} hours'`);
    const deliveredOn = await istDay(client, "now() - interval '5 days'");
    await enterAppScope(client, p);
    const rows = await listInterestsWithdrawnAfterDelivery(client, { pariwarId: p, moduleId: toModuleId(mod) });
    await client.query('RESET ROLE');
    expect(rows).toEqual([
      { leadId: inFlight.leadId, deliveredOn: null, withdrawnOn: await day(1) },
      { leadId: lapsed.leadId, deliveredOn: null, withdrawnOn: await day(2) },
      { leadId: cancelled.leadId, deliveredOn: null, withdrawnOn: await day(3) },
      { leadId: unknown.leadId, deliveredOn: null, withdrawnOn: await day(4) },
      { leadId: delivered.leadId, deliveredOn, withdrawnOn: await day(5) },
    ]);
  });
});
