// English console-chrome resolver for the fixed-amount setter module (Story 10.13, Task 7).
//
// The admin console is ENGLISH-FACING — it resolves chrome KEYS locally to English (the banners /
// news-blog / helpdesk / claim-appeal per-module `i18n-en.ts` precedent). This module's page predates
// that convention (it shipped with Story 7.5, before the convention settled), so ONLY the strings
// Story 10.13 adds or changes resolve through here.
//
// ⚠ DELIBERATELY NOT A WHOLE-FILE MIGRATION. Rewriting the 7.5 strings this story does not otherwise
// touch would inflate the diff the friction-budget gate attributes to 10.13
// ([[project_friction_budget_baseline_ratchet]]) while changing nothing a trustee sees. The remaining
// 7.5 literals are a known, recorded gap — not an oversight, and not this story's to close.
//
// ⚠ This is ADMIN CHROME: English-facing operator copy. It is NOT a `packages/i18n` catalog key and
// NOT member-facing bilingual content. The amounts and dates it frames ARE member-facing; the words
// around them are not.

const EN: Record<string, string> = {
  // ── The page header (Q2.2 re-label; Review Findings, patch 5) ────────────────
  // Changed from "...State-Trustee panel sign-off" — F-2 established a literal `state_trustee` is
  // ineligible by arithmetic, so the old wording named a body that could never sit on this panel.
  'fixedAmount.header.subtitle':
    'The per-pool contribution amount snapshotted at spawn. Standard changes must be announced at least 90 days in advance (FR-15); the emergency override bypasses that notice and requires a step-up-attested trustee panel sign-off.',

  // ── The Scheduled region (AC4) ──────────────────────────────────────────────
  'fixedAmount.scheduled.heading': 'Scheduled',
  'fixedAmount.scheduled.none': 'No change is scheduled. The amount above stays in force until one is.',
  'fixedAmount.scheduled.hint':
    'This amount is not in force yet. Pools that spawn before the date below still snapshot the current amount.',
  // Review Findings, re-run patch 6 — the summary line's fixed English words ("from", "schedule
  // version") were still bare JSX literals interleaved with interpolated values; only the values
  // stay raw now (the `banners/BannersPage.tsx` interpolation precedent).
  'fixedAmount.scheduled.from': 'from',
  'fixedAmount.scheduled.versionLabel': 'schedule version',

  // ── The attesting-panel picker (AC2) ────────────────────────────────────────
  'fixedAmount.panel.heading': 'Attesting panel',
  'fixedAmount.panel.hint':
    'Select at least 2 distinct trustees who may attest an emergency adjustment in this Pariwar. Only trustees who hold the emergency permission here are listed — the server checks every selection again on submit.',
  'fixedAmount.panel.loading': 'Loading eligible attestors…',
  'fixedAmount.panel.empty':
    'No eligible attestors in this Pariwar. An emergency override needs at least 2 trustees holding the emergency permission here, so it cannot be applied until those grants exist.',
  'fixedAmount.panel.insufficient':
    'Only one eligible attestor in this Pariwar. An emergency override needs at least 2 distinct trustees, so it cannot be applied yet.',
  'fixedAmount.panel.forbidden':
    'You do not hold the emergency permission in this Pariwar, so the list of eligible attestors is not available to you.',
  'fixedAmount.panel.error': 'Could not load the eligible attestors. Try refreshing the page.',
  'fixedAmount.panel.selectedCount': 'selected',
  // ⚠ Says CAPABILITY, never assent — the record names who was eligible to attest, and the system has
  // no way to prove any of them agreed. Overstating that in the UI would put a promise on screen the
  // product cannot keep (Decision `2026-08-16-123` clause 14).
  'fixedAmount.panel.recordNote':
    'The trustees you select are written permanently into the immutable Emergency Adjustment Record.',

  // ── No amount yet, and the first one (Story 7.20) — BigDev's approved words (`2026-12-28-696` DL5, `-697`), W1 aside (the server's) ──
  'fixedAmount.none': 'No contribution amount is set. No drive can be approved until one is.', // W4
  'fixedAmount.first.heading': 'Set the first amount', // W5
  'fixedAmount.first.field': 'Amount for each drive (₹, whole rupees)',
  'fixedAmount.first.hint': "It starts at once, because it replaces nothing. Any later change needs 90 days' notice.",
  'fixedAmount.first.button': 'Set the amount', // W6
  'fixedAmount.first.confirm': "Set ₹{amount} as the contribution amount? It starts at once. Changing it later takes 90 days' notice.", // W7
  'fixedAmount.first.yes': 'Yes, set ₹{amount}',
  'fixedAmount.first.back': 'Go back',
  'fixedAmount.first.saved': 'The contribution amount is now ₹{amount}.', // W8
  'fixedAmount.nav': 'Contribution amount', // W9

  // ── The line on every console page ──
  'fixedAmount.missing.label': 'Contribution amount not set',
  'fixedAmount.missing.line': '{name} has no contribution amount yet. No drive can be approved until one is set.', // W2
  'fixedAmount.missing.link': 'Open the contribution amount page',
  'fixedAmount.missing.noAccess': 'Someone with a role in this Pariwar who may set the amount must do it.', // W10
  'fixedAmount.missing.error': 'We could not check whether a Pariwar has no contribution amount. Reload the page.', // W3
  'fixedAmount.missing.more': '…and {n} more.', // W11
  'fixedAmount.missing.moreAtLeast': '…and at least {n} more.',

  // ── Saving (Story 11b.24) — BigDev's approved words (`2026-12-26-668` item 2) ─────────────────
  // ⛔ "Somebody else" is avoided on purpose: the other change may be the person's own, in another tab or in this page's other form.
  'fixedAmount.save.versionConflict':
    'The contribution amount has changed since you started, so your change was not saved. Reload the page to see the current amount and any scheduled change, then enter yours again if you still want it.',
  'fixedAmount.save.changedWhileEditing':
    'The contribution amount changed while you were editing. What you typed is still here, but it cannot be saved over the newer change. Reload the page to start from the current one.',
  'fixedAmount.save.stillSaving':
    'This change is already being saved. Wait a few seconds and try again. If this message stays, reload the page.',
  'fixedAmount.save.noConnection':
    'We could not reach the server, so we do not know whether your change was saved. Try again without changing anything: it will not be saved twice.',
};

export function resolveEn(key: string, values: Readonly<Record<string, string | number>> = {}): string {
  // ⚠ A function as the replacement: a Pariwar's name is text people typed, and `$&` in a replacement STRING would be read as a pattern.
  return (EN[key] ?? key).replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));
}
