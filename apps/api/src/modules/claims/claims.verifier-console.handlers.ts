// Verifier-console bounded compound assembler — Story 6.10 (Task 1; AC1/AC2/AC7, D2/D9/D10).
//
// The READ-ONLY signals view for ONE claim, served by ONE API request. This apps/api service is the
// bounded-assembler realization of AR-65 (Decision D2 — NOT a new materialized store, NOT @twt/domain:
// section (a) needs the FR-12A Validity payload from @twt/validity-service, which DEPENDS ON @twt/domain,
// so domain cannot import it — the same turbo-cycle wall that keeps the projector off @twt/events).
//
// ── Bounded fan-out, NO N+1 (AC1) ──────────────────────────────────────────────────────────────────
// A FIXED number of top-level source reads, independent of signal-ROW counts. `VERIFIER_CONSOLE_MAX_READS`
// is the asserted ceiling (see its doc comment for exactly what the counter includes). Adding documents /
// photos / peers / responses adds ROWS to a single read, never another read (the no-N+1 property).
//
// ── Failure posture (AC7) — the four-state vocabulary, NEVER collapsed ──────────────────────────────
//   · A whole-request failure ONLY on: auth/scope/tenant denial, or the CORE claim-identity read
//     (`getClaimDocumentReview` → null ⇒ 404). Those reject the whole request.
//   · Otherwise each optional section is isolated: a transient throw ⇒ `{ status: 'unavailable' }` for
//     THAT section (request still 200). A dependency failure is NEVER converted to `empty`.
//   · `empty` = the producer ran and genuinely found no records. `not_available_yet` = the downstream
//     producer has not shipped (sections (e)/(f) until Story 6.11; the concealment `not_evaluated`).
//
// ── PII discipline ─────────────────────────────────────────────────────────────────────────────────
// The accessors return ciphertext + object keys AS STORED; THIS route decrypts under the request
// encryption context (KYC via kyc-crypto, extracted OCR fields via claim-document-crypto, inspection
// text via ground-inspection-crypto) and mints short-lived (300s) signed URLs. Per-field decrypt is
// fail-soft (a corrupt envelope ⇒ null for that field, never a failed read). The packet is
// authorized-display-sensitive — never logged, never persisted client-side.

import { claim, idempotency, ids, rbac, type Db } from '@twt/domain';
import {
  getValidityCached,
  type ValidityCaller,
  type ValidityServiceDeps,
} from '@twt/validity-service';
import type {
  NoteWithheldReason,
  ApprovalWarningsStatus,
  NomineeNameCheckStatus,
  DocumentReviewSection,
  FinallyApprovedElsewhere,
  GroundInspectionGateStatus,
  MembershipCheckGateStatus,
  OtherClaimsForDeathSection,
  SuspicionRefusalSection,
  GroundInspectionSection,
  MemberValidityPayloadDto,
  PriorVerifierCommentsSection,
  RecentPrecedentsSection,
  ConcealmentSignal,
  ShepherdSection,
  ValiditySection,
  VerifierConsoleIdentity,
  VerifierConsolePacket,
  VerifierConsoleResponse,
  VerifierReviewItem,
} from '@twt/contracts';
import type { FastifyRequest } from 'fastify';

import type { AppDeps } from '../../context.js';
import { ForbiddenError, NotFoundError, UnauthorizedError } from '../../http-errors.js';
import { emitAuthAudit } from '../auth/shared/audit.js';
import {
  assemblePeerMeshSection,
  assemblePeerSection,
  familyAccountAuditCounts,
  sensitiveAnswerAuditCounts,
  type SensitiveAnswerCounts,
  stitchPeerAnswerFlags,
  type PeerCallbackBasis,
  type PeerCallbackViewer,
  type UnstitchedPeerMeshSection,
} from './peer-answers-assembler.js';
import { decryptKycField } from '../kyc/kyc-crypto.js';
import { geoTreeResolverForRequest } from '../rbac/index.js';
import { DEATH_CERTIFICATE_REVIEW_KEY } from './claims.death-certificate.handlers.js';
import { MEMBERSHIP_CHECK_KEY } from './claims.membership-check.handlers.js';
import { decryptClaimDocumentField } from './claim-document-crypto.js';
import { decryptGroundInspectionField } from './ground-inspection-crypto.js';
import { underSavepoint } from './later-approval-warnings.js';
import { readFraudFlagHistoryDtos } from './fraud-flag-history.js';
import { decryptVerifierRationale } from './verifier-decision-crypto.js';
import { type HiddenClaims, readClaimsHiddenFromReader, visitNoteWithheld, withheldReasonOn, withheldUnlessAuthor } from './hidden-reader-notes.js';

/** The verifier-console READ key (Story 6.10, catalog v13) — gates the route (district dimension). */
export const VERIFIER_CONSOLE_KEY = 'claim.verify';

/** Short-lived signed-URL TTL for documents + inspection photos (the 6.7 300s precedent). */
const SIGNED_URL_TTL_SECONDS = 300;

/**
 * The asserted per-request read ceiling (AC1 / D9). WHAT THE COUNTER INCLUDES: the top-level bounded
 * source reads the assembler orchestrates — `getClaimDocumentReview` (core: claim + documents + KYC),
 * `getValidityCached` (one logical validity fetch), the three peer-mesh reads (selection, ping intents,
 * responses), and `getClaimGroundInspection`. Measured baseline with EVERY signal present = 6.
 *
 * WHAT IT EXCLUDES (measured/asserted separately, NOT DB reads): signed-URL minting and crypto
 * (decrypt) operations; and `getValidityCached`'s INTERNAL cache/recompute reads (the Story 4.8 cache
 * is the p95 mechanism — D9 states the true 4L p95 rests on that cache + the claim indices, not a
 * full-scale load harness). Sections (e)/(f) currently do NO DB read (`not_available_yet` until 6.11).
 *
 * ⚠⚠ THERE IS EXACTLY ONE CEILING, AND IT IS THE NUMBER BELOW. This block used to state two
 * (a trailing paragraph still said "baseline 6 + 2 = 8" while the constant was 13), which made it
 * impossible to tell a stale sentence from the live budget — the one thing a budget doc must not be
 * ambiguous about. The running total is now kept in ONE place, newest last:
 *
 *   baseline (every signal present)                                              6
 *   + Story 6.11 allowance: getPriorVerifierDecisions + getRecentInScopePrecedents  +2  →  8
 *   + Story 6.12: getLiveShepherd                                                +1  →  9
 *   + Story 6.15: the live concealment assessment + a conditional R14 clause
 *     resolution (budgeted as two so the counter reflects the worst case)        +2  → 11
 *   + Story 6.18: the nominee name-check status                                  +3  → 14
 *   + Story 6.20: the ground-inspection INHERITANCE (AC13) — only when the claim has
 *     ⛔ no inspection of its own: the derived source claim + its inspections      +2  → 16
 *   + Story 6.21a (D10): the death certificate's REVIEW (reviews ⋈ uploads for the
 *     current key, ONE statement) — only when a `death_certificate` row exists       +1  → 17
 *   + Story 6.21a review fix (D7): the live nominee determination's linked review id,
 *     so the console's OWN approve gate can pre-empt `determination_stale` instead of
 *     surfacing it only after a 409 — only when the certificate is `accepted`        +1  → 18
 *
 * Story 6.18's THREE reads (AC4/AC8) are the claim's live bank accounts, the latest
 * `claim.nominee_name_checked` event, and — when a check exists — the deceased member's
 * declaration, now read as the EFFECTIVE declaration (`getEffectiveNomineeDeclaration`, Story 6.20
 * AC5 site D — one query, read-for-read replacing the old declaration-refs read).
 * ⚠ IT WAS BOOKED AS TWO AND IS ACTUALLY THREE (code review 2026-09-20). The declaration read was
 * never bumped, so on the path that matters (a claim that HAS been checked) the counter
 * under-reported by one — precisely the silent exclusion the last paragraph forbids. Corrected
 * here rather than by dropping the read from the count.
 * ⭐ THE EXPLANATION AC8 ASKS FOR, since a casual bump is exactly what this counter exists to
 * prevent: this section is NOT a convenience. AC4 makes a current, passing check a PRECONDITION of
 * approval on this very surface, so a console that could not say whether one exists would offer an
 * approve control that 409s — training a District Admin to treat a governance refusal as a glitch.
 * ⛔ The three reads are the MINIMUM: the accounts answer cl.7 ("are both there?"), the event
 * answers cl.3 ("did somebody check?"), and the EFFECTIVE declaration (`getEffectiveNomineeDeclaration`)
 * answers "is that check still about today's data?" — currency needs BOTH tokens, and a check that is stale is not a check. None can
 * be derived from the others, and ⛔ NONE decrypts anything — the NAMES stay behind their own key on
 * their own route, fetched on demand.
 *
 * Any FURTHER increase requires an explanation at review, not a casual bump; the counter is asserted
 * in the live-DB integration test so it cannot be silently "fixed" by excluding a newly-added read.
 */
/*
 * ⭐ STORY 6.20's TWO READS (AC13) — the explanation the paragraph above demands. `2026-09-21-239` (b)
 * rules that the true nominee's REFILE inherits the refused claim's ground inspection, and the
 * inspection is a CONSOLE SIGNAL ("absence is a signal"), ⛔ not a state gate — so inheriting it means
 * THIS section shows the other claim's completed inspection, labelled. ⛔ They are the MINIMUM: one
 * query derives the source (the most recent earlier claim for the same deceased whose live verifier
 * decision is the `-239` denial and which HAS a completed inspection — ⛔ never stored, ⛔ never client-
 * supplied), and one reads its inspections. Both run ONLY on the path where this claim has none of its
 * own, so a claim with its own inspection pays nothing. ⚠ Story 6.20's AC5 swap of the name-check token
 * onto the effective declaration is read-for-read (one statement replacing one), so it does ⛔ not move
 * this number.
 */
/*
 * ⭐ STORY 6.21a's ONE READ (D10) — the explanation this counter demands. `2026-09-20-235` Y makes an
 * ACCEPTED certificate a PRECONDITION of approval (6.21a D7), exactly as 6.18 made the name check one — so a
 * console that could not say whether the certificate was accepted would offer an Approve that 409s. ⛔ It is
 * the MINIMUM: `readDeathCertificateSnapshot` answers "which upload is current, and is its live review about
 * it?" in ONE statement (the documents row ⋈ the uploads by key ⋈ the live review). It decrypts ⛔ nothing: the
 * accepted DATE stays on the audited history read (T10).
 */
/*
 * ⭐ STORY 6.21a's SECOND READ (a code-review fix, D7) — the same explanation the paragraph above demands.
 * `assertDeathCertificateAcceptedForApproval`'s 4th ground, `determination_stale`, was invisible to the
 * console: an accepted certificate whose review is no longer the one the LIVE nominee determination was
 * made against still showed Approve as available, offering a control that would 409 — the exact failure
 * mode the counter's own discipline exists to catch. ⛔ It is the MINIMUM: ONE query for the live
 * determination's `death_certificate_review_id`, reusing `isDeathCertificateDeterminationStale`'s own
 * comparison (the SAME predicate `assertDeathCertificateAcceptedForApproval` enforces, not a re-derived
 * copy). Conditional — it runs ONLY when the certificate snapshot is already `accepted` (nothing to compare
 * otherwise), so a claim with no accepted certificate pays nothing for it.
 */
