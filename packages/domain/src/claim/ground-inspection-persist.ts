// Ground-inspection persistence writers — Story 6.7 (Task 4). Transport-free.
//
// The write side of the ground-inspection substrate. Each assignment is the addressable unit
// (D5/D6): a claim may hold MANY (parallel/sequential, same or different district). The ONE
// concurrency primitive is the assignment ROW LOCK (`SELECT … FOR UPDATE` by ground_inspection_id):
// every mutating verb on an existing assignment takes it FIRST, asserts `status = 'scheduled'`
// (a terminal assignment is immutable → GroundInspectionNotActiveError), and only then mutates —
// so complete-vs-refuse-vs-reschedule-vs-photo on one assignment can never both win, and the
// photo-count checks are race-proof (counted while holding the parent lock).
//
//   · scheduleGroundInspection        — open a NEW assignment (idempotent, claim-key-first).
//   · rescheduleGroundInspection      — supersede a SPECIFIC assignment + open its replacement.
//   · recordGroundInspectionFindings  — update structured findings + free-text notes.
//   · addGroundInspectionPhoto        — append one photo row (bounded, under the parent lock).
//   · completeGroundInspection        — atomic {≥1-photo + row update + completed event}.
//   · recordGroundInspectionRefusal   — the AC4a photo-refused/evidence-unavailable disposition.
//
// The two events (`claim.ground_inspection_scheduled` / `_completed`) are IDENTITY annotations
// emitted ONLY via `claim.projectClaimState` (the sole `claims.current_state` writer). Every
// emission writer re-reads the claim's state INSIDE the scope-tx and rejects when it is outside the
// inspection write window (GroundInspectionClaimNotInVerificationError — the 6.6 lesson: an
// unconditional identity-event append onto a resolved claim is a false evidentiary fact).
//
// ⭐ Story 6.26 GI3 (`2026-10-06-282`, amended by `-283` A1 / A4 / A5): the window is no longer
// `verification_in_progress` alone. The approval gate now waits for a completed inspection
// (`ground-inspection-approval.ts`), and a claim can reach an approval with ⛔ no inspection (a denial
// overturned on appeal → `reversed`; an escalation resolved as approve → `verifier_approved`; an R9
// refile whose inheritance vanished → `state_trustee_approved`). So the window is every state in which
// the gate can refuse: `CLAIM_REVIEW_WINDOW_STATES` (imported, ⛔ never copied) plus
// `state_trustee_approved` WHILE the claim carries a live `routed_to_r9` routing row — ONE exported
// predicate (`isClaimInGroundInspectionWindow`), used by every writer AND the API `schedule` pre-check.
// The events stay identity annotations and carry the claim's ACTUAL state. ⭐ The three EVENT-EMITTING
// writers (schedule / reschedule / complete) evaluate it on the claim row taken `FOR UPDATE` (lock
// order assignment → claim, the order every writer here already used through `projectClaimState`);
// findings / photo / refusal emit ⛔ no event, touch ⛔ no claim row, and keep an unlocked read.
//
// SCHEDULE/RESCHEDULE IDEMPOTENCY (the D5 substitute for a uniqueness constraint). With no DB
// uniqueness on the assignment, a retried POST must not mint a duplicate. The writer generates
// the assignment id app-side, then claims a scoped `idempotency_keys` row (`scoped_key → id`) as
// its FIRST write; the key's unique index is the serialization point. We use ON CONFLICT DO
// NOTHING (the established `idempotency_keys`/keyed-store + persistPeerMeshSelection posture) —
// it BLOCKS on a concurrent same-key INSERT and, once that commits, resolves to a 0-row no-op
// WITHOUT aborting the caller's tx (a plain INSERT would 23505-abort it, forcing a raw SAVEPOINT
// recovery — the story described that recovery, but ON CONFLICT DO NOTHING reaches the same
// serialization more cleanly and is what the rest of the codebase does with this table). The
// loser re-reads the bound id and returns the winner's assignment, persisting NOTHING (no
// assignment, no event). The key claim shares the caller's tx, so any later failure rolls it back
// too (no orphan key). See `[[project_domain_limit_clamp_and_savepoint_retry]]`.

import { randomUUID } from 'node:crypto';

import { and, eq, sql } from 'drizzle-orm';
import type pg from 'pg';

import { bindScopedDb, type Db } from '../db.js';
import { istDateOf } from '../cycle-calendar/holiday-resolver.js';
import {
  type ClaimId,
  type GroundInspectionId,
  type PariwarId,
  groundInspectionId as brandGroundInspectionId,
} from '../ids/index.js';
import { idempotencyKeys } from '../schema/idempotency_keys.js';
import type { ClaimRow } from '../schema/claims.js';
import {
  type ClaimGroundInspectionRow,
  type GroundInspectionCertificateVerdict,
  type GroundInspectionDeathDateSource,
  type GroundInspectionRefusalReason,
  type GroundInspectionSiteType,
  type GroundInspectionStage,
  claimGroundInspections,
} from '../schema/claim_ground_inspections.js';
import {
  type ClaimGroundInspectionPhotoRow,
  type GroundInspectionPhotoKind,
  claimGroundInspectionPhotos,
} from '../schema/claim_ground_inspection_photos.js';
import {
  claimGroundInspectionDiscrepancyNotes,
  claimGroundInspectionDiscrepancyShowings,
} from '../schema/claim_ground_inspection_discrepancies.js';
import type { DeathCertificateUploadId } from '../ids/index.js';
import { currentDeathCertificateUploadIdSql, readDeathCertificateSnapshot } from './death-certificate-approval.js';
import {
  GroundInspectionBriefingNotEditableError,
  GroundInspectionBriefingNotSchedulerError,
  GroundInspectionCertificateChangedError,
  GroundInspectionClaimNotInVerificationError,
  GroundInspectionDeathDateInFutureError,
  GroundInspectionDeathDateRequiredError,
  GroundInspectionDeathFactsInvalidError,
  GroundInspectionNoCurrentCertificateError,
  GroundInspectionNotActiveError,
  GroundInspectionOriginalCertificateRequiredError,
  GroundInspectionPhotoRequiredError,
  InspectionDiscrepancyNoteExistsError,
  InspectionDiscrepancyNotShownError,
  OwnGroundVisitPendingError,
} from './errors.js';
import { isRealCalendarDate } from './nominee-determination-persist.js';
import { getClaimCase, lockClaimCase } from './read.js';
import { projectClaimState } from './project.js';
import { isClaimInAnswerWindow } from './answer-window.js';
import { isActorOwnVisitPending, isSameActorId, normalizeActorId } from './approver-own-visit.js';
import {
  type FamilyCodeIndexes,
  type InspectionDiscrepancyKey,
  type PeerAnswerForComparison,
  deriveInspectionDiscrepancy,
  familyCodeIndexesSql,
  inspectionDiscrepancyAnswersSql,
} from './inspection-discrepancy.js';

/** Max photos per assignment (AC3) — a LOCKED named const, NOT a configurable registry. A byte
 *  cap bounds total payload independently; 20 is a generous storage-abuse boundary. ⭐ `2026-10-07-286` H2:
 *  one reserved slot over it for the original's photo of the CURRENT certificate (`addGroundInspectionPhoto`). */
export const MAX_GROUND_INSPECTION_PHOTOS = 20;

/** How long a schedule/reschedule idempotency binding is honoured on replay (a retry window;
 *  the assignment row itself persists indefinitely — this only dedups near-term retries). */
const IDEMPOTENCY_TTL = sql`now() + interval '7 days'`;

// ── Typed errors owned by this writer module (the not-found + validation guards; the three
//    core write-path guards live in errors.ts, mirroring how peer-mesh-persist.ts owns its
//    not-found/responder errors while the 6.6 verification guard also lives beside the writers). ──

/** Thrown when no assignment / claim row exists for the id a verb targets (tenant-scoped miss). */
export class GroundInspectionNotFoundError extends Error {
  constructor(public readonly id: string) {
    super(`[ground-inspection] no assignment/claim found for id ${id} in scope`);
    this.name = 'GroundInspectionNotFoundError';
  }
}

/** Thrown when `inspection_site_type = 'other'` is scheduled without a `location_ciphertext`
 *  description (AC1 — a bounded "other" with no encrypted detail is a defect). */
export class GroundInspectionSiteDetailRequiredError extends Error {
  constructor() {
    super(`[ground-inspection] inspection_site_type='other' requires a non-null location description`);
    this.name = 'GroundInspectionSiteDetailRequiredError';
  }
}

/** Thrown when a refusal's (disposition, reason) pair is invalid, or its mandatory encrypted
 *  note is absent (AC4a/#12 — the reason is a bounded closed set paired to the disposition, and
 *  every refusal carries a mandatory encrypted note, incl. `other_evidence_unavailable`). */
export class GroundInspectionRefusalReasonError extends Error {
  constructor(public readonly detail: string) {
    super(`[ground-inspection] invalid refusal disposition/reason: ${detail}`);
    this.name = 'GroundInspectionRefusalReasonError';
  }
}

/** Thrown when the acting actor is NOT the assigned inspector AND no supervisor override was
 *  supplied (D6 — evidence-authoring verbs are the inspector's, unless `claim.override_ground_inspection`). */
export class GroundInspectionInspectorMismatchError extends Error {
  constructor(
    public readonly groundInspectionId: string,
    public readonly actingActorId: string,
  ) {
    super(
      `[ground-inspection] actor ${actingActorId} is not the assigned inspector of ${groundInspectionId} and holds no override`,
    );
    this.name = 'GroundInspectionInspectorMismatchError';
  }
}

/** Thrown when a reschedule would move the assignment to a DIFFERENT district (review 1a). A
 *  reschedule is a same-district authority op — the district gate resolves from the target row,
 *  so allowing `district` to change would mint a replacement in a district the actor was never
 *  checked against (cross-district authz escalation). A different district is a new schedule. */
export class GroundInspectionDistrictImmutableError extends Error {
  constructor(
    public readonly groundInspectionId: string,
    public readonly currentDistrict: string,
    public readonly requestedDistrict: string,
  ) {
    super(
      `[ground-inspection] a reschedule cannot change district (${currentDistrict} → ${requestedDistrict}) for ${groundInspectionId}`,
    );
    this.name = 'GroundInspectionDistrictImmutableError';
  }
}

