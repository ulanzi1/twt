// Story 3.16 — the uploaded identity photos (PAN card, masked Aadhaar, selfie): consent, the open set and its copies, submit,
// destruction, the object's deletion, the staff reach rule (DL8a) and the sweep's selection. Transport-free; ⛔ opens no
// ciphertext (the object key arrives ALREADY ENCRYPTED and is returned as stored — the API encrypts and decrypts).
//
// ⭐ I9 — ONE lock per member, FIRST: every write that decides on the member's state runs under the member's claim-INTAKE
// advisory key (`lockAndReadDeathReport` takes it — re-entrant within a transaction) BEFORE any state read; a mark that also
// needs the RTBF key takes it SECOND (`acquireErasureLocks`' order) — ⛔ a third per-member key (two orders deadlock).
// ⭐ I7 — every DESTRUCTION re-checks the death report AT EXECUTION, under that lock: a standing report keeps the copy, except an
// Aadhaar photo that shows the whole number (`2026-11-29-531` Q4 A — the one copy that may be destroyed after a death report).
// ⭐ The ONLY writers of the destruction columns are in this file, and its mark functions are called only from the upload
// handler, the withdrawal handler, `anonymizeMember`, the destroy act's domain function and the sweep (a source fence, AC 13 (b)).

import { and, asc, desc, eq, inArray, isNotNull, isNull, notInArray, sql } from 'drizzle-orm';
import type pg from 'pg';

import { noStandingDeathReportSql } from '../claim/death-report.js';
import { lockAndReadDeathReport } from '../claim/death-report-lock.js';
import { recordConsent } from '../consent/write.js';
import { bindScopedDb, type Db } from '../db.js';
import type { IdentityDocumentId, IdentityDocumentSetId, MemberId, PariwarId } from '../ids/index.js';
import { getCurrentMemberState } from '../member/read.js';
import { clampLimit } from '../pagination.js';
import type { MemberLifecycleState } from '../member/state.js';
import { consentRecords } from '../schema/consent_records.js';
import {
  IDENTITY_DOCUMENT_KINDS,
  type IdentityDocumentDestroyedReason,
  type IdentityDocumentKind,
  memberIdentityDocumentSets,
  memberIdentityDocuments,
} from '../schema/member_identity_documents.js';

// ── Consent (I5, DL5 (1)) ────────────────────────────────────────────────────────────────────────────────────────────

/**
 * The version of the consent text the person ticks (DL5 (1) — the memorial `copyVersion` precedent). ⚠ A NEW TEXT IS A NEW
 * VERSION: every upload re-checks it, and a person holding only an older version is asked again. Mirrored by the contracts
 * constant of the same name (a contracts test pins them equal). The text is a DRAFT behind Row 61 (a) / (b).
 */
export const IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION = 'identity-document-storage-2026-11-29';

/**
 * Story 13.9a — the version a person ticks before they see the photos a FIELD WORKER took: the same text without the line about who sees them, which would be
 * untrue there. Sending a photo accepts EITHER version (`hasOpenIdentityDocumentStorageConsentOfEitherVersion`); seeing or using a worker's photo needs THIS
 * one, whatever the person agreed to before. Mirrored by the contracts constant of the same name.
 */
export const IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER = 'identity-document-storage-field-worker-2026-12-30';
export type IdentityDocumentStorageConsentVersion =
  | typeof IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION
  | typeof IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER;

/**
 * Is there an OPEN `identity_document_storage` consent of `version` for this person (granted, not revoked, as of now)?
 * ⚠ "As of now" is `clock_timestamp()`, ⛔ `now()` (code review R31): `now()` is the transaction START, so a request that began
 * BEFORE the winner's transaction but queued on the intake lock behind it saw the winner's `granted_at` in its future, missed the
 * row and wrote a second consent and a second audit line. The caller holds the intake lock — the real clock is the right one.
 */
