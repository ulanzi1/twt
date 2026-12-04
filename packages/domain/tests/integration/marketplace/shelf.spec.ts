// Story 12.3 (Task 2; AC2, AC3 domain half, AC10 domain half; QE2, QE3 A, QE4, QE6, QE12 A, QE25) — the shelf, live. Per-test ROLLBACK.
// Every test runs in a FRESH random Pariwar, so committed rows from own-committing specs can never reach the page under test. Seeds run
// as the superuser; each act runs as `twt_app` under the Pariwar's scope (`enterAppScope`), on ONE client — the shape every route uses.

import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { bindScopedDb } from '../../../src/db.js';
import { createGeoTreeVersion } from '../../../src/geo-tree/index.js';
import { memberId as toMemberId, moduleId as toModuleId, pariwarId as toPariwarId, type PariwarId } from '../../../src/ids/index.js';
import { ModuleGenesisMissingError } from '../../../src/marketplace/errors.js';
import {
  EMPTY_SHELF_PAGE,
  SHELF_CANDIDATE_BATCH,
  SHELF_MAX_BATCHES,
  checkMemberMayUseOffer,
  decodeShelfCursor,
  filterCountableOffers,
  getModuleShelfPosition,
  listShelfModulesForMember,
  readOfferSectionPresence,
  setModuleShelfPosition,
  type ShelfPage,
} from '../../../src/marketplace/shelf.js';
import type { GeoTreeNodeJson } from '../../../src/schema/geo_tree_versions.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { enterAppScope, seedClaim, seedEvent } from '../_helpers.js';
import { HOUR_MS, seedPartner, txNow } from './_fixtures.js';
import { seedLeadConsent, seedMemberRow } from './_lead-handoff-fixtures.js';

type Client = ReturnType<typeof getTx>['client'];

const JOINED = [
  { type: 'member.signup_initiated' },
  { type: 'member.kyc_completed' },
  { type: 'member.vyawastha_shulk_paid' },
  { type: 'member.lock_in_expired', payload: { kyc_verified: true } },
];

async function memberEvents(client: Client, pariwarId: string, memberId: string, events: ReadonlyArray<{ type: string; payload?: unknown }>): Promise<void> {
  const tx = bindScopedDb(client);
  for (const [i, e] of events.entries()) {
    await seedEvent(tx, pariwarId, {
      streamId: memberId,
      eventType: e.type,
      payload: e.payload ?? {},
      eventVersion: i + 1,
      occurredAt: new Date(Date.now() - (events.length - i) * 60_000),
    });
  }
}

/** A joined (`active`) member with a posting in `district` and a name on record, unless told otherwise. */
async function member(
  client: Client,
  p: string,
  o: { events?: ReadonlyArray<{ type: string; payload?: unknown }>; district?: string | null; named?: boolean } = {},
): Promise<string> {
  const m = await seedMemberRow(client, p);
  await memberEvents(client, p, m, o.events ?? JOINED);
  const district = o.district === undefined ? 'Patna' : o.district;
  if (district !== null) {
    await client.query('INSERT INTO member_postings (member_id, pariwar_id, district) VALUES ($1, $2, $3)', [m, p, district]);
  }
  if (o.named !== false) {
    await client.query(
      `INSERT INTO member_kyc_profiles (member_id, pariwar_id, name_ciphertext, dob_ciphertext, verification_strength, source, trustee_verified)
       VALUES ($1, $2, 'enc:v1:name', 'enc:v1:dob', 'aadhaar_kyc', 'digilocker', false)`,
      [m, p],
    );
  }
  return m;
}

interface ModuleOpts {
  route?: 'trust_sends' | 'partner_form';
  state?: 'draft' | 'scheduled' | 'active' | 'archived';
  from?: string;
  until?: string;
  capacity?: number | null;
  slots?: number | null;
  scope?: unknown;
  eligibility?: unknown;
}

const ALL = { version: 1, scope: 'members-all' };
const NO_CLAUSES = { version: 1, clauses: [] };

