// The nominee's name on BOTH drive lists — live-DB integration. Story 11b.23 (AC 1-4).
//
// What nothing cheaper proves: the name is stored encrypted under a class label, and a reader that uses another label fails every
// time — quietly, because both lists then show no name. Until this story both lists used the wrong label (`member_kyc`), and every
// test was green because the FIXTURE used it too. So the first test here writes the name through the REAL route and only then reads.
//
//   · AC 3 — the real writer, end to end: two accounts with two DIFFERENT holder names, recorded through
//     `POST /api/v1/member/claims/:claimCaseId/nominee-bank`, then the drive read on four surfaces. All four give the FIRST name.
//   · AC 4 — a value that cannot be read costs only the name: corrupt, and encrypted as `member_kyc`. The second one is the leg that
//     goes red if someone puts back the wrong class in the readers AND the fixture together.
//
// Rows are found by their identifier, never by position, and no global count is asserted.

import { randomUUID } from 'node:crypto';

import { NOMINEE_BANK_DECRYPT_FAILED_SENTINEL } from '@twt/contracts';
import { ids, pool as poolDomain } from '@twt/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { closeScopeTx, openScopeTx } from '../../../src/modules/multi-tenant/scope-tx.js';
import { createTestApp, hasDatabase, teardown, type TestApp } from '../_setup.js';
import { account, inject, seedMember, setupClaim, token } from '../claims/_nominee-bank-fixture.js';
import { seedDrives } from '../public-pages/_fixture.js';

const PUBLIC_LIST = (pariwarId: string): string => `/api/v1/p/${pariwarId}/public-pages/sahyog-drive`;
const PUBLIC_DRIVE = (pariwarId: string, driveToken: string): string =>
  `/api/v1/p/${pariwarId}/public-pages/sahyog-vivran/${encodeURIComponent(driveToken)}`;
const MEMBER_LIST = '/api/v1/member/drive-list';
const MEMBER_DRIVE = (driveToken: string): string => `/api/v1/member/drive-detail/${encodeURIComponent(driveToken)}`;

interface ListRow {
  readonly poolCanonicalIdentifier: string;
  readonly nomineeName: string | null;
}

interface ListResult {
  readonly rows: ListRow[];
  /** The whole response text — what a "this never appears" assertion must read. */
  readonly text: string;
}

async function readList(t: TestApp, url: string, bearer?: string): Promise<ListResult> {
  const res = await t.app.inject({
    method: 'GET',
    url,
    ...(bearer === undefined ? {} : { headers: { authorization: `Bearer ${bearer}` } }),
  });
  expect(res.statusCode, `${url} returned ${String(res.statusCode)}: ${res.body}`).toBe(200);
  return { rows: (res.json() as { items: ListRow[] }).items, text: res.body };
}

function rowOf(list: ListResult, canonicalIdentifier: string): ListRow {
  const row = list.rows.find((r) => r.poolCanonicalIdentifier === canonicalIdentifier);
  if (row === undefined) throw new Error(`drive ${canonicalIdentifier} is not on the list`);
  return row;
}

/**
 * Put a `live` pool on an existing claim. ⚠ THE POOL ROW IS SEEDED (as `seedDrives` does), not opened by the real producer: this
 * test is about how the name is written and read, not about how a drive opens. The bank details are recorded BEFORE this, while the
 * claim is still in a state that accepts them; the claim's own state is not moved.
 */
async function seedLivePool(
  t: TestApp,
  pariwarId: string,
  claimCaseId: string,
): Promise<{ canonicalIdentifier: string; publicToken: string }> {
  const canonicalIdentifier = `P-2026-12-${randomUUID().slice(0, 6)}`;
  const publicToken = poolDomain.mintPoolPublicToken();
  const scopeTx = await openScopeTx(t.deps, pariwarId);
  try {
    await scopeTx.client.query("SET LOCAL app.pool_state_writer = 'on'");
    await scopeTx.client.query(
      `INSERT INTO pools (pool_id, pariwar_id, cycle_id, claim_case_id, pool_index,
                          pool_canonical_identifier, support_category, benefit_mechanism,
                          fixed_amount, current_state, state_event_version, public_token)
       VALUES ($1, $2, $3, $4, 0, $5, 'death_support', 'pool', 100, 'live', 1, $6)`,
      [ids.poolId(randomUUID()), pariwarId, randomUUID(), claimCaseId, canonicalIdentifier, publicToken],
    );
    await scopeTx.client.query("SET LOCAL app.pool_state_writer = 'off'");
    await closeScopeTx(scopeTx, true);
  } catch (err) {
    await closeScopeTx(scopeTx, false);
    throw err;
  }
  return { canonicalIdentifier, publicToken };
}

