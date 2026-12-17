// packages/contracts/src/alerts/disaster-mode-templates.ts
//
// The DISASTER-MODE template-key registries — Story 14.2 (Task 1; AC5 (a), AC3; FR-98's second consequence: member-facing copy
// de-emphasises urgency while a disaster window is active at the member's Pariwar).
//
// ── What changes, and what does ⛔ (N1 — WORDS ONLY) ───────────────────────────────────────────────────────────────────────
// The contribution-loop producers (`apps/jobs` — `buildCycleOpenAlert` / `buildDeadlineReminderAlert`) pick THESE registries
// instead of the everyday ones when the job's envelope says `disasterFraming: true`. Only the i18n KEYS differ: who is sent a
// message, on which day and channel, the alert's category, `time_critical`, the text (SMS) block, the params and every fact stay
// the everyday ones. The decision itself (is a window in force, read once per alert) lives in ONE CI-gated jobs file
// (`apps/jobs/src/scheduler/disaster-framing.ts`); this module names ⛔ window, so it needs ⛔ entry in the gate's allowlist.
//
// ── State today (DL8 C — `2026-12-17-599`) ─────────────────────────────────────────────────────────────────────────────────
// ⭐ EVERY entry below points at the EVERYDAY key, so a window changes ⛔ word a member reads. The words follow-up (sprint row
// `14-2a-disaster-mode-member-words-switch-on`, gated on roster Row 71 (a)–(d): the Panel's answers, BigDev's Hindi read, counsel,
// a non-author tone review) adds the `notify.disaster.*` keys in both locales and re-points:
//   · cycle-open: `bodyKey` → `notify.disaster.cycle_open.body` (the title stays the everyday one);
//   · day 5: the everyday entry (its words already say "contribute when you can");
//   · day 10: `subjectKey` → `notify.disaster.deadline.day_10.subject`, the everyday display;
//   · day 13: `subjectKey` → `notify.disaster.deadline.day_13.subject`, `displayKey` → `notify.disaster.deadline.day_13.display`;
//   · day 14: `subjectKey` → `notify.disaster.deadline.day_14.subject`, the everyday display.
// The words are PROPOSED (the Panel ruled the options `-600` PQ1 A / PQ2 A2; counsel and the tone review are open) — ⛔ approved.
//
// ── Path variance (DL7 A) ─────────────────────────────────────────────────────────────────────────────────────────────────
// The epic names `packages/contracts/alerts/disaster-mode-templates`; the house layout puts it under `src/` — recorded in the story.
//
// Internal queue seam, ⛔ an HTTP endpoint ⇒ ⛔ `.openapi()` registration (the `alerts/` posture).

import {
  CONTRIBUTION_LOOP_TEMPLATE_KEYS,
  CYCLE_OPEN_TEMPLATE_KEYS,
  selectToneGradientKey,
  type ContributionLoopTemplateEntry,
  type DeadlineReminderSendDay,
} from './contribution-loop-templates.js';

/** The cycle-open keys while a window is in force (DL8 C: the everyday keys — see the header). */
export const DISASTER_MODE_CYCLE_OPEN_TEMPLATE_KEYS = {
  titleKey: CYCLE_OPEN_TEMPLATE_KEYS.titleKey,
  bodyKey: CYCLE_OPEN_TEMPLATE_KEYS.bodyKey,
} as const;

/**
 * The per-send-day reminder keys while a window is in force (DL8 C: the everyday keys — see the header). `band` is DERIVED from the
 * shipped tone authority exactly as the everyday registry's is, so the push a member gets on day D can never be more urgent than
 * the card they open on day D (Story 8.8's D2). `satisfies` makes a missing or extra send day a compile error.
 */
export const DISASTER_MODE_REMINDER_TEMPLATE_KEYS = {
  5: {
    subjectKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[5].subjectKey,
    displayKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[5].displayKey,
    band: selectToneGradientKey(5),
  },
  10: {
    subjectKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[10].subjectKey,
    displayKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[10].displayKey,
    band: selectToneGradientKey(10),
  },
  13: {
    subjectKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[13].subjectKey,
    displayKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[13].displayKey,
    band: selectToneGradientKey(13),
  },
  14: {
    subjectKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[14].subjectKey,
    displayKey: CONTRIBUTION_LOOP_TEMPLATE_KEYS[14].displayKey,
    band: selectToneGradientKey(14),
  },
} as const satisfies Record<DeadlineReminderSendDay, ContributionLoopTemplateEntry>;