/** A module row in ANY state, every content value chosen — the raw insert under the projector's guard (as the superuser). */
async function mod(client: Client, p: string, partnerId: string, o: ModuleOpts = {}): Promise<string> {
  const id = randomUUID();
  const route = o.route ?? 'trust_sends';
  const capacity = route === 'partner_form' ? null : o.capacity === undefined ? 5 : o.capacity;
  const slots = capacity === null ? null : o.slots === undefined ? capacity : o.slots;
  await client.query("SET LOCAL app.marketplace_module_state_writer = 'on'");
  await client.query(
    `INSERT INTO marketplace_modules (
       module_id, pariwar_id, partner_id, name_en, name_hi, description_en, description_hi, eligibility_filter, scope_filter,
       valid_from, valid_until, slot_capacity, lead_handoff_url, lead_handoff_signing_key_secret_name, branding_bundle,
       manifest_schema_version, lead_route, partner_form_url, current_state, state_event_version, slots_remaining, archive_reason, audit_id)
     VALUES ($1, $2, $3, 'Offer', 'ऑफ़र', 'About', 'विवरण', $4::jsonb, $5::jsonb, ${o.from ?? "now() - interval '1 hour'"},
       ${o.until ?? "now() + interval '1 hour'"}, $6, $7, $8, '{"version":1,"logo_object_key":null,"accent_color_hex":null}', 2, $9, $10,
       'draft', 1, $11, NULL, $12)`,
    [
      id,
      p,
      partnerId,
      JSON.stringify(o.eligibility ?? NO_CLAUSES),
      JSON.stringify(o.scope ?? ALL),
      capacity,
      route === 'trust_sends' ? 'https://leads.partner.example/x' : null,
      route === 'trust_sends' ? 'k' : null,
      route,
      route === 'partner_form' ? 'https://partner.example/apply?offer=x' : null,
      capacity === null ? null : capacity,
      randomUUID(),
    ],
  );
  const state = o.state ?? 'active';
  let version = 1;
  if (state !== 'draft') {
    version += 1;
    await client.query(
      `UPDATE marketplace_modules SET current_state = $2::marketplace_module_state, state_event_version = $3,
              archive_reason = CASE WHEN $2 = 'archived' THEN 'trustee_archived'::marketplace_module_archive_reason ELSE NULL END
        WHERE module_id = $1`,
      [id, state, version],
    );
  }
  // The guard lets `slots_remaining` drop by ONE per write (12.1 I3) — walk it down as the lead commands would.
  for (let left = capacity; left !== null && slots !== null && left > slots; left -= 1) {
    version += 1;
    await client.query('UPDATE marketplace_modules SET slots_remaining = $2, state_event_version = $3 WHERE module_id = $1', [id, left - 1, version]);
  }
  await client.query("SET LOCAL app.marketplace_module_state_writer = 'off'");
  return id;
}

/** Activate every `draft` module of `p` (the guarded projected UPDATE; the caller holds the writer guard). */
async function activateAllDrafts(client: Client, p: string): Promise<void> {
  await client.query(`UPDATE marketplace_modules SET current_state = 'active', state_event_version = 2 WHERE pariwar_id = $1 AND current_state = 'draft'`, [p]);
}

async function fresh(client: Client): Promise<{ p: PariwarId; partnerId: string }> {
  const p = toPariwarId(randomUUID());
  return { p, partnerId: await seedPartner(client, p) };
}

async function shelf(client: Client, p: PariwarId, memberId: string, o: { limit?: number; after?: string } = {}): Promise<ShelfPage> {
  return listShelfModulesForMember(bindScopedDb(client), client, {
    pariwarId: p,
    memberId: toMemberId(memberId),
    limit: o.limit,
    after: o.after === undefined ? undefined : decodeShelfCursor(o.after),
  });
}

const ids = (page: ShelfPage): string[] => page.items.map((i) => i.moduleId);

/** Every page, following `nextCursor` (bounded — a loop that never ends fails the test). */
async function allPages(client: Client, p: PariwarId, memberId: string, limit: number): Promise<{ pages: string[][]; flat: string[] }> {
  const pages: string[][] = [];
  let after: string | undefined;
  for (let n = 0; n < 50; n += 1) {
    const page = await shelf(client, p, memberId, { limit, after });
    pages.push(ids(page));
    if (page.nextCursor === null) return { pages, flat: pages.flat() };
    after = page.nextCursor;
  }
  throw new Error('the cursor chain did not end');
}

