// The `<MemberStatusPanel>` presenter — Story 4.7 (Task 3; D4-A, AC1 + AC2).
//
// STRICTLY PURE (D4 refinement iv — this becomes shared infrastructure): `(payload, opts) → view-model`
// and NOTHING else. NO react/react-native import, NO API call, NO DB read, NO permission check
// (redaction is ALREADY applied upstream by `@twt/validity-service` — the presenter only reads whatever
// survived), NO side-effecting i18n lookup (it emits KEYS; the render layer resolves them). Same input →
// same output. Because there is nothing to mock, it is asserted with pure unit tests.
//
// ── ONE canonical source of eligibility ─────────────────────────────────────────────────────────────
// Every headline/section signal is derived from the canonical `MemberValidityPayload` (isValid /
// isActive / lockInStatus.state / vyawasthaShulkStatus / retirementCoverage / medicalDisclosureFlags /
// specialFlags / applicableNiyamavaliClauses). The presenter NEVER computes a second validity answer —
// that would fork the source of truth the whole Validity Service exists to be. Rule ordering is the
// payload's declared precedence (provenance, not eligibility — [[project_niyamavali_precedence_is_provenance]]).
//
// ── Two variants, one derivation ────────────────────────────────────────────────────────────────────
// `variant: 'admin'` renders the full audit-trace + identity; `variant: 'member'` suppresses identity
// (AC2a), simplifies provenance to "what applies to you" (AC2b), and is the redacted view. The HEADLINE
// + SECTION + WINDOW derivation is IDENTICAL across variants (same payload → same answer); only
// `identitySuppressed` / `redactionApplied` differ, so the two panels cannot drift.

import type { MemberValidityPayloadDto } from '@twt/contracts';

import {
  CONCEALMENT_REVIEW_FLAG,
  FRAUD_BAN_STANDING_FLAG,
  IDENTITY_CONFIRMATION_PENDING_FLAG,
  DETAIL_KEYS,
  HEADLINE_KEYS,
  SECTION_TITLE_KEYS,
  moderationReasonLabelKey,
  parseModerationFlag,
  ruleExplanationKey,
} from './i18n-keys.js';
import type {
  HeadlineState,
  MemberStatusViewModel,
  ModerationNotice,
  PanelSection,
  RuleExplanation,
} from './view-model.js';

export interface PresenterOptions {
  /** `admin` = full audit-trace + identity; `member` = identity-suppressed, simplified provenance. */
  variant: 'admin' | 'member';
  /**
   * Story 3.19a (AC6; Decision `2026-12-20-619` DL3 A) — the member's Pariwar fee is OPTIONAL, as the member app's fee-status read
   * last answered it (its last GOOD answer). `undefined` (none yet; the admin variant, which never passes it) ⇒ the output without the
   * switch. `true` ⇒ ⛔ "Days remaining until lapse" (nobody lapses while the fee is optional — `-585` item 4); and once
   * the paid-for year has ended (`paidThrough` present ∧ `daysUntilLapse ≤ 91` ⇔ now ≥ P, the server's own figure) ⛔ the
   * paid-through line and `validityWindow.validThrough` null (so the screen's "Valid through" row goes) — Home's "Membership fee"
   * card is where the ask lives. The payload stays fee-switch-blind (`packages/validity-service` reads ⛔ the fee switch).
   */
  feeOptional?: boolean;
}

/** `daysUntilLapse ≤ 91` ⇔ now ≥ P (`renewal-read.ts`: 91 at now = P — the grace span). Same rule as Home's request card. */
const PAID_YEAR_ENDED_MAX_DAYS_UNTIL_LAPSE = 91;

/** Story 3.19a (AC6) — while the fee is optional, has the paid-for year ended? (`false` when the figure is absent.) */
function feeOptionalPaidYearEnded(payload: MemberValidityPayloadDto, feeOptional: boolean | undefined): boolean {
  const vs = payload.vyawasthaShulkStatus;
  return (
    feeOptional === true &&
    vs.paidThrough !== null &&
    vs.daysUntilLapse !== null &&
    vs.daysUntilLapse <= PAID_YEAR_ENDED_MAX_DAYS_UNTIL_LAPSE
  );
}

