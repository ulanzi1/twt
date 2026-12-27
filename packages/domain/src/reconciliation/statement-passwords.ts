// The passwords of a drive's locked statement files — Story 7.19 (AC9; `2026-12-26-663` item 3, `2026-12-27-681` DL4 / DL5).
//
// ⭐ The one place that writes, reads and deletes them. Three rules:
//   · of THIS drive only: every function names the Pariwar and the drive;
//   · a password leaves here only as the answer to "open this locked file" — ⛔ on the wire, in an event, an audit line, a log or an error.
//     ONE exception (Story 7.17; `2026-12-27-691`, dated line): the one that opens a file is shown to the member of staff who downloads that file
//     (`apps/api`, `statement-lists.handlers.ts`), after an audit line that says so. ⛔ Never the drive's others;
//   · it goes with the drive: `alert/settle.ts` deletes it in the transaction that settles the drive, else the daily job after 180 days.
//
// ⚠ Each decryption writes a key-audit line in the API; ⛔ not yet in `apps/jobs`, whose key service has no audit hook (deferred-work.md). Ask for
// the passwords once per run, and only when a file turned out to be locked.

import { and, desc, eq, inArray, lt, notInArray } from 'drizzle-orm';
import type pg from 'pg';

import type { Db } from '../db.js';
import { decryptTier1, encryptTier1, parseEnvelope, serializeEnvelope } from '../encryption/envelope.js';
import { STATEMENT_PASSWORD_FIELD_CLASS, type FieldCryptoDeps } from '../encryption/field-classes.js';
import type { PariwarId, PoolId, StatementPasswordId } from '../ids/index.js';
import { statementFilePasswords } from '../schema/statement_file_passwords.js';

type Crypto = Pick<FieldCryptoDeps, 'kms' | 'kekRef'>;

/** As long as the statement files themselves are kept (ADR-0034): after that there is nothing left to open. */
export const STATEMENT_PASSWORD_UNUSED_DAYS = 180;

export interface StatementPassword {
  readonly passwordId: StatementPasswordId;
  readonly password: string;
  /** As it is stored: it can be stored again without asking the key service. */
  readonly sealed: string;
}

/** The password that opened a file, ready to be filed with it. `passwordId`: the drive's own row of it, or `null` when it has none. */
export interface OpeningPassword {
  readonly passwordId: StatementPasswordId | null;
  readonly sealed: string;
}

const contextOf = (pariwarId: PariwarId) => ({ pariwarId, fieldClass: STATEMENT_PASSWORD_FIELD_CLASS });

/**
 * One locked upload of a drive at a time, from here to the end of the caller's transaction: two that arrive together with the same new password
 * would each keep it. ⛔ BEFORE `lockPaymentDecisions`, never under it: the key service is asked while this is held, and no trustee waits for that.
 */
export async function lockStatementPasswords(client: pg.PoolClient, poolId: PoolId): Promise<void> {
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`reconciliation.statement-passwords:${poolId}`]);
}

/**
 * The drive's passwords, the newest first: the order in which a locked file is tried. `except`: those the caller holds already.
 *   · A DAMAGED row (no envelope, or one that does not decrypt) is left out: it must not close every locked file of its drive.
 *   · The KEY SERVICE not answering for a row is not the row's fault, and not the file's: thrown when it gave none; else `onUnreached` is called, and a
 *     file that then stays locked has ⛔ not been tried (its password may be the one that could not be had).
 */
export async function readStatementPasswords(
  db: Db,
  crypto: Crypto,
  {
    pariwarId, poolId, except = [], onUnreached,
  }: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly except?: readonly StatementPasswordId[]; readonly onUnreached?: () => void },
): Promise<readonly StatementPassword[]> {
  const rows = await db
    .select({ passwordId: statementFilePasswords.passwordId, ciphertext: statementFilePasswords.passwordCiphertext })
    .from(statementFilePasswords)
    .where(
      and(
        eq(statementFilePasswords.pariwarId, pariwarId),
        eq(statementFilePasswords.poolId, poolId),
        except.length > 0 ? notInArray(statementFilePasswords.passwordId, [...except]) : undefined,
      ),
    )
    .orderBy(desc(statementFilePasswords.createdAt), desc(statementFilePasswords.passwordId));
  // Which failure it was: the key service's, or the row's. Only the first goes through `decryptDek`.
  let unreached: unknown;
  const kms: Crypto['kms'] = {
    encryptDek: (...args) => crypto.kms.encryptDek(...args),
    computeHmac: (...args) => crypto.kms.computeHmac(...args),
    decryptDek: async (...args) => {
      try {
        return await crypto.kms.decryptDek(...args);
      } catch (err) {
        // gRPC INVALID_ARGUMENT: the key service answered, and rejected THIS envelope. That is the row's damage, ⛔ an outage.
        if ((err as { code?: unknown }).code !== 3) unreached = err;
        throw err;
      }
    },
    auditHook: (...args) => crypto.kms.auditHook?.(...args),
  };
  const tried = await Promise.allSettled(
    rows.map(async ({ passwordId, ciphertext }) => ({
      passwordId,
      sealed: ciphertext,
      password: Buffer.from(await decryptTier1(parseEnvelope(ciphertext), contextOf(pariwarId), kms, crypto.kekRef)).toString('utf-8'),
    })),
  );
  const opened = tried.flatMap((t) => (t.status === 'fulfilled' ? [t.value] : []));
  if (unreached !== undefined) {
    if (opened.length === 0) throw unreached;
    onUnreached?.();
  }
  return opened;
}

