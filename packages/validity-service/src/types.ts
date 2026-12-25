// The canonical FR-12A Member Validity payload contract — Story 4.6 (Task 1; AC1).
//
// The single "is this member valid right now?" answer every admin surface + the
// member's own profile read from (PRD FR-12A). This module is the framework-agnostic
// CONTRACT only — the assembly (payload.ts), the fact producer (producer.ts), the
// multi-clause evaluation (rules.ts), and the redaction (redaction.ts) build it.
//
// ── Naming discipline (clause_versions.ts:17-22; mirrors niyamavali-engine/types.ts) ──
// TS fields are camelCase; every key that CROSSES THE WIRE becomes snake_case, mapped at
// the apps/api contract boundary (packages/contracts), NOT here. `evaluatedAt` is an
// ISO-8601 string (DB-authoritative — mirror `Provenance.evaluatedAt`), never a `Date`:
// the canonical-JSON hasher rejects `Date`, and the payload must hash byte-stably (AC2).
//
// ── Three source shapes reconciled (Dev Notes table) ──────────────────────────────────
// epic AC (epics.md:1992) enumerates the sub-objects; PRD FR-12A (prd.md:388-407) adds the
// top-level `is_valid`/`is_active`/`rule_registry_version` + the sub-object field names; the
// source surfaces (Story 3.6/3.8/3.9/4.5) supply the data. Where the epic + PRD disagree
// (retirement_coverage_extension vs retirement_coverage), the PRD shape wins and this story
// does the date projection ([[CR-4.5-D3]]).

import type { CanonicalJsonValue, ids } from '@twt/domain';

// ── Sub-object: lock-in status (Story 3.6 snapshot via getLockInClock) ────────────────

/** PRD `lock_in_status{days_at_join, unlock_date, state}` — the Story 3.6 lock-in snapshot. */
export interface LockInStatusPayload {
  /** Lock-in days snapshotted at join (`getLockInClock().lockInDaysAtJoin`); null = never entered. */
  daysAtJoin: number | null;
  /** ISO-8601 unlock instant = `enteredAt + daysAtJoin` (calendar-correct); null = never entered. */
  unlockDate: string | null;
  /** `in-lock-in` (evaluatedAt < unlockDate) · `unlocked` (>= unlockDate) · `never-entered`. */
  state: 'in-lock-in' | 'unlocked' | 'never-entered';
}

// ── Sub-object: restoration-discipline status (Story 10.23 — the SECOND, INDEPENDENT clock) ──────

/**
 * The §3.1 R7 restoration lock-in, as of the pinned instant — Story 10.23 (AC5; D4).
 *
 * ⚠ **A SIBLING OF `lockInStatus`, NEVER A MERGE OF IT.** These are two INDEPENDENT instruments that
 * run CONCURRENTLY: the JOINING clock (`lockInStatus`, FR-8, driven by `lock_in_days_at_join`) and
 * this RESTORATION clock (imposed by an R7 ladder verdict). Decision `2026-08-06-079` is explicit —
 * *"joining discipline and restoration discipline are INDEPENDENT instruments that run CONCURRENTLY
 * … One clock never absorbs the other."*
 *
 * ⛔ **The rejected design was a single `disciplineStatus` with a merged `unlockDate`.** It cannot
 * represent a member serving both, and the first thing anyone does with it is take a `max` or a
 * `min` — which is subsumption by arithmetic. A member CAN be `lockInStatus.state: 'in-lock-in'` AND
 * `restorationDisciplineStatus.state: 'in-lock-in'` at once, with two DIFFERENT unlock instants, and
 * expiring one leaves the other untouched.
 *
 * ⚠ `lock_in_days_at_join` is not read, reused or extended by this clock, and
 * `contribution.r7a_restorations_used` is not an input to its expiry (Story 10.25 D5 forbids it by
 * name).
 */
