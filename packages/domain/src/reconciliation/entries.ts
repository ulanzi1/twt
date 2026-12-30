// Bank-statement entry persistence + matcher read — Story 9.4 (Task 2; Decision D4).
//
// The domain accessors over `bank_statement_entries`: the idempotent persist the matcher worker calls after
// re-parsing a stored blob, and the per-cycle read the pure `matchPool` engine consumes. The FETCH + parse
// orchestration lives in the apps/jobs matcher worker (it owns the AR-45 storage call + the parser slug);
// this module is transport-free + parser-free — it maps the Story 9.2 `BankStatementEntry` shape to rows
// and reads them back as the pure-matcher `MatcherEntry` projection.
//
// ── The saved id has the DRIVE and the STATEMENT in it (Story 7.14, AC8; Story 7.16, AC1) ─────────────────────────────
// A parser's `entry_id` says which line of which file, ⛔ which drive and ⛔ which upload. Used as the primary key it left a file's lines with the
// FIRST drive it was added to (7.14). With the drive alone in it, lines that two statements of one drive share were saved once, under the first: withdraw
// that one, and the second had lost them; and the same file added again saved nothing at all, though it counted as read (7.16, F1 and F2). So the
// saved id is derived from the drive, the statement's event id AND the parser's id ({@link deriveStatementLineId}): every statement has ALL its own
// lines. The parsers and their golden files are unchanged.
//
// ── One deposit, several copies ─────────────────────────────────────────────
// Families send a file every few days, each holding the earlier days again, so one deposit may be saved once per statement.
// {@link listEntriesForPools} — the ONE reader of lines, for the matcher and for a trustee — gives it once.
//
// ── Idempotent on the deterministic entry_id (AC4) ────────────────────────────
// `persistStatementEntries` is an `ON CONFLICT (entry_id) DO NOTHING` upsert. A re-parse of the same upload
// reproduces identical `entry_id`s (Story 9.2 `deriveBankStatementEntryId`), so a re-run — a redelivered
// cron/enqueue — never duplicates a row. ⚠ A second UPLOAD of the same file is another statement, and does add its rows. The entries are IMMUTABLE
// derivations (no UPDATE path); the durable authority is the encrypted blob + the statement-uploaded event.
//
// ── A withdrawn statement's lines STAY (Story 7.16) ─────────────────────────────
// No reader of deposits sees them, but `withdrawn-lines-read.ts` finds out through them what a confirmation or a mismatch rested on. ⛔ Never delete them.
//
// ── Minimal Tier-1-adjacent footprint (ADR-0034) ─────────────────────────────
// The map deliberately DROPS the high-cardinality free-text PII the parser also produces (`sender_name`,
// `description`, the verbatim `raw_row`, `running_balance`): those stay only in the encrypted blob,
// re-derivable on demand. Only the matcher-load-bearing + provenance columns persist here (see the table
// header + the matcher-mechanism ADR).

import { createHash } from 'node:crypto';

import { and, asc, eq, inArray, notInArray, sql } from 'drizzle-orm';

import type { Db } from '../db.js';
import { bankStatementEntryId, type BankStatementEntryId, type ClaimId, type PariwarId, type PoolId } from '../ids/index.js';
import type { BankStatementEntry } from '../bank-statement/schema.js';
import {
  bankStatementEntries,
  type BankStatementEntryInsertRow,
} from '../schema/bank_statement_entries.js';
import type { MatcherEntry } from './matcher.js';
import { listWithdrawnStatements } from './withdrawn-lines-read.js';

/** The provenance context a batch of parsed entries is persisted under (from the statement-uploaded event). */
export interface StatementEntryProvenance {
  readonly pariwarId: PariwarId;
  /** The DENORMALIZED provenance pool — the pool the statement was uploaded against (the wrong-pool spine). */
  readonly poolId: PoolId;
  /** The reconciliation.statement-uploaded events_log event id this batch was parsed from (audit). */
  readonly statementEventId: string;
  /** The originating claim (from the statement-uploaded event) — a stable scope link for triage. */
  readonly claimCaseId: ClaimId;
}

/** UUIDv5 namespace of a SAVED statement line. ⛔ Never change it: every re-read of a stored file would save its lines a second time. */
export const STATEMENT_LINE_NAMESPACE = '6f0d1c1e-7a14-5b6e-9d0b-3c5a7e140714';

/** UUIDv5 namespace of a line of a LIST that staff added (Story 7.17). ⛔ Never change it, and never the one above: a list's lines are not a parser's. */
export const LIST_LINE_NAMESPACE = 'b2a4c7d9-0717-5e3f-8c61-9f27d04a5b18';
/** The reader's version on a line of a list: nobody's parser read it. */
export const LIST_PARSER_VERSION = 'list@1';

/**
 * The id one parsed line is saved under for ONE statement of ONE drive: UUIDv5 over `<pool id>|<statement event id>|<parser's entry id>`. Deterministic.
 * ⭐ Until Story 7.16 the statement was not in it. The name has another shape now, so no id from before can come out again.
 */
export function deriveStatementLineId(poolId: PoolId, statementEventId: string, parsedEntryId: string): BankStatementEntryId {
  return uuidV5(STATEMENT_LINE_NAMESPACE, `${poolId}|${statementEventId}|${parsedEntryId}`);
}

/** The id of one line of a list: from the drive, the statement and the line's place, for two lines may say the same (Story 7.17, AC6). */
export function deriveListLineId(poolId: PoolId, statementEventId: string, place: number): BankStatementEntryId {
  return uuidV5(LIST_LINE_NAMESPACE, `${poolId}|${statementEventId}|${place}`);
}