describe.skipIf(!hasDatabase)('Story 12.3 — the shelf page (AC2; QE2, QE3 A, QE25)', () => {
  setupLiveDb();

  it('AC2: only active, in-window offers with a place (or uncapped) — valid_until itself is NOT offerable, valid_from is (TR5)', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const shown = [
      await mod(client, p, partnerId), // active, capped 5 / 5
      await mod(client, p, partnerId, { route: 'partner_form' }), // uncapped
      await mod(client, p, partnerId, { capacity: 5, slots: 1 }), // one place left
      await mod(client, p, partnerId, { from: 'now()' }), // starts at this very instant
    ];
    const hidden = [
      await mod(client, p, partnerId, { capacity: 5, slots: 0 }), // the last place went (`-427` QE7)
      await mod(client, p, partnerId, { state: 'draft' }),
      await mod(client, p, partnerId, { state: 'scheduled' }),
      await mod(client, p, partnerId, { state: 'archived' }),
      await mod(client, p, partnerId, { from: "now() - interval '2 hours'", until: 'now()' }), // ends at this very instant
      await mod(client, p, partnerId, { from: "now() + interval '1 hour'", until: "now() + interval '2 hours'" }),
      await mod(client, p, partnerId, { from: "now() - interval '2 hours'", until: "now() - interval '1 second'" }), // still `active` (12.6 KC-3)
    ];
    const m = await member(client, p);
    await enterAppScope(client, p);
    const page = await shelf(client, p, m);
    expect([...ids(page)].sort()).toEqual([...shown].sort());
    for (const h of hidden) expect(ids(page)).not.toContain(h);
    expect(page.nextCursor).toBeNull();
  });

  it('AC2: order = positions (unpositioned last), then valid_from (to the microsecond), then id; pages chain with no gap or repeat', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const base = "now() - interval '3 hours'";
    const pos5 = await mod(client, p, partnerId, { from: base });
    const pos1 = await mod(client, p, partnerId, { from: base });
    const pos2 = await mod(client, p, partnerId, { from: base });
    // Unpositioned: two whose valid_from differ by ONE microsecond, and two sharing a valid_from (the id breaks the tie).
    const u1 = await mod(client, p, partnerId, { from: `${base} + interval '1 minute'` });
    const u2 = await mod(client, p, partnerId, { from: `${base} + interval '1 minute' + interval '1 microsecond'` });
    const tieA = await mod(client, p, partnerId, { from: `${base} + interval '2 minutes'` });
    const tieB = await mod(client, p, partnerId, { from: `${base} + interval '2 minutes'` });
    const [t1, t2] = [tieA, tieB].sort();
    for (const [id, position] of [
      [pos5, 5],
      [pos1, 1],
      [pos2, 2],
    ] as const) {
      await client.query(
        'INSERT INTO marketplace_module_shelf_positions (module_id, pariwar_id, position, set_by_actor_id, audit_id) VALUES ($1, $2, $3, $4, $5)',
        [id, p, position, randomUUID(), randomUUID()],
      );
    }
    const m = await member(client, p);
    await enterAppScope(client, p);
    const expected = [pos1, pos2, pos5, u1, u2, t1, t2];
    expect(ids(await shelf(client, p, m, { limit: 20 }))).toEqual(expected);
    // Pages of 2 (positioned / unpositioned straddle the page-2 boundary; the microsecond pair straddles page 2 / 3) and of 3.
    for (const limit of [2, 3]) {
      const { pages, flat } = await allPages(client, p, m, limit);
      expect(flat).toEqual(expected);
      expect(pages.length).toBeGreaterThanOrEqual(3);
      expect(new Set(flat).size).toBe(flat.length);
    }
  });

  it('AC2: the fill loop — early candidates out of the audience do not cut the page; the batch cap returns a next_cursor', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    // More out-of-audience candidates than one batch, ordered FIRST (positions 1…), then three in the audience.
    const outCount = SHELF_CANDIDATE_BATCH + 5;
    await client.query("SET LOCAL app.marketplace_module_state_writer = 'on'");
    await client.query(
      `WITH m AS (
         INSERT INTO marketplace_modules (module_id, pariwar_id, partner_id, name_en, name_hi, description_en, description_hi,
           eligibility_filter, scope_filter, valid_from, valid_until, slot_capacity, lead_handoff_url, lead_handoff_signing_key_secret_name,
           branding_bundle, manifest_schema_version, lead_route, partner_form_url, current_state, state_event_version, slots_remaining,
           archive_reason, audit_id)
         SELECT gen_random_uuid(), $1, $2, 'n', 'n', 'd', 'd', '{"version":1,"clauses":[]}', '{"version":1,"scope":"district","values":["Gaya"]}',
                now() - interval '1 hour', now() + interval '1 hour', NULL, NULL, NULL,
                '{"version":1,"logo_object_key":null,"accent_color_hex":null}', 2, 'partner_form', 'https://partner.example/a', 'draft', 1, NULL,
                NULL, gen_random_uuid()
           FROM generate_series(1, $3::int)
         RETURNING module_id)
       INSERT INTO marketplace_module_shelf_positions (module_id, pariwar_id, position, set_by_actor_id, audit_id)
       SELECT module_id, $1, row_number() OVER (ORDER BY module_id), gen_random_uuid(), gen_random_uuid() FROM m`,
      [p, partnerId, outCount],
    );
    await activateAllDrafts(client, p);
    await client.query("SET LOCAL app.marketplace_module_state_writer = 'off'");
    const inAudience = [
      await mod(client, p, partnerId, { route: 'partner_form' }),
      await mod(client, p, partnerId, { route: 'partner_form', from: "now() - interval '30 minutes'" }),
      await mod(client, p, partnerId, { route: 'partner_form', from: "now() - interval '20 minutes'" }),
    ];
    const m = await member(client, p);
    await enterAppScope(client, p);
    const first = await shelf(client, p, m, { limit: 2 });
    expect(ids(first)).toEqual(inAudience.slice(0, 2));
    expect(first.nextCursor).not.toBeNull();
    const second = await shelf(client, p, m, { limit: 2, after: first.nextCursor! });
    expect(ids(second)).toEqual([inAudience[2]]);
    expect(second.nextCursor).toBeNull();
    // The batch cap: more out-of-audience candidates than SHELF_MAX_BATCHES batches hold → an EMPTY page WITH a cursor, and following
    // the cursor still reaches the three.
    const more = SHELF_CANDIDATE_BATCH * SHELF_MAX_BATCHES;
    await client.query('RESET ROLE');
    await client.query("SET LOCAL app.marketplace_module_state_writer = 'on'");
    await client.query(
      `WITH m AS (
         INSERT INTO marketplace_modules (module_id, pariwar_id, partner_id, name_en, name_hi, description_en, description_hi,
           eligibility_filter, scope_filter, valid_from, valid_until, slot_capacity, lead_handoff_url, lead_handoff_signing_key_secret_name,
           branding_bundle, manifest_schema_version, lead_route, partner_form_url, current_state, state_event_version, slots_remaining,
           archive_reason, audit_id)
         SELECT gen_random_uuid(), $1, $2, 'n', 'n', 'd', 'd', '{"version":1,"clauses":[]}', '{"version":1,"scope":"district","values":["Gaya"]}',
                now() - interval '1 hour', now() + interval '1 hour', NULL, NULL, NULL,
                '{"version":1,"logo_object_key":null,"accent_color_hex":null}', 2, 'partner_form', 'https://partner.example/a', 'draft', 1, NULL,
                NULL, gen_random_uuid()
           FROM generate_series(1, $3::int)
         RETURNING module_id)
       INSERT INTO marketplace_module_shelf_positions (module_id, pariwar_id, position, set_by_actor_id, audit_id)
       SELECT module_id, $1, 1, gen_random_uuid(), gen_random_uuid() FROM m`,
      [p, partnerId, more],
    );
    await activateAllDrafts(client, p);
    await client.query("SET LOCAL app.marketplace_module_state_writer = 'off'");
    await enterAppScope(client, p);
    const capped = await shelf(client, p, m, { limit: 2 });
    expect(capped.items).toEqual([]);
    expect(capped.nextCursor).not.toBeNull();
    const { flat } = await allPages(client, p, m, 2);
    expect(flat).toEqual(inAudience);
  });

  it('AC2: the audience binds per offer — district hit / miss, a state scope through a published tree, an eligibility clause', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const at = await txNow(client);
    const node = (dimension: 'state' | 'district', value: string, parent: string | null): GeoTreeNodeJson => ({
      dimension,
      value,
      parent_dimension: parent === null ? null : 'state',
      parent_value: parent,
    });
    await enterAppScope(client, p);
    await createGeoTreeVersion(bindScopedDb(client), {
      pariwarId: p,
      nodes: [node('state', 'Bihar', null), node('district', 'Patna', 'Bihar')],
      effectiveAt: new Date(at.getTime() - HOUR_MS),
    });
    await client.query('RESET ROLE');
    const hit = await mod(client, p, partnerId, { scope: { version: 1, scope: 'district', values: ['Gaya', 'Patna'] } });
    const miss = await mod(client, p, partnerId, { scope: { version: 1, scope: 'district', values: ['patna'] } });
    const viaState = await mod(client, p, partnerId, { scope: { version: 1, scope: 'state', values: ['Bihar'] } });
    const clauseHit = await mod(client, p, partnerId, { eligibility: { version: 1, clauses: [{ kind: 'member_state_in', states: ['active'] }] } });
    const clauseMiss = await mod(client, p, partnerId, { eligibility: { version: 1, clauses: [{ kind: 'member_state_in', states: ['lock-in'] }] } });
    const m = await member(client, p);
    const nowhere = await member(client, p, { district: null });
    await enterAppScope(client, p);
    expect([...ids(await shelf(client, p, m))].sort()).toEqual([hit, viaState, clauseHit].sort());
    expect(ids(await shelf(client, p, m))).not.toContain(miss);
    expect(ids(await shelf(client, p, m))).not.toContain(clauseMiss);
    // No posting ⇒ no geo ⇒ in no district or state audience ("never in all"); members-all still reaches them.
    expect([...ids(await shelf(client, p, nowhere))].sort()).toEqual([clauseHit].sort());
  });

  it('AC2 / QE25: a member with no name on record sees partner_form offers but no trust_sends offer', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const pf = await mod(client, p, partnerId, { route: 'partner_form' });
    const ts = await mod(client, p, partnerId);
    const unnamed = await member(client, p, { named: false, events: [{ type: 'member.signup_initiated' }] });
    const named = await member(client, p);
    await enterAppScope(client, p);
    expect(ids(await shelf(client, p, unnamed))).toEqual([pf]);
    expect([...ids(await shelf(client, p, named))].sort()).toEqual([pf, ts].sort());
  });

  it('AC4 / QE25 (code review P13): the ACT path — checkMemberMayUseOffer refuses a member with no name on record on a trust_sends offer (not_in_audience) and admits them on a partner_form one; a named member is admitted on both', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const pf = await mod(client, p, partnerId, { route: 'partner_form' });
    const ts = await mod(client, p, partnerId);
    const unnamed = await member(client, p, { named: false, events: [{ type: 'member.signup_initiated' }] });
    const named = await member(client, p);
    await enterAppScope(client, p);
    const db = bindScopedDb(client);
    const check = (moduleId: string, m: string) => checkMemberMayUseOffer(db, client, { pariwarId: p, moduleId: toModuleId(moduleId), memberId: toMemberId(m) });
    expect(await check(ts, unnamed)).toEqual({ ok: false, refusal: 'not_in_audience' });
    expect((await check(pf, unnamed)).ok).toBe(true);
    expect((await check(ts, named)).ok).toBe(true);
    expect((await check(pf, named)).ok).toBe(true);
  });

  it('AC2 / I1: an item carries exactly the field pick; another Pariwar\'s offer never appears', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const other = await fresh(client);
    await mod(client, other.p, other.partnerId);
    const own = await mod(client, p, partnerId, { route: 'partner_form' });
    const m = await member(client, p);
    await enterAppScope(client, p);
    const page = await shelf(client, p, m);
    expect(ids(page)).toEqual([own]);
    expect(Object.keys(page.items[0]!).sort()).toEqual(
      ['descriptionEn', 'descriptionHi', 'interest', 'leadRoute', 'moduleId', 'nameEn', 'nameHi', 'partnerNameEn', 'partnerNameHi'].sort(),
    );
    expect(page.items[0]).toMatchObject({ leadRoute: 'partner_form', nameEn: 'Offer', nameHi: 'ऑफ़र', partnerNameHi: 'एचडीएफसी', interest: null });
    expect(JSON.stringify(page)).not.toMatch(/https?:|partner\.example|logo|accent/);
  });

  it('QE15: a trust_sends card carries the member\'s own interest dates (IST, from SQL); has_interests follows the member\'s own rows only', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const ts = await mod(client, p, partnerId);
    const m = await member(client, p);
    const other = await member(client, p);
    const leadId = randomUUID();
    const consentId = await seedLeadConsent(client, p, { subjectId: m, artifactRef: leadId });
    await client.query(
      `INSERT INTO marketplace_lead_handoffs (lead_id, pariwar_id, module_id, member_id, consent_id, envelope_version, member_fields_ciphertext, audit_id)
       VALUES ($1, $2, $3, $4, $5, 1, 'x', $6)`,
      [leadId, p, ts, m, consentId, randomUUID()],
    );
    const istToday = (await client.query<{ d: string }>("SELECT to_char(now() AT TIME ZONE 'Asia/Kolkata', 'YYYY-MM-DD') AS d")).rows[0]!.d;
    await enterAppScope(client, p);
    const page = await shelf(client, p, m);
    expect(page.items[0]!.interest).toEqual({ shownAt: istToday, withdrawnAt: null });
    expect(page.hasInterests).toBe(true);
    const theirs = await shelf(client, p, other);
    expect(theirs.items[0]!.interest).toBeNull();
    expect(theirs.hasInterests).toBe(false);
    await client.query('RESET ROLE');
    await client.query('UPDATE consent_records SET revoked_at = now() WHERE consent_id = $1', [consentId]);
    await enterAppScope(client, p);
    expect((await shelf(client, p, m)).items[0]!.interest).toEqual({ shownAt: istToday, withdrawnAt: istToday });
  });
});