/**
 * Story 3.17a (AC9) — a member who NEVER paid and has LAPSED: the status read gives 0 days outside grace with no paid-through date only
 * from `lapsed-unpaid` (`renewal-read.ts`'s table).
 */
function lapsedNeverPaid(payload: MemberValidityPayloadDto): boolean {
  const vs = payload.vyawasthaShulkStatus;
  return !vs.everPaid && !vs.inRenewalGrace && vs.daysUntilLapse === 0;
}

/**
 * Derive the headline state from the canonical payload. Ordered most-severe-first so the surfaced label
 * is the strongest applicable standing:
 *   0. terminated        — (Story 10.10) a moderation TERMINATION. The most severe standing there is:
 *                          it outranks every other signal, because nothing else the payload says
 *                          changes the fact that the membership has ended.
 *   1. active            — isValid && isActive (covered + narrowly active).
 *   2. suspended         — a State-Trustee concealment-review flag survived redaction, OR (Story
 *                          10.10) an active moderation SUSPENSION. Both mean "standing withheld,
 *                          under review", which is why they share one headline state.
 *   3. expired-not-renew — not valid AND still in lock-in (a lock-in violation is terminal, not renewable).
 *   4. expired-renewable — not valid (or valid-but-inactive) with a renewal path: in grace or lapsed-unpaid, whether they
 *                          paid before or joined free (Story 3.17a) — paying restores both to active.
 *   5. pending-onboarding — the residual: mid-signup, never active (never paid AND neither in grace nor lapsed).
 *   ⭐ Story 3.14 (`-584` Q2 (b) A) — awaiting-identity-confirmation: the lock-in has ended and staff have not yet confirmed a
 *      typed-in identity (the validity service's `identity_confirmation_pending` flag). Checked AFTER the terminated and
 *      suspended standings (they outrank it) and BEFORE the expired arms — without it this member read "Expired — you can
 *      renew" (ever paid) or "Pending onboarding", both untrue.
 *
 * ── Story 10.10: moderation is the SECOND producer of `suspended-with-reason` ────────────────────
 * Until now that state was derived from `concealmentFlagged` ALONE — an orphan producer the story
 * file called out. Moderation now feeds it too, read from the `specialFlags` moderation entry
 * (`suspended_per_<code>` / `terminated_per_<code>`) that `@twt/validity-service` emits. The
 * presenter takes NO new input and still computes NO second validity answer: it reads the ONE
 * canonical payload, exactly as it does for every other signal.
 */
export function deriveHeadlineState(payload: MemberValidityPayloadDto): HeadlineState {
  const { isValid, isActive, lockInStatus, vyawasthaShulkStatus, medicalDisclosureFlags, specialFlags } =
    payload;

  // Moderation first — a terminated membership is the strongest standing the panel can report, and
  // no downstream branch (renewal path, lock-in window, grace) is meaningful once it applies.
  const moderation = parseModerationFlag(specialFlags);
  if (moderation?.status === 'terminated') return 'terminated-with-reason';

  const concealmentFlagged =
    medicalDisclosureFlags.pendingConcealmentFlag || specialFlags.includes(CONCEALMENT_REVIEW_FLAG);
  const standingWithheld = concealmentFlagged || moderation?.status === 'suspended';

  if (isValid && isActive) {
    // Active, but a surviving concealment-review flag or a moderation suspension withholds standing.
    // (`is_valid` already folds moderation in, so a suspended member cannot actually reach this
    // branch today — the check stays for the concealment producer and as defence in depth.)
    return standingWithheld ? 'suspended-with-reason' : 'active';
  }
  if (standingWithheld) return 'suspended-with-reason';
  if (specialFlags.includes(IDENTITY_CONFIRMATION_PENDING_FLAG)) return 'awaiting-identity-confirmation';

  // Story 3.19 (DL5) — the payload's own flag, ⛔ `paidThrough !== null`: a payer whose identity is not yet confirmed has no
  // membership year (paidThrough null) but HAS paid.
  const everPaid = vyawasthaShulkStatus.everPaid;

  if (!isValid) {
    // A lock-in violation (still inside the lock-in window but not valid) is not renewal-restorable.
    if (lockInStatus.state === 'in-lock-in') return 'expired-not-renewable';
    // Paid before → the lapse is renewable; never paid → never onboarded — ⭐ Story 3.17a (AC9; `-642` PQ4 A keeps the words): unless they
    // joined free and LAPSED because the fee became required (paying restores them too).
    return everPaid || lapsedNeverPaid(payload) ? 'expired-renewable' : 'pending-onboarding';
  }

  // Valid but not narrowly active: in renewal grace is a renewable-expired standing; else still onboarding.
  if (vyawasthaShulkStatus.inRenewalGrace) return 'expired-renewable';
  return 'pending-onboarding';
}

