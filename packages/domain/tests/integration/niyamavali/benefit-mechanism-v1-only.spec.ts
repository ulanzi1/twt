// benefit_mechanism — v1 writes only `pool` (Story 14.5, AC-3 / AC-4; D2 = A, D3 = A) — live-DB.
//
// Ratified ADR-0015: "v1 ships only `pool`-tagged rules". Before 14.5 nothing at runtime enforced it.
// This spec proves both layers, each refusal beside its passing twin (a rejection test without a
// control proves nothing):
//
//   DB      — migration 0238's named CHECKs on `clause_versions`, `clause_drafts`, `pools`: an INSERT or
//             UPDATE to `reserve` → SQLSTATE 23514 naming the constraint. On `clause_versions` an
//             UPDATE meets the BEFORE UPDATE immutability trigger FIRST (23000 — 0228's precedent), so
//             the CHECK there is proven by INSERT.
//   Domain  — the create paths throw `BenefitMechanismNotPermittedError` (D2) before any SQL; the amend
//             paths throw `BenefitMechanismImmutableError` (D3) for a SUPPLIED different value, while an
//             OMITTED one inherits.
//
// ⚠ A refused statement aborts the transaction, so every DB refusal is asserted inside a SAVEPOINT and
// asserts the REASON (SQLSTATE + constraint), ⛔ only "it threw" — and the control runs after the
// ROLLBACK TO SAVEPOINT, which would fail (25P02) if the rollback were missing.
//
// Runs as the Docker superuser (RLS bypassed): the CONSTRAINTS and GUARDS are under test, not RLS.

import { describe, expect, it } from 'vitest';
import type pg from 'pg';

import { clauseId as toClauseId } from '../../../src/ids/index.js';
import {
  BenefitMechanismImmutableError,
  BenefitMechanismNotPermittedError,
  amendClause,
  assertDraftBenefitMechanismPublishable,
  createClause,
  createDraft,
  mergeClauses,
  splitClause,
  updateDraft,
} from '../../../src/niyamavali/index.js';
import { V1_PERMITTED_BENEFIT_MECHANISMS } from '../../../src/schema/clause_versions.js';
import { hasDatabase, getTx, setupLiveDb } from '../../../src/test-utils/integration-setup.js';
import { PARIWAR_A, seedClauseVersion, seedPool } from '../_helpers.js';

const AUTHOR = '22222222-2222-2222-2222-222222222222';
const EFFECTIVE = new Date('2026-07-01T00:00:00Z');
const RESERVE = 'reserve' as const;

interface PgFailure {
  code: string | undefined;
  constraint: string | undefined;
  message: string;
}

/** Run `fn` inside a SAVEPOINT; return the pg failure (unwrapping drizzle's `cause`), or null. */
async function failureOf(client: pg.PoolClient, fn: () => Promise<unknown>): Promise<PgFailure | null> {
  await client.query('SAVEPOINT bm_leg');
  try {
    await fn();
    await client.query('RELEASE SAVEPOINT bm_leg');
    return null;
  } catch (err) {
    await client.query('ROLLBACK TO SAVEPOINT bm_leg');
    const e = ((err as { cause?: unknown }).cause ?? err) as {
      code?: string;
      constraint?: string;
      message?: string;
    };
    return { code: e.code, constraint: e.constraint, message: String(e.message) };
  }
}

async function countRows(client: pg.PoolClient, table: string, clauseId: string): Promise<number> {
  const r = await client.query<{ n: string }>(
    `SELECT count(*)::text AS n FROM ${table} WHERE clause_id = $1`,
    [clauseId],
  );
  return Number(r.rows[0]?.n);
}

function draftInput(clause: string, overrides: Record<string, unknown> = {}) {
  return {
    pariwarId: PARIWAR_A,
    clauseId: toClauseId(clause),
    operation: 'create' as const,
    payload: { rule_code: 'BM14.5' },
    effectiveDate: EFFECTIVE,
    benefitMechanism: 'pool' as const,
    authoredByActor: AUTHOR,
    ...overrides,
  };
}

describe('the v1 constant', () => {
  it('permits pool only (the enum keeps reserve; the constant narrows writes)', () => {
    expect([...V1_PERMITTED_BENEFIT_MECHANISMS]).toEqual(['pool']);
  });
});