/*
 * ⭐ STORY 6.23a's ONE READ (NW8) — the explanation this counter demands. `-262` FQ2 / `-264` FQ12 make a WARNING
 * REASON and a note a precondition of approving a claim that shows a nominee-change warning — so a console that could
 * not say whether a warning shows would offer an Approve that 409s `warning_reason_required` (6.18's lesson, again).
 * ⛔ It is the MINIMUM: `readClaimApprovalWarnings` answers the kinds, the coverage (`-277` Q3 B) AND the Pariwar's
 * active reasons in ONE statement (`json_agg` subqueries) — the reason list does ⛔ not cost a second read. It
 * decrypts ⛔ nothing (fact 2: the post-death warning is read from the live determination's marks, ⛔ never the date).
 * It runs LAST, so a SQL throw inside it cannot abort the scope transaction under any later read (it has ⛔ no
 * SAVEPOINT). ⭐ Ledger line:
 *   + Story 6.23a (NW8): the nominee-change warnings, their coverage and the reason list   +1  → 19
 */
/*
 * ⭐ STORY 6.26a's ONE READ (GI9) — the explanation this counter demands. `-263` FQ9 A makes a COMPLETE ground inspection
 * a precondition of approval, exactly as 6.18 / 6.21a / 6.23a made theirs — so a console that could not say whether the
 * inspection is complete would offer an Approve that 409s `…ground_inspection_required`. ⛔ It is the MINIMUM:
 * `readGroundInspectionApprovalFacts` answers the claim's own assignments, the inherited source (the shared
 * inheritance fragment) AND the current upload (the shared current-upload rule) in ONE statement, and the section
 * applies the gate's OWN pure predicate to it (⛔ never a re-derived copy). It decrypts ⛔ nothing. It runs under a raw
 * SAVEPOINT (`underSavepoint`, 6.23b RD12 / Trap 15), so its SQL failure renders `available: false` and ⛔ never aborts
 * the scope transaction under `approvalWarnings`, which stays LAST. ⭐ Ledger line:
 *   + Story 6.26a (GI9): why the approval waits for the ground inspection                   +1  → 20
 * (GI10's console inheritance change — read whenever ⛔ no OWN completed FULL visit, ⛔ not only when ⛔ no assignment
 * at all — keeps Story 6.20's two conditional reads read-for-read.)
 */
/*
 * ⭐ STORY 6.24a's ONE READ (RF10) — the explanation this counter demands. `-262` FQ5 A makes a claim's FINAL approval
 * wait while another claim of the death's refusal on suspicion can still be appealed, and `-261` D4 B keeps the two
 * apart — so the District Admin's console must say both, or the case looks ordinary until a later approver meets a 409.
 * ⛔ It is the MINIMUM: `readStandingSuspicionRefusals` answers every other claim's standing refusal, its appeal position
 * and its 90-day date in ONE statement, and the section applies the gate's OWN pure helper (`suspicionAppealWaitState`).
 * It decrypts ⛔ nothing. Under a raw SAVEPOINT (`underSavepoint`), BEFORE the warnings (which stay LAST). ⭐ Ledger line:
 *   + Story 6.24a (RF10): kept apart from a refused claim, and the final-approval wait      +1  → 21
 */
/*
 * ⭐ STORY 6.28's ONE READ (OP14 (a)) — the explanation this counter demands. `2026-10-11-318` Q1 A pays a death ONCE — the
 * first claim to pass the final vote — so every approver must SEE the other claims of the death before approving one:
 * their stage and whether they claim the same date of death. ⛔ It is the MINIMUM: `readOtherClaimsForDeath` answers every
 * other claim (capped), its stage, its filing and its accepted review's keyed date index against this claim's in ONE
 * statement. It decrypts ⛔ nothing. Under a raw SAVEPOINT (`underSavepoint`), BEFORE the warnings (which stay LAST).
 * ⭐ Ledger line:
 *   + Story 6.28 (OP14): the other claims of this death                                     +1  → 22
 */
/*
 * ⭐ STORY 6.28's SECOND READ (OP14 (b), code review chunk 3/4) — the explanation this counter demands. The verifier
 * console's finally-approved banner was derived from the OP14 (a) section above (capped at 20) until this review —
 * a death with more than 20 other claims could hide the one that matters most. ⛔ It is the MINIMUM:
 * `readFinallyApprovedElsewhereBulk` answers the SAME authoritative, uncapped check every other approval surface's
 * `finally_approved_elsewhere` field already uses, in ONE statement for this one claim. It decrypts ⛔ nothing. Under
 * a raw SAVEPOINT (`underSavepoint`), BEFORE the warnings (which stay LAST). ⭐ Ledger line:
 *   + Story 6.28 (OP14 (b)): the authoritative finally-approved-elsewhere signal          +1  → 23
 */
/*
 * ⭐ STORY 6.27a's THREE READS (PM13, PM25 (c)) — the explanation this counter demands. The peer-mesh section (c) now
 * shows the District Admin each neighbour's NAME, send status and LIVE answers: ⛔ the minimum is (1) the inspector check
 * FIRST (`isPeerSectionHiddenFromActor` — an actor holding an un-completed assignment with ⛔ no completed FULL visit gets
 * ⛔ no section at all), (2) the claim's replies + live answers with their change counts in ONE bounded statement
 * (`readPeerAnswersForClaim`), (3) the neighbours' name and mobile ciphertexts in ONE statement
 * (`readPeerNeighbourContacts`). ⛔ Never per neighbour (≤ 5 pings, ⛔ an N+1). They sit in section (c), BEFORE the
 * warnings (which stay LAST). ⭐ Ledger line:
 *   + Story 6.27a (PM13, PM25 (c)): the inspector check, the answers, the neighbours' contacts  +3  → 26
 */
/*
 * ⭐ STORY 6.27b's ONE READ (code review round 2, D1 B + V1 A → S18 / V6; AC7) — the explanation this counter demands.
 * A HIDDEN reader (their own ground visit pending, PM25 (c)) must ⛔ not read ANY staff NOTE on that claim — approval,
 * denial or escalation: a District Admin who acts on a contradicting neighbour must escalate and SAY WHY (P1), so any of
 * them can carry a neighbour's answer (`-310` CF2), and withholding only some would let the absence itself speak. For THIS
 * claim's transcript (e) the console already knows (the peer section's own hide — ⛔ no read). Section (f) shows OTHER
 * claims' notes, and the reader may be hidden on one of them. ⛔ It is the MINIMUM: `readOwnVisitPendingClaimIds` answers,
 * for every precedent claim, whether the section is hidden from THIS reader — ONE statement (⛔ not per precedent).
 * Conditional: ⛔ no precedent ⇒ ⛔ no read. It decrypts ⛔ nothing. Under a raw SAVEPOINT (`underSavepoint`), BEFORE the
 * warnings (which stay LAST); a failure withholds every precedent's note (fail CLOSED — the V11 trade-off). ⭐ Ledger line:
 *   + Story 6.27b (S18 / V6): the precedents' claims a hidden reader must ⛔ not read notes on      +1  → 27
 */
/*
 * ⭐ STORY 6.27d's TWO READS (R5) — the inspector's discrepancy as staff see it lives ONLY inside the neighbours' section
 * (its audience is exactly the one entitled to every neighbour answer), so the assembler reads the claim's recorded
 * showings and their re-ask notes — ONE statement each, PER CLAIM (⛔ per assignment), AFTER the section's own hide. The
 * notes decrypt in the ASSEMBLER, beside the neighbours' names and answers (code review round 2, R2-20 — this read takes ⛔
 * row lock). ⭐ Ledger line:
 *   + Story 6.27d (R5): the claim's discrepancy showings, the claim's discrepancy notes             +2  → 29
 */
/*
 * ⭐ STORY 6.32's ONE READ (`2026-10-28-413` IQ7 (A); AC8) — the FAMILY's account at the ground inspection rides the
 * neighbours' section (the SAME audience, CF2; the SAME hide — read AFTER it, so a hidden reader reads ⛔ it), ONE bounded
 * statement PER CLAIM (every completed full visit's live answers, joined — ⛔ per visit), BEFORE the selection read (a claim
 * with nobody to ask has ⛔ selection, and its head's letter is the answer that matters — AC10). The cause / illness decrypt
 * in the ASSEMBLER, as the neighbours' answers do. ⭐ Ledger line:
 *   + Story 6.32 (IQ7): the claim's family account at the inspection                                +1  → 30
 * ⭐ STORY 6.32's SECOND READ (second review S22, BigDev: "S22 A") — a claim approved on an INHERITED inspection says, in
 * the family's-account area, which claim the answers are recorded on: the `-239` source through the ONE inheritance fragment
 * (`getInheritedGroundInspectionSource` — ⛔ a second definition), ONE statement PER CLAIM, AFTER the section's hide, and
 * ONLY when the claim has ⛔ completed full visit of its own (the condition every other reader of the inheritance applies).
 * It can ⛔ fold into the family-account statement (that one returns ⛔ row for a claim with ⛔ such visit — exactly the case
 * this read serves). It decrypts ⛔ nothing. The ceiling counts it (the worst case). ⭐ Ledger line:
 *   + Story 6.32 (S22): the claim whose inspection this claim inherits                              +1  → 31
 *
 * ⭐ STORY 6.33's TWO CONDITIONAL READS (code review RV24) — the explanation this counter demands. A reply or a visit may now be
 * pinned to a DATABASE version (a chain version staff wrote), whose words are in a table, not in the code registry; the section
 * must read that definition to show the answers by their words. Each section (the family account's visits; the neighbours' replies)
 * does it in ONE batched statement for ALL its DATABASE-pinned versions (`getQuestionnaireDefinitions`) — ⛔ one per version — and
 * ⛔ NOTHING when every pin is a code version (today's only claims: no query, no savepoint, no bump). They decrypt ⛔ nothing. The
 * ceiling counts them (the worst case: both sections pinned to a DATABASE version). They were first shipped UNCOUNTED, which is the
 * silent exclusion the paragraph above forbids. ⭐ Ledger line:
 *   + Story 6.33 (RV24): the family account's / the replies' DATABASE-pinned definitions          +2  → 33 (conditional)
 *
 * ⭐ STORY 6.39's THREE READS (DL10) — why the approval waits for the MEMBERSHIP CHECK, through the gate's OWN state function
 * (`membershipCheckApprovalState` — ⛔ a second definition): the claim's live check row, the death-certificate snapshot (the
 * current accepted review the check must name — N4) and the deceased's two plaintext KYC columns (N2: re-read each time). They
 * decrypt ⛔ nothing. The snapshot is read a second time here on purpose: sharing the document section's read would make this
 * section's answer depend on another section's failure mode, and the gate reads its own. ⭐ Ledger line:
 *   + Story 6.39 (DL10): the membership check's gate — the live check, the snapshot, the KYC row  +3  → 36
 *
 * ⭐ STORY 6.22f's ONE READ (DL4) — the claim's fraud-flag history, the SAME read the four other approval surfaces make
 * (`readFraudFlagHistoryDtos`). It decrypts ⛔ nothing (⛔ a note). ⭐ Ledger line:
 *   + Story 6.22f (DL4): the claim's fraud-flag steps                                             +1  → 37
 */