/**
 * Build the Vyawastha Shulk section (b). Story 3.19a (AC6): `feeOptional` per `PresenterOptions` — ⛔ `vsDaysUntilLapse` while
 * optional; ⛔ `vsPaidThrough` once the paid-for year has ended (an empty titled section — the 3.19 AC10 shape). `vsInGrace` stays for a
 * member graced while the fee was required and then made optional: the next nightly run returns them to `active` (Story 3.17a AC10,
 * `2026-12-25-642` PQ2 A), so the line lasts a day at most — longer only for a member reported dead or removed, who is not returned.
 */
function vyawasthaShulkSection(payload: MemberValidityPayloadDto, feeOptional: boolean | undefined): PanelSection {
  const vs = payload.vyawasthaShulkStatus;
  const detailKeys: string[] = [];
  let status: PanelSection['status'] = 'ok';
  if (!vs.everPaid) {
    detailKeys.push(DETAIL_KEYS.vsNeverPaid);
    // Story 3.17a (AC9) — a member who joined free can be in grace. ⛔ `vsDaysUntilLapse`: the line has no number in it, and once they have
    // lapsed it would be wrong.
    if (vs.inRenewalGrace) detailKeys.push(DETAIL_KEYS.vsInGrace);
    status = 'warn';
  } else if (vs.paidThrough === null) {
    // Story 3.19 (AC10) — paid, but no membership year yet (identity not confirmed): NO detail line. ⛔ `vsNeverPaid` ("No
    // Vyawastha Shulk payment on record" — a lie), ⛔ `vsPaidThrough` (it would render with a null date), ⛔ a new key (AC11).
  } else {
    if (!feeOptionalPaidYearEnded(payload, feeOptional)) detailKeys.push(DETAIL_KEYS.vsPaidThrough);
    if (vs.inRenewalGrace) {
      detailKeys.push(DETAIL_KEYS.vsInGrace);
      status = 'warn';
    }
    if (vs.daysUntilLapse !== null && feeOptional !== true) detailKeys.push(DETAIL_KEYS.vsDaysUntilLapse);
  }
  return {
    id: 'vyawastha-shulk',
    titleKey: SECTION_TITLE_KEYS['vyawastha-shulk'],
    status,
    detailKeys,
    data: {
      paidThrough: vs.paidThrough,
      daysUntilLapse: vs.daysUntilLapse,
      inRenewalGrace: vs.inRenewalGrace,
    },
    visible: true,
  };
}

