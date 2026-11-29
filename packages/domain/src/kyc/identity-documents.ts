// Story 3.16 — the uploaded identity photos (PAN card, masked Aadhaar, selfie): reads, writes, destruction and the sweep's
// selection. Transport-free; ⛔ opens no ciphertext (the object key arrives ALREADY ENCRYPTED and is returned as stored).
//
// ⭐ I9 — ONE lock per member, FIRST: every write here runs under the member's claim-INTAKE advisory key (the key
// `lockAndReadDeathReport` takes — re-entrant within a transaction), taken by the caller or by the function itself BEFORE any
// state read; a mark that also needs the RTBF key takes it SECOND (`acquireErasureLocks`' order). ⛔ A third per-member key.
// ⭐ I7 — every deletion re-checks the death lock AT EXECUTION, under that lock.

import { and, asc, eq, isNotNull, isNull } from 'drizzle-orm';

import type { Db } from '../db.js';
import type { IdentityDocumentId, IdentityDocumentSetId, MemberId, PariwarId } from '../ids/index.js';
import {
  IDENTITY_DOCUMENT_KINDS,
  type IdentityDocumentDestroyedReason,
  type IdentityDocumentKind,
  memberIdentityDocumentSets,
  memberIdentityDocuments,
} from '../schema/member_identity_documents.js';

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

/** The member's SUBMITTED set and its copies, or `null`. Reads only — the caller holds whatever lock its decision needs. */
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
      ),
    )
    .limit(1);
  if (!set || set.submittedAt === null) return null;
  const documents = await db
    .select(COPY_COLUMNS)
    .from(memberIdentityDocuments)
    .where(and(eq(memberIdentityDocuments.pariwarId, pariwarId), eq(memberIdentityDocuments.setId, set.setId)))
    .orderBy(asc(memberIdentityDocuments.capturedAt), asc(memberIdentityDocuments.documentId));
  return { setId: set.setId, submittedAt: set.submittedAt, documents };
}

/** The HELD copies of a set. */
export const heldCopies = (set: SubmittedIdentityDocumentSet): readonly IdentityDocumentCopy[] =>
  set.documents.filter((d) => d.destroyedAt === null);

/** Does the set hold one copy of EVERY kind? (DL2 (h) — the E route; DL9 (a) — `documents_reviewable`.) */
export function holdsEveryKind(set: SubmittedIdentityDocumentSet): boolean {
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