export const VERIFIER_CONSOLE_MAX_READS = 37;

/** Counts the assembler's top-level bounded source reads (the no-N+1 fan-out width). */
class ReadCounter {
  public count = 0;
  public bump(): void {
    this.count += 1;
  }
}

/** The assembler's request context (the route builds it; tests construct it directly for a live-DB run). */
export interface VerifierConsoleContext {
  /** The RLS-scoped Drizzle handle (request.scopeTx.tx). */
  db: Db;
  /** ⭐ Story 6.26a (AC9) — the SAME transaction's raw client (request.scopeTx.client), for `underSavepoint`'s
   *  `SAVEPOINT` around the ground-inspection gate section. REQUIRED: a section that could abort the scope tx must
   *  ⛔ never run without it. */
  client: { query(text: string): Promise<unknown> };
  pariwarId: string;
  claimCaseId: string;
  /** The deceased member's server-derived posting district (the route resolved + authorized it). */
  district: string;
  /** The acting verifier + their effective grants (for the scope-redacted validity read). */
  actorId: string;
  grants: readonly import('@twt/domain').rbac.EffectiveGrant[];
  /** Story 6.21a (D10) — the request's geo-tree resolver, so `viewer.canReview` is judged exactly as the
   *  review route's district gate judges it. Absent ⇒ the default resolver (no published tree). */
  geoResolver?: import('@twt/domain').rbac.GeoTreeResolver;
  traceId: string | null;
  /** Optional structured logger for fail-soft decrypt/section warnings (the route passes request.log). */
  log?: { warn: (obj: unknown, msg: string) => void };
  /** ⭐ Story 6.27a (PM13) — called once for EVERY neighbour call-back mobile shown; the route audits it (⛔ the number).
   *  REQUIRED (third-pass review U11 — an optional one, defaulted to a no-op, let a context show mobiles unaudited).
   *  ⭐ Story 6.27b — with WHY it was shown (`consented` / `super_admin`), for the audit context. */
  onCallbackMobileShown: (pingId: string, basis: PeerCallbackBasis) => void;
  /** Story 6.33 (QE8 C11) — the peer section's ciphertext counts, for the read line (⛔ a wire field). */
  onSensitiveAnswerCounts?: (counts: SensitiveAnswerCounts) => void;
  /** ⭐ Story 6.27b (`-328` read with `-329`) — REQUIRED, ⛔ never defaulted: `'super_admin'` ONLY when the console's
   *  `claim.verify` gate matched a `super_admin` grant (`rbac.matchingGrantRole`), else `'district'`. */
  callbackViewer: Extract<PeerCallbackViewer, 'district' | 'super_admin'>;
}

/** Fail-soft decrypt: a single corrupt/rotated envelope yields `null` for THAT field, never a throw. */
async function safeDecrypt(
  fn: () => Promise<string>,
  ctx: VerifierConsoleContext,
  what: string,
): Promise<string | null> {
  try {
    return await fn();
  } catch (err) {
    ctx.log?.warn({ err, what, claimCaseId: ctx.claimCaseId }, 'verifier-console: field decrypt failed; returning null');
    return null;
  }
}

/**
 * Assemble the full verifier-console packet (the bounded compound read). Returns the packet + the
 * counted top-level reads (the live-DB test asserts `readCount <= VERIFIER_CONSOLE_MAX_READS` and that
 * it does NOT grow with row counts). Throws `NotFoundError` when the CORE claim read is absent (AC7
 * whole-request failure); every OPTIONAL section is isolated to `unavailable` on a transient throw.
 */
export async function assembleVerifierConsole(
  deps: AppDeps,
  ctx: VerifierConsoleContext,
): Promise<{ packet: VerifierConsolePacket; readCount: number }> {
  const reads = new ReadCounter();
  const pariwarId = ids.pariwarId(ctx.pariwarId);
  const claimCaseId = ids.claimId(ctx.claimCaseId);

  // ── CORE read (AC7): claim identity + documents + deceased KYC in one bounded fan-out (6.5 shape) ──
  reads.bump();
  const core = await claim.getClaimDocumentReview(ctx.db, pariwarId, claimCaseId);
  if (!core) {
    // The claim does not exist in this Pariwar (RLS + explicit predicate — a cross-tenant guess also
    // lands here). Whole-request failure → 404. NEVER a degraded 200 packet.
    throw new NotFoundError('Claim not found', 'claim.not_found');
  }
  const deceasedMemberId = core.claim.deceasedMemberId;

  // ── (a) identity (decrypted DISPLAY fields — part of the core read) ──────────────────────────────
  const identity: VerifierConsoleIdentity = {
    deceasedName:
      core.deceasedKyc?.nameCiphertext != null
        ? await safeDecrypt(() => decryptKycField(core.deceasedKyc!.nameCiphertext, ctx.pariwarId, deps.encryption), ctx, 'kyc.name')
        : null,
    deceasedDateOfBirth:
      core.deceasedKyc?.dobCiphertext != null
        ? await safeDecrypt(() => decryptKycField(core.deceasedKyc!.dobCiphertext, ctx.pariwarId, deps.encryption), ctx, 'kyc.dob')
        : null,
  };
  const memberRecord =
    core.deceasedKyc == null ? null : { name: identity.deceasedName, dateOfBirth: identity.deceasedDateOfBirth };

  // ── (a) validity — scope-redacted by the service; `unavailable` on a transient fail ──────────────
  const validity = await assembleValidity(deps, ctx, deceasedMemberId, reads);

  // ── (a) concealment tri-state (Story 6.15; AC1/AC5; D10) — from the claim-scoped verifier-assessment
  // PRODUCER (claim.assessClaimConcealment), NEVER inferred from the redacted validity `specialFlags`
  // (absence can't distinguish "no flag" from "redacted flag"), NEVER the member-standing flag. An absent/
  // indeterminate assessment (or an unprovisioned R14 clause) fails soft to `not_evaluated` — never a false
  // `not_flagged`, never a green/clear. `detailVisibility` = `full` iff the caller holds EFFECTIVE
  // `cycle.freeze` authority at `dimension:'pariwar'` (the SAME key + scopeContains 6.13 gates its decision
  // on — effective-scope, fails closed on every uncertain path; NOT a role-name check — D-C revision 4).
  // `full` adds ONLY the clause-version metadata (D-C) — NEVER medical evidence / disclosed-condition
  // detail / inferred linkage. It plugs into the SAME ConcealmentSignal shape the console API already had.
  // Budgeted as TWO reads (the live-assessment read + a conditional R14 clause resolution) — the worst-case
  // query cost, matching the one-bump-per-real-query convention this file uses elsewhere.
  reads.bump();
  reads.bump();
  const concealmentSignal = await claim.assessClaimConcealment(ctx.db, {
    pariwarId,
    claimCaseId: ids.claimId(ctx.claimCaseId),
  });
  const concealmentFull = rbac.hasPermission(ctx.grants, 'cycle.freeze', {
    dimension: 'pariwar',
    value: ctx.pariwarId,
    pariwarId: ctx.pariwarId,
  });
  const concealment: ConcealmentSignal = {
    status: concealmentSignal.status,
    detailVisibility: concealmentFull ? 'full' : 'indicator_only',
    // Clause-version surfaced ONLY to a full-visibility caller AND only when there is a resolved basis
    // (flagged/not_flagged carry it; not_evaluated never does). indicator_only always → null.
    clauseVersionId:
      concealmentFull && concealmentSignal.status !== 'not_evaluated'
        ? concealmentSignal.clauseVersionId
        : null,
  };

  // ── (b) OCR document-review parity (embeds the 6.5 <VerifierReviewPanel> shape) ──────────────────
  const documentReview = await assembleDocumentReview(deps, ctx, core, memberRecord, reads);

  // ── (c) peer-mesh transcripts (Story 6.6) — transcripts NOT counts; absence ≠ denied ─────────────
  // ⭐ Story 6.27a (PM25 (c)) — `undefined` (the field ABSENT) for an inspector before their full visit.
  // ⭐ Code review round 2 (X2) — WHY the section is hidden (`own_visit` / `check_failed`), for the staff notes below.
  let peerHiddenCause: NoteWithheldReason | null = null;
  const peerMesh = await assemblePeerMesh(deps, ctx, claimCaseId, reads, identity.deceasedName ?? 'the member', (cause) => {
    peerHiddenCause = cause;
  });
  // ⭐ Code review round 2 (D1 B + V1 A + X1 A; X2) — the reason EVERY staff note on THIS claim is withheld from this reader
  // (`null` ⇔ ⛔ withheld): the peer section's own hide, ⛔ a new read. `undefined` ⇔ hidden, incl. a failed check.
  const notesWithheld: NoteWithheldReason | null = peerMesh === undefined ? (peerHiddenCause ?? 'check_failed') : null;

  // ── (d) ground-inspection notes + photos (Story 6.7) — `[]` = a first-class absence signal ───────
  // Story 6.26a (GI10) — "compared with the CURRENT certificate?" needs the current upload: the document-review section
  // already read it (6.21a's snapshot) ⇒ passed through, ⛔ never a second read. `undefined` = that section failed.
  const currentCertificateToken =
    documentReview.status === 'present'
      ? (documentReview.reviews.find((r) => r.documentType === 'death_certificate')?.review?.certificateToken ?? null)
      : documentReview.status === 'empty'
        ? null
        : undefined;
  const groundInspection = await assembleGroundInspection(deps, ctx, claimCaseId, currentCertificateToken, reads, notesWithheld);

  // ── (e)/(f) prior comments + recent precedents — `not_available_yet` until Story 6.11 (D6) ───────
  // ⭐ Story 6.27b code review round 2 (D1 B + V1 A) — both transcripts are READ first; a HIDDEN reader's notes are withheld
  // before any decrypt (a withheld note is ⛔ never decrypted): THIS claim's by the peer section's own hide (`undefined` ⇔
  // hidden, incl. a failed hide check — V11), each precedent's by ONE statement over the precedents' claims.
  const priorRead = await readDecisionSection(ctx, 'prior-comments', () => claim.getPriorVerifierDecisions(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId));
  const precedentsRead = await readDecisionSection(ctx, 'recent-precedents', () =>
    claim.getRecentInScopePrecedents(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId),
  );
  const precedentHidden = await readPrecedentClaimsHiddenFromReader(ctx, precedentsRead.status === 'present' ? precedentsRead.precedents : [], reads);
  const priorVerifierComments = await assemblePriorComments(deps, ctx, priorRead, notesWithheld);
  const recentPrecedents = await assembleRecentPrecedents(deps, ctx, precedentsRead, precedentHidden);

  // ── (g) live shepherd (Story 6.12) — the family's named contact, READ-ONLY; grants no adjudication ─
  const shepherd = await assembleShepherd(ctx, claimCaseId, reads);

  // ── (h) nominee name-check status (Story 6.18) — NON-PII; ⛔ no name, ⛔ no note, ⛔ no decrypt ──
  const nomineeNameCheck = await assembleNomineeNameCheckStatus(ctx, claimCaseId, core.claim.deceasedMemberId, reads);

  // ── (j) why the approval waits for the ground inspection (Story 6.26a, GI9) — NON-PII; ⛔ no decrypt; under a
  //    SAVEPOINT, BEFORE the warnings (which stay LAST). ─────────────────────────────────────────────────────────
  const groundInspectionGate = await assembleGroundInspectionGate(ctx, claimCaseId, reads);

  // ── (j′) why the approval waits for the membership check (Story 6.39, DL10) — NON-PII; ⛔ no decrypt; under a SAVEPOINT,
  //    BEFORE the warnings (which stay LAST). ─────────────────────────────────────────────────────────────────────────
  const membershipCheckGate = await assembleMembershipCheckGate(
    ctx,
    claimCaseId,
    ids.memberId(deceasedMemberId),
    core.claim.currentState as string,
    reads,
  );

  // ── (j″) the claim's fraud flag (Story 6.22f, DL4) — NON-PII; ⛔ no decrypt; under a SAVEPOINT, BEFORE the warnings (which stay
  //    LAST). A failed read is `{ available: false }` ⇒ Approve disabled, ⛔ "not flagged". ─────────────────────────────────────
  reads.bump();
  const fraudFlag = (await readFraudFlagHistoryDtos(ctx.client, ctx.db, ctx.log, ids.pariwarId(ctx.pariwarId), [claimCaseId]))(claimCaseId);

  // ── (k) kept apart / the final-approval wait (Story 6.24a, RF10) — NON-PII; ⛔ no decrypt; under a SAVEPOINT, BEFORE
  //    the warnings (which stay LAST). ──────────────────────────────────────────────────────────────────────────────
  const suspicionRefusal = await assembleSuspicionRefusal(ctx, claimCaseId, ids.memberId(deceasedMemberId), reads);

  // ── (l) the other claims for this death (Story 6.28, OP14 (a)) — STAFF-ONLY, NON-PII; ⛔ no decrypt; under a SAVEPOINT,
  //    BEFORE the warnings (which stay LAST). ─────────────────────────────────────────────────────────────────────────
  const otherClaimsForDeath = await assembleOtherClaimsForDeath(ctx, claimCaseId, reads);
  // ── (l′) the AUTHORITATIVE finally-approved-elsewhere signal (Story 6.28, OP14 (b)) — code review chunk 3/4. ───────
  const finallyApprovedElsewhere = await assembleFinallyApprovedElsewhere(ctx, claimCaseId, reads);

  // ── (i) the approval warnings (Story 6.23a, NW8; 6.26b's death-fact kinds) — NON-PII; ⛔ no decrypt. ⚠ LAST (⛔ no
  //    SAVEPOINT). The internal read also hands back the keys and the per-inspection comparisons (⛔ never on the wire). ─
  // ⭐ Story 6.27b (PM25 (c), BD4; BF9) — the section ALREADY knows whether it is hidden from this reader (`undefined` ⇔
  // `hidden`, incl. a hide check that FAILED — the V11 fail-closed trade-off): ⛔ a new read.
  const warningsRead = await readApprovalWarningsSection(ctx, claimCaseId, core.claim.currentState as string, reads, {
    peerHidden: peerMesh === undefined,
  });
  const approvalWarnings = warningsRead.section;

  // ── Story 6.26b (GI10 [b]; `-288` K2; RD18) — each assignment's date comparison and its two warning flags, STITCHED
  //    from the warnings read after both sections exist (⛔ no new read; ⛔ no date, ⛔ no index on the wire). ─────────
  const groundInspectionWithFlags = stitchDeathFactFlags(groundInspection, warningsRead);
  // ── Story 6.27b (PM13's flags; AC8) — each neighbour answer's warning flag, STITCHED the same way (⛔ no new read). ──
  const peerMeshWithFlags = peerMesh === undefined ? undefined : stitchPeerAnswerFlags(peerMesh, warningsRead);

  const packet: VerifierConsolePacket = {
    claimCaseId: ctx.claimCaseId,
    pariwarId: ctx.pariwarId,
    claimState: core.claim.currentState,
    deceasedMemberId,
    identity,
    validity,
    concealment,
    documentReview,
    ...(peerMeshWithFlags !== undefined ? { peerMesh: peerMeshWithFlags } : {}),
    groundInspection: groundInspectionWithFlags,
    priorVerifierComments,
    recentPrecedents,
    shepherd,
    nomineeNameCheck,
    groundInspectionGate,
    membershipCheckGate,
    fraudFlag,
    suspicionRefusal,
    otherClaimsForDeath,
    finallyApprovedElsewhere,
    approvalWarnings,
  };
  return { packet, readCount: reads.count };
}