describe.skipIf(!hasDatabase)('Story 12.3 — the standing stops on every read and act (AC3; QE6)', () => {
  setupLiveDb();

  const cases: ReadonlyArray<[string, (client: Client, p: string) => Promise<string>]> = [
    ['member_erased', (client, p) => member(client, p, { events: [...JOINED, { type: 'member.withdrawal_completed' }, { type: 'member.rtbf_anonymized' }] })],
    ['member_withdrawn', (client, p) => member(client, p, { events: [...JOINED, { type: 'member.withdrawal_completed' }] })],
    [
      'member_terminated',
      (client, p) =>
        member(client, p, {
          events: [
            ...JOINED,
            { type: 'member.moderation.suspended', payload: { reason_code: 'fraud' } },
            { type: 'member.moderation.terminated', payload: { reason_code: 'fraud' } },
          ],
        }),
    ],
    [
      'account_frozen',
      async (client, p) => {
        const m = await member(client, p);
        await seedEvent(bindScopedDb(client), p, {
          streamId: randomUUID(),
          eventType: 'claim.intake_initiated',
          payload: { deceased_member_id: m },
          occurredAt: new Date(Date.now() - 3_600_000),
        });
        return m;
      },
    ],
    [
      'death_reported',
      async (client, p) => {
        // Reported, then SETTLED (the freeze lifted) — still stopped (`-484` Q7 A, `-486` R4 A).
        const m = await member(client, p);
        const claimId = await seedClaim(bindScopedDb(client), p, { deceasedMemberId: m });
        await seedEvent(bindScopedDb(client), p, { streamId: claimId, eventType: 'claim.intake_initiated', payload: { deceased_member_id: m }, eventVersion: 1, occurredAt: new Date(Date.now() - 7_200_000) });
        await seedEvent(bindScopedDb(client), p, { streamId: claimId, eventType: 'claim.settled', payload: { deceased_member_id: m }, eventVersion: 2, occurredAt: new Date(Date.now() - 3_600_000) });
        return m;
      },
    ],
    ['member_not_in_pariwar', async (client) => member(client, toPariwarId(randomUUID()))],
  ];

  it.each(cases)('%s: the shelf is the empty page, every re-check refuses with that stop, a counts batch counts nothing; a control member is unaffected', async (stop, setup) => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const pf = await mod(client, p, partnerId, { route: 'partner_form' });
    const ts = await mod(client, p, partnerId);
    const m = await setup(client, p);
    const control = await member(client, p);
    // The stopped member's own interest exists — the list still says nothing about it (has_interests false).
    const leadId = randomUUID();
    const consentId = await seedLeadConsent(client, p, { subjectId: m, artifactRef: leadId });
    if (stop !== 'member_not_in_pariwar') {
      await client.query(
        `INSERT INTO marketplace_lead_handoffs (lead_id, pariwar_id, module_id, member_id, consent_id, envelope_version, member_fields_ciphertext, audit_id)
         VALUES ($1, $2, $3, $4, $5, 1, 'x', $6)`,
        [leadId, p, ts, m, consentId, randomUUID()],
      );
    }
    await enterAppScope(client, p);
    const db = bindScopedDb(client);
    expect(await shelf(client, p, m)).toEqual(EMPTY_SHELF_PAGE);
    for (const moduleId of [pf, ts]) {
      expect(await checkMemberMayUseOffer(db, client, { pariwarId: p, moduleId: toModuleId(moduleId), memberId: toMemberId(m) })).toEqual({
        ok: false,
        refusal: stop,
      });
    }
    expect(await filterCountableOffers(db, client, { pariwarId: p, memberId: toMemberId(m), moduleIds: [toModuleId(pf)] })).toEqual(new Set());
    // Control (TR22): the same transaction serves another member.
    expect([...ids(await shelf(client, p, control))].sort()).toEqual([pf, ts].sort());
    expect((await checkMemberMayUseOffer(db, client, { pariwarId: p, moduleId: toModuleId(pf), memberId: toMemberId(control) })).ok).toBe(true);
    expect(await filterCountableOffers(db, client, { pariwarId: p, memberId: toMemberId(control), moduleIds: [toModuleId(pf)] })).toEqual(new Set([pf]));
  });
});

