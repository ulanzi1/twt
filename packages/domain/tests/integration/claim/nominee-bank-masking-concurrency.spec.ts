// NOMINEE-BANK MASKING SCHEDULE CONCURRENCY — a true two-connection race on the governed write
// (Story 11b.3a, SECOND-PASS code review 2026-09-03; load-bearing-invariant checklist family 2).
//
// ⭐ REWRITTEN BY STORY 11b.24 (decisions `2026-09-05-201` cl.4/cl.6, `2026-12-26-668`). Until then this file asserted that BOTH
// writers succeed, as versions 1 and 2: the lock had turned a collision into a queue, and the second person's save replaced the
// first one's without a word. That was the defect. Now the second writer is REFUSED, and the refusal names the version the first
// writer created.
//
// ⚠ THE RACE IS FORCED (the `rtbf-concurrency.spec.ts` discipline): writer A is held open PAST the point where writer B has tried
// to take the lock, and only then committed. Two writes that merely start together serialize by chance.
//
// ⭐⭐ THE DISCRIMINATOR IS `actualVersion`. Without the advisory lock, B reads no head, passes its own `null` check, collides on the
// unique index, and the 23505 backstop throws the SAME class with the SAME code, but carrying the `null` B read. With the lock B
// waits, re-reads, and carries 1. ⛔ Do not weaken that assertion: it is what fails when `pg_advisory_xact_lock` is deleted.
//
// ⚠ Own-committing (⛔ NOT `setupLiveDb`): a real race needs REAL concurrent COMMITs on SEPARATE pool
// clients. Cleanup deletes ONLY the rows this suite creates ([[project_live_db_test_gotchas]]).

import { randomUUID } from 'node:crypto';

import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  getNomineeBankMaskingHead,
  NomineeBankMaskingVersionConflictError,
  setNomineeBankMaskingSchedule,
} from '../../../src/claim/nominee-bank-masking-policy.js';
import { bindScopedDb, setPariwarScope } from '../../../src/db.js';
import { pariwarId as toPariwarId } from '../../../src/ids/index.js';

const DATABASE_URL = process.env['DATABASE_URL'];
const hasDatabase = Boolean(DATABASE_URL);
const TIMEOUT = 20_000;