/**
 * (h) The nominee NAME-CHECK STATUS (Story 6.18, AC4/AC8). THREE bounded reads, ⛔ no decryption.
 *
 * ⛔⛔ IT RETURNS FLAGS, NEVER NAMES. `accountsComplete` answers `-226` cl.7; `currentAndPassing` is
 * the AC4 approval precondition; `differenceReasons` are the codes the District Admin THEMSELVES
 * recorded (cl.5's highlight). A name reaching this section would put a living nominee's Tier-1
 * plaintext into every console load, which is precisely what the separate key exists to prevent.
 *
 * Fail-soft like its neighbours: a transient throw degrades to "cannot approve yet" rather than
 * failing the whole packet — the conservative direction, since the gate is re-checked in the
 * domain under the claim lock anyway and a false "cannot approve" is recoverable while a false
 * "can approve" would offer a control the write path would then refuse.
 *
 * ⚠⚠ BUT IT SAYS SO, WHICH IT DID NOT (code review 2026-09-20). The `catch` returned
 * `accountsComplete: false`, and the console renders that as *"bank details missing"* — so a DB
 * blip, a bug or an aborted transaction told the District Admin that `-226` cl.7 had not been met
 * and sent them to chase a family for documents already on file. `available: false` is now the
 * distinct third answer, exactly as the sibling sections carry `unavailable`.
 */
async function assembleNomineeNameCheckStatus(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  deceasedMemberId: ids.MemberId,
  reads: ReadCounter,
): Promise<NomineeNameCheckStatus> {
  try {
    reads.bump();
    const accounts = await claim.getClaimNomineeBankAccountsCiphertext(
      ctx.db,
      ids.pariwarId(ctx.pariwarId),
      claimCaseId,
    );
    reads.bump();
    const check = await claim.getLatestNomineeNameCheck(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId);

    if (!check) {
      return {
        available: true,
        accountsComplete: accounts.length === 2,
        currentAndPassing: false,
        differenceReasons: [],
      };
    }
    // ⭐ Story 6.20 (AC5, site D) — the token of the declaration IN FORCE AT THE DEATH (the District
    // Admin's determination), ⛔ not of the current `member_nominees` rows — ⛔ never from a name.
    // ⚠ COUNTED, and READ-FOR-READ: `getEffectiveNomineeDeclaration` is ONE statement, replacing the
    // one `getMemberNomineeDeclarationRefs` read this line made before, so the ceiling does ⛔ not move
    // for this site (T7). This read used to run un-bumped whenever a check existed, so the console's
    // own ceiling under-reported by exactly one on the path that matters — and the read-budget
    // doc-block says in as many words that the counter *"cannot be silently fixed by excluding a
    // newly-added read"*.
    reads.bump();
    const effective = await claim.getEffectiveNomineeDeclaration(
      ctx.db,
      ids.pariwarId(ctx.pariwarId),
      claimCaseId,
    );
    if (effective.deceasedMemberId !== deceasedMemberId) {
      throw new Error('verifier-console: effective declaration belongs to a different deceased member');
    }
    const current = claim.isNomineeNameCheckCurrent(
      check,
      accounts.map((a) => ({ accountRank: a.accountRank, updatedAt: a.updatedAt })),
      effective.token,
    );
    const passing = claim.nomineeNameCheckPasses(check);
    return {
      available: true,
      accountsComplete: accounts.length === 2,
      currentAndPassing: current && passing,
      // ⭐ CURRENT **AND** PASSING — AC8's own words, and the second half was missing (code review
      // 2026-09-20). Currency alone let a MIXED check (`[clerical_difference, does_not_match]`)
      // display *"Approved with a name difference"* on a claim that is under correction and
      // ⛔ cannot be approved at all. A stale check is excluded for the original reason: its
      // difference describes accounts that have since been corrected.
      differenceReasons:
        current && passing
          ? (claim.nomineeNameCheckClericalReasons(check) as NomineeNameCheckStatus['differenceReasons'])
          : [],
    };
  } catch (err) {
    ctx.log?.warn(
      // ⚠ THE CLASS NAME ONLY. Logging the whole `err` on a path that has just been reading bank
      // and nominee rows risks carrying a row fragment into the logs (Trap 4).
      { err: err instanceof Error ? err.name : 'unknown', claimCaseId: ctx.claimCaseId },
      'verifier-console: nominee name-check status unavailable; reporting unavailable and failing closed to cannot-approve',
    );
    // ⛔ `accountsComplete: false` here would be a LIE that reads as "-226 cl.7 is unmet".
    return { available: false, accountsComplete: false, currentAndPassing: false, differenceReasons: [] };
  }
}

/** The `claim.approve` key (D-B) — NW14's route gate, judged here for `viewerCanRecordLateReason`. */
const CLAIM_APPROVE_KEY = 'claim.approve';

/**
 * (i) The nominee-change WARNINGS (Story 6.23a, NW8; `-261` D1, `-262` FQ8 A, `-264` FQ12, `-277` Q3 B). ONE counted
 * read, ⛔ no decrypt, ⛔ no name, ⛔ no date of death or of a version.
 *   · `uncoveredSinceApproval` — current keys ⛔ covered by the District Admin's record (0 unless the live decision is
 *     an approval);
 *   · `reviseBlocked` — NW7's predicate with its reason, so the strip REPLACES its revise control with words;
 *   · `viewerCanRecordLateReason` — the `viewer.canReview` shape (6.21a D10): `claim.approve` at the district AND
 *     NW14's WHOLE refusal predicate passes for THIS viewer (`-279` A1, A12) — the console ⛔ never offers a panel that
 *     would 409;
 *   · `lateKeysUncoveredForViewer` — the late keys ⛔ covered by THIS viewer's own District Admin rows.
 * Fail-soft like `nomineeNameCheck`: a throw ⇒ `available: false` (Approve disabled with its own words — ⛔ never
 * "no warnings" on an unknown).
 * ⭐ EXPORTED for Trap 10's EXACT test only (the section books ONE read and issues ONE statement); the route reaches it
 * through `assembleVerifierConsole`.
 */