/** Build the lock-in section (c), with the deep-link target to the lock-in policy clause. */
function lockInSection(payload: MemberValidityPayloadDto): PanelSection {
  const li = payload.lockInStatus;
  // The lock-in policy clause the deep-link targets: the applicable clause whose id addresses lock-in, if
  // present in the provenance (else null — the render layer omits the link). We surface the clauseId as a
  // structured value; the render layer builds the Niyamavali deep-link.
  //
  // KNOWN SIMPLIFICATION (Review Findings, 2026-07-04): matched by substring because
  // `applicableNiyamavaliClauses` carries no stable category/type field to match on exactly — only
  // `clauseId`/`clauseVersionId`/`reasonCode`/`outcome`. A future clause whose id happens to contain
  // "lock-in" would false-match; a clause-naming change could silently break this. Accepted as a v1
  // tradeoff rather than adding a producer-side payload field for this alone — revisit if either risk
  // materializes.
  const lockInClause =
    payload.applicableNiyamavaliClauses.find((c) => c.clauseId.includes('lock-in')) ?? null;
  const detailKey =
    li.state === 'in-lock-in'
      ? DETAIL_KEYS.lockInActive
      : li.state === 'unlocked'
        ? DETAIL_KEYS.lockInUnlocked
        : DETAIL_KEYS.lockInNeverEntered;
  return {
    id: 'lock-in',
    titleKey: SECTION_TITLE_KEYS['lock-in'],
    status: li.state === 'in-lock-in' ? 'info' : 'ok',
    detailKeys: [detailKey],
    data: {
      state: li.state,
      unlockDate: li.unlockDate,
      clauseId: lockInClause?.clauseId ?? null,
      clauseVersionId: lockInClause?.clauseVersionId ?? null,
    },
    visible: true,
  };
}

/**
 * Build the contribution-discipline section (d).
 *
 * ── Story 10.24: this now BRANCHES on the discriminant ────────────────────────────────────────────
 * Before 10.24 the FR-12A payload always carried the typed `producer_unavailable` sentinel, so this
 * function rendered it unconditionally. The fact producer now exists, so the `ok` arm is reachable and
 * carries real facts.
 *
 * The sentinel arm is NOT dead code and must not be removed (10.24 D6): a per-member gap can still be
 * genuine (no projected history; a historical `at` before the projection's coverage; an incomplete
 * backfill), and it stays an explicit "not yet available" affordance — NEVER an empty grid, and NEVER
 * a fabricated zero (the never-placeholder rule; zero and unknown are different claims).
 *
 * On the `ok` arm the section reports the derived facts. `status` is `'info'` when the member is in a
 * discipline lapse and `'ok'` otherwise — deliberately NOT `'fail'`: this panel OBSERVES standing, and
 * a lapse is a fact about contribution history, not a verdict on the member. `lapseSince` is passed
 * through verbatim (never back-filled from `evaluatedAt`).
 */
function contributionSection(payload: MemberValidityPayloadDto): PanelSection {
  const summary = payload.contributionHistorySummary;
  if (summary.status === 'producer_unavailable') {
    return {
      id: 'contribution',
      titleKey: SECTION_TITLE_KEYS.contribution,
      status: 'unavailable',
      detailKeys: [DETAIL_KEYS.contributionUnavailable],
      data: { producer: summary.producer },
      visible: true,
    };
  }
  const inLapse = summary.facts['contribution.in_lapse'] === true;
  return {
    id: 'contribution',
    titleKey: SECTION_TITLE_KEYS.contribution,
    status: inLapse ? 'info' : 'ok',
    detailKeys: [inLapse ? DETAIL_KEYS.contributionInLapse : DETAIL_KEYS.contributionOnRecord],
    data: {
      totalCount: summary.facts['contribution.total_count'] ?? null,
      everContributed: summary.facts['contribution.ever_contributed'] ?? null,
      monthsSinceLast: summary.facts['contribution.months_since_last'] ?? null,
      skipsCurrentYear: summary.facts['contribution.skips_current_year'] ?? null,
      // Story 10.25 — the sixth fact. `?? null` is the SAME honest-absence protocol the two
      // conditional keys above use: absent means the producer could not derive it (here, R7(A)
      // resolved to no clause version so the restoration threshold is unknown), never `0`.
      r7aRestorationsUsed: summary.facts['contribution.r7a_restorations_used'] ?? null,
      inLapse,
      lapseSince: summary.lapseSince,
      // The honest hold, surfaced: WHICH facts are still missing. `PanelSection.data` carries scalars
      // and string arrays only, so the keys ride here and the full `{key, producer}` pairs stay on the
      // wire DTO for clients that want to name the owning story.
      heldFacts: summary.heldFacts.map((f) => f.key),
    },
    visible: true,
  };
}

