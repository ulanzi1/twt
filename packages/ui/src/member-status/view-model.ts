// The `<MemberStatusPanel>` view-model — Story 4.7 (Task 3; D4-A). The framework-agnostic render
// contract BOTH variants share (apps/admin web + apps/mobile RN), produced by the strictly-pure
// presenter (presenter.ts). It is rendered-agnostic: NO react/react-native, NO copy — only structured
// values + i18n KEYS the render layer resolves. This is the single answer to "what is this member's
// status?" so the two panels cannot drift on eligibility (the most-disputed surface — D4).

/**
 * The headline states, each derived from the canonical `MemberValidityPayload` — never a second
 * source of truth:
 *   · active                 — covered + narrowly active (isValid && isActive).
 *   · pending-onboarding      — not yet fully onboarded (never paid / mid-signup).
 *   · suspended-with-reason   — standing withheld: a concealment-review flag, or (Story 10.10) an
 *                               active moderation SUSPENSION.
 *   · terminated-with-reason  — (Story 10.10) membership ENDED by a moderation decision.
 *   · expired-renewable       — Vyawastha Shulk lapsed but still renewable (grace / lapsed-unpaid).
 *   · expired-not-renewable   — a lock-in violation / terminal standing (not restorable by renewal).
 *
 * ⚠ `terminated-with-reason` is a DELIBERATE EXTENSION of the UX spec's FIVE listed panel states
 * (`ux-design-specification.md:1894`), which never modelled termination — FR-56 postdates that list.
 * Collapsing it into `suspended-with-reason` was rejected: the two standings differ in what the
 * member can do next (a suspension is under review; a termination has ended and carries a 12-month
 * rejoin lock), and telling someone their membership is "under review" when it has ended would be
 * exactly the kind of soft misinformation UX Stance #5's dignity requirement forbids. Recorded in
 * the Dev Agent Record.
 */
export type HeadlineState =
  | 'active'
  | 'pending-onboarding'
  | 'suspended-with-reason'
  | 'terminated-with-reason'
  | 'expired-renewable'
  | 'expired-not-renewable'
  // Story 3.14 (`-584` Q2 (b) A) — the lock-in has ended; the member waits for staff to confirm a typed-in identity. ⛔ a failure
  // (nothing is expired or withheld for a fault) — "info", like pending-onboarding.
  | 'awaiting-identity-confirmation';

/** The status colour/severity a render layer maps to a badge; NOT eligibility (that is the payload). */
export type SectionStatus = 'ok' | 'warn' | 'fail' | 'unavailable' | 'info';

/** The seven labeled sections (a)–(g) of AC1, in render order. */
export type SectionId =
  | 'headline'
  | 'vyawastha-shulk'
  | 'lock-in'
  | 'contribution'
  | 'medical'
  | 'retirement'
  | 'special-flags';

export interface PanelSection {
  id: SectionId;
  /** i18n KEY for the section title (the render layer resolves it — Hindi-first for the member variant). */
  titleKey: string;
  status: SectionStatus;
  /** i18n KEYS for the section's human-readable detail lines (full prose, NOT error codes — UX a11y). */
  detailKeys: string[];
  /** Structured values the render layer formats (dates, counts, the lock-in policy clause deep-link). */
  data: Record<string, string | number | boolean | string[] | null>;
  /** Whether to render this section at all (e.g. retirement only when applicable; special-flags only when present). */
  visible: boolean;
}

/** One rule-by-rule provenance explanation, ordered by the payload's declared precedence. */
export interface RuleExplanation {
  clauseId: string;
  clauseVersionId: string;
  reasonCode: string;
  outcome: string;
  /** i18n KEY for the full-prose explanation (NOT the raw reason code — UX a11y `:1896`). */
  explanationKey: string;
}

/** The active-from / valid-through window the panel shows (from the canonical payload). */
export interface ValidityWindow {
  /** Not carried on the FR-12A payload today — null until a join-anchor field is added (documented). */
  activeFrom: string | null;
  /**
   * The Vyawastha Shulk `paidThrough` — P, the membership year's paid-through date (Story 3.19); null when no paid membership year
   * yet (see `everPaid`). ⭐ Story 3.19a (AC6): ALSO null when the presenter was told the fee is optional (`feeOptional: true`) and
   * the paid-for year has ended — a past date is ⛔ shown as "Valid through" then; the payload's `paidThrough` is unchanged.
   */
  validThrough: string | null;
}