export interface RestorationDisciplineStatusPayload {
  /**
   * `in-lock-in` (any imposition un-expired at `evaluatedAt`) · `expired` (served, none live now) ·
   * `never-imposed`. Deliberately spelled differently from `LockInStatusPayload.state` so the two
   * clocks cannot be confused at a call site.
   */
  state: 'never-imposed' | 'in-lock-in' | 'expired';
  /** ISO-8601 instant the CURRENT standing began (earliest live imposition); null when not in force. */
  imposedAt: string | null;
  /**
   * ISO-8601 combined expiry — the **MAXIMUM** over live impositions, per the concurrency rule pinned
   * from the `niy.restoration-discipline.policy` clause (⚖ ratified, Decision `2026-08-07-088`
   * clause 1). Never the minimum (that would SHORTEN a live consequence), never a replacement (that
   * would let a lesser imposition discharge a greater one), never a sum. `null` when not in force.
   */
  expiresAt: string | null;
}

// ── Sub-object: vyawastha shulk / renewal status (Story 3.8 getVyawasthaShulkStatus) ──

/**
 * PRD `vyawastha_shulk_status{paid_through, days_until_lapse}` — the Story 3.8 renewal snapshot.
 * The internal `daysUntilGraceEnds` maps to the wire `days_until_lapse` at the contract boundary
 * (renewal-read.ts:12-14); this service carries it as `daysUntilLapse` (the payload name) already.
 */
export interface VyawasthaShulkStatusPayload {
  /** Story 3.19 — P, the membership year's paid-through date (ISO-8601; ⛔ a receipt's own date), or null when no paid year. */
  paidThrough: string | null;
  /** Story 3.19 (DL5) — at least one payment as of the read, independent of the membership year. */
  everPaid: boolean;
  /**
   * Days (ceil, >=0) to the grace-end/lapse boundary. ⭐ Story 3.17a: can be SET while `paidThrough` is null — a member who never paid, in
   * grace (the days left) or lapsed (0); null for every other member with no paid year, and in a grace with no known end.
   */
  daysUntilLapse: number | null;
  /** True iff the replayed state is `active-in-grace` (the state is the authority, not date math). */
  inRenewalGrace: boolean;
  /** `daysUntilLapse` while in grace; null outside grace. */
  graceRemainingDays: number | null;
}

// ── Sub-object: contribution history (D2-A — producer is Epic 8/9, NOT produced here) ─

/**
 * The contribution-history gap sentinel ([[project_engine_never_infers_contribution_facts]]).
 *
 * ── CORRECTED 2026-08-05 by Story 10.24 (AC8) ────────────────────────────────────────────────────
 * This block used to say "there is NO contribution event source in the codebase" and "R7/R8 are
 * OMITTED … until the Epic 8/9 producer supplies real `contribution.*` facts". Both statements have
 * stopped being true, and each was wrong in a different way:
 *
 *   · A contribution event source HAS existed since Story 9.4 (`contribution.confirmed`, two live
 *     emitters). What never existed was the FACT producer mapping those events onto the engine's seven
 *     `contribution.*` keys — the conflation that let the gap survive two epic retrospectives
 *     ([[project_r7_fact_producer_unbuilt]]). Story 10.24 built it.
 *   · ⚠ "R7/R8 are omitted until the producer lands" read literally implies that supplying the facts
 *     activates BOTH. IT DOES NOT. R7(C)–(F) now evaluate. R8 (`niy.ninety-percent-rule.r8`) is NOT
 *     activated by these facts: its `all_of` additionally requires `claim.death_classification` (a
 *     CLAIM-time fact — Epic 6, absent at member standing) and `contribution.compliance_percent`, which
 *     is NOT one of the five keys 10.24 supplies. R8 must NOT enter `VALIDITY_RULE_ORDER`; the
 *     `R7_ACTIVATED_CLAUSE_IDS` totality test asserts exactly that.
 *   · R7(A)/(B)/(G) remain OMITTED — deliberately, under `R7_HELD_CLAUSES`, each naming its blocking
 *     fact and owning story. R7(A)/(B) are held even though `total_count`/`ever_contributed` ARE now
 *     supplied: `prd.md:346` NORMATIVELY forbids evaluating them from those proxies.
 *
 * The sentinel itself STAYS REACHABLE and is not a legacy artifact (D6): a per-member gap can still be
 * genuine (no projected history, a historical `at` before the projection's coverage, an incomplete
 * backfill). It is NEVER a fabricated `{ total_count: 0 }` — an absent fact must stay distinguishable
 * from a clean-record member ([[CR-4.4-D3]] / [[CR-4.5-D1]]). Zero and unknown are different claims.
 */