/** Thrown when a reschedule would move the assignment to a DIFFERENT block (Story 6.17, D3). The
 *  SIBLING of the district guard above, and a sibling on purpose: ⛔ the existing
 *  `GroundInspectionDistrictImmutableError` is NOT generalized, because the `ground_inspection.
 *  district_immutable` code literal is asserted in tests and mapped in the handler — its contract
 *  stays byte-identical.
 *
 *  The reasoning is identical to the district's, and so is the hazard: when the row carries a block,
 *  the permission gate resolves from THAT block (`dimension: 'block'`), so allowing it to change
 *  would mint a replacement in a node the actor was never checked against — cross-node authz
 *  escalation. ⚠ It also covers the null↔non-null transitions in both directions, which are the
 *  sharper cases: adding a block would move a legacy row from the district gate to the block gate,
 *  and clearing one would move a block-tagged row BACK to the district gate — a silent re-gating
 *  either way. A different block (or a different gate) is a NEW schedule, not a reschedule. */
export class GroundInspectionBlockImmutableError extends Error {
  constructor(
    public readonly groundInspectionId: string,
    public readonly currentBlock: string | null,
    public readonly requestedBlock: string | null,
  ) {
    super(
      `[ground-inspection] a reschedule cannot change block (${currentBlock ?? 'none'} → ${requestedBlock ?? 'none'}) for ${groundInspectionId}`,
    );
    this.name = 'GroundInspectionBlockImmutableError';
  }
}

/** Thrown when a schedule/reschedule Idempotency-Key is replayed with a DIFFERENT material payload
 *  (review #3). The key binds `scoped_key → assignment_id`; silently returning the original on a
 *  changed district/inspector/stage/site/time would discard the operator's correction as a no-op. */
export class GroundInspectionIdempotencyMismatchError extends Error {
  constructor(
    public readonly groundInspectionId: string,
    public readonly field: string,
  ) {
    super(`[ground-inspection] Idempotency-Key replayed with a different ${field} than the original request`);
    this.name = 'GroundInspectionIdempotencyMismatchError';
  }
}

/** The disposition→reason pairing (AC4a v1 closed set). `photo_refused` pairs ONLY with
 *  `family_refused_photography`; `evidence_unavailable` pairs with any of the others — incl. Story 6.26a's
 *  `original_certificate_not_produced` (GI4: the family did ⛔ not produce the original; the claim WAITS). */
const REFUSAL_REASONS_BY_DISPOSITION: Record<'photo_refused' | 'evidence_unavailable', readonly GroundInspectionRefusalReason[]> = {
  photo_refused: ['family_refused_photography'],
  evidence_unavailable: [
    'premises_inaccessible',
    'responsible_person_absent',
    'site_no_longer_exists',
    'inspector_safety_risk',
    'other_evidence_unavailable',
    'original_certificate_not_produced',
  ],
};

/** Story 6.26a (GI5) — a time of death the family gives: `HH:MM`, 24h. Defined ONCE (the route's schema reuses it). */
export const DEATH_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The supervisor-override marker (D6) — recorded, never inferred. The route verifies the
 *  `claim.override_ground_inspection` key, then passes this so the writer STAMPS who overrode. */
export interface GroundInspectionOverride {
  byActorId: string;
}

// ── Internal helpers (all run on the caller's scoped `db`, inside the caller's scope-tx) ──

/** Row-lock the target assignment (`SELECT … FOR UPDATE`) + assert it is still `scheduled`.
 *  The ONE concurrency primitive — serializes every terminal transition on one assignment.
 *  ⭐ Exported for the questionnaire writer (Story 6.32, `ground-inspection-questionnaire.ts`) — the SAME lock, ⛔ a copy. */
export async function lockActiveAssignment(
  db: Db,
  pariwarId: PariwarId,
  groundInspectionId: GroundInspectionId,
): Promise<ClaimGroundInspectionRow> {
  const rows = await db
    .select()
    .from(claimGroundInspections)
    .where(
      and(
        eq(claimGroundInspections.pariwarId, pariwarId),
        eq(claimGroundInspections.groundInspectionId, groundInspectionId),
      ),
    )
    .for('update');
  const assignment = rows[0];
  if (!assignment) throw new GroundInspectionNotFoundError(groundInspectionId);
  if (assignment.status !== 'scheduled') {
    throw new GroundInspectionNotActiveError(groundInspectionId, assignment.status);
  }
  return assignment;
}

/**
 * ⭐ THE GROUND-INSPECTION WRITE WINDOW (Story 6.26 GI3, `-283` A1) — ONE predicate, used by every writer here AND
 * by the API `schedule` handler's own pre-check (`-283` A4 — a twin guard widened alone would strand every claim at
 * the API). True iff the claim's state is in `CLAIM_REVIEW_WINDOW_STATES`, or is `state_trustee_approved` while the
 * claim carries a live `routed_to_r9` routing row (R9 finalize runs the approval gate there — invariant 3: "waits"
 * always has a way out). `denied`, the appeal stages, `state_trustee_approved` outside R9, `approved` and `settled`
 * stay refused. Read in the caller's tx; the event-emitting writers pass a state read from the LOCKED claim row.
 *
 * ⭐ Story 6.27a (PM8, Task 1): MOVED to `claim/answer-window.ts` as `isClaimInAnswerWindow` — this name is a
 * re-export of THAT function (the same identity; ⛔ never a copy).
 */
export const isClaimInGroundInspectionWindow = isClaimInAnswerWindow;

/** Assert the window on a claim row the caller already holds (locked or not). */
async function assertClaimRowInWindow(db: Db, pariwarId: PariwarId, claimRow: ClaimRow): Promise<ClaimRow> {
  if (!(await isClaimInGroundInspectionWindow(db, pariwarId, claimRow.claimCaseId, claimRow.currentState))) {
    throw new GroundInspectionClaimNotInVerificationError(claimRow.claimCaseId, claimRow.currentState);
  }
  return claimRow;
}

/** Re-read the claim's cached state INSIDE the tx (⛔ no lock) + assert the window — the guard of the three
 *  writers that emit ⛔ no event and touch ⛔ no claim row (findings / photo / refusal). */
async function assertClaimInVerification(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId) {
  const claimRow = await getClaimCase(db, pariwarId, claimCaseId);
  if (!claimRow) throw new GroundInspectionNotFoundError(claimCaseId);
  return assertClaimRowInWindow(db, pariwarId, claimRow);
}

/** Take the claim row `FOR UPDATE` + assert the window ON THE LOCKED ROW — the guard of the three EVENT-EMITTING
 *  writers (Story 6.26a Task 2.1) and Story 6.32's questionnaire writer (exported for it). Without the lock an R9 finalize, a vote or an adjudication committing in between
 *  would leave an assignment and an event with a stale `from_state` on a claim outside the window. ⚠ Lock order:
 *  an assignment lock (when the writer takes one) is taken FIRST, then this — never the reverse. */