describe.skipIf(!hasDatabase)('D2 (DB) — migration 0238 CHECKs refuse reserve on all three tables', () => {
  setupLiveDb();

  it('clause_versions: INSERT reserve → 23514 clause_versions_benefit_mechanism_v1_ck; INSERT pool (control) succeeds', async () => {
    const { tx, client } = getTx();
    const refused = await failureOf(client, () =>
      seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.cv-ins', benefitMechanism: RESERVE }),
    );
    expect(refused).toMatchObject({ code: '23514', constraint: 'clause_versions_benefit_mechanism_v1_ck' });
    await seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.cv-ins', benefitMechanism: 'pool' });
    expect(await countRows(client, 'clause_versions', 'niy.bm.cv-ins')).toBe(1);
  });

  it('clause_drafts: INSERT reserve → 23514 clause_drafts_benefit_mechanism_v1_ck; UPDATE to reserve → 23514; pool controls succeed', async () => {
    const { client } = getTx();
    const insertDraft = (mechanism: string) =>
      client.query(
        `INSERT INTO clause_drafts (pariwar_id, clause_id, operation, payload, effective_date, benefit_mechanism, status, authored_by_actor)
         VALUES ($1, 'niy.bm.cd', 'create', '{"rule_code":"BM"}'::jsonb, now(), $2::benefit_mechanism, 'draft', $3)
         RETURNING draft_id`,
        [PARIWAR_A, mechanism, AUTHOR],
      );
    expect(await failureOf(client, () => insertDraft(RESERVE))).toMatchObject({
      code: '23514',
      constraint: 'clause_drafts_benefit_mechanism_v1_ck',
    });
    const ok = await insertDraft('pool');
    const draftId = ok.rows[0]?.draft_id as string;
    expect(
      await failureOf(client, () =>
        client.query(`UPDATE clause_drafts SET benefit_mechanism = 'reserve' WHERE draft_id = $1`, [draftId]),
      ),
    ).toMatchObject({ code: '23514', constraint: 'clause_drafts_benefit_mechanism_v1_ck' });
    expect(
      await failureOf(client, () =>
        client.query(`UPDATE clause_drafts SET benefit_mechanism = 'pool' WHERE draft_id = $1`, [draftId]),
      ),
    ).toBeNull();
  });

  it('pools: INSERT reserve (pool_state_writer on) → 23514 pools_benefit_mechanism_v1_ck; UPDATE to reserve → 23514; pool controls succeed', async () => {
    const { tx, client } = getTx();
    // seedPool sets app.pool_state_writer = 'on' — otherwise pools_state_write_guard answers first (P0001).
    expect(await failureOf(client, () => seedPool(tx, PARIWAR_A, { benefitMechanism: RESERVE }))).toMatchObject({
      code: '23514',
      constraint: 'pools_benefit_mechanism_v1_ck',
    });
    const poolId = await seedPool(tx, PARIWAR_A, { benefitMechanism: 'pool' });
    const updateTo = async (mechanism: string) => {
      await client.query(`SET LOCAL app.pool_state_writer = 'on'`);
      await client.query(`UPDATE pools SET benefit_mechanism = $2::benefit_mechanism WHERE pool_id = $1`, [
        poolId,
        mechanism,
      ]);
    };
    expect(await failureOf(client, () => updateTo(RESERVE))).toMatchObject({
      code: '23514',
      constraint: 'pools_benefit_mechanism_v1_ck',
    });
    expect(await failureOf(client, () => updateTo('pool'))).toBeNull();
  });

  it('the pg enum still carries reserve (the type keeps it; only writes are narrowed)', async () => {
    const { client } = getTx();
    const r = await client.query<{ v: string }>(
      `SELECT enumlabel AS v FROM pg_enum WHERE enumtypid = 'benefit_mechanism'::regtype ORDER BY enumsortorder`,
    );
    expect(r.rows.map((x) => x.v)).toEqual(['pool', 'reserve']);
  });
});

