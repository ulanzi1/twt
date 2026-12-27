// The passwords of a drive's locked statement files — Story 7.19 (AC9; `2026-12-26-663` item 3, `2026-12-27-681` DL4 / DL5).
//
// ⭐ The one place that writes, reads and deletes them. Three rules:
//   · of THIS drive only: every function names the Pariwar and the drive;
//   · a password leaves here only as the answer to "open this locked file" — ⛔ on the wire, in an event, an audit line, a log or an error;
//   · it goes with the drive: `alert/settle.ts` deletes it in the transaction that settles the drive, else the daily job after 180 days.
//
// ⚠ Each decryption writes a key-audit line: ask for the passwords once per run, and only when a file turned out to be locked.

import { and, desc, eq, inArray, lt } from 'drizzle-orm';

import type { Db } from '../db.js';
import { decryptTier1, encryptTier1, parseEnvelope, serializeEnvelope } from '../encryption/envelope.js';
import { STATEMENT_PASSWORD_FIELD_CLASS, type FieldCryptoDeps } from '../encryption/field-classes.js';
import type { PariwarId, PoolId } from '../ids/index.js';
import { statementFilePasswords } from '../schema/statement_file_passwords.js';

type Crypto = Pick<FieldCryptoDeps, 'kms' | 'kekRef'>;

/** As long as the statement files themselves are kept (ADR-0034): after that there is nothing left to open. */
export const STATEMENT_PASSWORD_UNUSED_DAYS = 180;

export interface StatementPassword {
  readonly passwordId: string;
  readonly password: string;
}

const contextOf = (pariwarId: PariwarId) => ({ pariwarId, fieldClass: STATEMENT_PASSWORD_FIELD_CLASS });

/** The drive's passwords, the newest first: the order in which a locked file is tried. ⛔ Throws when the key service is down: not the file's fault. */
export async function readStatementPasswords(
  db: Db,
  crypto: Crypto,
  { pariwarId, poolId }: { readonly pariwarId: PariwarId; readonly poolId: PoolId },
): Promise<readonly StatementPassword[]> {
  const rows = await db
    .select({ passwordId: statementFilePasswords.passwordId, ciphertext: statementFilePasswords.passwordCiphertext })
    .from(statementFilePasswords)
    .where(and(eq(statementFilePasswords.pariwarId, pariwarId), eq(statementFilePasswords.poolId, poolId)))
    .orderBy(desc(statementFilePasswords.createdAt), desc(statementFilePasswords.passwordId));
  return Promise.all(
    rows.map(async ({ passwordId, ciphertext }) => ({
      passwordId,
      password: Buffer.from(await decryptTier1(parseEnvelope(ciphertext), contextOf(pariwarId), crypto.kms, crypto.kekRef)).toString('utf-8'),
    })),
  );
}

/** The password as it is stored. Made BEFORE any lock is taken: it asks the key service. */
export async function sealStatementPassword(crypto: Crypto, pariwarId: PariwarId, password: string): Promise<string> {
  return serializeEnvelope(await encryptTier1(Buffer.from(password, 'utf-8'), contextOf(pariwarId), crypto.kms, crypto.kekRef));
}

/** Keep a password that opened a file. ⛔ Only in the transaction that stores the upload, after its settled check: a settled drive keeps none. */
export async function keepStatementPassword(
  db: Db,
  { pariwarId, poolId, sealed }: { readonly pariwarId: PariwarId; readonly poolId: PoolId; readonly sealed: string },
): Promise<void> {
  await db.insert(statementFilePasswords).values({ pariwarId, poolId, passwordCiphertext: sealed });
}

/** It opened a file again: its 180 days start anew. */
export async function markStatementPasswordUsed(
  db: Db,
  { pariwarId, passwordId, at }: { readonly pariwarId: PariwarId; readonly passwordId: string; readonly at: Date },
): Promise<void> {
  await db
    .update(statementFilePasswords)
    .set({ lastUsedAt: at })
    .where(and(eq(statementFilePasswords.pariwarId, pariwarId), eq(statementFilePasswords.passwordId, passwordId)));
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

/** The Pariwars that hold a password unused for 180 days. Across every Pariwar, for the daily job's BYPASSRLS login; ids only. */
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