export async function lockClaimInWindow(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<ClaimRow> {
  const claimRow = await lockClaimCase(db, pariwarId, claimCaseId);
  if (!claimRow) throw new GroundInspectionNotFoundError(claimCaseId);
  return assertClaimRowInWindow(db, pariwarId, claimRow);
}

/** Story 6.27b code review round 2 (Y8) — who a written visit note is recorded against: the acting actor, through the ONE
 *  normaliser; ⛔ author for a cleared (`null`) note. */
function noteAuthor(notesCiphertext: string | null, actingActorId: string): string | null {
  return notesCiphertext === null ? null : normalizeActorId(actingActorId);
}

/** Authorize an evidence-authoring verb: acting actor === assigned inspector, OR an explicit
 *  supervisor override (D6). The route already verified the override permission key. (Exported for Story 6.32's writer.) */
export function authorizeInspector(
  assignment: Pick<ClaimGroundInspectionRow, 'groundInspectionId' | 'inspectorActorId'>,
  actingActorId: string,
  override?: GroundInspectionOverride,
): void {
  // ⭐ Story 6.27b code review round 2 (V2) — the ONE meaning of "is the assigned inspector" (the hide / BD4 compare the same).
  if (isSameActorId(actingActorId, assignment.inspectorActorId)) return;
  if (override) return;
  throw new GroundInspectionInspectorMismatchError(assignment.groundInspectionId, actingActorId);
}

/** The claim's CURRENT death-certificate upload id — the ONE current-upload rule (`currentDeathCertificateUploadIdSql`),
 *  ⛔ never a copy — or `null`. `2026-10-07-286` H1: the stamp an `original_certificate` photo carries. */
async function readCurrentDeathCertificateUploadId(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<DeathCertificateUploadId | null> {
  const result = await db.execute<{ upload_id: string | null }>(
    sql`SELECT ${currentDeathCertificateUploadIdSql(sql`${pariwarId}`, sql`${claimCaseId}`)} AS upload_id`,
  );
  const id = result.rows[0]?.upload_id ?? null;
  return id === null ? null : (id as DeathCertificateUploadId);
}

/** Count an assignment's `original_certificate` photos STAMPED with `uploadId` (`2026-10-07-286` H1) — under the
 *  parent row lock. A NULL stamp never matches. */
async function countOriginalPhotosFor(
  db: Db,
  pariwarId: PariwarId,
  groundInspectionId: GroundInspectionId,
  uploadId: string,
): Promise<number> {
  const rows = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(claimGroundInspectionPhotos)
    .where(
      and(
        eq(claimGroundInspectionPhotos.pariwarId, pariwarId),
        eq(claimGroundInspectionPhotos.groundInspectionId, groundInspectionId),
        eq(claimGroundInspectionPhotos.photoKind, 'original_certificate'),
        // A `uuid` compare — Postgres parses either case, so an upper-case echo still matches.
        eq(claimGroundInspectionPhotos.certificateUploadId, uploadId as DeathCertificateUploadId),
      ),
    );
  return rows[0]?.value ?? 0;
}

/** Count an assignment's persisted photos (called while holding the parent row lock) — every kind, or one. */
async function countPhotos(
  db: Db,
  pariwarId: PariwarId,
  groundInspectionId: GroundInspectionId,
  kind?: GroundInspectionPhotoKind,
): Promise<number> {
  const rows = await db
    .select({ value: sql<number>`count(*)::int` })
    .from(claimGroundInspectionPhotos)
    .where(
      and(
        eq(claimGroundInspectionPhotos.pariwarId, pariwarId),
        eq(claimGroundInspectionPhotos.groundInspectionId, groundInspectionId),
        ...(kind !== undefined ? [eq(claimGroundInspectionPhotos.photoKind, kind)] : []),
      ),
    );
  return rows[0]?.value ?? 0;
}

/** The scoped idempotency key for schedule (per pariwar + claim + client key). */
function scheduleKey(pariwarId: PariwarId, claimCaseId: ClaimId, idempotencyKey: string): string {
  return `ground_inspection:schedule:${pariwarId}:${claimCaseId}:${idempotencyKey}`;
}

/** The scoped idempotency key for reschedule (per pariwar + target assignment + client key). */
function rescheduleKey(pariwarId: PariwarId, groundInspectionId: GroundInspectionId, idempotencyKey: string): string {
  return `ground_inspection:reschedule:${pariwarId}:${groundInspectionId}:${idempotencyKey}`;
}

/** Claim a scoped idempotency key bound to `boundId` as the FIRST write. Returns `'claimed'`
 *  (we own it — proceed) or `'replay'` (a prior request already bound it — return the bound row).
 *  ON CONFLICT DO NOTHING serializes concurrent same-key requests via the key's unique index. */
async function claimIdempotencyKey(db: Db, key: string, boundId: GroundInspectionId): Promise<'claimed' | 'replay'> {
  const inserted = await db
    .insert(idempotencyKeys)
    .values({ key, status: 'completed', result: { groundInspectionId: boundId }, expiresAt: IDEMPOTENCY_TTL })
    .onConflictDoNothing({ target: idempotencyKeys.key })
    .returning();
  return inserted[0] ? 'claimed' : 'replay';
}

/** Resolve the assignment a prior same-key request bound (the idempotent-replay return path). */
async function getBoundAssignment(db: Db, pariwarId: PariwarId, key: string): Promise<ClaimGroundInspectionRow> {
  const keyRows = await db.select().from(idempotencyKeys).where(eq(idempotencyKeys.key, key)).limit(1);
  const bound = keyRows[0]?.result as { groundInspectionId?: string } | null | undefined;
  if (!bound?.groundInspectionId) {
    throw new Error(`[ground-inspection] idempotency key ${key} has no bound assignment id`);
  }
  const rows = await db
    .select()
    .from(claimGroundInspections)
    .where(
      and(
        eq(claimGroundInspections.pariwarId, pariwarId),
        eq(claimGroundInspections.groundInspectionId, bound.groundInspectionId as GroundInspectionId),
      ),
    )
    .limit(1);
  const assignment = rows[0];
  if (!assignment) throw new GroundInspectionNotFoundError(bound.groundInspectionId);
  return assignment;
}

/** The material scheduling attributes an idempotent replay must match (review #3). Compares only
 *  non-PII plaintext fields (the encrypted PII uses non-deterministic IVs and cannot be compared);
 *  a mismatch means the client reused a key for a genuinely different request → reject, never a
 *  silent no-op that discards the correction. */
function assertIdempotentReplayMatches(
  bound: ClaimGroundInspectionRow,
  input: {
    district: string;
    /** Story 6.17 — `undefined` and `null` both mean "no block" (a legacy-shaped request). */
    block?: string | null;
    inspectionStage: GroundInspectionStage;
    inspectionSiteType: GroundInspectionSiteType;
    inspectorActorId: string;
    scheduledAt: Date;
  },
): void {
  // (review fix, code review 2026-08-13) Collect EVERY mismatched field, not just the first — a
  // ternary chain that stops at `district` silently drops a simultaneous `block` mismatch from the
  // response detail, which is the one case (both fields changed in the same replay) an operator most
  // needs surfaced. `?? null` folds `undefined` into `null` so an omitted block matches a NULL row
  // rather than mismatching it.
  const mismatched: string[] = [];
  if (bound.district !== input.district) mismatched.push('district');
  // Story 6.17 — WITHOUT this arm, a retry carrying a DIFFERENT block silently returns the first
  // assignment and the operator's correction is discarded as a no-op.
  if (bound.block !== (input.block ?? null)) mismatched.push('block');
  if (bound.inspectionStage !== input.inspectionStage) mismatched.push('inspection stage');
  if (bound.inspectionSiteType !== input.inspectionSiteType) mismatched.push('inspection site type');
  if (!isSameActorId(bound.inspectorActorId, input.inspectorActorId)) mismatched.push('inspector'); // V2
  if (bound.scheduledAt.getTime() !== input.scheduledAt.getTime()) mismatched.push('scheduled time');
  if (mismatched.length > 0) {
    throw new GroundInspectionIdempotencyMismatchError(bound.groundInspectionId, mismatched.join(', '));
  }
}

// ── Public writers ────────────────────────────────────────────────────────────

export interface ScheduleGroundInspectionInput {
  claimCaseId: ClaimId;
  pariwarId: PariwarId;
  /** The assignment's jurisdiction — the D6 authz anchor (non-PII plaintext, from the request body). */
  district: string;
  /**
   * Story 6.17 — the assignment's BLOCK-level jurisdiction. OPTIONAL, and the optionality IS the
   * design: omitted/null ⇒ the assignment authorizes at `dimension: 'district'` exactly as it did
   * before this story; supplied ⇒ it authorizes at `dimension: 'block'`, which admits both FR-40
   * actors (block_admin by exact node, district_admin by district→block ancestry).
   * ⛔ Stored BYTE-AS-SUPPLIED — no trim, no case-fold (the geo tree does not normalize either).
   */
  block?: string | null;
  inspectionStage: GroundInspectionStage;
  inspectionSiteType: GroundInspectionSiteType;
  /** The assigned inspector (an actor id). */
  inspectorActorId: string;
  scheduledAt: Date;
  /** PII — ALREADY encrypted by the caller (route encrypts before insert). */
  locationCiphertext?: string | null;
  familyContactCiphertext?: string | null;
  notesCiphertext?: string | null;
  /** Bounded non-PII findings map (jsonb). */
  structuredFindings?: unknown;
  /** The acting admin who scheduled (audit). */
  scheduledByActor: string;
  /** The client-supplied Idempotency-Key (required by the route). */
  idempotencyKey: string;
  auditId?: string;
}

export interface ScheduleGroundInspectionResult {
  groundInspection: ClaimGroundInspectionRow;
  /** `false` on an idempotent replay (the assignment already existed; nothing was written). */
  created: boolean;
}

/**
 * Open a NEW ground-inspection assignment (AC1). Idempotent (claim-key-first). Guards the claim
 * state (the inspection write window — Story 6.26 GI3, on the claim row taken `FOR UPDATE`) + emits
 * `claim.ground_inspection_scheduled` (identity at the claim's actual state,
 * `supersedes_ground_inspection_id: null`). NO claim-wide supersede — parallel assignments are legal.
 *
 * Takes a raw `pg.PoolClient` (projectClaimState needs `SET LOCAL`); the caller owns the scope-tx.
 */
export async function scheduleGroundInspection(
  client: pg.PoolClient,
  input: ScheduleGroundInspectionInput,
): Promise<ScheduleGroundInspectionResult> {
  const db = bindScopedDb(client);
  // ⭐ Story 6.27b code review round 2 (V2) — the inspector id is NORMALISED ON WRITE (`normalizeActorId` — trimmed,
  // lower-cased): the row, the event payload and the replay check all carry the one form every comparison uses.
  input = { ...input, inspectorActorId: normalizeActorId(input.inspectorActorId) };

  if (input.inspectionSiteType === 'other' && (input.locationCiphertext == null || input.locationCiphertext === '')) {
    throw new GroundInspectionSiteDetailRequiredError();
  }

  const gid = brandGroundInspectionId(randomUUID());
  const key = scheduleKey(input.pariwarId, input.claimCaseId, input.idempotencyKey);

  // (a/b) Claim the scoped key BEFORE anything else. A replay returns the bound assignment,
  // persisting nothing (no assignment, no event) — the whole point of key-first (closes the
  // orphan-second-row race the lookup-then-insert order would allow).
  if ((await claimIdempotencyKey(db, key, gid)) === 'replay') {
    const bound = await getBoundAssignment(db, input.pariwarId, key);
    assertIdempotentReplayMatches(bound, input);
    return { groundInspection: bound, created: false };
  }

  // (c) Guard claim state — reject a schedule onto a claim outside the window. Story 6.26a: on the
  // claim row taken FOR UPDATE (there is ⛔ no assignment to lock first), so the event's state is current.
  const claimRow = await lockClaimInWindow(db, input.pariwarId, input.claimCaseId);

  // (d) Insert the assignment row (PII already encrypted by the caller).
  const inserted = await db
    .insert(claimGroundInspections)
    .values({
      groundInspectionId: gid,
      claimCaseId: input.claimCaseId,
      pariwarId: input.pariwarId,
      district: input.district,
      block: input.block ?? null,
      inspectionStage: input.inspectionStage,
      inspectionSiteType: input.inspectionSiteType,
      inspectorActorId: input.inspectorActorId,
      scheduledAt: input.scheduledAt,
      locationCiphertext: input.locationCiphertext ?? null,
      familyContactCiphertext: input.familyContactCiphertext ?? null,
      notesCiphertext: input.notesCiphertext ?? null,
      // ⭐ Story 6.27b code review round 2 (Y8; migration 0159) — the briefing's author is the SCHEDULER (`normalizeActorId`).
      notesAuthorActorId: input.notesCiphertext != null ? normalizeActorId(input.scheduledByActor) : null,
      // ⭐ Story 6.27e (AC10; `-530` VB1 (C)) — a note written here IS the briefing; ⛔ note ⇒ `false`.
      notesIsBriefing: input.notesCiphertext != null,
      structuredFindings: input.structuredFindings ?? null,
      status: 'scheduled',
      supersedesGroundInspectionId: null,
      scheduledByActor: input.scheduledByActor,
    })
    .returning();
  const assignment = inserted[0];
  if (!assignment) throw new Error('[scheduleGroundInspection] assignment insert returned no row');

  // (e) Emit the identity annotation event (the only claims.current_state writer).
  await projectClaimState(client, {
    claimCaseId: input.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.ground_inspection_scheduled',
    payload: {
      // Story 6.26 GI3 — identity at the claim's ACTUAL state (read from the locked row).
      from_state: claimRow.currentState,
      to_state: claimRow.currentState,
      trigger: 'admin_schedule_ground_inspection',
      actor: 'operator',
      ground_inspection_id: gid,
      district: input.district,
      block: input.block ?? null,
      inspector_actor_id: input.inspectorActorId,
      scheduled_at: input.scheduledAt.toISOString(),
      supersedes_ground_inspection_id: null,
    },
    actorId: input.scheduledByActor,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  return { groundInspection: assignment, created: true };
}

export interface RescheduleGroundInspectionInput {
  pariwarId: PariwarId;
  /** The specific assignment to supersede (addressed by id — never a read-side "latest row"). */
  groundInspectionId: GroundInspectionId;
  idempotencyKey: string;
  /** The replacement's attributes — MAY reassign a different inspector (D6 — reschedule is a
   *  district-AUTHORITY op, not an evidence-authoring one; no inspector guard). */
  district: string;
  /** Story 6.17 — MUST equal the target's block (immutable, D3); enforced under the row lock. */
  block?: string | null;
  inspectionStage: GroundInspectionStage;
  inspectionSiteType: GroundInspectionSiteType;
  inspectorActorId: string;
  scheduledAt: Date;
  locationCiphertext?: string | null;
  familyContactCiphertext?: string | null;
  notesCiphertext?: string | null;
  structuredFindings?: unknown;
  scheduledByActor: string;
  auditId?: string;
}

/**
 * Supersede a SPECIFIC assignment + open its replacement (D5 reschedule). One scope-tx: claim the
 * idempotency key (keyed to the target), row-lock the target + assert `scheduled`, set it
 * `superseded`, insert the replacement (its own id, possibly a new inspector), and emit
 * `claim.ground_inspection_scheduled` for the replacement with `supersedes_ground_inspection_id`
 * = the target id (the #4 event model — NO separate `superseded` event). A same-key replay returns
 * the replacement with no second supersede + no second event.
 */
export async function rescheduleGroundInspection(
  client: pg.PoolClient,
  input: RescheduleGroundInspectionInput,
): Promise<ScheduleGroundInspectionResult> {
  const db = bindScopedDb(client);
  // ⭐ Story 6.27b code review round 2 (V2) — the inspector id is NORMALISED ON WRITE (`normalizeActorId` — trimmed,
  // lower-cased): the row, the event payload and the replay check all carry the one form every comparison uses.
  input = { ...input, inspectorActorId: normalizeActorId(input.inspectorActorId) };

  if (input.inspectionSiteType === 'other' && (input.locationCiphertext == null || input.locationCiphertext === '')) {
    throw new GroundInspectionSiteDetailRequiredError();
  }

  const replacementGid = brandGroundInspectionId(randomUUID());
  const key = rescheduleKey(input.pariwarId, input.groundInspectionId, input.idempotencyKey);

  // Idempotency: a replay returns the already-bound replacement with NO further mutation and NO
  // second event (so a post-commit-timeout retry does NOT hit GroundInspectionNotActiveError on
  // the now-`superseded` target, and cannot mint an unintended extra assignment).
  if ((await claimIdempotencyKey(db, key, replacementGid)) === 'replay') {
    const bound = await getBoundAssignment(db, input.pariwarId, key);
    assertIdempotentReplayMatches(bound, input);
    return { groundInspection: bound, created: false };
  }

  // Row-lock the target + assert scheduled (reject a terminal target). District-authority op —
  // no inspector guard here (the route enforces the district permission only).
  const target = await lockActiveAssignment(db, input.pariwarId, input.groundInspectionId);

  // (review 1a) A reschedule is a SAME-district authority op — the district gate resolves from the
  // target row, so the replacement MUST stay in the target's district. A different district was
  // never authorization-checked → reject (it is a new schedule, not a reschedule).
  if (input.district !== target.district) {
    throw new GroundInspectionDistrictImmutableError(input.groundInspectionId, target.district, input.district);
  }

  // (Story 6.17, D3) The identical rule one level down, and a SEPARATE error on purpose. When the
  // row carries a block the gate resolved from THAT block, so a replacement in a different block was
  // never authorization-checked. ⚠ This also catches the null↔non-null transitions, which silently
  // re-gate the assignment (adding a block moves it from the district gate to the block gate;
  // clearing one moves it back) — both are new schedules, not reschedules.
  if ((input.block ?? null) !== target.block) {
    throw new GroundInspectionBlockImmutableError(input.groundInspectionId, target.block, input.block ?? null);
  }

  // Story 6.26a — the window on the claim row taken FOR UPDATE (assignment → claim, as everywhere here).
  const claimRow = await lockClaimInWindow(db, input.pariwarId, target.claimCaseId);

  await db
    .update(claimGroundInspections)
    .set({ status: 'superseded', updatedAt: sql`now()` })
    .where(
      and(
        eq(claimGroundInspections.pariwarId, input.pariwarId),
        eq(claimGroundInspections.groundInspectionId, input.groundInspectionId),
      ),
    );

  const inserted = await db
    .insert(claimGroundInspections)
    .values({
      groundInspectionId: replacementGid,
      claimCaseId: target.claimCaseId,
      pariwarId: input.pariwarId,
      district: input.district,
      block: input.block ?? null,
      inspectionStage: input.inspectionStage,
      inspectionSiteType: input.inspectionSiteType,
      inspectorActorId: input.inspectorActorId,
      scheduledAt: input.scheduledAt,
      locationCiphertext: input.locationCiphertext ?? null,
      familyContactCiphertext: input.familyContactCiphertext ?? null,
      notesCiphertext: input.notesCiphertext ?? null,
      // ⭐ Story 6.27b code review round 2 (Y8; migration 0159) — the briefing's author is the SCHEDULER (`normalizeActorId`).
      notesAuthorActorId: input.notesCiphertext != null ? normalizeActorId(input.scheduledByActor) : null,
      // ⭐ Story 6.27e (AC10; `-530` VB1 (C)) — a note written here IS the briefing; ⛔ note ⇒ `false`.
      notesIsBriefing: input.notesCiphertext != null,
      structuredFindings: input.structuredFindings ?? null,
      status: 'scheduled',
      supersedesGroundInspectionId: input.groundInspectionId,
      scheduledByActor: input.scheduledByActor,
    })
    .returning();
  const replacement = inserted[0];
  if (!replacement) throw new Error('[rescheduleGroundInspection] replacement insert returned no row');

  await projectClaimState(client, {
    claimCaseId: target.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.ground_inspection_scheduled',
    payload: {
      from_state: claimRow.currentState,
      to_state: claimRow.currentState,
      trigger: 'admin_reschedule_ground_inspection',
      actor: 'operator',
      ground_inspection_id: replacementGid,
      district: input.district,
      block: input.block ?? null,
      inspector_actor_id: input.inspectorActorId,
      scheduled_at: input.scheduledAt.toISOString(),
      supersedes_ground_inspection_id: input.groundInspectionId,
    },
    actorId: input.scheduledByActor,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  return { groundInspection: replacement, created: true };
}

export interface RecordGroundInspectionFindingsInput {
  pariwarId: PariwarId;
  groundInspectionId: GroundInspectionId;
  actingActorId: string;
  override?: GroundInspectionOverride;
  /** Bounded non-PII findings map (jsonb). */
  structuredFindings?: unknown;
  /** Free-text notes — PII, ALREADY encrypted by the caller. */
  notesCiphertext?: string | null;
}

/**
 * Record structured findings + free-text notes on a scheduled assignment (AC2). Row-lock +
 * `scheduled` assert + inspector-identity guard; a plain non-`state` UPDATE (no event, no claim
 * advance). Only the fields supplied are written (undefined leaves the column unchanged).
 */
export async function recordGroundInspectionFindings(
  client: pg.PoolClient,
  input: RecordGroundInspectionFindingsInput,
): Promise<ClaimGroundInspectionRow> {
  const db = bindScopedDb(client);
  const assignment = await lockActiveAssignment(db, input.pariwarId, input.groundInspectionId);
  // (review 2a) Guard the claim state exactly like complete/refusal — findings must not be authored
  // once the claim has left the inspection write window (Story 6.26 GI3 — e.g. a resolved claim whose
  // assignment row is still `scheduled`).
  await assertClaimInVerification(db, input.pariwarId, assignment.claimCaseId);
  authorizeInspector(assignment, input.actingActorId, input.override);

  const rows = await db
    .update(claimGroundInspections)
    .set({
      ...(input.structuredFindings !== undefined ? { structuredFindings: input.structuredFindings } : {}),
      // ⭐ Story 6.27b code review round 2 (Y8) — the note's author is the ACTING actor (the override holder when used).
      // ⭐ Story 6.27e (AC10; `-530` VB1 (C)) — a note written here is ⛔ a briefing: the marker turns `false` WITH the note
      // (the same statement); a write that omits `notes` leaves both alone.
      ...(input.notesCiphertext !== undefined
        ? { notesCiphertext: input.notesCiphertext, notesAuthorActorId: noteAuthor(input.notesCiphertext, input.actingActorId), notesIsBriefing: false }
        : {}),
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(claimGroundInspections.pariwarId, input.pariwarId),
        eq(claimGroundInspections.groundInspectionId, input.groundInspectionId),
      ),
    )
    .returning();
  return rows[0]!;
}

export interface UpdateGroundInspectionBriefingInput {
  pariwarId: PariwarId;
  groundInspectionId: GroundInspectionId;
  actingActorId: string;
  /** The new briefing — PII, ALREADY encrypted by the caller; non-empty (the route requires text). */
  notesCiphertext: string;
}

/**
 * ⭐ Story 6.27e (AC11; author-commit `2026-11-29-530` VB6 (A), building `2026-11-27-521` C) — the visit's SCHEDULER updates
 * its briefing while the visit is `scheduled`. Row-lock + `scheduled` assert (`lockActiveAssignment` ⇒
 * `GroundInspectionNotActiveError`), the write window (`assertClaimInVerification`, as findings), then UNDER THE LOCK:
 *   · the acting actor must be the row's `scheduled_by_actor` (`isSameActorId`; a NULL column matches ⛔ one) ⇒ else
 *     `GroundInspectionBriefingNotSchedulerError`;
 *   · the current note must BE the briefing, or there must be ⛔ note ⇒ else `GroundInspectionBriefingNotEditableError`
 *     (it never overwrites an inspector's findings note — Trap 9: the check and the write share the row lock).
 * Then ONE UPDATE sets the note, its author (the scheduler, normalised) and the marker `true` together. ⛔ No event, ⛔ no
 * claim advance. The route's conduct gate (`conductFromRow`) has already checked that the scheduler still holds
 * `claim.conduct_ground_inspection` for the row's district / block.
 */
export async function updateGroundInspectionBriefing(
  client: pg.PoolClient,
  input: UpdateGroundInspectionBriefingInput,
): Promise<ClaimGroundInspectionRow> {
  const db = bindScopedDb(client);
  const assignment = await lockActiveAssignment(db, input.pariwarId, input.groundInspectionId);
  await assertClaimInVerification(db, input.pariwarId, assignment.claimCaseId);
  if (assignment.scheduledByActor === null || !isSameActorId(assignment.scheduledByActor, input.actingActorId)) {
    throw new GroundInspectionBriefingNotSchedulerError(input.groundInspectionId);
  }
  if (assignment.notesCiphertext !== null && !assignment.notesIsBriefing) {
    throw new GroundInspectionBriefingNotEditableError(input.groundInspectionId);
  }

  const rows = await db
    .update(claimGroundInspections)
    .set({
      notesCiphertext: input.notesCiphertext,
      notesAuthorActorId: normalizeActorId(input.actingActorId),
      notesIsBriefing: true,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(claimGroundInspections.pariwarId, input.pariwarId),
        eq(claimGroundInspections.groundInspectionId, input.groundInspectionId),
      ),
    )
    .returning();
  return rows[0]!;
}

export interface AddGroundInspectionPhotoInput {
  pariwarId: PariwarId;
  groundInspectionId: GroundInspectionId;
  actingActorId: string;
  override?: GroundInspectionOverride;
  /** The object key the CALLER already `put` the bytes under (put-then-persist). */
  storageObjectKey: string;
  contentType: string;
  byteSize: number;
  /** Free-text caption — PII, ALREADY encrypted by the caller (nullable). */
  captionCiphertext?: string | null;
  /** Story 6.26a (GI4) — what the photo shows: the site (default) or the ORIGINAL death certificate. */
  photoKind?: GroundInspectionPhotoKind;
  /** ⭐ `2026-10-07-287` J1 — REQUIRED for an `original_certificate` photo: the certificate token the inspector was
   *  SHOWN (the Compare read's `certificateToken`). It must still be the claim's CURRENT upload; the photo is stamped
   *  with it. Ignored for a `site` photo. */
  comparedCertificateUploadId?: string | null;
}

/**
 * Append ONE photo row to a scheduled assignment (AC3). Under the PARENT row lock: assert
 * `scheduled` + inspector guard + count-then-insert so the max-count cap is race-proof (#7) —
 * reject the 21st (`MAX_GROUND_INSPECTION_PHOTOS`), EXCEPT the first `original_certificate` photo of the
 * claim's CURRENT certificate: completion requires >=1 of that kind stamped with the compared upload (GI4 as
 * amended by `2026-10-07-286` H1), so the cap must never make it unreachable (H2) — an inspector who filled
 * the cap with `site` photos, or whose family replaced the certificate, can still add the mandatory one.
 * ⭐ An `original_certificate` photo is STAMPED with the certificate the inspector COMPARED (`2026-10-07-287` J1,
 * superseding `-286` H1's "current at upload"): the caller sends that token, and it must still be the claim's CURRENT
 * upload — ⛔ none sent ⇒ `original_certificate_required` (`compared_certificate`), ⛔ no current upload ⇒
 * `no_current_certificate`, another one current ⇒ `certificate_changed`. A `site` photo carries ⛔ no stamp. The
 * caller already `put` the bytes; if THIS insert fails the route best-effort-deletes the object
 * (orphan-safe — the route owns compensation).
 */
export async function addGroundInspectionPhoto(
  client: pg.PoolClient,
  input: AddGroundInspectionPhotoInput,
): Promise<ClaimGroundInspectionPhotoRow> {
  const db = bindScopedDb(client);
  const assignment = await lockActiveAssignment(db, input.pariwarId, input.groundInspectionId);
  // (review 2a) Guard the claim state — a photo must not be attached once the claim has left the
  // inspection write window (Story 6.26 GI3; consistent with findings/complete/refusal).
  await assertClaimInVerification(db, input.pariwarId, assignment.claimCaseId);
  authorizeInspector(assignment, input.actingActorId, input.override);

  const photoKind = input.photoKind ?? 'site';
  // ⭐ `2026-10-07-287` J1 — an original's photo is STAMPED with the certificate the inspector COMPARED, and only while
  // that is still the CURRENT upload; completion counts only the ones stamped with its compared upload. Read without
  // the claim lock: a replacement committing after this read leaves the stamp behind the current upload, which makes
  // the claim WAIT for another photo, ⛔ never pass (fail-safe).
  let stamp: DeathCertificateUploadId | null = null;
  if (photoKind === 'original_certificate') {
    const compared = input.comparedCertificateUploadId;
    if (compared == null || compared === '') {
      throw new GroundInspectionOriginalCertificateRequiredError(input.groundInspectionId, 'compared_certificate');
    }
    const current = await readCurrentDeathCertificateUploadId(db, input.pariwarId, assignment.claimCaseId);
    if (current === null) throw new GroundInspectionNoCurrentCertificateError(assignment.claimCaseId);
    // Compared lower-cased ([[project_branded_ids_lowercase]] — the client may echo an upper-case uuid).
    if (compared.toLowerCase() !== current.toLowerCase()) {
      throw new GroundInspectionCertificateChangedError(input.groundInspectionId, compared);
    }
    stamp = current;
  }
  const existing = await countPhotos(db, input.pariwarId, input.groundInspectionId);
  if (existing >= MAX_GROUND_INSPECTION_PHOTOS) {
    // `-286` H2 — the reserved slot: the original's photo of the compared (= current) certificate, while the assignment
    // holds none stamped with it.
    const reserved =
      stamp !== null && (await countOriginalPhotosFor(db, input.pariwarId, input.groundInspectionId, stamp)) === 0;
    if (!reserved) {
      throw new GroundInspectionPhotoLimitError(input.groundInspectionId, MAX_GROUND_INSPECTION_PHOTOS);
    }
  }

  const rows = await db
    .insert(claimGroundInspectionPhotos)
    .values({
      groundInspectionId: input.groundInspectionId,
      pariwarId: input.pariwarId,
      storageObjectKey: input.storageObjectKey,
      contentType: input.contentType,
      byteSize: input.byteSize,
      captionCiphertext: input.captionCiphertext ?? null,
      photoKind,
      certificateUploadId: stamp,
      // ⭐ Story 6.27b code review round 2 (Y8; migration 0159) — the uploader, the caption's author (`normalizeActorId`).
      uploadedByActorId: normalizeActorId(input.actingActorId),
    })
    .returning();
  return rows[0]!;
}

/** Thrown when an assignment already holds `MAX_GROUND_INSPECTION_PHOTOS` (the 21st is rejected
 *  under the parent row lock) — except the first `original_certificate` photo of the claim's CURRENT certificate,
 *  which the cap must never block (`2026-10-07-286` H2; see `addGroundInspectionPhoto`'s doc comment). */
export class GroundInspectionPhotoLimitError extends Error {
  constructor(
    public readonly groundInspectionId: string,
    public readonly max: number,
  ) {
    super(`[ground-inspection] assignment ${groundInspectionId} already holds the max ${max} photos`);
    this.name = 'GroundInspectionPhotoLimitError';
  }
}

export interface CompleteGroundInspectionInput {
  pariwarId: PariwarId;
  groundInspectionId: GroundInspectionId;
  actingActorId: string;
  override?: GroundInspectionOverride;
  /** Final findings/notes to write alongside completion (optional). */
  structuredFindings?: unknown;
  notesCiphertext?: string | null;
  /** Story 6.26a (GI4; `-263` FQ11 A) — does the original the inspector held match the copy they were shown? */
  originalCertificateVerdict?: GroundInspectionCertificateVerdict | null;
  /** GI4 — the upload the inspector was SHOWN; re-asserted to be the claim's CURRENT upload under the claim lock. */
  comparedCertificateUploadId?: DeathCertificateUploadId | string | null;
  /**
   * GI5 (`-262` FQ8 C / `-264` FQ13) — the date of death: the family's statement on a full visit
   * (`family_statement`), the date printed on the original on a `certificate_check` (`original_certificate`).
   * `plaintext` (`YYYY-MM-DD`) is for VALIDATION ONLY — ⛔ never stored (6.21a D4's shape); the HANDLER encrypts it
   * (`ciphertext`, Tier-1) and computes its blind `index` under `DEATH_DATE_INDEX_FIELD_CLASS`.
   */
  deathDate?: {
    plaintext: string;
    ciphertext: string;
    index: string;
    source: GroundInspectionDeathDateSource;
  } | null;
  /** GI5 — the time of death the family gave (`HH:MM`, 24h) on a full visit; omitted / null = "not known".
   *  ⛔ Refused on a `certificate_check`. `plaintext` validates only; `ciphertext` is stored. */
  deathTime?: { plaintext: string; ciphertext: string } | null;
  /** Injectable clock (6.21a D4) — "the day of completion" is `istDateOf(now)`. Defaults to the wall clock. */
  now?: Date;
  auditId?: string;
}

export interface CompleteGroundInspectionResult {
  groundInspection: ClaimGroundInspectionRow;
  photoCount: number;
  /** Story 6.26a (GI14) — how many of `photoCount` are `original_certificate` photos (non-PII audit count). */
  originalCertificatePhotoCount: number;
  /** `2026-10-07-286` H1 / `-287` J1 — how many of those are stamped with the COMPARED upload (the ones GI4 (i) counts;
   *  the rest were taken for a certificate since replaced). Non-PII audit count. */
  originalCertificatePhotoForComparedCount: number;
  /**
   * ⭐ Story 6.27d (AC3; R1, R2) — the inspector's discrepancy: the keys on which the family's account and a neighbour's
   * LIVE answer differ, computed INSIDE this transaction under its locks (⛔ no KMS, ⛔ no values). `null` unless the
   * visit recorded the family's account (`death_date_source = 'family_statement'`). ⛔ Never a showing — the API records
   * that after this commits (`recordInspectionDiscrepancyShowing`).
   */
  discrepancy: { readonly questionKeys: InspectionDiscrepancyKey[] } | null;
}

/**
 * Complete an assignment (AC4) — atomic in ONE DB scope-tx: row-lock + `scheduled` assert; guard
 * claim state; inspector guard; verify ≥1 photo UNDER the lock (GroundInspectionPhotoRequiredError
 * if zero — D6 mandatory evidence); update the row (`completed`, `completed_at`, final findings/notes);
 * emit `claim.ground_inspection_completed`. Object storage is NOT in this tx (it only COUNTS durable
 * photo rows); the audit-sink line is the ROUTE's post-commit obligation, NOT a same-tx write.
 *
 * ⭐ Story 6.26a (GI4 / GI5 / GI12). Every completion (any stage) also needs the FQ11 record — ≥1
 * `original_certificate` photo, the verdict, and the compared upload, which must STILL be the claim's current
 * upload — and a date of death: the family's (required, + an optional time) on a full visit, the date printed
 * on the original (required, ⛔ no time) on a `certificate_check`. ⚠ LOCK ORDER assignment → claim (the order
 * every inspection writer uses): `lockActiveAssignment` → the claim row `FOR UPDATE` → the window ON THE LOCKED
 * ROW → `readDeathCertificateSnapshot`. Safe: the OCR job makes an upload current only under the claim-row lock,
 * and the approval writers read inspections under their claim lock without locking assignments ⇒ ⛔ no cycle.
 * ⛔ Never claim → assignment here: `rescheduleGroundInspection` holds the assignment, then waits on the claim.
 */
export async function completeGroundInspection(
  client: pg.PoolClient,
  input: CompleteGroundInspectionInput,
): Promise<CompleteGroundInspectionResult> {
  const db = bindScopedDb(client);
  const assignment = await lockActiveAssignment(db, input.pariwarId, input.groundInspectionId);
  const claimRow = await lockClaimInWindow(db, input.pariwarId, assignment.claimCaseId);
  authorizeInspector(assignment, input.actingActorId, input.override);

  const photoCount = await countPhotos(db, input.pariwarId, input.groundInspectionId);
  if (photoCount < 1) throw new GroundInspectionPhotoRequiredError(input.groundInspectionId);

  // ── GI4 — the original-certificate record (counted under the assignment lock). ──
  const originalCertificatePhotoCount = await countPhotos(
    db,
    input.pariwarId,
    input.groundInspectionId,
    'original_certificate',
  );
  if (originalCertificatePhotoCount < 1) {
    throw new GroundInspectionOriginalCertificateRequiredError(input.groundInspectionId, 'photo');
  }
  if (input.originalCertificateVerdict == null) {
    throw new GroundInspectionOriginalCertificateRequiredError(input.groundInspectionId, 'verdict');
  }
  if (input.comparedCertificateUploadId == null || input.comparedCertificateUploadId === '') {
    throw new GroundInspectionOriginalCertificateRequiredError(input.groundInspectionId, 'compared_certificate');
  }
  const snapshot = await readDeathCertificateSnapshot(db, input.pariwarId, assignment.claimCaseId);
  if (snapshot.currentUploadId === null) {
    throw new GroundInspectionNoCurrentCertificateError(assignment.claimCaseId);
  }
  // Compared lower-cased ([[project_branded_ids_lowercase]] — the client may echo an upper-case uuid).
  if (input.comparedCertificateUploadId.toLowerCase() !== snapshot.currentUploadId.toLowerCase()) {
    throw new GroundInspectionCertificateChangedError(input.groundInspectionId, input.comparedCertificateUploadId);
  }
  // ⭐ `2026-10-07-286` H1 — the photo must be of THIS certificate's original: a photo taken for a certificate the
  // family has since replaced ⛔ never counts (`-281` Q2 A — "for the certificate the claim now relies on").
  const originalCertificatePhotoForComparedCount = await countOriginalPhotosFor(
    db,
    input.pariwarId,
    input.groundInspectionId,
    snapshot.currentUploadId,
  );
  if (originalCertificatePhotoForComparedCount < 1) {
    throw new GroundInspectionOriginalCertificateRequiredError(input.groundInspectionId, 'photo');
  }

  // ── GI5 — the date (and, on a full visit, the optional time) of death. ──
  const isCertificateCheck = assignment.inspectionStage === 'certificate_check';
  const deathDate = input.deathDate;
  if (deathDate == null || deathDate.plaintext === '' || deathDate.ciphertext === '' || deathDate.index === '') {
    throw new GroundInspectionDeathDateRequiredError(input.groundInspectionId);
  }
  if (deathDate.source !== (isCertificateCheck ? 'original_certificate' : 'family_statement')) {
    throw new GroundInspectionDeathFactsInvalidError(input.groundInspectionId, 'source_mismatch');
  }
  if (!isRealCalendarDate(deathDate.plaintext)) {
    throw new GroundInspectionDeathFactsInvalidError(input.groundInspectionId, 'invalid_date');
  }
  // `YYYY-MM-DD` strings order lexically — the 6.21a D4 comparison.
  if (deathDate.plaintext > istDateOf(input.now ?? new Date())) {
    throw new GroundInspectionDeathDateInFutureError(input.groundInspectionId);
  }
  const deathTime = input.deathTime ?? null;
  if (deathTime !== null) {
    if (isCertificateCheck) {
      throw new GroundInspectionDeathFactsInvalidError(input.groundInspectionId, 'time_not_allowed');
    }
    if (!DEATH_TIME_PATTERN.test(deathTime.plaintext) || deathTime.ciphertext === '') {
      throw new GroundInspectionDeathFactsInvalidError(input.groundInspectionId, 'invalid_time');
    }
  }

  const rows = await db
    .update(claimGroundInspections)
    .set({
      status: 'completed',
      // ⭐ Story 6.26b (RD1; `2026-10-07-288` K3, restoring `-283` A6's "6.21a D4's own shape") — the DB clock,
      // READ AT THIS UPDATE (after the assignment and claim locks), ⛔ never the injected `now` (which validates the
      // "day of completion" above ONLY) and ⛔ never `now()` (the transaction START): the District Admin's correction
      // queue lists a claim whose inspection completed AFTER its approval (`completed_at > v.decided_at`), and a
      // completion whose transaction began before an approval but took the claim lock after it must still read as
      // later. (Reverses 6.26a's first code review, patch #2 — recorded there.)
      completedAt: sql`clock_timestamp()`,
      ...(input.structuredFindings !== undefined ? { structuredFindings: input.structuredFindings } : {}),
      // ⭐ Story 6.27b code review round 2 (Y8) — the note's author is the ACTING actor (the override holder when used).
      // ⭐ Story 6.27e (AC10; `-530` VB1 (C)) — a note written here is ⛔ a briefing: the marker turns `false` WITH the note
      // (the same statement); a write that omits `notes` leaves both alone.
      ...(input.notesCiphertext !== undefined
        ? { notesCiphertext: input.notesCiphertext, notesAuthorActorId: noteAuthor(input.notesCiphertext, input.actingActorId), notesIsBriefing: false }
        : {}),
      originalCertificateVerdict: input.originalCertificateVerdict,
      comparedCertificateUploadId: snapshot.currentUploadId,
      deathDateCiphertext: deathDate.ciphertext,
      deathTimeCiphertext: deathTime?.ciphertext ?? null,
      deathDateSource: deathDate.source,
      deathDateIndex: deathDate.index,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(claimGroundInspections.pariwarId, input.pariwarId),
        eq(claimGroundInspections.groundInspectionId, input.groundInspectionId),
      ),
    )
    .returning();
  const completed = rows[0]!;

  await projectClaimState(client, {
    claimCaseId: assignment.claimCaseId,
    pariwarId: input.pariwarId,
    deceasedMemberId: claimRow.deceasedMemberId,
    intakeChannels: claimRow.intakeChannels,
    claimantActorId: claimRow.claimantActorId,
    eventType: 'claim.ground_inspection_completed',
    payload: {
      // Story 6.26 GI3 — identity at the claim's ACTUAL state (read from the locked row).
      from_state: claimRow.currentState,
      to_state: claimRow.currentState,
      trigger: 'admin_complete_ground_inspection',
      actor: 'operator',
      ground_inspection_id: input.groundInspectionId,
      photo_count: photoCount,
    },
    actorId: input.actingActorId,
    ...(input.auditId !== undefined ? { auditId: input.auditId } : {}),
  });

  // ⭐ Story 6.27d (AC3; R1, R2) — the comparison, INSIDE this transaction after the UPDATE: the claim row lock is held, so
  // every answer write is ordered against `completed_at` ("saved by then" is exact). ⛔ No lock on answers (lock order
  // assignment → claim here; answer writers go claim → ping → reply), ⛔ no KMS. ⭐ Story 6.32 (AC6): the FAMILY's ③ / ④
  // code indexes are read under the SAME locks — their writer takes this assignment's lock first, so they are final here.
  const discrepancy =
    deathDate.source === 'family_statement'
      ? {
          questionKeys: deriveInspectionDiscrepancy({
            answers: await readLiveInspectionDiscrepancyAnswers(db, input.pariwarId, assignment.claimCaseId),
            familyDateIndex: deathDate.index,
            familyCodeIndexes: await readFamilyCodeIndexes(db, input.pariwarId, input.groundInspectionId),
          }),
        }
      : null;

  return { groundInspection: completed, photoCount, originalCertificatePhotoCount, originalCertificatePhotoForComparedCount, discrepancy };
}

// ── Story 6.27d — the inspector's discrepancy: the showing record and the re-ask notes (PM25 (a); AC3, AC5, AC6) ──────

/** The claim's LIVE answers to the compared keys (submitted or not) — codes and window indexes ONLY. */
async function readLiveInspectionDiscrepancyAnswers(db: Db, pariwarId: PariwarId, claimCaseId: ClaimId): Promise<PeerAnswerForComparison[]> {
  const { rows } = await db.execute<{ answers: PeerAnswerForComparison[] | null }>(
    sql`SELECT ${inspectionDiscrepancyAnswersSql(sql`${pariwarId}::uuid`, sql`${claimCaseId}::uuid`, null)} AS answers`,
  );
  return rows[0]?.answers ?? [];
}

/** Story 6.32 — the family's LIVE ③ / ④ code indexes at this visit (`{}` when ⛔ answered) — indexes ONLY. */
async function readFamilyCodeIndexes(db: Db, pariwarId: PariwarId, groundInspectionId: GroundInspectionId): Promise<FamilyCodeIndexes> {
  const { rows } = await db.execute<{ family: FamilyCodeIndexes | null }>(
    sql`SELECT ${familyCodeIndexesSql(sql`${pariwarId}::uuid`, sql`${groundInspectionId}::uuid`, null)} AS family`,
  );
  return rows[0]?.family ?? {};
}

/** A completed FULL visit (`family_statement` — R1) the discrepancy is about: what its readers need, ⛔ a value. */
export interface InspectionDiscrepancyTarget {
  readonly groundInspectionId: GroundInspectionId;
  readonly claimCaseId: ClaimId;
  readonly inspectorActorId: string;
  /** Tier-1 AS STORED — the family's date, for the handler's display decrypt AFTER its transaction (R3). */
  readonly deathDateCiphertext: string | null;
}

/** A recorded (or just-recorded) showing. */
export interface InspectionDiscrepancyShowing {
  readonly questionKeys: InspectionDiscrepancyKey[];
  readonly shownAt: Date;
}

/**
 * The assignment, ONLY when it is `completed` with `death_date_source = 'family_statement'` (R1 — keyed on the SOURCE,
 * ⛔ the stage: a pre-0147 completed row can carry a NULL source). Anything else — `scheduled`, `superseded`, a refusal,
 * a `certificate_check`, a NULL source, ⛔ in scope — throws `GroundInspectionNotFoundError` (ONE neutral 404).
 * ⛔ No neighbour-derived data is read.
 */
export async function readInspectionDiscrepancyTarget(
  db: Db,
  pariwarId: PariwarId,
  groundInspectionId: GroundInspectionId,
): Promise<InspectionDiscrepancyTarget> {
  const rows = await db
    .select({
      groundInspectionId: claimGroundInspections.groundInspectionId,
      claimCaseId: claimGroundInspections.claimCaseId,
      inspectorActorId: claimGroundInspections.inspectorActorId,
      deathDateCiphertext: claimGroundInspections.deathDateCiphertext,
      status: claimGroundInspections.status,
      deathDateSource: claimGroundInspections.deathDateSource,
    })
    .from(claimGroundInspections)
    .where(and(eq(claimGroundInspections.pariwarId, pariwarId), eq(claimGroundInspections.groundInspectionId, groundInspectionId)));
  const row = rows[0];
  if (!row || row.status !== 'completed' || row.deathDateSource !== 'family_statement') {
    throw new GroundInspectionNotFoundError(groundInspectionId);
  }
  return {
    groundInspectionId: row.groundInspectionId,
    claimCaseId: row.claimCaseId,
    inspectorActorId: row.inspectorActorId,
    deathDateCiphertext: row.deathDateCiphertext,
  };
}

/**
 * ⭐ AC5 — record the showing in ONE guarded statement that ALSO reports whether the completion PERSISTED: the INSERT reads
 * its parent (`completed` + `family_statement`) in the SAME statement, so a completion whose COMMIT was swallowed
 * (`closeScopeTx`) yields `persisted = false` and ⛔ no row — the caller then answers `withheld`, ⛔ never `shown`.
 * `ON CONFLICT DO NOTHING` — a concurrent un-hidden re-read may have recorded it first (same keys, by R2). Run in the
 * caller's OWN transaction, AFTER the completion's committed — ⛔ never the completion's own.
 * ⭐ LOCK ORDER (code review round 2, R2-1): the parent read takes the CLAIM row `FOR KEY SHARE` BEFORE the INSERT can
 * produce its row — the claim, THEN the showing, on every path. The note writer holds the claim `FOR UPDATE` and then
 * records an absent showing; without this lock a re-read or a delivery would insert its showing FIRST and then wait on that
 * claim row in its own FK check while the note writer waited on its uncommitted showing — a 40P01. `KEY SHARE` never
 * conflicts with another `KEY SHARE`, so two re-reads still race only on the showing's `ON CONFLICT`.
 */
export async function recordInspectionDiscrepancyShowing(
  db: Db,
  input: { readonly pariwarId: PariwarId; readonly groundInspectionId: GroundInspectionId; readonly questionKeys: readonly InspectionDiscrepancyKey[] },
): Promise<{ readonly persisted: boolean }> {
  const keys = sql`ARRAY[${sql.join(
    input.questionKeys.map((k) => sql`${k}`),
    sql`, `,
  )}]::text[]`;
  const { rows } = await db.execute<{ persisted: boolean }>(sql`
    WITH parent AS (
      SELECT gi.pariwar_id, gi.claim_case_id, gi.ground_inspection_id
        FROM claim_ground_inspections gi
        JOIN claims c ON c.pariwar_id = gi.pariwar_id AND c.claim_case_id = gi.claim_case_id
       WHERE gi.pariwar_id = ${input.pariwarId}::uuid
         AND gi.ground_inspection_id = ${input.groundInspectionId}::uuid
         AND gi.status = 'completed'
         AND gi.death_date_source = 'family_statement'
         FOR KEY SHARE OF c
    ), ins AS (
      INSERT INTO claim_ground_inspection_discrepancy_showings (pariwar_id, claim_case_id, ground_inspection_id, question_keys)
      SELECT parent.pariwar_id, parent.claim_case_id, parent.ground_inspection_id, ${input.questionKeys.length === 0 ? sql`'{}'::text[]` : keys}
        FROM parent
      ON CONFLICT (ground_inspection_id) DO NOTHING
      RETURNING 1
    )
    SELECT EXISTS (SELECT 1 FROM parent) AS persisted`);
  return { persisted: rows[0]?.persisted === true };
}

async function readRecordedShowing(db: Db, pariwarId: PariwarId, groundInspectionId: GroundInspectionId): Promise<InspectionDiscrepancyShowing | null> {
  const rows = await db
    .select({ questionKeys: claimGroundInspectionDiscrepancyShowings.questionKeys, shownAt: claimGroundInspectionDiscrepancyShowings.shownAt })
    .from(claimGroundInspectionDiscrepancyShowings)
    .where(
      and(
        eq(claimGroundInspectionDiscrepancyShowings.pariwarId, pariwarId),
        eq(claimGroundInspectionDiscrepancyShowings.groundInspectionId, groundInspectionId),
      ),
    );
  const row = rows[0];
  return row ? { questionKeys: row.questionKeys, shownAt: row.shownAt } : null;
}

/**
 * ⭐ AC5 — the RECORDED showing; if ABSENT (a lost or withheld delivery, a failed post-commit write), RECOMPUTE it against
 * the answers live AS OF the row's `completed_at` (exact by R2's clock basis — so an answer saved AFTER completion is
 * ⛔ never in it, AC7), record it (`ON CONFLICT DO NOTHING`) and return the WINNER. Throws `GroundInspectionNotFoundError`
 * unless the assignment is a completed FULL visit (R1). The CALLER has already refused a hidden reader (AC2) — ⛔ never call
 * it for one (it WRITES the showing: "shown").
 */
export async function readOrRecomputeInspectionDiscrepancy(
  db: Db,
  pariwarId: PariwarId,
  groundInspectionId: GroundInspectionId,
): Promise<InspectionDiscrepancyShowing> {
  const recorded = await readRecordedShowing(db, pariwarId, groundInspectionId);
  if (recorded) return recorded;
  const { rows } = await db.execute<{
    death_date_index: string | null;
    answers: PeerAnswerForComparison[] | null;
    family: FamilyCodeIndexes | null;
  }>(sql`
    SELECT gi.death_date_index,
           ${inspectionDiscrepancyAnswersSql(sql`gi.pariwar_id`, sql`gi.claim_case_id`, sql`gi.completed_at`)} AS answers,
           ${familyCodeIndexesSql(sql`gi.pariwar_id`, sql`gi.ground_inspection_id`, sql`gi.completed_at`)} AS family
      FROM claim_ground_inspections gi
     WHERE gi.pariwar_id = ${pariwarId}::uuid
       AND gi.ground_inspection_id = ${groundInspectionId}::uuid
       AND gi.status = 'completed'
       AND gi.death_date_source = 'family_statement'`);
  const row = rows[0];
  if (!row) throw new GroundInspectionNotFoundError(groundInspectionId);
  const questionKeys = deriveInspectionDiscrepancy({
    answers: row.answers ?? [],
    familyDateIndex: row.death_date_index,
    familyCodeIndexes: row.family ?? {},
  });
  await recordInspectionDiscrepancyShowing(db, { pariwarId, groundInspectionId, questionKeys });
  const winner = await readRecordedShowing(db, pariwarId, groundInspectionId);
  if (!winner) throw new GroundInspectionNotFoundError(groundInspectionId);
  return winner;
}

/** One re-ask note AS STORED (Tier-1 ciphertext — the handler decrypts, outside any lock). */
export interface InspectionDiscrepancyNoteRow {
  readonly groundInspectionId: GroundInspectionId;
  readonly questionKey: InspectionDiscrepancyKey;
  readonly noteCiphertext: string;
  readonly authorActorId: string;
  readonly authorDisplay: string;
  readonly notedAt: Date;
}

const NOTE_COLUMNS = {
  groundInspectionId: claimGroundInspectionDiscrepancyNotes.groundInspectionId,
  questionKey: claimGroundInspectionDiscrepancyNotes.questionKey,
  noteCiphertext: claimGroundInspectionDiscrepancyNotes.noteCiphertext,
  authorActorId: claimGroundInspectionDiscrepancyNotes.authorActorId,
  authorDisplay: claimGroundInspectionDiscrepancyNotes.authorDisplay,
  notedAt: claimGroundInspectionDiscrepancyNotes.notedAt,
} as const;

/** ALL of an assignment's notes, WITH their author (R4a), oldest first. */
export async function readInspectionDiscrepancyNotes(
  db: Db,
  pariwarId: PariwarId,
  groundInspectionId: GroundInspectionId,
): Promise<InspectionDiscrepancyNoteRow[]> {
  return db
    .select(NOTE_COLUMNS)
    .from(claimGroundInspectionDiscrepancyNotes)
    .where(
      and(
        eq(claimGroundInspectionDiscrepancyNotes.pariwarId, pariwarId),
        eq(claimGroundInspectionDiscrepancyNotes.groundInspectionId, groundInspectionId),
      ),
    )
    .orderBy(claimGroundInspectionDiscrepancyNotes.notedAt, claimGroundInspectionDiscrepancyNotes.questionKey);
}

/** A claim's recorded showing, for the staff view (R5) — WITH its inspection's `completed_at`. */
export interface ClaimInspectionDiscrepancyShowingRow {
  readonly groundInspectionId: GroundInspectionId;
  readonly completedAt: Date;
  readonly shownAt: Date;
  readonly questionKeys: InspectionDiscrepancyKey[];
}

/** R5 — the claim's showings in ONE statement (per CLAIM, ⛔ per assignment), oldest first. */
export async function readClaimInspectionDiscrepancyShowings(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<ClaimInspectionDiscrepancyShowingRow[]> {
  const rows = await db
    .select({
      groundInspectionId: claimGroundInspectionDiscrepancyShowings.groundInspectionId,
      completedAt: claimGroundInspections.completedAt,
      shownAt: claimGroundInspectionDiscrepancyShowings.shownAt,
      questionKeys: claimGroundInspectionDiscrepancyShowings.questionKeys,
    })
    .from(claimGroundInspectionDiscrepancyShowings)
    .innerJoin(
      claimGroundInspections,
      and(
        eq(claimGroundInspections.pariwarId, claimGroundInspectionDiscrepancyShowings.pariwarId),
        eq(claimGroundInspections.groundInspectionId, claimGroundInspectionDiscrepancyShowings.groundInspectionId),
      ),
    )
    .where(
      and(
        eq(claimGroundInspectionDiscrepancyShowings.pariwarId, pariwarId),
        eq(claimGroundInspectionDiscrepancyShowings.claimCaseId, claimCaseId),
      ),
    )
    .orderBy(claimGroundInspectionDiscrepancyShowings.shownAt, claimGroundInspectionDiscrepancyShowings.groundInspectionId);
  // `completed_at` is set on every completed row: the ONE completion writer stamps it (`clock_timestamp()`) in the same
  // UPDATE that sets `status = 'completed'` (code review round 2, R2-20 — ⛔ a guard or constraint enforces it; the
  // showing's parent guard checks only the status and the source).
  return rows.map((r) => ({ ...r, completedAt: r.completedAt as Date }));
}

/** R5 — the claim's notes in ONE statement (per CLAIM), oldest first. */
export async function readClaimInspectionDiscrepancyNotes(
  db: Db,
  pariwarId: PariwarId,
  claimCaseId: ClaimId,
): Promise<InspectionDiscrepancyNoteRow[]> {
  return db
    .select(NOTE_COLUMNS)
    .from(claimGroundInspectionDiscrepancyNotes)
    .where(and(eq(claimGroundInspectionDiscrepancyNotes.pariwarId, pariwarId), eq(claimGroundInspectionDiscrepancyNotes.claimCaseId, claimCaseId)))
    .orderBy(claimGroundInspectionDiscrepancyNotes.notedAt, claimGroundInspectionDiscrepancyNotes.questionKey);
}

export interface RecordInspectionDiscrepancyNoteInput {
  pariwarId: PariwarId;
  groundInspectionId: GroundInspectionId;
  actingActorId: string;
  override?: GroundInspectionOverride;
  questionKey: InspectionDiscrepancyKey;
  /** ALREADY encrypted by the handler (Tier-1, `ground_inspection` — R6), BEFORE this transaction (Trap 9). */
  noteCiphertext: string;
  /** The writer's stored admin display name, resolved by the handler (R4a). */
  authorDisplay: string;
}

/**
 * ⭐ AC6 — the family's re-told answer, ONE per (assignment, question). The order, all in the caller's ONE transaction:
 *   1. the assignment read — ⛔ a completed FULL visit ⇒ `GroundInspectionNotFoundError` (404); the identity guard;
 *   2. `lockClaimInWindow` — the ONE answer window (⛔ never re-composed) ⇒ `GroundInspectionClaimNotInVerificationError`;
 *   3. the HIDDEN check — the ONE predicate ⇒ `OwnGroundVisitPendingError`, BEFORE 4–5, so the refusal never depends on
 *      the showing (AC2 — otherwise 201 vs 409 `discrepancy_not_shown` would tell a hidden supervisor what a neighbour said);
 *   4. the showing — recorded, else recomputed and recorded (a completion whose post-commit write failed still accepts the
 *      note) ⇒ a key ⛔ in it: `InspectionDiscrepancyNotShownError`;
 *   5. the exists pre-check under the claim lock (exact — every note writer on the claim takes it) ⇒
 *      `InspectionDiscrepancyNoteExistsError` (the UNIQUE's 23505 is the backstop, mapped to the same error);
 *   6. the INSERT (`noted_at clock_timestamp()`, the author through `normalizeActorId`).
 * The completed inspection row is ⛔ never changed.
 */
export async function recordInspectionDiscrepancyNote(
  client: pg.PoolClient,
  input: RecordInspectionDiscrepancyNoteInput,
): Promise<{ readonly questionKey: InspectionDiscrepancyKey; readonly notedAt: Date; readonly authorActorId: string; readonly authorDisplay: string }> {
  const db = bindScopedDb(client);
  const target = await readInspectionDiscrepancyTarget(db, input.pariwarId, input.groundInspectionId);
  authorizeInspector(target, input.actingActorId, input.override);
  await lockClaimInWindow(db, input.pariwarId, target.claimCaseId);
  if (await isActorOwnVisitPending(db, input.pariwarId, target.claimCaseId, input.actingActorId)) {
    throw new OwnGroundVisitPendingError(target.claimCaseId);
  }
  const showing = await readOrRecomputeInspectionDiscrepancy(db, input.pariwarId, input.groundInspectionId);
  if (!showing.questionKeys.includes(input.questionKey)) {
    throw new InspectionDiscrepancyNotShownError(input.groundInspectionId, input.questionKey);
  }
  const existing = await db
    .select({ questionKey: claimGroundInspectionDiscrepancyNotes.questionKey })
    .from(claimGroundInspectionDiscrepancyNotes)
    .where(
      and(
        eq(claimGroundInspectionDiscrepancyNotes.pariwarId, input.pariwarId),
        eq(claimGroundInspectionDiscrepancyNotes.groundInspectionId, input.groundInspectionId),
        eq(claimGroundInspectionDiscrepancyNotes.questionKey, input.questionKey),
      ),
    );
  if (existing.length > 0) throw new InspectionDiscrepancyNoteExistsError(input.groundInspectionId, input.questionKey);
  const authorActorId = normalizeActorId(input.actingActorId);
  try {
    const rows = await db
      .insert(claimGroundInspectionDiscrepancyNotes)
      .values({
        pariwarId: input.pariwarId,
        claimCaseId: target.claimCaseId,
        groundInspectionId: input.groundInspectionId,
        questionKey: input.questionKey,
        noteCiphertext: input.noteCiphertext,
        authorActorId,
        authorDisplay: input.authorDisplay,
        notedAt: sql`clock_timestamp()`,
      })
      .returning({ notedAt: claimGroundInspectionDiscrepancyNotes.notedAt });
    return { questionKey: input.questionKey, notedAt: rows[0]!.notedAt, authorActorId, authorDisplay: input.authorDisplay };
  } catch (err) {
    if (pgErrorCode(err) === '23505') throw new InspectionDiscrepancyNoteExistsError(input.groundInspectionId, input.questionKey);
    throw err;
  }
}

/** A pg error's SQLSTATE, whether surfaced at the top level or wrapped by drizzle under `.cause`. */
function pgErrorCode(err: unknown): string | undefined {
  return (err as { code?: string }).code ?? (err as { cause?: { code?: string } }).cause?.code;
}

export interface RecordGroundInspectionRefusalInput {
  pariwarId: PariwarId;
  groundInspectionId: GroundInspectionId;
  actingActorId: string;
  override?: GroundInspectionOverride;
  disposition: 'photo_refused' | 'evidence_unavailable';
  refusalReason: GroundInspectionRefusalReason;
  /** The MANDATORY encrypted reason note (AC4a) — ALREADY encrypted by the caller; non-empty. */
  notesCiphertext: string;
}

/**
 * Record the AC4a refusal disposition (`photo_refused` / `evidence_unavailable`). Row-lock +
 * `scheduled` assert; guard claim state; inspector guard; validate the (disposition, reason) pair
 * + require the mandatory encrypted note. Sets the disposition status; does NOT emit
 * `claim.ground_inspection_completed` and does NOT advance claim state — the verifier adjudicates
 * (D4). The claim is escalated via the readable disposition (AC5 accessor).
 */
export async function recordGroundInspectionRefusal(
  client: pg.PoolClient,
  input: RecordGroundInspectionRefusalInput,
): Promise<ClaimGroundInspectionRow> {
  const db = bindScopedDb(client);

  // Validate the (disposition, reason) pairing + the mandatory note BEFORE mutating.
  const allowed = REFUSAL_REASONS_BY_DISPOSITION[input.disposition];
  if (!allowed || !allowed.includes(input.refusalReason)) {
    throw new GroundInspectionRefusalReasonError(
      `reason '${input.refusalReason}' is not valid for disposition '${input.disposition}'`,
    );
  }
  if (input.notesCiphertext == null || input.notesCiphertext === '') {
    throw new GroundInspectionRefusalReasonError('a mandatory encrypted reason note is required');
  }

  const assignment = await lockActiveAssignment(db, input.pariwarId, input.groundInspectionId);
  await assertClaimInVerification(db, input.pariwarId, assignment.claimCaseId);
  authorizeInspector(assignment, input.actingActorId, input.override);

  const rows = await db
    .update(claimGroundInspections)
    .set({
      status: input.disposition,
      refusalReason: input.refusalReason,
      notesCiphertext: input.notesCiphertext,
      // ⭐ Story 6.27b code review round 2 (Y8) — the refusal note's author is the ACTING actor.
      notesAuthorActorId: normalizeActorId(input.actingActorId),
      // ⭐ Story 6.27e (AC10; `-530` VB1 (C)) — a refusal note is ⛔ a briefing.
      notesIsBriefing: false,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        eq(claimGroundInspections.pariwarId, input.pariwarId),
        eq(claimGroundInspections.groundInspectionId, input.groundInspectionId),
      ),
    )
    .returning();
  return rows[0]!;
}