export async function assembleApprovalWarnings(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  claimState: string,
  reads: { bump(): void },
  /** Story 6.27b — `peerHidden`: the neighbours' section is hidden from this reader (their own ground visit pending).
   *  REQUIRED (code review round 2 S13) — a default of "not hidden" was the one fail-OPEN default on the hide path. */
  opts: { readonly peerHidden: boolean },
): Promise<ApprovalWarningsStatus> {
  return (await readApprovalWarningsSection(ctx, claimCaseId, claimState, reads, opts)).section;
}

/** Story 6.26b (RD18) — the warnings section AND what the console's per-assignment flags are stitched from: the keys and
 *  each completed inspection's date comparison. Both `null` when the read failed (⛔ never "no warning"). ⛔ On the wire:
 *  the section's strict shape carries neither. */
interface ApprovalWarningsRead {
  readonly section: ApprovalWarningsStatus;
  readonly keys: readonly string[] | null;
  readonly inspectionComparisons: ReadonlyMap<string, claim.DeathDateComparison> | null;
  /** Story 6.27b — each LIVE warning-question answer the read saw (lower-case `answer_id` → carries a key). */
  readonly peerAnswerFlags: ReadonlyMap<string, boolean> | null;
}

/** The ONE counted read behind `assembleApprovalWarnings` (its signature, read count and failure shape unchanged). */
async function readApprovalWarningsSection(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  claimState: string,
  reads: { bump(): void },
  opts: { readonly peerHidden: boolean },
): Promise<ApprovalWarningsRead> {
  // ⭐ Story 6.27b (BD4) — the hidden reader's own visit is pending: the strip shows ONE neutral block (both paths).
  const ownVisitPending = opts.peerHidden;
  try {
    reads.bump();
    const full = await claim.readClaimApprovalWarnings(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId);
    // ⭐ Story 6.27b (PM25 (c); BF10) — for a HIDDEN reader the two neighbour kinds are filtered out of EVERY displayed
    // field computed from the keys (`kinds`, the counts, `viewerCanRecordLateReason`) — a count of 1 with ⛔ kind line would
    // itself say "a neighbour said something". ⭐ `reviseBlocked` stays on the UNFILTERED read (BF19 (b) — the console
    // ⛔ never offers a revise the server refuses) — for every reader who is ⛔ hidden. ⚠ AMENDED (code review round 2
    // D2 A / S19): for a HIDDEN reader it is `null` — BD4 already refuses their revise of an approval and the neutral block
    // replaces the control, so BF19 (b)'s reason does ⛔ not reach them, and the unfiltered value told them a key exists.
    const w = ownVisitPending ? claim.withoutPeerWarnings(full) : full;
    const approved = full.liveDecision?.outcome === 'approved';
    const reviseBlocked: ApprovalWarningsStatus['reviseBlocked'] = ownVisitPending || !approved
      ? null
      : full.coverage.records.length > 0 || full.kinds.length > 0
        ? 'warning_approval_final'
        : full.postDeath === 'awaiting_determination'
          ? 'warnings_not_current'
          : null;
    const canApprove = rbac.hasPermission(
      ctx.grants,
      CLAIM_APPROVE_KEY,
      { dimension: 'district', value: ctx.district, pariwarId: ctx.pariwarId },
      ctx.geoResolver ? { resolver: ctx.geoResolver } : undefined,
    );
    const viewerCanRecordLateReason =
      !ownVisitPending && // BD4 refuses a hidden actor's late reason — ⛔ offer the panel
      canApprove &&
      approved &&
      (claim.LATE_WARNING_REASON_RECORDABLE_STATES as readonly string[]).includes(claimState) &&
      w.postDeath === 'evaluated' &&
      !claim.lateWarningNothingUncoveredFor(w, ctx.actorId);
    const section: ApprovalWarningsStatus = {
      available: true,
      kinds: [...w.kinds],
      postDeath: w.postDeath,
      uncoveredSinceApproval: claim.uncoveredKeys(w).length,
      reviseBlocked,
      viewerCanRecordLateReason,
      lateKeysUncoveredForViewer: approved ? claim.lateKeysUncoveredFor(w, ctx.actorId).length : 0,
      reasonOptions: w.reasonOptions.map((o) => ({
        code: o.code,
        reasonId: o.reasonId,
        label: o.label,
        whenToUse: o.whenToUse,
        addedByDisplay: o.addedByDisplay,
        addedAt: o.addedAt?.toISOString() ?? null,
        replacesLabel: o.replacesLabel,
      })),
      ownVisitPending,
    };
    // The stitches read the UNFILTERED read: a hidden reader gets ⛔ peer section to stitch, and the inspection flags
    // carry ⛔ neighbour key.
    return { section, keys: full.keys, inspectionComparisons: full.inspectionComparisons, peerAnswerFlags: full.peerAnswerFlags };
  } catch (err) {
    ctx.log?.warn(
      { err: err instanceof Error ? err.name : 'unknown', claimCaseId: ctx.claimCaseId },
      'verifier-console: approval warnings unavailable; failing closed to cannot-approve',
    );
    const section: ApprovalWarningsStatus = {
      available: false,
      kinds: [],
      postDeath: 'awaiting_determination',
      uncoveredSinceApproval: 0,
      // Fail closed like `available` — ⛔ never `null` ("not blocked"), or the revise control would show as
      // normal and then 409 on submit instead of telling the District Admin upfront. `'unavailable'` is a
      // console-only preview state (no matching `DecisionNotRevisableReason` — the read simply didn't run). S19 — a
      // HIDDEN reader's is `null` on both paths (their neutral block replaces the revise control either way).
      reviseBlocked: ownVisitPending ? null : 'unavailable',
      viewerCanRecordLateReason: false,
      lateKeysUncoveredForViewer: 0,
      reasonOptions: [],
      ownVisitPending,
    };
    return { section, keys: null, inspectionComparisons: null, peerAnswerFlags: null };
  }
}

/** A ground-inspection section before Story 6.26b's per-assignment flags are stitched on (RD18). */
type UnstitchedGroundInspectionItem = Omit<
  Extract<GroundInspectionSection, { status: 'present' }>['assignments'][number],
  'dateComparison' | 'dateDiffersWarning' | 'originalMismatchWarning'
>;
type UnstitchedGroundInspectionSection =
  | (Omit<Extract<GroundInspectionSection, { status: 'present' }>, 'assignments'> & {
      assignments: UnstitchedGroundInspectionItem[];
    })
  | Exclude<GroundInspectionSection, { status: 'present' }>;

/**
 * ⭐ Story 6.26b (GI10 [b]; `-288` K2, `-289` L3/L4; RD18; invariant 5, Trap 11) — each assignment's DATE COMPARISON and
 * its two WARNING FLAGS, from the warnings read (the ONE `deathDateComparison`, the ONE key derivation):
 *   · `false` wherever the ASSIGNMENT SECTION ALONE rules a key out — both flags on an un-completed row (whose
 *     comparison is `not_compared`); `originalMismatchWarning` on an inherited row (its compared upload is another
 *     claim's) or a verdict ⛔ `does_not_match` — judged ⛔ from the warnings result;
 *   · otherwise, on a SUCCESSFUL read, from the comparison and the keys — and `null` for a completed row the read did ⛔
 *     see (two READ COMMITTED statements: a row can appear between them — an unknown, ⛔ never "nothing");
 *   · on a FAILED read, `null` ("could not be checked just now") for every flag and comparison the section does ⛔ rule out.
 */
export function stitchDeathFactFlags(
  section: UnstitchedGroundInspectionSection,
  read: Pick<ApprovalWarningsRead, 'keys' | 'inspectionComparisons'>,
): GroundInspectionSection {
  if (section.status !== 'present') return section;
  const keys = read.keys === null ? null : new Set(read.keys);
  return {
    ...section,
    assignments: section.assignments.map((a) => {
      if (a.status !== 'completed') {
        return { ...a, dateComparison: 'not_compared' as const, dateDiffersWarning: false, originalMismatchWarning: false };
      }
      const mismatchRuledOut = a.inherited || a.originalCertificateVerdict !== 'does_not_match';
      const comparison = read.inspectionComparisons?.get(a.groundInspectionId.toLowerCase());
      if (keys === null || comparison === undefined) {
        return { ...a, dateComparison: null, dateDiffersWarning: null, originalMismatchWarning: mismatchRuledOut ? false : null };
      }
      return {
        ...a,
        dateComparison: comparison,
        dateDiffersWarning:
          comparison === 'differs' && keys.has(claim.approvalWarningKey('inspection_death_date_differs', a.groundInspectionId)),
        originalMismatchWarning:
          !mismatchRuledOut && keys.has(claim.approvalWarningKey('original_certificate_mismatch', a.groundInspectionId)),
      };
    }),
  };
}

/**
 * (g) The live-shepherd section (Story 6.12, AC6) — the family's named human contact. Isolated + fail-soft
 * (a transient throw ⇒ `unavailable`, request still 200; NEVER converted to `empty`). Surfaces the display
 * + role + actor id ONLY — NEVER the shepherd's phone/WhatsApp on this admin console (AC8). READ-ONLY:
 * being shown here grants the shepherd no console access / no claim.approve (AC6).
 */
async function assembleShepherd(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  reads: ReadCounter,
): Promise<ShepherdSection> {
  try {
    reads.bump();
    const live = await claim.getLiveShepherd(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId);
    if (!live) return { status: 'empty' }; // no live shepherd yet (pre-verification_in_progress)
    return {
      status: 'present',
      shepherdActorId: live.shepherdActorId,
      shepherdDisplay: live.displayName,
      roleLabel: claim.SHEPHERD_ROLE_LABEL,
    };
  } catch (err) {
    ctx.log?.warn({ err, claimCaseId: ctx.claimCaseId }, 'verifier-console: shepherd section unavailable');
    return { status: 'unavailable' };
  }
}

async function assembleValidity(
  deps: AppDeps,
  ctx: VerifierConsoleContext,
  deceasedMemberId: string,
  reads: ReadCounter,
): Promise<ValiditySection> {
  try {
    const validityDeps: ValidityServiceDeps = {
      db: ctx.db,
      keyedStore: idempotency.createKeyedStore(deps.servicePool),
      servicePool: deps.servicePool,
      traceId: ctx.traceId,
    };
    // The caller's locator is the deceased's DISTRICT (the route already authorized the actor there);
    // a district-scoped grant covers it (exact node), and the service redacts State-Trustee-only fields
    // for a narrower caller (so a district verifier gets the redacted payload — the correct posture).
    const caller: ValidityCaller = {
      actorId: ctx.actorId,
      grants: ctx.grants,
      resource: { dimension: 'district', value: ctx.district, pariwarId: ctx.pariwarId },
      isSelf: false,
    };
    reads.bump();
    const payload = await getValidityCached(
      validityDeps,
      { pariwarId: ids.pariwarId(ctx.pariwarId), memberId: ids.memberId(deceasedMemberId) },
      { caller },
    );
    return { status: 'present', payload: payload as unknown as MemberValidityPayloadDto };
  } catch (err) {
    ctx.log?.warn({ err, claimCaseId: ctx.claimCaseId }, 'verifier-console: validity read unavailable');
    return { status: 'unavailable' };
  }
}