describe.skipIf(!hasDatabase)('Story 12.3 — the C9 re-check and the counts batch\'s check (QE4, QE12 A)', () => {
  setupLiveDb();

  it('QE4: an act on an offer in the audience is allowed in ANY state (the offerable rule is the commands\', TR29); out of audience / unknown / another Pariwar\'s refuse', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const other = await fresh(client);
    const archived = await mod(client, p, partnerId, { state: 'archived' });
    const full = await mod(client, p, partnerId, { capacity: 2, slots: 0 });
    const ended = await mod(client, p, partnerId, { from: "now() - interval '2 hours'", until: "now() - interval '1 hour'" });
    const away = await mod(client, p, partnerId, { scope: { version: 1, scope: 'district', values: ['Gaya'] } });
    const theirs = await mod(client, other.p, other.partnerId);
    const m = await member(client, p);
    await enterAppScope(client, p);
    const db = bindScopedDb(client);
    const check = (moduleId: string) => checkMemberMayUseOffer(db, client, { pariwarId: p, moduleId: toModuleId(moduleId), memberId: toMemberId(m) });
    for (const id of [archived, full, ended]) {
      const r = await check(id);
      expect(r).toMatchObject({ ok: true, offer: { moduleId: id, leadRoute: 'trust_sends', nameEn: 'Offer', partnerNameHi: 'एचडीएफसी' } });
      expect(Object.keys((r as { offer: object }).offer).sort()).toEqual(['leadRoute', 'moduleId', 'nameEn', 'nameHi', 'partnerNameEn', 'partnerNameHi']);
    }
    expect(await check(away)).toEqual({ ok: false, refusal: 'not_in_audience' });
    expect(await check(theirs)).toEqual({ ok: false, refusal: 'not_found' });
    expect(await check(randomUUID())).toEqual({ ok: false, refusal: 'not_found' });
  });

  it('QE12 A: only offerable, in-audience partner_form offers of THIS Pariwar are countable; duplicates collapse', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const other = await fresh(client);
    const ok = await mod(client, p, partnerId, { route: 'partner_form' });
    const ts = await mod(client, p, partnerId);
    const ended = await mod(client, p, partnerId, { route: 'partner_form', from: "now() - interval '2 hours'", until: "now() - interval '1 hour'" });
    const away = await mod(client, p, partnerId, { route: 'partner_form', scope: { version: 1, scope: 'district', values: ['Gaya'] } });
    const archived = await mod(client, p, partnerId, { route: 'partner_form', state: 'archived' });
    const theirs = await mod(client, other.p, other.partnerId, { route: 'partner_form' });
    const m = await member(client, p);
    await enterAppScope(client, p);
    const got = await filterCountableOffers(bindScopedDb(client), client, {
      pariwarId: p,
      memberId: toMemberId(m),
      moduleIds: [ok, ok, ts, ended, away, archived, theirs, randomUUID()].map(toModuleId),
    });
    expect(got).toEqual(new Set([ok]));
  });
});