export interface ContributionHistoryUnavailable {
  status: 'producer_unavailable';
  /**
   * The story that owns the `contribution.*` facts (audit trail for the gap), OR
   * `'niyamavali-registry'` (2026-08-06 finding) when the gap is not the FACTS but the RULES: no
   * activated R7(C)–(F) clause version is effective for this Pariwar at the evaluated instant. A
   * different subsystem is at fault in each case, so the literal tells an operator where to look —
   * see `R7_REGISTRY_UNPROVISIONED_PRODUCER` (rules.ts) and `CONTRIBUTION_R7_REGISTRY_UNAVAILABLE`
   * (payload.ts).
   */
  producer: 'story-10-24' | 'niyamavali-registry';
}

/**
 * The contribution history, PRODUCED (Story 10.24 AC5) — the arm that turns on the R7 surfaces.
 *
 * `facts` is keyed by the DOTTED `R7_CONTRIBUTION_FACT_KEYS` values (`contribution.total_count`, …)
 * rather than camelCase, because that is the shape `deriveViolatorFlags` already filters on
 * (`startsWith('contribution.')`). Matching it is what makes Story 10.11's seam a ZERO-CHANGE
 * activation: `packages/domain/src/trustee-lite/violator-flags.ts` needs no edit at all.
 */
export interface ContributionHistoryAvailable {
  status: 'ok';
  /** Dotted `contribution.*` keys → values. Read by trustee-lite `factsEstablishing[]`. */
  facts: Readonly<Record<string, number | boolean>>;
  /**
   * ISO-8601 onset of the current discipline lapse; null when not in lapse. Feeds `holdingSince`.
   *
   * ⚠ It is asserted ≠ `evaluatedAt`, deliberately: "the clause applies as of this evaluation" and
   * "the member has been in violation since this date" are DIFFERENT CLAIMS, and printing the former
   * as the latter on the surface that feeds a suspension decision is the exact fabrication Story
   * 10.11 refused when it shipped `holdingSince: null`.
   */
  lapseSince: string | null;
  /** Facts this producer does NOT supply, each naming its owner — the honest hold, on the wire. */
  heldFacts: readonly { readonly key: string; readonly producer: string }[];
  /**
   * The restoration package the member is CURRENTLY serving — Story 10.25 (AC4/AC5, D4).
   *
   * ⚠ APPENDED, never reordered. `computeValidityPayloadHash` canonicalises this object and the 4.6
   * hash contract is order-sensitive; moving an existing field would move every payload hash for a
   * reason nobody intended.
   */
  restorationPackage: RestorationPackagePayload;
}

/**
 * How many contributions remain in the member's restoration package — Story 10.25 (AC4, D4).
 *
 * TWO arms, because `{ remaining, required }` only describes a package MEASURED IN CONSECUTIVE
 * CONTRIBUTIONS, and only three of the seven R7 clauses have one (R7(A) 3, R7(B) 5, R7(C) 5). R7(D),
 * R7(E) and R7(F) — the majority of what is activated today — prescribe `lock_in_months` +
 * `catch_up_required` / `complete_all` instead, and there is no consecutive count to show them.
 *
 *   · `ok`                        — the applied clause prescribes `restoration.consecutive_required`,
 *                                   and this is the member's progress against it.
 *   · `no_consecutive_requirement`— there is no consecutive-contribution package to count.
 *                                   `clauseId` names the applied clause when one applied; it is
 *                                   `null` when NO R7 clause applied to this member at all, i.e. they
 *                                   are in no contribution-discipline restoration path.
 *
 * ⚠ There is deliberately no `package_unavailable` arm HERE. This type only exists on the `ok`
 * ({@link ContributionHistoryAvailable}) summary arm, where the facts ARE derivable by construction —
 * declaring an unreachable arm on the wire is precisely the "declared and unreachable" narration
 * Story 10.25 removed elsewhere. The un-derivable case is carried by the summary's OWN
 * `producer_unavailable` arm, and `@twt/ui`'s `RestorationPackageState` maps that to
 * `package_unavailable` for the render layer (which is where AC4 pins the three-arm union).
 */