describe.skipIf(!hasDatabase)('D2 (domain) — the create paths refuse reserve before any SQL', () => {
  setupLiveDb();

  it('createDraft (create arm): reserve → BenefitMechanismNotPermittedError, ⛔ row; pool (control) writes one', async () => {
    const { tx, client } = getTx();
    const err = await createDraft(tx, draftInput('niy.bm.d-create', { benefitMechanism: RESERVE })).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(BenefitMechanismNotPermittedError);
    expect((err as BenefitMechanismNotPermittedError).code).toBe('niyamavali.benefit_mechanism_not_permitted');
    expect(await countRows(client, 'clause_drafts', 'niy.bm.d-create')).toBe(0);
    await createDraft(tx, draftInput('niy.bm.d-create'));
    expect(await countRows(client, 'clause_drafts', 'niy.bm.d-create')).toBe(1);
  });

  it('updateDraft (create draft): reserve → BenefitMechanismNotPermittedError, the row unchanged; pool (control) passes', async () => {
    const { tx, client } = getTx();
    const draft = await createDraft(tx, draftInput('niy.bm.d-update'));
    const err = await updateDraft(tx, PARIWAR_A, draft.draftId, { benefitMechanism: RESERVE }).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(BenefitMechanismNotPermittedError);
    const after = await client.query<{ m: string }>(
      `SELECT benefit_mechanism AS m FROM clause_drafts WHERE draft_id = $1`,
      [draft.draftId],
    );
    expect(after.rows[0]?.m).toBe('pool');
    await expect(updateDraft(tx, PARIWAR_A, draft.draftId, { benefitMechanism: 'pool' })).resolves.toMatchObject({
      benefitMechanism: 'pool',
    });
  });

  it('createClause: reserve → BenefitMechanismNotPermittedError, ⛔ clause_versions row; pool (control) writes one', async () => {
    const { tx, client } = getTx();
    const input = {
      pariwarId: PARIWAR_A,
      clauseId: toClauseId('niy.bm.c-create'),
      effectiveDate: EFFECTIVE,
      payload: { rule_code: 'BM' },
    };
    const err = await createClause(tx, { ...input, benefitMechanism: RESERVE }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BenefitMechanismNotPermittedError);
    expect(await countRows(client, 'clause_versions', 'niy.bm.c-create')).toBe(0);
    await createClause(tx, { ...input, benefitMechanism: 'pool' });
    expect(await countRows(client, 'clause_versions', 'niy.bm.c-create')).toBe(1);
  });

  it('splitClause + mergeClauses (both write through the v1 insert): a reserve child / result → BenefitMechanismNotPermittedError', async () => {
    const { tx, client } = getTx();
    await seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.src-a' });
    await seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.src-b' });
    const child = (id: string, m: 'pool' | 'reserve') => ({
      clauseId: toClauseId(id),
      effectiveDate: EFFECTIVE,
      payload: { rule_code: id },
      benefitMechanism: m,
    });
    const splitErr = await splitClause(tx, {
      pariwarId: PARIWAR_A,
      sourceClauseId: toClauseId('niy.bm.src-a'),
      newClauses: [child('niy.bm.split-1', RESERVE)],
    }).catch((e: unknown) => e);
    expect(splitErr).toBeInstanceOf(BenefitMechanismNotPermittedError);
    expect(await countRows(client, 'clause_versions', 'niy.bm.split-1')).toBe(0);
    const mergeErr = await mergeClauses(tx, {
      pariwarId: PARIWAR_A,
      sourceClauseIds: [toClauseId('niy.bm.src-a'), toClauseId('niy.bm.src-b')],
      newClause: child('niy.bm.merged', RESERVE),
    }).catch((e: unknown) => e);
    expect(mergeErr).toBeInstanceOf(BenefitMechanismNotPermittedError);
    expect(await countRows(client, 'clause_versions', 'niy.bm.merged')).toBe(0);
    // Control: the same split with a pool child writes it.
    await splitClause(tx, {
      pariwarId: PARIWAR_A,
      sourceClauseId: toClauseId('niy.bm.src-a'),
      newClauses: [child('niy.bm.split-1', 'pool')],
    });
    expect(await countRows(client, 'clause_versions', 'niy.bm.split-1')).toBe(1);
  });

  it('the publish precondition (create draft): an in-memory reserve draft → BenefitMechanismNotPermittedError; pool (control) passes', async () => {
    const { tx } = getTx();
    // ⚠ A reserve draft cannot be STORED (the CHECK) — the precondition is exercised with an in-memory draft.
    const draft = {
      pariwarId: PARIWAR_A,
      clauseId: toClauseId('niy.bm.pub-create'),
      operation: 'create' as const,
      benefitMechanism: RESERVE as string,
    };
    await expect(assertDraftBenefitMechanismPublishable(tx, draft)).rejects.toBeInstanceOf(
      BenefitMechanismNotPermittedError,
    );
    await expect(assertDraftBenefitMechanismPublishable(tx, { ...draft, benefitMechanism: 'pool' })).resolves.toBeUndefined();
  });
});