describe.skipIf(!hasDatabase)('Story 12.3 — the curated position (AC10 domain half; QE3 A)', () => {
  setupLiveDb();

  it('UPSERTs as twt_app (the second write replaces the first); 0 / 10000 / 1.5 refuse in JS; another Pariwar\'s module is ModuleGenesisMissingError', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    const other = await fresh(client);
    const own = await mod(client, p, partnerId, { state: 'draft' });
    const theirs = await mod(client, other.p, other.partnerId);
    await enterAppScope(client, p);
    const set = (moduleId: string, position: number) =>
      setModuleShelfPosition(client, { pariwarId: p, moduleId: toModuleId(moduleId), position, actorId: randomUUID(), auditId: randomUUID() });
    expect(await getModuleShelfPosition(client, { pariwarId: p, moduleId: toModuleId(own) })).toBeNull();
    await set(own, 3);
    await set(own, 9999);
    expect(await getModuleShelfPosition(client, { pariwarId: p, moduleId: toModuleId(own) })).toBe(9999);
    for (const bad of [0, 10_000, 1.5, Number.NaN]) await expect(set(own, bad)).rejects.toBeInstanceOf(RangeError);
    await expect(set(theirs, 1)).rejects.toBeInstanceOf(ModuleGenesisMissingError);
    await client.query('RESET ROLE');
    expect((await client.query('SELECT position FROM marketplace_module_shelf_positions WHERE module_id = ANY($1::uuid[])', [[own, theirs]])).rows).toEqual([
      { position: 9999 },
    ]);
  });
});