export type RestorationPackagePayload =
  | { readonly status: 'ok'; readonly remaining: number; readonly required: number }
  | { readonly status: 'no_consecutive_requirement'; readonly clauseId: string | null };

/** The contribution-history sub-object: produced, or an honest typed gap (never a fabricated zero). */
export type ContributionHistorySummary =
  | ContributionHistoryAvailable
  | ContributionHistoryUnavailable;

// ── Sub-object: medical disclosure flags (D2m-A — member-standing, NON-PII) ───────────

/**
 * PRD `medical_disclosure{declared_illnesses[], pending_concealment_flag}` — the member-standing
 * medical signal (D2m-A). The disclosed condition codes are Tier-1 ENCRYPTED
 * (member_medical_disclosures.ts:88-92), so this framework-agnostic service surfaces ONLY the
 * NON-PII summary (presence / count / ima_list_version) — never the condition codes themselves.
 *
 * `pendingConcealmentFlag` is the SM-1-C7 member-standing signal. The TRUE C7 concealment
 * (an undeclared IMA-listed illness surfaced by a DEATH claim) is claim-linked and stays in Epic 6
 * (R14; [[CR-4.4-D3]]) — there is no claim at member-standing validity time. So this flag is set
 * ONLY from a COMPLETED, injected member-standing concealment assessment (the `concealmentAssessment`
 * seam) — never fabricated. Absent that assessment it is `false` (no member-standing flag raised),
 * NOT a placeholder. State-Trustee-scope-only (PRD FR-12A) — redacted for narrower callers.
 */
export interface MedicalDisclosureFlagsPayload {
  /** True iff the member has ANY medical disclosure on record (non-PII presence). */
  hasDisclosureOnRecord: boolean;
  /** Count of declared conditions on the latest disclosure (non-PII metadata); null = none on record. */
  declaredConditionCount: number | null;
  /** The `ima_list_version` (clause_version_id) the latest disclosure was made against; null = none. */
  imaListVersion: string | null;
  /** State-Trustee-scope-only member-standing concealment-review flag (gated seam; never fabricated). */
  pendingConcealmentFlag: boolean;
}

// ── Sub-object: retirement coverage (Story 4.5 R12 engine + THIS story's date projection) ──

/**
 * PRD `retirement_coverage{is_retired, years_of_coverage_earned, coverage_through}` PLUS the
 * epic's `retirement_coverage_extension{granted_years, days_remaining, active}` — the Story 4.5
 * D3 variance this service RESOLVES ([[CR-4.5-D3]]). The engine emits raw `granted_years` (=
 * tenure-derived `years_of_coverage_earned`, independent of `is_retired`) + echoes `is_retired`;
 * this service does the calendar-correct date projection:
 *   `coverageThrough = retiredAt + grantedYears` · `daysRemaining` · `active = isRetired && daysRemaining > 0`.
 */
export interface RetirementCoveragePayload {
  isRetired: boolean;
  /** Tenure-derived granted years — nonzero even for a non-retiree with enough tenure ([[CR-4.5-D3]]). */
  yearsOfCoverageEarned: number;
  /** ISO-8601 `retiredAt + yearsOfCoverageEarned` (calendar-correct); null when not retired. */
  coverageThrough: string | null;
  /** Whole days (ceil, >=0) from evaluatedAt to coverageThrough; null when not retired. */
  daysRemaining: number | null;
  /** `isRetired && daysRemaining > 0` — coverage is CURRENTLY extending benefit. */
  active: boolean;
}

/** The R12 clause was not resolvable for this Pariwar (registry unprovisioned) — a typed gap, not a zero. */
export interface RetirementCoverageUnavailable {
  status: 'clause_unavailable';
}

// ── Ordered clause + provenance entries (AC2 — every array explicitly ordered) ────────

/** One applicable Niyamavali clause in the ordered `applicableNiyamavaliClauses[]` (AC1). */
export interface ApplicableClause {
  clauseId: ids.ClauseId;
  clauseVersionId: ids.ClauseVersionId;
  /** The engine's decision slug for this clause (DATA — from the payload's on_pass/on_fail). */
  outcome: string;
  /** The machine-readable reason code (e.g. `rule.retirement_coverage_computed`). */
  reasonCode: string;
}