describe.skipIf(!hasDatabase)(
  'nominee-bank masking schedule — two-connection write race (own-committing)',
  () => {
    let pool: pg.Pool;
    const createdPariwars: string[] = [];

    beforeAll(() => {
      pool = new pg.Pool({ connectionString: DATABASE_URL, max: 6 });
    });

    afterAll(async () => {
      if (createdPariwars.length > 0) {
        const client = await pool.connect();
        try {
          // ⛔ ONLY this suite's own rows, by id — ⛔ never a truncate, ⛔ never a DROP SCHEMA.
          // ⚠ The app role has no DELETE on this table by design (a governance record is not
          // discarded), so the purge runs as the owner rather than through `twt_app`.
          await client.query(
            'DELETE FROM pariwar_nominee_bank_masking_schedule WHERE pariwar_id = ANY($1::uuid[])',
            [createdPariwars],
          );
        } catch (e) {
          console.error('[nominee-bank-masking-concurrency.spec] cleanup:', (e as Error).message);
        } finally {
          client.release();
        }
      }
      await pool.end();
    });

    /** A fresh tenant per test — ⛔ never the shared `PARIWAR_A`, whose counts other suites assert. */
    function freshPariwar(): string {
      const id = randomUUID();
      createdPariwars.push(id);
      return id;
    }

    /** Open a scoped transaction on its OWN client (caller commits/rolls back). */
    async function beginScoped(pariwar: string): Promise<pg.PoolClient> {
      const client = await pool.connect();
      await client.query('BEGIN');
      await client.query('SET LOCAL ROLE twt_app');
      await setPariwarScope(client, toPariwarId(pariwar));
      return client;
    }

    function governed(pariwar: string, maskAfterDays: number, effectiveFrom: Date) {
      return {
        pariwarId: toPariwarId(pariwar),
        setting: { mode: 'after_days' as const, maskAfterDays },
        expectedVersion: null,
        effectiveFrom,
        changedByActor: randomUUID() as never,
        changedByDisplay: 'Kalpana Bharti',
        rationale: `Race fixture (${String(maskAfterDays)} days), second-pass review 2026-09-03.`,
        auditId: randomUUID(),
        actorGrants: [
          {
            pariwarId: pariwar,
            role: 'super_admin',
            scopeDimension: 'global' as const,
            scopeValue: null,
          },
        ],
      };
    }

    it(
      '⭐⭐ TWO INTERLEAVED FIRST SAVES — A lands as version 1, B waits and is REFUSED carrying version 1; one row, and it is A\'s',
      async () => {
        const pariwar = freshPariwar();
        let bError: unknown;
        const a = await beginScoped(pariwar);
        const b = await beginScoped(pariwar);
        try {
          await setNomineeBankMaskingSchedule(bindScopedDb(a), governed(pariwar, 30, new Date()));

          // B starts while A is uncommitted, and also believes there is no schedule yet.
          const bWrite = (async () => {
            try {
              await setNomineeBankMaskingSchedule(
                bindScopedDb(b),
                governed(pariwar, 7, new Date(Date.now() + 1000)),
              );
              await b.query('COMMIT');
            } catch (err) {
              bError = err;
              await b.query('ROLLBACK').catch(() => undefined);
            }
          })();
          // Give B a real chance to get past the lock if the lock is not there.
          await new Promise((resolve) => setTimeout(resolve, 250));
          await a.query('COMMIT');
          await bWrite;
        } finally {
          await a.query('ROLLBACK').catch(() => undefined);
          await b.query('ROLLBACK').catch(() => undefined);
          a.release();
          b.release();
        }

        expect(bError).toBeInstanceOf(NomineeBankMaskingVersionConflictError);
        const conflict = bError as NomineeBankMaskingVersionConflictError;
        expect(conflict.code).toBe('nominee_bank_masking.version_conflict');
        expect(conflict.expectedVersion).toBeNull();
        expect(conflict.actualVersion).toBe(1); // ⭐ THE DISCRIMINATOR — see the header

        const verify = await beginScoped(pariwar);
        try {
          const rows = await verify.query<{
            version: number;
            mask_after_days: number;
            effective_until: Date | null;
          }>(
            `SELECT version, mask_after_days, effective_until FROM pariwar_nominee_bank_masking_schedule
              WHERE pariwar_id = $1 ORDER BY version`,
            [pariwar],
          );
          expect(rows.rows).toEqual([{ version: 1, mask_after_days: 30, effective_until: null }]);
        } finally {
          await verify.query('ROLLBACK').catch(() => undefined);
          verify.release();
        }
      },
      TIMEOUT,
    );

    it(
      '⭐ the lock is PER PARIWAR — a write to another tenant is ⛔ not blocked by a held lock',
      async () => {
        // ⚠ The other half: serialization must not become a global bottleneck on one hot lock. If
        // this ever hangs to timeout, the lock key stopped depending on `pariwarId`.
        const one = freshPariwar();
        const two = freshPariwar();

        const a = await beginScoped(one);
        await setNomineeBankMaskingSchedule(bindScopedDb(a), governed(one, 30, new Date()));

        // A still holds `one`'s lock. A write to `two` must complete without waiting for it.
        const b = await beginScoped(two);
        await setNomineeBankMaskingSchedule(bindScopedDb(b), governed(two, 7, new Date()));
        await b.query('COMMIT');
        b.release();

        await a.query('COMMIT');
        a.release();

        const verify = await beginScoped(two);
        try {
          const head = await getNomineeBankMaskingHead(bindScopedDb(verify), toPariwarId(two));
          expect(head?.maskAfterDays).toBe(7);
        } finally {
          await verify.query('ROLLBACK').catch(() => undefined);
          verify.release();
        }
      },
      TIMEOUT,
    );
  },
);