/** The password as it is stored. Made BEFORE any lock is taken: it asks the key service. */
export async function sealStatementPassword(crypto: Crypto, pariwarId: PariwarId, password: string): Promise<string> {
  return serializeEnvelope(await encryptTier1(Buffer.from(password, 'utf-8'), contextOf(pariwarId), crypto.kms, crypto.kekRef));
}

/**
 * File the password that opened an upload, with that upload: its 180 days start anew, or it is kept. ⭐ A kept one may be GONE by now, deleted by
 * the daily job since it opened this file: then it is kept again, or the matcher could never open the file. ⛔ Only in the transaction that files the
 * upload, under {@link lockStatementPasswords} and after its settled check: a settled drive keeps none.
 */
export async function fileStatementPassword(
  db: Db,
  { pariwarId, poolId, opened, at }: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly opened: OpeningPassword; readonly at: Date },
): Promise<void> {
  if (opened.passwordId !== null && (await markStatementPasswordUsed(db, { pariwarId, passwordId: opened.passwordId, at }))) return;
  await db.insert(statementFilePasswords).values({ pariwarId, poolId, passwordCiphertext: opened.sealed, lastUsedAt: at });
}

/** It opened a file again: its 180 days start anew. `false`: it is not there any more. */
export async function markStatementPasswordUsed(
  db: Db,
  { pariwarId, passwordId, at }: { readonly pariwarId: PariwarId; readonly passwordId: StatementPasswordId; readonly at: Date },
): Promise<boolean> {
  const used = await db
    .update(statementFilePasswords)
    .set({ lastUsedAt: at })
    .where(and(eq(statementFilePasswords.pariwarId, pariwarId), eq(statementFilePasswords.passwordId, passwordId)))
    .returning({ passwordId: statementFilePasswords.passwordId });
  return used.length > 0;
}

/** The drives are Verified: their passwords go. ⛔ Only from `settleCycleIfReconciled`, in its own transaction. */
export async function deleteStatementPasswords(
  db: Db,
  { pariwarId, poolIds }: { readonly pariwarId: PariwarId; readonly poolIds: readonly PoolId[] },
): Promise<number> {
  if (poolIds.length === 0) return 0;
  const gone = await db
    .delete(statementFilePasswords)
    .where(and(eq(statementFilePasswords.pariwarId, pariwarId), inArray(statementFilePasswords.poolId, [...poolIds])))
    .returning({ passwordId: statementFilePasswords.passwordId });
  return gone.length;
}

const unusedSince = (now: Date): Date => new Date(now.getTime() - STATEMENT_PASSWORD_UNUSED_DAYS * 86_400_000);

/**
 * The Pariwars that hold a password unused for 180 days. DELIBERATE: across every Pariwar, for the daily job's BYPASSRLS login; ids only, and each delete
 * then names its Pariwar. Re-examine when Row 26 (`jobs-db-role`) changes that login, or when this is to return more than ids.
 */
export async function listPariwarsWithUnusedStatementPasswords(db: Db, { now }: { readonly now: Date }): Promise<readonly PariwarId[]> {
  const rows = await db
    .selectDistinct({ pariwarId: statementFilePasswords.pariwarId })
    .from(statementFilePasswords)
    .where(lt(statementFilePasswords.lastUsedAt, unusedSince(now)));
  return rows.map((r) => r.pariwarId);
}

/** Delete one Pariwar's passwords unused for 180 days. */
export async function deleteUnusedStatementPasswords(
  db: Db,
  { pariwarId, now }: { readonly pariwarId: PariwarId; readonly now: Date },
): Promise<number> {
  const gone = await db
    .delete(statementFilePasswords)
    .where(and(eq(statementFilePasswords.pariwarId, pariwarId), lt(statementFilePasswords.lastUsedAt, unusedSince(now))))
    .returning({ passwordId: statementFilePasswords.passwordId });
  return gone.length;
}
