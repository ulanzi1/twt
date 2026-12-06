// Story 12.6 (`2026-12-04-552` QE3, QE11; AC2; 12.1 C2 (c), (d); 12.5b KB-5) — `selectDueArchiveModules`: the archive
// sweep's UNSCOPED, CROSS-TENANT due scan at DB `now()`. Live DB.
//
// Story TR3 — every row here is PLANTED inside the spec's rolled-back transaction (the guarded raw INSERT, then guarded
// projected UPDATEs) and the scan runs on THAT client, so a planted row may carry a PAST `valid_until` directly — no
// `asOf`, no waiting. Past ends are planted FAR in the past (1999 / 2000): the scan is global and ordered oldest end first
// under `LIMIT 500`, so they sort ahead of any committed leftovers. ⚠ A planted row has NO event stream — these legs never
// call `archiveModule` (that is `archive-sweep.spec.ts`'s, on real streams). `asOf` serves ONLY "⛔ selected" legs.
// Every assertion is on THIS spec's own ids (TR13: the scan is cross-tenant and other files leave committed rows behind).

import { randomUUID } from 'node:crypto';

import type pg from 'pg';
import { describe, expect, it } from 'vitest';

import { MODULE_ARCHIVE_SCAN_LIMIT, selectDueArchiveModules, type DueArchiveModule } from '../../../src/marketplace/archive-sweep.js';
import { getTx, hasDatabase, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { RAW_INSERT_SQL, rawInsertParams, rawInsertSqlWith, seedPartner } from './_fixtures.js';
import { insertHandoffRaw, seedLeadConsent, seedMemberRow } from './_lead-handoff-fixtures.js';

const GUARD_ON = "SET LOCAL app.marketplace_module_state_writer = 'on'";
const WINDOW = "now() - interval '1 hour', now() + interval '1 hour', $4,";

interface PlantOpts {
  readonly state: 'draft' | 'scheduled' | 'active' | 'archived';
  /** `[valid_from, valid_until]` as SQL expressions; default the RAW_INSERT window (open now, 1 h either side). */
  readonly window?: readonly [string, string];
  readonly capacity?: number | null;
  /** Places taken (each a guarded active → active −1, the only drop rule (g) allows). */
  readonly taken?: number;
  readonly route?: 'partner_form';
}

/** Plant a module for `pariwarId` in the shape `o` asks for. Returns its id. */
async function plant(client: pg.PoolClient, pariwarId: string, o: PlantOpts): Promise<string> {
  const id = randomUUID();
  await client.query(GUARD_ON);
  let text = o.route === 'partner_form' ? rawInsertSqlWith({ route: 'partner_form' }) : RAW_INSERT_SQL;
  if (o.window !== undefined) {
    expect(text).toContain(WINDOW);
    text = text.replace(WINDOW, `${o.window[0]}, ${o.window[1]}, $4,`);
  }
  const capacity = o.route === 'partner_form' ? null : o.capacity === undefined ? 5 : o.capacity;
  await client.query(text, rawInsertParams(id, pariwarId, { partnerId: await seedPartner(client, pariwarId), capacity }));
  const step = (to: string, reason: string | null = null): Promise<pg.QueryResult> =>
    client.query(
      `UPDATE marketplace_modules SET current_state = $2, archive_reason = $3,
              state_event_version = state_event_version + 1 WHERE module_id = $1`,
      [id, to, reason],
    );
  if (o.state === 'scheduled') await step('scheduled');
  if (o.state === 'active' || o.state === 'archived' || (o.taken ?? 0) > 0) await step('active');
  for (let i = 0; i < (o.taken ?? 0); i += 1) {
    await client.query(
      'UPDATE marketplace_modules SET slots_remaining = slots_remaining - 1, state_event_version = state_event_version + 1 WHERE module_id = $1',
      [id],
    );
  }
  if (o.state === 'archived') await step('archived', 'trustee_archived');
  return id;
}

/** One handoff row of `status` on `moduleId` (a member + a consent as its parents). */
async function handoff(client: pg.PoolClient, pariwarId: string, moduleId: string, status: string): Promise<void> {
  const memberId = await seedMemberRow(client, pariwarId);
  const leadId = randomUUID();
  const consentId = await seedLeadConsent(client, pariwarId, { subjectId: memberId, artifactRef: leadId });
  // The words the real transitions write (lead-handoff.ts; the 0215 `_status_detail_check` grammar).
  const outcomeDetail =
    status === 'delivered'
      ? 'delivered:http_2xx:200'
      : status === 'failed_delivery'
        ? 'failed_delivery:outcome_unknown'
        : status === 'cancelled'
          ? 'cancelled:consent_revoked'
          : null;
  await insertHandoffRaw(client, { pariwarId, partnerId: '', moduleId, memberId, leadId, consentId }, { status, outcomeDetail });
}

const PAST = (n: number): readonly [string, string] => [`'1999-01-01'::timestamptz`, `'2000-01-0${String(n)}'::timestamptz`];

/** The rows of `due` that are `mine`, in scan order. */
const only = (due: readonly DueArchiveModule[], mine: readonly string[]): DueArchiveModule[] =>
  due.filter((d) => mine.includes(d.moduleId));

describe.skipIf(!hasDatabase)('selectDueArchiveModules — the due scan (AC2)', () => {
  setupLiveDb();

  it('selects past-end draft / scheduled / active (valid_until_reached) and an active 0-place offer (slot_capacity_exhausted); a module in BOTH once, as valid_until_reached; oldest end first', async () => {
    const { client } = getTx();
    const P = randomUUID();
    const Q = randomUUID(); // the scan is UNSCOPED: a second Pariwar in the same result
    const draftPast = await plant(client, P, { state: 'draft', window: PAST(1) });
    const scheduledPast = await plant(client, Q, { state: 'scheduled', window: PAST(2) });
    const activePast = await plant(client, P, { state: 'active', window: PAST(3) });
    const bothPastAndFull = await plant(client, P, { state: 'active', window: PAST(4), capacity: 1, taken: 1 });
    const fullInWindow = await plant(client, Q, { state: 'active', capacity: 2, taken: 2 });
    const mine = [draftPast, scheduledPast, activePast, bothPastAndFull, fullInWindow];

    const due = only(await selectDueArchiveModules(client), mine);
    expect(due).toEqual([
      { pariwarId: P, moduleId: draftPast, reason: 'valid_until_reached' },
      { pariwarId: Q, moduleId: scheduledPast, reason: 'valid_until_reached' },
      { pariwarId: P, moduleId: activePast, reason: 'valid_until_reached' },
      { pariwarId: P, moduleId: bothPastAndFull, reason: 'valid_until_reached' }, // ⛔ also slot_capacity_exhausted
      { pariwarId: Q, moduleId: fullInWindow, reason: 'slot_capacity_exhausted' },
    ]);
  });

  it('does NOT select: an archived module past its end; an active one in its window with places; an uncapped one; a partner_form one in its window (KB-5); a draft / scheduled in its window', async () => {
    const { client } = getTx();
    const P = randomUUID();
    const mine = [
      await plant(client, P, { state: 'archived', window: PAST(5) }),
      await plant(client, P, { state: 'archived', capacity: 1, taken: 1 }),
      await plant(client, P, { state: 'active', capacity: 5, taken: 4 }), // one place left
      await plant(client, P, { state: 'active', capacity: null }),
      await plant(client, P, { state: 'active', route: 'partner_form' }),
      await plant(client, P, { state: 'draft' }),
      await plant(client, P, { state: 'scheduled' }),
    ];
    expect(only(await selectDueArchiveModules(client), mine)).toEqual([]);
  });

  it('KB-5: a partner_form offer is archived only at its end — arm 1 selects it then', async () => {
    const { client } = getTx();
    const P = randomUUID();
    const ended = await plant(client, P, { state: 'active', route: 'partner_form', window: PAST(6) });
    expect(only(await selectDueArchiveModules(client), [ended])).toEqual([
      { pariwarId: P, moduleId: ended, reason: 'valid_until_reached' },
    ]);
  });

  it('QE11 (B): ⛔ while a send is pending (due / attempting) — and selected once every send has settled (delivered / failed / cancelled)', async () => {
    const { client } = getTx();
    const P = randomUUID();
    const pastDue = await plant(client, P, { state: 'active', window: PAST(7) });
    await handoff(client, P, pastDue, 'due');
    const fullDue = await plant(client, P, { state: 'active', capacity: 1, taken: 1 });
    await handoff(client, P, fullDue, 'due');
    const pastAttempting = await plant(client, P, { state: 'active', window: PAST(7) });
    await handoff(client, P, pastAttempting, 'attempting');
    // A pending send among settled ones still holds the archive back.
    const pastMixed = await plant(client, P, { state: 'active', window: PAST(7) });
    await handoff(client, P, pastMixed, 'delivered');
    await handoff(client, P, pastMixed, 'due');
    const waiting = [pastDue, fullDue, pastAttempting, pastMixed];
    expect(only(await selectDueArchiveModules(client), waiting)).toEqual([]);

    // Each pending row settles by a transition the 0215 guard allows (as the transport would) — and the offer is selected,
    // same reason rule: `pastDue`'s send is cancelled (the member took the interest back), `fullDue`'s is claimed and delivered.
    await client.query(
      `UPDATE marketplace_lead_handoffs SET status = 'cancelled', outcome_detail = 'cancelled:consent_revoked',
              member_fields_ciphertext = NULL, updated_at = now() WHERE module_id = $1`,
      [pastDue],
    );
    await client.query(
      `UPDATE marketplace_lead_handoffs SET status = 'attempting', claim_token = $2, claimed_at = now(), attempt_count = 1,
              updated_at = now() WHERE module_id = $1`,
      [fullDue, randomUUID()],
    );
    expect(only(await selectDueArchiveModules(client), [fullDue])).toEqual([]); // `attempting` is still pending
    await client.query(
      `UPDATE marketplace_lead_handoffs SET status = 'delivered', outcome_detail = 'delivered:http_2xx:200', delivered_at = now(),
              claim_token = NULL, claimed_at = NULL, updated_at = now() WHERE module_id = $1`,
      [fullDue],
    );
    expect(only(await selectDueArchiveModules(client), [pastDue, fullDue])).toEqual([
      { pariwarId: P, moduleId: pastDue, reason: 'valid_until_reached' },
      { pariwarId: P, moduleId: fullDue, reason: 'slot_capacity_exhausted' },
    ]);

    // Settled in every final way: selected.
    const settled: string[] = [];
    for (const status of ['delivered', 'failed_delivery', 'cancelled']) {
      const m = await plant(client, P, { state: 'active', window: PAST(8) });
      await handoff(client, P, m, status);
      settled.push(m);
    }
    expect(only(await selectDueArchiveModules(client), settled).map((d) => d.moduleId).sort()).toEqual([...settled].sort());
  });

  it('asOf (test-only, ⛔ selected legs): before a planted end the module is not due; at the real clock an open window is not due', async () => {
    const { client } = getTx();
    const P = randomUUID();
    const ended = await plant(client, P, { state: 'active', window: PAST(9) });
    const open = await plant(client, P, { state: 'active' });
    expect(only(await selectDueArchiveModules(client, { asOf: new Date('1999-06-01T00:00:00Z') }), [ended, open])).toEqual([]);
    expect(only(await selectDueArchiveModules(client), [ended, open]).map((d) => d.moduleId)).toEqual([ended]);
  });

  // ~2,000 round trips (3 + 501 plants, four queries each): an explicit timeout, as the sibling live specs set (the 5 s default is
  // for one-statement legs, and a loaded runner must not turn a slow plant loop into a "clamp regression").
  it('limit: clamped to 500; a small limit keeps the OLDEST ends', { timeout: 30_000 }, async () => {
    const { client } = getTx();
    const P = randomUUID();
    const first = await plant(client, P, { state: 'draft', window: [`'1998-01-01'::timestamptz`, `'1998-06-01'::timestamptz`] });
    const second = await plant(client, P, { state: 'draft', window: [`'1998-01-01'::timestamptz`, `'1998-07-01'::timestamptz`] });
    const third = await plant(client, P, { state: 'draft', window: [`'1998-01-01'::timestamptz`, `'1998-08-01'::timestamptz`] });
    expect((await selectDueArchiveModules(client, { limit: 2 })).map((d) => d.moduleId)).toEqual([first, second]);
    // The CLAMP — not the amount of data — is what stops a bigger limit (12.6 review R12.6-7): a `limit: 10_000` over fewer
    // rows than the cap passes with the clamp removed. So plant PAST the cap; every row is 1998-dated, so the 500 returned
    // are all this spec's (they sort ahead of anything real). ⚠ The 500 is a LITERAL here, on purpose: the contract is "at
    // most 500 a tick", so a changed `cap` constant must fail this test, not move it (the constant is pinned beside it).
    expect(MODULE_ARCHIVE_SCAN_LIMIT).toEqual({ default: 500, cap: 500 });
    const planted = new Set<string>([first, second, third]);
    for (let i = 0; i < 501; i += 1) {
      planted.add(await plant(client, P, { state: 'draft', window: [`'1998-01-01'::timestamptz`, `'1998-09-01'::timestamptz`] }));
    }
    const all = await selectDueArchiveModules(client, { limit: 10_000 });
    expect(all).toHaveLength(500);
    // Ids, not a boolean: a row that is not this spec's (an older committed leftover) names itself in the failure.
    expect(all.filter((d) => !planted.has(d.moduleId)).map((d) => d.moduleId)).toEqual([]);
  });
});