async function assembleDocumentReview(
  deps: AppDeps,
  ctx: VerifierConsoleContext,
  core: NonNullable<Awaited<ReturnType<typeof claim.getClaimDocumentReview>>>,
  memberRecord: { name: string | null; dateOfBirth: string | null } | null,
  reads: ReadCounter,
): Promise<DocumentReviewSection> {
  try {
    if (core.documents.length === 0) return { status: 'empty' };
    // ⭐ Story 6.21a (D10) — the death certificate's review, ONE counted read, ⛔ no decrypt. `viewer.canReview`
    // is judged SERVER-SIDE at the deceased's district against the actor's grants (the admin session carries
    // only national grants, so the client cannot tell a verifier from a District Admin — 6.20's lesson).
    let certificateReview: VerifierReviewItem['review'];
    if (core.documents.some((d) => d.documentType === 'death_certificate')) {
      reads.bump();
      const pariwarId = ids.pariwarId(ctx.pariwarId);
      const claimCaseId = ids.claimId(ctx.claimCaseId);
      const snap = await claim.readDeathCertificateSnapshot(ctx.db, pariwarId, claimCaseId);
      const status = claim.deathCertificateStatus(snap);
      const current = snap.currentReview;
      // D7 review fix — the console's OWN approve gate needs `determination_stale` too, ⛔ not only after a
      // 409: conditional on `accepted` (the ONE status this predicate ever answers `true` for).
      if (status === 'accepted') reads.bump();
      const determinationStale =
        status === 'accepted' ? await claim.isDeathCertificateDeterminationStale(ctx.db, pariwarId, claimCaseId, snap) : false;
      certificateReview = {
        // `missing` is carried THROUGH (`2026-09-26-245` §3): a legacy row has no token and can never be
        // reviewed, so the console must ⛔ not tell the District Admin to "review" it — the gate says
        // `no_certificate` for it, and so does the console.
        status:
          status === 'accepted' ? 'accepted' : status === 'rejected' ? 'rejected' : status === 'missing' ? 'missing' : 'not_reviewed',
        rejectionReason: current?.rejectionReason ?? null,
        // Story 6.26b (GI8; RD30) — from the SAME snapshot (⛔ no new read).
        registerCheck: current?.registerCheck ?? null,
        decidedByDisplay: current?.decidedByDisplay ?? null,
        decidedAt: current?.decidedAt.toISOString() ?? null,
        liveReviewId: snap.liveReview?.reviewId ?? null,
        certificateToken: snap.currentUploadId ?? null,
        determinationStale,
        viewer: {
          // The key AND the review window: outside it every submit is 409 `not_reviewable`, so the control is
          // ⛔ not offered (the same "never offer a control that would 409" rule as the verifier split).
          canReview:
            claim.isInDeathCertificateReviewWindow(core.claim.currentState as string) &&
            rbac.hasPermission(
              ctx.grants,
              DEATH_CERTIFICATE_REVIEW_KEY,
              { dimension: 'district', value: ctx.district, pariwarId: ctx.pariwarId },
              ctx.geoResolver ? { resolver: ctx.geoResolver } : undefined,
            ),
        },
      };
    }
    const reviews: VerifierReviewItem[] = await Promise.all(
      core.documents.map(async (d): Promise<VerifierReviewItem> => {
        const dec = (ct: string | null, what: string) =>
          ct == null ? Promise.resolve(null) : safeDecrypt(() => decryptClaimDocumentField(ct, ctx.pariwarId, deps.encryption), ctx, what);
        return {
          documentType: d.documentType,
          parityOutcome: d.parityOutcome,
          verifierReviewRequired: d.verifierReviewRequired,
          ocrConfidence: d.ocrConfidence,
          parityFlags: (d.parityFlags ?? {}) as Record<string, string>,
          extracted: {
            deceasedName: await dec(d.deceasedNameCiphertext, 'doc.deceasedName'),
            dateOfBirth: await dec(d.dobCiphertext, 'doc.dob'),
            dateOfDeath: await dec(d.dateOfDeathCiphertext, 'doc.dateOfDeath'),
            issuingAuthority: await dec(d.issuingAuthorityCiphertext, 'doc.issuingAuthority'),
            certificateNumber: await dec(d.certificateNumberCiphertext, 'doc.certificateNumber'),
          },
          memberRecord,
          preview: {
            signedUrl: await deps.claimDocumentStorage.signedReadUrl(d.storageObjectKey, SIGNED_URL_TTL_SECONDS),
            contentType: d.contentType,
            filename: d.documentType,
          },
          ...(d.documentType === 'death_certificate' && certificateReview ? { review: certificateReview } : {}),
        };
      }),
    );
    return { status: 'present', reviews };
  } catch (err) {
    ctx.log?.warn({ err, claimCaseId: ctx.claimCaseId }, 'verifier-console: document-review section unavailable');
    return { status: 'unavailable' };
  }
}

/** (c) the peer-mesh section — ⭐ EXPORTED for Story 6.27a's exact-read and inspector tests (the 6.28 precedent).
 *  ⭐ Story 6.27b (BF20) — the wire mapping and the `unavailable` catch live in ONE shared function beside the assembler
 *  (`assemblePeerMeshSection`), which PM24's approvers' read calls too; the section is returned UNSTITCHED (the console
 *  stitches the warning flags after its warnings read). */
export async function assemblePeerMesh(
  deps: AppDeps,
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  reads: { bump(): void },
  memberName: string,
  /** Code review round 2 (X2) — told WHY the section is hidden (the console words its withheld staff notes by it). */
  onHidden?: (cause: NoteWithheldReason) => void,
): Promise<UnstitchedPeerMeshSection | undefined> {
  // ⭐ Story 6.27a — ONE actor-aware builder (`assemblePeerSection`, second-pass review S13): the PM25 (c) hide FIRST and
  // fail CLOSED, then the selection / pings / responses / answers / contacts. EVERY read runs under its own raw SAVEPOINT
  // (review S14 — the `client` rule above), so a failed read degrades THIS section and ⛔ never aborts the scope tx under
  // the later sections; a hide check that cannot run is `hidden` (an `unavailable` section would show the inspector a title).
  return assemblePeerMeshSection(
    () =>
      assemblePeerSection(
        deps.encryption,
        {
          db: ctx.db,
          pariwarId: ctx.pariwarId,
          claimCaseId: ctx.claimCaseId,
          actorId: ctx.actorId,
          callbackViewer: ctx.callbackViewer,
          ...(ctx.log ? { log: ctx.log } : {}),
          // REQUIRED on the context; the route emits the audit lines only once its packet is built (review S17).
          onCallbackMobileShown: ctx.onCallbackMobileShown,
          ...(ctx.onSensitiveAnswerCounts ? { onSensitiveAnswerCounts: ctx.onSensitiveAnswerCounts } : {}),
          run: (label, read) => underSavepoint(ctx.client, `console_${label}`, read),
        },
        () => reads.bump(),
        memberName,
      ).then((section) => {
        if (section.kind === 'hidden') onHidden?.(section.cause);
        return section;
      }),
    { claimCaseId: String(claimCaseId), ...(ctx.log ? { log: ctx.log } : {}) },
  );
}

/**
 * (j) WHY THE APPROVAL WAITS for the ground inspection — Story 6.26a (GI9; `-263` Consequence 1). ONE counted read
 * (`readGroundInspectionApprovalFacts`) and the gate's OWN pure predicate (`groundInspectionApprovalState`) — so the
 * console and `assertGroundInspectionCompleteForApproval` can ⛔ never disagree. Under a raw SAVEPOINT: a SQL failure
 * rolls back ONLY this read and fails CLOSED (`available: false` — Approve disabled with "could not be checked" words,
 * ⛔ never "complete"; 6.18's rule). ⭐ EXPORTED for AC9's exact tests; the route reaches it through
 * `assembleVerifierConsole`.
 */
export async function assembleGroundInspectionGate(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  reads: { bump(): void },
): Promise<GroundInspectionGateStatus> {
  try {
    reads.bump();
    const facts = await underSavepoint(ctx.client, 'console_ground_inspection_gate', () =>
      claim.readGroundInspectionApprovalFacts(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId),
    );
    const state = claim.groundInspectionApprovalState(facts);
    return { available: true, complete: state.complete, waitReason: state.waitReason };
  } catch (err) {
    ctx.log?.warn(
      { err: err instanceof Error ? err.name : 'unknown', claimCaseId: ctx.claimCaseId },
      'verifier-console: ground-inspection gate unavailable; failing closed to cannot-approve',
    );
    return { available: false, complete: false, waitReason: null };
  }
}

/**
 * (j′) WHY THE APPROVAL WAITS for the membership check — Story 6.39 (DL10; `2026-10-31-424` Q1 (a) C, `-430` Q1 B). THREE
 * counted reads through the gate's OWN state function (`membershipCheckApprovalState`) — so the console and
 * `assertMembershipCheckedForApproval` can ⛔ never disagree. Under a raw SAVEPOINT: a SQL failure rolls back ONLY this
 * read and fails CLOSED (`available: false` — Approve disabled with "could not be checked" words, ⛔ never "passed").
 * `viewer.canCheckMembership` is judged SERVER-SIDE, as `viewer.canReview` is (6.21a D10): the claim is in the check's
 * window AND the actor holds `claim.check_membership` at the deceased's district — outside the window every submit is 409
 * `membership_check.window_closed`, so the control is ⛔ offered. ⭐ EXPORTED for its exact tests.
 */
export async function assembleMembershipCheckGate(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  deceasedMemberId: ids.MemberId,
  claimState: string,
  reads: { bump(): void },
): Promise<MembershipCheckGateStatus> {
  const viewer = {
    canCheckMembership:
      claim.isInMembershipCheckWindow(claimState) &&
      rbac.hasPermission(
        ctx.grants,
        MEMBERSHIP_CHECK_KEY,
        { dimension: 'district', value: ctx.district, pariwarId: ctx.pariwarId },
        ctx.geoResolver ? { resolver: ctx.geoResolver } : undefined,
      ),
  };
  try {
    reads.bump();
    reads.bump();
    reads.bump();
    const state = await underSavepoint(ctx.client, 'console_membership_check_gate', () =>
      claim.membershipCheckApprovalState(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId, deceasedMemberId),
    );
    return state.passed
      ? { available: true, passed: true, reason: null, viewer }
      : { available: true, passed: false, reason: state.reason, viewer };
  } catch (err) {
    ctx.log?.warn(
      { err: err instanceof Error ? err.name : 'unknown', claimCaseId: ctx.claimCaseId },
      'verifier-console: membership-check gate unavailable; failing closed to cannot-approve',
    );
    return { available: false, passed: false, reason: null, viewer };
  }
}