/** Build the medical-disclosure section (e). */
function medicalSection(payload: MemberValidityPayloadDto): PanelSection {
  const m = payload.medicalDisclosureFlags;
  const detailKeys: string[] = [
    m.hasDisclosureOnRecord ? DETAIL_KEYS.medicalHasDisclosure : DETAIL_KEYS.medicalNoDisclosure,
  ];
  if (m.pendingConcealmentFlag) detailKeys.push(DETAIL_KEYS.medicalConcealmentFlag);
  return {
    id: 'medical',
    titleKey: SECTION_TITLE_KEYS.medical,
    status: m.pendingConcealmentFlag ? 'fail' : m.hasDisclosureOnRecord ? 'info' : 'ok',
    detailKeys,
    data: {
      hasDisclosureOnRecord: m.hasDisclosureOnRecord,
      declaredConditionCount: m.declaredConditionCount,
      pendingConcealmentFlag: m.pendingConcealmentFlag,
    },
    visible: true,
  };
}

/** Build the retirement-coverage section (f) — visible only when applicable (retired or coverage earned). */
function retirementSection(payload: MemberValidityPayloadDto): PanelSection {
  const rc = payload.retirementCoverage;
  if ('status' in rc) {
    // clause_unavailable — the R12 registry was unprovisioned for this Pariwar (a typed gap, not a zero).
    // Rendered as an explicit "not yet available" affordance — same never-hide-a-gap discipline the D2
    // sentinel applies to the contribution/claim sections (a gap is not the same as "not applicable").
    return {
      id: 'retirement',
      titleKey: SECTION_TITLE_KEYS.retirement,
      status: 'unavailable',
      detailKeys: [DETAIL_KEYS.retirementUnavailable],
      data: {},
      visible: true,
    };
  }
  const applicable = rc.isRetired || rc.yearsOfCoverageEarned > 0;
  return {
    id: 'retirement',
    titleKey: SECTION_TITLE_KEYS.retirement,
    status: rc.active ? 'ok' : 'info',
    detailKeys: [rc.isRetired ? DETAIL_KEYS.retirementActive : DETAIL_KEYS.retirementEarnedNotRetired],
    data: {
      isRetired: rc.isRetired,
      yearsOfCoverageEarned: rc.yearsOfCoverageEarned,
      coverageThrough: rc.coverageThrough,
      daysRemaining: rc.daysRemaining,
      active: rc.active,
    },
    visible: applicable,
  };
}

/** Build the special-flags section (g) — `concealment_review_required` highlighted; visible only when present. */
function specialFlagsSection(payload: MemberValidityPayloadDto): PanelSection {
  const flags = payload.specialFlags;
  const hasConcealment =
    flags.includes(CONCEALMENT_REVIEW_FLAG) || payload.medicalDisclosureFlags.pendingConcealmentFlag;
  const detailKeys = hasConcealment ? [DETAIL_KEYS.concealmentReviewRequired] : [];
  // Story 10.10 — the moderation flag is surfaced STRUCTURALLY here so a render layer never has to
  // print the raw `suspended_per_<code>` string. The member-facing PROSE lives on the headline
  // section (where it explains the headline the member actually reads); duplicating it here would
  // mean two copies of the same sentence drifting apart.
  const moderation = parseModerationFlag(flags);
  return {
    id: 'special-flags',
    titleKey: SECTION_TITLE_KEYS['special-flags'],
    status: hasConcealment || moderation !== null ? 'fail' : 'ok',
    detailKeys,
    data: {
      flags,
      concealmentReviewRequired: hasConcealment,
      moderationStatus: moderation?.status ?? null,
      // The LABEL key, never the raw code — the render layer resolves it (UX a11y `:1896`).
      moderationReasonLabelKey: moderation ? moderationReasonLabelKey(moderation.reasonCode) : null,
    },
    // Only render when there is a DETAIL LINE to show (review follow-up). Previously keyed on
    // `flags.length > 0`, which made a moderated member's panel sprout an empty red "Special flags"
    // box: moderation contributes structural `data` but no `detailKeys`, and the flag it adds is
    // already explained in full prose by `moderationNotice`. A titled, red, contentless section
    // reads as "something is wrong that we won't tell you about" — the opposite of the dignity
    // requirement. A moderation-only flag set therefore does NOT open this section.
    visible: detailKeys.length > 0 || hasConcealment,
  };
}