/**
 * The member's moderation EXPLANATION — the full prose AC9 owes them, as a top-level view-model
 * field rather than a detail line buried in the headline section.
 *
 * ── Why it is here and not in `sections` (review follow-up) ──────────────────────────────────────
 * It WAS a `detailKey` on the `headline` section. Both render layers filter that section out
 * (`.filter((s) => s.id !== 'headline')`) and render only `headlineKey` — so the prose, its two
 * catalog entries in en+hi, and the whole `{reason}` plumbing were unreachable. A suspended member
 * saw "Under review" and an appeal button, and was NEVER TOLD WHY: the exact outcome the flag is
 * member-visible to prevent, and the dignity commitment behind keeping a SUSPENDED member's access
 * open at all.
 *
 * ⚖ Story 10.19: this used to credit "Decision 6 keeping login open". Decision 6 is SUPERSEDED by
 * Decision `2026-08-10-097` clause 8 and Niyamavali §8.4 ([[feedback_supersede_never_reinterpret]] —
 * the original record stands unedited). The dignity commitment survives it and is now SPLIT, which
 * is exactly what this detail prose serves: a SUSPENDED member keeps access and must be told why, on
 * the surface they are still using to cure. A TERMINATED member loses access once the
 * `termination_access_block` flag is enabled (default OFF, flip gated on Story 10.21), and their
 * explanation travels in the termination NOTICE and the API's structured denial payload instead —
 * because after the flip they cannot reach this panel at all.
 *
 * Two keys, not one resolved string, because the view-model carries no copy (it is
 * render-agnostic): the render layer resolves `detailKey` with `{ reason: t(reasonLabelKey) }`.
 * `t()` throws on a missing interpolation param, so a renderer MUST pass `reason` — which is why
 * this is a distinct, obviously-parameterized field instead of another bare `detailKeys` entry a
 * renderer would resolve with `t(k)` and crash on.
 */
export interface ModerationNotice {
  status: 'suspended' | 'terminated';
  /** i18n KEY for the full prose. REQUIRES a `{ reason }` interpolation param. */
  detailKey: string;
  /** i18n KEY for the reason-code LABEL — never the raw code (`ux-design-specification.md:1896`). */
  reasonLabelKey: string;
}

export interface MemberStatusViewModel {
  headlineState: HeadlineState;
  /** i18n KEY for the headline label. */
  headlineKey: string;
  /** Present ONLY when a moderation standing is in force; null otherwise. */
  moderationNotice: ModerationNotice | null;
  sections: PanelSection[];
  ruleExplanations: RuleExplanation[];
  validityWindow: ValidityWindow;
  /** Appeal CTA reachable from EVERY failure state (UX + a11y). */
  showAppealCta: boolean;
  /**
   * ⭐ Story 10.22 — TRUE only where a **moderation act exists to appeal against** (Niyamavali §8.8).
   *
   * ⚠ THIS IS A NARROWER SET THAN `showAppealCta`, and the difference is load-bearing.
   * `showAppealCta` is true for the two EXPIRED states as well, which is correct for what it means
   * ("a failure state — offer a way to ask someone to look again"). But an expired member is under no
   * moderation: they have no `member_moderation_actions` row and §8.8 gives them nothing to appeal.
   * Wiring the §8.8 destination to `showAppealCta` would send them to a form whose server answers
   * 422 `member_moderation.appeal_not_appealable` — a dead end that reads as a broken product.
   *
   * ⛔ Do NOT "simplify" by deleting this field and reusing `showAppealCta`, and ⛔ do NOT narrow
   * `showAppealCta` itself: the expired states are in it deliberately, and the panel has an ADMIN
   * variant that relies on it.
   */
  showModerationAppealCta: boolean;
  /** True for the member-facing (redacted/simplified) view — identity suppressed, provenance simplified. */
  redactionApplied: boolean;
  /** True when the render layer must NOT display member identity / Aadhaar / KYC (AC2a; member variant). */
  identitySuppressed: boolean;
}