export async function hasOpenIdentityDocumentStorageConsent(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  version: IdentityDocumentStorageConsentVersion,
): Promise<boolean> {
  const rows = await db
    .select({ one: sql`1` })
    .from(consentRecords)
    .where(
      and(
        eq(consentRecords.pariwarId, pariwarId),
        eq(consentRecords.subjectId, memberId),
        eq(consentRecords.consentType, 'identity_document_storage'),
        sql`${consentRecords.grantedAt} <= clock_timestamp()`,
        sql`(${consentRecords.revokedAt} IS NULL OR clock_timestamp() < ${consentRecords.revokedAt})`,
        sql`${consentRecords.consentPayload} ->> 'copyVersion' = ${version}`,
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** May the person send photos (upload, take one again)? A consent of either version says so (Story 13.9a, AC5). */
export async function hasOpenIdentityDocumentStorageConsentOfEitherVersion(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<boolean> {
  return (
    (await hasOpenIdentityDocumentStorageConsent(db, pariwarId, memberId, IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION)) ||
    (await hasOpenIdentityDocumentStorageConsent(db, pariwarId, memberId, IDENTITY_DOCUMENT_STORAGE_CONSENT_VERSION_FIELD_WORKER))
  );
}

/**
 * Record the person's tick THROUGH `recordConsent` (the registry's one writer — AC 2) — idempotent: an open consent of the SAME
 * version is reused, ⛔ a second row. `auditId` is the grant-transition line the caller wrote FIRST (the house audit-or-throw
 * chain, ADR-0030): `consent/write.ts` calls a NULL `audit_id` "a compliance gap the FK alone cannot force", so it is REQUIRED
 * here, never optional. The caller holds the intake lock, which is what makes the check-then-write safe against a second tick.
 */
export async function recordIdentityDocumentStorageConsent(
  db: Db,
  input: {
    readonly pariwarId: PariwarId;
    readonly memberId: MemberId;
    readonly locale: 'hi' | 'en';
    readonly auditId: string;
    readonly version: IdentityDocumentStorageConsentVersion;
  },
): Promise<{ readonly reused: boolean }> {
  if (await hasOpenIdentityDocumentStorageConsent(db, input.pariwarId, input.memberId, input.version)) return { reused: true };
  await recordConsent(db, {
    pariwarId: input.pariwarId,
    subjectId: input.memberId,
    consentType: 'identity_document_storage',
    grantedViaActor: 'member_self',
    consentPayload: { copyVersion: input.version, locale: input.locale },
    auditId: input.auditId,
  });
  return { reused: false };
}

/**
 * Did the consent whose intent audit line is `auditId` LAND? (Code review R29 — the read-back after a COMMIT whose acknowledgement
 * was lost: the row carries the intent line's id, so this answers for THIS attempt, ⛔ for a consent some other request wrote.)
 */
export async function identityDocumentConsentLanded(db: Db, pariwarId: PariwarId, memberId: MemberId, auditId: string): Promise<boolean> {
  const rows = await db
    .select({ one: sql`1` })
    .from(consentRecords)
    .where(
      and(
        eq(consentRecords.pariwarId, pariwarId),
        eq(consentRecords.subjectId, memberId),
        eq(consentRecords.consentType, 'identity_document_storage'),
        eq(consentRecords.auditId, auditId),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** What a destroyed row says about its destruction — the read-back's evidence (code review R30). */
export interface IdentityDocumentDestruction {
  readonly destroyedAt: Date | null;
  readonly destroyedReason: IdentityDocumentDestroyedReason | null;
  readonly destroyedByActorId: string | null;
}

/** The destruction facts of one copy; `null` — no such row. */
export async function readIdentityDocumentDestruction(
  db: Db,
  pariwarId: PariwarId,
  documentId: IdentityDocumentId,
): Promise<IdentityDocumentDestruction | null> {
  const rows = await db
    .select({
      destroyedAt: memberIdentityDocuments.destroyedAt,
      destroyedReason: memberIdentityDocuments.destroyedReason,
      destroyedByActorId: memberIdentityDocuments.destroyedByActorId,
    })
    .from(memberIdentityDocuments)
    .where(and(eq(memberIdentityDocuments.pariwarId, pariwarId), eq(memberIdentityDocuments.documentId, documentId)))
    .limit(1);
  return rows[0] ?? null;
}

/**
 * Was THIS act the one that destroyed the copy? The same reason AND the same actor — ⛔ "destroyed at all": after a COMMIT that
 * really rolled back, a second staff member's destroy, a withdrawal, an erasure or the sweep may have marked the same copy first,
 * and answering 200 (this actor's name on the audit line) for their act is the lie the read-back exists to avoid (code review R30).
 */
export function destructionIsByThisAct(
  d: IdentityDocumentDestruction | null,
  act: { readonly actorId: string; readonly reason: IdentityDocumentDestroyedReason },
): boolean {
  return d !== null && d.destroyedAt !== null && d.destroyedReason === act.reason && d.destroyedByActorId === act.actorId;
}

// ── Refusals ───────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A refused write. `death_reported` — a claim is filed for the death (I7); the copy is KEPT. */
export class IdentityDocumentRefusedError extends Error {
  public readonly name = 'IdentityDocumentRefusedError';
  public constructor(
    public readonly memberId: string,
    public readonly reason: 'death_reported',
    public readonly why: string,
  ) {
    super(`[identity-documents] member ${memberId}: ${reason} — ${why}`);
  }
}

// ── Reads ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface IdentityDocumentCopy {
  readonly documentId: IdentityDocumentId;
  readonly kind: IdentityDocumentKind;
  readonly capturedAt: Date;
  readonly byteSize: number;
  /** Tier-1 ciphertext as stored; NULL once the object is deleted. */
  readonly storageObjectKeyCiphertext: string | null;
  readonly destroyedAt: Date | null;
  readonly destroyedReason: IdentityDocumentDestroyedReason | null;
  readonly objectDeletedAt: Date | null;
}

export interface SubmittedIdentityDocumentSet {
  readonly setId: IdentityDocumentSetId;
  readonly submittedAt: Date;
  /** Every copy of the set, held and destroyed, oldest first. */
  readonly documents: readonly IdentityDocumentCopy[];
}

const COPY_COLUMNS = {
  documentId: memberIdentityDocuments.documentId,
  kind: memberIdentityDocuments.kind,
  capturedAt: memberIdentityDocuments.capturedAt,
  byteSize: memberIdentityDocuments.byteSize,
  storageObjectKeyCiphertext: memberIdentityDocuments.storageObjectKeyCiphertext,
  destroyedAt: memberIdentityDocuments.destroyedAt,
  destroyedReason: memberIdentityDocuments.destroyedReason,
  objectDeletedAt: memberIdentityDocuments.objectDeletedAt,
} as const;

async function copiesOfSet(db: Db, pariwarId: PariwarId, setId: IdentityDocumentSetId): Promise<IdentityDocumentCopy[]> {
  return db
    .select(COPY_COLUMNS)
    .from(memberIdentityDocuments)
    .where(and(eq(memberIdentityDocuments.pariwarId, pariwarId), eq(memberIdentityDocuments.setId, setId)))
    .orderBy(asc(memberIdentityDocuments.capturedAt), asc(memberIdentityDocuments.documentId));
}

/**
 * The member's CURRENT submitted set — the set under check — and its copies, or `null`. Story 3.16a (DL2 (a)): a member may hold
 * earlier, SUPERSEDED sets too (a re-send after "could not be read"); at most one submitted set is current (0228's index), so
 * this is deterministic. The earlier sets are `readEarlierIdentityDocumentSets`. Reads only — the caller holds whatever lock its
 * decision needs.
 */
export async function readSubmittedIdentityDocumentSet(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<SubmittedIdentityDocumentSet | null> {
  const [set] = await db
    .select({ setId: memberIdentityDocumentSets.setId, submittedAt: memberIdentityDocumentSets.submittedAt })
    .from(memberIdentityDocumentSets)
    .where(
      and(
        eq(memberIdentityDocumentSets.pariwarId, pariwarId),
        eq(memberIdentityDocumentSets.memberId, memberId),
        isNotNull(memberIdentityDocumentSets.submittedAt),
        isNull(memberIdentityDocumentSets.supersededAt),
      ),
    )
    .limit(1);
  if (!set || set.submittedAt === null) return null;
  return { setId: set.setId, submittedAt: set.submittedAt, documents: await copiesOfSet(db, pariwarId, set.setId) };
}

/** An EARLIER submitted set — superseded by a re-send (Story 3.16a). Kept as for a member (`-546` O1 (A)). */
export interface EarlierIdentityDocumentSet extends SubmittedIdentityDocumentSet {
  readonly supersededAt: Date;
}

/**
 * The member's EARLIER (superseded) submitted sets, newest first, each with every copy, held and destroyed, oldest first (DL2
 * (b)). TWO queries — the sets, then every copy of them — ⛔ one per set. Never "under check": staff may open and destroy their
 * photos (DL7), nothing decides on them.
 */
export async function readEarlierIdentityDocumentSets(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<EarlierIdentityDocumentSet[]> {
  const sets = await db
    .select({
      setId: memberIdentityDocumentSets.setId,
      submittedAt: memberIdentityDocumentSets.submittedAt,
      supersededAt: memberIdentityDocumentSets.supersededAt,
    })
    .from(memberIdentityDocumentSets)
    .where(
      and(
        eq(memberIdentityDocumentSets.pariwarId, pariwarId),
        eq(memberIdentityDocumentSets.memberId, memberId),
        isNotNull(memberIdentityDocumentSets.submittedAt),
        isNotNull(memberIdentityDocumentSets.supersededAt),
      ),
    )
    .orderBy(desc(memberIdentityDocumentSets.submittedAt), asc(memberIdentityDocumentSets.setId));
  if (sets.length === 0) return [];
  const copies = await db
    .select({ ...COPY_COLUMNS, setId: memberIdentityDocuments.setId })
    .from(memberIdentityDocuments)
    .where(
      and(
        eq(memberIdentityDocuments.pariwarId, pariwarId),
        inArray(
          memberIdentityDocuments.setId,
          sets.map((x) => x.setId),
        ),
      ),
    )
    .orderBy(asc(memberIdentityDocuments.capturedAt), asc(memberIdentityDocuments.documentId));
  return sets.map((x) => {
    if (x.submittedAt === null || x.supersededAt === null) throw new Error('[readEarlierIdentityDocumentSets] filtered columns came back null');
    return {
      setId: x.setId,
      submittedAt: x.submittedAt,
      supersededAt: x.supersededAt,
      documents: copies
        .filter((c) => c.setId === x.setId)
        .map((c) => ({
          documentId: c.documentId,
          kind: c.kind,
          capturedAt: c.capturedAt,
          byteSize: c.byteSize,
          storageObjectKeyCiphertext: c.storageObjectKeyCiphertext,
          destroyedAt: c.destroyedAt,
          destroyedReason: c.destroyedReason,
          objectDeletedAt: c.objectDeletedAt,
        })),
    };
  });
}

/** The HELD copies of a set. */
export const heldCopies = (set: { readonly documents: readonly IdentityDocumentCopy[] }): readonly IdentityDocumentCopy[] =>
  set.documents.filter((d) => d.destroyedAt === null);

/** Does the set hold one copy of EVERY kind? (DL2 (h) — the E route; DL9 (a) — `documents_reviewable`.) */
export function holdsEveryKind(set: { readonly documents: readonly IdentityDocumentCopy[] }): boolean {
  const held = new Set(heldCopies(set).map((d) => d.kind));
  return IDENTITY_DOCUMENT_KINDS.every((k) => held.has(k));
}

/** The OPEN set's id, or `null` (no row is created here). */
export async function readOpenIdentityDocumentSetId(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<IdentityDocumentSetId | null> {
  const [set] = await db
    .select({ setId: memberIdentityDocumentSets.setId })
    .from(memberIdentityDocumentSets)
    .where(
      and(
        eq(memberIdentityDocumentSets.pariwarId, pariwarId),
        eq(memberIdentityDocumentSets.memberId, memberId),
        isNull(memberIdentityDocumentSets.submittedAt),
      ),
    )
    .limit(1);
  return set?.setId ?? null;
}

/** The kinds HELD in the member's open set (AC 6 (b) — the app's resume). */
export async function readHeldKindsInOpenSet(db: Db, pariwarId: PariwarId, memberId: MemberId): Promise<IdentityDocumentKind[]> {
  const setId = await readOpenIdentityDocumentSetId(db, pariwarId, memberId);
  if (setId === null) return [];
  const held = heldCopies({ documents: await copiesOfSet(db, pariwarId, setId) }).map((d) => d.kind);
  return IDENTITY_DOCUMENT_KINDS.filter((k) => held.includes(k));
}

/** Every copy of the member, in every set, oldest first — the upload's COMMIT read-back reads this (the data download, AC 14, runs its own PICKED-column query in `data-export/assemble.ts`). */
export async function listIdentityDocumentsOfMember(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<IdentityDocumentCopy[]> {
  return db
    .select(COPY_COLUMNS)
    .from(memberIdentityDocuments)
    .where(and(eq(memberIdentityDocuments.pariwarId, pariwarId), eq(memberIdentityDocuments.memberId, memberId)))
    .orderBy(asc(memberIdentityDocuments.capturedAt), asc(memberIdentityDocuments.documentId));
}

// ── Destruction — the ONLY writers of the destruction columns ───────────────────────────────────────────────────────

export interface DestroyedCopy {
  readonly documentId: IdentityDocumentId;
  readonly kind: IdentityDocumentKind;
  /** The key to delete after COMMIT (Tier-1 ciphertext — the caller decrypts it). */
  readonly storageObjectKeyCiphertext: string;
}

/**
 * The key of a copy that was JUST marked or read as held. 0223's coherence CHECK keeps the key until the object is deleted, so a
 * null here means that invariant is broken — and an empty string (what this used to fabricate) would send the erasure, the sweep
 * and the replaced-object callers to decrypt and delete nothing, every run, with no sign why (code review R18). It throws where
 * it is made.
 */
function keyOfHeldCopy(row: { readonly documentId: IdentityDocumentId; readonly storageObjectKeyCiphertext: string | null }): string {
  if (row.storageObjectKeyCiphertext === null) {
    throw new Error(`[identity-documents] copy ${row.documentId} has no stored key — 0223's coherence CHECK keeps it until the object is deleted`);
  }
  return row.storageObjectKeyCiphertext;
}

/** Mark HELD copies destroyed (a row transition, one-way — 0223). Returns what was marked. ⛔ Not exported: the exported functions below are the only ways in. */
async function markDestroyed(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  where: {
    readonly documentIds?: readonly IdentityDocumentId[];
    readonly setId?: IdentityDocumentSetId;
    /** Only copies of this kind — the destroy act's death-report allowance names the Aadhaar copy ONLY (I7). */
    readonly onlyKind?: IdentityDocumentKind;
  },
  reason: IdentityDocumentDestroyedReason,
  actorId: string | null,
): Promise<DestroyedCopy[]> {
  const conditions = [
    eq(memberIdentityDocuments.pariwarId, pariwarId),
    eq(memberIdentityDocuments.memberId, memberId),
    isNull(memberIdentityDocuments.destroyedAt),
  ];
  if (where.documentIds !== undefined) {
    if (where.documentIds.length === 0) return [];
    conditions.push(inArray(memberIdentityDocuments.documentId, [...where.documentIds]));
  }
  if (where.setId !== undefined) conditions.push(eq(memberIdentityDocuments.setId, where.setId));
  if (where.onlyKind !== undefined) conditions.push(eq(memberIdentityDocuments.kind, where.onlyKind));
  const rows = await db
    .update(memberIdentityDocuments)
    .set({ destroyedAt: sql`clock_timestamp()`, destroyedReason: reason, destroyedByActorId: actorId })
    .where(and(...conditions))
    .returning({
      documentId: memberIdentityDocuments.documentId,
      kind: memberIdentityDocuments.kind,
      storageObjectKeyCiphertext: memberIdentityDocuments.storageObjectKeyCiphertext,
    });
  return rows.map((r) => ({ documentId: r.documentId, kind: r.kind, storageObjectKeyCiphertext: keyOfHeldCopy(r) }));
}

/**
 * ⭐ The destroy act's mark and the upload's replace (DL7 (a), DL8): takes the intake lock FIRST (re-entrant), re-checks the death
 * report at execution (I7) — a standing report REFUSES every reason except `aadhaar_number_visible` (`-531` Q4 A), and even
 * then marks the AADHAAR copy only (code review R18: the allowance is for that one photo, ⛔ for whatever ids a caller names) —
 * then marks the named HELD copies. MUST run inside the caller's Pariwar-scoped transaction.
 * ⚠ DELIBERATE — the death-report allowance for the Aadhaar photo (`-531` Q4 A). RE-EXAMINE WHEN counsel answers Q4's legal half
 * (Row 61 (b): an unmasked copy after a death, against `-423`) or the Panel supersedes Q4 A.
 *
 * @throws IdentityDocumentRefusedError (`death_reported`)
 */
export async function destroyIdentityDocuments(
  client: pg.PoolClient,
  input: {
    readonly pariwarId: PariwarId;
    readonly memberId: MemberId;
    readonly documentIds: readonly IdentityDocumentId[];
    readonly reason: 'replaced_before_submit' | 'aadhaar_number_visible';
    readonly actorId: string;
  },
): Promise<DestroyedCopy[]> {
  const deathReported = await lockAndReadDeathReport(client, input.pariwarId, input.memberId);
  if (deathReported && input.reason !== 'aadhaar_number_visible') {
    throw new IdentityDocumentRefusedError(input.memberId, 'death_reported', 'a claim is filed for this death — the copy is kept');
  }
  return markDestroyed(
    bindScopedDb(client),
    input.pariwarId,
    input.memberId,
    { documentIds: input.documentIds, ...(deathReported ? { onlyKind: 'aadhaar_masked' as const } : {}) },
    input.reason,
    input.actorId,
  );
}

/**
 * The withdrawal's and the erasure's mark (DL7 (b), (c)): every HELD copy of the member, in every set. ⚠ It RELIES on its
 * callers' locks and their death-report refusal — the withdrawal handler's `assertWithdrawable` (`lockAndReadDeathReport`) and
 * the two erasure callers' `acquireErasureLocks` + `resolveRtbfLegality`; it takes a drizzle `Db` (as `anonymizeMember`
 * does) and cannot take them itself. The erasure fence keeps `anonymizeMember` callable only from those two callers.
 * ⚠ DELIBERATE (code review R47, R18 (d)) — no death-report check and no lock of its own: a withdrawal or an erasure that has
 * already been ruled legal must destroy the held copies, and the rows are locked `FOR UPDATE` below. RE-EXAMINE WHEN a caller other
 * than the withdrawal handler and the two erasure paths appears (the fence in `apps/api/tests/unit` should fail first), or when a
 * ruling lets a standing death report stop an erasure or a withdrawal from destroying photos.
 */
export async function markIdentityDocumentsForMemberExit(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
  reason: 'member_withdrew' | 'erased',
): Promise<DestroyedCopy[]> {
  // TWO statements, ⛔ `.returning()`: the held copies' keys are read FIRST, then ONE unconditional mark over the member's held
  // copies (the erasure's completeness check counts every table `anonymizeMember` updates — this one always runs). Under the
  // callers' locks nothing can be uploaded between the two.
  const held = await db
    .select({
      documentId: memberIdentityDocuments.documentId,
      kind: memberIdentityDocuments.kind,
      storageObjectKeyCiphertext: memberIdentityDocuments.storageObjectKeyCiphertext,
    })
    .from(memberIdentityDocuments)
    .where(
      and(
        eq(memberIdentityDocuments.pariwarId, pariwarId),
        eq(memberIdentityDocuments.memberId, memberId),
        isNull(memberIdentityDocuments.destroyedAt),
      ),
    )
    // The rows are locked between the read and the mark (code review R18) — the callers' advisory locks are the first line,
    // this keeps a stray writer from slipping a copy in between the two statements.
    .for('update');
  await db
    .update(memberIdentityDocuments)
    .set({ destroyedAt: sql`clock_timestamp()`, destroyedReason: reason, destroyedByActorId: null })
    .where(
      and(
        eq(memberIdentityDocuments.pariwarId, pariwarId),
        eq(memberIdentityDocuments.memberId, memberId),
        isNull(memberIdentityDocuments.destroyedAt),
      ),
    );
  return held.map((r) => ({ documentId: r.documentId, kind: r.kind, storageObjectKeyCiphertext: keyOfHeldCopy(r) }));
}

/**
 * Record that a destroyed copy's OBJECT is gone (DL7 mechanics): `object_deleted_at` + the key NULLed, one-way. Called only by
 * the upload handler, the destroy handler, the two erasure callers and the sweep (a source fence, AC 13 (b)). Returns whether a
 * row matched (a copy already recorded, or never destroyed, matches none).
 */
export async function recordIdentityDocumentObjectDeleted(
  db: Db,
  pariwarId: PariwarId,
  documentId: IdentityDocumentId,
): Promise<boolean> {
  const rows = await db
    .update(memberIdentityDocuments)
    .set({ objectDeletedAt: sql`clock_timestamp()`, storageObjectKeyCiphertext: null })
    .where(
      and(
        eq(memberIdentityDocuments.pariwarId, pariwarId),
        eq(memberIdentityDocuments.documentId, documentId),
        isNotNull(memberIdentityDocuments.destroyedAt),
        isNull(memberIdentityDocuments.objectDeletedAt),
      ),
    )
    .returning({ documentId: memberIdentityDocuments.documentId });
  return rows.length > 0;
}

// ── The upload and the submit (AC 6) ───────────────────────────────────────────────────────────────────────────────────

/**
 * Store one copy in the member's OPEN set (creating the set if none) and destroy the earlier HELD copy of the same kind
 * (`replaced_before_submit`, the person's own re-take). Takes the intake lock FIRST (via `destroyIdentityDocuments` /
 * `lockAndReadDeathReport` — re-entrant); the caller has already re-read the member's state under it. MUST run inside the
 * caller's Pariwar-scoped transaction. Returns the new copy and the replaced ones (their objects are deleted after COMMIT).
 *
 * @throws IdentityDocumentRefusedError (`death_reported`)
 */
export async function storeIdentityDocumentCopy(
  client: pg.PoolClient,
  input: {
    readonly pariwarId: PariwarId;
    readonly memberId: MemberId;
    /** Minted by the caller — the object key names it, and the object is `put` before this transaction. */
    readonly documentId: IdentityDocumentId;
    readonly kind: IdentityDocumentKind;
    readonly storageObjectKeyCiphertext: string;
    readonly byteSize: number;
  },
): Promise<{ readonly documentId: IdentityDocumentId; readonly replaced: DestroyedCopy[] }> {
  if (await lockAndReadDeathReport(client, input.pariwarId, input.memberId)) {
    throw new IdentityDocumentRefusedError(input.memberId, 'death_reported', 'a claim is filed for this death');
  }
  const db = bindScopedDb(client);
  let setId = await readOpenIdentityDocumentSetId(db, input.pariwarId, input.memberId);
  if (setId === null) {
    const [created] = await db
      .insert(memberIdentityDocumentSets)
      .values({ pariwarId: input.pariwarId, memberId: input.memberId })
      .returning({ setId: memberIdentityDocumentSets.setId });
    if (!created) throw new Error('[storeIdentityDocumentCopy] set insert returned no row — check session scope');
    setId = created.setId;
  }
  const earlier = heldCopies({ documents: await copiesOfSet(db, input.pariwarId, setId) }).filter((d) => d.kind === input.kind);
  const replaced = await destroyIdentityDocuments(client, {
    pariwarId: input.pariwarId,
    memberId: input.memberId,
    documentIds: earlier.map((d) => d.documentId),
    reason: 'replaced_before_submit',
    actorId: input.memberId,
  });
  const [row] = await db
    .insert(memberIdentityDocuments)
    .values({
      documentId: input.documentId,
      pariwarId: input.pariwarId,
      memberId: input.memberId,
      setId,
      kind: input.kind,
      storageObjectKeyCiphertext: input.storageObjectKeyCiphertext,
      byteSize: input.byteSize,
    })
    .returning({ documentId: memberIdentityDocuments.documentId });
  if (!row) throw new Error('[storeIdentityDocumentCopy] insert returned no row — check session scope');
  return { documentId: row.documentId, replaced };
}

/**
 * Submit the open set — exactly one HELD copy of each kind (AC 6 (c)). The caller holds the intake lock and has re-read the
 * state (unbounded) under it. Stamps `submitted_at` (one-way). Returns the missing kinds when the set is incomplete.
 */
export async function submitIdentityDocumentSet(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<{ readonly ok: true; readonly setId: IdentityDocumentSetId } | { readonly ok: false; readonly missing: IdentityDocumentKind[] }> {
  const setId = await readOpenIdentityDocumentSetId(db, pariwarId, memberId);
  if (setId === null) return { ok: false, missing: [...IDENTITY_DOCUMENT_KINDS] };
  const held = new Set(heldCopies({ documents: await copiesOfSet(db, pariwarId, setId) }).map((d) => d.kind));
  const missing = IDENTITY_DOCUMENT_KINDS.filter((k) => !held.has(k));
  if (missing.length > 0) return { ok: false, missing };
  const stamped = await db
    .update(memberIdentityDocumentSets)
    .set({ submittedAt: sql`clock_timestamp()` })
    .where(
      and(
        eq(memberIdentityDocumentSets.pariwarId, pariwarId),
        eq(memberIdentityDocumentSets.setId, setId),
        isNull(memberIdentityDocumentSets.submittedAt),
      ),
    )
    .returning({ setId: memberIdentityDocumentSets.setId });
  if (stamped.length !== 1) throw new Error('[submitIdentityDocumentSet] the open set was not stamped — check session scope');
  return { ok: true, setId };
}

/**
 * ⭐ The RE-SEND's submit (Story 3.16a, DL2 (c); `-531` Q1 (b) B): the member already holds a CURRENT submitted set; the open
 * draft replaces it as the set under check. In THIS order (Trap 1 — 0228's one-current index is not deferrable):
 *   1. the open draft holds one HELD copy of every kind — else `{ ok: false, missing }` exactly as `submitIdentityDocumentSet`,
 *      BEFORE anything is written;
 *   2. a current submitted set exists — else `{ ok: false, reason: 'no_current_set' }` (a re-send always follows one);
 *   3. the current set is SUPERSEDED (`superseded_at = clock_timestamp()`);
 *   4. the draft is STAMPED (`submitted_at = clock_timestamp()`).
 * The earlier set's photos stay HELD (`-546` O1 (A)). The caller holds the intake lock and has decided, under it, that the member
 * may re-send (`identityDocumentResendIneligibility`). ⛔ Touches the KYC profile or the lifecycle (I2).
 */
export async function supersedeAndSubmitIdentityDocumentSet(
  db: Db,
  pariwarId: PariwarId,
  memberId: MemberId,
): Promise<
  | { readonly ok: true; readonly setId: IdentityDocumentSetId; readonly supersededSetId: IdentityDocumentSetId }
  | { readonly ok: false; readonly missing: IdentityDocumentKind[] }
  | { readonly ok: false; readonly reason: 'no_current_set' }
> {
  const draftId = await readOpenIdentityDocumentSetId(db, pariwarId, memberId);
  if (draftId === null) return { ok: false, missing: [...IDENTITY_DOCUMENT_KINDS] };
  const held = new Set(heldCopies({ documents: await copiesOfSet(db, pariwarId, draftId) }).map((d) => d.kind));
  const missing = IDENTITY_DOCUMENT_KINDS.filter((k) => !held.has(k));
  if (missing.length > 0) return { ok: false, missing };
  const superseded = await db
    .update(memberIdentityDocumentSets)
    .set({ supersededAt: sql`clock_timestamp()` })
    .where(
      and(
        eq(memberIdentityDocumentSets.pariwarId, pariwarId),
        eq(memberIdentityDocumentSets.memberId, memberId),
        isNotNull(memberIdentityDocumentSets.submittedAt),
        isNull(memberIdentityDocumentSets.supersededAt),
      ),
    )
    .returning({ setId: memberIdentityDocumentSets.setId });
  if (superseded.length === 0) return { ok: false, reason: 'no_current_set' };
  if (superseded.length !== 1) throw new Error('[supersedeAndSubmitIdentityDocumentSet] more than one current set — 0228 forbids it');
  const stamped = await db
    .update(memberIdentityDocumentSets)
    .set({ submittedAt: sql`clock_timestamp()` })
    .where(
      and(
        eq(memberIdentityDocumentSets.pariwarId, pariwarId),
        eq(memberIdentityDocumentSets.setId, draftId),
        isNull(memberIdentityDocumentSets.submittedAt),
      ),
    )
    .returning({ setId: memberIdentityDocumentSets.setId });
  if (stamped.length !== 1) throw new Error('[supersedeAndSubmitIdentityDocumentSet] the open set was not stamped — check session scope');
  return { ok: true, setId: draftId, supersededSetId: superseded[0]!.setId };
}

// ── DL8a — which held copies staff may view and destroy ─────────────────────────────────────────────────────────────────

export type IdentityDocumentAccessIneligibility = 'anonymized' | 'death_reported';

/**
 * ⭐ DL8a (O8, answered "Any held copy"): a HELD copy of a SUBMITTED set, of a member in ANY lifecycle state except
 * `anonymized`; under a standing death report, the AADHAAR copy only (`-531` Q4 A — view and destroy). ⛔ 3.13's "awaiting a
 * check" rule (F9), which would refuse `pending-fee` people, every confirmed member and terminated members. SCOPE (which
 * staff member) stays the route chain's. "Held" and "submitted" are the caller's data conditions. Pure.
 */
export function identityDocumentAccessIneligibility(facts: {
  readonly state: MemberLifecycleState;
  readonly deathReported: boolean;
  readonly kind: IdentityDocumentKind;
}): IdentityDocumentAccessIneligibility | null {
  if (facts.state === 'anonymized') return 'anonymized';
  if (facts.deathReported && facts.kind !== 'aadhaar_masked') return 'death_reported';
  return null;
}

// ── The sweep (DL7 (a2), (e), (i)) ─────────────────────────────────────────────────────────────────────────────────────

/** 30 days — `-516` Q2 A's figure for drafts, applied to a self-signup by `-531` Q2 A. */
export const IDENTITY_DOCUMENT_SWEEP_AGE_DAYS = 30;

export interface IdentityDocumentSweepCandidate {
  readonly pariwarId: PariwarId;
  readonly memberId: MemberId;
  readonly setId: IdentityDocumentSetId;
  readonly rule: 'draft_abandoned' | 'signup_not_finished';
}

/**
 * The sets the sweep may mark — UNLOCKED (the mark re-reads under the lock — `sweepMarkIdentityDocumentSet`). Runs on the jobs'
 * BYPASSRLS login: every row carries its `pariwar_id` and the mark names it (Trap 5). ⚠ DELIBERATE — a cross-tenant read: ONE OF THE
 * TWO places the photo tables are read without a tenant scope (the other is `selectIdentityDocumentObjectRetries` below; the jobs
 * test pins exactly these two shapes). RE-EXAMINE WHEN the jobs login stops being BYPASSRLS, or a THIRD cross-tenant selection
 * is added (the shape is then a pattern, and wants its own fence).
 *   (a2) `draft_abandoned`     — an UNSUBMITTED set holding a copy, whose newest copy is older than 30 days, in ANY state.
 *   (e)  `signup_not_finished` — a SUBMITTED set holding a copy, of a person still in `pending-fee`, submitted > 30 days ago.
 * Code review R17 (footgun #68 (a)–(b)): ⛔ a set whose member has a standing death report is selected at all — the claim
 * module's ONE set-read predicate (`noStandingDeathReportSql`), so a refused set never fills the window run after run (the mark
 * still re-reads the report UNDER the lock and is the authority); and the order is explicit — the longest-eligible first, ⛔
 * whatever the planner returns — so a backlog is worked off oldest-first.
 */
export async function selectIdentityDocumentSweepCandidates(
  db: Db,
  opts: { readonly limit: number },
): Promise<IdentityDocumentSweepCandidate[]> {
  const result = await db.execute<{ pariwar_id: string; member_id: string; set_id: string; rule: IdentityDocumentSweepCandidate['rule'] }>(sql`
    SELECT u.pariwar_id, u.member_id, u.set_id, u.rule
      FROM (
        SELECT s.pariwar_id, s.member_id, s.set_id, 'draft_abandoned' AS rule,
               (SELECT max(d.captured_at) FROM member_identity_documents d
                 WHERE d.pariwar_id = s.pariwar_id AND d.set_id = s.set_id) AS eligible_since
          FROM member_identity_document_sets s
         WHERE s.submitted_at IS NULL
           AND EXISTS (SELECT 1 FROM member_identity_documents d
                        WHERE d.pariwar_id = s.pariwar_id AND d.set_id = s.set_id AND d.destroyed_at IS NULL)
           AND (SELECT max(d.captured_at) FROM member_identity_documents d
                 WHERE d.pariwar_id = s.pariwar_id AND d.set_id = s.set_id)
               < now() - make_interval(days => ${IDENTITY_DOCUMENT_SWEEP_AGE_DAYS})
           AND ${noStandingDeathReportSql(sql`s.pariwar_id`, sql`s.member_id`)}
        UNION ALL
        SELECT s.pariwar_id, s.member_id, s.set_id, 'signup_not_finished' AS rule, s.submitted_at AS eligible_since
          FROM member_identity_document_sets s
          JOIN members m ON m.member_id = s.member_id AND m.pariwar_id = s.pariwar_id
         WHERE s.submitted_at IS NOT NULL
           AND s.submitted_at < now() - make_interval(days => ${IDENTITY_DOCUMENT_SWEEP_AGE_DAYS})
           AND m.state = 'pending-fee'
           AND EXISTS (SELECT 1 FROM member_identity_documents d
                        WHERE d.pariwar_id = s.pariwar_id AND d.set_id = s.set_id AND d.destroyed_at IS NULL)
           AND ${noStandingDeathReportSql(sql`s.pariwar_id`, sql`s.member_id`)}
      ) u
     ORDER BY u.eligible_since ASC, u.set_id ASC
     LIMIT ${clampLimit(opts.limit, { default: 500, cap: 500 })}`);
  return result.rows.map((r) => ({
    pariwarId: r.pariwar_id as PariwarId,
    memberId: r.member_id as MemberId,
    setId: r.set_id as IdentityDocumentSetId,
    rule: r.rule,
  }));
}

/**
 * The sweep's mark of ONE selected set, decided AGAIN under the lock (footgun #74 (a)): intake key FIRST, the death report
 * (a standing report ⇒ `death_reported`, the copies KEPT — I7), then an UNBOUNDED re-read of the facts the selection used —
 * the person's state (`signup_not_finished` needs `pending-fee`) and the set (still unsubmitted / submitted, still old, still
 * holding a copy). A changed fact ⇒ `skipped`. MUST run inside a transaction scoped to `candidate.pariwarId`.
 */
export async function sweepMarkIdentityDocumentSet(
  client: pg.PoolClient,
  candidate: IdentityDocumentSweepCandidate,
): Promise<{ readonly outcome: 'marked' | 'skipped' | 'death_reported'; readonly destroyed: DestroyedCopy[] }> {
  if (await lockAndReadDeathReport(client, candidate.pariwarId, candidate.memberId)) {
    return { outcome: 'death_reported', destroyed: [] };
  }
  const db = bindScopedDb(client);
  const facts = await db.execute<{ submitted: boolean; old: boolean; held: boolean }>(sql`
    SELECT s.submitted_at IS NOT NULL AS submitted,
           (CASE WHEN s.submitted_at IS NULL
                 THEN (SELECT max(d.captured_at) FROM member_identity_documents d
                        WHERE d.pariwar_id = s.pariwar_id AND d.set_id = s.set_id)
                 ELSE s.submitted_at END) < now() - make_interval(days => ${IDENTITY_DOCUMENT_SWEEP_AGE_DAYS}) AS old,
           EXISTS (SELECT 1 FROM member_identity_documents d
                    WHERE d.pariwar_id = s.pariwar_id AND d.set_id = s.set_id AND d.destroyed_at IS NULL) AS held
      FROM member_identity_document_sets s
     WHERE s.pariwar_id = ${candidate.pariwarId} AND s.set_id = ${candidate.setId} AND s.member_id = ${candidate.memberId}`);
  const f = facts.rows[0];
  if (f === undefined || !f.held || !f.old) return { outcome: 'skipped', destroyed: [] };
  if (candidate.rule === 'draft_abandoned' && f.submitted) return { outcome: 'skipped', destroyed: [] };
  if (candidate.rule === 'signup_not_finished') {
    if (!f.submitted) return { outcome: 'skipped', destroyed: [] };
    if ((await getCurrentMemberState(db, candidate.memberId)) !== 'pending-fee') return { outcome: 'skipped', destroyed: [] };
  }
  const destroyed = await markDestroyed(db, candidate.pariwarId, candidate.memberId, { setId: candidate.setId }, candidate.rule, null);
  return { outcome: 'marked', destroyed };
}

export interface IdentityDocumentObjectRetry {
  readonly pariwarId: PariwarId;
  readonly documentId: IdentityDocumentId;
  readonly storageObjectKeyCiphertext: string;
  readonly destroyedAt: Date;
}

/**
 * Destroyed copies whose OBJECT is not yet deleted (DL7 (i) — a failed delete after COMMIT, or a withdrawal that left it to the
 * sweep), oldest first. The time between retries is the sweep's own cadence (15 minutes) — ⛔ a flat attempt count; the caller
 * passes the rows it already tried THIS run (`excludeDocumentIds`) so one always-failing row cannot block the rows behind it, and
 * reports a row still pending after a day (footgun #68 (a)–(b)).
 * ⚠ DELIBERATE — the SECOND cross-tenant read (code review R47): no tenant scope and no `pariwar_id` predicate, on the BYPASSRLS jobs
 * login; each row returns its `pariwar_id` and the delete / record names it (Trap 5, pinned by the jobs test). It only ever reads
 * copies that are ALREADY destroyed. RE-EXAMINE WHEN the jobs login stops being BYPASSRLS, or this read starts to return anything
 * but the object of an already-destroyed copy.
 */
export async function selectIdentityDocumentObjectRetries(
  db: Db,
  opts: { readonly limit: number; readonly excludeDocumentIds?: readonly IdentityDocumentId[] },
): Promise<IdentityDocumentObjectRetry[]> {
  const exclude = opts.excludeDocumentIds ?? [];
  const rows = await db
    .select({
      pariwarId: memberIdentityDocuments.pariwarId,
      documentId: memberIdentityDocuments.documentId,
      storageObjectKeyCiphertext: memberIdentityDocuments.storageObjectKeyCiphertext,
      destroyedAt: memberIdentityDocuments.destroyedAt,
    })
    .from(memberIdentityDocuments)
    .where(
      and(
        isNotNull(memberIdentityDocuments.destroyedAt),
        isNull(memberIdentityDocuments.objectDeletedAt),
        exclude.length > 0 ? notInArray(memberIdentityDocuments.documentId, [...exclude]) : undefined,
      ),
    )
    .orderBy(asc(memberIdentityDocuments.destroyedAt), asc(memberIdentityDocuments.documentId))
    .limit(clampLimit(opts.limit, { default: 50, cap: 200 }));
  return rows.flatMap((r) =>
    r.storageObjectKeyCiphertext !== null && r.destroyedAt !== null
      ? [{ pariwarId: r.pariwarId, documentId: r.documentId, storageObjectKeyCiphertext: r.storageObjectKeyCiphertext, destroyedAt: r.destroyedAt }]
      : [],
  );
}