describe.skipIf(!hasDatabase)('D3 (domain) — an amendment keeps its clause\'s mechanism', () => {
  setupLiveDb();

  const SCOPE = { kind: 'all_members' as const };

  it('amendClause: a SUPPLIED reserve → BenefitMechanismImmutableError, ⛔ new version; OMITTED (control) inherits pool; supplied pool passes', async () => {
    const { tx, client } = getTx();
    await seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.amend' });
    const input = {
      pariwarId: PARIWAR_A,
      clauseId: toClauseId('niy.bm.amend'),
      payload: { rule_code: 'BM2' },
      effectiveDate: EFFECTIVE,
      affectedMemberScope: SCOPE,
    };
    const err = await amendClause(tx, { ...input, benefitMechanism: RESERVE }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(BenefitMechanismImmutableError);
    expect((err as BenefitMechanismImmutableError).code).toBe('niyamavali.benefit_mechanism_immutable');
    expect(await countRows(client, 'clause_versions', 'niy.bm.amend')).toBe(1);
    const { version: v2 } = await amendClause(tx, input);
    expect(v2).toMatchObject({ version: 2, benefitMechanism: 'pool' });
    const { version: v3 } = await amendClause(tx, { ...input, payload: { rule_code: 'BM3' }, benefitMechanism: 'pool' });
    expect(v3).toMatchObject({ version: 3, benefitMechanism: 'pool' });
  });

  it('createDraft (amend arm): a SUPPLIED reserve on a pool clause → BenefitMechanismImmutableError, ⛔ row; pool (control) writes one', async () => {
    const { tx, client } = getTx();
    await seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.d-amend' });
    const amend = { operation: 'amend' as const, affectedMemberScope: SCOPE };
    const err = await createDraft(tx, draftInput('niy.bm.d-amend', { ...amend, benefitMechanism: RESERVE })).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(BenefitMechanismImmutableError);
    expect(await countRows(client, 'clause_drafts', 'niy.bm.d-amend')).toBe(0);
    await createDraft(tx, draftInput('niy.bm.d-amend', amend));
    expect(await countRows(client, 'clause_drafts', 'niy.bm.d-amend')).toBe(1);
  });

  it('updateDraft (amend draft): a SUPPLIED reserve → BenefitMechanismImmutableError, the row unchanged; pool (control) passes', async () => {
    const { tx, client } = getTx();
    await seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.u-amend' });
    const draft = await createDraft(
      tx,
      draftInput('niy.bm.u-amend', { operation: 'amend', affectedMemberScope: SCOPE }),
    );
    const err = await updateDraft(tx, PARIWAR_A, draft.draftId, { benefitMechanism: RESERVE }).catch(
      (e: unknown) => e,
    );
    expect(err).toBeInstanceOf(BenefitMechanismImmutableError);
    const after = await client.query<{ m: string }>(
      `SELECT benefit_mechanism AS m FROM clause_drafts WHERE draft_id = $1`,
      [draft.draftId],
    );
    expect(after.rows[0]?.m).toBe('pool');
    await expect(updateDraft(tx, PARIWAR_A, draft.draftId, { benefitMechanism: 'pool' })).resolves.toMatchObject({
      benefitMechanism: 'pool',
    });
  });

  it('the publish precondition (amend draft): an in-memory reserve draft of a pool clause → BenefitMechanismImmutableError; pool (control) passes', async () => {
    const { tx } = getTx();
    await seedClauseVersion(tx, PARIWAR_A, { clauseId: 'niy.bm.pub-amend' });
    const draft = {
      pariwarId: PARIWAR_A,
      clauseId: toClauseId('niy.bm.pub-amend'),
      operation: 'amend' as const,
      benefitMechanism: RESERVE as string,
    };
    await expect(assertDraftBenefitMechanismPublishable(tx, draft)).rejects.toBeInstanceOf(
      BenefitMechanismImmutableError,
    );
    await expect(assertDraftBenefitMechanismPublishable(tx, { ...draft, benefitMechanism: 'pool' })).resolves.toBeUndefined();
  });
});