describe.skipIf(!hasDatabase)('Story 11b.23 AC 3 — a name written by the REAL route shows on all four surfaces', () => {
  const FIRST = 'Kamla Devi Verma';
  const SECOND = 'Suresh Prasad Yadav';
  let t: TestApp;
  let pariwarId: string;
  let drive: { canonicalIdentifier: string; publicToken: string };
  /** A SECOND member of the same Pariwar — not the filer — reads the member surfaces. */
  let readerToken: string;

  beforeAll(async () => {
    t = await createTestApp();
    const c = await setupClaim(t);
    pariwarId = c.pariwarId;
    const recorded = await inject(t, 'POST', `/api/v1/member/claims/${c.claimCaseId}/nominee-bank`, {
      payload: {
        accounts: [
          account({ accountHolderName: FIRST }),
          account({ accountHolderName: SECOND, accountNumber: '987654321098', ifsc: 'HDFC0000001' }),
        ],
      },
      token: token(t, c.memberId, pariwarId),
    });
    expect(recorded.status, JSON.stringify(recorded.body)).toBe(201);
    drive = await seedLivePool(t, pariwarId, c.claimCaseId);
    const reader = await seedMember(t, { pariwarId });
    readerToken = token(t, reader.memberId, pariwarId);
  });
  afterAll(async () => {
    await teardown(t);
  });

  it('AC 1 — the PUBLIC list shows the first account holder, and never the second', async () => {
    const list = await readList(t, PUBLIC_LIST(pariwarId));
    expect(rowOf(list, drive.canonicalIdentifier).nomineeName).toBe(FIRST);
    expect(list.text).not.toContain(SECOND);
  });

  it("AC 2 — the MEMBERS' list shows the same name for the same drive, and never the second", async () => {
    const list = await readList(t, MEMBER_LIST, readerToken);
    expect(rowOf(list, drive.canonicalIdentifier).nomineeName).toBe(FIRST);
    expect(list.text).not.toContain(SECOND);
  });

  it('control — the PUBLIC single-drive route gives the same first name', async () => {
    const res = await inject(t, 'GET', PUBLIC_DRIVE(pariwarId, drive.publicToken));
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    const accounts = (res.body as { drive: { nomineeBankAccounts: { accountHolderName: string }[] } }).drive.nomineeBankAccounts;
    expect(accounts[0]?.accountHolderName).toBe(FIRST);
  });

  it("control — the MEMBERS' single-drive route gives the same first name", async () => {
    const res = await inject(t, 'GET', MEMBER_DRIVE(drive.publicToken), { token: readerToken });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body['nomineeName']).toBe(FIRST);
  });
});

describe.skipIf(!hasDatabase)('Story 11b.23 AC 4 — a value that cannot be read costs only the name, on each list', () => {
  // One Pariwar, one drive per case: one seed serves both lists. The names differ so a shown name says which drive it came from.
  const suffix = randomUUID().slice(0, 6);
  const RIGHT = { id: `P-R-${suffix}`, name: 'Geeta Rani Mishra' };
  const CORRUPT = { id: `P-C-${suffix}` };
  const WRONG_CLASS = { id: `P-W-${suffix}`, name: 'Radha Kumari Singh' };
  const NO_DETAILS = { id: `P-N-${suffix}` };
  let t: TestApp;
  let lists: Record<'public' | 'members', () => Promise<ListResult>>;

  beforeAll(async () => {
    t = await createTestApp();
    const { pariwarId } = await seedDrives(t, [
      { legalName: 'Rajesh Kumar Sharma', poolState: 'live', canonicalIdentifier: RIGHT.id, nomineeName: RIGHT.name },
      { legalName: 'Mohan Lal Gupta', poolState: 'live', canonicalIdentifier: CORRUPT.id, nomineeCiphertextCorrupt: true },
      {
        legalName: 'Dinesh Chandra Joshi',
        poolState: 'closed',
        canonicalIdentifier: WRONG_CLASS.id,
        nomineeName: WRONG_CLASS.name,
        nomineeNameWrongClass: true,
      },
      { legalName: 'Harish Kumar Pandey', poolState: 'closed', canonicalIdentifier: NO_DETAILS.id },
    ]);
    const reader = await seedMember(t, { pariwarId });
    lists = {
      public: () => readList(t, PUBLIC_LIST(pariwarId)),
      members: () => readList(t, MEMBER_LIST, token(t, reader.memberId, pariwarId)),
    };
  });
  afterAll(async () => {
    await teardown(t);
  });

  for (const which of ['public', 'members'] as const) {
    it(`${which} list — the readable name in the same Pariwar DOES show (so the nulls below mean something)`, async () => {
      expect(rowOf(await lists[which](), RIGHT.id).nomineeName).toBe(RIGHT.name);
    });

    it(`${which} list — (a) a CORRUPT value: the row stays, the name is null, no failure text`, async () => {
      const list = await lists[which]();
      expect(rowOf(list, CORRUPT.id).nomineeName).toBeNull();
      expect(list.text).not.toContain(NOMINEE_BANK_DECRYPT_FAILED_SENTINEL);
    });

    it(`${which} list — (b) a value encrypted as member_kyc: the row stays, the name is null, no failure text`, async () => {
      const list = await lists[which]();
      expect(rowOf(list, WRONG_CLASS.id).nomineeName).toBeNull();
      expect(list.text).not.toContain(WRONG_CLASS.name);
      expect(list.text).not.toContain(NOMINEE_BANK_DECRYPT_FAILED_SENTINEL);
    });

    it(`${which} list — a drive with NO bank details: the row stays, the name is null`, async () => {
      expect(rowOf(await lists[which](), NO_DETAILS.id).nomineeName).toBeNull();
    });
  }
});