/**
 * (k) KEPT APART and THE FINAL-APPROVAL WAIT — Story 6.24a (RF10). ONE counted read (`readStandingSuspicionRefusals`) and
 * the gate's OWN pure helper (`suspicionAppealWaitState`) — so the console and the final approvers' 409 can ⛔ never
 * disagree. The other claim by its SHORT REFERENCE only (⛔ no name, ⛔ no note). Under a raw SAVEPOINT: a SQL failure
 * rolls back ONLY this read and says "could not be checked just now" (`available: false`) — ⛔ never silence (6.18's
 * fail-closed rule). ⭐ EXPORTED for its exact tests; the route reaches it through `assembleVerifierConsole`.
 */
export async function assembleSuspicionRefusal(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  deceasedMemberId: ids.MemberId,
  reads: { bump(): void },
): Promise<SuspicionRefusalSection> {
  try {
    reads.bump();
    const rows = await underSavepoint(ctx.client, 'console_suspicion_refusal', () =>
      claim.readStandingSuspicionRefusals(ctx.db, ids.pariwarId(ctx.pariwarId), deceasedMemberId),
    );
    const wait = claim.suspicionAppealWaitState(rows, claimCaseId);
    return {
      available: true,
      keptApartFrom: claim.otherStandingSuspicionRefusals(rows, claimCaseId).map((r) => ({
        reference: claim.claimShortReference(r.claimCaseId),
        appeal: r.appeal,
        appealUntil: r.appealUntil,
      })),
      finalApprovalWaits: wait.waits ? wait.reason : null,
    };
  } catch (err) {
    ctx.log?.warn(
      { err: err instanceof Error ? err.name : 'unknown', claimCaseId: ctx.claimCaseId },
      'verifier-console: suspicion-refusal section unavailable; saying "could not be checked"',
    );
    return { available: false, keptApartFrom: [], finalApprovalWaits: null };
  }
}

/**
 * (l) THE OTHER CLAIMS FOR THIS DEATH — Story 6.28 (OP14 (a)). ONE counted read (`readOtherClaimsForDeath`); each claim
 * by its SHORT REFERENCE only (⛔ no name, ⛔ no note, ⛔ no date value). Under a raw SAVEPOINT: a SQL failure rolls back
 * ONLY this read and says "could not be checked just now" (`available: false`) — ⛔ never silence. ⭐ EXPORTED for its
 * exact tests; the route reaches it through `assembleVerifierConsole`.
 */
export async function assembleOtherClaimsForDeath(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  reads: { bump(): void },
): Promise<OtherClaimsForDeathSection> {
  try {
    reads.bump();
    const out = await underSavepoint(ctx.client, 'console_other_claims_for_death', () =>
      claim.readOtherClaimsForDeath(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId),
    );
    return {
      available: true,
      total: out.total,
      claims: out.claims.map((c) => ({
        reference: claim.claimShortReference(c.claimCaseId),
        stage: c.stage,
        filedAt: c.filedAt.toISOString(),
        channels: c.intakeChannels.filter((ch): ch is 'member_app' | 'helpline' | 'trustee_initiated' =>
          ch === 'member_app' || ch === 'helpline' || ch === 'trustee_initiated',
        ),
        deathDate: c.deathDate,
      })),
    };
  } catch (err) {
    ctx.log?.warn(
      { err: err instanceof Error ? err.name : 'unknown', claimCaseId: ctx.claimCaseId },
      'verifier-console: other-claims-for-death section unavailable; saying "could not be checked"',
    );
    return { available: false, total: 0, claims: [] };
  }
}

/**
 * ⭐ Story 6.28 (OP14 (b), code review chunk 3/4) — the AUTHORITATIVE (uncapped) "another claim of this death is
 * finally approved" signal, the SAME check every other approval surface's `finally_approved_elsewhere` field uses
 * (`readFinallyApprovedElsewhereBulk`). `otherClaimsForDeath` above is informational-only and capped at 20 —
 * deriving the finally-approved banner from it would miss a death with more than 20 other claims. Decision SUPPORT
 * only — OP2's gate is the control — so a failed read degrades to `null`, never 500s the console.
 */
export async function assembleFinallyApprovedElsewhere(
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  reads: { bump(): void },
): Promise<FinallyApprovedElsewhere | null> {
  try {
    reads.bump();
    const map = await underSavepoint(ctx.client, 'console_finally_approved_elsewhere', () =>
      claim.readFinallyApprovedElsewhereBulk(ctx.db, ids.pariwarId(ctx.pariwarId), [claimCaseId]),
    );
    const hit = map.get(claimCaseId.toLowerCase()) ?? null;
    return hit === null ? null : { claim_reference: claim.claimShortReference(hit.claimCaseId), stage: hit.stage };
  } catch (err) {
    ctx.log?.warn(
      { err: err instanceof Error ? err.name : 'unknown', claimCaseId: ctx.claimCaseId },
      'verifier-console: finally-approved-elsewhere unavailable; saying "none" (OP2 is the control)',
    );
    return null;
  }
}

async function assembleGroundInspection(
  deps: AppDeps,
  ctx: VerifierConsoleContext,
  claimCaseId: ids.ClaimId,
  /** The claim's CURRENT certificate upload (from the document-review section); `null` = none; `undefined` = unknown. */
  currentUploadId: string | null | undefined,
  reads: ReadCounter,
  /**
   * ⭐ Code review round 2 (X6 / X2 / Y8 / Y3; AC7 X1 A) — the reason the visit NOTES and photo CAPTIONS are withheld from
   * this reader (`null` ⇔ ⛔ withheld) — unless the reader is the note's / caption's RECORDED author (migration 0159;
   * `isSameActorId`); a pre-0159 row (⛔ author) stays withheld, inherited rows included (fail CLOSED). The flag is set on
   * EVERY row / photo of a hidden reader they did ⛔ author, note or ⛔ note (Y3 — presence ⛔ signals). ⛔ Never decrypted.
   * ⭐ Story 6.27e (6.27b Y2 A superseded for the briefing by Trustee-ratified `2026-11-27-521` C; `2026-11-29-530` VB1 (C)
   * with the status conjunct) — a visit NOTE goes through `visitNoteWithheld`, the ground-inspection detail's ONE rule: the
   * row's inspector also reads the note written AS the briefing while the row is `scheduled` (own AND inherited rows go
   * through it — an inherited row is `completed`, so its briefing stays withheld). Captions keep `withheldUnlessAuthor`.
   */
  notesWithheld: NoteWithheldReason | null,
): Promise<UnstitchedGroundInspectionSection> {
  try {
    reads.bump();
    const own = await claim.getClaimGroundInspection(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId);
    let inherited: typeof own = [];
    let inheritedFrom: { claimCaseId: string } | undefined;
    // ⭐ Story 6.26a (GI10; Fact 3) — the inheritance is read whenever this claim has ⛔ no OWN completed FULL visit
    // (⛔ not "no assignment at all"): once the refile gets its OWN certificate check, the inherited visit must stay
    // in view beside it, labelled — it is still what makes the claim VISITED (GI2).
    const ownVisited = own.some(
      (r) => r.inspection.status === 'completed' && r.inspection.inspectionStage !== 'certificate_check',
    );
    if (!ownVisited) {
      // ⭐ Story 6.20 (AC13) — the true nominee's refile INHERITS the `-239`-refused claim's COMPLETED
      // inspection. Derived here, ⛔ never stored. ⚠ COUNTED (two reads, only on this path).
      reads.bump();
      const source = await claim.getInheritedGroundInspectionSource(ctx.db, ids.pariwarId(ctx.pariwarId), claimCaseId);
      if (source !== null) {
        reads.bump();
        inherited = (await claim.getClaimGroundInspection(ctx.db, ids.pariwarId(ctx.pariwarId), source)).filter(
          (r) => r.inspection.status === 'completed',
        );
        if (inherited.length > 0) inheritedFrom = { claimCaseId: source };
      }
    }
    if (own.length === 0 && inherited.length === 0) return { status: 'empty' }; // AC5 absence-is-a-signal


    const decryptFact = async (ct: string | null, what: string): Promise<{ value: string | null; unreadable: boolean }> => {
      if (ct == null) return { value: null, unreadable: false };
      const value = await safeDecrypt(() => decryptGroundInspectionField(ct, ctx.pariwarId, deps.encryption), ctx, what);
      return { value, unreadable: value === null };
    };

    const toItem = async (r: (typeof own)[number], isInherited: boolean) => {
      const photos = await Promise.all(
        r.photos.map(async (p) => ({
          photoId: p.photoId,
          contentType: p.contentType,
          byteSize: p.byteSize,
          caption:
            p.captionCiphertext == null || withheldUnlessAuthor(notesWithheld, p.uploadedByActorId, ctx.actorId) !== null
              ? null
              : await safeDecrypt(() => decryptGroundInspectionField(p.captionCiphertext!, ctx.pariwarId, deps.encryption), ctx, 'inspection.caption'),
          captionWithheld: withheldUnlessAuthor(notesWithheld, p.uploadedByActorId, ctx.actorId),
          signedUrl: await deps.claimDocumentStorage.signedReadUrl(p.storageObjectKey, SIGNED_URL_TTL_SECONDS),
          photoKind: p.photoKind,
        })),
      );
      const compared = r.inspection.comparedCertificateUploadId;
      const deathDate = await decryptFact(r.inspection.deathDateCiphertext, 'inspection.death_date');
      const deathTime = await decryptFact(r.inspection.deathTimeCiphertext, 'inspection.death_time');
      return {
        groundInspectionId: r.inspection.groundInspectionId,
        district: r.inspection.district,
        inspectionStage: r.inspection.inspectionStage,
        inspectionSiteType: r.inspection.inspectionSiteType,
        inspectorActorId: r.inspection.inspectorActorId,
        scheduledAt: r.inspection.scheduledAt.toISOString(),
        status: r.inspection.status,
        refusalReason: r.inspection.refusalReason,
        completedAt: r.inspection.completedAt ? r.inspection.completedAt.toISOString() : null,
        notes:
          r.inspection.notesCiphertext == null || visitNoteWithheld(notesWithheld, r.inspection, ctx.actorId) !== null
            ? null
            : await safeDecrypt(() => decryptGroundInspectionField(r.inspection.notesCiphertext!, ctx.pariwarId, deps.encryption), ctx, 'inspection.notes'),
        notesWithheld: visitNoteWithheld(notesWithheld, r.inspection, ctx.actorId),
        structuredFindings: r.inspection.structuredFindings ?? null,
        photos,
        originalCertificateVerdict: r.inspection.originalCertificateVerdict,
        // "Compared with the CURRENT certificate, or an earlier one" (GI10). An inherited inspection compared ANOTHER
        // claim's certificate ⇒ always `earlier`; an unknown current upload ⇒ `unknown` (⛔ never a guess).
        comparedAgainst:
          compared === null
            ? null
            : isInherited
              ? ('earlier' as const)
              : currentUploadId === undefined
                ? ('unknown' as const)
                : currentUploadId !== null && compared.toLowerCase() === currentUploadId.toLowerCase()
                  ? ('current' as const)
                  : ('earlier' as const),
        deathDateSource: r.inspection.deathDateSource,
        deathDate: deathDate.value,
        deathTime: deathTime.value,
        deathDateUnreadable: deathDate.unreadable,
        deathTimeUnreadable: deathTime.unreadable,
        inherited: isInherited,
      };
    };

    const assignments = [
      ...(await Promise.all(own.map((r) => toItem(r, false)))),
      ...(await Promise.all(inherited.map((r) => toItem(r, true)))),
    ];
    return inheritedFrom ? { status: 'present', assignments, inheritedFrom } : { status: 'present', assignments };
  } catch (err) {
    ctx.log?.warn({ err, claimCaseId: ctx.claimCaseId }, 'verifier-console: ground-inspection section unavailable');
    return { status: 'unavailable' };
  }
}