// Story 12.6 (`2026-12-04-552` QE10; AC6; I1; G22) — ⛔ member surface counts an ARCHIVED offer. The three readers below are the ONLY
// member-side counters of offers, so this covers the epic's "archived modules don't appear in member-facing aggregates as active (Story
// 9.5 / 11b.3)" clause in full. Each reader's answer is the SAME either side of the archive: the shelf's own rule (KC-3) already hides an
// offer that ended or is full while it is still `active` — the sweep only makes the record agree (I1: `shelf.ts` unchanged).
describe.skipIf(!hasDatabase)('Story 12.6 — an archived offer on the member surfaces (AC6)', () => {
  setupLiveDb();

  /** The guarded UPDATE the projector issues for `module.archived` (the sweep's two automatic reasons). */
  async function archive(client: Client, moduleId: string, reason: 'valid_until_reached' | 'slot_capacity_exhausted'): Promise<void> {
    await client.query("SET LOCAL app.marketplace_module_state_writer = 'on'");
    await client.query(
      `UPDATE marketplace_modules SET current_state = 'archived', archive_reason = $2::marketplace_module_archive_reason,
              state_event_version = state_event_version + 1 WHERE module_id = $1`,
      [moduleId, reason],
    );
    await client.query("SET LOCAL app.marketplace_module_state_writer = 'off'");
  }

  it('the shelf, the section presence and the counts check exclude an ended and a full offer — before AND after the archive', async () => {
    const { client } = getTx();
    const { p, partnerId } = await fresh(client);
    // The counts check counts ONLY `partner_form` offers (KB-8), and a `partner_form` offer has no places (KB-5) — so the ended
    // offer is a `partner_form` one (else the counts leg would pass on the route alone), and the full one is `trust_sends`.
    const ended = await mod(client, p, partnerId, {
      route: 'partner_form',
      from: "now() - interval '2 hours'",
      until: "now() - interval '1 second'",
    });
    const full = await mod(client, p, partnerId, { capacity: 2, slots: 0 });
    const m = await member(client, p);
    // Control (so each leg can fail): the same member's shelf in ANOTHER Pariwar holds one open offer.
    const { p: q, partnerId: partnerQ } = await fresh(client);
    const open = await mod(client, q, partnerQ, { route: 'partner_form' });
    const mq = await member(client, q);

    const read = async (): Promise<{ shelf: string[]; present: boolean; countable: ReadonlySet<string> }> => {
      await enterAppScope(client, p);
      const db = bindScopedDb(client);
      const out = {
        shelf: ids(await shelf(client, p, m)),
        present: await readOfferSectionPresence(db, client, { pariwarId: p, memberId: toMemberId(m) }),
        countable: await filterCountableOffers(db, client, {
          pariwarId: p,
          memberId: toMemberId(m),
          moduleIds: [toModuleId(ended)],
        }),
      };
      await client.query('RESET ROLE');
      return out;
    };
    const hidden = { shelf: [], present: false, countable: new Set() };

    expect(await read()).toEqual(hidden); // still `active` — the shelf's own rule hides both (KC-3)
    await archive(client, ended, 'valid_until_reached');
    await archive(client, full, 'slot_capacity_exhausted');
    const rows = await client.query('SELECT module_id, current_state FROM marketplace_modules WHERE module_id = ANY($1::uuid[])', [[ended, full]]);
    expect(rows.rows.map((r: { current_state: string }) => r.current_state)).toEqual(['archived', 'archived']);
    expect(await read()).toEqual(hidden); // archived — the same answer

    await enterAppScope(client, q);
    const db = bindScopedDb(client);
    expect(ids(await shelf(client, q, mq))).toEqual([open]);
    expect(await readOfferSectionPresence(db, client, { pariwarId: q, memberId: toMemberId(mq) })).toBe(true);
    expect(await filterCountableOffers(db, client, { pariwarId: q, memberId: toMemberId(mq), moduleIds: [toModuleId(open)] })).toEqual(
      new Set([open]),
    );
  });
});