function uuidV5(namespace: string, name: string): BankStatementEntryId {
  const bytes = createHash('sha1')
    .update(Buffer.from(namespace.replaceAll('-', ''), 'hex'))
    .update(name, 'utf8')
    .digest()
    .subarray(0, 16);
  bytes[6] = (bytes[6]! & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8]! & 0x3f) | 0x80; // RFC-4122 variant
  const hex = bytes.toString('hex');
  return bankStatementEntryId(`${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`);
}

/**
 * Map Story-9.2 `BankStatementEntry` rows to `bank_statement_entries` insert rows under a statement's
 * provenance (PURE — no DB). Drops the free-text PII (`sender_name`/`description`/`raw_row`/`running_balance`)
 * to the minimal matcher-read footprint (ADR-0034). Deterministic: identical inputs → identical rows.
 */
export function mapParsedEntriesToRows(
  provenance: StatementEntryProvenance,
  entries: readonly BankStatementEntry[],
): BankStatementEntryInsertRow[] {
  return entries.map((e) => ({
    entryId: deriveStatementLineId(provenance.poolId, provenance.statementEventId, e.entry_id),
    pariwarId: provenance.pariwarId,
    poolId: provenance.poolId,
    statementEventId: provenance.statementEventId,
    claimCaseId: provenance.claimCaseId,
    bankCode: e.bank_code,
    transactionIdUtr: e.transaction_id_utr,
    senderVpa: e.sender_vpa,
    amount: e.amount,
    transactionDate: e.transaction_date,
    entryType: e.entry_type,
    sourceAccount: e.source_account,
    parserVersion: e.parser_version,
  }));
}

/** Rows per INSERT: well inside Postgres's 65,535 values at 13 a row. */
const ENTRY_INSERT_CHUNK = 1_000;

/**
 * Idempotently persist a batch of normalized entries (AC4/D4) — `ON CONFLICT (entry_id) DO NOTHING`, so a
 * re-parse of the same blob is a no-op re-insert (never a duplicate). MUST run inside the caller's already-
 * open pariwar-scoped transaction (the scope-tx contract). Returns the number of rows the insert reported.
 * An empty batch is a no-op.
 */
export async function persistStatementEntries(
  db: Db,
  rows: readonly BankStatementEntryInsertRow[],
): Promise<number> {
  let inserted = 0;
  // In parts: one INSERT takes at most 65,535 values, so a statement of about 5,000 rows could never be saved — and an unsaved statement
  // holds its drive (Story 7.12). Same transaction, so it is still all or nothing.
  for (let i = 0; i < rows.length; i += ENTRY_INSERT_CHUNK) {
    const saved = await db
      .insert(bankStatementEntries)
      .values(rows.slice(i, i + ENTRY_INSERT_CHUNK))
      .onConflictDoNothing({ target: bankStatementEntries.entryId })
      .returning({ entryId: bankStatementEntries.entryId });
    inserted += saved.length;
  }
  return inserted;
}

/**
 * The deposits and other lines of a set of pools: the matcher's per-cycle candidate set, and a trustee's list for one drive. The worker passes the WHOLE
 * cycle's pool ids so wrong-pool detection sees cross-pool deposits (AC6). Ordered by `entry_id` for a stable, replay-deterministic set (the matcher
 * re-sorts regardless). Tenant-scoped (RLS + the explicit `pariwar_id` predicate). No user-controlled `.limit()` (bounded by the cycle's uploaded statements).
 *
 * ⛔ No line of a WITHDRAWN statement (Story 7.16, AC4). Left out BEFORE copies are merged: a copy in a good statement must survive.
 *
 * ⭐ One deposit ONCE (Story 7.16, AC1): of the lines of ONE drive with the same number, amount, day and type, the one saved FIRST. ⛔ The lowest id: ids are
 * random, so the shown one would change when a copy arrives, and a page left open could no longer confirm it. A line with NO number is never merged: everybody
 * pays the same amount, and two such lines may be two people. In SQL, so that the copies never reach Node.
 */
export async function listEntriesForPools(
  db: Db,
  { pariwarId, poolIds }: { readonly pariwarId: PariwarId; readonly poolIds: readonly PoolId[] },
): Promise<MatcherEntry[]> {
  if (poolIds.length === 0) return [];
  const withdrawn = [...(await listWithdrawnStatements(db, { pariwarId, poolIds })).keys()];
  const e = bankStatementEntries;
  const deposit = sql`COALESCE(NULLIF(${e.transactionIdUtr}, ''), ${e.entryId}::text)`;
  const day = sql`left(${e.transactionDate}, 10)`;
  const rows = await db
    .selectDistinctOn([e.poolId, deposit, e.amount, day, e.entryType], {
      entryId: e.entryId,
      poolId: e.poolId,
      transactionIdUtr: e.transactionIdUtr,
      amount: e.amount,
      transactionDate: e.transactionDate,
      senderVpa: e.senderVpa,
      entryType: e.entryType,
    })
    .from(e)
    .where(
      and(
        eq(e.pariwarId, pariwarId),
        inArray(e.poolId, [...poolIds]),
        ...(withdrawn.length === 0 ? [] : [notInArray(e.statementEventId, withdrawn)]),
      ),
    )
    .orderBy(e.poolId, deposit, e.amount, day, e.entryType, asc(e.createdAt), asc(e.entryId));
  return rows.sort((a, b) => (a.entryId < b.entryId ? -1 : a.entryId > b.entryId ? 1 : 0));
}