/** A transcript read (sections (e)/(f)) — a throw ⇒ `unavailable` for THAT section (the four-state vocabulary). */
async function readDecisionSection<R>(
  ctx: VerifierConsoleContext,
  label: string,
  read: () => Promise<R>,
): Promise<R | { readonly status: 'unavailable' }> {
  try {
    return await read();
  } catch (err) {
    ctx.log?.warn({ err, claimCaseId: ctx.claimCaseId }, `verifier-console: ${label} section unavailable`);
    return { status: 'unavailable' };
  }
}

/**
 * ⭐ Story 6.27b code review round 2 (D1 B + V1 A; AC7) — the precedent claims whose neighbours' section is hidden from THIS
 * reader (PM25 (c)'s ONE predicate): every note on them is withheld. ONE counted read under a SAVEPOINT
 * (`readClaimsHiddenFromReader`), only when a precedent exists. `null` ⇔ the read FAILED ⇒ every precedent's note is
 * withheld (fail CLOSED).
 */
async function readPrecedentClaimsHiddenFromReader(
  ctx: VerifierConsoleContext,
  precedents: readonly claim.VerifierDecisionRecord[],
  reads: { bump(): void },
): Promise<HiddenClaims> {
  if (precedents.length === 0) return new Set();
  reads.bump();
  return readClaimsHiddenFromReader(ctx.client, ctx.db, ctx.pariwarId, precedents.map((d) => d.claimCaseId), ctx.actorId, {
    label: 'console_precedents_own_visit_pending',
    ...(ctx.log ? { log: ctx.log } : {}),
  });
}

async function assemblePriorComments(
  deps: AppDeps,
  ctx: VerifierConsoleContext,
  result: claim.PriorVerifierDecisionsResult | { readonly status: 'unavailable' },
  /** D1 B + V1 A / X2 — why EVERY note on THIS claim is withheld from this reader (`null` ⇔ ⛔ withheld). */
  withheld: NoteWithheldReason | null,
): Promise<PriorVerifierCommentsSection> {
  try {
    if (result.status !== 'present') return { status: result.status };
    return {
      status: 'present',
      // The domain read returns the rationale AS STORED ciphertext (NULL → ''); decrypt here AFTER
      // authorization (D-G — never the accessor). Section (e)'s contract is non-null: NULL/'' AND a
      // fail-soft decrypt failure both map to '' (Task 3 NULL-mapping rule) — and (S18 / V6, D1 B + V1 A) so does EVERY
      // note — approval, denial, escalation — for a hidden reader (⛔ never decrypted, ⛔ not a placeholder; uniform, so ⛔ no
      // per-note signal).
      comments: await Promise.all(
        result.decisions.map(async (d) => ({
          outcome: d.outcome,
          reasonCode: d.reasonCode,
          rationale:
            d.rationale === '' || withheld !== null
              ? ''
              : (await safeDecrypt(() => decryptVerifierRationale(d.rationale, ctx.pariwarId, deps.encryption), ctx, 'verifier_decision.rationale')) ?? '',
          rationaleWithheld: withheld, // Y3 — on EVERY entry of a hidden reader, note or ⛔ note (presence ⛔ signals)
          actorDisplay: d.actorDisplay,
          decidedAt: d.decidedAt.toISOString(),
          claimCaseId: d.claimCaseId,
        })),
      ),
    };
  } catch (err) {
    ctx.log?.warn({ err, claimCaseId: ctx.claimCaseId }, 'verifier-console: prior-comments section unavailable');
    return { status: 'unavailable' };
  }
}

async function assembleRecentPrecedents(
  deps: AppDeps,
  ctx: VerifierConsoleContext,
  result: claim.RecentInScopePrecedentsResult | { readonly status: 'unavailable' },
  /** D1 B + V1 A — the precedent claims hidden from this reader (`null` ⇔ that read failed ⇒ withhold every note). */
  hiddenClaims: HiddenClaims,
): Promise<RecentPrecedentsSection> {
  try {
    if (result.status !== 'present') return { status: result.status };
    return {
      status: 'present',
      // Decrypt AFTER authorization (D-G). Section (f)'s contract is nullable: NULL/'' AND a fail-soft
      // decrypt failure map to `null` (Task 3 NULL-mapping rule — (f) may pass null through) — and (S18 / V6, D1 B + V1 A)
      // so does EVERY note on a precedent claim the reader is hidden on.
      precedents: await Promise.all(
        result.precedents.map(async (d) => ({
          claimCaseId: d.claimCaseId,
          outcome: d.outcome,
          reasonCode: d.reasonCode,
          rationale:
            d.rationale === '' || withheldReasonOn(hiddenClaims, d.claimCaseId) !== null
              ? null
              : (await safeDecrypt(() => decryptVerifierRationale(d.rationale, ctx.pariwarId, deps.encryption), ctx, 'verifier_decision.rationale')),
          rationaleWithheld: withheldReasonOn(hiddenClaims, d.claimCaseId), // Y3 — on EVERY entry, note or ⛔ note
          actorDisplay: d.actorDisplay,
          decidedAt: d.decidedAt.toISOString(),
        })),
      ),
    };
  } catch (err) {
    ctx.log?.warn({ err, claimCaseId: ctx.claimCaseId }, 'verifier-console: recent-precedents section unavailable');
    return { status: 'unavailable' };
  }
}

export function createVerifierConsoleHandlers(deps: AppDeps) {
  return {
    VERIFIER_CONSOLE_KEY,

    /**
     * GET …/admin/claims/:claimCaseId/verifier-console — the READ-ONLY bounded compound signals view.
     * The route chain [adminSession, scope, resolveVerifierConsoleDistrict, requirePermission(claim.verify,
     * district)] has already enforced an authenticated HUMAN actor + tenant + district scope (fail-closed,
     * audited). This handler assembles + returns the packet and emits the AUDITED read line. It emits NO
     * `claim.*` lifecycle event and takes NO decision (AC4).
     */
    async getVerifierConsole(request: FastifyRequest): Promise<VerifierConsoleResponse> {
      const scopeTx = request.scopeTx;
      const actorId = request.requestContext.actorId;
      const district = request.verifierConsoleDistrict;
      if (!scopeTx || !actorId) {
        throw new UnauthorizedError('Authentication required', 'auth.session_required');
      }
      if (district == null) {
        // Defensive: the district-resolution preHandler + the district permission gate should have
        // denied a no-district claim already (403). Never assemble without an authorized district.
        throw new ForbiddenError('Authorization required', 'auth.forbidden');
      }
      const { claimCaseId } = request.params as { claimCaseId: string };

      // ⭐ Review S17 — the call-back mobiles SHOWN are buffered and audited only once the packet is built (⛔ a line for a
      // number a failed section never delivered).
      const shownPings: { pingId: string; basis: PeerCallbackBasis }[] = [];
      const grants = request.scopeGrants ?? [];
      const geoResolver = geoTreeResolverForRequest(request);
      // ⭐ Story 6.27b (`-328` read with `-329`) — the Super Admin's rule ONLY on a `super_admin` MATCH of THIS route's own
      // gate (`claim.verify` at the claim's district, the SAME resolver); every other result is the District Admin's side.
      const callbackViewer =
        rbac.matchingGrantRole(
          grants,
          VERIFIER_CONSOLE_KEY,
          { dimension: 'district', value: district, pariwarId: scopeTx.pariwarId },
          { resolver: geoResolver },
        ) === 'super_admin'
          ? 'super_admin'
          : 'district';
      let sensitiveCounts: SensitiveAnswerCounts | null = null;
      const { packet } = await assembleVerifierConsole(deps, {
        db: scopeTx.tx,
        client: scopeTx.client,
        pariwarId: scopeTx.pariwarId,
        claimCaseId,
        district,
        actorId,
        grants,
        geoResolver,
        traceId: request.requestContext.traceId ?? null,
        log: request.log,
        // ⭐ Story 6.27a (PM13) — EACH call-back mobile shown is audited: actor, claim, ping — ⛔ never the number.
        onCallbackMobileShown: (pingId, basis) => shownPings.push({ pingId, basis }),
        onSensitiveAnswerCounts: (counts) => (sensitiveCounts = counts),
        callbackViewer,
      });
      // ⭐ Code review round 2 (S8) — only for a section the packet ACTUALLY carries: the wire mapping runs after the
      // assembler reported its numbers, and its `catch → unavailable` would otherwise leave a line for a number never shown.
      const delivered = packet.peerMesh?.status === 'present' ? shownPings : [];
      for (const { pingId, basis } of delivered) {
        emitAuthAudit(deps, request, 'admin_verifier_console.peer_callback_mobile_shown', {
          actorId,
          pariwarId: scopeTx.pariwarId,
          // ⭐ Story 6.27b — the basis (`consented` / `super_admin`) — ⛔ never the number.
          context: { claim_case_id: claimCaseId, ping_id: pingId, basis },
          resourceLocator: `claim:${String(claimCaseId).toLowerCase()}:ping:${String(pingId).toLowerCase()}`,
        });
      }

      // AUDITED read (the adminValidityRead precedent) — NON-PII context only.
      emitAuthAudit(deps, request, 'admin_verifier_console.read', {
        actorId,
        pariwarId: scopeTx.pariwarId,
        context: {
          claim_case_id: claimCaseId,
          district,
          deceased_member_id: packet.deceasedMemberId,
          // ⭐ Story 6.32 (second review S15) — the family's account the neighbours' section carried (counts only).
          ...familyAccountAuditCounts(packet.peerMesh),
          // ⭐ Story 6.33 (QE8 C11) — the answers stored as ciphertext the section carried (each decrypted to be shown).
          ...sensitiveAnswerAuditCounts(packet.peerMesh, sensitiveCounts),
        },
      });

      return { packet };
    },
  };
}
