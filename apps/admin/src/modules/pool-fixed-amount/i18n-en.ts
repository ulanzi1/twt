// English console-chrome resolver for the fixed-amount setter module (Story 10.13, Task 7).
//
// The admin console is ENGLISH-FACING — it resolves chrome KEYS locally to English (the banners /
// news-blog / helpdesk / claim-appeal per-module `i18n-en.ts` precedent). This module's page predates
// that convention (it shipped with Story 7.5, before the convention settled), so ONLY the strings
// Stories 10.13, 7.20, 11b.24 and 7.21 add or change resolve through here.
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
  // ⭐ Every sentence from Stories 7.20 and 7.21 is BigDev's approved wording (`2026-12-28-696`, `-697`, `2026-12-29-707` DL7, `-708`):
  // W… and X… are its numbers there. ⛔ Do not reword one here.
  // ── The page header ──────────────────────────────────────────────────────────
  'fixedAmount.header.subtitle':
    "What each member is asked to give for a drive. Two trustees decide it: one enters a change, another approves it. A change needs 90 days' notice, except in an emergency.",
  'fixedAmount.lookOnly': 'You can see the amount here but not change it. Two trustees of this Pariwar decide it.', // X1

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

  // ── Entering a change ───────────────────────────────────────────────────────
  'fixedAmount.none': 'No contribution amount is set. No drive can be approved until one is.', // W4
  'fixedAmount.first.heading': 'Set the first amount', // W5
  'fixedAmount.first.field': 'Amount for each drive (₹, whole rupees)',
  'fixedAmount.first.hint': "It starts as soon as another trustee approves it. Any later change needs 90 days' notice.", // W5
  'fixedAmount.enter.button': 'Send for approval', // W6
  'fixedAmount.enter.reason': 'Reason (the other trustee reads it; never write about a member)', // X11
  'fixedAmount.enter.standardDate': 'Start date (optional; empty means 90 days after the approval)', // X12
  'fixedAmount.enter.emergencyDate': 'Start date (optional; empty means as soon as it is approved)', // X13
  'fixedAmount.enter.sent': 'Sent. The amount changes only when another trustee approves it.', // X7
  'fixedAmount.stepUp.verify': 'Verify and continue', // X16
  'fixedAmount.first.unsure': 'We do not know whether your entry was saved. An amount is now in force: the history below shows who entered and approved it.', // X17 (`-723`)

  // ── The change that waits ───────────────────────────────────────────────────
  'fixedAmount.waiting.heading': 'Waiting for a second trustee', // X2
  'fixedAmount.waiting.now': 'Now: ₹{old}',
  'fixedAmount.waiting.nowNone': 'Now: no amount',
  'fixedAmount.waiting.new': 'New amount: ₹{new}',
  'fixedAmount.waiting.reason': 'Reason: {reason}',
  'fixedAmount.waiting.entered': 'Entered by {name} on {date}. It is dropped if nobody approves it by {until}.',
  'fixedAmount.waiting.start.at_approval': 'Starts as soon as it is approved.', // X3
  'fixedAmount.waiting.start.on_date': 'Starts on {date}.',
  'fixedAmount.waiting.start.notice': "Starts on {date} if it is approved today: 90 days' notice, counted from the approval.",
  'fixedAmount.waiting.cancels': 'It cancels the change to ₹{amount} planned for {date}.', // X4
  'fixedAmount.approve.button': 'Approve ₹{new}', // X5
  'fixedAmount.approve.confirm': 'Approve ₹{new} as the contribution amount? Every member will be asked for it.',
  'fixedAmount.approve.yes': 'Yes, approve ₹{new}',
  'fixedAmount.approve.back': 'Go back',
  'fixedAmount.withdraw.button': 'Withdraw this change', // X6
  'fixedAmount.waiting.enteredByYou': 'Another trustee must approve this. You cannot approve what you entered yourself.',
  'fixedAmount.approve.starts': 'Approved. ₹{new} starts on {date}.', // X7
  'fixedAmount.approve.atOnce': 'Approved. The contribution amount is now ₹{new}.',
  'fixedAmount.withdraw.done': 'The change to ₹{new} was withdrawn.',
  'fixedAmount.closed.expired': 'The change to ₹{new}, entered by {name}, was not approved within 7 days and was dropped.', // X8
  'fixedAmount.closed.withdrawn': 'The change to ₹{new}, entered by {name}, was withdrawn by {by}.',
  'fixedAmount.closed.overtaken': 'The change to ₹{new}, entered by {name}, could not be approved, because the amount in force changed first.',
  'fixedAmount.history.decidedBy': 'Entered by {name}, approved by {by}', // X14

  // ── Refusals (X9) ───────────────────────────────────────────────────────────
  'fixedAmount.refused.notTrustee': 'Only a trustee of this Pariwar can enter, approve or withdraw a contribution amount.',
  'fixedAmount.refused.samePerson': 'A different trustee must approve this change.',
  'fixedAmount.refused.expired': 'This change was not approved within 7 days, so it can no longer be approved. Enter it again.',
  'fixedAmount.refused.overtaken': 'The contribution amount has changed since this was entered, so it can no longer be approved. Enter it again.',
  'fixedAmount.refused.settled': 'This change is no longer waiting. Reload the page to see what happened.',
  'fixedAmount.refused.alreadyWaiting': 'Another change is already waiting. Approve or withdraw it first.',
  'fixedAmount.refused.firstTrusteeLeft': 'The person who entered this is no longer a trustee of this Pariwar. Withdraw it and enter it again.',

  'fixedAmount.nav': 'Contribution amount', // W9

  // ── The line on every console page ──
  'fixedAmount.missing.label': 'Contribution amount', // X15
  'fixedAmount.missing.waiting':
    '{name}: a contribution amount of ₹{new} is waiting for your approval. It is dropped if nobody approves it by {date}.', // X10
  'fixedAmount.missing.line': '{name} has no contribution amount yet. No drive can be approved until one is set.', // W2
  'fixedAmount.missing.link': 'Open the contribution amount page',
  'fixedAmount.missing.noAccess': 'Two trustees of this Pariwar must set it: one enters it, another approves it.', // W10
  'fixedAmount.missing.error': 'We could not check the contribution amounts. Reload the page.', // W3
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