/** Map the ordered applicable clauses → rule explanations (provenance order = the payload's precedence). */
function buildRuleExplanations(payload: MemberValidityPayloadDto): RuleExplanation[] {
  return payload.applicableNiyamavaliClauses.map((c) => ({
    clauseId: c.clauseId,
    clauseVersionId: c.clauseVersionId,
    reasonCode: c.reasonCode,
    outcome: c.outcome,
    explanationKey: ruleExplanationKey(c.reasonCode),
  }));
}

/**
 * Every state from which the APPEAL CTA must be reachable (UX + a11y: "from every failure state").
 * `terminated-with-reason` belongs here for a reason that is easy to get wrong: FR-56 makes
 * `restore` a trustee-reachable action from `terminated`, so a terminated member has a genuine
 * remedy to ask for. Omitting it would leave the one member with the most at stake with no way to
 * ask anyone to look again.
 *
 * ── ⚖ Story 10.19: `terminated-with-reason` STAYS, and the reason is not the one it used to be ────
 * ⛔ Do NOT "fix" this by removing `terminated-with-reason`. That looks like the tidy response to
 * Story 10.19 and it is wrong on two counts.
 *
 * FIRST, this panel has an ADMIN variant. A terminated member's record is legitimately viewed by
 * staff (`apps/admin/tests/member-status-panel.test.tsx`), and for that reader the state and its CTA
 * are meaningful. Removing the entry would strip it from the admin surface to fix a member-surface
 * problem.
 *
 * SECOND, the member-surface problem is REACHABILITY, not membership of this set. Once the
 * `termination_access_block` flag is enabled (DEFAULT OFF; flip gated on Story 10.21 — Decision
 * `2026-08-10-097` clause 6, sub-choice (b-i)), a terminated member cannot open a session, so they
 * cannot reach the member variant of this panel to see the CTA at all. That unreachability is
 * RECORDED here rather than papered over by deleting a set entry: the view-model is not the thing
 * that is broken.
 *
 * ⭐ **Story 10.22 gave the CTA its destination.** Niyamavali **§8.8** (ratified by Decision
 * `2026-08-15-121`) establishes the moderation appeal, and `showModerationAppealCta` below routes to
 * it: in-portal at `POST /api/v1/p/:pariwarId/member/moderation/appeals`, and — for a member whose
 * access termination has already removed — off-portal through the helpline arm, because §8.8 states
 * that "the right to appeal does not depend on the access that termination removes."
 *
 * ⛔ **Decision 6 remains SUPERSEDED, and this does not revive it.** Decision `2026-08-10-097` clause
 * 13 removed Decision 6's JUSTIFICATION, not the NEED for a real appeal route; 10.22 supplied the
 * route. It did NOT restore the argument for keeping login open after termination — that is what the
 * off-portal arm exists to make unnecessary ([[feedback_supersede_never_reinterpret]]).
 *
 * ⚠ The REACHABILITY point above still stands unchanged: with `termination_access_block` enabled a
 * terminated member cannot open a session and cannot see this panel at all. The appeal is reachable
 * to them anyway — through the off-portal arm, not through this CTA.
 */
const FAILURE_STATES: ReadonlySet<HeadlineState> = new Set<HeadlineState>([
  'suspended-with-reason',
  'terminated-with-reason',
  'expired-renewable',
  'expired-not-renewable',
]);

/**
 * ⭐ Story 10.22 — the states from which Niyamavali §8.8 gives a member something to appeal.
 *
 * A STRICT SUBSET of `FAILURE_STATES`, and the two it drops are dropped on purpose: an EXPIRED
 * member is under no moderation. They have no `member_moderation_actions` row, so there is no act
 * "identified by its record under §8.6" for an appeal to lie against, and the filing route answers
 * 422 `member_moderation.appeal_not_appealable`.
 *
 * ⚠ This set exists because the obvious wiring is wrong. `showAppealCta` is the right predicate for
 * "this member is in a failure state, offer them a way to ask someone to look again"; it is the wrong
 * predicate for "route this member to the §8.8 appeal form". Using it for both would send every
 * expired member to a dead end.
 */