/** One provenance entry in the ordered `provenanceTrace[]` — a projection of engine `Provenance`. */
export interface ProvenanceEntry {
  clauseId: ids.ClauseId;
  clauseVersionId: ids.ClauseVersionId;
  /** sha256hex(canonicalJsonStringify(clause payload)). */
  payloadHash: string;
  /** ISO-8601 DB-authoritative evaluation instant (the pinned instant — identical across the trace). */
  evaluatedAt: string;
  /** `pool` | `reserve` — the FR-100 benefit-mechanism discriminator. */
  benefitMechanism: 'pool' | 'reserve';
}

// ── The canonical payload (the whole point of the service) ────────────────────────────

/**
 * The FR-12A canonical Member Validity payload. Sufficient to render `<MemberStatusPanel>`
 * (Story 4.7) with no extra queries (AC3). Every array is emitted in an explicit, replay-stable
 * order (AC2); every timestamp is an ISO-8601 string so the whole payload hashes byte-stably.
 *
 * This is the FULL, redaction-FREE payload. `redaction.ts` applies scope-keyed field redaction at
 * the service boundary; `validityPayloadHash` is computed over the redaction-free payload so replay
 * reproducibility (AC2) is independent of the caller's scope.
 */
export interface MemberValidityPayload {
  memberId: ids.MemberId;
  /** ISO-8601 DB-authoritative evaluation instant. EXCLUDED from the replay hash (see payload.ts). */
  evaluatedAt: string;
  /**
   * The composite rule-registry version: a stable hash over ALL resolved clause_version_ids across
   * every clause the service evaluated (AC2's replay key component). Changes iff any resolved clause
   * version changes — so a registry amendment is observable in the payload.
   */
  ruleRegistryVersion: string;
  /** COVERAGE — "covered for support if death today" (VALID_STATES; see payload.ts). Suspended ⇒ false. */
  isValid: boolean;
  /** "valid AND past lock-in AND not suspended" — the narrowly-active answer (ACTIVE_STATES). */
  isActive: boolean;
  /**
   * ROSTER — "may be assigned to a contribution pool" (Story 10.17). NOT the same question as
   * `isValid`: a SUSPENDED member is `isValid: false, isAssignable: true`, because a suspension
   * removes the entitlement to RECEIVE support, never the obligation to CONTRIBUTE while completing a
   * restoration path (Niyamavali §3.3). A TERMINATED member is `isAssignable: false`.
   */
  isAssignable: boolean;
  lockInStatus: LockInStatusPayload;
  vyawasthaShulkStatus: VyawasthaShulkStatusPayload;
  contributionHistorySummary: ContributionHistorySummary;
  medicalDisclosureFlags: MedicalDisclosureFlagsPayload;
  retirementCoverage: RetirementCoveragePayload | RetirementCoverageUnavailable;
  /** Ordered special flags (e.g. `concealment_review_required`) — assembled from fired rules. */
  specialFlags: string[];
  /** Ordered applicable clauses (AC2 — declared-order, never hash-map/async-completion order). */
  applicableNiyamavaliClauses: ApplicableClause[];
  /** Ordered provenance trace (AC2 — same declared order as the clauses). */
  provenanceTrace: ProvenanceEntry[];
  /**
   * Story 10.23 — the §3.1 restoration lock-in clock. APPENDED, never inserted: the wire DTO is
   * field-order sensitive and every existing consumer's expectations are positional (AC10a).
   */
  restorationDisciplineStatus: RestorationDisciplineStatusPayload;
  /** sha256hex over the ordered, redaction-free payload (minus this field + minus evaluatedAt). */
  validityPayloadHash: string;
}

/**
 * The payload as it crosses the redaction boundary. A narrower-than-State-Trustee caller has the
 * State-Trustee-only fields redacted (D5): `pendingConcealmentFlag` is forced `false` and internal
 * `specialFlags` are stripped. The hash is UNCHANGED by redaction (it is over the full payload), so a
 * redacted payload still carries the canonical `validityPayloadHash` for replay/audit correlation.
 */
export type RedactedMemberValidityPayload = MemberValidityPayload;

/** Assert a value is CanonicalJsonValue-shaped for hashing (compile-time helper; no runtime cost). */
export type AsCanonical<T> = T & CanonicalJsonValue;