const MODERATION_APPEALABLE_STATES: ReadonlySet<HeadlineState> = new Set<HeadlineState>([
  'suspended-with-reason',
  'terminated-with-reason',
]);

/**
 * Build the complete `<MemberStatusPanel>` view-model from the canonical validity payload. Pure +
 * synchronous + dependency-free — same `(payload, opts)` in → same view-model out.
 */
export function buildMemberStatusViewModel(
  payload: MemberValidityPayloadDto,
  opts: PresenterOptions,
): MemberStatusViewModel {
  const headlineState = deriveHeadlineState(payload);
  const isMember = opts.variant === 'member';
  const moderation = parseModerationFlag(payload.specialFlags);

  // Story 10.10 (AC9) — the member is owed FULL PROSE explaining the standing, not an error code
  // (`ux-design-specification.md:1891`), naming the reason as a resolved LABEL.
  //
  // ⚠ This is a TOP-LEVEL view-model field, NOT a `detailKey` on the headline section (review
  // follow-up). Both render layers drop the headline section wholesale and render only
  // `headlineKey`, so as a detail key the explanation was unreachable and the member was told
  // "Under review" with no reason at all. See `ModerationNotice` in view-model.ts.
  const moderationNotice: ModerationNotice | null =
    moderation === null
      ? null
      : {
          status: moderation.status,
          // Story 6.22d (AC12) — a terminated membership a Trust ban stands on reads the ban line too.
          detailKey:
            moderation.status === 'terminated'
              ? payload.specialFlags.includes(FRAUD_BAN_STANDING_FLAG)
                ? DETAIL_KEYS.moderationTerminatedBanned
                : DETAIL_KEYS.moderationTerminated
              : DETAIL_KEYS.moderationSuspended,
          reasonLabelKey: moderationReasonLabelKey(moderation.reasonCode),
        };

  const headlineSection: PanelSection = {
    id: 'headline',
    titleKey: SECTION_TITLE_KEYS.headline,
    status:
      headlineState === 'active'
        ? 'ok'
        : headlineState === 'pending-onboarding' || headlineState === 'awaiting-identity-confirmation'
          ? 'info'
          : 'fail',
    // The moderation prose is deliberately NOT duplicated here: `moderationNotice` is the one
    // carrier, so the two can never drift into different sentences.
    detailKeys: [HEADLINE_KEYS[headlineState]],
    data: {
      headlineState,
      isValid: payload.isValid,
      isActive: payload.isActive,
      moderationStatus: moderation?.status ?? null,
      moderationReasonLabelKey: moderation ? moderationReasonLabelKey(moderation.reasonCode) : null,
    },
    visible: true,
  };

  const sections: PanelSection[] = [
    headlineSection,
    vyawasthaShulkSection(payload, opts.feeOptional),
    lockInSection(payload),
    contributionSection(payload),
    medicalSection(payload),
    retirementSection(payload),
    specialFlagsSection(payload),
  ];

  return {
    headlineState,
    headlineKey: HEADLINE_KEYS[headlineState],
    moderationNotice,
    sections,
    ruleExplanations: buildRuleExplanations(payload),
    validityWindow: {
      activeFrom: null,
      // Story 3.19a (AC6) — null once a fee-optional member's paid-for year has ended (the "Valid through" row goes).
      validThrough: feeOptionalPaidYearEnded(payload, opts.feeOptional) ? null : payload.vyawasthaShulkStatus.paidThrough,
    },
    showAppealCta: FAILURE_STATES.has(headlineState),
    // ⭐ Story 10.22 — narrower than the line above, deliberately. See MODERATION_APPEALABLE_STATES.
    showModerationAppealCta: MODERATION_APPEALABLE_STATES.has(headlineState),
    redactionApplied: isMember,
    identitySuppressed: isMember,
  };
}
